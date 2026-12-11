<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-card v-loading="loading" shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="通道名称">
          <el-input v-model="searchData.channelName" placeholder="请输入通道名称" clearable />
        </el-form-item>
        <el-form-item label="通道类型">
          <el-select style="width: 200px" v-model="searchData.channelType" placeholder="请选择通道类型" clearable>
            <el-option
              v-for="item in channelTypes"
              :key="item.通道类型号"
              :label="item.通道类型名"
              :value="item.通道类型号"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="Refresh" @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 主表格 -->
    <el-card v-loading="loading" shadow="never" class="table-card">
      <div class="toolbar-wrapper">
        <div>
          <el-button type="primary" :icon="CirclePlus" @click="showCreateChannelDialog">新增通道</el-button>
          <el-button
            type="danger"
            :icon="Delete"
            @click="batchDeleteChannels"
            :disabled="selectedChannelIds.length === 0"
          >
            批量删除 ({{ selectedChannelIds.length }})
          </el-button>
          <el-button type="warning" :icon="Delete" @click="deleteAllChannels" :disabled="tableData.length === 0">
            全部删除
          </el-button>
        </div>
        <div>
          <el-tooltip content="刷新数据">
            <el-button type="primary" :icon="RefreshRight" circle @click="getTableData" />
          </el-tooltip>
        </div>
      </div>

      <div class="table-wrapper">
        <el-table
          :data="paginatedTableData"
          row-key="通道号"
          border
          height="100%"
          @selection-change="handleSelectionChange"
          @cell-click="handleCellClick"
          @cell-contextmenu="handleCellContextMenu"
          ref="channelTableRef"
        >
          <el-table-column type="selection" width="55" align="center" />

          <el-table-column type="index" label="序号" width="60" align="center" fixed="left" />
          <el-table-column prop="通道号" label="通道号" width="80" align="center" />

          <!-- 通道名称 -->
          <el-table-column prop="通道名称" label="通道名称" min-width="200">
            <template #default="{ row }">
              <div @dblclick.stop="startChannelEdit(row, '通道名称')" class="editable-cell">
                <span v-if="editingChannel !== row || editingField !== '通道名称'">{{ row.通道名称 }}</span>
                <el-input
                  v-else
                  v-model="editingValue"
                  size="small"
                  style="width: 100%"
                  @blur="saveChannelEdit(row, '通道名称')"
                  @keyup.enter="saveChannelEdit(row, '通道名称')"
                  ref="editInputRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 通道类型 -->
          <el-table-column label="通道类型" prop="通道类型号" width="170">
            <template #default="{ row }">
              <div @dblclick.stop="startChannelTypeEdit(row)" class="editable-cell">
                <span v-if="editingChannel !== row || editingField !== '通道类型号'">
                  {{ getChannelTypeName(row.通道类型号) }}
                </span>
                <el-select
                  v-else
                  v-model="editingValue"
                  placeholder="选择类型"
                  filterable
                  size="small"
                  style="width: 100%"
                  @change="saveChannelEdit(row, '通道类型号')"
                  @blur="cancelChannelEdit"
                  ref="editSelectRef"
                >
                  <el-option
                    v-for="item in channelTypes"
                    :key="item.通道类型号"
                    :label="item.通道类型名"
                    :value="item.通道类型号"
                  />
                </el-select>
              </div>
            </template>
          </el-table-column>

          <!-- 状态 -->
          <el-table-column prop="是否使用" label="是否使用" width="100" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startChannelEdit(row, '是否使用')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingChannel !== row || editingField !== '是否使用'">
                  <el-tag :type="row.是否使用 === 1 ? 'success' : 'danger'" effect="plain" size="small">
                    {{ row.是否使用 === 1 ? "启用" : "禁用" }}
                  </el-tag>
                </span>
                <el-select
                  v-else
                  v-model="editingValue"
                  size="small"
                  style="width: 80px"
                  @change="saveChannelEdit(row, '是否使用')"
                  @blur="cancelChannelEdit"
                  ref="editSelectRef"
                >
                  <el-option label="启用" :value="1" />
                  <el-option label="禁用" :value="0" />
                </el-select>
              </div>
            </template>
          </el-table-column>

          <!-- 通讯参数（合并列） -->
          <el-table-column label="通道地址" prop="通道地址" min-width="250">
            <template #default="{ row }">
              <div @dblclick.stop="openCommParamsDialog(row)" class="comm-params-cell">
                {{ getCommParamsDisplay(row) }}
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="线程组号" label="线程组号" width="150" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startChannelEdit(row, '线程组号')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingChannel !== row || editingField !== '线程组号'">{{ row.线程组号 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  :min="0"
                  :max="40"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveChannelEdit(row, '线程组号')"
                  @keyup.enter="saveChannelEdit(row, '线程组号')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="120" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="editChannelDialog(row)">编辑</el-button>
              <el-button type="danger" link size="small" @click="deleteChannel(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 右击菜单 -->
      <Teleport to="body">
        <div
          v-show="contextMenuVisible"
          class="context-menu"
          :style="{ left: contextMenuX + 'px', top: contextMenuY + 'px' }"
          @click.stop
        >
          <div class="context-menu-item" @click="handleFillDown">同列填充</div>
          <div class="context-menu-item" v-if="isNumericColumn" @click="handleFillIncrement">同列递增</div>
        </div>
      </Teleport>

      <!-- 分页 -->
      <div class="pager-wrapper" v-if="tableData.length > 0">
        <el-pagination
          background
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pageSize"
          :total="tableData.length"
          :current-page="currentPage"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 通道编辑/新增对话框 -->
    <el-dialog
      v-model="channelDialogVisible"
      :title="channelDialogTitle"
      width="600px"
      @closed="resetChannelForm"
      draggable
      :modal="true"
      class="draggable-dialog channel-dialog"
      :lock-scroll="false"
    >
      <el-form ref="channelFormRef" :model="currentChannel" :rules="channelRules" label-width="120px">
        <el-form-item label="通道号" prop="通道号" v-if="currentChannel.通道号">
          <el-input v-model="currentChannel.通道号" disabled />
        </el-form-item>
        <el-form-item label="通道名称" prop="通道名称">
          <el-input v-model="currentChannel.通道名称" placeholder="请输入通道名称" />
        </el-form-item>
        <el-form-item label="通道类型" prop="通道类型号">
          <el-select
            v-model="currentChannel.通道类型号"
            placeholder="请选择通道类型"
            filterable
            @change="onChannelTypeChange"
          >
            <el-option
              v-for="item in channelTypes"
              :key="item.通道类型号"
              :label="item.通道类型名"
              :value="item.通道类型号"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="是否使用" prop="是否使用">
          <el-select v-model="currentChannel.是否使用">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>

        <template v-if="isCurrentChannelTtyS">
          <el-form-item label="串口地址" prop="通道地址">
            <el-input v-model="currentChannel.通道地址" placeholder="请输入设备地址，如：ttyS0" />
          </el-form-item>
          <el-form-item label="波特率" prop="波特率">
            <el-select
              v-model="currentChannel.波特率"
              placeholder="请选择或输入波特率"
              filterable
              allow-create
              default-first-option
            >
              <el-option label="1200" :value="1200" />
              <el-option label="2400" :value="2400" />
              <el-option label="4800" :value="4800" />
              <el-option label="9600" :value="9600" />
              <el-option label="19200" :value="19200" />
              <el-option label="38400" :value="38400" />
              <el-option label="57600" :value="57600" />
              <el-option label="115200" :value="115200" />
              <el-option label="230400" :value="230400" />
            </el-select>
          </el-form-item>
          <el-form-item label="数据位" prop="数据位">
            <el-input-number v-model="currentChannel.数据位" :min="5" :max="8" />
          </el-form-item>
          <el-form-item label="校验位" prop="校验位">
            <el-select v-model="currentChannel.校验位">
              <el-option label="无" :value="0" />
              <el-option label="奇校验" :value="1" />
              <el-option label="偶校验" :value="2" />
            </el-select>
          </el-form-item>
          <el-form-item label="停止位" prop="停止位">
            <el-input-number v-model="currentChannel.停止位" :min="1" :max="2" />
          </el-form-item>
        </template>

        <template v-else>
          <el-form-item label="IP地址" prop="ip">
            <el-input v-model="channelIP" placeholder="请输入IP地址" />
          </el-form-item>
          <el-form-item label="端口" prop="port">
            <el-input-number v-model="channelPort" :min="1" :max="65535" />
          </el-form-item>
          <el-form-item label="连接模式" prop="mode">
            <el-radio-group v-model="channelMode">
              <el-radio value="client">客户端</el-radio>
              <el-radio value="server">服务端</el-radio>
            </el-radio-group>
          </el-form-item>
        </template>

        <el-form-item label="线程组号" prop="线程组号">
          <el-input-number v-model="currentChannel.线程组号" :min="0" :max="40" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="channelDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveChannel" :loading="saveLoading">确认</el-button>
      </template>
    </el-dialog>

    <!-- 通讯参数编辑对话框 -->
    <el-dialog
      v-model="commParamsDialogVisible"
      title="编辑通讯参数"
      width="500px"
      draggable
      :modal="true"
      :lock-scroll="false"
    >
      <el-form :model="commParamsForm" label-width="100px">
        <el-form-item :label="isTtySComm ? '串口地址' : 'IP地址'">
          <el-input v-model="commParamsForm.deviceAddr" placeholder="请输入" />
        </el-form-item>
        <template v-if="isTtySComm">
          <el-form-item label="波特率">
            <el-select
              v-model="commParamsForm.baudrate"
              placeholder="请选择或输入波特率"
              filterable
              allow-create
              default-first-option
              style="width: 100%"
            >
              <el-option label="1200" :value="1200" />
              <el-option label="2400" :value="2400" />
              <el-option label="4800" :value="4800" />
              <el-option label="9600" :value="9600" />
              <el-option label="19200" :value="19200" />
              <el-option label="38400" :value="38400" />
              <el-option label="57600" :value="57600" />
              <el-option label="115200" :value="115200" />
              <el-option label="230400" :value="230400" />
            </el-select>
          </el-form-item>
          <el-form-item label="数据位">
            <el-input-number v-model="commParamsForm.dataBits" :min="5" :max="8" style="width: 100%" />
          </el-form-item>
          <el-form-item label="校验位">
            <el-select v-model="commParamsForm.parity" style="width: 100%">
              <el-option label="无" :value="0" />
              <el-option label="奇校验" :value="1" />
              <el-option label="偶校验" :value="2" />
            </el-select>
          </el-form-item>
          <el-form-item label="停止位">
            <el-input-number v-model="commParamsForm.stopBits" :min="1" :max="2" style="width: 100%" />
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="端口">
            <el-input-number v-model="commParamsForm.port" :min="1" :max="65535" style="width: 100%" />
          </el-form-item>
          <el-form-item label="连接模式">
            <el-radio-group v-model="commParamsForm.mode">
              <el-radio value="client">客户端</el-radio>
              <el-radio value="server">服务端</el-radio>
            </el-radio-group>
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="commParamsDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveCommParams" :loading="saveLoading">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, computed, nextTick, onBeforeUnmount } from "vue"

