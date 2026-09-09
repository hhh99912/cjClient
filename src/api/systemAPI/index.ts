import { request } from "@/utils/service"

export const pingKNC = () => {
  return request({
    url: `/api/ping`,
    method: "get"
  })
}

export const restartKNS = () => {
  return request({
    url: `/api/restart`,
    method: "get"
  })
}
