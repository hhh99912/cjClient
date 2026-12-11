<template>
  <div class="rule-configurator-v3">
    <!-- 头部工具栏 -->
    <div class="config-header">
      <div class="header-left">
        <div class="rule-set-title">
          <span>🔧 通用规则配置器</span>
        </div>
        <div class="header-meta">
          <el-input v-model="ruleSetName" placeholder="规则集名称" size="small" style="width: 160px" />
          <el-input v-model="ruleSetVersion" placeholder="版本" size="small" style="width: 80px" />
          <el-select
            v-model="selectedDeviceId"
            placeholder="选择转发装置"
            size="small"
            style="width: 220px"
            @change="onDeviceChange"
            :loading="loadingDevices"
          >
            <el-option
              v-for="dev in forwardDevices"
              :key="dev.装置序号"
              :label="`${dev.装置名称}(装置${dev.装置序号})`"
              :value="dev.装置序号"
            />
          </el-select>
          <el-tag v-if="pointCount > 0" size="small"> {{ pointCount }}个点位 </el-tag>
        </div>
      </div>
      <div class="toolbar-actions">
        <el-button type="primary" @click="handleExport" size="small">
          <el-icon><Download /></el-icon> 导出JSON
        </el-button>
        <el-upload accept=".json" :show-file-list="false" :before-upload="importJSON">
          <el-button size="small">
            <el-icon><Upload /></el-icon> 导入JSON
          </el-button>
        </el-upload>
      </div>
    </div>

    <!-- 主选项卡 -->
    <el-tabs v-model="activeMainTab" type="border-card" class="main-tabs">
      <el-tab-pane name="logicEditor">
        <template #label>
          <span>⚙️ 逻辑编辑</span>
        </template>

        <div class="logic-editor-container" v-if="selectedDeviceId">
          <el-tabs v-model="activeLogicTab" type="card" class="logic-sub-tabs">
            <!-- ==================== 变量面板 ==================== -->
            <el-tab-pane name="variables">
              <template #label>
                <span>📦 变量 ({{ variables.length }})</span>
              </template>

              <div class="panel-toolbar">
                <div class="panel-actions">
                  <el-button size="small" type="primary" @click="addVariable">+ 增加</el-button>
                  <el-button size="small" type="success" @click="insertVariable" :disabled="selectedIds.length !== 1"
                    >插入</el-button
                  >
                  <el-button
                    size="small"
                    type="danger"
                    @click="deleteSelected('variable')"
                    :disabled="selectedIds.length === 0"
                    >删除选中</el-button
                  >
                </div>
              </div>

              <el-table
                ref="variableTableRef"
                :data="variables"
                border
                stripe
                height="100%"
                style="width: 100%; flex: 1; min-height: 0"
                @selection-change="(val) => (selectedIds = val.map((i) => i.id))"
                row-key="id"
              >
                <el-table-column type="selection" width="40" />
                <el-table-column label="变量名" width="180">
                  <template #default="{ row, $index }">
                    <div
                      v-if="editingCell !== `var_name_${row.id}`"
                      @dblclick="startEdit(`var_name_${row.id}`, 'input')"
                      class="cell-display"
                      :class="{ 'is-error': row._nameError }"
                    >
                      <span v-if="row.name">{{ row.name }}</span>
                      <span v-else class="placeholder">双击编辑...</span>
                    </div>
                    <el-input
                      v-else
                      v-model="row.name"
                      size="small"
                      ref="editInputRef"
                      @blur="onVarNameBlur(row, $index)"
                      @keydown.enter="onVarNameBlur(row, $index)"
                    />
                    <span v-if="row._nameError" class="field-error">{{ row._nameError }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="表达式/值" min-width="350">
                  <template #default="{ row }">
                    <div @click="openVariableEditor(row)" class="cell-display" :class="{ 'has-error': row._exprError }">
                      <span v-if="row.expression" v-html="renderExpression(row.expression)" />
                      <span v-else class="placeholder">点击编辑表达式...</span>
                    </div>
                    <span v-if="row._exprError" class="field-error">{{ row._exprError }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="说明" min-width="150">
                  <template #default="{ row }">
                    <div
                      v-if="editingCell !== `var_desc_${row.id}`"
                      @dblclick="startEdit(`var_desc_${row.id}`, 'input')"
                      class="cell-display"
                    >
                      <span v-if="row.description">{{ row.description }}</span>
                      <span v-else class="placeholder">双击编辑...</span>
                    </div>
                    <el-input
                      v-else
                      v-model="row.description"
                      size="small"
                      ref="editInputRef"
                      @blur="endEdit"
                      @keydown.enter="endEdit"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="60" align="center">
                  <template #default="{ $index }">
                    <el-button size="small" type="danger" link @click="removeVariable($index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>

            <!-- ==================== 条件面板 ==================== -->
            <el-tab-pane name="conditions">
              <template #label>
                <span>📝 条件 ({{ conditions.length }})</span>
              </template>

              <div class="panel-toolbar">
                <div class="panel-actions">
                  <el-button size="small" type="primary" @click="addCondition">+ 增加</el-button>
                  <el-button size="small" type="success" @click="insertCondition" :disabled="selectedIds.length !== 1"
                    >插入</el-button
                  >
                  <el-button
                    size="small"
                    type="danger"
                    @click="deleteSelected('condition')"
                    :disabled="selectedIds.length === 0"
                    >删除选中</el-button
                  >
                </div>
              </div>

              <el-table
                ref="conditionTableRef"
                :data="conditions"
                border
                stripe
                height="100%"
                style="width: 100%; flex: 1; min-height: 0"
                @selection-change="(val) => (selectedIds = val.map((i) => i.id))"
                row-key="id"
              >
                <el-table-column type="selection" width="40" />
                <el-table-column label="#" width="120" align="center">
                  <template #default="{ $index }">
                    <el-tag size="small">C{{ $index }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="条件表达式" min-width="400">
                  <template #default="{ row, $index }">
                    <div
                      @click="openExpressionEditor(row, 'condition', $index)"
                      class="cell-display"
                      :class="{ 'has-error': row._exprError }"
                    >
                      <span v-if="row.content" v-html="renderExpression(row.content)" />
                      <span v-else class="placeholder">点击编辑...</span>
                    </div>
                    <span v-if="row._exprError" class="field-error">{{ row._exprError }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="值类型" width="150" align="center">
                  <template #default="{ row }">
                    <div
                      v-if="editingCell !== `cond_bool_${row.id}`"
                      @dblclick="startEdit(`cond_bool_${row.id}`, 'select')"
                      class="cell-display cell-center"
                    >
                      {{ row.isbool ? "布尔" : "数值" }}
                    </div>
                    <el-select
                      v-else
                      v-model="row.isbool"
                      size="small"
                      ref="editInputRef"
                      @change="endEdit"
                      @blur="endEdit"
                    >
                      <el-option label="数值" :value="0" />
                      <el-option label="布尔" :value="1" />
                    </el-select>
                  </template>
                </el-table-column>
                <el-table-column label="持续(ms)" width="120" align="center">
                  <template #default="{ row }">
                    <div
                      v-if="editingCell !== `cond_dur_${row.id}`"
                      @dblclick="startEdit(`cond_dur_${row.id}`, 'input')"
                      class="cell-display cell-center"
                    >
                      {{ row.duration }}
                    </div>
                    <el-input
                      v-else
                      v-model="row.duration"
                      size="small"
                      type="number"
                      min="0"
                      ref="editInputRef"
                      @blur="endEdit"
                      @keydown.enter="endEdit"
                      @change="row.duration = Number(row.duration) || 0"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="满足方式" width="120" align="center">
                  <template #default="{ row }">
                    <div
                      v-if="editingCell !== `cond_keep_${row.id}`"
                      @dblclick="startEdit(`cond_keep_${row.id}`, 'select')"
                      class="cell-display cell-center"
                    >
                      {{ row.iskeep ? (row.isbool ? "持续满足" : "无变化") : row.isbool ? "至少一次" : "至少变化一次" }}
                    </div>
                    <el-select
                      v-else
                      v-model="row.iskeep"
                      size="small"
                      ref="editInputRef"
                      @change="endEdit"
                      @blur="endEdit"
                    >
                      <el-option :value="0" :label="row.isbool ? '至少满足一次' : '至少变化一次'" />
                      <el-option :value="1" :label="row.isbool ? '持续满足' : '无变化'" />
                    </el-select>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="60" align="center">
                  <template #default="{ $index }">
                    <el-button size="small" type="danger" link @click="removeCondition($index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>

            <!-- ==================== 指令面板 ==================== -->
            <el-tab-pane name="instructions">
              <template #label>
                <span>📋 指令 ({{ instructions.length }})</span>
              </template>

              <div class="panel-toolbar">
                <div class="panel-actions">
                  <el-button size="small" type="primary" @click="addInstruction">+ 增加</el-button>
                  <el-button size="small" type="success" @click="insertInstruction" :disabled="selectedIds.length !== 1"
                    >插入</el-button
                  >
                  <el-button
                    size="small"
                    type="danger"
                    @click="deleteSelected('instruction')"
                    :disabled="selectedIds.length === 0"
                    >删除选中</el-button
                  >
                </div>
              </div>

              <el-table
                ref="instructionTableRef"
                :data="instructions"
                border
                stripe
                height="100%"
                style="width: 100%; flex: 1; min-height: 0"
                @selection-change="(val) => (selectedIds = val.map((i) => i.id))"
                row-key="id"
              >
                <el-table-column type="selection" width="40" />
                <el-table-column label="#" width="120" align="center">
                  <template #default="{ $index }">
                    <el-tag size="small">J{{ $index }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="操作类型" width="130">
                  <template #default="{ row }">
                    <div
                      v-if="editingCell !== `ins_type_${row.id}`"
                      @dblclick="startEdit(`ins_type_${row.id}`, 'select')"
                      class="cell-display"
                    >
                      {{
                        [
                          "写遥测(yc)",
                          "写遥信(yx)",
                          "写电度(ym)",
                          "遥控(yk)",
                          "遥调(yt)",
                          "打印日志",
                          "浮点遥测1",
                          "浮点遥测2",
                          "浮点遥测3",
                          "浮点遥测4"
                        ][row.point_type] || "写遥测(yc)"
                      }}
                    </div>
                    <el-select
                      v-else
                      v-model="row.point_type"
                      size="small"
                      ref="editInputRef"
                      @change="endEdit"
                      @blur="endEdit"
                    >
                      <el-option label="写遥测(yc)" :value="0" />
                      <el-option label="写遥信(yx)" :value="1" />
                      <el-option label="写电度(ym)" :value="2" />
                      <el-option label="遥控(yk)" :value="3" />
                      <el-option label="遥调(yt)" :value="4" />
                      <el-option label="打印日志" :value="5" />
                      <el-option label="浮点遥测1" :value="6" />
                      <el-option label="浮点遥测2" :value="7" />
                      <el-option label="浮点遥测3" :value="8" />
                      <el-option label="浮点遥测4" :value="9" />
                    </el-select>
                  </template>
                </el-table-column>
                <el-table-column label="点位编号" width="100" align="center">
                  <template #default="{ row }">
                    <div v-if="row.point_type === 5" class="cell-display cell-center" style="color: #909399">—</div>
                    <div
                      v-else-if="editingCell !== `ins_pno_${row.id}`"
                      @dblclick="startEdit(`ins_pno_${row.id}`, 'input')"
                      class="cell-display cell-center"
                    >
                      {{ row.pointNo }}
                    </div>
                    <el-input
                      v-else
                      v-model="row.pointNo"
                      size="small"
                      ref="editInputRef"
                      @blur="endEdit"
                      @keydown.enter="endEdit"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="设定值/表达式" min-width="250">
                  <template #default="{ row, $index }">
                    <div
                      @click="openExpressionEditor(row, 'instruction', $index)"
                      class="cell-display"
                      :class="{ 'has-error': row._exprError }"
                    >
                      <span v-if="row.content" v-html="renderExpression(row.content)" />
                      <span v-else class="placeholder">{{
                        row.point_type === 5 ? "点击编辑日志..." : "点击编辑值..."
                      }}</span>
                    </div>
                    <span v-if="row._exprError" class="field-error">{{ row._exprError }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="60" align="center">
                  <template #default="{ $index }">
                    <el-button size="small" type="danger" link @click="removeInstruction($index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>

            <!-- ==================== 策略配置面板 ==================== -->
            <el-tab-pane name="configs">
              <template #label>
                <span>🔗 策略 ({{ configs.length }})</span>
              </template>

              <div class="panel-toolbar">
                <div class="panel-actions">
                  <el-button size="small" type="primary" @click="addConfig">+ 增加策略</el-button>
                  <el-button size="small" type="success" @click="insertConfig" :disabled="selectedIds.length !== 1"
                    >插入</el-button
                  >
                  <el-button
                    size="small"
                    type="danger"
                    @click="deleteSelected('config')"
                    :disabled="selectedIds.length === 0"
                    >删除选中</el-button
                  >
                </div>
              </div>

              <el-table
                ref="configTableRef"
                v-if="configs.length > 0"
                :data="configs"
                border
                stripe
                height="100%"
                style="width: 100%; flex: 1; min-height: 0"
                @selection-change="(val) => (selectedIds = val.map((i) => i.id))"
                row-key="id"
              >
                <el-table-column type="selection" width="40" />
                <el-table-column label="#" width="120" align="center">
                  <template #default="{ $index }">
                    <span class="strategy-index">#{{ $index + 1 }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="启用" width="60" align="center">
                  <template #default="{ row }">
                    <el-switch v-model="row.used" size="small" :active-value="1" :inactive-value="0" />
                  </template>
                </el-table-column>
                <el-table-column label="触发条件" min-width="280">
                  <template #default="{ row }">
                    <div @click="openConfigConditionEditor(row)" class="cell-display cell-clickable">
                      <span v-if="row.conditionLogic" v-html="renderConfigCondition(row.conditionLogic)" />
                      <span v-else class="placeholder">点击编辑...</span>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column label="执行指令" min-width="350">
                  <template #default="{ row }">
                    <div @click="openConfigInstructionEditor(row)" class="cell-display cell-clickable">
                      <template v-if="row.instructionSequence?.length">
                        <span v-for="(item, ii) in row.instructionSequence" :key="ii" class="ins-seq-item">
                          <el-tooltip
                            :content="getInstructionTooltip(instructions[item.index])"
                            placement="top"
                            :disabled="!instructions[item.index]"
                          >
                            <span class="ins-seq-tag">J{{ item.index }}</span>
                          </el-tooltip>
                          <span v-if="ii < row.instructionSequence.length - 1" class="ins-seq-arrow">→</span>
                        </span>
                      </template>
                      <span v-else class="placeholder">点击编辑...</span>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="60" align="center">
                  <template #default="{ $index }">
                    <el-button size="small" type="danger" link @click="removeConfig($index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <el-empty v-else description="暂无策略，点击上方按钮添加" />
            </el-tab-pane>
          </el-tabs>
        </div>

        <el-empty v-else description="请先在顶部选择转发装置" />
      </el-tab-pane>
    </el-tabs>

    <!-- ==================== 表达式编辑弹框 ==================== -->
    <el-dialog
      v-model="exprDialog.visible"
      :title="exprDialog.title"
      width="85%"
      :close-on-click-modal="false"
      draggable
    >
      <div class="expr-editor-pro">
        <div class="expr-toolbar">
          <div class="expr-toolbar-left">
            <el-button-group size="small">
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' + '))">+</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' - '))">−</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' * '))">×</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' / '))">÷</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' % '))">%</el-button>
            </el-button-group>
            <el-button-group size="small" style="margin-left: 4px">
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' > '))">&gt;</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' < '))">&lt;</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' >= '))">≥</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' <= '))">≤</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' == '))">=</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' != '))">≠</el-button>
            </el-button-group>
            <el-button-group size="small" style="margin-left: 4px">
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' && '))">AND</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(' || '))">OR</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor('!'))">NOT</el-button>
            </el-button-group>
            <el-button-group size="small" style="margin-left: 4px">
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor('('))">(</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(')'))">)</el-button>
              <el-button @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor(','))">,</el-button>
            </el-button-group>
          </div>
          <div class="expr-toolbar-right">
            <el-button
              size="small"
              @mousedown.prevent="
                onToolBtnMouseDown(() => {
                  exprDialog.content = ''
                  exprDialog._lastError = ''
                })
              "
              >清空</el-button
            >
          </div>
        </div>

        <div class="expr-func-toolbar">
          <span class="func-label">函数:</span>
          <el-tooltip v-for="fn in availableFunctions" :key="fn.name" :content="fn.desc" placement="top">
            <el-button
              size="small"
              @mousedown.prevent="
                onToolBtnMouseDown(() => {
                  if (fn.name === 'RANDOM') insertExprAtCursor(' RANDOM()')
                  else insertExprAtCursor(' ' + fn.name + '()')
                })
              "
              >{{ fn.display }}</el-button
            >
          </el-tooltip>
        </div>

        <div class="expr-editor-body">
          <div class="expr-input-area">
            <el-input
              ref="exprInputRef"
              v-model="exprDialog.content"
              type="textarea"
              :rows="6"
              class="expr-textarea"
              placeholder="在此输入表达式..."
              @keydown="handleExprKeydown"
            />
            <div class="expr-preview-panel">
              <div class="preview-title">📊 实时预览</div>
              <div class="preview-content" v-html="renderExpression(exprDialog.content)" />
            </div>
          </div>

          <div class="expr-side-panels">
            <div class="expr-variable-panel">
              <span>📦 变量</span>
              <!-- <div class="side-panel-header">📦 变量</div> -->
              <div class="side-panel-list">
                <div
                  v-for="v in validVariables"
                  :key="v.id"
                  class="side-panel-item"
                  @mousedown.prevent="onToolBtnMouseDown(() => insertExprAtCursor('$' + v.name))"
                >
                  <span class="sp-var-name">${{ v.name }}</span>
                  <span class="sp-desc">{{ v.description || v.expression?.substring(0, 20) || "(空)" }}</span>
                </div>
                <el-empty v-if="validVariables.length === 0" description="暂无有效变量" :image-size="30" />
              </div>
            </div>

            <div class="expr-point-panel">
              <span>📍 转发点位</span>
              <el-radio-group v-model="exprDialog.pointTab" size="small" class="point-tabs">
                <el-radio-button value="yc">遥测</el-radio-button>
                <el-radio-button value="yx">遥信</el-radio-button>
                <el-radio-button value="ym">电度</el-radio-button>
              </el-radio-group>
              <el-input
                v-model="exprDialog.pointSearch"
                size="small"
                placeholder="搜索..."
                clearable
                class="point-search"
              />
              <div class="side-panel-list">
                <div
                  v-for="pt in filteredExprPoints"
                  :key="`${exprDialog.pointTab}_${pt.No}`"
                  class="side-panel-item"
                  @mousedown.prevent="
                    onToolBtnMouseDown(() => insertExprAtCursor('[' + exprDialog.pointTab + ':' + pt.No + ']'))
                  "
                >
                  <span class="sp-type">{{ exprDialog.pointTab }}</span>
                  <span class="sp-no">{{ pt.No }}</span>
                  <span class="sp-name">{{ pt.Name }}</span>
                </div>
                <el-empty v-if="filteredExprPoints.length === 0" description="无匹配" :image-size="30" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <span class="expr-footer-hint" v-if="exprDialog._lastError">⚠ {{ exprDialog._lastError }}</span>
        <el-button @click="exprDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveExpression">保存表达式</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 配置条件编辑弹框 ==================== -->
    <el-dialog v-model="configCondDialog.visible" title="编辑触发条件逻辑" width="60%" draggable>
      <div class="config-cond-pro">
        <div class="cond-logic-area">
          <div class="cond-logic-label">条件逻辑组合表达式</div>
          <div class="cond-logic-toolbar">
            <el-button-group size="small">
              <el-button @click="insertCondOp('&&')">AND</el-button>
              <el-button @click="insertCondOp('||')">OR</el-button>
              <el-button @click="insertCondOp('!')">NOT</el-button>
              <el-button @click="insertCondOp('(')">(</el-button>
              <el-button @click="insertCondOp(')')">)</el-button>
            </el-button-group>
          </div>
          <el-input
            v-model="configCondDialog.logic"
            type="textarea"
            :rows="3"
            placeholder="例: C0 && (C1 || C2)"
            class="cond-logic-input"
          />
          <div
            class="cond-logic-preview"
            v-if="configCondDialog.logic"
            v-html="renderConfigCondition(configCondDialog.logic)"
          />
        </div>

        <div class="cond-ref-panel">
          <div class="cond-ref-title">可用条件（点击插入）</div>
          <div v-for="(cond, i) in conditions" :key="i" class="cond-card" @click="insertCondRef(i)">
            <div class="cond-card-header">
              <el-tag size="small" type="info">C{{ i }}</el-tag>
              <span class="cond-card-type">{{ cond.isbool ? "布尔" : "数值" }}</span>
            </div>
            <el-tooltip :content="cond.content || '(空表达式)'" placement="top" :disabled="!cond.content">
              <div class="cond-card-body">{{ cond.content || "(空表达式)" }}</div>
            </el-tooltip>
          </div>
          <el-empty v-if="conditions.length === 0" description="暂无可用条件" :image-size="40" />
        </div>
      </div>
      <template #footer>
        <el-button @click="configCondDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveConfigCondition">保存</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 配置指令编辑弹框 ==================== -->
    <el-dialog v-model="configInsDialog.visible" title="编辑执行指令序列" width="70%" draggable>
      <div class="config-ins-pro">
        <div class="ins-source">
          <div class="ins-source-title">📋 可用指令</div>
          <el-input
            v-model="configInsDialog.search"
            size="small"
            placeholder="搜索指令..."
            clearable
            class="ins-search"
          />
          <div class="ins-source-list">
            <div v-for="(ins, i) in filteredInstructions" :key="i" class="ins-source-item" @click="addInsToSequence(i)">
              <el-tag size="small" type="warning">J{{ i }}</el-tag>
              <span class="insi-desc">{{ getInstructionTooltip(ins) }}</span>
              <el-icon class="insi-add"><CirclePlus /></el-icon>
            </div>
            <el-empty v-if="filteredInstructions.length === 0" description="无匹配指令" :image-size="40" />
          </div>
        </div>

        <div class="ins-arrow">
          <el-icon size="24"><DArrowRight /></el-icon>
        </div>

        <div class="ins-target">
          <div class="ins-target-title">📋 执行序列 ({{ configInsDialog.sequence.length }})</div>
          <div class="ins-target-list" v-if="configInsDialog.sequence.length > 0">
            <div v-for="(item, index) in configInsDialog.sequence" :key="item.id" class="ins-target-item">
              <span class="seq-index">{{ index + 1 }}</span>
              <el-tag size="small" type="warning">J{{ item.index }}</el-tag>
              <span class="seqi-desc">{{ getInstructionTooltip(instructions[item.index]) }}</span>
              <div class="seqi-intervals">
                <el-input
                  v-model="item.interval_before"
                  size="small"
                  type="number"
                  min="0"
                  placeholder="前间隔ms"
                  style="width: 90px"
                  @change="item.interval_before = Number(item.interval_before) || 0"
                />
              </div>
              <div class="seqi-actions">
                <el-button size="small" link @click="moveInsUp(index)" :disabled="index === 0">↑</el-button>
                <el-button
                  size="small"
                  link
                  @click="moveInsDown(index)"
                  :disabled="index === configInsDialog.sequence.length - 1"
                  >↓</el-button
                >
                <el-button size="small" type="danger" link @click="removeInsFromSequence(index)">×</el-button>
              </div>
            </div>
          </div>
          <el-empty v-else description="从左侧点击添加指令" :image-size="60" />
        </div>
      </div>
      <template #footer>
        <el-button @click="configInsDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveConfigInstruction">保存</el-button>
      </template>
    </el-dialog>

    <!-- 导出JSON对话框 -->
    <el-dialog v-model="showExportDialog" title="导出配置JSON" width="800px" draggable>
      <div class="export-actions">
        <el-button @click="copyJson">📋 复制</el-button>
        <el-button type="primary" @click="downloadJson">💾 下载</el-button>
      </div>
      <pre class="json-preview">{{ jsonOutput }}</pre>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick, onUnmounted } from "vue"

