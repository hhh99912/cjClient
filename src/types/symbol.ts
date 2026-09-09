// 图元绑定状态配置
export interface BindingState {
  id: string
  name: string
  value: number
  // 不同值范围对应不同显示效果
  rules: StateRule[]
}

export interface StateRule {
  min: number
  max: number
  fill?: string
  stroke?: string
  strokeWidth?: number
  opacity?: number
  scale?: number
  rotation?: number
  text?: string
  textColor?: string
}

// 图元定义
export interface SymbolDefinition {
  id: string
  name: string
  category: string
  width: number
  height: number
  // 图元的 JSON 快照（Leafer 序列化）
  treeData: any
  // 绑定点配置
  bindings: BindingConfig[]
  // 预览缩略图
  thumbnail?: string
}

export interface BindingConfig {
  id: string
  label: string
  key: string // 数据点 key
  target: "fill" | "stroke" | "opacity" | "scale" | "rotation" | "text" | "visibility"
  targetElementId?: string // 作用于哪个子元素
}

// 画布上的图元实例
export interface SymbolInstance {
  id: string
  symbolId: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  bindings: InstanceBinding[]
  customProps: Record<string, any>
}

export interface InstanceBinding {
  configId: string
  dataKey: string
  currentValue: number
}
