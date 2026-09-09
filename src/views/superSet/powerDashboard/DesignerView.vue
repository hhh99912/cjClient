<template>
  <div class="de-layout">
    <header class="de-topbar">
      <div class="de-top-left">
        <button class="de-back" @click="exitDesigner">← 返回监控</button>
        <span class="de-title">大屏设计器</span>
      </div>
      <div class="de-tabs">
        <div v-for="(pg, pi) in pages" :key="pg.id" :class="{ active: curPage === pi }" class="de-tab" @click="switchPage(pi)">
          <span>{{ pg.icon }} {{ pg.name }}</span>
          <span v-if="pages.length > 1" class="de-tab-x" @click.stop="rmPage(pi)">✕</span>
        </div>
        <button class="de-add" @click="addPage">+</button>
      </div>
      <div class="de-top-right">
        <button class="de-tbtn" :class="{ on: !preview }" @click="togglePreview">{{ preview ? '✏ 编辑' : '👁 预览' }}</button>
        <button class="de-save" @click="saveProject">💾 保存</button>
      </div>
    </header>

    <div class="de-body">
      <div class="de-pal" v-if="!preview">
        <div class="de-pal-hd">🛠 图元面板</div>
        <div v-for="cat in cats" :key="cat" class="de-pal-grp">
          <div class="de-pal-grp-t">{{ cat }}</div>
          <div v-for="wt in byCat(cat)" :key="wt.type" :class="{ on: placing === wt.type }" class="de-pal-item" @click="startPlacing(wt.type)">
            <span class="de-pal-ic">{{ wt.icon }}</span>
            <span class="de-pal-lb">{{ wt.label }}</span>
          </div>
        </div>
        <div class="de-pal-foot"><span>{{ totalCnt }} 图元</span><button class="de-clr-all" @click="clearAll">清空</button></div>
      </div>

      <div class="de-cv-wrap">
        <div class="de-cv-bar" v-if="placing && !preview">📍 <b>{{ placeLabel }}</b> — 点击画布放置 · ESC取消</div>
        <div ref="cvRef" class="de-cv" @contextmenu.prevent="placing=null"></div>
      </div>

      <div class="de-prop-wrap" v-if="!preview">
        <div v-if="selW" class="de-prop">
          <div class="de-prop-hd"><span class="de-prop-title">⚙ {{ typeLabel(selW.type) }}</span><button class="de-prop-x" @click="selW=null">✕</button></div>
          <div class="de-prop-bd">
            <div class="pf-sec"><div class="pf-sec-hd">名称</div><div class="pf-row"><div class="pf-full"><input v-model="selW.label" @input="syncW" /></div></div></div>
            <div class="pf-sec">
              <div class="pf-sec-hd">位置</div>
              <div class="pf-row"><div class="pf-half">X<input type="number" v-model.number="selW.x" @input="syncW" /></div><div class="pf-half">Y<input type="number" v-model.number="selW.y" @input="syncW" /></div></div>
              <div class="pf-row"><div class="pf-half">宽<input type="number" v-model.number="selW.width" @input="rebuildW" min="10" /></div><div class="pf-half">高<input type="number" v-model.number="selW.height" @input="rebuildW" min="10" /></div></div>
              <div class="pf-row"><div class="pf-full">旋转 <input type="range" v-model.number="selW.rotation" @input="syncW" min="0" max="360" /> {{ selW.rotation }}°</div></div>
            </div>
            <div class="pf-sec">
              <div class="pf-sec-hd">外观</div>
              <div class="pf-row"><div class="pf-full">填充 <input v-model="selW.fill" @input="rebuildW" /></div></div>
              <div class="pf-row"><div class="pf-full">边框 <input v-model="selW.stroke" @input="rebuildW" /></div></div>
              <div class="pf-row"><div class="pf-half">线宽 <input type="number" v-model.number="selW.strokeWidth" @input="rebuildW" min="0" step="0.5" /></div><div class="pf-half">透明度 <input type="number" v-model.number="selW.opacity" @input="syncW" min="0" max="1" step="0.05" /></div></div>
            </div>
            <div class="pf-sec">
              <div class="pf-sec-hd">数据绑定</div>
              <div class="pf-row"><div class="pf-full"><select v-model="selW.dataKey" @change="rebuildW"><option :value="null">不绑定</option><option v-for="dp in dataPoints" :key="dp.key" :value="dp.key">{{ dp.name }}</option></select></div></div>
              <div class="pf-row" v-if="selW.dataKey"><div class="pf-full"><select v-model="selW.bindTarget" @change="rebuildW"><option value="text">文本值</option><option value="fill">颜色</option><option value="rotation">角度</option></select></div></div>
            </div>
            <button class="de-del" @click="deleteW">删除图元</button>
          </div>
        </div>
        <div v-else class="de-prop-empty"><div class="de-empty-icon">👆</div><div>点击图元编辑属性</div></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { Leafer, Rect, Ellipse, Line, Path, Text, Group } from 'leafer-ui'
