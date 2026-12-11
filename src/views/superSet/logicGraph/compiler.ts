import { createNodeFromType, genId, syncNodePortsAndSize } from "./palette"
import type {
  CompileDiagnostic,
  CompileResult,
  ForwardPointsMap,
  LogicNode,
  LogicRuleFile,
  LogicWire,
  RuleCondition,
  RuleConfig,
  RuleInstruction,
  RuleVariable,
  SimEvalResult,
  WireDetailInfo
} from "./types"

export const NODE_HEADER_H = 28
// 与「逻辑计算」页面保持完全一致：必须以字母开头且仅含字母与数字（不能含下划线）
export const VAR_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9]*$/

const SUPPORTED_FUNCS: Record<string, { min: number; max: number }> = {
  ABS: { min: 1, max: 1 },
  SQRT: { min: 1, max: 1 },
  POW: { min: 2, max: 2 },
  ROUND: { min: 1, max: 1 },
  FLOOR: { min: 1, max: 1 },
  CEIL: { min: 1, max: 1 },
  MIN: { min: 2, max: 999 },
  MAX: { min: 2, max: 999 },
  IF: { min: 3, max: 3 },
  RANDOM: { min: 0, max: 0 },
  SUM: { min: 3, max: 3 }
}

/** 格式化 a + b，避免产生 "+ -" 连续运算符 */
function formatAdd(a: string, b: string): string {
  const lhs = (a || "0").trim()
  const rhs = (b || "0").trim()
  if (rhs.startsWith("-")) {
    const absRhs = rhs.slice(1).trim()
    return `${lhs} - ${absRhs || "0"}`
  }
  if (rhs.startsWith("+")) {
    const absRhs = rhs.slice(1).trim()
    return `${lhs} + ${absRhs || "0"}`
  }
  return `${lhs} + ${rhs}`
}

/** 格式化 a - b，避免产生 "- -" 连续运算符 */
function formatSub(a: string, b: string): string {
  const lhs = (a || "0").trim()
  const rhs = (b || "0").trim()
  if (rhs.startsWith("-")) {
    const absRhs = rhs.slice(1).trim()
    return `${lhs} + ${absRhs || "0"}`
  }
  if (rhs.startsWith("+")) {
    const absRhs = rhs.slice(1).trim()
    return `${lhs} - ${absRhs || "0"}`
  }
  return `${lhs} - ${rhs}`
}

/** 格式化负号 -|x|，避免产生 "--50" */
function formatNeg(x: string): string {
  const s = (x || "0").trim().replace(/^[+-]\s*/, "")
  if (!s || s === "0") return "0"
  return /[+\-*/]/.test(s) && !s.startsWith("(") ? `-(${s})` : `-${s}`
}

