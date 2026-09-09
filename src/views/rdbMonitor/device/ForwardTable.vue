<template>
  <div>
    <div class="point-toolbar">
      <div class="toolbar-left">
        <el-input
          v-model="searchPointNo"
          placeholder="按点号搜索"
          size="small"
          clearable
          style="width: 120px"
          :prefix-icon="Search"
          @input="handleSearch"
        />
        <el-input
          v-model="searchKeyword"
          placeholder="按名称搜索"
          size="small"
          clearable
          style="width: 200px"
          :prefix-icon="Search"
          @input="handleSearch"
        />
      </div>
      <div class="toolbar-right">
        <span style="font-size: 12px; color: var(--zf-text-secondary)">● 自动刷新中 (500ms)</span>
        <el-button size="small" @click="refresh" :loading="loading">刷新</el-button>
      </div>
    </div>

    <div class="virtual-table-wrapper">
      <!-- 表头 -->
      <div class="virtual-table-header">
        <div class="header-cell" style="width: 60px">序号</div>
        <div class="header-cell" style="width: 100px">转发点号</div>
        <div class="header-cell" style="min-width: 170px; flex: 1">来源点名称</div>
        <div class="header-cell" v-if="type === 'zfyc' || type === 'zfdd'" style="width: 100px">系数</div>
        <div class="header-cell" v-if="type === 'zfyx'" style="width: 80px">取反</div>
        <div class="header-cell" style="width: 120px">原始值</div>
        <div class="header-cell" style="width: 120px">计算值</div>
        <div class="header-cell" style="width: 120px">上次值</div>
        <div class="header-cell" style="width: 130px">刷新标志</div>
        <div class="header-cell" style="width: 150px">操作</div>
      </div>

      <!-- 虚拟滚动列表 -->
      <RecycleScroller
        ref="scrollerRef"
        class="virtual-scroller"
        :items="paginatedZfPoints"
        :item-size="40"
        :buffer="200"
        :prerender="20"
        key-field="forwardPoint"
        :style="{ height: tableHeight + 'px' }"
        v-loading="loading"
        element-loading-text="加载中..."
      >
        <template #default="{ item, index }">
          <div class="virtual-table-row" :class="{ 'is-even': index % 2 === 0 }">
            <div class="row-cell" style="width: 60px; flex-shrink: 0">
              {{ (currentPage - 1) * pageSize + index + 1 }}
            </div>
            <div class="row-cell" style="width: 100px; flex-shrink: 0">{{ item.forwardPoint }}</div>
            <div class="row-cell" style="min-width: 170px; flex: 1" :title="item.srcPointName">
              <span class="text-ellipsis">{{ item.srcPointName }}</span>
            </div>
            <div class="row-cell" v-if="type === 'zfyc' || type === 'zfdd'" style="width: 100px; flex-shrink: 0">
              {{ item.coef }}
            </div>
            <div class="row-cell" v-if="type === 'zfyx'" style="width: 80px; flex-shrink: 0">
              <span :style="{ color: item.freverse === 1 ? 'var(--zf-warning)' : 'var(--zf-text-light)' }">
                {{ item.freverse === 1 ? "是" : "否" }}
              </span>
            </div>
            <div class="row-cell" style="width: 120px; flex-shrink: 0">
              <span>{{ formatRawValue(item) }}</span>
            </div>
            <div class="row-cell" style="width: 120px; flex-shrink: 0">
              <span :style="{ color: getCalcValueColor(item) }">{{ formatCalcValue(item) }}</span>
            </div>
            <div class="row-cell" style="width: 120px; flex-shrink: 0">
              <span>{{ formatOldValue(item) }}</span>
            </div>
            <div class="row-cell" style="width: 130px; flex-shrink: 0">
              <span>{{ item.flag }}</span>
            </div>
            <div class="row-cell" style="width: 150px; flex-shrink: 0">
              <span class="action-link action-primary" @click="emit('open-set', item)">设置源点</span>
            </div>
          </div>
        </template>
      </RecycleScroller>
    </div>

    <div class="point-pager-wrapper" v-if="filteredZfPoints.length > 0">
      <el-pagination
        background
        :page-sizes="[20, 50, 100, 200]"
        :page-size="pageSize"
        :total="filteredZfPoints.length"
        :current-page="currentPage"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, onActivated } from "vue"
