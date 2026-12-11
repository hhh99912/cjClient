<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-card v-loading="loading" shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="点表名称">
          <el-input v-model="searchData.tableName" placeholder="请输入点表名称" clearable />
        </el-form-item>
        <el-form-item label="点表号">
          <el-input v-model="searchData.tableNo" placeholder="请输入点表号" clearable />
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
          <el-button type="primary" :icon="CirclePlus" @click="showCreateDialog">新增点表</el-button>
        </div>
        <div>
          <el-tooltip content="刷新数据">
            <el-button type="primary" :icon="RefreshRight" circle @click="getTableData" />
          </el-tooltip>
        </div>
      </div>

      <div class="table-wrapper">
        <el-table :data="tableData" border height="100%" style="width: 100%">
          <el-table-column type="index" label="序号" width="60" align="center" />
          <el-table-column prop="点表号" label="点表号" width="100" align="center" />
          <el-table-column prop="点表名称" label="点表名称" min-width="200" />
          <el-table-column label="操作" width="500" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="editTable(row)">编辑点表</el-button>
              <el-button type="success" link size="small" @click="viewPoints(row)">查看四遥点</el-button>
              <el-button type="warning" link size="small" @click="uploadExcel(row)">导入点表</el-button>
              <el-button type="info" link size="small" @click="exportPoints(row)">导出点表</el-button>
              <el-button type="danger" link size="small" @click="deleteTable(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- 点表编辑/新增对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
      @closed="resetForm"
      draggable
      :modal="true"
      class="draggable-dialog pointtable-dialog"
      :lock-scroll="false"
    >
      <el-form ref="formRef" :model="currentTable" :rules="formRules" label-width="100px">
        <el-form-item label="点表号" prop="点表号">
          <el-input v-model="currentTable.点表号" :disabled="dialogTitle !== '新增点表'" placeholder="请输入点表号" />
        </el-form-item>
        <el-form-item label="点表名称" prop="点表名称">
          <el-input v-model="currentTable.点表名称" placeholder="请输入点表名称" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveTable" :loading="saveLoading">确认</el-button>
      </template>
    </el-dialog>

    <!-- 查看四遥点对话框（只读）- 使用分页 -->
    <el-dialog
      v-model="viewDialogVisible"
      :title="`查看四遥点 - ${currentPointTable?.点表名称} (点表号: ${currentPointTable?.点表号})`"
      width="90%"
      top="5vh"
      @closed="resetViewDialog"
      draggable
      :modal="true"
      class="draggable-dialog view-dialog"
      :lock-scroll="false"
    >
      <el-tabs v-model="activeTab" type="border-card" @tab-click="handleTabClick">
        <!-- 遥测点 -->
        <el-tab-pane label="遥测点" name="yc">
          <el-table :data="paginatedYcPoints" border height="60vh" style="width: 100%">
            <el-table-column prop="遥测点" label="点号" width="80" align="center" />
            <el-table-column prop="遥测名称" label="名称" min-width="200" />
            <el-table-column prop="遥测系数" label="系数" width="100" align="center" />
            <el-table-column prop="遥测单位" label="单位" width="100" align="center" />
          </el-table>
          <div class="pagination-wrapper">
            <el-pagination
              v-model:current-page="ycPage"
              :page-size="ycPageSize"
              :total="ycPoints.length"
              :page-sizes="[50, 100, 200, 500]"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleYcSizeChange"
              @current-change="handleYcCurrentChange"
            />
          </div>
        </el-tab-pane>

        <!-- 遥信点 -->
        <el-tab-pane label="遥信点" name="yx">
          <el-table :data="paginatedYxPoints" border height="60vh" style="width: 100%">
            <el-table-column prop="遥信点" label="点号" width="80" align="center" />
            <el-table-column prop="遥信名称" label="名称" min-width="300" />
          </el-table>
          <div class="pagination-wrapper">
            <el-pagination
              v-model:current-page="yxPage"
              :page-size="yxPageSize"
              :total="yxPoints.length"
              :page-sizes="[50, 100, 200, 500]"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleYxSizeChange"
              @current-change="handleYxCurrentChange"
            />
          </div>
        </el-tab-pane>

        <!-- 电度点 -->
        <el-tab-pane label="电度点" name="yd">
          <el-table :data="paginatedYdPoints" border height="60vh" style="width: 100%">
            <el-table-column prop="电度点" label="点号" width="80" align="center" />
            <el-table-column prop="电度名称" label="名称" min-width="200" />
            <el-table-column prop="电度系数" label="系数" width="100" align="center" />
            <el-table-column prop="电度单位" label="单位" width="100" align="center" />
          </el-table>
          <div class="pagination-wrapper">
            <el-pagination
              v-model:current-page="ydPage"
              :page-size="ydPageSize"
              :total="ydPoints.length"
              :page-sizes="[50, 100, 200, 500]"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleYdSizeChange"
              @current-change="handleYdCurrentChange"
            />
          </div>
        </el-tab-pane>

        <!-- 遥控点 -->
        <el-tab-pane label="遥控点" name="yk">
          <el-table :data="paginatedYkPoints" border height="60vh" style="width: 100%">
            <el-table-column prop="遥控点" label="点号" width="80" align="center" />
            <el-table-column prop="遥控名称" label="名称" min-width="300" />
          </el-table>
          <div class="pagination-wrapper">
            <el-pagination
              v-model:current-page="ykPage"
              :page-size="ykPageSize"
              :total="ykPoints.length"
              :page-sizes="[50, 100, 200, 500]"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleYkSizeChange"
              @current-change="handleYkCurrentChange"
            />
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-dialog>

    <!-- Excel上传对话框 -->
    <el-dialog
      v-model="uploadDialogVisible"
      :title="`Excel上传 - ${currentPointTable?.点表名称}`"
      width="600px"
      draggable
      :modal="true"
      class="draggable-dialog upload-dialog"
      :lock-scroll="false"
    >
      <div class="upload-tip">
        <el-alert type="info" :closable="false">
          <template #title>
            <div>Excel格式要求：</div>
            <div style="font-size: 12px; margin-top: 8px">
              列顺序（共15列）：遥测点、遥测名称、遥测系数、遥测单位、空列、遥信点、遥信名称、空列、遥脉点、遥脉名称、遥脉系数、遥脉单位、空列、遥控点、遥控名称
            </div>
            <div style="font-size: 12px; margin-top: 4px">
              <a href="#" @click.prevent="downloadTemplate">下载Excel模板</a>
            </div>
          </template>
        </el-alert>
      </div>

      <el-upload
        ref="uploadRef"
        drag
        action="#"
        :auto-upload="false"
        :on-change="handleFileChange"
        :limit="1"
        accept=".xlsx,.xls"
      >
        <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
        <div class="el-upload__text">将Excel文件拖到此处，或<em>点击上传</em></div>
        <template #tip>
          <div class="el-upload__tip">只能上传 .xlsx/.xls 文件</div>
        </template>
      </el-upload>

      <template #footer>
        <el-button @click="uploadDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="doUpload" :loading="uploadLoading">确认上传</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, computed } from "vue"

