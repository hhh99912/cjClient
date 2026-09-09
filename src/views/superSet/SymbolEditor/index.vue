<template>
  <div class="editor" @keydown="handleKeydown" @contextmenu.prevent tabindex="0" ref="editorContainer">
    <!-- ==================== 顶部菜单栏 ==================== -->
    <header class="menubar">
      <div class="menu-left">
        <span class="brand">🎨 图元编辑器</span>
        <span class="separator">|</span>
        <button class="action-btn" @click="save">💾 保存</button>
        <button class="action-btn" @click="load">📂 加载</button>
      </div>

      <div class="menu-center">
        <span class="menu-label">元件库：</span>
        <div class="template-bar">
          <div
            v-for="t in templates"
            :key="t.type"
            class="tpl-btn"
            draggable="true"
            @dragstart="onDragStart($event, t.type)"
            :title="'拖拽添加' + t.name"
          >
            <span class="tpl-icon">{{ t.icon }}</span>
            <span class="tpl-name">{{ t.name }}</span>
          </div>
        </div>
      </div>

      <div class="menu-right">
        <div class="tool-group">
          <button class="tool-btn" @click="undo" title="撤销 (Ctrl+Z)" :disabled="historyIndex <= 0">
            <span class="tool-icon">↩️</span>
          </button>
          <button class="tool-btn" @click="redo" title="重做 (Ctrl+Y)" :disabled="historyIndex >= history.length - 1">
            <span class="tool-icon">↪️</span>
          </button>
          <span class="tool-sep"></span>
          <button class="tool-btn" @click="copySelected" :disabled="!selectedElement" title="复制 (Ctrl+C)">
            <span class="tool-icon">📋</span>
          </button>
          <button class="tool-btn" @click="pasteElement" :disabled="!clipboard" title="粘贴 (Ctrl+V)">
            <span class="tool-icon">📄</span>
          </button>
          <button class="tool-btn" @click="cutSelected" :disabled="!selectedElement" title="剪切 (Ctrl+X)">
            <span class="tool-icon">✂️</span>
          </button>
          <span class="tool-sep"></span>
          <button class="tool-btn" @click="deleteSelected" :disabled="!selectedElement" title="删除 (Delete)">
            <span class="tool-icon">🗑️</span>
          </button>
          <button class="tool-btn" @click="bringToFront" :disabled="!selectedElement" title="置顶">
            <span class="tool-icon">⬆️</span>
          </button>
          <button class="tool-btn" @click="sendToBack" :disabled="!selectedElement" title="置底">
            <span class="tool-icon">⬇️</span>
          </button>
          <span class="tool-sep"></span>
          <button class="tool-btn" @click="zoomIn" title="放大">
            <span class="tool-icon">🔍+</span>
          </button>
          <button class="tool-btn" @click="zoomOut" title="缩小">
            <span class="tool-icon">🔍-</span>
          </button>
          <button class="tool-btn" @click="resetView" title="重置视图">
            <span class="tool-icon">⊞</span>
          </button>
        </div>
      </div>
    </header>

    <!-- ==================== 主体区域 ==================== -->
    <div class="body">
      <aside class="left-panel">
        <div class="panel-header">
          <span>📑 图层</span>
          <span class="count">{{ elements.length }}</span>
        </div>
        <div class="layer-list">
          <div
            v-for="el in reversedElements"
            :key="el.innerId"
            :class="['layer-item', { active: selectedId === el.innerId }]"
            @click="selectElement(el)"
          >
            <span class="layer-icon">{{ getIcon(el) }}</span>
            <span class="layer-name">{{ el.name || "未命名" }}</span>
          </div>
          <div v-if="elements.length === 0" class="layer-empty">拖拽元件到画布</div>
        </div>
      </aside>

      <div class="canvas-area" @dragover.prevent @drop="onDrop">
        <div ref="canvasRef" class="canvas"></div>
      </div>

      <aside class="right-panel">
        <div class="panel-header">⚙️ 属性</div>
        <div v-if="selectedElement" class="props-form">
          <div class="prop-row">
            <label>名称</label>
            <input v-model="form.name" @input="applyForm" />
          </div>
          <div class="prop-row">
            <label>位置</label>
            <div class="input-pair">
              <input v-model.number="form.x" style="width: 50%" type="number" @input="applyForm" placeholder="X" />
              <input v-model.number="form.y" style="width: 50%" type="number" @input="applyForm" placeholder="Y" />
            </div>
          </div>
          <div class="prop-row">
            <label>尺寸</label>
            <div class="input-pair">
              <input v-model.number="form.w" style="width: 50%" type="number" @input="applyForm" placeholder="宽" />
              <input v-model.number="form.h" style="width: 50%" type="number" @input="applyForm" placeholder="高" />
            </div>
          </div>
          <div class="prop-row">
            <label>填充</label>
            <input v-model="form.fill" type="color" @input="applyForm" />
          </div>
          <div class="prop-row">
            <label>旋转</label>
            <input v-model.number="form.rot" type="number" @input="applyForm" />
          </div>
          <div class="prop-row">
            <label>透明度</label>
            <input v-model.number="form.op" type="range" min="0" max="1" step="0.1" @input="applyForm" />
            <span class="op-value">{{ Math.round(form.op * 100) }}%</span>
          </div>
        </div>
        <div v-else class="panel-empty">点击画布元素查看属性</div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onUnmounted, onMounted, nextTick, shallowRef, computed } from "vue"
