<template>
  <div class="app-container">
    <DeviceList ref="deviceListRef" @view-points="handleViewPoints" @view-forward="handleViewForward" />

    <PointViewer
      v-if="viewerMounted"
      ref="pointViewerRef"
      v-model:visible="dialogVisible"
      :device="currentDevice"
      :mode="dialogMode"
      @close="handleDialogClose"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, nextTick } from "vue"
import DeviceList from "./DeviceList.vue"
import PointViewer from "./PointViewer.vue"

defineOptions({
  name: "device"
})

const deviceListRef = ref()
const pointViewerRef = ref()
const viewerMounted = ref(false)
const dialogVisible = ref(false)
const currentDevice = ref<any>(null)
const dialogMode = ref<"point" | "forward">("point")

const handleViewPoints = async (row: any) => {
  currentDevice.value = row
  dialogMode.value = "point" // 设置为测点模式
  viewerMounted.value = true
  dialogVisible.value = true
  await nextTick()
  pointViewerRef.value?.open(row, "yc")
}

const handleViewForward = async (row: any) => {
  currentDevice.value = row
  dialogMode.value = "forward" // 设置为转发模式
  viewerMounted.value = true
  dialogVisible.value = true
  await nextTick()
  pointViewerRef.value?.open(row, "zfyc")
}

const handleDialogClose = () => {
  dialogVisible.value = false
  currentDevice.value = null
}
</script>

<style lang="scss" scoped>
.app-container {
  padding: 12px;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