import { RecycleScroller } from "vue-virtual-scroller"
import "vue-virtual-scroller/dist/vue-virtual-scroller.css"
import { ElMessage } from "element-plus"
import { Search } from "@element-plus/icons-vue"
import { getZfConfig } from "@/api/pskxRtdb"
import { getPointsByDeviceId } from "@/api/pskxDB"

const props = defineProps<{
  device: any
  type: string
}>()

const emit = defineEmits<{
  (e: "open-set", row: any): void
}>()

const scrollerRef = ref()
const tableHeight = ref(0)
const loading = ref(false)
const zfPointsData = ref<any[]>([])
const searchPointNo = ref("")
const searchKeyword = ref("")
const currentPage = ref(1)
const pageSize = ref(100)
const srcPointDescCache = ref<Map<string, Map<number, any>>>(new Map())
let refreshTimer: any = null

const dataCount = computed(() => zfPointsData.value.length)

// 计算表格高度
const calculateTableHeight = () => {
  const toolbarHeight = 56
  const headerHeight = 40
  const paginationHeight = 60
  const padding = 10
  const availableHeight = window.innerHeight - toolbarHeight - headerHeight - paginationHeight - padding
  const minHeight = 250
  const maxHeight = 600
  tableHeight.value = Math.min(Math.max(minHeight, availableHeight), maxHeight)
}

// 过滤
const filteredZfPoints = computed(() => {
  let result = zfPointsData.value
  if (searchPointNo.value) {
    const no = parseInt(searchPointNo.value)
    if (!isNaN(no)) {
      result = result.filter((p) => p.forwardPoint === no)
    }
  }
  if (searchKeyword.value) {
    const kw = searchKeyword.value.toLowerCase()
    result = result.filter((p) => p.srcPointName && p.srcPointName.toLowerCase().includes(kw))
  }
  return result
})

const paginatedZfPoints = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredZfPoints.value.slice(start, start + pageSize.value)
})

// 格式化
const formatRawValue = (row: any) => {
  if (props.type === "zfyx") {
    return row.rawValue === 1 ? "合" : "分"
  }
  return row.rawValue !== undefined ? row.rawValue.toLocaleString() : "-"
}

const formatCalcValue = (row: any) => {
  if (props.type === "zfyx") {
    return row.calcValue === 1 ? "合" : "分"
  }
  return row.calcValue !== undefined ? row.calcValue.toFixed(4).replace(/\.?0+$/, "") : "-"
}

const formatOldValue = (row: any) => {
  if (props.type === "zfyx") {
    return row.oldValue === 1 ? "合" : "分"
  }
  return row.oldValue !== undefined ? row.oldValue.toLocaleString() : "-"
}

const getCalcValueColor = (row: any) => {
  if (props.type === "zfyx") {
    return row.calcValue === 1 ? "var(--zf-danger)" : "var(--zf-success)"
  }
  return "var(--zf-calc-value)"
}

// 获取来源装置名称
const getSrcDeviceName = (rtuNo: number) => {
  return `装置${rtuNo}`
}

// 获取来源装置的点表描述
const fetchSrcPointDescOnce = async (deviceId: number, type: string) => {
  const cacheKey = `${deviceId}_${type}`
  if (srcPointDescCache.value.has(cacheKey)) {
    return srcPointDescCache.value.get(cacheKey)
  }

  try {
    const res = await getPointsByDeviceId(type, deviceId)
    if (res.code === 0 && res.data) {
      const descMap = new Map()
      if (type === "yc") {
        res.data.forEach((p: any) => {
          descMap.set(p.遥测点, { name: p.遥测名称 })
        })
      } else if (type === "yx") {
        res.data.forEach((p: any) => {
          descMap.set(p.遥信点, { name: p.遥信名称 })
        })
      } else if (type === "dd") {
        res.data.forEach((p: any) => {
          descMap.set(p.电度点, { name: p.电度名称 })
        })
      }
      srcPointDescCache.value.set(cacheKey, descMap)
      return descMap
    }
    return new Map()
  } catch (error) {
    console.error("获取来源点表描述失败:", error)
    return new Map()
  }
}