defineOptions({
  name: "pointList"
})
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type UploadInstance,
  type UploadFile,
  type TabsPaneContext
} from "element-plus"
import { Search, Refresh, CirclePlus, RefreshRight, UploadFilled } from "@element-plus/icons-vue"
import * as XLSX from "xlsx"
import {
  getAllPointDescTable,
  createPointTableApi,
  updatePointTableApi,
  deletePointTableByIdApi,
  getAllPointsByTableIdApi,
  batchSaveAllPointsApi
} from "@/api/pskxDB"

const loading = ref(false)
const saveLoading = ref(false)
const uploadLoading = ref(false)
const exportLoading = ref(false)

// 数据存储
const tableData = ref<any[]>([])
const allData = ref<any[]>([])

// 搜索条件
const searchData = reactive({
  tableName: "",
  tableNo: ""
})

// 对话框控制
const dialogVisible = ref(false)
const dialogTitle = ref("新增点表")
const viewDialogVisible = ref(false)
const uploadDialogVisible = ref(false)

// 四遥点数据
const ycPoints = ref<any[]>([])
const yxPoints = ref<any[]>([])
const ydPoints = ref<any[]>([])
const ykPoints = ref<any[]>([])

// 分页相关
const ycPage = ref(1)
const ycPageSize = ref(100)
const yxPage = ref(1)
const yxPageSize = ref(100)
const ydPage = ref(1)
const ydPageSize = ref(100)
const ykPage = ref(1)
const ykPageSize = ref(100)

