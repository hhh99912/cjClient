<template>
  <!-- 无限画布功能分区框 -->
  <div
    v-if="node.nodeType === 'group_note'"
    class="logic-note-card"
    :class="{ 'is-selected': selected, 'is-disabled': node.disabled }"
    :style="{
      borderColor: node.data.noteColor || '#0284c7',
      backgroundColor: `${node.data.noteColor || '#0284c7'}0a`
    }"
  >
    <div
      class="note-header"
      :style="{ color: node.data.noteColor || '#0284c7' }"
      @mousedown="emit('node-mousedown', $event)"
    >
      <span class="note-title">{{ node.title }}</span>
    </div>
    <div class="note-body">{{ node.data.noteText }}</div>
  </div>

  <!-- 工业功能块卡片 -->
  <div
    v-else
    class="fbd-block-card"
    :class="{
      'is-selected': selected,
      'is-error': hasError && !node.disabled,
      'is-sim-active': simActive && !node.disabled,
      'is-disabled': node.disabled
    }"
    @mousedown="emit('node-mousedown', $event)"
    @dblclick.stop="emit('node-dblclick')"
  >
    <div class="fbd-header" :style="{ backgroundColor: catMeta.bg, borderBottomColor: `${catMeta.color}30` }">
      <span class="fbd-kind" :style="{ color: catMeta.color }">{{ kindTag }}</span>
      <span class="fbd-title" :title="node.title">{{ node.title }}</span>
      <span v-if="node.disabled" class="fbd-bypass-text">旁路</span>
      <span v-else-if="badge" class="fbd-id-code">{{ badge }}</span>
    </div>

    <div class="fbd-body" :style="bodyPaddingStyle">
      <!-- 0. 零基础一分钟积木 -->
      <template v-if="node.nodeType === 'event_if_then'">
        <div class="fbd-kv-row">
          <span class="kv-key">如果</span>
          <span class="kv-val">
            {{ node.data.ifPointToken || "[yc:0]" }}
            {{ node.data.ifOp === "changed" ? "发生改变" : `${node.data.ifOp || ">"} ${node.data.ifThreshold ?? 0}` }}
          </span>
        </div>
        <div class="fbd-kv-row">
          <span class="kv-key" style="color: #dc2626">就做</span>
          <span class="kv-val">
            {{
              Number(node.data.thenPointType) === 5
                ? `日志: ${node.data.thenValue || "触发"}`
                : `${insTypeName(node.data.thenPointType ?? 4)}${node.data.thenPointNo ?? 0}=${node.data.thenValue ?? 0}`
            }}
          </span>
        </div>
        <div class="fbd-sub-line">
          <span v-if="node.data.elseEnabled">否则→{{ node.data.elseValue ?? 0 }} · </span>
          {{ Number(node.data.ifDurationMs || 0) > 0 ? `稳住 ${node.data.ifDurationMs}ms` : "立即动作" }}
        </div>
      </template>

      <template v-else-if="node.nodeType === 'state_flipflop'">
        <div class="fbd-kv-row">
          <span class="kv-key" style="color: #16a34a">开启</span>
          <span class="kv-val">
            {{
              node.data.latchMode === "dual_cond"
                ? node.data.latchSetExpr
                : `${node.data.latchPointToken || "[yc:5]"} < ${node.data.latchSetVal ?? 20}`
            }}
          </span>
        </div>
        <div class="fbd-kv-row">
          <span class="kv-key" style="color: #d97706">停止</span>
          <span class="kv-val">
            {{
              node.data.latchMode === "dual_cond"
                ? node.data.latchResetExpr
                : `${node.data.latchPointToken || "[yc:5]"} > ${node.data.latchResetVal ?? 90}`
            }}
          </span>
        </div>
        <div class="fbd-sub-line">
          {{
            node.data.latchAutoExec !== false
              ? `自动输出 ${node.data.latchOnValue ?? 500}/${node.data.latchOffValue ?? 0}`
              : `状态输出 $${node.data.latchOutVar || "latchState"}`
          }}
        </div>
      </template>

      <template v-else-if="node.nodeType === 'sequence_step'">
        <div v-for="(st, idx) in (node.data.seqSteps || []).slice(0, 3)" :key="idx" class="fbd-kv-row">
          <span class="kv-key">{{ idx + 1 }}.</span>
          <span class="kv-val"
            >{{ st.waitMs > 0 ? `等${(st.waitMs / 1000).toFixed(1)}s→` : ""
            }}{{ st.label || `点${st.pointNo}=${st.content}` }}</span
          >
        </div>
        <div class="fbd-sub-line">共 {{ (node.data.seqSteps || []).length }} 步接力执行</div>
      </template>

      <template v-else-if="node.nodeType === 'watchdog_heartbeat'">
        <div class="fbd-kv-row">
          <span class="kv-key">哨兵</span>
          <span class="kv-val">{{ node.data.wdPointToken || "[yc:0]" }}</span>
        </div>
        <div class="fbd-sub-line">
          {{ node.data.wdMode === "zero" ? "一直为 0" : "数值卡死不动" }}超
          {{ ((node.data.wdTimeoutMs ?? 10000) / 1000).toFixed(1) }}s 告警
        </div>
      </template>

      <template v-else-if="node.nodeType === 'math_scale'">
        <div class="fbd-kv-row">
          <span class="kv-key">输入</span>
          <span class="kv-val"
            >{{ node.data.scaleInDefault || "连线" }} [{{ node.data.scaleInMin ?? 0 }}~{{
              node.data.scaleInMax ?? 100
            }}]</span
          >
        </div>
        <div class="fbd-kv-row">
          <span class="kv-key">变成</span>
          <span class="kv-val">[{{ node.data.scaleOutMin ?? 0 }}~{{ node.data.scaleOutMax ?? 5000 }}]</span>
        </div>
        <div class="fbd-sub-line">
          {{ node.data.scaleClamp !== false ? "安全限幅" : "不限幅" }} ·
          {{
            node.data.scaleRound === "round"
              ? "四舍五入"
              : node.data.scaleRound === "floor"
                ? "向下取整"
                : node.data.scaleRound === "ceil"
                  ? "向上取整"
                  : "保留小数"
          }}
        </div>
      </template>

      <template v-else-if="node.nodeType === 'edge_pulse'">
        <div class="fbd-kv-row">
          <span class="kv-key">侦测</span>
          <span class="kv-val">{{ node.data.pulsePointToken || "连线" }}</span>
        </div>
        <div class="fbd-sub-line">
          {{
            node.data.pulseEdge === "fall"
              ? "1→0 断开瞬间抓拍"
              : node.data.pulseEdge === "change"
                ? "数值跳变瞬间抓拍"
                : "0→1 合上瞬间抓拍"
          }}
        </div>
      </template>

      <!-- 1. 多行公式计算与聚合 -->
      <template v-else-if="node.nodeType === 'calc_block'">
        <div v-for="(row, idx) in (node.data.calcRows || []).slice(0, 4)" :key="idx" class="fbd-kv-row">
          <span class="kv-key">${{ row.varName }}</span>
          <span class="kv-val" :title="row.expression">= {{ row.expression }}</span>
        </div>
        <div v-if="(node.data.calcRows || []).length > 4" class="fbd-more">
          + 还有 {{ (node.data.calcRows || []).length - 4 }} 条公式...
        </div>
      </template>

      <!-- 2. PID调节器 -->
      <template v-else-if="node.nodeType === 'pid_block'">
        <div class="fbd-param-grid">
          <span>SP: {{ node.data.pidSpDefault || "-" }}</span>
          <span>PV: {{ node.data.pidPvDefault || "-" }}</span>
          <span>Kp/Ki: {{ node.data.pidKp || "0.7" }}/{{ node.data.pidKi || "0" }}</span>
          <span>限: {{ node.data.pidMin || "0" }}~{{ node.data.pidMax || "2000" }}</span>
        </div>
      </template>

      <!-- 3. 一次调频 / 下垂 -->
      <template v-else-if="node.nodeType === 'droop_curve'">
        <div class="fbd-param-grid">
          <span>{{ node.data.droopMode === "qu" ? "Q-U无功" : "P-f调频" }}</span>
          <span>测: {{ node.data.droopMeasDefault || "[yc:5]" }}</span>
          <span>基: {{ node.data.droopRated || "50" }}</span>
          <span>K: {{ node.data.droopGain || "1200" }}</span>
        </div>
      </template>

      <!-- 4. 分段折线查表 (lookup_curve) -->
      <template v-else-if="node.nodeType === 'lookup_curve'">
        <div class="curve-preview-wrap">
          <svg viewBox="0 0 120 34" class="curve-svg">
            <line x1="0" y1="17" x2="120" y2="17" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="2,2" />
            <polyline :points="curveSvgPoints" fill="none" stroke="#4f46e5" stroke-width="1.8" />
          </svg>
          <div class="fbd-sub-line">
            X={{ node.data.lookupXDefault || "连线" }} · {{ (node.data.lookupPoints || []).length }}个拐点
          </div>
        </div>
      </template>

      <!-- 5. 爬坡限幅与均分 -->
      <template v-else-if="node.nodeType === 'ramp_limit'">
        <div class="fbd-param-grid">
          <span>升: +{{ node.data.rampUpStep || "80" }}</span>
          <span>降: -{{ node.data.rampDownStep || "80" }}</span>
          <span>台数: {{ node.data.unitCount || "1" }}</span>
          <span>限: {{ node.data.rampMin || "0" }}~{{ node.data.rampMax || "50000" }}</span>
        </div>
      </template>

      <!-- 6. 分时/策略计划表 -->
      <template v-else-if="node.nodeType === 'time_schedule'">
        <div v-for="(row, idx) in (node.data.schedRows || []).slice(0, 3)" :key="idx" class="fbd-kv-row">
          <span class="kv-key">{{ row.label || `段${idx + 1}` }}</span>
          <span class="kv-val" :title="`${row.condExpr} -> ${row.outputExpr}`"
            >{{ row.condExpr }} → {{ row.outputExpr }}</span
          >
        </div>
        <div class="fbd-sub-line">
          共 {{ (node.data.schedRows || []).length }} 段 · 默认 {{ node.data.schedDefaultExpr || "0" }}
        </div>
      </template>

      <!-- 7. 模式优先级切换 -->
      <template v-else-if="node.nodeType === 'selector_mux'">
        <div v-for="(b, idx) in (node.data.muxBranches || []).slice(0, 3)" :key="idx" class="fbd-kv-row">
          <span class="kv-key">{{ b.label || `分支${idx + 1}` }}</span>
          <span class="kv-val" :title="`${b.condExpr} -> ${b.valExpr}`">{{ b.condExpr }} → {{ b.valExpr }}</span>
        </div>
        <div class="fbd-sub-line">默认输出: {{ node.data.muxDefaultExpr || "0" }}</div>
      </template>

      <!-- 8. 滞回比较 -->
      <template v-else-if="node.nodeType === 'hysteresis_cmp'">
        <div class="fbd-param-grid">
          <span>测点: {{ node.data.hystInputDefault || "连线" }}</span>
          <span>回差: {{ node.data.hystBand || "0.3" }}</span>
          <span>上限: &gt;{{ node.data.hiLimit || "36.2" }}</span>
          <span>下限: &lt;{{ node.data.loLimit || "33.8" }}</span>
        </div>
      </template>

      <!-- 9. 延时防抖定时器 -->
      <template v-else-if="node.nodeType === 'timer_edge'">
        <div class="fbd-kv-row">
          <span class="kv-key">{{ node.data.timerMode === "once" ? "瞬时" : "持续" }}</span>
          <span class="kv-val">{{ node.data.timerDuration ?? 2000 }} ms</span>
        </div>
        <div class="fbd-sub-line" :title="node.data.timerCondDefault">
          条件: {{ node.data.timerCondDefault || "上游连线" }}
        </div>
      </template>

      <!-- 9.5 步骤分流判官 (branch_gate) -->
      <template v-else-if="node.nodeType === 'branch_gate'">
        <div v-for="(r, idx) in (node.data.branchCondRows || []).slice(0, 2)" :key="idx" class="fbd-kv-row">
          <span class="kv-key">#{{ idx + 1 }}</span>
          <span class="kv-val" :title="r.content">{{ r.label || r.content }}</span>
        </div>
        <div class="fbd-sub-line">
          共 {{ (node.data.branchCondRows || []).length }} 条 · {{ node.data.branchCombineMode || "AND" }} → 是/否分流
        </div>
      </template>

      <!-- 9.6 防逆流与死区调功 (deadband_ctrl) -->
      <template v-else-if="node.nodeType === 'deadband_ctrl'">
        <div class="fbd-param-grid">
          <span>系统: {{ node.data.dbSysPoint || "[yc:1]" }}</span>
          <span>上限: {{ node.data.dbLimitExpr || "2000" }}</span>
          <span>间隔: {{ node.data.dbMarginExpr || "50" }}</span>
          <span>死区: ±{{ node.data.dbDeadband || "5" }}kW</span>
        </div>
        <div class="fbd-sub-line">
          {{ node.data.dbCalcMode === "closed_loop" ? "闭环增量" : "目标=上限-间隔" }} · ${{
            node.data.dbOutVar || "pcsTarget"
          }}
        </div>
      </template>

      <!-- 9.7 BMS 充放四区管家 (bms_zone) -->
      <template v-else-if="node.nodeType === 'bms_zone'">
        <div class="fbd-param-grid">
          <span>切模: {{ node.data.bmsModeSwitchExpr || "[yx:11]==1" }}</span>
          <span>电压: {{ node.data.bmsVoltToken || "[yc:5]" }}</span>
          <span>SOC: {{ node.data.bmsSocToken || "[yc:6]" }}</span>
          <span>
            回充: {{ node.data.bmsRechPct || "10" }}%({{ Number(node.data.bmsChgSign ?? -1) < 0 ? "负充" : "正充" }})
          </span>
        </div>
        <div class="fbd-sub-line">四区互斥: 可充放 / 只放 / 只充 / 强充</div>
      </template>

      <!-- 10. 复合条件矩阵 -->
      <template v-else-if="node.nodeType === 'cond_matrix'">
        <div v-for="(r, idx) in (node.data.condRows || []).slice(0, 3)" :key="idx" class="fbd-kv-row">
          <span class="kv-key">#{{ idx + 1 }}</span>
          <span class="kv-val" :title="r.content">{{ r.label || r.content }}</span>
        </div>
        <div class="fbd-sub-line">
          共 {{ (node.data.condRows || []).length }} 条 · 逻辑:
          {{ node.data.combineMode === "CUSTOM" ? node.data.customLogic : node.data.combineMode || "AND" }}
        </div>
      </template>

      <!-- 11. 策略联动与群控批量指令 -->
      <template v-else-if="node.nodeType === 'dispatch_exec'">
        <div v-for="(ins, idx) in (node.data.insRows || []).slice(0, 3)" :key="idx" class="fbd-kv-row">
          <span class="kv-key">{{ insTypeName(ins.pointType) }}</span>
          <span class="kv-val" :title="ins.content">
            {{ ins.pointType === 5 ? ins.content : `点${ins.pointNo}=${ins.content}` }}
          </span>
        </div>
        <div class="fbd-sub-line">
          {{ node.data.used === 0 ? "已停用" : "启用" }} · 共 {{ (node.data.insRows || []).length }} 条指令
          <span v-if="node.data.inlineCondExpr">· 内联判据</span>
        </div>
      </template>

      <!-- 12. 多测点采集组（兼容旧版） -->
      <template v-else-if="node.nodeType === 'point_bundle'">
        <div v-for="(item, idx) in (node.data.bundleItems || []).slice(0, 4)" :key="idx" class="fbd-kv-row">
          <span class="kv-key">${{ item.alias }}</span>
          <span class="kv-val">[{{ item.pointType }}:{{ item.pointNo }}]</span>
        </div>
        <div v-if="(node.data.bundleItems || []).length > 4" class="fbd-more">
          + 还有 {{ (node.data.bundleItems || []).length - 4 }} 项...
        </div>
      </template>

      <!-- 13. 其它基础或兼容块 -->
      <template v-else>
        <div class="fbd-expr-fallback" :title="expression || summaryFallback">
          {{ expression || summaryFallback }}
        </div>
      </template>

      <div v-if="simEnabled && simValue !== undefined" class="fbd-sim-bar" :class="{ active: simActive }">
        {{ simValue }}
      </div>
    </div>

    <div
      v-for="(port, idx) in node.inputs"
      :key="`in_${port.id}`"
      class="node-port port-in"
      :class="[`dtype-${port.dataType}`, { 'is-snap-target': snapTargetPortId === port.id }]"
      :style="getPortStyle(idx, node.inputs.length)"
      :data-node-id="node.id"
      :data-port-id="port.id"
      data-port-dir="in"
      :title="`输入「${port.label}」· 点一下或拖线连接`"
      @mousedown.stop="emit('port-mousedown', $event, port.id, 'in')"
    >
      <span class="port-pin" />
      <span class="port-label">{{ port.label }}</span>
    </div>

    <div
      v-for="(port, idx) in node.outputs"
      :key="`out_${port.id}`"
      class="node-port port-out"
      :class="[`dtype-${port.dataType}`, { 'is-snap-target': snapTargetPortId === port.id }]"
      :style="getPortStyle(idx, node.outputs.length)"
      :data-node-id="node.id"
      :data-port-id="port.id"
      data-port-dir="out"
      :title="`输出「${port.label}」· 点一下再点目标圆点，或直接拖线过去`"
      @mousedown.stop="emit('port-mousedown', $event, port.id, 'out')"
    >
      <span class="port-label">{{ port.label }}</span>
      <span class="port-pin" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { NODE_HEADER_H } from "./compiler"
