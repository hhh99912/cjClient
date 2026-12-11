import { getBaseApiUrl, isTestMode } from "@/api/config"
import { ensureDeviceRtdbPoints, getPvMockDb, tickPvSimulation } from "./pvMockStore"

export interface RealtimeSubPoint {
  rtuNo: number
  pointNo: number
  type: number
}

const sessionSubscriptions = new Map<string, RealtimeSubPoint[]>()

export function setRealtimeSubscription(sessionId: string, points: RealtimeSubPoint[]): void {
  sessionSubscriptions.set(sessionId, Array.isArray(points) ? points : [])
}

function formatNowTime(withMs = true): string {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  const hh = String(d.getHours()).padStart(2, "0")
  const mi = String(d.getMinutes()).padStart(2, "0")
  const ss = String(d.getSeconds()).padStart(2, "0")
  if (!withMs) return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`
  const ms = String(d.getMilliseconds()).padStart(3, "0")
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}.${ms}`
}

function toHex(num: number, pad = 2): string {
  return (num & ((1 << (pad * 4)) - 1)).toString(16).toUpperCase().padStart(pad, "0")
}

function buildHexPacket(protoId: number | undefined, chanId: number, seq: number): { tx: string; rx: string } {
  const s1 = toHex((seq >> 8) & 0xff)
  const s2 = toHex(seq & 0xff)
  const devAddr = toHex((chanId % 12) + 1)
  const r1 = toHex(Math.floor(Math.random() * 255))
  const r2 = toHex(Math.floor(Math.random() * 255))
  const r3 = toHex(Math.floor(Math.random() * 255))
  const r4 = toHex(Math.floor(Math.random() * 255))

  // IEC 104 (protoId 1 / 5)
  if (protoId === 1 || protoId === 5) {
    const ns = toHex((seq * 2) & 0xfe)
    const nr = toHex((seq * 2) & 0xfe)
    return {
      tx: `68 0E ${ns} 00 ${nr} 00 64 01 06 00 ${devAddr} 00 00 00 00 14`,
      rx: `68 1A ${nr} 00 ${ns} 00 0D 01 03 00 ${devAddr} 00 01 40 00 00 ${r1} ${r2} 44 00 02 40 00 ${r3} ${r4} 42 00 00`
    }
  }
  // IEC 103 (protoId 2)
  if (protoId === 2) {
    return {
      tx: `10 7B ${devAddr} ${toHex((0x7b + chanId) & 0xff)} 16`,
      rx: `68 18 18 68 08 ${devAddr} 01 81 09 ${devAddr} FE F1 ${r1} ${r2} ${r3} ${r4} 00 00 ${s1} ${s2} 14 00 5A 16`
    }
  }
  // DL/T 645 (protoId 6)
  if (protoId === 6) {
    return {
      tx: `FE FE FE FE 68 01 00 00 00 00 00 68 11 04 33 33 34 33 ${s2} 16`,
      rx: `68 01 00 00 00 00 00 68 91 08 33 33 34 33 ${r1} ${r2} ${r3} ${r4} ${s1} 16`
    }
  }
  // Modbus-RTU (protoId 4)
  if (protoId === 4) {
    return {
      tx: `${devAddr} 03 00 00 00 14 ${s1} ${s2}`,
      rx: `${devAddr} 03 28 04 A0 07 68 00 E0 01 B0 ${r1} ${r2} ${r3} ${r4} 04 9E 04 A2 ${s1} ${s2}`
    }
  }
  // Default: Modbus-TCP (protoId 3 / others)
  return {
    tx: `${s1} ${s2} 00 00 00 06 ${devAddr} 03 00 00 00 18`,
    rx: `${s1} ${s2} 00 00 00 33 ${devAddr} 03 30 2E 5C 09 72 0B 35 2E 6E ${r1} ${r2} ${r3} ${r4} 1F 4E 07 E8 26 8C`
  }
}

class MockEventSource {
  readonly url: string
  readyState = 0 // 0=CONNECTING, 1=OPEN, 2=CLOSED
  onopen: ((ev: Event) => void) | null = null
  onmessage: ((ev: MessageEvent) => void) | null = null
  onerror: ((ev: Event) => void) | null = null

  private listeners = new Map<string, Set<(ev: MessageEvent) => void>>()
  private timers: number[] = []
  private closed = false

