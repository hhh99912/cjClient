<template>
  <div class="inspector-panel">
    <div class="inspector-header">
      <span>功能块参数配置</span>
      <span v-if="draftNode" class="sync-status">实时生效</span>
    </div>

    <div v-if="!draftNode" class="inspector-empty">
      <el-empty description="点一下画布里的积木就能设置它" :image-size="56" />
      <div class="tips-box">
        <div class="tips-title">三步搭出你的第一个逻辑</div>
        <div>1. 把左边「如果…就…积木」拖进画布，或双击空白画布搜索任意积木</div>
        <div>2. 选一个传感器（遥测/遥信），选一个动作，不需要画线就能直接运行</div>
        <div>3. 点顶部「试一试」拉动滑块看动画，觉得画面挤时按 [ 或 ] 一键收起左右栏</div>
      </div>
    </div>

    <div v-else class="inspector-body">
      <div class="plain-story-card">
        <div class="ps-head">
          <span class="ps-label">积木翻译官</span>
          <span class="ps-type">{{ draftNode.title }}</span>
        </div>
        <div class="ps-text">{{ plainSummary }}</div>
      </div>

      <el-form label-position="top" size="small">
        <el-form-item label="积木名称与开关状态">
          <div class="field-with-btn" style="align-items: center">
            <el-input v-model="draftNode.title" placeholder="给积木起个好记的名字" style="flex: 1" />
            <el-switch
              v-model="draftNode.disabled"
              :active-value="true"
              :inactive-value="false"
              inline-prompt
              active-text="旁路"
              inactive-text="启用"
              style="--el-switch-on-color: #d97706; --el-switch-off-color: #16a34a"
            />
            <el-button v-if="supportsWideEditor" type="primary" plain @click="emit('open-wide-editor', draftNode.id)">
              宽屏编辑
            </el-button>
          </div>
        </el-form-item>

        <!-- 0. 如果…就…积木 (event_if_then) -->
        <template v-if="draftNode.nodeType === 'event_if_then'">
          <div class="kid-step-box">
            <div class="ks-title">第 1 步 · 如果发生什么？</div>
            <el-form-item label="监测的传感器 / 测点">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.ifPointToken" placeholder="点右侧选点，如 [yc:0]" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yc"
                  @select="(tok) => (draftNode!.data.ifPointToken = tok)"
                />
              </div>
            </el-form-item>
            <el-form-item label="满足哪种情况？">
              <div class="op-btn-grid">
                <button
                  v-for="op in IF_OP_CHOICES"
                  :key="op.val"
                  type="button"
                  class="op-choice-btn"
                  :class="{ 'is-active': (draftNode.data.ifOp || '>') === op.val }"
                  @click="draftNode!.data.ifOp = op.val"
                >
                  {{ op.label }}
                </button>
              </div>
            </el-form-item>
            <div v-if="draftNode.data.ifOp !== 'changed'" class="grid-2">
              <el-form-item label="对比数值 (如 38 或 1)">
                <el-input v-model="draftNode.data.ifThreshold" placeholder="1000" />
              </el-form-item>
              <el-form-item label="需稳住几毫秒 (1000=1秒)">
                <el-input-number v-model="draftNode.data.ifDurationMs" :min="0" :step="200" style="width: 100%" />
              </el-form-item>
            </div>
          </div>

          <div class="kid-step-box">
            <div class="ks-title">第 2 步 · 那就做什么动作？</div>
            <div class="grid-2">
              <el-form-item label="动作类型">
                <el-select v-model="draftNode.data.thenPointType">
                  <el-option v-for="opt in POINT_TYPE_OPTIONS" :key="opt.value" :label="opt.label" :value="opt.value" />
                </el-select>
              </el-form-item>
              <el-form-item v-if="draftNode.data.thenPointType !== 5" label="控制哪个点号？">
                <div class="field-with-btn">
                  <el-input v-model="draftNode.data.thenPointNo" placeholder="如 4" style="flex: 1" />
                  <PointPickerPopover
                    :forward-points="forwardPoints"
                    :default-type="insTypeToPicker(draftNode.data.thenPointType ?? 4)"
                    mode="no"
                    button-text="选"
                    @select="(noStr) => (draftNode!.data.thenPointNo = noStr)"
                  />
                </div>
              </el-form-item>
            </div>
            <el-form-item
              :label="draftNode.data.thenPointType === 5 ? '日记内容' : '把它设为多少？(也可用左边连线值 {val})'"
            >
              <el-input v-model="draftNode.data.thenValue" placeholder="例如 500 或 1" />
            </el-form-item>
            <el-form-item v-if="draftNode.data.thenPointType !== 5" label="顺便记一条日志 (可选)">
              <el-input v-model="draftNode.data.thenLog" placeholder="留空则不写日志" />
            </el-form-item>
          </div>

          <div class="kid-step-box">
            <div class="section-bar" style="margin-bottom: 4px">
              <span class="ks-title" style="margin-bottom: 0">第 3 步 · 条件不满足时 (否则 Else)</span>
              <el-switch v-model="draftNode.data.elseEnabled" />
            </div>
            <div v-if="draftNode.data.elseEnabled" class="grid-2">
              <el-form-item label="否则控制点号">
                <el-input v-model="draftNode.data.elsePointNo" placeholder="默认同上" />
              </el-form-item>
              <el-form-item label="否则设为多少？">
                <el-input v-model="draftNode.data.elseValue" placeholder="如 0" />
              </el-form-item>
            </div>
          </div>
        </template>

        <!-- 0b. 记忆自锁开关 (state_flipflop) -->
        <template v-else-if="draftNode.nodeType === 'state_flipflop'">
          <el-form-item label="记忆方式选择">
            <el-radio-group v-model="draftNode.data.latchMode">
              <el-radio-button value="threshold">高低区间自锁 (缺充/满停)</el-radio-button>
              <el-radio-button value="dual_cond">双条件开/关锁</el-radio-button>
            </el-radio-group>
          </el-form-item>

          <template v-if="draftNode.data.latchMode !== 'dual_cond'">
            <el-form-item label="盯着看的传感器 (如 SOC / 水位 / 温度)">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.latchPointToken" placeholder="[yc:5]" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yc"
                  @select="(tok) => (draftNode!.data.latchPointToken = tok)"
                />
              </div>
            </el-form-item>
            <div class="grid-2">
              <el-form-item label="低于多少 → 记住开启">
                <el-input v-model="draftNode.data.latchSetVal" placeholder="20" />
              </el-form-item>
              <el-form-item label="高于多少 → 记住停止">
                <el-input v-model="draftNode.data.latchResetVal" placeholder="90" />
              </el-form-item>
            </div>
          </template>
          <template v-else>
            <el-form-item label="什么情况打开并记住？(Set)">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.latchSetExpr" placeholder="[yx:1] == 1" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yx"
                  @select="(tok) => (draftNode!.data.latchSetExpr = `${tok} == 1`)"
                />
              </div>
            </el-form-item>
            <el-form-item label="什么情况关闭复位？(Reset)">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.latchResetExpr" placeholder="[yx:2] == 1" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yx"
                  @select="(tok) => (draftNode!.data.latchResetExpr = `${tok} == 1`)"
                />
              </div>
            </el-form-item>
          </template>

          <div class="grid-2">
            <el-form-item label="状态变量名 ($)">
              <el-input v-model="draftNode.data.latchOutVar" placeholder="latchState" />
            </el-form-item>
            <el-form-item label="防抖毫秒数">
              <el-input-number v-model="draftNode.data.latchDuration" :min="0" :step="100" style="width: 100%" />
            </el-form-item>
          </div>

          <div class="kid-step-box">
            <div class="section-bar" style="margin-bottom: 4px">
              <span class="ks-title" style="margin-bottom: 0">开关切换时直接发指令？</span>
              <el-switch v-model="draftNode.data.latchAutoExec" />
            </div>
            <template v-if="draftNode.data.latchAutoExec !== false">
              <div class="grid-2">
                <el-form-item label="目标动作类型">
                  <el-select v-model="draftNode.data.latchTargetType">
                    <el-option
                      v-for="opt in POINT_TYPE_OPTIONS"
                      :key="opt.value"
                      :label="opt.label"
                      :value="opt.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="控制点号">
                  <div class="field-with-btn">
                    <el-input v-model="draftNode.data.latchTargetNo" placeholder="3" style="flex: 1" />
                    <PointPickerPopover
                      :forward-points="forwardPoints"
                      :default-type="insTypeToPicker(draftNode.data.latchTargetType ?? 4)"
                      mode="no"
                      button-text="选"
                      @select="(noStr) => (draftNode!.data.latchTargetNo = noStr)"
                    />
                  </div>
                </el-form-item>
                <el-form-item label="开启时发送的值">
                  <el-input v-model="draftNode.data.latchOnValue" placeholder="500" />
                </el-form-item>
                <el-form-item label="停止时发送的值">
                  <el-input v-model="draftNode.data.latchOffValue" placeholder="0" />
                </el-form-item>
              </div>
            </template>
          </div>
        </template>

        <!-- 0c. 顺序接力流水线 (sequence_step) -->
        <template v-else-if="draftNode.nodeType === 'sequence_step'">
          <div class="grid-2">
            <el-form-item label="流水线开关">
              <el-switch
                v-model="draftNode.data.seqUsed"
                :active-value="1"
                :inactive-value="0"
                active-text="启用"
                inactive-text="停用"
              />
            </el-form-item>
            <el-form-item label="启动前稳住(ms)">
              <el-input-number v-model="draftNode.data.seqDurationMs" :min="0" :step="100" style="width: 100%" />
            </el-form-item>
          </div>
          <el-form-item label="何时开始接力？(也可直接从左边连入触发线)">
            <div class="field-with-btn">
              <el-input
                v-model="draftNode.data.seqCondExpr"
                placeholder="如 [yx:0] == 1，连线时可留空"
                style="flex: 1"
              />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yx"
                @select="(tok) => (draftNode!.data.seqCondExpr = `${tok} == 1`)"
              />
            </div>
          </el-form-item>

          <div class="section-bar">
            <span>接力动作清单 ({{ (draftNode.data.seqSteps || []).length }} 步)</span>
            <el-button link type="primary" size="small" @click="addSeqStep">+ 加一步</el-button>
          </div>

          <div v-for="(st, idx) in draftNode.data.seqSteps || []" :key="idx" class="row-card">
            <div class="row-top">
              <span class="row-idx">第{{ idx + 1 }}步</span>
              <el-input v-model="st.label" placeholder="这一步做什么" style="flex: 1" />
              <el-button link type="danger" @click="draftNode.data.seqSteps?.splice(idx, 1)">删</el-button>
            </div>
            <div class="row-bottom" style="margin-top: 5px">
              <span style="font-size: 11px; color: #64748b; white-space: nowrap">先等(ms):</span>
              <el-input-number v-model="st.waitMs" :min="0" :step="200" style="width: 88px" />
              <el-select v-model="st.pointType" style="width: 88px">
                <el-option v-for="opt in POINT_TYPE_OPTIONS" :key="opt.value" :label="opt.label" :value="opt.value" />
              </el-select>
              <el-input v-if="st.pointType !== 5" v-model="st.pointNo" placeholder="点号" style="width: 48px" />
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input
                v-model="st.content"
                :placeholder="st.pointType === 5 ? '写日记内容' : '设成多少 (如 1 或 500)'"
                style="flex: 1"
              />
              <PointPickerPopover
                v-if="st.pointType !== 5"
                :forward-points="forwardPoints"
                :default-type="insTypeToPicker(st.pointType)"
                mode="no"
                button-text="点"
                @select="(noStr) => (st.pointNo = noStr)"
              />
            </div>
          </div>
        </template>

        <!-- 0d. 心跳离线卫士 (watchdog_heartbeat) -->
        <template v-else-if="draftNode.nodeType === 'watchdog_heartbeat'">
          <el-form-item label="盯紧哪个测点？">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.wdPointToken" placeholder="[yc:0]" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.wdPointToken = tok)"
              />
            </div>
          </el-form-item>
          <el-form-item label="哪种异常算断线/卡死？">
            <el-radio-group v-model="draftNode.data.wdMode">
              <el-radio-button value="freeze">数字一动不动 (卡死)</el-radio-button>
              <el-radio-button value="zero">一直掉在 0 不上来</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="超过多少毫秒还没反应就报警？(10000 = 10秒)">
            <el-input-number v-model="draftNode.data.wdTimeoutMs" :min="1000" :step="1000" style="width: 100%" />
          </el-form-item>
        </template>

        <!-- 0e. 数值魔法缩放器 (math_scale) -->
        <template v-else-if="draftNode.nodeType === 'math_scale'">
          <el-form-item label="输入信号 (不连线时直接选点)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.scaleInDefault" placeholder="[yc:0]" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.scaleInDefault = tok)"
              />
            </div>
          </el-form-item>
          <div class="grid-2">
            <el-form-item label="原本最小值">
              <el-input v-model="draftNode.data.scaleInMin" placeholder="0" />
            </el-form-item>
            <el-form-item label="原本最大值">
              <el-input v-model="draftNode.data.scaleInMax" placeholder="100" />
            </el-form-item>
            <el-form-item label="变成最小输出">
              <el-input v-model="draftNode.data.scaleOutMin" placeholder="0" />
            </el-form-item>
            <el-form-item label="变成最大输出">
              <el-input v-model="draftNode.data.scaleOutMax" placeholder="5000" />
            </el-form-item>
            <el-form-item label="输出变量名 ($)">
              <el-input v-model="draftNode.data.scaleOutVar" placeholder="scaledVal" />
            </el-form-item>
            <el-form-item label="安全护栏 (不超边界)">
              <el-switch v-model="draftNode.data.scaleClamp" active-text="开启护栏" inactive-text="不限制" />
            </el-form-item>
          </div>
          <el-form-item label="小数处理方式">
            <el-radio-group v-model="draftNode.data.scaleRound">
              <el-radio-button value="none">不取整</el-radio-button>
              <el-radio-button value="round">四舍五入</el-radio-button>
              <el-radio-button value="floor">向下取</el-radio-button>
              <el-radio-button value="ceil">向上取</el-radio-button>
            </el-radio-group>
          </el-form-item>
        </template>

        <!-- 0f. 瞬间变化侦探 (edge_pulse) -->
        <template v-else-if="draftNode.nodeType === 'edge_pulse'">
          <el-form-item label="盯紧哪个开关或数字？(不连线时直接选点)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.pulsePointToken" placeholder="[yx:0]" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yx"
                @select="(tok) => (draftNode!.data.pulsePointToken = tok)"
              />
            </div>
          </el-form-item>
          <el-form-item label="抓拍哪种瞬间变化？">
            <el-radio-group v-model="draftNode.data.pulseEdge">
              <el-radio-button value="rise">0→1 刚刚合上</el-radio-button>
              <el-radio-button value="fall">1→0 刚刚断开</el-radio-button>
              <el-radio-button value="change">数字刚跳变</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="微小防抖时间 (ms，通常填 0 即可)">
            <el-input-number v-model="draftNode.data.pulseDuration" :min="0" :step="50" style="width: 100%" />
          </el-form-item>
        </template>

        <!-- 1. 公式与批量聚合 (calc_block) -->
        <template v-else-if="draftNode.nodeType === 'calc_block'">
          <div class="section-bar">
            <span>公式计算行 ({{ (draftNode.data.calcRows || []).length }})</span>
            <div style="display: flex; gap: 6px">
              <el-button link type="primary" size="small" @click="showAggWizard = !showAggWizard">
                {{ showAggWizard ? "收起聚合向导" : "批量测点聚合" }}
              </el-button>
              <el-button link type="primary" size="small" @click="addCalcRow">+ 公式</el-button>
            </div>
          </div>

          <div v-if="showAggWizard" class="wizard-card">
            <div class="wizard-title">批量逆变器/测点聚合生成</div>
            <div class="grid-2">
              <el-form-item label="聚合方式">
                <el-select v-model="aggForm.aggType" size="small">
                  <el-option label="区间求和 SUM()" value="sum" />
                  <el-option label="区间均值 SUM/N" value="avg" />
                  <el-option label="勾选累加 +" value="list" />
                </el-select>
              </el-form-item>
              <el-form-item label="输出变量名(字母数字)">
                <el-input v-model="aggForm.varName" placeholder="如 totalP" />
              </el-form-item>
              <el-form-item label="点位类型">
                <el-select v-model="aggForm.pointType" size="small">
                  <el-option label="遥测 (yc=0)" value="yc" />
                  <el-option label="遥信 (yx=1)" value="yx" />
                  <el-option label="电度 (ym=2)" value="ym" />
                </el-select>
              </el-form-item>
              <el-form-item v-if="aggForm.aggType !== 'list'" label="点号起止 (如 10~29)">
                <div style="display: flex; align-items: center; gap: 4px">
                  <el-input-number
                    v-model="aggForm.startNo"
                    :min="0"
                    size="small"
                    :controls="false"
                    style="width: 56px"
                  />
                  <span>~</span>
                  <el-input-number
                    v-model="aggForm.endNo"
                    :min="0"
                    size="small"
                    :controls="false"
                    style="width: 56px"
                  />
                </div>
              </el-form-item>
            </div>
            <template v-if="aggForm.aggType === 'list'">
              <el-input v-model="aggForm.filterKw" size="small" placeholder="筛选点名(如: 逆变器 / 有功)" clearable />
              <div class="pick-scroll">
                <el-checkbox-group v-model="aggForm.checkedNos">
                  <el-checkbox
                    v-for="pt in filteredAggPoints"
                    :key="pt.No"
                    :value="pt.No"
                    style="display: flex; margin-right: 0"
                  >
                    [{{ aggForm.pointType }}:{{ pt.No }}] {{ pt.Name }}
                  </el-checkbox>
                </el-checkbox-group>
              </div>
            </template>
            <el-button type="primary" size="small" style="width: 100%; margin-top: 6px" @click="applyAggWizard">
              生成并加入公式行
            </el-button>
          </div>

          <div v-for="(row, idx) in draftNode.data.calcRows || []" :key="idx" class="row-card">
            <div class="row-top">
              <el-input v-model="row.varName" placeholder="变量名(无下划线)" style="width: 112px" />
              <el-input v-model="row.desc" placeholder="说明" style="flex: 1" />
              <el-button link type="danger" @click="draftNode.data.calcRows?.splice(idx, 1)">删</el-button>
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input
                v-model="row.expression"
                type="textarea"
                :rows="2"
                placeholder="如: SUM(0, 10, 29)"
                style="flex: 1"
              />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (row.expression = (row.expression || '') + tok)"
              />
            </div>
            <FunctionChipsBar
              :defined-var-names="definedVarNames"
              :pin-tokens="(draftNode.data.calcInputs || []).map((inp) => `{${inp.portId}}`)"
              @insert="(tok) => (row.expression = (row.expression || '') + tok)"
            />
          </div>

          <div class="section-bar" style="margin-top: 8px">
            <span>可选连线输入引脚 ({{ (draftNode.data.calcInputs || []).length }})</span>
            <el-button link type="primary" size="small" @click="addCalcInput">+ 引脚</el-button>
          </div>
          <div v-for="(inp, idx) in draftNode.data.calcInputs || []" :key="idx" class="row-inline">
            <el-input v-model="inp.label" placeholder="别名" style="width: 68px" />
            <el-input v-model="inp.defaultExpr" placeholder="默认值/测点" style="flex: 1" />
            <PointPickerPopover
              :forward-points="forwardPoints"
              default-type="yc"
              @select="(tok) => (inp.defaultExpr = tok)"
            />
            <el-button link type="danger" @click="draftNode.data.calcInputs?.splice(idx, 1)">删</el-button>
          </div>
        </template>

        <!-- 2. PID / PI 调节器 -->
        <template v-else-if="draftNode.nodeType === 'pid_block'">
          <el-form-item label="输出变量名 ($变量，仅字母数字)">
            <el-input v-model="draftNode.data.pidOutVar" placeholder="如: agcPidOut" />
          </el-form-item>
          <el-form-item label="设定值 SP (未连线时直接使用此点位/公式)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.pidSpDefault" placeholder="[yc:7] 或 $agcSp" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.pidSpDefault = tok)"
              />
            </div>
          </el-form-item>
          <el-form-item label="反馈值 PV (未连线时直接使用此点位/公式)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.pidPvDefault" placeholder="[yc:0] 或 $totalP" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.pidPvDefault = tok)"
              />
            </div>
          </el-form-item>
          <div class="grid-2">
            <el-form-item label="比例系数 Kp">
              <el-input v-model="draftNode.data.pidKp" placeholder="0.7" />
            </el-form-item>
            <el-form-item label="积分系数 Ki">
              <el-input v-model="draftNode.data.pidKi" placeholder="0.15" />
            </el-form-item>
            <el-form-item label="调节死区">
              <el-input v-model="draftNode.data.pidDeadband" placeholder="10" />
            </el-form-item>
            <el-form-item label="微分系数 Kd">
              <el-input v-model="draftNode.data.pidKd" placeholder="0" />
            </el-form-item>
            <el-form-item label="输出下限 Min">
              <el-input v-model="draftNode.data.pidMin" placeholder="0" />
            </el-form-item>
            <el-form-item label="输出上限 Max">
              <el-input v-model="draftNode.data.pidMax" placeholder="20000" />
            </el-form-item>
          </div>
        </template>

        <!-- 3. 一次调频 / 下垂控制 -->
        <template v-else-if="draftNode.nodeType === 'droop_curve'">
          <el-form-item label="控制模式">
            <el-radio-group v-model="draftNode.data.droopMode">
              <el-radio-button value="pf">一次调频 (P-f)</el-radio-button>
              <el-radio-button value="qu">无功调压 (Q-U)</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="实测输入点 (未连线时直接使用)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.droopMeasDefault" placeholder="[yc:4] 或 [yc:3]" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.droopMeasDefault = tok)"
              />
            </div>
          </el-form-item>
          <div class="grid-2">
            <el-form-item label="输出变量名">
              <el-input v-model="draftNode.data.droopOutVar" placeholder="dfPower" />
            </el-form-item>
            <el-form-item label="基准额定值">
              <el-input v-model="draftNode.data.droopRated" placeholder="50.00" />
            </el-form-item>
            <el-form-item label="正死区 (+db)">
              <el-input v-model="draftNode.data.droopDbPos" placeholder="0.03" />
            </el-form-item>
            <el-form-item label="负死区 (-db)">
              <el-input v-model="draftNode.data.droopDbNeg" placeholder="-0.03" />
            </el-form-item>
            <el-form-item label="调差/斜率 K">
              <el-input v-model="draftNode.data.droopGain" placeholder="1500" />
            </el-form-item>
            <el-form-item label="越死区防抖(ms)">
              <el-input-number v-model="draftNode.data.droopDuration" :min="0" :step="50" style="width: 100%" />
            </el-form-item>
            <el-form-item label="增量下限">
              <el-input v-model="draftNode.data.droopMin" placeholder="-300" />
            </el-form-item>
            <el-form-item label="增量上限">
              <el-input v-model="draftNode.data.droopMax" placeholder="300" />
            </el-form-item>
          </div>
        </template>

        <!-- 4. 分段折线查表 (lookup_curve) -->
        <template v-else-if="draftNode.nodeType === 'lookup_curve'">
          <el-form-item label="输出变量名 ($变量)">
            <el-input v-model="draftNode.data.lookupOutVar" placeholder="curveY" />
          </el-form-item>
          <el-form-item label="输入 X 点位/变量 (未连线时使用)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.lookupXDefault" placeholder="[yc:3] 或 $busV" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.lookupXDefault = tok)"
              />
            </div>
          </el-form-item>
          <div class="section-bar">
            <span>折线拐点 (按 X 升序自动线性插值)</span>
            <el-button link type="primary" size="small" @click="addCurvePoint">+ 拐点</el-button>
          </div>
          <div v-for="(pt, idx) in draftNode.data.lookupPoints || []" :key="idx" class="row-inline">
            <span class="row-idx">#{{ idx + 1 }}</span>
            <el-input v-model="pt.x" placeholder="X值" style="flex: 1" />
            <span style="color: #94a3b8">→</span>
            <el-input v-model="pt.y" placeholder="Y输出" style="flex: 1" />
            <el-button link type="danger" @click="draftNode.data.lookupPoints?.splice(idx, 1)">删</el-button>
          </div>
        </template>

        <!-- 5. 爬坡限幅与群控均分 -->
        <template v-else-if="draftNode.nodeType === 'ramp_limit'">
          <el-form-item label="输出变量名 (总限值 / 单机加后缀Unit)">
            <el-input v-model="draftNode.data.rampOutVar" placeholder="agcCmd" />
          </el-form-item>
          <el-form-item label="目标值输入 (未连线时使用)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.rampTargetDefault" placeholder="$agcPidOut 或 [yc:7]" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.rampTargetDefault = tok)"
              />
            </div>
          </el-form-item>
          <el-form-item label="当前实测值 (未连线时使用)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.rampCurrDefault" placeholder="$totalP 或 [yc:0]" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.rampCurrDefault = tok)"
              />
            </div>
          </el-form-item>
          <div class="grid-2">
            <el-form-item label="上爬步长">
              <el-input v-model="draftNode.data.rampUpStep" placeholder="200" />
            </el-form-item>
            <el-form-item label="下爬步长">
              <el-input v-model="draftNode.data.rampDownStep" placeholder="200" />
            </el-form-item>
            <el-form-item label="输出下限">
              <el-input v-model="draftNode.data.rampMin" placeholder="0" />
            </el-form-item>
            <el-form-item label="输出上限">
              <el-input v-model="draftNode.data.rampMax" placeholder="50000" />
            </el-form-item>
            <el-form-item label="群控均分台数">
              <el-input v-model="draftNode.data.unitCount" placeholder="100" />
            </el-form-item>
            <el-form-item label="单机分配系数">
              <el-input v-model="draftNode.data.unitFactor" placeholder="1" />
            </el-form-item>
          </div>
        </template>

        <!-- 6. 分时/策略计划表 (time_schedule) -->
        <template v-else-if="draftNode.nodeType === 'time_schedule'">
          <el-form-item label="输出变量名 ($变量)">
            <el-input v-model="draftNode.data.schedOutVar" placeholder="schedTarget" />
          </el-form-item>
          <el-form-item label="默认计划输出 (各条件不满足时)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.schedDefaultExpr" placeholder="0" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.schedDefaultExpr = tok)"
              />
            </div>
          </el-form-item>
          <div class="section-bar">
            <span>分段条件计划 ({{ (draftNode.data.schedRows || []).length }})</span>
            <el-button link type="primary" size="small" @click="addSchedRow">+ 分段</el-button>
          </div>
          <div v-for="(row, idx) in draftNode.data.schedRows || []" :key="idx" class="row-card">
            <div class="row-top">
              <el-input v-model="row.label" placeholder="时段/策略名" style="flex: 1" />
              <el-button link type="danger" @click="draftNode.data.schedRows?.splice(idx, 1)">删</el-button>
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input v-model="row.condExpr" placeholder="触发条件如 [yc:6] > 1200" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (row.condExpr = (row.condExpr || '') + tok)"
              />
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input v-model="row.outputExpr" placeholder="计划目标值" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (row.outputExpr = (row.outputExpr || '') + tok)"
              />
            </div>
            <FunctionChipsBar
              :defined-var-names="definedVarNames"
              :pin-tokens="['{in1}']"
              @insert="(tok) => (row.outputExpr = (row.outputExpr || '') + tok)"
            />
          </div>
        </template>

        <!-- 7. 模式优先级切换 (selector_mux) -->
        <template v-else-if="draftNode.nodeType === 'selector_mux'">
          <el-form-item label="输出变量名 ($变量)">
            <el-input v-model="draftNode.data.muxOutVar" placeholder="modeTarget" />
          </el-form-item>
          <el-form-item label="兜底默认输出">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.muxDefaultExpr" placeholder="{v2} 或 0" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.muxDefaultExpr = tok)"
              />
            </div>
          </el-form-item>
          <div class="section-bar">
            <span>优先级分支 (自上而下优先)</span>
            <el-button link type="primary" size="small" @click="addMuxBranch">+ 分支</el-button>
          </div>
          <div v-for="(b, idx) in draftNode.data.muxBranches || []" :key="idx" class="row-card">
            <div class="row-top">
              <span class="row-idx">P{{ idx + 1 }}</span>
              <el-input v-model="b.label" placeholder="分支名称" style="flex: 1" />
              <el-button link type="danger" @click="draftNode.data.muxBranches?.splice(idx, 1)">删</el-button>
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input v-model="b.condExpr" placeholder="切换条件如 [yx:1] == 1" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yx"
                @select="(tok) => (b.condExpr = (b.condExpr || '') + tok)"
              />
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input v-model="b.valExpr" placeholder="选中值如 {v1} 或 0" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (b.valExpr = (b.valExpr || '') + tok)"
              />
            </div>
          </div>
        </template>

        <!-- 8. 滞回越限比较 -->
        <template v-else-if="draftNode.nodeType === 'hysteresis_cmp'">
          <el-form-item label="监测点位 / 变量 (无需画布连线)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.hystInputDefault" placeholder="[yc:3] 或 $socVal" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.hystInputDefault = tok)"
              />
            </div>
          </el-form-item>
          <div class="grid-2">
            <el-form-item label="越上限动作值">
              <el-input v-model="draftNode.data.hiLimit" placeholder="36.2" />
            </el-form-item>
            <el-form-item label="越下限动作值">
              <el-input v-model="draftNode.data.loLimit" placeholder="33.8" />
            </el-form-item>
            <el-form-item label="返回死区(滞回)">
              <el-input v-model="draftNode.data.hystBand" placeholder="0.3" />
            </el-form-item>
            <el-form-item label="防抖延时(ms)">
              <el-input-number v-model="draftNode.data.duration" :min="0" :step="100" style="width: 100%" />
            </el-form-item>
          </div>
          <el-form-item label="判据类型与满足方式">
            <div style="display: flex; gap: 6px; width: 100%">
              <el-select v-model="draftNode.data.isbool" style="width: 90px">
                <el-option label="数值" :value="0" />
                <el-option label="布尔" :value="1" />
              </el-select>
              <el-select v-model="draftNode.data.iskeep" style="flex: 1">
                <el-option label="持续满足" :value="1" />
                <el-option label="至少一次" :value="0" />
              </el-select>
            </div>
          </el-form-item>
        </template>

        <!-- 9. 延时防抖定时器 (timer_edge) -->
        <template v-else-if="draftNode.nodeType === 'timer_edge'">
          <el-form-item label="条件表达式 (未连线时直接使用)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.timerCondDefault" placeholder="[yx:0] == 1" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yx"
                @select="(tok) => (draftNode!.data.timerCondDefault = (draftNode!.data.timerCondDefault || '') + tok)"
              />
            </div>
            <FunctionChipsBar
              :defined-var-names="definedVarNames"
              @insert="(tok) => (draftNode!.data.timerCondDefault = (draftNode!.data.timerCondDefault || '') + tok)"
            />
          </el-form-item>
          <div class="grid-2">
            <el-form-item label="延时时间 (ms)">
              <el-input-number v-model="draftNode.data.timerDuration" :min="0" :step="100" style="width: 100%" />
            </el-form-item>
            <el-form-item label="判据类型">
              <el-select v-model="draftNode.data.timerIsBool" style="width: 100%">
                <el-option label="布尔条件" :value="1" />
                <el-option label="数值条件" :value="0" />
              </el-select>
            </el-form-item>
          </div>
          <el-form-item label="计时判定方式">
            <el-radio-group v-model="draftNode.data.timerMode">
              <el-radio-button value="keep">TON 持续满足</el-radio-button>
              <el-radio-button value="once">至少触发一次</el-radio-button>
            </el-radio-group>
          </el-form-item>
        </template>

        <!-- 9.5 步骤分流判官 (branch_gate) -->
        <template v-else-if="draftNode.nodeType === 'branch_gate'">
          <el-form-item label="分流组合方式">
            <el-radio-group v-model="draftNode.data.branchCombineMode">
              <el-radio-button value="AND">全满足走「是」AND</el-radio-button>
              <el-radio-button value="OR">任一走「是」OR</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <div class="section-bar">
            <span>分流判据 ({{ (draftNode.data.branchCondRows || []).length }})</span>
            <el-button link type="primary" size="small" @click="addBranchCondRow">+ 判据</el-button>
          </div>
          <div v-for="(r, idx) in draftNode.data.branchCondRows || []" :key="idx" class="row-card">
            <div class="row-top">
              <span class="row-idx">#{{ idx + 1 }}</span>
              <el-input v-model="r.label" placeholder="说明(如: 并网运行)" style="flex: 1" />
              <el-button link type="danger" @click="draftNode.data.branchCondRows?.splice(idx, 1)">删</el-button>
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input v-model="r.content" placeholder="如: [yx:0] == 1 && [yc:0] > 300" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yx"
                @select="(tok) => (r.content = (r.content || '') + tok)"
              />
            </div>
            <FunctionChipsBar
              :defined-var-names="definedVarNames"
              @insert="(tok) => (r.content = (r.content || '') + tok)"
            />
            <div class="row-bottom">
              <el-select v-model="r.isbool" style="width: 74px">
                <el-option label="布尔" :value="1" />
                <el-option label="数值" :value="0" />
              </el-select>
              <el-input-number v-model="r.duration" :min="0" :step="100" placeholder="延时ms" style="width: 96px" />
              <el-select v-model="r.iskeep" style="flex: 1">
                <el-option label="持续" :value="1" />
                <el-option label="瞬时" :value="0" />
              </el-select>
            </div>
          </div>
        </template>

        <!-- 9.6 防逆流与死区调功 (deadband_ctrl) -->
        <template v-else-if="draftNode.nodeType === 'deadband_ctrl'">
          <el-form-item label="调节模式">
            <el-radio-group v-model="draftNode.data.dbCalcMode">
              <el-radio-button value="target_direct">目标=上限-间隔</el-radio-button>
              <el-radio-button value="closed_loop">闭环增量调功</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="系统当前功率测点">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.dbSysPoint" placeholder="[yc:1]" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yc"
                @select="(tok) => (draftNode!.data.dbSysPoint = tok)"
              />
            </div>
          </el-form-item>
          <div class="grid-2">
            <el-form-item label="系统上限报警值">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.dbLimitExpr" placeholder="[yc:2]" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yc"
                  @select="(tok) => (draftNode!.data.dbLimitExpr = tok)"
                />
              </div>
            </el-form-item>
            <el-form-item label="稳定与阈值间隔">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.dbMarginExpr" placeholder="[yc:3] 或 50" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yc"
                  @select="(tok) => (draftNode!.data.dbMarginExpr = tok)"
                />
              </div>
            </el-form-item>
            <el-form-item label="死区宽度 (±kW)">
              <el-input v-model="draftNode.data.dbDeadband" placeholder="5" />
            </el-form-item>
            <el-form-item label="输出变量名">
              <el-input v-model="draftNode.data.dbOutVar" placeholder="pcsTarget" />
            </el-form-item>
            <el-form-item label="限幅下限 (kW)">
              <el-input v-model="draftNode.data.dbMinOut" placeholder="-500" />
            </el-form-item>
            <el-form-item label="限幅上限 (kW)">
              <el-input v-model="draftNode.data.dbMaxOut" placeholder="500" />
            </el-form-item>
          </div>
          <div v-if="draftNode.data.dbCalcMode === 'closed_loop'" class="grid-2">
            <el-form-item label="当前PCS功率反馈">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.dbCurrPcsExpr" placeholder="[yc:4]" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yc"
                  @select="(tok) => (draftNode!.data.dbCurrPcsExpr = tok)"
                />
              </div>
            </el-form-item>
            <el-form-item label="比例系数 Kp">
              <el-input v-model="draftNode.data.dbKp" placeholder="1" />
            </el-form-item>
          </div>
          <el-form-item label="防抖延时 (ms)">
            <el-input-number v-model="draftNode.data.dbDurationMs" :min="0" :step="100" style="width: 100%" />
          </el-form-item>
        </template>

        <!-- 9.7 BMS 充放四区管家 (bms_zone) -->
        <template v-else-if="draftNode.nodeType === 'bms_zone'">
          <el-form-item label="电压/SOC判断切换 (1=按电压, 0=按SOC)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.bmsModeSwitchExpr" placeholder="[yx:11] == 1" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yx"
                @select="(tok) => (draftNode!.data.bmsModeSwitchExpr = `${tok} == 1`)"
              />
            </div>
          </el-form-item>
          <div class="grid-2">
            <el-form-item label="BMS电压测点">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.bmsVoltToken" placeholder="[yc:5]" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yc"
                  @select="(tok) => (draftNode!.data.bmsVoltToken = tok)"
                />
              </div>
            </el-form-item>
            <el-form-item label="BMS SOC测点">
              <div class="field-with-btn">
                <el-input v-model="draftNode.data.bmsSocToken" placeholder="[yc:6]" style="flex: 1" />
                <PointPickerPopover
                  :forward-points="forwardPoints"
                  default-type="yc"
                  @select="(tok) => (draftNode!.data.bmsSocToken = tok)"
                />
              </div>
            </el-form-item>
            <el-form-item label="充电截止电压 (V)">
              <el-input v-model="draftNode.data.bmsChgCutV" placeholder="820" />
            </el-form-item>
            <el-form-item label="充电截止 SOC (%)">
              <el-input v-model="draftNode.data.bmsChgCutSoc" placeholder="95" />
            </el-form-item>
            <el-form-item label="放电截止电压 (V)">
              <el-input v-model="draftNode.data.bmsDisCutV" placeholder="680" />
            </el-form-item>
            <el-form-item label="放电截止 SOC (%)">
              <el-input v-model="draftNode.data.bmsDisCutSoc" placeholder="15" />
            </el-form-item>
            <el-form-item label="强充回充电压 (V)">
              <el-input v-model="draftNode.data.bmsRechV" placeholder="650" />
            </el-form-item>
            <el-form-item label="强充回充 SOC (%)">
              <el-input v-model="draftNode.data.bmsRechSoc" placeholder="10" />
            </el-form-item>
            <el-form-item label="PCS额定功率 (kW)">
              <el-input v-model="draftNode.data.bmsRatedPower" placeholder="500" />
            </el-form-item>
            <el-form-item label="强充比例 (%)">
              <el-input v-model="draftNode.data.bmsRechPct" placeholder="10" />
            </el-form-item>
          </div>
          <div class="grid-2">
            <el-form-item label="充电功率符号约定">
              <el-select v-model="draftNode.data.bmsChgSign" style="width: 100%">
                <el-option label="负值充电 (-10%额定)" :value="-1" />
                <el-option label="正值充电 (+10%额定)" :value="1" />
              </el-select>
            </el-form-item>
            <el-form-item label="回充输出变量名">
              <el-input v-model="draftNode.data.bmsOutVar" placeholder="bmsRechP" />
            </el-form-item>
          </div>
          <el-form-item label="防抖延时 (ms)">
            <el-input-number v-model="draftNode.data.bmsDurationMs" :min="0" :step="100" style="width: 100%" />
          </el-form-item>
        </template>

        <!-- 10. 复合条件矩阵 (cond_matrix) -->
        <template v-else-if="draftNode.nodeType === 'cond_matrix'">
          <el-form-item label="组内逻辑关系">
            <el-radio-group v-model="draftNode.data.combineMode">
              <el-radio-button value="AND">全满足 AND</el-radio-button>
              <el-radio-button value="OR">任一 OR</el-radio-button>
              <el-radio-button value="CUSTOM">自定义</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="draftNode.data.combineMode === 'CUSTOM'" label="自定义组合式 (用 #1, #2 引用行号)">
            <el-input v-model="draftNode.data.customLogic" placeholder="#1 && (#2 || !#3)" />
          </el-form-item>

          <div class="section-bar">
            <span>条件判据 ({{ (draftNode.data.condRows || []).length }})</span>
            <div style="display: flex; gap: 6px">
              <el-button link type="primary" size="small" @click="showCondBatch = !showCondBatch">
                {{ showCondBatch ? "收起批量" : "批量生成" }}
              </el-button>
              <el-button link type="primary" size="small" @click="addCondRow">+ 判据</el-button>
            </div>
          </div>

          <div v-if="showCondBatch" class="wizard-card">
            <div class="wizard-title">批量判据生成 (如多台逆变器并网检测)</div>
            <div class="grid-2">
              <el-form-item label="点位类型">
                <el-select v-model="condBatch.pointType" size="small">
                  <el-option label="遥信 (yx)" value="yx" />
                  <el-option label="遥测 (yc)" value="yc" />
                </el-select>
              </el-form-item>
              <el-form-item label="条件模板 ({PT}替换)">
                <el-input v-model="condBatch.exprTpl" placeholder="{PT} == 1" />
              </el-form-item>
              <el-form-item label="起始点号">
                <el-input-number v-model="condBatch.startNo" :min="0" size="small" style="width: 100%" />
              </el-form-item>
              <el-form-item label="生成数量">
                <el-input-number v-model="condBatch.count" :min="1" :max="200" size="small" style="width: 100%" />
              </el-form-item>
            </div>
            <el-button type="primary" size="small" style="width: 100%" @click="applyCondBatch">
              一键生成 {{ condBatch.count }} 条判据
            </el-button>
          </div>

          <div v-if="(draftNode.data.condRows || []).length > 15" class="batch-hint">
            当前共
            {{ (draftNode.data.condRows || []).length }} 条判据，侧边栏显示前15条，请点上方「宽屏编辑」管理全部
          </div>
          <div v-for="(r, idx) in (draftNode.data.condRows || []).slice(0, 15)" :key="idx" class="row-card">
            <div class="row-top">
              <span class="row-idx">#{{ idx + 1 }}</span>
              <el-input v-model="r.label" placeholder="条件说明" style="flex: 1" />
              <el-button link type="danger" @click="draftNode.data.condRows?.splice(idx, 1)">删</el-button>
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input v-model="r.content" placeholder="如: [yx:0] == 1 或 ABS($P - $SP) > 10" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yx"
                @select="(tok) => (r.content = (r.content || '') + tok)"
              />
            </div>
            <FunctionChipsBar
              :defined-var-names="definedVarNames"
              @insert="(tok) => (r.content = (r.content || '') + tok)"
            />
            <div class="row-bottom">
              <el-select v-model="r.isbool" style="width: 74px">
                <el-option label="数值" :value="0" />
                <el-option label="布尔" :value="1" />
              </el-select>
              <el-input-number v-model="r.duration" :min="0" :step="100" placeholder="延时" style="width: 96px" />
              <el-select v-model="r.iskeep" style="flex: 1">
                <el-option label="持续" :value="1" />
                <el-option label="瞬时" :value="0" />
              </el-select>
            </div>
          </div>
        </template>

        <!-- 11. 策略联动与群控批量下发 (dispatch_exec) -->
        <template v-else-if="draftNode.nodeType === 'dispatch_exec'">
          <div class="grid-2">
            <el-form-item label="策略启用">
              <el-switch
                v-model="draftNode.data.used"
                :active-value="1"
                :inactive-value="0"
                active-text="启用"
                inactive-text="停用"
              />
            </el-form-item>
            <el-form-item label="多触发线组合">
              <el-radio-group v-model="draftNode.data.trigCombineMode">
                <el-radio-button value="AND">AND</el-radio-button>
                <el-radio-button value="OR">OR</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </div>

          <el-form-item label="内联触发条件 (可选，免连线直接填如 [yx:0] == 1)">
            <div class="field-with-btn">
              <el-input v-model="draftNode.data.inlineCondExpr" placeholder="可选：直接写条件式" style="flex: 1" />
              <PointPickerPopover
                :forward-points="forwardPoints"
                default-type="yx"
                @select="(tok) => (draftNode!.data.inlineCondExpr = (draftNode!.data.inlineCondExpr || '') + tok)"
              />
            </div>
          </el-form-item>

          <el-form-item label="外部数值抓手 ({V1}/{V2})">
            <div style="display: flex; flex-direction: column; gap: 2px; width: 100%">
              <div style="display: flex; gap: 12px; align-items: center">
                <el-checkbox v-model="draftNode.data.execShowV1">显示「数值1」{V1}</el-checkbox>
                <el-checkbox v-model="draftNode.data.execShowV2">显示「数值2」{V2}</el-checkbox>
              </div>
              <span style="font-size: 11px; color: #64748b; line-height: 1.35">
                只下发固定数字（如 0/1）时默认隐藏；指令中写入 {V1} 或 {V2} 时会自动显现。
              </span>
            </div>
          </el-form-item>

          <div class="section-bar">
            <span>执行指令队列 ({{ (draftNode.data.insRows || []).length }})</span>
            <div style="display: flex; gap: 6px">
              <el-button link type="warning" size="small" @click="addShutdownPair">+ 停机清零(关+0)</el-button>
              <el-button link type="primary" size="small" @click="showDispatchBatch = !showDispatchBatch">
                {{ showDispatchBatch ? "收起群控" : "群控批量生成" }}
              </el-button>
              <el-button link type="primary" size="small" @click="addInsRow">+ 指令</el-button>
            </div>
          </div>

          <div v-if="showDispatchBatch" class="wizard-card">
            <div class="wizard-title">群控群调批量生成（如 100 台逆变器）</div>
            <el-radio-group v-model="dispatchBatch.mode" size="small" style="margin-bottom: 8px; width: 100%">
              <el-radio-button value="range">按点号区间生成</el-radio-button>
              <el-radio-button value="pick">按点表筛选勾选</el-radio-button>
            </el-radio-group>

            <div class="grid-2">
              <el-form-item label="指令类型">
                <el-select v-model="dispatchBatch.pointType" size="small">
                  <el-option v-for="opt in POINT_TYPE_OPTIONS" :key="opt.value" :label="opt.label" :value="opt.value" />
                </el-select>
              </el-form-item>
              <el-form-item label="下发值 ({V1}/$变量)">
                <el-input v-model="dispatchBatch.contentTpl" placeholder="{V1}" />
              </el-form-item>

              <template v-if="dispatchBatch.mode === 'range'">
                <el-form-item label="起始点号">
                  <el-input-number v-model="dispatchBatch.startNo" :min="0" size="small" style="width: 100%" />
                </el-form-item>
                <el-form-item label="控制台数 (如100)">
                  <el-input-number v-model="dispatchBatch.count" :min="1" :max="500" size="small" style="width: 100%" />
                </el-form-item>
                <el-form-item label="点号步长">
                  <el-input-number v-model="dispatchBatch.step" :min="1" size="small" style="width: 100%" />
                </el-form-item>
              </template>

              <el-form-item label="台间错峰延时(ms)">
                <el-input-number
                  v-model="dispatchBatch.staggerMs"
                  :min="0"
                  :step="10"
                  size="small"
                  style="width: 100%"
                />
              </el-form-item>
            </div>

            <template v-if="dispatchBatch.mode === 'pick'">
              <div class="field-with-btn">
                <el-input
                  v-model="dispatchBatch.filterKw"
                  size="small"
                  placeholder="搜索点名(如: 逆变器 / 有功 / AGC)"
                  clearable
                  style="flex: 1"
                />
                <el-button size="small" @click="toggleSelectAllBatchPoints">全选</el-button>
              </div>
              <div class="pick-scroll">
                <el-checkbox-group v-model="dispatchBatch.checkedNos">
                  <el-checkbox
                    v-for="pt in filteredBatchExecPoints"
                    :key="pt.No"
                    :value="pt.No"
                    style="display: flex; margin-right: 0"
                  >
                    [{{ pt.No }}] {{ pt.Name }}
                  </el-checkbox>
                </el-checkbox-group>
              </div>
            </template>

            <div class="wizard-actions">
              <el-checkbox v-model="dispatchBatch.replaceAll">替换现有队列</el-checkbox>
              <el-button type="primary" size="small" @click="applyDispatchBatch">一键生成</el-button>
            </div>
          </div>

          <div v-if="(draftNode.data.insRows || []).length > 15" class="batch-hint">
            共 {{ (draftNode.data.insRows || []).length }} 条指令，侧边栏预览前15条，点上方「宽屏编辑」可查看全部
          </div>
          <div v-for="(ins, idx) in (draftNode.data.insRows || []).slice(0, 15)" :key="idx" class="row-card">
            <div class="row-top">
              <span class="row-idx">{{ idx + 1 }}</span>
              <el-select v-model="ins.pointType" style="width: 96px">
                <el-option v-for="opt in POINT_TYPE_OPTIONS" :key="opt.value" :label="opt.label" :value="opt.value" />
              </el-select>
              <el-input v-if="ins.pointType !== 5" v-model="ins.pointNo" placeholder="点号" style="width: 50px" />
              <PointPickerPopover
                v-if="ins.pointType !== 5"
                :forward-points="forwardPoints"
                :default-type="insTypeToPicker(ins.pointType)"
                mode="no"
                button-text="点"
                @select="(noStr) => (ins.pointNo = noStr)"
              />
              <el-input-number v-model="ins.intervalBefore" :min="0" :step="20" style="flex: 1" title="前延时ms" />
              <el-button link type="danger" @click="draftNode.data.insRows?.splice(idx, 1)">删</el-button>
            </div>
            <div class="field-with-btn" style="margin-top: 4px">
              <el-input
                v-model="ins.content"
                :placeholder="ins.pointType === 5 ? '日志内容' : '设定值，如 {V1} 或 $agcCmd'"
                style="flex: 1"
              />
              <PointPickerPopover
                v-if="ins.pointType !== 5"
                :forward-points="forwardPoints"
                default-type="yc"
                button-text="引值"
                @select="(tok) => (ins.content = (ins.content || '') + tok)"
              />
            </div>
            <FunctionChipsBar
              v-if="ins.pointType !== 5"
              :defined-var-names="definedVarNames"
              :pin-tokens="['{V1}', '{V2}', '{V3}']"
              @insert="(tok) => (ins.content = (ins.content || '') + tok)"
            />
          </div>
        </template>

        <!-- 12. 多路逻辑门 -->
        <template v-else-if="draftNode.nodeType === 'logic_gate'">
          <el-form-item label="逻辑门类型">
            <el-radio-group v-model="draftNode.data.gateType">
              <el-radio-button value="AND">AND</el-radio-button>
              <el-radio-button value="OR">OR</el-radio-button>
              <el-radio-button value="XOR">XOR</el-radio-button>
              <el-radio-button value="NOT">NOT</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="draftNode.data.gateType !== 'NOT'" label="输入引脚数量 (2~6)">
            <el-input-number v-model="draftNode.data.gateInputCount" :min="2" :max="6" style="width: 100%" />
          </el-form-item>
        </template>

        <!-- 13. 单点 / 变量引用 / 分区框 / 兼容块 -->
        <template v-else-if="draftNode.nodeType === 'point_ref'">
          <el-form-item label="点位类型">
            <el-radio-group v-model="draftNode.data.pointType">
              <el-radio-button value="yc">遥测(yc)</el-radio-button>
              <el-radio-button value="yx">遥信(yx)</el-radio-button>
              <el-radio-button value="ym">电度(ym)</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="选择转发点位">
            <el-select
              v-model="draftNode.data.pointNo"
              filterable
              allow-create
              default-first-option
              style="width: 100%"
              @change="onSelectSinglePoint"
            >
              <el-option
                v-for="pt in currentTypePoints"
                :key="pt.No"
                :label="`[${draftNode.data.pointType}:${pt.No}] ${pt.Name}`"
                :value="pt.No"
              />
            </el-select>
          </el-form-item>
        </template>

        <template v-else-if="draftNode.nodeType === 'var_ref'">
          <el-form-item label="引用已定义变量">
            <el-select v-model="draftNode.data.varName" filterable allow-create style="width: 100%">
              <el-option v-for="v in definedVarNames" :key="v" :label="`$${v}`" :value="v" />
            </el-select>
          </el-form-item>
        </template>

        <template v-else-if="draftNode.nodeType === 'group_note'">
          <el-form-item label="分区描述">
            <el-input v-model="draftNode.data.noteText" type="textarea" :rows="3" />
          </el-form-item>
          <el-form-item label="边框颜色">
            <div style="display: flex; align-items: center; gap: 8px">
              <el-color-picker v-model="draftNode.data.noteColor" />
              <div style="display: flex; gap: 4px">
                <button
                  v-for="c in ['#0284c7', '#4f46e5', '#0f766e', '#d97706', '#dc2626']"
                  :key="c"
                  type="button"
                  class="color-dot"
                  :style="{ backgroundColor: c }"
                  @click="draftNode!.data.noteColor = c"
                />
              </div>
            </div>
          </el-form-item>
        </template>

        <template v-else-if="draftNode.nodeType === 'point_bundle'">
          <div class="section-bar">
            <span>采集测点与变量映射 ({{ (draftNode.data.bundleItems || []).length }})</span>
            <el-button link type="primary" size="small" @click="addBundleRow">+ 添加测点</el-button>
          </div>
          <div v-for="(item, idx) in draftNode.data.bundleItems || []" :key="idx" class="row-card">
            <div class="row-top">
              <el-input v-model="item.alias" placeholder="变量名如 p1" style="width: 90px" />
              <el-select v-model="item.pointType" style="width: 68px">
                <el-option label="yc" value="yc" />
                <el-option label="yx" value="yx" />
                <el-option label="ym" value="ym" />
              </el-select>
              <el-select
                v-model="item.pointNo"
                filterable
                allow-create
                default-first-option
                style="flex: 1"
                placeholder="点号"
                @change="(v: number) => onBundlePointPicked(item, v)"
              >
                <el-option
                  v-for="pt in forwardPoints[item.pointType] || []"
                  :key="pt.No"
                  :label="`${pt.No} ${pt.Name}`"
                  :value="pt.No"
                />
              </el-select>
              <el-button link type="danger" @click="draftNode.data.bundleItems?.splice(idx, 1)">删</el-button>
            </div>
            <el-input v-model="item.desc" placeholder="测点业务说明" style="margin-top: 4px" />
          </div>
        </template>

        <!-- 兼容旧版回退 -->
        <template v-else>
          <el-form-item v-if="draftNode.data.exprContent !== undefined" label="表达式">
            <el-input v-model="draftNode.data.exprContent" type="textarea" :rows="3" />
            <FunctionChipsBar
              :defined-var-names="definedVarNames"
              @insert="(tok) => (draftNode!.data.exprContent = (draftNode!.data.exprContent || '') + tok)"
            />
          </el-form-item>
          <el-form-item v-if="draftNode.data.constValue !== undefined" label="常量值">
            <el-input v-model="draftNode.data.constValue" />
          </el-form-item>
          <el-form-item v-if="draftNode.data.varName !== undefined" label="变量名">
            <el-input v-model="draftNode.data.varName" />
          </el-form-item>
        </template>
      </el-form>

      <div v-if="compiledExpr" class="compiled-preview">
        <div class="cp-label">当前块编译结果</div>
        <div class="cp-code">{{ compiledExpr }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, reactive, ref, watch } from "vue"
