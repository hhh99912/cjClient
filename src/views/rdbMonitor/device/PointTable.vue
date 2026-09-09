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
        <span style="font-size: 12px; color: var(--point-text-secondary)">● 自动刷新中 (500ms)</span>
        <el-button size="small" @click="refresh" :loading="loading">刷新</el-button>
      </div>
    </div>

    <!-- 表头 -->
    <div class="virtual-table-wrapper">
      <div class="virtual-table-header" v-if="type !== 'yk'">
        <div class="header-cell" style="width: 60px">序号</div>
        <div class="header-cell" style="width: 80px">点号</div>
        <div class="header-cell" style="min-width: 180px; flex: 1">点名称</div>
        <div class="header-cell" style="width: 120px">原始值</div>
        <div class="header-cell" v-if="type === 'yc' || type === 'dd'" style="width: 100px">系数</div>
        <div class="header-cell" v-if="type === 'yc' || type === 'dd'" style="width: 140px">计算值</div>
        <div class="header-cell" v-if="type === 'yc' || type === 'dd'" style="width: 80px">单位</div>
        <div class="header-cell" style="width: 100px">设点标志</div>
        <div class="header-cell" style="width: 100px">变化标志</div>
        <div class="header-cell" style="width: 200px">操作</div>
      </div>

      <div class="virtual-table-header" v-else>
        <div class="header-cell" style="width: 60px">序号</div>
        <div class="header-cell" style="width: 80px">点号</div>
        <div class="header-cell" style="min-width: 200px; flex: 1">点名称</div>
        <div class="header-cell" style="width: 250px">遥控</div>
        <div class="header-cell" style="width: 250px">遥调</div>
      </div>

      <!-- 虚拟滚动列表 -->
      <RecycleScroller
        v-if="type !== 'yk'"
        ref="scrollerRef"
        class="virtual-scroller"
        :items="paginatedPoints"
        :item-size="40"
        :buffer="200"
        :prerender="20"
        key-field="pointId"
        :style="{ height: tableHeight + 'px' }"
        v-loading="loading"
        element-loading-text="加载中..."
      >
        <template #default="{ item, index }">
          <div class="virtual-table-row" :class="{ 'is-even': index % 2 === 0 }">
            <div class="row-cell" style="width: 60px; flex-shrink: 0">
              {{ (currentPage - 1) * pageSize + index + 1 }}
            </div>
            <div class="row-cell" style="width: 80px; flex-shrink: 0">{{ item.pointId }}</div>
            <div class="row-cell" style="min-width: 180px; flex: 1" :title="item.name">
              <span class="text-ellipsis">{{ item.name }}</span>
            </div>
            <div class="row-cell" style="width: 120px; flex-shrink: 0">
              <span :style="{ color: getValueColor(item) }">{{ formatRawValue(item) }}</span>
            </div>
            <div class="row-cell" v-if="type === 'yc' || type === 'dd'" style="width: 100px; flex-shrink: 0">
              {{ item.factor || 1 }}
            </div>
            <div class="row-cell" v-if="type === 'yc' || type === 'dd'" style="width: 140px; flex-shrink: 0">
              <span style="color: var(--point-calc-value)">{{ formatCalcValue(item.calcValue) }}</span>
            </div>
            <div class="row-cell" v-if="type === 'yc' || type === 'dd'" style="width: 80px; flex-shrink: 0">
              {{ item.unit || "-" }}
            </div>
            <div class="row-cell" style="width: 100px; flex-shrink: 0">
              <span :style="{ color: item.setflag === 255 ? 'var(--point-warning)' : 'var(--point-text-light)' }">
                {{ formatSetFlag(item.setflag) }}
              </span>
            </div>
            <div class="row-cell" style="width: 100px; flex-shrink: 0">
              <span :style="{ color: item.changeflag === 255 ? 'var(--point-danger)' : 'var(--point-text-light)' }">
                {{ formatChangeFlag(item.changeflag) }}
              </span>
            </div>
            <div class="row-cell" style="width: 200px; flex-shrink: 0">
              <span class="action-link action-primary" @click="emit('open-set', item)">设置</span>
              <span v-if="type === 'yc'" class="action-link action-success" @click="openHistoryChart(item)">曲线</span>
            </div>
          </div>
        </template>
      </RecycleScroller>

      <!-- 遥控点虚拟滚动 -->
      <RecycleScroller
        v-else
        ref="scrollerRef"
        class="virtual-scroller"
        :items="paginatedPoints"
        :item-size="60"
        :buffer="200"
        :prerender="20"
        key-field="pointId"
        :style="{ height: tableHeight + 'px' }"
        v-loading="loading"
        element-loading-text="加载中..."
      >
        <template #default="{ item, index }">
          <div class="virtual-table-row yk-row" :class="{ 'is-even': index % 2 === 0 }">
            <div class="row-cell" style="width: 60px; flex-shrink: 0">
              {{ (currentPage - 1) * pageSize + index + 1 }}
            </div>
            <div class="row-cell" style="width: 80px; flex-shrink: 0">{{ item.pointId }}</div>
            <div class="row-cell" style="min-width: 200px; flex: 1" :title="item.name">
              <span class="text-ellipsis">{{ item.name }}</span>
            </div>
            <div class="row-cell" style="width: 250px; flex-shrink: 0">
              <div class="yk-cell">
                <el-radio-group v-model="ykControlValue[item.pointId]" size="small">
                  <el-radio :value="0">分</el-radio>
                  <el-radio :value="1">合</el-radio>
                </el-radio-group>
                <span class="action-link action-primary" @click="executeYkSelect(item)" style="margin-left: 8px"
                  >选择</span
                >
                <span class="action-link action-success" @click="executeYkExec(item)" style="margin-left: 4px"
                  >执行</span
                >
              </div>
            </div>
            <div class="row-cell" style="width: 250px; flex-shrink: 0">
              <div class="yt-cell">
                <el-input-number
                  v-model="ytValue[item.pointId]"
                  :min="0"
                  :step="0.1"
                  size="small"
                  style="width: 100px"
                  controls-position="right"
                />
                <span class="action-link action-primary" @click="executeYtSelect(item)" style="margin-left: 8px"
                  >选择</span
                >
                <span class="action-link action-success" @click="executeYtExec(item)" style="margin-left: 4px"
                  >执行</span
                >
              </div>
            </div>
          </div>
        </template>
      </RecycleScroller>
    </div>

    <div class="point-pager-wrapper" v-if="filteredPoints.length > 0">
      <el-pagination
        background
        :page-sizes="[20, 50, 100, 200]"
        :page-size="pageSize"
        :total="filteredPoints.length"
        :current-page="currentPage"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 历史曲线对话框 -->
    <el-dialog
      v-model="chartDialogVisible"
      :title="chartDialogTitle"
      width="80%"
      top="5vh"
      destroy-on-close
      @closed="closeChartDialog"
    >
      <div class="chart-toolbar">
        <el-form :inline="true" :model="timeRange" label-width="80px">
          <el-form-item label="开始时间">
            <el-date-picker
              v-model="timeRange.startTime"
              type="datetime"
              placeholder="选择开始时间"
              format="YYYY-MM-DD HH:mm:ss"
              value-format="YYYY-MM-DD HH:mm:ss"
              :disabled-date="disabledStartDate"
            />
          </el-form-item>
          <el-form-item label="结束时间">
            <el-date-picker
              v-model="timeRange.endTime"
              type="datetime"
              placeholder="选择结束时间"
              format="YYYY-MM-DD HH:mm:ss"
              value-format="YYYY-MM-DD HH:mm:ss"
              :disabled-date="disabledEndDate"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchHistoryData" :loading="chartLoading">查询</el-button>
            <el-button @click="resetTimeRange">重置</el-button>
          </el-form-item>
        </el-form>
        <div class="quick-times">
          <span class="quick-label">快速：</span>
          <el-button size="small" @click="setQuickTime(1)">最近1小时</el-button>
          <el-button size="small" @click="setQuickTime(12)">最近12小时</el-button>
          <el-button size="small" @click="setQuickTime(24)">最近24小时</el-button>
          <el-button size="small" @click="setQuickTime(168)">最近7天</el-button>
        </div>
      </div>

      <div v-loading="chartLoading" class="chart-container">
        <div ref="chartRef" class="chart-wrapper"></div>
        <div v-if="!chartData.length && !chartLoading" class="chart-empty">暂无数据，请选择时间范围查询</div>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="chartDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, onActivated } from "vue"
