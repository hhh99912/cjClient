import { defineStore } from "pinia"
import { ref, computed } from "vue"
import { useDataManager } from "@/services/DataManager"
import type { DataPoint } from "@/types/scada"

/**
 * 数据 Store
 *
 * 将 DataManager 包装成 Vue 响应式
 * 组件可以直接使用这个 store 来获取实时数据
 */

export const useDataStore = defineStore("data", () => {
  // // 数据管理器实例
  const dataManager = useDataManager()

  // 响应式状态
  const isConnected = ref(false) // 是否连接
  const lastUpdateTime = ref(0) // 最后更新时间
  const updateCount = ref(0) // 更新次数
  const latestData = ref<DataPoint[]>([]) // 最新数据列表

  // 定时刷新显示数据（让界面保持更新）
  let refreshTimer: number | null = null

  /**
   * 获取数据点
   */
  function getValue(tagId: string): any {
    return dataManager.getValue(tagId)
  }

  /**
   * 获取完整数据点
   */
  function getDataPoint(tagId: string): DataPoint | undefined {
    return dataManager.getDataPoint(tagId)
  }

  /**
   * 订阅数据变化
   * 组件可以用这个来监听特定数据点
   */
  function subscribe(tagId: string, callback: (data: DataPoint) => void): () => void {
    return dataManager.subscribe(tagId, callback)
  }

  /**
   * 获取所有数据
   */
  function getAllData(): DataPoint[] {
    return dataManager.getAllData()
  }

  /**
   * 开始定时刷新（让 latestData 保持最新）
   */
  function startRefresh(interval: number = 1000): void {
    if (refreshTimer) {
      clearInterval(refreshTimer)
    }

    refreshTimer = window.setInterval(() => {
      latestData.value = dataManager.getAllData()
      lastUpdateTime.value = Date.now()
      updateCount.value++
    }, interval)
  }

  /**
   * 停止刷新
   */
  function stopRefresh(): void {
    if (refreshTimer) {
      clearInterval(refreshTimer)
      refreshTimer = null
    }
  }

  /**
   * 设置连接状态
   */
  function setConnectionStatus(connected: boolean): void {
    isConnected.value = connected
  }

  /**
   * 获取数据统计
   */
  const stats = computed(() => {
    return dataManager.getStats()
  })

  return {
    // 状态
    isConnected,
    lastUpdateTime,
    updateCount,
    latestData,

    // 计算属性
    stats,

    // 方法
    getValue,
    getDataPoint,
    subscribe,
    getAllData,
    startRefresh,
    stopRefresh,
    setConnectionStatus
  }
})