defineOptions({
  name: "logic"
})
import { ElMessage, ElMessageBox } from "element-plus"
import { Download, Upload, CirclePlus, DArrowRight } from "@element-plus/icons-vue"
import { getAllDeviceFromDB, getForwardConfigApi, getAllPointsByTableIdApi } from "@/api/pskxDB"

const availableFunctions = [
  { name: "ABS", display: "ABS(x)", desc: "绝对值 | ABS(-5) → 5", minArgs: 1, maxArgs: 1 },
  { name: "SQRT", display: "SQRT(x)", desc: "平方根 | SQRT(16) → 4", minArgs: 1, maxArgs: 1 },
  { name: "POW", display: "POW(x,y)", desc: "幂运算 | POW(2,3) → 8", minArgs: 2, maxArgs: 2 },
  { name: "ROUND", display: "ROUND(x)", desc: "四舍五入 | ROUND(3.6) → 4", minArgs: 1, maxArgs: 1 },
  { name: "FLOOR", display: "FLOOR(x)", desc: "向下取整 | FLOOR(3.9) → 3", minArgs: 1, maxArgs: 1 },
  { name: "CEIL", display: "CEIL(x)", desc: "向上取整 | CEIL(3.1) → 4", minArgs: 1, maxArgs: 1 },
  { name: "MIN", display: "MIN(a,b,...)", desc: "取最小值 | MIN(3,1,5) → 1", minArgs: 2, maxArgs: 999 },
  { name: "MAX", display: "MAX(a,b,...)", desc: "取最大值 | MAX(3,1,5) → 5", minArgs: 2, maxArgs: 999 },
  { name: "IF", display: "IF(c,a,b)", desc: "条件 | IF(x>0, 1, 0)", minArgs: 3, maxArgs: 3 },
  { name: "RANDOM", display: "RANDOM()", desc: "随机数[0,1) | RANDOM() → 0.583", minArgs: 0, maxArgs: 0 },
  { name: "SUM", display: "SUM()", desc: "求和 | SUM(0,5,9) → yc5-9求和,参数1 → 0yc,1yx,2dd", minArgs: 3, maxArgs: 3 }
]

