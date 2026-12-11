/**
 * SSE 模拟服务器
 *
 * 模拟工业现场的数据：
 * - 罐的液位和温度
 * - 泵的运行状态和转速
 * - 阀门的开度
 * - 流量和压力
 */

// 模拟数据点配置
interface MockDataPoint {
  id: string // 数据点ID
  value: number // 当前值
  unit: string // 单位
  min: number // 最小值
  max: number // 最大值
  description: string // 描述
}

export class SSEMockServer {
  private timer: number | null = null // 定时器
  private interval: number = 1000 // 数据更新间隔（毫秒）
  private points: MockDataPoint[] = [] // 数据点列表
  private callback: ((type: string, data: any) => void) | null = null // 数据回调函数

  constructor() {
    // 初始化模拟数据 - 模拟一个水处理系统
    this.points = [
      {
        id: "TANK001.LEVEL",
        value: 50,
        unit: "%",
        min: 0,
        max: 100,
        description: "1号罐液位"
      },
      {
        id: "TANK001.TEMP",
        value: 25,
        unit: "°C",
        min: 0,
        max: 100,
        description: "1号罐温度"
      },
      {
        id: "PUMP001.STATUS",
        value: 1, // 1=运行, 0=停止
        unit: "",
        min: 0,
        max: 1,
        description: "1号泵状态"
      },
      {
        id: "PUMP001.SPEED",
        value: 1500,
        unit: "RPM",
        min: 0,
        max: 3000,
        description: "1号泵转速"
      },
      {
        id: "VALVE001.POSITION",
        value: 45,
        unit: "%",
        min: 0,
        max: 100,
        description: "1号阀门开度"
      },
      {
        id: "FLOW001.RATE",
        value: 100,
        unit: "m³/h",
        min: 0,
        max: 200,
        description: "进水流量"
      },
      {
        id: "PRESSURE001.VALUE",
        value: 2.5,
        unit: "MPa",
        min: 0,
        max: 5,
        description: "管道压力"
      }
    ]
  }

  /**
   * 启动数据模拟
   * @param callback 数据回调函数
   * @param interval 更新间隔（毫秒），默认1000ms
   */
  start(callback: (type: string, data: any) => void, interval?: number): void {
    if (interval) {
      this.interval = interval
    }

    this.callback = callback

    // 立即发送一次数据
    this.generateData()

    // 定时发送数据
    this.timer = window.setInterval(() => {
      this.generateData()
    }, this.interval)

    console.log(`[MockSSE] 开始模拟数据，间隔: ${this.interval}ms`)
  }

  /**
   * 生成模拟数据
   */
  private generateData(): void {
    if (!this.callback) return

    // 更新每个数据点（添加随机波动）
    const data = this.points.map((point) => {
      // 复制数据点
      const newPoint = { ...point }

      // 模拟数值变化
      if (point.id.includes("STATUS")) {
        // 数字量：偶尔切换状态（5%概率）
        if (Math.random() < 0.05) {
          newPoint.value = newPoint.value === 1 ? 0 : 1
        }
      } else {
        // 模拟量：添加随机波动
        // 波动范围：最大范围的 5%
        const range = point.max - point.min
        const change = (Math.random() - 0.5) * range * 0.05

        newPoint.value += change

        // 限制在范围内
        newPoint.value = Math.max(point.min, Math.min(point.max, newPoint.value))

        // 保留2位小数
        newPoint.value = Math.round(newPoint.value * 100) / 100
      }

      // 更新原数据
      point.value = newPoint.value

      return {
        id: point.id,
        value: newPoint.value,
        unit: point.unit,
        timestamp: Date.now(),
        quality: 0 // 0=正常
      }
    })

    // 偶尔生成报警数据（10%概率）
    if (Math.random() < 0.1) {
      this.generateAlarm()
    }

    // 发送实时数据
    this.callback("realtime", data)
  }

  /**
   * 生成模拟报警
   */
  private generateAlarm(): void {
    if (!this.callback) return

    const alarm = {
      id: `ALM_${Date.now()}`,
      source: "TANK001.LEVEL",
      message: "1号罐液位过高",
      severity: 2, // 0=提示, 1=警告, 2=严重
      value: 88,
      limit: 80,
      timestamp: Date.now()
    }

    this.callback("alarm", {
      action: "raise", // 产生报警
      alarm: alarm
    })

    // 5秒后自动清除报警
    setTimeout(() => {
      if (this.callback) {
        this.callback("alarm", {
          action: "clear", // 清除报警
          alarm: { ...alarm, value: 75 }
        })
      }
    }, 5000)

    console.log("[MockSSE] 生成模拟报警:", alarm.message)
  }

  /**
   * 停止模拟
   */
  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    this.callback = null
    console.log("[MockSSE] 停止模拟数据")
  }

  /**
   * 手动设置数据点值
   */
  setPointValue(id: string, value: number): void {
    const point = this.points.find((p) => p.id === id)
    if (point) {
      point.value = value
    }
  }

  /**
   * 获取所有数据点（用于调试）
   */
  getPoints(): MockDataPoint[] {
    return [...this.points]
  }
}
