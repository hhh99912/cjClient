// src/api/config.ts
export type AppMode = "production" | "test"

const APP_MODE_KEY = "appMode"

export const getAppMode = (): AppMode => {
  const mode = localStorage.getItem(APP_MODE_KEY)
  return mode === "test" ? "test" : "production"
}

export const setAppMode = (mode: AppMode): void => {
  localStorage.setItem(APP_MODE_KEY, mode)
}

export const isTestMode = (): boolean => {
  return getAppMode() === "test"
}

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