import { type PlacedWidget, type WidgetTypeInfo, WIDGET_TYPES, createWidgetShape } from './powerWidgets'
import { type DataPoint, tickPoints, getStatusColor, formatValue } from './powerData'

const props = defineProps<{ dataPoints: DataPoint[] }>()
const emit = defineEmits<{ exit: [] }>()

const cvRef = ref<HTMLDivElement>()
const pages = ref<{ id: string; name: string; icon: string; widgets: PlacedWidget[] }[]>([
  { id: 'p1', name: '主接线图', icon: '⚡', widgets: [] }
])
const curPage = ref(0)
const preview = ref(false)
const placing = ref<string | null>(null)
const selW = ref<PlacedWidget | null>(null)
const zoom = ref(1)

let leafer: Leafer | null = null
let selG: Group | null = null
let timer: ReturnType<typeof setInterval> | null = null

const cats = computed(() => Array.from(new Set(WIDGET_TYPES.map(w => w.category))))
function byCat(c: string) { return WIDGET_TYPES.filter(w => w.category === c) }
function typeLabel(t: string) { return WIDGET_TYPES.find(w => w.type === t)?.label || t }
const placeLabel = computed(() => typeLabel(placing.value || ''))
function getWs(): PlacedWidget[] {
  try { const p = pages.value[curPage.value]; return (p && Array.isArray(p.widgets)) ? p.widgets : [] } catch { return [] }
}
const totalCnt = computed(() => { try { return getWs().length } catch { return 0 } })

onMounted(() => {
  try {
    const s = localStorage.getItem('pd_pages')
    if (s) { const p = JSON.parse(s); if (Array.isArray(p) && p.length) pages.value = p }
  } catch {}
  nextTick(() => init())
})

function init() {
  if (!cvRef.value) return
  leafer = new Leafer({ view: cvRef.value, fill: 'transparent' })
  rebuild()
  leafer.on('tap', (e: any) => {
    if (placing.value) { placeW(e.x, e.y); return }
    const hit = leafer!.hit(e.x, e.y, { tree: true })
    const f = hit?.find((h: any) => h.name?.startsWith('wg-'))
    if (f) { const id = f.name.replace('wg-', ''); const w = getWs().find(x => x.id === id); if (w) { selW.value = w; showSel(w); return } }
    selW.value = null; hideSel()
  })
  timer = setInterval(() => {
    if (!preview.value) return
    const pts = props.dataPoints; if (!pts?.length) return
    const up = pts.map(p => tickPoints([p], 0)[0])
    getWs().forEach(w => {
      if (!w.dataKey) return
      const pt = up.find(d => d.key === w.dataKey)
      if (!pt) return
      const g = leafer?.find((leaf: any) => leaf.name === 'wg-' + w.id)?.[0] as Group
      if (!g) return
      if (w.bindTarget === 'text') {
        const t = g.find((leaf: any) => leaf.name === 'sensor-val' || leaf.name === 'text-content')?.[0]
        if (t) { try { (t as any).text = formatValue(pt) || '--' } catch {} }
      } else if (w.bindTarget === 'fill') {
        const c = getStatusColor(pt)
        g.children?.forEach((ch: any) => { if (ch.fill && ch.fill !== 'transparent' && ch.name !== 'label' && ch.name !== 'hit-area') { try { ch.fill = c } catch {} } })
      }
    })
  }, 1000)
}

