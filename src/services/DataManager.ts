import type { DataPoint } from "@/types/scada"

/**
 * 数据管理器
 *
 * 就像一个数据仓库：
 * - 存储所有实时数据
 * - 提供查询接口
 * - 通知数据变化
 */

export class DataManager {
  // 数据存储：Map<数据点ID, 数据点对象>
  private dataMap: Map<string, DataPoint> = new Map()

  // 订阅者：Map<数据点ID, Set<回调函数>>
  private subscribers: Map<string, Set<(...args: any[]) => void>> = new Map()

  // 全局订阅者（监听所有数据变化）
  private globalSubscribers: Set<(...args: any[]) => void> = new Set()

  /**
   * 更新数据点
   */
  updateDataPoint(data: { id: string; value: any; timestamp?: number; quality?: number; unit?: string }): void {
    const point: DataPoint = {
      id: data.id,
      value: data.value,
      timestamp: data.timestamp || Date.now(),
      quality: data.quality ?? 0,
      unit: data.unit
    }

    // 存储数据
    this.dataMap.set(data.id, point)

    // 通知该数据点的订阅者
    this.notifySubscribers(data.id, point)

    // 通知全局订阅者
    this.globalSubscribers.forEach((callback) => {
      try {
        callback(data.id, point)
      } catch (error) {
        console.error("全局订阅者执行错误:", error)
      }
    })
  }

  /**
   * 批量更新数据点
   */
  updateDataPoints(
    dataArray: Array<{ id: string; value: any; timestamp?: number; quality?: number; unit?: string }>
  ): void {
    dataArray.forEach((data) => this.updateDataPoint(data))
  }

  /**
   * 获取数据点
   */
  getDataPoint(id: string): DataPoint | undefined {
    return this.dataMap.get(id)
  }

  /**
   * 获取数据点的值
   */
  getValue(id: string): any {
    return this.dataMap.get(id)?.value
  }

  /**
   * 获取所有数据点
   */
  getAllData(): DataPoint[] {
    return Array.from(this.dataMap.values())
  }

  /**
   * 订阅数据点变化
   * @param dataId 数据点ID
   * @param callback 回调函数
   * @returns 取消订阅的函数
   */
  subscribe(dataId: string, callback: (data: DataPoint) => void): () => void {
    if (!this.subscribers.has(dataId)) {
      this.subscribers.set(dataId, new Set())
    }

    this.subscribers.get(dataId)!.add(callback)

    // 如果有当前值，立即推送
    const currentValue = this.dataMap.get(dataId)
    if (currentValue) {
      callback(currentValue)
    }

    return () => {
      const subs = this.subscribers.get(dataId)
      if (subs) {
        subs.delete(callback)
      }
    }
  }

  /**
   * 订阅所有数据变化
   */
  subscribeAll(callback: (dataId: string, data: DataPoint) => void): () => void {
    this.globalSubscribers.add(callback)

    return () => {
      this.globalSubscribers.delete(callback)
    }
  }

  /**
   * 通知订阅者
   */
  private notifySubscribers(dataId: string, data: DataPoint): void {
    const subs = this.subscribers.get(dataId)
    if (subs) {
      subs.forEach((callback) => {
        try {
          callback(data)
        } catch (error) {
          console.error(`订阅者执行错误 [${dataId}]:`, error)
        }
      })
    }
  }

  /**
   * 获取数据统计
   */
  getStats(): { total: number; latest: number } {
    const now = Date.now()
    let recent = 0

    this.dataMap.forEach((point) => {
      if (now - point.timestamp < 5000) {
        // 5秒内的数据
        recent++
      }
    })

    return {
      total: this.dataMap.size,
      latest: recent
    }
  }

  /**
   * 清除所有数据
   */
  clear(): void {
    this.dataMap.clear()
    this.subscribers.clear()
    this.globalSubscribers.clear()
  }
}

// 全局单例
let managerInstance: DataManager | null = null

export function createDataManager(): DataManager {
  if (!managerInstance) {
    managerInstance = new DataManager()
  }
  return managerInstance
}

export function useDataManager(): DataManager {
  if (!managerInstance) {
    throw new Error("DataManager 未初始化")
  }
  return managerInstance
}
