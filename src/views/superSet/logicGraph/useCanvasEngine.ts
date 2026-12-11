import { computed, reactive, ref, type Ref } from "vue"
import { genId } from "./palette"
import type { CanvasConfig, LogicNode, LogicWire } from "./types"

export interface SnapGuideLine {
  orientation: "v" | "h"
  pos: number
}

export interface MarqueeRect {
  active: boolean
  x: number
  y: number
  width: number
  height: number
}

export interface WireDraft {
  active: boolean
  nodeId: string
  portId: string
  dir: "out" | "in"
  startX: number
  startY: number
  endX: number
  endY: number
}

interface HistorySnapshot {
  nodes: LogicNode[]
  wires: LogicWire[]
  selectedNodeIds: string[]
  selectedWireId: string | null
}

const MAX_HISTORY = 35

export function useCanvasEngine(
  containerRef: Ref<HTMLElement | null>,
  nodes: Ref<LogicNode[]>,
  wires: Ref<LogicWire[]>
) {
  const config = reactive<CanvasConfig>({
    gridSize: 20,
    showGrid: true,
    snapToGrid: true,
    snapToGuides: true,
    wireStyle: "bezier",
    wireLabelMode: "hover",
    zoom: 1,
    panOffset: { x: 40, y: 40 }
  })

  const interactionMode = ref<"select" | "pan">("select")
  const selectedNodeIds = ref<string[]>([])
  const selectedWireId = ref<string | null>(null)
  const spacePressed = ref(false)
  const isPanning = ref(false)
  const mouseCanvasPos = ref({ x: 0, y: 0 })

  const liveDragDelta = reactive({ dx: 0, dy: 0 })
  const isDraggingNodes = ref(false)
  const snapGuides = ref<SnapGuideLine[]>([])

  const marquee = reactive<MarqueeRect>({
    active: false,
    x: 0,
    y: 0,
    width: 0,
    height: 0
  })

  const wireDraft = reactive<WireDraft>({
    active: false,
    nodeId: "",
    portId: "",
    dir: "out",
    startX: 0,
    startY: 0,
    endX: 0,
    endY: 0
  })

  const historyStack = ref<HistorySnapshot[]>([])
  const historyIndex = ref(-1)
  let isPerformingHistory = false

  const canUndo = computed(() => historyIndex.value > 0)
  const canRedo = computed(() => historyIndex.value < historyStack.value.length - 1)
  const invZoom = computed(() => 1 / config.zoom)

  function cloneData<T>(val: T): T {
    return JSON.parse(JSON.stringify(val))
  }

  function recordHistory() {
    if (isPerformingHistory) return
    const snap: HistorySnapshot = {
      nodes: cloneData(nodes.value),
      wires: cloneData(wires.value),
      selectedNodeIds: [...selectedNodeIds.value],
      selectedWireId: selectedWireId.value
    }
    if (historyIndex.value < historyStack.value.length - 1) {
      historyStack.value = historyStack.value.slice(0, historyIndex.value + 1)
    }
    historyStack.value.push(snap)
    if (historyStack.value.length > MAX_HISTORY) {
      historyStack.value.shift()
    }
    historyIndex.value = historyStack.value.length - 1
  }

  function resetHistory() {
    historyStack.value = []
    historyIndex.value = -1
    recordHistory()
  }

  function applySnapshot(snap: HistorySnapshot) {
    isPerformingHistory = true
    try {
      nodes.value = cloneData(snap.nodes)
      wires.value = cloneData(snap.wires)
      selectedNodeIds.value = [...snap.selectedNodeIds]
      selectedWireId.value = snap.selectedWireId
    } finally {
      isPerformingHistory = false
    }
  }

  function undo() {
    if (!canUndo.value) return false
    historyIndex.value--
    applySnapshot(historyStack.value[historyIndex.value])
    return true
  }

  function redo() {
    if (!canRedo.value) return false
    historyIndex.value++
    applySnapshot(historyStack.value[historyIndex.value])
    return true
  }

  function duplicateSelection() {
    if (selectedNodeIds.value.length === 0) return
    const idMap = new Map<string, string>()
    const selectedSet = new Set(selectedNodeIds.value)
    const created: LogicNode[] = []

    for (const orig of nodes.value) {
      if (!selectedSet.has(orig.id)) continue
      const copy = cloneData(orig) as LogicNode
      const nextId = genId("node")
      idMap.set(orig.id, nextId)
      copy.id = nextId
      copy.x += 40
      copy.y += 40
      created.push(copy)
    }

    const copiedWires: LogicWire[] = []
    for (const w of wires.value) {
      if (idMap.has(w.fromNodeId) && idMap.has(w.toNodeId)) {
        copiedWires.push({
          id: genId("w"),
          fromNodeId: idMap.get(w.fromNodeId)!,
          fromPortId: w.fromPortId,
          toNodeId: idMap.get(w.toNodeId)!,
          toPortId: w.toPortId
        })
      }
    }

    nodes.value.push(...created)
    wires.value.push(...copiedWires)
    selectedNodeIds.value = created.map((n) => n.id)
    recordHistory()
  }

  function clientToCanvas(clientX: number, clientY: number): { x: number; y: number } {
    const el = containerRef.value
    if (!el) return { x: 0, y: 0 }
    const rect = el.getBoundingClientRect()
    const mouseVpX = clientX - rect.left
    const mouseVpY = clientY - rect.top
    return {
      x: (mouseVpX - config.panOffset.x) / config.zoom,
      y: (mouseVpY - config.panOffset.y) / config.zoom
    }
  }

  function getVisibleCanvasBounds() {
    const el = containerRef.value
    if (!el) return { minX: -2000, minY: -2000, maxX: 4000, maxY: 4000 }
    const rect = el.getBoundingClientRect()
    return {
      minX: Math.floor(-config.panOffset.x / config.zoom) - 200,
      minY: Math.floor(-config.panOffset.y / config.zoom) - 200,
      maxX: Math.ceil((rect.width - config.panOffset.x) / config.zoom) + 200,
      maxY: Math.ceil((rect.height - config.panOffset.y) / config.zoom) + 200
    }
  }

  function zoomAtClient(nextZoom: number, clientX?: number, clientY?: number) {
    const clamped = Math.min(2.5, Math.max(0.2, Number(nextZoom.toFixed(2))))
    const el = containerRef.value
    if (!el || clientX === undefined || clientY === undefined) {
      if (el) {
        const rect = el.getBoundingClientRect()
        const cx = rect.width / 2
        const cy = rect.height / 2
        const canvasX = (cx - config.panOffset.x) / config.zoom
        const canvasY = (cy - config.panOffset.y) / config.zoom
        config.zoom = clamped
        config.panOffset.x = Math.round(cx - canvasX * clamped)
        config.panOffset.y = Math.round(cy - canvasY * clamped)
      } else {
        config.zoom = clamped
      }
      return
    }
    const rect = el.getBoundingClientRect()
    const mouseVpX = clientX - rect.left
    const mouseVpY = clientY - rect.top
    const canvasX = (mouseVpX - config.panOffset.x) / config.zoom
    const canvasY = (mouseVpY - config.panOffset.y) / config.zoom
    config.zoom = clamped
    config.panOffset.x = Math.round(mouseVpX - canvasX * clamped)
    config.panOffset.y = Math.round(mouseVpY - canvasY * clamped)
  }

  function handleWheel(e: WheelEvent) {
    e.preventDefault()
    if (e.ctrlKey || e.metaKey || !e.shiftKey) {
      const factor = e.deltaY < 0 ? 1.1 : 0.9
      zoomAtClient(config.zoom * factor, e.clientX, e.clientY)
    } else {
      config.panOffset.x = Math.round(config.panOffset.x - e.deltaX)
      config.panOffset.y = Math.round(config.panOffset.y - e.deltaY)
    }
  }

  function fitToContent() {
    const el = containerRef.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    if (nodes.value.length === 0) {
      config.zoom = 1
      config.panOffset.x = 60
      config.panOffset.y = 60
      return
    }

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const n of nodes.value) {
      minX = Math.min(minX, n.x)
      minY = Math.min(minY, n.y)
      maxX = Math.max(maxX, n.x + n.width)
      maxY = Math.max(maxY, n.y + n.height)
    }

    const pad = 56
    const contentW = Math.max(140, maxX - minX + pad * 2)
    const contentH = Math.max(140, maxY - minY + pad * 2)
    const scaleX = rect.width / contentW
    const scaleY = rect.height / contentH
    const fitScale = Math.min(1.12, Math.max(0.25, Number(Math.min(scaleX, scaleY).toFixed(2))))

    config.zoom = fitScale
    const bboxW = (maxX - minX) * fitScale
    const bboxH = (maxY - minY) * fitScale
    config.panOffset.x = Math.round((rect.width - bboxW) / 2 - minX * fitScale)
    config.panOffset.y = Math.round((rect.height - bboxH) / 2 - minY * fitScale)
  }

  function resetOrigin() {
    config.zoom = 1
    config.panOffset.x = 40
    config.panOffset.y = 40
  }

  function panToCanvasPoint(canvasX: number, canvasY: number) {
    const el = containerRef.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    config.panOffset.x = Math.round(rect.width / 2 - canvasX * config.zoom)
    config.panOffset.y = Math.round(rect.height / 2 - canvasY * config.zoom)
  }

  function alignSelection(mode: "left" | "hcenter" | "top" | "vcenter" | "vdist" | "hdist") {
    const sel = nodes.value.filter((n) => selectedNodeIds.value.includes(n.id) && !n.locked)
    if (sel.length < 2) return
    if (mode === "left") {
      const minX = Math.min(...sel.map((n) => n.x))
      sel.forEach((n) => (n.x = minX))
    } else if (mode === "hcenter") {
      const avgCx = Math.round(sel.reduce((s, n) => s + n.x + n.width / 2, 0) / sel.length)
      sel.forEach((n) => (n.x = Math.round(avgCx - n.width / 2)))
    } else if (mode === "top") {
      const minY = Math.min(...sel.map((n) => n.y))
      sel.forEach((n) => (n.y = minY))
    } else if (mode === "vcenter") {
      const avgCy = Math.round(sel.reduce((s, n) => s + n.y + n.height / 2, 0) / sel.length)
      sel.forEach((n) => (n.y = Math.round(avgCy - n.height / 2)))
    } else if (mode === "vdist" && sel.length >= 3) {
      const sorted = [...sel].sort((a, b) => a.y - b.y)
      const first = sorted[0].y
      const last = sorted[sorted.length - 1].y
      const step = (last - first) / (sorted.length - 1)
      sorted.forEach((n, idx) => (n.y = Math.round(first + idx * step)))
    } else if (mode === "hdist" && sel.length >= 3) {
      const sorted = [...sel].sort((a, b) => a.x - b.x)
      const first = sorted[0].x
      const last = sorted[sorted.length - 1].x
      const step = (last - first) / (sorted.length - 1)
      sorted.forEach((n, idx) => (n.x = Math.round(first + idx * step)))
    }
    recordHistory()
  }

  let dragMode: "none" | "pan" | "node" | "marquee" | "resize" | "wire" = "none"
  let panStartClient = { x: 0, y: 0 }
  let panStartOffset = { x: 0, y: 0 }
  let dragStartCanvas = { x: 0, y: 0 }
  const dragStartPositions = new Map<string, { x: number; y: number }>()
  let hasMovedThreshold = false
  let pendingRaf = 0

  let cachedMarqueeAABBs: Array<{ id: string; x: number; y: number; w: number; h: number }> = []
  let resizeTargetId = ""
  let resizeHandle = ""
  let resizeStartBox = { x: 0, y: 0, w: 0, h: 0 }

  function startPan(clientX: number, clientY: number) {
    dragMode = "pan"
    isPanning.value = true
    panStartClient = { x: clientX, y: clientY }
    panStartOffset = { ...config.panOffset }
  }

  function onStageMouseDown(e: MouseEvent) {
    if (
      e.button === 1 ||
      e.button === 2 ||
      (e.button === 0 && (spacePressed.value || interactionMode.value === "pan"))
    ) {
      e.preventDefault()
      startPan(e.clientX, e.clientY)
      return
    }
    if (e.button !== 0) return

    if (!e.shiftKey) {
      selectedNodeIds.value = []
    }
    selectedWireId.value = null
    const pt = clientToCanvas(e.clientX, e.clientY)
    dragMode = "marquee"
    dragStartCanvas = pt
    marquee.active = true
    marquee.x = pt.x
    marquee.y = pt.y
    marquee.width = 0
    marquee.height = 0
    cachedMarqueeAABBs = nodes.value.map((n) => ({
      id: n.id,
      x: n.x,
      y: n.y,
      w: n.width,
      h: n.height
    }))
  }

  function onNodeMouseDown(e: MouseEvent, node: LogicNode) {
    if (e.button === 1 || e.button === 2 || spacePressed.value || interactionMode.value === "pan") {
      e.preventDefault()
      startPan(e.clientX, e.clientY)
      return
    }
    if (e.button !== 0) return
    e.stopPropagation()
    selectedWireId.value = null

    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      const idx = selectedNodeIds.value.indexOf(node.id)
      if (idx >= 0) selectedNodeIds.value.splice(idx, 1)
      else selectedNodeIds.value.push(node.id)
    } else if (!selectedNodeIds.value.includes(node.id)) {
      selectedNodeIds.value = [node.id]
    }

    if (node.locked) return

    dragMode = "node"
    hasMovedThreshold = false
    dragStartCanvas = clientToCanvas(e.clientX, e.clientY)
    dragStartPositions.clear()
    for (const id of selectedNodeIds.value) {
      const n = nodes.value.find((item) => item.id === id)
      if (n && !n.locked) {
        dragStartPositions.set(id, { x: n.x, y: n.y })
      }
    }
  }

  function onResizeMouseDown(e: MouseEvent, node: LogicNode, handle: string) {
    if (e.button !== 0 || node.locked) return
    e.stopPropagation()
    e.preventDefault()
    dragMode = "resize"
    resizeTargetId = node.id
    resizeHandle = handle
    dragStartCanvas = clientToCanvas(e.clientX, e.clientY)
    resizeStartBox = { x: node.x, y: node.y, w: node.width, h: node.height }
  }

  function onPortMouseDown(
    e: MouseEvent,
    node: LogicNode,
    portId: string,
    dir: "out" | "in",
    portCenter: { x: number; y: number }
  ) {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    dragMode = "wire"
    wireDraft.active = true
    wireDraft.nodeId = node.id
    wireDraft.portId = portId
    wireDraft.dir = dir
    wireDraft.startX = portCenter.x
    wireDraft.startY = portCenter.y
    const pt = clientToCanvas(e.clientX, e.clientY)
    wireDraft.endX = pt.x
    wireDraft.endY = pt.y
  }

  function computeGroupDragDelta(rawDx: number, rawDy: number, altBypass: boolean): { dx: number; dy: number } {
    if (dragStartPositions.size === 0 || altBypass) {
      snapGuides.value = []
      return { dx: Math.round(rawDx), dy: Math.round(rawDy) }
    }

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const [id, pos] of dragStartPositions.entries()) {
      const n = nodes.value.find((item) => item.id === id)
      if (!n) continue
      minX = Math.min(minX, pos.x)
      minY = Math.min(minY, pos.y)
      maxX = Math.max(maxX, pos.x + n.width)
      maxY = Math.max(maxY, pos.y + n.height)
    }

    let dx = rawDx
    let dy = rawDy
    const guides: SnapGuideLine[] = []

    if (config.snapToGuides) {
      const tol = 6 / config.zoom
      const curLeft = minX + dx
      const curCenterX = (minX + maxX) / 2 + dx
      const curRight = maxX + dx
      const curTop = minY + dy
      const curCenterY = (minY + maxY) / 2 + dy
      const curBottom = maxY + dy

      let bestXDiff = tol + 1
      let bestXSnap = dx
      let bestGuideX: number | null = null

      let bestYDiff = tol + 1
      let bestYSnap = dy
      let bestGuideY: number | null = null

      for (const other of nodes.value) {
        if (dragStartPositions.has(other.id)) continue
        const ox = [other.x, other.x + other.width / 2, other.x + other.width]
        const oy = [other.y, other.y + other.height / 2, other.y + other.height]

        for (const tx of ox) {
          for (const cx of [curLeft, curCenterX, curRight]) {
            const diff = Math.abs(tx - cx)
            if (diff < bestXDiff) {
              bestXDiff = diff
              bestXSnap = dx + (tx - cx)
              bestGuideX = tx
            }
          }
        }
        for (const ty of oy) {
          for (const cy of [curTop, curCenterY, curBottom]) {
            const diff = Math.abs(ty - cy)
            if (diff < bestYDiff) {
              bestYDiff = diff
              bestYSnap = dy + (ty - cy)
              bestGuideY = ty
            }
          }
        }
      }

      if (bestGuideX !== null) {
        dx = bestXSnap
        guides.push({ orientation: "v", pos: bestGuideX })
      }
      if (bestGuideY !== null) {
        dy = bestYSnap
        guides.push({ orientation: "h", pos: bestGuideY })
      }
    }

    if (config.snapToGrid) {
      const g = config.gridSize
      if (!guides.some((item) => item.orientation === "v")) {
        const snappedLeft = Math.round((minX + dx) / g) * g
        dx = snappedLeft - minX
      }
      if (!guides.some((item) => item.orientation === "h")) {
        const snappedTop = Math.round((minY + dy) / g) * g
        dy = snappedTop - minY
      }
    }

    snapGuides.value = guides
    return { dx: Math.round(dx), dy: Math.round(dy) }
  }

  function onGlobalMouseMove(e: MouseEvent) {
    const pt = clientToCanvas(e.clientX, e.clientY)
    mouseCanvasPos.value = { x: Math.round(pt.x), y: Math.round(pt.y) }

    if (dragMode === "none") return

    if (dragMode === "pan") {
      config.panOffset.x = Math.round(panStartOffset.x + (e.clientX - panStartClient.x))
      config.panOffset.y = Math.round(panStartOffset.y + (e.clientY - panStartClient.y))
      return
    }

    if (dragMode === "wire") {
      wireDraft.endX = pt.x
      wireDraft.endY = pt.y
      return
    }

    if (dragMode === "marquee") {
      const x = Math.min(dragStartCanvas.x, pt.x)
      const y = Math.min(dragStartCanvas.y, pt.y)
      const w = Math.abs(pt.x - dragStartCanvas.x)
      const h = Math.abs(pt.y - dragStartCanvas.y)
      marquee.x = x
      marquee.y = y
      marquee.width = w
      marquee.height = h
      const hits: string[] = []
      for (const box of cachedMarqueeAABBs) {
        const intersect = !(box.x > x + w || box.x + box.w < x || box.y > y + h || box.y + box.h < y)
        if (intersect) hits.push(box.id)
      }
      selectedNodeIds.value = hits
      return
    }

    if (dragMode === "resize") {
      const node = nodes.value.find((n) => n.id === resizeTargetId)
      if (!node) return
      const dx = pt.x - dragStartCanvas.x
      const dy = pt.y - dragStartCanvas.y
      let { x, y, w, h } = resizeStartBox
      if (resizeHandle.includes("e")) w = Math.max(160, w + dx)
      if (resizeHandle.includes("s")) h = Math.max(90, h + dy)
      if (resizeHandle.includes("w")) {
        const nextW = Math.max(160, w - dx)
        x = x + (w - nextW)
        w = nextW
      }
      if (resizeHandle.includes("n")) {
        const nextH = Math.max(90, h - dy)
        y = y + (h - nextH)
        h = nextH
      }
      node.x = Math.round(x)
      node.y = Math.round(y)
      node.width = Math.round(w)
      node.height = Math.round(h)
      return
    }

    if (dragMode === "node") {
      const rawDx = pt.x - dragStartCanvas.x
      const rawDy = pt.y - dragStartCanvas.y
      if (!hasMovedThreshold && Math.hypot(rawDx, rawDy) * config.zoom < 3) {
        return
      }
      hasMovedThreshold = true
      isDraggingNodes.value = true

      if (pendingRaf) cancelAnimationFrame(pendingRaf)
      const altBypass = e.altKey
      pendingRaf = requestAnimationFrame(() => {
        const snapped = computeGroupDragDelta(rawDx, rawDy, altBypass)
        liveDragDelta.dx = snapped.dx
        liveDragDelta.dy = snapped.dy
      })
    }
  }

  function finishInteraction(
    onWireComplete?: (startNodeId: string, startPortId: string, startDir: "out" | "in", e: MouseEvent) => void,
    e?: MouseEvent
  ) {
    if (pendingRaf) {
      cancelAnimationFrame(pendingRaf)
      pendingRaf = 0
    }

    if (dragMode === "node" && hasMovedThreshold) {
      for (const [id, startPos] of dragStartPositions.entries()) {
        const node = nodes.value.find((n) => n.id === id)
        if (node) {
          // 无限画布：允许任意正负坐标移动
          node.x = startPos.x + liveDragDelta.dx
          node.y = startPos.y + liveDragDelta.dy
        }
      }
      recordHistory()
    } else if (dragMode === "resize") {
      recordHistory()
    } else if (dragMode === "wire" && wireDraft.active && e && onWireComplete) {
      onWireComplete(wireDraft.nodeId, wireDraft.portId, wireDraft.dir, e)
    }

    dragMode = "none"
    isPanning.value = false
    isDraggingNodes.value = false
    hasMovedThreshold = false
    liveDragDelta.dx = 0
    liveDragDelta.dy = 0
    snapGuides.value = []
    marquee.active = false
    wireDraft.active = false
    dragStartPositions.clear()
  }

  function getNodeRenderPos(node: LogicNode): { x: number; y: number } {
    if (isDraggingNodes.value && dragStartPositions.has(node.id)) {
      return {
        x: node.x + liveDragDelta.dx,
        y: node.y + liveDragDelta.dy
      }
    }
    return { x: node.x, y: node.y }
  }

  return {
    config,
    interactionMode,
    selectedNodeIds,
    selectedWireId,
    spacePressed,
    isPanning,
    isDraggingNodes,
    mouseCanvasPos,
    liveDragDelta,
    snapGuides,
    marquee,
    wireDraft,
    invZoom,
    canUndo,
    canRedo,
    recordHistory,
    resetHistory,
    undo,
    redo,
    duplicateSelection,
    clientToCanvas,
    getVisibleCanvasBounds,
    zoomAtClient,
    handleWheel,
    fitToContent,
    resetOrigin,
    panToCanvasPoint,
    alignSelection,
    onStageMouseDown,
    onNodeMouseDown,
    onResizeMouseDown,
    onPortMouseDown,
    onGlobalMouseMove,
    finishInteraction,
    getNodeRenderPos
  }
}
