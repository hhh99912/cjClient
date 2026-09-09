import { request } from "@/utils/service"
import type * as pskxdb from "./types/pskxDB"
// 获取所有通道
export function getAllChannelFromDB() {
  return request<pskxdb.CurResponseData>({
    url: "/api/sqlite/getChannels",
    method: "get"
  })
}
//获取所有通道类型
export function getAllChanTypeFromDB() {
  return request<pskxdb.CurResponseData>({
    url: "/api/sqlite/getChanTypes",
    method: "get"
  })
}
//获取所有规约
export function getAllProtocolFromDB() {
  return request<pskxdb.CurResponseData>({
    url: "/api/sqlite/getProtocols",
    method: "get"
  })
}
//获取所有装置
export function getAllDeviceFromDB() {
  return request<pskxdb.CurResponseData>({
    url: "/api/sqlite/getDevices",
    method: "get"
  })
}

// 更新通道
export const updateChannelApi = (data: any) => {
  return request({
    url: "/api/sqlite/updateChannel",
    method: "post",
    data
  })
}
//更新通道类型
export const updateChanTypeApi = (data: any) => {
  return request({
    url: "/api/sqlite/updateChanType",
    method: "post",
    data
  })
}
//更新规约
export const updateProtocolApi = (data: any) => {
  return request({
    url: "/api/sqlite/updateProtocol",
    method: "post",
    data
  })
}
//更新装置
export const updateDeviceApi = (data: any) => {
  return request({
    url: "/api/sqlite/updateDevice",
    method: "post",
    data
  })
}

// 创建一个通道
export const createChannelApi = (data: any) => {
  return request({
    url: "/api/sqlite/createChannel",
    method: "post",
    data
  })
}
//创建一个通道类型
export const createChanTypeApi = (data: any) => {
  return request({
    url: "/api/sqlite/createChanType",
    method: "post",
    data
  })
}
//创建一个规约
export const createProtocolApi = (data: any) => {
  return request({
    url: "/api/sqlite/createProtocol",
    method: "post",
    data
  })
}
//创建一个装置
export const createDeviceApi = (data: any) => {
  return request({
    url: "/api/sqlite/createDevice",
    method: "post",
    data
  })
}

// 根据id删除通道
export const deleteChannelByIdApi = (id: number) => {
  return request({
    url: "/api/sqlite/deleteChannelById",
    method: "post",
    data: { id }
  })
}
// 根据id删除通道类型
export const deleteChanTypeByIdApi = (id: number) => {
  return request({
    url: "/api/sqlite/deleteChanTypeById",
    method: "post",
    data: { id }
  })
}
// 根据id删除规约
export const deleteProtocolByIdApi = (id: number) => {
  return request({
    url: "/api/sqlite/deleteProtocolById",
    method: "post",
    data: { id }
  })
}
//根据id删除装置
export const deleteDeviceByIdApi = (id: number) => {
  return request({
    url: "/api/sqlite/deleteDeviceById",
    method: "post",
    data: { id }
  })
}
// ==================== 点表管理相关接口 ====================
// 获取所有点表 名称
export const getAllPointDescTable = () => {
  return request<pskxdb.CurResponseData>({
    url: "/api/sqlite/getAllPointDescTable",
    method: "get"
  })
}

// 创建点表 名称
export const createPointTableApi = (data: any) => {
  return request({
    url: "/api/sqlite/createPointTable",
    method: "post",
    data
  })
}

// 更新点表 名称
export const updatePointTableApi = (data: any) => {
  return request({
    url: "/api/sqlite/updatePointTable",
    method: "post",
    data
  })
}

// 删除点表 名称
export const deletePointTableByIdApi = (id: number) => {
  return request({
    url: "/api/sqlite/deletePointTableById",
    method: "post",
    data: { id }
  })
}

// 批量保存所有四遥点信息
export const batchSaveAllPointsApi = (data: any) => {
  return request({
    url: "/api/sqlite/batchSaveAllPoints",
    method: "post",
    data
  })
}
// 根据点表号获取所有四遥信息
export const getAllPointsByTableIdApi = (id: number) => {
  return request({
    url: "/api/sqlite/getAllPointsByTableId",
    method: "post",
    data: { id }
  })
}

// ==================== 转发配置相关接口 ====================

// 获取指定装置的转发配置
export const getForwardConfigApi = (type: string, deviceId: number) => {
  return request({
    url: `/api/sqlite/forward/get/${type}/${deviceId}`,
    method: "get"
  })
}

// 保存指定装置的转发配置（全量覆盖）
export const saveForwardConfigApi = (type: string, deviceId: number, list: any[]) => {
  return request({
    url: `/api/sqlite/forward/save/${type}/${deviceId}`,
    method: "post",
    data: { list }
  })
}

// 获取指定装置的点表描述（遥测、遥信、电度、遥控） yc yx yk dd
export const getPointsByDeviceId = (type: string, deviceId: number) => {
  return request({
    url: `/api/sqlite/getPointsByDeviceId/${type}/${deviceId}`,
    method: "get"
  })
}

// 获取订阅了哪些装置测点
export const getMonitorYcYxList = () => {
  return request({
    url: `/api/sqlite/getMonitorYcYxList`,
    method: "get"
  })
}

// 保存指定装置的转发配置（全量覆盖）
export const replaceMonitorSubscribe = (list: any[]) => {
  return request({
    url: `/api/sqlite/replaceMonitorSubscribe`,
    method: "post",
    data: { list }
  })
}

// 获取历史数据配置
export const getHisCfg = () => {
  return request({
    url: `/api/sqlite/getHisCfg`,
    method: "get"
  })
}

// 修改历史数据配置
export const updateHisCfg = (obj: any) => {
  return request({
    url: `/api/sqlite/updateHisCfg`,
    method: "post",
    data: obj
  })
}
export const queryYcHistoryData = (obj: any) => {
  return request({
    url: `/api/sqlite/QueryYcHistoryData`,
    method: "post",
    data: obj
  })
}
