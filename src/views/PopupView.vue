<!-- src/views/PopupView.vue -->
<template>
  <div class="popup-container">
    <!-- 头部 -->
    <div class="popup-header">
      <div class="header-left">
        <h2>
          <el-icon><DataAnalysis /></el-icon>
          数据观测面板
        </h2>
        <el-tag size="small" type="info">实时</el-tag>
        <el-tag size="small" type="success" v-if="isConnected">已连接</el-tag>
        <el-tag size="small" type="danger" v-else>已断开</el-tag>
      </div>
      <div class="header-actions">
        <el-button size="small" @click="refreshData">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
        <el-button size="small" type="danger" @click="closePopup">
          <el-icon><Close /></el-icon>
          关闭
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="statistics-row">
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: #ecf5ff; color: #409eff">
            <el-icon><Document /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-label">总数据量</div>
            <div class="stat-value">{{ statistics.total }}</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: #f0f9eb; color: #67c23a">
            <el-icon><CircleCheck /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-label">正常</div>
            <div class="stat-value">{{ statistics.normal }}</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: #fdf6ec; color: #e6a23c">
            <el-icon><Warning /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-label">警告</div>
            <div class="stat-value">{{ statistics.warning }}</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: #fef0f0; color: #f56c6c">
            <el-icon><CircleClose /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-label">异常</div>
            <div class="stat-value">{{ statistics.error }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="16" style="margin-bottom: 16px">
      <el-col :span="24">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>数据趋势</span>
              <div>
                <el-radio-group v-model="chartType" size="small">
                  <el-radio-button label="line">折线</el-radio-button>
                  <el-radio-button label="bar">柱状</el-radio-button>
                </el-radio-group>
              </div>
            </div>
          </template>
          <div class="chart-container" ref="chartRef" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 数据表格 -->
    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>详细数据</span>
          <div>
            <el-button size="small" type="primary" @click="addData">
              <el-icon><Plus /></el-icon>
              添加
            </el-button>
            <el-button size="small" @click="refreshData">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="tableData" border height="100%" style="width: 100%; flex: 1; min-height: 0" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" align="center" />
        <el-table-column prop="name" label="设备名称" min-width="120" />
        <el-table-column prop="value" label="数值" width="120" sortable>
          <template #default="{ row }">
            <span :style="{ color: getValueColor(row.value) }">
              {{ row.value }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.type === '传感器' ? 'primary' : 'success'" size="small">
              {{ row.type }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="location" label="位置" width="120" />
        <el-table-column prop="updateTime" label="更新时间" width="180" />
        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="editData(row)"> 编辑 </el-button>
            <el-button size="small" type="danger" link @click="deleteData(row)"> 删除 </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 编辑对话框 -->
    <el-dialog v-model="dialogVisible" title="编辑数据" width="500px">
      <el-form :model="editForm" label-width="80px">
        <el-form-item label="设备名称">
          <el-input v-model="editForm.name" />
        </el-form-item>
        <el-form-item label="数值">
          <el-input-number v-model="editForm.value" :min="0" :max="1000" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="editForm.status">
            <el-option label="正常" value="正常" />
            <el-option label="警告" value="警告" />
            <el-option label="异常" value="异常" />
          </el-select>
        </el-form-item>
        <el-form-item label="位置">
          <el-input v-model="editForm.location" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveEdit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, nextTick } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import {
  DataAnalysis,
  Refresh,
  Close,
  Document,
  CircleCheck,
  Warning,
  CircleClose,
  Plus
} from "@element-plus/icons-vue"
import * as echarts from "echarts"

// ===== 状态 =====
const isConnected = ref(true)
const loading = ref(false)
const chartType = ref("line")
const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

// ===== 统计数据 =====
const statistics = reactive({
  total: 0,
  normal: 0,
  warning: 0,
  error: 0
})

// ===== 表格数据 =====
const tableData = ref([
  {
    id: 1,
    name: "温度传感器A",
    value: 25.6,
    status: "正常",
    type: "传感器",
    location: "机房A-01",
    updateTime: "2026-06-25 14:30:00"
  },
  {
    id: 2,
    name: "湿度传感器B",
    value: 65.2,
    status: "正常",
    type: "传感器",
    location: "机房A-02",
    updateTime: "2026-06-25 14:30:00"
  },
  {
    id: 3,
    name: "压力传感器C",
    value: 120.8,
    status: "警告",
    type: "传感器",
    location: "车间B-01",
    updateTime: "2026-06-25 14:29:00"
  },
  {
    id: 4,
    name: "流量传感器D",
    value: 45.3,
    status: "正常",
    type: "传感器",
    location: "车间B-02",
    updateTime: "2026-06-25 14:28:00"
  },
  {
    id: 5,
    name: "电压传感器E",
    value: 235.1,
    status: "异常",
    type: "传感器",
    location: "配电室C-01",
    updateTime: "2026-06-25 14:27:00"
  },
  {
    id: 6,
    name: "电流传感器F",
    value: 12.7,
    status: "正常",
    type: "传感器",
    location: "配电室C-02",
    updateTime: "2026-06-25 14:26:00"
  },
  {
    id: 7,
    name: "温度传感器G",
    value: 28.3,
    status: "警告",
    type: "传感器",
    location: "机房A-03",
    updateTime: "2026-06-25 14:25:00"
  },
  {
    id: 8,
    name: "湿度传感器H",
    value: 55.8,
    status: "正常",
    type: "传感器",
    location: "机房A-04",
    updateTime: "2026-06-25 14:24:00"
  }
])

// ===== 分页 =====
const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0
})

