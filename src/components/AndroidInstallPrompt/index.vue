<script lang="ts" setup>
import { ref } from "vue"
import { usePWAInstall } from "@/composables/usePWAInstall"
import { ElMessage } from "element-plus"

const { isInstallable, isInstalled, isAndroid, install } = usePWAInstall()
const showGuideModal = ref(false)

const handleInstallClick = async () => {
  if (isInstallable.value) {
    const success = await install()
    if (success) {
      ElMessage.success("已成功安装至安卓设备")
    }
  } else {
    showGuideModal.value = true
  }
}
</script>

<template>
  <div v-if="!isInstalled" class="android-install-wrapper">
    <button
      type="button"
      class="android-btn"
      title="安装安卓发布版 / PWA"
      @click="handleInstallClick"
    >
      <svg class="android-icon" viewBox="0 0 24 24" fill="currentColor">
        <path d="M6 18c0 .55.45 1 1 1h1v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h2v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h1c.55 0 1-.45 1-1V8H6v10zM3.5 8C2.67 8 2 8.67 2 9.5v6c0 .83.67 1.5 1.5 1.5S5 16.33 5 15.5v-6C5 8.67 4.33 8 3.5 8zm17 0c-.83 0-1.5.67-1.5 1.5v6c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-6c0-.83-.67-1.5-1.5-1.5zm-4.97-4.84l1.3-1.3c.2-.2.2-.51 0-.71-.2-.2-.51-.2-.71 0l-1.48 1.48C13.56 2.23 12.33 2 11 2s-2.56.23-3.64.63L5.88 1.15c-.2-.2-.51-.2-.71 0-.2.2-.2.51 0 .71l1.3 1.3C4.54 4.3 3.32 6.01 3.08 8h15.84c-.24-1.99-1.46-3.7-3.39-4.84zM9 6c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm4 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z" />
      </svg>
      <span class="btn-text">{{ isInstallable ? '安装安卓应用' : '安卓发布版' }}</span>
    </button>

    <!-- Android Installation / APK Guide Dialog -->
    <el-dialog
      v-model="showGuideModal"
      title="安卓发布版本兼容指南"
      width="480px"
      append-to-body
      class="android-dialog"
    >
      <div class="guide-body">
        <div class="guide-header-icon">
          <div class="android-badge">
            <svg class="badge-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 18c0 .55.45 1 1 1h1v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h2v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h1c.55 0 1-.45 1-1V8H6v10zM3.5 8C2.67 8 2 8.67 2 9.5v6c0 .83.67 1.5 1.5 1.5S5 16.33 5 15.5v-6C5 8.67 4.33 8 3.5 8zm17 0c-.83 0-1.5.67-1.5 1.5v6c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-6c0-.83-.67-1.5-1.5-1.5zm-4.97-4.84l1.3-1.3c.2-.2.2-.51 0-.71-.2-.2-.51-.2-.71 0l-1.48 1.48C13.56 2.23 12.33 2 11 2s-2.56.23-3.64.63L5.88 1.15c-.2-.2-.51-.2-.71 0-.2.2-.2.51 0 .71l1.3 1.3C4.54 4.3 3.32 6.01 3.08 8h15.84c-.24-1.99-1.46-3.7-3.39-4.84zM9 6c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm4 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z" />
            </svg>
          </div>
          <div>
            <h3 class="guide-title">支持两种安卓发布与运行模式</h3>
            <p class="guide-desc">本系统已完整配置 Android 原生打包工程与 PWA 独立应用标准。</p>
          </div>
        </div>

        <div class="method-card">
          <div class="method-tag">方式一：安卓浏览器一键安装 (PWA / WebAPK)</div>
          <p class="method-detail">
            在安卓手机/平板的 Chrome、Edge、华为浏览器中打开本站：
          </p>
          <ol class="step-list">
            <li>点击浏览器右上角 <strong>「⋮」菜单</strong></li>
            <li>选择 <strong>「安装应用」</strong> 或 <strong>「添加到主屏幕」</strong></li>
            <li>系统将自动生成独立的安卓全屏应用，支持离线缓存与全屏监控</li>
          </ol>
        </div>

        <div class="method-card">
          <div class="method-tag">方式二：打包原生 APK (Capacitor 原生方案)</div>
          <p class="method-detail">
            项目已集成 <code>@capacitor/android</code> 配置，在终端执行以下命令即可生成原生 Android Studio 工程与编译 APK：
          </p>
          <div class="code-box">
            <code>npm run build && npx cap sync android && npx cap open android</code>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="showGuideModal = false">知道了</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.android-install-wrapper {
  display: inline-flex;
  align-items: center;
}

.android-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 240, 255, 0.1);
  border: 1px solid rgba(0, 240, 255, 0.35);
  color: #38bdf8;
  padding: 5px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover {
    background: rgba(0, 240, 255, 0.22);
    border-color: #00f0ff;
    color: #00f0ff;
    box-shadow: 0 0 12px rgba(0, 240, 255, 0.35);
    transform: translateY(-1px);
  }

  .android-icon {
    width: 15px;
    height: 15px;
  }

  .btn-text {
    white-space: nowrap;
  }
}

.guide-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #334155;

  .guide-header-icon {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid #e2e8f0;

    .android-badge {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: #e0f2fe;
      display: flex;
      align-items: center;
      justify-content: center;

      .badge-icon {
        width: 26px;
        height: 26px;
        color: #0284c7;
      }
    }

    .guide-title {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 2px 0;
    }

    .guide-desc {
      font-size: 12px;
      color: #64748b;
      margin: 0;
    }
  }

  .method-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px 14px;

    .method-tag {
      font-size: 13px;
      font-weight: 700;
      color: #0369a1;
      margin-bottom: 6px;
    }

    .method-detail {
      font-size: 12px;
      color: #475569;
      margin: 0 0 6px 0;
    }

    .step-list {
      margin: 0;
      padding-left: 18px;
      font-size: 12px;
      color: #475569;
      line-height: 1.6;
    }

    .code-box {
      background: #0f172a;
      border-radius: 6px;
      padding: 8px 10px;
      overflow-x: auto;

      code {
        color: #38bdf8;
        font-family: "JetBrains Mono", monospace;
        font-size: 11px;
      }
    }
  }
}

:deep(.android-dialog) {
  border-radius: 12px;
  overflow: hidden;

  .el-dialog__header {
    margin-right: 0;
    padding-bottom: 12px;
  }
}
</style>
