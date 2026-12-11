<template>
  <DesignerView v-if="showDesigner" :dataPoints="datas" @exit="showDesigner = false" />
  <div v-else class="ds-screen">
    <header class="ds-header">
      <div class="hd-left">
        <div class="hd-logo"><div class="hd-logo-inner"></div></div>
        <div>
          <h1 class="hd-title">电力系统运行监控大屏</h1>
          <p class="hd-sub">Power System Monitoring Dashboard</p>
        </div>
      </div>
      <div class="hd-center">
        <div class="hd-time">{{ currentTime }}</div>
        <div class="hd-date">{{ currentDate }}</div>
      </div>
      <div class="hd-right">
        <div class="hd-status"><span class="hd-dot"></span>系统运行正常</div>
        <div class="hd-metrics">
          <span>设备 {{ datas.length }}</span>
          <span style="color:#ef5350">告警 {{ alarms.length }}</span>
        </div>
      </div>
    </header>
    <div class="ds-toolbar">
      <div class="ds-tb-left"><span class="ds-tb-dot"></span><span>{{ currentPageLabel }}</span></div>
      <div class="ds-tb-right">
        <button class="ds-tb-btn" @click="showDesigner = true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          <span>进入设计器</span>
        </button>
      </div>
    </div>
    <main class="ds-body">
      <section class="ds-left">
        <div class="ds-panel">
          <div class="pnl-hd"><span class="pnl-dot"></span>运行概览</div>
          <div class="pnl-bd"><div class="kpi-g">
            <div v-for="k in kpis" :key="k.key" class="kpi-c">
              <div class="kpi-icon" :style="{ background: k.bg }" v-html="k.icon"></div>
              <div class="kpi-info">
                <div class="kpi-lbl">{{ k.label }}</div>
                <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-u">{{ k.unit }}</span></div>
              </div>
            </div>
          </div></div>
        </div>
        <div class="ds-panel">
          <div class="pnl-hd"><span class="pnl-dot"></span>系统负载率</div>
          <div class="pnl-bd" style="padding:0"><div ref="gaugeRef" style="height:155px;width:100%"></div></div>
        </div>
        <div class="ds-panel">
          <div class="pnl-hd"><span class="pnl-dot"></span>综合状态</div>
          <div class="pnl-bd" style="padding:0"><div ref="radarRef" style="height:155px;width:100%"></div></div>
        </div>
      </section>
      <section class="ds-center">
        <div class="ds-panel" style="flex:1;display:flex;flex-direction:column">
          <div class="pnl-hd"><span class="pnl-dot"></span>电力系统主接线图</div>
          <div class="pnl-bd" style="flex:1;padding:0;display:flex;flex-direction:column">
            <div ref="topoRef" style="flex:1;min-height:200px;position:relative"></div>
            <div class="topo-legend-bar">
              <span><i style="background:#4fc3f7"></i>运行</span>
              <span><i style="background:#ff9800"></i>预警</span>
              <span><i style="background:#ef5350"></i>告警</span>
            </div>
          </div>
        </div>
        <div class="ds-panel">
          <div class="pnl-hd"><span class="pnl-dot"></span>实时趋势</div>
          <div class="pnl-bd" style="padding:0"><div ref="lineRef" style="height:160px;width:100%"></div></div>
        </div>
      </section>
      <section class="ds-right">
        <div class="ds-panel">
          <div class="pnl-hd"><span class="pnl-dot"></span>设备列表</div>
          <div class="pnl-bd" style="padding:0">
            <div class="dev-scroll">
              <div v-for="d in datas" :key="d.key" class="dev-row" @click="selDev = d">
                <span class="dev-s" :style="{ background: getSC(d) }"></span>
                <div class="dev-info"><span class="dev-n">{{ d.name }}</span><span class="dev-k">{{ d.key }}</span></div>
                <span class="dev-v" :style="{ color: getSC(d) }">{{ getFV(d) }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="ds-panel">
          <div class="pnl-hd"><span class="pnl-dot"></span>实时告警<span v-if="alarms.length" class="alarm-badge">{{ alarms.length }}</span></div>
          <div class="pnl-bd" style="padding:0">
            <div class="alarm-scroll">
              <div v-for="a in alarms" :key="a.id" class="alarm-r" :class="a.level">
                <span>{{ a.level==="critical" ? "&#x1F534;" : "&#x1F7E3;" }}</span>
                <div class="alarm-info"><span class="alarm-msg">{{ a.msg }}</span><span class="alarm-t">{{ a.time }}</span></div>
              </div>
              <div v-if="!alarms.length" class="alarm-empty">暂无告警</div>
            </div>
          </div>
        </div>
        <div class="ds-panel">
          <div class="pnl-hd"><span class="pnl-dot"></span>系统信息</div>
          <div class="pnl-bd">
            <div class="sys-row"><span>运行时长</span><span class="sys-up">{{ uptime }}</span></div>
            <div class="sys-row"><span>数据点</span><span>{{ datas.length }}</span></div>
            <div class="sys-row"><span>刷新频率</span><span>1s</span></div>
            <div class="sys-row"><span>状态</span><span style="color:#22c55e">运行中</span></div>
          </div>
        </div>
      </section>
    </main>
    <div class="modal-ov" v-if="selDev" @click.self="selDev = null">
      <div class="modal-box">
        <div class="modal-hd"><span class="modal-dot"></span>{{ selDev.name }}<button class="modal-x" @click="selDev = null">&#x2715;</button></div>
        <div class="modal-bd">
          <div class="modal-detail">
            <div class="modal-r"><label>数据键</label><span>{{ selDev.key }}</span></div>
            <div class="modal-r"><label>当前值</label><span :style="{color:getSC(selDev)}">{{ getFV(selDev) }}</span></div>
            <div class="modal-r"><label>范围</label><span>{{ selDev.min }} ~ {{ selDev.max }} {{ selDev.unit }}</span></div>
            <div class="modal-r"><label>单位</label><span>{{ selDev.unit || "--" }}</span></div>
            <div class="modal-r"><label>预警值</label><span style="color:#f59e0b">{{ selDev.warnHigh }}</span></div>
            <div class="modal-r"><label>告警值</label><span style="color:#ef5350">{{ selDev.alarmHigh }}</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, computed } from "vue"
