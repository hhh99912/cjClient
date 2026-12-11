<template>
  <div class="app-container">
    <!-- 配置卡片 -->
    <el-card v-loading="loading" shadow="never" class="config-card">
      <template #header>
        <div class="card-header">
          <span>历史数据配置</span>
          <div>
            <el-button type="primary" :icon="RefreshRight" circle @click="fetchConfig" />
          </div>
        </div>
      </template>

      <el-form
        ref="formRef"
        :model="configForm"
        :rules="formRules"
        label-width="140px"
        label-position="right"
        class="config-form"
      >
        <el-row :gutter="24">
          <el-col :span="12">
            <el-form-item label="启用历史记录" prop="used">
              <el-switch
                v-model="configForm.used"
                active-value="1"
                inactive-value="0"
                active-color="#13ce66"
                inactive-color="#ff4949"
                @change="handleUsedChange"
              />
              <span class="switch-tip">{{ configForm.used === "1" ? "已启用" : "已禁用" }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="保存时间" prop="duration">
              <el-input-number
                v-model="configForm.duration"
                :min="1"
                :max="3650"
                controls-position="right"
                placeholder="请输入天数"
                style="width: 160px"
              />
              <span class="unit-tip">天</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="24">
          <el-col :span="24">
            <el-form-item label="存储路径" prop="path">
              <el-input v-model="configForm.path" placeholder="请输入历史数据存储路径" clearable />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="24">
          <el-col :span="12">
            <el-form-item label="上次记录时间">
              <el-input :model-value="lastRecordTimeDisplay" disabled placeholder="暂无记录" style="width: 220px" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item>
          <el-button type="primary" :loading="saveLoading" @click="handleUpdate">保存配置</el-button>
          <el-button @click="resetForm">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 配置说明 -->
    <el-card shadow="never" class="info-card">
      <template #header>
        <div class="card-header">
          <span>配置说明</span>
        </div>
      </template>
      <div class="info-content">
        <el-alert title="启用历史记录后，系统将定时保存历史数据。" type="info" :closable="false" show-icon />
        <el-alert
          title="保存时间单位为天，超出保存期限的历史数据将被自动清理。"
          type="warning"
          :closable="false"
          show-icon
          style="margin-top: 10px"
        />
        <el-alert
          title="存储路径请确保有足够的磁盘空间和写入权限。"
          type="success"
          :closable="false"
          show-icon
          style="margin-top: 10px"
        />
      </div>
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, computed, onMounted } from "vue"

defineOptions({
  name: "hisDataCfg"
})
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus"
import { RefreshRight } from "@element-plus/icons-vue"
import { getHisCfg, updateHisCfg } from "@/api/pskxDB"

// 加载状态
const loading = ref(false)
const saveLoading = ref(false)
const formRef = ref<FormInstance>()

// 配置表单
const configForm = reactive({
  used: "0", // 0-禁用, 1-启用
  duration: 30,
  path: ""
})

// 只读参数
const lastRecordTime = ref(0)

// 显示上次记录时间
const lastRecordTimeDisplay = computed(() => {
  if (lastRecordTime.value === 0) return "暂无记录"
  const date = new Date(lastRecordTime.value * 1000)
  return date.toLocaleString("zh-CN", { hour12: false })
})

// 表单验证规则
const formRules = {
  duration: [
    { required: true, message: "请输入保存时间", trigger: "blur" },
    { type: "number", min: 1, max: 3650, message: "保存时间应在1~3650天之间", trigger: "blur" }
  ],
  path: [{ required: true, message: "请输入存储路径", trigger: "blur" }]
}

// 获取配置
const fetchConfig = async () => {
  loading.value = true
  try {
    const res = await getHisCfg()
    if (res.code === 0) {
      const data = res.data
      configForm.used = String(data.used ?? 0)
      configForm.duration = data.duration ?? 30
      configForm.path = data.path ?? ""
      lastRecordTime.value = data.lastRecordTime ?? 0
    } else {
      ElMessage.error(res.msg || "获取配置失败")
    }
  } catch (error) {
    console.error("获取配置失败:", error)
    ElMessage.error("获取配置失败，请检查网络")
  } finally {
    loading.value = false
  }
}

// 更新配置
const handleUpdate = async () => {
  await formRef.value?.validate()

  await ElMessageBox.confirm("确定要更新历史数据配置吗？", "确认更新", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    lockScroll: false
  })

  saveLoading.value = true
  try {
    const params = {
      used: parseInt(configForm.used),
      duration: configForm.duration,
      path: configForm.path
    }
    const res = await updateHisCfg(params)
    if (res.code === 0) {
      ElMessage.success("配置更新成功")
      await fetchConfig()
    } else {
      ElMessage.error(res.msg || "更新失败")
    }
  } catch (error: any) {
    if (error !== "cancel") {
      console.error("更新配置失败:", error)
      ElMessage.error("更新配置失败")
    }
  } finally {
    saveLoading.value = false
  }
}

// 重置表单
const resetForm = () => {
  fetchConfig()
  formRef.value?.clearValidate()
}

// 启用状态变化提示
const handleUsedChange = (val: string) => {
  const status = val === "1" ? "启用" : "禁用"
  ElMessage.info(`历史记录已${status}`)
}

// 初始化
onMounted(() => {
  fetchConfig()
})
</script>

<style lang="scss" scoped>
.app-container {
  padding: 12px;
  width: 100%;
  max-width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
}

.config-card {
  margin-bottom: 12px;
  width: 100%;

  :deep(.el-card__header) {
    padding: 12px 16px;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
    font-size: 15px;
  }
}

.config-form {
  width: 100%;

  .el-row {
    margin-bottom: 4px;
    width: 100%;
  }

  .switch-tip {
    margin-left: 12px;
    font-size: 14px;
    color: #909399;
  }

  .unit-tip {
    margin-left: 8px;
    font-size: 14px;
    color: #909399;
  }

  :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  :deep(.el-input) {
    width: 100%;
  }

  :deep(.el-input-number) {
    width: 160px;
  }
}

.info-card {
  width: 100%;

  .card-header {
    font-weight: 600;
    font-size: 16px;
  }

  .info-content {
    :deep(.el-alert) {
      border-radius: 4px;
    }
  }
}
</style>
