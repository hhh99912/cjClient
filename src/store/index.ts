import { createPinia } from "pinia"

export { useScadaStore } from "./scadaStore"
export { useDataStore } from "./dataStore"
// export { useAlarmStore } from './alarmStore' // 后续实现
// export { useCanvasStore } from './canvasStore' // 后续实现
// export { useHistoryStore } from './historyStore' // 后续实现
// export { useUIStore } from './uiStore' // 后续实现
export const pinia = createPinia()