/** 支持嵌套括号的函数参数个数校验（例如 MIN(MAX($a, 0), 100)） */
function validateNestedFunctionCalls(trimmed: string): string {
  const nameRegex = /([A-Za-z]+)\(/g
  let match: RegExpExecArray | null
  while ((match = nameRegex.exec(trimmed)) !== null) {
    const rawName = match[1]
    const fnName = rawName.toUpperCase()
    const fnDef = SUPPORTED_FUNCS[fnName]
    if (!fnDef) continue

    const startIdx = match.index + rawName.length + 1
    let depth = 1
    let argCount = 0
    let currentHasToken = false
    let i = startIdx
    for (; i < trimmed.length && depth > 0; i++) {
      const ch = trimmed[i]
      if (ch === "(") {
        depth++
        currentHasToken = true
      } else if (ch === ")") {
        depth--
        if (depth === 0) {
          if (currentHasToken) argCount++
          break
        }
        currentHasToken = true
      } else if (ch === "," && depth === 1) {
        if (!currentHasToken) return `函数 ${fnName}() 参数存在空项`
        argCount++
        currentHasToken = false
      } else if (!/\s/.test(ch)) {
        currentHasToken = true
      }
    }
    if (argCount < fnDef.min) return `函数 ${fnName}() 至少需要 ${fnDef.min} 个参数`
    if (argCount > fnDef.max && fnDef.max < 999) return `函数 ${fnName}() 最多 ${fnDef.max} 个参数`
  }
  return ""
}

/** 严格校验表达式（与「逻辑计算」validateExpressionStrict 100%对齐） */
export function checkStrictExpr(expr: string, definedVars: Set<string>, allowEmpty = false): string {
  if (!expr || expr.trim() === "") return allowEmpty ? "" : "表达式不能为空"
  const trimmed = expr.trim()
  if (/[\u4e00-\u9fa5]/.test(trimmed)) return "公式或条件中不能包含中文字符"

  let depth = 0
  for (const ch of trimmed) {
    if (ch === "(") depth++
    else if (ch === ")") depth--
    if (depth < 0) return "括号不匹配: 多余的 )"
  }
  if (depth !== 0) return `括号不匹配: 缺少 ${depth} 个 )`
  if ((trimmed.match(/'/g) || []).length % 2 !== 0) return "单引号不匹配"
  if ((trimmed.match(/"/g) || []).length % 2 !== 0) return "双引号不匹配"

  const invalidVarUnderscore = trimmed.match(/\$[a-zA-Z0-9]*_[a-zA-Z0-9_]*/g)
  if (invalidVarUnderscore) {
    return `变量 ${invalidVarUnderscore[0]} 不可含下划线（规约仅支持字母+数字）`
  }

  const varRefs = trimmed.match(/\$([a-zA-Z][a-zA-Z0-9]*)/g) || []
  for (const ref of varRefs) {
    const name = ref.slice(1)
    if (!definedVars.has(name)) return `引用了未定义的变量 $${name}`
  }

  const fnErr = validateNestedFunctionCalls(trimmed)
  if (fnErr) return fnErr

  const compact = trimmed.replace(/\s+/g, "")
  if (/\(,/.test(trimmed) || /,\s*\)/.test(trimmed) || /,{2,}/.test(trimmed)) return "逗号使用不正确"
  if (/[+\-*/%]{2,}/.test(compact)) return "存在连续运算符"
  if (/^\s*[+*/%]/.test(trimmed)) return "表达式不能以运算符开头（负号除外）"
  if (/[+\-*/%]\s*$/.test(trimmed)) return "表达式不能以运算符结尾"
  if (/\)\s*\(/.test(trimmed)) return "缺少运算符: )( 之间"
  if (/\)\s*\[/.test(trimmed)) return "缺少运算符: )[ 之间"
  if (/\]\s*\(/.test(trimmed)) return "缺少运算符: ]( 之间"
  if (/\]\s*\[/.test(trimmed)) return "缺少运算符: ][ 之间"
  if (/\)\s*\$/.test(trimmed)) return "缺少运算符: )$ 之间"
  if (/\]\s*\$/.test(trimmed)) return "缺少运算符: ]$ 之间"
  if (/\$\w+\s+\$/.test(trimmed)) return "缺少运算符: 变量之间"
  if (/\$\w+\s+\[/.test(trimmed)) return "缺少运算符: 变量和点位之间"
  if (/\]\s+\d/.test(trimmed)) return "缺少运算符: ]和数字之间"
  if (/\d\s+\[/.test(trimmed)) return "缺少运算符: 数字和[之间"
  if (/\d\s+\$/.test(trimmed)) return "缺少运算符: 数字和$之间"
  if (/\$\w+\s+\d/.test(trimmed)) return "缺少运算符: 变量和数字之间"
  if (/[+\-*/%]\s*,/.test(trimmed)) return "运算符后不能直接跟逗号"
  return ""
}

/** 无 DOM 查询计算端口在画布逻辑坐标系下的精确位置 */
export function getPortCanvasPos(
  node: LogicNode,
  portId: string,
  dir: "in" | "out",
  renderPos?: { x: number; y: number }
): { x: number; y: number } {
  const baseX = renderPos ? renderPos.x : node.x
  const baseY = renderPos ? renderPos.y : node.y
  const list = dir === "in" ? node.inputs : node.outputs
  const idx = Math.max(
    0,
    list.findIndex((p) => p.id === portId)
  )
  const total = Math.max(1, list.length)
  const bodyH = Math.max(28, node.height - NODE_HEADER_H)
  const py = baseY + NODE_HEADER_H + ((idx + 0.5) / total) * bodyH
  const px = dir === "in" ? baseX : baseX + node.width
  return { x: px, y: py }
}

/** 生成 SVG 连线路径（支持平滑曲线与带圆角分道的正交折线） */
export function buildWirePath(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  style: "bezier" | "orthogonal",
  laneOffset = 0
): { d: string; midX: number; midY: number } {
  if (style === "orthogonal") {
    const dx = p2.x - p1.x
    if (dx >= 28) {
      const rawMidX = Math.round(p1.x + dx / 2 + laneOffset)
      const midX = Math.max(p1.x + 14, Math.min(p2.x - 14, rawMidX))
      const dy = p2.y - p1.y
      const midY = (p1.y + p2.y) / 2
      if (Math.abs(dy) < 2) {
        return {
          d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`,
          midX,
          midY
        }
      }
      const r = Math.min(8, Math.abs(dy) / 2, Math.max(2, midX - p1.x - 2), Math.max(2, p2.x - midX - 2))
      const signY = dy > 0 ? 1 : -1
      return {
        d: [
          `M ${p1.x} ${p1.y}`,
          `L ${midX - r} ${p1.y}`,
          `Q ${midX} ${p1.y} ${midX} ${p1.y + signY * r}`,
          `L ${midX} ${p2.y - signY * r}`,
          `Q ${midX} ${p2.y} ${midX + r} ${p2.y}`,
          `L ${p2.x} ${p2.y}`
        ].join(" "),
        midX,
        midY
      }
    }
    const offset = 28 + Math.max(-12, Math.min(18, laneOffset))
    const midY = Math.round((p1.y + p2.y) / 2 + (Math.abs(p1.y - p2.y) < 30 ? 48 : 0))
    return {
      d: `M ${p1.x} ${p1.y} L ${p1.x + offset} ${p1.y} L ${p1.x + offset} ${midY} L ${p2.x - offset} ${midY} L ${p2.x - offset} ${p2.y} L ${p2.x} ${p2.y}`,
      midX: (p1.x + p2.x) / 2,
      midY
    }
  }
  const dx = p2.x - p1.x
  if (dx >= 16) {
    const dist = Math.max(46, dx * 0.48)
    const c1x = p1.x + dist
    const c2x = p2.x - dist
    return {
      d: `M ${p1.x} ${p1.y} C ${c1x} ${p1.y}, ${c2x} ${p2.y}, ${p2.x} ${p2.y}`,
      midX: (p1.x + 3 * c1x + 3 * c2x + p2.x) / 8,
      midY: (p1.y + p2.y) / 2
    }
  }
  const loopPull = Math.min(140, Math.max(70, Math.abs(dx) * 0.35 + 60))
  const arcDir = p2.y >= p1.y ? 1 : -1
  const arcLift = Math.abs(p2.y - p1.y) < 60 ? 64 * arcDir : 0
  const c1x = p1.x + loopPull
  const c2x = p2.x - loopPull
  const c1y = p1.y + arcLift
  const c2y = p2.y + arcLift
  return {
    d: `M ${p1.x} ${p1.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`,
    midX: (p1.x + 3 * c1x + 3 * c2x + p2.x) / 8,
    midY: (p1.y + 3 * c1y + 3 * c2y + p2.y) / 8
  }
}

/** 替换表达式中的占位引用 {in1} / {V1} / {PORT_LABEL} */
function substituteInputTokens(rawExpr: string, tokenValues: Record<string, string>): string {
  let out = rawExpr
  for (const [key, val] of Object.entries(tokenValues)) {
    if (!key) continue
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    out = out.replace(new RegExp(`\\{${escaped}\\}`, "gi"), val)
  }
  return out
}

/** 将图形连线编译为与「逻辑计算」完全兼容的 JSON 配置 */
export function compileGraphToRuleConfig(
  nodes: LogicNode[],
  wires: LogicWire[],
  meta: {
    ruleSet: string
    version: string
    deviceId: number | null
    gridSize: number
    wireStyle: "bezier" | "orthogonal"
    zoom: number
    panOffset: { x: number; y: number }
  },
  forwardPoints?: ForwardPointsMap
): CompileResult {
  const nodeMap = new Map<string, LogicNode>()
  nodes.forEach((n) => nodeMap.set(n.id, n))

  const getIncomingWires = (nodeId: string, portId?: string): LogicWire[] => {
    return wires.filter((w) => {
      if (w.toNodeId !== nodeId || (portId !== undefined && w.toPortId !== portId)) return false
      const src = nodeMap.get(w.fromNodeId)
      return Boolean(src && !src.disabled)
    })
  }
  const getOutgoingWires = (nodeId: string, portId?: string): LogicWire[] => {
    return wires.filter((w) => {
      if (w.fromNodeId !== nodeId || (portId !== undefined && w.fromPortId !== portId)) return false
      const dst = nodeMap.get(w.toNodeId)
      return Boolean(dst && !dst.disabled)
    })
  }

  const diagnostics: CompileDiagnostic[] = []
  const nodeBadges: Record<string, string> = {}
  const nodeExpressions: Record<string, string> = {}
  const wireLabels: Record<string, string> = {}
  const wireDetails: Record<string, WireDetailInfo> = {}

  const variables: RuleVariable[] = []
  const varNameSet = new Set<string>()
  const varOwnerMap = new Map<string, string>()
  const conditions: RuleCondition[] = []
  const condOwnerMap = new Map<number, string>()
  const condIndexByKey = new Map<string, number>()
  const instructions: RuleInstruction[] = []
  const insOwnerMap = new Map<number, string>()
  const configs: RuleConfig[] = []

  const visiting = new Set<string>()

  const registerVar = (nodeId: string, nameRaw: string, expression: string, description: string): string => {
    const name = (nameRaw || "").trim()
    if (!name || !VAR_NAME_REGEX.test(name)) {
      diagnostics.push({
        nodeId,
        level: "error",
        message: `变量名 "${name || "空"}" 须以字母开头且仅含字母数字（不能含下划线）`
      })
      return expression
    }
    if (varNameSet.has(name)) {
      const existing = variables.find((v) => v.name === name)
      if (existing && existing.expression !== expression) {
        diagnostics.push({ nodeId, level: "error", message: `变量名 "$${name}" 重复定义` })
      }
      return `$${name}`
    }
    varNameSet.add(name)
    varOwnerMap.set(name, nodeId)
    variables.push({
      id: 1700000000000 + variables.length + 1,
      name,
      expression: expression || "0",
      description: description || ""
    })
    return `$${name}`
  }

  const getPointDisplay = (tp: string, no: number): string => {
    if (!forwardPoints) return `[${tp}:${no}]`
    const list = forwardPoints[tp as keyof ForwardPointsMap] || []
    const found = list.find((p) => p.No === Number(no))
    return found ? found.Name : `[${tp}:${no}]`
  }

  // 解析值表达式（支持指定输出端口 fromPortId）
  const resolveValueExpr = (nodeId: string, fromPortId?: string, asRawFormula = false): string => {
    const node = nodeMap.get(nodeId)
    if (!node || node.disabled) return "0"
    const visitKey = `${nodeId}:${fromPortId || "*"}`
    if (visiting.has(visitKey)) {
      diagnostics.push({ nodeId, level: "error", message: `节点 "${node.title}" 存在循环连线` })
      return "0"
    }
    visiting.add(visitKey)
    let result = "0"

    try {
      switch (node.nodeType) {
        case "point_bundle": {
          const items = node.data.bundleItems || []
          const idx = fromPortId?.startsWith("out_") ? Number(fromPortId.slice(4)) : 0
          const item = items[idx] || items[0]
          if (item) {
            result = item.alias ? `$${item.alias.trim()}` : `[${item.pointType}:${item.pointNo}]`
          }
          break
        }
        case "calc_block": {
          const rows = node.data.calcRows || []
          const idx = fromPortId?.startsWith("out_") ? Number(fromPortId.slice(4)) : 0
          const row = rows[idx] || rows[0]
          if (row) {
            result = row.varName ? `$${row.varName.trim()}` : "0"
          }
          break
        }
        case "pid_block": {
          const outVar = (node.data.pidOutVar || "agcPidOut").trim()
          result = fromPortId === "err" ? `$${outVar}Err` : `$${outVar}`
          break
        }
        case "droop_curve": {
          const outVar = (node.data.droopOutVar || "dfPower").trim()
          result = `$${outVar}`
          break
        }
        case "lookup_curve": {
          const outVar = (node.data.lookupOutVar || "curveY").trim()
          result = `$${outVar}`
          break
        }
        case "ramp_limit": {
          const outVar = (node.data.rampOutVar || "agcCmd").trim()
          result = fromPortId === "unit" ? `$${outVar}Unit` : `$${outVar}`
          break
        }
        case "time_schedule": {
          const outVar = (node.data.schedOutVar || "schedTarget").trim()
          result = `$${outVar}`
          break
        }
        case "selector_mux": {
          const outVar = (node.data.muxOutVar || "modeTarget").trim()
          result = `$${outVar}`
          break
        }
        case "math_scale": {
          const outVar = (node.data.scaleOutVar || "scaledVal").trim()
          result = `$${outVar}`
          break
        }
        case "state_flipflop": {
          const outVar = (node.data.latchOutVar || "latchState").trim()
          result = `$${outVar}`
          break
        }
        case "deadband_ctrl": {
          const outVar = (node.data.dbOutVar || "pcsTarget").trim()
          result = `$${outVar}`
          break
        }
        case "bms_zone": {
          const outVar = (node.data.bmsOutVar || "bmsRechP").trim()
          result = `$${outVar}`
          break
        }
        case "point_ref": {
          const tp = node.data.pointType || "yc"
          const no = Number(node.data.pointNo ?? 0)
          result = `[${tp}:${no}]`
          nodeBadges[node.id] = `${tp}:${no}`
          nodeExpressions[node.id] = getPointDisplay(tp, no)
          break
        }
        case "const_val": {
          const v = (node.data.constValue ?? "0").trim()
          result = v === "" ? "0" : v
          nodeBadges[node.id] = result
          nodeExpressions[node.id] = result
          break
        }
        case "var_ref": {
          const name = (node.data.varName || "").trim()
          result = name ? `$${name}` : "0"
          nodeBadges[node.id] = result
          nodeExpressions[node.id] = result
          break
        }
        case "var_def": {
          const inWire = getIncomingWires(node.id, "in")[0]
          const expr = inWire
            ? resolveValueExpr(inWire.fromNodeId, inWire.fromPortId, true)
            : (node.data.constValue || "0").trim() || "0"
          const name = (node.data.varName || "").trim()
          result = asRawFormula ? expr : name ? `$${name}` : expr
          break
        }
        case "math_op": {
          const op = node.data.operator || "+"
          const wA = getIncomingWires(node.id, "a")[0]
          const wB = getIncomingWires(node.id, "b")[0]
          const left = wA ? resolveValueExpr(wA.fromNodeId, wA.fromPortId) : "0"
          const right = wB ? resolveValueExpr(wB.fromNodeId, wB.fromPortId) : (node.data.inlineB ?? "0").trim() || "0"
          result = `(${left} ${op} ${right})`
          nodeBadges[node.id] = op
          nodeExpressions[node.id] = result
          break
        }
        case "math_func": {
          const fn = node.data.funcName || "ABS"
          const wA = getIncomingWires(node.id, "a")[0]
          const wB = getIncomingWires(node.id, "b")[0]
          const argA = wA ? resolveValueExpr(wA.fromNodeId, wA.fromPortId) : "0"
          const argB = wB
            ? resolveValueExpr(wB.fromNodeId, wB.fromPortId)
            : (node.data.inlineParam2 ?? "0").trim() || "0"
          const argC = (node.data.inlineParam3 ?? "0").trim() || "0"
          if (fn === "RANDOM") result = "RANDOM()"
          else if (fn === "SUM")
            result = `SUM(${node.data.sumType ?? 0}, ${node.data.sumStart ?? 0}, ${node.data.sumEnd ?? 5})`
          else if (["POW", "MIN", "MAX"].includes(fn)) result = `${fn}(${argA}, ${argB})`
          else if (fn === "IF") result = `IF(${argA}, ${argB}, ${argC})`
          else result = `${fn}(${argA})`
          nodeBadges[node.id] = `${fn}()`
          nodeExpressions[node.id] = result
          break
        }
        case "expr_box": {
          result = (node.data.exprContent || "").trim() || "0"
          nodeBadges[node.id] = "公式"
          nodeExpressions[node.id] = result
          break
        }
        case "compare": {
          const op = node.data.compareOp || ">"
          const wA = getIncomingWires(node.id, "a")[0]
          const wB = getIncomingWires(node.id, "b")[0]
          const left = wA ? resolveValueExpr(wA.fromNodeId, wA.fromPortId) : "0"
          const right = wB
            ? resolveValueExpr(wB.fromNodeId, wB.fromPortId)
            : (node.data.compareRight ?? "0").trim() || "0"
          result = `${left} ${op} ${right}`
          nodeExpressions[node.id] = result
          break
        }
        case "condition_out": {
          const wIn = getIncomingWires(node.id, "in")[0]
          result = wIn ? resolveValueExpr(wIn.fromNodeId, wIn.fromPortId) : (node.data.exprContent || "").trim() || ""
          nodeExpressions[node.id] = result
          break
        }
        default:
          result = "0"
      }
    } finally {
      visiting.delete(visitKey)
    }
    return result
  }

  // 标记旁路停用节点
  nodes
    .filter((n) => n.disabled)
    .forEach((n) => {
      nodeBadges[n.id] = "旁路"
      nodeExpressions[n.id] = "节点已旁路停用，编译时跳过"
    })

  // ==================== 1. 注册变量类节点（真正拓扑排序 + 坐标兜底） ====================
  const VAR_PRODUCER_TYPES = new Set([
    "point_bundle",
    "var_def",
    "calc_block",
    "math_scale",
    "state_flipflop",
    "pid_block",
    "droop_curve",
    "lookup_curve",
    "ramp_limit",
    "time_schedule",
    "selector_mux",
    "deadband_ctrl",
    "bms_zone"
  ])

  const rawVarProducers = nodes.filter((n) => !n.disabled && VAR_PRODUCER_TYPES.has(n.nodeType))
  const producerIds = new Set(rawVarProducers.map((n) => n.id))

  // 建立上游依赖拓扑图（含连线依赖）
  const depsMap = new Map<string, Set<string>>()
  const revDepsMap = new Map<string, Set<string>>()
  rawVarProducers.forEach((n) => {
    depsMap.set(n.id, new Set())
    revDepsMap.set(n.id, new Set())
  })

  const findUpstreamProducers = (startId: string, seen = new Set<string>()): string[] => {
    if (seen.has(startId)) return []
    seen.add(startId)
    const found: string[] = []
    for (const w of getIncomingWires(startId)) {
      if (producerIds.has(w.fromNodeId)) {
        found.push(w.fromNodeId)
      } else {
        found.push(...findUpstreamProducers(w.fromNodeId, seen))
      }
    }
    return found
  }

  for (const n of rawVarProducers) {
    const upstreams = findUpstreamProducers(n.id)
    for (const upId of upstreams) {
      if (upId !== n.id) {
        depsMap.get(n.id)!.add(upId)
        revDepsMap.get(upId)!.add(n.id)
      }
    }
  }

  const varProducerNodes: LogicNode[] = []
  const queue = rawVarProducers
    .filter((n) => (depsMap.get(n.id)?.size || 0) === 0)
    .sort((a, b) => a.x - b.x || a.y - b.y)
  const visitedTopo = new Set<string>()

  while (queue.length > 0) {
    const cur = queue.shift()!
    if (visitedTopo.has(cur.id)) continue
    visitedTopo.add(cur.id)
    varProducerNodes.push(cur)

    for (const downId of revDepsMap.get(cur.id) || []) {
      const depSet = depsMap.get(downId)
      if (depSet) {
        depSet.delete(cur.id)
        if (depSet.size === 0) {
          const downNode = nodeMap.get(downId)
          if (downNode) {
            queue.push(downNode)
            queue.sort((a, b) => a.x - b.x || a.y - b.y)
          }
        }
      }
    }
  }

  // 若存在环路，把剩余未入队节点按坐标顺序补全（循环会在 resolveValueExpr 中报错）
  if (varProducerNodes.length < rawVarProducers.length) {
    rawVarProducers
      .filter((n) => !visitedTopo.has(n.id))
      .sort((a, b) => a.x - b.x || a.y - b.y)
      .forEach((n) => varProducerNodes.push(n))
  }

  for (const node of varProducerNodes) {
    if (node.nodeType === "point_bundle") {
      const items = node.data.bundleItems || []
      if (items.length === 0) {
        diagnostics.push({ nodeId: node.id, level: "warning", message: `采集组 "${node.title}" 尚未添加测点变量` })
      }
      items.forEach((item) => {
        const expr = `[${item.pointType}:${Number(item.pointNo ?? 0)}]`
        registerVar(node.id, item.alias, expr, item.desc || getPointDisplay(item.pointType, item.pointNo))
      })
      nodeBadges[node.id] = `${items.length}点`
      nodeExpressions[node.id] = items.map((i) => `$${i.alias}=[${i.pointType}:${i.pointNo}]`).join(" · ")
    } else if (node.nodeType === "var_def") {
      const inWire = getIncomingWires(node.id, "in")[0]
      const expr = inWire
        ? resolveValueExpr(inWire.fromNodeId, inWire.fromPortId)
        : (node.data.constValue || "0").trim() || "0"
      const name = (node.data.varName || "").trim()
      registerVar(node.id, name, expr, node.data.varDesc || "")
      nodeBadges[node.id] = name ? `$${name}` : "$var"
      nodeExpressions[node.id] = `${name || "?"} = ${expr}`
    } else if (node.nodeType === "calc_block") {
      const tokens: Record<string, string> = {}
      ;(node.data.calcInputs || []).forEach((inp, idx) => {
        const w = getIncomingWires(node.id, inp.portId)[0]
        const val = w ? resolveValueExpr(w.fromNodeId, w.fromPortId) : (inp.defaultExpr || "0").trim() || "0"
        tokens[inp.portId] = val
        tokens[inp.label] = val
        tokens[`IN${idx + 1}`] = val
      })
      const rows = node.data.calcRows || []
      const previews: string[] = []
      rows.forEach((r) => {
        const expanded = substituteInputTokens((r.expression || "0").trim(), tokens)
        registerVar(node.id, r.varName, expanded, r.desc || node.title)
        if (r.varName) {
          tokens[r.varName] = `$${r.varName}`
          previews.push(`$${r.varName}=${expanded}`)
        }
      })
      nodeBadges[node.id] = `${rows.length}式`
      nodeExpressions[node.id] = previews.join(" | ") || "(空公式)"
    } else if (node.nodeType === "pid_block") {
      const wSp = getIncomingWires(node.id, "sp")[0]
      const wPv = getIncomingWires(node.id, "pv")[0]
      const sp = wSp
        ? resolveValueExpr(wSp.fromNodeId, wSp.fromPortId)
        : (node.data.pidSpDefault || "[yc:4]").trim() || "0"
      const pv = wPv
        ? resolveValueExpr(wPv.fromNodeId, wPv.fromPortId)
        : (node.data.pidPvDefault || "[yc:0]").trim() || "0"
      const outVar = (node.data.pidOutVar || "agcPidOut").trim()
      const kp = (node.data.pidKp || "0.7").trim()
      const db = (node.data.pidDeadband || "10").trim()
      const min = (node.data.pidMin || "0").trim()
      const max = (node.data.pidMax || "2000").trim()

      const diff = formatSub(sp, pv)
      const errExpr = `(${diff})`
      registerVar(node.id, `${outVar}Err`, errExpr, `${node.title} 偏差`)
      const outExpr = `MIN(MAX(IF(ABS(${diff}) > ${db}, ${pv} + (${diff}) * ${kp}, ${pv}), ${min}), ${max})`
      registerVar(node.id, outVar, outExpr, `${node.title} PID输出`)
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = `SP=${sp} PV=${pv} Kp=${kp} [${min}..${max}]`
    } else if (node.nodeType === "droop_curve") {
      const wMeas = getIncomingWires(node.id, "meas")[0]
      const wBase = getIncomingWires(node.id, "base")[0]
      const meas = wMeas
        ? resolveValueExpr(wMeas.fromNodeId, wMeas.fromPortId)
        : (node.data.droopMeasDefault || "[yc:5]").trim() || "[yc:5]"
      const base = wBase ? resolveValueExpr(wBase.fromNodeId, wBase.fromPortId) : (node.data.droopRated || "50").trim()
      const outVar = (node.data.droopOutVar || "dfPower").trim()
      const dbPos = (node.data.droopDbPos || "0.03").trim()
      const dbNeg = (node.data.droopDbNeg || "-0.03").trim()
      const gain = (node.data.droopGain || "1200").trim()
      const max = (node.data.droopMax || "300").trim()
      const min = (node.data.droopMin || "-300").trim()

      const diff = formatSub(meas, base)
      const posRef = formatAdd(base, dbPos)
      const negRef = formatAdd(base, dbNeg)
      const deltaExpr = `IF((${diff}) > ${dbPos}, MAX(MIN((${posRef} - ${meas}) * ${gain}, ${max}), ${min}), IF((${diff}) < ${dbNeg}, MAX(MIN((${negRef} - ${meas}) * ${gain}, ${max}), ${min}), 0))`
      registerVar(node.id, outVar, deltaExpr, node.data.droopMode === "qu" ? "AVC无功下垂" : "一次调频下垂")
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = `测点=${meas} 基准=${base} 死区[${dbNeg},${dbPos}]`
    } else if (node.nodeType === "lookup_curve") {
      const wX = getIncomingWires(node.id, "x")[0]
      const xExpr = wX
        ? resolveValueExpr(wX.fromNodeId, wX.fromPortId)
        : (node.data.lookupXDefault || "[yc:3]").trim() || "[yc:3]"
      const outVar = (node.data.lookupOutVar || "curveY").trim()
      const rawPts = (node.data.lookupPoints || [])
        .map((p) => ({ x: (p.x || "0").trim(), y: (p.y || "0").trim(), numX: Number(p.x) }))
        .filter((p) => p.x !== "" && p.y !== "")
      const sortedPts = rawPts.every((p) => Number.isFinite(p.numX))
        ? [...rawPts].sort((a, b) => a.numX - b.numX)
        : rawPts

      let curveExpr = "0"
      if (sortedPts.length === 1) {
        curveExpr = sortedPts[0].y
      } else if (sortedPts.length >= 2) {
        curveExpr = sortedPts[sortedPts.length - 1].y
        for (let i = sortedPts.length - 2; i >= 0; i--) {
          const p0 = sortedPts[i]
          const p1 = sortedPts[i + 1]
          const dxNum = Number(p1.x) - Number(p0.x)
          const dyNum = Number(p1.y) - Number(p0.y)
          let segExpr = p0.y
          if (Number.isFinite(dxNum) && Number.isFinite(dyNum)) {
            if (Math.abs(dxNum) < 1e-9) {
              segExpr = p1.y
            } else {
              const slope = Number((dyNum / dxNum).toFixed(4))
              segExpr =
                slope === 0 ? p0.y : `${p0.y} + (${formatSub(xExpr, p0.x)}) * ${slope < 0 ? `(${slope})` : slope}`
            }
          } else {
            segExpr = `${p0.y} + (${formatSub(xExpr, p0.x)}) * ((${formatSub(p1.y, p0.y)}) / (${formatSub(p1.x, p0.x)}))`
          }
          curveExpr = `IF(${xExpr} <= ${p1.x}, ${segExpr}, ${curveExpr})`
        }
        curveExpr = `IF(${xExpr} <= ${sortedPts[0].x}, ${sortedPts[0].y}, ${curveExpr})`
      } else {
        diagnostics.push({ nodeId: node.id, level: "warning", message: `折线查表 "${node.title}" 至少需要 2 个拐点` })
      }
      registerVar(node.id, outVar, curveExpr, `${node.title} 分段线性查表`)
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = `${sortedPts.length}段曲线 (${xExpr})`
    } else if (node.nodeType === "ramp_limit") {
      const wTarget = getIncomingWires(node.id, "target")[0]
      const wCurr = getIncomingWires(node.id, "curr")[0]
      const target = wTarget
        ? resolveValueExpr(wTarget.fromNodeId, wTarget.fromPortId)
        : (node.data.rampTargetDefault || "1000").trim() || "0"
      const curr = wCurr
        ? resolveValueExpr(wCurr.fromNodeId, wCurr.fromPortId)
        : (node.data.rampCurrDefault || "[yc:0]").trim() || "0"
      const outVar = (node.data.rampOutVar || "agcCmd").trim()
      const upStep = (node.data.rampUpStep || "80").trim().replace(/^[+-]/, "") || "80"
      const downStep = (node.data.rampDownStep || "80").trim()
      const min = (node.data.rampMin || "0").trim()
      const max = (node.data.rampMax || "50000").trim()
      const unitCount = (node.data.unitCount || "1").trim() || "1"
      const unitFactor = (node.data.unitFactor || "1").trim() || "1"

      const diff = formatSub(target, curr)
      const negDown = formatNeg(downStep)
      const rampExpr = `MIN(MAX(${curr} + MIN(MAX(${diff}, ${negDown}), ${upStep}), ${min}), ${max})`
      registerVar(node.id, outVar, rampExpr, `${node.title} 爬坡限幅`)

      const unitWired = getOutgoingWires(node.id, "unit").length > 0
      if (unitWired || Number(unitCount) > 1) {
        registerVar(node.id, `${outVar}Unit`, `($${outVar} / ${unitCount}) * ${unitFactor}`, `${node.title} 单机分配`)
      }
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = `爬坡[${negDown}/+${upStep}] 台数=${unitCount}`
    } else if (node.nodeType === "time_schedule") {
      const wIn = getIncomingWires(node.id, "in1")[0]
      const inExpr = wIn ? resolveValueExpr(wIn.fromNodeId, wIn.fromPortId) : "0"
      const tokens: Record<string, string> = { in1: inExpr, IN1: inExpr }
      const rows = node.data.schedRows || []
      let expr = substituteInputTokens((node.data.schedDefaultExpr || "0").trim() || "0", tokens)
      for (let i = rows.length - 1; i >= 0; i--) {
        const cond = substituteInputTokens((rows[i].condExpr || "0").trim() || "0", tokens)
        const outVal = substituteInputTokens((rows[i].outputExpr || "0").trim() || "0", tokens)
        expr = `IF(${cond}, ${outVal}, ${expr})`
      }
      const outVar = (node.data.schedOutVar || "schedTarget").trim()
      registerVar(node.id, outVar, expr, `${node.title} 时段计划`)
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = `${rows.length}段计划 -> $${outVar}`
    } else if (node.nodeType === "selector_mux") {
      const tokens: Record<string, string> = {}
      ;["v1", "v2", "v3"].forEach((pid, idx) => {
        const w = getIncomingWires(node.id, pid)[0]
        const val = w ? resolveValueExpr(w.fromNodeId, w.fromPortId) : "0"
        tokens[pid] = val
        tokens[`V${idx + 1}`] = val
      })
      const branches = node.data.muxBranches || []
      let expr = substituteInputTokens((node.data.muxDefaultExpr || "{v2}").trim() || "0", tokens)
      for (let i = branches.length - 1; i >= 0; i--) {
        const cond = substituteInputTokens((branches[i].condExpr || "0").trim() || "0", tokens)
        const val = substituteInputTokens((branches[i].valExpr || "0").trim() || "0", tokens)
        expr = `IF(${cond}, ${val}, ${expr})`
      }
      const outVar = (node.data.muxOutVar || "modeTarget").trim()
      registerVar(node.id, outVar, expr, `${node.title} 模式切换`)
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = `${branches.length}分支切换 -> $${outVar}`
    } else if (node.nodeType === "math_scale") {
      const wIn = getIncomingWires(node.id, "in")[0]
      const inExpr = wIn
        ? resolveValueExpr(wIn.fromNodeId, wIn.fromPortId)
        : (node.data.scaleInDefault || "[yc:0]").trim() || "0"
      const inMin = (node.data.scaleInMin || "0").trim() || "0"
      const inMax = (node.data.scaleInMax || "100").trim() || "100"
      const outMin = (node.data.scaleOutMin || "0").trim() || "0"
      const outMax = (node.data.scaleOutMax || "5000").trim() || "5000"
      const outVar = (node.data.scaleOutVar || "scaledVal").trim()

      const inSpanNum = Number(inMax) - Number(inMin)
      const outSpanNum = Number(outMax) - Number(outMin)
      let mappedExpr = outMin
      if (Number.isFinite(inSpanNum) && Number.isFinite(outSpanNum) && Math.abs(inSpanNum) > 1e-9) {
        const ratio = Number((outSpanNum / inSpanNum).toFixed(4))
        mappedExpr = `${outMin} + (${formatSub(inExpr, inMin)}) * ${ratio < 0 ? `(${ratio})` : ratio}`
      } else {
        mappedExpr = `${outMin} + (${formatSub(inExpr, inMin)}) * ((${formatSub(outMax, outMin)}) / (${formatSub(inMax, inMin)}))`
      }

      if (node.data.scaleClamp !== false) {
        const loNum = Number(outMin)
        const hiNum = Number(outMax)
        const loStr = Number.isFinite(loNum) && Number.isFinite(hiNum) ? String(Math.min(loNum, hiNum)) : outMin
        const hiStr = Number.isFinite(loNum) && Number.isFinite(hiNum) ? String(Math.max(loNum, hiNum)) : outMax
        mappedExpr = `MIN(MAX(${mappedExpr}, ${loStr}), ${hiStr})`
      }

      if (node.data.scaleRound === "round") mappedExpr = `ROUND(${mappedExpr})`
      else if (node.data.scaleRound === "floor") mappedExpr = `FLOOR(${mappedExpr})`
      else if (node.data.scaleRound === "ceil") mappedExpr = `CEIL(${mappedExpr})`

      registerVar(node.id, outVar, mappedExpr, `${node.title} 标度缩放`)
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = `[${inMin}~${inMax}] → [${outMin}~${outMax}]`
    } else if (node.nodeType === "state_flipflop") {
      const outVar = (node.data.latchOutVar || "latchState").trim()
      const mode = node.data.latchMode || "threshold"
      const pt = (node.data.latchPointToken || "[yc:5]").trim() || "[yc:5]"
      const setVal = (node.data.latchSetVal || "20").trim() || "20"
      const resetVal = (node.data.latchResetVal || "90").trim() || "90"
      const setExpr =
        mode === "threshold" ? `${pt} < ${setVal}` : (node.data.latchSetExpr || "[yx:1] == 1").trim() || "[yx:1] == 1"
      const resetExpr =
        mode === "threshold"
          ? `${pt} > ${resetVal}`
          : (node.data.latchResetExpr || "[yx:2] == 1").trim() || "[yx:2] == 1"
      const stateExpr = `IF(${setExpr}, 1, IF(${resetExpr}, 0, 0))`
      registerVar(node.id, outVar, stateExpr, `${node.title} 记忆开关状态`)
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = mode === "threshold" ? `<${setVal} 开 · >${resetVal} 关` : `双条件记忆开关`
    } else if (node.nodeType === "deadband_ctrl") {
      const wSys = getIncomingWires(node.id, "sysP")[0]
      const wLim = getIncomingWires(node.id, "limit")[0]
      const sysP = wSys ? resolveValueExpr(wSys.fromNodeId, wSys.fromPortId) : (node.data.dbSysPoint || "[yc:1]").trim()
      const limit = wLim
        ? resolveValueExpr(wLim.fromNodeId, wLim.fromPortId)
        : (node.data.dbLimitExpr || "[yc:2]").trim()
      const margin = (node.data.dbMarginExpr || "[yc:3]").trim() || "50"
      const currPcs = (node.data.dbCurrPcsExpr || "[yc:4]").trim() || "0"
      const kp = (node.data.dbKp || "1").trim() || "1"
      const minOut = (node.data.dbMinOut || "-500").trim() || "-500"
      const maxOut = (node.data.dbMaxOut || "500").trim() || "500"
      const outVar = (node.data.dbOutVar || "pcsTarget").trim()
      const baseTarget = formatSub(limit, margin)
      const targetExpr =
        node.data.dbCalcMode === "closed_loop"
          ? `MIN(MAX(${currPcs} + ((${baseTarget}) - ${sysP}) * ${kp}, ${minOut}), ${maxOut})`
          : `MIN(MAX(${baseTarget}, ${minOut}), ${maxOut})`
      registerVar(node.id, outVar, targetExpr, `${node.title} 死区调功目标`)
      nodeBadges[node.id] = `$${outVar}`
      nodeExpressions[node.id] = `目标=(${baseTarget}) 死区±${node.data.dbDeadband || "5"}`
    } else if (node.nodeType === "bms_zone") {
      const wVolt = getIncomingWires(node.id, "volt")[0]
      const wSoc = getIncomingWires(node.id, "soc")[0]
      const volt = wVolt
        ? resolveValueExpr(wVolt.fromNodeId, wVolt.fromPortId)
        : (node.data.bmsVoltToken || "[yc:5]").trim()
      const soc = wSoc ? resolveValueExpr(wSoc.fromNodeId, wSoc.fromPortId) : (node.data.bmsSocToken || "[yc:6]").trim()
      const sw = (node.data.bmsModeSwitchExpr || "[yx:11] == 1").trim() || "[yx:11] == 1"
      const outVar = (node.data.bmsOutVar || "bmsRechP").trim()
      const chgCutV = (node.data.bmsChgCutV || "820").trim() || "820"
      const disCutV = (node.data.bmsDisCutV || "680").trim() || "680"
      const rechV = (node.data.bmsRechV || "650").trim() || "650"
      const chgCutSoc = (node.data.bmsChgCutSoc || "95").trim() || "95"
      const disCutSoc = (node.data.bmsDisCutSoc || "15").trim() || "15"
      const rechSoc = (node.data.bmsRechSoc || "10").trim() || "10"
      const rated = (node.data.bmsRatedPower || "500").trim() || "500"
      const pct = (node.data.bmsRechPct || "10").trim() || "10"
      const sign = node.data.bmsChgSign === 1 ? "" : "-"

      registerVar(node.id, `${outVar}Meas`, `IF(${sw}, ${volt}, ${soc})`, `${node.title} 电压/SOC选通测量`)
      registerVar(node.id, `${outVar}ChgHi`, `IF(${sw}, ${chgCutV}, ${chgCutSoc})`, `${node.title} 充电截止阈值`)
      registerVar(node.id, `${outVar}DisLo`, `IF(${sw}, ${disCutV}, ${disCutSoc})`, `${node.title} 放电截止阈值`)
      registerVar(node.id, `${outVar}RechLo`, `IF(${sw}, ${rechV}, ${rechSoc})`, `${node.title} 强制回充阈值`)
      registerVar(node.id, outVar, `${sign}(${rated} * (${pct} / 100))`, `${node.title} 强充目标(${pct}%额定)`)
      nodeBadges[node.id] = `4区|$${outVar}`
      nodeExpressions[node.id] = `电压/SOC双模 → 10%回充=${sign}${((Number(rated) || 0) * (Number(pct) || 0)) / 100}`
    }
  }

  // 校验 var_ref & 预渲染基础节点
  nodes
    .filter((n) => !n.disabled && n.nodeType === "var_ref")
    .forEach((node) => {
      const name = (node.data.varName || "").trim()
      if (!name || !varNameSet.has(name)) {
        diagnostics.push({
          nodeId: node.id,
          level: "warning",
          message: `变量引用 "$${name || "?"}" 尚未定义`
        })
      }
      nodeBadges[node.id] = `$${name || "?"}`
      nodeExpressions[node.id] = `$${name || "?"}`
    })

  nodes
    .filter((n) => !n.disabled && ["point_ref", "const_val", "math_op", "math_func", "expr_box"].includes(n.nodeType))
    .forEach((n) => resolveValueExpr(n.id))

  // ==================== 2. 条件注册 helper ====================
  const registerConditionEntry = (
    nodeId: string,
    key: string,
    content: string,
    isbool: 0 | 1,
    duration: number,
    iskeep: 0 | 1
  ): number => {
    if (condIndexByKey.has(key)) return condIndexByKey.get(key)!
    const idx = conditions.length
    conditions.push({
      id: 1700000001000 + idx + 1,
      content: content || "0",
      isbool,
      duration: Number(duration || 0),
      iskeep
    })
    condOwnerMap.set(idx, nodeId)
    condIndexByKey.set(key, idx)
    return idx
  }

  // 预先按 Y/X 顺序注册所有 cond_matrix、condition_out 与 timer_edge
  nodes
    .filter((n) => !n.disabled && n.nodeType === "cond_matrix")
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((node) => {
      const tokens: Record<string, string> = {}
      ;(node.inputs || []).forEach((inp, idx) => {
        const w = getIncomingWires(node.id, inp.id)[0]
        const val = w ? resolveValueExpr(w.fromNodeId, w.fromPortId) : "0"
        tokens[inp.id] = val
        tokens[inp.label] = val
        tokens[`IN${idx + 1}`] = val
      })
      const rows = node.data.condRows || []
      const cTags: string[] = []
      rows.forEach((r, idx) => {
        const content = substituteInputTokens((r.content || "").trim(), tokens)
        if (!content) {
          diagnostics.push({
            nodeId: node.id,
            level: "error",
            message: `条件矩阵 "${node.title}" 第 ${idx + 1} 行判据为空`
          })
        }
        const cIdx = registerConditionEntry(
          node.id,
          `${node.id}:row_${idx}`,
          content,
          r.isbool ?? 1,
          r.duration ?? 0,
          r.iskeep ?? 1
        )
        cTags.push(`C${cIdx}`)
      })
      if (node.data.combineMode === "CUSTOM" && node.data.customLogic) {
        const refs = node.data.customLogic.match(/#(\d+)/g) || []
        for (const ref of refs) {
          const idxNum = Number(ref.slice(1))
          if (idxNum < 1 || idxNum > rows.length) {
            diagnostics.push({
              nodeId: node.id,
              level: "error",
              message: `条件矩阵 "${node.title}" 自定义组合式引用了不存在的行 ${ref}`
            })
          }
        }
      }
      nodeBadges[node.id] =
        cTags.length > 0 ? `${cTags[0]}${cTags.length > 1 ? `..C${conditions.length - 1}` : ""}` : "空矩阵"
      nodeExpressions[node.id] =
        rows.length > 4
          ? `共 ${rows.length} 条判据 (${cTags[0]}..${cTags[cTags.length - 1]})`
          : rows.map((r, idx) => `${cTags[idx]}:${r.label || r.content}`).join(" | ") || "(未配置判据)"
    })

  nodes
    .filter((n) => !n.disabled && n.nodeType === "condition_out")
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((node) => {
      const wIn = getIncomingWires(node.id, "in")[0]
      const content = wIn ? resolveValueExpr(wIn.fromNodeId, wIn.fromPortId) : (node.data.exprContent || "").trim()
      const idx = registerConditionEntry(
        node.id,
        node.id,
        content,
        node.data.isbool ?? 1,
        node.data.duration ?? 1000,
        node.data.iskeep ?? 1
      )
      nodeBadges[node.id] = `C${idx}`
      nodeExpressions[node.id] = content || "(未连接)"
    })

  // ==================== 3. 解析任意条件链为 C0 && (C1 || !C2) ====================
  const gateVisiting = new Set<string>()
  const resolveConditionLogic = (nodeId: string, fromPortId?: string): string => {
    const node = nodeMap.get(nodeId)
    if (!node || node.disabled) return ""

    if (node.nodeType === "cond_matrix") {
      const rows = node.data.condRows || []
      const cRefs = rows.map((_, idx) => `C${condIndexByKey.get(`${node.id}:row_${idx}`) ?? 0}`)
      if (cRefs.length === 0) return ""
      const mode = node.data.combineMode || "AND"
      if (mode === "OR") return cRefs.join(" || ")
      if (mode === "CUSTOM" && node.data.customLogic) {
        return node.data.customLogic.replace(/#(\d+)/g, (_, numStr) => {
          const i = Number(numStr) - 1
          return cRefs[i] ?? "C0"
        })
      }
      return cRefs.join(" && ")
    }

    if (node.nodeType === "timer_edge") {
      const wIn = getIncomingWires(node.id, "in")[0]
      const dur = Number(node.data.timerDuration ?? 2000)
      const iskeep: 0 | 1 = node.data.timerMode === "once" ? 0 : 1
      const isbool: 0 | 1 = node.data.timerIsBool ?? 1
      let content = (node.data.timerCondDefault || "[yx:0] == 1").trim()
      if (wIn) {
        const srcNode = nodeMap.get(wIn.fromNodeId)
        if (
          srcNode &&
          [
            "cond_matrix",
            "hysteresis_cmp",
            "logic_gate",
            "compare",
            "condition_out",
            "timer_edge",
            "droop_curve"
          ].includes(srcNode.nodeType)
        ) {
          // 若上游本身已是条件链，展开底层布尔表达式或沿用连线条件
          const upExpr = resolveConditionLogic(wIn.fromNodeId, wIn.fromPortId)
          if (/^C(\d+)$/.test(upExpr)) {
            const upIdx = Number(upExpr.slice(1))
            content = conditions[upIdx]?.content || content
          } else if (upExpr) {
            return upExpr
          }
        } else {
          content = resolveValueExpr(wIn.fromNodeId, wIn.fromPortId)
        }
      }
      const idx = registerConditionEntry(node.id, `${node.id}:timer`, content, isbool, dur, iskeep)
      nodeBadges[node.id] = `C${idx}`
      nodeExpressions[node.id] = `${content} · ${iskeep ? "持续" : "瞬时"}${dur}ms`
      return `C${idx}`
    }

    if (node.nodeType === "hysteresis_cmp") {
      const wIn = getIncomingWires(node.id, "in")[0]
      const defaultIn = (node.data.hystInputDefault || "").trim()
      const inExpr = wIn ? resolveValueExpr(wIn.fromNodeId, wIn.fromPortId) : defaultIn || "0"
      if (!wIn && !defaultIn) {
        diagnostics.push({
          nodeId: node.id,
          level: "warning",
          message: `滞回比较 "${node.title}" 请直接绑定测点或连接输入`
        })
      }
      const hi = (node.data.hiLimit || "90").trim()
      const lo = (node.data.loLimit || "15").trim()
      const dur = Number(node.data.duration ?? 1000)
      const isbool = node.data.isbool ?? 0
      const iskeep = node.data.iskeep ?? 1
      if (fromPortId === "lo") {
        const idx = registerConditionEntry(node.id, `${node.id}:lo`, `${inExpr} < ${lo}`, isbool, dur, iskeep)
        nodeBadges[node.id] = `C${idx}`
        return `C${idx}`
      }
      if (fromPortId === "ok") {
        const idxLo = registerConditionEntry(node.id, `${node.id}:ok_lo`, `${inExpr} >= ${lo}`, isbool, dur, iskeep)
        const idxHi = registerConditionEntry(node.id, `${node.id}:ok_hi`, `${inExpr} <= ${hi}`, isbool, dur, iskeep)
        nodeBadges[node.id] = `C${idxLo}&&C${idxHi}`
        return `C${idxLo} && C${idxHi}`
      }
      const idx = registerConditionEntry(node.id, `${node.id}:hi`, `${inExpr} > ${hi}`, isbool, dur, iskeep)
      nodeBadges[node.id] = `C${idx}`
      return `C${idx}`
    }

    if (node.nodeType === "droop_curve" && fromPortId === "act") {
      const wMeas = getIncomingWires(node.id, "meas")[0]
      const wBase = getIncomingWires(node.id, "base")[0]
      const meas = wMeas
        ? resolveValueExpr(wMeas.fromNodeId, wMeas.fromPortId)
        : (node.data.droopMeasDefault || "[yc:5]").trim() || "[yc:5]"
      const base = wBase ? resolveValueExpr(wBase.fromNodeId, wBase.fromPortId) : (node.data.droopRated || "50").trim()
      const dbPos = (node.data.droopDbPos || "0.03").trim()
      const diff = formatSub(meas, base)
      const idx = registerConditionEntry(
        node.id,
        `${node.id}:act`,
        `ABS(${diff}) > ${dbPos}`,
        0,
        Number(node.data.droopDuration ?? 200),
        1
      )
      return `C${idx}`
    }

    if (node.nodeType === "condition_out") {
      const idx = condIndexByKey.get(node.id) ?? 0
      return `C${idx}`
    }

    if (node.nodeType === "compare") {
      const expr = resolveValueExpr(node.id)
      const idx = registerConditionEntry(
        node.id,
        node.id,
        expr,
        node.data.isbool ?? 0,
        node.data.duration ?? 1000,
        node.data.iskeep ?? 1
      )
      nodeBadges[node.id] = `C${idx}`
      return `C${idx}`
    }

    if (node.nodeType === "event_if_then") {
      const idx = condIndexByKey.get(`${node.id}:if_true`)
      if (idx !== undefined) return `C${idx}`
      const pt = (node.data.ifPointToken || "[yc:0]").trim() || "[yc:0]"
      const op = node.data.ifOp || ">"
      const thr = (node.data.ifThreshold || "0").trim() || "0"
      const isChange = op === "changed"
      const expr = isChange ? pt : `${pt} ${op} ${thr}`
      const isbool: 0 | 1 = isChange ? 0 : op === "==" || op === "!=" ? 1 : 0
      const iskeep: 0 | 1 = isChange ? 0 : (node.data.ifKeepMode ?? 1)
      const cIdx = registerConditionEntry(
        node.id,
        `${node.id}:if_true`,
        expr,
        isbool,
        Number(node.data.ifDurationMs ?? 1000),
        iskeep
      )
      return `C${cIdx}`
    }

    if (node.nodeType === "state_flipflop") {
      const mode = node.data.latchMode || "threshold"
      const pt = (node.data.latchPointToken || "[yc:5]").trim() || "[yc:5]"
      const setVal = (node.data.latchSetVal || "20").trim() || "20"
      const resetVal = (node.data.latchResetVal || "90").trim() || "90"
      const wSet = getIncomingWires(node.id, "setIn")[0]
      const wReset = getIncomingWires(node.id, "resetIn")[0]
      const dur = Number(node.data.latchDuration ?? 500)
      if (fromPortId === "off") {
        const expr = wReset
          ? resolveValueExpr(wReset.fromNodeId, wReset.fromPortId)
          : mode === "threshold"
            ? `${pt} > ${resetVal}`
            : (node.data.latchResetExpr || "[yx:2] == 1").trim()
        const idx = registerConditionEntry(node.id, `${node.id}:reset`, expr, mode === "threshold" ? 0 : 1, dur, 1)
        return `C${idx}`
      }
      const expr = wSet
        ? resolveValueExpr(wSet.fromNodeId, wSet.fromPortId)
        : mode === "threshold"
          ? `${pt} < ${setVal}`
          : (node.data.latchSetExpr || "[yx:1] == 1").trim()
      const idx = registerConditionEntry(node.id, `${node.id}:set`, expr, mode === "threshold" ? 0 : 1, dur, 1)
      return `C${idx}`
    }

    if (node.nodeType === "edge_pulse") {
      const wIn = getIncomingWires(node.id, "in")[0]
      const srcExpr = wIn
        ? resolveValueExpr(wIn.fromNodeId, wIn.fromPortId)
        : (node.data.pulsePointToken || "[yx:0]").trim() || "[yx:0]"
      const edge = node.data.pulseEdge || "rise"
      const dur = Number(node.data.pulseDuration ?? 0)
      const content = edge === "rise" ? `${srcExpr} == 1` : edge === "fall" ? `${srcExpr} == 0` : srcExpr
      const isbool: 0 | 1 = edge === "change" ? 0 : 1
      const idx = registerConditionEntry(node.id, `${node.id}:pulse`, content, isbool, dur, 0)
      nodeBadges[node.id] = `C${idx}`
      nodeExpressions[node.id] =
        edge === "rise" ? `${srcExpr} 变1瞬间` : edge === "fall" ? `${srcExpr} 变0瞬间` : `${srcExpr} 变化瞬间`
      return `C${idx}`
    }

    if (node.nodeType === "watchdog_heartbeat") {
      const pt = (node.data.wdPointToken || "[yc:0]").trim() || "[yc:0]"
      const mode = node.data.wdMode || "freeze"
      const timeout = Number(node.data.wdTimeoutMs ?? 10000)
      const content = mode === "zero" ? `${pt} == 0` : pt
      const isbool: 0 | 1 = mode === "zero" ? 1 : 0
      const idx = registerConditionEntry(node.id, `${node.id}:wd`, content, isbool, timeout, 1)
      nodeBadges[node.id] = `C${idx}`
      nodeExpressions[node.id] = mode === "zero" ? `${pt}==0 超${timeout}ms` : `${pt} 无变化超${timeout}ms`
      return `C${idx}`
    }

    if (node.nodeType === "logic_gate") {
      if (gateVisiting.has(nodeId)) {
        diagnostics.push({ nodeId, level: "error", message: `逻辑门 "${node.title}" 存在循环连线` })
        return ""
      }
      gateVisiting.add(nodeId)
      const gateType = node.data.gateType || "AND"
      const inWires = getIncomingWires(node.id).sort((a, b) => a.toPortId.localeCompare(b.toPortId))
      const parts = inWires.map((w) => resolveConditionLogic(w.fromNodeId, w.fromPortId)).filter(Boolean)
      gateVisiting.delete(nodeId)

      let expr = ""
      if (parts.length === 0) {
        diagnostics.push({ nodeId: node.id, level: "warning", message: `逻辑门 "${node.title}" 未连接输入条件` })
      } else if (gateType === "NOT") {
        const first = parts[0]
        expr = /^C\d+$/.test(first) ? `!${first}` : `!(${first})`
      } else if (gateType === "OR") {
        expr = parts.join(" || ")
      } else if (gateType === "XOR" && parts.length >= 2) {
        const [a, b] = parts
        expr = `((${a}) && !(${b})) || (!(${a}) && (${b}))`
      } else {
        expr = parts.map((p) => (p.includes("||") ? `(${p})` : p)).join(" && ")
      }
      nodeBadges[node.id] = gateType
      nodeExpressions[node.id] = expr || "(待连接)"
      return expr
    }

    if (node.nodeType === "branch_gate") {
      if (gateVisiting.has(nodeId)) {
        diagnostics.push({ nodeId, level: "error", message: `步骤分流 "${node.title}" 存在循环连线` })
        return ""
      }
      gateVisiting.add(nodeId)
      const enWires = getIncomingWires(node.id, "en")
      const enParts = enWires.map((w) => resolveConditionLogic(w.fromNodeId, w.fromPortId)).filter(Boolean)
      gateVisiting.delete(nodeId)

      const rows = node.data.branchCondRows || []
      const cRefs = rows.map((r, idx) => {
        const content = (r.content || "").trim() || "0"
        const cIdx = registerConditionEntry(
          node.id,
          `${node.id}:b_${idx}`,
          content,
          r.isbool ?? 1,
          r.duration ?? 0,
          r.iskeep ?? 1
        )
        return `C${cIdx}`
      })
      if (cRefs.length === 0) return ""
      const joinOp = node.data.branchCombineMode === "OR" ? " || " : " && "
      const localLogic = cRefs.join(joinOp)
      const enLogic = enParts.map((p) => (p.includes("||") ? `(${p})` : p)).join(" && ")
      nodeBadges[node.id] = cRefs.join(node.data.branchCombineMode === "OR" ? "|" : "&")
      nodeExpressions[node.id] = rows.map((r) => r.label || r.content).join(joinOp) || "-"

      if (fromPortId === "no") {
        const negLocal = cRefs.length === 1 ? `!${cRefs[0]}` : `!(${localLogic})`
        return enLogic ? `${enLogic} && ${negLocal}` : negLocal
      }
      const posLocal = localLogic.includes("||") && Boolean(enLogic) ? `(${localLogic})` : localLogic
      return enLogic ? `${enLogic} && ${posLocal}` : localLogic
    }

    if (node.nodeType === "deadband_ctrl") {
      const wSys = getIncomingWires(node.id, "sysP")[0]
      const wLim = getIncomingWires(node.id, "limit")[0]
      const sysP = wSys ? resolveValueExpr(wSys.fromNodeId, wSys.fromPortId) : (node.data.dbSysPoint || "[yc:1]").trim()
      const limit = wLim
        ? resolveValueExpr(wLim.fromNodeId, wLim.fromPortId)
        : (node.data.dbLimitExpr || "[yc:2]").trim()
      const margin = (node.data.dbMarginExpr || "[yc:3]").trim() || "50"
      const currPcs = (node.data.dbCurrPcsExpr || "[yc:4]").trim() || "0"
      const deadband = (node.data.dbDeadband || "5").trim() || "5"
      const outVar = (node.data.dbOutVar || "pcsTarget").trim()
      const dur = Number(node.data.dbDurationMs ?? 500)

      if (fromPortId === "revAlarm") {
        const idx = registerConditionEntry(node.id, `${node.id}:rev`, `${sysP} > ${limit}`, 0, dur, 1)
        return `C${idx}`
      }
      const baseTarget = node.data.dbCalcMode === "closed_loop" ? `(${formatSub(limit, margin)})` : `$${outVar}`
      const measRef = node.data.dbCalcMode === "closed_loop" ? sysP : currPcs
      const idx = registerConditionEntry(
        node.id,
        `${node.id}:db`,
        `ABS(${formatSub(measRef, baseTarget)}) > ${deadband}`,
        0,
        dur,
        1
      )
      return `C${idx}`
    }

    if (node.nodeType === "bms_zone") {
      const outVar = (node.data.bmsOutVar || "bmsRechP").trim()
      const dur = Number(node.data.bmsDurationMs ?? 500)
      if (fromPortId === "onlyDis") {
        const idx = registerConditionEntry(node.id, `${node.id}:onlyDis`, `$${outVar}Meas > $${outVar}ChgHi`, 0, dur, 1)
        return `C${idx}`
      }
      if (fromPortId === "onlyChg") {
        const idx = registerConditionEntry(
          node.id,
          `${node.id}:onlyChg`,
          `$${outVar}Meas <= $${outVar}DisLo && $${outVar}Meas > $${outVar}RechLo`,
          0,
          dur,
          1
        )
        return `C${idx}`
      }
      if (fromPortId === "mustChg") {
        const idx = registerConditionEntry(
          node.id,
          `${node.id}:mustChg`,
          `$${outVar}Meas <= $${outVar}RechLo`,
          0,
          dur,
          1
        )
        return `C${idx}`
      }
      const idx = registerConditionEntry(
        node.id,
        `${node.id}:canBoth`,
        `$${outVar}Meas >= $${outVar}DisLo && $${outVar}Meas <= $${outVar}ChgHi`,
        0,
        dur,
        1
      )
      return `C${idx}`
    }

    const expr = resolveValueExpr(nodeId, fromPortId)
    const idx = registerConditionEntry(node.id, `${nodeId}:auto`, expr, 1, 0, 1)
    return `C${idx}`
  }

  // 预刷新 hysteresis_cmp、timer_edge、edge_pulse、watchdog_heartbeat、branch_gate、deadband_ctrl、bms_zone 与 logic_gate 展示信息
  nodes
    .filter((n) => !n.disabled && n.nodeType === "hysteresis_cmp")
    .forEach((n) => {
      const hi = n.data.hiLimit || "90"
      const lo = n.data.loLimit || "15"
      const src = n.data.hystInputDefault || "连线输入"
      nodeExpressions[n.id] = `${src} 下限<${lo} | 上限>${hi}`
      if (!nodeBadges[n.id]) nodeBadges[n.id] = "滞回"
      const outs = getOutgoingWires(n.id)
      outs.forEach((w) => resolveConditionLogic(n.id, w.fromPortId))
    })

  nodes.filter((n) => !n.disabled && n.nodeType === "branch_gate").forEach((n) => resolveConditionLogic(n.id, "yes"))
  nodes
    .filter((n) => !n.disabled && n.nodeType === "deadband_ctrl")
    .forEach((n) => {
      resolveConditionLogic(n.id, "needAdj")
      resolveConditionLogic(n.id, "revAlarm")
    })
  nodes
    .filter((n) => !n.disabled && n.nodeType === "bms_zone")
    .forEach((n) => {
      ;["canBoth", "onlyDis", "onlyChg", "mustChg"].forEach((pid) => resolveConditionLogic(n.id, pid))
    })
  nodes.filter((n) => !n.disabled && n.nodeType === "timer_edge").forEach((n) => resolveConditionLogic(n.id))
  nodes.filter((n) => !n.disabled && n.nodeType === "edge_pulse").forEach((n) => resolveConditionLogic(n.id))
  nodes.filter((n) => !n.disabled && n.nodeType === "watchdog_heartbeat").forEach((n) => resolveConditionLogic(n.id))
  nodes.filter((n) => !n.disabled && n.nodeType === "logic_gate").forEach((n) => resolveConditionLogic(n.id))

  // ==================== 4. 积木直达策略 (event_if_then / state_flipflop / sequence_step) + 群控 (dispatch_exec) ====================
  nodes
    .filter((n) => !n.disabled && n.nodeType === "event_if_then")
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((node) => {
      const wCond = getIncomingWires(node.id, "cond")[0]
      const wVal = getIncomingWires(node.id, "val")[0]
      const pt = (node.data.ifPointToken || "[yc:0]").trim() || "[yc:0]"
      const op = node.data.ifOp || ">"
      const thr = (node.data.ifThreshold || "0").trim() || "0"
      const isChange = op === "changed"
      const condContent = isChange ? pt : `${pt} ${op} ${thr}`
      const isbool: 0 | 1 = isChange ? 0 : op === "==" || op === "!=" ? 1 : 0
      const iskeep: 0 | 1 = isChange ? 0 : (node.data.ifKeepMode ?? 1)
      const cIdx = registerConditionEntry(
        node.id,
        `${node.id}:if_true`,
        condContent,
        isbool,
        Number(node.data.ifDurationMs ?? 1000),
        iskeep
      )
      const upCond = wCond ? resolveConditionLogic(wCond.fromNodeId, wCond.fromPortId) : ""
      const condLogic = upCond ? `C${cIdx} && (${upCond})` : `C${cIdx}`

      const valExpr = wVal
        ? resolveValueExpr(wVal.fromNodeId, wVal.fromPortId)
        : (node.data.thenValue ?? "100").trim() || "0"
      const thenPtType = Number(node.data.thenPointType ?? 4)
      const thenPtNo = String(node.data.thenPointNo ?? "0")
      const seqItems: RuleConfig["instructionSequence"] = []

      const jIdx = instructions.length
      instructions.push({
        id: 1700000002000 + jIdx + 1,
        point_type: thenPtType,
        pointNo: thenPtType === 5 ? "0" : thenPtNo,
        content: valExpr
      })
      insOwnerMap.set(jIdx, node.id)
      seqItems.push({
        id: 1700000003000 + configs.length * 1000 + 1,
        index: jIdx,
        interval_before: 0,
        interval_after: 0
      })

      const thenLog = (node.data.thenLog || "").trim()
      if (thenLog && thenPtType !== 5) {
        const logIdx = instructions.length
        instructions.push({
          id: 1700000002000 + logIdx + 1,
          point_type: 5,
          pointNo: "0",
          content: thenLog
        })
        insOwnerMap.set(logIdx, node.id)
        seqItems.push({
          id: 1700000003000 + configs.length * 1000 + 2,
          index: logIdx,
          interval_before: 50,
          interval_after: 0
        })
      }

      const cfgIdx = configs.length + 1
      configs.push({
        id: 1700000004000 + cfgIdx,
        used: 1,
        conditionLogic: condLogic,
        instructionSequence: seqItems
      })

      if (node.data.elseEnabled && !isChange) {
        const cElseIdx = registerConditionEntry(
          node.id,
          `${node.id}:if_else`,
          `!(${condContent})`,
          isbool,
          Number(node.data.ifDurationMs ?? 1000),
          iskeep
        )
        const elsePtType = Number(node.data.elsePointType ?? thenPtType)
        const elsePtNo = String(node.data.elsePointNo ?? thenPtNo)
        const elseVal = (node.data.elseValue ?? "0").trim() || "0"
        const jElseIdx = instructions.length
        instructions.push({
          id: 1700000002000 + jElseIdx + 1,
          point_type: elsePtType,
          pointNo: elsePtType === 5 ? "0" : elsePtNo,
          content: elseVal
        })
        insOwnerMap.set(jElseIdx, node.id)
        configs.push({
          id: 1700000004000 + configs.length + 1,
          used: 1,
          conditionLogic: `C${cElseIdx}`,
          instructionSequence: [
            {
              id: 1700000003000 + configs.length * 1000 + 1,
              index: jElseIdx,
              interval_before: 0,
              interval_after: 0
            }
          ]
        })
      }

      nodeBadges[node.id] = `#${cfgIdx}`
      nodeExpressions[node.id] = `${condContent} → 点${thenPtNo}=${valExpr}`
    })

  nodes
    .filter((n) => !n.disabled && n.nodeType === "state_flipflop")
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((node) => {
      const setCond = resolveConditionLogic(node.id, "on")
      const resetCond = resolveConditionLogic(node.id, "off")
      if (node.data.latchAutoExec !== false) {
        const ptType = Number(node.data.latchTargetType ?? 4)
        const ptNo = String(node.data.latchTargetNo ?? "3")
        const onVal = (node.data.latchOnValue ?? "500").trim() || "1"
        const offVal = (node.data.latchOffValue ?? "0").trim() || "0"

        const jOn = instructions.length
        instructions.push({
          id: 1700000002000 + jOn + 1,
          point_type: ptType,
          pointNo: ptType === 5 ? "0" : ptNo,
          content: onVal
        })
        insOwnerMap.set(jOn, node.id)
        configs.push({
          id: 1700000004000 + configs.length + 1,
          used: 1,
          conditionLogic: setCond,
          instructionSequence: [
            {
              id: 1700000003000 + configs.length * 1000 + 1,
              index: jOn,
              interval_before: 0,
              interval_after: 0
            }
          ]
        })

        const jOff = instructions.length
        instructions.push({
          id: 1700000002000 + jOff + 1,
          point_type: ptType,
          pointNo: ptType === 5 ? "0" : ptNo,
          content: offVal
        })
        insOwnerMap.set(jOff, node.id)
        configs.push({
          id: 1700000004000 + configs.length + 1,
          used: 1,
          conditionLogic: resetCond,
          instructionSequence: [
            {
              id: 1700000003000 + configs.length * 1000 + 1,
              index: jOff,
              interval_before: 0,
              interval_after: 0
            }
          ]
        })
      }
    })

  nodes
    .filter((n) => !n.disabled && n.nodeType === "sequence_step")
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((node) => {
      const trigWires = getIncomingWires(node.id, "trig")
      const condParts = trigWires.map((w) => resolveConditionLogic(w.fromNodeId, w.fromPortId)).filter(Boolean)
      const inlineCond = (node.data.seqCondExpr || "").trim()
      if (inlineCond) {
        const cIdx = registerConditionEntry(
          node.id,
          `${node.id}:seq_cond`,
          inlineCond,
          1,
          Number(node.data.seqDurationMs ?? 500),
          1
        )
        condParts.push(`C${cIdx}`)
      }
      const conditionLogic = condParts.join(" && ")
      const steps = node.data.seqSteps || []
      const seqItems: RuleConfig["instructionSequence"] = []

      steps.forEach((st, idx) => {
        const ptType = Number(st.pointType ?? 4)
        const jIdx = instructions.length
        instructions.push({
          id: 1700000002000 + jIdx + 1,
          point_type: ptType,
          pointNo: ptType === 5 ? "0" : String(st.pointNo ?? "0"),
          content: (st.content || "").trim() || (ptType === 5 ? st.label || "顺序步执行" : "0")
        })
        insOwnerMap.set(jIdx, node.id)
        seqItems.push({
          id: 1700000003000 + configs.length * 1000 + idx + 1,
          index: jIdx,
          interval_before: Number(st.waitMs ?? 0),
          interval_after: 0
        })
      })

      if (!conditionLogic) {
        diagnostics.push({
          nodeId: node.id,
          level: "warning",
          message: `顺序流水线 "${node.title}" 需要填写触发条件或连接触发线`
        })
      }
      if (seqItems.length === 0) {
        diagnostics.push({ nodeId: node.id, level: "warning", message: `顺序流水线 "${node.title}" 暂无执行步骤` })
      }

      const cfgIdx = configs.length + 1
      configs.push({
        id: 1700000004000 + cfgIdx,
        used: node.data.seqUsed ?? 1,
        conditionLogic,
        instructionSequence: seqItems
      })
      nodeBadges[node.id] = `#${cfgIdx} (${steps.length}步)`
      nodeExpressions[node.id] = `${conditionLogic || "?"} → ${steps.length}步接力`
    })

  // ==================== 4. 策略联动与群控指令 (dispatch_exec + legacy) ====================
  const dispatchNodes = nodes
    .filter((n) => !n.disabled && n.nodeType === "dispatch_exec")
    .sort((a, b) => a.y - b.y || a.x - b.x)

  for (const node of dispatchNodes) {
    const trigWires = getIncomingWires(node.id, "trig")
    const condParts = trigWires.map((w) => resolveConditionLogic(w.fromNodeId, w.fromPortId)).filter(Boolean)

    const inlineExpr = (node.data.inlineCondExpr || "").trim()
    if (inlineExpr) {
      const inlineIdx = registerConditionEntry(node.id, `${node.id}:inline`, inlineExpr, 1, 500, 1)
      condParts.push(`C${inlineIdx}`)
    }

    const trigJoin = node.data.trigCombineMode === "OR" ? " || " : " && "
    const conditionLogic = condParts
      .map((p) => (p.includes("||") && condParts.length > 1 && trigJoin === " && " ? `(${p})` : p))
      .join(trigJoin)

    const valTokens: Record<string, string> = {}
    ;["val1", "val2", "val3"].forEach((pid, i) => {
      const w = getIncomingWires(node.id, pid)[0]
      if (w) {
        const expr = resolveValueExpr(w.fromNodeId, w.fromPortId)
        valTokens[pid] = expr
        valTokens[`V${i + 1}`] = expr
      }
    })

    const rows = node.data.insRows || []
    const seqItems: RuleConfig["instructionSequence"] = []
    const jTags: string[] = []

    rows.forEach((r, seqIdx) => {
      const content = substituteInputTokens((r.content || "").trim(), valTokens)
      if (r.pointType !== 5 && !content) {
        diagnostics.push({
          nodeId: node.id,
          level: "error",
          message: `策略块 "${node.title}" 第 ${seqIdx + 1} 条指令设定值为空`
        })
      }
      const jIdx = instructions.length
      instructions.push({
        id: 1700000002000 + jIdx + 1,
        point_type: Number(r.pointType ?? 0),
        pointNo: Number(r.pointType) === 5 ? "0" : String(r.pointNo ?? "0"),
        content: content || (Number(r.pointType) === 5 ? "策略触发日志" : "0")
      })
      insOwnerMap.set(jIdx, node.id)
      jTags.push(`J${jIdx}`)
      seqItems.push({
        id: 1700000003000 + configs.length * 1000 + seqIdx + 1,
        index: jIdx,
        interval_before: Number(r.intervalBefore ?? 0),
        interval_after: Number(r.intervalAfter ?? 0)
      })
    })

    if (!conditionLogic) {
      diagnostics.push({
        nodeId: node.id,
        level: "warning",
        message: `策略执行块 "${node.title}" 缺少触发条件连线或内联条件`
      })
    }
    if (seqItems.length === 0) {
      diagnostics.push({ nodeId: node.id, level: "warning", message: `策略执行块 "${node.title}" 尚未添加下发指令` })
    }

    const cfgIdx = configs.length + 1
    configs.push({
      id: 1700000004000 + cfgIdx,
      used: node.data.used ?? 1,
      conditionLogic,
      instructionSequence: seqItems
    })

    const jSummary =
      jTags.length > 3 ? `${jTags[0]}..${jTags[jTags.length - 1]}(${jTags.length}条)` : jTags.join(",") || "-"
    nodeBadges[node.id] = `#${cfgIdx} (${jTags.length}条)`
    nodeExpressions[node.id] = `${conditionLogic || "待触发"} → ${jSummary}`
  }

  // 兼容旧版 instruction_out & strategy_seq
  const insIndexByNodeId = new Map<string, number>()
  const legacyInsNodes = nodes
    .filter((n) => !n.disabled && n.nodeType === "instruction_out")
    .sort((a, b) => a.y - b.y || a.x - b.x)
  legacyInsNodes.forEach((node) => {
    const valWire = getIncomingWires(node.id, "val")[0]
    const content = valWire
      ? resolveValueExpr(valWire.fromNodeId, valWire.fromPortId)
      : (node.data.insContent || "").trim()
    const ptType = Number(node.data.insPointType ?? 0)
    const ptNo = String(node.data.insPointNo ?? "0")
    const jIdx = instructions.length
    instructions.push({
      id: 1700000002000 + jIdx + 1,
      point_type: ptType,
      pointNo: ptType === 5 ? "0" : ptNo,
      content: content || (ptType === 5 ? "规则触发日志" : "0")
    })
    insOwnerMap.set(jIdx, node.id)
    insIndexByNodeId.set(node.id, jIdx)
    nodeBadges[node.id] = `J${jIdx}`
    nodeExpressions[node.id] = ptType === 5 ? `日志: ${content || "触发"}` : `点${ptNo} = ${content || "0"}`
  })

  const handledLegacyIns = new Set<string>()
  nodes
    .filter((n) => !n.disabled && n.nodeType === "strategy_seq")
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((node, idx) => {
      const condWires = getIncomingWires(node.id, "cond")
      const condParts = condWires.map((w) => resolveConditionLogic(w.fromNodeId, w.fromPortId)).filter(Boolean)
      const conditionLogic = condParts
        .map((p) => (p.includes("||") && condParts.length > 1 ? `(${p})` : p))
        .join(" && ")
      const seqItems = getOutgoingWires(node.id, "exec")
        .map((w) => nodeMap.get(w.toNodeId))
        .filter((t): t is LogicNode => Boolean(t && !t.disabled && t.nodeType === "instruction_out"))
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((insNode, seqIdx) => {
          handledLegacyIns.add(insNode.id)
          return {
            id: 1700000003000 + idx * 100 + seqIdx + 1,
            index: insIndexByNodeId.get(insNode.id) ?? 0,
            interval_before: Number(insNode.data.intervalBefore ?? 0),
            interval_after: Number(insNode.data.intervalAfter ?? 0)
          }
        })
      const cfgIdx = configs.length + 1
      nodeBadges[node.id] = `#${cfgIdx}`
      nodeExpressions[node.id] = `${conditionLogic || "?"} → ${seqItems.map((s) => `J${s.index}`).join("→") || "?"}`
      configs.push({
        id: 1700000004000 + cfgIdx,
        used: node.data.used ?? 1,
        conditionLogic,
        instructionSequence: seqItems
      })
    })

  legacyInsNodes.forEach((insNode) => {
    if (handledLegacyIns.has(insNode.id)) return
    const triggerWires = getIncomingWires(insNode.id, "trigger").filter(
      (w) => nodeMap.get(w.fromNodeId)?.nodeType !== "strategy_seq"
    )
    if (triggerWires.length === 0) return
    const conditionLogic = triggerWires
      .map((w) => resolveConditionLogic(w.fromNodeId, w.fromPortId))
      .filter(Boolean)
      .join(" && ")
    const jIdx = insIndexByNodeId.get(insNode.id) ?? 0
    configs.push({
      id: 1700000004000 + configs.length + 1,
      used: 1,
      conditionLogic,
      instructionSequence: [
        {
          id: 1700000005000 + configs.length + 1,
          index: jIdx,
          interval_before: Number(insNode.data.intervalBefore ?? 0),
          interval_after: Number(insNode.data.intervalAfter ?? 0)
        }
      ]
    })
  })

  // ==================== 5. 严格表达式规约校验（防止导出的 JSON 在原页面报错） ====================
  variables.forEach((v) => {
    const err = checkStrictExpr(v.expression, varNameSet, false)
    if (err) {
      diagnostics.push({
        nodeId: varOwnerMap.get(v.name),
        level: "error",
        message: `变量 $${v.name}: ${err}`
      })
    }
  })

  conditions.forEach((c, idx) => {
    const err = checkStrictExpr(c.content, varNameSet, false)
    if (err) {
      diagnostics.push({
        nodeId: condOwnerMap.get(idx),
        level: "error",
        message: `条件 C${idx}: ${err}`
      })
    }
  })

  instructions.forEach((ins, idx) => {
    if (ins.point_type !== 5) {
      const err = checkStrictExpr(ins.content, varNameSet, false)
      if (err) {
        diagnostics.push({
          nodeId: insOwnerMap.get(idx),
          level: "error",
          message: `指令 J${idx}: ${err}`
        })
      }
    }
  })

  // 连线信号摘要（供极简标注或悬停气泡查看，不遮挡画布）
  for (const w of wires) {
    const src = nodeMap.get(w.fromNodeId)
    const dst = nodeMap.get(w.toNodeId)
    if (!src || !dst) continue
    const srcPort = src.outputs.find((p) => p.id === w.fromPortId)
    const dstPort = dst.inputs.find((p) => p.id === w.toPortId)
    const dataType = srcPort?.dataType || dstPort?.dataType || "value"

    let miniLabel = ""
    if (
      [
        "point_bundle",
        "calc_block",
        "math_scale",
        "state_flipflop",
        "pid_block",
        "droop_curve",
        "lookup_curve",
        "ramp_limit",
        "time_schedule",
        "selector_mux",
        "hysteresis_cmp",
        "branch_gate",
        "deadband_ctrl",
        "bms_zone"
      ].includes(src.nodeType)
    ) {
      miniLabel = srcPort?.label || nodeBadges[src.id] || ""
    } else {
      miniLabel = nodeBadges[src.id] || ""
    }
    wireLabels[w.id] = miniLabel

    const signalExpr =
      dataType === "bool"
        ? resolveConditionLogic(src.id, w.fromPortId) || miniLabel
        : resolveValueExpr(src.id, w.fromPortId) || miniLabel
    wireDetails[w.id] = {
      wireId: w.id,
      fromLabel: `${src.title} (${srcPort?.label || w.fromPortId})`,
      toLabel: `${dst.title} (${dstPort?.label || w.toPortId})`,
      signalExpr: signalExpr || "-",
      dataType
    }
  }

  const ruleFile: LogicRuleFile = {
    ruleSet: meta.ruleSet || "新能源控制逻辑",
    version: meta.version || "1.0",
    deviceId: meta.deviceId,
    exportedAt: new Date().toISOString(),
    variables,
    conditions,
    instructions,
    configs,
    graph: {
      version: "3.0",
      canvas: {
        gridSize: meta.gridSize,
        wireStyle: meta.wireStyle,
        zoom: meta.zoom,
        panOffset: { ...meta.panOffset }
      },
      nodes: JSON.parse(JSON.stringify(nodes)),
      wires: JSON.parse(JSON.stringify(wires))
    }
  }

  return { ruleFile, diagnostics, nodeBadges, nodeExpressions, wireLabels, wireDetails }
}

/** 导入 JSON：优先恢复原生图形，若为旧版纯表格 JSON 则自动浓缩转化为直接选点功能块图 */
export function importRuleConfigToGraph(json: LogicRuleFile): {
  nodes: LogicNode[]
  wires: LogicWire[]
  canvas?: LogicRuleFile["graph"] extends infer G ? (G extends { canvas: infer C } ? C : undefined) : undefined
} {
  if (json.graph && Array.isArray(json.graph.nodes) && json.graph.nodes.length > 0) {
    const restoredWires = JSON.parse(JSON.stringify(json.graph.wires || [])) as LogicWire[]
    const connectedByNode = new Map<string, Set<string>>()
    for (const w of restoredWires) {
      const set = connectedByNode.get(w.toNodeId) || new Set<string>()
      set.add(w.toPortId)
      connectedByNode.set(w.toNodeId, set)
    }
    const restoredNodes = (JSON.parse(JSON.stringify(json.graph.nodes)) as LogicNode[]).map((n) =>
      syncNodePortsAndSize(n, connectedByNode.get(n.id))
    )
    return {
      nodes: restoredNodes,
      wires: restoredWires,
      canvas: json.graph.canvas
    }
  }

  const nodes: LogicNode[] = []
  const wires: LogicWire[] = []

  const connect = (fromNode: LogicNode, fromPortId: string, toNode: LogicNode, toPortId: string) => {
    wires.push({ id: genId("w"), fromNodeId: fromNode.id, fromPortId, toNodeId: toNode.id, toPortId })
  }

  const vars = json.variables || []
  let calcNode: LogicNode | null = null

  if (vars.length > 0) {
    calcNode = createNodeFromType(
      "calc_block",
      40,
      90,
      {
        calcInputs: [{ portId: "in1", label: "IN1", defaultExpr: "0" }],
        calcRows: vars.map((v) => ({ varName: v.name, expression: v.expression, desc: v.description }))
      },
      "变量公式计算组"
    )
    nodes.push(calcNode)
  }

  const conds = json.conditions || []
  const insList = json.instructions || []
  const cfgs = json.configs || []

  if (cfgs.length === 0 && conds.length > 0) {
    const condMat = createNodeFromType(
      "cond_matrix",
      400,
      90,
      {
        condRows: conds.map((c, idx) => ({
          label: `条件C${idx}`,
          content: c.content,
          isbool: (c.isbool ?? 1) as 0 | 1,
          duration: Number(c.duration ?? 0),
          iskeep: (c.iskeep ?? 1) as 0 | 1
        })),
        combineMode: "AND"
      },
      "导入条件判据矩阵"
    )
    nodes.push(condMat)
  }

  cfgs.forEach((cfg, idx) => {
    const y = 70 + idx * 210
    const condMatches = (cfg.conditionLogic || "").match(/C(\d+)/g) || []
    const condIndices = Array.from(new Set(condMatches.map((m) => Number(m.slice(1)))))
    const pickedConds = condIndices.map((ci) => conds[ci]).filter(Boolean)

    const condMat = createNodeFromType(
      "cond_matrix",
      400,
      y,
      {
        condRows:
          pickedConds.length > 0
            ? pickedConds.map((c, rIdx) => ({
                label: `条件C${condIndices[rIdx]}`,
                content: c.content,
                isbool: (c.isbool ?? 1) as 0 | 1,
                duration: Number(c.duration ?? 0),
                iskeep: (c.iskeep ?? 1) as 0 | 1
              }))
            : [{ label: "条件1", content: "[yx:0] == 1", isbool: 1, duration: 0, iskeep: 1 }],
        combineMode: (cfg.conditionLogic || "").includes("||") ? "OR" : "AND"
      },
      `策略#${idx + 1} 判据`
    )

    const seqIns = (cfg.instructionSequence || [])
      .map((s) => ({ seq: s, ins: insList[s.index] }))
      .filter((x) => Boolean(x.ins))

    const execBlock = createNodeFromType(
      "dispatch_exec",
      760,
      y,
      {
        used: (cfg.used ?? 1) as 0 | 1,
        insRows: seqIns.map(({ seq, ins }, jIdx) => ({
          label: `指令${jIdx + 1}`,
          pointType: Number(ins.point_type ?? 0),
          pointNo: String(ins.pointNo ?? "0"),
          content: ins.content || "0",
          intervalBefore: Number(seq.interval_before ?? 0),
          intervalAfter: Number(seq.interval_after ?? 0)
        }))
      },
      `策略#${idx + 1} 指令下发`
    )

    nodes.push(condMat, execBlock)
    connect(condMat, "out", execBlock, "trig")
    if (calcNode && calcNode.outputs[0]) {
      connect(calcNode, calcNode.outputs[0].id, condMat, "in1")
    }
  })

  return { nodes, wires }
}

/** 一键自动拓扑排版（按信号流从左向右分层排列） */
export function autoLayoutGraph(nodes: LogicNode[], wires: LogicWire[]): LogicNode[] {
  const workNodes = nodes.filter((n) => n.nodeType !== "group_note")
  const notes = nodes.filter((n) => n.nodeType === "group_note")
  if (workNodes.length === 0) return nodes

  const depthMap = new Map<string, number>()
  workNodes.forEach((n) => depthMap.set(n.id, 0))

  for (let pass = 0; pass < workNodes.length; pass++) {
    let changed = false
    for (const w of wires) {
      if (!depthMap.has(w.fromNodeId) || !depthMap.has(w.toNodeId)) continue
      const next = (depthMap.get(w.fromNodeId) || 0) + 1
      if (next > (depthMap.get(w.toNodeId) || 0)) {
        depthMap.set(w.toNodeId, next)
        changed = true
      }
    }
    if (!changed) break
  }

  const colGroups = new Map<number, LogicNode[]>()
  workNodes.forEach((n) => {
    const d = depthMap.get(n.id) || 0
    if (!colGroups.has(d)) colGroups.set(d, [])
    colGroups.get(d)!.push(n)
  })

  let curX = 60
  const maxCols = Math.max(...Array.from(colGroups.keys()), 0)
  for (let c = 0; c <= maxCols; c++) {
    const list = (colGroups.get(c) || []).sort((a, b) => a.y - b.y)
    if (list.length === 0) continue
    let curY = 70
    let maxW = 240
    for (const n of list) {
      n.x = curX
      n.y = curY
      curY += n.height + 36
      maxW = Math.max(maxW, n.width)
    }
    curX += maxW + 90
  }

  return [...notes, ...workNodes]
}

/** 轻量离线表达式求值器 */
export function safeEvalNumericExpr(
  expr: string,
  varVals: Record<string, number>,
  pointValLookup: (tp: string, no: number) => number
): number {
  if (!expr) return 0
  let s = expr.trim()
  s = s.replace(/\[(yc|yx|ym|yt|yk):(\d+)\]/g, (_, tp, no) => {
    const v = pointValLookup(tp, Number(no))
    return v < 0 ? `(${v})` : String(v)
  })
  s = s.replace(/\$([a-zA-Z][a-zA-Z0-9]*)/g, (_, name) => {
    const v = varVals[name] ?? 0
    return v < 0 ? `(${v})` : String(v)
  })

  const helpers = {
    ABS: Math.abs,
    SQRT: Math.sqrt,
    POW: Math.pow,
    ROUND: Math.round,
    FLOOR: Math.floor,
    CEIL: Math.ceil,
    MIN: Math.min,
    MAX: Math.max,
    RANDOM: Math.random,
    IF: (c: unknown, a: number, b: number) => (c ? a : b),
    SUM: (tp: number, start: number, end: number) => {
      const key = tp === 1 ? "yx" : tp === 2 ? "ym" : "yc"
      let sum = 0
      for (let i = Number(start); i <= Number(end); i++) sum += pointValLookup(key, i)
      return sum
    }
  }

  if (/[^0-9A-Za-z_+\-*/%<>=!&|().,\s]/.test(s)) return 0
  try {
    const fn = new Function(...Object.keys(helpers), `"use strict"; return Number(${s});`)
    const val = fn(...Object.values(helpers))
    return Number.isFinite(val) ? Number(val.toFixed(3)) : 0
  } catch {
    return 0
  }
}

export interface SimRuntimeMemory {
  prevExprVals: Record<string, number>
  latchStates: Record<string, boolean>
  freezeTicks: Record<string, number>
}

export function createSimMemory(): SimRuntimeMemory {
  return { prevExprVals: {}, latchStates: {}, freezeTicks: {} }
}

/** 一句话“积木翻译官”——把任意积木翻译成 10 岁小孩也能瞬间看懂的大白话 */
export function describeNodePlainChinese(node: LogicNode, forwardPoints?: ForwardPointsMap): string {
  const fmtPt = (tok?: string): string => {
    if (!tok) return "未选点"
    const m = tok.match(/^\[(yc|yx|ym|yt|yk):(\d+)\]$/)
    if (!m || !forwardPoints) return tok
    const list = forwardPoints[m[1] as keyof ForwardPointsMap] || []
    const found = list.find((p) => p.No === Number(m[2]))
    return found ? `【${found.Name}】` : tok
  }
  const insTypeZh = (tp?: number) =>
    ["写遥测", "写遥信", "写电度", "遥控", "遥调", "记日志", "浮点1", "浮点2", "浮点3", "浮点4"][Number(tp ?? 0)] ||
    "写遥测"
  const d = node.data

  switch (node.nodeType) {
    case "event_if_then": {
      const opZh: Record<string, string> = {
        ">": "大于",
        "<": "小于",
        ">=": "达到或超过",
        "<=": "降到或低于",
        "==": "正好等于",
        "!=": "不等于",
        changed: "发生任意变化"
      }
      const condText =
        d.ifOp === "changed"
          ? `只要 ${fmtPt(d.ifPointToken)} 数值一动`
          : `只要 ${fmtPt(d.ifPointToken)} ${opZh[d.ifOp || ">"] || ">"} ${d.ifThreshold ?? 0}`
      const durText =
        Number(d.ifDurationMs || 0) > 0 && d.ifOp !== "changed"
          ? `并稳住 ${((d.ifDurationMs || 0) / 1000).toFixed(1)} 秒`
          : ""
      const actionText =
        Number(d.thenPointType) === 5
          ? `记一条日志「${d.thenValue || "触发"}」`
          : `把${insTypeZh(d.thenPointType)} 点${d.thenPointNo ?? 0} 设为 ${d.thenValue ?? 0}`
      const elseText = d.elseEnabled ? `；否则设为 ${d.elseValue ?? 0}` : ""
      return `如果 ${condText}${durText}，就${actionText}${elseText}。`
    }
    case "state_flipflop":
      return d.latchMode === "dual_cond"
        ? `记住开关状态：满足「${d.latchSetExpr}」就打开并一直记住，直到满足「${d.latchResetExpr}」才关掉。`
        : `像充放电记忆开关：当 ${fmtPt(d.latchPointToken)} < ${d.latchSetVal ?? 20} 时开启记住（输出${d.latchOnValue ?? 500}），一直保持到 > ${d.latchResetVal ?? 90} 才关掉。`
    case "sequence_step": {
      const steps = d.seqSteps || []
      const preview = steps
        .slice(0, 3)
        .map(
          (s, i) => `${i > 0 && s.waitMs > 0 ? `等${(s.waitMs / 1000).toFixed(1)}秒→` : ""}${s.label || `第${i + 1}步`}`
        )
        .join(" → ")
      return `当触发条件成立时按顺序接力执行共 ${steps.length} 步：${preview || "等待添加步骤"}。`
    }
    case "watchdog_heartbeat":
      return d.wdMode === "zero"
        ? `门卫哨兵：紧盯 ${fmtPt(d.wdPointToken)}，如果它一直等于 0 超过 ${((d.wdTimeoutMs ?? 10000) / 1000).toFixed(1)} 秒，马上发出断线/离线警报！`
        : `心跳哨兵：紧盯 ${fmtPt(d.wdPointToken)}，如果数字一动不动（像卡死了）超过 ${((d.wdTimeoutMs ?? 10000) / 1000).toFixed(1)} 秒，立即拉响警报！`
    case "math_scale":
      return `把输入 ${fmtPt(d.scaleInDefault)} 从 [${d.scaleInMin ?? 0} ~ ${d.scaleInMax ?? 100}] 等比例放大/缩放到 [${d.scaleOutMin ?? 0} ~ ${d.scaleOutMax ?? 5000}]，存为 $${d.scaleOutVar || "scaledVal"}。`
    case "edge_pulse":
      return d.pulseEdge === "rise"
        ? `变化侦探：专门盯住 ${fmtPt(d.pulsePointToken)} 从 0 变成 1 的那一瞬间，叮咚响一次！`
        : d.pulseEdge === "fall"
          ? `变化侦探：专门盯住 ${fmtPt(d.pulsePointToken)} 从 1 掉回 0 的那一瞬间，叮咚响一次！`
          : `变化侦探：只要 ${fmtPt(d.pulsePointToken)} 的数字刚跳动一下，就立刻发出脉冲信号！`
    case "calc_block":
      return `小小计算器：一口气算好 ${(d.calcRows || []).length} 个公式（支持把多台机器加起来的 SUM），把结果放进 $${(d.calcRows || [])[0]?.varName || "变量"} 盒子里。`
    case "pid_block":
      return `自动稳压/调功舵手：不断对比目标 ${fmtPt(d.pidSpDefault)} 和实际 ${fmtPt(d.pidPvDefault)}，差得越多调节越快，安全限制在 ${d.pidMin ?? 0}~${d.pidMax ?? 2000}。`
    case "droop_curve":
      return `自动平衡弹簧：当 ${fmtPt(d.droopMeasDefault)} 偏离基准 ${d.droopRated ?? 50} 超过死区时，自动给出修正力道 Δ，再稳稳回到正常区。`
    case "lookup_curve":
      return `神奇折线查表：看输入 ${fmtPt(d.lookupXDefault)} 落在折线图哪一段，自动算出对应的标准 Y 值。`
    case "ramp_limit":
      return `温柔变速器：防止功率猛冲！每次最多升 ${d.rampUpStep ?? 80} / 降 ${d.rampDownStep ?? 80}，还能自动把总数平分给 ${d.unitCount ?? 1} 台设备。`
    case "time_schedule":
      return `智慧作息表：按从上到下共 ${(d.schedRows || []).length} 条计划匹配（比如高峰少用/低谷多充），都不符合就输出默认 ${d.schedDefaultExpr ?? 0}。`
    case "selector_mux":
      return `信号红绿灯切换器：紧急情况永远排第 1 位，然后按顺序挑选第 1 个满足条件的方案放行。`
    case "hysteresis_cmp":
      return `防抖门卫：紧盯 ${fmtPt(d.hystInputDefault)}，超过 ${d.hiLimit ?? 36.2} 报越上限、低于 ${d.loLimit ?? 33.8} 报越下限，带回差防止临界点乱跳！`
    case "timer_edge":
      return d.timerMode === "once"
        ? `快门抓拍：只要条件刚满足一下（哪怕只闪 ${d.timerDuration ?? 0} 毫秒），就立即记住并触发！`
        : `耐力裁判：必须连续稳稳满足 ${((d.timerDuration ?? 2000) / 1000).toFixed(1)} 秒不松手，才允许放行！`
    case "cond_matrix":
      return `条件检查站：把 ${(d.condRows || []).length} 条检查规则打包在一起，按「${d.combineMode === "OR" ? "满足任意一条就行" : d.combineMode === "CUSTOM" ? "自定义公式" : "必须全部满足"}」放行。`
    case "branch_gate":
      return `闯关分流路口：检查「${(d.branchCondRows || []).map((r) => r.label || r.content).join(d.branchCombineMode === "OR" ? " 或 " : " 且 ")}」，满足走上面 YES，不满足走下面 NO 进入下一步！`
    case "deadband_ctrl":
      return `防逆流死区管家：目标 = ${d.dbLimitExpr || "[yc:2]"} - ${d.dbMarginExpr || "[yc:3]"}，只要偏离目标在 ±${d.dbDeadband || 5} kW 舒适死区内就绝不调节 PCS！`
    case "bms_zone":
      return `电池充放四区管家：按「${d.bmsModeSwitchExpr || "[yx:11]==1"}」自动切换电压/SOC 标尺，分出能充放、仅放、仅充(设0)与过低强充 ${d.bmsRechPct || 10}% 四条路。`
    case "logic_gate": {
      const gMap: Record<string, string> = {
        AND: "且门 (AND)：必须全部亮绿灯才放行",
        OR: "或门 (OR)：只要有一条亮绿灯就放行",
        XOR: "异或门 (XOR)：两条状态不一样才放行",
        NOT: "反相器 (NOT)：唱反调！亮灯变熄灯，熄灯变亮灯"
      }
      return gMap[d.gateType || "AND"] || "多路逻辑组合门"
    }
    case "dispatch_exec":
      return `命令发令枪：一旦前面条件亮绿灯，按顺序向设备发出 ${(d.insRows || []).length} 条控制指令（支持 100 台逆变器错峰群控）。`
    case "point_ref":
      return `传感器小标签：把 ${fmtPt(`[${d.pointType || "yc"}:${d.pointNo ?? 0}]`)} 的实时数值直接送出去给其他积木用。`
    case "var_ref":
      return `传送门标签：把前面算好的变量 $${d.varName || "变量"} 顺移到这里继续用，不用拉长长的连线。`
    case "group_note":
      return `画纸便签区：用来圈出不同功能区域（不影响实际运行），写上备注让图更好看。`
    default:
      return node.title
  }
}

export function evaluateGraphSimulation(
  nodes: LogicNode[],
  wires: LogicWire[],
  compileRes: CompileResult,
  pointValLookup: (tp: string, no: number) => number,
  simMem?: SimRuntimeMemory
): SimEvalResult {
  const nodeValues: Record<string, number | boolean | string> = {}
  const wireValues: Record<string, string> = {}
  const activeWires = new Set<string>()
  const triggeredConditions = new Set<string>()
  const triggeredInstructions = new Set<string>()
  const actionFeed: SimEvalResult["actionFeed"] = []

  const varVals: Record<string, number> = {}
  for (const v of compileRes.ruleFile.variables) {
    varVals[v.name] = safeEvalNumericExpr(v.expression, varVals, pointValLookup)
  }

  const condBoolMap = new Map<number, boolean>()
  compileRes.ruleFile.conditions.forEach((c, idx) => {
    const v = safeEvalNumericExpr(c.content, varVals, pointValLookup)
    condBoolMap.set(idx, Boolean(v))
  })

  // 处理带有状态记忆的节点 (SR触发器 / 脉冲侦探 / 心跳卫士)
  for (const node of nodes) {
    if (node.disabled) {
      nodeValues[node.id] = "已旁路"
      continue
    }
    const badge = compileRes.nodeBadges[node.id]
    const expr = compileRes.nodeExpressions[node.id]

    if (node.nodeType === "event_if_then") {
      const pt = (node.data.ifPointToken || "[yc:0]").trim() || "[yc:0]"
      const op = node.data.ifOp || ">"
      const thr = (node.data.ifThreshold || "0").trim() || "0"
      const curVal = safeEvalNumericExpr(pt, varVals, pointValLookup)
      let hit = false
      if (op === "changed") {
        const memKey = `${node.id}:if_prev`
        const prev = simMem?.prevExprVals[memKey]
        hit = prev !== undefined && prev !== curVal
        if (simMem) simMem.prevExprVals[memKey] = curVal
      } else {
        hit = Boolean(safeEvalNumericExpr(`${pt} ${op} ${thr}`, varVals, pointValLookup))
      }
      const outVal = hit
        ? Number(node.data.thenPointType) === 5
          ? node.data.thenValue || "日志"
          : safeEvalNumericExpr(node.data.thenValue || "0", varVals, pointValLookup)
        : node.data.elseEnabled
          ? safeEvalNumericExpr(node.data.elseValue || "0", varVals, pointValLookup)
          : "待命"
      nodeValues[node.id] = hit ? `命中(实测${curVal}) → 执行:${outVal}` : `待命(当前${curVal})`
      if (hit) {
        triggeredConditions.add(node.id)
        triggeredInstructions.add(node.id)
      }
      actionFeed.push({
        nodeId: node.id,
        title: node.title,
        summary: hit ? `执行: 点${node.data.thenPointNo ?? 0} → ${outVal}` : `条件未满足 (当前 ${curVal})`,
        active: hit
      })
    } else if (node.nodeType === "state_flipflop") {
      const mode = node.data.latchMode || "threshold"
      const pt = (node.data.latchPointToken || "[yc:5]").trim() || "[yc:5]"
      const setExpr = mode === "threshold" ? `${pt} < ${node.data.latchSetVal || "20"}` : node.data.latchSetExpr || "0"
      const resetExpr =
        mode === "threshold" ? `${pt} > ${node.data.latchResetVal || "90"}` : node.data.latchResetExpr || "0"
      const setHit = Boolean(safeEvalNumericExpr(setExpr, varVals, pointValLookup))
      const resetHit = Boolean(safeEvalNumericExpr(resetExpr, varVals, pointValLookup))
      let latched = simMem?.latchStates[node.id] ?? false
      if (setHit) latched = true
      else if (resetHit) latched = false
      if (simMem) simMem.latchStates[node.id] = latched
      const outVar = (node.data.latchOutVar || "latchState").trim()
      varVals[outVar] = latched ? 1 : 0
      nodeValues[node.id] = latched ? `记忆保持: 开启 (1)` : `记忆保持: 关闭 (0)`
      if (latched) triggeredConditions.add(node.id)
      if (node.data.latchAutoExec !== false && (setHit || resetHit)) {
        triggeredInstructions.add(node.id)
      }
      actionFeed.push({
        nodeId: node.id,
        title: node.title,
        summary: latched
          ? `处于开启自锁态 (输出 ${node.data.latchOnValue ?? 500})`
          : `处于关闭复位态 (输出 ${node.data.latchOffValue ?? 0})`,
        active: latched
      })
    } else if (node.nodeType === "edge_pulse") {
      const pt = (node.data.pulsePointToken || "[yx:0]").trim() || "[yx:0]"
      const curVal = safeEvalNumericExpr(pt, varVals, pointValLookup)
      const memKey = `${node.id}:pulse_prev`
      const prev = simMem?.prevExprVals[memKey]
      const edge = node.data.pulseEdge || "rise"
      let hit = false
      if (prev !== undefined) {
        if (edge === "rise") hit = prev === 0 && curVal !== 0
        else if (edge === "fall") hit = prev !== 0 && curVal === 0
        else hit = prev !== curVal
      }
      if (simMem) simMem.prevExprVals[memKey] = curVal
      nodeValues[node.id] = hit ? `抓拍变位脉冲! (${prev}→${curVal})` : `监听中 (${curVal})`
      if (hit) triggeredConditions.add(node.id)
    } else if (node.nodeType === "watchdog_heartbeat") {
      const pt = (node.data.wdPointToken || "[yc:0]").trim() || "[yc:0]"
      const curVal = safeEvalNumericExpr(pt, varVals, pointValLookup)
      const memKey = `${node.id}:wd_prev`
      const prev = simMem?.prevExprVals[memKey]
      const mode = node.data.wdMode || "freeze"
      let freezeCount = simMem?.freezeTicks[node.id] ?? 0
      if (mode === "zero") {
        freezeCount = curVal === 0 ? freezeCount + 1 : 0
      } else {
        freezeCount = prev !== undefined && prev === curVal ? freezeCount + 1 : 0
      }
      if (simMem) {
        simMem.prevExprVals[memKey] = curVal
        simMem.freezeTicks[node.id] = freezeCount
      }
      const needTicks = Math.max(2, Math.round(Number(node.data.wdTimeoutMs ?? 10000) / 1000))
      const alarm = freezeCount >= needTicks
      nodeValues[node.id] = alarm ? `离线告警! 无变化 ${freezeCount}s` : `心跳正常 (${freezeCount}/${needTicks}s)`
      if (alarm) triggeredConditions.add(node.id)
    } else if (node.nodeType === "math_scale") {
      const vn = (node.data.scaleOutVar || "scaledVal").trim()
      nodeValues[node.id] = `$${vn}=${varVals[vn] ?? 0}`
    } else if (node.nodeType === "sequence_step") {
      const condExpr = (node.data.seqCondExpr || "0").trim()
      const trigWires = wires.filter((w) => w.toNodeId === node.id && w.toPortId === "trig")
      const wireTrue = trigWires.some((w) => triggeredConditions.has(w.fromNodeId))
      const inlineTrue = condExpr ? Boolean(safeEvalNumericExpr(condExpr, varVals, pointValLookup)) : false
      const hit =
        (node.data.seqUsed ?? 1) === 1 && (trigWires.length > 0 ? wireTrue && (!condExpr || inlineTrue) : inlineTrue)
      const steps = node.data.seqSteps || []
      nodeValues[node.id] = hit ? `接力启动! 共${steps.length}步` : `待命中 (${steps.length}步)`
      if (hit) triggeredInstructions.add(node.id)
      actionFeed.push({
        nodeId: node.id,
        title: node.title,
        summary: hit ? `正在按顺序执行 ${steps.length} 步接力指令` : `等待开始条件`,
        active: hit
      })
    } else if (node.nodeType === "point_bundle") {
      const items = node.data.bundleItems || []
      nodeValues[node.id] = items.map((i) => `${i.alias}=${varVals[i.alias] ?? 0}`).join(" | ")
    } else if (node.nodeType === "calc_block") {
      const rows = node.data.calcRows || []
      nodeValues[node.id] = rows
        .slice(0, 3)
        .map((r) => `${r.varName}=${varVals[r.varName] ?? 0}`)
        .join(" | ")
    } else if (node.nodeType === "pid_block") {
      const vn = (node.data.pidOutVar || "agcPidOut").trim()
      nodeValues[node.id] = `OUT=${varVals[vn] ?? 0} (ERR=${varVals[`${vn}Err`] ?? 0})`
    } else if (node.nodeType === "droop_curve") {
      const vn = (node.data.droopOutVar || "dfPower").trim()
      const val = varVals[vn] ?? 0
      nodeValues[node.id] = `Δ=${val}`
      if (Math.abs(val) > 0.01) triggeredConditions.add(node.id)
    } else if (node.nodeType === "lookup_curve") {
      const vn = (node.data.lookupOutVar || "curveY").trim()
      nodeValues[node.id] = `Y=${varVals[vn] ?? 0}`
    } else if (node.nodeType === "ramp_limit") {
      const vn = (node.data.rampOutVar || "agcCmd").trim()
      nodeValues[node.id] =
        `总=${varVals[vn] ?? 0}${varVals[`${vn}Unit`] !== undefined ? ` 单=${varVals[`${vn}Unit`]}` : ""}`
    } else if (node.nodeType === "time_schedule") {
      const vn = (node.data.schedOutVar || "schedTarget").trim()
      nodeValues[node.id] = `$${vn}=${varVals[vn] ?? 0}`
    } else if (node.nodeType === "selector_mux") {
      const vn = (node.data.muxOutVar || "modeTarget").trim()
      nodeValues[node.id] = `$${vn}=${varVals[vn] ?? 0}`
    } else if (node.nodeType === "timer_edge") {
      const cIdx = Number((badge || "C0").match(/^C(\d+)/)?.[1] ?? 0)
      const isHit = condBoolMap.get(cIdx) ?? false
      nodeValues[node.id] = isHit ? "延时触发 (True)" : "未触发 (False)"
      if (isHit) triggeredConditions.add(node.id)
    } else if (node.nodeType === "cond_matrix") {
      const rows = node.data.condRows || []
      const baseCIdx = Number((badge || "C0").match(/^C(\d+)/)?.[1] ?? 0)
      const hits = rows.map((_, rIdx) => condBoolMap.get(baseCIdx + rIdx) ?? false)
      let isHit = false
      if (node.data.combineMode === "OR") {
        isHit = hits.some(Boolean)
      } else if (node.data.combineMode === "CUSTOM" && node.data.customLogic) {
        const customEval = node.data.customLogic.replace(/#(\d+)/g, (_, numStr) =>
          hits[Number(numStr) - 1] ? "1" : "0"
        )
        isHit = Boolean(safeEvalNumericExpr(customEval, varVals, pointValLookup))
      } else {
        isHit = hits.every(Boolean)
      }
      nodeValues[node.id] = isHit ? "联锁成立 (True)" : "未触发 (False)"
      if (isHit) triggeredConditions.add(node.id)
    } else if (node.nodeType === "hysteresis_cmp") {
      const wIn = wires.find((w) => w.toNodeId === node.id && w.toPortId === "in")
      let inVal = 0
      if (wIn) {
        const srcNode = nodes.find((n) => n.id === wIn.fromNodeId)
        const srcPort = srcNode?.outputs.find((p) => p.id === wIn.fromPortId)
        const varKey = srcPort?.label?.startsWith("$") ? srcPort.label.slice(1) : ""
        if (varKey && varVals[varKey] !== undefined) {
          inVal = varVals[varKey]
        } else {
          inVal = Number(nodeValues[wIn.fromNodeId] ?? 0) || 0
        }
      } else if (node.data.hystInputDefault) {
        inVal = safeEvalNumericExpr(node.data.hystInputDefault, varVals, pointValLookup)
      }
      const hi = Number(node.data.hiLimit ?? 90)
      const lo = Number(node.data.loLimit ?? 15)
      if (inVal > hi) {
        nodeValues[node.id] = `越上限 (${inVal}>${hi})`
        triggeredConditions.add(node.id)
      } else if (inVal < lo) {
        nodeValues[node.id] = `越下限 (${inVal}<${lo})`
        triggeredConditions.add(node.id)
      } else {
        nodeValues[node.id] = `区内正常 (${inVal})`
      }
    } else if (node.nodeType === "dispatch_exec") {
      const cfgIdx = Number((badge || "#1").match(/^#(\d+)/)?.[1] ?? 1) - 1
      const cfg = compileRes.ruleFile.configs[cfgIdx]
      const logicStr = (cfg?.conditionLogic || "").replace(/C(\d+)/g, (_, idx) =>
        condBoolMap.get(Number(idx)) ? "1" : "0"
      )
      const hit =
        cfg?.used === 1 && Boolean(logicStr) && Boolean(safeEvalNumericExpr(logicStr, varVals, pointValLookup))
      const firstSeq = cfg?.instructionSequence?.[0]
      const firstIns = firstSeq ? compileRes.ruleFile.instructions[firstSeq.index] : undefined
      const previewVal = firstIns
        ? firstIns.point_type === 5
          ? firstIns.content
          : safeEvalNumericExpr(firstIns.content, varVals, pointValLookup)
        : "-"
      const count = cfg?.instructionSequence?.length || 0
      nodeValues[node.id] = hit ? `下发触发·${count}条 (${previewVal})` : `待命·${count}条 (${previewVal})`
      if (hit) triggeredInstructions.add(node.id)
      actionFeed.push({
        nodeId: node.id,
        title: node.title,
        summary: hit ? `下发 ${count} 条指令 (首值 ${previewVal})` : `待命中 (条件未满足)`,
        active: hit
      })
    } else if (node.nodeType === "point_ref") {
      nodeValues[node.id] = pointValLookup(node.data.pointType || "yc", Number(node.data.pointNo ?? 0))
    } else if (node.nodeType === "const_val") {
      nodeValues[node.id] = Number(node.data.constValue ?? 0)
    } else if (node.nodeType === "var_def" || node.nodeType === "var_ref") {
      nodeValues[node.id] = varVals[(node.data.varName || "").trim()] ?? 0
    } else if (node.nodeType === "condition_out" || (node.nodeType === "compare" && badge?.startsWith("C"))) {
      const idx = Number((badge || "C0").slice(1))
      const isHit = condBoolMap.get(idx) ?? false
      nodeValues[node.id] = isHit ? "True" : "False"
      if (isHit) triggeredConditions.add(node.id)
    } else if (node.nodeType === "logic_gate") {
      const gateExpr = (expr || "").replace(/C(\d+)/g, (_, idx) => (condBoolMap.get(Number(idx)) ? "1" : "0"))
      const isHit = Boolean(safeEvalNumericExpr(gateExpr, varVals, pointValLookup))
      nodeValues[node.id] = isHit ? "True" : "False"
      if (isHit) triggeredConditions.add(node.id)
    } else if (node.nodeType === "branch_gate") {
      const enWires = wires.filter((w) => w.toNodeId === node.id && w.toPortId === "en")
      const yesW = wires.find((w) => w.fromNodeId === node.id && w.fromPortId === "yes")
      const noW = wires.find((w) => w.fromNodeId === node.id && w.fromPortId === "no")
      const sampleDetail = (yesW && compileRes.wireDetails[yesW.id]) || (noW && compileRes.wireDetails[noW.id])
      const evalCondCode = (cStr?: string) => {
        if (!cStr) return true
        const b = cStr.replace(/C(\d+)/g, (_, idx) => (condBoolMap.get(Number(idx)) ? "1" : "0"))
        return Boolean(safeEvalNumericExpr(b, varVals, pointValLookup))
      }
      let entered = true
      if (enWires.length > 0) {
        entered = enWires.every((ew) => {
          const det = compileRes.wireDetails[ew.id]
          return det ? evalCondCode(det.signalExpr) : triggeredConditions.has(ew.fromNodeId)
        })
      }
      let localHit = false
      if (sampleDetail) {
        const rows = node.data.branchCondRows || []
        const parts = (badge || "C0").split(/[&|]/).map((s) => Number(s.trim().slice(1)))
        const hits = rows.map((_, i) => condBoolMap.get(parts[i] ?? 0) ?? false)
        localHit = node.data.branchCombineMode === "OR" ? hits.some(Boolean) : hits.every(Boolean)
      } else {
        const rows = node.data.branchCondRows || []
        const hits = rows.map((r) => Boolean(safeEvalNumericExpr(r.content || "0", varVals, pointValLookup)))
        localHit = node.data.branchCombineMode === "OR" ? hits.some(Boolean) : hits.every(Boolean)
      }
      if (!entered) {
        nodeValues[node.id] = "未进入本步"
      } else if (localHit) {
        nodeValues[node.id] = "成立 → 走 YES"
        triggeredConditions.add(node.id)
      } else {
        nodeValues[node.id] = "不成立 → 转 NO"
      }
    } else if (node.nodeType === "deadband_ctrl") {
      const vn = (node.data.dbOutVar || "pcsTarget").trim()
      const targetVal = varVals[vn] ?? 0
      const revDetail = wires.find((w) => w.fromNodeId === node.id && w.fromPortId === "revAlarm")
      const dbDetail = wires.find((w) => w.fromNodeId === node.id && w.fromPortId === "needAdj")
      const evalWireBool = (wId?: string, fallbackExpr?: string) => {
        const s = (wId && compileRes.wireDetails[wId]?.signalExpr) || fallbackExpr || "0"
        const b = s.replace(/C(\d+)/g, (_, idx) => (condBoolMap.get(Number(idx)) ? "1" : "0"))
        return Boolean(safeEvalNumericExpr(b, varVals, pointValLookup))
      }
      const sysPVal = safeEvalNumericExpr(node.data.dbSysPoint || "[yc:1]", varVals, pointValLookup)
      const limVal = safeEvalNumericExpr(node.data.dbLimitExpr || "[yc:2]", varVals, pointValLookup)
      const revHit = revDetail ? evalWireBool(revDetail.id) : sysPVal > limVal
      const marginVal = safeEvalNumericExpr(node.data.dbMarginExpr || "[yc:3]", varVals, pointValLookup)
      const currPcsVal = safeEvalNumericExpr(node.data.dbCurrPcsExpr || "[yc:4]", varVals, pointValLookup)
      const dbVal = Number(node.data.dbDeadband || 5)
      const refDiff =
        node.data.dbCalcMode === "closed_loop"
          ? Math.abs(limVal - marginVal - sysPVal)
          : Math.abs(targetVal - currPcsVal)
      const adjHit = dbDetail ? evalWireBool(dbDetail.id) : refDiff > dbVal
      nodeValues[node.id] = revHit
        ? `逆功率越限! (${sysPVal}>${limVal})`
        : adjHit
          ? `越死区调节 → ${targetVal}kW`
          : `死区内静默 (目标 ${targetVal}kW)`
      if (adjHit || revHit) triggeredConditions.add(node.id)
    } else if (node.nodeType === "bms_zone") {
      const vn = (node.data.bmsOutVar || "bmsRechP").trim()
      const meas = varVals[`${vn}Meas`] ?? 0
      const hi = varVals[`${vn}ChgHi`] ?? 820
      const lo = varVals[`${vn}DisLo`] ?? 680
      const rech = varVals[`${vn}RechLo`] ?? 650
      const rechP = varVals[vn] ?? -50
      if (meas > hi) {
        nodeValues[node.id] = `仅可放(满:${meas}>${hi})`
      } else if (meas <= rech) {
        nodeValues[node.id] = `过低强充(${meas}≤${rech})→${rechP}`
      } else if (meas <= lo) {
        nodeValues[node.id] = `仅可充/停放(${meas}≤${lo})`
      } else {
        nodeValues[node.id] = `能充能放(${meas})`
      }
      triggeredConditions.add(node.id)
    } else if (node.nodeType !== "group_note") {
      nodeValues[node.id] = safeEvalNumericExpr(expr || "0", varVals, pointValLookup)
    }
  }

  for (const w of wires) {
    const detail = compileRes.wireDetails[w.id]
    if (detail) {
      if (detail.dataType === "bool") {
        const bExpr = detail.signalExpr.replace(/C(\d+)/g, (_, idx) => (condBoolMap.get(Number(idx)) ? "1" : "0"))
        const isBoolActive = Boolean(safeEvalNumericExpr(bExpr, varVals, pointValLookup))
        wireValues[w.id] = isBoolActive ? "True" : "False"
        if (isBoolActive) activeWires.add(w.id)
      } else {
        wireValues[w.id] = String(safeEvalNumericExpr(detail.signalExpr, varVals, pointValLookup))
        if (triggeredInstructions.has(w.toNodeId)) activeWires.add(w.id)
      }
    } else if (triggeredConditions.has(w.fromNodeId) || triggeredInstructions.has(w.toNodeId)) {
      activeWires.add(w.id)
    }
  }

  return { nodeValues, wireValues, activeWires, triggeredConditions, triggeredInstructions, actionFeed }
}

/** 电力行业典型控制场景浓缩模板 (直接绑定转发测点 + 群控群调，零冗余测点框) */
export interface PvTemplateDef {
  id: string
  name: string
  desc: string
  build: () => { nodes: LogicNode[]; wires: LogicWire[] }
}

export const PV_LOGIC_TEMPLATES: PvTemplateDef[] = [
  {
    id: "quest_if_fan",
    name: "新手入门1：如果温度高就降功率（1块积木秒搭）",
    desc: "零基础体验：仅用 1 个「如果…就…积木」实现过温限载+恢复，点开“试一试”拖动滑块立即见效",
    build: () => {
      const zone = createNodeFromType(
        "group_note",
        40,
        36,
        {
          noteText: "小游戏第1关：点一下右侧的「试一试」，把 [yc:3] 调高到 40 以上，看看积木如何自动发光执行！",
          noteColor: "#0284c7"
        },
        "入门闯关 · 第1关：如果…就…"
      )
      zone.width = 620
      zone.height = 240

      const ifBlock = createNodeFromType(
        "event_if_then",
        72,
        100,
        {
          ifPointToken: "[yc:3]",
          ifOp: ">",
          ifThreshold: "38",
          ifDurationMs: 1000,
          ifKeepMode: 1,
          thenPointType: 4,
          thenPointNo: "4",
          thenValue: "500",
          thenLog: "温度/电压偏高，自动切换为安全功率 500",
          elseEnabled: true,
          elsePointType: 4,
          elsePointNo: "4",
          elseValue: "1000"
        },
        "太热了就降功 · 凉快了恢复"
      )

      const pulseBlock = createNodeFromType(
        "edge_pulse",
        410,
        104,
        {
          pulsePointToken: "[yx:0]",
          pulseEdge: "rise",
          pulseDuration: 0
        },
        "开关合闸变位抓拍"
      )

      return { nodes: [zone, ifBlock, pulseBlock], wires: [] }
    }
  },
  {
    id: "quest_latch_seq",
    name: "新手入门2：缺电自动充 · 顺序接力启停（自锁+流水线）",
    desc: "记忆自锁开关记住“低电开启、满电停止”，配合顺序接力流水线分步合闸→升功率→写日志",
    build: () => {
      const latch = createNodeFromType(
        "state_flipflop",
        60,
        76,
        {
          latchMode: "threshold",
          latchOutVar: "chargeOn",
          latchPointToken: "[yc:5]",
          latchSetVal: "20",
          latchResetVal: "90",
          latchDuration: 500,
          latchAutoExec: false
        },
        "电量低于20充 · 高于90停"
      )

      const seq = createNodeFromType(
        "sequence_step",
        410,
        72,
        {
          seqUsed: 1,
          seqCondExpr: "",
          seqDurationMs: 500,
          seqSteps: [
            { label: "第1棒: 打开主开关", waitMs: 0, pointType: 3, pointNo: "0", content: "1" },
            { label: "第2棒: 等1秒再调功率500", waitMs: 1000, pointType: 4, pointNo: "3", content: "500" },
            { label: "第3棒: 记录启动日记", waitMs: 500, pointType: 5, pointNo: "0", content: "储能补电接力启动完成" }
          ]
        },
        "三步接力补电流水线"
      )

      const guard = createNodeFromType(
        "watchdog_heartbeat",
        60,
        244,
        {
          wdPointToken: "[yc:5]",
          wdTimeoutMs: 10000,
          wdMode: "freeze"
        },
        "电池心跳断线卫士"
      )

      const alarmExec = createNodeFromType(
        "dispatch_exec",
        410,
        240,
        {
          used: 1,
          insRows: [
            {
              label: "断线告警日记",
              pointType: 5,
              pointNo: "0",
              content: "电池数据10秒无变化，请检查通讯",
              intervalBefore: 0,
              intervalAfter: 0
            }
          ]
        },
        "断线提醒执行"
      )

      return {
        nodes: [latch, seq, guard, alarmExec],
        wires: [
          { id: genId("w"), fromNodeId: latch.id, fromPortId: "on", toNodeId: seq.id, toPortId: "trig" },
          { id: genId("w"), fromNodeId: guard.id, fromPortId: "alarm", toNodeId: alarmExec.id, toPortId: "trig" }
        ]
      }
    }
  },
  {
    id: "quest_scale_pulse",
    name: "新手入门3：魔法比例缩放器（0~100% 变 0~5000kW）",
    desc: "将百分比控制信号安全等比例放大为逆变器功率目标，附带安全护栏与四舍五入",
    build: () => {
      const scale = createNodeFromType(
        "math_scale",
        70,
        104,
        {
          scaleOutVar: "powerCmd",
          scaleInDefault: "[yc:5]",
          scaleInMin: "0",
          scaleInMax: "100",
          scaleOutMin: "0",
          scaleOutMax: "5000",
          scaleClamp: true,
          scaleRound: "round"
        },
        "百分比 → 功率魔法缩放"
      )

      const exec = createNodeFromType(
        "dispatch_exec",
        420,
        96,
        {
          used: 1,
          inlineCondExpr: "[yx:0] == 1",
          insRows: [
            {
              label: "下发缩放后功率",
              pointType: 4,
              pointNo: "4",
              content: "{V1}",
              intervalBefore: 0,
              intervalAfter: 0
            }
          ]
        },
        "并网时下发缩放功率"
      )

      return {
        nodes: [scale, exec],
        wires: [{ id: genId("w"), fromNodeId: scale.id, fromPortId: "out", toNodeId: exec.id, toPortId: "val1" }]
      }
    }
  },
  {
    id: "pv_agc_control",
    name: "光伏电站 AGC 群控群调闭环 (20台逆变器示范)",
    desc: "公式块区间SUM聚合20台逆变器有功 -> PI闭环调节 -> 爬坡限幅均分 -> 并网联锁批量遥调下发",
    build: () => {
      const zone = createNodeFromType(
        "group_note",
        24,
        24,
        {
          noteText: "直接绑定转发点位：SUM(0,10,29) 聚合20台逆变器 -> PI调节 -> 爬坡均分 -> 批量遥调20台",
          noteColor: "#0284c7"
        },
        "AGC 群控群调闭环区"
      )
      zone.width = 1120
      zone.height = 410

      const calcSum = createNodeFromType(
        "calc_block",
        56,
        78,
        {
          calcInputs: [],
          calcRows: [
            { varName: "totalP", expression: "SUM(0, 10, 29)", desc: "20台逆变器总有功" },
            { varName: "invAvgP", expression: "(SUM(0, 10, 29) / 20)", desc: "单台逆变器平均有功" },
            { varName: "agcSp", expression: "[yc:7]", desc: "并网调度目标有功" }
          ]
        },
        "逆变器群有功聚合"
      )

      const pid = createNodeFromType(
        "pid_block",
        388,
        68,
        {
          pidOutVar: "agcPidOut",
          pidSpDefault: "$agcSp",
          pidPvDefault: "$totalP",
          pidKp: "0.75",
          pidKi: "0.15",
          pidDeadband: "15",
          pidMin: "0",
          pidMax: "20000"
        },
        "AGC PI 闭环调节"
      )

      const ramp = createNodeFromType(
        "ramp_limit",
        388,
        244,
        {
          rampOutVar: "agcCmd",
          rampTargetDefault: "$agcPidOut",
          rampCurrDefault: "$totalP",
          rampUpStep: "200",
          rampDownStep: "200",
          rampMin: "0",
          rampMax: "20000",
          unitCount: "20",
          unitFactor: "1"
        },
        "爬坡限幅与20台均分"
      )

      const condMat = createNodeFromType(
        "cond_matrix",
        730,
        68,
        {
          condRows: [
            { label: "并网运行", content: "[yx:0] == 1", isbool: 1, duration: 500, iskeep: 1 },
            { label: "远方控制允许", content: "[yx:1] == 1", isbool: 1, duration: 500, iskeep: 1 },
            { label: "偏差越死区", content: "ABS($agcSp - $totalP) > 15", isbool: 0, duration: 1000, iskeep: 1 }
          ],
          combineMode: "AND",
          customLogic: "#1 && #2 && #3"
        },
        "AGC 投入与死区判据"
      )

      const batchIns = Array.from({ length: 20 }, (_, i) => ({
        label: `逆变器#${i + 1}遥调`,
        pointType: 4,
        pointNo: String(4 + i),
        content: "{V1}",
        intervalBefore: i === 0 ? 0 : 20,
        intervalAfter: 0
      }))
      batchIns.push({
        label: "AGC群控日志",
        pointType: 5,
        pointNo: "0",
        content: "AGC群控20台逆变器功率目标下发",
        intervalBefore: 50,
        intervalAfter: 0
      })

      const exec = createNodeFromType(
        "dispatch_exec",
        730,
        244,
        {
          used: 1,
          insRows: batchIns
        },
        "20台逆变器批量遥调"
      )

      const nodes = [zone, calcSum, pid, ramp, condMat, exec]
      const wires: LogicWire[] = [
        { id: genId("w"), fromNodeId: calcSum.id, fromPortId: "out_2", toNodeId: pid.id, toPortId: "sp" },
        { id: genId("w"), fromNodeId: calcSum.id, fromPortId: "out_0", toNodeId: pid.id, toPortId: "pv" },
        { id: genId("w"), fromNodeId: pid.id, fromPortId: "out", toNodeId: ramp.id, toPortId: "target" },
        { id: genId("w"), fromNodeId: calcSum.id, fromPortId: "out_0", toNodeId: ramp.id, toPortId: "curr" },
        { id: genId("w"), fromNodeId: condMat.id, fromPortId: "out", toNodeId: exec.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: ramp.id, fromPortId: "unit", toNodeId: exec.id, toPortId: "val1" }
      ]
      return { nodes, wires }
    }
  },
  {
    id: "pv_avc_voltage",
    name: "光伏电站 AVC 无功电压控制",
    desc: "直选母线电压[yc:3] -> 滞回越限判定 + Q-U下垂计算 -> 下发无功遥调指令",
    build: () => {
      const hyst = createNodeFromType(
        "hysteresis_cmp",
        64,
        74,
        {
          hystInputDefault: "[yc:3]",
          hiLimit: "36.2",
          loLimit: "33.8",
          hystBand: "0.3",
          duration: 2000,
          isbool: 0,
          iskeep: 1
        },
        "母线电压合格带滞回"
      )

      const droop = createNodeFromType(
        "droop_curve",
        64,
        252,
        {
          droopMode: "qu",
          droopOutVar: "avcQ",
          droopMeasDefault: "[yc:3]",
          droopRated: "35.0",
          droopDbPos: "0.4",
          droopDbNeg: "-0.4",
          droopGain: "350",
          droopMax: "450",
          droopMin: "-450",
          droopDuration: 500
        },
        "Q-U 无功下垂计算"
      )

      const gateOr = createNodeFromType(
        "logic_gate",
        404,
        88,
        { gateType: "OR", gateInputCount: 2 },
        "越上限/越下限 OR"
      )

      const exec = createNodeFromType(
        "dispatch_exec",
        700,
        142,
        {
          used: 1,
          insRows: [
            { label: "下发无功目标", pointType: 4, pointNo: "2", content: "{V1}", intervalBefore: 0, intervalAfter: 0 },
            {
              label: "记录AVC日志",
              pointType: 5,
              pointNo: "0",
              content: "AVC触发无功调压下发",
              intervalBefore: 100,
              intervalAfter: 0
            }
          ]
        },
        "AVC 无功指令下发"
      )

      const nodes = [hyst, droop, gateOr, exec]
      const wires: LogicWire[] = [
        { id: genId("w"), fromNodeId: hyst.id, fromPortId: "hi", toNodeId: gateOr.id, toPortId: "in1" },
        { id: genId("w"), fromNodeId: hyst.id, fromPortId: "lo", toNodeId: gateOr.id, toPortId: "in2" },
        { id: genId("w"), fromNodeId: gateOr.id, fromPortId: "out", toNodeId: exec.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: droop.id, fromPortId: "delta", toNodeId: exec.id, toPortId: "val1" }
      ]
      return { nodes, wires }
    }
  },
  {
    id: "primary_freq_reg",
    name: "新能源场站一次调频 (P-f 下垂)",
    desc: "直选电网频率[yc:4] ±0.03Hz死区 -> P-f增量计算 -> 与当前有功[yc:0]叠加下发",
    build: () => {
      const droop = createNodeFromType(
        "droop_curve",
        60,
        140,
        {
          droopMode: "pf",
          droopOutVar: "dfPower",
          droopMeasDefault: "[yc:4]",
          droopRated: "50.00",
          droopDbPos: "0.03",
          droopDbNeg: "-0.03",
          droopGain: "1500",
          droopMax: "300",
          droopMin: "-300",
          droopDuration: 200
        },
        "一次调频 P-f 下垂"
      )

      const calcTarget = createNodeFromType(
        "calc_block",
        400,
        214,
        {
          calcInputs: [{ portId: "in1", label: "dP", defaultExpr: "$dfPower" }],
          calcRows: [
            { varName: "pfrTarget", expression: "MIN(MAX([yc:0] + {in1}, 0), 3200)", desc: "一次调频叠加目标" }
          ]
        },
        "有功基准叠加增量"
      )

      const condMat = createNodeFromType(
        "cond_matrix",
        400,
        56,
        {
          condRows: [
            { label: "一次调频投入", content: "[yx:0] == 1", isbool: 1, duration: 200, iskeep: 1 },
            { label: "频率越死区", content: "ABS([yc:4] - 50) > 0.03", isbool: 0, duration: 200, iskeep: 1 }
          ],
          combineMode: "AND"
        },
        "一次调频触发条件"
      )

      const exec = createNodeFromType(
        "dispatch_exec",
        740,
        120,
        {
          used: 1,
          insRows: [
            { label: "快速调节有功", pointType: 4, pointNo: "0", content: "{V1}", intervalBefore: 0, intervalAfter: 0 },
            {
              label: "调频动作记录",
              pointType: 5,
              pointNo: "0",
              content: "一次调频快速功率响应",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "调频快速响应下发"
      )

      const nodes = [droop, condMat, calcTarget, exec]
      const wires: LogicWire[] = [
        { id: genId("w"), fromNodeId: droop.id, fromPortId: "delta", toNodeId: calcTarget.id, toPortId: "in1" },
        { id: genId("w"), fromNodeId: condMat.id, fromPortId: "out", toNodeId: exec.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: calcTarget.id, fromPortId: "out_0", toNodeId: exec.id, toPortId: "val1" }
      ]
      return { nodes, wires }
    }
  },
  {
    id: "bess_soc_charge",
    name: "储能(BESS)削峰填谷与SOC控制",
    desc: "直选SOC[yc:5]滞回保护 + 负荷计划表[yc:6] + 模式优先级切换 -> PCS功率联锁下发",
    build: () => {
      const socHyst = createNodeFromType(
        "hysteresis_cmp",
        60,
        64,
        {
          hystInputDefault: "[yc:5]",
          hiLimit: "92",
          loLimit: "12",
          hystBand: "3",
          duration: 1000,
          isbool: 0,
          iskeep: 1
        },
        "SOC 防过充/过放滞回"
      )

      const sched = createNodeFromType(
        "time_schedule",
        60,
        240,
        {
          schedOutVar: "pcsPlan",
          schedRows: [
            { label: "高峰削峰放电", condExpr: "[yc:6] > 1200", outputExpr: "MIN([yc:6] - 1200, 500)" },
            { label: "低谷填谷充电", condExpr: "[yc:6] < 400", outputExpr: "-MIN(400 - [yc:6], 500)" }
          ],
          schedDefaultExpr: "0"
        },
        "削峰填谷功率计划"
      )

      const mux = createNodeFromType(
        "selector_mux",
        400,
        240,
        {
          muxOutVar: "pcsCmd",
          muxBranches: [
            { label: "BMS离线闭锁", condExpr: "[yx:3] == 0", valExpr: "0" },
            { label: "执行计划功率", condExpr: "[yx:3] == 1", valExpr: "{v1}" }
          ],
          muxDefaultExpr: "0"
        },
        "储能运行模式切换"
      )

      const condMat = createNodeFromType(
        "cond_matrix",
        400,
        64,
        {
          condRows: [
            { label: "BMS就绪", content: "[yx:3] == 1", isbool: 1, duration: 500, iskeep: 1 },
            { label: "功率越死区", content: "ABS($pcsCmd) > 20", isbool: 0, duration: 1000, iskeep: 1 }
          ],
          combineMode: "AND"
        },
        "储能动作联锁条件"
      )

      const gateAnd = createNodeFromType(
        "logic_gate",
        740,
        74,
        { gateType: "AND", gateInputCount: 2 },
        "SOC安全联锁 AND"
      )

      const exec = createNodeFromType(
        "dispatch_exec",
        740,
        234,
        {
          used: 1,
          insRows: [
            { label: "下发PCS功率", pointType: 4, pointNo: "3", content: "{V1}", intervalBefore: 0, intervalAfter: 0 },
            {
              label: "储能控制日志",
              pointType: 5,
              pointNo: "0",
              content: "储能削峰填谷策略执行",
              intervalBefore: 100,
              intervalAfter: 0
            }
          ]
        },
        "PCS 充放电指令下发"
      )

      const nodes = [socHyst, sched, mux, condMat, gateAnd, exec]
      const wires: LogicWire[] = [
        { id: genId("w"), fromNodeId: sched.id, fromPortId: "out", toNodeId: mux.id, toPortId: "v1" },
        { id: genId("w"), fromNodeId: socHyst.id, fromPortId: "ok", toNodeId: gateAnd.id, toPortId: "in1" },
        { id: genId("w"), fromNodeId: condMat.id, fromPortId: "out", toNodeId: gateAnd.id, toPortId: "in2" },
        { id: genId("w"), fromNodeId: gateAnd.id, fromPortId: "out", toNodeId: exec.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: mux.id, fromPortId: "out", toNodeId: exec.id, toPortId: "val1" }
      ]
      return { nodes, wires }
    }
  },
  {
    id: "avc_qu_curve",
    name: "AVC 分段折线 Q-U 曲线与延时联锁",
    desc: "母线电压[yc:3]查表分段折线 Q-U 曲线 -> 延时防抖 TON 联锁 -> 下发无功目标",
    build: () => {
      const curve = createNodeFromType(
        "lookup_curve",
        70,
        84,
        {
          lookupOutVar: "quTarget",
          lookupXDefault: "[yc:3]",
          lookupPoints: [
            { x: "33.5", y: "450" },
            { x: "34.6", y: "0" },
            { x: "35.4", y: "0" },
            { x: "36.5", y: "-450" }
          ]
        },
        "Q-U 分段无功曲线"
      )

      const timer = createNodeFromType(
        "timer_edge",
        70,
        248,
        {
          timerCondDefault: "ABS($quTarget) > 10",
          timerDuration: 1500,
          timerMode: "keep",
          timerIsBool: 0
        },
        "无功动作延时防抖 TON"
      )

      const exec = createNodeFromType(
        "dispatch_exec",
        430,
        136,
        {
          used: 1,
          trigCombineMode: "AND",
          inlineCondExpr: "[yx:0] == 1",
          insRows: [
            { label: "无功目标遥调", pointType: 4, pointNo: "2", content: "{V1}", intervalBefore: 0, intervalAfter: 0 },
            {
              label: "AVC曲线日志",
              pointType: 5,
              pointNo: "0",
              content: "AVC Q-U曲线查表指令下发",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "AVC 无功群控下发"
      )

      const nodes = [curve, timer, exec]
      const wires: LogicWire[] = [
        { id: genId("w"), fromNodeId: timer.id, fromPortId: "q", toNodeId: exec.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: curve.id, fromPortId: "y", toNodeId: exec.id, toPortId: "val1" }
      ]
      return { nodes, wires }
    }
  },
  {
    id: "bess_microgrid_11step",
    name: "光储柴微电网并离网 11 步全流程控制",
    desc: "完整覆盖：步骤1通讯/并离网判定 -> 并网(防逆流/柴发300s/PCS/合闸/DCDC/5kW死区/BMS4区10%强充) / 离网(分闸声光/DCDC/离网截止启柴发)",
    build: () => {
      const zRoot = createNodeFromType(
        "group_note",
        20,
        20,
        {
          noteText:
            "总控入口：yx1&yx2进线通讯 → yc0>=360V 并网(上) / <360V 离网(下)。试一试可调 yc0=0 切换离网、yc1>yc2 测试逆功率！",
          noteColor: "#0284c7"
        },
        "步骤 1 · 通讯检查与并离网判定区"
      )
      zRoot.width = 680
      zRoot.height = 420

      const zGrid = createNodeFromType(
        "group_note",
        740,
        20,
        {
          noteText:
            "并网路线(步骤2~7)：防逆功率 → 柴发恢复300s停机 → PCS切并网 → 合闸消警 → 分体DCDC → 5kW死区调功 + BMS四区间(10%强充)",
          noteColor: "#16a34a"
        },
        "并网运行控制区 · 步骤 2 ~ 步骤 7"
      )
      zGrid.width = 2320
      zGrid.height = 760

      const zIsl = createNodeFromType(
        "group_note",
        740,
        810,
        {
          noteText:
            "离网路线(步骤8~11)：分进线开关 → 柴发未运行开声光/运行关声光 → PCS切离网 → 离网DCDC维护 → 放尽启柴发停PCS",
          noteColor: "#d97706"
        },
        "离网运行控制区 · 步骤 8 ~ 步骤 11"
      )
      zIsl.width = 2320
      zIsl.height = 680

      // ========== 步骤 1：通讯 & 并离网判定 ==========
      const s1Comm = createNodeFromType(
        "branch_gate",
        44,
        96,
        {
          branchCombineMode: "OR",
          branchCondRows: [
            { label: "进线柜1通讯异常", content: "[yx:1] == 0", isbool: 1, duration: 500, iskeep: 1 },
            { label: "进线柜2通讯异常", content: "[yx:2] == 0", isbool: 1, duration: 500, iskeep: 1 }
          ]
        },
        "步骤1 通讯异常判定"
      )
      const execCommStop = createNodeFromType(
        "dispatch_exec",
        380,
        66,
        {
          used: 1,
          insRows: [
            { label: "PCS设置关机", pointType: 3, pointNo: "0", content: "0", intervalBefore: 0, intervalAfter: 0 },
            { label: "PCS有功置0", pointType: 4, pointNo: "1", content: "0", intervalBefore: 50, intervalAfter: 0 },
            {
              label: "通讯异常日志",
              pointType: 5,
              pointNo: "0",
              content: "步骤1: 进线柜通讯异常, PCS停机清零",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "通讯异常 → PCS关机P=0"
      )
      const s1GridOrIsl = createNodeFromType(
        "branch_gate",
        380,
        246,
        {
          branchCombineMode: "AND",
          branchCondRows: [{ label: "系统电压并网判定", content: "[yc:0] >= 360", isbool: 0, duration: 500, iskeep: 1 }]
        },
        "步骤1 系统电压并/离网"
      )

      // ========== 并网步骤 2 ~ 步骤 5 ==========
      const s2Rev = createNodeFromType(
        "branch_gate",
        772,
        88,
        {
          branchCombineMode: "AND",
          branchCondRows: [
            { label: "系统功率超上限报警值", content: "[yc:1] > [yc:2]", isbool: 0, duration: 200, iskeep: 1 }
          ]
        },
        "步骤2 逆功率越上限?"
      )
      const execRevStop = createNodeFromType(
        "dispatch_exec",
        1096,
        64,
        {
          used: 1,
          insRows: [
            { label: "逆功率PCS关机", pointType: 3, pointNo: "0", content: "0", intervalBefore: 0, intervalAfter: 0 },
            { label: "逆功率PCS有功0", pointType: 4, pointNo: "1", content: "0", intervalBefore: 50, intervalAfter: 0 },
            {
              label: "逆功率保护日志",
              pointType: 5,
              pointNo: "0",
              content: "步骤2: 发生逆功率, PCS关机有功置0",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "步骤2 逆功率停机清零"
      )

      const s3Dg = createNodeFromType(
        "branch_gate",
        1096,
        236,
        {
          branchCombineMode: "AND",
          branchCondRows: [
            { label: "柴发正在运行", content: "[yx:4] == 1", isbool: 1, duration: 0, iskeep: 1 },
            { label: "并网电压恢复>300秒", content: "[yc:0] >= 360", isbool: 0, duration: 300000, iskeep: 1 }
          ]
        },
        "步骤3 柴发恢复>300s?"
      )
      const execStopDg = createNodeFromType(
        "dispatch_exec",
        1420,
        204,
        {
          used: 1,
          inlineCondExpr: "[yx:0] == 1 && [yx:5] == 1",
          insRows: [
            { label: "关闭柴发", pointType: 3, pointNo: "4", content: "0", intervalBefore: 0, intervalAfter: 0 },
            {
              label: "关柴发日志",
              pointType: 5,
              pointNo: "0",
              content: "步骤3: 并网恢复超300s自动停柴发",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "步骤3 自动并网停柴发"
      )

      const s4PcsMode = createNodeFromType(
        "branch_gate",
        1420,
        358,
        {
          branchCombineMode: "AND",
          branchCondRows: [{ label: "PCS处于离网状态", content: "[yx:6] == 0", isbool: 1, duration: 200, iskeep: 1 }]
        },
        "步骤4 PCS当前离网?"
      )
      const execPcsToGrid = createNodeFromType(
        "dispatch_exec",
        1746,
        296,
        {
          used: 1,
          inlineCondExpr: "[yx:0] == 1",
          insRows: [
            { label: "切PCS为并网", pointType: 3, pointNo: "2", content: "1", intervalBefore: 0, intervalAfter: 0 },
            { label: "PCS设置关机", pointType: 3, pointNo: "0", content: "0", intervalBefore: 50, intervalAfter: 0 },
            { label: "PCS有功置0", pointType: 4, pointNo: "1", content: "0", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "步骤4 PCS切并网且停机"
      )

      const s5Breaker = createNodeFromType(
        "branch_gate",
        1746,
        452,
        {
          branchCombineMode: "AND",
          branchCondRows: [{ label: "总进线开关分位", content: "[yx:3] == 0", isbool: 1, duration: 200, iskeep: 1 }]
        },
        "步骤5 总进线开关分?"
      )
      const execCloseBrk = createNodeFromType(
        "dispatch_exec",
        2078,
        396,
        {
          used: 1,
          inlineCondExpr: "[yx:0] == 1",
          insRows: [
            { label: "合总进线开关", pointType: 3, pointNo: "3", content: "1", intervalBefore: 0, intervalAfter: 0 },
            {
              label: "合闸日志",
              pointType: 5,
              pointNo: "0",
              content: "步骤5: 自动合总进线开关",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "步骤5 自动合总开关"
      )
      const execGridAlarmOff = createNodeFromType(
        "dispatch_exec",
        2078,
        544,
        {
          used: 1,
          insRows: [
            { label: "关闭声光报警", pointType: 3, pointNo: "5", content: "0", intervalBefore: 0, intervalAfter: 0 }
          ]
        },
        "步骤5 合位关声光报警"
      )

      // ========== 并网步骤 6（分体机 DCDC） & 步骤 7（死区调功 + BMS 四区） ==========
      const s6Dcdc = createNodeFromType(
        "branch_gate",
        772,
        390,
        {
          branchCombineMode: "OR",
          branchCondRows: [
            { label: "BMS通讯异常", content: "[yx:10] == 0", isbool: 1, duration: 500, iskeep: 1 },
            {
              label: "BMS达充电截止不能充",
              content: "([yx:11] == 1 && [yc:5] >= 820) || ([yx:11] == 0 && [yc:6] >= 95)",
              isbool: 0,
              duration: 500,
              iskeep: 1
            }
          ]
        },
        "步骤6 分体机DCDC判定"
      )
      const execDcdcOffGrid = createNodeFromType(
        "dispatch_exec",
        1096,
        420,
        {
          used: 1,
          inlineCondExpr: "[yx:13] == 1",
          insRows: [
            { label: "DCDC有功置0", pointType: 4, pointNo: "7", content: "0", intervalBefore: 0, intervalAfter: 0 },
            { label: "DCDC设置关机", pointType: 3, pointNo: "6", content: "0", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "步骤6 DCDC清零关机"
      )
      const execDcdcOnGrid = createNodeFromType(
        "dispatch_exec",
        1096,
        580,
        {
          used: 1,
          inlineCondExpr: "[yx:12] == 0",
          insRows: [
            { label: "DCDC开机", pointType: 3, pointNo: "6", content: "1", intervalBefore: 0, intervalAfter: 0 },
            { label: "DCDC设额定值", pointType: 4, pointNo: "7", content: "500", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "步骤6 DCDC开机设额定"
      )

      const dbCtrl = createNodeFromType(
        "deadband_ctrl",
        1420,
        536,
        {
          dbOutVar: "gridPcsTarget",
          dbSysPoint: "[yc:1]",
          dbLimitExpr: "[yc:2]",
          dbMarginExpr: "[yc:3]",
          dbCurrPcsExpr: "[yc:4]",
          dbDeadband: "5",
          dbCalcMode: "target_direct",
          dbMinOut: "-500",
          dbMaxOut: "500",
          dbDurationMs: 500
        },
        "步骤7 防逆流与5kW死区"
      )
      const bmsGrid = createNodeFromType(
        "bms_zone",
        1746,
        594,
        {
          bmsOutVar: "gridBmsRech",
          bmsModeSwitchExpr: "[yx:11] == 1",
          bmsVoltToken: "[yc:5]",
          bmsSocToken: "[yc:6]",
          bmsChgCutV: "820",
          bmsDisCutV: "680",
          bmsRechV: "650",
          bmsChgCutSoc: "95",
          bmsDisCutSoc: "15",
          bmsRechSoc: "10",
          bmsRatedPower: "500",
          bmsRechPct: "10",
          bmsChgSign: -1
        },
        "步骤7 并网BMS四区分析"
      )

      const execS7NoPcs = createNodeFromType(
        "dispatch_exec",
        2440,
        66,
        {
          used: 1,
          inlineCondExpr: "[yx:7] == 0",
          insRows: [
            { label: "PCS设置关机", pointType: 3, pointNo: "0", content: "0", intervalBefore: 0, intervalAfter: 0 },
            { label: "PCS有功置0", pointType: 4, pointNo: "1", content: "0", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "7.1 PCS不可充放→关机"
      )
      const execS7BmsOn = createNodeFromType(
        "dispatch_exec",
        2440,
        196,
        {
          used: 1,
          inlineCondExpr: "[yx:9] == 0 && (([yx:11] == 1 && [yc:5] > 650) || ([yx:11] == 0 && [yc:6] > 10))",
          insRows: [{ label: "BMS开机", pointType: 3, pointNo: "8", content: "1", intervalBefore: 0, intervalAfter: 0 }]
        },
        "7.2 BMS关机→自动开机"
      )
      const execS7PcsOn = createNodeFromType(
        "dispatch_exec",
        2440,
        312,
        {
          used: 1,
          inlineCondExpr: "[yx:8] == 0 && [yx:7] == 1 && [yc:1] <= [yc:2]",
          insRows: [{ label: "PCS开机", pointType: 3, pointNo: "0", content: "1", intervalBefore: 0, intervalAfter: 0 }]
        },
        "7.3 PCS无逆功→开机"
      )
      const execS7Both = createNodeFromType(
        "dispatch_exec",
        2760,
        100,
        {
          used: 1,
          trigCombineMode: "AND",
          inlineCondExpr: "[yx:8] == 1 && [yx:9] == 1",
          insRows: [
            { label: "并网死区调功", pointType: 4, pointNo: "1", content: "{V1}", intervalBefore: 0, intervalAfter: 0 }
          ]
        },
        "7.4.1 能充放·5kW死区调"
      )
      const execS7OnlyDis = createNodeFromType(
        "dispatch_exec",
        2760,
        248,
        {
          used: 1,
          trigCombineMode: "AND",
          inlineCondExpr: "[yx:8] == 1 && [yx:9] == 1",
          insRows: [
            {
              label: "仅放模式按防逆流调节",
              pointType: 4,
              pointNo: "1",
              content: "{V1}",
              intervalBefore: 0,
              intervalAfter: 0
            }
          ]
        },
        "7.4.2 充截止·仅放调功"
      )
      const execS7OnlyChg = createNodeFromType(
        "dispatch_exec",
        2760,
        396,
        {
          used: 1,
          trigCombineMode: "AND",
          inlineCondExpr: "[yx:8] == 1 && [yx:9] == 1",
          insRows: [
            { label: "放电截止PCS设0", pointType: 4, pointNo: "1", content: "0", intervalBefore: 0, intervalAfter: 0 }
          ]
        },
        "7.4.3 放截止→PCS=0"
      )
      const execS7MustChg = createNodeFromType(
        "dispatch_exec",
        2760,
        544,
        {
          used: 1,
          trigCombineMode: "AND",
          inlineCondExpr: "[yx:8] == 1 && [yx:9] == 1",
          insRows: [
            {
              label: "10%额定功率回充",
              pointType: 4,
              pointNo: "1",
              content: "{V1}",
              intervalBefore: 0,
              intervalAfter: 0
            },
            {
              label: "强充日志",
              pointType: 5,
              pointNo: "0",
              content: "步骤7.4.4: 电量过低触发10%额定回充",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "7.4.4 过低→10%回充"
      )

      // ========== 离网步骤 8 ~ 步骤 11 ==========
      const s8Breaker = createNodeFromType(
        "branch_gate",
        772,
        884,
        {
          branchCombineMode: "AND",
          branchCondRows: [{ label: "总进线开关处于合位", content: "[yx:3] == 1", isbool: 1, duration: 200, iskeep: 1 }]
        },
        "步骤8 离网开关合位?"
      )
      const execOpenBrk = createNodeFromType(
        "dispatch_exec",
        1096,
        860,
        {
          used: 1,
          inlineCondExpr: "[yx:0] == 1",
          insRows: [
            { label: "分总进线开关", pointType: 3, pointNo: "3", content: "0", intervalBefore: 0, intervalAfter: 0 },
            {
              label: "离网分闸日志",
              pointType: 5,
              pointNo: "0",
              content: "步骤8: 离网状态自动分总进线开关",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "步骤8 自动分总开关"
      )
      const s8DgAlarm = createNodeFromType(
        "branch_gate",
        1096,
        1014,
        {
          branchCombineMode: "AND",
          branchCondRows: [{ label: "柴发未运行", content: "[yx:4] == 0", isbool: 1, duration: 200, iskeep: 1 }]
        },
        "步骤8 柴发未运行?"
      )
      const execIslAlarmOn = createNodeFromType(
        "dispatch_exec",
        1420,
        866,
        {
          used: 1,
          insRows: [
            { label: "开启声光报警", pointType: 3, pointNo: "5", content: "1", intervalBefore: 0, intervalAfter: 0 }
          ]
        },
        "步骤8 无柴发→开声光"
      )
      const execIslAlarmOff = createNodeFromType(
        "dispatch_exec",
        1420,
        992,
        {
          used: 1,
          insRows: [
            { label: "关闭声光报警", pointType: 3, pointNo: "5", content: "0", intervalBefore: 0, intervalAfter: 0 }
          ]
        },
        "步骤8 柴发运行→关声光"
      )

      const s9PcsMode = createNodeFromType(
        "branch_gate",
        1420,
        1120,
        {
          branchCombineMode: "AND",
          branchCondRows: [{ label: "PCS处于并网状态", content: "[yx:6] == 1", isbool: 1, duration: 200, iskeep: 1 }]
        },
        "步骤9 PCS当前并网?"
      )
      const execPcsToIsl = createNodeFromType(
        "dispatch_exec",
        1746,
        1030,
        {
          used: 1,
          inlineCondExpr: "[yx:0] == 1",
          insRows: [
            { label: "切PCS为离网", pointType: 3, pointNo: "2", content: "0", intervalBefore: 0, intervalAfter: 0 },
            { label: "PCS设置关机", pointType: 3, pointNo: "0", content: "0", intervalBefore: 50, intervalAfter: 0 },
            { label: "PCS有功置0", pointType: 4, pointNo: "1", content: "0", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "步骤9 PCS切离网且停机"
      )

      const s10Dcdc = createNodeFromType(
        "branch_gate",
        1746,
        1196,
        {
          branchCombineMode: "OR",
          branchCondRows: [
            { label: "BMS通讯异常", content: "[yx:10] == 0", isbool: 1, duration: 500, iskeep: 1 },
            {
              label: "离网BMS达充截止不能充",
              content: "([yx:11] == 1 && [yc:5] >= 830) || ([yx:11] == 0 && [yc:6] >= 98)",
              isbool: 0,
              duration: 500,
              iskeep: 1
            }
          ]
        },
        "步骤10 离网DCDC判定"
      )
      const execDcdcOffIsl = createNodeFromType(
        "dispatch_exec",
        2078,
        1178,
        {
          used: 1,
          inlineCondExpr: "[yx:13] == 1",
          insRows: [
            { label: "DCDC有功置0", pointType: 4, pointNo: "7", content: "0", intervalBefore: 0, intervalAfter: 0 },
            { label: "DCDC设置关机", pointType: 3, pointNo: "6", content: "0", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "步骤10 离网DCDC关机"
      )
      const execDcdcOnIsl = createNodeFromType(
        "dispatch_exec",
        2078,
        1326,
        {
          used: 1,
          inlineCondExpr: "[yx:12] == 0",
          insRows: [
            { label: "DCDC开机", pointType: 3, pointNo: "6", content: "1", intervalBefore: 0, intervalAfter: 0 },
            { label: "DCDC设额定值", pointType: 4, pointNo: "7", content: "500", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "步骤10 离网DCDC开机"
      )

      const bmsIsl = createNodeFromType(
        "bms_zone",
        2078,
        920,
        {
          bmsOutVar: "islBmsRech",
          bmsModeSwitchExpr: "[yx:11] == 1",
          bmsVoltToken: "[yc:5]",
          bmsSocToken: "[yc:6]",
          bmsChgCutV: "830",
          bmsDisCutV: "660",
          bmsRechV: "640",
          bmsChgCutSoc: "98",
          bmsDisCutSoc: "10",
          bmsRechSoc: "8",
          bmsRatedPower: "500",
          bmsRechPct: "10",
          bmsChgSign: -1
        },
        "步骤11 离网BMS分析"
      )

      const execS11NoPcs = createNodeFromType(
        "dispatch_exec",
        2440,
        856,
        {
          used: 1,
          inlineCondExpr: "[yx:7] == 0",
          insRows: [
            { label: "PCS设置关机", pointType: 3, pointNo: "0", content: "0", intervalBefore: 0, intervalAfter: 0 },
            { label: "PCS有功置0", pointType: 4, pointNo: "1", content: "0", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "11.1 PCS不可充放→关机"
      )
      const execS11BmsOn = createNodeFromType(
        "dispatch_exec",
        2440,
        984,
        {
          used: 1,
          inlineCondExpr: "[yx:9] == 0 && (([yx:11] == 1 && [yc:5] > 660) || ([yx:11] == 0 && [yc:6] > 10))",
          insRows: [{ label: "BMS开机", pointType: 3, pointNo: "8", content: "1", intervalBefore: 0, intervalAfter: 0 }]
        },
        "11.2 BMS能放→开机"
      )
      const execS11PcsOn = createNodeFromType(
        "dispatch_exec",
        2440,
        1112,
        {
          used: 1,
          inlineCondExpr: "[yx:8] == 0 && [yx:7] == 1",
          insRows: [{ label: "PCS开机", pointType: 3, pointNo: "0", content: "1", intervalBefore: 0, intervalAfter: 0 }]
        },
        "11.3 PCS可充放→开机"
      )
      const gateIslNoDis = createNodeFromType(
        "logic_gate",
        2440,
        1240,
        { gateType: "OR", gateInputCount: 2 },
        "离网不能放电汇总 OR"
      )
      const execIslStartDg = createNodeFromType(
        "dispatch_exec",
        2760,
        1216,
        {
          used: 1,
          trigCombineMode: "AND",
          inlineCondExpr: "[yx:0] == 1 && [yx:8] == 1 && [yx:9] == 1",
          insRows: [
            { label: "启动柴发", pointType: 3, pointNo: "4", content: "1", intervalBefore: 0, intervalAfter: 0 },
            {
              label: "离网启柴发日志",
              pointType: 5,
              pointNo: "0",
              content: "步骤11.4.1: BMS不能放电, 启动柴发保供电",
              intervalBefore: 50,
              intervalAfter: 0
            }
          ]
        },
        "11.4.1 放尽→启动柴发"
      )
      const execIslDgStopPcs = createNodeFromType(
        "dispatch_exec",
        2760,
        1044,
        {
          used: 1,
          inlineCondExpr: "[yx:4] == 1",
          insRows: [
            { label: "PCS设置关机", pointType: 3, pointNo: "0", content: "0", intervalBefore: 0, intervalAfter: 0 },
            { label: "PCS有功置0", pointType: 4, pointNo: "1", content: "0", intervalBefore: 50, intervalAfter: 0 }
          ]
        },
        "11.4.1 柴发已启→停PCS"
      )

      const nodes = [
        zRoot,
        zGrid,
        zIsl,
        s1Comm,
        execCommStop,
        s1GridOrIsl,
        s2Rev,
        execRevStop,
        s3Dg,
        execStopDg,
        s4PcsMode,
        execPcsToGrid,
        s5Breaker,
        execCloseBrk,
        execGridAlarmOff,
        s6Dcdc,
        execDcdcOffGrid,
        execDcdcOnGrid,
        dbCtrl,
        bmsGrid,
        execS7NoPcs,
        execS7BmsOn,
        execS7PcsOn,
        execS7Both,
        execS7OnlyDis,
        execS7OnlyChg,
        execS7MustChg,
        s8Breaker,
        execOpenBrk,
        s8DgAlarm,
        execIslAlarmOn,
        execIslAlarmOff,
        s9PcsMode,
        execPcsToIsl,
        s10Dcdc,
        execDcdcOffIsl,
        execDcdcOnIsl,
        bmsIsl,
        execS11NoPcs,
        execS11BmsOn,
        execS11PcsOn,
        gateIslNoDis,
        execIslStartDg,
        execIslDgStopPcs
      ]

      const wires: LogicWire[] = [
        // Step 1
        { id: genId("w"), fromNodeId: s1Comm.id, fromPortId: "yes", toNodeId: execCommStop.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s1Comm.id, fromPortId: "no", toNodeId: s1GridOrIsl.id, toPortId: "en" },
        // Grid chain Step 2 -> 5
        { id: genId("w"), fromNodeId: s1GridOrIsl.id, fromPortId: "yes", toNodeId: s2Rev.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s2Rev.id, fromPortId: "yes", toNodeId: execRevStop.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s2Rev.id, fromPortId: "no", toNodeId: s3Dg.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s3Dg.id, fromPortId: "yes", toNodeId: execStopDg.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s3Dg.id, fromPortId: "no", toNodeId: s4PcsMode.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s4PcsMode.id, fromPortId: "yes", toNodeId: execPcsToGrid.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s4PcsMode.id, fromPortId: "no", toNodeId: s5Breaker.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "yes", toNodeId: execCloseBrk.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: execGridAlarmOff.id, toPortId: "trig" },
        // Grid Step 6 (DCDC)
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: s6Dcdc.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s6Dcdc.id, fromPortId: "yes", toNodeId: execDcdcOffGrid.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s6Dcdc.id, fromPortId: "no", toNodeId: execDcdcOnGrid.id, toPortId: "trig" },
        // Grid Step 7
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: execS7NoPcs.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: execS7BmsOn.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: execS7PcsOn.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: execS7Both.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: bmsGrid.id, fromPortId: "canBoth", toNodeId: execS7Both.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: dbCtrl.id, fromPortId: "needAdj", toNodeId: execS7Both.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: dbCtrl.id, fromPortId: "target", toNodeId: execS7Both.id, toPortId: "val1" },
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: execS7OnlyDis.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: bmsGrid.id, fromPortId: "onlyDis", toNodeId: execS7OnlyDis.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: dbCtrl.id, fromPortId: "needAdj", toNodeId: execS7OnlyDis.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: dbCtrl.id, fromPortId: "target", toNodeId: execS7OnlyDis.id, toPortId: "val1" },
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: execS7OnlyChg.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: bmsGrid.id, fromPortId: "onlyChg", toNodeId: execS7OnlyChg.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s5Breaker.id, fromPortId: "no", toNodeId: execS7MustChg.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: bmsGrid.id, fromPortId: "mustChg", toNodeId: execS7MustChg.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: bmsGrid.id, fromPortId: "rechPow", toNodeId: execS7MustChg.id, toPortId: "val1" },
        // Island chain Step 8 -> 11
        { id: genId("w"), fromNodeId: s1GridOrIsl.id, fromPortId: "no", toNodeId: s8Breaker.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s8Breaker.id, fromPortId: "yes", toNodeId: execOpenBrk.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s8Breaker.id, fromPortId: "no", toNodeId: s8DgAlarm.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s8DgAlarm.id, fromPortId: "yes", toNodeId: execIslAlarmOn.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s8DgAlarm.id, fromPortId: "no", toNodeId: execIslAlarmOff.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s8Breaker.id, fromPortId: "no", toNodeId: s9PcsMode.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s9PcsMode.id, fromPortId: "yes", toNodeId: execPcsToIsl.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s9PcsMode.id, fromPortId: "no", toNodeId: s10Dcdc.id, toPortId: "en" },
        { id: genId("w"), fromNodeId: s10Dcdc.id, fromPortId: "yes", toNodeId: execDcdcOffIsl.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s10Dcdc.id, fromPortId: "no", toNodeId: execDcdcOnIsl.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s9PcsMode.id, fromPortId: "no", toNodeId: execS11NoPcs.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s9PcsMode.id, fromPortId: "no", toNodeId: execS11BmsOn.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s9PcsMode.id, fromPortId: "no", toNodeId: execS11PcsOn.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: s9PcsMode.id, fromPortId: "no", toNodeId: execIslDgStopPcs.id, toPortId: "trig" },
        { id: genId("w"), fromNodeId: bmsIsl.id, fromPortId: "onlyChg", toNodeId: gateIslNoDis.id, toPortId: "in1" },
        { id: genId("w"), fromNodeId: bmsIsl.id, fromPortId: "mustChg", toNodeId: gateIslNoDis.id, toPortId: "in2" },
        { id: genId("w"), fromNodeId: s9PcsMode.id, fromPortId: "no", toNodeId: execIslStartDg.id, toPortId: "trig" },
        {
          id: genId("w"),
          fromNodeId: gateIslNoDis.id,
          fromPortId: "out",
          toNodeId: execIslStartDg.id,
          toPortId: "trig"
        }
      ]
      return { nodes, wires }
    }
  }
]
