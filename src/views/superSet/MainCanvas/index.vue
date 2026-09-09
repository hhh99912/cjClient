<template>
  <div class="main-canvas-app">
    <!-- 顶部工具栏 -->
    <header class="topbar">
      <div class="brand">
        <div class="brand-mark">S</div>
        <div>
          <strong>SCADA 主画布</strong>
          <span>{{ instances.length }} 个图元</span>
        </div>
      </div>

      <div class="toolbar">
        <button class="tb-btn" :class="{ active: currentTool === 'select' }" @click="setTool('select')">选择</button>
        <button class="tb-btn" :class="{ active: currentTool === 'rect' }" @click="setTool('rect')">矩形</button>
        <button class="tb-btn" :class="{ active: currentTool === 'circle' }" @click="setTool('circle')">圆形</button>
        <button class="tb-btn" :class="{ active: currentTool === 'line' }" @click="setTool('line')">线条</button>
        <button class="tb-btn danger" :disabled="!selectedInstance" @click="deleteSelectedInstance">删除</button>
        <span class="tb-divider"></span>
        <button class="tb-btn" @click="zoomIn">放大</button>
        <button class="tb-btn" @click="zoomOut">缩小</button>
        <button class="tb-btn" @click="resetView">重置</button>
        <span class="tb-divider"></span>
        <button class="tb-btn" :class="{ active: dataRunning }" @click="toggleData">
          {{ dataRunning ? "⏸ 暂停" : "▶ 运行" }}
        </button>
      </div>

      <div class="mode-switch">
        <button :class="{ active: editMode }" @click="editMode = true">编辑</button>
        <button :class="{ active: !editMode }" @click="editMode = false">运行</button>
      </div>
    </header>

    <div class="workspace">
      <!-- 左侧图元库 -->
      <aside class="left-panel">
        <div class="panel-title">图元库</div>
        <div class="palette-list">
          <div
            v-for="symbol in symbolLibrary"
            :key="symbol.id"
            class="palette-item"
            draggable="true"
            @dragstart="onSymbolDragStart($event, symbol)"
          >
            <div class="palette-thumb">
              <span>{{ symbol.name.charAt(0) }}</span>
            </div>
            <div class="palette-info">
              <strong>{{ symbol.name }}</strong>
              <small>{{ symbol.category }}</small>
            </div>
          </div>
        </div>

        <!-- 数据源 -->
        <div class="panel-section">
          <div class="panel-title">数据源</div>
          <div class="data-list">
            <div v-for="point in dataPoints" :key="point.key" class="data-item">
              <span class="status-dot" :style="{ background: getDataColor(point.value) }"></span>
              <div>
                <strong>{{ point.name }}</strong>
                <small>{{ point.key }}</small>
              </div>
              <b>{{ point.value }}{{ point.unit }}</b>
            </div>
          </div>
        </div>
      </aside>

      <!-- 画布 -->
      <section class="canvas-section">
        <div class="canvas-header-bar">
          <span>{{ editMode ? "编辑模式" : "运行模式" }}</span>
          <span>FPS: {{ fps }}</span>
        </div>
        <div
          ref="canvasEl"
          class="main-canvas"
          @dragover.prevent
          @drop="onDrop"
          @mousedown="onCanvasMouseDown"
          @mousemove="onCanvasMouseMove"
          @mouseup="onCanvasMouseUp"
        ></div>
      </section>

      <!-- 右侧属性 -->
      <aside class="right-panel">
        <div class="panel-title">属性</div>
        <div v-if="selectedInstance" class="props-form">
          <label>图元名称</label>
          <input v-model="inspector.name" @input="applyInstanceProps" />
          <label>X</label>
          <input v-model.number="inspector.x" type="number" @input="applyInstanceProps" />
          <label>Y</label>
          <input v-model.number="inspector.y" type="number" @input="applyInstanceProps" />
          <label>旋转</label>
          <input v-model.number="inspector.rotation" type="number" @input="applyInstanceProps" />

          <div class="panel-title" style="margin-top: 12px">数据绑定</div>
          <div v-for="(bind, idx) in inspector.bindings" :key="idx" class="bind-row">
            <label>{{ bind.configId }}</label>
            <select v-model="bind.dataKey" @change="applyInstanceProps">
              <option value="">不绑定</option>
              <option v-for="dp in dataPoints" :key="dp.key" :value="dp.key">
                {{ dp.name }}
              </option>
            </select>
          </div>
        </div>
        <div v-else class="empty-state">点击图元进行编辑</div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount, nextTick, shallowRef } from "vue"
