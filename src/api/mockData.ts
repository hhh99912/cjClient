// src/api/mockData.ts
/**
 * 智能电力数据采集与监控系统 - 模拟与离线应急数据仓库
 * 当现场 SCADA 服务未启动或网络环境隔离时，无缝提供全量系统模拟数据，保证系统各模块可用及调试正常
 */

export interface MockChannel {
  通道号: number
  通道名称: string
  通道类型: number
  通道类型名称: string
  主备: number
  通讯参数: string
  是否使用: number
  接收延时: number
  发送延时: number
  通讯超时: number
  重试次数: number
  招全数据间隔: number
  校时间隔: number
  招电度间隔: number
}

export interface MockDevice {
  装置序号: number
  装置名称: string
  装置地址: number
  通道号1: number
  规约号: number
  点表号: string
  是否使用: number
  遥测数: number
  遥信数: number
  遥控数: number
  遥脉数: number
  同步时间间隔: number
  重试次数: number
  召全数据间隔: number
  召电度间隔: number
  等待数据时间: number
  招收方式: number
  最大通讯错误次数: number
  通道名称?: string
  规约名?: string
  点表名称?: string
}

export interface MockPoint {
  id?: number
  点号: number
  点名: string
  描述?: string
  单位?: string
  倍率?: number
  基值?: number
  遥测值?: number
  遥信值?: number
  电度值?: number
  更新时间?: string
  状态?: string
}

export const INITIAL_MOCK_CHANNELS: MockChannel[] = [
  {
    通道号: 1,
    通道名称: "10kV配电主通讯通道",
    通道类型: 1,
    通道类型名称: "网络TCP服务端",
    主备: 0,
    通讯参数: "127.0.0.1:2404",
    是否使用: 1,
    接收延时: 10,
    发送延时: 10,
    通讯超时: 5,
    重试次数: 3,
    招全数据间隔: 300,
    校时间隔: 600,
    招电度间隔: 900
  },
  {
    通道号: 2,
    通道名称: "35kV变电站备用通道",
    通道类型: 2,
    通道类型名称: "网络TCP客户端",
    主备: 1,
    通讯参数: "192.168.1.102:2404",
    是否使用: 1,
    接收延时: 20,
    发送延时: 20,
    通讯超时: 5,
    重试次数: 3,
    招全数据间隔: 300,
    校时间隔: 600,
    招电度间隔: 900
  },
  {
    通道号: 3,
    通道名称: "厂区串口RS485通道",
    通道类型: 3,
    通道类型名称: "串口COM",
    主备: 0,
    通讯参数: "ttyS0:9600,8,N,1",
    是否使用: 1,
    接收延时: 50,
    发送延时: 50,
    通讯超时: 3,
    重试次数: 3,
    招全数据间隔: 120,
    校时间隔: 3600,
    招电度间隔: 1800
  }
]

export const INITIAL_MOCK_PROTOCOLS = [
  { 规约号: 1, 规约名: "IEC 60870-5-104 网络规约", 规约类型: "网络规约", 描述: "标准电力104远动通讯" },
  { 规约号: 2, 规约名: "Modbus TCP 标准规约", 规约类型: "工业总线", 描述: "标准Modbus以太网通信" },
  { 规约号: 3, 规约名: "Modbus RTU 串口规约", 规约类型: "串口总线", 描述: "RS485电力仪表通讯" },
  { 规约号: 4, 规约名: "DL/T 645-2007 多功能电能表规约", 规约类型: "电表规约", 描述: "智能电表计量通讯" }
]

export const INITIAL_MOCK_POINT_LISTS = [
  { 点表号: "1", 点表名称: "10kV开关柜标准点表", 遥测数: 16, 遥信数: 32, 遥控数: 8, 遥脉数: 4 },
  { 点表号: "2", 点表名称: "35kV主变压器监控点表", 遥测数: 32, 遥信数: 64, 遥控数: 16, 遥脉数: 8 },
  { 点表号: "3", 点表名称: "厂区多功能电度表点表", 遥测数: 12, 遥信数: 8, 遥控数: 2, 遥脉数: 6 }
]