import { RecycleScroller } from "vue-virtual-scroller"
import "vue-virtual-scroller/dist/vue-virtual-scroller.css"
import { ElMessage } from "element-plus"
import { Search } from "@element-plus/icons-vue"
import * as echarts from "echarts"
import { getYcByRtuNo, getYxByRtuNo, getDdByRtuNo, controlPoint } from "@/api/pskxRtdb"
import { getPointsByDeviceId } from "@/api/pskxDB"
import { queryYcHistoryData } from "@/api/pskxDB"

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
const pointsData = ref<any[]>([])
const searchPointNo = ref("")
const searchKeyword = ref("")
const currentPage = ref(1)
const pageSize = ref(100)
const pointDescCache = ref<Map<string, Map<number, any>>>(new Map())
let refreshTimer: any = null

// 遥控相关
const ykControlValue = ref<Record<number, number>>({})
const ytValue = ref<Record<number, number>>({})

// 历史曲线相关
const chartDialogVisible = ref(false)
const chartDialogTitle = ref("")
const chartRef = ref<HTMLElement>()
const chartInstance = ref<echarts.ECharts | null>(null)
const chartLoading = ref(false)
const chartData = ref<any[]>([])
const currentChartPoint = ref<any>(null)

const timeRange = ref({
  startTime: "",
  endTime: ""
})