const ruleSetName = ref("规则配置")
const ruleSetVersion = ref("1.0")
const selectedDeviceId = ref(null)
const activeMainTab = ref("logicEditor")
const activeLogicTab = ref("variables")
const showExportDialog = ref(false)
const loadingDevices = ref(false)
const selectedIds = ref([])
const exprInputRef = ref(null)
const editInputRef = ref(null)

// 表格引用
const variableTableRef = ref(null)
const conditionTableRef = ref(null)
const instructionTableRef = ref(null)
const configTableRef = ref(null)

// 单元格编辑状态
const editingCell = ref("")

const forwardDevices = ref([])
const allDevices = ref([])
const forwardPoints = reactive({ yc: [], yx: [], ym: [], yt: [], yk: [] })
const pointNameCache = reactive(new Map())
const pointCount = computed(
  () =>
    forwardPoints.yc.length +
    forwardPoints.yx.length +
    forwardPoints.ym.length +
    forwardPoints.yt.length +
    forwardPoints.yk.length
)

const variables = reactive([])
const conditions = reactive([])
const instructions = reactive([])
const configs = reactive([])
const validVariables = computed(() => variables.filter((v) => v.name && !v._nameError))

const exprDialog = reactive({
  visible: false,
  title: "",
  content: "",
  targetRow: null,
  pointTab: "yc",
  pointSearch: "",
  _lastError: ""
})
const configCondDialog = reactive({ visible: false, logic: "", targetConfig: null })
const configInsDialog = reactive({ visible: false, sequence: [], targetConfig: null, search: "" })

