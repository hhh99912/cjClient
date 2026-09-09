import { type DataPoint } from "./types";

// ===== 22 个电力系统数据点 =====
export const POWER_DATA_POINTS: DataPoint[] = [
  // -- 母线电压 --
  { key: "busbar.u.a", name: "I母线电压", unit: "kV", value: 115, min: 100, max: 125, warnHigh: 120, alarmHigh: 123 },
  { key: "busbar.u.b", name: "II母线电压", unit: "kV", value: 110, min: 95, max: 120, warnHigh: 116, alarmHigh: 119 },
  { key: "busbar.u.c", name: "III母线电压", unit: "kV", value: 10.5, min: 9.5, max: 11.5, warnHigh: 11.0, alarmHigh: 11.3 },

  // -- 母线频率 --
  { key: "busbar.freq", name: "系统频率", unit: "Hz", value: 50.02, min: 49.5, max: 50.5, warnHigh: 50.2, alarmHigh: 50.4 },

  // -- 主变压器 --
  { key: "transformer.p", name: "1#主变有功", unit: "MW", value: 65, min: 0, max: 150, warnHigh: 120, alarmHigh: 140 },
  { key: "transformer.q", name: "1#主变无功", unit: "MVar", value: 22, min: 0, max: 80, warnHigh: 60, alarmHigh: 72 },
  { key: "transformer.t", name: "1#主变油温", unit: "°C", value: 48, min: 0, max: 95, warnHigh: 75, alarmHigh: 85 },
  { key: "transformer.tap", name: "变压器分接头", unit: "", value: 3, min: 1, max: 9, warnHigh: 7, alarmHigh: 8 },
  { key: "transformer2.p", name: "2#主变有功", unit: "MW", value: 52, min: 0, max: 150, warnHigh: 120, alarmHigh: 140 },

  // -- 进线/出线 --
  { key: "breaker.ia", name: "进线电流", unit: "A", value: 420, min: 0, max: 800, warnHigh: 650, alarmHigh: 750 },
  { key: "breaker.ib", name: "出线电流", unit: "A", value: 320, min: 0, max: 600, warnHigh: 480, alarmHigh: 550 },
  { key: "line.current", name: "线路电流", unit: "A", value: 280, min: 0, max: 500, warnHigh: 400, alarmHigh: 460 },
  { key: "line.power", name: "线路有功", unit: "MW", value: 35, min: 0, max: 80, warnHigh: 64, alarmHigh: 74 },

  // -- 功率因数 --
  { key: "busbar.pf", name: "功率因数", unit: "", value: 0.92, min: 0.7, max: 1.0, warnHigh: 0.85, alarmHigh: 0.80 },

  // -- 开关设备 --
  { key: "handcart.pos", name: "手车位置", unit: "", value: 1, min: 0, max: 2, warnHigh: 1, alarmHigh: 2 },
  { key: "breaker.status", name: "断路器状态", unit: "", value: 1, min: 0, max: 1, warnHigh: 1, alarmHigh: 1 },
  { key: "grounding.status", name: "接地刀状态", unit: "", value: 0, min: 0, max: 1, warnHigh: 0, alarmHigh: 0 },

  // -- 环境 --
  { key: "env.temp", name: "配电室温度", unit: "°C", value: 28, min: -5, max: 55, warnHigh: 42, alarmHigh: 48 },
  { key: "env.humidity", name: "配电室湿度", unit: "%", value: 55, min: 0, max: 100, warnHigh: 75, alarmHigh: 85 },

  // -- 负荷与容量 --
  { key: "load.rate", name: "系统负载率", unit: "%", value: 62, min: 0, max: 100, warnHigh: 85, alarmHigh: 93 },
  { key: "load.capacity", name: "备用容量", unit: "MW", value: 45, min: 0, max: 100, warnHigh: 20, alarmHigh: 10 },
];

export function clonePoints(): DataPoint[] {
  return POWER_DATA_POINTS.map(p => ({ ...p }));
}

export function tickPoints(points: DataPoint[], frame = 0): DataPoint[] {
  return points.map((pt, i) => {
    const span = pt.max - pt.min;
    const wave = Math.sin(frame / (20 + i * 7) + i * 0.7);
    const jitter = Math.sin(frame / (6 + i) + i) * span * 0.015;
    const center = pt.min + span * (0.45 + i * 0.025);
    const raw = center + wave * span * 0.25 + jitter;
    const value = Math.max(pt.min, Math.min(pt.max, raw));
    if (pt.key.includes("status") || pt.key.includes("pos")) {
      return { ...pt, value: Math.round(value) };
    }
    const rounded = pt.unit === "Hz" ? Number(value.toFixed(2)) : pt.unit === "" ? Number(value.toFixed(2)) : Number(value.toFixed(1));
    return { ...pt, value: rounded };
  });
}

export function getStatusColor(pt: DataPoint | null): string {
  if (!pt) return "#5eead4";
  if (pt.value >= pt.alarmHigh) return "#ef4444";
  if (pt.value >= pt.warnHigh) return "#f59e0b";
  return "#22c55e";
}

export function normalize(pt: DataPoint): number {
  if (!pt || pt.max === pt.min) return 0;
  return Math.max(0, Math.min(1, (pt.value - pt.min) / (pt.max - pt.min)));
}

export function formatValue(pt: DataPoint | null): string {
  if (!pt) return "--";
  const isDiscrete = pt.key.includes("tap") || pt.key.includes("pos") || pt.key.includes("status");
  if (isDiscrete) {
    if (pt.key === "handcart.pos") {
      const v = Math.round(pt.value);
      return v === 2 ? "试验位" : v === 1 ? "工作位" : "检修位";
    }
    if (pt.key === "breaker.status" || pt.key === "grounding.status") {
      return Math.round(pt.value) === 1 ? "合" : "分";
    }
    return String(Math.round(pt.value));
  }
  if (pt.key === "busbar.pf") return pt.value.toFixed(2);
  if (pt.unit === "Hz") return pt.value.toFixed(2) + pt.unit;
  return pt.value.toFixed(1) + pt.unit;
}