// 计算表格高度
const calculateTableHeight = () => {
  const toolbarHeight = 60
  const headerHeight = 40
  const paginationHeight = 55
  const padding = 300
  const availableHeight = window.innerHeight - toolbarHeight - headerHeight - paginationHeight - padding
  tableHeight.value = Math.max(300, availableHeight)
}

// 过滤
const filteredPoints = computed(() => {
  let result = pointsData.value
  if (searchPointNo.value) {
    const no = parseInt(searchPointNo.value)
    if (!isNaN(no)) {
      result = result.filter((p) => p.pointId === no)
    }
  }
  if (searchKeyword.value) {
    const kw = searchKeyword.value.toLowerCase()
    result = result.filter((p) => p.name && p.name.toLowerCase().includes(kw))
  }
  return result
})

const paginatedPoints = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredPoints.value.slice(start, start + pageSize.value)
})

const dataCount = computed(() => pointsData.value.length)

// 格式化函数
const formatRawValue = (row: any) => {
  if (!row || row.rawValue === undefined || row.rawValue === null) return "-"
  if (props.type === "yx") {
    return row.rawValue === 1 ? "合" : "分"
  }
  return row.rawValue.toLocaleString()
}

const formatCalcValue = (val: number) => {
  if (val === undefined || val === null) return "-"
  return val.toFixed(4).replace(/\.?0+$/, "")
}

const formatSetFlag = (flag: number) => (flag === 255 ? "已设点" : "未设点")
const formatChangeFlag = (flag: number) => (flag === 255 ? "已变化" : "未变化")

const getValueColor = (row: any) => {
  if (props.type === "yx") {
    return row.rawValue === 1 ? "var(--point-danger)" : "var(--point-success)"
  }
  return ""
}

// 获取点表描述
const fetchPointDesc = async (deviceId: number, type: string) => {
  const cacheKey = `${deviceId}_${type}`
  if (pointDescCache.value.has(cacheKey)) {
    return pointDescCache.value.get(cacheKey)
  }

  try {
    const res = await getPointsByDeviceId(type, deviceId)
    if (res.code === 0 && res.data) {
      const descMap = new Map()
      if (type === "yc") {
        res.data.forEach((p: any) => {
          descMap.set(p.遥测点, { name: p.遥测名称, factor: p.遥测系数, unit: p.遥测单位 })
        })
      } else if (type === "yx") {
        res.data.forEach((p: any) => {
          descMap.set(p.遥信点, { name: p.遥信名称 })
        })
      } else if (type === "dd") {
        res.data.forEach((p: any) => {
          descMap.set(p.电度点, { name: p.电度名称, factor: p.电度系数, unit: p.电度单位 })
        })
      } else if (type === "yk") {
        res.data.forEach((p: any) => {
          descMap.set(p.遥控点, { name: p.遥控名称 })
        })
      }
      pointDescCache.value.set(cacheKey, descMap)
      return descMap
    }
    return new Map()
  } catch (error) {
    console.error("获取点表描述失败:", error)
    return new Map()
  }
}