const filteredExprPoints = computed(() => {
  const tabMap = { yc: "yc", yx: "yx", ym: "ym" }
  const key = tabMap[exprDialog.pointTab] || "yc"
  const points = forwardPoints[key] || []
  if (!exprDialog.pointSearch) return points.slice(0, 60)
  const s = exprDialog.pointSearch.toLowerCase()
  return points.filter((p) => String(p.No).includes(s) || p.Name.toLowerCase().includes(s)).slice(0, 60)
})

const filteredInstructions = computed(() => {
  if (!configInsDialog.search) return instructions
  const s = configInsDialog.search.toLowerCase()
  return instructions.filter((ins, i) => String(i).includes(s) || getInstructionSummary(ins).toLowerCase().includes(s))
})

const cleanItem = (item) => {
  const cleaned = {}
  for (const key of Object.keys(item)) {
    if (!key.startsWith("_")) cleaned[key] = item[key]
  }
  return cleaned
}

const jsonOutput = computed(() =>
  JSON.stringify(
    {
      ruleSet: ruleSetName.value,
      version: ruleSetVersion.value,
      deviceId: selectedDeviceId.value,
      exportedAt: new Date().toISOString(),
      variables: variables.map(cleanItem),
      conditions: conditions.map(cleanItem),
      instructions: instructions.map(cleanItem),
      configs: configs.map(cleanItem)
    },
    null,
    2
  )
)

const VAR_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9]*$/
const getDefinedVarNames = () => validVariables.value.map((v) => v.name)

