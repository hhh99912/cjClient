import type { AxiosRequestConfig } from "axios"
import {
  ensureDeviceRtdbPoints,
  getPvMockDb,
  savePvMockDb,
  tickPvSimulation,
  type MockChannel,
  type MockChanType,
  type MockDevice,
  type MockForwardConfig,
  type MockProtocol
} from "./pvMockStore"
import { setRealtimeSubscription, type RealtimeSubPoint } from "./sseMock"

interface MockResult {
  code: number
  msg?: string
  data?: any
  ycList?: any[]
  yxList?: any[]
  ydList?: any[]
  ykList?: any[]
}

function normalizeUrl(url: string): string {
  const clean = (url || "").replace(/^https?:\/\/[^/]+/, "")
  const qIdx = clean.indexOf("?")
  const path = qIdx >= 0 ? clean.slice(0, qIdx) : clean
  return path.startsWith("/") ? path : `/${path}`
}

function getQueryParams(config: AxiosRequestConfig): Record<string, string> {
  const result: Record<string, string> = {}
  const url = config.url || ""
  const qIdx = url.indexOf("?")
  if (qIdx >= 0) {
    const sp = new URLSearchParams(url.slice(qIdx + 1))
    sp.forEach((v, k) => {
      result[k] = v
    })
  }
  if (config.params && typeof config.params === "object") {
    Object.entries(config.params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) result[k] = String(v)
    })
  }
  return result
}

function getBody(config: AxiosRequestConfig): any {
  if (!config.data) return {}
  if (typeof config.data === "string") {
    try {
      return JSON.parse(config.data)
    } catch {
      return {}
    }
  }
  return config.data
}

function nextNumericId(items: any[], key: string): number {
  let maxId = 0
  for (const item of items) {
    const n = Number(item[key])
    if (!isNaN(n) && n > maxId) maxId = n
  }
  return maxId + 1
}

function generatePvHistoryData(
  rtuno: number,
  ycno: number,
  startTimeStr: string,
  endTimeStr: string
): Array<{ ts: number; val: number; ycno: number; rtuno: number }> {
  const db = getPvMockDb()
  const dev = db.devices.find((d) => d.装置序号 === rtuno)
  const devMap = db.rtdbPoints[String(rtuno)]
  const ptState = devMap?.[`yc_${ycno}`]
  const details = dev?.点表号 ? db.pointDetails[dev.点表号] : undefined
  const desc = details?.ycList.find((p) => p.遥测点 === ycno)
  const factor = desc?.遥测系数 || 1
  const name = desc?.遥测名称 || ""
  const currentPhysical = (ptState?.baseRaw ?? 100) * factor

  const parseDate = (s: string, fallback: number): number => {
    if (!s) return fallback
    const parsed = Date.parse(s.replace(" ", "T"))
    return isNaN(parsed) ? fallback : Math.floor(parsed / 1000)
  }

  const nowSec = Math.floor(Date.now() / 1000)
  const endSec = parseDate(endTimeStr, nowSec)
  const startSec = Math.min(parseDate(startTimeStr, endSec - 86400), endSec - 60)
  const span = endSec - startSec

  // 控制返回采样点数在 ~80 ~ 140 个之间，保证 ECharts 渲染流畅
  const stepCount = Math.min(140, Math.max(40, Math.floor(span / 300)))
  const stepSec = Math.max(10, Math.floor(span / stepCount))

  const isSolarCurve =
    name.includes("功率") ||
    name.includes("电流") ||
    name.includes("辐射") ||
    name.includes("发电") ||
    name.includes("功率")

  const isConstantGrid =
    name.includes("电压") || name.includes("频率") || name.includes("功率因数") || name.includes("效率")

  const list: Array<{ ts: number; val: number; ycno: number; rtuno: number }> = []
  for (let ts = startSec; ts <= endSec; ts += stepSec) {
    const d = new Date(ts * 1000)
    const hour = d.getHours() + d.getMinutes() / 60
    let val = currentPhysical

    if (isConstantGrid) {
      val = currentPhysical * (1 + Math.sin(ts / 900) * 0.004 + (Math.random() - 0.5) * 0.003)
    } else if (isSolarCurve) {
      // 光伏典型日照钟形曲线 (06:00 ~ 19:00)
      if (hour >= 6 && hour <= 19) {
        const solarFactor = Math.sin(((hour - 6) / 13) * Math.PI)
        const cloudRipple = 1 + Math.sin(ts / 600) * 0.04 + (Math.random() - 0.5) * 0.03
        val = Math.max(0, currentPhysical * (0.15 + 0.92 * solarFactor) * cloudRipple)
      } else {
        val = name.includes("当日") ? 0 : Math.max(0, currentPhysical * 0.02 * Math.random())
      }
    } else if (name.includes("温度")) {
      const ambientWave = Math.sin(((hour - 8) / 24) * 2 * Math.PI)
      val = currentPhysical + ambientWave * 4.5 + (Math.random() - 0.5) * 0.8
    } else {
      val = currentPhysical * (0.95 + Math.sin(ts / 1800) * 0.05 + (Math.random() - 0.5) * 0.02)
    }

    list.push({
      ts,
      val: Number(val.toFixed(3)),
      ycno,
      rtuno
    })
  }
  return list
}