function addWgt(w: PlacedWidget) {
  if (!leafer) return
  const sh = createWidgetShape(w) as Group
  if (!sh) return
  sh.name = 'wg-' + w.id
  sh.draggable = true
  let sx = w.x, sy = w.y
  sh.on('drag_start', () => { sx = w.x; sy = w.y })
  sh.on('drag', (e: any) => { w.x = Math.round(sx + (e.totalX || 0)); w.y = Math.round(sy + (e.totalY || 0)); if (selW.value?.id === w.id) showSel(w) })
  leafer.add(sh)
}

function rebuild() {
  if (!leafer) return
  leafer.children?.forEach((c: any) => { if (c.name !== 'sel-g') c.remove() })
  getWs().forEach(w => addWgt(w))
  if (selW.value) { const e = getWs().find(x => x.id === selW.value!.id); if (e) showSel(e); else { selW.value = null; hideSel() } }
}

function placeW(cx: number, cy: number) {
  const wt = WIDGET_TYPES.find(w => w.type === placing.value)
  if (!wt) return
  const w: PlacedWidget = {
    id: 'w' + Date.now() + Math.random().toString(36).slice(2, 6),
    type: wt.type, x: Math.round(cx - wt.defaultWidth / 2), y: Math.round(cy - wt.defaultHeight / 2),
    width: wt.defaultWidth, height: wt.defaultHeight, rotation: 0, label: wt.label,
    fill: wt.defaultFill, stroke: wt.defaultStroke, strokeWidth: 1.5, opacity: 1, cornerRadius: 4,
    dataKey: null, bindTarget: 'text', customPath: ''
  }
  const ws = getWs(); if (Array.isArray(ws)) ws.push(w)
  placing.value = null; rebuild()
}

function showSel(w: PlacedWidget) {
  hideSel()
  if (!leafer) return
  const { x, y, width, height } = w
  selG = new Group({ name: 'sel-g' })
  selG.add(new Rect({ x, y, width, height, stroke: '#4fc3f7', strokeWidth: 1.5, dashPattern: [5, 3], fill: 'transparent' }))
  const hs = 7
  const pts = [[x - 1, y - 1], [x + width / 2 - hs / 2, y - 1], [x + width - hs + 1, y - 1],
    [x + width - hs + 1, y + height / 2 - hs / 2], [x + width - hs + 1, y + height - hs + 1],
    [x + width / 2 - hs / 2, y + height - hs + 1], [x - 1, y + height - hs + 1], [x - 1, y + height / 2 - hs / 2]]
  const edges = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
  pts.forEach((p, i) => {
    const h = new Rect({ x: p[0], y: p[1], width: hs, height: hs, fill: '#fff', stroke: '#4fc3f7', strokeWidth: 2 })
    h.draggable = true
    let sw = width, sh = height, sx = x, sy = y
    h.on('drag_start', () => { sw = w.width; sh = w.height; sx = w.x; sy = w.y })
    h.on('drag', (e: any) => {
      const dx = e.totalX || 0, dy = e.totalY || 0, edge = edges[i]
      if (edge.includes('e')) w.width = Math.max(10, sw + dx)
      if (edge.includes('w')) { const nw = Math.max(10, sw - dx); w.x = sx + (sw - nw); w.width = nw }
      if (edge.includes('s')) w.height = Math.max(10, sh + dy)
      if (edge.includes('n')) { const nh = Math.max(10, sh - dy); w.y = sy + (sh - nh); w.height = nh }
      doRebuild(w); showSel(w)
    })
    selG!.add(h)
  })
  // rotation
  const cx = x + width / 2, ry = y - 25
  selG.add(new Line({ points: [cx, y, cx, ry + 5], stroke: '#4fc3f7', strokeWidth: 1.5 }))
  const rh = new Ellipse({ x: cx - 6, y: ry - 6, width: 12, height: 12, fill: '#4fc3f7', stroke: '#fff', strokeWidth: 2 })
  rh.draggable = true
  let sr = 0
  rh.on('drag_start', () => { sr = w.rotation })
  rh.on('drag', (e: any) => {
    const angle = Math.atan2(e.totalY || 0, e.totalX || 0) * (180 / Math.PI)
    w.rotation = ((sr + angle) % 360 + 360) % 360
    doRebuild(w); showSel(w)
  })
  selG.add(rh)
  leafer.add(selG)
}

