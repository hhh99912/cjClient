/**
 * 低 DPI 屏幕 SVG 抗模糊像素对齐工具（96DPI 锐利线宽量子化与 .0 / .5 坐标对齐）
 */

export function getDeviceScale(canvasScale: number): number {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1
  return Math.max(0.1, canvasScale * dpr)
}

/** 正交线宽量子化：确保横竖线在物理像素上占用完全一致的整数像素行/列 */
export function getAlignedOrthogonalStroke(strokeWidth: number, canvasScale: number): number {
  const scale = getDeviceScale(canvasScale)
  const physPx = Math.max(1, Math.round(strokeWidth * scale))
  return physPx / scale
}

/** 奇数设备像素线宽落 .5，偶数落 .0，防止抗锯齿发灰 */
export function snapOrthogonalAxis(pos: number, strokeWidth: number, canvasScale: number, origin = 0): number {
  const scale = getDeviceScale(canvasScale)
  const physPx = Math.max(1, Math.round(strokeWidth * scale))
  const globalPos = origin + pos
  const snappedGlobal =
    physPx % 2 === 1 ? (Math.floor(globalPos * scale) + 0.5) / scale : Math.round(globalPos * scale) / scale
  return snappedGlobal - origin
}

/** 斜线/曲线视觉补偿，防止低分辨率下细线发暗断线 */
export function getDiagonalStrokeWidth(strokeWidth: number, canvasScale: number): number {
  const scale = getDeviceScale(canvasScale)
  return Math.max(strokeWidth, 1.15 / scale)
}