import { App, Rect, Ellipse, Line, Text, PointerEvent, Polygon, PropertyEvent } from "leafer-ui"
import "@leafer-in/editor"
import "@leafer-in/viewport"
import "@leafer-in/text-editor"

// ==================== 元件模板 ====================
const templates = [
  { type: "rect", name: "矩形", icon: "▭" },
  { type: "circle", name: "圆形", icon: "●" },
  { type: "triangle", name: "三角", icon: "△" },
  { type: "line", name: "线条", icon: "╱" },
  { type: "text", name: "文本", icon: "T" }
]

// ==================== 画布 ====================
const canvasRef = ref(null)
const app = shallowRef(null)
let idCounter = 0

const nameCounters = {}
function getUniqueName(type) {
  const key = type === "ellipse" ? "circle" : type === "polygon" ? "triangle" : type
  if (!nameCounters[key]) nameCounters[key] = 0
  nameCounters[key]++
  const labels = { rect: "矩形", circle: "圆形", triangle: "三角", line: "线条", text: "文本" }
  return `${labels[key] || "元素"}-${nameCounters[key]}`
}

onMounted(async () => {
  await nextTick()
  app.value = new App({
    view: canvasRef.value,
    editor: {},
    fill: "#ffffff"
  })
  setupEditor()

  // 让编辑器获得焦点
  const editorEl = document.querySelector(".editor")
  if (editorEl) {
    editorEl.focus()
  }
})

// 在组件卸载时清理
onUnmounted(() => {
  removeMenu()
  if (app.value) {
    app.value.destroy()
    app.value = null
  }
})
// ==================== 元素管理 ====================
const elements = ref([])
const selectedElement = shallowRef(null)
const selectedId = ref(null)

const reversedElements = computed(() => [...elements.value].reverse())

// ==================== 属性表单 ====================
const form = reactive({
  name: "",
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  fill: "#000000",
  rot: 0,
  op: 1
})

function syncForm(el) {
  if (!el) return
  form.name = el.name || ""
  form.x = Math.round(el.x * 10) / 10
  form.y = Math.round(el.y * 10) / 10
  form.w = Math.round(el.width * 10) / 10
  form.h = Math.round(el.height * 10) / 10
  form.fill = el.fill || "#000000"
  form.rot = Math.round((el.rotation || 0) * 10) / 10
  form.op = Math.round((el.opacity ?? 1) * 10) / 10
}

function applyForm() {
  const el = selectedElement.value
  if (!el) return
  el.name = form.name
  el.x = form.x
  el.y = form.y
  el.width = Math.max(5, form.w)
  el.height = Math.max(5, form.h)
  el.fill = form.fill
  el.rotation = form.rot
  el.opacity = form.op
}

function bindPropertyListener(el) {
  el.on(PropertyEvent.CHANGE, () => {
    if (selectedElement.value === el) syncForm(el)
  })
}

// ==================== 选中 ====================
function selectElement(el) {
  if (!el) return
  selectedElement.value = el
  selectedId.value = el.innerId
  app.value.editor.select(el)
  syncForm(el)
  focusEditor() // 点击元素时聚焦编辑器
}