function hideSel() { if (selG) { selG.remove(); selG = null } }

function doRebuild(w: PlacedWidget) {
  if (!leafer) return
  leafer.find((leaf: any) => leaf.name === 'wg-' + w.id)?.forEach((o: any) => o.remove())
  addWgt(w)
}

function syncW() { if (selW.value) showSel(selW.value) }
function rebuildW() { if (selW.value) { doRebuild(selW.value); showSel(selW.value) } }

function switchPage(pi: number) { curPage.value = pi; selW.value = null; rebuild() }
function addPage() { pages.value.push({ id: 'p' + Date.now(), name: '页面' + (pages.value.length + 1), icon: '📄', widgets: [] }); switchPage(pages.value.length - 1) }
function rmPage(pi: number) { if (pages.value.length <= 1) return; pages.value.splice(pi, 1); if (curPage.value >= pages.value.length) curPage.value = pages.value.length - 1; switchPage(curPage.value) }
function startPlacing(t: string) { placing.value = placing.value === t ? null : t }
function togglePreview() { preview.value = !preview.value; if (preview.value) { selW.value = null; hideSel(); placing.value = null } }
function clearAll() { getWs().length = 0; selW.value = null; rebuild() }
function deleteW() { if (!selW.value) return; const i = getWs().findIndex(w => w.id === selW.value!.id); if (i >= 0) getWs().splice(i, 1); selW.value = null; rebuild() }
function saveProject() { localStorage.setItem('pd_pages', JSON.stringify(pages.value)) }
function exitDesigner() { emit('exit') }

onBeforeUnmount(() => { if (timer) clearInterval(timer); leafer?.destroy() })
</script>

