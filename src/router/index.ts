import { type RouteRecordRaw, createRouter } from "vue-router"
import { history, flatMultiLevelRoutes } from "./helper"
import routeSettings from "@/config/route"

const Layouts = () => import("@/layouts/index.vue")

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
    component: () => import("@/views/login/index.vue"),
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
        component: () => import("@/views/dashboard/index.vue"),
        name: "Dashboard",
        meta: {
          title: "首页",
          svgIcon: "dashboard",
          affix: true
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
        component: () => import("@/views/sqlEditor/channel/index.vue"),
        name: "通道",
        meta: {
          title: "通道",
          keepAlive: true
        }
      },
      {
        path: "device",
        component: () => import("@/views/sqlEditor/device/index.vue"),
        name: "装置",
        meta: {
          title: "装置",
          keepAlive: true
        }
      },
      {
        path: "zfConfig",
        component: () => import("@/views/sqlEditor/zfConfig/index.vue"),
        name: "zfConfig",
        meta: {
          title: "转发配置",
          keepAlive: true
        }
      },
      {
        path: "potocol",
        component: () => import("@/views/sqlEditor/potocol/index.vue"),
        name: "potocol",
        meta: {
          title: "装置规约",
          keepAlive: true
        }
      },
      {
        path: "chanType",
        component: () => import("@/views/sqlEditor/chanType/index.vue"),
        name: "chanType",
        meta: {
          title: "通道类型",
          keepAlive: true
        }
      },
      {
        path: "pointList",
        component: () => import("@/views/sqlEditor/pointList/index.vue"),
        name: "pointList",
        meta: {
          title: "测点表单",
          keepAlive: true
        }
      },
      {
        path: "hisDataCfg",
        component: () => import("@/views/sqlEditor/hisDataCfg/index.vue"),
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
        component: () => import("@/views/rdbMonitor/channel/index.vue"),
        name: "channel",
        meta: {
          title: "通道",
          keepAlive: true
        }
      },
      {
        path: "/rdbMonitor/device",
        component: () => import("@/views/rdbMonitor/device/index.vue"),
        name: "device",
        meta: {
          title: "设备",
          keepAlive: true
        }
      },
      {
        path: "/rdbMonitor/log",
        component: () => import("@/views/rdbMonitor/log/index.vue"),
        name: "log",
        meta: {
          title: "日志",
          keepAlive: true
        }
      },
      {
        path: "/rdbMonitor/monitor",
        component: () => import("@/views/rdbMonitor/monitor/index.vue"),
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
    redirect: "/superSet",
    name: "superSet",
    meta: {
      title: "高级配置",
      svgIcon: "menu"
    },
    children: [
      {
        path: "/superSet/logic",
        component: () => import("@/views/superSet/logic/index.vue"),
        name: "logic",
        meta: {
          title: "逻辑计算",
          keepAlive: true
        }
      },
      {
        path: "/superSet/test02",
        component: () => import("@/views/superSet/test02/index.vue"),
        name: "test02",
        meta: {
          title: "备用",
          keepAlive: true
        }
      },
      {
        path: "/superSet/powerDashboard",
        component: () => import("@/views/superSet/powerDashboard/index.vue"),
        name: "powerDashboard",
        meta: {
          title: "电力系统大屏",
          keepAlive: true
        }
      },
      {
        path: "/superSet/MainCanvas",
        component: () => import("@/views/superSet/MainCanvas/index.vue"),
        name: "MainCanvas",
        meta: {
          title: "画布",
          keepAlive: true
        }
      },
      {
        path: "/superSet/SymbolEditor",
        component: () => import("@/views/superSet/SymbolEditor/index.vue"),
        name: "SymbolEditor",
        meta: {
          title: "图元编辑",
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