// ==================== 创建元素 ====================
function createElement(type, x, y) {
  const id = ++idCounter
  const curName = getUniqueName(type)
  const base = { x, y, draggable: true, name: curName, innerId: id, editable: true }

  let el = null
  switch (type) {
    case "rect":
      el = new Rect({ ...base, width: 80, height: 60, fill: "#4a90e2", stroke: "#333", strokeWidth: 1 })
      break
    case "circle":
      el = new Ellipse({ ...base, width: 60, height: 60, fill: "#e74c3c", stroke: "#333", strokeWidth: 1 })
      break
    case "triangle":
      el = new Polygon({ ...base, width: 100, height: 50, sides: 3, fill: "#f5a623", stroke: "#333", strokeWidth: 1 })
      break
    case "line":
      el = new Line({ ...base, width: 100, stroke: "#333", strokeWidth: 2 })
      break
    case "text":
      el = new Text({ ...base, width: 120, height: 30, text: "双击编辑", fill: "#333", fontSize: 16 })
      break
  }
  if (el) bindPropertyListener(el)
  return el
}

function onDragStart(e, type) {
  e.dataTransfer.setData("type", type)
}

function onDrop(e) {
  const type = e.dataTransfer.getData("type")
  if (!type) return
  const point = app.value.getPagePointByClient(e)
  const el = createElement(type, point.x, point.y)
  if (!el) return
  el.on(PointerEvent.DOWN, () => selectElement(el))
  app.value.tree.add(el)
  elements.value.push(el)
  selectElement(el)
  saveHistory()
}

// ==================== 工具函数 ====================
function deleteSelected() {
  const el = selectedElement.value
  if (!el) return
  el.remove()
  const index = elements.value.indexOf(el)
  if (index > -1) elements.value.splice(index, 1)
  selectedElement.value = null
  selectedId.value = null
  app.value.editor.select(null)
  saveHistory()
}

function bringToFront() {
  const el = selectedElement.value
  if (!el) return
  const idx = elements.value.indexOf(el)
  elements.value.splice(idx, 1)
  elements.value.push(el)
  el.remove()
  app.value.tree.add(el)
  saveHistory()
}

function sendToBack() {
  const el = selectedElement.value
  if (!el) return
  const idx = elements.value.indexOf(el)
  elements.value.splice(idx, 1)
  elements.value.unshift(el)
  el.remove()
  app.value.tree.addAt(el, 0)
  saveHistory()
}

function zoomIn() {
  const t = app.value.tree
  t.scaleX *= 1.15
  t.scaleY *= 1.15
}

function zoomOut() {
  const t = app.value.tree
  t.scaleX *= 0.85
  t.scaleY *= 0.85
}

function resetView() {
  const t = app.value.tree
  t.x = 0
  t.y = 0
  t.scaleX = 1
  t.scaleY = 1
}

// ==================== 保存/加载 ====================
function save() {
  const data = elements.value.map((el) => ({
    type: el.className?.toLowerCase() || el.tag?.toLowerCase() || "rect",
    name: el.name,
    x: el.x,
    y: el.y,
    w: el.width,
    h: el.height,
    fill: el.fill,
    stroke: el.stroke,
    strokeWidth: el.strokeWidth,
    rotation: el.rotation,
    opacity: el.opacity,
    text: el.text,
    fontSize: el.fontSize,
    points: el.points,
    cornerRadius: el.cornerRadius
  }))
  const json = JSON.stringify(data, null, 2)
  localStorage.setItem("simple_editor", json)
  const blob = new Blob([json], { type: "application/json" })
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = "symbol.json"
  a.click()
}

function load() {
  const input = document.createElement("input")
  input.type = "file"
  input.accept = ".json"
  input.onchange = (e) => {
    const file = e.target.files[0]
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        loadData(JSON.parse(ev.target.result))
      } catch (err) {
        alert("加载失败")
      }
    }
    reader.readAsText(file)
  }
  input.click()
}

function loadData(data) {
  elements.value.forEach((el) => el.remove())
  elements.value = []
  selectedElement.value = null
  selectedId.value = null

  data.forEach((d) => {
    const el = createElement(d.type?.toLowerCase() || "rect", d.x, d.y)
    if (!el) return
    Object.assign(el, {
      name: d.name,
      x: d.x,
      y: d.y,
      width: d.w,
      height: d.h,
      fill: d.fill,
      stroke: d.stroke,
      text: d.text,
      fontSize: d.fontSize,
      rotation: d.rotation,
      opacity: d.opacity,
      cornerRadius: d.cornerRadius,
      points: d.points
    })
    el.on(PointerEvent.DOWN, () => selectElement(el))
    app.value.tree.add(el)
    elements.value.push(el)
  })
  saveHistory()
}

