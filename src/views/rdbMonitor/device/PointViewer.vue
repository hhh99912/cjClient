<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="85%"
    top="5vh"
    draggable
    :modal="true"
    :lock-scroll="false"
    @close="handleClose"
  >
    <!-- Tab切换 - 根据 mode 显示不同的 Tab -->
    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <!-- 测点模式：显示 yc/yx/dd/yk -->
      <template v-if="mode === 'point'">
        <el-tab-pane label="遥测" name="yc">
          <PointTable ref="pointTableRef" :device="device" type="yc" @open-set="openSetDialog" />
        </el-tab-pane>

        <el-tab-pane label="遥信" name="yx">
          <PointTable ref="pointTableRef" :device="device" type="yx" @open-set="openSetDialog" />
        </el-tab-pane>

        <el-tab-pane label="电度" name="dd">
          <PointTable ref="pointTableRef" :device="device" type="dd" @open-set="openSetDialog" />
        </el-tab-pane>

        <el-tab-pane label="遥控" name="yk">
          <PointTable ref="pointTableRef" :device="device" type="yk" @open-set="openSetDialog" />
        </el-tab-pane>
      </template>

      <!-- 转发模式：显示 zfyc/zfyx/zfdd -->
      <template v-else>
        <el-tab-pane label="转发遥测" name="zfyc">
          <ForwardTable ref="forwardTableRef" :device="device" type="zfyc" @open-set="openZfSetDialog" />
        </el-tab-pane>

        <el-tab-pane label="转发遥信" name="zfyx">
          <ForwardTable ref="forwardTableRef" :device="device" type="zfyx" @open-set="openZfSetDialog" />
        </el-tab-pane>

        <el-tab-pane label="转发电度" name="zfdd">
          <ForwardTable ref="forwardTableRef" :device="device" type="zfdd" @open-set="openZfSetDialog" />
        </el-tab-pane>
      </template>
    </el-tabs>

    <!-- <template #footer>
      <div class="point-footer">
        <span v-if="mode === 'forward'">
          共 {{ forwardTableRef?.dataCount || 0 }} 条{{ getTabLabel(activeTab) }}转发配置
        </span>
        <span v-else> 共 {{ pointTableRef?.dataCount || 0 }} 条{{ getTabLabel(activeTab) }}点数据 </span>
        <el-button @click="handleClose">关闭</el-button>
      </div>
    </template> -->

    <!-- 设置值弹框（yc/yx/dd） -->
    <el-dialog
      v-model="setDialogVisible"
      :title="`设置${getTabLabel(activeTab)}点 - ${currentSetPoint?.name || ''} (点号: ${currentSetPoint?.pointId})`"
      width="400px"
      draggable
      :modal="true"
      :lock-scroll="false"
    >
      <el-form label-width="100px">
        <el-form-item label="当前值">
          <span>{{ formatRawValue(currentSetPoint) }}</span>
        </el-form-item>
        <el-form-item label="设置值">
          <template v-if="activeTab === 'yc' || activeTab === 'dd'">
            <el-input-number v-model="setValue" :step="1" style="width: 100%" />
          </template>
          <template v-else-if="activeTab === 'yx'">
            <el-radio-group v-model="setValue">
              <el-radio :value="0">分</el-radio>
              <el-radio :value="1">合</el-radio>
            </el-radio-group>
          </template>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="setDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmSet" :loading="setLoading">确认</el-button>
      </template>
    </el-dialog>

    <!-- 转发配置设置源点弹框 -->
    <el-dialog
      v-model="zfSetDialogVisible"
      :title="`设置源点值 - ${currentZfSetPoint?.srcPointName || ''} (源点号: ${currentZfSetPoint?.srcPointNo})`"
      width="400px"
      draggable
      :modal="true"
      :lock-scroll="false"
    >
      <el-form label-width="100px">
        <el-form-item label="当前值">
          <span>{{ formatZfRawValue(currentZfSetPoint) }}</span>
        </el-form-item>
        <el-form-item label="设置值">
          <template v-if="activeTab === 'zfyc' || activeTab === 'zfdd'">
            <el-input-number v-model="zfSetValue" :min="0" :step="1" style="width: 100%" />
          </template>
          <template v-else-if="activeTab === 'zfyx'">
            <el-radio-group v-model="zfSetValue">
              <el-radio :value="0">分</el-radio>
              <el-radio :value="1">合</el-radio>
            </el-radio-group>
          </template>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="zfSetDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmZfSet" :loading="zfSetLoading">确认</el-button>
      </template>
    </el-dialog>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ref, computed, onUnmounted, watch } from "vue"
import { ElMessage } from "element-plus"
import { controlPoint } from "@/api/pskxRtdb"
import PointTable from "./PointTable.vue"
import ForwardTable from "./ForwardTable.vue"

const dialogVisible = defineModel<boolean>("visible", { default: false })

const props = defineProps<{
  device: any
  mode: "point" | "forward"
}>()

const emit = defineEmits<{
  (e: "close"): void
}>()

// 子组件引用
const pointTableRef = ref<InstanceType<typeof PointTable>>()
const forwardTableRef = ref<InstanceType<typeof ForwardTable>>()

// 当前激活的 Tab
const activeTab = ref("yc")

// 设置弹框相关
const setDialogVisible = ref(false)
const currentSetPoint = ref<any>(null)
const setValue = ref(0)
const setLoading = ref(false)

