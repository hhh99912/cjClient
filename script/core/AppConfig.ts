/**
 * 全局配置
 */

import NodePath from "path"
import { app, screen, BrowserWindow } from "electron"
import PKG from "../../package.json"

export class AppConfig {
  //#region 只读属性-应用信息

  /** 是否为 Windows 平台 */
  static readonly IS_WIN32 = process.platform === "win32"
  /** 是否为 MacOS 平台 */
  static readonly IS_MACOS = process.platform === "darwin"
  /** 是否为 Linux 平台 */
  static readonly IS_LINUX = process.platform === "linux"
  /** 是否为 x64 客户端 */
  static readonly IS_X64_ARCH = process.arch === "x64"
  /** 是否为开发模式 */
  static readonly IS_DEV_MODE = !app.isPackaged
  /** 项目名称 */
  static readonly PROJECT_NAME = (PKG as any).build?.productName || PKG.name
  /** 版本号 */
  static readonly APP_VERSION = PKG.version

  //#endregion

  //#region 只读属性-路径

  /**
   * 应用程序目录
   * - dev : {project directory}/
   * - prod :
   *    1. on macOS   : {?}/{app name}.app/Contents/Resources/app?.asar
   *    2. on Linux   : {?}/{app name}/resources/app?.asar
   *    3. on Windows : {?}/{app name}/resources/app?.asar
   */
  static readonly DIR_APP = app.getAppPath()

  /**
   * 静态资源目录
   * - dev : {project directory}/static
   * - prod :
   *    1. on macOS   : {?}/{app name}.app/Contents/Resources/app?.asar/static
   *    2. on Linux   : {?}/{app name}/resources/app?.asar/static
   *    3. on Windows : {?}/{app name}/resources/app?.asar/static
   */
  static readonly DIR_STATIC = NodePath.resolve(this.DIR_APP, "static")

  /**
   * Resources 目录
   * - dev : {project directory}/
   * - prod :
   *    1. on macOS   : {?}/{app name}.app/Contents/Resources
   *    2. on Linux   : {?}/{app name}/resources
   *    3. on Windows : {?}/{app name}/resources
   */
  static readonly DIR_RESOURCES = NodePath.resolve(this.DIR_APP, this.IS_DEV_MODE ? "" : "..")

  /**
   * 根目录/安装目录
   * - dev : {project directory}/
   * - prod :
   *    1. on macOS   : {?}/{app name}.app/Contents
   *    2. on Linux   : {?}/{app name}/
   *    3. on Windows : {?}/{app name}/
   */
  static readonly DIR_ROOT = this.IS_DEV_MODE ? this.DIR_APP : NodePath.resolve(this.DIR_RESOURCES, "..")

  /** 可执行文件路径 */
  static readonly PATH_EXEC = NodePath.resolve(
    this.DIR_ROOT,
    this.IS_MACOS ? "MacOS" : "",
    `${this.PROJECT_NAME}${this.IS_WIN32 ? ".exe" : ""}`
  )

  //#endregion

  /** 程序名称 */
  static getAppTitle(withVersion?: boolean) {
    const suffix = this.IS_DEV_MODE || withVersion ? ` | v${this.APP_VERSION}` : ""
    return `${process.env.VITE_APP_TITLE || this.PROJECT_NAME}${suffix}`
  }

  /** 程序图标 */
  static getAppLogo(usePng?: boolean) {
    const size = 256
    const logoList = {
      win32: `icons/logo_${size}x${size}.ico`,
      darwin: `icons/logo_${size}x${size}.icns`,
      linux: `icons/logo_${size}x${size}.png`
    }
    const type = usePng ? "linux" : (process.platform as keyof typeof logoList)
    return NodePath.join(this.DIR_STATIC, logoList[type] || logoList.linux)
  }

  /** 运行地址/路径 */
  // static getWinUrl() {
  //   if (this.IS_DEV_MODE) return `http://${PKG.env.host}:${PKG.env.port}`
  //   return NodePath.join(this.DIR_APP, "dist/index.html")
  // }

  static getWinUrl() {
    if (this.IS_DEV_MODE) {
      const url = `http://${PKG.env.host}:${PKG.env.port}`
      return url
    }
    const prodPath = NodePath.join(this.DIR_APP, "dist/index.html")
    return prodPath
  }

  /** 挂载全局变量 */
  static mountGlobalVariables() {
    // 路径-静态资源
    global.StaticPath = this.DIR_STATIC
    // 图标
    global.ClientLogo = this.getAppLogo()
    // 版本号
    global.ClientVersion = this.APP_VERSION
  }

  /** 计算适配当前屏幕工作区的初始窗口尺寸 */
  static getInitialWindowBounds(): { width: number; height: number; shouldMaximize: boolean } {
    const areaSize = screen.getPrimaryDisplay().workAreaSize
    const shouldMaximize = areaSize.width <= 1680 || areaSize.height <= 960
    const width = Math.min(1600, Math.max(1024, Math.floor(areaSize.width * 0.94)))
    const height = Math.min(960, Math.max(700, Math.floor(areaSize.height * 0.94)))
    return { width, height, shouldMaximize }
  }

  /** 根据分辨率自动调节桌面端缩放比例，避免高分屏/125%-150% DPI 下界面偏大溢出 */
  static applyAutoZoom(win: BrowserWindow | null) {
    if (!win || win.isDestroyed()) return 1
    const areaSize = screen.getPrimaryDisplay().workAreaSize
    const zoomFactor = Math.max(0.76, Math.min(0.95, areaSize.width / 1720, areaSize.height / 960))
    const rounded = Number(zoomFactor.toFixed(2))
    win.webContents.setZoomFactor(rounded)
    return rounded
  }

  /** 根据分辨率适配窗口大小 */
  static adaptByScreen(dto: WinStateDTO, win: BrowserWindow | null) {
    const devSize = { width: 1720, height: 960 }
    const areaSize = screen.getPrimaryDisplay().workAreaSize
    const zoomFactor = Math.max(0.76, Math.min(0.95, areaSize.width / devSize.width, areaSize.height / devSize.height))
    const realSize = {
      width: Math.min(areaSize.width, Math.floor(dto.width * zoomFactor)),
      height: Math.min(areaSize.height, Math.floor(dto.height * zoomFactor))
    }
    win?.webContents.setZoomFactor(Number(zoomFactor.toFixed(2)))
    return realSize
  }
}