<style scoped>
.de-layout { width: 100%; height: 100%; display: flex; flex-direction: column; background: var(--el-bg-color,#060b18); color: var(--el-text-color-primary,#c8d6e5); }
.de-topbar { display: flex; align-items: center; padding: 4px 10px; border-bottom: 1px solid var(--el-border-color-light,rgba(79,195,247,.06)); gap: 10px; flex-shrink: 0; }
.de-top-left { display: flex; align-items: center; gap: 6px; }
.de-back { padding: 3px 8px; border-radius: 3px; font-size: 11px; cursor: pointer; border: 1px solid var(--el-border-color,rgba(79,195,247,.1)); background: none; color: inherit; }
.de-back:hover { background: var(--el-fill-color-light,rgba(79,195,247,.06)); }
.de-title { font-size: 13px; font-weight: 700; }
.de-tabs { flex: 1; display: flex; align-items: flex-end; gap: 2px; overflow-x: auto; padding: 0 6px; }
.de-tab { display: flex; align-items: center; gap: 3px; padding: 3px 10px; font-size: 11px; cursor: pointer; border-radius: 4px 4px 0 0; border: 1px solid transparent; white-space: nowrap; }
.de-tab:hover { background: var(--el-fill-color-light,rgba(79,195,247,.06)); }
.de-tab.active { background: var(--el-fill-color,rgba(79,195,247,.08)); }
.de-tab-x { font-size: 9px; padding: 0 2px; border-radius: 2px; }
.de-tab-x:hover { color: var(--el-color-danger,#ef5350); }
.de-add { padding: 2px 8px; border-radius: 3px; font-size: 11px; cursor: pointer; border: 1px dashed var(--el-border-color,rgba(79,195,247,.2)); background: none; color: inherit; }
.de-add:hover { border-color: var(--el-color-primary,rgba(79,195,247,.35)); }
.de-top-right { display: flex; gap: 4px; flex-shrink: 0; }
.de-tbtn,.de-save { padding: 3px 10px; border-radius: 3px; font-size: 11px; cursor: pointer; border: 1px solid var(--el-border-color,rgba(79,195,247,.15)); background: none; color: inherit; }
.de-tbtn:hover,.de-save:hover { background: var(--el-fill-color-light,rgba(79,195,247,.06)); }
.de-tbtn.on { color: var(--el-color-primary,#4fc3f7); }
.de-save { color: var(--el-color-primary,#4fc3f7); }
.de-body { flex: 1; display: flex; overflow: hidden; min-height: 0; }
.de-pal { width: 140px; flex-shrink: 0; border-right: 1px solid var(--el-border-color-light,rgba(79,195,247,.06)); overflow-y: auto; padding: 6px; }
.de-pal-hd { font-size: 12px; font-weight: 700; padding-bottom: 4px; border-bottom: 1px solid var(--el-border-color-light,rgba(79,195,247,.06)); margin-bottom: 4px; }
.de-pal-grp { margin-bottom: 4px; }
.de-pal-grp-t { font-size: 9px; font-weight: 600; padding: 2px 4px; text-transform: uppercase; color: var(--el-text-color-placeholder,#556677); }
.de-pal-item { display: flex; align-items: center; gap: 4px; padding: 3px 5px; border-radius: 3px; cursor: pointer; border: 1px solid transparent; margin-bottom: 1px; font-size: 11px; }
.de-pal-item:hover { background: var(--el-fill-color-light,rgba(79,195,247,.06)); }
.de-pal-item.on { background: var(--el-fill-color,rgba(79,195,247,.12)); border-color: var(--el-color-primary,rgba(79,195,247,.2)); }
.de-pal-ic { font-size: 14px; width: 18px; text-align: center; }
.de-pal-foot { display: flex; justify-content: space-between; padding: 4px; border-top: 1px solid var(--el-border-color-light,rgba(79,195,247,.06)); margin-top: 4px; font-size: 10px; color: var(--el-text-color-placeholder,#556677); }
.de-clr-all { padding: 1px 5px; border-radius: 2px; font-size: 9px; cursor: pointer; color: var(--el-color-danger,#ef5350); border: 1px solid var(--el-color-danger,rgba(239,83,80,.15)); background: transparent; }
.de-cv-wrap { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.de-cv-bar { padding: 3px 10px; font-size: 10px; border-bottom: 1px solid var(--el-border-color-light,rgba(79,195,247,.04)); }
.de-cv { flex: 1; position: relative; min-height: 200px; background: transparent; }
.de-prop-wrap { width: 260px; flex-shrink: 0; border-left: 1px solid var(--el-border-color-light,rgba(79,195,247,.08)); overflow-y: auto; }
.de-prop-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 30px 15px; text-align: center; color: var(--el-text-color-placeholder,#556677); font-size: 12px; }
.de-empty-icon { font-size: 32px; margin-bottom: 6px; opacity: .4; }
.de-prop { height: 100%; display: flex; flex-direction: column; }
.de-prop-hd { display: flex; align-items: center; padding: 6px 10px; border-bottom: 1px solid var(--el-border-color,rgba(79,195,247,.08)); flex-shrink: 0; }
.de-prop-title { flex: 1; font-size: 12px; font-weight: 700; }
.de-prop-x { background: none; border: none; cursor: pointer; font-size: 13px; padding: 2px 5px; border-radius: 3px; color: var(--el-text-color-secondary,#556677); }
.de-prop-x:hover { background: var(--el-fill-color,rgba(255,255,255,.06)); }
.de-prop-bd { padding: 6px 8px; overflow-y: auto; flex: 1; font-size: 11px; }
.pf-sec { margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid var(--el-border-color-light,rgba(79,195,247,.04)); }
.pf-sec-hd { font-size: 10px; font-weight: 700; margin-bottom: 4px; color: var(--el-color-primary,#4fc3f7); }
.pf-row { display: flex; gap: 4px; margin-bottom: 3px; }
.pf-full { flex: 1; } .pf-half { flex: 1; }
.pf input,.pf select { width: 100%; padding: 3px 5px; box-sizing: border-box; border-radius: 3px; font-size: 11px; outline: none; border: 1px solid var(--el-border-color,rgba(255,255,255,.08)); background: transparent; color: inherit; }
.pf input:focus,.pf select:focus { border-color: var(--el-color-primary,rgba(79,195,247,.35)); }
.de-del { width: 100%; padding: 5px; border-radius: 3px; font-size: 10px; cursor: pointer; color: var(--el-color-danger,#ef5350); border: 1px solid var(--el-color-danger,rgba(239,83,80,.15)); background: transparent; }
.de-del:hover { background: rgba(239,83,80,.08); }
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-thumb { background: var(--el-border-color,rgba(79,195,247,.08)); border-radius: 2px; }
</style>