<template>
  <div class="logic-manual-page">
    <!-- 顶部固定栏：不随正文滚动 -->
    <header class="manual-header">
      <div class="header-left">
        <span class="header-kicker">积木小课堂 · 使用手册</span>
        <h1 class="header-title">逻辑图形设计使用手册</h1>
        <span class="header-sub">像搭乐高积木一样，3 分钟做出智能控制与新能源 AGC / AVC / 储能群控流程</span>
      </div>
      <div class="header-actions">
        <el-button size="small" plain @click="scrollToSection('sec-functions')">速查 11 个魔法函数</el-button>
        <el-button size="small" type="primary" @click="goGraph('quest_if_fan')">直接玩第 1 关积木 →</el-button>
      </div>
    </header>

    <!-- 主体两栏：左侧目录 + 右侧可滚动阅读区 -->
    <div class="manual-body">
      <aside class="manual-toc">
        <div>
          <div class="toc-label">通关指南目录</div>
          <nav class="toc-nav">
            <button
              v-for="(item, idx) in tocItems"
              :key="item.id"
              class="toc-link"
              :class="{ 'is-active': activeSection === item.id }"
              @click="scrollToSection(item.id)"
            >
              <span class="toc-num">{{ String(idx + 1).padStart(2, "0") }}</span>
              <span class="toc-text">{{ item.title }}</span>
            </button>
          </nav>
        </div>

        <div class="toc-meta">
          <div class="meta-row">
            <span class="meta-k">积木总数</span>
            <span class="meta-v tabular">22 类积木</span>
          </div>
          <div class="meta-row">
            <span class="meta-k">魔法函数</span>
            <span class="meta-v tabular">11 个全支持</span>
          </div>
          <div class="meta-row">
            <span class="meta-k">闯关/实战图</span>
            <span class="meta-v tabular">9 套一键载入</span>
          </div>
          <div class="meta-row">
            <span class="meta-k">画布视野</span>
            <span class="meta-v tabular">[ / ] 键收放边栏</span>
          </div>
        </div>
      </aside>

      <main ref="scrollContainerRef" class="manual-content" @scroll="onContentScroll">
        <!-- 01. 欢迎来到逻辑积木游乐场 + 10秒互动小剧场 -->
        <section id="sec-playground" class="manual-section">
          <div class="sec-head">
            <span class="sec-index">01</span>
            <div>
              <h2 class="sec-title">欢迎来到「逻辑积木游乐场」</h2>
              <p class="sec-lead">
                不用写长长的代码！逻辑积木其实只做 3 件日常小事：用传感器看世界 → 用积木想一想算一算 →
                伸手发指令去按开关。做完后点一下导出，就能直接放进转发装置里全自动值班。
              </p>
            </div>
          </div>

          <!-- 眼睛 -> 大脑 -> 手 三格漫画式卡片 -->
          <div class="analogy-grid">
            <div class="analogy-card">
              <div class="ana-badge">1. 小眼睛与小耳朵</div>
              <div class="ana-title">传感器测点：帮装置看数字</div>
              <p class="ana-desc">
                <code>[yc:3]</code> 就像温度计/电压表，专门看会变化的数字；<code>[yx:0]</code>
                就像门磁开关，只看“开 (1)”还是“关 (0)”。你不用满画布堆测点框，在积木里面直接点选就行！
              </p>
            </div>
            <div class="analogy-card">
              <div class="ana-badge">2. 聪明的小大脑</div>
              <div class="ana-title">判断与计算积木：想好怎么办</div>
              <p class="ana-desc">
                比如<strong>「如果…就…积木」</strong>判断是不是太热了，<strong>「记忆自锁开关」</strong>记住水箱是不是快空了，或者用
                <strong>「缩放器」「PID」</strong>算出最合适的目标功率。
              </p>
            </div>
            <div class="analogy-card">
              <div class="ana-badge">3. 勤快的小助手</div>
              <div class="ana-title">动作执行与群控：伸手去调节</div>
              <p class="ana-desc">
                想好答案后，积木会自动合闸开关、调节功率（还能 1 秒钟给 100
                台逆变器同时排好队发指令），顺便在日记本上写一条工作记录。
              </p>
            </div>
          </div>

          <!-- 10秒互动体验台（直接可在手册内玩！） -->
          <div class="mini-theater">
            <div class="theater-head">
              <div>
                <div class="theater-title">10 秒互动小剧场：现在就在这里试一试！</div>
                <div class="theater-sub">拖动滑块改变传感器数字，看看下面的积木大脑会说出什么话、做出什么动作</div>
              </div>
              <div class="theater-mode-switch">
                <button class="filter-btn" :class="{ 'is-active': theaterMode === 'fan' }" @click="theaterMode = 'fan'">
                  场景 A：太热降功率
                </button>
                <button
                  class="filter-btn"
                  :class="{ 'is-active': theaterMode === 'battery' }"
                  @click="theaterMode = 'battery'"
                >
                  场景 B：电量记忆管家
                </button>
              </div>
            </div>

            <div class="theater-body">
              <div class="theater-controls">
                <div class="ctrl-row">
                  <div class="ctrl-top">
                    <span class="ctrl-name">
                      {{ theaterMode === "fan" ? "假装温度/电压表 [yc:3]" : "假装电池电量表 [yc:5]" }}
                    </span>
                    <strong class="ctrl-val tabular">
                      {{ theaterMode === "fan" ? `${theaterVal} °C` : `${theaterVal} %` }}
                    </strong>
                  </div>
                  <input
                    v-model.number="theaterVal"
                    type="range"
                    :min="0"
                    :max="theaterMode === 'fan' ? 60 : 100"
                    step="1"
                    class="theater-slider"
                  />
                  <div class="ctrl-hints tabular">
                    <span>{{ theaterMode === "fan" ? "0°C（很凉快）" : "0%（快没电）" }}</span>
                    <span>{{ theaterMode === "fan" ? "阈值: 38°C" : "补电 <20% · 停充 >90%" }}</span>
                    <span>{{ theaterMode === "fan" ? "60°C（太烫了）" : "100%（满满的）" }}</span>
                  </div>
                </div>

                <div v-if="theaterMode === 'fan'" class="ctrl-switch-row">
                  <span>假装“允许自动控制”开关 <code>[yx:0]</code></span>
                  <el-switch v-model="theaterSwitchOn" inline-prompt active-text="开(1)" inactive-text="关(0)" />
                </div>
                <div v-else class="ctrl-switch-row">
                  <span>当前记住的状态（跌破 20% 记住开，超过 90% 才忘掉）</span>
                  <el-button size="small" plain @click="theaterLatchOn = !theaterLatchOn">
                    手动切换记忆：{{ theaterLatchOn ? "正在充电(1)" : "待机休息(0)" }}
                  </el-button>
                </div>
              </div>

              <div class="theater-output" :class="{ 'is-active': theaterResult.active }">
                <div class="out-label">积木翻译官实时播报</div>
                <div class="out-story">{{ theaterResult.story }}</div>
                <div class="out-result-line">
                  <span class="res-tag" :class="{ 'is-on': theaterResult.active }">
                    {{ theaterResult.badge }}
                  </span>
                  <span class="res-action">{{ theaterResult.actionText }}</span>
                </div>
                <div class="out-foot">
                  <el-button
                    size="small"
                    type="primary"
                    plain
                    @click="goGraph(theaterMode === 'fan' ? 'quest_if_fan' : 'quest_latch_seq')"
                  >
                    把这套积木带到无限画布里继续玩 →
                  </el-button>
                </div>
              </div>
            </div>
          </div>

          <div class="spec-banner">
            <div class="banner-title">记住这 3 条小口诀，导出配置一次成功</div>
            <div class="banner-items">
              <div class="banner-item">
                <strong>口诀 1 · 变量名只认字母和数字：</strong>起名字（如
                <code>$totalP</code>、<code>$power1</code>）必须用英文字母开头，不能放下划线
                <code>_</code> 和中文（日志文字除外）。
              </div>
              <div class="banner-item">
                <strong>口诀 2 · 测点编号记清前缀：</strong>遥测写 <code>[yc:号]</code>、遥信写
                <code>[yx:号]</code>、电度写 <code>[ym:号]</code>，点号直接用系统点表选点自动填好，不用自己背！
              </div>
              <div class="banner-item">
                <strong>口诀 3 · 零代码兼容老版本：</strong>画好后编译成标准
                <code>variables / conditions / instructions / configs</code> JSON，与原本「逻辑计算」表格完全互通。
              </div>
            </div>
          </div>
        </section>

        <!-- 02. 三步极速上手 + 左右收缩工作区介绍 -->
        <section id="sec-quickstart" class="manual-section">
          <div class="sec-head">
            <span class="sec-index">02</span>
            <div>
              <h2 class="sec-title">三步搭好你的智能逻辑（界面超宽敞小秘密）</h2>
              <p class="sec-lead">
                很多新手觉得左右面板占地方？我们专门做了左右抽屉折叠开关，让画布瞬间变成全屏游乐场！
              </p>
            </div>
          </div>

          <div class="steps-grid">
            <div v-for="step in quickSteps" :key="step.num" class="step-card">
              <div class="step-num">{{ step.num }}</div>
              <div class="step-title">{{ step.title }}</div>
              <p class="step-desc">{{ step.desc }}</p>
            </div>
          </div>

          <div class="layout-tip-box">
            <div class="tip-col">
              <div class="tip-head">左右侧边栏自由收缩（3 种顺手方法）</div>
              <ul class="tip-list">
                <li>
                  <strong>方法 1：</strong>直接点击画布左右两侧边缘悬浮的 <code>«</code> /
                  <code>»</code> 抽屉把手，像拉窗帘一样收起或展开！
                </li>
                <li>
                  <strong>方法 2：</strong>按键盘上的左括号键 <code>[</code> 收放左边积木库，按右括号键
                  <code>]</code> 收放右边属性面板。
                </li>
                <li>
                  <strong>方法 3：</strong
                  >收起右边面板后，双击画布上任意积木，右边面板会自动贴心弹出来让你改参数；点击空白处可随时按
                  <code>Tab</code> 找新积木。
                </li>
              </ul>
            </div>
            <div class="tip-col">
              <div class="tip-head">「试一试」实时互动实验台怎么玩？</div>
              <ul class="tip-list">
                <li>点击顶栏蓝色开关<strong>「试一试」</strong>，再打开右侧面板的「实时互动调参」标签。</li>
                <li>
                  不用接真实电厂设备，拖一拖<strong>滑动条</strong>或拨一拨<strong>开关按钮</strong>，也可以点「随机试试」模拟现场数值跳动。
                </li>
                <li>
                  满足条件的积木和连线会立刻<strong>高亮发光</strong>，下方「即时动作回执面板」会一条条列出刚触发的开关和调节指令！
                </li>
              </ul>
            </div>
          </div>
        </section>

        <!-- 03. 画布机关与快捷键小抄 -->
        <section id="sec-canvas" class="manual-section">
          <div class="sec-head">
            <span class="sec-index">03</span>
            <div>
              <h2 class="sec-title">无限画布机关与快捷键小抄</h2>
              <p class="sec-lead">画布可以向四周无限延伸，连线默认干净无文字，鼠标停上去才会弹出信号气泡。</p>
            </div>
          </div>

          <div class="manual-table-wrap">
            <table class="manual-table">
              <thead>
                <tr>
                  <th style="width: 190px">想做什么</th>
                  <th style="width: 240px">怎么按 / 怎么点</th>
                  <th>小技巧与贴心说明</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in shortcutRows" :key="row.action">
                  <td class="td-strong">{{ row.action }}</td>
                  <td>
                    <code class="kbd-code">{{ row.keys }}</code>
                  </td>
                  <td>{{ row.note }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- 04. 22 类积木大百科 -->
        <section id="sec-blocks" class="manual-section">
          <div class="sec-head">
            <span class="sec-index">04</span>
            <div>
              <h2 class="sec-title">22 类积木大百科（从一分钟入门到光储柴 11 步群控）</h2>
              <p class="sec-lead">
                按颜色和用途分好类了！新手可以先玩蓝色的「零基础趣味积木」，再慢慢解锁防逆流死区、BMS四区和大型电站算法。
              </p>
            </div>
          </div>

          <div class="block-filter-bar">
            <button
              v-for="cat in blockCategories"
              :key="cat.value"
              class="filter-btn"
              :class="{ 'is-active': selectedBlockCat === cat.value }"
              @click="selectedBlockCat = cat.value"
            >
              {{ cat.label }}
            </button>
          </div>

          <div class="blocks-grid">
            <div v-for="blk in filteredBlocks" :key="blk.code" class="block-card">
              <div class="blk-head">
                <span class="blk-code">{{ blk.code }}</span>
                <span class="blk-title">{{ blk.title }}</span>
                <span class="blk-cat">{{ blk.catLabel }}</span>
              </div>
              <div class="blk-analogy">生活小比喻：{{ blk.analogy }}</div>
              <p class="blk-desc">{{ blk.desc }}</p>
              <div class="blk-io">
                <div><strong>左手接进来：</strong>{{ blk.inputs }}</div>
                <div><strong>右手送出去：</strong>{{ blk.outputs }}</div>
              </div>
              <div class="blk-tip"><strong>过关小贴士：</strong>{{ blk.tip }}</div>
            </div>
          </div>

          <div class="sub-block">
            <h3 class="sub-title">指令下发积木（EXEC / SEQ / IF-DO）支持的 10 种输出动作类型</h3>
            <div class="pt-grid">
              <div v-for="pt in POINT_TYPE_OPTIONS" :key="pt.value" class="pt-cell">
                <span class="pt-val tabular">{{ pt.value }}</span>
                <span class="pt-lbl">{{ pt.label.replace(/\s*\(\d+\)$/, "") }}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- 05. 全部 11 个魔法数学函数 -->
        <section id="sec-functions" class="manual-section">
          <div class="sec-head">
            <span class="sec-index">05</span>
            <div>
              <h2 class="sec-title">11 个魔法数学函数与避坑口诀</h2>
              <p class="sec-lead">
                做算术、求 100 台总和、取最大值最小值限位都靠它们！在积木参数框下方点击函数名就能自动插入。
              </p>
            </div>
          </div>

          <div class="fn-toolbar">
            <el-input
              v-model="fnKeyword"
              size="small"
              clearable
              placeholder="搜函数名或用途，比如 SUM / 取整 / 最大值..."
              style="width: 280px"
            />
            <div class="fn-cat-group">
              <button
                v-for="fc in fnCategories"
                :key="fc.value"
                class="filter-btn"
                :class="{ 'is-active': fnCategory === fc.value }"
                @click="fnCategory = fc.value"
              >
                {{ fc.label }}
              </button>
            </div>
          </div>

          <div class="manual-table-wrap">
            <table class="manual-table">
              <thead>
                <tr>
                  <th style="width: 155px">函数写法</th>
                  <th style="width: 90px">填几个数</th>
                  <th style="width: 220px">它是干嘛的</th>
                  <th>实战小例子</th>
                  <th style="width: 88px; text-align: center">复制</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="fn in filteredFunctions" :key="fn.name">
                  <td>
                    <code class="fn-sig">{{ fn.display }}</code>
                  </td>
                  <td class="tabular">{{ fn.maxArgs > 10 ? `>= ${fn.minArgs}` : `${fn.minArgs}` }}</td>
                  <td>{{ fn.desc }}</td>
                  <td>
                    <code class="fn-example">{{ fn.example }}</code>
                  </td>
                  <td style="text-align: center">
                    <el-button size="small" link type="primary" @click="copyExample(fn.example)">复制例子</el-button>
                  </td>
                </tr>
                <tr v-if="filteredFunctions.length === 0">
                  <td colspan="5" style="text-align: center; color: #94a3b8; padding: 20px">没有找到这个函数</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="syntax-grid">
            <div class="syntax-card">
              <div class="syn-title">这样写积木一眼就懂（正确示范）</div>
              <ul class="syn-list">
                <li><code>SUM(0, 10, 29) / 20</code> — 一口气算出第 10~29 号逆变器的平均功率</li>
                <li><code>MIN(MAX($pidOut, 0), 20000)</code> — 把结果稳稳锁在 0 到 20000 之间</li>
                <li><code>IF([yx:1] == 1, $remoteCmd, $localPlan)</code> — 开关开时听远方的，关了听本地的</li>
                <li><code>ABS([yc:4] - 50.00) &gt; 0.03</code> — 看看电网频率是不是偏离 50Hz 超过 0.03</li>
                <li><code>{in1} + {V1} * 0.95</code> — 用花括号直接接过上游连线送来的数</li>
              </ul>
            </div>
            <div class="syntax-card is-warn">
              <div class="syn-title">千万别踩的小坑（系统会贴心拦住）</div>
              <ul class="syn-list">
                <li><code>$agc_out</code> — 变量名里塞了小横线 <code>_</code>（换成 <code>$agcOut</code> 就好啦）</li>
                <li><code>$总功率</code> — 算式里写了汉字（中文只能写进“写日志”日记内容里）</li>
                <li><code>[yc:0][yc:1]</code> — 两个点号贴在一起忘了放 <code>+ - * /</code></li>
                <li><code>MIN(100)</code> — “挑最小”至少要有 2 个数字才好比较呀</li>
                <li><code>IF([yx:0] == 1, 10)</code> — “如果…否则…”必须给全 3 个格：条件、对的时候、错的时候</li>
              </ul>
            </div>
          </div>
        </section>

        <!-- 06. 9个闯关游乐场与实战模板 -->
        <section id="sec-templates" class="manual-section">
          <div class="sec-head">
            <span class="sec-index">06</span>
            <div>
              <h2 class="sec-title">闯关游乐场：9 套模板点一下直接开玩</h2>
              <p class="sec-lead">
                新手强烈建议从前 3 关开始体验；想看大型光伏、储能微电网并离网怎么搭，下面 6 套实战图纸随时观摩！
              </p>
            </div>
          </div>

          <div class="tpl-group-label">第一部分：零基础趣味闯关（适合第 1 次打开）</div>
          <div class="tpl-grid">
            <div v-for="tpl in questTemplateCards" :key="tpl.id" class="tpl-card">
              <div class="tpl-top">
                <span class="tpl-tag">{{ tpl.tag }}</span>
                <h3 class="tpl-name">{{ tpl.name }}</h3>
              </div>
              <p class="tpl-desc">{{ tpl.desc }}</p>
              <div class="tpl-flow">
                <span class="flow-label">积木路线：</span>
                <span>{{ tpl.chain }}</span>
              </div>
              <div class="tpl-footer">
                <el-button size="small" type="primary" plain @click="goGraph(tpl.id)"> 加载到画布试玩 → </el-button>
              </div>
            </div>
          </div>

          <div class="tpl-group-label" style="margin-top: 20px">
            第二部分：新能源场站高级实战图纸（AGC / AVC / 调频 / 储能）
          </div>
          <div class="tpl-grid">
            <div v-for="tpl in proTemplateCards" :key="tpl.id" class="tpl-card">
              <div class="tpl-top">
                <span class="tpl-tag is-pro">{{ tpl.tag }}</span>
                <h3 class="tpl-name">{{ tpl.name }}</h3>
              </div>
              <p class="tpl-desc">{{ tpl.desc }}</p>
              <div class="tpl-flow">
                <span class="flow-label">控制链路：</span>
                <span>{{ tpl.chain }}</span>
              </div>
              <div class="tpl-footer">
                <el-button size="small" type="primary" plain @click="goGraph(tpl.id)"> 打开实战图纸 → </el-button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { ElMessage } from "element-plus"
import { LOGIC_FUNCTIONS, POINT_TYPE_OPTIONS } from "../logicGraph/palette"

defineOptions({
  name: "logicManual"
})

const router = useRouter()
const scrollContainerRef = ref<HTMLElement | null>(null)
const activeSection = ref("sec-playground")

const tocItems = [
  { id: "sec-playground", title: "10秒互动游乐场" },
  { id: "sec-quickstart", title: "三步上手与收放边栏" },
  { id: "sec-canvas", title: "画布机关与快捷键" },
  { id: "sec-blocks", title: "22类积木大百科" },
  { id: "sec-functions", title: "11个魔法数学函数" },
  { id: "sec-templates", title: "9套闯关与实战图" }
]

// 手册内置 10 秒互动体验台状态
const theaterMode = ref<"fan" | "battery">("fan")
const theaterVal = ref(39)
const theaterSwitchOn = ref(true)
const theaterLatchOn = ref(false)

watch(theaterMode, (mode) => {
  if (mode === "fan") {
    theaterVal.value = 39
    theaterSwitchOn.value = true
  } else {
    theaterVal.value = 18
    theaterLatchOn.value = true
  }
})

watch(theaterVal, (val) => {
  if (theaterMode.value === "battery") {
    if (val < 20) theaterLatchOn.value = true
    else if (val > 90) theaterLatchOn.value = false
  }
})

const theaterResult = computed(() => {
  if (theaterMode.value === "fan") {
    const condHit = theaterVal.value > 38 && theaterSwitchOn.value
    return {
      active: condHit,
      story: `如果 传感器 [yc:3] (${theaterVal.value}) > 38，而且 允许开关 [yx:0] (${theaterSwitchOn.value ? 1 : 0}) == 1 → 就把目标调成 500；否则保持 1000。`,
      badge: condHit ? "条件成立 · 正在降功率" : "安全状态 · 保持正常",
      actionText: condHit
        ? "动作已触发：向 [遥调:4] 下发功率 500，并记日志“温度偏高自动降载”。"
        : theaterSwitchOn.value
          ? "当前未超 38°C，执行“否则”分支：向 [遥调:4] 下发正常功率 1000。"
          : "自动控制开关 [yx:0] 处于关闭状态，积木保持安静待命。"
    }
  }
  const active = theaterLatchOn.value
  return {
    active,
    story: `记住状态：只要电量 [yc:5] (${theaterVal.value}%) 跌破 20% 就记住“充电=1”；哪怕充到 50% 也继续记住，直到超过 90% 才复位为“休息=0”。`,
    badge: active ? "记忆锁=1 · 充电进行中" : "记忆锁=0 · 待机休息",
    actionText: active
      ? "输出开启信号 ON → 自动触发「顺序接力流水线」：第1步合闸 → 等1秒调功率500 → 记日记。"
      : "电量已足够或待机中，记忆锁保持关闭。"
  }
})

const quickSteps = [
  {
    num: "第 1 步",
    title: "选装置、挑一块喜欢的积木",
    desc: "在顶部选好转发装置，从左边（或双击画布按 Tab）挑一个蓝色的“趣味积木”拖到无限画布里。想画布更大？点边缘 « 把两边收起来！"
  },
  {
    num: "第 2 步",
    title: "看着“积木翻译官”像填空一样调数字",
    desc: "点击积木后，右边面板最上方会自动翻译成一句人话（比如“如果 [yc:3] > 38 就把功率调成 500”），不用写公式，点选点和下拉选项就行。"
  },
  {
    num: "第 3 步",
    title: "点「试一试」拖滑块看成果",
    desc: "打开顶部「试一试」，拖动虚拟滑块或点“随机试试”，积木与连线瞬间高亮，下发日志一条条弹出来——确认满意就可以导出 JSON 下发啦！"
  }
]

const shortcutRows = [
  {
    action: "收起 / 展开左右侧栏",
    keys: "[ 键（左栏） · ] 键（右栏）",
    note: "也可以直接点画布左右边缘的 « / » 小把手；收起右栏后双击积木会自动帮你弹开"
  },
  {
    action: "平移无限画布",
    keys: "右键拖拽 / 空格+左键 / 抓手模式",
    note: "画布向四面无限延伸，迷路了随时点顶栏「画布视图 -> 适配全览」或右下角小地图"
  },
  {
    action: "放大与缩小",
    keys: "鼠标滚轮 / 顶栏 - 100% +",
    note: "以鼠标箭头为中心丝滑缩放，卡片文字再小也很清楚"
  },
  {
    action: "1秒召唤任意积木",
    keys: "空白画布双击 / Tab / /",
    note: "直接在鼠标位置弹出快捷搜索框，输入“如果 / 记忆 / PID”回车就落块"
  },
  {
    action: "把两块积木连起来",
    keys: "点一下小圆点→再点终点圆点 / 拖过去",
    note: "默认平滑曲线自动错开不叠线；拖靠近目标圆点 24px 自动磁吸；按 Esc 取消"
  },
  {
    action: "高亮追踪与删除连线",
    keys: "鼠标停在线上点 × / 选中按 Del / 右键",
    note: "鼠标移到连线上会自动高亮整条路径并淡化无关连线，点线中点红色 × 即可一秒拆线"
  },
  {
    action: "框选多块并整齐排队",
    keys: "左键框选 / Ctrl+A / 顶栏对齐图标",
    note: "选中 2 个及以上积木后，顶栏自动出现左对齐、垂直居中、等距排列图标"
  },
  {
    action: "右键魔法菜单（旁路/克隆）",
    keys: "右键点击积木 / 连线 / 空白处",
    note: "不想删积木又想暂时让它休息？右键点「旁路 Bypass」即可屏蔽它"
  },
  {
    action: "撤销 / 重做 / 复制 / 删除",
    keys: "Ctrl+Z / Ctrl+Y / Ctrl+D / Delete",
    note: "画错了随时 Ctrl+Z 后悔药；在弹窗打字时会自动锁定 Delete 防止误删积木"
  }
]

const selectedBlockCat = ref("all")
const blockCategories = [
  { value: "all", label: "全部积木 (22)" },
  { value: "starter", label: "★ 零基础趣味积木 (5)" },
  { value: "compute", label: "魔法计算与调功 (9)" },
  { value: "condition", label: "哨兵条件与侦探 (5)" },
  { value: "gate", label: "逻辑拼接门 (1)" },
  { value: "output", label: "动作与群控 (1)" },
  { value: "aux", label: "标签与画布分区 (3)" }
]

const blockCatalog = [
  {
    code: "IF-DO",
    title: "如果…就…积木",
    cat: "starter",
    catLabel: "★ 趣味入门",
    analogy: "如果天黑了，就打开台灯；否则把台灯关掉。",
    desc: "1 块积木就能顶过去 4 个框！直接选定测点、比较符号（支持“数值变了”）、目标动作和可选“否则”动作，不用连线也能跑。",
    inputs: "额外条件 · 设定值（均可选）",
    outputs: "条件成立信号（可串给别人）",
    tip: "新手做第 1 个小项目首选这块！打开「否则」开关就能实现自动恢复。"
  },
  {
    code: "LATCH",
    title: "记忆自锁开关",
    cat: "starter",
    catLabel: "★ 趣味入门",
    analogy: "水箱自动抽水机：低于 20% 记住开抽，一直抽到 90% 才停！",
    desc: "有记性的开关（SR 触发器）。支持“高低双阈值记忆”（防在临界点反复跳闸）和“两路条件分别开启/复位”，还自带一键自动下发开关。",
    inputs: "开启触发 · 关闭复位（可选）",
    outputs: "开启信号 · 关闭信号 · 记忆值(0/1)",
    tip: "做水泵、风机、电池充放电保护时超级好用，中间回差区不会乱晃。"
  },
  {
    code: "SEQ",
    title: "顺序接力流水线",
    cat: "starter",
    catLabel: "★ 趣味入门",
    analogy: "接力赛跑：第 1 棒先开闸，等 1 秒第 2 棒再调功率，最后第 3 棒写日记。",
    desc: "把一串有先后顺序的遥控、遥调、日志动作排成可视化步骤条，每步可单独设定等待毫秒数，编译为标准延时序列。",
    inputs: "开始接力（触发条件，也可内部直填）",
    outputs: "按时间顺序依次发出全套动作指令",
    tip: "可以点击「+ 加一步动作」自由增加步骤，用来做顺序启停最清晰。"
  },
  {
    code: "GUARD",
    title: "心跳离线卫士",
    cat: "starter",
    catLabel: "★ 趣味入门",
    analogy: "巡逻保安每隔几秒点一次名，谁半天不动弹就立刻拉响警报。",
    desc: "专门盯着关键传感器看：支持“数值卡死不动 N 秒（iskeep=1）”或“一直掉线为 0”，超限立刻发出橙色告警脉冲。",
    inputs: "无需连线（内部直选要盯防的测点）",
    outputs: "异常告警（bool，可连给执行块发告警）",
    tip: "把超时设为 10000ms（10 秒），在试一试里若长期不调数值就会看到它告警哦！"
  },
  {
    code: "BRANCH",
    title: "步骤分流判官",
    cat: "starter",
    catLabel: "★ 趣味入门",
    analogy: "闯关路口的红绿分流牌：答对走上面领奖励（YES），答错不用手写取反，直接走下面进下一关（NO）！",
    desc: "专为步骤一~步骤十一这种顺序流程图打造的双出口门。支持连入上一步使能信号，自动把本步条件 AND 上步链条并生成正反两路分支。",
    inputs: "上步进入使能（可省略）",
    outputs: "成立 YES · 否则→下步 NO",
    tip: "画并/离网、通讯检测、开关分合等“满足停机、不满足继续往下走”的流程时，一块顶两块用！"
  },
  {
    code: "SCALE",
    title: "数值魔法缩放器",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "就像玩具比例尺，把 [0~100]% 滑块等比例变成 [0~5000] kW 功率。",
    desc: "把任意输入范围线性映射到目标范围，内置安全护栏（Clamp 上下限锁死，不怕算爆）与四舍五入/向上/向下取整开关。",
    inputs: "输入值（或直选测点）",
    outputs: "缩放结果 ($变量)",
    tip: "当你需要把百分数、电压或开度换算成功率目标时，用它 5 秒搞定复杂数学式。"
  },
  {
    code: "PULSE",
    title: "瞬间变化侦探",
    cat: "condition",
    catLabel: "哨兵条件与侦探",
    analogy: "专拍起跑发令枪的摄影师——只在 0 变 1 那一瞬间按一次快门。",
    desc: "抓拍开关上升沿（0→1）、下降沿（1→0）或任意数值突然变化的一瞬间（编译为 iskeep=0），适合做“刚合闸时发一次通知”。",
    inputs: "监测点（或内部直选遥信/遥测）",
    outputs: "变位脉冲（仅变化瞬间 True）",
    tip: "配合“试一试”拨动一次开关就能亲眼看到它抓拍变位瞬间。"
  },
  {
    code: "CALC",
    title: "公式与批量聚合",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "万能作业本：一次列出好几行算式，还能用 SUM 一口气加总 100 台机器。",
    desc: "在一个块内同时定义多行 $变量，全面支持 SUM(type,start,end) 区间求和及全部 11 个规约函数，也支持「宽屏表格编辑」。",
    inputs: "IN1..INn（可自由增减或全删直选测点）",
    outputs: "$变量1..$变量n",
    tip: "公式比较长的时候，右键或双击打开「宽屏表格编辑」写起来最爽。"
  },
  {
    code: "PID",
    title: "PID / PI 闭环调节",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "老司机踩油门巡航：离目标远就多给点力，快到了就轻轻微调，稳稳停在目标线。",
    desc: "针对 AGC 有功 / AVC 无功闭环调节，内置 Kp/Ki/Kd、控制死区和 MIN/MAX 安全限幅钳位。",
    inputs: "设定 SP · 反馈 PV",
    outputs: "输出 OUT · 偏差 ERR",
    tip: "SP 和 PV 不用连线也能直接在右边面板点选测点或填 $变量。"
  },
  {
    code: "DROOP",
    title: "一次调频 / 下垂",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "电网频率掉下来一点点，电站就自动多发一点力气帮着顶住。",
    desc: "支持 P-f 有功-频率与 Q-U 无功-电压双向死区下垂特性，自动输出带死区增量与越死区开关信号。",
    inputs: "实测 X · 基准 X0",
    outputs: "增量 ΔP/Q · 越死区",
    tip: "正负死区可不对称设置（如 +0.03 / -0.03 Hz），输出可直接叠加上当前功率。"
  },
  {
    code: "CURVE",
    title: "分段折线查表",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "画在方格纸上的几段连线：看横坐标多少，顺着折线查出纵坐标该给多少。",
    desc: "自由增删 (X, Y) 拐点并带实时 SVG 折线图预览，编译后自动展开为嵌套 IF 分段线性插值公式。",
    inputs: "输入 X",
    outputs: "查表 Y",
    tip: "拐点顺序乱了没关系，编译器会自动按 X 从小到大排好队再插值。"
  },
  {
    code: "RAMP",
    title: "爬坡限幅与均分",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "爬楼梯不能一步跳十格！慢慢升高功率，再平均分给 100 位小伙伴。",
    desc: "限制每周期最大升/降功率变化率，并可填逆变器台数 N，自动算出「总限值」和「单台分到的功率」。",
    inputs: "目标值 · 当前值",
    outputs: "总限值 · 单机值",
    tip: "有 100 台逆变器时，把“均分台数”填 100，再把“单机值”连到 EXEC 的 V1 即可。"
  },
  {
    code: "SCHED",
    title: "分时/策略计划表",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "每日作息时间表：电费贵的时候多放电，电费便宜时多存电。",
    desc: "从上到下挨行匹配条件分支，常用于储能削峰填谷或负荷分段阶梯控制。",
    inputs: "参考值 IN1",
    outputs: "计划目标",
    tip: "所有条件都不满足时，自动输出最下面的「默认兜底值」。"
  },
  {
    code: "MUX",
    title: "模式优先级切换",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "声音大比拼裁判：紧急停车命令第一优先，其次才听远方调度或本地计划。",
    desc: "多控制源优先级仲裁切换，从第 1 行开始谁满足条件就听谁的。",
    inputs: "分支1 · 分支2",
    outputs: "选中值",
    tip: "务必把“故障闭锁清零”放到第 1 行最高优先级，安全永远第一！"
  },
  {
    code: "DB-P",
    title: "防逆流与死区调功",
    cat: "compute",
    catLabel: "魔法计算与调功",
    analogy: "空调精准恒温：算好目标温度，在 ±5kW 舒适死区内手稳不动，绝不频繁反复调节设备！",
    desc: "自动计算 目标值 = 系统上限报警值 - 稳定间隔（也可选闭环增量模式），只在偏差超出 ±死区(如 5kW) 时输出「越死区调」许可，并同步监测逆功率报警。",
    inputs: "系统功率 · 上限报警值（均可在右边直选）",
    outputs: "目标功率 · 越死区调(bool) · 逆功越限(bool)",
    tip: "把“越死区调”接到下发块的触发线，只有偏差大于 5kW 时才调 PCS，保护设备寿命！"
  },
  {
    code: "COND",
    title: "复合条件矩阵",
    cat: "condition",
    catLabel: "哨兵条件与侦探",
    analogy: "游乐园安检清单：身高够、买票了、安全带扣好了——全打勾才放行。",
    desc: "集中管理多条真假判据，每行可单独设保持/持续防抖时间，支持全部满足(AND)、任一(OR)或 #1 && (#2 || !#3) 组合。",
    inputs: "输入1 · 输入2（可选）",
    outputs: "联锁输出 (bool)",
    tip: "如果用自定义组合，#1 代表第 1 行条件，编译器会自动帮你检查有没有写错号。"
  },
  {
    code: "HYST",
    title: "滞回越限比较",
    cat: "condition",
    catLabel: "哨兵条件与侦探",
    analogy: "空调设定 26°C：降到 25.5°C 才休息，升回 26.5°C 再制冷，防止压缩机啪嗒啪嗒乱跳。",
    desc: "针对电压、SOC、温度等爱抖动的信号设上限、下限和回差保护区。",
    inputs: "测量值",
    outputs: "越上限 · 越下限 · 区内正常",
    tip: "把储能 SOC 上限设为 92%、下限 12%、回差 3%，电池保护稳如泰山。"
  },
  {
    code: "BMS",
    title: "BMS 充放四区管家",
    cat: "condition",
    catLabel: "哨兵条件与侦探",
    analogy: "聪明的电池分拣员：一眼认出当前该按电压还是 SOC 看电量，再分出 4 间互不打架的房间。",
    desc: "支持“电压判断 (1=电压 / 0=SOC)”实时切换，自动算出互斥的 4 个布尔分区：能充能放、仅可放(满充)、仅可充(放尽清零)、过低强充(10%额定功率)。",
    inputs: "电池电压 · 电池SOC（均可在右边直选）",
    outputs: "能充能放 · 仅可放 · 仅可充 · 过低强充10% · 回充功率",
    tip: "可在属性里切换充电负值(-10%)或正值(+10%)约定，并注意在回充与放电截止间留出足够电压回差防抖！"
  },
  {
    code: "TON",
    title: "延时防抖定时器",
    cat: "condition",
    catLabel: "哨兵条件与侦探",
    analogy: "像等电梯按钮或敲门倒数：持续按满 2 秒不动才算数，手抖碰一下不算！",
    desc: "独立设置持续防抖时间 (ms) 或瞬时脉冲模式，可连线也能直接内联写条件表达式。",
    inputs: "触发信号（可选）",
    outputs: "延时输出 (bool)",
    tip: "需要滤掉现场信号毛刺误动作时，给开关前面串一个 TON 就安心了。"
  },
  {
    code: "GATE",
    title: "多路逻辑门",
    cat: "gate",
    catLabel: "逻辑拼接门",
    analogy: "积木转接头：把好几个“是或否”汇总成一个总开关（全都要 / 有一个就行 / 反过来）。",
    desc: "支持 2~6 路布尔信号 AND（全对）/ OR（任一）/ XOR（不同）/ NOT（唱反调）组合。",
    inputs: "I1..I6 (NOT 为 1 路)",
    outputs: "逻辑总开关 (bool)",
    tip: "在右边下拉切换成 NOT 时，它会自动缩成单脚反相门。"
  },
  {
    code: "EXEC",
    title: "策略与群控下发",
    cat: "output",
    catLabel: "动作与群控",
    analogy: "发号施令的广播站：一旦亮绿灯，立刻按排队间隔给 100 台设备同时发号令！",
    desc: "支持 0~9 全部指令类型，内置内联条件和「1~500 台错峰群控生成器」；只下发固定数字(0/1)时自动隐藏多余数值抓手，需要动态传值时填入 {V1}/{V2} 即可显示。",
    inputs: "触发（始终显示）· 数值1 / 数值2（按需自动出现）",
    outputs: "直接生成标准 configs 下发规则",
    tip: "点开「批量群控生成器」，填起始点号、台数 100、间隔 20ms，1 秒钟生成 100 条队列；若指令里写了 {V1} 或在属性栏勾选显示，「数值1」小圆点会自动出现！"
  },
  {
    code: "$Ref / PT / 分区",
    title: "复用标签 · 单点 · 分区框",
    cat: "aux",
    catLabel: "标签与画布分区",
    analogy: "便签贴和彩色地垫：跨过大画布传递变量名字，并用彩色地垫把区域圈起来。",
    desc: "$Ref 用来跨区借用别的算式算出的 $变量；PT 把单个重要测点放到画布上；分区框可以拖角缩放，把整个画布划出清晰房间。",
    inputs: "无",
    outputs: "变量传递 / 单点读数 / 画布视觉分组",
    tip: "画大图时先放两张不同颜色的“分区框”，把输入、计算、下发分开放，一目了然！"
  }
]

const filteredBlocks = computed(() => {
  if (selectedBlockCat.value === "all") return blockCatalog
  if (selectedBlockCat.value === "aux") return blockCatalog.filter((b) => b.cat === "aux" || b.cat === "note")
  return blockCatalog.filter((b) => b.cat === selectedBlockCat.value)
})

const fnKeyword = ref("")
const fnCategory = ref("all")
const fnCategories = [
  { value: "all", label: "全部 (11)" },
  { value: "math", label: "数学运算" },
  { value: "round", label: "取整" },
  { value: "select", label: "大小限位与分支" },
  { value: "batch", label: "百台群求和" }
]

const filteredFunctions = computed(() => {
  const kw = fnKeyword.value.trim().toLowerCase()
  return LOGIC_FUNCTIONS.filter((fn) => {
    const catHit = fnCategory.value === "all" || fn.category === fnCategory.value
    if (!catHit) return false
    if (!kw) return true
    return (
      fn.name.toLowerCase().includes(kw) || fn.desc.toLowerCase().includes(kw) || fn.example.toLowerCase().includes(kw)
    )
  })
})

const questTemplateCards = [
  {
    id: "quest_if_fan",
    tag: "第 1 关 · 秒搭",
    name: "如果温度高就降功率 · 开关变位抓拍",
    desc: "只用 1 个「如果…就…积木」实现过温限载 + 恢复，附带 1 个瞬间变位抓拍侦探，10 秒看懂全部原理。",
    chain: "IF-DO ([yc:3] > 38 → 500 / 否则 1000) + PULSE ([yx:0] 上升沿)"
  },
  {
    id: "quest_latch_seq",
    tag: "第 2 关 · 记性",
    name: "缺电自动充 · 顺序接力启停与断线卫士",
    desc: "电量低于 20% 记住开启充电、高于 90% 停止，然后像接力赛一样分 3 步合闸调功率，同时有哨兵盯着电池心跳。",
    chain: "LATCH (记忆锁) → SEQ (3步接力) + GUARD (10秒卫士) → EXEC"
  },
  {
    id: "quest_scale_pulse",
    tag: "第 3 关 · 换算",
    name: "魔法比例缩放器（0~100% 变 0~5000 kW）",
    desc: "把滑块百分比安全等比例放大成逆变器功率目标，自带护栏限幅和四舍五入，并在并网开关合上时下发。",
    chain: "SCALE (0..100 → 0..5000) → EXEC (条件 [yx:0]==1)"
  }
]

const proTemplateCards = [
  {
    id: "pv_agc_control",
    tag: "AGC 群控闭环",
    name: "光伏电站 AGC 群控群调闭环 (20台逆变器示范)",
    desc: "用 SUM(0,10,29) 一句话汇总 20 台逆变器功率，经 PI 闭环调节和爬坡均分，错峰批量遥调 20 台逆变器。",
    chain: "CALC (SUM) → PID → RAMP (均分20台) + COND → EXEC (20条遥调+日志)"
  },
  {
    id: "pv_avc_voltage",
    tag: "AVC 无功调压",
    name: "光伏电站 AVC 无功电压控制",
    desc: "监测母线电压 [yc:3] 是否跑出滞回安全带，联合 Q-U 无功下垂计算无功目标并触发调压遥调。",
    chain: "HYST (母线电压) → GATE (OR) + DROOP (Q-U) → EXEC"
  },
  {
    id: "avc_qu_curve",
    tag: "分段折线 Q-U",
    name: "AVC 分段折线 Q-U 曲线与延时联锁",
    desc: "根据标准 4 点 Q-U 折线查表算出无功目标，经过 1.5 秒延时防抖过滤毛刺后安全下发。",
    chain: "CURVE (4点折线) → TON (1500ms防抖) → EXEC (含内联条件)"
  },
  {
    id: "primary_freq_reg",
    tag: "一次调频 P-f",
    name: "新能源场站一次调频 (P-f 下垂)",
    desc: "给电网频率 [yc:4] 设定 ±0.03Hz 死区，越区后快速计算有功增量并与当前功率叠加限幅下发。",
    chain: "DROOP (P-f) → CALC (MIN/MAX叠加) + COND → EXEC"
  },
  {
    id: "bess_soc_charge",
    tag: "储能 BESS",
    name: "储能(BESS)削峰填谷与 SOC 控制",
    desc: "结合电池 SOC 滞回防过充过放、分时计划表与 BMS 在线优先级仲裁，安全控制 PCS 充放电功率。",
    chain: "HYST (SOC) + SCHED (削峰填谷) → MUX → GATE (AND) → EXEC"
  },
  {
    id: "bess_microgrid_11step",
    tag: "光储柴微网 · 全流程",
    name: "光储柴微电网并离网 11 步全流程控制",
    desc: "完整覆盖步骤一至步骤十一：进线柜通讯、并/离网电压切换、逆功率停机、并网300秒停柴发、PCS切模式、总开关分合、分体DCDC、5kW防逆流死区与BMS电压/SOC四区(含10%强充)。",
    chain: "BRANCH (步骤1~10并离网分流) + DB-P (5kW死区) + BMS (电压/SOC四区) → EXEC"
  }
]

function copyExample(text: string) {
  navigator.clipboard.writeText(text)
  ElMessage.success(`已复制示例：${text}`)
}

function goGraph(templateId?: string) {
  if (templateId) {
    router.push({ path: "/superSet/logicGraph", query: { template: templateId } })
  } else {
    router.push("/superSet/logicGraph")
  }
}

function scrollToSection(id: string) {
  activeSection.value = id
  const el = document.getElementById(id)
  if (el && scrollContainerRef.value) {
    const top = el.offsetTop - 16
    scrollContainerRef.value.scrollTo({ top, behavior: "smooth" })
  }
}

function onContentScroll() {
  const container = scrollContainerRef.value
  if (!container) return
  const scrollTop = container.scrollTop + 80
  for (let i = tocItems.length - 1; i >= 0; i--) {
    const el = document.getElementById(tocItems[i].id)
    if (el && el.offsetTop <= scrollTop) {
      activeSection.value = tocItems[i].id
      break
    }
  }
}
</script>

<style scoped lang="scss">
.logic-manual-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
  color: #0f172a;
  overflow: hidden;
}

