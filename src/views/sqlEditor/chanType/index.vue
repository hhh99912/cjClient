<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-card v-loading="loading" shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="类型名称">
          <el-input v-model="searchData.typeName" placeholder="请输入类型名称" clearable />
        </el-form-item>
        <el-form-item label="类型号">
          <el-input v-model="searchData.typeNo" placeholder="请输入类型号" clearable />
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
          <el-button type="primary" :icon="CirclePlus" @click="showCreateDialog">新增通道类型</el-button>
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
          <el-table-column prop="通道类型号" label="类型号" width="100" align="center" />
          <el-table-column prop="通道类型名" label="类型名称" min-width="200" />
          <el-table-column prop="通道类型库文件" label="库文件" min-width="250" />
          <el-table-column label="操作" width="150" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="editType(row)">编辑</el-button>
              <el-button type="danger" link size="small" @click="deleteType(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- 通道类型编辑/新增对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @closed="resetForm"
      draggable
      :modal="true"
      class="draggable-dialog chantype-dialog"
      :lock-scroll="false"
    >
      <el-form ref="formRef" :model="currentType" :rules="formRules" label-width="120px">
        <el-form-item label="类型号" prop="通道类型号">
          <el-input
            v-model="currentType.通道类型号"
            :disabled="dialogTitle !== '新增通道类型'"
            placeholder="请输入类型号"
          />
        </el-form-item>
        <el-form-item label="类型名称" prop="通道类型名">
          <el-input v-model="currentType.通道类型名" placeholder="请输入类型名称" />
        </el-form-item>
        <el-form-item label="库文件" prop="通道类型库文件">
          <el-input v-model="currentType.通道类型库文件" placeholder="请输入库文件名" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveType" :loading="saveLoading">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from "vue"

defineOptions({
  name: "chanType"
})
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus"
import { Search, Refresh, CirclePlus, RefreshRight } from "@element-plus/icons-vue"
import { getAllChanTypeFromDB, updateChanTypeApi, createChanTypeApi, deleteChanTypeByIdApi } from "@/api/pskxDB"

const loading = ref(false)
const saveLoading = ref(false)

// 数据存储
const tableData = ref<any[]>([])
const allData = ref<any[]>([])

// 搜索条件
const searchData = reactive({
  typeName: "",
  typeNo: ""
})

// 对话框控制
const dialogVisible = ref(false)
const dialogTitle = ref("新增通道类型")

// 当前编辑的对象
const currentType = ref<any>({
  通道类型号: "",
  通道类型名: "",
  通道类型库文件: ""
})

// 表单引用
const formRef = ref<FormInstance>()

// 表单验证规则
const formRules = {
  通道类型号: [{ required: true, message: "请输入类型号", trigger: "blur" }],
  通道类型名: [{ required: true, message: "请输入类型名称", trigger: "blur" }],
  通道类型库文件: [{ required: true, message: "请输入库文件", trigger: "blur" }]
}

// 构建表格数据
const buildTableData = () => {
  let filteredData = [...allData.value]

  if (searchData.typeName) {
    filteredData = filteredData.filter((item) => item.通道类型名?.includes(searchData.typeName))
  }
  if (searchData.typeNo) {
    filteredData = filteredData.filter((item) => String(item.通道类型号).includes(searchData.typeNo))
  }

  tableData.value = filteredData
}

// 获取所有数据
const getTableData = async () => {
  loading.value = true
  try {
    const res = await getAllChanTypeFromDB()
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
  searchData.typeName = ""
  searchData.typeNo = ""
  handleSearch()
}

// 显示新增对话框
const showCreateDialog = () => {
  dialogTitle.value = "新增通道类型"
  currentType.value = {
    通道类型号: "",
    通道类型名: "",
    通道类型库文件: ""
  }
  dialogVisible.value = true
}

// 编辑通道类型
const editType = (row: any) => {
  dialogTitle.value = "编辑通道类型"
  currentType.value = { ...row }
  dialogVisible.value = true
}

// 保存通道类型
const saveType = async () => {
  await formRef.value?.validate()
  saveLoading.value = true
  try {
    if (dialogTitle.value === "编辑通道类型") {
      await updateChanTypeApi(currentType.value)
      ElMessage.success("更新成功")
    } else {
      await createChanTypeApi(currentType.value)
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

// 删除通道类型
const deleteType = (row: any) => {
  // 检查是否有关联的通道使用此类型
  // 这个检查可以在后端做，前端也可以提示
  ElMessageBox.confirm(`确定要删除通道类型 "${row.通道类型名}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    lockScroll: false
  }).then(async () => {
    try {
      await deleteChanTypeByIdApi(row.通道类型号)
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
//     border: 2px solid #67c23a;
//     border-radius: 8px;
//     box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
//   }

//   .el-dialog__header {
//     cursor: move;
//     user-select: none;
//     background-color: #f0f9ff;
//     border-bottom: 1px solid #67c23a;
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

// .chantype-dialog {
//   .el-dialog {
//     border-color: #67c23a;
//   }

//   .el-dialog__header {
//     background-color: #f0f9ff;
//     border-bottom-color: #67c23a;
//   }
// }

:deep(.el-input-number) {
  width: 100%;
}
</style>
