// src/api/mockAdapter.ts
/**
 * 智能电力数据采集与监控系统 - 智能离线/模拟适配器
 * 当后端通信异常、网络阻断、处于远程演示或离线环境时，拦截并提供完整可靠的业务数据响应
 */
import {
  INITIAL_MOCK_CHANNELS,
  INITIAL_MOCK_PROTOCOLS,
  INITIAL_MOCK_POINT_LISTS,
  INITIAL_MOCK_DEVICES,
  getStoredMockChannels,
  saveStoredMockChannels,
  getStoredMockDevices,
  saveStoredMockDevices,
  generateMockPoints,
  generateMockForwardConfig
} from "./mockData"

export function handleMockRequest(url: string, method: string = "get", data?: any, params?: any): { code: number; data?: any; msg?: string } | null {
  const cleanUrl = url.split("?")[0]

  // 1. 系统心跳/重启 (ping 不进行 mock，真实反映 SCADA 服务端通信连接状态)
  if (cleanUrl === "/api/restart") {
    return { code: 0, data: null, msg: "服务重启指令已执行" }
  }

  // 2. 通道相关
  if (cleanUrl === "/api/sqlite/getChannels" || cleanUrl === "/api/rtdb/getChannels") {
    return { code: 0, data: getStoredMockChannels(), msg: "success" }
  }
  if (cleanUrl === "/api/sqlite/getChanTypes") {
    return {
      code: 0,
      data: [
        { 通道类型: 1, 通道类型名称: "网络TCP服务端" },
        { 通道类型: 2, 通道类型名称: "网络TCP客户端" },
        { 通道类型: 3, 通道类型名称: "串口COM" },
        { 通道类型: 4, 通道类型名称: "网络UDP" }
      ],
      msg: "success"
    }
  }
  if (cleanUrl === "/api/sqlite/updateChannel") {
    const list = getStoredMockChannels()
    const index = list.findIndex((c) => c.通道号 === data?.通道号)
    if (index !== -1) {
      list[index] = { ...list[index], ...data }
    } else {
      list.push(data)
    }
    saveStoredMockChannels(list)
    return { code: 0, data: null, msg: "通道更新成功" }
  }
  if (cleanUrl === "/api/sqlite/createChannel") {
    const list = getStoredMockChannels()
    const maxId = list.reduce((m, c) => Math.max(m, c.通道号 || 0), 0)
    const newChan = { ...data, 通道号: maxId + 1 }
    list.push(newChan)
    saveStoredMockChannels(list)
    return { code: 0, data: newChan, msg: "通道创建成功" }
  }
  if (cleanUrl === "/api/sqlite/deleteChannelById") {
    let list = getStoredMockChannels()
    const id = params?.id || data?.id
    list = list.filter((c) => c.通道号 !== Number(id))
    saveStoredMockChannels(list)
    return { code: 0, data: null, msg: "通道删除成功" }
  }

  // 3. 规约与点表
  if (cleanUrl === "/api/sqlite/getProtocols") {
    return { code: 0, data: INITIAL_MOCK_PROTOCOLS, msg: "success" }
  }
  if (cleanUrl === "/api/sqlite/getPointLists") {
    return { code: 0, data: INITIAL_MOCK_POINT_LISTS, msg: "success" }
  }

  // 4. 装置相关
  if (cleanUrl === "/api/sqlite/getDevices" || cleanUrl === "/api/rtdb/getDevices") {
    return { code: 0, data: getStoredMockDevices(), msg: "success" }
  }
  if (cleanUrl === "/api/sqlite/updateDevice") {
    const list = getStoredMockDevices()
    const index = list.findIndex((d) => d.装置序号 === data?.装置序号)
    if (index !== -1) {
      list[index] = { ...list[index], ...data }
    } else {
      list.push(data)
    }
    saveStoredMockDevices(list)
    return { code: 0, data: null, msg: "装置更新成功" }
  }
  if (cleanUrl === "/api/sqlite/createDevice") {
    const list = getStoredMockDevices()
    const maxId = list.reduce((m, d) => Math.max(m, d.装置序号 || 0), 0)
    const newDev = { ...data, 装置序号: maxId + 1 }
    list.push(newDev)
    saveStoredMockDevices(list)
    return { code: 0, data: newDev, msg: "装置创建成功" }
  }
  if (cleanUrl === "/api/sqlite/deleteDeviceById") {
    let list = getStoredMockDevices()
    const id = params?.id || data?.id
    list = list.filter((d) => d.装置序号 !== Number(id))
    saveStoredMockDevices(list)
    return { code: 0, data: null, msg: "装置删除成功" }
  }

  // 5. 实时测点点表与数据
  if (cleanUrl.includes("/api/sqlite/getPointsByDeviceId/") || cleanUrl.includes("/api/sqlite/getPoints/")) {
    const parts = cleanUrl.split("/")
    const deviceId = Number(parts[parts.length - 1]) || 1
    const type = (parts[parts.length - 2] || "yc") as "yc" | "yx" | "dd" | "yk"
    return { code: 0, data: generateMockPoints(type, deviceId), msg: "success" }
  }
  if (cleanUrl === "/api/rtdb/getAllYcByRtuNo") {
    const rtuNo = Number(params?.rtuNo || data?.rtuNo || 1)
    return { code: 0, data: generateMockPoints("yc", rtuNo), msg: "success" }
  }
  if (cleanUrl === "/api/rtdb/getAllYxByRtuNo") {
    const rtuNo = Number(params?.rtuNo || data?.rtuNo || 1)
    return { code: 0, data: generateMockPoints("yx", rtuNo), msg: "success" }
  }
  if (cleanUrl === "/api/rtdb/getAllDdByRtuNo") {
    const rtuNo = Number(params?.rtuNo || data?.rtuNo || 1)
    return { code: 0, data: generateMockPoints("dd", rtuNo), msg: "success" }
  }

  // 6. 转发配置
  if (cleanUrl.startsWith("/api/sqlite/forward/get/")) {
    const parts = cleanUrl.split("/")
    const deviceId = Number(parts[parts.length - 1]) || 1
    const type = parts[parts.length - 2] || "zfyc"
    return { code: 0, data: generateMockForwardConfig(type, deviceId), msg: "success" }
  }
  if (cleanUrl.startsWith("/api/sqlite/forward/save/")) {
    return { code: 0, data: null, msg: "转发配置保存成功" }
  }
  if (cleanUrl.startsWith("/api/rtdb/getzfPoint/")) {
    const parts = cleanUrl.split("/")
    const rtuNo = Number(parts[parts.length - 1]) || 1
    const type = parts[parts.length - 2] || "zfyc"
    return { code: 0, data: generateMockForwardConfig(type, rtuNo), msg: "success" }
  }

  // 7. 点表四遥获取
  if (cleanUrl === "/api/sqlite/getAllPointsByTableId") {
    const id = Number(data?.id || params?.id || 1)
    return {
      code: 0,
      ycList: generateMockPoints("yc", id).map((p) => ({ 遥测点: p.点号, 遥测名称: p.点名, 遥测单位: p.单位, 遥测系数: 1 })),
      yxList: generateMockPoints("yx", id).map((p) => ({ 遥信点: p.点号, 遥信名称: p.点名 })),
      ydList: generateMockPoints("dd", id).map((p) => ({ 电度点: p.点号, 电度名称: p.点名, 电度单位: p.单位, 电度系数: 1 })),
      ykList: generateMockPoints("yk", id).map((p) => ({ 遥控点: p.点号, 遥控名称: p.点名 })),
      msg: "success"
    }
  }

  // 8. 控制操作
  if (cleanUrl.startsWith("/api/rtdb/control/")) {
    return { code: 0, data: null, msg: "控制命令已成功下发" }
  }

  // 9. 实时订阅与历史
  if (cleanUrl === "/api/rtdb/sse/updateRealtimeSub") {
    return { code: 0, data: null, msg: "订阅成功" }
  }
  if (cleanUrl === "/api/sqlite/getMonitorYcYxList") {
    return { code: 0, data: [], msg: "success" }
  }
  if (cleanUrl === "/api/sqlite/replaceMonitorSubscribe") {
    return { code: 0, data: null, msg: "success" }
  }
  if (cleanUrl === "/api/sqlite/getHisCfg") {
    return { code: 0, data: { saveInterval: 60, isEnable: 1 }, msg: "success" }
  }
  if (cleanUrl === "/api/sqlite/updateHisCfg") {
    return { code: 0, data: null, msg: "更新成功" }
  }
  if (cleanUrl === "/api/sqlite/QueryYcHistoryData") {
    return { code: 0, data: [], msg: "success" }
  }

  return null
}