import * as echarts from "echarts"
import { Leafer, Rect, Ellipse, Line, Text, Path, Group } from "leafer-ui"
import { type DataPoint } from "./types"
import { tickPoints, getStatusColor, formatValue, clonePoints } from "./powerData"
import DesignerView from "./DesignerView.vue"
const uid = () => Math.random().toString(36).slice(2, 10)

// ===== State =====
const showDesigner = ref(false)
const datas = ref<DataPoint[]>(clonePoints())
let frame = 0
let tickTimer: any

// ===== Header =====
const currentTime = ref("")
const currentDate = ref("")
function updateClock() {
  const d = new Date()
  currentTime.value = d.toLocaleTimeString("zh-CN", { hour12: false })
  currentDate.value = d.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", weekday: "long" })
}

// ===== Computed =====
const alarms = computed(() => {
  const result: { level: string; msg: string; time: string; id: string }[] = []
  datas.value.forEach(p => {
    const ts = new Date().toLocaleTimeString("zh-CN", { hour12: false })
    if (p.value >= p.alarmHigh) result.push({ level: "critical", msg: `${p.name} 超高: ${p.value}${p.unit}`, time: ts, id: uid() + ts })
    else if (p.value >= p.warnHigh) result.push({ level: "warning", msg: `${p.name} 偏高: ${p.value}${p.unit}`, time: ts, id: uid() + ts })
  })
  return result.slice(-20)
})
const selDev = ref<DataPoint | null>(null)
const currentPageLabel = ref("主接线图监控")

// ===== Helpers =====
function getSC(pt: DataPoint | null): string { return getStatusColor(pt) }
function getFV(pt: DataPoint | null): string { return formatValue(pt) }
function findPt(list: DataPoint[], key: string): DataPoint | null { return list.find(p => p.key === key) || null }
function getVal(list: DataPoint[], key: string): number { const p = list.find(dp => dp.key === key); return p ? p.value : 0 }