import { ElMessage } from "element-plus"
import FunctionChipsBar from "./FunctionChipsBar.vue"
import PointPickerPopover from "./PointPickerPopover.vue"
import { POINT_TYPE_OPTIONS, syncNodePortsAndSize } from "./palette"
import { describeNodePlainChinese } from "./compiler"
import type { BundlePointRow, DispatchInsRow, ForwardPointsMap, LogicNode, PointTypeStr } from "./types"

const props = defineProps<{
  selectedNode: LogicNode | null
  forwardPoints: ForwardPointsMap
  definedVarNames: string[]
  compiledExpr?: string
}>()

const emit = defineEmits<{
  (e: "commit", updated: LogicNode): void
  (e: "open-wide-editor", nodeId: string): void
}>()

const draftNode = ref<LogicNode | null>(null)
const originalJson = ref("")
let autoCommitTimer: number | null = null
let suppressAutoWatch = false

const showAggWizard = ref(false)
const showCondBatch = ref(false)
const showDispatchBatch = ref(false)

const aggForm = reactive({
  aggType: "sum" as "sum" | "avg" | "list",
  varName: "totalP",
  pointType: "yc" as PointTypeStr,
  startNo: 10,
  endNo: 29,
  filterKw: "",
  checkedNos: [] as number[]
})