import { App, Rect, Ellipse, Line, PointerEvent, DragEvent, Platform } from "leafer-ui"
import "@leafer-in/editor"
import "@leafer-in/viewport"

// ========== 画布 ==========
const canvasEl = ref(null)
const appRef = shallowRef(null)
const instances = ref([])
const selectedInstance = shallowRef(null)
const editMode = ref(true)
const currentTool = ref("select")
const dataRunning = ref(true)
const fps = ref(0)

// ========== 图元库 ==========
const symbolLibrary = ref([])

// ========== 数据点 ==========
const dataPoints = ref([
  { key: "plant.temp", name: "温度", value: 45, unit: "°C" },
  { key: "plant.pressure", name: "压力", value: 2.3, unit: "MPa" },
  { key: "plant.flow", name: "流量", value: 120, unit: "m³/h" },
  { key: "plant.level", name: "液位", value: 78, unit: "%" },
  { key: "plant.speed", name: "转速", value: 1480, unit: "rpm" }
])

// ========== 绘制状态 ==========
let isDrawing = false
let drawStartPoint = null
let drawElement = null

// ========== 属性面板 ==========
const inspector = reactive({
  name: "",
  x: 0,
  y: 0,
  rotation: 0,
  bindings: []
})

// ========== 动画循环 ==========
let rafId = 0
let lastDataTick = 0
let lastFpsTick = performance.now()
let fpsFrames = 0

// ========== 初始化 ==========
onMounted(async () => {
  await nextTick()
  loadSymbolLibrary()
  createApp()
  rafId = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
})

function createApp() {
  appRef.value = new App({
    view: canvasEl.value,
    width: canvasEl.value.clientWidth,
    height: canvasEl.value.clientHeight,
    fill: "#1a1a2e",
    editor: { buttonsFixed: true }
  })
}

function loadSymbolLibrary() {
  // 从 localStorage 加载
  const saved = localStorage.getItem("symbols")
  if (saved) {
    symbolLibrary.value = JSON.parse(saved)
  }

  // 添加一些默认图元
  if (symbolLibrary.value.length === 0) {
    symbolLibrary.value = [
      { id: "default_pump", name: "泵", category: "equipment", width: 80, height: 80 },
      { id: "default_valve", name: "阀门", category: "pipeline", width: 60, height: 60 },
      { id: "default_tank", name: "储罐", category: "equipment", width: 120, height: 100 },
      { id: "default_sensor", name: "传感器", category: "instrument", width: 40, height: 40 }
    ]
  }
}

// ========== 拖拽图元到画布 ==========
function onSymbolDragStart(e, symbol) {
  e.dataTransfer.setData("symbolId", symbol.id)
  e.dataTransfer.setData("symbolName", symbol.name)
}

function onDrop(e) {
  const symbolId = e.dataTransfer.getData("symbolId")
  const symbolName = e.dataTransfer.getData("symbolName")
  if (!symbolId) return

  const symbol = symbolLibrary.value.find((s) => s.id === symbolId)
  const point = appRef.value.getPagePointByClient(e)

  createSymbolInstance(symbol, point.x, point.y)
}

function createSymbolInstance(symbol, x, y) {
  if (!appRef.value) return

  // 根据图元类型创建
  let el
  if (symbol.id.includes("pump")) {
    el = Rect.one(
      {
        fill: "#4a90e2",
        stroke: "#fff",
        strokeWidth: 2,
        cornerRadius: 40,
        draggable: true,
        editable: true
      },
      x,
      y,
      80,
      80
    )
  } else if (symbol.id.includes("valve")) {
    el = Rect.one(
      {
        fill: "#f5a623",
        stroke: "#fff",
        strokeWidth: 2,
        draggable: true,
        editable: true
      },
      x,
      y,
      60,
      60
    )
  } else if (symbol.id.includes("tank")) {
    el = Rect.one(
      {
        fill: "#32cd79",
        stroke: "#fff",
        strokeWidth: 2,
        cornerRadius: [20, 20, 0, 0],
        draggable: true,
        editable: true
      },
      x,
      y,
      120,
      100
    )
  } else {
    el = Rect.one(
      {
        fill: "#e74c3c",
        stroke: "#fff",
        strokeWidth: 2,
        cornerRadius: 20,
        draggable: true,
        editable: true
      },
      x,
      y,
      symbol.width || 60,
      symbol.height || 60
    )
  }

  el.tag = symbol.name
  el.on(PointerEvent.DOWN, () => selectInstance(el))

  const instance = {
    id: `inst_${Date.now()}`,
    symbolId: symbol.id,
    name: symbol.name,
    element: el,
    bindings: symbol.bindings ? symbol.bindings.map((b) => ({ configId: b.id, dataKey: "", currentValue: 0 })) : []
  }

  el._instanceData = instance
  appRef.value.tree.add(el)
  instances.value.push(instance)
  selectInstance(el)
}