// 转发设置弹框相关
const zfSetDialogVisible = ref(false)
const currentZfSetPoint = ref<any>(null)
const zfSetValue = ref(0)
const zfSetLoading = ref(false)

const dialogTitle = computed(() => {
  const name = props.device?.RtuCode || ""
  const no = props.device?.RtuNo || ""
  const modeText = props.mode === "point" ? "测点" : "转发点"
  return `${name} (装置号: ${no}) - ${modeText}查看`
})

// 获取 Tab 标签名
const getTabLabel = (tabName: string) => {
  const map: Record<string, string> = {
    yc: "遥测",
    yx: "遥信",
    dd: "电度",
    yk: "遥控",
    zfyc: "转发遥测",
    zfyx: "转发遥信",
    zfdd: "转发电度"
  }
  return map[tabName] || tabName
}

// 格式化函数
const formatRawValue = (row: any) => {
  if (!row || row.rawValue === undefined || row.rawValue === null) return "-"
  if (activeTab.value === "yx") {
    return row.rawValue === 1 ? "合" : "分"
  }
  return row.rawValue.toLocaleString()
}

const formatZfRawValue = (row: any) => {
  if (!row) return "-"
  if (activeTab.value === "zfyx") {
    return row.rawValue === 1 ? "合" : "分"
  }
  return row.rawValue !== undefined ? row.rawValue.toLocaleString() : "-"
}

// 打开设置弹框（由子组件触发）
const openSetDialog = (row: any) => {
  currentSetPoint.value = row
  if (activeTab.value === "yx") {
    setValue.value = row.rawValue === 1 ? 1 : 0
  } else {
    setValue.value = row.rawValue
  }
  setDialogVisible.value = true
}

// 确认设置
const confirmSet = async () => {
  if (!currentSetPoint.value || !props.device) return

  let type = ""
  if (activeTab.value === "yc") type = "setyc"
  else if (activeTab.value === "yx") type = "setyx"
  else if (activeTab.value === "dd") type = "setdd"
  else return

  setLoading.value = true
  try {
    const res = await controlPoint(type, props.device.RtuNo, currentSetPoint.value.pointId, setValue.value)
    if (res.code === 0) {
      ElMessage.success("设置成功")
      setDialogVisible.value = false
      // 刷新当前 tab 数据
      // pointTableRef.value?.refresh()
    } else {
      ElMessage.error(res.msg || "设置失败")
    }
  } catch (error) {
    console.error("设置失败:", error)
    ElMessage.error("设置失败")
  } finally {
    setLoading.value = false
  }
}

// 打开转发设置弹框（由子组件触发）
const openZfSetDialog = (row: any) => {
  currentZfSetPoint.value = row
  if (activeTab.value === "zfyx") {
    zfSetValue.value = row.rawValue === 1 ? 1 : 0
  } else {
    zfSetValue.value = row.rawValue
  }
  zfSetDialogVisible.value = true
}

// 确认转发设置
const confirmZfSet = async () => {
  if (!currentZfSetPoint.value || !props.device) return

  let type = ""
  if (activeTab.value === "zfyc") type = "setyc"
  else if (activeTab.value === "zfyx") type = "setyx"
  else if (activeTab.value === "zfdd") type = "setdd"
  else return

  zfSetLoading.value = true
  try {
    const res = await controlPoint(
      type,
      currentZfSetPoint.value.srcRtuNo,
      currentZfSetPoint.value.srcPointNo,
      zfSetValue.value
    )
    if (res.code === 0) {
      ElMessage.success("设置成功")
      zfSetDialogVisible.value = false
      forwardTableRef.value?.refresh()
    } else {
      ElMessage.error(res.msg || "设置失败")
    }
  } catch (error) {
    console.error("设置失败:", error)
    ElMessage.error("设置失败")
  } finally {
    zfSetLoading.value = false
  }
}

// Tab 切换
const handleTabChange = (tab: string) => {
  activeTab.value = tab
}

// 关闭弹窗
const handleClose = () => {
  // 停止所有子组件的刷新
  pointTableRef.value?.stopRefresh()
  forwardTableRef.value?.stopRefresh()
  dialogVisible.value = false
  emit("close")
}

// 打开方法
const open = async (row: any, type?: string) => {
  // 根据 mode 设置默认 Tab
  if (props.mode === "forward") {
    // 转发模式：默认显示转发遥测
    activeTab.value = type || "zfyc"
  } else {
    // 测点模式：默认显示遥测
    activeTab.value = type || "yc"
  }
}

// 当 dialog 打开时，确保子组件加载数据
watch(dialogVisible, (newVal) => {
  if (newVal && props.device) {
    // 延迟一下确保 DOM 渲染完成
    setTimeout(() => {
      if (props.mode === "forward") {
        forwardTableRef.value?.refresh()
      } else {
        pointTableRef.value?.refresh()
      }
    }, 100)
  }
})

defineExpose({ open })

onUnmounted(() => {
  pointTableRef.value?.stopRefresh()
  forwardTableRef.value?.stopRefresh()
})
</script>

<style lang="scss" scoped>
.point-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 10px;
  font-size: 13px;
  color: #909399;
}

:deep(.el-tabs__header) {
  margin-bottom: 15px;
}
</style>