defineOptions({
  name: "通道"
})
import { ElMessage, ElMessageBox, type FormInstance, type TableInstance } from "element-plus"
import { Search, Refresh, CirclePlus, RefreshRight, Delete } from "@element-plus/icons-vue"
import {
  getAllChannelFromDB,
  getAllChanTypeFromDB,
  getAllDeviceFromDB,
  updateChannelApi,
  createChannelApi,
  deleteChannelByIdApi,
  deleteDeviceByIdApi
} from "@/api/pskxDB"

const loading = ref(false)
const saveLoading = ref(false)

// 数据存储
const channels = ref<any[]>([])
const channelTypes = ref<any[]>([])
const devices = ref<any[]>([])
const tableData = ref<any[]>([])

// 分页
const currentPage = ref(1)
const pageSize = ref(20)
const paginatedTableData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return tableData.value.slice(start, start + pageSize.value)
})

// 选中删除
const selectedChannelIds = ref<number[]>([])
const channelTableRef = ref<TableInstance>()

// 搜索条件
const searchData = reactive({
  channelName: "",
  channelType: undefined as number | undefined
})

// 对话框控制
const channelDialogVisible = ref(false)
const channelDialogTitle = ref("新增通道")

// 通讯参数对话框
const commParamsDialogVisible = ref(false)
const commParamsForm = ref<any>({
  deviceAddr: "",
  baudrate: 9600,
  dataBits: 8,
  parity: 0,
  stopBits: 1,
  port: 502,
  mode: "client"
})
const editingCommChannel = ref<any>(null)
const isTtySComm = ref(false)

