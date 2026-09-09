<!-- src/components/OpenWindowButton/index.vue -->
<script lang="ts" setup>
import { ref, onMounted, onUnmounted, computed } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import { Monitor, Plus } from "@element-plus/icons-vue"

const popupCount = ref(0)
const maxPopups = ref(3)
const isElectron = ref(false)
const ipcRenderer = ref<any>(null)

// 安全获取 ipcRenderer
const getIpcRenderer = () => {
  if (ipcRenderer.value) return ipcRenderer.value

  try {
    // 方式1: 通过 window.require (Electron 渲染进程)
    if (window.require) {
      const { ipcRenderer: ipc } = window.require("electron")
      ipcRenderer.value = ipc
      return ipc
    }
    // 方式2: 直接 require (某些配置下)
    if (typeof require !== "undefined") {
      const { ipcRenderer: ipc } = require("electron")
      ipcRenderer.value = ipc
      return ipc
    }
    // 方式3: 通过 window.electron (预加载脚本暴露)
    if (window.electron && window.electron.ipcRenderer) {
      ipcRenderer.value = window.electron.ipcRenderer
      return ipcRenderer.value
    }
    return null
  } catch (error) {
    console.warn("获取 ipcRenderer 失败:", error)
    return null
  }
}

// 检查是否在 Electron 环境中
const checkElectron = () => {
  try {
    const ipc = getIpcRenderer()
    isElectron.value = !!ipc
    return isElectron.value
  } catch {
    isElectron.value = false
    return false
  }
}

// 打开新窗口
const openPopup = async () => {
  if (!checkElectron()) {
    ElMessage.warning("当前不在 Electron 环境中，无法打开新窗口")
    return
  }

  if (popupCount.value >= maxPopups.value) {
    ElMessage.warning(`最多只能打开 ${maxPopups.value} 个窗口`)
    return
  }

  try {
    const ipc = getIpcRenderer()
    if (!ipc) {
      ElMessage.error("IPC 通信不可用")
      return
    }

    // 构建窗口数据
    const windowData = {
      route: "/login",
      title: `登录窗口 ${popupCount.value + 1}`,
      width: 420,
      height: 380,
      // 添加额外标识，便于调试
      timestamp: Date.now(),
      id: `popup_${Date.now()}`
    }

    console.log("📤 发送打开窗口请求:", windowData)

    // 发送 IPC 消息
    ipc.send("open-popup", windowData)

    // 乐观更新：假设窗口会成功打开
    // 实际数量会在 popup-closed 事件中更新
    popupCount.value = Math.min(popupCount.value + 1, maxPopups.value)
  } catch (error) {
    console.error("❌ 打开窗口失败:", error)
    ElMessage.error("打开窗口失败，请查看控制台日志")
  }
}

// 关闭所有窗口
const closeAllPopups = () => {
  if (popupCount.value === 0) {
    ElMessage.info("没有窗口需要关闭")
    return
  }

  ElMessageBox.confirm(`确定要关闭所有 ${popupCount.value} 个窗口吗？`, "提示", {
    confirmButtonText: "确定关闭",
    cancelButtonText: "取消",
    type: "warning"
  })
    .then(() => {
      try {
        const ipc = getIpcRenderer()
        if (!ipc) {
          ElMessage.error("IPC 通信不可用")
          return
        }
        ipc.send("close-all-popups")
        ElMessage.success("已发送关闭所有窗口指令")
        // 乐观更新
        popupCount.value = 0
      } catch (error) {
        console.error("❌ 关闭失败:", error)
        ElMessage.error("关闭失败")
      }
    })
    .catch(() => {
      // 用户取消
    })
}

// 更新窗口数量
const updatePopupCount = async () => {
  try {
    const ipc = getIpcRenderer()
    if (!ipc) return

    const count = await ipc.invoke("get-popup-count").catch(() => 0)
    popupCount.value = typeof count === "number" ? count : 0

    const max = await ipc.invoke("get-max-popups").catch(() => 3)
    maxPopups.value = typeof max === "number" ? max : 3
  } catch (error) {
    // 静默失败，不影响用户体验
    console.warn("更新窗口数量失败:", error)
  }
}

// 检查是否可用的工具函数
const isElectronAvailable = computed(() => {
  return isElectron.value && !!ipcRenderer.value
})

// 生命周期
onMounted(() => {
  // 初始化 Electron 环境检测
  const hasElectron = checkElectron()
  console.log("🔌 Electron 环境:", hasElectron ? "✅ 可用" : "❌ 不可用")

  if (!hasElectron) {
    console.warn("⚠️ 请确保在 Electron 环境中运行")
    return
  }

  const ipc = getIpcRenderer()
  if (!ipc) return

  // 监听窗口数量限制事件
  ipc.on("popup-limit-reached", (event: any, data: any) => {
    const max = data?.max || maxPopups.value
    ElMessage.warning(`最多只能打开 ${max} 个窗口`)
  })

  // 监听窗口关闭事件
  ipc.on("popup-closed", () => {
    setTimeout(updatePopupCount, 200)
  })

  // 监听窗口打开事件
  ipc.on("popup-opened", () => {
    setTimeout(updatePopupCount, 200)
  })

  // 延迟获取初始窗口数量
  setTimeout(updatePopupCount, 500)
})

onUnmounted(() => {
  try {
    const ipc = getIpcRenderer()
    if (ipc) {
      ipc.removeAllListeners("popup-limit-reached")
      ipc.removeAllListeners("popup-closed")
      ipc.removeAllListeners("popup-opened")
    }
  } catch (error) {
    console.warn("清理事件监听失败:", error)
  }
})
</script>

<template>
  <el-dropdown trigger="click">
    <div style="cursor: pointer; padding: 0 8px">
      <el-icon :size="20" style="position: relative; display: inline-block">
        <Plus />
      </el-icon>
    </div>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item @click="openPopup" :disabled="!isElectronAvailable">
          <el-icon><Plus /></el-icon>
          打开新窗口
        </el-dropdown-item>

        <el-dropdown-item v-if="!isElectronAvailable" divided disabled style="color: #f56c6c">
          ⚠️ 非 Electron 环境
        </el-dropdown-item>

        <el-dropdown-item v-if="popupCount >= maxPopups" divided disabled style="color: #f56c6c">
          ⚠️ 已达到最大窗口数 {{ maxPopups }}
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<style scoped>
.badge {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #409eff;
  color: white;
  border-radius: 50%;
  min-width: 18px;
  height: 18px;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  line-height: 1;
  padding: 0 4px;
  box-shadow: 0 2px 4px rgba(64, 158, 255, 0.3);
}

.el-dropdown-item .el-icon {
  margin-right: 8px;
}

:deep(.el-dropdown-menu__item) {
  min-width: 180px;
}
</style>
