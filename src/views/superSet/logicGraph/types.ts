export type LogicNodeCategory = "starter" | "compute" | "condition" | "gate" | "output" | "aux" | "note"

export type LogicNodeType =
  // 零基础一分钟积木（像玩积木一样直接搭出完整逻辑）
  | "event_if_then" // 如果…就…（可选否则）单块直达规则
  | "state_flipflop" // 记忆自锁开关 / 高低双阈值 SR 触发器
  | "edge_pulse" // 瞬间变化侦探 / 上升下降沿脉冲
  | "math_scale" // 数值魔法缩放器（线性映射 + 安全限幅 + 取整）
  | "watchdog_heartbeat" // 心跳离线卫士（持续无变化告警保护）
  | "sequence_step" // 顺序接力流水线（分步延时执行动作）
  // 核心控制功能块（直接绑定转发点位，无需在画布堆砌测点框）
  | "calc_block" // 多行公式计算与批量点位聚合
  | "pid_block" // PID / PI 闭环调节器
  | "droop_curve" // 一次调频(P-f) / 无功调压(Q-U) 下垂控制
  | "lookup_curve" // 分段折线查表 (P-f / Q-U / 降额曲线)
  | "ramp_limit" // 爬坡限幅与机组分配
  | "time_schedule" // 分时时段 / 削峰填谷计划控制
  | "selector_mux" // 模式优先级选择切换 (远方/就地/保护)
  | "cond_matrix" // 复合条件判据矩阵
  | "branch_gate" // 步骤分流判官 (YES/NO 双出口流程图节点)
  | "deadband_ctrl" // 防逆流与死区调功 (目标=上限-间隔，死区内不调节)
  | "bms_zone" // BMS 充放四象限分档 (电压/SOC双模 + 回充10%)
  | "hysteresis_cmp" // 滞回死区越限比较
  | "timer_edge" // 延时 / 防抖 / 保持定时器 (TON / 瞬时)
  | "logic_gate" // 多路逻辑门 (AND/OR/XOR/NOT)
  | "dispatch_exec" // 策略联动与群控批量指令下发
  | "group_note" // 无限画布功能分区框
  // 辅助与兼容块
  | "point_bundle"
  | "point_ref"
  | "const_val"
  | "var_def"
  | "var_ref"
  | "math_op"
  | "math_func"
  | "expr_box"
  | "compare"
  | "condition_out"
  | "instruction_out"
  | "strategy_seq"

export type PointTypeStr = "yc" | "yx" | "ym" | "yt" | "yk"

export interface ForwardPointItem {
  No: number
  Name: string
}

export interface ForwardPointsMap {
  yc: ForwardPointItem[]
  yx: ForwardPointItem[]
  ym: ForwardPointItem[]
  yt: ForwardPointItem[] // 遥调（与 yk 共用 zfyk 转发遥控遥调二合一表）
  yk: ForwardPointItem[] // 遥控（来自 zfyk）
}

export interface PortDef {
  id: string
  label: string
  dataType: "value" | "bool" | "action" | "any"
}

export interface BundlePointRow {
  alias: string
  pointType: PointTypeStr
  pointNo: number
  desc?: string
}

export interface CalcInputPin {
  portId: string
  label: string
  defaultExpr?: string
}

export interface CalcFormulaRow {
  varName: string
  expression: string
  desc?: string
}

export interface LookupCurvePoint {
  x: string
  y: string
}

export interface TimeScheduleRow {
  label: string
  condExpr: string
  outputExpr: string
}

export interface SelectorBranch {
  label: string
  condExpr: string
  valExpr: string
}

export interface CondMatrixRow {
  label?: string
  content: string
  isbool: 0 | 1
  duration: number
  iskeep: 0 | 1
}

export interface DispatchInsRow {
  label?: string
  pointType: number // 0..9
  pointNo: string
  content: string
  intervalBefore: number
  intervalAfter: number
}

export interface SequenceStepRow {
  label: string
  waitMs: number
  pointType: number
  pointNo: string
  content: string
}

export interface LogicNodeData {
  // ---- event_if_then 如果…就…直观积木 ----
  ifPointToken?: string
  ifOp?: ">" | "<" | ">=" | "<=" | "==" | "!=" | "changed"
  ifThreshold?: string
  ifDurationMs?: number
  ifKeepMode?: 0 | 1
  thenPointType?: number
  thenPointNo?: string
  thenValue?: string
  thenLog?: string
  elseEnabled?: boolean
  elsePointType?: number
  elsePointNo?: string
  elseValue?: string