// 网络参数分离
const channelIP = ref("")
const channelPort = ref(502)
const channelMode = ref("client")

// 单元格编辑相关
const editingChannel = ref<any>(null)
const editingField = ref("")
const editingValue = ref<any>(null)
const editInputRef = ref<any>(null)
const editInputNumberRef = ref<any>(null)
const editSelectRef = ref<any>(null)

// 当前编辑的对象
const currentChannel = ref<any>({
  通道名称: "",
  通道类型号: undefined,
  是否使用: 1,
  波特率: 9600,
  数据位: 8,
  校验位: 0,
  停止位: 1,
  通道地址: "",
  线程组号: 1
})

// 表单引用
const channelFormRef = ref<FormInstance>()

// 表单验证规则
const channelRules = {
  通道名称: [{ required: true, message: "请输入通道名称", trigger: "blur" }],
  通道类型号: [{ required: true, message: "请选择通道类型", trigger: "change" }]
}

// ==================== 工具函数 ====================
// 获取通道类型名
const getChannelTypeName = (typeId: number) => {
  const type = channelTypes.value.find((ct) => ct.通道类型号 === typeId)
  return type?.通道类型名 || "未知"
}

// 判断通道是否为ttyS类型
const isChannelTtyS = (channel: any) => {
  const typeName = getChannelTypeName(channel.通道类型号)
  if (!typeName) return false
  // 转为小写，匹配以 tty 开头
  return typeName.toLowerCase().startsWith("tty")
}