// ==================== 图标辅助 ====================
function getIcon(el) {
  if (el instanceof Rect) return "▭"
  if (el instanceof Ellipse) return "●"
  if (el instanceof Line) return "╱"
  if (el instanceof Text) return "T"
  if (el instanceof Polygon) return "△"
  return "◻"
}

// ==================== 右键菜单 & 增强功能 ====================

// 添加编辑器容器的引用
const editorContainer = ref(null)

// 键盘事件处理
function handleKeydown(e) {
  // 如果焦点在输入框中，不拦截（让输入框正常使用Ctrl+C/V）
  const activeEl = document.activeElement
  if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.isContentEditable)) {
    return
  }

  // 处理快捷键
  if ((e.ctrlKey || e.metaKey) && e.key === "z") {
    e.preventDefault()
    undo()
  } else if ((e.ctrlKey || e.metaKey) && e.key === "y") {
    e.preventDefault()
    redo()
  } else if ((e.key === "Delete" || e.key === "Backspace") && selectedElement.value) {
    e.preventDefault()
    deleteSelected()
  } else if ((e.ctrlKey || e.metaKey) && e.key === "c") {
    e.preventDefault()
    copySelected()
  } else if ((e.ctrlKey || e.metaKey) && e.key === "v") {
    e.preventDefault()
    pasteElement()
  } else if ((e.ctrlKey || e.metaKey) && e.key === "x") {
    e.preventDefault()
    cutSelected()
  }
}

// 点击画布时自动聚焦编辑器
function focusEditor() {
  if (editorContainer.value) {
    editorContainer.value.focus()
  }
}

let menuElement = null
const clipboard = ref(null)

const history = ref([])
const historyIndex = ref(-1)

function saveHistory() {
  const snapshot = elements.value.map((el) => ({
    type: el.className?.toLowerCase() || el.tag?.toLowerCase() || "rect",
    data: {
      name: el.name,
      x: el.x,
      y: el.y,
      width: el.width,
      height: el.height,
      fill: el.fill,
      stroke: el.stroke,
      strokeWidth: el.strokeWidth,
      rotation: el.rotation,
      opacity: el.opacity,
      text: el.text,
      fontSize: el.fontSize,
      points: el.points,
      cornerRadius: el.cornerRadius
    }
  }))
  history.value = history.value.slice(0, historyIndex.value + 1)
  history.value.push(snapshot)
  if (history.value.length > 30) history.value.shift()
  historyIndex.value = history.value.length - 1
}

function restoreHistory(snapshot) {
  elements.value.forEach((el) => el.remove())
  elements.value = []

  snapshot.forEach((item) => {
    const el = createElement(item.type, item.data.x, item.data.y)
    if (!el) return
    Object.assign(el, item.data)
    el.on(PointerEvent.DOWN, () => selectElement(el))
    app.value.tree.add(el)
    elements.value.push(el)
  })

  selectedElement.value = null
  selectedId.value = null
  app.value.editor.select(null)
}

function undo() {
  if (historyIndex.value <= 0) return
  historyIndex.value--
  restoreHistory(history.value[historyIndex.value])
}

function redo() {
  if (historyIndex.value >= history.value.length - 1) return
  historyIndex.value++
  restoreHistory(history.value[historyIndex.value])
}

function copySelected() {
  const el = selectedElement.value
  if (!el) return
  clipboard.value = {
    type: el.className?.toLowerCase() || el.tag?.toLowerCase() || "rect",
    data: {
      x: el.x,
      y: el.y,
      width: el.width,
      height: el.height,
      fill: el.fill,
      stroke: el.stroke,
      strokeWidth: el.strokeWidth,
      rotation: el.rotation,
      opacity: el.opacity,
      text: el.text,
      fontSize: el.fontSize,
      points: el.points,
      cornerRadius: el.cornerRadius,
      name: el.name
    }
  }
  removeMenu()
}

function cutSelected() {
  copySelected()
  deleteSelected()
  removeMenu()
}

function pasteElement() {
  if (!clipboard.value) return
  const { type, data } = clipboard.value
  const el = createElement(type, data.x + 30, data.y + 30)
  if (!el) return
  Object.assign(el, {
    ...data,
    name: data.name + " (复制)",
    x: data.x + 30,
    y: data.y + 30
  })
  el.on(PointerEvent.DOWN, () => selectElement(el))
  app.value.tree.add(el)
  elements.value.push(el)
  selectElement(el)
  saveHistory()
  removeMenu()
}

