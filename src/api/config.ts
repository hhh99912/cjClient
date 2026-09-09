// src/api/config.ts
export const getServerIp = (): string => {
  return localStorage.getItem("serverIp") || "127.0.0.1"
}

export const getBaseApiUrl = (): string => {
  const ip = getServerIp()
  return `http://${ip}:9010`
}

export const setServerIp = (ip: string): void => {
  localStorage.setItem("serverIp", ip)
}

export const clearServerIp = (): void => {
  localStorage.removeItem("serverIp")
}