// 判断当前编辑的通道是否为ttyS类型
const isCurrentChannelTtyS = computed(() => {
  return isChannelTtyS(currentChannel.value)
})

// 获取通道下的装置列表
const getDevicesByChannelId = (channelId: number) => {
  return devices.value.filter((device: any) => device.通道号1 === channelId)
}

// 获取通讯参数显示字符串
const getCommParamsDisplay = (channel: any) => {
  const isTtyS = isChannelTtyS(channel)

  if (isTtyS) {
    const parityText = channel.校验位 === 0 ? "无" : channel.校验位 === 1 ? "奇" : "偶"
    return `${channel.通道地址 || "-"} | ${channel.波特率}-${channel.数据位}-${parityText}-${channel.停止位}`
  } else {
    const modeText = channel.连接模式 === "服务端" ? "服务端" : "客户端"
    return `${channel.IP地址 || "-"}:${channel.端口 || "-"} (${modeText})`
  }
}

// 解析通道地址，分离IP和端口
const parseChannelAddress = (channel: any) => {
  if (!channel.通道地址) {
    channel.IP地址 = ""
    channel.端口 = ""
    channel.连接模式 = "客户端"
    return
  }

  const addr = channel.通道地址
  const isServer = /:s$/i.test(addr)
  channel.连接模式 = isServer ? "服务端" : "客户端"

  const cleanAddr = addr.replace(/:s$/i, "")
  const lastColon = cleanAddr.lastIndexOf(":")
  if (lastColon !== -1) {
    channel.IP地址 = cleanAddr.substring(0, lastColon)
    channel.端口 = parseInt(cleanAddr.substring(lastColon + 1))
  } else {
    channel.IP地址 = cleanAddr
    channel.端口 = ""
  }
}

// 构建表格数据
const buildTableData = () => {
  const data = channels.value.map((channel: any) => {
    parseChannelAddress(channel)
    return { ...channel }
  })

  let filteredData = data
  if (searchData.channelName) {
    filteredData = filteredData.filter((item) => item.通道名称.includes(searchData.channelName))
  }
  if (searchData.channelType !== undefined) {
    filteredData = filteredData.filter((item) => item.通道类型号 === searchData.channelType)
  }

  tableData.value = filteredData
}

// 获取所有数据
const getTableData = async () => {
  loading.value = true
  try {
    const [channelRes, channelTypeRes, deviceRes] = await Promise.all([
      getAllChannelFromDB(),
      getAllChanTypeFromDB(),
      getAllDeviceFromDB()
    ])

    if (channelRes.code === 0) {
      channels.value = channelRes.data || []
    }
    if (channelTypeRes.code === 0) {
      channelTypes.value = channelTypeRes.data || []
    }
    if (deviceRes.code === 0) {
      devices.value = deviceRes.data || []
    }

    buildTableData()
  } catch (error) {
    console.error("获取数据失败:", error)
    ElMessage.error("获取数据失败")
  } finally {
    loading.value = false
  }
}

// 通道类型变化时重置相关字段
const onChannelTypeChange = () => {
  if (isCurrentChannelTtyS.value) {
    currentChannel.value.通道地址 = ""
  } else {
    channelIP.value = ""
    channelPort.value = 502
    channelMode.value = "client"
  }
}

const handleSearch = () => {
  buildTableData()
}

const resetSearch = () => {
  searchData.channelName = ""
  searchData.channelType = undefined
  handleSearch()
}

// 分页处理
const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
}

// 选中变化
const handleSelectionChange = (selection: any[]) => {
  selectedChannelIds.value = selection.map((item) => item.通道号)
}

// 复选框点击单元格选中
const handleCellClick = (row: any, column: any, cell: any, event: MouseEvent) => {
  if (column.type === "selection") {
    const target = event.target as HTMLElement
    const isCheckbox =
      target.classList.contains("el-checkbox__inner") || target.classList.contains("el-checkbox__input")
    if (!isCheckbox) {
      const table = channelTableRef.value
      if (table) {
        table.toggleRowSelection(row, undefined)
      }
    }
  }
}

// 删除通道下的所有装置
const deleteDevicesByChannelId = async (channelId: number) => {
  const channelDevices = getDevicesByChannelId(channelId)
  if (channelDevices.length === 0) return

  const deviceIds = channelDevices.map((device: any) => device.装置序号)
  await Promise.all(deviceIds.map((id: number) => deleteDeviceByIdApi(id)))
}

