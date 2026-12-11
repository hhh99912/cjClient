/**
 * SSE 客户端
 *
 * 工作原理：
 * 1. 连接服务器：new EventSource(url)
 * 2. 服务器持续推送消息
 * 3. 客户端接收并处理消息
 *
 * 就像听收音机：
 * - 打开收音机 = connect()
 * - 调到频道 = new EventSource(url)
 * - 收听节目 = onmessage 事件
 * - 信号不好自动重试 = reconnect
 */

export class SSEClient {
  // 核心属性
  private eventSource: EventSource | null = null // 浏览器原生SSE连接实例
  private url: string // 服务器地址
  private isConnected: boolean = false // 连接状态
  private reconnectTimer: number | null = null // 重连延时定时器ID

  // 发布订阅容器：key=事件类型，value=该类型所有回调函数集合
  //Map 区分事件：realtime/alarm/message/connection
  //Set 存储回调：去重，同一个组件多次订阅不会重复触发；删除订阅方便
  private listeners: Map<string, Set<(data: any) => void>> = new Map()

  constructor(url: string) {
    this.url = url
  }

  /**
   * 连接服务器
   */
  connect(): void {
    // 如果已经连接，先断开
    if (this.eventSource) {
      this.disconnect()
    }

    console.log(`[SSE] 正在连接: ${this.url}`)

    try {
      // 创建连接
      this.eventSource = new EventSource(this.url)

      // 连接成功
      this.eventSource.onopen = () => {
        console.log("[SSE] ✓ 连接成功")
        this.isConnected = true
        this.notifyListeners("connection", { status: "connected" })
      }

      // 接收默认消息（未指定事件类型的数据）
      //服务端返回不带 event: xxx 的数据都会进这里，统一解析 JSON，分发到 message 订阅者
      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          this.notifyListeners("message", data)
        } catch (error) {
          console.error("[SSE] 数据解析失败:", error)
        }
      }

      // 连接错误或断开
      this.eventSource.onerror = (_error) => {
        console.error("[SSE] 连接错误，将在3秒后重连...")
        this.isConnected = false
        this.notifyListeners("connection", { status: "disconnected" })

        // 自动重连
        this.scheduleReconnect()
      }

      /**
       * 下面是不同事件，按照 event 的自动分流处理，
       *  event: realtime
          data: {"val":123}

          event: alarm
          data: {"msg":"故障"}
       */
      // 监听特定事件类型 - 实时数据
      this.addEventListener("realtime", (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data)
          // 通知所有监听 'realtime' 的处理器
          this.notifyListeners("realtime", data)
        } catch (error) {
          console.error("[SSE] 实时数据解析失败:", error)
        }
      })

      // 监听报警事件
      this.addEventListener("alarm", (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data)
          this.notifyListeners("alarm", data)
        } catch (error) {
          console.error("[SSE] 报警数据解析失败:", error)
        }
      })
    } catch (error) {
      console.error("[SSE] 创建连接失败:", error)
      this.scheduleReconnect()
    }
  }

  /**
   * 添加特定事件监听
   */
  private addEventListener(eventType: string, handler: (event: MessageEvent) => void): void {
    if (this.eventSource) {
      this.eventSource.addEventListener(eventType, handler as EventListener)
    }
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    if (this.reconnectTimer) {
      // 清除重连定时器，防止后台偷偷重连
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }

    if (this.eventSource) {
      //关闭 SSE 通道
      this.eventSource.close()
      this.eventSource = null
    }

    this.isConnected = false
    console.log("[SSE] 已断开连接")
  }

  /**
   * 定时重连
   */
  private scheduleReconnect(): void {
    // 清除之前的重连定时器
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
    }

    // 3秒后重连
    this.reconnectTimer = window.setTimeout(() => {
      console.log("[SSE] 尝试重连...")
      this.connect()
    }, 3000)
  }

  /**
   * 订阅消息
   * @param type 消息类型: 'realtime', 'alarm', 'message', 'connection'
   * @param callback 回调函数
   * @returns 取消订阅的函数
   */
  subscribe(type: string, callback: (data: any) => void): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set())
    }

    this.listeners.get(type)!.add(callback)

    // 返回取消订阅函数
    return () => {
      const typeListeners = this.listeners.get(type)
      if (typeListeners) {
        typeListeners.delete(callback)
      }
    }
  }

  /**
   * 通知所有监听器
   */
  private notifyListeners(type: string, data: any): void {
    const listeners = this.listeners.get(type)
    if (listeners) {
      listeners.forEach((callback) => {
        try {
          callback(data)
        } catch (error) {
          console.error(`[SSE] 处理消息时出错 [${type}]:`, error)
        }
      })
    }
  }

  /**
   * 获取连接状态
   */
  getStatus(): boolean {
    return this.isConnected
  }
}

// 创建全局单例
let clientInstance: SSEClient | null = null

// 初始化单例，全局只存在一条SSE连接
export function createSSEClient(url: string): SSEClient {
  if (!clientInstance) {
    clientInstance = new SSEClient(url)
  }
  return clientInstance
}

// 获取已初始化的全局实例，页面直接使用
export function useSSEClient(): SSEClient {
  if (!clientInstance) {
    throw new Error("SSE客户端未初始化，请先调用 createSSEClient()")
  }
  return clientInstance
}
