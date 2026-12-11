<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="关键词">
          <el-input v-model="searchData.keyword" placeholder="搜索日志内容" clearable style="width: 200px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="Refresh" @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 筛选工具栏 -->
    <el-card shadow="never" class="filter-card">
      <div class="filter-row">
        <span class="filter-label">系统：</span>
        <div class="filter-buttons">
          <button :class="['filter-btn', { active: searchData.sys === undefined }]" @click="setSysFilter(undefined)">
            全部
          </button>
          <button :class="['filter-btn', { active: searchData.sys === 1 }]" @click="setSysFilter(1)">平台</button>
          <button :class="['filter-btn', { active: searchData.sys === 2 }]" @click="setSysFilter(2)">采集转发</button>
        </div>
      </div>

      <div class="filter-row" v-if="searchData.sys !== undefined">
        <span class="filter-label">模块：</span>
        <div class="filter-buttons module-buttons">
          <button :class="['filter-btn', { active: searchData.mod === undefined }]" @click="setModFilter(undefined)">
            全部
          </button>
          <button
            v-for="m in currentModuleOptions"
            :key="m.value"
            :class="['filter-btn', { active: searchData.mod === m.value }]"
            @click="setModFilter(m.value)"
          >
            {{ m.label }}
          </button>
        </div>
      </div>

      <div class="filter-row">
        <span class="filter-label">类型：</span>
        <div class="filter-buttons">
          <button :class="['filter-btn', { active: searchData.type === undefined }]" @click="setTypeFilter(undefined)">
            全部
          </button>
          <button :class="['filter-btn', { active: searchData.type === 1 }]" @click="setTypeFilter(1)">普通</button>
          <button :class="['filter-btn', { active: searchData.type === 2 }]" @click="setTypeFilter(2)">警告</button>
          <button :class="['filter-btn', { active: searchData.type === 3 }]" @click="setTypeFilter(3)">违例</button>
          <button :class="['filter-btn', { active: searchData.type === 4 }]" @click="setTypeFilter(4)">错误</button>
        </div>
      </div>
    </el-card>

    <!-- 工具栏 -->
    <el-card shadow="never" class="log-card">
      <div class="toolbar-wrapper">
        <div>
          <span>实时日志监控</span>
          <span style="margin-left: 12px; color: #909399">{{ logs.length }} 条</span>
          <span v-if="connected" style="margin-left: 12px; color: #67c23a">● 已连接</span>
          <span v-else style="margin-left: 12px; color: #f56c6c">● 连接中</span>
          <span v-if="!autoScroll" style="margin-left: 12px; color: #e6a23c">⏸ 已暂停，新日志将被丢弃</span>
        </div>
        <div>
          <el-button size="small" @click="clearLogs">清空</el-button>
          <el-button size="small" type="primary" @click="exportLogs">导出</el-button>
          <el-button size="small" :type="autoScroll ? 'primary' : 'warning'" @click="toggleAutoScroll">
            {{ autoScroll ? "自动滚动中" : "已暂停" }}
          </el-button>
        </div>
      </div>

      <!-- 日志列表 -->
      <div class="log-container" ref="logContainerRef">
        <div v-if="logs.length === 0" class="empty-logs">暂无日志数据</div>
        <!-- <div v-for="log in displayLogs" :key="log.id" class="log-line" :style="{ color: getLogColor(log.type) }">
          {{ formatLogLine(log) }}
        </div> -->
        <div v-for="log in displayLogs" :key="log.id" class="log-line">
          {{ formatLogLine(log) }}
        </div>
      </div>
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, onUnmounted, computed, nextTick, shallowRef } from "vue"

defineOptions({
  name: "log"
})
import { ElMessage } from "element-plus"
import { Search, Refresh } from "@element-plus/icons-vue"

import { createEventSource } from "@/mock/sseMock"
// 使用 shallowRef 减少响应式开销
const logs = shallowRef<any[]>([])
let nextId = 0
let batchBuffer: any[] = []
let batchTimer: any = null

// 搜索条件
const searchData = reactive({
  keyword: "",
  sys: 2,
  mod: undefined as number | undefined,
  type: undefined as number | undefined
})

