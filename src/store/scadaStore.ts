import { defineStore } from "pinia"
import { ref, computed } from "vue"
import type { ScadaScreen, ScadaWidget, WidgetType, WidgetState } from "@/types/scada"

/**
 * SCADA 主 Store
 *
 * 管理：
 * - 所有画面
 * - 当前画面上的图元
 * - 选中的图元
 * - 编辑模式
 */
export const useScadaStore = defineStore("scada", () => {
  // ==================== 1. 状态定义 ====================

  // 所有画面
  const screens = ref<ScadaScreen[]>([])

  // 当前显示的画面ID
  const currentScreenId = ref<string>("")

  // 选中的图元ID列表
  const selectedWidgetIds = ref<string[]>([])

  // 是否编辑模式（true=编辑, false=运行）
  const editMode = ref(true)

  // ==================== 2. 计算属性 ====================

  // 获取当前画面对象
  const currentScreen = computed(() => {
    return screens.value.find((s) => s.id === currentScreenId.value) || null
  })

  // 获取当前画面的所有图元
  const currentWidgets = computed(() => {
    return currentScreen.value?.widgets || []
  })

  // 获取选中的图元对象
  const selectedWidgets = computed(() => {
    if (!currentScreen.value) return []
    return currentScreen.value.widgets.filter((w) => selectedWidgetIds.value.includes(w.id))
  })

  // 画面列表（用于导航）
  const screenList = computed(() => {
    return screens.value.map((s) => ({
      id: s.id,
      name: s.name
    }))
  })

  // ==================== 3. 画面管理方法 ====================

  /**
   * 创建新画面
   */
  function createScreen(name: string): ScadaScreen {
    const screen: ScadaScreen = {
      id: generateId(),
      name: name,
      width: 1920,
      height: 1080,
      background: "#f0f0f0",
      widgets: []
    }

    screens.value.push(screen)

    // 如果是第一个画面，自动设为当前画面
    if (screens.value.length === 1) {
      currentScreenId.value = screen.id
    }

    console.log(`[Store] 创建画面: ${name}`)
    return screen
  }

  /**
   * 删除画面
   */
  function deleteScreen(screenId: string): void {
    // 至少保留一个画面
    if (screens.value.length <= 1) {
      console.warn("[Store] 至少保留一个画面")
      return
    }

    const index = screens.value.findIndex((s) => s.id === screenId)
    if (index !== -1) {
      screens.value.splice(index, 1)

      // 如果删除的是当前画面，切换到第一个
      if (currentScreenId.value === screenId) {
        currentScreenId.value = screens.value[0].id
      }

      console.log(`[Store] 删除画面: ${screenId}`)
    }
  }

  /**
   * 切换当前画面
   */
  function switchScreen(screenId: string): void {
    const screen = screens.value.find((s) => s.id === screenId)
    if (screen) {
      currentScreenId.value = screenId
      // 切换画面时清除选择
      selectedWidgetIds.value = []
      console.log(`[Store] 切换画面: ${screen.name}`)
    }
  }

  // ==================== 4. 图元管理方法 ====================

  /**
   * 添加图元到当前画面
   */
  function addWidget(widget: ScadaWidget): void {
    if (!currentScreen.value) {
      console.warn("[Store] 没有当前画面")
      return
    }

    currentScreen.value.widgets.push(widget)

    // 自动选中新添加的图元
    selectedWidgetIds.value = [widget.id]

    console.log(`[Store] 添加图元: ${widget.name}`)
  }

  /**
   * 删除图元
   */
  function removeWidget(widgetId: string): void {
    if (!currentScreen.value) return

    const index = currentScreen.value.widgets.findIndex((w) => w.id === widgetId)
    if (index !== -1) {
      const widget = currentScreen.value.widgets[index]
      currentScreen.value.widgets.splice(index, 1)

      // 从选择列表中移除
      selectedWidgetIds.value = selectedWidgetIds.value.filter((id) => id !== widgetId)

      console.log(`[Store] 删除图元: ${widget.name}`)
    }
  }

  /**
   * 更新图元属性
   */
  function updateWidget(widgetId: string, updates: Partial<ScadaWidget>): void {
    if (!currentScreen.value) return

    const widget = currentScreen.value.widgets.find((w) => w.id === widgetId)
    if (widget) {
      // 更新属性
      Object.assign(widget, updates)
    }
  }

  /**
   * 移动图元
   */
  function moveWidget(widgetId: string, x: number, y: number): void {
    updateWidget(widgetId, { x, y })
  }

  /**
   * 改变图元大小
   */
  function resizeWidget(widgetId: string, width: number, height: number): void {
    updateWidget(widgetId, {
      width: Math.max(20, width), // 最小20px
      height: Math.max(20, height)
    })
  }

  /**
   * 设置图元状态（运行/停止/故障等）
   */
  function setWidgetState(widgetId: string, state: WidgetState): void {
    updateWidget(widgetId, { state })
  }

  // ==================== 5. 选择管理方法 ====================

  /**
   * 选中图元
   */
  function selectWidget(widgetId: string, multiple: boolean = false): void {
    if (multiple) {
      // 多选模式：切换选中状态
      const index = selectedWidgetIds.value.indexOf(widgetId)
      if (index === -1) {
        selectedWidgetIds.value.push(widgetId)
      } else {
        selectedWidgetIds.value.splice(index, 1)
      }
    } else {
      // 单选模式
      selectedWidgetIds.value = [widgetId]
    }
  }

  /**
   * 取消所有选择
   */
  function deselectAll(): void {
    selectedWidgetIds.value = []
  }

  /**
   * 全选
   */
  function selectAll(): void {
    if (currentScreen.value) {
      selectedWidgetIds.value = currentScreen.value.widgets.map((w) => w.id)
    }
  }

  /**
   * 判断图元是否被选中
   */
  function isSelected(widgetId: string): boolean {
    return selectedWidgetIds.value.includes(widgetId)
  }

  // ==================== 6. 编辑模式 ====================

  function toggleEditMode(): void {
    editMode.value = !editMode.value
    console.log(`[Store] 编辑模式: ${editMode.value ? "编辑" : "运行"}`)
  }

  function setEditMode(mode: boolean): void {
    editMode.value = mode
  }

  // ==================== 7. 序列化（保存/加载） ====================

  /**
   * 导出画面为 JSON
   */
  function exportScreen(screenId?: string): string {
    const id = screenId || currentScreenId.value
    const screen = screens.value.find((s) => s.id === id)

    if (!screen) return "{}"

    return JSON.stringify(screen, null, 2)
  }

  /**
   * 从 JSON 导入画面
   */
  function importScreen(json: string): boolean {
    try {
      const screen = JSON.parse(json) as ScadaScreen

      // 确保ID不重复
      screen.id = generateId()

      screens.value.push(screen)
      console.log(`[Store] 导入画面: ${screen.name}`)

      return true
    } catch (error) {
      console.error("[Store] 导入失败:", error)
      return false
    }
  }

  /**
   * 导出所有画面
   */
  function exportAll(): string {
    return JSON.stringify(screens.value, null, 2)
  }

  /**
   * 导入所有画面
   */
  function importAll(json: string): boolean {
    try {
      const data = JSON.parse(json)
      if (Array.isArray(data)) {
        screens.value = data
        if (data.length > 0) {
          currentScreenId.value = data[0].id
        }
        console.log(`[Store] 导入 ${data.length} 个画面`)
        return true
      }
      return false
    } catch (error) {
      console.error("[Store] 导入所有画面失败:", error)
      return false
    }
  }

  // ==================== 8. 工具方法 ====================

  /**
   * 生成唯一ID
   */
  function generateId(): string {
    return Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 9)
  }

  /**
   * 根据ID查找图元
   */
  function getWidgetById(widgetId: string): ScadaWidget | undefined {
    return currentScreen.value?.widgets.find((w) => w.id === widgetId)
  }

  /**
   * 初始化（创建默认画面）
   */
  function init(): void {
    if (screens.value.length === 0) {
      createScreen("主画面")
      console.log("[Store] 初始化完成，创建默认画面")
    }
  }

  // ==================== 9. 导出所有内容 ====================
  return {
    // 状态
    screens,
    currentScreenId,
    selectedWidgetIds,
    editMode,

    // 计算属性
    currentScreen,
    currentWidgets,
    selectedWidgets,
    screenList,

    // 画面方法
    createScreen,
    deleteScreen,
    switchScreen,

    // 图元方法
    addWidget,
    removeWidget,
    updateWidget,
    moveWidget,
    resizeWidget,
    setWidgetState,

    // 选择方法
    selectWidget,
    deselectAll,
    selectAll,
    isSelected,

    // 编辑模式
    toggleEditMode,
    setEditMode,

    // 序列化
    exportScreen,
    importScreen,
    exportAll,
    importAll,

    // 工具
    getWidgetById,
    init,
    generateId
  }
})