// 合并实时数据
const mergeRealDataToMap = async (realData: any[], device: any, type: string) => {
  const descMap = await fetchPointDesc(device.装置序号 || device.RtuNo, type)
  const resultMap = new Map()

  for (const realItem of realData) {
    let pointId,
      rawValue,
      setflag,
      changeflag,
      factor = 1,
      unit = ""

    if (type === "yc") {
      pointId = realItem.no
      rawValue = realItem.val
      setflag = realItem.setflag
      changeflag = realItem.changeflag
      const desc = descMap.get(pointId)
      if (desc) {
        factor = desc.factor || 1
        unit = desc.unit || ""
      }
    } else if (type === "yx") {
      pointId = realItem.no
      rawValue = realItem.val
      setflag = realItem.setflag
      changeflag = realItem.changeflag
    } else {
      pointId = realItem.no
      rawValue = realItem.val
      setflag = realItem.setflag
      changeflag = realItem.changeflag
      const desc = descMap.get(pointId)
      if (desc) {
        factor = desc.factor || 1
        unit = desc.unit || ""
      }
    }

    resultMap.set(pointId, {
      rawValue: rawValue,
      calcValue: rawValue * factor,
      setflag: setflag,
      changeflag: changeflag,
      factor: factor,
      unit: unit
    })
  }

  return { resultMap }
}

// 初始化点数据
const initPointData = async (device: any, type: string) => {
  const count =
    type === "yc" ? device.YcNum : type === "yx" ? device.YxNum : type === "dd" ? device.KwhNum : device.YkNum
  const descMap = await fetchPointDesc(device.装置序号 || device.RtuNo, type)
  const result = []

  for (let i = 0; i < count; i++) {
    const desc = descMap.get(i)
    result.push({
      pointId: i,
      name: desc?.name || `点${i}`,
      rawValue: 0,
      calcValue: 0,
      factor: desc?.factor || 1,
      unit: desc?.unit || "",
      setflag: 0,
      changeflag: 0
    })
  }
  return result
}

// 完整加载数据
const fetchDataFull = async () => {
  if (!props.device) return
  loading.value = true

  try {
    if (props.type === "yk") {
      const initData = await initPointData(props.device, "yk")
      pointsData.value = initData
      initData.forEach((p: any) => {
        if (ykControlValue.value[p.pointId] === undefined) ykControlValue.value[p.pointId] = 0
        if (ytValue.value[p.pointId] === undefined) ytValue.value[p.pointId] = 0
      })
      currentPage.value = 1
      loading.value = false
      return
    }

    let res
    if (props.type === "yc") {
      res = await getYcByRtuNo(props.device.RtuNo)
    } else if (props.type === "yx") {
      res = await getYxByRtuNo(props.device.RtuNo)
    } else {
      res = await getDdByRtuNo(props.device.RtuNo)
    }

    if (res.code === 0) {
      const initData = await initPointData(props.device, props.type)
      const { resultMap } = await mergeRealDataToMap(res.data || [], props.device, props.type)

      for (const point of initData) {
        const val = resultMap.get(point.pointId)
        if (val) {
          point.rawValue = val.rawValue
          point.calcValue = val.calcValue
          point.setflag = val.setflag
          point.changeflag = val.changeflag
          point.factor = val.factor
          point.unit = val.unit
        }
      }

      pointsData.value = initData
      currentPage.value = 1
    }
  } catch (error) {
    console.error("获取点数据失败:", error)
  } finally {
    loading.value = false
  }
}