// 初始化转发配置数据
const initZfData = async (data: any[], type: string) => {
  const pointType = type === "zfyc" ? "yc" : type === "zfyx" ? "yx" : "dd"
  const results = []

  for (const item of data) {
    let srcPointNo,
      forwardPoint,
      coef = 1,
      freverse = 0

    if (type === "zfyc") {
      forwardPoint = item.YcNo
      srcPointNo = item.sr_ycno
      coef = item.coef || 1
    } else if (type === "zfyx") {
      forwardPoint = item.YxNo
      srcPointNo = item.sr_yxno
      freverse = item.freverse || 0
    } else {
      forwardPoint = item.DdNo
      srcPointNo = item.sr_ddno
      coef = item.coef || 1
    }

    const srcRtuNo = item.sr_rtuno
    const srcDeviceName = getSrcDeviceName(srcRtuNo)
    const descMap = await fetchSrcPointDescOnce(srcRtuNo, pointType)
    const pointDesc = descMap.get(srcPointNo)
    const srcPointName = pointDesc?.name || `点${srcPointNo}`

    results.push({
      forwardPoint: forwardPoint,
      srcPointName: srcPointName,
      srcPointNo: srcPointNo,
      srcRtuNo: srcRtuNo,
      srcDeviceName: srcDeviceName,
      coef: coef,
      freverse: freverse,
      rawValue: 0,
      oldValue: 0,
      calcValue: 0,
      flag: 0
    })
  }

  results.sort((a, b) => a.forwardPoint - b.forwardPoint)
  return results
}

// 完整加载数据
const fetchDataFull = async () => {
  if (!props.device) return
  loading.value = true

  try {
    const res = await getZfConfig(props.type, props.device.RtuNo)
    if (res.code === 0) {
      const initData = await initZfData(res.data || [], props.type)

      const res2 = await getZfConfig(props.type, props.device.RtuNo)
      if (res2.code === 0 && res2.data) {
        const dataMap = new Map()
        for (const item of res2.data) {
          let forwardPoint, rawValue, oldValue, flag
          if (props.type === "zfyc") {
            forwardPoint = item.YcNo
            rawValue = item.Val
            oldValue = item.OldVal
            flag = item.flag !== undefined ? item.flag : 0
          } else if (props.type === "zfyx") {
            forwardPoint = item.YxNo
            rawValue = item.Val
            oldValue = item.OldVal
            flag = item.flag !== undefined ? item.flag : 0
          } else {
            forwardPoint = item.DdNo
            rawValue = item.Val
            oldValue = item.OldVal
            flag = item.flag !== undefined ? item.flag : 0
          }
          dataMap.set(forwardPoint, { rawValue, oldValue, flag })
        }

        for (const point of initData) {
          const val = dataMap.get(point.forwardPoint)
          if (val) {
            if (props.type === "zfyc" || props.type === "zfdd") {
              point.calcValue = val.rawValue * point.coef
            } else {
              point.calcValue = point.freverse === 1 ? (val.rawValue === 1 ? 0 : 1) : val.rawValue
            }
            point.rawValue = val.rawValue
            point.oldValue = val.oldValue
            point.flag = val.flag
          }
        }
      }

      zfPointsData.value = initData
      currentPage.value = 1
    } else {
      ElMessage.error(res.msg || "获取转发配置失败")
    }
  } catch (error) {
    console.error("获取转发配置失败:", error)
  } finally {
    loading.value = false
  }
}

// 增量更新
const updateDataIncremental = async () => {
  if (!props.device || loading.value || zfPointsData.value.length === 0) return

  try {
    const res = await getZfConfig(props.type, props.device.RtuNo)
    if (res.code === 0 && res.data) {
      const dataMap = new Map()
      for (const item of res.data) {
        let forwardPoint, rawValue, oldValue, flag
        if (props.type === "zfyc") {
          forwardPoint = item.YcNo
          rawValue = item.Val
          oldValue = item.OldVal
          flag = item.flag !== undefined ? item.flag : 0
        } else if (props.type === "zfyx") {
          forwardPoint = item.YxNo
          rawValue = item.Val
          oldValue = item.OldVal
          flag = item.flag !== undefined ? item.flag : 0
        } else {
          forwardPoint = item.DdNo
          rawValue = item.Val
          oldValue = item.OldVal
          flag = item.flag !== undefined ? item.flag : 0
        }
        dataMap.set(forwardPoint, { rawValue, oldValue, flag })
      }

      requestAnimationFrame(() => {
        for (let i = 0; i < zfPointsData.value.length; i++) {
          const point = zfPointsData.value[i]
          const newVal = dataMap.get(point.forwardPoint)
          if (newVal) {
            let calcValue = point.calcValue
            if (props.type === "zfyc" || props.type === "zfdd") {
              calcValue = newVal.rawValue * point.coef
            } else if (props.type === "zfyx") {
              calcValue = point.freverse === 1 ? (newVal.rawValue === 1 ? 0 : 1) : newVal.rawValue
            }
            point.rawValue = newVal.rawValue
            point.oldValue = newVal.oldValue
            point.calcValue = calcValue
            point.flag = newVal.flag
          }
        }
        zfPointsData.value = [...zfPointsData.value]
      })
    }
  } catch (error) {
    console.error("增量更新转发配置失败:", error)
  }
}