function clearCanvas() {
  if (!confirm("确定要清空画布吗？")) return
  elements.value.forEach((el) => el.remove())
  elements.value = []
  selectedElement.value = null
  selectedId.value = null
  app.value.editor.select(null)
  saveHistory()
  removeMenu()
}

// ==================== 右键菜单实现 ====================
function showMenu(e) {
  // 移除已有菜单
  removeMenu()

  // 获取鼠标位置
  const x = e.origin?.x ?? e.clientX ?? 0
  const y = e.origin?.y ?? e.clientY ?? 0

  // 创建菜单容器
  const menuDiv = document.createElement("div")
  menuDiv.className = "context-menu"
  menuDiv.style.cssText = `
    position: fixed;
    left: ${x}px;
    top: ${y}px;
    z-index: 9999;
    min-width: 200px;
    background: #fff;
    border-radius: 10px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.18);
    padding: 6px 0;
    border: 1px solid #e8e8e8;
    animation: menuFadeIn 0.15s ease;
  `

  // 判断选中状态
  const hasSelection = !!selectedElement.value
  const isSingle = app.value.editor.single
  const isMultiple = app.value.editor.multiple

  if (!hasSelection) {
    app.value.editor.select(null)
    selectedElement.value = null
    selectedId.value = null
  }

  let items = []
  if (isSingle || isMultiple) {
    const name = isSingle ? selectedElement.value?.name || "元素" : "多个元素"
    items = [
      { label: `复制 ${name}`, action: copySelected, icon: "📋", shortcut: "Ctrl+C" },
      { label: `剪切 ${name}`, action: cutSelected, icon: "✂️", shortcut: "Ctrl+X" },
      { label: "删除", action: deleteSelected, icon: "🗑️", danger: true, shortcut: "Delete" },
      { label: "---" },
      { label: "置顶", action: bringToFront, icon: "⬆️" },
      { label: "置底", action: sendToBack, icon: "⬇️" }
    ]
  } else {
    items = [
      { label: "粘贴", action: pasteElement, icon: "📄", shortcut: "Ctrl+V" },
      { label: "---" },
      { label: "清空画布", action: clearCanvas, icon: "🧹" }
    ]
  }

  // 渲染菜单项
  items.forEach((item) => {
    if (item.label === "---") {
      const divider = document.createElement("div")
      divider.style.cssText = "height: 1px; background: #e8e8e8; margin: 4px 12px;"
      menuDiv.appendChild(divider)
      return
    }

    const menuItem = document.createElement("div")
    menuItem.style.cssText = `
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 18px;
      cursor: pointer;
      font-size: 14px;
      color: ${item.danger ? "#e74c3c" : "#333"};
      transition: background 0.1s;
      user-select: none;
    `

    menuItem.innerHTML = `
      <span style="font-size:16px;width:24px;text-align:center;">${item.icon}</span>
      <span>${item.label}</span>
      ${item.shortcut ? `<span style="margin-left:auto;font-size:11px;color:#999;">${item.shortcut}</span>` : ""}
    `

    menuItem.addEventListener("mouseenter", () => {
      menuItem.style.background = item.danger ? "#fff0f0" : "#f5f7ff"
    })
    menuItem.addEventListener("mouseleave", () => {
      menuItem.style.background = "transparent"
    })

    menuItem.addEventListener("click", (e) => {
      e.stopPropagation()
      item.action()
    })

    menuDiv.appendChild(menuItem)
  })

  document.body.appendChild(menuDiv)
  menuElement = menuDiv

  // 点击其他地方关闭菜单
  const closeHandler = (e) => {
    if (menuElement && !menuElement.contains(e.target)) {
      removeMenu()
      document.removeEventListener("pointerdown", closeHandler)
    }
  }
  setTimeout(() => {
    document.addEventListener("pointerdown", closeHandler)
  }, 0)
}

function removeMenu() {
  if (menuElement && menuElement.parentNode) {
    menuElement.parentNode.removeChild(menuElement)
  }
  menuElement = null
}

function setupEditor() {
  if (!app.value) return

  // 点击画布时聚焦编辑器
  const canvas = canvasRef.value
  if (canvas) {
    canvas.addEventListener("click", () => {
      focusEditor()
    })

    canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault()
      focusEditor() // 右键也聚焦
      const point = app.value.getPagePointByClient(e)
      const hit = app.value.tree.hit(point)
      if (hit) {
        const el = elements.value.find((el) => el.innerId === hit.innerId)
        if (el && selectedElement.value !== el) selectElement(el)
      }
      showMenu(e)
    })
  }

  // 删除之前的 document.addEventListener("keydown", ...)
  // 这部分代码删掉

  // 初始保存历史
  saveHistory()
}
// 添加动画样式
const style = document.createElement("style")
style.textContent = `
  @keyframes menuFadeIn {
    from { opacity: 0; transform: scale(0.96) translateY(-4px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
`
document.head.appendChild(style)
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
body {
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
  font-size: 13px;
  color: #333;
}