import { CATEGORY_META } from "./palette"
import type { LogicNode } from "./types"

const props = defineProps<{
  node: LogicNode
  selected: boolean
  badge?: string
  expression?: string
  hasError?: boolean
  simEnabled?: boolean
  simValue?: number | boolean | string
  simActive?: boolean
  snapTargetPortId?: string | null
}>()

const emit = defineEmits<{
  (e: "node-mousedown", ev: MouseEvent): void
  (e: "node-dblclick"): void
  (e: "port-mousedown", ev: MouseEvent, portId: string, dir: "out" | "in"): void
}>()

const catMeta = computed(() => CATEGORY_META[props.node.category] || CATEGORY_META.compute)

const kindTag = computed(() => {
  const map: Record<string, string> = {
    event_if_then: "如果就",
    state_flipflop: "记忆锁",
    sequence_step: "接力",
    watchdog_heartbeat: "哨兵",
    math_scale: "缩放",
    edge_pulse: "脉冲",
    point_bundle: "AI/DI",
    calc_block: "CALC",
    pid_block: "PID",
    droop_curve: "DROOP",
    lookup_curve: "CURVE",
    ramp_limit: "RAMP",
    time_schedule: "SCHED",
    selector_mux: "MUX",
    cond_matrix: "COND",
    branch_gate: "分流",
    deadband_ctrl: "死区",
    bms_zone: "BMS",
    hysteresis_cmp: "HYST",
    timer_edge: "TON",
    dispatch_exec: "EXEC",
    logic_gate: props.node.data.gateType || "GATE",
    point_ref: "PT",
    var_ref: "REF"
  }
  return map[props.node.nodeType] || "BLK"
})