.manual-header {
  height: 54px;
  padding: 0 20px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
  .header-left {
    display: flex;
    align-items: baseline;
    gap: 12px;
    min-width: 0;
    overflow: hidden;
  }
  .header-kicker {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #0284c7;
    white-space: nowrap;
  }
  .header-title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
    white-space: nowrap;
  }
  .header-sub {
    font-size: 12px;
    color: #64748b;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
}

.manual-body {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.manual-toc {
  width: 226px;
  flex-shrink: 0;
  background: #ffffff;
  border-right: 1px solid #e2e8f0;
  padding: 18px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow-y: auto;
  .toc-label {
    font-size: 11px;
    font-weight: 700;
    color: #64748b;
    letter-spacing: 0.05em;
    padding: 0 8px 8px;
  }
  .toc-nav {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .toc-link {
    width: 100%;
    text-align: left;
    border: 1px solid transparent;
    background: transparent;
    border-radius: 6px;
    padding: 8px 10px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    color: #475569;
    font-size: 13px;
    transition: all 0.14s ease;
    &:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
    &.is-active {
      background: #f0f9ff;
      border-color: #bae6fd;
      color: #0369a1;
      font-weight: 600;
    }
    .toc-num {
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-variant-numeric: tabular-nums;
      color: #94a3b8;
    }
    &.is-active .toc-num {
      color: #0284c7;
    }
  }
  .toc-meta {
    margin-top: 20px;
    padding-top: 14px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    .meta-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      .meta-k {
        color: #64748b;
      }
      .meta-v {
        color: #1e293b;
        font-weight: 600;
      }
    }
  }
}

.manual-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px 48px;
  scroll-behavior: smooth;
}

