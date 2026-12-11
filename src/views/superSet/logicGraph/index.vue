<template>
  <div class="logic-graph-page">
    <!-- 顶部工程工具栏 -->
    <div class="graph-toolbar">
      <div class="toolbar-left">
        <el-button
          size="small"
          :type="!leftCollapsed ? 'primary' : 'default'"
          plain
          title="收起/展开左侧积木库 (快捷键 [)"
          @click="toggleLeftPanel"
        >
          {{ leftCollapsed ? "展开积木" : "收起左栏" }}
        </el-button>
        <span class="page-title">逻辑图形设计</span>
        <el-input v-model="ruleSetName" size="small" placeholder="规则集名称" style="width: 142px" />
        <el-input v-model="ruleSetVersion" size="small" placeholder="版本" style="width: 48px" />
        <el-select
          v-model="selectedDeviceId"
          size="small"
          placeholder="选择转发装置"
          style="width: 184px"
          :loading="loadingDevices"
          @change="onDeviceChange"
        >
          <el-option
            v-for="dev in forwardDevices"
            :key="dev.装置序号"
            :label="`${dev.装置名称}(${dev.装置序号})`"
            :value="dev.装置序号"
          />
        </el-select>
        <span v-if="totalPointCount > 0" class="meta-count">{{ totalPointCount }} 点位</span>
      </div>

      <div class="toolbar-center">
        <el-button-group size="small">
          <el-button
            :type="engine.interactionMode.value === 'select' ? 'primary' : 'default'"
            title="框选与移动积木块"
            @click="engine.interactionMode.value = 'select'"
          >
            框选
          </el-button>
          <el-button
            :type="engine.interactionMode.value === 'pan' ? 'primary' : 'default'"
            title="左键直接拖动画布 (或按住右键/空格拖动)"
            @click="engine.interactionMode.value = 'pan'"
          >
            抓手
          </el-button>
        </el-button-group>

        <el-button-group size="small">
          <el-button :disabled="!engine.canUndo.value" title="撤销 (Ctrl+Z)" @click="engine.undo()">撤销</el-button>
          <el-button :disabled="!engine.canRedo.value" title="重做 (Ctrl+Y)" @click="engine.redo()">重做</el-button>
        </el-button-group>

        <el-button-group size="small">
          <el-button @click="engine.zoomAtClient(engine.config.zoom - 0.1)">-</el-button>
          <el-button style="min-width: 48px; font-variant-numeric: tabular-nums" @click="engine.zoomAtClient(1)">
            {{ Math.round(engine.config.zoom * 100) }}%
          </el-button>
          <el-button @click="engine.zoomAtClient(engine.config.zoom + 0.1)">+</el-button>
          <el-button @click="engine.fitToContent()">适配</el-button>
        </el-button-group>

        <el-dropdown trigger="click" @command="onCanvasOptionCommand">
          <el-button size="small">画布视图</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="autoLayout">自动整齐排版</el-dropdown-item>
              <el-dropdown-item command="origin">回到画布原点 (0, 0)</el-dropdown-item>
              <el-dropdown-item command="toggleWireStyle">
                切换连线形状（当前：{{ engine.config.wireStyle === "orthogonal" ? "正交折线" : "平滑曲线" }}）
              </el-dropdown-item>
              <el-dropdown-item divided command="labelHover">连线文字：悬停显示气泡 (推荐)</el-dropdown-item>
              <el-dropdown-item command="labelOff">连线文字：纯净无字</el-dropdown-item>
              <el-dropdown-item command="labelMini">连线文字：极简端口小标</el-dropdown-item>
              <el-dropdown-item divided command="toggleMinimap">
                {{ showMinimap ? "隐藏导航小地图" : "显示导航小地图" }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <el-button
          size="small"
          :type="simEnabled ? 'success' : 'primary'"
          :plain="!simEnabled"
          @click="toggleSimulation"
        >
          {{ simEnabled ? "停止试玩" : "试一试 (仿真)" }}
        </el-button>
        <el-button v-if="simEnabled" size="small" plain @click="simTuningVisible = !simTuningVisible">
          {{ simTuningVisible ? "收起实验台" : "打开实验台" }}
        </el-button>
      </div>

      <div class="toolbar-right">
        <el-dropdown trigger="click" @command="loadTemplate">
          <el-button size="small">闯关与模板</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item v-for="tpl in PV_LOGIC_TEMPLATES" :key="tpl.id" :command="tpl.id">
                {{ tpl.name }}
              </el-dropdown-item>
              <el-dropdown-item divided command="clear">清空画布重新搭建</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <el-upload accept=".json" :show-file-list="false" :before-upload="importJSON">
          <el-button size="small">导入</el-button>
        </el-upload>
        <el-button size="small" type="primary" @click="openExportModal">导出</el-button>
        <el-button size="small" plain @click="goUserManual">使用手册</el-button>
        <el-button
          size="small"
          :type="!rightCollapsed ? 'primary' : 'default'"
          plain
          title="收起/展开右侧配置栏 (快捷键 ])"
          @click="toggleRightPanel"
        >
          {{ rightCollapsed ? "展开配置" : "收起右栏" }}
        </el-button>
      </div>
    </div>

    <!-- 主工作区：可收缩左积木库 + 中无限画布 + 可收缩右配置器 -->
    <div class="graph-workspace">
      <aside class="palette-sidebar" :class="{ 'is-collapsed': leftCollapsed }">
        <el-tabs v-model="paletteTab" stretch class="palette-tabs">
          <el-tab-pane label="积木盒" name="blocks">
            <div class="palette-search-wrap">
              <el-input v-model="paletteKeyword" size="small" placeholder="搜积木 (或在画布按 Tab)" clearable />
            </div>
            <div class="palette-scroll">
              <div v-for="group in groupedPalette" :key="group.category" class="palette-group">
                <div class="pg-title" :style="{ color: group.color }">{{ group.label }}</div>
                <div class="pg-items">
                  <div
                    v-for="item in group.items"
                    :key="item.nodeType"
                    class="palette-item"
                    draggable="true"
                    :title="item.kidHint ? `${item.kidHint} · ${item.desc}` : item.desc"
                    @dragstart="onPaletteDragStart($event, item.nodeType)"
                    @click="addNodeAtCenter(item.nodeType)"
                  >
                    <span class="pi-code" :style="{ color: group.color }">{{ item.badge }}</span>
                    <div class="pi-text">
                      <div class="pi-name">{{ item.title }}</div>
                      <div class="pi-desc">{{ item.kidHint || item.desc }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="转发点表" name="points">
            <div class="points-sidebar">
              <el-radio-group v-model="pointTab" size="small" style="margin-bottom: 6px; width: 100%">
                <el-radio-button value="yc">遥测</el-radio-button>
                <el-radio-button value="yx">遥信</el-radio-button>
                <el-radio-button value="ym">电度</el-radio-button>
                <el-radio-button value="yk">控/调</el-radio-button>
              </el-radio-group>
              <el-input
                v-model="pointSearch"
                size="small"
                placeholder="搜点名/点号，点击可直注入选中积木"
                clearable
                style="margin-bottom: 8px"
              />
              <div class="point-drag-list">
                <div
                  v-for="pt in filteredPalettePoints"
                  :key="`${pointTab}_${pt.No}`"
                  class="point-drag-item"
                  draggable="true"
                  @dragstart="onPointDragStart($event, pointTab, pt)"
                  @click="onPointClickSmart(pointTab, pt)"
                >
                  <span class="pt-no">{{ pointTab }}:{{ pt.No }}</span>
                  <span class="pt-name" :title="pt.Name">{{ pt.Name }}</span>
                </div>
                <el-empty v-if="filteredPalettePoints.length === 0" description="暂无匹配点位" :image-size="48" />
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </aside>

      <!-- 中央 DOM + SVG 无限画布视口 -->
      <main
        ref="canvasContainerRef"
        class="canvas-viewport"
        :class="{
          'is-panning': engine.isPanning.value,
          'cursor-grab': engine.spacePressed.value || engine.interactionMode.value === 'pan'
        }"
        @wheel="engine.handleWheel"
        @mousedown="onViewportMouseDown"
        @dblclick="onViewportDblClick"
        @contextmenu="onViewportContextMenu"
        @dragover.prevent
        @drop="onCanvasDrop"
      >
        <!-- 1. 无限平铺 SVG 网格背景 + 原点参考轴 -->
        <svg v-if="engine.config.showGrid" class="infinite-grid-svg" width="100%" height="100%">
          <defs>
            <pattern
              id="logic-infinite-grid"
              :width="scaledGridSize"
              :height="scaledGridSize"
              :x="gridPatternOffsetX"
              :y="gridPatternOffsetY"
              patternUnits="userSpaceOnUse"
            >
              <circle :cx="scaledGridSize / 2" :cy="scaledGridSize / 2" :r="1.15" fill="#cbd5e1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#logic-infinite-grid)" />
          <line
            :x1="Math.round(engine.config.panOffset.x)"
            y1="0"
            :x2="Math.round(engine.config.panOffset.x)"
            y2="100%"
            stroke="#e2e8f0"
            stroke-dasharray="4,4"
            stroke-width="1"
          />
          <line
            x1="0"
            :y1="Math.round(engine.config.panOffset.y)"
            x2="100%"
            :y2="Math.round(engine.config.panOffset.y)"
            stroke="#e2e8f0"
            stroke-dasharray="4,4"
            stroke-width="1"
          />
        </svg>

        <div
          class="stage-transform-layer"
          :style="{
            transform: `translate(${Math.round(engine.config.panOffset.x)}px, ${Math.round(engine.config.panOffset.y)}px) scale(${engine.config.zoom})`,
            transformOrigin: '0 0'
          }"
        >
          <!-- 1.5 无限画布分区框底框层（置于连线之下，不遮挡连线悬停、点击和删除） -->
          <div class="note-layer">
            <div v-for="node in noteNodes" :key="node.id" class="component-node is-note-node" :style="getNodeDomStyle(node)">
              <NodeCard
                :node="node"
                :selected="engine.selectedNodeIds.value.includes(node.id)"
                @node-mousedown="onNodeCardMouseDown($event, node)"
                @contextmenu.stop.prevent="onNodeContextMenu($event, node)"
              />
            </div>
          </div>

          <!-- 2. 无边界 SVG 连线层（默认平滑曲线 + 悬停/选中焦点高亮 + 线上直接点 × 删除） -->
          <svg class="stage-wire-layer" width="1" height="1">
            <defs>
              <marker
                id="wire-arrow-value"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b82f6" />
              </marker>
              <marker
                id="wire-arrow-bool"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
              </marker>
              <marker
                id="wire-arrow-action"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
              </marker>
              <marker
                id="wire-arrow-selected"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" />
              </marker>
              <marker
                id="wire-arrow-active"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#16a34a" />
              </marker>
            </defs>

            <g
              v-for="w in renderedWires"
              :key="w.id"
              class="wire-group"
              @mouseenter="onWireMouseEnter($event, w.id)"
              @mousemove="onWireMouseMove($event)"
              @mouseleave="onWireMouseLeave"
              @mousedown.stop="selectWire(w.id)"
              @contextmenu.stop.prevent="onWireContextMenu($event, w.id)"
            >
              <path :d="w.d" fill="none" stroke="transparent" stroke-width="14" style="cursor: pointer" />
              <path
                v-if="w.isFocused"
                :d="w.d"
                fill="none"
                stroke="#ffffff"
                stroke-opacity="0.92"
                :stroke-width="w.strokeWidth + 4"
                stroke-linecap="round"
              />
              <path
                :d="w.d"
                fill="none"
                :class="{ 'sim-flow-path': w.isActive }"
                :stroke="w.strokeColor"
                :stroke-opacity="w.strokeOpacity"
                :stroke-width="w.strokeWidth"
                :marker-end="w.markerEnd"
              />
              <circle
                v-if="w.isFocused"
                :cx="w.p1x"
                :cy="w.p1y"
                r="4"
                :fill="w.strokeColor"
                stroke="#ffffff"
                stroke-width="1.5"
              />
              <text
                v-if="engine.config.wireLabelMode === 'mini' && w.label"
                :x="w.midX"
                :y="w.midY - 6"
                text-anchor="middle"
                font-size="8.5"
                font-weight="600"
                class="mini-wire-text"
              >
                {{ w.label.slice(0, 10) }}
              </text>
              <g
                v-if="w.isFocused"
                class="wire-delete-btn"
                @mousedown.stop
                @click.stop="deleteWireById(w.id)"
              >
                <circle :cx="w.midX" :cy="w.midY" r="9" fill="#ffffff" stroke="#dc2626" stroke-width="1.5" />
                <path
                  :d="`M ${w.midX - 3} ${w.midY - 3} L ${w.midX + 3} ${w.midY + 3} M ${w.midX + 3} ${w.midY - 3} L ${w.midX - 3} ${w.midY + 3}`"
                  stroke="#dc2626"
                  stroke-width="1.8"
                  stroke-linecap="round"
                />
              </g>
            </g>

            <path
              v-if="activeWirePreview"
              :d="activeWirePreview"
              fill="none"
              stroke="#2563eb"
              stroke-dasharray="5,4"
              :stroke-width="diagonalStrokeWidth"
            />
          </svg>

          <!-- 3. 智能参考吸附线 -->
          <svg v-if="engine.snapGuides.value.length > 0" class="stage-guide-layer" width="1" height="1">
            <line
              v-for="(g, i) in alignedSnapGuides"
              :key="i"
              :x1="g.x1"
              :y1="g.y1"
              :x2="g.x2"
              :y2="g.y2"
              stroke="#ec4899"
              :stroke-width="orthoStrokeWidth"
              stroke-dasharray="4,3"
            />
          </svg>

          <!-- 4. DOM 功能块层 -->
          <div v-for="node in cardNodes" :key="node.id" class="component-node" :style="getNodeDomStyle(node)">
            <NodeCard
              :node="node"
              :selected="engine.selectedNodeIds.value.includes(node.id)"
              :badge="compileResult.nodeBadges[node.id]"
              :expression="compileResult.nodeExpressions[node.id]"
              :has-error="errorNodeIds.has(node.id)"
              :sim-enabled="simEnabled"
              :sim-value="simResult?.nodeValues[node.id]"
              :sim-active="
                Boolean(
                  simResult &&
                    (simResult.triggeredConditions.has(node.id) || simResult.triggeredInstructions.has(node.id))
                )
              "
              :snap-target-port-id="snapTargetPort?.nodeId === node.id ? snapTargetPort.portId : null"
              @node-mousedown="onNodeCardMouseDown($event, node)"
              @node-dblclick="openWideEditor(node.id)"
              @port-mousedown="(ev, portId, dir) => onNodePortMouseDown(ev, node, portId, dir)"
              @contextmenu.stop.prevent="onNodeContextMenu($event, node)"
            />
          </div>

          <!-- 5. 独立选中覆盖层 -->
          <div class="selection-overlay">
            <div v-for="node in selectedNodes" :key="`sel_${node.id}`" class="sel-box" :style="getNodeDomStyle(node)">
              <template v-if="node.nodeType === 'group_note'">
                <div
                  v-for="h in resizeHandles"
                  :key="h"
                  class="resize-handle"
                  :class="`h-${h}`"
                  :style="{ transform: `translate(-50%, -50%) scale(${engine.invZoom.value})` }"
                  @mousedown="engine.onResizeMouseDown($event, node, h)"
                />
              </template>
            </div>

            <div
              v-if="engine.marquee.active"
              class="marquee-box"
              :style="{
                left: `${engine.marquee.x}px`,
                top: `${engine.marquee.y}px`,
                width: `${engine.marquee.width}px`,
                height: `${engine.marquee.height}px`
              }"
            />
          </div>
        </div>

        <!-- 悬停连线详情气泡（仅在悬停且非拖拽时呈现，彻底告别遮挡文字） -->
        <div
          v-if="hoveredWireDetail && engine.config.wireLabelMode === 'hover'"
          class="wire-hover-tooltip"
          :style="{ left: `${wireTooltipPos.x}px`, top: `${wireTooltipPos.y}px` }"
        >
          <div class="wt-route">{{ hoveredWireDetail.fromLabel }} → {{ hoveredWireDetail.toLabel }}</div>
          <div class="wt-expr">信号: {{ hoveredWireDetail.signalExpr }}</div>
          <div v-if="simEnabled && hoveredWireSimVal !== undefined" class="wt-sim">
            实时试算值: {{ hoveredWireSimVal }}
          </div>
          <div class="wt-hint">点线上的 × 或按 Del 可直接删除此连线</div>
        </div>

        <!-- 点击小圆点进入连线模式时的顶部提示条 -->
        <div v-if="clickWireStart.active" class="click-wire-banner" @mousedown.stop>
          <span>正在连线：请再点击目标积木另一侧的小圆点（按 Esc 或点空白处取消）</span>
          <button type="button" class="cw-cancel" @click="cancelClickWire">取消</button>
        </div>

        <!-- 快速插块 Spotlight (双击空白画布或按 Tab 唤醒) -->
        <div
          v-if="spotlight.visible"
          class="spotlight-panel"
          :style="{ left: `${spotlight.vx}px`, top: `${spotlight.vy}px` }"
          @mousedown.stop
        >
          <el-input
            ref="spotlightInputRef"
            v-model="spotlight.query"
            size="small"
            placeholder="输入功能块名称搜索 (如 PID / 查表 / 延时 / 群控)，回车插入"
            clearable
            @keydown.enter.prevent="confirmSpotlightFirst"
            @keydown.esc.prevent="spotlight.visible = false"
          />
          <div class="spotlight-list">
            <div
              v-for="item in filteredSpotlightItems"
              :key="item.nodeType"
              class="sp-row"
              @click="insertFromSpotlight(item.nodeType)"
            >
              <span class="sp-badge">{{ item.badge }}</span>
              <span class="sp-title">{{ item.title }}</span>
              <span class="sp-desc">{{ item.desc }}</span>
            </div>
            <div v-if="filteredSpotlightItems.length === 0" class="sp-empty">无匹配功能块</div>
          </div>
        </div>

        <!-- 右键上下文菜单 -->
        <div
          v-if="ctxMenu.visible"
          class="canvas-ctx-menu"
          :style="{ left: `${ctxMenu.vx}px`, top: `${ctxMenu.vy}px` }"
          @mousedown.stop
        >
          <template v-if="ctxMenu.targetType === 'node' && ctxMenu.nodeId">
            <div class="ctx-item" @click="ctxToggleBypass">
              {{ nodes.find((n) => n.id === ctxMenu.nodeId)?.disabled ? "取消旁路 (恢复参与编译)" : "旁路停用此块" }}
            </div>
            <div class="ctx-item" @click="ctxDuplicateNode">复制功能块 (Ctrl+D)</div>
            <div v-if="ctxNodeSupportsWide" class="ctx-item" @click="ctxOpenWide">宽屏批量编辑</div>
            <div class="ctx-sep" />
            <div class="ctx-item danger" @click="ctxDeleteNode">删除功能块 (Del)</div>
          </template>
          <template v-else-if="ctxMenu.targetType === 'wire' && ctxMenu.wireId">
            <div class="ctx-item danger" @click="ctxDeleteWire">删除连线 (Del)</div>
          </template>
          <template v-else>
            <div class="ctx-item" @click="ctxOpenSpotlightHere">在此插入功能块 (Tab)</div>
            <div class="ctx-item" @click="runAutoLayoutAndCloseCtx">自动拓扑排版</div>
            <div class="ctx-item" @click="fitContentAndCloseCtx">适配全图</div>
          </template>
        </div>

        <!-- 画布左右边沿收缩/展开悬浮拉手 -->
        <button
          type="button"
          class="edge-drawer-handle is-left"
          :title="leftCollapsed ? '展开左侧积木盒 ([)' : '收起左侧积木盒 ([)'"
          @mousedown.stop
          @click="toggleLeftPanel"
        >
          {{ leftCollapsed ? "» 积木" : "«" }}
        </button>

        <button
          type="button"
          class="edge-drawer-handle is-right"
          :title="rightCollapsed ? '展开右侧参数栏 (])' : '收起右侧参数栏 (])'"
          @mousedown.stop
          @click="toggleRightPanel"
        >
          {{ rightCollapsed ? "配置 «" : "»" }}
        </button>

        <!-- 右侧收起时选中积木的快捷提示 -->
        <button
          v-if="rightCollapsed && primarySelectedNode && !simTuningVisible"
          type="button"
          class="collapsed-edit-chip"
          @mousedown.stop
          @click="toggleRightPanel"
        >
          已选中「{{ primarySelectedNode.title }}」· 点此打开设置
        </button>

        <!-- 互动试玩实验台 (开启「试一试」时展示) -->
        <div v-if="simEnabled && simTuningVisible" class="sim-tuning-panel" @mousedown.stop>
          <div class="st-head">
            <span>小试牛刀 · 实时互动实验台</span>
            <div style="display: flex; gap: 8px; align-items: center">
              <button type="button" class="st-reset" @click="randomizeSimOverrides">随机试试</button>
              <button type="button" class="st-reset" @click="resetSimOverrides">恢复默认</button>
              <button type="button" class="st-close" @click="simTuningVisible = false">×</button>
            </div>
          </div>
          <div class="st-body">
            <div v-for="pt in usedGraphPointTokens" :key="pt.token" class="st-row-card">
              <div class="st-row-top">
                <span class="st-tok" :title="pt.label">{{ pt.token }}</span>
                <span class="st-name" :title="pt.label">{{ pt.label }}</span>
                <el-switch
                  v-if="pt.tp === 'yx'"
                  :model-value="Number(getEffectivePointVal(pt.tp, pt.no)) !== 0"
                  size="small"
                  inline-prompt
                  active-text="开"
                  inactive-text="关"
                  @change="(v: string | number | boolean) => setSimOverride(pt.token, v ? 1 : 0)"
                />
                <el-input-number
                  v-else
                  :model-value="getEffectivePointVal(pt.tp, pt.no)"
                  size="small"
                  :controls="false"
                  style="width: 72px"
                  @update:model-value="(v: number | undefined) => setSimOverride(pt.token, Number(v ?? 0))"
                />
              </div>
              <input
                v-if="pt.tp !== 'yx'"
                type="range"
                class="st-slider"
                :min="getSliderRange(pt.tp, pt.no).min"
                :max="getSliderRange(pt.tp, pt.no).max"
                :step="getSliderRange(pt.tp, pt.no).step"
                :value="getEffectivePointVal(pt.tp, pt.no)"
                @input="(ev) => setSimOverride(pt.token, Number((ev.target as HTMLInputElement).value))"
              />
            </div>
            <div v-if="usedGraphPointTokens.length === 0" class="sp-empty">当前图未引用外部传感器点位</div>

            <div v-if="simResult && simResult.actionFeed.length > 0" class="sim-feed-box">
              <div class="sf-title">实时动作播报</div>
              <div
                v-for="item in simResult.actionFeed"
                :key="item.nodeId"
                class="sf-row"
                :class="{ 'is-active': item.active }"
              >
                <span class="sf-name">{{ item.title }}</span>
                <span class="sf-msg">{{ item.summary }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部简洁画布坐标与编译统计栏 -->
        <div class="canvas-hud">
          <span>无限画布</span>
          <span class="hud-sep">·</span>
          <span>积木 {{ nodes.length }}</span>
          <span class="hud-sep">·</span>
          <span>连线 {{ wires.length }}</span>
          <span class="hud-sep">·</span>
          <span>变量 {{ compileResult.ruleFile.variables.length }}</span>
          <span class="hud-sep">·</span>
          <span>条件 {{ compileResult.ruleFile.conditions.length }}</span>
          <span class="hud-sep">·</span>
          <span>指令 {{ compileResult.ruleFile.instructions.length }}</span>
          <span class="hud-sep">·</span>
          <span>({{ engine.mouseCanvasPos.value.x }}, {{ engine.mouseCanvasPos.value.y }})</span>
        </div>

        <!-- 无限画布小地图 -->
        <div v-if="showMinimap && nodes.length > 0" class="canvas-minimap" @mousedown.stop="onMinimapClick">
          <div class="mm-head">
            <span>导航小地图</span>
            <button type="button" class="mm-hide" @click.stop="showMinimap = false">×</button>
          </div>
          <svg :viewBox="minimapData.viewBox" class="mm-svg">
            <rect
              v-for="r in minimapData.rects"
              :key="r.id"
              :x="r.x"
              :y="r.y"
              :width="r.w"
              :height="r.h"
              :fill="r.selected ? '#2563eb' : r.isNote ? 'rgba(2,132,199,0.12)' : '#94a3b8'"
              rx="2"
            />
            <rect
              :x="minimapData.vp.x"
              :y="minimapData.vp.y"
              :width="minimapData.vp.w"
              :height="minimapData.vp.h"
              fill="rgba(37, 99, 235, 0.08)"
              stroke="#2563eb"
              stroke-width="14"
            />
          </svg>
        </div>
        <button v-else-if="nodes.length > 0" type="button" class="minimap-reopen" @click="showMinimap = true">
          小地图
        </button>

        <div v-if="engine.selectedWireId.value || engine.selectedNodeIds.value.length > 0" class="canvas-quick-actions">
          <el-button-group v-if="engine.selectedNodeIds.value.length >= 2" size="small">
            <el-button @click="alignAndSave('left')">左对齐</el-button>
            <el-button @click="alignAndSave('hcenter')">水平居中</el-button>
            <el-button @click="alignAndSave('top')">顶对齐</el-button>
            <el-button v-if="engine.selectedNodeIds.value.length >= 3" @click="alignAndSave('vdist')">
              垂直等距
            </el-button>
          </el-button-group>
          <el-button
            v-if="engine.selectedNodeIds.value.length > 0"
            size="small"
            plain
            @click="engine.duplicateSelection()"
          >
            复制块 (Ctrl+D)
          </el-button>
          <el-button size="small" type="danger" plain @click="deleteSelection">删除选中 (Del)</el-button>
        </div>
      </main>

      <!-- 右侧参数检查器 + 编译诊断 -->
      <aside class="inspector-sidebar" :class="{ 'is-collapsed': rightCollapsed }">
        <div class="inspector-top">
          <PropertyInspector
            ref="inspectorRef"
            :selected-node="primarySelectedNode"
            :forward-points="forwardPoints"
            :defined-var-names="definedVarNames"
            :compiled-expr="primarySelectedNode ? compileResult.nodeExpressions[primarySelectedNode.id] : ''"
            @commit="onInspectorCommit"
            @open-wide-editor="openWideEditor"
          />
        </div>

        <div class="diagnostics-box">
          <div class="diag-header">
            <span>规约编译校验</span>
            <span class="diag-state" :class="compileResult.diagnostics.length === 0 ? 'ok' : 'warn'">
              {{ compileResult.diagnostics.length === 0 ? "校验通过" : `${compileResult.diagnostics.length} 项提示` }}
            </span>
          </div>
          <div v-if="compileResult.diagnostics.length > 0" class="diag-list">
            <div
              v-for="(d, idx) in compileResult.diagnostics"
              :key="idx"
              class="diag-item"
              :class="d.level"
              @click="focusDiagnosticNode(d.nodeId)"
            >
              {{ d.message }}
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- 多行/群控功能块宽屏编辑弹窗（双击功能块触发） -->
    <el-dialog
      v-model="wideEditorVisible"
      :title="`宽屏批量配置 - ${wideDraft?.title || ''}`"
      width="940px"
      draggable
      destroy-on-close
    >
      <template v-if="wideDraft">
        <template v-if="wideDraft.nodeType === 'calc_block'">
          <div class="wide-toolbar">
            <el-button size="small" type="primary" @click="wideAddCalcRow">+ 新增公式行</el-button>
            <el-button size="small" plain @click="wideInsertSumRow">+ 插入区间聚合 SUM(0, 10, 29)</el-button>
            <span class="wide-hint"> 支持直选点位 [yc:N]、全部 11 个函数及 $变量。 </span>
          </div>
          <el-table :data="wideDraft.data.calcRows" size="small" border max-height="420">
            <el-table-column label="输出变量名" width="140">
              <template #default="{ row }">
                <el-input v-model="row.varName" size="small" placeholder="字母+数字" />
              </template>
            </el-table-column>
            <el-table-column label="计算公式表达式">
              <template #default="{ row }">
                <div style="display: flex; gap: 6px; align-items: center">
                  <el-input v-model="row.expression" size="small" placeholder="例如 SUM(0, 10, 29)" style="flex: 1" />
                  <PointPickerPopover
                    :forward-points="forwardPoints"
                    default-type="yc"
                    @select="(tok) => (row.expression = (row.expression || '') + tok)"
                  />
                </div>
                <FunctionChipsBar
                  :defined-var-names="definedVarNames"
                  @insert="(tok) => (row.expression = (row.expression || '') + tok)"
                />
              </template>
            </el-table-column>
            <el-table-column label="说明" width="150">
              <template #default="{ row }">
                <el-input v-model="row.desc" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" @click="wideDraft.data.calcRows?.splice($index, 1)">
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </template>

        <template v-else-if="wideDraft.nodeType === 'time_schedule'">
          <div class="wide-toolbar">
            <el-button size="small" type="primary" @click="wideAddSchedRow">+ 新增计划分段</el-button>
            <span style="font-size: 12px">输出变量:</span>
            <el-input v-model="wideDraft.data.schedOutVar" size="small" style="width: 130px" />
            <span style="font-size: 12px">默认输出:</span>
            <el-input v-model="wideDraft.data.schedDefaultExpr" size="small" style="width: 110px" />
          </div>
          <el-table :data="wideDraft.data.schedRows" size="small" border max-height="380">
            <el-table-column label="时段/策略名" width="150">
              <template #default="{ row }">
                <el-input v-model="row.label" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="触发条件表达式">
              <template #default="{ row }">
                <div style="display: flex; gap: 6px; align-items: center">
                  <el-input v-model="row.condExpr" size="small" style="flex: 1" />
                  <PointPickerPopover
                    :forward-points="forwardPoints"
                    default-type="yc"
                    @select="(tok) => (row.condExpr = (row.condExpr || '') + tok)"
                  />
                </div>
              </template>
            </el-table-column>
            <el-table-column label="目标输出值">
              <template #default="{ row }">
                <div style="display: flex; gap: 6px; align-items: center">
                  <el-input v-model="row.outputExpr" size="small" style="flex: 1" />
                  <PointPickerPopover
                    :forward-points="forwardPoints"
                    default-type="yc"
                    @select="(tok) => (row.outputExpr = (row.outputExpr || '') + tok)"
                  />
                </div>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" @click="wideDraft.data.schedRows?.splice($index, 1)">
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </template>

        <template v-else-if="wideDraft.nodeType === 'selector_mux'">
          <div class="wide-toolbar">
            <el-button size="small" type="primary" @click="wideAddMuxRow">+ 新增优先级分支</el-button>
            <span style="font-size: 12px">输出变量:</span>
            <el-input v-model="wideDraft.data.muxOutVar" size="small" style="width: 130px" />
            <span style="font-size: 12px">兜底输出:</span>
            <el-input v-model="wideDraft.data.muxDefaultExpr" size="small" style="width: 110px" />
          </div>
          <el-table :data="wideDraft.data.muxBranches" size="small" border max-height="380">
            <el-table-column label="优先级" width="70">
              <template #default="{ $index }">P{{ $index + 1 }}</template>
            </el-table-column>
            <el-table-column label="分支名称" width="150">
              <template #default="{ row }">
                <el-input v-model="row.label" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="切换条件">
              <template #default="{ row }">
                <div style="display: flex; gap: 6px; align-items: center">
                  <el-input v-model="row.condExpr" size="small" style="flex: 1" />
                  <PointPickerPopover
                    :forward-points="forwardPoints"
                    default-type="yx"
                    @select="(tok) => (row.condExpr = (row.condExpr || '') + tok)"
                  />
                </div>
              </template>
            </el-table-column>
            <el-table-column label="分支输出值">
              <template #default="{ row }">
                <div style="display: flex; gap: 6px; align-items: center">
                  <el-input v-model="row.valExpr" size="small" style="flex: 1" />
                  <PointPickerPopover
                    :forward-points="forwardPoints"
                    default-type="yc"
                    @select="(tok) => (row.valExpr = (row.valExpr || '') + tok)"
                  />
                </div>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" @click="wideDraft.data.muxBranches?.splice($index, 1)">
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </template>

        <template v-else-if="wideDraft.nodeType === 'cond_matrix'">
          <div class="wide-toolbar">
            <el-button size="small" type="primary" @click="wideAddCondRow">+ 新增判据</el-button>
            <el-radio-group v-model="wideDraft.data.combineMode" size="small">
              <el-radio-button value="AND">全部满足 AND</el-radio-button>
              <el-radio-button value="OR">任一满足 OR</el-radio-button>
              <el-radio-button value="CUSTOM">自定义组合</el-radio-button>
            </el-radio-group>
            <el-input
              v-if="wideDraft.data.combineMode === 'CUSTOM'"
              v-model="wideDraft.data.customLogic"
              size="small"
              placeholder="#1 && (#2 || !#3)"
              style="width: 220px"
            />
          </div>
          <el-table :data="wideDraft.data.condRows" size="small" border max-height="400">
            <el-table-column label="#" width="50">
              <template #default="{ $index }">#{{ $index + 1 }}</template>
            </el-table-column>
            <el-table-column label="判据名称" width="130">
              <template #default="{ row }">
                <el-input v-model="row.label" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="条件表达式">
              <template #default="{ row }">
                <div style="display: flex; gap: 6px; align-items: center">
                  <el-input v-model="row.content" size="small" placeholder="[yx:0] == 1" style="flex: 1" />
                  <PointPickerPopover
                    :forward-points="forwardPoints"
                    default-type="yx"
                    @select="(tok) => (row.content = (row.content || '') + tok)"
                  />
                </div>
              </template>
            </el-table-column>
            <el-table-column label="类型" width="96">
              <template #default="{ row }">
                <el-select v-model="row.isbool" size="small">
                  <el-option label="数值" :value="0" />
                  <el-option label="布尔" :value="1" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="防抖(ms)" width="115">
              <template #default="{ row }">
                <el-input-number v-model="row.duration" size="small" :min="0" :step="100" style="width: 95px" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" @click="wideDraft.data.condRows?.splice($index, 1)">
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </template>

        <template v-else-if="wideDraft.nodeType === 'dispatch_exec'">
          <div class="wide-toolbar" style="flex-wrap: wrap">
            <el-button size="small" type="primary" @click="wideAddInsRow">+ 新增指令</el-button>
            <el-switch
              v-model="wideDraft.data.used"
              :active-value="1"
              :inactive-value="0"
              active-text="策略启用"
              inactive-text="策略停用"
            />
            <div style="margin-left: auto; display: flex; align-items: center; gap: 6px">
              <span style="font-size: 12px; color: #475569">快速群控:</span>
              <span style="font-size: 12px">起点</span>
              <el-input-number
                v-model="wideBatch.startNo"
                :min="0"
                size="small"
                :controls="false"
                style="width: 56px"
              />
              <span style="font-size: 12px">台数</span>
              <el-input-number
                v-model="wideBatch.count"
                :min="1"
                :max="500"
                size="small"
                :controls="false"
                style="width: 60px"
              />
              <span style="font-size: 12px">错峰ms</span>
              <el-input-number
                v-model="wideBatch.staggerMs"
                :min="0"
                size="small"
                :controls="false"
                style="width: 56px"
              />
              <el-button size="small" type="success" plain @click="wideApplyBatchDispatch">
                批量生成遥调队列
              </el-button>
            </div>
          </div>
          <el-table :data="wideDraft.data.insRows" size="small" border max-height="400">
            <el-table-column label="顺序" width="54">
              <template #default="{ $index }">{{ $index + 1 }}</template>
            </el-table-column>
            <el-table-column label="指令类型" width="124">
              <template #default="{ row }">
                <el-select v-model="row.pointType" size="small">
                  <el-option v-for="opt in POINT_TYPE_OPTIONS" :key="opt.value" :label="opt.label" :value="opt.value" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="目标点号" width="132">
              <template #default="{ row }">
                <div v-if="row.pointType !== 5" style="display: flex; gap: 4px; align-items: center">
                  <el-input v-model="row.pointNo" size="small" style="flex: 1" />
                  <PointPickerPopover
                    :forward-points="forwardPoints"
                    :default-type="row.pointType === 3 || row.pointType === 4 ? 'yk' : 'yc'"
                    mode="no"
                    button-text="点"
                    @select="(noStr) => (row.pointNo = noStr)"
                  />
                </div>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="设定值表达式 / 日志内容 (可用 {V1} {V2} {V3})">
              <template #default="{ row }">
                <el-input v-model="row.content" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="前延时(ms)" width="115">
              <template #default="{ row }">
                <el-input-number v-model="row.intervalBefore" size="small" :min="0" :step="20" style="width: 95px" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" @click="wideDraft.data.insRows?.splice($index, 1)">
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </template>

        <template v-else-if="wideDraft.nodeType === 'point_bundle'">
          <div class="wide-toolbar">
            <el-button size="small" type="primary" @click="wideAddBundleRow">+ 新增测点行</el-button>
          </div>
          <el-table :data="wideDraft.data.bundleItems" size="small" border max-height="380">
            <el-table-column label="变量名 ($)" width="150">
              <template #default="{ row }">
                <el-input v-model="row.alias" size="small" placeholder="如 totalP" />
              </template>
            </el-table-column>
            <el-table-column label="点位类型" width="110">
              <template #default="{ row }">
                <el-select v-model="row.pointType" size="small">
                  <el-option label="遥测 (yc)" value="yc" />
                  <el-option label="遥信 (yx)" value="yx" />
                  <el-option label="电度 (ym)" value="ym" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="转发点号" width="240">
              <template #default="{ row }">
                <el-select
                  v-model="row.pointNo"
                  size="small"
                  filterable
                  allow-create
                  default-first-option
                  style="width: 100%"
                  @change="(v: number) => widePickPoint(row, v)"
                >
                  <el-option
                    v-for="pt in forwardPoints[row.pointType as PointTypeStr] || []"
                    :key="pt.No"
                    :label="`[${row.pointType}:${pt.No}] ${pt.Name}`"
                    :value="pt.No"
                  />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="业务说明">
              <template #default="{ row }">
                <el-input v-model="row.desc" size="small" placeholder="说明" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" @click="wideDraft.data.bundleItems?.splice($index, 1)">
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </template>
      </template>

      <template #footer>
        <el-button size="small" @click="wideEditorVisible = false">取消</el-button>
        <el-button size="small" type="primary" @click="commitWideEditor">保存并应用</el-button>
      </template>
    </el-dialog>

    <!-- 导出 / 预览与原表兼容配置弹框 -->
    <el-dialog v-model="exportDialogVisible" title="逻辑规约配置预览与导出" width="860px" draggable>
      <el-tabs v-model="exportPreviewTab" type="border-card">
        <el-tab-pane label="JSON 配置文件" name="json">
          <div class="export-actions">
            <el-button size="small" @click="copyJson">复制 JSON</el-button>
            <el-button size="small" type="primary" @click="downloadJson(true)">下载完整文件(含图形布局)</el-button>
            <el-button size="small" type="success" @click="downloadJson(false)">仅下载纯规则JSON</el-button>
          </div>
          <pre class="json-preview">{{ formattedExportJson }}</pre>
        </el-tab-pane>
        <el-tab-pane :label="`变量 (${compileResult.ruleFile.variables.length})`" name="vars">
          <el-table :data="compileResult.ruleFile.variables" size="small" border max-height="360">
            <el-table-column prop="name" label="变量名" width="140" />
            <el-table-column prop="expression" label="表达式" />
            <el-table-column prop="description" label="说明" width="160" />
          </el-table>
        </el-tab-pane>
        <el-tab-pane :label="`条件 (${compileResult.ruleFile.conditions.length})`" name="conds">
          <el-table :data="compileResult.ruleFile.conditions" size="small" border max-height="360">
            <el-table-column label="#" width="70">
              <template #default="{ $index }">C{{ $index }}</template>
            </el-table-column>
            <el-table-column prop="content" label="条件表达式" />
            <el-table-column prop="duration" label="持续(ms)" width="100" />
          </el-table>
        </el-tab-pane>
        <el-tab-pane :label="`指令 (${compileResult.ruleFile.instructions.length})`" name="ins">
          <el-table :data="compileResult.ruleFile.instructions" size="small" border max-height="360">
            <el-table-column label="#" width="70">
              <template #default="{ $index }">J{{ $index }}</template>
            </el-table-column>
            <el-table-column prop="point_type" label="类型" width="80" />
            <el-table-column prop="pointNo" label="点号" width="80" />
            <el-table-column prop="content" label="设定值/日志" />
          </el-table>
        </el-tab-pane>
        <el-tab-pane :label="`策略 (${compileResult.ruleFile.configs.length})`" name="cfgs">
          <el-table :data="compileResult.ruleFile.configs" size="small" border max-height="360">
            <el-table-column label="#" width="70">
              <template #default="{ $index }">#{{ $index + 1 }}</template>
            </el-table-column>
            <el-table-column prop="used" label="启用" width="70" />
            <el-table-column prop="conditionLogic" label="触发逻辑" />
            <el-table-column label="执行序列">
              <template #default="{ row }">
                {{
                  row.instructionSequence.length > 6
                    ? `共 ${row.instructionSequence.length} 条指令 (J${row.instructionSequence[0]?.index}..J${row.instructionSequence[row.instructionSequence.length - 1]?.index})`
                    : row.instructionSequence.map((s: any) => `J${s.index}(${s.interval_before}ms)`).join(" → ")
                }}
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { ElMessage } from "element-plus"
import { getAllDeviceFromDB, getAllPointsByTableIdApi, getForwardConfigApi } from "@/api/pskxDB"
import { getPvMockDb } from "@/mock/pvMockStore"
import { isTestMode } from "@/api/config"
import FunctionChipsBar from "./FunctionChipsBar.vue"
import NodeCard from "./NodeCard.vue"
import PointPickerPopover from "./PointPickerPopover.vue"
import PropertyInspector from "./PropertyInspector.vue"
import {
  CATEGORY_META,
  NODE_PALETTE,
  POINT_TYPE_OPTIONS,
  createNodeFromType,
  genId,
  syncNodePortsAndSize
} from "./palette"
import { getAlignedOrthogonalStroke, getDiagonalStrokeWidth, snapOrthogonalAxis } from "./pixelAlign"
import { useCanvasEngine } from "./useCanvasEngine"
import {
  PV_LOGIC_TEMPLATES,
  autoLayoutGraph,
  buildWirePath,
  compileGraphToRuleConfig,
  createSimMemory,
  evaluateGraphSimulation,
  getPortCanvasPos,
  importRuleConfigToGraph
} from "./compiler"
import type {
  BundlePointRow,
  ForwardPointItem,
  ForwardPointsMap,
  LogicNode,
  LogicNodeType,
  LogicRuleFile,
  LogicWire,
  PointTypeStr
} from "./types"

defineOptions({
  name: "logicGraph"
})

const route = useRoute()
const router = useRouter()
const STORAGE_DRAFT_KEY = "pskx_logic_graph_draft_v3"
const STORAGE_PANELS_KEY = "pskx_logic_graph_panels_v1"

const leftCollapsed = ref(false)
const rightCollapsed = ref(false)

function persistPanelPrefs() {
  try {
    localStorage.setItem(STORAGE_PANELS_KEY, JSON.stringify({ left: leftCollapsed.value, right: rightCollapsed.value }))
  } catch {
    // ignore
  }
}

function toggleLeftPanel() {
  leftCollapsed.value = !leftCollapsed.value
  persistPanelPrefs()
}

function toggleRightPanel() {
  rightCollapsed.value = !rightCollapsed.value
  persistPanelPrefs()
}

const ruleSetName = ref("光伏电站AGC群控群调闭环")
const ruleSetVersion = ref("3.0")
const selectedDeviceId = ref<number | undefined>(undefined)
const loadingDevices = ref(false)
const forwardDevices = ref<any[]>([])
const allDevices = ref<any[]>([])
const forwardPoints = reactive<ForwardPointsMap>({ yc: [], yx: [], ym: [], yt: [], yk: [] })

const paletteTab = ref("blocks")
const paletteKeyword = ref("")
const pointTab = ref<PointTypeStr>("yc")
const pointSearch = ref("")

const nodes = ref<LogicNode[]>([])
const wires = ref<LogicWire[]>([])

const canvasContainerRef = ref<HTMLElement | null>(null)
const inspectorRef = ref<InstanceType<typeof PropertyInspector> | null>(null)
const engine = useCanvasEngine(canvasContainerRef, nodes, wires)

const simEnabled = ref(false)
const simTuningVisible = ref(false)
const simOverrides = reactive<Record<string, number>>({})
const simTick = ref(0)
let simTimer: number | null = null
let simMem = createSimMemory()

const showMinimap = ref(true)
const exportDialogVisible = ref(false)
const exportPreviewTab = ref("json")

const wideEditorVisible = ref(false)
const wideDraft = ref<LogicNode | null>(null)
const wideBatch = reactive({
  startNo: 4,
  count: 100,
  staggerMs: 20
})

// 连线悬停详情气泡
const hoveredWireId = ref<string | null>(null)
const wireTooltipPos = reactive({ x: 0, y: 0 })

// 点击引脚连线模式 & 磁吸状态
const clickWireStart = reactive<{ active: boolean; nodeId: string; portId: string; dir: "out" | "in" }>({
  active: false,
  nodeId: "",
  portId: "",
  dir: "out"
})
let portPressClient = { x: 0, y: 0 }

// Spotlight 快速添加浮窗
const spotlight = reactive({
  visible: false,
  vx: 160,
  vy: 120,
  cx: 200,
  cy: 140,
  query: ""
})
const spotlightInputRef = ref<any>(null)

// 右键菜单
const ctxMenu = reactive<{
  visible: boolean
  vx: number
  vy: number
  cx: number
  cy: number
  targetType: "canvas" | "node" | "wire"
  nodeId?: string
  wireId?: string
}>({
  visible: false,
  vx: 0,
  vy: 0,
  cx: 0,
  cy: 0,
  targetType: "canvas"
})

const resizeHandles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"]
let rightMouseStart = { x: 0, y: 0 }

const totalPointCount = computed(
  () => forwardPoints.yc.length + forwardPoints.yx.length + forwardPoints.ym.length + forwardPoints.yk.length
)

const scaledGridSize = computed(() => Math.max(8, engine.config.gridSize * engine.config.zoom))
const gridPatternOffsetX = computed(() => {
  const s = scaledGridSize.value
  return ((engine.config.panOffset.x % s) + s) % s
})
const gridPatternOffsetY = computed(() => {
  const s = scaledGridSize.value
  return ((engine.config.panOffset.y % s) + s) % s
})

const groupedPalette = computed(() => {
  const order = ["starter", "compute", "condition", "gate", "output", "aux", "note"]
  const kw = paletteKeyword.value.trim().toLowerCase()
  return order
    .map((cat) => ({
      category: cat,
      label: CATEGORY_META[cat].label,
      color: CATEGORY_META[cat].color,
      items: NODE_PALETTE.filter(
        (i) =>
          i.category === cat &&
          (!kw ||
            i.title.toLowerCase().includes(kw) ||
            i.desc.toLowerCase().includes(kw) ||
            i.badge.toLowerCase().includes(kw))
      )
    }))
    .filter((g) => g.items.length > 0)
})

const filteredSpotlightItems = computed(() => {
  const kw = spotlight.query.trim().toLowerCase()
  if (!kw) return NODE_PALETTE
  return NODE_PALETTE.filter(
    (i) => i.title.toLowerCase().includes(kw) || i.desc.toLowerCase().includes(kw) || i.badge.toLowerCase().includes(kw)
  )
})

const filteredPalettePoints = computed(() => {
  const list = forwardPoints[pointTab.value] || []
  const kw = pointSearch.value.trim().toLowerCase()
  if (!kw) return list.slice(0, 100)
  return list.filter((p) => String(p.No).includes(kw) || p.Name.toLowerCase().includes(kw)).slice(0, 100)
})

const noteNodes = computed(() => {
  return nodes.value.filter((n) => n.nodeType === "group_note").sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
})

const cardNodes = computed(() => {
  return nodes.value.filter((n) => n.nodeType !== "group_note").sort((a, b) => (a.zIndex || 2) - (b.zIndex || 2))
})

const selectedNodes = computed(() => {
  return nodes.value.filter((n) => engine.selectedNodeIds.value.includes(n.id))
})

const primarySelectedNode = computed(() => {
  if (engine.selectedNodeIds.value.length === 0) return null
  return nodes.value.find((n) => n.id === engine.selectedNodeIds.value[0]) || null
})

const compileResult = computed(() => {
  return compileGraphToRuleConfig(
    nodes.value,
    wires.value,
    {
      ruleSet: ruleSetName.value,
      version: ruleSetVersion.value,
      deviceId: selectedDeviceId.value ?? null,
      gridSize: engine.config.gridSize,
      wireStyle: engine.config.wireStyle,
      zoom: engine.config.zoom,
      panOffset: engine.config.panOffset
    },
    forwardPoints
  )
})

const definedVarNames = computed(() => compileResult.value.ruleFile.variables.map((v) => v.name))

const errorNodeIds = computed(() => {
  const set = new Set<string>()
  compileResult.value.diagnostics.forEach((d) => {
    if (d.level === "error" && d.nodeId) set.add(d.nodeId)
  })
  return set
})

const BESS_SIM_HINTS: Record<string, string> = {
  "[yc:0]": "系统电压(V)",
  "[yc:1]": "系统总功率(kW)",
  "[yc:2]": "系统上限报警值",
  "[yc:3]": "稳定阈值间隔",
  "[yc:4]": "PCS当前功率",
  "[yc:5]": "BMS电池电压(V)",
  "[yc:6]": "BMS电池SOC(%)",
  "[yx:0]": "自动运行总开关",
  "[yx:1]": "进线柜1通讯",
  "[yx:2]": "进线柜2通讯",
  "[yx:3]": "总进线开关合位",
  "[yx:4]": "柴发运行状态",
  "[yx:5]": "并网关闭柴发允许",
  "[yx:6]": "PCS并网运行状态",
  "[yx:7]": "PCS可充可放许可",
  "[yx:8]": "PCS开机状态",
  "[yx:9]": "BMS开机状态",
  "[yx:10]": "BMS通讯正常",
  "[yx:11]": "电压判断(1V/0SOC)",
  "[yx:12]": "分体DCDC开机状态",
  "[yx:13]": "充满仍充关BMS允许"
}

const hasBessFlow = computed(() => nodes.value.some((n) => !n.disabled && n.nodeType === "bms_zone"))

// 解析当前图所引用的所有外部测点（供仿真调参面板直调）
const usedGraphPointTokens = computed(() => {
  const activeNodes = nodes.value.filter((n) => !n.disabled && n.nodeType !== "group_note")
  const text = `${JSON.stringify(compileResult.value.ruleFile)} ${JSON.stringify(activeNodes)}`
  const matches = text.match(/\[(yc|yx|ym|yt|yk):(\d+)\]/g) || []
  const unique = Array.from(new Set(matches))
  const order: Record<string, number> = { yc: 0, yx: 1, ym: 2, yk: 3, yt: 4 }
  return unique
    .map((tok) => {
      const [, tp, noStr] = tok.match(/\[(yc|yx|ym|yt|yk):(\d+)\]/) || []
      const no = Number(noStr)
      const pt = (forwardPoints[tp as PointTypeStr] || []).find((p) => p.No === no)
      const fallbackHint = hasBessFlow.value ? BESS_SIM_HINTS[tok] : undefined
      return { token: tok, tp: tp as PointTypeStr, no, label: pt?.Name || fallbackHint || tok }
    })
    .sort((a, b) => (order[a.tp] ?? 9) - (order[b.tp] ?? 9) || a.no - b.no)
    .slice(0, 40)
})

function lookupBasePointVal(tp: string, no: number): number {
  if (isTestMode()) {
    const db = getPvMockDb()
    const devId = selectedDeviceId.value
    const fwd = devId ? db.forwardConfigs[devId] : undefined
    if (fwd) {
      if (tp === "yc") {
        const item = fwd.zfyc.find((f) => f.转发遥测号 === no)
        if (item) {
          const raw = db.rtdbPoints[String(item.来源装置号)]?.[`yc_${item.来源遥测号}`]?.val ?? 0
          return Number((raw * (item.转发系数 || 1)).toFixed(2))
        }
      } else if (tp === "yx") {
        const item = fwd.zfyx.find((f) => f.转发遥信号 === no)
        if (item) {
          const raw = db.rtdbPoints[String(item.来源装置号)]?.[`yx_${item.来源遥信号}`]?.val ?? 0
          return item.是否取反 ? (raw ? 0 : 1) : raw
        }
      } else if (tp === "ym" && Array.isArray(fwd.zfdd)) {
        const item = fwd.zfdd.find((f) => f.转发电度号 === no)
        if (item) {
          return db.rtdbPoints[String(item.来源装置号)]?.[`ym_${item.来源电度号}`]?.val ?? 0
        }
      } else if ((tp === "yk" || tp === "yt") && Array.isArray(fwd.zfyk)) {
        const item = fwd.zfyk.find((f) => f.转发遥控号 === no)
        if (item) {
          return db.rtdbPoints[String(item.来源装置号)]?.[`yk_${item.来源遥控号}`]?.val ?? 0
        }
      }
    }
    const fallbackRaw = db.rtdbPoints["1"]?.[`${tp}_${no}`]?.val
    if (fallbackRaw !== undefined) return fallbackRaw
  }
  if (hasBessFlow.value) {
    if (tp === "yx") {
      if (no === 4) return 0 // 柴发默认停机，正常并网顺流进入步骤4~7
      return 1
    }
    if (no === 0) return 385
    if (no === 1) return 1940
    if (no === 2) return 2000
    if (no === 3) return 50
    if (no === 4) return 1950
    if (no === 5) return 750
    if (no === 6) return 55
  }
  if (tp === "yx") return 1
  if (no === 4 || no === 8) return 50.06
  if (no === 3) return 36.4
  if (no === 5) return 68
  return 240 + (no % 5) * 40
}

function getEffectivePointVal(tp: string, no: number): number {
  const key = `[${tp}:${no}]`
  if (Object.prototype.hasOwnProperty.call(simOverrides, key)) {
    return simOverrides[key]
  }
  return lookupBasePointVal(tp, no)
}

function setSimOverride(token: string, val: number) {
  simOverrides[token] = val
}

function resetSimOverrides() {
  for (const k of Object.keys(simOverrides)) {
    delete simOverrides[k]
  }
  simMem = createSimMemory()
}

function getSliderRange(tp: string, no: number): { min: number; max: number; step: number } {
  const cur = getEffectivePointVal(tp, no)
  const tok = `[${tp}:${no}]`
  const bmsVoltUsed = nodes.value.some((n) => !n.disabled && n.nodeType === "bms_zone" && n.data.bmsVoltToken === tok)
  const bmsSocUsed = nodes.value.some((n) => !n.disabled && n.nodeType === "bms_zone" && n.data.bmsSocToken === tok)
  const dbPcsUsed = nodes.value.some(
    (n) => !n.disabled && n.nodeType === "deadband_ctrl" && n.data.dbCurrPcsExpr === tok
  )
  const dbMarginUsed = nodes.value.some(
    (n) => !n.disabled && n.nodeType === "deadband_ctrl" && n.data.dbMarginExpr === tok
  )
  const ptName = (forwardPoints[tp as PointTypeStr] || []).find((p) => p.No === no)?.Name || ""

  if (bmsVoltUsed || cur >= 550 || ptName.includes("电池电压") || ptName.includes("BMS电压")) {
    return { min: 550, max: 900, step: 5 }
  }
  if (bmsSocUsed || ptName.includes("SOC")) {
    return { min: 0, max: 100, step: 1 }
  }
  if (dbPcsUsed) {
    return { min: -600, max: 2500, step: 5 }
  }
  if (dbMarginUsed) {
    return { min: 0, max: 300, step: 5 }
  }
  if (hasBessFlow.value && no === 0) {
    return { min: 0, max: 500, step: 5 }
  }
  if (no === 4 || (cur >= 45 && cur <= 55)) return { min: 48, max: 52, step: 0.02 }
  if (no === 3 || (cur >= 30 && cur <= 42)) return { min: 25, max: 45, step: 0.2 }
  if (no === 5 || (cur >= 0 && cur <= 100 && no !== 0)) return { min: 0, max: 100, step: 1 }
  return { min: Math.min(0, Math.floor(cur - 100)), max: Math.max(2500, Math.ceil(cur * 1.5)), step: 10 }
}

function randomizeSimOverrides() {
  for (const pt of usedGraphPointTokens.value) {
    if (pt.tp === "yx") {
      setSimOverride(pt.token, Math.random() > 0.4 ? 1 : 0)
    } else {
      const r = getSliderRange(pt.tp, pt.no)
      const val = r.min + Math.random() * (r.max - r.min)
      setSimOverride(pt.token, Number(val.toFixed(r.step < 1 ? 2 : 0)))
    }
  }
}

const simResult = computed(() => {
  if (!simEnabled.value) return null
  void simTick.value
  return evaluateGraphSimulation(nodes.value, wires.value, compileResult.value, getEffectivePointVal, simMem)
})

const diagonalStrokeWidth = computed(() => getDiagonalStrokeWidth(2, engine.config.zoom))
const orthoStrokeWidth = computed(() => getAlignedOrthogonalStroke(1, engine.config.zoom))

const SIGNAL_COLORS: Record<string, string> = {
  value: "#3b82f6",
  bool: "#d97706",
  action: "#dc2626",
  any: "#0f766e"
}

const renderedWires = computed(() => {
  const nodeMap = new Map<string, LogicNode>()
  nodes.value.forEach((n) => nodeMap.set(n.id, n))
  const selSet = new Set(engine.selectedNodeIds.value)
  const hasFocusWire = Boolean(hoveredWireId.value || engine.selectedWireId.value)

  const rawItems = wires.value
    .map((w) => {
      const fromNode = nodeMap.get(w.fromNodeId)
      const toNode = nodeMap.get(w.toNodeId)
      if (!fromNode || !toNode) return null
      const p1 = getPortCanvasPos(fromNode, w.fromPortId, "out", engine.getNodeRenderPos(fromNode))
      const p2 = getPortCanvasPos(toNode, w.toPortId, "in", engine.getNodeRenderPos(toNode))
      return { w, fromNode, toNode, p1, p2 }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)

  // 正交折线按列通道自动分道错开，避免同一纵向通道重叠看不清起止点
  const laneGroups = new Map<number, typeof rawItems>()
  if (engine.config.wireStyle === "orthogonal") {
    for (const item of rawItems) {
      if (item.p2.x - item.p1.x >= 28) {
        const bucket = Math.round((item.p1.x + item.p2.x) / 2 / 24)
        const list = laneGroups.get(bucket) || []
        list.push(item)
        laneGroups.set(bucket, list)
      }
    }
  }
  const laneOffsetMap = new Map<string, number>()
  for (const list of laneGroups.values()) {
    if (list.length <= 1) continue
    list.sort((a, b) => a.p1.y - b.p1.y || a.p2.y - b.p2.y)
    const midIdx = (list.length - 1) / 2
    list.forEach((item, idx) => {
      laneOffsetMap.set(item.w.id, Math.round((idx - midIdx) * 12))
    })
  }

  return rawItems
    .map(({ w, fromNode, toNode, p1, p2 }) => {
      const laneOffset = laneOffsetMap.get(w.id) || 0
      const { d, midX, midY } = buildWirePath(p1, p2, engine.config.wireStyle, laneOffset)

      const detail = compileResult.value.wireDetails[w.id]
      const dataType = detail?.dataType || "value"
      const isSelected = engine.selectedWireId.value === w.id
      const isHovered = hoveredWireId.value === w.id
      const isFocused = isSelected || isHovered
      const isActive = Boolean(simResult.value?.activeWires.has(w.id))
      const connectedToSelected = selSet.has(w.fromNodeId) || selSet.has(w.toNodeId)
      const isDimmed =
        (hasFocusWire && !isFocused) ||
        (!hasFocusWire && selSet.size > 0 && !connectedToSelected) ||
        Boolean(fromNode.disabled || toNode.disabled)

      const strokeColor = isSelected
        ? "#1d4ed8"
        : isActive
          ? "#16a34a"
          : isHovered
            ? "#0f172a"
            : SIGNAL_COLORS[dataType] || "#3b82f6"

      const markerEnd = isSelected
        ? "url(#wire-arrow-selected)"
        : isActive
          ? "url(#wire-arrow-active)"
          : dataType === "bool"
            ? "url(#wire-arrow-bool)"
            : dataType === "action"
              ? "url(#wire-arrow-action)"
              : "url(#wire-arrow-value)"

      const baseWeight = isFocused ? 2.8 : connectedToSelected ? 2.2 : 1.75
      return {
        id: w.id,
        d,
        p1x: p1.x,
        p1y: p1.y,
        midX,
        midY,
        label: compileResult.value.wireLabels[w.id] || "",
        isSelected,
        isFocused,
        isActive,
        strokeOpacity: isFocused ? 1 : isDimmed ? 0.16 : 0.88,
        strokeColor,
        markerEnd,
        strokeWidth:
          engine.config.wireStyle === "orthogonal"
            ? getAlignedOrthogonalStroke(baseWeight, engine.config.zoom)
            : getDiagonalStrokeWidth(baseWeight, engine.config.zoom)
      }
    })
    .sort((a, b) => Number(a.isFocused) - Number(b.isFocused))
})

const hoveredWireDetail = computed(() => {
  if (!hoveredWireId.value) return null
  return compileResult.value.wireDetails[hoveredWireId.value] || null
})

const hoveredWireSimVal = computed(() => {
  if (!hoveredWireId.value || !simResult.value) return undefined
  return simResult.value.wireValues[hoveredWireId.value]
})

// 磁吸目标端口计算（拖拽连线或点击连线时生效）
const snapTargetPort = computed(() => {
  const active = engine.wireDraft.active || clickWireStart.active
  if (!active) return null
  const srcNodeId = engine.wireDraft.active ? engine.wireDraft.nodeId : clickWireStart.nodeId
  const srcDir = engine.wireDraft.active ? engine.wireDraft.dir : clickWireStart.dir
  const targetDir: "in" | "out" = srcDir === "out" ? "in" : "out"
  const cursor = engine.wireDraft.active
    ? { x: engine.wireDraft.endX, y: engine.wireDraft.endY }
    : engine.mouseCanvasPos.value

  const snapRadius = 24 / engine.config.zoom
  let best: { nodeId: string; portId: string; dir: "in" | "out"; x: number; y: number; dist: number } | null = null

  for (const node of nodes.value) {
    if (node.id === srcNodeId || node.nodeType === "group_note") continue
    const list = targetDir === "in" ? node.inputs : node.outputs
    for (const p of list) {
      const pos = getPortCanvasPos(node, p.id, targetDir, engine.getNodeRenderPos(node))
      const dist = Math.hypot(pos.x - cursor.x, pos.y - cursor.y)
      if (dist <= snapRadius && (!best || dist < best.dist)) {
        best = { nodeId: node.id, portId: p.id, dir: targetDir, x: pos.x, y: pos.y, dist }
      }
    }
  }
  return best
})

const activeWirePreview = computed(() => {
  if (engine.wireDraft.active) {
    const endPt = snapTargetPort.value
      ? { x: snapTargetPort.value.x, y: snapTargetPort.value.y }
      : { x: engine.wireDraft.endX, y: engine.wireDraft.endY }
    const startPt = { x: engine.wireDraft.startX, y: engine.wireDraft.startY }
    const p1 = engine.wireDraft.dir === "out" ? startPt : endPt
    const p2 = engine.wireDraft.dir === "out" ? endPt : startPt
    return buildWirePath(p1, p2, engine.config.wireStyle).d
  }
  if (clickWireStart.active) {
    const srcNode = nodes.value.find((n) => n.id === clickWireStart.nodeId)
    if (!srcNode) return ""
    const startPt = getPortCanvasPos(
      srcNode,
      clickWireStart.portId,
      clickWireStart.dir,
      engine.getNodeRenderPos(srcNode)
    )
    const endPt = snapTargetPort.value
      ? { x: snapTargetPort.value.x, y: snapTargetPort.value.y }
      : engine.mouseCanvasPos.value
    const p1 = clickWireStart.dir === "out" ? startPt : endPt
    const p2 = clickWireStart.dir === "out" ? endPt : startPt
    return buildWirePath(p1, p2, engine.config.wireStyle).d
  }
  return ""
})

const alignedSnapGuides = computed(() => {
  const b = engine.getVisibleCanvasBounds()
  return engine.snapGuides.value.map((g) => {
    if (g.orientation === "v") {
      const x = snapOrthogonalAxis(g.pos, 1, engine.config.zoom)
      return { x1: x, y1: b.minY, x2: x, y2: b.maxY }
    }
    const y = snapOrthogonalAxis(g.pos, 1, engine.config.zoom)
    return { x1: b.minX, y1: y, x2: b.maxX, y2: y }
  })
})

const minimapData = computed(() => {
  let minX = -100
  let minY = -100
  let maxX = 1100
  let maxY = 700
  for (const n of nodes.value) {
    minX = Math.min(minX, n.x - 80)
    minY = Math.min(minY, n.y - 80)
    maxX = Math.max(maxX, n.x + n.width + 80)
    maxY = Math.max(maxY, n.y + n.height + 80)
  }
  const b = engine.getVisibleCanvasBounds()
  const vpW = Math.max(300, b.maxX - b.minX - 400)
  const vpH = Math.max(200, b.maxY - b.minY - 400)
  const vpX = b.minX + 200
  const vpY = b.minY + 200

  minX = Math.min(minX, vpX - 40)
  minY = Math.min(minY, vpY - 40)
  maxX = Math.max(maxX, vpX + vpW + 40)
  maxY = Math.max(maxY, vpY + vpH + 40)

  const selSet = new Set(engine.selectedNodeIds.value)
  return {
    minX,
    minY,
    w: maxX - minX,
    h: maxY - minY,
    viewBox: `${minX} ${minY} ${maxX - minX} ${maxY - minY}`,
    rects: nodes.value.map((n) => ({
      id: n.id,
      x: n.x,
      y: n.y,
      w: n.width,
      h: n.height,
      selected: selSet.has(n.id),
      isNote: n.nodeType === "group_note"
    })),
    vp: { x: vpX, y: vpY, w: vpW, h: vpH }
  }
})

function onMinimapClick(e: MouseEvent) {
  const svg = (e.currentTarget as HTMLElement).querySelector("svg")
  if (!svg) return
  const rect = svg.getBoundingClientRect()
  const rx = (e.clientX - rect.left) / rect.width
  const ry = (e.clientY - rect.top) / rect.height
  const targetX = minimapData.value.minX + rx * minimapData.value.w
  const targetY = minimapData.value.minY + ry * minimapData.value.h
  engine.panToCanvasPoint(targetX, targetY)
}

function getNodeDomStyle(node: LogicNode) {
  const pos = engine.getNodeRenderPos(node)
  return {
    left: `${pos.x}px`,
    top: `${pos.y}px`,
    width: `${node.width}px`,
    height: `${node.height}px`,
    zIndex: node.nodeType === "group_note" ? 1 : node.zIndex || 4
  }
}

function saveLocalDraft() {
  try {
    localStorage.setItem(
      STORAGE_DRAFT_KEY,
      JSON.stringify({
        ruleSet: ruleSetName.value,
        version: ruleSetVersion.value,
        deviceId: selectedDeviceId.value,
        nodes: nodes.value,
        wires: wires.value
      })
    )
  } catch {
    // ignore storage errors
  }
}

function getViewportCenterCanvasPos(w: number, h: number) {
  const el = canvasContainerRef.value
  if (!el) return { x: 200, y: 140 }
  const rect = el.getBoundingClientRect()
  const cx = (rect.width / 2 - engine.config.panOffset.x) / engine.config.zoom - w / 2
  const cy = (rect.height / 2 - engine.config.panOffset.y) / engine.config.zoom - h / 2
  return { x: Math.round(cx), y: Math.round(cy) }
}

function addNodeAtCenter(nodeType: LogicNodeType) {
  inspectorRef.value?.commitIfDirty()
  const tpl = NODE_PALETTE.find((i) => i.nodeType === nodeType) || NODE_PALETTE[0]
  const offset = (nodes.value.length % 5) * 20
  const pos = getViewportCenterCanvasPos(tpl.width, tpl.height)
  const node = createNodeFromType(nodeType, pos.x + offset, pos.y + offset)
  nodes.value.push(node)
  engine.selectedNodeIds.value = [node.id]
  engine.recordHistory()
  saveLocalDraft()
}

function openSpotlightAt(clientX?: number, clientY?: number) {
  const el = canvasContainerRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const vx =
    clientX !== undefined ? Math.min(rect.width - 330, Math.max(12, clientX - rect.left)) : rect.width / 2 - 160
  const vy = clientY !== undefined ? Math.min(rect.height - 290, Math.max(12, clientY - rect.top)) : 70
  const cPos =
    clientX !== undefined && clientY !== undefined
      ? engine.clientToCanvas(clientX, clientY)
      : getViewportCenterCanvasPos(240, 120)
  spotlight.vx = vx
  spotlight.vy = vy
  spotlight.cx = Math.round(cPos.x)
  spotlight.cy = Math.round(cPos.y)
  spotlight.query = ""
  spotlight.visible = true
  nextTick(() => spotlightInputRef.value?.focus?.())
}

function insertFromSpotlight(nodeType: LogicNodeType) {
  const tpl = NODE_PALETTE.find((i) => i.nodeType === nodeType) || NODE_PALETTE[0]
  const node = createNodeFromType(nodeType, spotlight.cx - tpl.width / 2, spotlight.cy - tpl.height / 2)
  nodes.value.push(node)
  engine.selectedNodeIds.value = [node.id]
  spotlight.visible = false
  engine.recordHistory()
  saveLocalDraft()
}

function confirmSpotlightFirst() {
  const first = filteredSpotlightItems.value[0]
  if (first) insertFromSpotlight(first.nodeType)
}

function onPointClickSmart(tp: PointTypeStr, pt: ForwardPointItem) {
  inspectorRef.value?.commitIfDirty()
  const sel = primarySelectedNode.value
  const token = `[${tp}:${pt.No}]`

  if (sel) {
    if (sel.nodeType === "calc_block") {
      if (!sel.data.calcRows) sel.data.calcRows = []
      sel.data.calcRows.push({
        varName: `${tp}${pt.No}`,
        expression: token,
        desc: pt.Name
      })
      syncNodePortsAndSize(sel)
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已注入公式块: $${tp}${pt.No} = ${token}`)
      return
    }
    if (sel.nodeType === "cond_matrix") {
      if (!sel.data.condRows) sel.data.condRows = []
      sel.data.condRows.push({
        label: pt.Name.slice(0, 14),
        content: tp === "yx" ? `${token} == 1` : `${token} > 0`,
        isbool: tp === "yx" ? 1 : 0,
        duration: 500,
        iskeep: 1
      })
      syncNodePortsAndSize(sel)
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已追加判据: ${pt.Name}`)
      return
    }
    if (sel.nodeType === "dispatch_exec") {
      if (!sel.data.insRows) sel.data.insRows = []
      sel.data.insRows.push({
        label: pt.Name.slice(0, 14),
        pointType: tp === "yk" || tp === "yt" ? 4 : tp === "yx" ? 1 : 0,
        pointNo: String(pt.No),
        content: "{V1}",
        intervalBefore: 0,
        intervalAfter: 0
      })
      syncNodePortsAndSize(sel)
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已追加执行指令: 点${pt.No} (${pt.Name})`)
      return
    }
    if (sel.nodeType === "hysteresis_cmp") {
      sel.data.hystInputDefault = token
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定滞回测点: ${token}`)
      return
    }
    if (sel.nodeType === "droop_curve") {
      sel.data.droopMeasDefault = token
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定下垂实测点: ${token}`)
      return
    }
    if (sel.nodeType === "event_if_then") {
      sel.data.ifPointToken = token
      if (tp === "yx") {
        sel.data.ifOp = "=="
        sel.data.ifThreshold = "1"
      }
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定判断点: ${token}`)
      return
    }
    if (sel.nodeType === "state_flipflop") {
      sel.data.latchPointToken = token
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定记忆监测点: ${token}`)
      return
    }
    if (sel.nodeType === "watchdog_heartbeat") {
      sel.data.wdPointToken = token
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定哨兵监测点: ${token}`)
      return
    }
    if (sel.nodeType === "math_scale") {
      sel.data.scaleInDefault = token
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定缩放输入点: ${token}`)
      return
    }
    if (sel.nodeType === "edge_pulse") {
      sel.data.pulsePointToken = token
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定变化侦测点: ${token}`)
      return
    }
    if (sel.nodeType === "lookup_curve") {
      sel.data.lookupXDefault = token
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定曲线输入 X: ${token}`)
      return
    }
    if (sel.nodeType === "branch_gate") {
      if (!sel.data.branchCondRows) sel.data.branchCondRows = []
      sel.data.branchCondRows.push({
        label: pt.Name.slice(0, 14),
        content: tp === "yx" ? `${token} == 1` : `${token} > 0`,
        isbool: tp === "yx" ? 1 : 0,
        duration: 200,
        iskeep: 1
      })
      syncNodePortsAndSize(sel)
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已追加分流判据: ${pt.Name}`)
      return
    }
    if (sel.nodeType === "deadband_ctrl") {
      sel.data.dbSysPoint = token
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定死区调功系统测点: ${token}`)
      return
    }
    if (sel.nodeType === "bms_zone") {
      if (tp === "yx") {
        sel.data.bmsModeSwitchExpr = `${token} == 1`
      } else if (pt.Name.toUpperCase().includes("SOC") || pt.Name.includes("电量")) {
        sel.data.bmsSocToken = token
      } else {
        sel.data.bmsVoltToken = token
      }
      engine.recordHistory()
      saveLocalDraft()
      ElMessage.success(`已绑定 BMS 测点: ${token}`)
      return
    }
  }

  const pos = getViewportCenterCanvasPos(208, 80)
  const offset = (nodes.value.length % 5) * 16
  const node = createNodeFromType(
    "point_ref",
    pos.x + offset,
    pos.y + offset,
    { pointType: tp, pointNo: pt.No },
    pt.Name
  )
  nodes.value.push(node)
  engine.selectedNodeIds.value = [node.id]
  engine.recordHistory()
  saveLocalDraft()
}

function onPaletteDragStart(e: DragEvent, nodeType: LogicNodeType) {
  e.dataTransfer?.setData("logic/node-type", nodeType)
}

function onPointDragStart(e: DragEvent, tp: PointTypeStr, pt: ForwardPointItem) {
  e.dataTransfer?.setData("logic/point", JSON.stringify({ tp, no: pt.No, name: pt.Name }))
}

function onCanvasDrop(e: DragEvent) {
  inspectorRef.value?.commitIfDirty()
  const pt = engine.clientToCanvas(e.clientX, e.clientY)
  const nodeType = e.dataTransfer?.getData("logic/node-type") as LogicNodeType | undefined
  if (nodeType) {
    const tpl = NODE_PALETTE.find((i) => i.nodeType === nodeType)
    const node = createNodeFromType(nodeType, pt.x - (tpl?.width || 240) / 2, pt.y - (tpl?.height || 120) / 2)
    nodes.value.push(node)
    engine.selectedNodeIds.value = [node.id]
    engine.recordHistory()
    saveLocalDraft()
    return
  }

  const pointRaw = e.dataTransfer?.getData("logic/point")
  if (pointRaw) {
    try {
      const parsed = JSON.parse(pointRaw) as { tp: PointTypeStr; no: number; name: string }
      const node = createNodeFromType(
        "point_ref",
        pt.x - 104,
        pt.y - 40,
        { pointType: parsed.tp, pointNo: parsed.no },
        parsed.name
      )
      nodes.value.push(node)
      engine.selectedNodeIds.value = [node.id]
      engine.recordHistory()
      saveLocalDraft()
    } catch {
      // ignore invalid drag payload
    }
  }
}

function onViewportMouseDown(e: MouseEvent) {
  ctxMenu.visible = false
  spotlight.visible = false
  if (clickWireStart.active && e.button === 0) {
    clickWireStart.active = false
  }
  if (e.button === 2) {
    rightMouseStart = { x: e.clientX, y: e.clientY }
  }
  inspectorRef.value?.commitIfDirty()
  engine.onStageMouseDown(e)
}

function onViewportDblClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null
  if (target?.closest(".component-node") || target?.closest(".wire-group")) return
  openSpotlightAt(e.clientX, e.clientY)
}

function onViewportContextMenu(e: MouseEvent) {
  e.preventDefault()
  if (Math.hypot(e.clientX - rightMouseStart.x, e.clientY - rightMouseStart.y) > 4) return
  const el = canvasContainerRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const cPos = engine.clientToCanvas(e.clientX, e.clientY)
  ctxMenu.targetType = "canvas"
  ctxMenu.nodeId = undefined
  ctxMenu.wireId = undefined
  ctxMenu.vx = Math.min(rect.width - 170, Math.max(8, e.clientX - rect.left))
  ctxMenu.vy = Math.min(rect.height - 140, Math.max(8, e.clientY - rect.top))
  ctxMenu.cx = cPos.x
  ctxMenu.cy = cPos.y
  ctxMenu.visible = true
}

function onNodeContextMenu(e: MouseEvent, node: LogicNode) {
  if (Math.hypot(e.clientX - rightMouseStart.x, e.clientY - rightMouseStart.y) > 4) return
  const el = canvasContainerRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  engine.selectedNodeIds.value = [node.id]
  ctxMenu.targetType = "node"
  ctxMenu.nodeId = node.id
  ctxMenu.wireId = undefined
  ctxMenu.vx = Math.min(rect.width - 180, Math.max(8, e.clientX - rect.left))
  ctxMenu.vy = Math.min(rect.height - 150, Math.max(8, e.clientY - rect.top))
  ctxMenu.visible = true
}

function onWireContextMenu(e: MouseEvent, wireId: string) {
  const el = canvasContainerRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  selectWire(wireId)
  ctxMenu.targetType = "wire"
  ctxMenu.wireId = wireId
  ctxMenu.nodeId = undefined
  ctxMenu.vx = Math.min(rect.width - 160, Math.max(8, e.clientX - rect.left))
  ctxMenu.vy = Math.min(rect.height - 80, Math.max(8, e.clientY - rect.top))
  ctxMenu.visible = true
}

const ctxNodeSupportsWide = computed(() => {
  const n = nodes.value.find((item) => item.id === ctxMenu.nodeId)
  return Boolean(
    n &&
      ["point_bundle", "calc_block", "cond_matrix", "dispatch_exec", "time_schedule", "selector_mux"].includes(
        n.nodeType
      )
  )
})

function ctxToggleBypass() {
  const n = nodes.value.find((item) => item.id === ctxMenu.nodeId)
  if (n) {
    n.disabled = !n.disabled
    engine.recordHistory()
    saveLocalDraft()
  }
  ctxMenu.visible = false
}

function ctxDuplicateNode() {
  if (ctxMenu.nodeId) {
    engine.selectedNodeIds.value = [ctxMenu.nodeId]
    engine.duplicateSelection()
    saveLocalDraft()
  }
  ctxMenu.visible = false
}

function ctxOpenWide() {
  if (ctxMenu.nodeId) openWideEditor(ctxMenu.nodeId)
  ctxMenu.visible = false
}

function ctxDeleteNode() {
  if (ctxMenu.nodeId) {
    engine.selectedNodeIds.value = [ctxMenu.nodeId]
    deleteSelection()
  }
  ctxMenu.visible = false
}

function ctxDeleteWire() {
  if (ctxMenu.wireId) {
    engine.selectedWireId.value = ctxMenu.wireId
    deleteSelection()
  }
  ctxMenu.visible = false
}

function ctxOpenSpotlightHere() {
  const el = canvasContainerRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  openSpotlightAt(rect.left + ctxMenu.vx, rect.top + ctxMenu.vy)
  ctxMenu.visible = false
}

function runAutoLayoutAndCloseCtx() {
  runAutoLayout()
  ctxMenu.visible = false
}

function fitContentAndCloseCtx() {
  engine.fitToContent()
  ctxMenu.visible = false
}

function onNodeCardMouseDown(e: MouseEvent, node: LogicNode) {
  ctxMenu.visible = false
  spotlight.visible = false
  if (e.button === 2) {
    rightMouseStart = { x: e.clientX, y: e.clientY }
  }
  inspectorRef.value?.commitIfDirty()
  engine.onNodeMouseDown(e, node)
}

function connectPorts(fromNodeId: string, fromPortId: string, toNodeId: string, toPortId: string) {
  if (fromNodeId === toNodeId) return
  const targetNode = nodes.value.find((n) => n.id === toNodeId)
  if (!targetNode) return

  const existsSame = wires.value.some(
    (w) =>
      w.fromNodeId === fromNodeId && w.fromPortId === fromPortId && w.toNodeId === toNodeId && w.toPortId === toPortId
  )
  if (existsSame) return

  if (targetNode.nodeType !== "logic_gate" && targetNode.nodeType !== "strategy_seq" && toPortId !== "trig") {
    wires.value = wires.value.filter((w) => !(w.toNodeId === toNodeId && w.toPortId === toPortId))
  }

  wires.value.push({
    id: genId("w"),
    fromNodeId,
    fromPortId,
    toNodeId,
    toPortId
  })
  engine.recordHistory()
  saveLocalDraft()
}

function onNodePortMouseDown(e: MouseEvent, node: LogicNode, portId: string, dir: "out" | "in") {
  ctxMenu.visible = false
  if (clickWireStart.active) {
    if (clickWireStart.nodeId !== node.id && clickWireStart.dir !== dir) {
      const fromNodeId = clickWireStart.dir === "out" ? clickWireStart.nodeId : node.id
      const fromPortId = clickWireStart.dir === "out" ? clickWireStart.portId : portId
      const toNodeId = clickWireStart.dir === "in" ? clickWireStart.nodeId : node.id
      const toPortId = clickWireStart.dir === "in" ? clickWireStart.portId : portId
      connectPorts(fromNodeId, fromPortId, toNodeId, toPortId)
      clickWireStart.active = false
      return
    }
    clickWireStart.active = false
  }

  portPressClient = { x: e.clientX, y: e.clientY }
  const pos = getPortCanvasPos(node, portId, dir, engine.getNodeRenderPos(node))
  engine.onPortMouseDown(e, node, portId, dir, pos)
}

function selectWire(wireId: string) {
  inspectorRef.value?.commitIfDirty()
  engine.selectedNodeIds.value = []
  engine.selectedWireId.value = wireId
}

function deleteWireById(wireId: string) {
  wires.value = wires.value.filter((w) => w.id !== wireId)
  if (engine.selectedWireId.value === wireId) {
    engine.selectedWireId.value = null
  }
  if (hoveredWireId.value === wireId) {
    hoveredWireId.value = null
  }
  engine.recordHistory()
  saveLocalDraft()
}

function cancelClickWire() {
  clickWireStart.active = false
}

function onWireMouseEnter(e: MouseEvent, wireId: string) {
  hoveredWireId.value = wireId
  updateWireTooltipPos(e)
}

function onWireMouseMove(e: MouseEvent) {
  if (hoveredWireId.value) updateWireTooltipPos(e)
}

function onWireMouseLeave() {
  hoveredWireId.value = null
}

function updateWireTooltipPos(e: MouseEvent) {
  const el = canvasContainerRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  wireTooltipPos.x = Math.min(rect.width - 280, Math.max(12, e.clientX - rect.left + 14))
  wireTooltipPos.y = Math.min(rect.height - 96, Math.max(12, e.clientY - rect.top - 16))
}

function pruneDanglingWires(node: LogicNode) {
  const validIn = new Set(node.inputs.map((p) => p.id))
  const validOut = new Set(node.outputs.map((p) => p.id))
  wires.value = wires.value.filter((w) => {
    if (w.fromNodeId === node.id && !validOut.has(w.fromPortId)) return false
    if (w.toNodeId === node.id && !validIn.has(w.toPortId)) return false
    return true
  })
}

function onInspectorCommit(updated: LogicNode) {
  const idx = nodes.value.findIndex((n) => n.id === updated.id)
  if (idx >= 0) {
    const synced = syncNodePortsAndSize(updated)
    nodes.value[idx] = synced
    pruneDanglingWires(synced)
    engine.recordHistory()
    saveLocalDraft()
  }
}

function alignAndSave(mode: "left" | "hcenter" | "top" | "vcenter" | "vdist" | "hdist") {
  engine.alignSelection(mode)
  saveLocalDraft()
}

function openWideEditor(nodeId: string) {
  inspectorRef.value?.commitIfDirty()
  const found = nodes.value.find((n) => n.id === nodeId)
  if (!found) return
  if (
    !["point_bundle", "calc_block", "cond_matrix", "dispatch_exec", "time_schedule", "selector_mux"].includes(
      found.nodeType
    )
  ) {
    engine.selectedNodeIds.value = [found.id]
    if (rightCollapsed.value) {
      rightCollapsed.value = false
      persistPanelPrefs()
    }
    return
  }
  wideDraft.value = JSON.parse(JSON.stringify(found)) as LogicNode
  wideEditorVisible.value = true
}

function wideAddBundleRow() {
  if (!wideDraft.value) return
  if (!wideDraft.value.data.bundleItems) wideDraft.value.data.bundleItems = []
  const n = wideDraft.value.data.bundleItems.length + 1
  wideDraft.value.data.bundleItems.push({ alias: `p${n}`, pointType: "yc", pointNo: n - 1, desc: "" })
}

function widePickPoint(row: BundlePointRow, no: number) {
  const found = (forwardPoints[row.pointType] || []).find((p) => p.No === Number(no))
  if (found) row.desc = found.Name
}

function wideAddCalcRow() {
  if (!wideDraft.value) return
  if (!wideDraft.value.data.calcRows) wideDraft.value.data.calcRows = []
  const n = wideDraft.value.data.calcRows.length + 1
  wideDraft.value.data.calcRows.push({ varName: `val${n}`, expression: "[yc:0]", desc: "" })
}

function wideInsertSumRow() {
  if (!wideDraft.value) return
  if (!wideDraft.value.data.calcRows) wideDraft.value.data.calcRows = []
  const n = wideDraft.value.data.calcRows.length + 1
  wideDraft.value.data.calcRows.push({
    varName: `sumVal${n}`,
    expression: "SUM(0, 10, 29)",
    desc: "20台逆变器区间汇总"
  })
}

function wideAddSchedRow() {
  if (!wideDraft.value) return
  if (!wideDraft.value.data.schedRows) wideDraft.value.data.schedRows = []
  const n = wideDraft.value.data.schedRows.length + 1
  wideDraft.value.data.schedRows.push({ label: `分段${n}`, condExpr: "[yc:6] > 1000", outputExpr: "500" })
}

function wideAddMuxRow() {
  if (!wideDraft.value) return
  if (!wideDraft.value.data.muxBranches) wideDraft.value.data.muxBranches = []
  const n = wideDraft.value.data.muxBranches.length + 1
  wideDraft.value.data.muxBranches.push({ label: `分支${n}`, condExpr: "[yx:1] == 1", valExpr: "{v1}" })
}

function wideAddCondRow() {
  if (!wideDraft.value) return
  if (!wideDraft.value.data.condRows) wideDraft.value.data.condRows = []
  const n = wideDraft.value.data.condRows.length + 1
  wideDraft.value.data.condRows.push({ label: `条件${n}`, content: "[yx:0] == 1", isbool: 1, duration: 500, iskeep: 1 })
}

function wideAddInsRow() {
  if (!wideDraft.value) return
  if (!wideDraft.value.data.insRows) wideDraft.value.data.insRows = []
  wideDraft.value.data.insRows.push({
    label: "新指令",
    pointType: 4,
    pointNo: "0",
    content: "{V1}",
    intervalBefore: 0,
    intervalAfter: 0
  })
}

function wideApplyBatchDispatch() {
  if (!wideDraft.value) return
  const rows = Array.from({ length: wideBatch.count }, (_, i) => ({
    label: `群控#${i + 1}`,
    pointType: 4,
    pointNo: String(wideBatch.startNo + i),
    content: "{V1}",
    intervalBefore: i === 0 ? 0 : wideBatch.staggerMs,
    intervalAfter: 0
  }))
  wideDraft.value.data.insRows = rows
  ElMessage.success(`已生成 ${rows.length} 条群控遥调指令`)
}