// ===== 对话框 =====
const dialogVisible = ref(false)
const editForm = reactive({
  id: 0,
  name: "",
  value: 0,
  status: "正常",
  location: ""
})
let editIndex = -1

// ===== 辅助函数 =====
const getStatusType = (status: string) => {
  const map: Record<string, string> = {
    正常: "success",
    警告: "warning",
    异常: "danger"
  }
  return map[status] || "info"
}

const getValueColor = (value: number) => {
  if (value > 200) return "#F56C6C"
  if (value > 100) return "#E6A23C"
  return "#67C23A"
}

// ===== 更新统计 =====
const updateStatistics = () => {
  statistics.total = tableData.value.length
  statistics.normal = tableData.value.filter((d) => d.status === "正常").length
  statistics.warning = tableData.value.filter((d) => d.status === "警告").length
  statistics.error = tableData.value.filter((d) => d.status === "异常").length
  pagination.total = tableData.value.length
}

// ===== 刷新数据（模拟从后端获取） =====
const refreshData = () => {
  loading.value = true

  setTimeout(() => {
    // 模拟更新数据
    tableData.value.forEach((item) => {
      item.value = +(item.value + (Math.random() - 0.5) * 10).toFixed(1)
      item.updateTime = new Date().toLocaleString()
    })

    updateStatistics()
    updateChart()
    loading.value = false
    ElMessage.success("数据已刷新")
  }, 500)
}

// ===== 添加数据 =====
const addData = () => {
  const newData = {
    id: tableData.value.length + 1,
    name: `传感器${String.fromCharCode(65 + tableData.value.length)}`,
    value: +(Math.random() * 200).toFixed(1),
    status: Math.random() > 0.3 ? "正常" : "警告",
    type: "传感器",
    location: `未知位置-${String.fromCharCode(65 + tableData.value.length)}`,
    updateTime: new Date().toLocaleString()
  }
  tableData.value.push(newData)
  updateStatistics()
  updateChart()
  ElMessage.success("添加成功")
}

// ===== 编辑数据 =====
const editData = (row: any) => {
  editIndex = tableData.value.indexOf(row)
  Object.assign(editForm, row)
  dialogVisible.value = true
}

const saveEdit = () => {
  if (editIndex >= 0) {
    Object.assign(tableData.value[editIndex], editForm)
    tableData.value[editIndex].updateTime = new Date().toLocaleString()
    updateStatistics()
    updateChart()
    ElMessage.success("更新成功")
  }
  dialogVisible.value = false
}

