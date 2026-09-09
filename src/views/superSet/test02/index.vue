<template>
  <div class="drag-editor">
    <!-- 拖拽模板区 -->
    <div class="template-bar">
      <div class="template-item circle" draggable="true" @dragstart="onDragStart($event, 'circle')">
        <span>圆形</span>
      </div>
      <div class="template-item rect" draggable="true" @dragstart="onDragStart($event, 'rect')">
        <span>矩形</span>
      </div>
    </div>

    <!-- 画布区 -->
    <div ref="canvasRef" class="canvas-area" @dragover.prevent @drop="onDrop"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue"
import {
  Platform,
  App,
  Group,
  Leafer,
  Frame,
  Rect,
  Ellipse,
  Line,
  Polygon,
  Star,
  Path,
  Pen,
  Text,
  PointerEvent,
  DragEvent
} from "leafer-ui"
import "@leafer-in/editor"
import "@leafer-in/viewport" // 导入视口插件
import "@leafer-in/animate" // 导入动画插件
import { Arrow } from "@leafer-in/arrow" // 箭头
import "@leafer-in/state" // 导入交互状态插件
// 注意版本都是2.1.4
const canvasRef = ref(null)
let app
onMounted(() => {
  app = new App({
    view: canvasRef.value,
    fill: "#333",
    editor: {}
  })

  // 添加提示文字
  app.tree.add({ 
    tag: "Text",
    x: 100,
    y: 100,
    text: "拖拽上方图形到这里",
    fill: "#999",
    fontSize: 16
  })
})

// 拖拽开始：保存类型数据
function onDragStart(e, type) {
  e.dataTransfer.setData("type", type)
}

// 拖拽释放：创建图形
function onDrop(e) {
  const type = e.dataTransfer.getData("type")
  const point = app.getPagePointByClient(e)

  if (type === "rect") {
    app.tree.add(Rect.one({ fill: "#32cd79", editable: true, width: 100, height: 80 }, point.x, point.y))
  } else if (type === "circle") {
    app.tree.add(Ellipse.one({ fill: "#32cd79", editable: true, width: 80, height: 80 }, point.x, point.y))
  }
}
// const leafer = new Leafer({ view: canvasRef.value, type: "design", fill: "#333" })

// leafer.add({ tag: "Text", x: 100, y: 100, text: "按下鼠标拖动开始画线，抬起结束", fill: "#999", fontSize: 16 })

// const pen = new Pen()
// leafer.add(pen)

// // 按下鼠标拖动开始画线，抬起结束，当缩放平移视图后，仍然可以准确绘制新的线条
// leafer.on(DragEvent.START, (e: DragEvent) => {
//   const point = e.getPagePoint() // 转换事件为 page 坐标 = pen.getPagePoint(e)
//   pen.setStyle({ stroke: "#32cd79", strokeWidth: 10, strokeCap: "round", strokeJoin: "round" })
//   pen.moveTo(point.x, point.y)
// })

// leafer.on(DragEvent.DRAG, (e: DragEvent) => {
//   const point = e.getPagePoint() // 转换事件为 page 坐标 = pen.getPagePoint(e)
//   pen.lineTo(point.x, point.y)
// })

//   // 平铺的透明方格
//   const svg = Platform.toURL(
//     `<svg width="10" height="10" xmlns="http://www.w3.org/2000/svg">
// <rect x="0" y="0" width="5" height="5" fill="#FFF"/><rect x="5" y="0" width="5" height="5" fill="#CCC"/>
// <rect x="0" y="5" width="5" height="5" fill="#CCC"/><rect x="5" y="5" width="5" height="5" fill="#FFF"/>
// </svg>`,
//     "svg"
//   )

//   app.tree.add(
//     Frame.one(
//       {
//         // 背景为透明方格的画板
//         fill: {
//           type: "image",
//           url: svg,
//           mode: "repeat",
//           scaleFixed: "zoom-in" // true // 固定平铺图比例，不随画布缩放
//         },
//         shadow: {
//           x: 0,
//           y: 3,
//           blur: 15,
//           color: "#0009",
//           scaleFixed: "zoom-in" // 固定阴影比例，不随画布放大
//         },
//         children: [
//           Rect.one({ editable: true, fill: "#FEB027", cornerRadius: [20, 0, 0, 20] }, 100, 100),
//           Rect.one({ editable: true, fill: "#FFE04B", cornerRadius: [0, 20, 20, 0] }, 300, 100)
//         ]
//       },
//       100,
//       100,
//       500,
//       600
//     )
//   )
// app.tree.add(Rect.one({ editable: true, fill: "#FEB027", cornerRadius: [20, 0, 0, 20] }, 100, 100))
// app.tree.add(Rect.one({ editable: true, fill: "#FFE04B", cornerRadius: [0, 20, 20, 0] }, 300, 100))
// })
// onMounted(() => {
//   const leafer = new Leafer({
//     view: canvasRef.value,
//     width: 2 * 800,
//     height: 900,
//     fill: "#f5f5f5"
//   })

