import { type RouteRecordRaw, createRouter } from "vue-router"
import { history, flatMultiLevelRoutes } from "./helper"
import routeSettings from "@/config/route"
import LoginView from "@/views/login/index.vue"

const Layouts = () => import("@/layouts/index.vue")

const routeLoaders: Record<string, () => Promise<unknown>> = {
  "/dashboard": () => import("@/views/dashboard/index.vue"),
  "/sqlEditor/channel": () => import("@/views/sqlEditor/channel/index.vue"),
  "/sqlEditor/device": () => import("@/views/sqlEditor/device/index.vue"),
  "/sqlEditor/zfConfig": () => import("@/views/sqlEditor/zfConfig/index.vue"),
  "/sqlEditor/potocol": () => import("@/views/sqlEditor/potocol/index.vue"),
  "/sqlEditor/chanType": () => import("@/views/sqlEditor/chanType/index.vue"),
  "/sqlEditor/pointList": () => import("@/views/sqlEditor/pointList/index.vue"),
  "/sqlEditor/hisDataCfg": () => import("@/views/sqlEditor/hisDataCfg/index.vue"),
  "/rdbMonitor/channel": () => import("@/views/rdbMonitor/channel/index.vue"),
  "/rdbMonitor/device": () => import("@/views/rdbMonitor/device/index.vue"),
  "/rdbMonitor/log": () => import("@/views/rdbMonitor/log/index.vue"),
  "/rdbMonitor/monitor": () => import("@/views/rdbMonitor/monitor/index.vue"),
  "/superSet/logic": () => import("@/views/superSet/logic/index.vue"),
  "/superSet/logicGraph": () => import("@/views/superSet/logicGraph/index.vue"),
  "/superSet/logicManual": () => import("@/views/superSet/logicManual/index.vue")
}

const preloadedCache = new Map<string, Promise<unknown>>()
let allPreloaded = false

/** 按路由路径预加载组件模块（去重缓存） */
export function preloadRoute(path: string): Promise<unknown> | undefined {
  const loader = routeLoaders[path]
  if (!loader) return undefined
  let cached = preloadedCache.get(path)
  if (!cached) {
    cached = loader().catch(() => {
      preloadedCache.delete(path)
    })
    preloadedCache.set(path, cached)
  }
  return cached
}

/** 在进入主布局后于空闲时间分批预加载所有左侧菜单页面，避免首次点击路由卡顿 */
export function preloadAllRoutes(): void {
  if (allPreloaded) return
  allPreloaded = true

  const paths = Object.keys(routeLoaders)
  let index = 0
  const batchSize = 3

  const loadNextBatch = () => {
    const end = Math.min(index + batchSize, paths.length)
    const tasks: Promise<unknown>[] = []
    for (; index < end; index++) {
      const p = preloadRoute(paths[index])
      if (p) tasks.push(p)
    }
    if (index < paths.length) {
      Promise.allSettled(tasks).then(() => {
        if (typeof window !== "undefined" && "requestIdleCallback" in window) {
          ;(
            window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }
          ).requestIdleCallback(loadNextBatch, { timeout: 300 })
        } else {
          setTimeout(loadNextBatch, 60)
        }
      })
    }
  }

  setTimeout(loadNextBatch, 120)
}

