<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="通道名称">
          <el-input v-model="searchData.channelName" placeholder="请输入通道名称" clearable style="width: 200px" />
        </el-form-item>
        <el-form-item label="通道号">
          <el-input v-model="searchData.channelNo" placeholder="请输入通道号" clearable style="width: 120px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchData.state" placeholder="请选择状态" clearable style="width: 120px">
            <el-option label="未初始化" :value="5" />
            <el-option label="正在打开" :value="3" />
            <el-option label="已打开" :value="7" />
            <el-option label="正常通讯中" :value="2" />
            <el-option label="断开" :value="1" />
            <el-option label="IO错误" :value="6" />
            <el-option label="高错误率" :value="4" />
          </el-select>
        </el-form-item>
        <el-form-item label="启用状态">
          <el-select v-model="searchData.enableFlag" placeholder="请选择" clearable style="width: 100px">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="Refresh" @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stat-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-total">
          <div class="stat-content">
            <div class="stat-number">{{ totalChannels }}</div>
            <div class="stat-label">总通道数</div>
          </div>
          <div class="stat-icon-wrapper">
            <el-icon class="stat-icon"><Connection /></el-icon>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-enabled">
          <div class="stat-content">
            <div class="stat-number">{{ enabledCount }}</div>
            <div class="stat-label">启用通道</div>
          </div>
          <div class="stat-icon-wrapper">
            <el-icon class="stat-icon"><SuccessFilled /></el-icon>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-working">
          <div class="stat-content">
            <div class="stat-number">{{ workingCount }}</div>
            <div class="stat-label">正常通讯中</div>
          </div>
          <div class="stat-icon-wrapper">
            <el-icon class="stat-icon"><Loading /></el-icon>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-fault">
          <div class="stat-content">
            <div class="stat-number">{{ faultCount }}</div>
            <div class="stat-label">故障通道</div>
          </div>
          <div class="stat-icon-wrapper">
            <el-icon class="stat-icon"><CircleCloseFilled /></el-icon>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 主表格 -->
    <el-card shadow="never" class="table-card">
      <div class="toolbar-wrapper">
        <div>
          <span class="title-info">实时数据库通道状态</span>
        </div>
        <div>
          <el-tooltip content="刷新数据">
            <el-button type="primary" :icon="RefreshRight" circle @click="getTableData" :loading="loading" />
          </el-tooltip>
        </div>
      </div>

      <div class="table-wrapper">
        <el-table :data="paginatedTableData" border height="100%" v-loading="loading" element-loading-text="加载中...">
          <el-table-column type="index" label="序号" width="60" align="center" fixed="left" />
          <el-table-column prop="ChanNo" label="通道号" width="80" align="center" />
          <el-table-column prop="ChanCode" label="通道名称" min-width="200" show-overflow-tooltip />
          <el-table-column prop="DevAddr" label="设备地址" min-width="180" show-overflow-tooltip />
          <el-table-column prop="EnableFlag" label="启用状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="row.EnableFlag === 1 ? 'success' : 'danger'" size="small" effect="dark">
                {{ row.EnableFlag === 1 ? "启用" : "禁用" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="State" label="状态" width="110" align="center">
            <template #default="{ row }">
              <el-tag :type="getStateType(row.State)" size="small" effect="dark">
                {{ getStateText(row.State) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="RxTotalFraCnt" label="接收帧数" width="120" align="center">
            <template #default="{ row }">
              <span class="number-highlight">{{ formatNumber(row.RxTotalFraCnt) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="TxTotalFraCnt" label="发送帧数" width="120" align="center">
            <template #default="{ row }">
              <span class="number-highlight">{{ formatNumber(row.TxTotalFraCnt) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="LastRdTime" label="最后读取时间" width="180" align="center">
            <template #default="{ row }">
              {{ formatTime(row.LastRdTime) }}
            </template>
          </el-table-column>
          <el-table-column prop="LastWtTime" label="最后写入时间" width="180" align="center">
            <template #default="{ row }">
              {{ formatTime(row.LastWtTime) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="110" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="openPacketDialog(row)">
                <el-icon><Document /></el-icon>
                报文
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页 -->
      <div class="pager-wrapper" v-if="totalChannels > 0">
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

    <!-- 报文查看弹框 -->
    <el-dialog
      v-model="packetDialogVisible"
      :title="`报文查看 - 通道${currentChannel?.ChanNo} ${currentChannel?.ChanCode || ''}`"
      width="80%"
      top="5vh"
      draggable
      :modal="true"
      :lock-scroll="false"
      @close="closePacketDialog"
    >
      <div class="packet-toolbar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索报文字节（十六进制）"
          size="small"
          clearable
          style="width: 300px"
          @input="handleSearchKeyword"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button size="small" @click="clearMessages">清空</el-button>
        <el-button size="small" type="primary" @click="exportMessages">导出</el-button>
        <el-button size="small" :type="packetAutoScroll ? 'primary' : 'warning'" @click="togglePacketAutoScroll">
          {{ packetAutoScroll ? "自动滚动" : "已暂停" }}
        </el-button>
        <span v-if="!packetAutoScroll" style="margin-left: 12px; color: #e6a23c; font-size: 12px"
          >⏸ 新报文将被丢弃</span
        >
        <span v-if="searchKeyword" style="margin-left: 12px; color: #409eff; font-size: 12px"
          >找到 {{ highlightCount }} 条匹配</span
        >
      </div>

      <!-- 报文列表 -->
      <div class="packet-container" ref="packetContainerRef">
        <div v-if="messages.length === 0" class="empty-messages">暂无报文数据</div>
        <div
          v-for="(msg, idx) in messages"
          :key="idx"
          class="packet-line"
          :class="{ 'packet-tx': msg.type === 'tx', 'packet-rx': msg.type === 'rx' }"
        >
          <span class="packet-time">{{ msg.time }}</span>
          <span class="packet-type">{{ msg.type === "tx" ? "发送" : "接收" }}</span>
          <span class="packet-data" v-html="highlightData(msg.data)" />
        </div>
      </div>

      <template #footer>
        <div class="packet-footer">
          <span>共 {{ messages.length }} 条报文</span>
          <el-button @click="packetDialogVisible = false">关闭</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, onUnmounted, computed, nextTick, shallowRef } from "vue"

defineOptions({
  name: "channel"
})
import { ElMessage } from "element-plus"
import {
  Search,
  Refresh,
  RefreshRight,
  Connection,
  SuccessFilled,
  Loading,
  CircleCloseFilled,
  Document
} from "@element-plus/icons-vue"
import { getAllChannelFromDB } from "@/api/pskxRtdb"

const loading = ref(false)
import { createEventSource } from "@/mock/sseMock"

// 原始数据
const rawData = ref<any[]>([])
const filteredData = ref<any[]>([])

// 分页
const currentPage = ref(1)
const pageSize = ref(20)
const paginatedTableData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredData.value.slice(start, start + pageSize.value)
})

// 搜索条件
const searchData = reactive({
  channelName: "",
  channelNo: "",
  state: undefined as number | undefined,
  enableFlag: undefined as number | undefined
})

// 统计
const totalChannels = computed(() => filteredData.value.length)
const enabledCount = computed(() => filteredData.value.filter((item) => item.EnableFlag === 1).length)
const workingCount = computed(() => filteredData.value.filter((item) => item.State === 2).length)
const faultCount = computed(() => filteredData.value.filter((item) => item.State === 6 || item.State === 4).length)

// 报文相关
const messages = shallowRef<any[]>([])
let messageBuffer: any[] = []
let messageBatchTimer: any = null
const packetAutoScroll = ref(true)
const packetContainerRef = ref<HTMLElement>()
let packetEventSource: EventSource | null = null
const currentChannel = ref<any>(null)
const packetDialogVisible = ref(false)
const searchKeyword = ref("")
const highlightCount = ref(0)

// 高亮报文数据
const highlightData = (data: string) => {
  if (!searchKeyword.value || !data) return data
  const keyword = searchKeyword.value.toUpperCase()
  const upperData = data.toUpperCase()
  if (!upperData.includes(keyword)) return data

  // 使用正则替换，不区分大小写
  const regex = new RegExp(`(${searchKeyword.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")
  return data.replace(regex, '<span class="highlight">$1</span>')
}

// 计算高亮匹配数量
const updateHighlightCount = () => {
  if (!searchKeyword.value) {
    highlightCount.value = 0
    return
  }
  const keyword = searchKeyword.value.toUpperCase()
  let count = 0
  for (const msg of messages.value) {
    if (msg.data.toUpperCase().includes(keyword)) {
      count++
    }
  }
  highlightCount.value = count
}

// 搜索关键词变化
const handleSearchKeyword = () => {
  updateHighlightCount()
}

// 格式化单行报文
const formatPacketLine = (msg: any) => {
  const typeText = msg.type === "tx" ? "[发送]" : "[接收]"
  return `${msg.time} ${typeText} ${msg.data}`
}

// 状态文本映射
const getStateText = (state: number) => {
  const stateMap: Record<number, string> = {
    1: "断开",
    2: "正常通讯中",
    3: "正在打开",
    4: "高错误率",
    5: "未初始化",
    6: "IO错误",
    7: "已打开"
  }
  return stateMap[state] || "未知"
}

const getStateType = (state: number) => {
  switch (state) {
    case 2:
      return "success"
    case 3:
      return "warning"
    case 4:
    case 6:
      return "danger"
    case 1:
    case 7:
      return "info"
    default:
      return "info"
  }
}

const formatNumber = (num: number) => {
  if (num === undefined || num === null) return "-"
  return num.toLocaleString()
}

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

// 批量更新报文
const flushMessageBatch = () => {
  if (messageBuffer.length === 0) return

  const currentMessages = messages.value
  const newMessages = [...currentMessages, ...messageBuffer]

  if (newMessages.length > 2000) {
    messages.value = newMessages.slice(-1500)
  } else {
    messages.value = newMessages
  }

  messageBuffer = []

  // 更新高亮计数
  updateHighlightCount()

  if (packetAutoScroll.value && packetContainerRef.value) {
    nextTick(() => {
      packetContainerRef.value!.scrollTop = packetContainerRef.value!.scrollHeight
    })
  }
}

// 添加报文 - 使用后端提供的时间
const addPacket = (type: string, data: string, time: string) => {
  if (!packetAutoScroll.value) return

  messageBuffer.push({
    time: time, // 使用后端时间
    type: type,
    data: data.trim()
  })

  if (messageBuffer.length >= 30) {
    if (messageBatchTimer) clearTimeout(messageBatchTimer)
    flushMessageBatch()
  } else {
    if (messageBatchTimer) clearTimeout(messageBatchTimer)
    messageBatchTimer = setTimeout(() => {
      flushMessageBatch()
      messageBatchTimer = null
    }, 10)
  }
}

// 打开报文对话框
const openPacketDialog = (row: any) => {
  currentChannel.value = row
  messages.value = []
  messageBuffer = []
  searchKeyword.value = ""
  highlightCount.value = 0
  if (messageBatchTimer) clearTimeout(messageBatchTimer)
  packetDialogVisible.value = true

  packetEventSource = createEventSource(`/api/rtdb/sse/packet?id=${row.ChanNo}`)

  packetEventSource.onmessage = (event) => {
    const raw = event.data.trim()
    // SSE 心跳/注释行：以 : 开头，直接忽略
    if (raw.startsWith(":")) {
      return
    }

    try {
      const data = JSON.parse(event.data)
      // 使用后端返回的时间
      if (data.rx && data.rx.trim()) addPacket("rx", data.rx, data.time)
      if (data.tx && data.tx.trim()) addPacket("tx", data.tx, data.time)
    } catch (e) {
      console.error("解析报文失败:", e)
    }
  }

  packetEventSource.onerror = () => {
    ElMessage.warning(`通道${row.ChanNo}报文连接失败`)
    if (packetEventSource) {
      packetEventSource.close()
      packetEventSource = null
    }
  }
}

// 关闭报文对话框
const closePacketDialog = () => {
  if (packetEventSource) {
    packetEventSource.close()
    packetEventSource = null
  }
  if (messageBatchTimer) clearTimeout(messageBatchTimer)
  messageBuffer = []
  messages.value = []
  currentChannel.value = null
  searchKeyword.value = ""
}

const clearMessages = () => {
  messages.value = []
  messageBuffer = []
  highlightCount.value = 0
}

const exportMessages = () => {
  if (messages.value.length === 0) {
    ElMessage.warning("没有可导出的报文")
    return
  }
  const content = messages.value.map((m) => formatPacketLine(m)).join("\n")
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = `通道${currentChannel.value?.ChanNo}_报文_${Date.now()}.txt`
  link.click()
  URL.revokeObjectURL(link.href)
  ElMessage.success("导出成功")
}

const togglePacketAutoScroll = () => {
  packetAutoScroll.value = !packetAutoScroll.value
  if (packetAutoScroll.value) {
    if (messageBuffer.length > 0) flushMessageBatch()
    if (packetContainerRef.value) {
      nextTick(() => {
        packetContainerRef.value!.scrollTop = packetContainerRef.value!.scrollHeight
      })
    }
    ElMessage.success("恢复接收报文")
  } else {
    messageBuffer = []
    if (messageBatchTimer) clearTimeout(messageBatchTimer)
    ElMessage.info("已暂停，新报文将被丢弃")
  }
}

// 获取数据
const getTableData = async () => {
  loading.value = true
  try {
    const res = await getAllChannelFromDB()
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
  if (searchData.channelName) data = data.filter((item) => item.ChanCode?.includes(searchData.channelName))
  if (searchData.channelNo) data = data.filter((item) => String(item.ChanNo).includes(searchData.channelNo))
  if (searchData.state !== undefined) data = data.filter((item) => item.State === searchData.state)
  if (searchData.enableFlag !== undefined) data = data.filter((item) => item.EnableFlag === searchData.enableFlag)
  filteredData.value = data
  currentPage.value = 1
}

const handleSearch = () => {
  applyFilter()
}
const resetSearch = () => {
  searchData.channelName = ""
  searchData.channelNo = ""
  searchData.state = undefined
  searchData.enableFlag = undefined
  applyFilter()
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}
const handleCurrentChange = (page: number) => {
  currentPage.value = page
}

onUnmounted(() => {
  if (packetEventSource) packetEventSource.close()
  if (messageBatchTimer) clearTimeout(messageBatchTimer)
})

onMounted(() => {
  getTableData()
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

.stat-row {
  flex-shrink: 0;
  margin-bottom: 0;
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

.stat-card {
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 10px;
  overflow: hidden;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
  }
  :deep(.el-card__body) {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
  }
  .stat-content {
    .stat-number {
      font-size: 26px;
      font-weight: bold;
      line-height: 1.2;
    }
    .stat-label {
      font-size: 13px;
      margin-top: 4px;
      opacity: 0.85;
    }
  }
  .stat-icon-wrapper {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .stat-icon {
    font-size: 26px;
  }
}

.stat-total {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  .stat-icon-wrapper {
    background-color: rgba(255, 255, 255, 0.25);
  }
  .stat-icon {
    color: white;
  }
}
.stat-enabled {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
  .stat-icon-wrapper {
    background-color: rgba(255, 255, 255, 0.25);
  }
  .stat-icon {
    color: white;
  }
}
.stat-working {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  .stat-icon-wrapper {
    background-color: rgba(255, 255, 255, 0.25);
  }
  .stat-icon {
    color: white;
  }
}
.stat-fault {
  background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
  color: white;
  .stat-icon-wrapper {
    background-color: rgba(255, 255, 255, 0.25);
  }
  .stat-icon {
    color: white;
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
  .number-highlight {
    font-family: monospace;
    font-weight: 500;
    color: #409eff;
  }
}

.pager-wrapper {
  flex-shrink: 0;
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
}
:deep(.el-tag--dark) {
  font-weight: 500;
  border: none;
}

// 报文弹框样式
.packet-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 1px solid #ebeef5;
  flex-wrap: wrap;
}

.packet-container {
  height: 500px;
  overflow-y: auto;
  // background-color: #1e1e1e;
  border-radius: 8px;
  font-family: "Consolas", monospace;
  font-size: 13px;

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
  &::-webkit-scrollbar-thumb:hover {
    background: #666;
  }
}

.empty-messages {
  text-align: center;
  padding: 40px;
  color: #909399;
}

.packet-line {
  display: flex;
  padding: 6px 12px;
  border-bottom: 1px solid #3a3a3a;
  font-family: "Consolas", monospace;
  font-size: 12px;

  &:hover {
    background-color: #2a2a2a;
  }
}

.packet-time {
  width: 200px;
  flex-shrink: 0;
  color: #888;
}

.packet-type {
  width: 50px;
  flex-shrink: 0;
  color: #aaa;
}

.packet-data {
  flex: 1;
  word-break: break-all;
  white-space: pre-wrap;

  :deep(.highlight) {
    background-color: #e6a23c;
    color: #1e1e1e;
    padding: 1px 2px;
    border-radius: 3px;
    font-weight: bold;
  }
}

.packet-tx .packet-data {
  color: #e6a23c;
}

.packet-rx .packet-data {
  color: #67c23a;
}

.packet-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 10px;
  font-size: 13px;
  color: #909399;
}
</style>