function commitWideEditor() {
  if (!wideDraft.value) return
  onInspectorCommit(wideDraft.value)
  wideEditorVisible.value = false
}

function runAutoLayout() {
  inspectorRef.value?.commitIfDirty()
  nodes.value = autoLayoutGraph(nodes.value, wires.value)
  engine.recordHistory()
  nextTick(() => engine.fitToContent())
  saveLocalDraft()
}

function deleteSelection() {
  if (engine.selectedWireId.value) {
    wires.value = wires.value.filter((w) => w.id !== engine.selectedWireId.value)
    engine.selectedWireId.value = null
    engine.recordHistory()
    saveLocalDraft()
    return
  }
  if (engine.selectedNodeIds.value.length > 0) {
    const delSet = new Set(engine.selectedNodeIds.value)
    nodes.value = nodes.value.filter((n) => !delSet.has(n.id))
    wires.value = wires.value.filter((w) => !delSet.has(w.fromNodeId) && !delSet.has(w.toNodeId))
    engine.selectedNodeIds.value = []
    engine.recordHistory()
    saveLocalDraft()
  }
}

function toggleWireStyle() {
  engine.config.wireStyle = engine.config.wireStyle === "bezier" ? "orthogonal" : "bezier"
}

function setWireLabelMode(mode: "hover" | "off" | "mini") {
  engine.config.wireLabelMode = mode
}

