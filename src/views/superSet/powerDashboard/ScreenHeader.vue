<template>
  <header class="ds-header">
    <div class="hd-left">
      <div class="hd-logo">
        <div class="hd-logo-inner"></div>
      </div>
      <div class="hd-title-group">
        <h1 class="hd-title">电力系统运行监控大屏</h1>
        <p class="hd-subtitle">Power System Monitoring Dashboard</p>
      </div>
    </div>

    <div class="hd-center">
      <div class="hd-time">{{ currentTime }}</div>
      <div class="hd-date">{{ currentDate }}</div>
    </div>

    <div class="hd-right">
      <div class="hd-status-group">
        <div class="hd-status">
          <span class="status-dot online"></span>
          <span>系统运行正常</span>
        </div>
        <div class="hd-metrics">
          <div class="hd-metric">
            <span class="metric-label">设备</span>
            <span class="metric-val">{{ deviceCount }}</span>
          </div>
          <div class="hd-metric">
            <span class="metric-label">告警</span>
            <span class="metric-val" :style="{ color: alarmCount > 0 ? '#ef5350' : '#4caf50' }">{{ alarmCount }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="hd-bottom-line"></div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";

defineProps<{ deviceCount: number; alarmCount: number }>();

const now = new Date();
const currentTime = ref(now.toLocaleTimeString("zh-CN", { hour12: false }));
const currentDate = ref(now.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", weekday: "long" }));
let timer: any;

onMounted(() => {
  timer = setInterval(() => {
    const d = new Date();
    currentTime.value = d.toLocaleTimeString("zh-CN", { hour12: false });
    currentDate.value = d.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", weekday: "long" });
  }, 1000);
});
onUnmounted(() => { clearInterval(timer); });
</script>

<style scoped>
.ds-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 24px; min-height: 56px; flex-shrink: 0;
  background: linear-gradient(180deg, rgba(8,14,30,0.98) 0%, rgba(10,22,40,0.9) 100%);
  border-bottom: 1px solid rgba(79,195,247,0.08);
  position: relative; z-index: 2;
}
.hd-bottom-line {
  position: absolute; bottom: -1px; left: 10%; right: 10%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(79,195,247,0.15), transparent);
}
.hd-left { display: flex; align-items: center; gap: 14px; }
.hd-logo {
  width: 36px; height: 36px;
  border-radius: 6px;
  background: linear-gradient(135deg, rgba(79,195,247,0.2), rgba(21,101,192,0.2));
  display: flex; align-items: center; justify-content: center;
  border: 1px solid rgba(79,195,247,0.15);
}
.hd-logo-inner {
  width: 18px; height: 18px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4fc3f7, #1565c0);
  box-shadow: 0 0 12px rgba(79,195,247,0.3);
}
.hd-title-group {  }
.hd-title { font-size: 16px; font-weight: 700; color: #e0e6ed; margin: 0; line-height: 1.3; letter-spacing: 2px; }
.hd-subtitle { font-size: 10px; color: #556677; margin: 0; letter-spacing: 4px; }
.hd-center { text-align: center; position: relative; }
.hd-time {
  font-size: 30px; font-weight: 700;
  color: #4fc3f7;
  font-family: "Courier New", "Consolas", monospace;
  line-height: 1; letter-spacing: 3px;
  text-shadow: 0 0 20px rgba(79,195,247,0.25);
}
.hd-date { font-size: 11px; color: #8899aa; margin-top: 3px; letter-spacing: 1px; }
.hd-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.hd-status-group { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.hd-status { display: flex; align-items: center; gap: 6px; font-size: 11px; color: #4caf50; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; }
.status-dot.online { background: #4caf50; box-shadow: 0 0 8px rgba(76,175,80,0.5); animation: pulse 2s infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
.hd-metrics { display: flex; gap: 16px; }
.hd-metric { display: flex; align-items: center; gap: 4px; }
.metric-label { font-size: 10px; color: #556677; }
.metric-val { font-size: 13px; font-weight: 700; color: #c8d6e5; }
</style>