export async function handleMockRequest<T = any>(config: AxiosRequestConfig): Promise<T> {
  // 模拟轻微本地异步响应，保证界面 loading 状态自然过渡
  await new Promise((resolve) => setTimeout(resolve, 25))

  const method = (config.method || "get").toLowerCase()
  const path = normalizeUrl(config.url || "")
  const query = getQueryParams(config)
  const body = getBody(config)
  const db = getPvMockDb()

  const ok = (res: MockResult): T => res as unknown as T
  const fail = (msg: string): T => ({ code: 1, msg }) as unknown as T

  // ==================== 系统心跳与重启 ====================
  if (path === "/api/ping") {
    return ok({ code: 0, msg: "pong (test mode)" })
  }
  if (path === "/api/restart") {
    tickPvSimulation(true)
    savePvMockDb()
    return ok({ code: 0, msg: "服务重启成功 (测试模式)" })
  }

  // ==================== 通道类型 CRUD ====================
  if (path === "/api/sqlite/getChanTypes") {
    return ok({ code: 0, data: [...db.chanTypes] })
  }
  if (path === "/api/sqlite/createChanType") {
    const item: MockChanType = {
      通道类型号: Number(body.通道类型号) || nextNumericId(db.chanTypes, "通道类型号"),
      通道类型名: body.通道类型名 || "",
      通道类型库文件: body.通道类型库文件 || ""
    }
    if (db.chanTypes.some((c) => c.通道类型号 === item.通道类型号)) {
      return fail(`通道类型号 ${item.通道类型号} 已存在`)
    }
    db.chanTypes.push(item)
    savePvMockDb()
    return ok({ code: 0, data: item, msg: "创建成功" })
  }
  if (path === "/api/sqlite/updateChanType") {
    const id = Number(body.通道类型号)
    const idx = db.chanTypes.findIndex((c) => c.通道类型号 === id)
    if (idx === -1) return fail("通道类型不存在")
    db.chanTypes[idx] = { ...db.chanTypes[idx], ...body, 通道类型号: id }
    savePvMockDb()
    return ok({ code: 0, data: db.chanTypes[idx], msg: "更新成功" })
  }
  if (path === "/api/sqlite/deleteChanTypeById") {
    const id = Number(body.id)
    db.chanTypes = db.chanTypes.filter((c) => c.通道类型号 !== id)
    savePvMockDb()
    return ok({ code: 0, msg: "删除成功" })
  }

  // ==================== 规约 CRUD ====================
  if (path === "/api/sqlite/getProtocols") {
    return ok({ code: 0, data: [...db.protocols] })
  }
  if (path === "/api/sqlite/createProtocol") {
    const item: MockProtocol = {
      规约号: Number(body.规约号) || nextNumericId(db.protocols, "规约号"),
      规约名: body.规约名 || "",
      规约库文件: body.规约库文件 || "",
      自定义参数: body.自定义参数 || ""
    }
    if (db.protocols.some((p) => p.规约号 === item.规约号)) {
      return fail(`规约号 ${item.规约号} 已存在`)
    }
    db.protocols.push(item)
    savePvMockDb()
    return ok({ code: 0, data: item, msg: "创建成功" })
  }
  if (path === "/api/sqlite/updateProtocol") {
    const id = Number(body.规约号)
    const idx = db.protocols.findIndex((p) => p.规约号 === id)
    if (idx === -1) return fail("规约不存在")
    db.protocols[idx] = { ...db.protocols[idx], ...body, 规约号: id }
    savePvMockDb()
    return ok({ code: 0, data: db.protocols[idx], msg: "更新成功" })
  }
  if (path === "/api/sqlite/deleteProtocolById") {
    const id = Number(body.id)
    db.protocols = db.protocols.filter((p) => p.规约号 !== id)
    savePvMockDb()
    return ok({ code: 0, msg: "删除成功" })
  }

  // ==================== 通道 CRUD ====================
  if (path === "/api/sqlite/getChannels") {
    return ok({ code: 0, data: [...db.channels] })
  }
  if (path === "/api/sqlite/createChannel") {
    const chanId = Number(body.通道号) || nextNumericId(db.channels, "通道号")
    const item: MockChannel = {
      通道号: chanId,
      通道名称: body.通道名称 || `光伏通道_${chanId}`,
      是否使用: body.是否使用 !== undefined ? Number(body.是否使用) : 1,
      波特率: Number(body.波特率) || 9600,
      数据位: Number(body.数据位) || 8,
      校验位: Number(body.校验位) || 0,
      停止位: Number(body.停止位) || 1,
      通道地址: body.通道地址 || "192.168.10.100:502",
      通道类型号: Number(body.通道类型号) || 1,
      线程组号: Number(body.线程组号) || 1
    }
    db.channels.push(item)
    const nowSec = Math.floor(Date.now() / 1000)
    db.channelStats[chanId] = {
      state: item.是否使用 === 1 ? 2 : 1,
      rxCnt: item.是否使用 === 1 ? 100 : 0,
      txCnt: item.是否使用 === 1 ? 100 : 0,
      lastRd: item.是否使用 === 1 ? nowSec : 0,
      lastWt: item.是否使用 === 1 ? nowSec : 0
    }
    savePvMockDb()
    return ok({ code: 0, data: item, msg: "创建成功" })
  }
  if (path === "/api/sqlite/updateChannel") {
    const id = Number(body.通道号)
    const idx = db.channels.findIndex((c) => c.通道号 === id)
    if (idx === -1) return fail("通道不存在")
    const updated: MockChannel = {
      ...db.channels[idx],
      ...body,
      通道号: id,
      校验位: body.校验位 !== undefined ? Number(body.校验位) : db.channels[idx].校验位
    }
    db.channels[idx] = updated
    if (db.channelStats[id]) {
      db.channelStats[id].state = updated.是否使用 === 1 ? 2 : 1
    }
    savePvMockDb()
    return ok({ code: 0, data: updated, msg: "更新成功" })
  }
  if (path === "/api/sqlite/deleteChannelById") {
    const id = Number(body.id)
    db.channels = db.channels.filter((c) => c.通道号 !== id)
    delete db.channelStats[id]
    savePvMockDb()
    return ok({ code: 0, msg: "删除成功" })
  }

  // ==================== 装置 CRUD ====================
  if (path === "/api/sqlite/getDevices") {
    return ok({ code: 0, data: [...db.devices] })
  }
  if (path === "/api/sqlite/createDevice") {
    const devId = Number(body.装置序号) || nextNumericId(db.devices, "装置序号")
    const tableId = body.点表号 !== undefined && body.点表号 !== null && body.点表号 !== "" ? Number(body.点表号) : null
    const details = tableId ? db.pointDetails[tableId] : undefined
    const item: MockDevice = {
      装置序号: devId,
      装置名称: body.装置名称 || `光伏装置_${devId}`,
      装置地址: Number(body.装置地址) || 1,
      通道号1: Number(body.通道号1) || 1,
      规约号: Number(body.规约号) || 3,
      是否使用: body.是否使用 !== undefined ? Number(body.是否使用) : 1,
      点表号: tableId,
      遥测数: body.遥测数 !== undefined && Number(body.遥测数) > 0 ? Number(body.遥测数) : details?.ycList.length || 0,
      遥信数: body.遥信数 !== undefined && Number(body.遥信数) > 0 ? Number(body.遥信数) : details?.yxList.length || 0,
      遥控数: body.遥控数 !== undefined && Number(body.遥控数) > 0 ? Number(body.遥控数) : details?.ykList.length || 0,
      遥脉数: body.遥脉数 !== undefined && Number(body.遥脉数) > 0 ? Number(body.遥脉数) : details?.ydList.length || 0,
      同步时间间隔: Number(body.同步时间间隔) || 60,
      重试次数: Number(body.重试次数) || 3,
      召全数据间隔: Number(body.召全数据间隔) || 300,
      召电度间隔: Number(body.召电度间隔) || 900,
      等待数据时间: Number(body.等待数据时间) || 1500,
      招收方式: body.招收方式 !== undefined ? Number(body.招收方式) : 0,
      最大通讯错误次数: Number(body.最大通讯错误次数) || 5
    }
    db.devices.push(item)
    ensureDeviceRtdbPoints(item)
    savePvMockDb()
    return ok({ code: 0, data: item, msg: "创建成功" })
  }
  if (path === "/api/sqlite/updateDevice") {
    const id = Number(body.装置序号)
    const idx = db.devices.findIndex((d) => d.装置序号 === id)
    if (idx === -1) return fail("装置不存在")
    const nextTableId =
      body.点表号 !== undefined && body.点表号 !== null && body.点表号 !== "" ? Number(body.点表号) : null
    const prevTableId = db.devices[idx].点表号
    const updated: MockDevice = {
      ...db.devices[idx],
      ...body,
      装置序号: id,
      点表号: nextTableId
    }
    if (nextTableId && nextTableId !== prevTableId && db.pointDetails[nextTableId]) {
      const details = db.pointDetails[nextTableId]
      updated.遥测数 = details.ycList.length
      updated.遥信数 = details.yxList.length
      updated.遥脉数 = details.ydList.length
      updated.遥控数 = details.ykList.length
    }
    db.devices[idx] = updated
    ensureDeviceRtdbPoints(updated)
    savePvMockDb()
    return ok({ code: 0, data: updated, msg: "更新成功" })
  }
  if (path === "/api/sqlite/deleteDeviceById") {
    const id = Number(body.id)
    db.devices = db.devices.filter((d) => d.装置序号 !== id)
    delete db.rtdbPoints[String(id)]
    delete db.forwardConfigs[id]
    db.monitorSubscribe = db.monitorSubscribe.filter((m) => m.装置号 !== id)
    savePvMockDb()
    return ok({ code: 0, msg: "删除成功" })
  }

  // ==================== 点表与四遥点管理 ====================
  if (path === "/api/sqlite/getAllPointDescTable") {
    return ok({ code: 0, data: [...db.pointTables] })
  }
  if (path === "/api/sqlite/createPointTable") {
    const rawId = body.点表号
    const id = !isNaN(Number(rawId)) && rawId !== "" ? Number(rawId) : nextNumericId(db.pointTables, "点表号")
    if (db.pointTables.some((t) => Number(t.点表号) === id)) {
      return fail(`点表号 ${id} 已存在`)
    }
    const item = { 点表号: id, 点表名称: body.点表名称 || `新建点表_${id}` }
    db.pointTables.push(item)
    if (!db.pointDetails[id]) {
      db.pointDetails[id] = { ycList: [], yxList: [], ydList: [], ykList: [] }
    }
    savePvMockDb()
    return ok({ code: 0, data: item, msg: "创建成功" })
  }
  if (path === "/api/sqlite/updatePointTable") {
    const id = Number(body.点表号)
    const idx = db.pointTables.findIndex((t) => Number(t.点表号) === id)
    if (idx === -1) return fail("点表不存在")
    db.pointTables[idx].点表名称 = body.点表名称 || db.pointTables[idx].点表名称
    savePvMockDb()
    return ok({ code: 0, data: db.pointTables[idx], msg: "更新成功" })
  }
  if (path === "/api/sqlite/deletePointTableById") {
    const id = Number(body.id)
    db.pointTables = db.pointTables.filter((t) => Number(t.点表号) !== id)
    delete db.pointDetails[id]
    savePvMockDb()
    return ok({ code: 0, msg: "删除成功" })
  }
  if (path === "/api/sqlite/getAllPointsByTableId") {
    const id = Number(body.id)
    const details = db.pointDetails[id] || { ycList: [], yxList: [], ydList: [], ykList: [] }
    return ok({
      code: 0,
      ycList: [...details.ycList],
      yxList: [...details.yxList],
      ydList: [...details.ydList],
      ykList: [...details.ykList]
    })
  }
  if (path === "/api/sqlite/batchSaveAllPoints") {
    const tableId = Number(body.pointTableId)
    if (!tableId && tableId !== 0) return fail("无效的点表号")
    const ycList = (body.ycList || []).map((p: any) => ({
      遥测点: Number(p.point),
      遥测名称: p.name || "",
      遥测系数: p.factor !== undefined ? Number(p.factor) : 1,
      遥测单位: p.unit || ""
    }))
    const yxList = (body.yxList || []).map((p: any) => ({
      遥信点: Number(p.point),
      遥信名称: p.name || ""
    }))
    const ydList = (body.ydList || []).map((p: any) => ({
      电度点: Number(p.point),
      电度名称: p.name || "",
      电度系数: p.factor !== undefined ? Number(p.factor) : 1,
      电度单位: p.unit || ""
    }))
    const ykList = (body.ykList || []).map((p: any) => ({
      遥控点: Number(p.point),
      遥控名称: p.name || ""
    }))
    db.pointDetails[tableId] = { ycList, yxList, ydList, ykList }

    // 同步绑定此点表的装置测点数与 RTDB 点条目
    for (const dev of db.devices) {
      if (dev.点表号 === tableId) {
        dev.遥测数 = ycList.length
        dev.遥信数 = yxList.length
        dev.遥脉数 = ydList.length
        dev.遥控数 = ykList.length
        ensureDeviceRtdbPoints(dev)
      }
    }
    savePvMockDb()
    return ok({ code: 0, msg: "批量保存成功" })
  }

  // /api/sqlite/getPointsByDeviceId/:type/:deviceId
  const devPointsMatch = path.match(/^\/api\/sqlite\/getPointsByDeviceId\/([^/]+)\/(\d+)$/)
  if (devPointsMatch) {
    const type = devPointsMatch[1]
    const deviceId = Number(devPointsMatch[2])
    const dev = db.devices.find((d) => d.装置序号 === deviceId)
    const details = dev?.点表号 ? db.pointDetails[dev.点表号] : undefined
    if (!details) return ok({ code: 0, data: [] })
    if (type === "yc") return ok({ code: 0, data: [...details.ycList] })
    if (type === "yx") return ok({ code: 0, data: [...details.yxList] })
    if (type === "dd" || type === "yd") return ok({ code: 0, data: [...details.ydList] })
    if (type === "yk") return ok({ code: 0, data: [...details.ykList] })
    return ok({ code: 0, data: [] })
  }

  // ==================== 转发配置 ====================
  const zfGetMatch = path.match(/^\/api\/sqlite\/forward\/get\/([^/]+)\/(\d+)$/)
  if (zfGetMatch) {
    const type = zfGetMatch[1] as keyof MockForwardConfig
    const deviceId = Number(zfGetMatch[2])
    const cfg = db.forwardConfigs[deviceId]
    const list = cfg && cfg[type] ? [...cfg[type]] : []
    return ok({ code: 0, data: list })
  }

  const zfSaveMatch = path.match(/^\/api\/sqlite\/forward\/save\/([^/]+)\/(\d+)$/)
  if (zfSaveMatch) {
    const type = zfSaveMatch[1] as keyof MockForwardConfig
    const deviceId = Number(zfSaveMatch[2])
    if (!db.forwardConfigs[deviceId]) {
      db.forwardConfigs[deviceId] = { zfyc: [], zfyx: [], zfdd: [], zfyk: [] }
    }
    const rawList: any[] = Array.isArray(body.list) ? body.list : []
    if (type === "zfyc") {
      db.forwardConfigs[deviceId].zfyc = rawList.map((item) => ({
        转发遥测号: Number(item.转发遥测号),
        来源装置号: Number(item.srcDeviceId ?? item.来源装置号),
        来源遥测号: Number(item.来源遥测号),
        转发系数: Number(item.factor ?? item.转发系数 ?? 1),
        遥测等级: Number(item.level ?? item.遥测等级 ?? 0)
      }))
    } else if (type === "zfyx") {
      db.forwardConfigs[deviceId].zfyx = rawList.map((item) => ({
        转发遥信号: Number(item.转发遥信号),
        来源装置号: Number(item.srcDeviceId ?? item.来源装置号),
        来源遥信号: Number(item.来源遥信号),
        是否取反: Number(item.invert ?? item.是否取反 ?? 0)
      }))
    } else if (type === "zfdd") {
      db.forwardConfigs[deviceId].zfdd = rawList.map((item) => ({
        转发电度号: Number(item.转发电度号),
        来源装置号: Number(item.srcDeviceId ?? item.来源装置号),
        来源电度号: Number(item.来源电度号),
        转发系数: Number(item.factor ?? item.转发系数 ?? 1)
      }))
    } else if (type === "zfyk") {
      db.forwardConfigs[deviceId].zfyk = rawList.map((item) => ({
        转发遥控号: Number(item.转发遥控号),
        来源装置号: Number(item.srcDeviceId ?? item.来源装置号),
        来源遥控号: Number(item.来源遥控号)
      }))
    }
    savePvMockDb()
    return ok({ code: 0, msg: "保存成功" })
  }

  // ==================== 监控看板订阅 ====================
  if (path === "/api/sqlite/getMonitorYcYxList") {
    const yc: any[] = []
    const yx: any[] = []
    for (const sub of db.monitorSubscribe) {
      const dev = db.devices.find((d) => d.装置序号 === sub.装置号)
      if (!dev) continue
      const details = dev.点表号 ? db.pointDetails[dev.点表号] : undefined
      if (sub.类型 === 0) {
        const pt = details?.ycList.find((p) => p.遥测点 === sub.点号)
        yc.push({
          装置号: dev.装置序号,
          装置名称: dev.装置名称,
          点号: sub.点号,
          测点名称: pt?.遥测名称 || `YC_${sub.点号}`,
          遥测系数: pt?.遥测系数 ?? 1,
          遥测单位: pt?.遥测单位 || "-"
        })
      } else {
        const pt = details?.yxList.find((p) => p.遥信点 === sub.点号)
        yx.push({
          装置号: dev.装置序号,
          装置名称: dev.装置名称,
          点号: sub.点号,
          测点名称: pt?.遥信名称 || `YX_${sub.点号}`
        })
      }
    }
    return ok({ code: 0, data: { yc, yx } })
  }
  if (path === "/api/sqlite/replaceMonitorSubscribe") {
    const list = Array.isArray(body.list) ? body.list : []
    db.monitorSubscribe = list.map((item: any) => ({
      装置号: Number(item.装置号),
      点号: Number(item.点号),
      类型: Number(item.类型)
    }))
    savePvMockDb()
    return ok({ code: 0, msg: "保存成功" })
  }

  // ==================== 历史数据配置与查询 ====================
  if (path === "/api/sqlite/getHisCfg") {
    return ok({ code: 0, data: { ...db.hisCfg } })
  }
  if (path === "/api/sqlite/updateHisCfg") {
    db.hisCfg = {
      ...db.hisCfg,
      used: Number(body.used ?? db.hisCfg.used),
      duration: Number(body.duration ?? db.hisCfg.duration),
      path: body.path !== undefined ? String(body.path) : db.hisCfg.path
    }
    savePvMockDb()
    return ok({ code: 0, data: { ...db.hisCfg }, msg: "更新成功" })
  }
  if (path === "/api/sqlite/QueryYcHistoryData") {
    const rtuno = Number(body.rtuno)
    const ycno = Number(body.ycno)
    const data = generatePvHistoryData(rtuno, ycno, body.startTimeStr || "", body.endTimeStr || "")
    return ok({ code: 0, data })
  }

  // ==================== 实时库 RTDB ====================
  if (path === "/api/rtdb/getChannels") {
    tickPvSimulation()
    const data = db.channels.map((ch) => {
      const stat = db.channelStats[ch.通道号] || { state: 1, rxCnt: 0, txCnt: 0, lastRd: 0, lastWt: 0 }
      return {
        ChanNo: ch.通道号,
        ChanCode: ch.通道名称,
        DevAddr: ch.通道地址,
        EnableFlag: ch.是否使用,
        State: ch.是否使用 === 1 ? stat.state : 1,
        RxTotalFraCnt: stat.rxCnt,
        TxTotalFraCnt: stat.txCnt,
        LastRdTime: stat.lastRd,
        LastWtTime: stat.lastWt
      }
    })
    return ok({ code: 0, data })
  }

  if (path === "/api/rtdb/getDevices") {
    tickPvSimulation()
    const nowSec = Math.floor(Date.now() / 1000)
    const data = db.devices.map((dev) => {
      const chan = db.channels.find((c) => c.通道号 === dev.通道号1)
      const isOnline = dev.是否使用 === 1 && (!chan || chan.是否使用 === 1)
      return {
        RtuNo: dev.装置序号,
        RtuCode: dev.装置名称,
        RtuAddr: dev.装置地址,
        CallType: dev.招收方式,
        UseFlag: dev.是否使用,
        LastRdTime: isOnline ? nowSec - (dev.装置序号 % 4) : 0,
        YcNum: dev.遥测数,
        YxNum: dev.遥信数,
        KwhNum: dev.遥脉数,
        YkNum: dev.遥控数
      }
    })
    return ok({ code: 0, data })
  }

  if (
    path === "/api/rtdb/getAllYcByRtuNo" ||
    path === "/api/rtdb/getAllYxByRtuNo" ||
    path === "/api/rtdb/getAllDdByRtuNo"
  ) {
    tickPvSimulation()
    const rtuNo = Number(query.rtuNo)
    const dev = db.devices.find((d) => d.装置序号 === rtuNo)
    if (!dev) return ok({ code: 0, data: [] })
    ensureDeviceRtdbPoints(dev)
    const devMap = db.rtdbPoints[String(rtuNo)] || {}
    const prefix = path.includes("Yc") ? "yc" : path.includes("Yx") ? "yx" : "dd"
    const count = prefix === "yc" ? dev.遥测数 : prefix === "yx" ? dev.遥信数 : dev.遥脉数
    const list: Array<{ no: number; val: number; setflag: number; changeflag: number }> = []
    for (let i = 0; i < count; i++) {
      const pt = devMap[`${prefix}_${i}`]
      list.push({
        no: i,
        val: pt ? pt.val : 0,
        setflag: pt ? pt.setflag : 0,
        changeflag: pt ? pt.changeflag : 0
      })
    }
    return ok({ code: 0, data: list })
  }

  // /api/rtdb/control/:type/:rtuNo/:pointNo/:val
  const ctrlMatch = path.match(/^\/api\/rtdb\/control\/([^/]+)\/(\d+)\/(\d+)\/(-?\d+(?:\.\d+)?)$/)
  if (ctrlMatch) {
    const ctrlType = ctrlMatch[1]
    const rtuNo = Number(ctrlMatch[2])
    const pointNo = Number(ctrlMatch[3])
    const val = Number(ctrlMatch[4])

    const dev = db.devices.find((d) => d.装置序号 === rtuNo)
    if (!dev) return fail("装置不存在")
    ensureDeviceRtdbPoints(dev)
    const devMap = db.rtdbPoints[String(rtuNo)]

    if (ctrlType === "setyc" || ctrlType === "setyx" || ctrlType === "setdd") {
      const prefix = ctrlType === "setyc" ? "yc" : ctrlType === "setyx" ? "yx" : "dd"
      const key = `${prefix}_${pointNo}`
      const targetVal = prefix === "yx" ? (val ? 1 : 0) : val
      const existing = devMap[key]
      devMap[key] = {
        baseRaw: targetVal,
        oldVal: existing ? existing.val : targetVal,
        val: targetVal,
        setflag: 255,
        changeflag: 255,
        locked: true,
        jitterPct: existing ? existing.jitterPct : 0
      }
      savePvMockDb()
      return ok({ code: 0, msg: "设点成功" })
    }

    if (ctrlType === "ykxz" || ctrlType === "ytxz") {
      return ok({ code: 0, msg: "遥控/遥调预置返校成功" })
    }

    if (ctrlType === "ykexe") {
      // 将遥控点0或对应状态同步到装置的遥信首点，提供真实闭环反馈
      const targetYxKey = devMap[`yx_${pointNo}`] ? `yx_${pointNo}` : "yx_0"
      if (devMap[targetYxKey]) {
        devMap[targetYxKey].oldVal = devMap[targetYxKey].val
        devMap[targetYxKey].val = val ? 1 : 0
        devMap[targetYxKey].changeflag = 255
      }
      savePvMockDb()
      return ok({ code: 0, msg: "遥控执行成功" })
    }

    if (ctrlType === "ytexe") {
      // 遥调执行：若遥测有功点存在，根据目标做仿真反馈
      if (devMap["yc_16"] && dev.点表号 === 3) {
        devMap["yc_16"].oldVal = devMap["yc_16"].val
        devMap["yc_16"].baseRaw = Math.round(val * 10)
        devMap["yc_16"].val = devMap["yc_16"].baseRaw
        devMap["yc_16"].changeflag = 255
      } else if (devMap["yc_9"] && dev.点表号 === 4) {
        devMap["yc_9"].oldVal = devMap["yc_9"].val
        devMap["yc_9"].baseRaw = Math.round(val * 10)
        devMap["yc_9"].val = devMap["yc_9"].baseRaw
        devMap["yc_9"].changeflag = 255
      }
      savePvMockDb()
      return ok({ code: 0, msg: "遥调执行成功" })
    }
  }

  // /api/rtdb/getzfPoint/:type/:rtuNo
  const zfRtdbMatch = path.match(/^\/api\/rtdb\/getzfPoint\/([^/]+)\/(\d+)$/)
  if (zfRtdbMatch) {
    tickPvSimulation()
    const type = zfRtdbMatch[1] as "zfyc" | "zfyx" | "zfdd"
    const rtuNo = Number(zfRtdbMatch[2])
    const cfg = db.forwardConfigs[rtuNo]
    if (!cfg) return ok({ code: 0, data: [] })

    if (type === "zfyc") {
      const list = cfg.zfyc.map((item) => {
        const srcDev = db.devices.find((d) => d.装置序号 === item.来源装置号)
        if (srcDev) ensureDeviceRtdbPoints(srcDev)
        const pt = db.rtdbPoints[String(item.来源装置号)]?.[`yc_${item.来源遥测号}`]
        return {
          YcNo: item.转发遥测号,
          sr_rtuno: item.来源装置号,
          sr_ycno: item.来源遥测号,
          coef: item.转发系数,
          Val: pt ? pt.val : 0,
          OldVal: pt ? pt.oldVal : 0,
          flag: pt?.changeflag === 255 ? 1 : 0
        }
      })
      return ok({ code: 0, data: list })
    }

    if (type === "zfyx") {
      const list = cfg.zfyx.map((item) => {
        const srcDev = db.devices.find((d) => d.装置序号 === item.来源装置号)
        if (srcDev) ensureDeviceRtdbPoints(srcDev)
        const pt = db.rtdbPoints[String(item.来源装置号)]?.[`yx_${item.来源遥信号}`]
        return {
          YxNo: item.转发遥信号,
          sr_rtuno: item.来源装置号,
          sr_yxno: item.来源遥信号,
          freverse: item.是否取反,
          Val: pt ? pt.val : 0,
          OldVal: pt ? pt.oldVal : 0,
          flag: pt?.changeflag === 255 ? 1 : 0
        }
      })
      return ok({ code: 0, data: list })
    }

    if (type === "zfdd") {
      const list = cfg.zfdd.map((item) => {
        const srcDev = db.devices.find((d) => d.装置序号 === item.来源装置号)
        if (srcDev) ensureDeviceRtdbPoints(srcDev)
        const pt = db.rtdbPoints[String(item.来源装置号)]?.[`dd_${item.来源电度号}`]
        return {
          DdNo: item.转发电度号,
          sr_rtuno: item.来源装置号,
          sr_ddno: item.来源电度号,
          coef: item.转发系数,
          Val: pt ? pt.val : 0,
          OldVal: pt ? pt.oldVal : 0,
          flag: pt?.changeflag === 255 ? 1 : 0
        }
      })
      return ok({ code: 0, data: list })
    }
  }

  if (path === "/api/rtdb/sse/updateRealtimeSub") {
    const sessionId = String(body.sessionId || "")
    const points: RealtimeSubPoint[] = Array.isArray(body.points) ? body.points : []
    if (sessionId) {
      setRealtimeSubscription(sessionId, points)
    }
    return ok({ code: 0, msg: "订阅已更新" })
  }

  // ==================== 登录 / 演示表格兼容接口 ====================
  if (path === "/users/login") {
    return ok({ code: 0, data: { token: "asdfghjkl123456789" }, msg: "登录成功" })
  }
  if (path === "/users/info") {
    return ok({ code: 0, data: { username: "admin", roles: ["admin"] } })
  }
  if (path === "/table" || path.startsWith("/table/")) {
    if (method === "get") {
      let list = [...db.demoTable]
      if (query.username) list = list.filter((r) => r.username.includes(query.username))
      if (query.phone) list = list.filter((r) => r.phone.includes(query.phone))
      const currentPage = Number(query.currentPage || 1)
      const size = Number(query.size || 10)
      const start = (currentPage - 1) * size
      return ok({ code: 0, data: { list: list.slice(start, start + size), total: list.length } })
    }
    if (method === "post") {
      const id = String(nextNumericId(db.demoTable, "id"))
      db.demoTable.push({
        id,
        username: body.username || "",
        roles: body.roles || "editor",
        phone: body.phone || "",
        email: body.email || "",
        status: true,
        createTime: new Date().toLocaleString("zh-CN")
      })
      savePvMockDb()
      return ok({ code: 0, msg: "新增成功" })
    }
    if (method === "put") {
      const idx = db.demoTable.findIndex((r) => r.id === String(body.id))
      if (idx !== -1) {
        db.demoTable[idx] = { ...db.demoTable[idx], ...body }
        savePvMockDb()
      }
      return ok({ code: 0, msg: "修改成功" })
    }
    if (method === "delete") {
      const id = path.replace("/table/", "")
      db.demoTable = db.demoTable.filter((r) => r.id !== id)
      savePvMockDb()
      return ok({ code: 0, msg: "删除成功" })
    }
  }

  console.warn(`[TestMode Mock] Unhandled endpoint: ${method.toUpperCase()} ${path}`)
  return ok({ code: 0, data: [], msg: "mock fallback" })
}
