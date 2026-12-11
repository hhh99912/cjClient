/**
 * Electron 预加载脚本 (针对 Electron 14 兼容)
 */
import { contextBridge, ipcRenderer } from "electron"

const electronAPI = {
  ipcRenderer: {
    send: (channel: string, ...args: any[]) => ipcRenderer.send(channel, ...args),
    on: (channel: string, listener: (...args: any[]) => void) => {
      const subscription = (_event: any, ...args: any[]) => listener(...args)
      ipcRenderer.on(channel, subscription)
      return () => ipcRenderer.removeListener(channel, subscription)
    },
    once: (channel: string, listener: (...args: any[]) => void) => {
      ipcRenderer.once(channel, (_event: any, ...args: any[]) => listener(...args))
    },
    invoke: (channel: string, ...args: any[]) => ipcRenderer.invoke(channel, ...args),
    removeAllListeners: (channel: string) => ipcRenderer.removeAllListeners(channel)
  },
  platform: process.platform,
  arch: process.arch
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld("electronAPI", electronAPI)
    contextBridge.exposeInMainWorld("electron", electronAPI)
  } catch (error) {
    console.error("ContextBridge expose failed:", error)
  }
} else {
  ;(window as any).electronAPI = electronAPI
  ;(window as any).electron = electronAPI
}