.manual-section {
  max-width: 1080px;
  margin-bottom: 36px;
  padding-bottom: 28px;
  border-bottom: 1px solid #e2e8f0;
  &:last-child {
    border-bottom: none;
  }
}

.sec-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 16px;
  .sec-index {
    font-size: 12px;
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
    color: #0284c7;
    background: #f0f9ff;
    border: 1px solid #bae6fd;
    border-radius: 5px;
    padding: 3px 8px;
    margin-top: 2px;
  }
  .sec-title {
    margin: 0 0 4px;
    font-size: 18px;
    font-weight: 700;
    color: #0f172a;
  }
  .sec-lead {
    margin: 0;
    font-size: 13px;
    line-height: 1.65;
    color: #475569;
  }
}

.analogy-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.analogy-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 13px 14px;
  .ana-badge {
    font-size: 11px;
    font-weight: 700;
    color: #0369a1;
    margin-bottom: 5px;
  }
  .ana-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 6px;
  }
  .ana-desc {
    margin: 0;
    font-size: 12px;
    line-height: 1.6;
    color: #475569;
  }
}

.mini-theater {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 14px 16px;
  margin-bottom: 14px;
  .theater-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    padding-bottom: 12px;
    border-bottom: 1px solid #f1f5f9;
    margin-bottom: 12px;
  }
  .theater-title {
    font-size: 14px;
    font-weight: 700;
    color: #0f172a;
  }
  .theater-sub {
    font-size: 12px;
    color: #64748b;
    margin-top: 2px;
  }
  .theater-mode-switch {
    display: flex;
    gap: 6px;
  }
  .theater-body {
    display: grid;
    grid-template-columns: 1.05fr 1fr;
    gap: 14px;
    align-items: stretch;
  }
  .theater-controls {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
  }
  .ctrl-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    .ctrl-name {
      font-size: 12.5px;
      font-weight: 600;
      color: #1e293b;
    }
    .ctrl-val {
      font-size: 16px;
      color: #0284c7;
    }
  }
  .theater-slider {
    width: 100%;
    accent-color: #0284c7;
    cursor: pointer;
  }
  .ctrl-hints {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: #64748b;
    margin-top: 4px;
  }
  .ctrl-switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid #e2e8f0;
    font-size: 12px;
    color: #334155;
  }
  .theater-output {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    transition:
      border-color 0.16s ease,
      background-color 0.16s ease;
    &.is-active {
      background: #f0fdf4;
      border-color: #86efac;
    }
  }
  .out-label {
    font-size: 11px;
    font-weight: 700;
    color: #0369a1;
  }
  .out-story {
    font-size: 12.5px;
    line-height: 1.55;
    color: #1e293b;
    font-weight: 500;
  }
  .out-result-line {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 7px 9px;
  }
  .res-tag {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 4px;
    background: #f1f5f9;
    color: #475569;
    white-space: nowrap;
    &.is-on {
      background: #dcfce7;
      color: #15803d;
    }
  }
  .res-action {
    font-size: 12px;
    color: #334155;
    line-height: 1.45;
  }
  .out-foot {
    margin-top: auto;
    display: flex;
    justify-content: flex-end;
  }
}

