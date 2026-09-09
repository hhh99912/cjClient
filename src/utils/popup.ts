// src/utils/popup.ts
import IpcDict from "../../script/tool/ipc-dict"

export const openPopup = (options?: { width?: number; height?: number; title?: string; route?: string }) => {
  // 检测是否在 Electron 环境
  if (window.electronAPI) {
    // 使用 Electron IPC
    const { ipcRenderer } = require("electron")
    ipcRenderer.send("open-popup", options)
  } else {
    // Web 环境降级
    const route = options?.route || "/popup"
    const width = options?.width || 900
    const height = options?.height || 650
    window.open(`${window.location.href}#${route}`, "_blank", `width=${width},height=${height}`)
  }
}

export const closeAllPopups = () => {
  if (window.electronAPI) {
    const { ipcRenderer } = require("electron")
    ipcRenderer.send("close-all-popups")
  }
}
