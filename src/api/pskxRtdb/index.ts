import { request } from "@/utils/service"
import type * as pskxdb from "./types/pskxDB"

export function getAllChannelFromDB() {
  return request<pskxdb.CurResponseData>({
    url: "/api/rtdb/getChannels",
    method: "get"
  })
}

export function getAllDeviceFromRTDB() {
  return request<pskxdb.CurResponseData>({
    url: "/api/rtdb/getDevices",
    method: "get"
  })
}

// 获取指定装置的遥测点
export const getYcByRtuNo = (rtuNo: number) => {
  return request({
    url: `/api/rtdb/getAllYcByRtuNo`,
    method: "get",
    params: { rtuNo }
  })
}

// 获取指定装置的遥信点
export const getYxByRtuNo = (rtuNo: number) => {
  return request({
    url: `/api/rtdb/getAllYxByRtuNo`,
    method: "get",
    params: { rtuNo }
  })
}

// 获取指定装置的电度点
export const getDdByRtuNo = (rtuNo: number) => {
  return request({
    url: `/api/rtdb/getAllDdByRtuNo`,
    method: "get",
    params: { rtuNo }
  })
}

// 控制点（设置/遥控）   ykxz/ykexe/ytxz/ytexe（控制） / setyc/setyx/setdd(置数)
export const controlPoint = (type: string, rtuNo: number, pointNo: number, val: number) => {
  return request({
    url: `/api/rtdb/control/${type}/${rtuNo}/${pointNo}/${val}`,
    method: "get"
  })
}

// 获取转发装置的转发配置    zfyc/zfyx/zfdd
export const getZfConfig = (type: string, rtuNo: number) => {
  return request({
    url: `/api/rtdb/getzfPoint/${type}/${rtuNo}`,
    method: "get"
  })
}
// 修改订阅的实时数据的数据集
export const updateRealtimeSub = (data) => {
  return request({
    url: "/api/rtdb/sse/updateRealtimeSub",
    method: "post",
    data
  })
}
