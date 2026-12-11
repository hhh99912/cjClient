<!-- src/views/PopupView.vue -->
<template>
  <div class="popup-container">
    <div class="popup-header">
      <h2>📊 数据观测面板</h2>
      <el-button @click="closePopup" type="danger" size="small"> 关闭 </el-button>
    </div>

    <div class="popup-content">
      <!-- 数据统计 -->
      <el-row :gutter="16">
        <el-col :span="6">
          <el-statistic title="总数据" :value="stats.total" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="活跃" :value="stats.active" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="平均值" :value="stats.avg" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="峰值" :value="stats.peak" />
        </el-col>
      </el-row>

      <!-- 数据表格 -->
      <el-table :data="tableData" border style="margin-top: 20px">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="value" label="数值" sortable />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === '正常' ? 'success' : 'danger'">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="time" label="更新时间" width="180" />
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button size="small" @click="editData(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="deleteData(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 添加数据 -->
      <div style="margin-top: 20px">
        <el-button type="primary" @click="addData">
          <el-icon><Plus /></el-icon>
          添加数据
        </el-button>
        <el-button @click="refreshData">
          <el-icon><Refresh /></el-icon>
          刷新数据
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import { Plus, Refresh } from "@element-plus/icons-vue"

// 统计数据
const stats = reactive({
  total: 0,
  active: 0,
  avg: 0,
  peak: 0
})

// 表格数据
const tableData = ref([
  { id: 1, name: "传感器A", value: 85, status: "正常", time: "2026-06-25 10:00:00" },
  { id: 2, name: "传感器B", value: 42, status: "正常", time: "2026-06-25 10:05:00" },
  { id: 3, name: "传感器C", value: 156, status: "异常", time: "2026-06-25 10:10:00" },
  { id: 4, name: "传感器D", value: 23, status: "正常", time: "2026-06-25 10:15:00" },
  { id: 5, name: "传感器E", value: 67, status: "正常", time: "2026-06-25 10:20:00" }
])

// 模拟从后端获取数据
const fetchData = () => {
  // 这里替换为真实的 API 请求
  // axios.get('/api/data').then(res => { ... })

  // 模拟数据更新
  tableData.value.forEach((item) => {
    item.value = Math.floor(Math.random() * 200)
    item.time = new Date().toLocaleString()
  })

  updateStats()
  ElMessage.success("数据已刷新")
}

// 更新统计
const updateStats = () => {
  stats.total = tableData.value.length
  stats.active = tableData.value.filter((d) => d.status === "正常").length
  const values = tableData.value.map((d) => d.value)
  stats.avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length)
  stats.peak = Math.max(...values)
}

// 添加数据
const addData = () => {
  const newData = {
    id: tableData.value.length + 1,
    name: `传感器${String.fromCharCode(65 + tableData.value.length)}`,
    value: Math.floor(Math.random() * 200),
    status: Math.random() > 0.2 ? "正常" : "异常",
    time: new Date().toLocaleString()
  }
  tableData.value.push(newData)
  updateStats()
  ElMessage.success("添加成功")
}

// 编辑数据
const editData = (row: any) => {
  ElMessageBox.prompt("请输入新数值", "编辑数据", {
    inputValue: row.value,
    inputType: "number"
  })
    .then(({ value }) => {
      row.value = Number(value)
      updateStats()
      ElMessage.success("更新成功")
    })
    .catch(() => {})
}

// 删除数据
const deleteData = (row: any) => {
  ElMessageBox.confirm(`确定删除 ${row.name} 吗？`, "提示", {
    type: "warning"
  })
    .then(() => {
      const index = tableData.value.indexOf(row)
      tableData.value.splice(index, 1)
      updateStats()
      ElMessage.success("删除成功")
    })
    .catch(() => {})
}

// 刷新数据
const refreshData = () => {
  fetchData()
}

// 关闭窗口
const closePopup = () => {
  const electronRequire = (window as any).require
  if ((window as any).electronAPI && electronRequire) {
    const { ipcRenderer } = electronRequire("electron")
    ipcRenderer.send("close-popup")
  } else {
    window.close()
  }
}

// 定时刷新（模拟实时数据）
let timer: any = null

onMounted(() => {
  updateStats()
  // 每10秒刷新一次数据
  timer = setInterval(() => {
    fetchData()
  }, 10000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.popup-container {
  height: 100vh;
  padding: 20px;
  background: #f0f2f5;
  display: flex;
  flex-direction: column;
}

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.popup-content {
  flex: 1;
  overflow: auto;
}
</style>