// 批量删除通道
const batchDeleteChannels = () => {
  if (selectedChannelIds.value.length === 0) return

  ElMessageBox.confirm(
    `确定要删除选中的 ${selectedChannelIds.value.length} 个通道吗？将同时删除这些通道下的所有装置。`,
    "提示",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  )
    .then(async () => {
      try {
        for (const channelId of selectedChannelIds.value) {
          await deleteDevicesByChannelId(channelId)
        }
        await Promise.all(selectedChannelIds.value.map((id) => deleteChannelByIdApi(id)))
        ElMessage.success("删除成功")
        selectedChannelIds.value = []
        await getTableData()
      } catch (error) {
        console.error("删除失败:", error)
        ElMessage.error("删除失败")
      }
    })
    .catch(() => {})
}

// 全部删除
const deleteAllChannels = () => {
  ElMessageBox.confirm(
    `确定要删除全部 ${tableData.value.length} 个通道吗？将同时删除所有通道下的所有装置，此操作不可恢复！`,
    "警告",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  )
    .then(async () => {
      try {
        for (const channel of tableData.value) {
          await deleteDevicesByChannelId(channel.通道号)
        }
        await Promise.all(tableData.value.map((channel) => deleteChannelByIdApi(channel.通道号)))
        ElMessage.success("全部删除成功")
        await getTableData()
      } catch (error) {
        console.error("删除失败:", error)
        ElMessage.error("删除失败")
      }
    })
    .catch(() => {})
}

// ==================== 通讯参数编辑对话框 ====================
const openCommParamsDialog = (row: any) => {
  editingCommChannel.value = row
  isTtySComm.value = isChannelTtyS(row)

  if (isTtySComm.value) {
    commParamsForm.value = {
      deviceAddr: row.通道地址 || "",
      baudrate: row.波特率 || 9600,
      dataBits: row.数据位 || 8,
      parity: row.校验位 || 0,
      stopBits: row.停止位 || 1
    }
  } else {
    commParamsForm.value = {
      deviceAddr: row.IP地址 || "",
      port: row.端口,
      mode: row.连接模式 === "服务端" ? "server" : "client"
    }
  }

  commParamsDialogVisible.value = true
}

const saveCommParams = async () => {
  if (!editingCommChannel.value) return

  const row = editingCommChannel.value
  saveLoading.value = true

  try {
    if (isTtySComm.value) {
      row.通道地址 = commParamsForm.value.deviceAddr
      row.波特率 = commParamsForm.value.baudrate
      row.数据位 = commParamsForm.value.dataBits
      row.校验位 = commParamsForm.value.parity
      row.停止位 = commParamsForm.value.stopBits
    } else {
      const suffix = commParamsForm.value.mode === "server" ? ":s" : ""
      row.IP地址 = commParamsForm.value.deviceAddr
      row.端口 = commParamsForm.value.port
      row.连接模式 = commParamsForm.value.mode === "server" ? "服务端" : "客户端"
      row.通道地址 = `${commParamsForm.value.deviceAddr}:${commParamsForm.value.port}${suffix}`
    }

    const updateData = {
      通道号: row.通道号,
      通道名称: row.通道名称,
      是否使用: row.是否使用,
      波特率: row.波特率,
      数据位: row.数据位,
      校验位: row.校验位,
      停止位: row.停止位,
      通道地址: row.通道地址,
      通道类型号: row.通道类型号,
      线程组号: row.线程组号
    }

    await updateChannelApi(updateData)
    ElMessage.success("更新成功")
    commParamsDialogVisible.value = false
    await getTableData()
  } catch (error) {
    console.error("保存失败:", error)
    ElMessage.error("保存失败")
  } finally {
    saveLoading.value = false
  }
}

// ==================== 单元格编辑功能 ====================
const startChannelEdit = (row: any, field: string) => {
  cancelChannelEdit()
  editingChannel.value = row
  editingField.value = field
  editingValue.value = row[field]

  nextTick(() => {
    if (editInputRef.value) {
      const input = editInputRef.value.$el?.querySelector("input")
      if (input) input.focus()
    } else if (editInputNumberRef.value) {
      const input = editInputNumberRef.value.$el?.querySelector("input")
      if (input) input.focus()
    } else if (editSelectRef.value) {
      editSelectRef.value.focus()
    }
  })
}

const startChannelTypeEdit = (row: any) => {
  cancelChannelEdit()
  editingChannel.value = row
  editingField.value = "通道类型号"
  editingValue.value = row.通道类型号
  nextTick(() => {
    if (editSelectRef.value) {
      editSelectRef.value.focus()
    }
  })
}