function onCanvasOptionCommand(cmd: string) {
  if (cmd === "autoLayout") runAutoLayout()
  else if (cmd === "origin") engine.resetOrigin()
  else if (cmd === "toggleWireStyle") toggleWireStyle()
  else if (cmd === "labelHover") setWireLabelMode("hover")
  else if (cmd === "labelOff") setWireLabelMode("off")
  else if (cmd === "labelMini") setWireLabelMode("mini")
  else if (cmd === "toggleMinimap") showMinimap.value = !showMinimap.value
}

function toggleSimulation() {
  simEnabled.value = !simEnabled.value
  if (simEnabled.value) {
    simMem = createSimMemory()
    simTuningVisible.value = true
    if (!simTimer) {
      simTimer = window.setInterval(() => {
        simTick.value++
      }, 1000)
    }
  } else {
    simTuningVisible.value = false
    if (simTimer) {
      clearInterval(simTimer)
      simTimer = null
    }
  }
}

function focusDiagnosticNode(nodeId?: string) {
  if (!nodeId) return
  const node = nodes.value.find((n) => n.id === nodeId)
  if (!node) return
  engine.selectedNodeIds.value = [node.id]
  engine.panToCanvasPoint(node.x + node.width / 2, node.y + node.height / 2)
}

function loadTemplate(cmd: string) {
  if (cmd === "clear") {
    nodes.value = []
    wires.value = []
    engine.selectedNodeIds.value = []
    engine.selectedWireId.value = null
    engine.resetHistory()
    saveLocalDraft()
    return
  }
  const tpl = PV_LOGIC_TEMPLATES.find((t) => t.id === cmd)
  if (!tpl) return
  const built = tpl.build()
  nodes.value = built.nodes
  wires.value = built.wires
  ruleSetName.value = tpl.name
  engine.selectedNodeIds.value = []
  engine.selectedWireId.value = null
  engine.resetHistory()
  nextTick(() => engine.fitToContent())
  saveLocalDraft()
  ElMessage.success(`已加载控制模板：${tpl.name}`)
}

