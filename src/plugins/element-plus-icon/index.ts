import { type App } from "vue"
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CircleCheck,
  CircleClose,
  CircleCloseFilled,
  CirclePlus,
  Close,
  Connection,
  DArrowRight,
  DataAnalysis,
  Document,
  Download,
  Expand,
  Fold,
  Loading,
  MagicStick,
  Plus,
  Refresh,
  Search,
  Setting,
  SuccessFilled,
  Upload,
  UploadFilled,
  Warning
} from "@element-plus/icons-vue"

const usedIcons = {
  ArrowLeft,
  ArrowRight,
  Bell,
  CircleCheck,
  CircleClose,
  CircleCloseFilled,
  CirclePlus,
  Close,
  Connection,
  DArrowRight,
  DataAnalysis,
  Document,
  Download,
  Expand,
  Fold,
  Loading,
  MagicStick,
  Plus,
  Refresh,
  Search,
  Setting,
  SuccessFilled,
  Upload,
  UploadFilled,
  Warning
}

export function loadElementPlusIcon(app: App) {
  /** 按需注册模板中实际使用的全局 Element Plus Icon，大幅减少首屏包体积 */
  for (const [key, component] of Object.entries(usedIcons)) {
    app.component(key, component)
  }
}