const condBatch = reactive({
  pointType: "yx" as "yx" | "yc",
  startNo: 0,
  count: 10,
  exprTpl: "{PT} == 1"
})

const dispatchBatch = reactive({
  mode: "range" as "range" | "pick",
  pointType: 4,
  startNo: 4,
  count: 100,
  step: 1,
  contentTpl: "{V1}",
  staggerMs: 20,
  filterKw: "",
  checkedNos: [] as number[],
  replaceAll: true
})

const IF_OP_CHOICES: Array<{ val: ">" | "<" | ">=" | "<=" | "==" | "!=" | "changed"; label: string }> = [
  { val: ">", label: "大于 >" },
  { val: "<", label: "小于 <" },
  { val: "==", label: "等于 ==" },
  { val: ">=", label: "大于等于" },
  { val: "<=", label: "小于等于" },
  { val: "!=", label: "不等于" },
  { val: "changed", label: "数字变了" }
]

const plainSummary = computed(() => {
  if (!draftNode.value) return ""
  return describeNodePlainChinese(draftNode.value, props.forwardPoints)
})

const isDirty = computed(() => {
  if (!draftNode.value) return false
  return JSON.stringify(draftNode.value) !== originalJson.value
})

const supportsWideEditor = computed(() =>
  ["point_bundle", "calc_block", "cond_matrix", "dispatch_exec", "time_schedule", "selector_mux"].includes(
    draftNode.value?.nodeType || ""
  )
)