// 搜索和分页
const handleSearch = () => {
  currentPage.value = 1
}
const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}
const handleCurrentChange = (page: number) => {
  currentPage.value = page
  nextTick(() => {
    if (scrollerRef.value) {
      scrollerRef.value.scrollToItem(0)
    }
  })
}

// 刷新
const refresh = () => {
  fetchDataFull()
}

// 启动自动刷新
const startRefresh = () => {
  if (refreshTimer) clearInterval(refreshTimer)
  refreshTimer = setInterval(() => {
    if (!loading.value && zfPointsData.value.length > 0) {
      updateDataIncremental()
    }
  }, 500)
}

const stopRefresh = () => {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
}

// 窗口大小变化时重新计算表格高度
const handleResize = () => {
  calculateTableHeight()
}

// 监听 device 变化
watch(
  () => props.device,
  () => {
    if (props.device) {
      fetchDataFull()
      nextTick(() => {
        calculateTableHeight()
      })
      startRefresh()
    }
  },
  { immediate: true }
)

// 监听 type 变化
watch(
  () => props.type,
  () => {
    if (props.device) {
      fetchDataFull()
      nextTick(() => {
        calculateTableHeight()
      })
    }
  }
)

onMounted(() => {
  if (props.device) {
    fetchDataFull()
    startRefresh()
  }
  nextTick(() => {
    calculateTableHeight()
  })
  window.addEventListener("resize", handleResize)
})

onActivated(() => {
  nextTick(() => {
    calculateTableHeight()
  })
})

onUnmounted(() => {
  stopRefresh()
  window.removeEventListener("resize", handleResize)
})

defineExpose({ refresh, stopRefresh, dataCount })
</script>

<style lang="scss">
// ==================== CSS变量定义 ====================
:root {
  --zf-border: rgba(0, 0, 0, 0.06);
  --zf-border-header: rgba(0, 0, 0, 0.04);

  --zf-text: #2c3e50;
  --zf-text-secondary: #6b7a8a;
  --zf-text-light: #b0b8c4;

  --zf-primary: #409eff;
  --zf-success: #67c23a;
  --zf-warning: #e6a23c;
  --zf-danger: #f56c6c;

  --zf-calc-value: #d4880f;
  --zf-scrollbar: rgba(0, 0, 0, 0.12);
  --zf-scrollbar-hover: rgba(0, 0, 0, 0.18);
}

// 暗色主题
@media (prefers-color-scheme: dark) {
  :root {
    --zf-border: rgba(255, 255, 255, 0.06);
    --zf-border-header: rgba(255, 255, 255, 0.04);

    --zf-text: #e8e8e8;
    --zf-text-secondary: #8a9aaa;
    --zf-text-light: #5a6a7a;

    --zf-primary: #4d8bf7;
    --zf-success: #67c23a;
    --zf-warning: #e6a23c;
    --zf-danger: #f56c6c;

    --zf-calc-value: #e6b84c;
    --zf-scrollbar: rgba(255, 255, 255, 0.12);
    --zf-scrollbar-hover: rgba(255, 255, 255, 0.18);
  }
}
</style>

<style lang="scss" scoped>
.point-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--zf-border-header);
  flex-wrap: wrap;
  gap: 12px;

  .toolbar-left {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
  }
  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 12px;
  }
}

.virtual-table-wrapper {
  border: 1px solid var(--zf-border);
  border-radius: 4px;
  overflow: hidden;
  -webkit-overflow-scrolling: touch;
}

// 表头样式 - 无背景色
.virtual-table-header {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--zf-border-header);
  height: 40px;
  flex-shrink: 0;

  .header-cell {
    padding: 0 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--zf-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 40px;
    border-right: 1px solid var(--zf-border);

    &:last-child {
      border-right: none;
    }
  }
}