.spec-banner {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 12px 16px;
  .banner-title {
    font-size: 12.5px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 8px;
  }
  .banner-items {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .banner-item {
    font-size: 12px;
    color: #334155;
    line-height: 1.55;
  }
}

.steps-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.step-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 13px 14px;
  .step-num {
    font-size: 11px;
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: #0284c7;
    margin-bottom: 4px;
  }
  .step-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 6px;
  }
  .step-desc {
    margin: 0;
    font-size: 12px;
    line-height: 1.6;
    color: #475569;
  }
}

.layout-tip-box {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  .tip-col {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px 14px;
  }
  .tip-head {
    font-size: 13px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 8px;
  }
  .tip-list {
    margin: 0;
    padding-left: 16px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 12px;
    line-height: 1.55;
    color: #475569;
  }
}

.manual-table-wrap {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
}

.manual-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
  th {
    background: #f8fafc;
    color: #334155;
    font-weight: 700;
    text-align: left;
    padding: 9px 12px;
    border-bottom: 1px solid #e2e8f0;
  }
  td {
    padding: 9px 12px;
    border-bottom: 1px solid #f1f5f9;
    color: #334155;
    line-height: 1.5;
    vertical-align: top;
  }
  tr:last-child td {
    border-bottom: none;
  }
  .td-strong {
    font-weight: 600;
    color: #0f172a;
  }
}

