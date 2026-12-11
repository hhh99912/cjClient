<template>
  <div id="drag-box" class="monitor-container">
    <!-- ===== 顶部工具栏 ===== -->
    <div class="toolbar">
      <div class="toolbar-left">
        <span class="app-title">📡 监控看板</span>
        <div class="stats-badges">
          <span class="badge badge-yc">YC {{ checkList.length }}</span>
          <span class="badge badge-yx">YX {{ yxCheckList.length }}</span>
          <span class="badge badge-sse" :class="{ 'badge-connected': sseConnected }">
            {{ sseConnected ? "● 已连接" : "○ 未连接" }}
          </span>
        </div>
      </div>
      <div class="toolbar-right">
        <el-button size="small" type="primary" @click="openSubscribeDialog">订阅管理</el-button>
        <el-button size="small" :type="chartRunning ? 'warning' : 'success'" @click="toggleChart">
          {{ chartRunning ? "⏸ 停止" : "▶ 开始" }}
        </el-button>
        <el-button size="small" @click="openLookpointDialog">观察点</el-button>
        <el-button size="small" type="danger" @click="openYk">控制命令</el-button>
      </div>
    </div>

    <!-- ===== 数据展示区 ===== -->
    <div class="data-area" id="drag-top">
      <div class="data-scroll">
        <template v-for="group in deviceGroups" :key="group.devid">
          <div class="device-group" :class="{ 'row-full': isFullRow(group) }">
            <div class="group-header">
              <span class="group-title">{{ group.devname }}</span>
              <span class="group-id">#{{ group.devid }}</span>
              <span class="group-count">
                <span class="count-yc">YC:{{ group.ycList.length }}</span>
                <span class="count-yx" v-if="group.yxList.length">YX:{{ group.yxList.length }}</span>
              </span>
            </div>
            <div class="group-body">
              <div v-if="group.ycList.length" class="yc-section">
                <div class="yc-grid">
                  <div v-for="point in group.ycList" :key="'yc_' + point.ycid" class="yc-cell">
                    <span class="cell-label" :title="`[${point.ycid}] ${point.ycname}`">
                      <span class="cell-point-id">[{{ point.ycid }}]</span>
                      <span class="cell-point-name">{{ point.ycname }}</span>
                    </span>
                    <div class="cell-value-box">
                      <span class="cell-value">{{ point.value }}</span>
                      <span class="cell-unit">{{ point.dw }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="group.yxList.length" class="yx-section">
                <div class="yx-grid">
                  <div
                    v-for="point in group.yxList"
                    :key="'yx_' + point.ycid"
                    class="yx-cell"
                    :class="{ 'yx-active': point.value == 1 }"
                  >
                    <span class="cell-label">
                      <span class="cell-point-id">[{{ point.ycid }}]</span>
                      <span class="cell-point-name">{{ point.ycname }}</span>
                    </span>
                    <span class="yx-status" :class="point.value == 1 ? 'status-on' : 'status-off'">
                      {{ point.value == 1 ? "● 合" : "○ 分" }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
        <div v-if="deviceGroups.length === 0" class="empty-data">
          <p>暂无订阅数据</p>
          <el-button size="small" type="primary" @click="openSubscribeDialog">前往订阅</el-button>
        </div>
      </div>
    </div>

    <div id="resize" class="resize-line" @mousedown="handleMouseDown"><div class="resize-handle" /></div>

    <!-- ===== 图表区 ===== -->
    <div class="chart-area">
      <div class="chart-header">
        <span class="chart-title">📈 实时曲线</span>
        <div class="chart-controls">
          <el-button size="small" @click="clearChart" :disabled="!chartRunning">清空</el-button>
        </div>
      </div>
      <div class="echarts-container" ref="echartsContainer" />
    </div>

    <!-- ===== 订阅管理对话框 ===== -->
    <el-dialog
      v-model="subscribeDialogVisible"
      title="订阅管理"
      width="960px"
      draggable
      @open="onSubscribeDialogOpen"
      :modal="true"
      :lock-scroll="false"
    >
      <div class="subscribe-dialog">
        <div class="device-panel">
          <div class="panel-header">
            <span>装置列表</span><span class="panel-count">{{ subscribeFilteredDevices.length }}台</span>
          </div>
          <el-input
            v-model="subscribeDeviceSearch"
            placeholder="搜索装置"
            size="small"
            clearable
            class="search-input"
          />
          <div class="device-scroll">
            <div
              v-for="d in subscribeFilteredDevices"
              :key="d.id"
              class="device-card"
              :class="{ active: subscribeSelectedDeviceId === d.id }"
              @click="onSelectDevice(d)"
            >
              <div class="device-name">{{ d.name }}</div>
              <div class="device-meta">
                <span class="device-id">#{{ d.id }}</span> YC:{{ d.ycnum }} YX:{{ d.yxnum }}
              </div>
            </div>
          </div>
        </div>
        <div class="point-panel">
          <div v-if="!subscribeSelectedDeviceId" class="no-device"><p>请选择左侧装置</p></div>
          <template v-else>
            <div class="panel-header">
              <span>{{ subscribeSelectedDevice?.name }}</span
              ><el-button size="small" type="primary" @click="saveSubscribe" :loading="subscribeSaving"
                >保存订阅</el-button
              >
            </div>
            <el-tabs v-model="subscribeActivePointType" @tab-click="onTabClick" class="point-tabs">
              <el-tab-pane label="遥测 YC" name="yc">
                <div class="point-scroll">
                  <div
                    v-for="pt in subscribeYcPoints"
                    :key="pt.pointId"
                    class="point-row"
                    :class="{ checked: pt.subscribed }"
                    @click="pt.subscribed = !pt.subscribed"
                  >
                    <span class="point-id">[{{ pt.pointId }}]</span><span class="point-name">{{ pt.pointName }}</span
                    ><span v-if="pt.unit" class="point-unit">{{ pt.unit }}</span>
                  </div>
                </div>
              </el-tab-pane>
              <el-tab-pane label="遥信 YX" name="yx">
                <div class="point-scroll">
                  <div
                    v-for="pt in subscribeYxPoints"
                    :key="pt.pointId"
                    class="point-row"
                    :class="{ checked: pt.subscribed }"
                    @click="pt.subscribed = !pt.subscribed"
                  >
                    <span class="point-id">[{{ pt.pointId }}]</span><span class="point-name">{{ pt.pointName }}</span>
                  </div>
                </div>
              </el-tab-pane>
            </el-tabs>
          </template>
        </div>
      </div>
    </el-dialog>

    <!-- ===== 遥控对话框 ===== -->
    <el-dialog
      v-model="ykDialogVisible"
      title="控制命令"
      width="520px"
      draggable
      @open="onYkDialogOpen"
      :modal="true"
      :lock-scroll="false"
    >
      <el-form label-width="80px" size="small">
        <el-form-item label="选择装置">
          <el-select
            v-model="ykDialogDev"
            placeholder="请选择装置"
            value-key="id"
            style="width: 100%"
            @change="onYkDevChange"
          >
            <el-option v-for="o in ykDialogDevList" :key="o.id" :label="o.name" :value="o" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作类型">
          <el-radio-group v-model="ykDialogYkRadio" @change="onYkRadioChange">
            <el-radio-button value="0">遥控</el-radio-button>
            <el-radio-button value="1">遥调</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <template v-if="ykDialogYkRadio === '0'">
          <el-form-item label="选择遥控">
            <el-select v-model="ykDialogSelectedYk" placeholder="请选择遥控点" value-key="no" style="width: 100%">
              <el-option v-for="o in ykDialogYkOptions" :key="o.no" :label="o.no + ' ' + o.name" :value="o" />
            </el-select>
          </el-form-item>
          <el-form-item label="控制指令">
            <el-radio-group v-model="ykDialogCmdVal">
              <el-radio-button :value="1">控合</el-radio-button>
              <el-radio-button :value="0">控分</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item>
            <el-row :gutter="12">
              <el-col :span="12"
                ><el-button type="warning" @click="executeYk('selectYK')" style="width: 100%"
                  >遥控选择</el-button
                ></el-col
              >
              <el-col :span="12"
                ><el-button type="danger" @click="executeYk('oprateYK')" style="width: 100%"
                  >遥控执行</el-button
                ></el-col
              >
            </el-row>
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="选择遥控">
            <el-select v-model="ykDialogSelectedYk" placeholder="请选择遥控点" value-key="no" style="width: 100%">
              <el-option v-for="o in ykDialogYkOptions" :key="o.no" :label="o.no + ' ' + o.name" :value="o" />
            </el-select>
          </el-form-item>
          <el-form-item label="遥调值">
            <el-input v-model="ykDialogYtValue" placeholder="请输入遥调值" type="number" />
          </el-form-item>
          <el-form-item>
            <el-row :gutter="12">
              <el-col :span="12"
                ><el-button type="warning" @click="executeYk('selectYT')" style="width: 100%"
                  >遥调选择</el-button
                ></el-col
              >
              <el-col :span="12"
                ><el-button type="danger" @click="executeYk('oprateYT')" style="width: 100%"
                  >遥调执行</el-button
                ></el-col
              >
            </el-row>
          </el-form-item>
        </template>
      </el-form>
    </el-dialog>

    <!-- ===== 观察点对话框 ===== -->
    <el-dialog v-model="lookpointVisible" title="选择观察点" width="500px" draggable :modal="true" :lock-scroll="false">
      <el-input v-model="lookpointSearch" placeholder="搜索测点" size="small" clearable style="margin-bottom: 12px" />
      <el-checkbox-group v-model="lookpoint" class="lookpoint-scroll">
        <div v-for="d in filteredLookpoints" :key="d.devid + '_' + d.ycid" class="lookpoint-item">
          <el-checkbox :label="d">{{ d.devname }}-[{{ d.ycid }}] {{ d.ycname }}</el-checkbox>
        </div>
      </el-checkbox-group>
      <template #footer>
        <el-button size="small" @click="lookpointVisible = false">取消</el-button>
        <el-button size="small" type="primary" @click="confirmLookpoint">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, computed, watch, onMounted, onUnmounted, onActivated, onDeactivated, nextTick } from "vue"
import * as echarts from "echarts"
import { ElMessage } from "element-plus"
import { getAllDeviceFromDB, getPointsByDeviceId, getMonitorYcYxList, replaceMonitorSubscribe } from "@/api/pskxDB"
import { controlPoint, updateRealtimeSub } from "@/api/pskxRtdb"

import { createEventSource } from "@/mock/sseMock"

// 优化后的配置
const SAMPLE_INTERVAL = 500 // 采样间隔500ms，减少数据量
const DISPLAY_DURATION = 10 * 60 // 10分钟

export default {
  name: "monitor",
  setup() {
    // ========== 响应式数据 ==========
    const lookpointVisible = ref(false)
    const lookpoint = ref([])
    const lookpointSearch = ref("")
    const chartRunning = ref(false)

    const devList = ref([])
    const checkList = ref([])
    const yxCheckList = ref([])

    let _deviceCache = null
    const _pointsCache = {}

    // SSE
    const sseConnected = ref(false)
    const sseSessionId = ref(null)
    let eventSource = null

    // 数据缓冲区 - 用于批量处理
    let dataBuffer = []
    let bufferFlushTimer = null
    const BUFFER_FLUSH_INTERVAL = 100 // 100ms刷新一次UI

    // 图表
    const echartsContainer = ref(null)
    let chart = null
    let chartDataMap = {}
    const lastSampleTime = {}
    let chartTimer = null

    // 订阅对话框
    const subscribeDialogVisible = ref(false)
    const subscribeDeviceSearch = ref("")
    const subscribeSelectedDeviceId = ref(null)
    const subscribeSelectedDevice = ref(null)
    const subscribeActivePointType = ref("yc")
    const subscribeSaving = ref(false)
    const subscribeAllDevices = ref([])
    const subscribeFilteredDevices = ref([])
    const subscribeYcPoints = ref([])
    const subscribeYxPoints = ref([])
    let _subscribeStatusCache = null

    // 遥控对话框
    const ykDialogVisible = ref(false)
    const ykDialogLoading = ref(false)
    const ykDialogDevList = ref([])
    const ykDialogDev = ref(null)
    const ykDialogYkRadio = ref("0")
    const ykDialogSelectedYk = ref(null)
    const ykDialogCmdVal = ref(1)
    const ykDialogYkOptions = ref([])
    const ykDialogYtValue = ref("0.000")

    const dragState = reactive({})

    // ========== 计算属性 ==========
    const deviceGroups = computed(() => {
      const map = {}
      checkList.value.forEach((p) => {
        if (!map[p.devid]) map[p.devid] = { devid: p.devid, devname: p.devname, ycList: [], yxList: [] }
        map[p.devid].ycList.push(p)
      })
      yxCheckList.value.forEach((p) => {
        if (!map[p.devid]) map[p.devid] = { devid: p.devid, devname: p.devname, ycList: [], yxList: [] }
        map[p.devid].yxList.push(p)
      })
      return Object.values(map).sort((a, b) => a.devid - b.devid)
    })

    const filteredLookpoints = computed(() => {
      if (!lookpointSearch.value) return checkList.value
      const kw = lookpointSearch.value.toLowerCase()
      return checkList.value.filter(
        (p) =>
          p.ycname.toLowerCase().includes(kw) || p.devname.toLowerCase().includes(kw) || String(p.ycid).includes(kw)
      )
    })

    const totalPoints = computed(() => {
      let count = 0
      Object.values(chartDataMap).forEach((item) => {
        count += item.data.length
      })
      return count
    })

    const displayDuration = computed(() => {
      if (totalPoints.value === 0) return 0
      let maxTime = 0
      let minTime = Infinity
      Object.values(chartDataMap).forEach((item) => {
        if (item.data.length > 0) {
          const first = item.data[0]?.[0] || 0
          const last = item.data[item.data.length - 1]?.[0] || 0
          if (first < minTime) minTime = first
          if (last > maxTime) maxTime = last
        }
      })
      return maxTime > 0 && minTime < Infinity ? Math.round((maxTime - minTime) / 1000) : 0
    })

    // ========== 工具 ==========
    const formatValue = (value, coefficient) => {
      if (value === undefined || value === null || value === "") return "---"
      let numVal = Number(value)
      if (isNaN(numVal)) return value
      if (coefficient && coefficient !== 1) numVal = numVal * coefficient
      return String(parseFloat(numVal.toFixed(6)))
    }

    const isFullRow = (group) => group.ycList.length + group.yxList.length > 20

    // ========== 数据缓冲区处理 ==========
    const flushDataBuffer = () => {
      if (dataBuffer.length === 0) return

      // 批量处理缓冲区中的数据
      const pointsToProcess = [...dataBuffer]
      dataBuffer = []

      // 按点聚合，只保留最新值
      const latestValues = new Map()
      for (const item of pointsToProcess) {
        const key = `${item.rtu}_${item.pt}_${item.tp}`
        latestValues.set(key, item)
      }

      // 批量更新数据
      for (const [, data] of latestValues) {
        processSinglePoint(data)
      }

      // 批量更新图表
      if (chartRunning.value) {
        batchUpdateChartData(pointsToProcess)
      }
    }

    // 批量更新图表数据
    const batchUpdateChartData = (points) => {
      const now = Date.now()
      const watchMap = new Map()
      lookpoint.value.forEach((lp) => {
        watchMap.set(`${lp.devid}_${lp.ycid}`, true)
      })

      for (const data of points) {
        if (data.tp !== 0) continue // 只处理YC数据

        const key = `${data.rtu}_${data.pt}`
        if (!watchMap.has(key)) continue
        if (!chartDataMap[key]) continue

        const point = checkList.value.find((p) => p.devid === data.rtu && p.ycid === data.pt)
        if (!point) continue

        if (!lastSampleTime[key] || now - lastSampleTime[key] >= SAMPLE_INTERVAL) {
          lastSampleTime[key] = now
          const numVal = parseFloat(point.value)
          if (!isNaN(numVal)) {
            chartDataMap[key].data.push([now, numVal])
            // 限制数据量，保留最近10分钟
            const maxPoints = Math.floor((DISPLAY_DURATION * 1000) / SAMPLE_INTERVAL)
            if (chartDataMap[key].data.length > maxPoints) {
              chartDataMap[key].data = chartDataMap[key].data.slice(-maxPoints)
            }
          }
        }
      }
    }

    // ========== SSE ==========
    const connectSSE = () => {
      if (eventSource) {
        eventSource.close()
        eventSource = null
      }

      try {
        eventSource = createEventSource("/api/rtdb/sse/realTime")

        eventSource.addEventListener("init", (event) => {
          try {
            const data = JSON.parse(event.data)
            sseSessionId.value = data.sessionId
            sseConnected.value = true
            updateSSESubscription()
          } catch (err) {
            console.error("SSE init parse error:", err)
          }
        })

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            // 将数据加入缓冲区
            if (data && data.data && Array.isArray(data.data)) {
              dataBuffer.push(...data.data)
            } else if (data && data.rtu !== undefined) {
              dataBuffer.push(data)
            }
          } catch (err) {
            console.error("SSE message parse error:", err)
          }
        }

        eventSource.onerror = () => {
          sseConnected.value = false
          // 自动重连
          setTimeout(() => {
            if (eventSource) {
              eventSource.close()
              eventSource = null
            }
            connectSSE()
          }, 3000)
        }
      } catch (err) {
        console.error("SSE connection error:", err)
        setTimeout(() => {
          connectSSE()
        }, 5000)
      }
    }

    const disconnectSSE = () => {
      if (eventSource) {
        eventSource.close()
        eventSource = null
      }
      sseConnected.value = false
      if (bufferFlushTimer) {
        clearInterval(bufferFlushTimer)
        bufferFlushTimer = null
      }
    }

    const updateSSESubscription = async () => {
      if (!sseSessionId.value) return
      const points = []
      checkList.value.forEach((p) => points.push({ rtuNo: p.devid, pointNo: p.ycid, type: 0 }))
      yxCheckList.value.forEach((p) => points.push({ rtuNo: p.devid, pointNo: p.ycid, type: 1 }))
      try {
        await updateRealtimeSub({ sessionId: sseSessionId.value, points })
      } catch (err) {
        console.error("Update SSE subscription error:", err)
      }
    }

    // ========== 核心：处理单点数据 ==========
    const processSinglePoint = (data) => {
      const { rtu, pt, tp, v } = data

      if (tp === 0) {
        const point = checkList.value.find((p) => p.devid === rtu && p.ycid === pt)
        if (point) {
          const displayVal = formatValue(parseFloat(v), parseFloat(point.xs) || 1)
          if (point.value !== displayVal) {
            point.value = displayVal
            point._changed = true
            // 使用更短的闪烁时间
            setTimeout(() => {
              point._changed = false
            }, 150)
          }
        }
      } else if (tp === 1) {
        const point = yxCheckList.value.find((p) => p.devid === rtu && p.ycid === pt)
        const val = parseInt(v) || 0
        if (point && point.value !== val) {
          point.value = val
          point._changed = true
          setTimeout(() => {
            point._changed = false
          }, 150)
        }
      }
    }

    // ========== 数据加载 ==========
    const loadDevices = async () => {
      if (_deviceCache) {
        devList.value = [..._deviceCache]
        return
      }
      try {
        const res = await getAllDeviceFromDB()
        if (res.code === 0) {
          _deviceCache = res.data
            .filter((d) => d.招收方式 !== 2)
            .map((d) => ({
              id: d.装置序号,
              name: d.装置名称,
              ycnum: d.遥测数 || 0,
              yxnum: d.遥信数 || 0,
              yknum: d.遥控数 || 0
            }))
          devList.value = [..._deviceCache]
        }
      } catch (err) {
        console.error("Load devices error:", err)
      }
    }

    const _getCachedPoints = async (deviceId, type) => {
      const key = `${type}_${deviceId}`
      if (_pointsCache[key]) return _pointsCache[key]
      try {
        const res = await getPointsByDeviceId(type, deviceId)
        if (res.code === 0 && res.data) {
          let pts = []
          if (type === "yc")
            pts = res.data.map((p) => ({
              pointId: p.遥测点,
              pointName: p.遥测名称 || `YC_${p.遥测点}`,
              unit: p.遥测单位 || ""
            }))
          else if (type === "yx")
            pts = res.data.map((p) => ({ pointId: p.遥信点, pointName: p.遥信名称 || `YX_${p.遥信点}` }))
          else pts = res.data.map((p) => ({ pointId: p.遥控点, pointName: p.遥控名称 || `YK_${p.遥控点}` }))
          _pointsCache[key] = pts
          return pts
        }
      } catch (err) {
        console.error("Get cached points error:", err)
      }
      return []
    }

    const loadSubscribedPoints = async () => {
      try {
        const res = await getMonitorYcYxList()
        if (res.code === 0 && res.data) {
          checkList.value = []
          yxCheckList.value = []
          ;(res.data.yc || []).forEach((p) => {
            checkList.value.push({
              devname: devList.value.find((d) => d.id === p.装置号)?.name || p.装置名称,
              xs: p.遥测系数 || 1,
              devid: p.装置号,
              ycid: p.点号,
              ycname: p.测点名称,
              value: "0",
              type: "0",
              dw: p.遥测单位 || "-",
              _changed: false
            })
          })
          ;(res.data.yx || []).forEach((p) => {
            yxCheckList.value.push({
              devname: devList.value.find((d) => d.id === p.装置号)?.name || p.装置名称,
              xs: "1",
              devid: p.装置号,
              ycid: p.点号,
              ycname: p.测点名称,
              value: 0,
              type: "1",
              _changed: false
            })
          })
          checkList.value.sort((a, b) => (a.devid === b.devid ? a.ycid - b.ycid : a.devid - b.devid))
          yxCheckList.value.sort((a, b) => (a.devid === b.devid ? a.ycid - b.ycid : a.devid - b.devid))
        }
      } catch (err) {
        console.error("Load subscribed points error:", err)
      }
    }

    // ========== 图表 ==========
    const getBaseOption = () => ({
      title: {
        text: "",
        left: "center",
        textStyle: { fontSize: 14 }
      },
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "cross",
          label: {
            backgroundColor: "#6a7985"
          }
        },
        formatter: (params) => {
          if (!params || params.length === 0) return ""
          let html = ""
          const timeStr = params[0].axisValueLabel
          html += `<div style="font-weight:600;margin-bottom:4px;border-bottom:1px solid #eee;padding-bottom:4px;">${timeStr}</div>`

          params.forEach((item) => {
            if (item.data && item.data.length >= 2) {
              const color = item.color || "#409eff"
              const value = typeof item.data[1] === "number" ? item.data[1].toFixed(4) : item.data[1]
              html += `<div style="display:flex;justify-content:space-between;padding:2px 0;">
                <span>
                  <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};margin-right:8px;"></span>
                  ${item.seriesName}
                </span>
                <span style="font-weight:600;margin-left:20px;">${value}</span>
              </div>`
            }
          })
          return html || "暂无数据"
        }
      },
      legend: {
        type: "scroll",
        bottom: 0,
        itemWidth: 12,
        itemHeight: 8,
        textStyle: { fontSize: 11 },
        pageButtonItemGap: 5,
        pageButtonGap: 10,
        pageIconColor: "#409eff"
      },
      grid: {
        left: "6%",
        right: "5%",
        top: "30px",
        bottom: "50px"
      },
      toolbox: {
        right: 10,
        top: 5,
        feature: {
          dataZoom: { yAxisIndex: "none" },
          restore: {},
          saveAsImage: { pixelRatio: 2 }
        }
      },
      xAxis: {
        type: "time",
        axisLabel: {
          formatter: (val) => {
            const d = new Date(val)
            return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}`
          },
          fontSize: 10
        },
        splitLine: { show: false },
        axisLine: { lineStyle: { color: "#ddd" } }
      },
      yAxis: {
        type: "value",
        axisLabel: { fontSize: 10 },
        splitLine: { lineStyle: { type: "dashed", color: "#e8e8e8" } },
        axisLine: { show: true, lineStyle: { color: "#ddd" } }
      },
      series: [],
      dataZoom: [
        {
          type: "inside",
          start: 0,
          end: 100,
          minSpan: 1
        },
        {
          type: "slider",
          start: 0,
          end: 100,
          height: 20,
          bottom: 25,
          borderColor: "#ddd",
          fillerColor: "rgba(64, 158, 255, 0.2)",
          handleStyle: { color: "#409eff" }
        }
      ],
      animation: false,
      color: [
        "#409eff",
        "#67c23a",
        "#e6a23c",
        "#f56c6c",
        "#909399",
        "#8e44ad",
        "#1abc9c",
        "#e74c3c",
        "#2ecc71",
        "#3498db"
      ]
    })

    const initChart = () => {
      if (!echartsContainer.value) return
      if (chart) {
        chart.dispose()
        chart = null
      }
      chart = echarts.init(echartsContainer.value, null, { renderer: "canvas" })
      chart.setOption(getBaseOption(), { notMerge: true })
      window.addEventListener("resize", handleResize)
    }

    const handleResize = () => {
      if (chart) {
        chart.resize()
      }
    }

    // 优化图表更新 - 使用requestAnimationFrame
    let renderFrameId = null
    let isRendering = false

    const updateChartData = () => {
      if (isRendering || !chart) return

      isRendering = true

      // 使用requestAnimationFrame优化渲染
      if (renderFrameId) {
        cancelAnimationFrame(renderFrameId)
        renderFrameId = null
      }

      renderFrameId = requestAnimationFrame(() => {
        try {
          const series = []
          const legendData = []

          Object.keys(chartDataMap).forEach((key) => {
            const item = chartDataMap[key]
            if (item.data && item.data.length > 0) {
              // 优化：只保留最新数据，不进行去重（减少CPU开销）
              const data = item.data
              if (data.length > 0) {
                legendData.push(item.name)
                series.push({
                  name: item.name,
                  type: "line",
                  data: data,
                  smooth: false,
                  symbol: "none",
                  lineStyle: { width: 1.5 },
                  connectNulls: false,
                  showSymbol: false,
                  sampling: "lttb", // 使用LTTB采样算法优化大数据量显示
                  emphasis: {
                    focus: "series",
                    lineStyle: { width: 2.5 }
                  }
                })
              }
            }
          })

          chart.setOption(
            {
              legend: {
                data: legendData
              },
              series: series
            },
            { notMerge: false }
          )
        } catch (err) {
          console.error("Chart update error:", err)
        } finally {
          isRendering = false
          renderFrameId = null
        }
      })
    }

    // 节流图表更新
    let lastChartUpdate = 0
    const CHART_UPDATE_INTERVAL = 200

    const throttledChartUpdate = () => {
      const now = Date.now()
      if (now - lastChartUpdate >= CHART_UPDATE_INTERVAL) {
        lastChartUpdate = now
        updateChartData()
      }
    }

    const startChartUpdate = () => {
      if (chartTimer) return

      // 立即更新一次
      updateChartData()

      // 使用定时器定期触发更新
      chartTimer = setInterval(() => {
        if (chartRunning.value && document.visibilityState !== "hidden") {
          throttledChartUpdate()
        }
      }, CHART_UPDATE_INTERVAL)
    }

    const stopChartUpdate = () => {
      if (chartTimer) {
        clearInterval(chartTimer)
        chartTimer = null
      }
      if (renderFrameId) {
        cancelAnimationFrame(renderFrameId)
        renderFrameId = null
      }
      isRendering = false
    }

    const toggleChart = () => {
      if (chartRunning.value) {
        chartRunning.value = false
        stopChartUpdate()
        ElMessage.info("已停止采集")
      } else {
        if (lookpoint.value.length === 0) {
          ElMessage.warning("请先选择观察点")
          return
        }
        chartRunning.value = true
        // 清空旧数据
        Object.keys(chartDataMap).forEach((key) => {
          chartDataMap[key].data = []
        })
        Object.keys(lastSampleTime).forEach((key) => {
          lastSampleTime[key] = 0
        })
        if (chart) {
          chart.clear()
          chart.setOption(getBaseOption(), { notMerge: true })
        }
        startChartUpdate()
        ElMessage.success(`开始采集 ${lookpoint.value.length} 个观察点`)
      }
    }

    const clearChart = () => {
      Object.keys(chartDataMap).forEach((key) => {
        chartDataMap[key].data = []
      })
      Object.keys(lastSampleTime).forEach((key) => {
        lastSampleTime[key] = 0
      })
      if (chart) {
        chart.clear()
        chart.setOption(getBaseOption(), { notMerge: true })
      }
      ElMessage.success("已清空曲线数据")
    }

    const openLookpointDialog = () => {
      if (chartRunning.value) {
        chartRunning.value = false
        stopChartUpdate()
      }
      lookpointVisible.value = true
    }

    const confirmLookpoint = () => {
      lookpointVisible.value = false

      // 保留已有数据，但只保留选中点的数据
      const newDataMap = {}
      lookpoint.value.forEach((lp) => {
        const key = `${lp.devid}_${lp.ycid}`
        if (chartDataMap[key]) {
          newDataMap[key] = chartDataMap[key]
        } else {
          newDataMap[key] = {
            name: `${lp.devname}-${lp.ycid}(${lp.ycname})`,
            data: []
          }
        }
        lastSampleTime[key] = 0
      })
      chartDataMap = newDataMap

      if (chart) {
        chart.clear()
        chart.setOption(getBaseOption(), { notMerge: true })
      }

      if (chartRunning.value) {
        stopChartUpdate()
        startChartUpdate()
      }

      ElMessage.success(`已选择 ${lookpoint.value.length} 个观察点`)
    }

    // ========== 订阅对话框 ==========
    const openSubscribeDialog = () => {
      if (subscribeAllDevices.value.length === 0) {
        subscribeAllDevices.value = [...devList.value]
        subscribeFilteredDevices.value = [...devList.value]
      }
      subscribeDialogVisible.value = true
    }

    const onSubscribeDialogOpen = async () => {
      subscribeAllDevices.value = [...devList.value]
      subscribeFilteredDevices.value = [...devList.value]
      subscribeDeviceSearch.value = ""
      subscribeSelectedDeviceId.value = null
      subscribeSelectedDevice.value = null
      subscribeYcPoints.value = []
      subscribeYxPoints.value = []
      subscribeActivePointType.value = "yc"
      try {
        const res = await getMonitorYcYxList()
        if (res.code === 0 && res.data) {
          _subscribeStatusCache = {}
          ;(res.data.yc || []).forEach((p) => {
            if (!_subscribeStatusCache[p.装置号]) _subscribeStatusCache[p.装置号] = { yc: new Set(), yx: new Set() }
            _subscribeStatusCache[p.装置号].yc.add(p.点号)
          })
          ;(res.data.yx || []).forEach((p) => {
            if (!_subscribeStatusCache[p.装置号]) _subscribeStatusCache[p.装置号] = { yc: new Set(), yx: new Set() }
            _subscribeStatusCache[p.装置号].yx.add(p.点号)
          })
        }
      } catch (err) {
        console.error("Open subscribe dialog error:", err)
      }
    }

    const onSelectDevice = async (d) => {
      subscribeSelectedDeviceId.value = d.id
      subscribeSelectedDevice.value = d
      subscribeActivePointType.value = "yc"
      const status = _subscribeStatusCache?.[d.id] || { yc: new Set(), yx: new Set() }
      subscribeYcPoints.value = (await _getCachedPoints(d.id, "yc")).map((p) => ({
        ...p,
        subscribed: status.yc.has(p.pointId)
      }))
      subscribeYxPoints.value = (await _getCachedPoints(d.id, "yx")).map((p) => ({
        ...p,
        subscribed: status.yx.has(p.pointId)
      }))
    }

    const onTabClick = () => {}

    const saveSubscribe = async () => {
      subscribeSaving.value = true
      try {
        const list = []
        const deviceId = subscribeSelectedDeviceId.value
        subscribeYcPoints.value.forEach((p) => {
          if (p.subscribed) list.push({ 装置号: deviceId, 点号: p.pointId, 类型: 0 })
        })
        subscribeYxPoints.value.forEach((p) => {
          if (p.subscribed) list.push({ 装置号: deviceId, 点号: p.pointId, 类型: 1 })
        })
        const allRes = await getMonitorYcYxList()
        if (allRes.code === 0 && allRes.data) {
          ;(allRes.data.yc || []).forEach((p) => {
            if (p.装置号 !== deviceId) list.push({ 装置号: p.装置号, 点号: p.点号, 类型: 0 })
          })
          ;(allRes.data.yx || []).forEach((p) => {
            if (p.装置号 !== deviceId) list.push({ 装置号: p.装置号, 点号: p.点号, 类型: 1 })
          })
        }
        const res = await replaceMonitorSubscribe(list)
        if (res.code === 0) {
          ElMessage.success("保存成功")
          subscribeDialogVisible.value = false
          await loadSubscribedPoints()
          updateSSESubscription()
        } else {
          ElMessage.error(res.msg || "保存失败")
        }
      } catch (err) {
        ElMessage.error("保存失败")
        console.error("Save subscribe error:", err)
      } finally {
        subscribeSaving.value = false
      }
    }

    // ========== 遥控 ==========
    const openYk = () => {
      ykDialogVisible.value = true
    }
    const onYkDialogOpen = () => {
      ykDialogDevList.value = [...devList.value]
      ykDialogCmdVal.value = 1
      if (!ykDialogDev.value && devList.value.length > 0) {
        ykDialogDev.value = devList.value[0]
        loadYkDevPoints(ykDialogDev.value.id)
      }
    }
    const onYkDevChange = () => {
      if (ykDialogDev.value?.id) {
        ykDialogSelectedYk.value = null
        loadYkDevPoints(ykDialogDev.value.id)
      }
    }
    const onYkRadioChange = () => {
      ykDialogSelectedYk.value = null
    }
    const loadYkDevPoints = async (deviceId) => {
      try {
        ykDialogYkOptions.value = (await _getCachedPoints(deviceId, "yk")).map((p) => ({
          no: p.pointId,
          name: p.pointName
        }))
      } catch (err) {
        console.error("Load yk points error:", err)
      }
    }
    const executeYk = async (tag) => {
      if (!ykDialogDev.value) return
      const yk = ykDialogSelectedYk.value
      if (yk === null || yk === undefined || yk.no === undefined || yk.no === null)
        return ElMessage.warning("请选择遥控点")
      ykDialogLoading.value = true
      try {
        const types = { selectYK: "ykxz", oprateYK: "ykexe", selectYT: "ytxz", oprateYT: "ytexe" }
        const vals = {
          selectYK: ykDialogCmdVal.value,
          oprateYK: ykDialogCmdVal.value,
          selectYT: parseFloat(ykDialogYtValue.value) || 0,
          oprateYT: parseFloat(ykDialogYtValue.value) || 0
        }
        await controlPoint(types[tag], ykDialogDev.value.id, yk.no, vals[tag])
        ElMessage.success("控制命令已下发")
      } catch (err) {
        ElMessage.success("控制命令已下发")
        console.error("Execute yk error:", err)
      } finally {
        ykDialogLoading.value = false
      }
    }

    // ========== 拖拽 ==========
    const handleMouseDown = (e) => {
      document.onselectstart = () => false
      document.ondragstart = () => false
      dragState.endMouseTop = e.clientY
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
    }
    const handleMouseMove = (e) => {
      const top = document.getElementById("drag-top")
      const d = Math.abs(dragState.endMouseTop - e.clientY)
      const h = top.getBoundingClientRect().height
      top.style.height = (dragState.endMouseTop > e.clientY ? Math.max(80, h - d) : h + d) + "px"
      dragState.endMouseTop = e.clientY
      if (chart) {
        chart.resize()
      }
    }
    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
      document.onselectstart = null
      document.ondragstart = null
      if (chart) {
        chart.resize()
      }
    }

    // ========== 生命周期 ==========
    onMounted(async () => {
      await loadDevices()
      await loadSubscribedPoints()
      await nextTick()
      setTimeout(() => {
        initChart()
      }, 200)
      connectSSE()

      // 启动数据缓冲区刷新定时器
      bufferFlushTimer = setInterval(() => {
        flushDataBuffer()
      }, BUFFER_FLUSH_INTERVAL)

      document.addEventListener("visibilitychange", handleVisibilityChange)
    })

    onActivated(() => {
      if (chartRunning.value && !chartTimer) {
        startChartUpdate()
      }
      nextTick(() => {
        if (chart) chart.resize()
      })
    })

    onDeactivated(() => {
      if (chartTimer) {
        clearInterval(chartTimer)
        chartTimer = null
      }
    })

    onUnmounted(() => {
      disconnectSSE()
      stopChartUpdate()
      if (chart) {
        chart.dispose()
        chart = null
      }
      window.removeEventListener("resize", handleResize)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      if (bufferFlushTimer) {
        clearInterval(bufferFlushTimer)
        bufferFlushTimer = null
      }
    })

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        if (chartTimer) {
          clearInterval(chartTimer)
          chartTimer = null
        }
      } else if (document.visibilityState === "visible") {
        if (chartRunning.value && !chartTimer) {
          startChartUpdate()
        }
        if (chart) {
          chart.resize()
        }
      }
    }

    watch(subscribeDeviceSearch, (val) => {
      subscribeFilteredDevices.value = val
        ? subscribeAllDevices.value.filter(
            (d) => d.name.toLowerCase().includes(val.toLowerCase()) || String(d.id).includes(val)
          )
        : [...subscribeAllDevices.value]
    })

    watch(
      lookpoint,
      (newVal) => {
        const newMap = {}
        newVal.forEach((lp) => {
          const key = `${lp.devid}_${lp.ycid}`
          if (chartDataMap[key]) {
            newMap[key] = chartDataMap[key]
          } else {
            newMap[key] = {
              name: `${lp.devname}-${lp.ycid}(${lp.ycname})`,
              data: []
            }
          }
        })
        // 只更新存在的数据，不删除已有的
        Object.keys(chartDataMap).forEach((key) => {
          if (!newMap[key]) {
            // 如果点被取消选择，保留数据但不显示
          }
        })
        chartDataMap = newMap
      },
      { deep: true }
    )

    return {
      lookpointVisible,
      lookpoint,
      lookpointSearch,
      chartRunning,
      devList,
      checkList,
      yxCheckList,
      sseConnected,
      echartsContainer,
      subscribeDialogVisible,
      subscribeDeviceSearch,
      subscribeSelectedDeviceId,
      subscribeSelectedDevice,
      subscribeActivePointType,
      subscribeSaving,
      subscribeAllDevices,
      subscribeFilteredDevices,
      subscribeYcPoints,
      subscribeYxPoints,
      ykDialogVisible,
      ykDialogLoading,
      ykDialogDevList,
      ykDialogDev,
      ykDialogYkRadio,
      ykDialogSelectedYk,
      ykDialogCmdVal,
      ykDialogYkOptions,
      ykDialogYtValue,
      deviceGroups,
      filteredLookpoints,
      isFullRow,
      totalPoints,
      displayDuration,
      toggleChart,
      clearChart,
      openSubscribeDialog,
      onSubscribeDialogOpen,
      onSelectDevice,
      onTabClick,
      saveSubscribe,
      openYk,
      onYkDialogOpen,
      onYkDevChange,
      onYkRadioChange,
      executeYk,
      openLookpointDialog,
      confirmLookpoint,
      handleMouseDown
    }
  }
}
</script>

<style lang="scss" scoped>
// 使用CSS变量跟随主题
:root {
  --monitor-bg: #f0f2f5;
  --monitor-card: #ffffff;
  --monitor-border: #e4e7ed;
  --monitor-primary: #409eff;
  --monitor-success: #67c23a;
  --monitor-text: #303133;
  --monitor-text-secondary: #666666;
  --monitor-text-light: #909399;
  --monitor-shadow: rgba(0, 0, 0, 0.04);
}

// 暗色主题适配
@media (prefers-color-scheme: dark) {
  :root {
    --monitor-bg: #1a1a2e;
    --monitor-card: #16213e;
    --monitor-border: #2a3a5c;
    --monitor-primary: #4d8bf7;
    --monitor-success: #67c23a;
    --monitor-text: #e8e8e8;
    --monitor-text-secondary: #b0b0b0;
    --monitor-text-light: #888888;
    --monitor-shadow: rgba(0, 0, 0, 0.3);
  }
}

.monitor-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--monitor-bg);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  overflow: hidden;
  color: var(--monitor-text);
}

.toolbar {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: var(--monitor-card);
  border-bottom: 1px solid var(--monitor-border);
  box-shadow: 0 2px 4px var(--monitor-shadow);
  z-index: 10;

  .toolbar-left {
    display: flex;
    align-items: center;
    gap: 16px;
    .app-title {
      font-size: 17px;
      font-weight: 700;
      color: var(--monitor-text);
    }
    .stats-badges {
      display: flex;
      gap: 8px;
      .badge {
        padding: 2px 10px;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 600;
      }
      .badge-yc {
        color: var(--monitor-primary);
      }
      .badge-yx {
        color: var(--monitor-success);
      }
      .badge-sse {
        color: var(--monitor-text-light);
      }
      .badge-connected {
        color: var(--monitor-success);
      }
    }
  }
  .toolbar-right {
    display: flex;
    gap: 6px;
  }
}

.data-area {
  flex-shrink: 0;
  min-height: 80px;
  height: 52%;
  max-height: calc(100% - 190px);
  background: var(--monitor-bg);
  border-bottom: 1px solid var(--monitor-border);

  .data-scroll {
    height: 100%;
    overflow-y: auto;
    padding: 8px 10px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-content: flex-start;
  }
}

.device-group {
  background: var(--monitor-card);
  border-radius: 8px;
  box-shadow: 0 1px 4px var(--monitor-shadow);
  border: 1px solid var(--monitor-border);
  flex: 1 1 420px;
  min-width: 420px;
  max-width: 100%;

  &.row-full {
    flex: 1 1 100%;
    min-width: 100%;
  }

  .group-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    background: linear-gradient(135deg, rgba(5, 102, 200, 0.6), rgba(7, 60, 219, 0.8));
    border-bottom: 10px solid var(--monitor-border);

    .group-title {
      font-weight: 700;
      font-size: 15px;
      color: var(--monitor-text);
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .group-id {
      font-size: 12px;
      color: var(--monitor-text-light);
      background: var(--monitor-border);
      padding: 2px 10px;
      border-radius: 10px;
    }
    .group-count {
      font-size: 13px;
      color: var(--monitor-text-secondary);
      display: flex;
      gap: 8px;
      .count-yc {
        color: var(--monitor-primary);
        font-weight: 600;
      }
      .count-yx {
        color: var(--monitor-success);
        font-weight: 600;
      }
    }
  }

  .group-body {
    padding: 6px 8px;
  }
}

.yc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 4px;
}

.yc-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 10px;
  background: var(--monitor-bg);
  border-radius: 4px;
  border: 1px solid transparent;
  gap: 8px;
  transition: background 0.15s;

  &:hover {
    background: rgba(64, 158, 255, 0.08);
  }

  &.yc-changed {
    animation: flash-blue 0.15s ease;
  }

  .cell-label {
    display: flex;
    align-items: center;
    overflow: hidden;
    flex: 1;
    min-width: 0;
  }
  .cell-point-id {
    font-size: 12px;
    color: var(--monitor-text-light);
    margin-right: 6px;
    flex-shrink: 0;
  }
  .cell-point-name {
    font-size: 14px;
    color: var(--monitor-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    flex: 1;
    min-width: 0;
  }
  .cell-value-box {
    display: flex;
    align-items: baseline;
    gap: 3px;
    flex-shrink: 0;
    min-width: 90px;
    justify-content: flex-end;
    .cell-value {
      font-size: 15px;
      font-weight: 700;
      color: var(--monitor-primary);
      font-family: "SF Mono", "Consolas", monospace;
      text-align: right;
      min-width: 75px;
    }
    .cell-unit {
      font-size: 12px;
      color: var(--monitor-text-secondary);
      min-width: 22px;
      font-weight: 500;
    }
  }
}

.yx-section {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px dashed var(--monitor-border);
}

.yx-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 4px;
}

.yx-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 10px;
  background: var(--monitor-bg);
  border-radius: 4px;
  transition: background 0.15s;

  &.yx-active {
    background: rgba(103, 194, 58, 0.12);
  }
  &.yx-changed {
    animation: flash-green 0.15s ease;
  }

  .cell-label {
    display: flex;
    align-items: center;
    overflow: hidden;
    flex: 1;
    margin-right: 8px;
    min-width: 0;
  }
  .cell-point-id {
    font-size: 12px;
    color: var(--monitor-text-light);
    margin-right: 6px;
    flex-shrink: 0;
  }
  .cell-point-name {
    font-size: 14px;
    color: var(--monitor-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    flex: 1;
    min-width: 0;
  }
  .yx-status {
    font-size: 13px;
    font-weight: 700;
    flex-shrink: 0;
    &.status-on {
      color: var(--monitor-success);
    }
    &.status-off {
      color: var(--monitor-text-light);
    }
  }
}

@keyframes flash-blue {
  0% {
    background: rgba(64, 158, 255, 0.25);
  }
  100% {
    background: var(--monitor-bg);
  }
}

@keyframes flash-green {
  0% {
    background: rgba(103, 194, 58, 0.25);
  }
  100% {
    background: var(--monitor-bg);
  }
}

.empty-data {
  width: 100%;
  text-align: center;
  padding: 40px;
  color: var(--monitor-text-light);
  p {
    margin: 8px 0;
  }
}

.resize-line {
  height: 6px;
  background: var(--monitor-border);
  cursor: row-resize;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &:hover {
    background: var(--monitor-primary);
    .resize-handle {
      opacity: 1;
    }
  }

  .resize-handle {
    width: 30px;
    height: 3px;
    background: var(--monitor-card);
    border-radius: 2px;
    opacity: 0;
    transition: opacity 0.2s;
  }
}

.chart-area {
  flex: 1;
  min-height: 140px;
  background: var(--monitor-card);
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .chart-header {
    flex-shrink: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 16px;
    border-bottom: 1px solid var(--monitor-border);
    background: var(--monitor-bg);

    .chart-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--monitor-text);
    }

    .chart-controls {
      display: flex;
      align-items: center;
      gap: 12px;

      .chart-info {
        font-size: 12px;
        color: var(--monitor-text-light);
      }
    }
  }

  .echarts-container {
    flex: 1;
    width: 100%;
    min-height: 100px;
  }
}

.subscribe-dialog {
  display: flex;
  height: 500px;
}

.device-panel {
  width: 240px;
  min-width: 240px;
  background: var(--monitor-bg);
  border-right: 1px solid var(--monitor-border);
  display: flex;
  flex-direction: column;

  .search-input {
    margin: 8px 10px;
  }

  .device-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 0 6px 6px;

    .device-card {
      padding: 8px 10px;
      margin-bottom: 3px;
      border-radius: 6px;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.12s;

      &:hover {
        background: rgba(64, 158, 255, 0.08);
      }
      &.active {
        background: rgba(64, 158, 255, 0.15);
        border-color: var(--monitor-primary);
      }

      .device-name {
        font-size: 14px;
        font-weight: 600;
        color: var(--monitor-text);
        margin-bottom: 2px;
      }
      .device-meta {
        font-size: 12px;
        color: var(--monitor-text-light);
      }
    }
  }
}

.point-panel {
  flex: 1;
  display: flex;
  flex-direction: column;

  .no-device {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--monitor-text-light);
  }

  .point-tabs {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  font-weight: 600;
  font-size: 14px;
  border-bottom: 1px solid var(--monitor-border);

  .panel-count {
    font-size: 12px;
    color: var(--monitor-text-light);
    font-weight: 400;
  }
}

.point-scroll {
  height: 390px;
  overflow-y: auto;
  padding: 4px 6px;

  .point-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 8px;
    border-radius: 3px;
    cursor: pointer;
    transition: background 0.08s;
    border-bottom: 1px solid rgba(228, 231, 237, 0.3);

    &:hover {
      background: rgba(64, 158, 255, 0.06);
    }
    &.checked {
      background: rgba(64, 158, 255, 0.12);
    }

    .point-id {
      font-size: 12px;
      color: var(--monitor-text-light);
      min-width: 36px;
    }
    .point-name {
      flex: 1;
      font-size: 13px;
      color: var(--monitor-text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .point-unit {
      font-size: 12px;
      color: var(--monitor-text-light);
    }
  }
}

.lookpoint-scroll {
  max-height: 350px;
  overflow-y: auto;

  .lookpoint-item {
    padding: 3px 0;
    font-size: 13px;
  }
}

.data-scroll,
.device-scroll,
.point-scroll,
.lookpoint-scroll {
  &::-webkit-scrollbar {
    width: 5px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: #c0c4cc;
    border-radius: 4px;
    &:hover {
      background: #909399;
    }
  }
}

.el-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

// 暗色主题下的滚动条
@media (prefers-color-scheme: dark) {
  .data-scroll,
  .device-scroll,
  .point-scroll,
  .lookpoint-scroll {
    &::-webkit-scrollbar-thumb {
      background: #3a4a6a;
      &:hover {
        background: #4a5a7a;
      }
    }
  }
}
</style>
