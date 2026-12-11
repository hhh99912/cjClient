#!/bin/bash
# ==============================================================================
# 在本机 (Linux / Ubuntu 开发机，无需 Docker) 上直接执行打包：
# ==============================================================================

set -e

echo "=== 步骤 1: 准备输出目录 ==="
rm -rf release dist dist-electron

echo "=== 步骤 2: 构建前端与 Electron 14 主/预加载进程 ==="
export ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
export ELECTRON_CUSTOM_DIR="{{ version }}"

npm run build:electron

echo "=== 步骤 3: 使用 electron-builder 构建 Linux 绿色目录 ==="
npx electron-builder --config electron-builder.json5 --linux dir

UNPACKED_DIR=$(find release -maxdepth 3 -type d -name "linux-unpacked" | head -n 1)

if [ -z "$UNPACKED_DIR" ]; then
    echo "[错误] 未找到 linux-unpacked 输出目录！"
    exit 1
fi

echo "=== 步骤 4: 注入凝思系统原生启动脚本 ==="
cat > "${UNPACKED_DIR}/run.sh" << 'EOF'
#!/bin/bash
# 进入脚本所在当前目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

export LANG="C.UTF-8"
export LC_ALL="C.UTF-8"
export DISPLAY="${DISPLAY:-:0}"

# 解决输入法
export XMODIFIERS="@im=fcitx"
export GTK_IM_MODULE="fcitx"
export QT_IM_MODULE="fcitx"

APP_EXEC=$(find "$SCRIPT_DIR" -maxdepth 1 -type f -executable ! -name '*.so*' ! -name '*.sh' ! -name 'chrome*' | head -n 1)

if [ -z "$APP_EXEC" ]; then
    echo "[错误] 未找到可执行文件！"
    exit 1
fi

chmod +x "$APP_EXEC"

FILTERED_ARGS=()
ENABLE_DEBUG=0
ENABLE_FORCE_SOFT_GPU=0

for arg in "$@"; do
  if [ "$arg" = "--debug" ]; then
    ENABLE_DEBUG=1
  elif [ "$arg" = "--disable-gpu" ] || [ "$arg" = "--soft-render" ]; then
    ENABLE_FORCE_SOFT_GPU=1
  else
    FILTERED_ARGS+=("$arg")
  fi
done

if [ "$ENABLE_DEBUG" = "1" ]; then
  export SCADA_DEBUG=1
  echo "[调试模式] 已通过 SCADA_DEBUG=1 激活调试与开发者工具"
fi

EXTRA_GPU_FLAGS=()
if [ "$ENABLE_FORCE_SOFT_GPU" = "1" ]; then
  echo "[运行模式] 强制纯 CPU 软件渲染模式"
  EXTRA_GPU_FLAGS=(
    "--disable-gpu"
    "--disable-gpu-compositing"
    "--disable-gpu-rasterization"
  )
else
  EXTRA_GPU_FLAGS=(
    "--use-cmd-decoder=validating"
    "--enable-gpu-rasterization"
    "--enable-zero-copy"
  )
fi

exec "$APP_EXEC" \
  --no-sandbox \
  --disable-dev-shm-usage \
  --disable-gpu-sandbox \
  --disable-renderer-backgrounding \
  --disable-background-timer-throttling \
  --disable-backgrounding-occluded-windows \
  --force-device-scale-factor=1 \
  --high-dpi-support=1 \
  --enable-font-antialiasing \
  --font-render-hinting=medium \
  --force-color-profile=srgb \
  "${EXTRA_GPU_FLAGS[@]}" \
  "${FILTERED_ARGS[@]}"
EOF

chmod +x "${UNPACKED_DIR}/run.sh"

echo "=== 步骤 5: 打包为 tar.gz 压缩包 ==="
PACKAGE_NAME="ge-scada-linx-native.tar.gz"
tar -czf "$PACKAGE_NAME" -C release linux-unpacked

echo "========================================================"
echo "✅ 编译打包成功！生成文件: $PACKAGE_NAME"
echo "========================================================"
