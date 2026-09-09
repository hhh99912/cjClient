// 事件处理器类型 - 就是一个函数，接收事件数据
type EventHandler = (data: any) => void

/**
 * 事件总线
 * 核心概念：
 * - on: 订阅事件（就像打开收音机收听某个频道）
 * - emit: 发布事件（就像广播站发送消息）
 * - off: 取消订阅（关闭收音机）
 */
export class EventBus {
  // 存储所有事件处理器
  // Map<事件名, Set<处理器函数>>
  private handlers: Map<string, Set<EventHandler>> = new Map()

  /**
   * 订阅事件
   * @param event 事件名称，如 'data:update'
   * @param handler 处理函数
   * @returns 取消订阅的函数（调用它就不再收听）
   */
  on(event: string, handler: EventHandler): () => void {
    // 如果这个事件还没有处理器集合，创建一个
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set())
    }

    // 添加处理器
    this.handlers.get(event)!.add(handler)

    // 返回取消订阅的函数
    return () => {
      this.off(event, handler)
    }
  }

  /**
   * 订阅一次性事件（触发一次后自动取消）
   */
  once(event: string, handler: EventHandler): void {
    const onceHandler = (data: any) => {
      handler(data)
      this.off(event, onceHandler)
    }
    this.on(event, onceHandler)
  }

  /**
   * 发布事件
   * @param event 事件名称
   * @param data 事件数据
   */
  emit(event: string, data?: any): void {
    const handlers = this.handlers.get(event)

    // 如果没有订阅者，直接返回
    if (!handlers || handlers.size === 0) {
      return
    }

    // 通知所有订阅者
    handlers.forEach((handler) => {
      try {
        handler(data)
      } catch (error) {
        console.error(`事件处理错误 [${event}]:`, error)
      }
    })
  }

  /**
   * 取消订阅
   */
  off(event: string, handler: EventHandler): void {
    const handlers = this.handlers.get(event)
    if (handlers) {
      handlers.delete(handler)
      // 如果这个事件没有订阅者了，删除这个事件
      if (handlers.size === 0) {
        this.handlers.delete(event)
      }
    }
  }

  /**
   * 清除所有订阅
   */
  clear(): void {
    this.handlers.clear()
  }

  /**
   * 获取事件的订阅者数量
   */
  getListenerCount(event: string): number {
    return this.handlers.get(event)?.size || 0
  }

  /**
   * 获取所有事件名称
   */
  getEventNames(): string[] {
    return Array.from(this.handlers.keys())
  }
}

// 创建全局单例
// 这样整个应用使用同一个事件总线
const eventBus = new EventBus()

// 导出使用函数
export function useEventBus() {
  return eventBus
}