// ===== 删除数据 =====
const deleteData = (row: any) => {
  ElMessageBox.confirm(`确定删除 "${row.name}" 吗？`, "提示", {
    type: "warning"
  })
    .then(() => {
      const index = tableData.value.indexOf(row)
      tableData.value.splice(index, 1)
      updateStatistics()
      updateChart()
      ElMessage.success("删除成功")
    })
    .catch(() => {})
}

// ===== 分页事件 =====
const handleSizeChange = (val: number) => {
  pagination.pageSize = val
}

const handleCurrentChange = (val: number) => {
  pagination.current = val
}

// ===== 关闭弹框 =====
const closePopup = () => {
  ElMessageBox.confirm("确定要关闭此观测面板吗？", "提示", {
    type: "warning"
  })
    .then(() => {
      try {
        const electronRequire = (window as any).require
        if (electronRequire) {
          const { ipcRenderer } = electronRequire("electron")
          ipcRenderer.send("close-popup")
        } else {
          window.close()
        }
      } catch {
        window.close()
      }
    })
    .catch(() => {})
}

// ===== 图表 =====
const initChart = () => {
  if (!chartRef.value) return

  chartInstance = echarts.init(chartRef.value)
  updateChart()

  // 窗口变化自适应
  window.addEventListener("resize", () => {
    chartInstance?.resize()
  })
}

const updateChart = () => {
  if (!chartInstance) return

  const data = tableData.value.slice(0, 10)
  const option = {
    tooltip: {
      trigger: "axis"
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      containLabel: true
    },
    xAxis: {
      type: "category",
      data: data.map((d) => d.name)
    },
    yAxis: {
      type: "value",
      name: "数值"
    },
    series: [
      {
        name: "数值",
        type: chartType.value,
        data: data.map((d) => d.value),
        itemStyle: {
          color: (params: any) => {
            const value = params.value
            if (value > 200) return "#F56C6C"
            if (value > 100) return "#E6A23C"
            return "#67C23A"
          }
        },
        smooth: true,
        barWidth: "40%"
      }
    ]
  }

  chartInstance.setOption(option, true)
}

// ===== 生命周期 =====
onMounted(() => {
  console.log("观测面板已打开")

  // 点击页面时通知主窗口置顶
  document.addEventListener("click", () => {
    try {
      const electronRequire = (window as any).require
      if (electronRequire) {
        const { ipcRenderer } = electronRequire("electron")
        ipcRenderer.send("popup-focused")
      }
    } catch {
      // 忽略
    }
  })

  updateStatistics()

  // 初始化图表
  nextTick(() => {
    initChart()
  })

  // 模拟实时数据更新
  const timer = setInterval(() => {
    tableData.value.forEach((item) => {
      item.value = +(item.value + (Math.random() - 0.5) * 5).toFixed(1)
      item.updateTime = new Date().toLocaleString()
    })
    updateStatistics()
    updateChart()
  }, 10000)

  onUnmounted(() => {
    clearInterval(timer)
    chartInstance?.dispose()
  })
})
</script>

<style scoped lang="scss">
.popup-container {
  height: 100vh;
  padding: 14px;
  background: #f0f2f5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.popup-header {
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;

    h2 {
      margin: 0;
      font-size: 18px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }

  .header-actions {
    display: flex;
    gap: 8px;
  }
}

.statistics-row {
  margin-bottom: 12px;
  flex-shrink: 0;
}

.stat-card {
  background: white;
  border-radius: 8px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);

  .stat-icon {
    width: 42px;
    height: 42px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    flex-shrink: 0;
  }

  .stat-content {
    flex: 1;

    .stat-label {
      font-size: 13px;
      color: #909399;
    }

    .stat-value {
      font-size: 20px;
      font-weight: bold;
      color: #303133;
    }
  }
}

.chart-card {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
}

.chart-container {
  width: 100%;
  height: 180px;
}

.table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;

  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .pagination-wrapper {
    margin-top: 10px;
    display: flex;
    justify-content: flex-end;
    flex-shrink: 0;
  }
}

// 滚动条
.popup-container::-webkit-scrollbar {
  width: 6px;
}

.popup-container::-webkit-scrollbar-thumb {
  background: #c1c7cd;
  border-radius: 3px;
}

.popup-container::-webkit-scrollbar-thumb:hover {
  background: #a8b0b8;
}
</style>
