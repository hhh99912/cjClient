<template>
  <el-popover v-model:visible="visible" placement="left-start" :width="360" trigger="click">
    <template #reference>
      <el-button size="small" plain :type="type || 'primary'" class="picker-trigger-btn">
        {{ buttonText || "选点" }}
      </el-button>
    </template>

    <div class="point-picker-pop">
      <div class="pp-header">
        <el-radio-group v-model="activeType" size="small">
          <el-radio-button value="yc">遥测</el-radio-button>
          <el-radio-button value="yx">遥信</el-radio-button>
          <el-radio-button value="ym">电度</el-radio-button>
          <el-radio-button value="yk">遥控/调</el-radio-button>
        </el-radio-group>
      </div>

      <el-input
        v-model="keyword"
        size="small"
        clearable
        placeholder="搜索转发点号或名称（如: 有功 / 电压 / 逆变器）"
        style="margin: 8px 0"
      />

      <div class="pp-list">
        <div v-for="pt in filteredList" :key="`${activeType}_${pt.No}`" class="pp-item" @click="pickPoint(pt)">
          <span class="pp-code">{{ emitTag }}:{{ pt.No }}</span>
          <span class="pp-name" :title="pt.Name">{{ pt.Name }}</span>
        </div>
        <div v-if="filteredList.length === 0" class="pp-empty">当前转发装置暂无匹配点位，可下方直接输入点号</div>
      </div>

      <div class="pp-manual">
        <span>手动点号:</span>
        <el-input-number v-model="manualNo" :min="0" :max="9999" size="small" style="width: 110px" />
        <el-button size="small" type="primary" @click="pickManual">确定</el-button>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue"
import type { ForwardPointItem, ForwardPointsMap, PointTypeStr } from "./types"

const props = defineProps<{
  forwardPoints: ForwardPointsMap
  defaultType?: PointTypeStr
  mode?: "token" | "no"
  buttonText?: string
  type?: "" | "primary" | "success" | "warning" | "danger" | "info"
}>()

const emit = defineEmits<{
  (e: "select", value: string, meta: { type: PointTypeStr; no: number; name: string }): void
}>()

const visible = ref(false)
const activeType = ref<PointTypeStr>(props.defaultType === "yt" ? "yk" : props.defaultType || "yc")
const keyword = ref("")
const manualNo = ref(0)

watch(
  () => props.defaultType,
  (val) => {
    if (val) activeType.value = val === "yt" ? "yk" : val
  }
)

const emitTag = computed(() => {
  if (activeType.value === "yk" && props.defaultType === "yt") return "yt"
  return activeType.value
})

const currentList = computed(() => {
  return props.forwardPoints[activeType.value] || []
})

const filteredList = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return currentList.value.slice(0, 80)
  return currentList.value
    .filter((p) => String(p.No).includes(kw) || (p.Name || "").toLowerCase().includes(kw))
    .slice(0, 80)
})

function pickPoint(pt: ForwardPointItem) {
  const outType = emitTag.value
  const val = props.mode === "no" ? String(pt.No) : `[${outType}:${pt.No}]`
  emit("select", val, { type: outType, no: pt.No, name: pt.Name })
  visible.value = false
}

function pickManual() {
  const no = Number(manualNo.value ?? 0)
  const outType = emitTag.value
  const val = props.mode === "no" ? String(no) : `[${outType}:${no}]`
  emit("select", val, { type: outType, no, name: `${outType}:${no}` })
  visible.value = false
}
</script>

<style scoped lang="scss">
.picker-trigger-btn {
  padding: 4px 8px;
  flex-shrink: 0;
}

.point-picker-pop {
  .pp-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .pp-list {
    max-height: 220px;
    overflow-y: auto;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    background: #f8fafc;
  }
  .pp-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    font-size: 12px;
    cursor: pointer;
    border-bottom: 1px solid #f1f5f9;
    &:hover {
      background: #eff6ff;
    }
    .pp-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 700;
      color: #0284c7;
      min-width: 56px;
      flex-shrink: 0;
    }
    .pp-name {
      color: #1e293b;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  .pp-empty {
    padding: 18px 10px;
    text-align: center;
    font-size: 12px;
    color: #94a3b8;
  }
  .pp-manual {
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: #475569;
  }
}
</style>