// ========== 绘制模式 ==========
function setTool(tool) {
  currentTool.value = tool
  if (tool !== "select") {
    appRef.value.editor.cancel()
  }
}

function onCanvasMouseDown(e) {
  if (currentTool.value === "select" || !appRef.value) return

  isDrawing = true
  const point = appRef.value.getPagePointByClient(e)
  drawStartPoint = point

  if (currentTool.value === "rect") {
    drawElement = new Rect({
      x: point.x,
      y: point.y,
      width: 0,
      height: 0,
      fill: "#4a90e250",
      stroke: "#4a90e2",
      strokeWidth: 2,
      editable: true,
      draggable: true,
      tag: "新矩形"
    })
  } else if (currentTool.value === "circle") {
    drawElement = new Ellipse({
      x: point.x,
      y: point.y,
      width: 0,
      height: 0,
      fill: "#e74c3c50",
      stroke: "#e74c3c",
      strokeWidth: 2,
      editable: true,
      draggable: true,
      tag: "新圆形"
    })
  } else if (currentTool.value === "line") {
    drawElement = new Line({
      x: point.x,
      y: point.y,
      width: 0,
      stroke: "#32cd79",
      strokeWidth: 3,
      editable: true,
      draggable: true,
      tag: "新线条"
    })
  }

  appRef.value.tree.add(drawElement)
}

function onCanvasMouseMove(e) {
  if (!isDrawing || !drawElement) return
  const point = appRef.value.getPagePointByClient(e)

  if (currentTool.value === "rect" || currentTool.value === "circle") {
    const x = Math.min(drawStartPoint.x, point.x)
    const y = Math.min(drawStartPoint.y, point.y)
    const w = Math.abs(point.x - drawStartPoint.x)
    const h = Math.abs(point.y - drawStartPoint.y)

    drawElement.x = x
    drawElement.y = y
    drawElement.width = Math.max(w, 10)
    drawElement.height = Math.max(h, 10)
  } else if (currentTool.value === "line") {
    const dx = point.x - drawStartPoint.x
    const dy = point.y - drawStartPoint.y
    drawElement.width = Math.sqrt(dx * dx + dy * dy)
    drawElement.rotation = Math.atan2(dy, dx) * (180 / Math.PI)
  }
}

function onCanvasMouseUp() {
  if (!isDrawing) return

  if (drawElement && (drawElement.width > 5 || drawElement.height > 5)) {
    drawElement.editable = true
    drawElement.draggable = true
    drawElement.on(PointerEvent.DOWN, () => selectInstance(drawElement))

    const instance = {
      id: `inst_${Date.now()}`,
      symbolId: "custom",
      name: drawElement.tag,
      element: drawElement,
      bindings: []
    }
    drawElement._instanceData = instance
    instances.value.push(instance)
    selectInstance(drawElement)
  } else if (drawElement) {
    drawElement.remove()
  }

  isDrawing = false
  drawStartPoint = null
  drawElement = null
  currentTool.value = "select"
}

// ========== 选中图元 ==========
function selectInstance(el) {
  if (!el._instanceData) return
  selectedInstance.value = el._instanceData
  appRef.value.editor.select(el)

  inspector.name = el._instanceData.name
  inspector.x = el.x
  inspector.y = el.y
  inspector.rotation = el.rotation || 0
  inspector.bindings = [...el._instanceData.bindings]
}

function applyInstanceProps() {
  const inst = selectedInstance.value
  if (!inst) return

  inst.name = inspector.name
  inst.element.tag = inspector.name
  inst.element.x = inspector.x
  inst.element.y = inspector.y
  inst.element.rotation = inspector.rotation
  inst.bindings = [...inspector.bindings]
}

function deleteSelectedInstance() {
  const inst = selectedInstance.value
  if (!inst) return
  inst.element.remove()
  instances.value = instances.value.filter((i) => i !== inst)
  selectedInstance.value = null
}

// ========== 视图 ==========
function zoomIn() {
  if (appRef.value) {
    appRef.value.tree.scaleX *= 1.12
    appRef.value.tree.scaleY *= 1.12
  }
}
function zoomOut() {
  if (appRef.value) {
    appRef.value.tree.scaleX *= 0.88
    appRef.value.tree.scaleY *= 0.88
  }
}
function resetView() {
  if (appRef.value) {
    appRef.value.tree.x = 0
    appRef.value.tree.y = 0
    appRef.value.tree.scaleX = 1
    appRef.value.tree.scaleY = 1
  }
}

