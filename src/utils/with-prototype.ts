import IpcDict from "@/constants/ipc-dict"

const electronRequire = typeof window !== "undefined" ? (window as any).require : undefined

const noopIpcRenderer = {
  send: () => {},
  on: () => noopIpcRenderer,
  once: () => noopIpcRenderer,
  removeListener: () => noopIpcRenderer,
  removeAllListeners: () => noopIpcRenderer,
  invoke: async () => null
}

let remoteStub: any = {}
let ipcStub: any = noopIpcRenderer

if (electronRequire) {
  try {
    remoteStub = electronRequire("@electron/remote")
  } catch {
    remoteStub = {}
  }
  try {
    ipcStub = electronRequire("electron")?.ipcRenderer ?? noopIpcRenderer
  } catch {
    ipcStub = noopIpcRenderer
  }
}

window.vRemote = remoteStub
window.vIpcRenderer = ipcStub
window.vLog = (logName: string, ...params: any[]) => {
  if (electronRequire) {
    window.vIpcRenderer.send(IpcDict.CODE_02001, logName, ...params)
  } else {
    console.log(`[${logName}]`, ...params)
  }
}