const validateExpressionStrict = (expr, allowEmpty = false) => {
  if (!expr || expr.trim() === "") return allowEmpty ? "" : "表达式不能为空"
  const trimmed = expr.trim()
  if (/[\u4e00-\u9fa5]/.test(trimmed)) return "表达式包含中文字符"
  let depth = 0
  for (const ch of trimmed) {
    if (ch === "(") depth++
    if (ch === ")") depth--
    if (depth < 0) return "括号不匹配: 多余的 )"
  }
  if (depth !== 0) return `括号不匹配: 缺少 ${depth} 个 )`
  if ((trimmed.match(/'/g) || []).length % 2 !== 0) return "单引号不匹配"
  if ((trimmed.match(/"/g) || []).length % 2 !== 0) return "双引号不匹配"
  const varRefs = trimmed.match(/\$([a-zA-Z][a-zA-Z0-9]*)/g) || []
  const definedVars = getDefinedVarNames()
  for (const ref of varRefs) {
    const name = ref.substring(1)
    if (!definedVars.includes(name)) return `未定义的变量: $${name}`
  }
  const funcPattern = /([A-Za-z]+)\(([^)]*)\)/g
  let match
  while ((match = funcPattern.exec(trimmed)) !== null) {
    const funcName = match[1]
    const argsStr = match[2].trim()
    const fnDef = availableFunctions.find((f) => f.name === funcName || f.name.toLowerCase() === funcName.toLowerCase())
    if (fnDef) {
      const args = argsStr ? argsStr.split(",").filter((a) => a.trim()) : []
      const argCount = argsStr === "" ? 0 : args.length
      if (argCount < fnDef.minArgs) return `函数 ${fnDef.name}() 至少需要 ${fnDef.minArgs} 个参数`
      if (argCount > fnDef.maxArgs && fnDef.maxArgs < 999) return `函数 ${fnDef.name}() 最多 ${fnDef.maxArgs} 个参数`
    }
  }
  if (/\(,/.test(trimmed) || /,\s*\)/.test(trimmed) || /,{2,}/.test(trimmed)) return "逗号使用不正确"
  if (/[+\-*/%]{2,}/.test(trimmed.replace(/\s+/g, ""))) return "存在连续运算符"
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

const validateAll = () => {
  const errors = []
  variables.forEach((v, i) => {
    if (!v.name || !VAR_NAME_REGEX.test(v.name)) errors.push(`变量 #${i + 1}: 变量名不合法`)
    if (!v.expression || v.expression.trim() === "") errors.push(`变量 $${v.name || i + 1}: 表达式不能为空`)
    const err = validateExpressionStrict(v.expression, false)
    if (err) errors.push(`变量 $${v.name || i + 1}: ${err}`)
  })
  conditions.forEach((c, i) => {
    const err = validateExpressionStrict(c.content, false)
    if (err) errors.push(`条件 C${i}: ${err}`)
  })
  instructions.forEach((ins, i) => {
    if (ins.point_type !== 5) {
      const err = validateExpressionStrict(ins.content, false)
      if (err) errors.push(`指令 J${i}: ${err}`)
    }
  })
  return errors
}

const validateVariableName = (row, index) => {
  row._nameError = ""
  const name = row.name?.trim()
  if (!name) {
    row._nameError = "变量名不能为空"
    return false
  }
  if (!VAR_NAME_REGEX.test(name)) {
    row._nameError = "字母开头，只能包含字母和数字"
    return false
  }
  const duplicate = variables.find((v, i) => i !== index && v.name === name)
  if (duplicate) {
    row._nameError = `变量名 "${name}" 已存在`
    return false
  }
  return true
}

const validateVariableExpression = (row) => {
  row._exprError = ""
  const err = validateExpressionStrict(row.expression, false)
  if (err) {
    row._exprError = err
    return false
  }
  return true
}

// ==================== 单元格编辑 ====================
const startEdit = (cellKey, type) => {
  editingCell.value = cellKey
  nextTick(() => {
    const el = editInputRef.value
    if (el) {
      if (type === "input") {
        const input = el.$el?.querySelector("input") || el.input || el.$el?.querySelector("textarea")
        if (input) {
          input.focus()
          input.select()
        }
      } else if (type === "select") {
        const select = el.$el?.querySelector("input") || el.input
        if (select) {
          select.focus()
          nextTick(() => {
            const toggleBtn = el.$el?.querySelector(".el-select__caret")
            if (toggleBtn) toggleBtn.click()
          })
        }
      }
    }
  })
}

const endEdit = () => {
  editingCell.value = ""
}

const onVarNameBlur = (row, index) => {
  endEdit()
  validateVariableName(row, index)
}

const handleGlobalClick = (e) => {
  if (!editingCell.value) return
  const editingEl = document.querySelector(`[data-edit-cell="${editingCell.value}"]`)
  if (editingEl && !editingEl.contains(e.target)) {
    endEdit()
  }
}

onMounted(() => {
  document.addEventListener("click", handleGlobalClick, true)

  loadingDevices.value = true
  getAllDeviceFromDB()
    .then((res) => {
      if (res.code === 0 && res.data) {
        allDevices.value = res.data
        forwardDevices.value = res.data.filter((d) => d.招收方式 === 2)
      }
    })
    .catch(() => {
      ElMessage.error("获取装置列表失败")
    })
    .finally(() => {
      loadingDevices.value = false
    })
})

onUnmounted(() => {
  document.removeEventListener("click", handleGlobalClick, true)
})

const onDeviceChange = async (deviceId) => {
  if (!deviceId) return
  try {
    const [zcRes, zxRes, zdRes, zkRes] = await Promise.all([
      getForwardConfigApi("zfyc", deviceId),
      getForwardConfigApi("zfyx", deviceId),
      getForwardConfigApi("zfdd", deviceId),
      getForwardConfigApi("zfyk", deviceId)
    ])
    const srcIds = new Set()
    const collect = (arr) => {
      if (arr)
        arr.forEach((i) => {
          if (i.来源装置号) srcIds.add(i.来源装置号)
        })
    }
    collect(zcRes.data)
    collect(zxRes.data)
    collect(zdRes.data)
    collect(zkRes.data)
    pointNameCache.clear()
    for (const srcId of srcIds) {
      const dev = allDevices.value.find((d) => d.装置序号 === srcId)
      if (!dev || dev.点表号 == null || dev.点表号 < 0) continue
      try {
        const r = await getAllPointsByTableIdApi(dev.点表号)
        if (r.code === 0) {
          ;(r.ycList || []).forEach((pt) => {
            pointNameCache.set(`${srcId}_yc_${pt.遥测点}`, pt.遥测名称 || `遥测${pt.遥测点}`)
          })
          ;(r.yxList || []).forEach((pt) => {
            pointNameCache.set(`${srcId}_yx_${pt.遥信点}`, pt.遥信名称 || `遥信${pt.遥信点}`)
          })
          ;(r.ydList || []).forEach((pt) => {
            pointNameCache.set(`${srcId}_dd_${pt.遥调点}`, pt.遥调名称 || `遥调${pt.遥调点}`)
          })
          ;(r.ykList || []).forEach((pt) => {
            pointNameCache.set(`${srcId}_yk_${pt.遥控点}`, pt.遥控名称 || `遥控${pt.遥控点}`)
          })
        }
      } catch (e) {
        console.warn("加载点表失败:", srcId, e)
      }
    }
    const getName = (srcId, type, srcPtNo, fallback) => pointNameCache.get(`${srcId}_${type}_${srcPtNo}`) || fallback
    forwardPoints.yc = (zcRes.data || []).map((i) => ({
      No: i.转发遥测号,
      Name: getName(i.来源装置号, "yc", i.来源遥测号, `遥测${i.转发遥测号}`)
    }))
    forwardPoints.yx = (zxRes.data || []).map((i) => ({
      No: i.转发遥信号,
      Name: getName(i.来源装置号, "yx", i.来源遥信号, `遥信${i.转发遥信号}`)
    }))
    forwardPoints.ym = []
    forwardPoints.yt = (zdRes.data || []).map((i) => ({
      No: i.转发遥调号,
      Name: getName(i.来源装置号, "yt", i.来源遥调号, `遥调${i.转发遥调号}`)
    }))
    forwardPoints.yk = (zkRes.data || []).map((i) => ({
      No: i.转发遥控号,
      Name: getName(i.来源装置号, "yk", i.来源遥控号, `遥控${i.转发遥控号}`)
    }))
    ElMessage.success(`加载完成: ${pointCount.value}个点位`)
  } catch (e) {
    ElMessage.error("加载失败: " + e.message)
  }
}

// 获取点位信息
const getPointInfo = (pointType, pointNo) => {
  if (pointNo == null || pointNo === "") return `#${pointNo || "?"}`
  const typeMap = { 0: "yc", 1: "yx", 2: "ym", 3: "yk", 4: "yt" }
  const typeKey = typeMap[pointType]
  if (!typeKey) return `#${pointNo}`
  const pts = forwardPoints[typeKey] || []
  const pt = pts.find((p) => p.No == pointNo)
  if (pt) {
    return `[${typeKey}:${pointNo}] ${pt.Name}`
  }
  return `[${typeKey}:${pointNo}]`
}

const getInstructionSummary = (ins) => {
  if (!ins) return "(空)"
  const typeMap = {
    0: "写遥测",
    1: "写遥信",
    2: "写电度",
    3: "遥控",
    4: "遥调",
    5: "日志",
    6: "浮点遥测1",
    7: "浮点遥测2",
    8: "浮点遥测3",
    9: "浮点遥测4"
  }
  const typeName = typeMap[ins.point_type] || "操作"
  if (ins.point_type === 5) return `📝 日志: ${ins.content?.substring(0, 25) || "?"}`
  const pointInfo = getPointInfo(ins.point_type, ins.pointNo)
  const expr = ins.content?.substring(0, 60) || "?"
  return `${typeName} ${pointInfo} = ${expr}`
}

const getInstructionTooltip = (ins) => {
  if (!ins) return "空指令"
  const typeMap = {
    0: "写遥测",
    1: "写遥信",
    2: "写电度",
    3: "遥控",
    4: "遥调",
    5: "日志",
    6: "浮点遥测1",
    7: "浮点遥测2",
    8: "浮点遥测3",
    9: "浮点遥测4"
  }
  const typeName = typeMap[ins.point_type] || "操作"
  if (ins.point_type === 5) return `📝 日志: ${ins.content || "?"}`
  const pointInfo = "(" + ins.pointNo + ")"
  return `${typeName} ${pointInfo} = ${ins.content || "?"}`
}

const renderExpression = (content) => {
  if (!content) return ""
  let html = content
  html = html.replace(/\$([a-zA-Z][a-zA-Z0-9]*)/g, (match, varName) => `<span class="hl-var">$${varName}</span>`)
  html = html.replace(/\[(yc|yx|ym|yt|yk):(\d+)\]/g, (match, type, no) => {
    const pts = forwardPoints[type] || []
    const pt = pts.find((p) => p.No == no)
    return `<span class="hl-point">${pt ? pt.Name : match}</span>`
  })
  html = html.replace(/\b([A-Z]+)\(/g, '<span class="hl-func">$1</span>(')
  html = html.replace(/J(\d+)/g, '<span class="hl-ins">J$1</span>')
  html = html.replace(/C(\d+)/g, '<span class="hl-cond">C$1</span>')
  return html
}

const renderConfigCondition = (logic) => {
  if (!logic) return ""
  return logic.replace(/C(\d+)/g, (match, i) => {
    const cond = conditions[parseInt(i)]
    const desc = cond?.content?.substring(0, 100) || "(空)"
    return `<span class="hl-cond" title="${desc}">C${i}</span>`
  })
}

// ==================== 光标插入 ====================
const savedCursorPos = ref(-1)
const getTextareaEl = () => exprInputRef.value?.$el?.querySelector("textarea") || exprInputRef.value?.textarea || null

const onToolBtnMouseDown = (insertFn) => {
  const el = getTextareaEl()
  savedCursorPos.value = el && document.activeElement === el ? el.selectionStart : -1
  nextTick(() => insertFn())
}

const insertExprAtCursor = (text) => {
  const el = getTextareaEl()
  const pos = savedCursorPos.value
  if (el && pos >= 0 && pos <= exprDialog.content.length) {
    exprDialog.content = exprDialog.content.substring(0, pos) + text + exprDialog.content.substring(pos)
    const newPos = pos + text.length
    nextTick(() => {
      el.focus()
      el.setSelectionRange(newPos, newPos)
    })
  } else {
    exprDialog.content += text
    nextTick(() => {
      const e = getTextareaEl()
      if (e) e.focus()
    })
  }
  savedCursorPos.value = -1
}

const handleExprKeydown = (e) => {
  if (e.key === "Tab") {
    e.preventDefault()
    const el = getTextareaEl()
    if (el) {
      const start = el.selectionStart
      exprDialog.content = exprDialog.content.substring(0, start) + "  " + exprDialog.content.substring(el.selectionEnd)
      nextTick(() => {
        el.focus()
        el.setSelectionRange(start + 2, start + 2)
      })
    }
  }
}

// ==================== 滚动到底部 ====================
const scrollToBottom = (tableRef) => {
  nextTick(() => {
    if (tableRef.value) {
      const tableEl = tableRef.value.$el || tableRef.value
      const scrollContainer =
        tableEl.querySelector?.(".el-table__body-wrapper") || tableEl.querySelector?.(".el-scrollbar__wrap") || tableEl
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  })
}

// ==================== 变量操作 ====================
const addVariable = () => {
  if (variables.length > 0) {
    const lastVar = variables[variables.length - 1]
    const newVar = JSON.parse(JSON.stringify(lastVar))
    newVar.id = Date.now()
    variables.push(newVar)
  } else {
    variables.push({ id: Date.now(), name: "", expression: "", description: "", _nameError: "", _exprError: "" })
  }
  scrollToBottom(variableTableRef)
}

const insertVariable = () => {
  if (selectedIds.value.length !== 1) {
    ElMessage.warning("请选中一行以确定插入位置")
    return
  }
  const targetId = selectedIds.value[0]
  const index = variables.findIndex((v) => v.id === targetId)
  if (index === -1) return
  const newVar = { id: Date.now(), name: "", expression: "", description: "", _nameError: "", _exprError: "" }
  variables.splice(index, 0, newVar)
  selectedIds.value = []
  scrollToBottom(variableTableRef)
}

const removeVariable = (i) => variables.splice(i, 1)

const openVariableEditor = (row) => {
  exprDialog.visible = true
  exprDialog.title = `编辑变量 $${row.name || ""} 的表达式`
  exprDialog.targetRow = row
  exprDialog.content = row.expression || ""
  exprDialog.pointTab = "yc"
  exprDialog.pointSearch = ""
  exprDialog._lastError = ""
  nextTick(() => getTextareaEl()?.focus())
}

// ==================== 条件操作 ====================
const addCondition = () => {
  if (conditions.length > 0) {
    const lastCon = conditions[conditions.length - 1]
    const newCon = JSON.parse(JSON.stringify(lastCon))
    newCon.id = Date.now()
    conditions.push(newCon)
  } else {
    conditions.push({ id: Date.now(), content: "", isbool: 0, duration: 1, iskeep: 0, _exprError: "" })
  }
  scrollToBottom(conditionTableRef)
}

const insertCondition = () => {
  if (selectedIds.value.length !== 1) {
    ElMessage.warning("请选中一行以确定插入位置")
    return
  }
  const targetId = selectedIds.value[0]
  const index = conditions.findIndex((c) => c.id === targetId)
  if (index === -1) return
  const newCon = { id: Date.now(), content: "", isbool: 0, duration: 1, iskeep: 0, _exprError: "" }
  conditions.splice(index, 0, newCon)
  selectedIds.value = []
  scrollToBottom(conditionTableRef)
}

const removeCondition = (i) => conditions.splice(i, 1)

// ==================== 指令操作 ====================
const addInstruction = () => {
  if (instructions.length > 0) {
    const lastIns = instructions[instructions.length - 1]
    const newIns = JSON.parse(JSON.stringify(lastIns))
    newIns.id = Date.now()
    instructions.push(newIns)
  } else {
    instructions.push({
      id: Date.now(),
      point_type: 0,
      pointNo: "0",
      content: "",
      _exprError: ""
    })
  }
  scrollToBottom(instructionTableRef)
}

const insertInstruction = () => {
  if (selectedIds.value.length !== 1) {
    ElMessage.warning("请选中一行以确定插入位置")
    return
  }
  const targetId = selectedIds.value[0]
  const index = instructions.findIndex((i) => i.id === targetId)
  if (index === -1) return
  const newIns = {
    id: Date.now(),
    point_type: 0,
    pointNo: "0",
    content: "",
    _exprError: ""
  }
  instructions.splice(index, 0, newIns)
  selectedIds.value = []
  scrollToBottom(instructionTableRef)
}

const removeInstruction = (i) => instructions.splice(i, 1)

// ==================== 策略操作 ====================
const addConfig = () => {
  if (configs.length > 0) {
    const lastCfg = configs[configs.length - 1]
    const newCfg = JSON.parse(JSON.stringify(lastCfg))
    newCfg.id = Date.now()
    configs.push(newCfg)
  } else {
    configs.push({ id: Date.now(), used: 1, conditionLogic: "", instructionSequence: [] })
  }
  scrollToBottom(configTableRef)
}

const insertConfig = () => {
  if (selectedIds.value.length !== 1) {
    ElMessage.warning("请选中一行以确定插入位置")
    return
  }
  const targetId = selectedIds.value[0]
  const index = configs.findIndex((c) => c.id === targetId)
  if (index === -1) return
  const newCfg = { id: Date.now(), used: 1, conditionLogic: "", instructionSequence: [] }
  configs.splice(index, 0, newCfg)
  selectedIds.value = []
  scrollToBottom(configTableRef)
}

const removeConfig = (i) => configs.splice(i, 1)

const deleteSelected = (type) => {
  const ids = selectedIds.value
  if (type === "variable") variables.splice(0, variables.length, ...variables.filter((v) => !ids.includes(v.id)))
  else if (type === "condition")
    conditions.splice(0, conditions.length, ...conditions.filter((c) => !ids.includes(c.id)))
  else if (type === "instruction")
    instructions.splice(0, instructions.length, ...instructions.filter((i) => !ids.includes(i.id)))
  else configs.splice(0, configs.length, ...configs.filter((c) => !ids.includes(c.id)))
  selectedIds.value = []
}

// ==================== 表达式编辑 ====================
const openExpressionEditor = (row, type, index) => {
  exprDialog.visible = true
  exprDialog.title = type === "condition" ? `编辑条件 C${index} 表达式` : `编辑指令 J${index} 表达式`
  exprDialog.targetRow = row
  exprDialog.content = row.content || ""
  exprDialog.pointTab = "yc"
  exprDialog.pointSearch = ""
  exprDialog._lastError = ""
  nextTick(() => getTextareaEl()?.focus())
}

const saveExpression = () => {
  const err = validateExpressionStrict(exprDialog.content, false)
  if (err) {
    exprDialog._lastError = err
    return
  }
  if (exprDialog.targetRow) {
    if (Object.prototype.hasOwnProperty.call(exprDialog.targetRow, "expression")) {
      exprDialog.targetRow.expression = exprDialog.content
      validateVariableExpression(exprDialog.targetRow)
    } else exprDialog.targetRow.content = exprDialog.content
  }
  exprDialog.visible = false
}

// ==================== 配置弹框 ====================
const openConfigConditionEditor = (cfg) => {
  configCondDialog.visible = true
  configCondDialog.targetConfig = cfg
  configCondDialog.logic = cfg.conditionLogic || ""
}
const insertCondOp = (op) => {
  configCondDialog.logic += ` ${op} `
}
const insertCondRef = (i) => {
  configCondDialog.logic += ` C${i}`
}
const saveConfigCondition = () => {
  if (configCondDialog.targetConfig) configCondDialog.targetConfig.conditionLogic = configCondDialog.logic
  configCondDialog.visible = false
}

const openConfigInstructionEditor = (cfg) => {
  configInsDialog.visible = true
  configInsDialog.targetConfig = cfg
  configInsDialog.sequence = JSON.parse(JSON.stringify(cfg.instructionSequence || []))
  configInsDialog.search = ""
}
const addInsToSequence = (i) => {
  configInsDialog.sequence.push({ id: Date.now() + Math.random(), index: i, interval_before: 0, interval_after: 0 })
}
const removeInsFromSequence = (i) => configInsDialog.sequence.splice(i, 1)
const moveInsUp = (i) => {
  if (i > 0)
    [configInsDialog.sequence[i], configInsDialog.sequence[i - 1]] = [
      configInsDialog.sequence[i - 1],
      configInsDialog.sequence[i]
    ]
}
const moveInsDown = (i) => {
  if (i < configInsDialog.sequence.length - 1)
    [configInsDialog.sequence[i], configInsDialog.sequence[i + 1]] = [
      configInsDialog.sequence[i + 1],
      configInsDialog.sequence[i]
    ]
}
const saveConfigInstruction = () => {
  if (configInsDialog.targetConfig)
    configInsDialog.targetConfig.instructionSequence = JSON.parse(JSON.stringify(configInsDialog.sequence))
  configInsDialog.visible = false
}

// ==================== 导出 ====================
const handleExport = () => {
  const errors = validateAll()
  if (errors.length > 0) {
    ElMessageBox.alert(errors.map((e, i) => `${i + 1}. ${e}`).join("\n"), "校验未通过", {
      confirmButtonText: "知道了",
      type: "warning"
    })
    return
  }
  showExportDialog.value = true
}
const copyJson = () => {
  navigator.clipboard.writeText(jsonOutput.value)
  ElMessage.success("已复制")
}
const downloadJson = () => {
  const blob = new Blob([jsonOutput.value], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${ruleSetName.value}_v${ruleSetVersion.value}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
const importJSON = (file) => {
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const d = JSON.parse(e.target.result)
      if (d.ruleSet) ruleSetName.value = d.ruleSet
      if (d.version) ruleSetVersion.value = d.version
      if (d.deviceId) {
        selectedDeviceId.value = d.deviceId
        onDeviceChange(d.deviceId)
      }
      if (d.variables) {
        variables.length = 0
        d.variables.forEach((v) => variables.push({ ...v, _nameError: "", _exprError: "" }))
      }
      if (d.conditions) {
        conditions.length = 0
        d.conditions.forEach((c) => conditions.push({ ...c, _exprError: "" }))
      }
      if (d.instructions) {
        instructions.length = 0
        d.instructions.forEach((i) => instructions.push({ ...i, _exprError: "" }))
      }
      if (d.configs) {
        configs.length = 0
        configs.push(...d.configs)
      }
      ElMessage.success("导入成功")
    } catch {
      ElMessage.error("JSON解析失败")
    }
  }
  reader.readAsText(file)
  return false
}
</script>

<style scoped>
.rule-configurator-v3 {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 13px;
}

.config-header {
  display: flex;
  flex-wrap: wrap;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  gap: 10px;
}

.main-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.main-tabs :deep(> .el-tabs__content) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 10px;
}

.main-tabs :deep(> .el-tabs__content > .el-tab-pane) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.logic-editor-container {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.logic-sub-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.logic-sub-tabs :deep(> .el-tabs__content) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.logic-sub-tabs :deep(> .el-tabs__content > .el-tab-pane) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.rule-set-title {
  font-weight: 700;
  font-size: 1.1rem;
}

.header-meta {
  display: flex;
  gap: 8px;
  align-items: center;
}

.toolbar-actions {
  display: flex;
  gap: 6px;
}

.panel-toolbar {
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  gap: 8px;
}

.panel-actions {
  display: flex;
  gap: 6px;
}

.panel-hint {
  font-size: 11px;
  color: rgba(0, 0, 0, 0.45);
}

.cell-display {
  min-height: 28px;
  padding: 3px 6px;
  border-radius: 3px;
  cursor: default;
  font-size: 12px;
  line-height: 1.6;
  border: 1px solid transparent;
  transition: border-color 0.15s;
}

.cell-display:hover {
  border-color: rgba(0, 0, 0, 0.08);
}

.cell-display.is-error {
  border-color: #f56c6c;
}

.cell-display.has-error {
  border-color: #f56c6c;
}

.cell-display .placeholder {
  opacity: 0.5;
  font-style: italic;
  font-size: 12px;
}

.cell-clickable {
  cursor: pointer;
}

.cell-clickable:hover {
  border-color: #409eff;
}

.cell-center {
  text-align: center;
}

.field-error {
  color: #f56c6c;
  font-size: 10px;
  display: block;
  margin-top: 2px;
}

.strategy-index {
  font-weight: 600;
  color: #6366f1;
}

/* 高亮样式 - 仅使用背景和边框，不设置文字颜色 */
:deep(.hl-point) {
  background: rgba(59, 130, 246, 0.12);
  padding: 1px 4px;
  border-radius: 3px;
}

:deep(.hl-cond) {
  background: rgba(99, 102, 241, 0.12);
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 600;
}

:deep(.hl-ins) {
  background: rgba(245, 158, 11, 0.12);
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 600;
}

:deep(.hl-var) {
  background: rgba(16, 185, 129, 0.12);
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 600;
}

:deep(.hl-func) {
  background: rgba(139, 92, 246, 0.12);
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 600;
}

.ins-seq-item {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex-wrap: wrap;
}

.ins-seq-tag {
  background: rgba(245, 158, 11, 0.15);
  padding: 1px 5px;
  border-radius: 3px;
  font-weight: 500;
  font-size: 11px;
  cursor: help;
}

.ins-seq-arrow {
  opacity: 0.5;
  margin: 0 2px;
}

/* 表达式编辑器 */
.expr-editor-pro {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.expr-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid rgba(0, 0, 0, 0.06);
}

.expr-toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px;
}

.expr-func-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid rgba(139, 92, 246, 0.2);
  flex-wrap: wrap;
}

.func-label {
  font-size: 12px;
  font-weight: 600;
  color: #7c3aed;
  margin-right: 4px;
}

.expr-editor-body {
  display: flex;
  gap: 10px;
  height: 440px;
}

.expr-input-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.expr-textarea :deep(textarea) {
  font-family: "Consolas", "Monaco", "Courier New", monospace;
  font-size: 15px;
  line-height: 1.7;
}

.expr-preview-panel {
  padding: 6px 10px;
  border: 1px solid rgba(245, 158, 11, 0.25);
  border-radius: 6px;
  flex: 1;
  overflow: auto;
}

.preview-title {
  font-size: 12px;
  font-weight: 600;
  color: #b45309;
  margin-bottom: 3px;
}

.preview-content {
  font-size: 14px;
  line-height: 1.8;
}

.expr-side-panels {
  width: 600px;
  display: flex;
  gap: 6px;
}

.expr-variable-panel,
.expr-point-panel {
  flex: 1;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.side-panel-header {
  padding: 5px 8px;
  font-weight: 600;
  font-size: 12px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.04);
  color: rgba(0, 0, 0, 0.6);
}

.side-panel-list {
  flex: 1;
  overflow: auto;
}

.side-panel-item {
  display: flex;
  gap: 4px;
  padding: 4px 6px;
  cursor: pointer;
  font-size: 12px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.03);
  align-items: center;
}

.side-panel-item:hover {
  background: rgba(0, 0, 0, 0.03);
}

.sp-var-name {
  font-weight: 700;
  color: #15803d;
  min-width: 50px;
  font-size: 12px;
}

.sp-type {
  font-weight: 600;
  min-width: 20px;
  font-size: 11px;
  opacity: 0.6;
}

.sp-no {
  min-width: 20px;
  font-weight: 500;
  font-size: 12px;
}

.sp-name {
  font-weight: 600;
  font-size: 12px;
}

.sp-desc {
  flex: 1;
  opacity: 0.6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
}

.point-tabs {
  padding: 4px 6px;
}

.point-search {
  padding: 0 6px 4px;
}

.expr-footer-hint {
  margin-right: auto;
  color: #f56c6c;
  font-size: 13px;
}

/* 配置弹框 */
.config-cond-pro {
  display: flex;
  gap: 14px;
}

.cond-logic-area {
  flex: 1;
}

.cond-logic-label {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 6px;
}

.cond-logic-toolbar {
  margin-bottom: 6px;
}

.cond-logic-input :deep(textarea) {
  font-family: "Consolas", monospace;
  font-size: 14px;
}

.cond-logic-preview {
  padding: 6px 10px;
  margin-top: 6px;
  border: 1px solid rgba(245, 158, 11, 0.25);
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.8;
}

.cond-ref-panel {
  width: 260px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 8px;
  padding: 10px;
  max-height: 400px;
  overflow: auto;
}

.cond-ref-title {
  font-weight: 600;
  font-size: 13px;
  margin-bottom: 8px;
  opacity: 0.7;
}

.cond-card {
  padding: 8px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 6px;
  margin-bottom: 6px;
  cursor: pointer;
  transition: border-color 0.15s;
}

.cond-card:hover {
  border-color: #409eff;
}

.cond-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.cond-card-type {
  font-size: 11px;
  opacity: 0.5;
}

.cond-card-body {
  font-size: 12px;
  opacity: 0.7;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.config-ins-pro {
  display: flex;
  gap: 10px;
  align-items: stretch;
}

.ins-source,
.ins-target {
  flex: 1;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 8px;
  padding: 10px;
  display: flex;
  flex-direction: column;
}

.ins-source-title,
.ins-target-title {
  font-weight: 600;
  font-size: 13px;
  margin-bottom: 8px;
  opacity: 0.7;
}

.ins-search {
  margin-bottom: 8px;
}

.ins-source-list,
.ins-target-list {
  flex: 1;
  overflow: auto;
  max-height: 350px;
}

.ins-source-item {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 6px 8px;
  cursor: pointer;
  border-radius: 4px;
  font-size: 13px;
}

.ins-source-item:hover {
  background: rgba(0, 0, 0, 0.03);
}

.insi-desc,
.seqi-desc {
  flex: 1;
  opacity: 0.6;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.insi-add {
  color: #409eff;
  display: none;
}

.ins-source-item:hover .insi-add {
  display: inline;
}

.ins-arrow {
  display: flex;
  align-items: center;
  opacity: 0.4;
}

.ins-target-item {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 6px 8px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.04);
  font-size: 13px;
  flex-wrap: wrap;
}

.seq-index {
  color: #6366f1;
  font-weight: 600;
  min-width: 18px;
  font-size: 13px;
}

.seqi-intervals {
  display: flex;
  gap: 4px;
  margin-left: auto;
}

.seqi-actions {
  display: flex;
  gap: 2px;
}

.json-preview {
  background: #1e293b;
  color: #e2e8f0;
  padding: 12px;
  border-radius: 8px;
  font-size: 13px;
  max-height: 450px;
  overflow: auto;
  white-space: pre-wrap;
}

.export-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

/* Element Plus 组件样式覆盖 - 不设置文字颜色 */
/* :deep(.el-table) {
  border-color: rgba(0, 0, 0, 0.06);

  .el-table__header-wrapper {
    .el-table__header {
      th {
        background: transparent !important;
        border-bottom-color: rgba(0, 0, 0, 0.06);
      }
    }
  }

  .el-table__body-wrapper {
    .el-table__body {
      tr {
        td {
          border-bottom-color: rgba(0, 0, 0, 0.06);
        }

        &.el-table__row--striped {
          td {
            background: rgba(0, 0, 0, 0.02) !important;
          }
        }

        &:hover {
          td {
            background: rgba(0, 0, 0, 0.03) !important;
          }
        }
      }
    }
  }
} */

:deep(.el-tabs) {
  .el-tabs__header {
    border-bottom-color: rgba(0, 0, 0, 0.06);
  }

  .el-tabs__active-bar {
    background: #409eff;
  }
}

:deep(.el-tabs--border-card) {
  border-color: rgba(0, 0, 0, 0.06);

  > .el-tabs__header {
    background: transparent !important;
    border-bottom-color: rgba(0, 0, 0, 0.06);
  }

  > .el-tabs__content {
    padding: 10px;
  }
}

:deep(.el-tabs--card) {
  > .el-tabs__header {
    border-bottom-color: rgba(0, 0, 0, 0.06);

    .el-tabs__item {
      border-color: rgba(0, 0, 0, 0.06);
    }
  }
}

:deep(.el-tag) {
  border-color: rgba(0, 0, 0, 0.06);
  background: transparent !important;

  &.el-tag--info {
    background: transparent !important;
  }

  &.el-tag--success {
    background: transparent !important;
  }

  &.el-tag--warning {
    background: transparent !important;
  }

  &.el-tag--danger {
    background: transparent !important;
  }

  &.el-tag--primary {
    background: transparent !important;
  }
}

:deep(.el-button) {
  border-color: rgba(0, 0, 0, 0.06);

  &.el-button--text {
    &.el-button--danger {
      color: #f56c6c;
    }
  }

  .el-button-group & {
    border-color: rgba(0, 0, 0, 0.06);
  }
}

:deep(.el-switch) {
  .el-switch__core {
    border-color: rgba(0, 0, 0, 0.06);
  }
}

:deep(.el-input) {
  .el-input__wrapper {
    border-color: rgba(0, 0, 0, 0.06);
    background: transparent !important;

    &:hover {
      border-color: #409eff;
    }

    &.is-focus {
      border-color: #409eff;
      box-shadow: 0 0 0 1px #409eff;
    }
  }
}

:deep(.el-select) {
  .el-input__wrapper {
    border-color: rgba(0, 0, 0, 0.06);
    background: transparent !important;

    &:hover {
      border-color: #409eff;
    }

    &.is-focus {
      border-color: #409eff;
      box-shadow: 0 0 0 1px #409eff;
    }
  }
}

:deep(.el-select-dropdown) {
  border-color: rgba(0, 0, 0, 0.06);
}

:deep(.el-dialog) {
  border-color: rgba(0, 0, 0, 0.06);

  .el-dialog__header {
    border-bottom-color: rgba(0, 0, 0, 0.06);
  }

  .el-dialog__footer {
    border-top-color: rgba(0, 0, 0, 0.06);
  }
}

:deep(.el-loading-mask) {
  background: rgba(255, 255, 255, 0.5);
}

/* 暗色主题适配 - 只改边框和背景，不改文字颜色 */
@media (prefers-color-scheme: dark) {
  .config-header {
    border-color: rgba(255, 255, 255, 0.06);
  }

  .panel-hint {
    color: rgba(255, 255, 255, 0.4);
  }

  .cell-display:hover {
    border-color: rgba(255, 255, 255, 0.08);
  }

  .side-panel-header {
    border-color: rgba(255, 255, 255, 0.04);
    color: rgba(255, 255, 255, 0.5);
  }

  .side-panel-item {
    border-color: rgba(255, 255, 255, 0.03);
  }

  .side-panel-item:hover {
    background: rgba(255, 255, 255, 0.03);
  }

  .expr-toolbar {
    border-color: rgba(255, 255, 255, 0.06);
  }

  .expr-variable-panel,
  .expr-point-panel {
    border-color: rgba(255, 255, 255, 0.06);
  }

  .cond-ref-panel {
    border-color: rgba(255, 255, 255, 0.06);
  }

  .cond-card {
    border-color: rgba(255, 255, 255, 0.06);
  }

  .ins-source,
  .ins-target {
    border-color: rgba(255, 255, 255, 0.06);
  }

  .ins-target-item {
    border-color: rgba(255, 255, 255, 0.04);
  }

  .ins-source-item:hover {
    background: rgba(255, 255, 255, 0.03);
  }

  :deep(.el-table) {
    border-color: rgba(255, 255, 255, 0.06);

    .el-table__header-wrapper {
      .el-table__header {
        th {
          border-bottom-color: rgba(255, 255, 255, 0.06);
        }
      }
    }

    .el-table__body-wrapper {
      .el-table__body {
        tr {
          td {
            border-bottom-color: rgba(255, 255, 255, 0.06);
          }

          &.el-table__row--striped {
            td {
              background: rgba(255, 255, 255, 0.02) !important;
            }
          }

          &:hover {
            td {
              background: rgba(255, 255, 255, 0.03) !important;
            }
          }
        }
      }
    }
  }

  :deep(.el-tabs__header) {
    border-bottom-color: rgba(255, 255, 255, 0.06);
  }

  :deep(.el-tabs--border-card) {
    border-color: rgba(255, 255, 255, 0.06);

    > .el-tabs__header {
      border-bottom-color: rgba(255, 255, 255, 0.06);
    }
  }

  :deep(.el-tabs--card) {
    > .el-tabs__header {
      border-bottom-color: rgba(255, 255, 255, 0.06);

      .el-tabs__item {
        border-color: rgba(255, 255, 255, 0.06);
      }
    }
  }

  :deep(.el-tag) {
    /* border-color: rgba(255, 255, 255, 0.06); */
  }

  :deep(.el-button) {
    border-color: rgba(255, 255, 255, 0.06);

    .el-button-group & {
      border-color: rgba(255, 255, 255, 0.06);
    }
  }

  :deep(.el-switch .el-switch__core) {
    border-color: rgba(255, 255, 255, 0.06);
  }

  :deep(.el-input .el-input__wrapper) {
    border-color: rgba(255, 255, 255, 0.06);
  }

  :deep(.el-select .el-input__wrapper) {
    border-color: rgba(255, 255, 255, 0.06);
  }

  :deep(.el-dialog) {
    border-color: rgba(255, 255, 255, 0.06);

    .el-dialog__header {
      border-bottom-color: rgba(255, 255, 255, 0.06);
    }

    .el-dialog__footer {
      border-top-color: rgba(255, 255, 255, 0.06);
    }
  }

  :deep(.el-loading-mask) {
    background: rgba(0, 0, 0, 0.5);
  }
}
</style>