// ===== KPIs =====
const kpis = computed(() => {
  const d = datas.value
  return [
    { key: "load.rate", label: "系统负载率", value: getVal(d, "load.rate"), unit: "%", color: getSC(findPt(d, "load.rate")), bg: "linear-gradient(135deg,rgba(79,195,247,.15),rgba(21,101,192,.1))", icon: "⚡" },
    { key: "busbar.freq", label: "系统频率", value: getVal(d, "busbar.freq"), unit: "Hz", color: "#4fc3f7", bg: "linear-gradient(135deg,rgba(0,230,118,.12),rgba(0,200,83,.05))", icon: "〰" },
    { key: "transformer.p", label: "总有功", value: getVal(d, "transformer.p") + getVal(d, "transformer2.p"), unit: "MW", color: "#7c4dff", bg: "linear-gradient(135deg,rgba(124,77,255,.12),rgba(81,45,168,.05))", icon: "📈" },
    { key: "breaker.ia", label: "总电流", value: getVal(d, "breaker.ia"), unit: "A", color: getSC(findPt(d, "breaker.ia")), bg: "linear-gradient(135deg,rgba(255,152,0,.12),rgba(230,81,0,.05))", icon: "🔌" },
    { key: "busbar.pf", label: "功率因数", value: getVal(d, "busbar.pf"), unit: "", color: "#4caf50", bg: "linear-gradient(135deg,rgba(76,175,80,.12),rgba(27,94,32,.05))", icon: "◉" },
    { key: "env.temp", label: "环境温度", value: getVal(d, "env.temp"), unit: "°C", color: getSC(findPt(d, "env.temp")), bg: "linear-gradient(135deg,rgba(239,83,80,.12),rgba(183,28,28,.05))", icon: "🌡" },
  ]
})

// ===== ECharts =====
const gaugeRef = ref<HTMLDivElement>()
const radarRef = ref<HTMLDivElement>()
const lineRef = ref<HTMLDivElement>()
let gaugeChart: any = null
let radarChart: any = null
let lineChart: any = null