.block-filter-bar,
.fn-cat-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.block-filter-bar {
  margin-bottom: 12px;
}

.filter-btn {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #475569;
  border-radius: 5px;
  padding: 4px 11px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
  &:hover {
    border-color: #0284c7;
    color: #0284c7;
  }
  &.is-active {
    background: #0f172a;
    border-color: #0f172a;
    color: #ffffff;
    font-weight: 600;
  }
}

.blocks-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.block-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  .blk-head {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .blk-code {
    font-size: 11px;
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: #4f46e5;
    background: #eef2ff;
    border: 1px solid #c7d2fe;
    border-radius: 4px;
    padding: 1px 6px;
  }
  .blk-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #0f172a;
  }
  .blk-cat {
    margin-left: auto;
    font-size: 11px;
    color: #64748b;
  }
  .blk-analogy {
    font-size: 12px;
    font-weight: 600;
    color: #0369a1;
    background: #f0f9ff;
    border: 1px solid #e0f2fe;
    border-radius: 5px;
    padding: 5px 8px;
    line-height: 1.45;
  }
  .blk-desc {
    margin: 0;
    font-size: 12px;
    line-height: 1.55;
    color: #334155;
  }
  .blk-io {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 11.5px;
    color: #475569;
    background: #f8fafc;
    border: 1px solid #f1f5f9;
    border-radius: 5px;
    padding: 6px 8px;
  }
  .blk-tip {
    font-size: 11.5px;
    line-height: 1.5;
    color: #0f766e;
  }
}