// 分页后的数据
const paginatedYcPoints = computed(() => {
  const start = (ycPage.value - 1) * ycPageSize.value
  return ycPoints.value.slice(start, start + ycPageSize.value)
})

const paginatedYxPoints = computed(() => {
  const start = (yxPage.value - 1) * yxPageSize.value
  return yxPoints.value.slice(start, start + yxPageSize.value)
})

const paginatedYdPoints = computed(() => {
  const start = (ydPage.value - 1) * ydPageSize.value
  return ydPoints.value.slice(start, start + ydPageSize.value)
})

const paginatedYkPoints = computed(() => {
  const start = (ykPage.value - 1) * ykPageSize.value
  return ykPoints.value.slice(start, start + ykPageSize.value)
})

// Tab 激活项
const activeTab = ref("yc")

// 当前操作的点表
const currentPointTable = ref<any>(null)

// 上传相关
const uploadRef = ref<UploadInstance>()
const uploadFile = ref<File | null>(null)

// 当前编辑的点表
const currentTable = ref<any>({
  点表号: "",
  点表名称: ""
})

// 表单引用
const formRef = ref<FormInstance>()

// 表单验证规则
const formRules = {
  点表号: [{ required: true, message: "请输入点表号", trigger: "blur" }],
  点表名称: [{ required: true, message: "请输入点表名称", trigger: "blur" }]
}

// 构建表格数据
const buildTableData = () => {
  let filteredData = [...allData.value]

  if (searchData.tableName) {
    filteredData = filteredData.filter((item) => item.点表名称?.includes(searchData.tableName))
  }
  if (searchData.tableNo) {
    filteredData = filteredData.filter((item) => String(item.点表号).includes(searchData.tableNo))
  }

  tableData.value = filteredData
}

