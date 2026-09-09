import { Group, Rect, Line, Ellipse, Text, Path } from "leafer-ui";

export interface PlacedWidget {
  id: string; type: string; x: number; y: number;
  width: number; height: number; rotation: number;
  label: string; fill: string; stroke: string; strokeWidth: number;
  opacity: number; cornerRadius: number;
  dataKey: string | null;
  bindTarget: "text" | "fill" | "level" | "rotation";
  customPath: string;
}

export interface WidgetTypeInfo {
  type: string; label: string; category: string; icon: string;
  defaultWidth: number; defaultHeight: number; defaultFill: string; defaultStroke: string;
  description?: string;
}

export const WIDGET_TYPES: WidgetTypeInfo[] = [
  { type: "breaker", label: "断路器", category: "开关", icon: "◇", defaultWidth: 36, defaultHeight: 36, defaultFill: "rgba(76,175,80,0.08)", defaultStroke: "#4caf50", description: "分合闸状态显示" },
  { type: "transformer", label: "变压器", category: "变电", icon: "◎", defaultWidth: 50, defaultHeight: 50, defaultFill: "rgba(124,77,255,0.08)", defaultStroke: "#7c4dff", description: "支持油温和负载绑定" },
  { type: "busbar", label: "母线", category: "线路", icon: "▬", defaultWidth: 160, defaultHeight: 10, defaultFill: "#4fc3f7", defaultStroke: "#4fc3f7" },
  { type: "handcart", label: "手车", category: "开关", icon: "▢→", defaultWidth: 32, defaultHeight: 24, defaultFill: "rgba(255,255,255,0.03)", defaultStroke: "#4caf50" },
  { type: "groundSwitch", label: "接地刀", category: "开关", icon: "⏚", defaultWidth: 24, defaultHeight: 28, defaultFill: "transparent", defaultStroke: "#8899aa" },
  { type: "sensor", label: "测控面板", category: "仪表", icon: "◫", defaultWidth: 110, defaultHeight: 42, defaultFill: "rgba(17,24,39,0.6)", defaultStroke: "rgba(79,195,247,0.3)" },
  { type: "text", label: "文本标签", category: "标注", icon: "T", defaultWidth: 80, defaultHeight: 24, defaultFill: "#c8d6e5", defaultStroke: "transparent", description: "标题、标签和变量值" },
  { type: "customPath", label: "自定义路径", category: "自定义", icon: "✎", defaultWidth: 60, defaultHeight: 60, defaultFill: "transparent", defaultStroke: "#4fc3f7" },
  { type: "rect", label: "矩形", category: "形状", icon: "▭", defaultWidth: 80, defaultHeight: 60, defaultFill: "rgba(79,195,247,0.06)", defaultStroke: "rgba(79,195,247,0.3)" },
  { type: "circle", label: "圆形", category: "形状", icon: "○", defaultWidth: 60, defaultHeight: 60, defaultFill: "rgba(79,195,247,0.06)", defaultStroke: "rgba(79,195,247,0.3)" },
  { type: "line", label: "连接线", category: "线路", icon: "╱", defaultWidth: 100, defaultHeight: 4, defaultFill: "transparent", defaultStroke: "rgba(79,195,247,0.3)" },
  { type: "arrow", label: "箭头", category: "线路", icon: "→", defaultWidth: 60, defaultHeight: 30, defaultFill: "transparent", defaultStroke: "#4fc3f7" },
];