function initECharts() {
  if (gaugeRef.value && !gaugeChart) {
    gaugeChart = echarts.init(gaugeRef.value)
    gaugeChart.setOption({
      series: [{ type: "gauge", startAngle: 220, endAngle: -40, min: 0, max: 100, axisLine: { lineStyle: { width: 8, color: [[0.85, "#22c55e"], [0.93, "#f59e0b"], [1, "#ef4444"]] } }, pointer: { length: "60%", width: 4, itemStyle: { color: "#4fc3f7" } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { color: "#556677", fontSize: 8, distance: 5 }, detail: { show: false }, title: { offsetCenter: [0, "70%"], fontSize: 10, color: "#8899aa" } }]
    })
  }
  if (radarRef.value && !radarChart) {
    radarChart = echarts.init(radarRef.value)
    radarChart.setOption({
      radar: { indicator: [{ name: "电压", max: 3 }, { name: "电流", max: 3 }, { name: "频率", max: 3 }, { name: "功率", max: 3 }, { name: "温度", max: 3 }, { name: "负载", max: 3 }], radius: "60%", axisName: { color: "#8899aa", fontSize: 8 }, splitArea: { areaStyle: { color: ["rgba(79,195,247,.02)", "rgba(79,195,247,.04)"] } }, axisLine: { lineStyle: { color: "rgba(79,195,247,.08)" } }, splitLine: { lineStyle: { color: "rgba(79,195,247,.06)" } } },
      series: [{ type: "radar", data: [{ value: [2.5, 2.2, 2.8, 2, 2.3, 2.6], areaStyle: { color: "rgba(79,195,247,.12)" }, lineStyle: { color: "#4fc3f7" }, itemStyle: { color: "#4fc3f7" } }] }]
    })
  }
  if (lineRef.value && !lineChart) {
    lineChart = echarts.init(lineRef.value)
    lineChart.setOption({
      grid: { left: 30, right: 8, top: 10, bottom: 18 }, tooltip: { trigger: "axis" },
      xAxis: { type: "category", data: [], axisLabel: { color: "#556677", fontSize: 8 }, axisLine: { lineStyle: { color: "rgba(79,195,247,.08)" } }, splitLine: { show: false } },
      yAxis: { type: "value", splitLine: { lineStyle: { color: "rgba(79,195,247,.04)" } }, axisLabel: { color: "#556677", fontSize: 8 } },
      series: [
        { name: "电压", type: "line", smooth: true, symbol: "none", lineStyle: { width: 1.5, color: "#4fc3f7" }, areaStyle: { color: "rgba(79,195,247,.06)" }, data: [] },
        { name: "负载", type: "line", smooth: true, symbol: "none", lineStyle: { width: 1.5, color: "#7c4dff" }, areaStyle: { color: "rgba(124,77,255,.06)" }, data: [] }
      ]
    })
  }
}

function updateECharts() {
  const d = datas.value
  const loadPt = findPt(d, "load.rate")
  if (gaugeChart) {
    gaugeChart.setOption({ series: [{ data: [{ value: loadPt ? loadPt.value : 0, title: { text: loadPt ? loadPt.value + "%" : "--" } }] }] })
  }
  if (radarChart) {
    const ua = findPt(d, "busbar.u.a"); const ia = findPt(d, "breaker.ia"); const freq = findPt(d, "busbar.freq")
    const tp = findPt(d, "transformer.p"); const temp = findPt(d, "env.temp"); const lr = findPt(d, "load.rate")
    radarChart.setOption({ series: [{ data: [{ value: [ua ? (ua.value / ua.max) * 3 : 1.5, ia ? (ia.value / ia.max) * 3 : 1.5, freq ? ((freq.value - freq.min) / (freq.max - freq.min)) * 3 : 1.5, tp ? (tp.value / tp.max) * 3 : 1.5, temp ? (temp.value / temp.max) * 3 : 1.5, lr ? (lr.value / lr.max) * 3 : 1.5] }] }] })
  }
  if (lineChart) {
    const len = lineData.length
    const labels = lineData.slice(-20).map((_, i) => `${(i + 1) * 5}s`)
    lineChart.setOption({ xAxis: { data: labels.length ? labels : [""] }, series: [{ data: lineData.slice(-20).map(d => d.voltage) }, { data: lineData.slice(-20).map(d => d.load) }] })
  }
}

// ===== Topology =====
const topoRef = ref<HTMLDivElement>()
const lineData: { voltage: number; load: number }[] = []
let topoLeafer: Leafer | null = null

function buildTopology() {
  if (!topoRef.value) return
  if (topoLeafer) { try { topoLeafer.destroy() } catch {}; topoLeafer = null }
  const w = topoRef.value.clientWidth || 600
  const h = topoRef.value.clientHeight || 300
  topoLeafer = new Leafer({ view: topoRef.value, width: w, height: h, fill: "transparent" })
  const d = datas.value
  const half = Math.floor(w / 2)
  const topY = 35

  topoLeafer.add(new Rect({ x: 50, y: topY, width: Math.max(w - 100, 100), height: 5, fill: "#4fc3f7", cornerRadius: 2, name: "busbar" }))
  topoLeafer.add(new Text({ text: "110kV 母线", fontSize: 10, fill: "#8899aa", x: half - 35, y: topY - 16, width: 80, textAlign: "center", name: "busLabel" }))

  const feeders = [{ label: "进线", x: half - 100, data: findPt(d, "busbar.u.a"), unit: "kV" }, { label: "1#主变", x: half - 20, data: findPt(d, "transformer.p"), unit: "MW" }, { label: "2#主变", x: half + 60, data: findPt(d, "transformer2.p"), unit: "MW" }, { label: "出线", x: half + 140, data: findPt(d, "breaker.ib"), unit: "A" }]

  feeders.forEach((f, i) => {
    const x = f.x; const y1 = topY + 5
    topoLeafer!.add(new Line({ points: [x, y1, x, y1 + 55], stroke: "rgba(79,195,247,0.2)", strokeWidth: 1.5, name: "line-" + i }))

    const bx = x - 12, by = y1 + 12
    const bg = new Group({ x: bx, y: by, name: "breaker-" + i })
    bg.add(new Rect({ width: 24, height: 24, fill: "rgba(76,175,80,0.05)", stroke: "#4caf50", strokeWidth: 1.5, cornerRadius: 3 }))
    bg.add(new Line({ points: [5, 5, 19, 19], stroke: "#4caf50", strokeWidth: 1.5 }))
    bg.add(new Line({ points: [19, 5, 5, 19], stroke: "#4caf50", strokeWidth: 1.5 }))
    topoLeafer!.add(bg)

    topoLeafer!.add(new Text({ text: f.label, fontSize: 9, fill: "#94a3b8", x: x - 20, y: y1 + 40, width: 40, textAlign: "center", name: "flabel-" + i }))
    if (f.data) {
      const valColor = getSC(f.data)
      topoLeafer!.add(new Text({ text: f.data.value + f.unit, fontSize: 9, fill: valColor, x: x - 25, y: y1 + 52, width: 50, textAlign: "center", name: "fval-" + i }))
    }
  })

  const tx = half - 25, ty = topY + 80
  const tg = new Group({ x: tx, y: ty, name: "transformer-main" })
  tg.add(new Ellipse({ x: 0, y: 0, width: 50, height: 50, fill: "rgba(124,77,255,0.05)", stroke: "#7c4dff", strokeWidth: 1.5, name: "outer" }))
  tg.add(new Ellipse({ x: 7, y: 7, width: 36, height: 36, fill: "transparent", stroke: "#7c4dff", strokeWidth: 1.5, name: "inner" }))
  tg.add(new Ellipse({ x: 21, y: 21, width: 8, height: 8, fill: "#7c4dff", name: "dot" }))
  const tTemp = findPt(d, "transformer.t")
  if (tTemp) tg.add(new Text({ text: tTemp.value + "°C", fontSize: 9, fill: getSC(tTemp), x: 8, y: 52, width: 34, textAlign: "center", name: "temp" }))
  topoLeafer.add(tg)

  const gx = half + 80, gy = topY + 80
  const gg = new Group({ x: gx, y: gy, name: "ground-switch" })
  gg.add(new Line({ points: [10, 0, 10, 15], stroke: "#8899aa", strokeWidth: 1.5 }))
  gg.add(new Line({ points: [0, 15, 20, 15], stroke: "#8899aa", strokeWidth: 1.5 }))
  gg.add(new Line({ points: [10, 15, 18, 2], stroke: "#4caf50", strokeWidth: 2 }))
  const gStat = findPt(d, "grounding.status")
  if (gStat) gg.add(new Text({ text: gStat.value >= 1 ? "合" : "分", fontSize: 9, fill: "#8899aa", x: 3, y: 18, width: 14, textAlign: "center", name: "gstatus" }))
  topoLeafer.add(gg)

  const ss = [{ label: "I母电压", key: "busbar.u.a", x: 30, y: ty + 80 }, { label: "系统频率", key: "busbar.freq", x: half - 50, y: ty + 80 }, { label: "功率因数", key: "busbar.pf", x: half + 50, y: ty + 80 }]
  ss.forEach(s => {
    const pt = findPt(d, s.key)
    const sg = new Group({ x: s.x, y: s.y, name: "sensor-" + s.key })
    sg.add(new Rect({ width: 90, height: 36, fill: "rgba(17,24,39,0.4)", stroke: "rgba(79,195,247,0.15)", strokeWidth: 1, cornerRadius: 3, name: "bg" }))
    sg.add(new Text({ text: s.label, fontSize: 9, fill: "#94a3b8", x: 6, y: 3, width: 78, height: 14, name: "slabel" }))
    sg.add(new Text({ text: pt ? getFV(pt) : "--", fontSize: 13, fontWeight: "bold", fill: pt ? getSC(pt) : "#556677", x: 6, y: 18, width: 78, height: 16, textAlign: "right", name: "sval" }))
    topoLeafer!.add(sg)
  })
}

// ===== Uptime =====
const startTime = Date.now()
const uptime = ref("00:00:00")

// ===== Lifecycle =====
onMounted(() => {
  updateClock()
  nextTick(() => {
    initECharts()
    buildTopology()
    const onResize = () => {
      try { gaugeChart?.resize() } catch {}; try { radarChart?.resize() } catch {}; try { lineChart?.resize() } catch {}
      buildTopology()
    }
    window.addEventListener("resize", onResize)
    tickTimer = setInterval(() => {
      frame++
      datas.value = tickPoints(clonePoints(), frame)
      updateECharts()
      const u = findPt(datas.value, "busbar.u.a"); const l = findPt(datas.value, "load.rate")
      lineData.push({ voltage: u ? u.value : 0, load: l ? l.value : 0 })
      if (lineData.length > 40) lineData.splice(0, lineData.length - 40)
      buildTopology()
      const elapsed = Math.floor((Date.now() - startTime) / 1000)
      uptime.value = String(Math.floor(elapsed / 3600)).padStart(2, "0") + ":" + String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0") + ":" + String(elapsed % 60).padStart(2, "0")
    }, 1000)
    setInterval(updateClock, 1000)
  })
})

onUnmounted(() => {
  clearInterval(tickTimer)
  if (topoLeafer) { try { topoLeafer.destroy() } catch {} }
  try { gaugeChart?.dispose() } catch {}; try { radarChart?.dispose() } catch {}; try { lineChart?.dispose() } catch {}
})
</script>

<style scoped>
.ds-screen { display: flex; flex-direction: column; height: 100%; background: linear-gradient(135deg, #060b18 0%, #0a1628 50%, #060b18 100%); color: #c8d6e5; font-family: "Microsoft YaHei","PingFang SC",sans-serif; position: relative; }
.ds-screen::before { content: ""; position: absolute; inset: 0; background: radial-gradient(ellipse at 20% 20%, rgba(79,195,247,.03) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, rgba(124,77,255,.02) 0%, transparent 60%); pointer-events: none; }
.ds-header { display: flex; align-items: center; padding: 8px 14px 6px; border-bottom: 1px solid rgba(79,195,247,.06); background: linear-gradient(90deg, rgba(79,195,247,.03), transparent 60%); flex-shrink: 0; position: relative; z-index: 1; }
.hd-left { display: flex; align-items: center; gap: 10px; }
.hd-logo { width: 32px; height: 32px; border-radius: 6px; background: linear-gradient(135deg, rgba(79,195,247,.15), rgba(79,195,247,.05)); border: 1px solid rgba(79,195,247,.12); display: flex; align-items: center; justify-content: center; }
.hd-logo-inner { width: 16px; height: 16px; border-radius: 50%; border: 2px solid #4fc3f7; box-shadow: 0 0 8px rgba(79,195,247,.3); }
.hd-title { font-size: 14px; font-weight: 700; margin: 0; letter-spacing: 3px; background: linear-gradient(90deg, #4fc3f7, #7c4dff); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.hd-sub { font-size: 9px; color: #556677; margin: 0; letter-spacing: 1px; }
.hd-center { flex: 1; text-align: center; }
.hd-time { font-size: 22px; font-weight: 700; color: #e0e6ed; letter-spacing: 2px; font-family: "Courier New", monospace; }
.hd-date { font-size: 10px; color: #556677; margin-top: 1px; }
.hd-right { text-align: right; flex-shrink: 0; }
.hd-status { display: flex; align-items: center; justify-content: flex-end; gap: 4px; font-size: 10px; color: #22c55e; margin-bottom: 2px; }
.hd-dot { width: 5px; height: 5px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 6px rgba(34,197,94,.5); animation: pulse 2s infinite; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .4; } }
.hd-metrics { display: flex; gap: 10px; font-size: 10px; color: #8899aa; }
.ds-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 3px 14px; border-bottom: 1px solid rgba(79,195,247,.03); flex-shrink: 0; position: relative; z-index: 1; }
.ds-tb-left { display: flex; align-items: center; gap: 6px; font-size: 10px; color: #8899aa; }
.ds-tb-dot { width: 3px; height: 11px; background: #4fc3f7; border-radius: 2px; flex-shrink: 0; box-shadow: 0 0 6px rgba(79,195,247,.4); }
.ds-tb-right { display: flex; gap: 6px; }
.ds-tb-btn { display: flex; align-items: center; gap: 4px; padding: 3px 12px; border-radius: 4px; font-size: 10px; cursor: pointer; border: 1px solid rgba(79,195,247,.12); color: #c8d6e5; background: rgba(79,195,247,.04); transition: all .2s; user-select: none; }
.ds-tb-btn:hover { background: rgba(79,195,247,.08); border-color: rgba(79,195,247,.2); }
.ds-body { flex: 1; display: flex; gap: 6px; padding: 6px 10px 10px; overflow: hidden; min-height: 0; position: relative; z-index: 1; }
.ds-left { width: 280px; flex-shrink: 0; display: flex; flex-direction: column; gap: 6px; overflow: hidden; }
.ds-center { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; overflow: hidden; }
.ds-right { width: 260px; flex-shrink: 0; display: flex; flex-direction: column; gap: 6px; overflow: hidden; }
.ds-panel { position: relative; background: linear-gradient(135deg, rgba(15,23,42,.85), rgba(10,18,34,.95)); border: 1px solid rgba(79,195,247,.06); border-radius: 4px; overflow: hidden; flex-shrink: 0; }
.pnl-hd { display: flex; align-items: center; gap: 6px; padding: 5px 10px; font-size: 10px; font-weight: 600; color: #c8d6e5; border-bottom: 1px solid rgba(79,195,247,.03); background: linear-gradient(90deg, rgba(79,195,247,.03), transparent); letter-spacing: 1px; }
.pnl-dot { width: 3px; height: 11px; background: #4fc3f7; border-radius: 2px; flex-shrink: 0; box-shadow: 0 0 6px rgba(79,195,247,.4); }
.pnl-bd { padding: 6px; flex: 1; overflow: hidden; }
.kpi-g { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
.kpi-c { display: flex; align-items: center; gap: 8px; background: linear-gradient(135deg, rgba(255,255,255,.015), rgba(255,255,255,.005)); border: 1px solid rgba(255,255,255,.02); border-radius: 4px; padding: 6px 8px; }
.kpi-icon { width: 26px; height: 26px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 13px; flex-shrink: 0; }
.kpi-info { flex: 1; min-width: 0; }
.kpi-lbl { font-size: 9px; color: #556677; margin-bottom: 1px; }
.kpi-val { font-size: 18px; font-weight: 700; line-height: 1; }
.kpi-u { font-size: 9px; color: #556677; margin-left: 2px; }
.topo-legend-bar { display: flex; gap: 12px; padding: 2px 10px; border-top: 1px solid rgba(79,195,247,.03); background: rgba(0,0,0,.15); font-size: 9px; color: #8899aa; flex-shrink: 0; }
.topo-legend-bar i { display: inline-block; width: 5px; height: 5px; border-radius: 50%; margin-right: 3px; }
.dev-scroll { height: 150px; overflow-y: auto; }
.dev-row { display: flex; align-items: center; gap: 6px; padding: 3px 10px; cursor: pointer; border-bottom: 1px solid rgba(255,255,255,.015); transition: background .12s; }
.dev-row:hover { background: rgba(79,195,247,.03); }
.dev-s { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; box-shadow: 0 0 3px currentColor; }
.dev-info { flex: 1; min-width: 0; }
.dev-n { display: block; font-size: 10px; color: #e0e6ed; }
.dev-k { display: block; font-size: 8px; color: #556677; margin-top: 1px; }
.dev-v { font-size: 10px; font-weight: 600; white-space: nowrap; }
.alarm-scroll { height: 110px; overflow-y: auto; }
.alarm-r { display: flex; gap: 5px; padding: 3px 10px; align-items: flex-start; border-bottom: 1px solid rgba(255,255,255,.015); font-size: 10px; }
.alarm-r.critical { background: rgba(239,68,68,.04); }
.alarm-r.warning { background: rgba(245,158,11,.03); }
.alarm-info { flex: 1; min-width: 0; }
.alarm-msg { display: block; color: #e0e6ed; line-height: 1.3; }
.alarm-t { display: block; font-size: 8px; color: #556677; margin-top: 1px; }
.alarm-empty { text-align: center; padding: 14px; font-size: 10px; color: #556677; }
.alarm-badge { background: #ef5350; color: #fff; font-size: 8px; padding: 1px 5px; border-radius: 6px; line-height: 1.3; margin-left: auto; }
.sys-row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 10px; border-bottom: 1px solid rgba(255,255,255,.015); }
.sys-row:last-child { border-bottom: none; }
.sys-row span:first-child { color: #556677; }
.sys-up { font-family: "Courier New",monospace; color: #4fc3f7; letter-spacing: 1px; }
.modal-ov { position: fixed; inset: 0; background: rgba(0,0,0,.7); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(3px); }
.modal-box { background: linear-gradient(135deg,#0f172a,#0a1222); border: 1px solid rgba(79,195,247,.12); border-radius: 8px; width: 420px; max-height: 85vh; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,.5); }
.modal-hd { display: flex; align-items: center; gap: 8px; padding: 10px 16px; border-bottom: 1px solid rgba(79,195,247,.06); font-size: 13px; font-weight: 600; color: #c8d6e5; background: linear-gradient(90deg,rgba(79,195,247,.04),transparent); }
.modal-dot { width: 3px; height: 13px; background: #4fc3f7; border-radius: 2px; box-shadow: 0 0 6px rgba(79,195,247,.4); }
.modal-x { margin-left: auto; background: none; border: none; color: #556677; cursor: pointer; font-size: 14px; padding: 2px 6px; border-radius: 4px; }
.modal-x:hover { background: rgba(255,255,255,.04); color: #e0e6ed; }
.modal-bd { padding: 12px; }
.modal-detail { margin: 6px 0; }
.modal-r { display: flex; justify-content: space-between; padding: 3px 0; font-size: 11px; border-bottom: 1px solid rgba(255,255,255,.02); }
.modal-r:last-child { border-bottom: none; }
.modal-r label { color: #556677; }
::-webkit-scrollbar { width: 3px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(79,195,247,.06); border-radius: 2px; }
</style>