// 获取所有点表
const getTableData = async () => {
  loading.value = true
  try {
    const res = await getAllPointDescTable()
    if (res.code === 0) {
      allData.value = res.data || []
      buildTableData()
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

// 搜索
const handleSearch = () => {
  buildTableData()
}

// 重置搜索
const resetSearch = () => {
  searchData.tableName = ""
  searchData.tableNo = ""
  handleSearch()
}

// 显示新增对话框
const showCreateDialog = () => {
  dialogTitle.value = "新增点表"
  currentTable.value = {
    点表号: "",
    点表名称: ""
  }
  dialogVisible.value = true
}

// 编辑点表
const editTable = (row: any) => {
  dialogTitle.value = "编辑点表"
  currentTable.value = {
    点表号: row.点表号,
    点表名称: row.点表名称
  }
  dialogVisible.value = true
}

// 保存点表
const saveTable = async () => {
  await formRef.value?.validate()
  saveLoading.value = true
  try {
    if (dialogTitle.value === "编辑点表") {
      await updatePointTableApi(currentTable.value)
      ElMessage.success("更新成功")
    } else {
      await createPointTableApi(currentTable.value)
      ElMessage.success("新增成功")
    }
    dialogVisible.value = false
    await getTableData()
  } catch (error) {
    console.error("保存失败:", error)
    ElMessage.error("保存失败")
  } finally {
    saveLoading.value = false
  }
}

// 删除点表
const deleteTable = (row: any) => {
  ElMessageBox.confirm(`确定要删除点表 "${row.点表名称}" 吗？删除后将同时删除该点表下的所有四遥点配置！`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    lockScroll: false
  }).then(async () => {
    try {
      await deletePointTableByIdApi(row.点表号)
      ElMessage.success("删除成功")
      await getTableData()
    } catch (error) {
      console.error("删除失败:", error)
      ElMessage.error("删除失败")
    }
  })
}

// 查看四遥点
const viewPoints = async (row: any) => {
  currentPointTable.value = row
  viewDialogVisible.value = true
  loading.value = true

  // 重置分页
  ycPage.value = 1
  yxPage.value = 1
  ydPage.value = 1
  ykPage.value = 1

  try {
    const res = await getAllPointsByTableIdApi(row.点表号)

    if (res.code === 0) {
      console.log(res)
      // 过滤无效数据
      ycPoints.value = (res.ycList || []).filter(
        (item: any) => item.遥测点 !== undefined && item.遥测点 !== null && item.遥测点 !== ""
      )
      yxPoints.value = (res.yxList || []).filter(
        (item: any) => item.遥信点 !== undefined && item.遥信点 !== null && item.遥信点 !== ""
      )
      ydPoints.value = (res.ydList || []).filter(
        (item: any) => item.电度点 !== undefined && item.电度点 !== null && item.电度点 !== ""
      )
      ykPoints.value = (res.ykList || []).filter(
        (item: any) => item.遥控点 !== undefined && item.遥控点 !== null && item.遥控点 !== ""
      )
    } else {
      ElMessage.error(res.msg || "获取四遥点数据失败")
    }
  } catch (error) {
    console.error("获取四遥点数据失败:", error)
    ElMessage.error("获取四遥点数据失败")
  } finally {
    loading.value = false
  }
}

// 切换Tab时重置分页
const handleTabClick = (tab: TabsPaneContext) => {
  activeTab.value = tab.paneName as string
  // 不重置分页，保持每个Tab独立的分页状态
}

// 分页处理函数
const handleYcSizeChange = (size: number) => {
  ycPageSize.value = size
  ycPage.value = 1
}

const handleYcCurrentChange = (page: number) => {
  ycPage.value = page
}

const handleYxSizeChange = (size: number) => {
  yxPageSize.value = size
  yxPage.value = 1
}

const handleYxCurrentChange = (page: number) => {
  yxPage.value = page
}

const handleYdSizeChange = (size: number) => {
  ydPageSize.value = size
  ydPage.value = 1
}

const handleYdCurrentChange = (page: number) => {
  ydPage.value = page
}

const handleYkSizeChange = (size: number) => {
  ykPageSize.value = size
  ykPage.value = 1
}

const handleYkCurrentChange = (page: number) => {
  ykPage.value = page
}

// 重置查看对话框
const resetViewDialog = () => {
  ycPoints.value = []
  yxPoints.value = []
  ydPoints.value = []
  ykPoints.value = []
  currentPointTable.value = null
  activeTab.value = "yc"
  // 重置分页
  ycPage.value = 1
  yxPage.value = 1
  ydPage.value = 1
  ykPage.value = 1
  ycPageSize.value = 100
  yxPageSize.value = 100
  ydPageSize.value = 100
  ykPageSize.value = 100
}

// 导出点表
const exportPoints = async (row: any) => {
  exportLoading.value = true

  try {
    const res = await getAllPointsByTableIdApi(row.点表号)
    if (res.code !== 0) {
      ElMessage.error(res.msg || "获取四遥点数据失败")
      return
    }

    const ycList = res.ycList || []
    const yxList = res.yxList || []
    const ydList = res.ydList || []
    const ykList = res.ykList || []

    // 获取最大行数
    const maxRows = Math.max(ycList.length, yxList.length, ydList.length, ykList.length)

    // 构建导出数据（15列格式，与上传模板一致）
    const exportData: any[][] = []

    // 添加表头
    exportData.push([
      "遥测点",
      "遥测名称",
      "遥测系数",
      "遥测单位",
      "",
      "遥信点",
      "遥信名称",
      "",
      "遥脉点",
      "遥脉名称",
      "遥脉系数",
      "遥脉单位",
      "",
      "遥控点",
      "遥控名称"
    ])

    // 添加数据行
    for (let i = 0; i < maxRows; i++) {
      const rowData: any[] = []

      // 遥测点
      if (i < ycList.length) {
        rowData.push(ycList[i].遥测点, ycList[i].遥测名称, ycList[i].遥测系数, ycList[i].遥测单位)
      } else {
        rowData.push("", "", "", "")
      }
      rowData.push("") // 空列分隔

      // 遥信点
      if (i < yxList.length) {
        rowData.push(yxList[i].遥信点, yxList[i].遥信名称)
      } else {
        rowData.push("", "")
      }
      rowData.push("") // 空列分隔

      // 电度点
      if (i < ydList.length) {
        rowData.push(ydList[i].电度点, ydList[i].电度名称, ydList[i].电度系数, ydList[i].电度单位)
      } else {
        rowData.push("", "", "", "")
      }
      rowData.push("") // 空列分隔

      // 遥控点
      if (i < ykList.length) {
        rowData.push(ykList[i].遥控点, ykList[i].遥控名称)
      } else {
        rowData.push("", "")
      }

      exportData.push(rowData)
    }

    const ws = XLSX.utils.aoa_to_sheet(exportData)

    // 设置列宽
    ws["!cols"] = [
      { wch: 10 },
      { wch: 20 },
      { wch: 10 },
      { wch: 10 },
      { wch: 5 },
      { wch: 10 },
      { wch: 25 },
      { wch: 5 },
      { wch: 10 },
      { wch: 20 },
      { wch: 10 },
      { wch: 10 },
      { wch: 5 },
      { wch: 10 },
      { wch: 25 }
    ]

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, `${row.点表名称}`)
    XLSX.writeFile(wb, `${row.点表名称}_点表_${new Date().getTime()}.xlsx`)

    ElMessage.success(
      `导出成功！遥测点:${ycList.length}个，遥信点:${yxList.length}个，电度点:${ydList.length}个，遥控点:${ykList.length}个`
    )
  } catch (error) {
    console.error("导出失败:", error)
    ElMessage.error("导出失败")
  } finally {
    exportLoading.value = false
  }
}

// Excel上传
const uploadExcel = (row: any) => {
  currentPointTable.value = row
  uploadFile.value = null
  uploadRef.value?.clearFiles()
  uploadDialogVisible.value = true
}

// 处理文件选择
const handleFileChange = (file: UploadFile) => {
  if (file.raw) {
    uploadFile.value = file.raw
  }
}

// 校验点号是否为有效数字
const validatePoint = (value: any): { valid: boolean; point?: number } => {
  if (value === undefined || value === "" || value === null) {
    return { valid: false }
  }
  const num = Number(value)
  if (isNaN(num) || !Number.isInteger(num) || num < 0) {
    return { valid: false }
  }
  return { valid: true, point: num }
}

// 解析Excel并上传
const doUpload = async () => {
  if (!uploadFile.value) {
    ElMessage.warning("请先选择Excel文件")
    return
  }

  uploadLoading.value = true
  const errors: string[] = []

  try {
    const data = await uploadFile.value.arrayBuffer()
    const workbook = XLSX.read(data)
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" })

    if (!jsonData || jsonData.length < 2) {
      ElMessage.error("Excel文件至少需要包含表头和数据行")
      return
    }

    const rows = jsonData.slice(1)

    const ycList: any[] = []
    const yxList: any[] = []
    const ydList: any[] = []
    const ykList: any[] = []

    const ycPointSet = new Set<number>()
    const yxPointSet = new Set<number>()
    const ydPointSet = new Set<number>()
    const ykPointSet = new Set<number>()

    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex]
      const rowNum = rowIndex + 2

      // 遥测点 (列0)
      const ycPointVal = row[0]
      if (ycPointVal !== undefined && ycPointVal !== "" && ycPointVal !== null) {
        const validation = validatePoint(ycPointVal)
        if (!validation.valid) {
          errors.push(`第${rowNum}行: 遥测点号无效，必须为非负整数，当前值: ${ycPointVal}`)
        } else if (ycPointSet.has(validation.point!)) {
          errors.push(`第${rowNum}行: 遥测点号 ${validation.point} 重复`)
        } else {
          ycPointSet.add(validation.point!)
          ycList.push({
            point: validation.point,
            name: row[1] || "",
            factor: row[2] !== "" && row[2] !== null ? Number(row[2]) : 1,
            unit: row[3] || ""
          })
        }
      }

      // 遥信点 (列5)
      const yxPointVal = row[5]
      if (yxPointVal !== undefined && yxPointVal !== "" && yxPointVal !== null) {
        const validation = validatePoint(yxPointVal)
        if (!validation.valid) {
          errors.push(`第${rowNum}行: 遥信点号无效，必须为非负整数，当前值: ${yxPointVal}`)
        } else if (yxPointSet.has(validation.point!)) {
          errors.push(`第${rowNum}行: 遥信点号 ${validation.point} 重复`)
        } else {
          yxPointSet.add(validation.point!)
          yxList.push({
            point: validation.point,
            name: row[6] || ""
          })
        }
      }

      // 电度点 (列8)
      const ydPointVal = row[8]
      if (ydPointVal !== undefined && ydPointVal !== "" && ydPointVal !== null) {
        const validation = validatePoint(ydPointVal)
        if (!validation.valid) {
          errors.push(`第${rowNum}行: 电度点号无效，必须为非负整数，当前值: ${ydPointVal}`)
        } else if (ydPointSet.has(validation.point!)) {
          errors.push(`第${rowNum}行: 电度点号 ${validation.point} 重复`)
        } else {
          ydPointSet.add(validation.point!)
          ydList.push({
            point: validation.point,
            name: row[9] || "",
            factor: row[10] !== "" && row[10] !== null ? Number(row[10]) : 1,
            unit: row[11] || ""
          })
        }
      }

      // 遥控点 (列13)
      const ykPointVal = row[13]
      if (ykPointVal !== undefined && ykPointVal !== "" && ykPointVal !== null) {
        const validation = validatePoint(ykPointVal)
        if (!validation.valid) {
          errors.push(`第${rowNum}行: 遥控点号无效，必须为非负整数，当前值: ${ykPointVal}`)
        } else if (ykPointSet.has(validation.point!)) {
          errors.push(`第${rowNum}行: 遥控点号 ${validation.point} 重复`)
        } else {
          ykPointSet.add(validation.point!)
          ykList.push({
            point: validation.point,
            name: row[14] || ""
          })
        }
      }
    }

    if (errors.length > 0) {
      ElMessageBox.alert(errors.join("\n"), "Excel数据校验失败", { confirmButtonText: "确定", type: "error" })
      return
    }

    const saveData = {
      pointTableId: currentPointTable.value?.点表号,
      ycList,
      yxList,
      ydList,
      ykList
    }

    const res = await batchSaveAllPointsApi(saveData)
    if (res.code === 0) {
      ElMessage.success(
        `上传成功！遥测点:${ycList.length}个，遥信点:${yxList.length}个，电度点:${ydList.length}个，遥控点:${ykList.length}个`
      )
      uploadDialogVisible.value = false
    } else {
      ElMessage.error(res.msg || "保存失败")
    }
  } catch (error) {
    console.error("上传失败:", error)
    ElMessage.error("上传失败，请检查Excel格式")
  } finally {
    uploadLoading.value = false
  }
}