const saveChannelEdit = async (row: any, field: string) => {
  const newValue = editingValue.value
  const oldValue = row[field]

  if (oldValue === newValue) {
    cancelChannelEdit()
    return
  }

  row[field] = newValue

  const updateData = {
    通道号: row.通道号,
    通道名称: row.通道名称,
    是否使用: row.是否使用,
    波特率: row.波特率,
    数据位: row.数据位,
    校验位: row.校验位,
    停止位: row.停止位,
    通道地址: row.通道地址,
    通道类型号: row.通道类型号,
    线程组号: row.线程组号
  }

  try {
    await updateChannelApi(updateData)
    ElMessage.success("更新成功")
    await getTableData()
  } catch (error) {
    console.error("保存失败:", error)
    ElMessage.error("保存失败")
    row[field] = oldValue
  }

  cancelChannelEdit()
}

const cancelChannelEdit = () => {
  editingChannel.value = null
  editingField.value = ""
  editingValue.value = null
}

// 显示新增通道对话框
const showCreateChannelDialog = () => {
  channelDialogTitle.value = "新增通道"
  if (channels.value.length > 0) {
    const lastLen = channels.value.length - 1
    currentChannel.value = {
      通道号: channels.value[lastLen].通道号 + 1,
      通道名称: channels.value[lastLen].通道名称,
      通道类型号: channels.value[lastLen].通道类型号,
      是否使用: channels.value[lastLen].是否使用,
      波特率: channels.value[lastLen].波特率,
      数据位: channels.value[lastLen].数据位,
      校验位: channels.value[lastLen].校验位,
      停止位: channels.value[lastLen].停止位,
      通道地址: channels.value[lastLen].通道地址,
      线程组号: channels.value[lastLen].线程组号
    }

    const addr = channels.value[lastLen].通道地址
    if (addr) {
      const [ip, portStr, flag] = addr.split(":")
      channelIP.value = ip || ""
      channelPort.value = Number(portStr) || 502
      channelMode.value = flag === "s" ? "server" : "client"
    } else {
      channelIP.value = ""
      channelPort.value = 502
      channelMode.value = "client"
    }

    channelDialogVisible.value = true
  } else {
    currentChannel.value = {
      通道号: 1,
      通道名称: "",
      通道类型号: undefined,
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "",
      线程组号: 1
    }
    channelIP.value = ""
    channelPort.value = 502
    channelMode.value = "client"
    channelDialogVisible.value = true
  }
}

// 编辑通道
const editChannelDialog = (row: any) => {
  channelDialogTitle.value = "编辑通道"
  currentChannel.value = { ...row }

  const isTtyS = isChannelTtyS(row)
  if (!isTtyS) {
    channelIP.value = row.IP地址 || ""
    channelPort.value = row.端口
    channelMode.value = row.连接模式 === "服务端" ? "server" : "client"
  }

  channelDialogVisible.value = true
}

const saveChannel = async () => {
  await channelFormRef.value?.validate()
  saveLoading.value = true
  try {
    if (!isCurrentChannelTtyS.value) {
      const suffix = channelMode.value === "server" ? ":s" : ""
      currentChannel.value.通道地址 = `${channelIP.value}:${channelPort.value}${suffix}`
    }

    if (channelDialogTitle.value !== "新增通道") {
      await updateChannelApi(currentChannel.value)
      ElMessage.success("更新成功")
    } else {
      await createChannelApi(currentChannel.value)
      ElMessage.success("添加成功")
    }
    channelDialogVisible.value = false
    await getTableData()
  } catch (error) {
    console.error("保存失败:", error)
    ElMessage.error("保存失败")
  } finally {
    saveLoading.value = false
  }
}

// 删除单个通道
const deleteChannel = (row: any) => {
  const channelDevices = getDevicesByChannelId(row.通道号)
  const deviceCount = channelDevices.length
  const message =
    deviceCount > 0
      ? `该通道下包含 ${deviceCount} 个装置，删除通道将同时删除这些装置，确定要继续吗？`
      : `确定要删除通道 "${row.通道名称}" 吗？`

  ElMessageBox.confirm(message, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    lockScroll: false
  })
    .then(async () => {
      try {
        await deleteDevicesByChannelId(row.通道号)
        await deleteChannelByIdApi(row.通道号)
        ElMessage.success("删除成功")
        await getTableData()
      } catch (error) {
        console.error("删除失败:", error)
        ElMessage.error("删除失败")
      }
    })
    .catch(() => {})
}

const resetChannelForm = () => {
  channelFormRef.value?.clearValidate()
}