// 增量更新
const updateDataIncremental = async () => {
  if (!props.device || loading.value || props.type === "yk" || pointsData.value.length === 0) return

  try {
    let res
    if (props.type === "yc") {
      res = await getYcByRtuNo(props.device.RtuNo)
    } else if (props.type === "yx") {
      res = await getYxByRtuNo(props.device.RtuNo)
    } else if (props.type === "dd") {
      res = await getDdByRtuNo(props.device.RtuNo)
    } else {
      return
    }

    if (res.code === 0 && res.data) {
      const { resultMap } = await mergeRealDataToMap(res.data, props.device, props.type)

      requestAnimationFrame(() => {
        for (let i = 0; i < pointsData.value.length; i++) {
          const point = pointsData.value[i]
          const newVal = resultMap.get(point.pointId)
          if (newVal) {
            point.rawValue = newVal.rawValue
            point.calcValue = newVal.calcValue
            point.setflag = newVal.setflag
            point.changeflag = newVal.changeflag
          }
        }
        pointsData.value = [...pointsData.value]
      })
    }
  } catch (error) {
    console.error("增量更新失败:", error)
  }
}

// 遥控操作
const executeYkSelect = async (row: any) => {
  if (!props.device) return
  const val = ykControlValue.value[row.pointId] || 0
  try {
    const res = await controlPoint("ykxz", props.device.RtuNo, row.pointId, val)
    if (res.code === 0) {
      ElMessage.success("选择成功")
    } else {
      ElMessage.error(res.msg || "选择失败")
    }
  } catch (error) {
    console.error("选择失败:", error)
    ElMessage.error("选择失败")
  }
}

const executeYkExec = async (row: any) => {
  if (!props.device) return
  const val = ykControlValue.value[row.pointId] || 0
  try {
    const res = await controlPoint("ykexe", props.device.RtuNo, row.pointId, val)
    if (res.code === 0) {
      ElMessage.success("执行成功")
    } else {
      ElMessage.error(res.msg || "执行失败")
    }
  } catch (error) {
    console.error("执行失败:", error)
    ElMessage.error("执行失败")
  }
}

const executeYtSelect = async (row: any) => {
  if (!props.device) return
  const val = ytValue.value[row.pointId] || 0
  try {
    const res = await controlPoint("ytxz", props.device.RtuNo, row.pointId, val)
    if (res.code === 0) {
      ElMessage.success("遥调选择成功")
    } else {
      ElMessage.error(res.msg || "遥调选择失败")
    }
  } catch (error) {
    console.error("遥调选择失败:", error)
    ElMessage.error("遥调选择失败")
  }
}

const executeYtExec = async (row: any) => {
  if (!props.device) return
  const val = ytValue.value[row.pointId] || 0
  try {
    const res = await controlPoint("ytexe", props.device.RtuNo, row.pointId, val)
    if (res.code === 0) {
      ElMessage.success("遥调执行成功")
    } else {
      ElMessage.error(res.msg || "遥调执行失败")
    }
  } catch (error) {
    console.error("遥调执行失败:", error)
    ElMessage.error("遥调执行失败")
  }
}

// 历史曲线功能
const openHistoryChart = (point: any) => {
  if (props.type !== "yc") {
    ElMessage.warning("仅遥测支持历史曲线")
    return
  }
  currentChartPoint.value = point
  chartDialogTitle.value = `${point.name} (点号: ${point.pointId}) 历史曲线`

  // 设置默认时间范围：最近24小时
  setQuickTime(24)

  chartDialogVisible.value = true

  // 延迟初始化图表
  nextTick(() => {
    initChart()
  })
}

const initChart = () => {
  if (!chartRef.value) return
  if (chartInstance.value) {
    chartInstance.value.dispose()
  }
  chartInstance.value = echarts.init(chartRef.value)

  // 窗口自适应
  window.addEventListener("resize", () => {
    chartInstance.value?.resize()
  })
}

