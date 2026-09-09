/**
 * 主窗口
 */

import * as remote from "@electron/remote/main"
import { ipcMain, BrowserWindow, type BrowserWindowConstructorOptions } from "electron"
import { LocalLogger } from "./AppLogger"
import { AppConfig } from "./AppConfig"
import IpcDict from "../tool/ipc-dict"
import { globalShortcut } from "electron"
import WinPopup from "./WinPopup"

export default class WinMain {
  // 打印日志
  private static printf(...params: any[]) {
    LocalLogger.Index.log(...params)
  }

  /** 窗口实例 */
  private static winInst: BrowserWindow | null = null

  /** 所有弹窗实例 */
  private static popupWindows: BrowserWindow[] = []

  /** 最大弹窗数量 */
  private static maxPopups = 3

  /** 窗口配置 */
  private static winOption: BrowserWindowConstructorOptions = {
    icon: AppConfig.getAppLogo(),
    title: AppConfig.getAppTitle(),
    minWidth: 1024,
    minHeight: 768,
    show: false,
    frame: true,
    center: true,
    hasShadow: false,
    resizable: true,
    fullscreenable: true,
    autoHideMenuBar: true,
    backgroundColor: "transparent",
    webPreferences: {
      devTools: true,
      webSecurity: false,
      nodeIntegration: true,
      contextIsolation: false,
      nodeIntegrationInWorker: true,
      backgroundThrottling: false,
      spellcheck: false
    }
  }

  /** 获取窗口实例 */
  static instance() {
    return this.winInst
  }

  static sendToRenderer(channel: string, ...params: any[]) {
    this.printf("[main.win.主进程>>>渲染进程]", `<频道>`, channel)
    this.printf("[main.win.主进程>>>渲染进程]", `<参数>`, ...params)
    this.winInst?.webContents.send(channel, ...params)
  }

  /** 显示窗口 */
  static show(center?: boolean) {
    this.printf("[main.win.显示主窗口]", { center })
    this.winInst?.show()
    this.winInst?.focus()
    center && this.winInst?.center()
  }

  /** 创建窗口 */
  static create() {
    if (this.winInst) return

    this.winInst = new BrowserWindow(this.winOption)
    this.winInst.removeMenu()
    if (AppConfig.IS_DEV_MODE) {
      this.winInst.loadURL(AppConfig.getWinUrl())
    } else {
      this.winInst.loadFile(AppConfig.getWinUrl())
    }

    // 启用 remote
    remote.enable(this.winInst.webContents)

    // 快捷键：打开/关闭控制台
    globalShortcut.register("Alt+Shift+D", () => {
      if (this.winInst && !this.winInst.isDestroyed()) {
        const winCtns = this.winInst.webContents
        if (winCtns.isDevToolsOpened()) {
          winCtns.closeDevTools()
        } else {
          this.openDevtool()
        }
      }
    })

    // 窗口-准备好显示
    this.winInst.on("ready-to-show", () => {
      this.printf("[main.win.即将显示]", "<ready-to-show>")
      this.show(true)
      this.winInst?.center()
    })

    // 窗口-即将关闭
    this.winInst.on("close", () => {
      this.printf("[main.win.即将关闭]", "<close>")
    })

    // 窗口-已关闭
    this.winInst.on("closed", () => {
      this.printf("[main.win.已关闭]", "<closed>")
      this.winInst?.removeAllListeners()
      this.winInst = null
    })
  }

  /** 打开控制台 */
  static openDevtool(type?: "right" | "bottom" | "undocked") {
    if (!this.winInst) return
    const winCtns = this.winInst.webContents
    winCtns.closeDevTools()
    winCtns.openDevTools({ mode: type || "undocked", title: " " })
  }

  // ==================== 弹窗管理 ====================

  /** 获取所有存活的弹窗 */
  private static getAllPopups(): BrowserWindow[] {
    return this.popupWindows.filter((win) => {
      try {
        return win && !win.isDestroyed()
      } catch {
        return false
      }
    })
  }

  /** 清理已销毁的弹窗 */
  private static cleanupPopups() {
    this.popupWindows = this.getAllPopups()
  }

  /** 获取弹窗数量 */
  static getPopupCount(): number {
    this.cleanupPopups()
    return this.popupWindows.length
  }

  /** 获取最大弹窗数量 */
  static getMaxPopups(): number {
    return this.maxPopups
  }

  /** 创建弹窗窗口 */
  private static createPopupWindow(options: any): BrowserWindow {
    this.cleanupPopups()

    if (this.popupWindows.length >= this.maxPopups) {
      throw new Error(`最多只能打开 ${this.maxPopups} 个窗口`)
    }

    const win = WinPopup.create(options)
    this.popupWindows.push(win)

    // 窗口关闭时清理
    win.on("closed", () => {
      this.cleanupPopups()
    })

    return win
  }

  /** 关闭所有弹窗 */
  static closeAllPopups() {
    const windows = this.getAllPopups()
    windows.forEach((win) => {
      try {
        win.close()
      } catch (error) {
        console.error("关闭弹窗失败:", error)
      }
    })
    this.popupWindows = []
  }

  /** 监听通信事件 */
  static ipcListening() {
    // 设置窗口默认尺寸
    ipcMain.on(IpcDict.CODE_01001, (_, dto: any) => {
      if (!this.winInst) return
      const size = AppConfig.adaptByScreen(dto, this.winInst)
      this.winInst.setResizable(true)
      this.winInst.setMinimumSize(size.width, size.height)
      this.winInst.setSize(size.width, size.height)
      dto.center && this.winInst.center()
      typeof dto.maxable === "boolean" && this.winInst.setMaximizable(dto.maxable)
      typeof dto.resizable === "boolean" && this.winInst.setResizable(dto.resizable)
    })

    // 中转消息-代替中央事件总线
    ipcMain.on(IpcDict.CODE_02002, (_, args: any) => {
      if (!this.winInst || !args || !args.channel) return
      this.printf("[main.win.事件总线]", args)
      this.sendToRenderer(args.channel, args.data)
    })

    // ===== 弹窗相关 IPC =====

    // 打开弹窗
    ipcMain.on("open-popup", (event, options) => {
      this.printf("[main.win.打开弹窗]", options)

      try {
        // 清理已销毁的窗口
        this.cleanupPopups()

        // 检查数量限制
        if (this.popupWindows.length >= this.maxPopups) {
          event.reply("popup-limit-reached", { max: this.maxPopups })
          return
        }

        // 创建弹窗
        const win = this.createPopupWindow(options)

        // 通知渲染进程
        event.reply("popup-opened", { count: this.popupWindows.length })

        // 窗口关闭时通知
        win.on("closed", () => {
          event.reply("popup-closed", { count: this.popupWindows.length })
        })
      } catch (error: any) {
        this.printf("[main.win.打开弹窗失败]", error)
        event.reply("popup-error", { error: error.message })
      }
    })

    // 关闭所有弹窗
    ipcMain.on("close-all-popups", (event) => {
      this.printf("[main.win.关闭所有弹窗]")
      this.closeAllPopups()
      event.reply("popup-closed", { count: 0 })
    })

    // 获取弹窗数量
    ipcMain.handle("get-popup-count", () => {
      return this.getPopupCount()
    })

    // 获取最大弹窗数量
    ipcMain.handle("get-max-popups", () => {
      return this.getMaxPopups()
    })

    // 主窗口置顶
    ipcMain.on("bring-main-to-front", () => {
      if (this.winInst && !this.winInst.isDestroyed()) {
        this.winInst.show()
        this.winInst.focus()
      }
    })
  }
}