export const INITIAL_MOCK_DEVICES: MockDevice[] = [
  {
    装置序号: 1,
    装置名称: "#1主变进线保护测控单元",
    装置地址: 1,
    通道号1: 1,
    规约号: 1,
    点表号: "1",
    是否使用: 1,
    遥测数: 12,
    遥信数: 24,
    遥控数: 6,
    遥脉数: 4,
    同步时间间隔: 60,
    重试次数: 3,
    召全数据间隔: 60,
    召电度间隔: 60,
    等待数据时间: 3,
    招收方式: 0,
    最大通讯错误次数: 5
  },
  {
    装置序号: 2,
    装置名称: "#2主变进线保护测控单元",
    装置地址: 2,
    通道号1: 1,
    规约号: 1,
    点表号: "1",
    是否使用: 1,
    遥测数: 12,
    遥信数: 24,
    遥控数: 6,
    遥脉数: 4,
    同步时间间隔: 60,
    重试次数: 3,
    召全数据间隔: 60,
    召电度间隔: 60,
    等待数据时间: 3,
    招收方式: 0,
    最大通讯错误次数: 5
  },
  {
    装置序号: 3,
    装置名称: "10kV I段母线分段测控装置",
    装置地址: 3,
    通道号1: 1,
    规约号: 1,
    点表号: "1",
    是否使用: 1,
    遥测数: 8,
    遥信数: 16,
    遥控数: 4,
    遥脉数: 2,
    同步时间间隔: 60,
    重试次数: 3,
    召全数据间隔: 60,
    召电度间隔: 60,
    等待数据时间: 3,
    招收方式: 0,
    最大通讯错误次数: 5
  },
  {
    装置序号: 4,
    装置名称: "101出线柜微机保护",
    装置地址: 4,
    通道号1: 2,
    规约号: 2,
    点表号: "2",
    是否使用: 1,
    遥测数: 10,
    遥信数: 18,
    遥控数: 4,
    遥脉数: 2,
    同步时间间隔: 60,
    重试次数: 3,
    召全数据间隔: 60,
    召电度间隔: 60,
    等待数据时间: 3,
    招收方式: 0,
    最大通讯错误次数: 5
  },
  {
    装置序号: 5,
    装置名称: "调度中心转发工作站",
    装置地址: 100,
    通道号1: 1,
    规约号: 1,
    点表号: "1",
    是否使用: 1,
    遥测数: 30,
    遥信数: 50,
    遥控数: 10,
    遥脉数: 8,
    同步时间间隔: 60,
    重试次数: 3,
    召全数据间隔: 60,
    召电度间隔: 60,
    等待数据时间: 3,
    招收方式: 2, // 转发装置
    最大通讯错误次数: 5
  }
]