/**
 * 常驻路由
 * 除了 redirect/403/404/login 等隐藏页面，其他页面建议设置 Name 属性
 */
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: "/redirect",
    component: Layouts,
    meta: {
      hidden: true
    },
    children: [
      {
        path: ":path(.*)",
        component: () => import("@/views/redirect/index.vue")
      }
    ]
  },
  {
    path: "/403",
    component: () => import("@/views/error-page/403.vue"),
    meta: {
      hidden: true
    }
  },
  {
    path: "/404",
    component: () => import("@/views/error-page/404.vue"),
    meta: {
      hidden: true
    },
    alias: "/:pathMatch(.*)*"
  },
  {
    path: "/login",
    component: LoginView,
    meta: {
      hidden: true
    }
  },
  {
    path: "/",
    component: Layouts,
    redirect: "/dashboard",
    children: [
      {
        path: "dashboard",
        component: routeLoaders["/dashboard"],
        name: "Dashboard",
        meta: {
          title: "首页",
          svgIcon: "dashboard",
          affix: true,
          keepAlive: true
        }
      }
    ]
  },
  {
    path: "/sqlEditor",
    component: Layouts,
    redirect: "/sqlEditor/channel",
    name: "sqlEditor",
    meta: {
      title: "通讯配置",
      svgIcon: "menu"
    },
    children: [
      {
        path: "channel",
        component: routeLoaders["/sqlEditor/channel"],
        name: "通道",
        meta: {
          title: "通道",
          keepAlive: true
        }
      },
      {
        path: "device",
        component: routeLoaders["/sqlEditor/device"],
        name: "装置",
        meta: {
          title: "装置",
          keepAlive: true
        }
      },
      {
        path: "zfConfig",
        component: routeLoaders["/sqlEditor/zfConfig"],
        name: "zfConfig",
        meta: {
          title: "转发配置",
          keepAlive: true
        }
      },
      {
        path: "potocol",
        component: routeLoaders["/sqlEditor/potocol"],
        name: "potocol",
        meta: {
          title: "装置规约",
          keepAlive: true
        }
      },
      {
        path: "chanType",
        component: routeLoaders["/sqlEditor/chanType"],
        name: "chanType",
        meta: {
          title: "通道类型",
          keepAlive: true
        }
      },
      {
        path: "pointList",
        component: routeLoaders["/sqlEditor/pointList"],
        name: "pointList",
        meta: {
          title: "测点表单",
          keepAlive: true
        }
      },
      {
        path: "hisDataCfg",
        component: routeLoaders["/sqlEditor/hisDataCfg"],
        name: "hisDataCfg",
        meta: {
          title: "历史数据参数",
          keepAlive: true
        }
      }
    ]
  },
  {
    path: "/rdbMonitor",
    component: Layouts,
    redirect: "/rdbMonitor/channel",
    name: "rdbMonitor",
    meta: {
      title: "实时信息监测",
      svgIcon: "menu"
    },
    children: [
      {
        path: "/rdbMonitor/channel",
        component: routeLoaders["/rdbMonitor/channel"],
        name: "channel",
        meta: {
          title: "通道",
          keepAlive: true
        }
      },
      {
        path: "/rdbMonitor/device",
        component: routeLoaders["/rdbMonitor/device"],
        name: "device",
        meta: {
          title: "设备",
          keepAlive: true
        }
      },
      {
        path: "/rdbMonitor/log",
        component: routeLoaders["/rdbMonitor/log"],
        name: "log",
        meta: {
          title: "日志",
          keepAlive: true
        }
      },
      {
        path: "/rdbMonitor/monitor",
        component: routeLoaders["/rdbMonitor/monitor"],
        name: "monitor",
        meta: {
          title: "综合",
          keepAlive: true
        }
      }
    ]
  },
  {
    path: "/superSet",
    component: Layouts,
    redirect: "/superSet/logic",
    name: "superSet",
    meta: {
      title: "高级配置",
      svgIcon: "menu"
    },
    children: [
      {
        path: "/superSet/logic",
        component: routeLoaders["/superSet/logic"],
        name: "logic",
        meta: {
          title: "逻辑计算",
          keepAlive: true
        }
      },
      {
        path: "/superSet/logicGraph",
        component: routeLoaders["/superSet/logicGraph"],
        name: "logicGraph",
        meta: {
          title: "逻辑图形设计",
          keepAlive: true
        }
      },
      {
        path: "/superSet/logicManual",
        component: routeLoaders["/superSet/logicManual"],
        name: "logicManual",
        meta: {
          title: "逻辑使用手册",
          keepAlive: true
        }
      }
    ]
  },
  // ===== popup 路由 - 独立于主布局，不在菜单中显示 =====
  {
    path: "/popup",
    name: "Popup",
    component: () => import("@/views/PopupView.vue"),
    meta: {
      title: "观测面板",
      hidden: true, // 在菜单中隐藏
      noAuth: true // 跳过认证
    }
  }
]

/**
 * 动态路由
 * 用来放置有权限 (Roles 属性) 的路由
 * 必须带有 Name 属性
 */
export const dynamicRoutes: RouteRecordRaw[] = [
  // {
  //   path: "/permission",
  //   component: Layouts,
  //   redirect: "/permission/page",
  //   name: "Permission",
  //   meta: {
  //     title: "权限",
  //     svgIcon: "lock",
  //     roles: ["admin", "editor",
  // 可以在根路由中设置角色
  //     alwaysShow: true // 将始终显示根菜单
  //   },
  //   children: [
  //     {
  //       path: "page",
  //       component: () => import("@/views/permission/page.vue"),
  //       name: "PagePermission",
  //       meta: {
  //         title: "页面级",
  //         roles: ["admin"] // 或者在子导航中设置角色
  //       }
  //     },
  //     {
  //       path: "directive",
  //       component: () => import("@/views/permission/directive.vue"),
  //       name: "DirectivePermission",
  //       meta: {
  //         title: "按钮级" // 如果未设置角色，则表示：该页面不需要权限，但会继承根路由的角色
  //       }
  //     }
  //   ]
  // }
]

export const router = createRouter({
  history,
  routes: routeSettings.thirdLevelRouteCache ? flatMultiLevelRoutes(constantRoutes) : constantRoutes
})

/** 重置路由 */
export function resetRouter() {
  // 注意：所有动态路由路由必须带有 Name 属性，否则可能会不能完全重置干净
  try {
    router.getRoutes().forEach((route) => {
      const { name, meta } = route
      if (name && meta.roles?.length) {
        router.hasRoute(name) && router.removeRoute(name)
      }
    })
  } catch {
    // 强制刷新浏览器也行，只是交互体验不是很好
    window.location.reload()
  }
}