// 虚拟滚动列表样式
.virtual-scroller {
  border: none;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  will-change: scroll-position;

  :deep(.vue-recycle-scroller__item-wrapper) {
    border: none;
    transform: translateZ(0);
    -webkit-transform: translateZ(0);
  }

  :deep(.vue-recycle-scroller__item-view) {
    border-bottom: none;
    transform: translateZ(0);
    -webkit-transform: translateZ(0);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    contain: layout style;
  }
}

// 数据行样式
.virtual-table-row {
  display: flex;
  align-items: center;
  height: 40px;
  border-bottom: 1px solid var(--zf-border);
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  will-change: transform;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  contain: layout style;

  // 偶数行 - 使用极淡透明色
  &.is-even {
    background: rgba(0, 0, 0, 0.02);
  }

  // hover效果
  &:hover {
    background: rgba(64, 158, 255, 0.04);
  }

  .row-cell {
    padding: 0 8px;
    font-size: 13px;
    // color: var(--zf-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 40px;
    text-rendering: optimizeSpeed;
    -webkit-font-smoothing: antialiased;
    contain: layout style;

    &:last-child {
      border-right: none;
    }

    .text-ellipsis {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

// 暗色主题下的行背景
@media (prefers-color-scheme: dark) {
  .virtual-table-row {
    &.is-even {
      background: rgba(255, 255, 255, 0.02);
    }

    &:hover {
      background: rgba(77, 139, 247, 0.06);
    }
  }
}

// 加载状态
:deep(.el-loading-mask) {
  z-index: 10;
  background: rgba(255, 255, 255, 0.5);

  .el-loading-spinner {
    .circular {
      .path {
        stroke: var(--zf-primary);
      }
    }
    .el-loading-text {
      color: var(--zf-text-secondary);
    }
  }
}

@media (prefers-color-scheme: dark) {
  :deep(.el-loading-mask) {
    background: rgba(0, 0, 0, 0.5);
  }
}

.point-pager-wrapper {
  margin-top: 15px;
  display: flex;
  justify-content: flex-end;
}

// 操作链接样式
.action-link {
  cursor: pointer;
  margin: 0 6px;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 3px;
  transition: none;
  user-select: none;
  display: inline-block;

  &:hover {
    text-decoration: underline;
    opacity: 0.8;
  }

  &:active {
    transform: scale(0.95);
  }
}

.action-primary {
  color: var(--zf-primary);
  &:hover {
    background: rgba(64, 158, 255, 0.06);
  }
}

// 滚动条样式
:deep(.vue-recycle-scroller) {
  &::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }

  &::-webkit-scrollbar-track {
    border-radius: 3px;
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 3px;
    min-height: 30px;
    background: var(--zf-scrollbar);

    &:hover {
      background: var(--zf-scrollbar-hover);
    }
  }
}

// Element Plus 组件样式覆盖 - 只改边框和文字颜色
:deep(.el-input) {
  .el-input__wrapper {
    border-color: var(--zf-border);

    .el-input__inner {
      color: var(--zf-text);

      &::placeholder {
        color: var(--zf-text-light);
      }
    }

    &:hover {
      border-color: var(--zf-primary);
    }

    &.is-focus {
      border-color: var(--zf-primary);
      box-shadow: 0 0 0 1px var(--zf-primary);
    }
  }
}

:deep(.el-pagination) {
  .el-pagination__total {
    color: var(--zf-text-secondary);
  }

  .el-pagination__sizes {
    .el-select {
      .el-input__wrapper {
        .el-input__inner {
          color: var(--zf-text);
        }
      }
    }
  }

  .btn-prev,
  .btn-next {
    color: var(--zf-text-secondary);
    border-color: var(--zf-border);

    &:hover {
      color: var(--zf-primary);
    }
  }

  .el-pager {
    li {
      color: var(--zf-text-secondary);
      border-color: var(--zf-border);

      &:hover {
        color: var(--zf-primary);
      }

      &.is-active {
        color: var(--zf-primary);
        border-color: var(--zf-primary);
      }
    }
  }

  .el-pagination__jump {
    color: var(--zf-text-secondary);

    .el-input__wrapper {
      .el-input__inner {
        color: var(--zf-text);
      }
    }
  }
}
</style>
