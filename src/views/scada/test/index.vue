<template>
  <div id="scada-app">
    <!-- 画布（全屏背景） -->
    <ScadaCanvas ref="canvasRef" />

    <!-- 左侧面板 -->
    <div class="left-panels">
      <ScreenManager />
      <WidgetToolbox v-if="scadaStore.editMode" />
    </div>

    <!-- 右侧面板 -->
    <div class="right-panels">
      <DataPanel />
    </div>

    <!-- 底部工具栏 -->
    <div class="bottom-toolbar">
      <button @click="canvasRef?.zoomIn()">🔍+</button>
      <button @click="canvasRef?.zoomOut()">🔍-</button>
      <button @click="canvasRef?.fitCanvas()">📐 适应</button>

      <span class="separator">|</span>

      <button @click="addTestWidgets">🧪 添加测试图元</button>
      <button @click="scadaStore.toggleEditMode()">
        {{ scadaStore.editMode ? "▶️ 运行" : "✏️ 编辑" }}
      </button>

      <span class="separator">|</span>

      <span class="info">
        画面: {{ scadaStore.currentScreen?.name }} | 图元: {{ scadaStore.currentWidgets.length }} | 选中:
        {{ scadaStore.selectedWidgetIds.length }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue"
import ScadaCanvas from "@/components/ScadaCanvas.vue"
import ScreenManager from "@/components/ScreenManager.vue"
import WidgetToolbox from "@/components/WidgetToolbox.vue"
import DataPanel from "@/components/DataPanel.vue"
import { useScadaStore } from "@/store/scadaStore"
import { WidgetType, WidgetState } from "@/types/scada"
import type { ScadaWidget } from "@/types/scada"

const scadaStore = useScadaStore()
const canvasRef = ref<InstanceType<typeof ScadaCanvas> | null>(null)

onMounted(() => {
  // 初始化
  scadaStore.init()
})

/**
 * 添加测试图元
 */
function addTestWidgets(): void {
  const widgets: ScadaWidget[] = [
    {
      id: scadaStore.generateId(),
      type: WidgetType.TANK,
      name: "1号储罐",
      x: 300,
      y: 200,
      width: 120,
      height: 150,
      visible: true,
      locked: false,
      zIndex: 1,
      rotation: 0,
      state: WidgetState.NORMAL,
      style: { fill: "#4a90e2", stroke: "#2c5aa0", strokeWidth: 2, opacity: 1, cornerRadius: 5 },
      bindings: [{ id: "bind1", source: "TANK001.LEVEL", property: "state" }],
      properties: { level: 50 }
    },
    {
      id: scadaStore.generateId(),
      type: WidgetType.PUMP,
      name: "1号水泵",
      x: 500,
      y: 200,
      width: 80,
      height: 80,
      visible: true,
      locked: false,
      zIndex: 2,
      rotation: 0,
      state: WidgetState.RUNNING,
      style: { fill: "#00cc66", stroke: "#008844", strokeWidth: 2, opacity: 1, cornerRadius: 40 },
      bindings: [{ id: "bind2", source: "PUMP001.STATUS", property: "state" }],
      properties: { speed: 1500 }
    },
    {
      id: scadaStore.generateId(),
      type: WidgetType.VALVE,
      name: "进水阀",
      x: 680,
      y: 200,
      width: 60,
      height: 80,
      visible: true,
      locked: false,
      zIndex: 3,
      rotation: 0,
      state: WidgetState.NORMAL,
      style: { fill: "#ffaa00", stroke: "#cc8800", strokeWidth: 2, opacity: 1, cornerRadius: 3 },
      bindings: [{ id: "bind3", source: "VALVE001.POSITION", property: "state" }],
      properties: { position: 45 }
    },
    {
      id: scadaStore.generateId(),
      type: WidgetType.METER,
      name: "流量计",
      x: 300,
      y: 400,
      width: 150,
      height: 60,
      visible: true,
      locked: false,
      zIndex: 4,
      rotation: 0,
      state: WidgetState.NORMAL,
      style: { fill: "#333333", stroke: "#666666", strokeWidth: 2, opacity: 1, cornerRadius: 5 },
      bindings: [{ id: "bind4", source: "FLOW001.RATE", property: "properties.value" }],
      properties: { value: 100, unit: "m³/h" }
    }
  ]

  widgets.forEach((w) => scadaStore.addWidget(w))
  console.log(`添加了 ${widgets.length} 个测试图元`)
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#scada-app {
  width: 100vw;
  height: 100vh;
  background: #e8e8e8;
  font-family: Arial, sans-serif;
  position: relative;
  overflow: hidden;
}

.left-panels {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 100;
}

.right-panels {
  position: absolute;
  right: 0;
  top: 0;
  z-index: 100;
}

.bottom-toolbar {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 40px;
  background: white;
  border-top: 1px solid #ddd;
  display: flex;
  align-items: center;
  padding: 0 15px;
  gap: 5px;
  z-index: 100;
}

.bottom-toolbar button {
  padding: 4px 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: white;
  cursor: pointer;
  font-size: 13px;
}

.bottom-toolbar button:hover {
  background: #f5f5f5;
}

.separator {
  color: #ddd;
  margin: 0 5px;
}

.info {
  font-size: 12px;
  color: #666;
  margin-left: 10px;
}
</style>