function syncFromProp(node: LogicNode | null) {
  if (autoCommitTimer) {
    clearTimeout(autoCommitTimer)
    autoCommitTimer = null
  }
  suppressAutoWatch = true
  if (!node) {
    draftNode.value = null
    originalJson.value = ""
    suppressAutoWatch = false
    return
  }
  const cloned = JSON.parse(JSON.stringify(node)) as LogicNode
  draftNode.value = cloned
  originalJson.value = JSON.stringify(cloned)
  suppressAutoWatch = false
}

function commitIfDirty() {
  if (autoCommitTimer) {
    clearTimeout(autoCommitTimer)
    autoCommitTimer = null
  }
  if (!draftNode.value || !isDirty.value) return
  const committed = syncNodePortsAndSize(JSON.parse(JSON.stringify(draftNode.value)) as LogicNode)
  suppressAutoWatch = true
  draftNode.value = JSON.parse(JSON.stringify(committed)) as LogicNode
  originalJson.value = JSON.stringify(committed)
  suppressAutoWatch = false
  emit("commit", committed)
}

// 修改参数后自动防抖提交，无需每次手动点击“应用修改”
watch(
  draftNode,
  () => {
    if (suppressAutoWatch || !draftNode.value) return
    if (autoCommitTimer) clearTimeout(autoCommitTimer)
    autoCommitTimer = window.setTimeout(() => {
      commitIfDirty()
    }, 150)
  },
  { deep: true }
)