const fetchHistoryData = async () => {
  if (!currentChartPoint.value) return
  if (!timeRange.value.startTime || !timeRange.value.endTime) {
    ElMessage.warning("请选择完整的时间范围")
    return
  }

  chartLoading.value = true
  try {
    const params = {
      startTimeStr: timeRange.value.startTime,
      endTimeStr: timeRange.value.endTime,
      rtuno: props.device.RtuNo,
      ycno: currentChartPoint.value.pointId
    }

    const res = await queryYcHistoryData(params)

    console.log(res)

    if (res.code === 0) {
      chartData.value = res.data || []
      renderChart()
    } else {
      ElMessage.error(res.msg || "查询历史数据失败")
      chartData.value = []
    }
  } catch (error) {
    console.error("查询历史数据失败:", error)
    ElMessage.error("查询历史数据失败")
    chartData.value = []
  } finally {
    chartLoading.value = false
  }
}

const renderChart = () => {
  if (!chartInstance.value) return

  const data = chartData.value
  if (!data || data.length === 0) {
    chartInstance.value.clear()
    chartInstance.value.setOption({
      title: {
        text: "暂无数据",
        left: "center",
        top: "center",
        textStyle: {
          color: "#999",
          fontSize: 16
        }
      }
    })
    return
  }

  // 按时间排序
  const sortedData = [...data].sort((a, b) => a.ts - b.ts)

  const times = sortedData.map((item) => {
    const date = new Date(item.ts * 1000)
    // 使用UTC方法格式化
    const year = date.getUTCFullYear()
    const month = String(date.getUTCMonth() + 1).padStart(2, "0")
    const day = String(date.getUTCDate()).padStart(2, "0")
    const hours = String(date.getUTCHours()).padStart(2, "0")
    const minutes = String(date.getUTCMinutes()).padStart(2, "0")
    const seconds = String(date.getUTCSeconds()).padStart(2, "0")
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  })

  const values = sortedData.map((item) => item.val)

  const option = {
    tooltip: {
      trigger: "axis",
      formatter: (params: any) => {
        const param = params[0]
        const dataItem = sortedData[param.dataIndex]
        return `
          <div style="font-weight: bold;">${currentChartPoint.value?.name || "测点"}</div>
          <div>时间：${param.axisValue}</div>
          <div>数值：${dataItem.val}</div>
          <div>点号：${dataItem.ycno}</div>
          <div>RTU号：${dataItem.rtuno}</div>
        `
      }
    },
    grid: {
      left: 60,
      right: 30,
      top: 30,
      bottom: 40
    },
    xAxis: {
      type: "category",
      data: times,
      axisLabel: {
        rotate: 30,
        fontSize: 11,
        interval: Math.max(1, Math.floor(times.length / 30))
      },
      boundaryGap: false
    },
    yAxis: {
      type: "value",
      name: currentChartPoint.value?.unit || "值",
      nameTextStyle: {
        fontSize: 12
      }
    },
    series: [
      {
        name: currentChartPoint.value?.name || "历史数据",
        type: "line",
        data: values,
        smooth: false,
        showSymbol: false,
        lineStyle: {
          width: 2,
          color: "#409EFF"
        },
        areaStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(64, 158, 255, 0.3)" },
              { offset: 1, color: "rgba(64, 158, 255, 0.05)" }
            ]
          }
        },
        markLine: {
          data: [
            {
              type: "average",
              name: "平均值"
            }
          ],
          label: {
            formatter: "平均值: {c}",
            fontSize: 11
          }
        }
      }
    ],
    dataZoom: [
      {
        type: "slider",
        start: 0,
        end: 100,
        height: 20,
        bottom: 5
      }
    ]
  }

  chartInstance.value.setOption(option, true)
  chartInstance.value.resize()
}

const closeChartDialog = () => {
  if (chartInstance.value) {
    chartInstance.value.dispose()
    chartInstance.value = null
  }
  chartData.value = []
  currentChartPoint.value = null
}

// 时间范围辅助函数
const disabledStartDate = (time: Date) => {
  if (!timeRange.value.endTime) return false
  const end = new Date(timeRange.value.endTime)
  return time.getTime() > end.getTime()
}

const disabledEndDate = (time: Date) => {
  if (!timeRange.value.startTime) return false
  const start = new Date(timeRange.value.startTime)
  return time.getTime() < start.getTime()
}