  // ---- state_flipflop 记忆自锁开关 / SR触发器 ----
  latchMode?: "threshold" | "dual_cond"
  latchOutVar?: string
  latchPointToken?: string
  latchSetVal?: string
  latchResetVal?: string
  latchSetExpr?: string
  latchResetExpr?: string
  latchDuration?: number
  latchAutoExec?: boolean
  latchTargetType?: number
  latchTargetNo?: string
  latchOnValue?: string
  latchOffValue?: string

  // ---- edge_pulse 瞬间变化侦探 ----
  pulsePointToken?: string
  pulseEdge?: "rise" | "fall" | "change"
  pulseDuration?: number

  // ---- math_scale 数值魔法缩放器 ----
  scaleOutVar?: string
  scaleInDefault?: string
  scaleInMin?: string
  scaleInMax?: string
  scaleOutMin?: string
  scaleOutMax?: string
  scaleClamp?: boolean
  scaleRound?: "none" | "round" | "floor" | "ceil"

  // ---- watchdog_heartbeat 心跳离线卫士 ----
  wdPointToken?: string
  wdTimeoutMs?: number
  wdMode?: "freeze" | "zero"

  // ---- sequence_step 顺序接力流水线 ----
  seqCondExpr?: string
  seqDurationMs?: number
  seqUsed?: 0 | 1
  seqSteps?: SequenceStepRow[]

  // ---- calc_block 多行公式计算与批量聚合 ----
  calcInputs?: CalcInputPin[]
  calcRows?: CalcFormulaRow[]

  // ---- pid_block PID/PI调节器 ----
  pidOutVar?: string
  pidSpDefault?: string
  pidPvDefault?: string
  pidKp?: string
  pidKi?: string
  pidKd?: string
  pidDeadband?: string
  pidMin?: string
  pidMax?: string

  // ---- droop_curve 一次调频(P-f) / 无功调压(Q-U) 下垂 ----
  droopMode?: "pf" | "qu"
  droopOutVar?: string
  droopMeasDefault?: string
  droopRated?: string
  droopDbPos?: string
  droopDbNeg?: string
  droopGain?: string
  droopMax?: string
  droopMin?: string
  droopDuration?: number

  // ---- lookup_curve 分段折线查表 ----
  lookupOutVar?: string
  lookupXDefault?: string
  lookupPoints?: LookupCurvePoint[]

  // ---- ramp_limit 爬坡限幅与机组均分 ----
  rampOutVar?: string
  rampTargetDefault?: string
  rampCurrDefault?: string
  rampUpStep?: string
  rampDownStep?: string
  rampMin?: string
  rampMax?: string
  unitCount?: string
  unitFactor?: string

  // ---- time_schedule 分时/模式计划控制 ----
  schedOutVar?: string
  schedRows?: TimeScheduleRow[]
  schedDefaultExpr?: string

  // ---- selector_mux 模式优先级切换 ----
  muxOutVar?: string
  muxBranches?: SelectorBranch[]
  muxDefaultExpr?: string

  // ---- hysteresis_cmp 滞回死区比较 ----
  hystInputDefault?: string
  hiLimit?: string
  loLimit?: string
  hystBand?: string

  // ---- timer_edge 延时/防抖定时器 ----
  timerCondDefault?: string
  timerDuration?: number
  timerMode?: "keep" | "once"
  timerIsBool?: 0 | 1

  // ---- cond_matrix 复合条件判据矩阵 ----
  condRows?: CondMatrixRow[]
  combineMode?: "AND" | "OR" | "CUSTOM"
  customLogic?: string

  // ---- branch_gate 步骤分流判官 (YES/NO 双出口) ----
  branchCondRows?: CondMatrixRow[]
  branchCombineMode?: "AND" | "OR"

  // ---- deadband_ctrl 防逆流与死区调功 ----
  dbOutVar?: string
  dbSysPoint?: string
  dbLimitExpr?: string
  dbMarginExpr?: string
  dbCurrPcsExpr?: string
  dbDeadband?: string
  dbCalcMode?: "target_direct" | "closed_loop"
  dbKp?: string
  dbMinOut?: string
  dbMaxOut?: string
  dbDurationMs?: number

  // ---- bms_zone BMS充放四象限分档 (电压/SOC双模) ----
  bmsOutVar?: string
  bmsModeSwitchExpr?: string
  bmsVoltToken?: string
  bmsSocToken?: string
  bmsChgCutV?: string
  bmsDisCutV?: string
  bmsRechV?: string
  bmsChgCutSoc?: string
  bmsDisCutSoc?: string
  bmsRechSoc?: string
  bmsRatedPower?: string
  bmsRechPct?: string
  bmsChgSign?: -1 | 1
  bmsDurationMs?: number

  // ---- dispatch_exec 策略联动与群控指令下发 ----
  trigCombineMode?: "AND" | "OR"
  inlineCondExpr?: string
  insRows?: DispatchInsRow[]
  execShowV1?: boolean
  execShowV2?: boolean

