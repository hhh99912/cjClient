<template>
  <div class="device-list-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="装置名称">
          <el-input v-model="searchData.deviceName" placeholder="请输入装置名称" clearable style="width: 200px" />
        </el-form-item>
        <el-form-item label="装置号">
          <el-input v-model="searchData.deviceNo" placeholder="请输入装置号" clearable style="width: 120px" />
        </el-form-item>
        <el-form-item label="召唤类型">
          <el-select v-model="searchData.callType" placeholder="请选择" clearable style="width: 100px">
            <el-option label="采集" :value="0" />
            <el-option label="监听" :value="1" />
            <el-option label="转发" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="Refresh" @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 主表格 -->
    <el-card shadow="never" class="table-card">
      <div class="toolbar-wrapper">
        <div>
          <span class="title-info">实时数据库装置状态</span>
        </div>
        <div>
          <el-tooltip content="刷新数据">
            <el-button type="primary" :icon="RefreshRight" circle @click="getTableData" :loading="loading" />
          </el-tooltip>
        </div>
      </div>

      <div class="table-wrapper">
        <el-table :data="paginatedTableData" border height="100%" v-loading="loading" element-loading-text="加载中...">
          <el-table-column type="index" label="序号" width="60" align="center" fixed="left" :index="indexMethod" />
          <el-table-column prop="RtuNo" label="装置号" width="80" align="center" />
          <el-table-column prop="RtuCode" label="装置名称" min-width="250" show-overflow-tooltip />
          <el-table-column prop="RtuAddr" label="装置地址" width="100" align="center" />
          <el-table-column prop="CallType" label="召唤类型" width="100" align="center">
            <template #default="{ row }">
              <span :style="{ color: row.CallType === 0 ? '#409eff' : row.CallType === 1 ? '#909399' : '#e6a23c' }">
                {{ row.CallType === 0 ? "采集" : row.CallType === 1 ? "监听" : "转发" }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="UseFlag" label="启用状态" width="90" align="center">
            <template #default="{ row }">
              <span :style="{ color: row.UseFlag === 1 ? '#67c23a' : '#f56c6c' }">
                {{ row.UseFlag === 1 ? "启用" : "禁用" }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="LastRdTime" label="最后读取时间" width="180" align="center">
            <template #default="{ row }">
              {{ formatTime(row.LastRdTime) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="140" align="center" fixed="right">
            <template #default="{ row }">
              <!-- 非转发装置：显示"查看测点" -->
              <template v-if="row.CallType !== 2">
                <span class="action-link action-primary" @click="emit('view-points', row)">查看测点</span>
              </template>
              <!-- 转发装置：显示"查看转发点" -->
              <template v-else>
                <span class="action-link action-success" @click="emit('view-forward', row)">查看转发点</span>
              </template>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="pager-wrapper" v-if="filteredData.length > 0">
        <el-pagination
          background
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pageSize"
          :total="filteredData.length"
          :current-page="currentPage"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, computed } from "vue"
import { ElMessage } from "element-plus"
import { Search, Refresh, RefreshRight } from "@element-plus/icons-vue"
import { getAllDeviceFromRTDB } from "@/api/pskxRtdb"

const emit = defineEmits<{
  (e: "view-points", row: any): void
  (e: "view-forward", row: any): void
}>()

const loading = ref(false)
const rawData = ref<any[]>([])
const filteredData = ref<any[]>([])
const currentPage = ref(1)
const pageSize = ref(20)

const paginatedTableData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredData.value.slice(start, start + pageSize.value)
})

const indexMethod = (index: number) => (currentPage.value - 1) * pageSize.value + index + 1

const searchData = reactive({
  deviceName: "",
  deviceNo: "",
  callType: undefined as number | undefined
})

const formatTime = (timestamp: number) => {
  if (!timestamp || timestamp === 0) return "-"
  const date = new Date(timestamp * 1000)
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  })
}

const getTableData = async () => {
  loading.value = true
  try {
    const res = await getAllDeviceFromRTDB()
    if (res.code === 0) {
      rawData.value = res.data || []
      applyFilter()
    } else {
      ElMessage.error(res.msg || "获取数据失败")
    }
  } catch (error) {
    console.error("获取数据失败:", error)
    ElMessage.error("获取数据失败")
  } finally {
    loading.value = false
  }
}

const applyFilter = () => {
  let data = [...rawData.value]
  if (searchData.deviceName) data = data.filter((item) => item.RtuCode?.includes(searchData.deviceName))
  if (searchData.deviceNo) data = data.filter((item) => String(item.RtuNo).includes(searchData.deviceNo))
  if (searchData.callType !== undefined) data = data.filter((item) => item.CallType === searchData.callType)
  filteredData.value = data
  currentPage.value = 1
}

const handleSearch = () => applyFilter()
const resetSearch = () => {
  searchData.deviceName = ""
  searchData.deviceNo = ""
  searchData.callType = undefined
  applyFilter()
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}
const handleCurrentChange = (page: number) => {
  currentPage.value = page
}

onMounted(() => {
  getTableData()
})

defineExpose({ getTableData })
</script>

<style lang="scss" scoped>
.device-list-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}
.search-wrapper {
  flex-shrink: 0;
  margin-bottom: 0;
  :deep(.el-card__body) {
    padding: 12px 14px 0;
  }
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
    padding: 12px 14px;
  }
}
.toolbar-wrapper {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.title-info {
  font-size: 16px;
  font-weight: 500;
  color: #409eff;
}
.table-wrapper {
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow: hidden;
  :deep(.el-table) {
    width: 100%;
  }
}
.pager-wrapper {
  flex-shrink: 0;
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
}

.action-link {
  cursor: pointer;
  margin: 0 6px;
  font-size: 13px;
  &:hover {
    text-decoration: underline;
  }
}
.action-primary {
  color: #409eff;
}
.action-success {
  color: #67c23a;
}
</style>