export function createWidgetShape(w: PlacedWidget): Group | null {
  const g = new Group({ x: w.x, y: w.y, rotation: w.rotation, name: "widget-" + w.id });
  g.add(new Rect({ width: w.width, height: w.height, fill: "transparent", stroke: "transparent", strokeWidth: 0, name: "hit-area" }));
  g.opacity = (w.opacity !== undefined) ? w.opacity : 1

  switch (w.type) {
    case "breaker": {
      const cx = w.width / 2, cy = w.height / 2;
      const size = Math.min(w.width, w.height);
      const half = size / 2;
      g.add(new Path({ pathData: `M${cx},${cy - half} L${cx + half},${cy} L${cx},${cy + half} L${cx - half},${cy} Z`, fill: w.fill || "rgba(76,175,80,0.08)", stroke: w.stroke || "#4caf50", strokeWidth: 2, name: "body" }));
      const arm = size * 0.35;
      g.add(new Line({ points: [cx - arm, cy - arm, cx + arm, cy + arm], stroke: w.stroke || "#4caf50", strokeWidth: 2, name: "x1" }));
      g.add(new Line({ points: [cx + arm, cy - arm, cx - arm, cy + arm], stroke: w.stroke || "#4caf50", strokeWidth: 2, name: "x2" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 9, fill: "#8899aa", x: 0, y: w.height + 2, width: w.width, height: 14, textAlign: "center", name: "label" }));
      break;
    }
    case "transformer": {
      const cx = w.width / 2, cy = w.height / 2;
      const r1 = Math.min(w.width, w.height) * 0.45;
      const r2 = r1 * 0.6;
      g.add(new Ellipse({ x: cx - r1, y: cy - r1, width: r1 * 2, height: r1 * 2, fill: w.fill || "rgba(124,77,255,0.08)", stroke: w.stroke || "#7c4dff", strokeWidth: 2, name: "outer" }));
      g.add(new Ellipse({ x: cx - r2, y: cy - r2, width: r2 * 2, height: r2 * 2, fill: "transparent", stroke: w.stroke || "#7c4dff", strokeWidth: 2, name: "inner" }));
      g.add(new Ellipse({ x: cx - 4, y: cy - 4, width: 8, height: 8, fill: w.stroke || "#7c4dff", name: "dot" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 9, fill: "#e0e6ed", x: 0, y: w.height + 2, width: w.width, height: 14, textAlign: "center", name: "label" }));
      break;
    }
    case "busbar": {
      g.add(new Rect({ width: w.width, height: Math.max(6, w.height), fill: w.fill || "#4fc3f7", stroke: w.stroke || "#4fc3f7", strokeWidth: 2, cornerRadius: 3, name: "busbar" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 9, fill: "#e0e6ed", x: 0, y: -14, width: w.width, height: 12, textAlign: "center", name: "label" }));
      break;
    }
    case "handcart": {
      g.add(new Rect({ width: w.width, height: w.height, fill: w.fill || "rgba(255,255,255,0.03)", stroke: w.stroke || "#4caf50", strokeWidth: 1.5, cornerRadius: 3, name: "body" }));
      g.add(new Text({ text: "\u2192", fontSize: Math.min(w.width, w.height) * 0.5, fill: w.stroke || "#4caf50", x: 2, y: 1, width: w.width - 4, height: w.height - 2, textAlign: "center", verticalAlign: "middle", name: "arrow" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 8, fill: "#8899aa", x: -4, y: w.height + 1, width: w.width + 8, height: 12, textAlign: "center", name: "label" }));
      break;
    }
    case "groundSwitch": {
      const cx = w.width / 2;
      g.add(new Line({ points: [cx, 2, cx, w.height * 0.4], stroke: w.stroke || "#8899aa", strokeWidth: 2, name: "stem" }));
      g.add(new Line({ points: [2, w.height * 0.4, w.width - 2, w.height * 0.4], stroke: w.stroke || "#8899aa", strokeWidth: 2, name: "bar1" }));
      g.add(new Line({ points: [4, w.height * 0.6, w.width - 4, w.height * 0.6], stroke: w.stroke || "#8899aa", strokeWidth: 1.5, name: "bar2" }));
      g.add(new Line({ points: [6, w.height * 0.8, w.width - 6, w.height * 0.8], stroke: w.stroke || "#8899aa", strokeWidth: 1, name: "bar3" }));
      g.add(new Line({ points: [cx, w.height * 0.4, w.width - 2, 2], stroke: "#4caf50", strokeWidth: 2.5, name: "blade" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 8, fill: "#8899aa", x: -4, y: w.height + 1, width: w.width + 8, height: 12, textAlign: "center", name: "label" }));
      break;
    }
    case "sensor": {
      g.add(new Rect({ width: w.width, height: w.height, fill: w.fill || "rgba(17,24,39,0.6)", stroke: w.stroke || "rgba(79,195,247,0.3)", strokeWidth: 1, cornerRadius: 4, name: "bg" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 10, fill: "#94a3b8", x: 6, y: 4, width: w.width - 12, height: 16, name: "sensor-label" }));
      g.add(new Text({ text: w.dataKey ? "--" : "未绑定", fontSize: 14, fontWeight: "bold", fill: "#4fc3f7", x: 6, y: 20, width: w.width - 12, height: 20, textAlign: "right", name: "sensor-val" }));
      break;
    }
    case "text": {
      g.add(new Text({
        text: w.label || "文本标签", fontSize: 12,
        fill: "#c8d6e5",
        x: 0, y: 0, width: w.width, height: w.height,
        textAlign: "center", verticalAlign: "middle",
        fontFamily: "Microsoft YaHei,sans-serif", name: "text-content"
      }));
      break;
    }
    case "customPath": {
      if (w.customPath) {
        g.add(new Path({ pathData: w.customPath, fill: w.fill || "transparent", stroke: w.stroke || "#4fc3f7", strokeWidth: 2, name: "path" }));
      } else {
        g.add(new Rect({ width: w.width, height: w.height, fill: "transparent", stroke: w.stroke || "#4fc3f7", strokeWidth: 1, dashPattern: [4, 4], name: "ph" }));
        g.add(new Text({ text: "SVG路径", fontSize: 10, fill: "#556677", x: 0, y: w.height / 2 - 8, width: w.width, height: 16, textAlign: "center", name: "ph-text" }));
      }
      break;
    }
    case "rect": {
      g.add(new Rect({ width: w.width, height: w.height, fill: w.fill || "rgba(79,195,247,0.06)", stroke: w.stroke || "rgba(79,195,247,0.3)", strokeWidth: 1.5, cornerRadius: w.cornerRadius || 4, name: "rect" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 10, fill: "#94a3b8", x: 0, y: w.height / 2 - 8, width: w.width, height: 16, textAlign: "center", name: "label" }));
      break;
    }
    case "circle": {
      const r = Math.min(w.width, w.height) / 2;
      const cx2 = w.width / 2, cy2 = w.height / 2;
      g.add(new Ellipse({ x: cx2 - r, y: cy2 - r, width: r * 2, height: r * 2, fill: w.fill || "rgba(79,195,247,0.06)", stroke: w.stroke || "rgba(79,195,247,0.3)", strokeWidth: 1.5, name: "circle" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 10, fill: "#94a3b8", x: 0, y: w.height / 2 - 8, width: w.width, height: 16, textAlign: "center", name: "label" }));
      break;
    }
    case "line": {
      g.add(new Line({ points: [0, 0, w.width, 0], stroke: w.stroke || "rgba(79,195,247,0.3)", strokeWidth: 2, dashPattern: [6, 4], name: "line" }));
      break;
    }
    case "arrow": {
      g.add(new Line({ points: [0, w.height / 2, w.width - 12, w.height / 2], stroke: w.stroke || "#4fc3f7", strokeWidth: 2, name: "shaft" }));
      g.add(new Path({ pathData: `M${w.width - 12},${w.height / 2 - 8} L${w.width},${w.height / 2} L${w.width - 12},${w.height / 2 + 8} Z`, fill: w.stroke || "#4fc3f7", name: "head" }));
      if (w.label) g.add(new Text({ text: w.label, fontSize: 9, fill: "#94a3b8", x: 0, y: w.height / 2 + 4, width: w.width - 14, height: 14, textAlign: "center", name: "label" }));
      break;
    }
    default: return null;
  }
  return g;
}

export function serializeWidgets(widgets: PlacedWidget[]): string {
  return JSON.stringify(widgets.map(w => ({ ...w })));
}
export function deserializeWidgets(json: string): PlacedWidget[] {
  try { return JSON.parse(json); } catch { return []; }
}