// 下载模板
const downloadTemplate = () => {
  const templateData = [
    [
      "遥测点",
      "遥测名称",
      "遥测系数",
      "遥测单位",
      "",
      "遥信点",
      "遥信名称",
      "",
      "遥脉点",
      "遥脉名称",
      "遥脉系数",
      "遥脉单位",
      "",
      "遥控点",
      "遥控名称"
    ],
    [0, "Ua1", 0.01, "-", "", 0, "远方投退压板软压板", "", "", "", "", "", "", 0, "五防投入软压板"],
    [1, "Ub1", 0.01, "-", "", 1, "远方切换定值区软压板", "", "", "", "", "", "", 1, "双点遥信开入1"],
    [2, "Uc1", 0.01, "-", "", 2, "远方修改定值软压板", "", "", "", "", "", "", 2, "双点遥信开入2"],
    [3, "Ua2", 0.01, "-", "", 3, "CPU插件异常", "", "", "", "", "", "", 3, "双点遥信开入3"],
    [4, "Ub2", 0.01, "-", "", 4, "模拟量采集错", "", "", "", "", "", "", 4, "双点遥信开入4"],
    [5, "Uc2", 0.01, "-", "", 5, "开出异常", "", "", "", "", "", "", 5, "双点遥信开入5"]
  ]

  const ws = XLSX.utils.aoa_to_sheet(templateData)
  ws["!cols"] = [
    { wch: 10 },
    { wch: 20 },
    { wch: 10 },
    { wch: 10 },
    { wch: 5 },
    { wch: 10 },
    { wch: 25 },
    { wch: 5 },
    { wch: 10 },
    { wch: 20 },
    { wch: 10 },
    { wch: 10 },
    { wch: 5 },
    { wch: 10 },
    { wch: 25 }
  ]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "四遥点模板")
  XLSX.writeFile(wb, `四遥点模板_${new Date().getTime()}.xlsx`)
}

// 重置表单
const resetForm = () => {
  formRef.value?.clearValidate()
}

// 初始化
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

.upload-tip {
  margin-bottom: 20px;
}

.pagination-wrapper {
  margin-top: 15px;
  display: flex;
  justify-content: flex-end;
}

:deep(.el-tabs--border-card) {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  .el-tabs__content {
    padding: 15px;
  }
}

:deep(.el-upload-dragger) {
  width: 100%;
}
</style>