// 模拟点数据生成
export const generateMockPoints = (type: "yc" | "yx" | "dd" | "yk", deviceId: number) => {
  const points: MockPoint[] = []
  const count = type === "yc" ? 12 : type === "yx" ? 16 : type === "dd" ? 6 : 6
  const deviceName = INITIAL_MOCK_DEVICES.find((d) => d.装置序号 === Number(deviceId))?.装置名称 || `装置${deviceId}`

  for (let i = 1; i <= count; i++) {
    if (type === "yc") {
      const names = [
        "A相电压", "B相电压", "C相电压",
        "AB线电压", "BC线电压", "CA线电压",
        "A相电流", "B相电流", "C相电流",
        "有功功率", "无功功率", "功率因数", "电网频率"
      ]
      const units = ["kV", "kV", "kV", "kV", "kV", "kV", "A", "A", "A", "kW", "kVar", "", "Hz"]
      const name = names[(i - 1) % names.length]
      const baseVals = [10.2, 10.18, 10.22, 10.19, 10.21, 10.2, 125.4, 126.1, 124.8, 2200.5, 340.2, 0.96, 50.02]
      const unit = units[(i - 1) % units.length]
      const val = +(baseVals[(i - 1) % baseVals.length] + (Math.random() * 0.4 - 0.2)).toFixed(2)

      points.push({
        id: i,
        点号: i,
        点名: `${deviceName}-${name}`,
        描述: `${deviceName} ${name}遥测采样`,
        单位: unit,
        倍率: 1,
        基值: 0,
        遥测值: val,
        更新时间: new Date().toLocaleTimeString(),
        状态: "正常"
      })
    } else if (type === "yx") {
      const names = [
        "合闸位置状态", "分闸位置状态", "储能完成状态",
        "手车工作位置", "手车试验位置", "接地刀闸分合",
        "过流I段动作", "过流II段动作", "零序过流动作",
        "重合闸动作", "控制回路断线", "装置异常告警"
      ]
      const name = names[(i - 1) % names.length] || `遥信信号${i}`
      const val = i === 1 ? 1 : i === 2 ? 0 : i === 3 ? 1 : Math.random() > 0.8 ? 1 : 0

      points.push({
        id: i,
        点号: i,
        点名: `${deviceName}-${name}`,
        描述: `${deviceName} ${name}`,
        遥信值: val,
        更新时间: new Date().toLocaleTimeString(),
        状态: val === 1 ? "合/告警" : "分/正常"
      })
    } else if (type === "dd") {
      const names = ["正向有功总电度", "正向无功总电度", "反向有功总电度", "反向无功总电度", "尖峰时段电度", "低谷时段电度"]
      const name = names[(i - 1) % names.length]
      points.push({
        id: i,
        点号: i,
        点名: `${deviceName}-${name}`,
        描述: `${deviceName} ${name}`,
        单位: "kWh",
        电度值: +(10520.45 + i * 210.5 + Math.random() * 5).toFixed(2),
        更新时间: new Date().toLocaleTimeString(),
        状态: "正常"
      })
    } else {
      const names = ["分闸控制", "合闸控制", "复归控制", "备自投投退", "保护定值切换", "信号复归"]
      const name = names[(i - 1) % names.length]
      points.push({
        id: i,
        点号: i,
        点名: `${deviceName}-${name}`,
        描述: `${deviceName} ${name}`,
        更新时间: new Date().toLocaleTimeString(),
        状态: "就绪"
      })
    }
  }

  return points
}

// 模拟转发配置
export const generateMockForwardConfig = (type: string, rtuNo: number) => {
  const configs: any[] = []
  const count = 10
  for (let i = 1; i <= count; i++) {
    configs.push({
      转发装置号: rtuNo,
      序号: i,
      来源装置号: (i % 3) + 1,
      来源点号: i,
      参数: 1.0,
      基值: 0.0,
      系数: 1.0,
      点名: `转发点-${type.toUpperCase()}-${i}`,
      装置名称: `#${(i % 3) + 1}测控单元`
    })
  }
  return configs
}

// 模拟本地存储持久化仓库
const STORAGE_KEYS = {
  CHANNELS: "mock_channels_db",
  DEVICES: "mock_devices_db"
}

export const getStoredMockChannels = (): MockChannel[] => {
  const raw = localStorage.getItem(STORAGE_KEYS.CHANNELS)
  if (raw) {
    try {
      return JSON.parse(raw)
    } catch {
      // ignore
    }
  }
  localStorage.setItem(STORAGE_KEYS.CHANNELS, JSON.stringify(INITIAL_MOCK_CHANNELS))
  return [...INITIAL_MOCK_CHANNELS]
}

export const saveStoredMockChannels = (channels: MockChannel[]) => {
  localStorage.setItem(STORAGE_KEYS.CHANNELS, JSON.stringify(channels))
}

export const getStoredMockDevices = (): MockDevice[] => {
  const raw = localStorage.getItem(STORAGE_KEYS.DEVICES)
  if (raw) {
    try {
      return JSON.parse(raw)
    } catch {
      // ignore
    }
  }
  localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(INITIAL_MOCK_DEVICES))
  return [...INITIAL_MOCK_DEVICES]
}

export const saveStoredMockDevices = (devices: MockDevice[]) => {
  localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(devices))
}
