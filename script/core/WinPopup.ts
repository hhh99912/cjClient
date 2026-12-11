// electron/window/WinPopup.ts
import { BrowserWindow, globalShortcut } from "electron"
import { AppConfig } from "./AppConfig"
import WinMain from "./WinMain"

export default class WinPopup {
  private static popupInstances: Set<BrowserWindow> = new Set()
  private static counter = 0
  private static shortcutRegistered = false
  private static MAX_POPUPS = 3

  static create(options?: { width?: number; height?: number; title?: string; route?: string }) {
    const mainWin = WinMain.instance()
    if (!mainWin) {
      console.warn("[弹框] 主窗口不存在")
      return null
    }

    if (this.popupInstances.size >= this.MAX_POPUPS) {
      console.warn(`[弹框] 已达到最大弹框数量 ${this.MAX_POPUPS}`)
      mainWin.webContents.send("popup-limit-reached", { max: this.MAX_POPUPS })
      return null
    }

    const width = options?.width || 1000
    const height = options?.height || 700
    const title = options?.title || `观测面板 ${this.popupInstances.size + 1}`
    const route = options?.route || "/popup"

    // 计算偏移位置
    const offset = this.popupInstances.size * 30
    const mainBounds = mainWin.getBounds()
    const x = Math.min(mainBounds.x + 100 + offset, mainBounds.x + mainBounds.width - width - 50)
    const y = Math.min(mainBounds.y + 80 + offset, mainBounds.y + mainBounds.height - height - 50)

    // ===== 关键修改：不设置 parent，让窗口完全独立 =====
    const popup = new BrowserWindow({
      width,
      height,
      x,
      y,
      // 不设置 parent，让窗口独立
      modal: false,
      show: false,
      title,
      icon: AppConfig.getAppLogo(),
      resizable: true,
      autoHideMenuBar: true,
      backgroundColor: "#f0f2f5",
      // 使用独立窗口模式
      frame: true,
      webPreferences: {
        devTools: true,
        webSecurity: false,
        nodeIntegration: true,
        contextIsolation: false,
        nodeIntegrationInWorker: true,
        backgroundThrottling: false,
        spellcheck: false
      }
    })

    popup.removeMenu()

    // ===== 加载 Vue 应用 =====
    const mainUrl = AppConfig.getWinUrl()
    if (AppConfig.IS_DEV_MODE) {
      const baseUrl = mainUrl.endsWith("/") ? mainUrl.slice(0, -1) : mainUrl
      popup.loadURL(`${baseUrl}#${route}`).catch((error) => {
        console.error("[弹框] loadURL 失败:", error)
      })
    } else {
      popup.loadFile(mainUrl, { hash: route }).catch((error) => {
        console.error("[弹框] loadFile 失败:", error)
      })
    }

    // ===== 监听窗口事件 =====
    popup.webContents.on("did-start-loading", () => {
      console.log("[弹框] 开始加载")
    })

    popup.webContents.on("did-finish-load", () => {
      console.log("[弹框] 加载完成")
    })

    popup.webContents.on("did-fail-load", (event, errorCode, errorDescription, validatedURL) => {
      console.error("[弹框] 加载失败:", {
        errorCode,
        errorDescription,
        validatedURL
      })
    })

    popup.webContents.on("console-message", (_event, _level, message, _line, _sourceId) => {
      console.log("[弹框控制台]", message)
    })

    // ===== 显示窗口 =====
    popup.once("ready-to-show", () => {
      console.log("[弹框] ready-to-show 触发")
      popup.show()
      popup.focus()
    })

    // 强制显示（备用）
    setTimeout(() => {
      if (!popup.isDestroyed() && !popup.isVisible()) {
        console.log("[弹框] 强制显示窗口")
        popup.show()
        popup.focus()
      }
    }, 3000)

    // ===== 窗口关闭时清理 =====
    popup.on("closed", () => {
      this.popupInstances.delete(popup)
      console.log(`[弹框] 已关闭，剩余 ${this.popupInstances.size} 个`)

      if (this.popupInstances.size === 0 && this.shortcutRegistered) {
        globalShortcut.unregister("Alt+Shift+D")
        this.shortcutRegistered = false
        console.log("[弹框] Alt+Shift+D 快捷键已注销")
      }
    })

    // ===== 注册快捷键 =====
    if (!this.shortcutRegistered) {
      globalShortcut.register("Alt+Shift+D", () => {
        const focusedWindow = BrowserWindow.getFocusedWindow()
        if (focusedWindow) {
          const contents = focusedWindow.webContents
          if (contents.isDevToolsOpened()) {
            contents.closeDevTools()
          } else {
            contents.openDevTools({ mode: "undocked" })
          }
        }
      })
      this.shortcutRegistered = true
      console.log("[弹框] Alt+Shift+D 快捷键已注册")
    }

    this.popupInstances.add(popup)
    console.log(`[弹框] 创建成功，当前共 ${this.popupInstances.size} 个`)
    return popup
  }

  static getPopupCount(): number {
    return this.popupInstances.size
  }

  static getMaxPopups(): number {
    return this.MAX_POPUPS
  }

  static closeAll() {
    if (this.shortcutRegistered) {
      globalShortcut.unregister("Alt+Shift+D")
      this.shortcutRegistered = false
    }
    for (const win of this.popupInstances) {
      if (!win.isDestroyed()) win.close()
    }
    this.popupInstances.clear()
  }
}