watch(
  () => props.selectedNode?.id,
  (newId, oldId) => {
    if (oldId && newId !== oldId && isDirty.value) {
      commitIfDirty()
    }
    syncFromProp(props.selectedNode)
  },
  { immediate: true }
)

watch(
  () => props.selectedNode,
  (val) => {
    if (!isDirty.value) {
      syncFromProp(val)
    }
  },
  { deep: true }
)

onUnmounted(() => {
  if (autoCommitTimer) clearTimeout(autoCommitTimer)
})

const currentTypePoints = computed(() => {
  const tp = (draftNode.value?.data.pointType || "yc") as keyof ForwardPointsMap
  return props.forwardPoints[tp] || []
})

const filteredAggPoints = computed(() => {
  const list = props.forwardPoints[aggForm.pointType] || []
  const kw = aggForm.filterKw.trim().toLowerCase()
  if (!kw) return list.slice(0, 100)
  return list.filter((p) => String(p.No).includes(kw) || p.Name.toLowerCase().includes(kw)).slice(0, 100)
})

const filteredBatchExecPoints = computed(() => {
  const tp =
    dispatchBatch.pointType === 3 || dispatchBatch.pointType === 4 ? "yk" : dispatchBatch.pointType === 1 ? "yx" : "yc"
  const list = props.forwardPoints[tp] || []
  const kw = dispatchBatch.filterKw.trim().toLowerCase()
  if (!kw) return list.slice(0, 120)
  return list.filter((p) => String(p.No).includes(kw) || p.Name.toLowerCase().includes(kw)).slice(0, 120)
})