// ==================== 右击菜单 ====================
const contextMenuVisible = ref(false)
const contextMenuX = ref(0)
const contextMenuY = ref(0)
const contextMenuRow = ref<any>(null)
const contextMenuField = ref("")

// 只有线程组号才是数字列
const isNumericColumn = computed(() => {
  return contextMenuField.value === "线程组号"
})

const handleCellContextMenu = (row: any, column: any, cell: any, event: MouseEvent) => {
  event.preventDefault()
  event.stopPropagation()

  const field = column.property
  const columnLabel = column.label
  const isCommParams = columnLabel === "通道地址"
  console.log(field)
  // 只有这些字段才支持右击菜单
  const editableFields = ["通道名称", "通道类型", "通道类型号", "是否使用", "通道地址", "线程组号"]
  if (!field || !editableFields.includes(field)) return

  let x = event.clientX
  let y = event.clientY

  if (x + 150 > window.innerWidth) {
    x = x - 150
  }
  if (y + 100 > window.innerHeight) {
    y = y - 100
  }

  contextMenuX.value = x
  contextMenuY.value = y
  contextMenuRow.value = row
  // contextMenuField.value = field
  contextMenuField.value = isCommParams ? "__commParams__" : field
  contextMenuVisible.value = true
}

const closeContextMenu = () => {
  contextMenuVisible.value = false
  contextMenuRow.value = null
  contextMenuField.value = ""
}

// 批量更新通讯参数
const batchUpdateCommParams = async (rows: any[], sourceRow: any) => {
  const isTtyS = isChannelTtyS(sourceRow)

  const updates = rows
    .map((row) => {
      // 如果是同一行，跳过
      if (row.通道号 === sourceRow.通道号) return null

      // 检查是否所有参数都相同
      let isSame = true
      if (isTtyS) {
        isSame =
          row.通道地址 === sourceRow.通道地址 &&
          row.波特率 === sourceRow.波特率 &&
          row.数据位 === sourceRow.数据位 &&
          row.校验位 === sourceRow.校验位 &&
          row.停止位 === sourceRow.停止位
      } else {
        isSame = row.IP地址 === sourceRow.IP地址 && row.端口 === sourceRow.端口 && row.连接模式 === sourceRow.连接模式
      }

      if (isSame) return null

      // 复制通讯参数
      if (isTtyS) {
        row.通道地址 = sourceRow.通道地址
        row.波特率 = sourceRow.波特率
        row.数据位 = sourceRow.数据位
        row.校验位 = sourceRow.校验位
        row.停止位 = sourceRow.停止位
      } else {
        row.IP地址 = sourceRow.IP地址
        row.端口 = sourceRow.端口
        row.连接模式 = sourceRow.连接模式
        // 更新通道地址
        const suffix = row.连接模式 === "服务端" ? ":s" : ""
        row.通道地址 = `${row.IP地址}:${row.端口}${suffix}`
      }

      return {
        通道号: row.通道号,
        通道名称: row.通道名称,
        是否使用: row.是否使用,
        波特率: row.波特率,
        数据位: row.数据位,
        校验位: row.校验位,
        停止位: row.停止位,
        通道地址: row.通道地址,
        通道类型号: row.通道类型号,
        线程组号: row.线程组号
      }
    })
    .filter(Boolean)

  if (!updates.length) {
    ElMessage.info("无需更新")
    return 0
  }

  for (let i = 0; i < updates.length; i += 20) {
    const batch = updates.slice(i, i + 20)
    await Promise.all(batch.map((d) => updateChannelApi(d)))
  }
  return updates.length
}
// 批量更新
const batchUpdate = async (rows: any[], field: string, getNewValue: (row: any, index: number) => any) => {
  const updates = rows
    .map((row, index) => {
      const newVal = getNewValue(row, index)
      if (row[field] === newVal) return null
      row[field] = newVal
      return {
        通道号: row.通道号,
        通道名称: row.通道名称,
        是否使用: row.是否使用,
        波特率: row.波特率,
        数据位: row.数据位,
        校验位: row.校验位,
        停止位: row.停止位,
        通道地址: row.通道地址,
        通道类型号: row.通道类型号,
        线程组号: row.线程组号
      }
    })
    .filter(Boolean)

  if (!updates.length) {
    ElMessage.info("无需更新")
    return 0
  }

  for (let i = 0; i < updates.length; i += 20) {
    const batch = updates.slice(i, i + 20)
    await Promise.all(batch.map((d) => updateChannelApi(d)))
  }
  return updates.length
}