const setQuickTime = (hours: number) => {
  const now = new Date()
  const end = new Date(now)
  const start = new Date(now)
  start.setHours(start.getHours() - hours)

  timeRange.value.startTime = formatDate(start)
  timeRange.value.endTime = formatDate(end)
}

const formatDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  const seconds = String(date.getSeconds()).padStart(2, "0")
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

const resetTimeRange = () => {
  setQuickTime(24)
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
    if (!loading.value && pointsData.value.length > 0 && props.type !== "yk") {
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

// 窗口大小变化
const handleResize = () => {
  calculateTableHeight()
}

watch(
  () => props.device,
  () => {
    if (props.device) {
      fetchDataFull()
      nextTick(calculateTableHeight)
      startRefresh()
    }
  },
  { immediate: true }
)

watch(
  () => props.type,
  () => {
    if (props.device) {
      fetchDataFull()
      nextTick(calculateTableHeight)
    }
  }
)

onMounted(() => {
  if (props.device) {
    fetchDataFull()
    startRefresh()
  }
  nextTick(calculateTableHeight)
  window.addEventListener("resize", handleResize)
})

onActivated(() => {
  nextTick(calculateTableHeight)
})

onUnmounted(() => {
  stopRefresh()
  window.removeEventListener("resize", handleResize)
  if (chartInstance.value) {
    chartInstance.value.dispose()
    chartInstance.value = null
  }
})

defineExpose({ refresh, stopRefresh, dataCount })
</script>

<!-- 样式部分保持与原来一致，新增的样式如下 -->
<style lang="scss" scoped>
// ... 原有的样式保持不变 ...

// 新增的历史曲线相关样式
.chart-toolbar {
  margin-bottom: 16px;

  .quick-times {
    display: flex;
    align-items: center;
    margin-top: 8px;
    flex-wrap: wrap;
    gap: 4px;

    .quick-label {
      font-size: 13px;
      color: var(--point-text-secondary);
      margin-right: 4px;
    }
  }
}

.chart-container {
  height: 400px;
  position: relative;

  .chart-wrapper {
    width: 100%;
    height: 100%;
  }

  .chart-empty {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: #999;
    font-size: 14px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}

// 操作栏增加历史曲线按钮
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
  color: var(--point-primary);
  &:hover {
    background: rgba(64, 158, 255, 0.06);
  }
}
.action-success {
  color: var(--point-success);
  &:hover {
    background: rgba(103, 194, 58, 0.06);
  }
}
.action-warning {
  color: var(--point-warning);
  &:hover {
    background: rgba(230, 162, 60, 0.06);
  }
}
</style>

<style lang="scss">
// ==================== CSS变量定义 ====================
:root {
  // 只定义文字和边框颜色，不定义背景色
  --point-border: rgba(0, 0, 0, 0.06);
  --point-border-header: rgba(0, 0, 0, 0.04);

  --point-text: #2c3e50;
  --point-text-secondary: #6b7a8a;
  --point-text-light: #b0b8c4;

  --point-primary: #409eff;
  --point-success: #67c23a;
  --point-warning: #e6a23c;
  --point-danger: #f56c6c;

  --point-calc-value: #d4880f;
  --point-scrollbar: rgba(0, 0, 0, 0.12);
  --point-scrollbar-hover: rgba(0, 0, 0, 0.18);
}

// 暗色主题
@media (prefers-color-scheme: dark) {
  :root {
    --point-border: rgba(255, 255, 255, 0.06);
    --point-border-header: rgba(255, 255, 255, 0.04);

    --point-text: #e8e8e8;
    --point-text-secondary: #8a9aaa;
    --point-text-light: #5a6a7a;

    --point-primary: #4d8bf7;
    --point-success: #67c23a;
    --point-warning: #e6a23c;
    --point-danger: #f56c6c;

    --point-calc-value: #e6b84c;
    --point-scrollbar: rgba(255, 255, 255, 0.12);
    --point-scrollbar-hover: rgba(255, 255, 255, 0.18);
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
  border-bottom: 1px solid var(--point-border-header);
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
  border: 1px solid var(--point-border);
  border-radius: 4px;
  overflow: hidden;
  -webkit-overflow-scrolling: touch;
}

// 表头样式 - 无背景色
.virtual-table-header {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--point-border-header);
  height: 40px;
  flex-shrink: 0;

  .header-cell {
    padding: 0 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--point-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 40px;
    border-right: 1px solid var(--point-border);

    &:last-child {
      border-right: none;
    }
  }
}

// 虚拟滚动列表样式 - 无背景色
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

// 数据行样式 - 无背景色
.virtual-table-row {
  display: flex;
  align-items: center;
  height: 40px;
  border-bottom: 1px solid var(--point-border);
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  will-change: transform;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  contain: layout style;

  &.yk-row {
    height: 60px;
  }

  // 偶数行 - 只使用非常淡的透明色
  &.is-even {
    background: rgba(0, 0, 0, 0.02);
  }

  // hover效果 - 使用非常淡的透明色
  &:hover {
    background: rgba(64, 158, 255, 0.04);
  }

  .row-cell {
    padding: 0 8px;
    font-size: 13px;
    // color: var(--point-text);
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

.yk-row {
  .row-cell {
    line-height: 60px;
  }
}

// 加载状态 - 无背景色
:deep(.el-loading-mask) {
  z-index: 10;
  background: rgba(255, 255, 255, 0.5);

  .el-loading-spinner {
    .circular {
      .path {
        stroke: var(--point-primary);
      }
    }
    .el-loading-text {
      color: var(--point-text-secondary);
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
  color: var(--point-primary);
  &:hover {
    background: rgba(64, 158, 255, 0.06);
  }
}
.action-success {
  color: var(--point-success);
  &:hover {
    background: rgba(103, 194, 58, 0.06);
  }
}

.yk-cell,
.yt-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 4px;
  height: 60px;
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
    background: var(--point-scrollbar);

    &:hover {
      background: var(--point-scrollbar-hover);
    }
  }
}

// Element Plus 组件样式覆盖 - 只改边框和文字颜色，不改背景色
:deep(.el-radio-group) {
  .el-radio-button {
    .el-radio-button__inner {
      border-color: var(--point-border);
      color: var(--point-text-secondary);

      &:hover {
        color: var(--point-primary);
      }
    }

    &.is-active {
      .el-radio-button__inner {
        border-color: var(--point-primary);
        color: var(--point-primary);
        box-shadow: -1px 0 0 0 var(--point-primary);
      }
    }
  }
}

:deep(.el-input-number) {
  .el-input__wrapper {
    border-color: var(--point-border);

    .el-input__inner {
      color: var(--point-text);
    }
  }

  .el-input-number__decrease,
  .el-input-number__increase {
    border-color: var(--point-border);
    color: var(--point-text-secondary);

    &:hover {
      color: var(--point-primary);
    }
  }
}

:deep(.el-input) {
  .el-input__wrapper {
    border-color: var(--point-border);

    .el-input__inner {
      color: var(--point-text);

      &::placeholder {
        color: var(--point-text-light);
      }
    }

    &:hover {
      border-color: var(--point-primary);
    }

    &.is-focus {
      border-color: var(--point-primary);
      box-shadow: 0 0 0 1px var(--point-primary);
    }
  }
}

:deep(.el-pagination) {
  .el-pagination__total {
    color: var(--point-text-secondary);
  }

  .el-pagination__sizes {
    .el-select {
      .el-input__wrapper {
        .el-input__inner {
          color: var(--point-text);
        }
      }
    }
  }

  .btn-prev,
  .btn-next {
    color: var(--point-text-secondary);
    border-color: var(--point-border);

    &:hover {
      color: var(--point-primary);
    }
  }

  .el-pager {
    li {
      color: var(--point-text-secondary);
      border-color: var(--point-border);

      &:hover {
        color: var(--point-primary);
      }

      &.is-active {
        color: var(--point-primary);
        border-color: var(--point-primary);
      }
    }
  }

  .el-pagination__jump {
    color: var(--point-text-secondary);

    .el-input__wrapper {
      .el-input__inner {
        color: var(--point-text);
      }
    }
  }
}
</style>