function insTypeToPicker(ptType: number): PointTypeStr {
  if (ptType === 1) return "yx"
  if (ptType === 2) return "ym"
  if (ptType === 3 || ptType === 4) return "yk"
  return "yc"
}

function onSelectSinglePoint(no: number) {
  if (!draftNode.value) return
  const found = currentTypePoints.value.find((p) => p.No === Number(no))
  if (found) draftNode.value.title = found.Name
}

function onBundlePointPicked(item: BundlePointRow, no: number) {
  const list = props.forwardPoints[item.pointType] || []
  const found = list.find((p) => p.No === Number(no))
  if (found) item.desc = found.Name
}

function addBundleRow() {
  if (!draftNode.value) return
  if (!draftNode.value.data.bundleItems) draftNode.value.data.bundleItems = []
  const nextIdx = draftNode.value.data.bundleItems.length + 1
  draftNode.value.data.bundleItems.push({
    alias: `p${nextIdx}`,
    pointType: "yc",
    pointNo: nextIdx - 1,
    desc: ""
  })
}

function addCalcInput() {
  if (!draftNode.value) return
  if (!draftNode.value.data.calcInputs) draftNode.value.data.calcInputs = []
  const n = draftNode.value.data.calcInputs.length + 1
  draftNode.value.data.calcInputs.push({ portId: `in${n}`, label: `IN${n}`, defaultExpr: "0" })
}