function insTypeName(tp: number): string {
  const names = ["遥测", "遥信", "电度", "遥控", "遥调", "日志", "F1", "F2", "F3", "F4"]
  return names[Number(tp ?? 0)] || "遥测"
}

const curveSvgPoints = computed(() => {
  const pts = (props.node.data.lookupPoints || [])
    .map((p) => ({ x: Number(p.x), y: Number(p.y) }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .sort((a, b) => a.x - b.x)
  if (pts.length < 2) return "6,26 114,8"
  const minX = Math.min(...pts.map((p) => p.x))
  const maxX = Math.max(...pts.map((p) => p.x))
  const minY = Math.min(...pts.map((p) => p.y))
  const maxY = Math.max(...pts.map((p) => p.y))
  const spanX = Math.max(1e-6, maxX - minX)
  const spanY = Math.max(1e-6, maxY - minY)
  return pts
    .map((p) => {
      const sx = 6 + ((p.x - minX) / spanX) * 108
      const sy = 29 - ((p.y - minY) / spanY) * 24
      return `${sx.toFixed(1)},${sy.toFixed(1)}`
    })
    .join(" ")
})

const summaryFallback = computed(() => {
  const d = props.node.data
  if (props.node.nodeType === "point_ref") return `[${d.pointType || "yc"}:${d.pointNo ?? 0}]`
  if (props.node.nodeType === "var_ref") return `$${d.varName || "var"}`
  if (props.node.nodeType === "logic_gate") return `${d.gateType || "AND"} 逻辑门`
  return props.node.title
})

function estimateLabelPx(label: string): number {
  let w = 0
  for (const ch of label || "") {
    w += /[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/.test(ch) ? 9.5 : 5.8
  }
  return Math.ceil(w)
}

const bodyPaddingStyle = computed(() => {
  const maxIn = props.node.inputs.reduce((m, p) => Math.max(m, estimateLabelPx(p.label)), 0)
  const maxOut = props.node.outputs.reduce((m, p) => Math.max(m, estimateLabelPx(p.label)), 0)
  const padLeft = props.node.inputs.length === 0 ? 12 : Math.max(36, 18 + maxIn)
  const padRight = props.node.outputs.length === 0 ? 12 : Math.max(36, 18 + maxOut)
  return {
    paddingLeft: `${padLeft}px`,
    paddingRight: `${padRight}px`
  }
})

function getPortStyle(idx: number, total: number) {
  const bodyH = Math.max(28, props.node.height - NODE_HEADER_H)
  const topPx = NODE_HEADER_H + ((idx + 0.5) / Math.max(1, total)) * bodyH
  return { top: `${topPx}px` }
}
</script>

<style scoped lang="scss">
.logic-note-card {
  width: 100%;
  height: 100%;
  border: 1.5px dashed;
  border-radius: 6px;
  padding: 8px 12px;
  pointer-events: none;
  box-sizing: border-box;
  &.is-disabled {
    opacity: 0.45;
  }
  .note-header {
    display: inline-block;
    font-weight: 700;
    font-size: 12px;
    pointer-events: auto;
    cursor: move;
    padding: 2px 4px;
    margin: -2px -4px;
    border-radius: 4px;
  }
  .note-body {
    margin-top: 4px;
    font-size: 11px;
    color: #64748b;
    pointer-events: none;
  }
}

.fbd-block-card {
  width: 100%;
  height: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06);
  position: relative;
  cursor: move;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  transition:
    border-color 0.12s,
    box-shadow 0.12s,
    opacity 0.12s;

  &:hover {
    border-color: #64748b;
    box-shadow: 0 4px 10px rgba(15, 23, 42, 0.1);
  }
  &.is-selected {
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.18);
  }
  &.is-error {
    border-color: #dc2626;
  }
  &.is-sim-active {
    border-color: #16a34a;
    box-shadow: 0 0 0 2px rgba(22, 163, 74, 0.2);
  }
  &.is-disabled {
    opacity: 0.5;
    filter: grayscale(0.75);
    border-style: dashed;
  }
}

.fbd-header {
  height: 28px;
  padding: 0 8px;
  border-bottom: 1px solid #e2e8f0;
  border-radius: 5px 5px 0 0;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;

  .fbd-kind {
    font-size: 10px;
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    flex-shrink: 0;
  }
  .fbd-title {
    flex: 1;
    font-size: 12px;
    font-weight: 600;
    color: #0f172a;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .fbd-id-code {
    font-size: 10px;
    font-weight: 600;
    color: #475569;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
  }
  .fbd-bypass-text {
    font-size: 10px;
    font-weight: 600;
    color: #b45309;
    flex-shrink: 0;
  }
}

.fbd-body {
  flex: 1;
  padding: 6px 12px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  overflow: hidden;
}

.curve-preview-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  .curve-svg {
    width: 100%;
    height: 34px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 3px;
  }
}

