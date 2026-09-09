export interface DataPoint {
  key: string;
  name: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  warnHigh: number;
  alarmHigh: number;
}

export interface BindingConfig {
  key: string;
  target: "text" | "fill" | "level" | "rotation" | "opacity";
  min: number;
  max: number;
}

export interface WidgetMeta {
  id: string;
  type: string;
  name: string;
  label: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  binding: BindingConfig;
  customPath: string;
}

export interface SerializedWidget {
  id: string; type: string; name: string; label: string;
  x: number; y: number; width: number; height: number;
  rotation: number; opacity: number;
  fill: string; stroke: string; strokeWidth: number;
  binding: BindingConfig; customPath: string;
}