function goUserManual() {
  router.push("/superSet/logicManual")
}

// ==================== 导出 / 导入 ====================
const formattedExportJson = computed(() => {
  return JSON.stringify(compileResult.value.ruleFile, null, 2)
})

function openExportModal() {
  inspectorRef.value?.commitIfDirty()
  exportDialogVisible.value = true
}

function copyJson() {
  navigator.clipboard.writeText(formattedExportJson.value)
  ElMessage.success("已复制配置 JSON")
}

function downloadJson(includeGraph: boolean) {
  const payload = JSON.parse(JSON.stringify(compileResult.value.ruleFile)) as LogicRuleFile
  if (!includeGraph) {
    delete payload.graph
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${ruleSetName.value || "logic"}_v${ruleSetVersion.value || "3.0"}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function importJSON(file: File) {
  const reader = new FileReader()
  reader.onload = (ev) => {
    try {
      const parsed = JSON.parse(String(ev.target?.result || "{}")) as LogicRuleFile
      if (parsed.ruleSet) ruleSetName.value = parsed.ruleSet
      if (parsed.version) ruleSetVersion.value = parsed.version
      if (parsed.deviceId) {
        selectedDeviceId.value = parsed.deviceId
        onDeviceChange(parsed.deviceId)
      }
      const restored = importRuleConfigToGraph(parsed)
      nodes.value = restored.nodes
      wires.value = restored.wires
      if (restored.canvas) {
        engine.config.gridSize = restored.canvas.gridSize ?? 20
        engine.config.wireStyle = restored.canvas.wireStyle ?? "bezier"
        if (restored.canvas.wireLabelMode) engine.config.wireLabelMode = restored.canvas.wireLabelMode
      }
      engine.selectedNodeIds.value = []
      engine.selectedWireId.value = null
      engine.resetHistory()
      nextTick(() => engine.fitToContent())
      saveLocalDraft()
      ElMessage.success(parsed.graph ? "已导入图形逻辑配置" : "已将传统逻辑规则浓缩转换为直接选点功能块图")
    } catch {
      ElMessage.error("JSON 解析失败，请检查文件格式")
    }
  }
  reader.readAsText(file)
  return false
}

// ==================== 设备与点位加载 ====================
async function onDeviceChange(deviceId: number) {
  if (!deviceId) return
  try {
    const [zcRes, zxRes, zdRes, zkRes] = (await Promise.all([
      getForwardConfigApi("zfyc", deviceId),
      getForwardConfigApi("zfyx", deviceId),
      getForwardConfigApi("zfdd", deviceId),
      getForwardConfigApi("zfyk", deviceId)
    ])) as any[]
    const srcIds = new Set<number>()
    ;[zcRes.data, zxRes.data, zdRes.data, zkRes.data].forEach((arr: any[]) => {
      ;(arr || []).forEach((i: any) => {
        if (i.来源装置号) srcIds.add(Number(i.来源装置号))
      })
    })

    const nameCache = new Map<string, string>()
    for (const srcId of srcIds) {
      const dev = allDevices.value.find((d) => d.装置序号 === srcId)
      if (!dev || dev.点表号 == null || dev.点表号 < 0) continue
      try {
        const r: any = await getAllPointsByTableIdApi(dev.点表号)
        if (r.code === 0) {
          ;(r.ycList || []).forEach((pt: any) =>
            nameCache.set(`${srcId}_yc_${pt.遥测点}`, pt.遥测名称 || `遥测${pt.遥测点}`)
          )
          ;(r.yxList || []).forEach((pt: any) =>
            nameCache.set(`${srcId}_yx_${pt.遥信点}`, pt.遥信名称 || `遥信${pt.遥信点}`)
          )
          ;(r.ydList || []).forEach((pt: any) =>
            nameCache.set(`${srcId}_ym_${pt.电度点}`, pt.电度名称 || `电度${pt.电度点}`)
          )
          ;(r.ykList || []).forEach((pt: any) =>
            nameCache.set(`${srcId}_yk_${pt.遥控点}`, pt.遥控名称 || `遥控/调${pt.遥控点}`)
          )
        }
      } catch {
        // ignore point table fetch error
      }
    }

    const getName = (srcId: number, type: string, srcPtNo: number, fallback: string) =>
      nameCache.get(`${srcId}_${type}_${srcPtNo}`) || fallback

    forwardPoints.yc = (zcRes.data || []).map((i: any) => ({
      No: Number(i.转发遥测号),
      Name: getName(Number(i.来源装置号), "yc", Number(i.来源遥测号), `遥测${i.转发遥测号}`)
    }))
    forwardPoints.yx = (zxRes.data || []).map((i: any) => ({
      No: Number(i.转发遥信号),
      Name: getName(Number(i.来源装置号), "yx", Number(i.来源遥信号), `遥信${i.转发遥信号}`)
    }))
    forwardPoints.ym = (zdRes.data || []).map((i: any) => ({
      No: Number(i.转发电度号 ?? 0),
      Name: getName(Number(i.来源装置号), "ym", Number(i.来源电度号 ?? 0), `电度${i.转发电度号 ?? 0}`)
    }))
    forwardPoints.yk = (zkRes.data || []).map((i: any) => ({
      No: Number(i.转发遥控号),
      Name: getName(Number(i.来源装置号), "yk", Number(i.来源遥控号), `遥控/调${i.转发遥控号}`)
    }))
    forwardPoints.yt = forwardPoints.yk
  } catch {
    ElMessage.error("加载装置转发点位失败")
  }
}

// ==================== 全局鼠标与快捷键 ====================
function onWindowMouseMove(e: MouseEvent) {
  engine.onGlobalMouseMove(e)
}

function onWindowMouseUp(e: MouseEvent) {
  const snapHit = snapTargetPort.value
  engine.finishInteraction((startNodeId, startPortId, startDir, ev) => {
    const movedDist = Math.hypot(ev.clientX - portPressClient.x, ev.clientY - portPressClient.y)
    if (movedDist < 4) {
      // 点击引脚后进入点对点连线模式
      clickWireStart.active = true
      clickWireStart.nodeId = startNodeId
      clickWireStart.portId = startPortId
      clickWireStart.dir = startDir
      return
    }

    const targetEl = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest(
      "[data-port-dir]"
    ) as HTMLElement | null

    let endDir: "in" | "out" | null = null
    let endNodeId: string | null = null
    let endPortId: string | null = null

    if (targetEl) {
      endDir = targetEl.getAttribute("data-port-dir") as "in" | "out" | null
      endNodeId = targetEl.getAttribute("data-node-id")
      endPortId = targetEl.getAttribute("data-port-id")
    } else if (snapHit) {
      endDir = snapHit.dir
      endNodeId = snapHit.nodeId
      endPortId = snapHit.portId
    }

    if (!endDir || endDir === startDir || !endNodeId || !endPortId || endNodeId === startNodeId) return

    const fromNodeId = startDir === "out" ? startNodeId : endNodeId
    const fromPortId = startDir === "out" ? startPortId : endPortId
    const toNodeId = startDir === "in" ? startNodeId : endNodeId
    const toPortId = startDir === "in" ? startPortId : endPortId
    connectPorts(fromNodeId, fromPortId, toNodeId, toPortId)
  }, e)
  saveLocalDraft()
}

function onWindowKeyDown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  const tag = target?.tagName
  const isTyping =
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    Boolean(target?.isContentEditable) ||
    Boolean(target?.closest(".el-dialog")) ||
    wideEditorVisible.value ||
    exportDialogVisible.value

  if (e.key === "Escape") {
    clickWireStart.active = false
    spotlight.visible = false
    ctxMenu.visible = false
    return
  }

  if (e.code === "Space" && !isTyping) {
    engine.spacePressed.value = true
  }
  if (isTyping) return

  if (e.key === "[") {
    e.preventDefault()
    toggleLeftPanel()
    return
  }
  if (e.key === "]") {
    e.preventDefault()
    toggleRightPanel()
    return
  }
  if (e.key === "Tab" || e.key === "/") {
    e.preventDefault()
    openSpotlightAt()
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault()
    if (e.shiftKey) engine.redo()
    else engine.undo()
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
    e.preventDefault()
    engine.redo()
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
    e.preventDefault()
    engine.duplicateSelection()
    saveLocalDraft()
    return
  }
  if (e.key === "Delete" || e.key === "Backspace") {
    deleteSelection()
  }
}

function onWindowKeyUp(e: KeyboardEvent) {
  if (e.code === "Space") {
    engine.spacePressed.value = false
  }
}

onMounted(async () => {
  try {
    const panelRaw = localStorage.getItem(STORAGE_PANELS_KEY)
    if (panelRaw) {
      const p = JSON.parse(panelRaw)
      leftCollapsed.value = Boolean(p.left)
      rightCollapsed.value = Boolean(p.right)
    }
  } catch {
    // ignore
  }

  window.addEventListener("mousemove", onWindowMouseMove)
  window.addEventListener("mouseup", onWindowMouseUp)
  window.addEventListener("keydown", onWindowKeyDown)
  window.addEventListener("keyup", onWindowKeyUp)

  const queryTemplateId = typeof route.query.template === "string" ? route.query.template : ""
  if (queryTemplateId && PV_LOGIC_TEMPLATES.some((t) => t.id === queryTemplateId)) {
    loadTemplate(queryTemplateId)
  } else {
    let restoredFromDraft = false
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
          const restoredWires = (parsed.wires || []) as LogicWire[]
          const connectedByNode = new Map<string, Set<string>>()
          for (const w of restoredWires) {
            const set = connectedByNode.get(w.toNodeId) || new Set<string>()
            set.add(w.toPortId)
            connectedByNode.set(w.toNodeId, set)
          }
          nodes.value = (parsed.nodes as LogicNode[]).map((n) => syncNodePortsAndSize(n, connectedByNode.get(n.id)))
          wires.value = restoredWires
          if (parsed.ruleSet) ruleSetName.value = parsed.ruleSet
          if (parsed.version) ruleSetVersion.value = parsed.version
          if (parsed.deviceId) selectedDeviceId.value = parsed.deviceId
          restoredFromDraft = true
        }
      }
    } catch {
      // ignore
    }

    if (!restoredFromDraft) {
      const tpl = PV_LOGIC_TEMPLATES[0].build()
      nodes.value = tpl.nodes
      wires.value = tpl.wires
    }
    engine.resetHistory()
    nextTick(() => engine.fitToContent())
  }

  loadingDevices.value = true
  try {
    const res: any = await getAllDeviceFromDB()
    if (res.code === 0 && res.data) {
      allDevices.value = res.data
      forwardDevices.value = res.data.filter((d: any) => d.招收方式 === 2)
      if (selectedDeviceId.value) {
        await onDeviceChange(selectedDeviceId.value)
      } else if (forwardDevices.value.length > 0) {
        const preferred = forwardDevices.value.find((d: any) => d.装置序号 === 15) || forwardDevices.value[0]
        selectedDeviceId.value = preferred.装置序号
        await onDeviceChange(selectedDeviceId.value!)
      }
    }
  } catch {
    // ignore initial load error
  } finally {
    loadingDevices.value = false
  }
})