const autoScroll = ref(true)
const connected = ref(false)
const logContainerRef = ref<HTMLElement>()
let eventSource: EventSource | null = null

// 模块选项
const moduleOptionsSys1 = [
  { value: 1, label: "系统" },
  { value: 2, label: "SQL" },
  { value: 3, label: "订阅" }
]

const moduleOptionsSys2 = [
  { value: 1, label: "系统" },
  { value: 2, label: "群控群调" },
  { value: 3, label: "MODBUS" },
  { value: 4, label: "101" },
  { value: 5, label: "102" },
  { value: 6, label: "103" },
  { value: 7, label: "104" },
  { value: 8, label: "缺省" }
]

const currentModuleOptions = computed(() => {
  if (searchData.sys === 1) return moduleOptionsSys1
  if (searchData.sys === 2) return moduleOptionsSys2
  return []
})

// 显示的日志
const displayLogs = computed(() => {
  let result = logs.value
  if (searchData.keyword) {
    const kw = searchData.keyword.toLowerCase()
    result = result.filter((l) => l.msg.toLowerCase().includes(kw))
  }
  if (searchData.sys !== undefined) result = result.filter((l) => l.sys === searchData.sys)
  if (searchData.mod !== undefined) result = result.filter((l) => l.mod === searchData.mod)
  if (searchData.type !== undefined) result = result.filter((l) => l.type === searchData.type)
  return result
})

// 格式化单行日志
const formatLogLine = (log: any) => {
  const sysText = log.sys === 1 ? "平台" : "采集"
  let modText = ""
  if (log.sys === 1) {
    const map: any = { 1: "系统", 2: "SQL", 3: "订阅" }
    modText = map[log.mod] || `模${log.mod}`
  } else {
    const map: any = { 1: "系统", 2: "群控", 3: "MB", 4: "101", 5: "102", 6: "103", 7: "104", 8: "缺省" }
    modText = map[log.mod] || `模${log.mod}`
  }
  const typeText = { 1: "普通", 2: "警告", 3: "违例", 4: "错误" }[log.type] || "未知"
  return `${log.time} [${sysText}] [${modText}] [${typeText}] ${log.msg} PID:${log.pid}`
}

// 批量更新日志
const flushBatch = () => {
  if (batchBuffer.length === 0) return

  const currentLogs = logs.value
  const newLogs = [...currentLogs, ...batchBuffer]

  if (newLogs.length > 3000) {
    logs.value = newLogs.slice(-2000)
  } else {
    logs.value = newLogs
  }

  batchBuffer = []

  if (autoScroll.value && logContainerRef.value) {
    nextTick(() => {
      logContainerRef.value!.scrollTop = logContainerRef.value!.scrollHeight
    })
  }
}

// 添加日志 - 只有在自动滚动时才接收新日志
const addLog = (data: any) => {
  // 【关键】暂停滚动时，丢弃新日志
  if (!autoScroll.value) {
    return
  }

  const pid = (data.msg.match(/<PID:(\d+)>/i) || [])[1] || ""
  const msg = data.msg.replace(/<PID:\d+>/i, "").trim()

  batchBuffer.push({
    id: nextId++,
    time: data.time || new Date().toLocaleString(),
    sys: data.sys,
    mod: data.mod,
    type: data.type,
    msg: msg,
    pid: pid
  })
  // 攒够 50 条或者10ms更新一次数据(如果界面卡了，就扩大10ms为100ms)
  if (batchBuffer.length >= 50) {
    if (batchTimer) clearTimeout(batchTimer)
    flushBatch()
  } else {
    if (batchTimer) clearTimeout(batchTimer)
    batchTimer = setTimeout(() => {
      flushBatch()
      batchTimer = null
    }, 10)
  }
}

// SSE连接
const initSSE = () => {
  if (eventSource) eventSource.close()

  eventSource = createEventSource("/api/rtdb/sse/log")

  eventSource.onopen = () => {
    connected.value = true
  }
  eventSource.onmessage = (e) => {
    try {
      if (!e.data || e.data === ": heartbeat" || e.data.startsWith(":")) {
        // 过滤心跳包
        return
      }

      addLog(JSON.parse(e.data))
    } catch (err) {
      console.error(err)
    }
  }
  eventSource.onerror = () => {
    connected.value = false
    setTimeout(() => {
      initSSE()
    }, 3000)
  }
}