  // ---- 逻辑门输入脚数量 ----
  gateInputCount?: number

  // ---- 辅助/旧版兼容字段 ----
  bundleItems?: BundlePointRow[]
  pointType?: PointTypeStr
  pointNo?: number
  constValue?: string
  varName?: string
  varDesc?: string
  operator?: "+" | "-" | "*" | "/" | "%"
  inlineB?: string
  funcName?: "ABS" | "SQRT" | "POW" | "ROUND" | "FLOOR" | "CEIL" | "MIN" | "MAX" | "IF" | "RANDOM" | "SUM"
  inlineParam2?: string
  inlineParam3?: string
  sumType?: number
  sumStart?: number
  sumEnd?: number
  exprContent?: string
  compareOp?: ">" | "<" | ">=" | "<=" | "==" | "!="
  compareRight?: string
  isbool?: 0 | 1
  duration?: number
  iskeep?: 0 | 1
  gateType?: "AND" | "OR" | "NOT" | "XOR"
  insPointType?: number
  insPointNo?: string
  insContent?: string
  intervalBefore?: number
  intervalAfter?: number
  used?: 0 | 1
  noteText?: string
  noteColor?: string
}

export interface LogicNode {
  id: string
  nodeType: LogicNodeType
  category: LogicNodeCategory
  title: string
  x: number
  y: number
  width: number
  height: number
  zIndex: number
  locked?: boolean
  disabled?: boolean
  inputs: PortDef[]
  outputs: PortDef[]
  data: LogicNodeData
}

export interface LogicWire {
  id: string
  fromNodeId: string
  fromPortId: string
  toNodeId: string
  toPortId: string
}

export interface CanvasConfig {
  gridSize: number
  showGrid: boolean
  snapToGrid: boolean
  snapToGuides: boolean
  wireStyle: "bezier" | "orthogonal"
  wireLabelMode: "hover" | "off" | "mini"
  zoom: number
  panOffset: { x: number; y: number }
}

export interface LogicGraphSchema {
  version: string
  canvas: {
    gridSize: number
    wireStyle: "bezier" | "orthogonal"
    wireLabelMode?: "hover" | "off" | "mini"
    zoom: number
    panOffset: { x: number; y: number }
  }
  nodes: LogicNode[]
  wires: LogicWire[]
}

export interface RuleVariable {
  id: number
  name: string
  expression: string
  description: string
}

export interface RuleCondition {
  id: number
  content: string
  isbool: 0 | 1
  duration: number
  iskeep: 0 | 1
}

export interface RuleInstruction {
  id: number
  point_type: number
  pointNo: string
  content: string
}

export interface RuleInstructionSeqItem {
  id: number
  index: number
  interval_before: number
  interval_after: number
}

export interface RuleConfig {
  id: number
  used: 0 | 1
  conditionLogic: string
  instructionSequence: RuleInstructionSeqItem[]
}

export interface LogicRuleFile {
  ruleSet: string
  version: string
  deviceId: number | null
  exportedAt: string
  variables: RuleVariable[]
  conditions: RuleCondition[]
  instructions: RuleInstruction[]
  configs: RuleConfig[]
  graph?: LogicGraphSchema
}

export interface NodePaletteItem {
  nodeType: LogicNodeType
  category: LogicNodeCategory
  title: string
  desc: string
  badge: string
  kidHint?: string
  width: number
  height: number
  inputs: PortDef[]
  outputs: PortDef[]
  defaultData: LogicNodeData
}

export interface CompileDiagnostic {
  nodeId?: string
  level: "error" | "warning"
  message: string
}

export interface WireDetailInfo {
  wireId: string
  fromLabel: string
  toLabel: string
  signalExpr: string
  dataType: "value" | "bool" | "action" | "any"
}

export interface CompileResult {
  ruleFile: LogicRuleFile
  diagnostics: CompileDiagnostic[]
  nodeBadges: Record<string, string>
  nodeExpressions: Record<string, string>
  wireLabels: Record<string, string>
  wireDetails: Record<string, WireDetailInfo>
}

export interface SimActionFeedItem {
  nodeId: string
  title: string
  summary: string
  active: boolean
}

export interface SimEvalResult {
  nodeValues: Record<string, number | boolean | string>
  wireValues: Record<string, string>
  activeWires: Set<string>
  triggeredConditions: Set<string>
  triggeredInstructions: Set<string>
  actionFeed: SimActionFeedItem[]
}

export interface LogicFunctionMeta {
  name: string
  display: string
  snippet: string
  desc: string
  example: string
  category: "math" | "round" | "select" | "batch"
  minArgs: number
  maxArgs: number
}