//   const rect = new Rect({
//     x: 100,
//     y: 100,
//     width: 100,
//     height: 100,
//     fill: "#32cd79",
//     draggable: true,
//     cornerRadius: [100, 1000, 100, 1000]
//   })

//   leafer.add(rect)

//   function onEnter(e: PointerEvent) {
//     ;(e.current as Rect).fill = "#42dd89"
//   }

//   function onLeave(e: PointerEvent) {
//     ;(e.current as Rect).fill = "#32cd79"
//   }

//   rect.on(PointerEvent.ENTER, onEnter)
//   rect.on(PointerEvent.LEAVE, onLeave)

//   const ellipse = new Ellipse({
//     x: 200,
//     y: 100,
//     width: 100,
//     height: 100,
//     startAngle: -60,
//     endAngle: 180,
//     innerRadius: 0.5,
//     fill: "#32cd79",
//     draggable: true
//   })

//   leafer.add(ellipse)

//   // Line 就是画线条，用 points 画折线，用 path 画曲线/弯线，用 dashPattern 变虚线。
//   const line = new Line({
//     x: 300,
//     y: 100,
//     width: 100,
//     strokeWidth: 8,
//     stroke: "#32cd79",
//     draggable: true,
//     dashPattern: [10, 5], // [实线长度, 空白长度] 单位px
//     // points: [0, 0, 100, 50, 200, 0, 300, 100],
//     path: "M 0 50 C 50 0, 150 100, 200 50"
//   })

//   leafer.add(line)

//   const path = new Path({
//     x: 100,
//     y: 300,
//     scale: 0.1,
//     path: "M945.344 586.304c-13.056-93.44-132.48-98.048-132.48-98.048 0-29.888-39.808-47.424-39.808-47.424L201.664 440.832c-36.736 0-42.112 51.264-42.112 51.264 7.68 288 181.44 382.976 181.44 382.976l299.456 0c42.88-31.36 101.888-122.56 101.888-122.56 9.216 3.072 72.768-0.832 97.984-6.144C865.6 740.992 958.336 679.68 945.344 586.304zM365.568 825.28c-145.472-105.664-130.944-328.576-130.944-328.576l80.448 0c-44.416 126.4 43.648 285.696 55.872 307.904C383.232 826.816 365.568 825.28 365.568 825.28zM833.472 694.272c-37.568 22.272-65.152 7.68-65.152 7.68 39.04-54.4 42.112-159.296 42.112-159.296 6.848 2.304 12.288-26.048 61.312 23.744C920.768 616.128 871.04 672.064 833.472 694.272z M351.68 129.856c0 0-119.424 72.832-44.416 140.928 75.008 68.16 68.16 93.44 24.512 153.216 0 0 81.92-41.344 71.168-104.192s-89.6-94.208-72.768-137.792C347.136 138.304 351.68 129.856 351.68 129.856z M615.232 91.648c0 0-119.488 72.832-44.352 140.928 74.944 68.16 68.032 93.44 24.448 153.216 0 0 81.984-41.344 71.232-104.192-10.688-62.784-89.6-94.208-72.832-137.792C610.624 100.032 615.232 91.648 615.232 91.648z M491.136 64c0 0-74.304 6.144-88.128 78.144C389.248 214.144 435.968 240.96 471.936 276.992 507.904 312.96 492.608 380.352 452.032 427.904c0 0 72.768-25.344 89.6-94.976 16.832-69.76-17.344-94.272-52.8-134.784C453.312 157.504 456.64 83.968 491.136 64z",
//     fill: "#32cd79",
//     draggable: true
//   })

//   leafer.add(path)

//   const pen = new Pen()

//   pen.setStyle({ fill: "#FF4B4B", windingRule: "evenodd" })
//   pen.roundRect(0, 0, 100, 100, 30).arc(50, 50, 25)

//   pen.setStyle({ x: 50, y: 50, fill: "#FEB027" })
//   pen.arc(0, 0, 20)