// 筛选
const setSysFilter = (val: number | undefined) => {
  searchData.sys = val
  searchData.mod = undefined
  if (logContainerRef.value) logContainerRef.value.scrollTop = 0
}
const setModFilter = (val: number | undefined) => {
  searchData.mod = val
  if (logContainerRef.value) logContainerRef.value.scrollTop = 0
}
const setTypeFilter = (val: number | undefined) => {
  searchData.type = val
  if (logContainerRef.value) logContainerRef.value.scrollTop = 0
}

const clearLogs = () => {
  logs.value = []
  nextId = 0
  batchBuffer = []
  if (batchTimer) clearTimeout(batchTimer)
  ElMessage.success("已清空")
}

const exportLogs = () => {
  if (displayLogs.value.length === 0) {
    ElMessage.warning("无数据")
    return
  }
  const content = displayLogs.value.map((l) => formatLogLine(l)).join("\n")
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = `logs_${Date.now()}.txt`
  link.click()
  URL.revokeObjectURL(link.href)
  ElMessage.success("导出成功")
}

// 切换自动滚动
const toggleAutoScroll = () => {
  autoScroll.value = !autoScroll.value

  if (autoScroll.value) {
    // 恢复滚动时，清空缓冲并滚动到底部
    if (batchTimer) {
      clearTimeout(batchTimer)
      batchTimer = null
    }
    if (batchBuffer.length > 0) {
      flushBatch()
    }
    nextTick(() => {
      if (logContainerRef.value) {
        logContainerRef.value.scrollTop = logContainerRef.value.scrollHeight
      }
    })
    ElMessage.success("恢复接收日志")
  } else {
    // 暂停时清空缓冲，丢弃未添加的日志
    batchBuffer = []
    if (batchTimer) {
      clearTimeout(batchTimer)
      batchTimer = null
    }
    ElMessage.info("已暂停，新日志将被丢弃")
  }
}

const handleSearch = () => {
  if (logContainerRef.value) logContainerRef.value.scrollTop = 0
}
const resetSearch = () => {
  searchData.keyword = ""
  searchData.sys = undefined
  searchData.mod = undefined
  searchData.type = undefined
  handleSearch()
}

onUnmounted(() => {
  if (eventSource) eventSource.close()
  if (batchTimer) clearTimeout(batchTimer)
})
onMounted(() => {
  initSSE()
})
</script>

<style lang="scss" scoped>
.app-container {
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

.filter-card {
  flex-shrink: 0;
  margin-bottom: 0;
  :deep(.el-card__body) {
    padding: 10px 14px;
  }
}

.log-card {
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

.filter-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  &:last-child {
    margin-bottom: 0;
  }
}

.filter-label {
  width: 50px;
  font-size: 13px;
  color: #606266;
  flex-shrink: 0;
}

.filter-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  flex: 1;
}

.filter-btn {
  padding: 4px 12px;
  font-size: 12px;
  border: 1px solid #dcdfe6;
  background: #fff;
  color: #606266;
  border-radius: 4px;
  cursor: pointer;
  &:hover {
    border-color: #409eff;
    color: #409eff;
  }
  &.active {
    background: #409eff;
    border-color: #409eff;
    color: #fff;
  }
}

.toolbar-wrapper {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.log-container {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  font-family: monospace;
  font-size: 13px;
  line-height: 1.5;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    // background: #2d2d2d;
    border-radius: 3px;
  }
  &::-webkit-scrollbar-thumb {
    background: #555;
    border-radius: 3px;
  }
}

.empty-logs {
  text-align: center;
  padding: 40px;
  color: #909399;
}

.log-line {
  padding: 4px 12px;
  border-bottom: 1px solid #3a3a3a;
  white-space: nowrap;
  overflow-x: auto;
  font-family: "Consolas", monospace;

  &:hover {
    background: #5e82e5;
  }
}
</style>