.fbd-kv-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  line-height: 1.35;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  .kv-key {
    color: #0369a1;
    font-weight: 600;
    flex-shrink: 0;
  }
  .kv-val {
    color: #334155;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.fbd-param-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3px 8px;
  font-size: 11px;
  color: #334155;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.fbd-sub-line,
.fbd-more {
  font-size: 10px;
  color: #64748b;
  margin-top: 1px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fbd-expr-fallback {
  font-size: 11px;
  color: #334155;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fbd-sim-bar {
  margin-top: 2px;
  padding-top: 2px;
  border-top: 1px dashed #e2e8f0;
  font-size: 10px;
  font-weight: 600;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  color: #475569;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  &.active {
    color: #15803d;
  }
}

.node-port {
  position: absolute;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 5px 4px;
  cursor: crosshair;
  z-index: 4;
  user-select: none;

  &.port-in {
    left: -9px;
    .port-label {
      font-size: 9px;
      color: #475569;
      background: rgba(255, 255, 255, 0.94);
      padding: 0 2px;
      pointer-events: none;
    }
  }
  &.port-out {
    right: -9px;
    .port-label {
      font-size: 9px;
      color: #475569;
      background: rgba(255, 255, 255, 0.94);
      padding: 0 2px;
      pointer-events: none;
    }
  }

  .port-pin {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #ffffff;
    border: 2px solid #2563eb;
    transition:
      transform 0.1s,
      background-color 0.1s;
  }
  &.dtype-bool .port-pin {
    border-color: #d97706;
  }
  &.dtype-action .port-pin {
    border-color: #dc2626;
  }
  &.dtype-any .port-pin {
    border-color: #0f766e;
  }
  &:hover .port-pin,
  &.is-snap-target .port-pin {
    transform: scale(1.38);
    background: #2563eb;
  }
  &.dtype-bool:hover .port-pin,
  &.dtype-bool.is-snap-target .port-pin {
    background: #d97706;
  }
  &.dtype-action:hover .port-pin,
  &.dtype-action.is-snap-target .port-pin {
    background: #dc2626;
  }
}
</style>
