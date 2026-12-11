import { ConfigEnv, UserConfigExport } from "vite"
import { resolve } from "path"
import vue from "@vitejs/plugin-vue"
import vueJsx from "@vitejs/plugin-vue-jsx"
import { createSvgIconsPlugin } from "vite-plugin-svg-icons"
import svgLoader from "vite-svg-loader"
import UnoCSS from "unocss/vite"
import { rmSync } from "fs"

/** 清空 dist */
rmSync("dist", { recursive: true, force: true })

/** 配置项文档：https://cn.vitejs.dev/config */
export default ({ mode }: ConfigEnv): UserConfigExport => {
  // const viteEnv = loadEnv(mode, process.cwd()) as ImportMetaEnv
  return {
    base: "./",
    resolve: {
      alias: {
        /** @ 符号指向 src 目录 */
        "@": resolve(__dirname, "./src")
      }
    },
    server: {
      /** 是否自动打开浏览器 */
      open: false,
      /** 设置 host: true 才可以使用 Network 的形式，以 IP 访问项目 */
      host: "0.0.0.0",
      /** 端口号 */
      port: 3000,
      /** 预热常用文件，提高初始页面和路由加载速度 */
      warmup: {
        clientFiles: [
          "./src/layouts/**/*.vue",
          "./src/views/dashboard/**/*.vue",
          "./src/views/sqlEditor/*/index.vue",
          "./src/views/rdbMonitor/*/index.vue",
          "./src/views/rdbMonitor/device/*.vue",
          "./src/views/superSet/logic/index.vue",
          "./src/views/superSet/logicGraph/*.vue"
        ]
      }
    },
    optimizeDeps: {
      include: [
        "vue",
        "vue-router",
        "pinia",
        "axios",
        "dayjs",
        "echarts",
        "element-plus",
        "@element-plus/icons-vue",
        "lodash-es",
        "mitt",
        "nprogress",
        "path-browserify",
        "path-to-regexp",
        "screenfull",
        "vxe-table",
        "vxe-table-plugin-element",
        "xe-utils",
        "xlsx",
        "vue-virtual-scroller",
        "leafer-ui",
        "@leafer-in/animate",
        "@leafer-in/arrow",
        "@leafer-in/editor",
        "@leafer-in/export",
        "@leafer-in/resize",
        "@leafer-in/state",
        "@leafer-in/text-editor",
        "@leafer-in/viewport"
      ]
    },
    build: {
      /** 单个 chunk 文件的大小超过 2048KB 时发出警告 */
      chunkSizeWarningLimit: 2048,
      /** 禁用 gzip 压缩大小报告 */
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          /**
           * 分块策略
           * 1. 注意这些包名必须存在，否则打包会报错
           * 2. 如果你不想自定义 chunk 分割策略，可以直接移除这段配置
           */
          manualChunks: {
            vue: ["vue", "vue-router", "pinia"],
            element: ["element-plus", "@element-plus/icons-vue"]
          }
        }
      }
    },
    /** 混淆器 */
    esbuild:
      mode === "development"
        ? undefined
        : {
            /** 打包时移除 console.log */
            // pure: ["console.log"],
            /** 打包时移除 debugger */
            drop: ["debugger"],
            /** 打包时移除所有注释 */
            legalComments: "none"
          },
    /** Vite 插件 */
    plugins: [
      vue(),
      vueJsx(),
      /** 将 SVG 静态图转化为 Vue 组件 */
      svgLoader({ defaultImport: "url" }),
      /** SVG 插件 */
      createSvgIconsPlugin({
        // Specify the icon folder to be cached
        iconDirs: [resolve(process.cwd(), "./src/icons/svg")],
        // Specify symbolId format
        symbolId: "icon-[dir]-[name]",
        inject: "body-first"
      }),
      /** UnoCSS */
      UnoCSS()
    ],
    css: {
      postcss: {
        plugins: [
          {
            postcssPlugin: "internal:charset-removal",
            AtRule: {
              charset: (atRule) => {
                if (atRule.name === "charset") {
                  atRule.remove()
                }
              }
            }
          }
        ]
      }
    },
    clearScreen: false
  }
}
