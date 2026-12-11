# 简介

🥳 `Electron` + `Vue3` + `Vite` + `Pinia` + `Element Plus` + `TypeScript`

- src 渲染进程的源码主要来自 [v3-admin-vite](https://github.com/un-pany/v3-admin-vite)
- 注意: **Electron23 开始不再支持 win7/8/8.1**

## 运行项目

```bash
# 配置
1. 一键安装 .vscode 目录中推荐的插件
2. node 版本 18.x 或 20+
3. pnpm 版本 8.x 或最新版

# 克隆项目
git clone https://github.com/un-pany/v3-electron-vite.git

# 进入项目目录
cd v3-electron-vite

# 安装依赖
pnpm i

# 启动服务
pnpm dev

# 升级所有依赖
pnpm up --latest
```

## 打包（Windows 一键打包可执行程序）

打包配置，请参考文档 [electron-builder](https://www.electron.build/)

### Windows 一键打包指令（推荐）

在 Windows 电脑项目根目录直接双击 `build-win.bat`，或在终端执行以下任一命令即可一键产出 **安装包 (`Setup.exe`)** 与 **绿色免安装单文件 (`Portable.exe`)**：

```powershell
# 方式 1：CMD / PowerShell 一键打包（同时产出 Setup 安装包 + Portable 绿色单文件版）
npm run build:win

# 方式 2：直接运行批处理脚本（支持自动检测依赖、配置国内镜像并打开输出目录）
.\build-win.bat

# 方式 3：仅打绿色单文件 / 仅打免安装解压目录 / PowerShell 脚本
npm run build:win-portable
npm run build:win-dir
powershell -ExecutionPolicy Bypass -File .\build-win.ps1
```

产物输出目录：`release/v{版本号}-win32/`

- `KND-PSKX-v{版本号}-win-x64-Setup.exe`：Windows 标准安装程序（支持自选安装路径、创建桌面与开始菜单快捷方式）
- `KND-PSKX-v{版本号}-win-x64-Portable.exe`：绿色单文件免安装版（双击即用，无需管理员权限）

### 其他平台构建指令

```bash
# 仅构建渲染端 + Electron 主进程 (dist/)
npm run build:electron

# 打包成解压后的目录
npm run build:dir

# 构建 linux 安装包, 已设置构建 AppImage 与 deb 文件
npm run build:linux

# 构建 MacOS 安装包 (只有在 MacOS 系统上打包), 已设置构建 dmg 文件
npm run build:macos

# 构建 x32 位 Windows exe
npm run build:win-x32
```

## 代码格式检查

```bash
pnpm lint
```

## 目录结构

```tree
├── script              主进程源码
├   ├── core            主窗口、系统菜单与托盘、本地日志等模块
├   ├── tool            一些工具类方法
├   ├── index.ts
├
├── src                 渲染进程源码
├   ├── api
├   ├── assets
├   ├── ......
├
├── static              静态资源
├   ├── icons           系统图标
```

## Git 提交规范

- `feat` 增加新的业务功能
- `fix` 修复业务问题/BUG
- `perf` 优化性能
- `style` 更改代码风格, 不影响运行结果
- `refactor` 重构代码
- `revert` 撤销更改
- `test` 测试相关, 不涉及业务代码的更改
- `docs` 文档和注释相关
- `chore` 更新依赖/修改脚手架配置等琐事
- `workflow` 工作流改进
- `ci` 持续集成相关
- `types` 类型定义文件更改
- `wip` 开发中

## 站在巨人的肩膀上

- [electron-vite-vue](https://github.com/electron-vite/electron-vite-vue)
- [electron-vue-admin](https://github.com/PanJiaChen/electron-vue-admin)
- [fast-vue3](https://github.com/study-vue3/fast-vue3)