.sub-block {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 14px;
  .sub-title {
    margin: 0 0 10px;
    font-size: 13px;
    font-weight: 700;
    color: #0f172a;
  }
  .pt-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 8px;
  }
  .pt-cell {
    display: flex;
    align-items: center;
    gap: 6px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 5px;
    padding: 5px 8px;
    font-size: 12px;
    .pt-val {
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #dc2626;
    }
    .pt-lbl {
      color: #334155;
    }
  }
}

.fn-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.fn-sig {
  font-weight: 700;
  color: #4338ca;
  background: #eef2ff;
  padding: 2px 6px;
  border-radius: 4px;
}

.fn-example {
  color: #0f172a;
  background: #f1f5f9;
  padding: 2px 6px;
  border-radius: 4px;
}

.syntax-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.syntax-card {
  background: #ffffff;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
  padding: 12px 14px;
  &.is-warn {
    border-color: #fecaca;
    .syn-title {
      color: #b91c1c;
    }
  }
  .syn-title {
    font-size: 12.5px;
    font-weight: 700;
    color: #15803d;
    margin-bottom: 8px;
  }
  .syn-list {
    margin: 0;
    padding-left: 16px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 12px;
    color: #334155;
    line-height: 1.5;
  }
}

.tpl-group-label {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 10px;
}