//   leafer.add(pen)

//   const text = new Text({
//     x: 200,
//     y: 300,
//     fill: "#32cd79",
//     text: "Welcome to LeaferJS"
//   })

//   leafer.add(text)

//   const page1 = new Frame({
//     x: 100,
//     y: 500,
//     width: 150,
//     height: 100,
//     fill: "#FEB027",
//     animation: {
//       // 入场动画
//       keyframes: [
//         { opacity: 0, offsetX: -150 },
//         { opacity: 1, offsetX: 0 }
//       ],
//       duration: 0.8
//     },
//     animationOut: {
//       // 出场动画
//       style: { opacity: 0, offsetX: 150 },
//       duration: 0.8
//     }
//   })

//   const page2 = page1.clone({ fill: "#32cd79" }) // 克隆 page 并重新设置fill

//   const group = new Group({ children: [page1] })

//   leafer.add(group)

//   // 切换页面, 自动执行入场、出场动画
//   setInterval(() => {
//     if (page1.parent) {
//       group.add(page2)
//       page1.remove()
//     } else {
//       group.add(page1)
//       page2.remove()
//     }
//   }, 2000)

//   const rect2 = new Rect({
//     x: 100,
//     y: 600,
//     height: 80,
//     width: 80,
//     cornerRadius: 50,
//     fill: "#32cd79",
//     animation: {
//       style: { x: 500, cornerRadius: 0, fill: "#ffcd00" }, // style keyframe
//       duration: 1,
//       swing: true // 摇摆循环播放
//     }
//   })

//   leafer.add(rect2)

//   const rect3 = new Rect({
//     x: 100,
//     y: 700,
//     height: 80,
//     width: 80,
//     cornerRadius: 50,
//     fill: "#32cd79",
//     around: "center",
//     animation: {
//       keyframes: [
//         { style: { x: 150, scaleX: 2, fill: "#ffcd00" }, duration: 0.5 }, // animate keyframe
//         { style: { x: 100, scaleX: 1, fill: "#ffcd00" }, duration: 0.2 },
//         { style: { x: 550, cornerRadius: 0, fill: "#ffcd00" }, delay: 0.1, easing: "bounce-out" },
//         { x: 100, rotation: -720, cornerRadius: 50 } // style keyframe
//       ],
//       duration: 3, // 自动分配剩余的时长给未设置 duration 的关键帧： (3 - 0.5 - 0.2 - 0.1) / 2
//       loop: true,
//       join: true //  加入动画前的元素状态作为 from 关键帧
//     }
//   })

//   leafer.add(rect3)

//   const arrow = new Arrow({
//     x: 600,
//     y: 300,
//     stroke: "#32cd79",
//     strokeWidth: 5,
//     dashPattern: [10, 10], // 绘制虚线
//     dashOffset: 0,
//     animation: {
//       // 虚线动画
//       style: { dashOffset: -20 },
//       easing: "linear",
//       duration: 0.5,
//       loop: true
//     },
//     draggable: true
//   })

//   leafer.add(arrow)

//   const rect4 = new Rect({
//     x: 500,
//     y: 500,
//     width: 100,
//     height: 100,
//     fill: "#32cd79",
//     cornerRadius: 30,
//     origin: "center",
//     states: {
//       // 自定义状态列表
//       color: { fill: "#FEB027" },
//       rotate: { animation: { keyframes: [{ rotation: 45 }, { rotation: 135, scale: 1.2 }], duration: 1, swing: true } }
//     },
//     state: "color", // 设置状态
//     transition: 1
//   })

//   leafer.add(rect4)

//   rect4.on("click", () => {
//     // 点击切换状态
//     rect4.state = rect4.state === "color" ? "rotate" : "color"
//   })
// })
</script>

<style scoped>
.canvas {
  width: 1600px;
  height: 600px;
  border: 1px solid #ddd;
  border-radius: 8px;
  margin: 20px auto;
}
</style>

<style scoped>
.drag-editor {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.template-bar {
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  background: #1e293b;
  border-bottom: 1px solid #334155;
}

.template-item {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  font-size: 12px;
  color: white;
  user-select: none;
  transition: transform 0.15s;
}

.template-item:active {
  cursor: grabbing;
  transform: scale(0.95);
}

.circle {
  background: #32cd79;
  border-radius: 50%;
}

.rect {
  background: #32cd79;
  border-radius: 8px;
}

.canvas-area {
  flex: 1;
  min-height: 0;
}
</style>