function toggleData() {
  dataRunning.value = !dataRunning.value
}

// ========== 数据动画 ==========
function loop(now) {
  fpsFrames++
  if (now - lastFpsTick > 500) {
    fps.value = Math.round((fpsFrames * 1000) / (now - lastFpsTick))
    fpsFrames = 0
    lastFpsTick = now
  }

  if (dataRunning.value && now - lastDataTick > 100) {
    // 更新模拟数据
    dataPoints.value.forEach((dp) => {
      dp.value = Math.round((dp.value + (Math.random() - 0.5) * 2) * 10) / 10
    })

    // 应用数据到绑定的图元
    instances.value.forEach((inst) => {
      inst.bindings.forEach((bind) => {
        if (!bind.dataKey) return
        const dp = dataPoints.value.find((d) => d.key === bind.dataKey)
        if (dp) bind.currentValue = dp.value
      })
    })

    lastDataTick = now
  }

  rafId = requestAnimationFrame(loop)
}

// ========== 辅助 ==========
function getDataColor(value) {
  if (value > 80) return "#e74c3c"
  if (value > 50) return "#f5a623"
  return "#32cd79"
}
</script>

<style scoped>
.main-canvas-app {
  height: 100vh;
  display: flex;
  flex-direction: column;
  font-family: "Segoe UI", system-ui, sans-serif;
  background: #0f172a;
}

.topbar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #1e293b;
  color: white;
  gap: 12px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}
.brand-mark {
  width: 28px;
  height: 28px;
  background: #4a90e2;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.toolbar {
  display: flex;
  gap: 4px;
  flex: 1;
  flex-wrap: wrap;
}
.tb-btn {
  background: #334155;
  color: white;
  border: none;
  padding: 5px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}
.tb-btn:hover {
  background: #475569;
}
.tb-btn.active {
  background: #4a90e2;
}
.tb-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.tb-btn.danger {
  background: #991b1b;
}
.tb-divider {
  width: 1px;
  background: #475569;
  margin: 0 4px;
}

.mode-switch button {
  background: transparent;
  color: #94a3b8;
  border: 1px solid #475569;
  padding: 4px 12px;
  cursor: pointer;
  font-size: 12px;
}
.mode-switch button:first-child {
  border-radius: 4px 0 0 4px;
}
.mode-switch button:last-child {
  border-radius: 0 4px 4px 0;
}
.mode-switch button.active {
  background: #4a90e2;
  color: white;
  border-color: #4a90e2;
}

.workspace {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.left-panel {
  width: 200px;
  background: #1e293b;
  color: white;
  padding: 12px;
  overflow-y: auto;
  border-right: 1px solid #334155;
}
.panel-title {
  font-weight: 600;
  font-size: 13px;
  margin-bottom: 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid #334155;
}
.palette-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.palette-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-radius: 6px;
  cursor: grab;
  background: #334155;
  transition: background 0.2s;
}
.palette-item:hover {
  background: #475569;
}
.palette-thumb {
  width: 36px;
  height: 36px;
  background: #4a90e2;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 16px;
}
.palette-info strong {
  display: block;
  font-size: 12px;
}
.palette-info small {
  font-size: 10px;
  color: #94a3b8;
}

.data-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 12px;
}
.data-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  padding: 6px;
  background: #334155;
  border-radius: 4px;
}
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.data-item strong {
  display: block;
}
.data-item small {
  color: #94a3b8;
}

.canvas-section {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.canvas-header-bar {
  padding: 4px 12px;
  background: #1e293b;
  color: #94a3b8;
  font-size: 11px;
  display: flex;
  justify-content: space-between;
}
.main-canvas {
  flex: 1;
  min-height: 0;
}

.right-panel {
  width: 200px;
  background: #1e293b;
  color: white;
  padding: 12px;
  overflow-y: auto;
  border-left: 1px solid #334155;
}
.props-form label {
  display: block;
  font-size: 11px;
  color: #94a3b8;
  margin-top: 6px;
}
.props-form input,
.props-form select {
  width: 100%;
  padding: 4px 8px;
  background: #334155;
  color: white;
  border: 1px solid #475569;
  border-radius: 4px;
  font-size: 12px;
  margin-top: 2px;
}
.bind-row {
  margin-top: 6px;
}
.empty-state {
  text-align: center;
  color: #94a3b8;
  font-size: 12px;
  padding-top: 40px;
}
</style>
