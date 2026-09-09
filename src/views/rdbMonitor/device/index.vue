<template>
  <div class="app-container">
    <DeviceList ref="deviceListRef" @view-points="handleViewPoints" @view-forward="handleViewForward" />

    <PointViewer
      ref="pointViewerRef"
      v-model:visible="dialogVisible"
      :device="currentDevice"
      :mode="dialogMode"
      @close="handleDialogClose"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref } from "vue"
import DeviceList from "./DeviceList.vue"
import PointViewer from "./PointViewer.vue"

const deviceListRef = ref()
const pointViewerRef = ref()
const dialogVisible = ref(false)
const currentDevice = ref<any>(null)
const dialogMode = ref<"point" | "forward">("point")

const handleViewPoints = (row: any) => {
  currentDevice.value = row
  dialogMode.value = "point" // 设置为测点模式
  dialogVisible.value = true
  // 等待 DOM 更新后打开，传入默认 Tab
  setTimeout(() => {
    pointViewerRef.value?.open(row, "yc")
  }, 50)
}

const handleViewForward = (row: any) => {
  currentDevice.value = row
  dialogMode.value = "forward" // 设置为转发模式
  dialogVisible.value = true
  setTimeout(() => {
    pointViewerRef.value?.open(row, "zfyc")
  }, 50)
}

const handleDialogClose = () => {
  dialogVisible.value = false
  currentDevice.value = null
}
</script>

<style lang="scss" scoped>
.app-container {
  padding: 20px;
}
</style>