const handleFillDown = async () => {
  if (!contextMenuRow.value) {
    closeContextMenu()
    return
  }

  const row = contextMenuRow.value
  const field = contextMenuField.value
  const idx = tableData.value.findIndex((r) => r.通道号 === row.通道号)
  if (idx === -1) {
    closeContextMenu()
    return
  }

  // 判断是否为通讯参数列
  const isCommParams = field === "__commParams__"

  const rows = tableData.value.slice(idx)

  try {
    if (isCommParams) {
      // 通讯参数填充
      const paramsDesc = getCommParamsDisplay(row)

      await ElMessageBox.confirm(
        `确定从第 ${idx + 1} 行开始向下填充通讯参数吗？\n当前参数：${paramsDesc}\n将影响 ${rows.length} 行数据。`,
        "同列填充",
        {
          type: "info",
          confirmButtonText: "确定",
          cancelButtonText: "取消"
        }
      )

      const count = await batchUpdateCommParams(rows, row)
      if (count > 0) {
        ElMessage.success(`通讯参数填充完成，更新了 ${count} 行`)
        await getTableData()
      }
    } else {
      // 普通字段填充
      const val = row[field]
      await ElMessageBox.confirm(
        `确定从第 ${idx + 1} 行开始向下填充 "${val}" 吗？（共 ${rows.length} 行）`,
        "同列填充",
        {
          type: "info",
          confirmButtonText: "确定",
          cancelButtonText: "取消"
        }
      )

      const count = await batchUpdate(rows, field, () => val)
      if (count > 0) {
        ElMessage.success(`填充完成，更新了 ${count} 行`)
        await getTableData()
      }
    }
  } catch (error) {
    if (error !== "cancel") {
      console.error("填充失败:", error)
      ElMessage.error("填充失败")
    }
  }
  closeContextMenu()
}

const handleFillIncrement = async () => {
  if (!contextMenuRow.value) {
    closeContextMenu()
    return
  }

  const row = contextMenuRow.value
  const field = contextMenuField.value
  const startVal = Number(row[field])

  if (isNaN(startVal)) {
    ElMessage.warning("当前列不是数字列，无法递增")
    closeContextMenu()
    return
  }

  const idx = tableData.value.findIndex((r) => r.通道号 === row.通道号)
  if (idx === -1) {
    closeContextMenu()
    return
  }

  const rows = tableData.value.slice(idx)

  try {
    await ElMessageBox.confirm(`确定从第 ${idx + 1} 行开始向下递增吗？（共 ${rows.length} 行）`, "同列递增", {
      type: "info",
      confirmButtonText: "确定",
      cancelButtonText: "取消"
    })

    const count = await batchUpdate(rows, field, (_, i) => startVal + i)
    if (count > 0) {
      ElMessage.success(`递增完成，更新了 ${count} 行`)
      await getTableData()
    }
  } catch (error) {
    if (error !== "cancel") {
      console.error("递增失败:", error)
      ElMessage.error("递增失败")
    }
  }
  closeContextMenu()
}

// 点击外部关闭菜单
const handleClickOutside = (e: MouseEvent) => {
  if (contextMenuVisible.value) {
    const target = e.target as HTMLElement
    if (!target.closest(".context-menu")) {
      closeContextMenu()
    }
  }
}

// 初始化
onMounted(() => {
  getTableData()
  document.addEventListener("click", handleClickOutside)
  document.addEventListener("contextmenu", (e) => {
    if (contextMenuVisible.value && !(e.target as HTMLElement).closest(".el-table")) {
      closeContextMenu()
    }
  })
})

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside)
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
  margin-bottom: 0;
  flex-shrink: 0;
  :deep(.el-card__body) {
    padding: 12px 16px 2px;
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
    padding: 12px 16px;
  }
}

.toolbar-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  flex-shrink: 0;
}

.table-wrapper {
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow: hidden;

  :deep(.el-table) {
    width: 100%;
    height: 100%;
  }
}

.pager-wrapper {
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
}

.editable-cell {
  min-height: 32px;
  width: 100%;
  cursor: pointer;
  display: flex;
  align-items: center;

  span {
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.comm-params-cell {
  min-height: 32px;
  width: 100%;
  cursor: pointer;
  padding: 0 8px;
  display: flex;
  align-items: center;
  font-family: monospace;
  font-size: 13px;
}

:deep(.el-input-number) {
  width: 100%;
}

:deep(.el-table) {
  td {
    cursor: pointer;
  }
}

.context-menu {
  position: fixed;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 4px 0;
  min-width: 120px;
  z-index: 9999;
  border: 1px solid #e4e7ed;

  .context-menu-item {
    padding: 8px 20px;
    cursor: pointer;
    font-size: 13px;
    color: #333;
    &:hover {
      background: #f0f2f5;
    }
  }
}
</style>