  constructor(url: string) {
    this.url = url
    this.start()
  }

  addEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    const fn =
      typeof listener === "function"
        ? (listener as (ev: MessageEvent) => void)
        : (ev: MessageEvent) => listener.handleEvent(ev)
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type)!.add(fn)
  }

  removeEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    const set = this.listeners.get(type)
    if (!set) return
    if (typeof listener === "function") {
      set.delete(listener as (ev: MessageEvent) => void)
    }
  }

  close(): void {
    this.closed = true
    this.readyState = 2
    for (const t of this.timers) {
      clearInterval(t)
      clearTimeout(t)
    }
    this.timers = []
  }

  private emitEvent(type: string, data: unknown): void {
    if (this.closed) return
    const payload = typeof data === "string" ? data : JSON.stringify(data)
    const event = new MessageEvent(type, { data: payload })
    if (type === "message" && this.onmessage) {
      this.onmessage(event)
    }
    const set = this.listeners.get(type)
    if (set) {
      for (const fn of set) {
        fn(event)
      }
    }
  }

  private start(): void {
    const openTimer = window.setTimeout(() => {
      if (this.closed) return
      this.readyState = 1
      if (this.onopen) this.onopen(new Event("open"))

      if (this.url.includes("/api/rtdb/sse/realTime")) {
        this.startRealTimeStream()
      } else if (this.url.includes("/api/rtdb/sse/log")) {
        this.startLogStream()
      } else if (this.url.includes("/api/rtdb/sse/packet")) {
        this.startPacketStream()
      }
    }, 60)
    this.timers.push(openTimer)
  }

  private startRealTimeStream(): void {
    const sessionId = `pv-test-sse-${Date.now()}`
    this.emitEvent("init", { sessionId })

    const emitSnapshot = (forceAll = false) => {
      tickPvSimulation(forceAll)
      const db = getPvMockDb()
      const subs =
        sessionSubscriptions.get(sessionId) ||
        db.monitorSubscribe.map((s) => ({ rtuNo: s.装置号, pointNo: s.点号, type: s.类型 }))

      const batch: Array<{ rtu: number; pt: number; tp: number; v: number }> = []
      for (const sub of subs) {
        const dev = db.devices.find((d) => d.装置序号 === sub.rtuNo)
        if (dev) ensureDeviceRtdbPoints(dev)
        const devMap = db.rtdbPoints[String(sub.rtuNo)]
        if (!devMap) continue
        const key = `${sub.type === 0 ? "yc" : "yx"}_${sub.pointNo}`
        const pt = devMap[key]
        if (!pt) continue
        batch.push({
          rtu: sub.rtuNo,
          pt: sub.pointNo,
          tp: sub.type,
          v: pt.val
        })
      }
      if (batch.length > 0) {
        this.emitEvent("message", { data: batch })
      }
    }

    // 首次立即推全量
    const initPushTimer = window.setTimeout(() => emitSnapshot(true), 80)
    this.timers.push(initPushTimer)

    // 周期推送实时光伏数据
    const interval = window.setInterval(() => emitSnapshot(false), 600)
    this.timers.push(interval)
  }

  private startLogStream(): void {
    const initialLogs = [
      { sys: 1, mod: 1, type: 1, msg: "[测试模式] 光伏通讯采集内核 KNS 启动成功，加载 11 条采集/转发通道 <PID:4012>" },
      { sys: 1, mod: 2, type: 1, msg: "SQLite 配置库校验完成：7 张光伏点表、15 台接入装置已就绪 <PID:4012>" },
      { sys: 1, mod: 3, type: 1, msg: "实时数据库(RTDB)订阅服务监听已开启，当前订阅测点 28 个 <PID:4018>" },
      { sys: 2, mod: 6, type: 1, msg: "通道[1] 35kV高压开关站综保(192.168.10.11:1030) IEC103 总召唤完成 <PID:4105>" },
      { sys: 2, mod: 3, type: 1, msg: "通道[2] 光伏箱变测控环网A Modbus-TCP 轮询正常，响应延迟 12ms <PID:4108>" },
      { sys: 2, mod: 3, type: 1, msg: "通道[3] 1区组串逆变器(320kW) MPPT跟踪电压 1186.4V，并网运行正常 <PID:4112>" },
      { sys: 2, mod: 7, type: 1, msg: "通道[5] 集中式高压逆变器(3.125MW) IEC104 启动帧(STARTDT)确认成功 <PID:4116>" },
      { sys: 2, mod: 3, type: 1, msg: "通道[6] 0.4kV低压并网与储能PCS SOC=74.6%，防逆流调节裕度 163.5kW <PID:4121>" },
      { sys: 2, mod: 3, type: 1, msg: "通道[7] /dev/ttyS1 16路直流汇流箱 RS485 采集周期 1000ms 正常 <PID:4125>" },
      { sys: 2, mod: 8, type: 1, msg: "通道[8] 气象站斜面辐射 POA=896.8 W/m²，组件背板温度 48.6℃ <PID:4129>" },
      { sys: 2, mod: 7, type: 1, msg: "通道[9] 省调 IEC104 远动主站(0.0.0.0:2404)已连接，遥测遥信上送正常 <PID:4135>" },
      { sys: 2, mod: 2, type: 1, msg: "通道[10] AGC/AVC 群控群调指令通道待命，当前全站总有功功率 24.85 MW <PID:4140>" }
    ]

    initialLogs.forEach((item, idx) => {
      const t = window.setTimeout(
        () => {
          this.emitEvent("message", { time: formatNowTime(true), ...item })
        },
        40 * (idx + 1)
      )
      this.timers.push(t)
    })

    const periodicTemplates = [
      { sys: 2, mod: 3, type: 1, msg: "1区-01#组串逆变器(320kW) 交流有功功率=281.6kW, 转换效率=98.72% <PID:4112>" },
      { sys: 2, mod: 7, type: 1, msg: "1#集中式高压逆变器(3.125MW) IEC104 遥测变化上送(ASDU=13) 12点 <PID:4116>" },
      {
        sys: 2,
        mod: 6,
        type: 1,
        msg: "35kV #1主进线综保 IEC103 遥测刷新：Uab=35.31kV, P=24.85MW, cosφ=0.998 <PID:4105>"
      },
      { sys: 2, mod: 3, type: 1, msg: "1#光伏箱变顶层油温 52.6℃，高压负荷开关状态：合位 <PID:4108>" },
      {
        sys: 2,
        mod: 2,
        type: 1,
        msg: "AGC/AVC群控核算：全站逆变器可调有功裕度 +1.42MW，无功响应模式=PF优先 <PID:4140>"
      },
      { sys: 2, mod: 3, type: 2, msg: "通道[11] 3区预留扩展逆变器通道处于禁用状态，跳过轮询 <PID:4113>" },
      { sys: 1, mod: 2, type: 1, msg: "历史库定时归档线程写入 228 个光伏遥测断面数据至本地存储 <PID:4012>" },
      { sys: 2, mod: 8, type: 1, msg: "DL/T645 关口主表抄表成功：正向有功总电量刷新 <PID:4129>" }
    ]

    let idx = 0
    const interval = window.setInterval(() => {
      const item = periodicTemplates[idx % periodicTemplates.length]
      idx++
      this.emitEvent("message", { time: formatNowTime(true), ...item })
    }, 1800)
    this.timers.push(interval)
  }

  private startPacketStream(): void {
    const match = this.url.match(/[?&]id=(\d+)/)
    const chanId = match ? parseInt(match[1], 10) : 1
    let seq = 1

    const emitPacket = () => {
      const db = getPvMockDb()
      const chan = db.channels.find((c) => c.通道号 === chanId)
      if (!chan || chan.是否使用 !== 1) {
        return
      }
      const dev = db.devices.find((d) => d.通道号1 === chanId)
      const protoId = dev?.规约号
      const pkt = buildHexPacket(protoId, chanId, seq++)
      this.emitEvent("message", {
        time: formatNowTime(true),
        tx: pkt.tx,
        rx: pkt.rx
      })
    }

    const first = window.setTimeout(emitPacket, 100)
    this.timers.push(first)
    const interval = window.setInterval(emitPacket, 1000)
    this.timers.push(interval)
  }
}

export function createEventSource(pathOrUrl: string): EventSource {
  if (isTestMode()) {
    return new MockEventSource(pathOrUrl) as unknown as EventSource
  }
  const fullUrl = pathOrUrl.startsWith("http") ? pathOrUrl : `${getBaseApiUrl()}${pathOrUrl}`
  return new EventSource(fullUrl)
}