.editor {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

/* ==================== 顶部菜单栏 ==================== */
.menubar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-bottom: 2px solid rgba(255, 255, 255, 0.1);
  min-height: 52px;
  flex-shrink: 0;
  flex-wrap: wrap;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.menu-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand {
  font-weight: 700;
  font-size: 16px;
  color: #fff;
  white-space: nowrap;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.separator {
  color: rgba(255, 255, 255, 0.3);
  margin: 0 4px;
}

.action-btn {
  padding: 6px 14px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.15);
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  color: #fff;
  transition: all 0.2s;
  backdrop-filter: blur(10px);
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.25);
  border-color: rgba(255, 255, 255, 0.5);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.menu-center {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  justify-content: center;
}

.menu-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.menu-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  font-weight: 500;
}

.template-bar {
  display: flex;
  gap: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 4px;
  backdrop-filter: blur(10px);
}

.tpl-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border: 1px solid transparent;
  border-radius: 6px;
  cursor: grab;
  font-size: 12px;
  white-space: nowrap;
  user-select: none;
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  transition: all 0.2s;
}

.tpl-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-1px);
}

.tpl-btn:active {
  cursor: grabbing;
  transform: scale(0.95);
}

.tpl-icon {
  font-size: 18px;
}

.tpl-name {
  font-size: 12px;
  font-weight: 500;
}

.tool-group {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 4px 6px;
  backdrop-filter: blur(10px);
}

.tool-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  color: #fff;
}

.tool-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-1px);
}

.tool-btn:active:not(:disabled) {
  transform: scale(0.92);
}

.tool-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.tool-icon {
  font-size: 18px;
  line-height: 1;
}

.tool-sep {
  width: 1px;
  height: 24px;
  background: rgba(255, 255, 255, 0.15);
  margin: 0 4px;
}

/* ==================== 主体 ==================== */
.body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.left-panel {
  width: 180px;
  background: #fff;
  border-right: 1px solid #ddd;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid #eee;
  font-weight: 600;
  font-size: 13px;
  color: #555;
}

.count {
  background: #e8e8e8;
  padding: 1px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 500;
}

.layer-list {
  flex: 1;
  overflow-y: auto;
  padding: 6px;
}

.layer-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.15s;
  margin-bottom: 2px;
}

.layer-item:hover {
  background: #f5f5f5;
}

.layer-item.active {
  background: linear-gradient(135deg, #667eea15 0%, #764ba215 100%);
  color: #667eea;
  font-weight: 500;
  border-left: 3px solid #667eea;
}

.layer-icon {
  font-size: 16px;
  width: 20px;
  text-align: center;
}

.layer-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.layer-empty {
  text-align: center;
  color: #ccc;
  font-size: 12px;
  padding: 30px 0;
}

.canvas-area {
  flex: 1;
  min-width: 0;
  position: relative;
  background: #f0f0f0;
}

.canvas {
  width: 100%;
  height: 100%;
}

.right-panel {
  width: 200px;
  background: #fff;
  border-left: 1px solid #ddd;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.props-form {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.prop-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.prop-row label {
  font-size: 11px;
  color: #888;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.prop-row input[type="text"],
.prop-row input[type="number"] {
  padding: 6px 10px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 13px;
  outline: none;
  transition: border-color 0.2s;
}

.prop-row input:focus {
  border-color: #667eea;
}

.prop-row input[type="color"] {
  width: 100%;
  height: 40px;
  padding: 2px;
  border: 1px solid #ddd;
  border-radius: 6px;
  cursor: pointer;
}

.input-pair {
  display: flex;
  gap: 6px;
}

.input-pair input {
  flex: 1;
}

.prop-row input[type="range"] {
  width: 100%;
  accent-color: #667eea;
}

.op-value {
  font-size: 12px;
  color: #666;
  text-align: right;
  font-weight: 500;
}

.panel-empty {
  text-align: center;
  color: #ccc;
  font-size: 13px;
  padding: 50px 12px;
}
</style>
