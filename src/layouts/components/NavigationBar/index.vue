<script lang="ts" setup>
import { useRouter } from "vue-router"
import { storeToRefs } from "pinia"
import { useAppStore } from "@/store/modules/app"
import { useSettingsStore } from "@/store/modules/settings"
import { useUserStore } from "@/store/modules/user"
import { UserFilled } from "@element-plus/icons-vue"
import { ref, onMounted, onUnmounted, computed } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import Hamburger from "../Hamburger/index.vue"
import Breadcrumb from "../Breadcrumb/index.vue"
import Sidebar from "../Sidebar/index.vue"
import Notify from "@/components/Notify/index.vue"
import ThemeSwitch from "@/components/ThemeSwitch/index.vue"
import OpenWindowButton from "@/components/OpenWindowButton/index.vue"
import Screenfull from "@/components/Screenfull/index.vue"
import SearchMenu from "@/components/SearchMenu/index.vue"
import { useDevice } from "@/hooks/useDevice"
import { useLayoutMode } from "@/hooks/useLayoutMode"
import { pingKNC, restartKNS } from "@/api/systemAPI"
import { getServerIp, isTestMode } from "@/api/config"
import { resetPvMockStore } from "@/mock/pvMockStore"

const { isMobile } = useDevice()
const { isTop } = useLayoutMode()
const router = useRouter()
const appStore = useAppStore()
const userStore = useUserStore()
const settingsStore = useSettingsStore()
const { showNotify, showThemeSwitch, showScreenfull, showSearchMenu } = storeToRefs(settingsStore)

// 运行状态
const isConnected = ref(false)
let pingTimer: number | null = null
const testMode = computed(() => isTestMode())

// 获取当前服务器IP或测试模式标识
const currentServerIp = computed(() => {
  return testMode.value ? "本地光伏仿真" : getServerIp()
})

/** 切换侧边栏 */
const toggleSidebar = () => {
  appStore.toggleSidebar(false)
}

/** 登出 */
const logout = () => {
  userStore.logout()
  router.push("/login")
}

/** 重启软件 */
const handleRestart = () => {
  ElMessageBox.confirm("确定要重启软件吗？这将强制终止当前运行的服务进程。", "重启确认", {
    confirmButtonText: "确定重启",
    cancelButtonText: "取消",
    type: "warning"
  })
    .then(async () => {
      const loading = ElMessage({
        message: "正在重启 KNS 服务...",
        type: "info",
        duration: 0
      })

      try {
        const res = await restartKNS()
        loading.close()

        if (res.code === 0) {
          ElMessage.success("软件重启成功")
        } else {
          ElMessage.error(res.msg || "KNS 服务重启失败")
        }
      } catch {
        loading.close()
        ElMessage.warning("软件重启中")
      }
    })
    .catch(() => {
      // 用户取消操作
    })
}

/** 重置测试模式仿真数据 */
const handleResetMockData = () => {
  ElMessageBox.confirm("确定将测试模式的本地光伏仿真配置和实时测点恢复为初始默认数据吗？", "重置测试数据", {
    confirmButtonText: "确定重置",
    cancelButtonText: "取消",
    type: "warning"
  })
    .then(() => {
      resetPvMockStore()
      ElMessage.success("测试数据已重置，正在刷新页面...")
      setTimeout(() => {
        window.location.reload()
      }, 400)
    })
    .catch(() => {
      // 用户取消操作
    })
}

/** 检测心跳 */
const checkHeartbeat = async () => {
  try {
    const res = await pingKNC()
    isConnected.value = res.code === 0
  } catch {
    isConnected.value = false
  }
}

// 启动定时检测
onMounted(() => {
  checkHeartbeat()
  pingTimer = window.setInterval(checkHeartbeat, 1000)
})

// 清除定时器
onUnmounted(() => {
  if (pingTimer) {
    clearInterval(pingTimer)
    pingTimer = null
  }
})
</script>