function addCalcRow() {
  if (!draftNode.value) return
  if (!draftNode.value.data.calcRows) draftNode.value.data.calcRows = []
  const n = draftNode.value.data.calcRows.length + 1
  draftNode.value.data.calcRows.push({ varName: `val${n}`, expression: "[yc:0]", desc: "" })
}

function addCurvePoint() {
  if (!draftNode.value) return
  if (!draftNode.value.data.lookupPoints) draftNode.value.data.lookupPoints = []
  const pts = draftNode.value.data.lookupPoints
  const lastX = pts.length > 0 && Number.isFinite(Number(pts[pts.length - 1].x)) ? Number(pts[pts.length - 1].x) + 1 : 0
  pts.push({ x: String(lastX), y: "0" })
}

function applyAggWizard() {
  if (!draftNode.value) return
  if (!draftNode.value.data.calcRows) draftNode.value.data.calcRows = []
  const typeCode = aggForm.pointType === "yx" ? 1 : aggForm.pointType === "ym" ? 2 : 0
  const s = Math.min(aggForm.startNo, aggForm.endNo)
  const e = Math.max(aggForm.startNo, aggForm.endNo)
  const count = Math.max(1, e - s + 1)

  let expr = ""
  let desc = ""
  if (aggForm.aggType === "sum") {
    expr = `SUM(${typeCode}, ${s}, ${e})`
    desc = `${count}点区间求和`
  } else if (aggForm.aggType === "avg") {
    expr = `(SUM(${typeCode}, ${s}, ${e}) / ${count})`
    desc = `${count}点区间均值`
  } else {
    const picked = aggForm.checkedNos
    if (picked.length === 0) {
      ElMessage.warning("请先勾选至少 1 个转发测点")
      return
    }
    expr = picked.map((no) => `[${aggForm.pointType}:${no}]`).join(" + ")
    desc = `${picked.length}个测点累加`
  }

  const varName = (aggForm.varName || `agg${draftNode.value.data.calcRows.length + 1}`).replace(/[^a-zA-Z0-9]/g, "")
  draftNode.value.data.calcRows.push({ varName: varName || "aggVal", expression: expr, desc })
  showAggWizard.value = false
  ElMessage.success(`已生成聚合公式: $${varName}`)
}

