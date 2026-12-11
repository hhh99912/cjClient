<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-card v-loading="loading" shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="规约名称">
          <el-input v-model="searchData.protocolName" placeholder="请输入规约名称" clearable />
        </el-form-item>
        <el-form-item label="规约号">
          <el-input v-model="searchData.protocolNo" placeholder="请输入规约号" clearable />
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
          <el-button type="primary" :icon="CirclePlus" @click="showCreateDialog">新增规约</el-button>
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
          <el-table-column prop="规约号" label="规约号" width="100" align="center" />
          <el-table-column prop="规约名" label="规约名称" min-width="200" />
          <el-table-column prop="规约库文件" label="规约库文件" min-width="200" />
          <el-table-column prop="自定义参数" label="自定义参数" min-width="250" show-overflow-tooltip />
          <el-table-column label="操作" width="150" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="editProtocol(row)">编辑</el-button>
              <el-button type="danger" link size="small" @click="deleteProtocol(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- 规约编辑/新增对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @closed="resetForm"
      draggable
      :modal="true"
      class="draggable-dialog protocol-dialog"
      :lock-scroll="false"
    >
      <el-form ref="formRef" :model="currentProtocol" :rules="formRules" label-width="120px">
        <el-form-item label="规约号" prop="规约号">
          <el-input
            v-model="currentProtocol.规约号"
            :disabled="dialogTitle !== '新增规约'"
            placeholder="请输入规约号"
          />
        </el-form-item>
        <el-form-item label="规约名称" prop="规约名">
          <el-input v-model="currentProtocol.规约名" placeholder="请输入规约名称" />
        </el-form-item>
        <el-form-item label="规约库文件" prop="规约库文件">
          <el-input v-model="currentProtocol.规约库文件" placeholder="请输入规约库文件名" />
        </el-form-item>
        <el-form-item label="自定义参数" prop="自定义参数">
          <el-input v-model="currentProtocol.自定义参数" type="textarea" :rows="3" placeholder="请输入自定义参数" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveProtocol" :loading="saveLoading">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from "vue"

defineOptions({
  name: "potocol"
})
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus"
import { Search, Refresh, CirclePlus, RefreshRight } from "@element-plus/icons-vue"
import { getAllProtocolFromDB, updateProtocolApi, createProtocolApi, deleteProtocolByIdApi } from "@/api/pskxDB"

const loading = ref(false)
const saveLoading = ref(false)

// 数据存储
const tableData = ref<any[]>([])
const allData = ref<any[]>([])

// 搜索条件
const searchData = reactive({
  protocolName: "",
  protocolNo: ""
})

// 对话框控制
const dialogVisible = ref(false)
const dialogTitle = ref("新增规约")

// 当前编辑的对象
const currentProtocol = ref<any>({
  规约号: "",
  规约名: "",
  规约库文件: "",
  自定义参数: ""
})

// 表单引用
const formRef = ref<FormInstance>()

// 表单验证规则
const formRules = {
  规约号: [{ required: true, message: "请输入规约号", trigger: "blur" }],
  规约名: [{ required: true, message: "请输入规约名称", trigger: "blur" }],
  规约库文件: [{ required: true, message: "请输入规约库文件", trigger: "blur" }]
}

// 构建表格数据
const buildTableData = () => {
  let filteredData = [...allData.value]

  if (searchData.protocolName) {
    filteredData = filteredData.filter((item) => item.规约名?.includes(searchData.protocolName))
  }
  if (searchData.protocolNo) {
    filteredData = filteredData.filter((item) => String(item.规约号).includes(searchData.protocolNo))
  }

  tableData.value = filteredData
}

// 获取所有数据
const getTableData = async () => {
  loading.value = true
  try {
    const res = await getAllProtocolFromDB()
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
  searchData.protocolName = ""
  searchData.protocolNo = ""
  handleSearch()
}

// 显示新增对话框
const showCreateDialog = () => {
  dialogTitle.value = "新增规约"
  currentProtocol.value = {
    规约号: "",
    规约名: "",
    规约库文件: "",
    自定义参数: ""
  }
  dialogVisible.value = true
}

// 编辑规约
const editProtocol = (row: any) => {
  dialogTitle.value = "编辑规约"
  currentProtocol.value = { ...row }
  dialogVisible.value = true
}

// 保存规约
const saveProtocol = async () => {
  await formRef.value?.validate()
  saveLoading.value = true
  try {
    if (dialogTitle.value === "编辑规约") {
      await updateProtocolApi(currentProtocol.value)
      ElMessage.success("更新成功")
    } else {
      await createProtocolApi(currentProtocol.value)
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

// 删除规约
const deleteProtocol = (row: any) => {
  ElMessageBox.confirm(`确定要删除规约 "${row.规约名}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    lockScroll: false
  }).then(async () => {
    try {
      await deleteProtocolByIdApi(row.规约号)
      ElMessage.success("删除成功")
      await getTableData()
    } catch (error) {
      console.error("删除失败:", error)
      ElMessage.error("删除失败")
    }
  })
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

// 弹框样式
// :deep(.draggable-dialog) {
//   .el-dialog {
//     cursor: move;
//     border: 2px solid #e6a23c;
//     border-radius: 8px;
//     box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
//   }

//   .el-dialog__header {
//     cursor: move;
//     user-select: none;
//     background-color: #fdf6ec;
//     border-bottom: 1px solid #e6a23c;
//     border-radius: 6px 6px 0 0;
//     padding: 16px 20px;
//   }

//   .el-dialog__title {
//     font-weight: 600;
//     color: #303133;
//   }

//   .el-dialog__body {
//     cursor: default;
//     background-color: #ffffff;
//     border-radius: 0 0 6px 6px;
//     padding: 20px;
//   }
// }

// .protocol-dialog {
//   .el-dialog {
//     border-color: #e6a23c;
//   }

//   .el-dialog__header {
//     background-color: #fdf6ec;
//     border-bottom-color: #e6a23c;
//   }
// }

:deep(.el-input-number) {
  width: 100%;
}

:deep(.el-textarea) {
  width: 100%;
}
</style>