.tpl-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.tpl-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  .tpl-top {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .tpl-tag {
    font-size: 11px;
    font-weight: 700;
    color: #0369a1;
    background: #f0f9ff;
    border: 1px solid #bae6fd;
    border-radius: 4px;
    padding: 1px 6px;
    white-space: nowrap;
    &.is-pro {
      color: #4338ca;
      background: #eef2ff;
      border-color: #c7d2fe;
    }
  }
  .tpl-name {
    margin: 0;
    font-size: 13.5px;
    font-weight: 700;
    color: #0f172a;
  }
  .tpl-desc {
    margin: 0;
    font-size: 12px;
    line-height: 1.55;
    color: #475569;
  }
  .tpl-flow {
    font-size: 11.5px;
    color: #1e293b;
    background: #f8fafc;
    border: 1px solid #f1f5f9;
    border-radius: 5px;
    padding: 6px 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    .flow-label {
      color: #64748b;
      font-family: inherit;
    }
  }
  .tpl-footer {
    margin-top: auto;
    padding-top: 4px;
  }
}

code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  background: #f1f5f9;
  padding: 1px 4px;
  border-radius: 3px;
  color: #0f172a;
}

.kbd-code {
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  padding: 2px 6px;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1120px) {
  .analogy-grid,
  .steps-grid,
  .layout-tip-box,
  .theater-body,
  .blocks-grid,
  .syntax-grid,
  .tpl-grid {
    grid-template-columns: 1fr;
  }
  .sub-block .pt-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