onUnmounted(() => {
  window.removeEventListener("mousemove", onWindowMouseMove)
  window.removeEventListener("mouseup", onWindowMouseUp)
  window.removeEventListener("keydown", onWindowKeyDown)
  window.removeEventListener("keyup", onWindowKeyUp)
  if (simTimer) {
    clearInterval(simTimer)
    simTimer = null
  }
})

watch(
  () => route.query.template,
  (tplId) => {
    if (typeof tplId === "string" && PV_LOGIC_TEMPLATES.some((t) => t.id === tplId)) {
      loadTemplate(tplId)
    }
  }
)
</script>

<style scoped lang="scss">
.logic-graph-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f1f5f9;
  overflow: hidden;
}

.graph-toolbar {
  height: 46px;
  padding: 0 12px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
  overflow-x: auto;
  .toolbar-left,
  .toolbar-center,
  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .page-title {
    font-size: 14px;
    font-weight: 700;
    color: #0f172a;
    margin-right: 4px;
    white-space: nowrap;
  }
  .meta-count {
    font-size: 12px;
    color: #64748b;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
}

.graph-workspace {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.palette-sidebar {
  width: 242px;
  flex-shrink: 0;
  background: #ffffff;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition:
    width 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.16s ease;
  &.is-collapsed {
    width: 0 !important;
    border-right-width: 0;
    opacity: 0;
    pointer-events: none;
  }

  .palette-tabs {
    height: 100%;
    display: flex;
    flex-direction: column;
    :deep(.el-tabs__header) {
      margin: 0;
    }
    :deep(.el-tabs__content) {
      flex: 1;
      min-height: 0;
      .el-tab-pane {
        height: 100%;
        display: flex;
        flex-direction: column;
      }
    }
  }
}

.palette-search-wrap {
  padding: 8px 10px 4px;
  flex-shrink: 0;
}

.palette-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 6px 10px 10px;
}

.palette-group {
  margin-bottom: 12px;
  .pg-title {
    font-size: 11px;
    font-weight: 700;
    margin-bottom: 5px;
    padding-left: 2px;
  }
  .pg-items {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
}

.palette-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 5px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  cursor: grab;
  transition:
    border-color 0.12s,
    background-color 0.12s;
  &:hover {
    border-color: #2563eb;
    background: #eff6ff;
  }
  .pi-code {
    font-size: 10px;
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    min-width: 42px;
    flex-shrink: 0;
  }
  .pi-text {
    min-width: 0;
    .pi-name {
      font-size: 12px;
      font-weight: 600;
      color: #0f172a;
    }
    .pi-desc {
      font-size: 10px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.points-sidebar {
  height: 100%;
  padding: 10px;
  display: flex;
  flex-direction: column;
  .point-drag-list {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .point-drag-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border-radius: 5px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    font-size: 11px;
    cursor: pointer;
    &:hover {
      border-color: #0284c7;
      background: #f0f9ff;
    }
    .pt-no {
      color: #0284c7;
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }
    .pt-name {
      color: #334155;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

.canvas-viewport {
  flex: 1;
  min-width: 0;
  position: relative;
  overflow: hidden;
  background: #f8fafc;
  user-select: none;
  &.cursor-grab {
    cursor: grab;
  }
  &.is-panning {
    cursor: grabbing;
  }
}

.infinite-grid-svg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.stage-transform-layer {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
}

.note-layer {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 1;
  pointer-events: none;
}

.stage-wire-layer,
.stage-guide-layer {
  position: absolute;
  left: 0;
  top: 0;
  overflow: visible;
  pointer-events: none;
}

.stage-wire-layer {
  z-index: 2;
}

.stage-guide-layer {
  z-index: 3;
}

.wire-group {
  pointer-events: stroke;
}

.wire-delete-btn {
  pointer-events: all;
  cursor: pointer;
  &:hover circle {
    fill: #fee2e2;
  }
}

.mini-wire-text {
  fill: #475569;
  paint-order: stroke;
  stroke: #f8fafc;
  stroke-width: 3px;
  pointer-events: none;
}

.sim-flow-path {
  stroke-dasharray: 7, 5;
  animation: wire-flow 0.65s linear infinite;
}

@keyframes wire-flow {
  from {
    stroke-dashoffset: 24;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.wire-hover-tooltip {
  position: absolute;
  z-index: 40;
  max-width: 280px;
  padding: 7px 10px;
  border-radius: 6px;
  background: #0f172a;
  color: #f8fafc;
  font-size: 11px;
  line-height: 1.45;
  pointer-events: none;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.22);
  .wt-route {
    font-weight: 600;
    color: #93c5fd;
    margin-bottom: 2px;
  }
  .wt-expr {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    word-break: break-all;
  }
  .wt-sim {
    margin-top: 3px;
    color: #4ade80;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .wt-hint {
    margin-top: 3px;
    color: #94a3b8;
    font-size: 10px;
  }
}

.click-wire-banner {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 42;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  border-radius: 6px;
  background: #eff6ff;
  border: 1px solid #93c5fd;
  color: #1e40af;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.14);
  .cw-cancel {
    border: 1px solid #93c5fd;
    background: #ffffff;
    color: #1d4ed8;
    border-radius: 4px;
    padding: 2px 8px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    &:hover {
      background: #dbeafe;
    }
  }
}

.spotlight-panel {
  position: absolute;
  z-index: 50;
  width: 320px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.16);
  .spotlight-list {
    margin-top: 6px;
    max-height: 240px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .sp-row {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 5px 7px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
    &:hover {
      background: #eff6ff;
    }
    .sp-badge {
      font-size: 10px;
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #2563eb;
      min-width: 42px;
    }
    .sp-title {
      font-weight: 600;
      color: #0f172a;
      flex-shrink: 0;
    }
    .sp-desc {
      font-size: 10px;
      color: #64748b;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

.sp-empty {
  padding: 12px;
  text-align: center;
  font-size: 12px;
  color: #94a3b8;
}

.canvas-ctx-menu {
  position: absolute;
  z-index: 55;
  min-width: 164px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 4px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.15);
  .ctx-item {
    padding: 6px 10px;
    font-size: 12px;
    color: #0f172a;
    border-radius: 4px;
    cursor: pointer;
    &:hover {
      background: #eff6ff;
      color: #1d4ed8;
    }
    &.danger {
      color: #dc2626;
      &:hover {
        background: #fef2f2;
      }
    }
  }
  .ctx-sep {
    height: 1px;
    background: #e2e8f0;
    margin: 3px 0;
  }
}

.edge-drawer-handle {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 32;
  padding: 10px 6px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
  transition:
    border-color 0.14s,
    color 0.14s,
    background-color 0.14s;
  &:hover {
    border-color: #0284c7;
    color: #0284c7;
    background: #f0f9ff;
  }
  &.is-left {
    left: 0;
    border-left: none;
    border-radius: 0 6px 6px 0;
  }
  &.is-right {
    right: 0;
    border-right: none;
    border-radius: 6px 0 0 6px;
  }
}

.collapsed-edit-chip {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 34;
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid #bae6fd;
  background: #f0f9ff;
  color: #0369a1;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(2, 132, 199, 0.12);
  &:hover {
    background: #e0f2fe;
  }
}

.sim-tuning-panel {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 35;
  width: 312px;
  max-height: 410px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.14);
  display: flex;
  flex-direction: column;
  .st-head {
    padding: 8px 11px;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 700;
    color: #0f172a;
    .st-reset,
    .st-close {
      border: none;
      background: transparent;
      cursor: pointer;
      color: #0284c7;
      font-size: 11px;
      font-weight: 600;
    }
    .st-close {
      color: #64748b;
      font-size: 15px;
      line-height: 1;
    }
  }
  .st-body {
    padding: 8px 10px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .st-row-card {
    padding: 6px 8px;
    border-radius: 6px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .st-row-top {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    .st-tok {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #0284c7;
      font-weight: 700;
      min-width: 52px;
    }
    .st-name {
      flex: 1;
      color: #334155;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  .st-slider {
    width: 100%;
    height: 4px;
    accent-color: #0284c7;
    cursor: pointer;
  }
  .sim-feed-box {
    border-top: 1px solid #e2e8f0;
    padding-top: 8px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    .sf-title {
      font-size: 11px;
      font-weight: 700;
      color: #0f172a;
    }
    .sf-row {
      padding: 5px 7px;
      border-radius: 5px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      font-size: 11px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      .sf-name {
        font-weight: 600;
        color: #475569;
      }
      .sf-msg {
        color: #64748b;
      }
      &.is-active {
        background: #f0fdf4;
        border-color: #bbf7d0;
        .sf-name {
          color: #166534;
        }
        .sf-msg {
          color: #15803d;
          font-weight: 600;
        }
      }
    }
  }
}

.component-node {
  position: absolute;
  user-select: none;
  &.is-note-node {
    pointer-events: none;
  }
}

.selection-overlay {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
  z-index: 20;
  .sel-box {
    position: absolute;
    border: 1.5px solid #2563eb;
    border-radius: 6px;
    pointer-events: none;
  }
  .resize-handle {
    position: absolute;
    width: 9px;
    height: 9px;
    background: #ffffff;
    border: 1.5px solid #2563eb;
    border-radius: 2px;
    pointer-events: auto;
    &.h-nw {
      left: 0;
      top: 0;
      cursor: nwse-resize;
    }
    &.h-n {
      left: 50%;
      top: 0;
      cursor: ns-resize;
    }
    &.h-ne {
      left: 100%;
      top: 0;
      cursor: nesw-resize;
    }
    &.h-e {
      left: 100%;
      top: 50%;
      cursor: ew-resize;
    }
    &.h-se {
      left: 100%;
      top: 100%;
      cursor: nwse-resize;
    }
    &.h-s {
      left: 50%;
      top: 100%;
      cursor: ns-resize;
    }
    &.h-sw {
      left: 0;
      top: 100%;
      cursor: nesw-resize;
    }
    &.h-w {
      left: 0;
      top: 50%;
      cursor: ew-resize;
    }
  }
  .marquee-box {
    position: absolute;
    background: rgba(37, 99, 235, 0.08);
    border: 1px solid #2563eb;
    pointer-events: none;
  }
}

.canvas-hud {
  position: absolute;
  left: 12px;
  bottom: 12px;
  padding: 4px 10px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid #e2e8f0;
  font-size: 11px;
  color: #475569;
  font-variant-numeric: tabular-nums;
  display: flex;
  align-items: center;
  gap: 6px;
  pointer-events: none;
  .hud-sep {
    color: #cbd5e1;
  }
}

.canvas-minimap {
  position: absolute;
  left: 12px;
  bottom: 44px;
  width: 168px;
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  overflow: hidden;
  cursor: crosshair;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
  .mm-head {
    padding: 3px 7px;
    font-size: 10px;
    font-weight: 600;
    color: #475569;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    .mm-hide {
      border: none;
      background: transparent;
      cursor: pointer;
      color: #64748b;
      font-size: 12px;
      line-height: 1;
    }
  }
  .mm-svg {
    display: block;
    width: 100%;
    height: 92px;
    background: #f8fafc;
  }
}

.minimap-reopen {
  position: absolute;
  left: 12px;
  bottom: 44px;
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  font-size: 11px;
  color: #475569;
  cursor: pointer;
}

.canvas-quick-actions {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.inspector-sidebar {
  width: 336px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  overflow: hidden;
  transition:
    width 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.16s ease;
  &.is-collapsed {
    width: 0 !important;
    opacity: 0;
    pointer-events: none;
  }
  .inspector-top {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .diagnostics-box {
    border-top: 1px solid #e2e8f0;
    border-left: 1px solid #e2e8f0;
    background: #f8fafc;
    max-height: 155px;
    display: flex;
    flex-direction: column;
    .diag-header {
      padding: 7px 12px;
      font-size: 12px;
      font-weight: 600;
      color: #0f172a;
      display: flex;
      align-items: center;
      justify-content: space-between;
      .diag-state {
        font-size: 11px;
        &.ok {
          color: #16a34a;
        }
        &.warn {
          color: #d97706;
        }
      }
    }
    .diag-list {
      overflow-y: auto;
      padding: 0 10px 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .diag-item {
      padding: 5px 8px;
      border-radius: 4px;
      font-size: 11px;
      cursor: pointer;
      &.error {
        background: #fef2f2;
        color: #b91c1c;
        border: 1px solid #fecaca;
      }
      &.warning {
        background: #fffbeb;
        color: #b45309;
        border: 1px solid #fde68a;
      }
    }
  }
}

.wide-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  .wide-hint {
    font-size: 12px;
    color: #64748b;
  }
}

.export-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.json-preview {
  max-height: 360px;
  overflow: auto;
  margin: 0;
  padding: 12px;
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.5;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
</style>