<template>
  <div class="navigation-bar">
    <Hamburger
      v-if="!isTop || isMobile"
      :is-active="appStore.sidebar.opened"
      class="hamburger"
      @toggle-click="toggleSidebar"
    />
    <Breadcrumb v-if="!isTop || isMobile" class="breadcrumb" />
    <Sidebar v-if="isTop && !isMobile" class="sidebar" />
    <div class="right-menu">
      <!-- 运行状态指示器 -->
      <div class="right-menu-item status-indicator">
        <el-tooltip
          :content="testMode ? '测试模式：本地光伏仿真数据(不访问后端)' : isConnected ? '系统运行正常' : '系统连接异常'"
          placement="bottom"
        >
          <div class="status-wrapper">
            <span class="status-dot" :class="{ connected: isConnected, disconnected: !isConnected }" />
            <span class="status-text">{{ isConnected ? "正常" : "异常" }}</span>
            <el-tag v-if="testMode" size="small" type="success" effect="dark">测试模式</el-tag>
            <span class="status-ip">{{ currentServerIp }}</span>
          </div>
        </el-tooltip>
      </div>

      <OpenWindowButton class="right-menu-item" />
      <SearchMenu v-if="showSearchMenu" class="right-menu-item" />
      <Screenfull v-if="showScreenfull" class="right-menu-item" />
      <ThemeSwitch v-if="showThemeSwitch" class="right-menu-item" />
      <Notify v-if="showNotify" class="right-menu-item" />
      <el-dropdown class="right-menu-item">
        <div class="right-menu-avatar">
          <el-avatar :icon="UserFilled" :size="30" />
          <span>{{ userStore.username }}</span>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-if="testMode" @click="handleResetMockData">
              <span style="display: block">重置测试数据</span>
            </el-dropdown-item>
            <el-dropdown-item @click="handleRestart">
              <span style="display: block">重启软件</span>
            </el-dropdown-item>
            <el-dropdown-item divided @click="logout">
              <span style="display: block">退出登录</span>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.navigation-bar {
  height: var(--v3-navigationbar-height);
  overflow: hidden;
  color: var(--v3-navigationbar-text-color);
  display: flex;
  justify-content: space-between;
  .hamburger {
    display: flex;
    align-items: center;
    height: 100%;
    padding: 0 15px;
    cursor: pointer;
  }
  .breadcrumb {
    flex: 1;
    @media screen and (max-width: 576px) {
      display: none;
    }
  }
  .sidebar {
    flex: 1;
    min-width: 0px;
    :deep(.el-menu) {
      background-color: transparent;
    }
    :deep(.el-sub-menu) {
      &.is-active {
        .el-sub-menu__title {
          color: var(--el-color-primary) !important;
        }
      }
    }
  }
  .right-menu {
    margin-right: 10px;
    height: 100%;
    display: flex;
    align-items: center;
    .right-menu-item {
      padding: 0 10px;
      cursor: pointer;
      .right-menu-avatar {
        display: flex;
        align-items: center;
        .el-avatar {
          margin-right: 10px;
        }
        span {
          font-size: 16px;
        }
      }
    }
  }
}

// 状态指示器样式
.status-indicator {
  padding: 0 10px;

  .status-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;

    .status-dot {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      transition: all 0.3s ease;

      &.connected {
        background-color: #67c23a;
        box-shadow: 0 0 6px rgba(103, 194, 58, 0.6);
        animation: pulse-green 2s ease-in-out infinite;
      }

      &.disconnected {
        background-color: #f56c6c;
        box-shadow: 0 0 6px rgba(245, 108, 108, 0.6);
        animation: pulse-red 1s ease-in-out infinite;
      }
    }

    .status-text {
      font-size: 14px;
      color: var(--v3-navigationbar-text-color);
      user-select: none;
    }

    .status-ip {
      font-size: 14px;
      color: var(--v3-navigationbar-text-color);
      opacity: 0.9;
      font-weight: 500;
      user-select: none;
      font-family: monospace;
      padding-left: 8px;
      border-left: 3px solid var(--v3-navigationbar-text-color);
      border-left-color: rgba(255, 255, 255, 0.2);
    }
  }
}

@keyframes pulse-green {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.1);
  }
}

@keyframes pulse-red {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(0.9);
  }
}

// 响应式：小屏幕隐藏IP地址
@media screen and (max-width: 768px) {
  .status-indicator {
    .status-wrapper {
      .status-ip {
        display: none;
      }
    }
  }
}
</style>