function addSchedRow() {
  if (!draftNode.value) return
  if (!draftNode.value.data.schedRows) draftNode.value.data.schedRows = []
  const n = draftNode.value.data.schedRows.length + 1
  draftNode.value.data.schedRows.push({ label: `计划${n}`, condExpr: "[yc:6] > 1000", outputExpr: "500" })
}

function addMuxBranch() {
  if (!draftNode.value) return
  if (!draftNode.value.data.muxBranches) draftNode.value.data.muxBranches = []
  const n = draftNode.value.data.muxBranches.length + 1
  draftNode.value.data.muxBranches.push({ label: `分支${n}`, condExpr: "[yx:1] == 1", valExpr: "{v1}" })
}

function addCondRow() {
  if (!draftNode.value) return
  if (!draftNode.value.data.condRows) draftNode.value.data.condRows = []
  const n = draftNode.value.data.condRows.length + 1
  draftNode.value.data.condRows.push({
    label: `条件${n}`,
    content: "[yx:0] == 1",
    isbool: 1,
    duration: 500,
    iskeep: 1
  })
}

function applyCondBatch() {
  if (!draftNode.value) return
  if (!draftNode.value.data.condRows) draftNode.value.data.condRows = []
  const tpl = condBatch.exprTpl || "{PT} == 1"
  for (let i = 0; i < condBatch.count; i++) {
    const no = condBatch.startNo + i
    const ptToken = `[${condBatch.pointType}:${no}]`
    draftNode.value.data.condRows.push({
      label: `机组${i + 1}`,
      content: tpl.replace(/\{PT\}/gi, ptToken),
      isbool: condBatch.pointType === "yx" ? 1 : 0,
      duration: 500,
      iskeep: 1
    })
  }
  showCondBatch.value = false
  ElMessage.success(`已批量生成 ${condBatch.count} 条判据`)
}

function addBranchCondRow() {
  if (!draftNode.value) return
  if (!draftNode.value.data.branchCondRows) draftNode.value.data.branchCondRows = []
  const n = draftNode.value.data.branchCondRows.length + 1
  draftNode.value.data.branchCondRows.push({
    label: `判据${n}`,
    content: "[yx:0] == 1",
    isbool: 1,
    duration: 200,
    iskeep: 1
  })
}

function addShutdownPair() {
  if (!draftNode.value) return
  if (!draftNode.value.data.insRows) draftNode.value.data.insRows = []
  draftNode.value.data.insRows.push(
    {
      label: "PCS设关机",
      pointType: 3,
      pointNo: "1",
      content: "0",
      intervalBefore: 0,
      intervalAfter: 0
    },
    {
      label: "PCS有功清零",
      pointType: 4,
      pointNo: "0",
      content: "0",
      intervalBefore: 50,
      intervalAfter: 0
    }
  )
  ElMessage.success("已快速追加「PCS关机 + 有功清零」指令组")
}

function addInsRow() {
  if (!draftNode.value) return
  if (!draftNode.value.data.insRows) draftNode.value.data.insRows = []
  draftNode.value.data.insRows.push({
    label: "新指令",
    pointType: 4,
    pointNo: "0",
    content: "{V1}",
    intervalBefore: 0,
    intervalAfter: 0
  })
}

function addSeqStep() {
  if (!draftNode.value) return
  if (!draftNode.value.data.seqSteps) draftNode.value.data.seqSteps = []
  const n = draftNode.value.data.seqSteps.length + 1
  draftNode.value.data.seqSteps.push({
    label: `第${n}步: 新动作`,
    waitMs: 500,
    pointType: 4,
    pointNo: "0",
    content: "100"
  })
}

function toggleSelectAllBatchPoints() {
  const nos = filteredBatchExecPoints.value.map((p) => p.No)
  if (dispatchBatch.checkedNos.length === nos.length && nos.length > 0) {
    dispatchBatch.checkedNos = []
  } else {
    dispatchBatch.checkedNos = nos
  }
}

function applyDispatchBatch() {
  if (!draftNode.value) return
  const generated: DispatchInsRow[] = []
  const tpl = dispatchBatch.contentTpl || "{V1}"

  if (dispatchBatch.mode === "range") {
    for (let i = 0; i < dispatchBatch.count; i++) {
      const no = dispatchBatch.startNo + i * Math.max(1, dispatchBatch.step)
      const content = tpl.replace(/\{NO\}/gi, String(no)).replace(/\{IDX\}/gi, String(i + 1))
      generated.push({
        label: `群控#${i + 1}(点${no})`,
        pointType: dispatchBatch.pointType,
        pointNo: String(no),
        content,
        intervalBefore: i === 0 ? 0 : dispatchBatch.staggerMs,
        intervalAfter: 0
      })
    }
  } else {
    if (dispatchBatch.checkedNos.length === 0) {
      ElMessage.warning("请先在点表中勾选要下发的测点")
      return
    }
    const sorted = [...dispatchBatch.checkedNos].sort((a, b) => a - b)
    sorted.forEach((no, i) => {
      const content = tpl.replace(/\{NO\}/gi, String(no)).replace(/\{IDX\}/gi, String(i + 1))
      generated.push({
        label: `群控#${i + 1}(点${no})`,
        pointType: dispatchBatch.pointType,
        pointNo: String(no),
        content,
        intervalBefore: i === 0 ? 0 : dispatchBatch.staggerMs,
        intervalAfter: 0
      })
    })
  }

  if (dispatchBatch.replaceAll || !draftNode.value.data.insRows) {
    draftNode.value.data.insRows = generated
  } else {
    draftNode.value.data.insRows.push(...generated)
  }
  showDispatchBatch.value = false
  ElMessage.success(`已生成 ${generated.length} 条群控下发指令`)
}

defineExpose({ commitIfDirty })
</script>

<style scoped lang="scss">
.inspector-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-left: 1px solid #e2e8f0;
}

.inspector-header {
  padding: 10px 14px;
  font-weight: 600;
  font-size: 13px;
  color: #0f172a;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  .sync-status {
    font-size: 11px;
    color: #16a34a;
    font-weight: 500;
  }
}

.inspector-empty {
  padding: 18px 14px;
  .tips-box {
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 6px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    font-size: 12px;
    line-height: 1.8;
    color: #475569;
    .tips-title {
      font-weight: 600;
      color: #0f172a;
      margin-bottom: 4px;
    }
  }
}

.inspector-body {
  flex: 1;
  overflow-y: auto;
  padding: 12px 14px;
}

.field-with-btn {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  width: 100%;
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 8px;
}

.section-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 6px;
}

.wizard-card {
  padding: 9px 10px;
  margin-bottom: 9px;
  border: 1px solid #bfdbfe;
  border-radius: 6px;
  background: #eff6ff;
  .wizard-title {
    font-size: 12px;
    font-weight: 700;
    color: #1e3a8a;
    margin-bottom: 6px;
  }
  .pick-scroll {
    max-height: 130px;
    overflow-y: auto;
    background: #ffffff;
    border: 1px solid #dbeafe;
    border-radius: 4px;
    padding: 4px 8px;
    margin-top: 6px;
  }
  .wizard-actions {
    margin-top: 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
}

.batch-hint {
  font-size: 11px;
  color: #0369a1;
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: 4px;
  padding: 5px 8px;
  margin-bottom: 6px;
}

.row-card {
  padding: 7px 8px;
  margin-bottom: 7px;
  border: 1px solid #e2e8f0;
  border-radius: 5px;
  background: #f8fafc;
  .row-top,
  .row-bottom {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .row-bottom {
    margin-top: 4px;
  }
  .row-idx {
    font-size: 11px;
    font-weight: 700;
    color: #0284c7;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    min-width: 18px;
  }
}

.row-inline {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 5px;
  .row-idx {
    font-size: 11px;
    font-weight: 700;
    color: #0284c7;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    min-width: 18px;
  }
}

.color-dot {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  border: 1px solid rgba(15, 23, 42, 0.2);
  cursor: pointer;
}

.plain-story-card {
  padding: 9px 11px;
  margin-bottom: 12px;
  border-radius: 6px;
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  .ps-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
    .ps-label {
      font-size: 11px;
      font-weight: 700;
      color: #0369a1;
    }
    .ps-type {
      font-size: 11px;
      color: #64748b;
    }
  }
  .ps-text {
    font-size: 12px;
    line-height: 1.55;
    color: #0f172a;
  }
}

.kid-step-box {
  padding: 9px 10px;
  margin-bottom: 10px;
  border-radius: 6px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  .ks-title {
    font-size: 12px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 8px;
  }
}

.op-btn-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  width: 100%;
}

.op-choice-btn {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 4px;
  padding: 4px 2px;
  font-size: 11px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.12s;
  &:hover {
    border-color: #0284c7;
    color: #0284c7;
  }
  &.is-active {
    background: #0284c7;
    border-color: #0284c7;
    color: #ffffff;
    font-weight: 600;
  }
}

.compiled-preview {
  margin-top: 12px;
  padding: 8px 10px;
  border-radius: 5px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  .cp-label {
    font-size: 11px;
    color: #64748b;
    margin-bottom: 4px;
  }
  .cp-code {
    font-size: 11px;
    color: #0f172a;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    word-break: break-all;
  }
}
</style>
