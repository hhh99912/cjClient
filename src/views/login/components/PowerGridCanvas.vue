<script lang="ts" setup>
import { onMounted, onBeforeUnmount, ref } from "vue"

const canvasRef = ref<HTMLCanvasElement | null>(null)
let animationFrameId: number | null = null

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  color: string
  pulseSpeed: number
}

interface PulseLine {
  startX: number
  startY: number
  endX: number
  endY: number
  progress: number
  speed: number
  color: string
  width: number
}

interface NodePoint {
  x: number
  y: number
  radius: number
  type: "substation" | "plant" | "tower" | "gateway"
  pulse: number
}

const colors = ["#00f0ff", "#0088ff", "#00ff9d", "#ffd700", "#38bdf8"]

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  let width = (canvas.width = window.innerWidth)
  let height = (canvas.height = window.innerHeight)

  const handleResize = () => {
    if (!canvas) return
    width = canvas.width = window.innerWidth
    height = canvas.height = window.innerHeight
    initElements()
  }
  window.addEventListener("resize", handleResize)

  // Mouse interaction
  let mouse = { x: -1000, y: -1000, active: false }
  const handleMouseMove = (e: MouseEvent) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    mouse.active = true
  }
  const handleMouseLeave = () => {
    mouse.active = false
  }
  window.addEventListener("mousemove", handleMouseMove)
  window.addEventListener("mouseleave", handleMouseLeave)

  let nodes: NodePoint[] = []
  let particles: Particle[] = []
  let pulseLines: PulseLine[] = []

  const initElements = () => {
    // Pure geometric node distribution
    nodes = [
      { x: width * 0.12, y: height * 0.22, radius: 5, type: "substation", pulse: 0 },
      { x: width * 0.28, y: height * 0.15, radius: 6, type: "plant", pulse: 1.2 },
      { x: width * 0.08, y: height * 0.55, radius: 4.5, type: "substation", pulse: 2.1 },
      { x: width * 0.22, y: height * 0.70, radius: 5, type: "gateway", pulse: 0.8 },
      { x: width * 0.38, y: height * 0.42, radius: 4, type: "plant", pulse: 1.5 },
      { x: width * 0.65, y: height * 0.16, radius: 5, type: "substation", pulse: 2.8 },
      { x: width * 0.88, y: height * 0.28, radius: 4.5, type: "substation", pulse: 0.4 },
      { x: width * 0.82, y: height * 0.80, radius: 5, type: "gateway", pulse: 1.9 },
      { x: width * 0.50, y: height * 0.86, radius: 4, type: "plant", pulse: 2.5 }
    ]

    particles = []
    const particleCount = Math.min(Math.floor((width * height) / 16000), 80)
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.7 + 0.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulseSpeed: Math.random() * 0.03 + 0.01
      })
    }

    pulseLines = []
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dist = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y)
        if (dist < width * 0.35) {
          pulseLines.push({
            startX: nodes[i].x,
            startY: nodes[i].y,
            endX: nodes[j].x,
            endY: nodes[j].y,
            progress: Math.random(),
            speed: 0.003 + Math.random() * 0.004,
            color: colors[Math.floor(Math.random() * colors.length)],
            width: Math.random() * 1.5 + 0.8
          })
        }
      }
    }
  }

  initElements()

  let radarAngle = 0
  let time = 0

  const render = () => {
    time += 0.02
    radarAngle += 0.008

    ctx.clearRect(0, 0, width, height)

    // 1. Cyber Matrix Grid
    const gridSize = 48
    ctx.strokeStyle = "rgba(0, 160, 255, 0.04)"
    ctx.lineWidth = 1

    ctx.beginPath()
    for (let x = 0; x < width; x += gridSize) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
    }
    ctx.stroke()

    // 2. Intersection Crosses & Dots
    ctx.fillStyle = "rgba(0, 240, 255, 0.08)"
    for (let x = 0; x < width; x += gridSize * 2) {
      for (let y = 0; y < height; y += gridSize * 2) {
        ctx.fillRect(x - 1, y - 1, 2, 2)
      }
    }

    // 3. Substation Radar Sweep Rings
    const radarX = width * 0.25
    const radarY = height * 0.45
    ctx.save()
    ctx.translate(radarX, radarY)

    const gradient = ctx.createRadialGradient(0, 0, 10, 0, 0, 280)
    gradient.addColorStop(0, "rgba(0, 240, 255, 0.07)")
    gradient.addColorStop(0.5, "rgba(0, 136, 255, 0.02)")
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)")

    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(0, 0, 280, 0, Math.PI * 2)
    ctx.fill()

    ;[80, 160, 240, 300].forEach((r, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? "rgba(0, 240, 255, 0.06)" : "rgba(0, 136, 255, 0.03)"
      ctx.lineWidth = 1
      ctx.setLineDash(idx % 2 === 0 ? [4, 6] : [])
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()
    })
    ctx.setLineDash([])

    // Rotating sweep line
    ctx.rotate(radarAngle)
    ctx.strokeStyle = "rgba(0, 240, 255, 0.22)"
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(280, 0)
    ctx.stroke()
    ctx.restore()

    // 4. Power Transmission Grid Lines & Pulses
    ctx.lineWidth = 1
    pulseLines.forEach((line) => {
      ctx.strokeStyle = "rgba(0, 150, 255, 0.12)"
      ctx.beginPath()
      ctx.moveTo(line.startX, line.startY)
      ctx.lineTo(line.endX, line.endY)
      ctx.stroke()

      // Moving Pulse
      line.progress += line.speed
      if (line.progress > 1) line.progress = 0

      const curX = line.startX + (line.endX - line.startX) * line.progress
      const curY = line.startY + (line.endY - line.startY) * line.progress

      ctx.save()
      ctx.shadowColor = line.color
      ctx.shadowBlur = 10
      ctx.fillStyle = line.color
      ctx.beginPath()
      ctx.arc(curX, curY, line.width + 1.2, 0, Math.PI * 2)
      ctx.fill()

      const trailLength = 0.08
      const trailStartX = line.startX + (line.endX - line.startX) * Math.max(0, line.progress - trailLength)
      const trailStartY = line.startY + (line.endY - line.startY) * Math.max(0, line.progress - trailLength)

      const trailGrad = ctx.createLinearGradient(trailStartX, trailStartY, curX, curY)
      trailGrad.addColorStop(0, "rgba(0,0,0,0)")
      trailGrad.addColorStop(1, line.color)
      ctx.strokeStyle = trailGrad
      ctx.lineWidth = line.width
      ctx.beginPath()
      ctx.moveTo(trailStartX, trailStartY)
      ctx.lineTo(curX, curY)
      ctx.stroke()
      ctx.restore()
    })

    // 5. Grid Node Points (Pure Graphics - No text/data overlays)
    nodes.forEach((node) => {
      node.pulse += 0.03
      const pulseSize = node.radius + Math.sin(node.pulse) * 3
      const ringAlpha = Math.max(0, 0.4 - Math.sin(node.pulse) * 0.2)

      ctx.save()
      ctx.strokeStyle = node.type === "plant" ? `rgba(255, 215, 0, ${ringAlpha})` : `rgba(0, 240, 255, ${ringAlpha})`
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(node.x, node.y, pulseSize + 8, 0, Math.PI * 2)
      ctx.stroke()

      // Outer diamond ring
      ctx.strokeStyle = "rgba(0, 240, 255, 0.25)"
      ctx.beginPath()
      ctx.rect(node.x - node.radius - 3, node.y - node.radius - 3, (node.radius + 3) * 2, (node.radius + 3) * 2)
      ctx.stroke()

      // Core point
      ctx.shadowColor = node.type === "plant" ? "#ffd700" : "#00f0ff"
      ctx.shadowBlur = 10
      ctx.fillStyle = node.type === "plant" ? "#ffd700" : "#00f0ff"
      ctx.beginPath()
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2)
      ctx.fill()

      // Center bright pin
      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.arc(node.x, node.y, node.radius * 0.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    })

    // 6. Floating Particles
    particles.forEach((p) => {
      p.x += p.vx
      p.y += p.vy

      if (p.x < 0) p.x = width
      if (p.x > width) p.x = 0
      if (p.y < 0) p.y = height
      if (p.y > height) p.y = 0

      p.alpha += Math.sin(time * 2) * p.pulseSpeed * 0.1
      p.alpha = Math.max(0.1, Math.min(0.9, p.alpha))

      ctx.save()
      ctx.shadowColor = p.color
      ctx.shadowBlur = 6
      ctx.fillStyle = p.color
      ctx.globalAlpha = p.alpha
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // Mouse connection
      if (mouse.active) {
        const mouseDist = Math.hypot(mouse.x - p.x, mouse.y - p.y)
        if (mouseDist < 140) {
          ctx.save()
          ctx.strokeStyle = `rgba(0, 240, 255, ${0.35 * (1 - mouseDist / 140)})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(mouse.x, mouse.y)
          ctx.stroke()
          ctx.restore()
        }
      }
    })

    // Mouse Energy Cursor Ring
    if (mouse.active) {
      ctx.save()
      ctx.strokeStyle = "rgba(0, 240, 255, 0.4)"
      ctx.lineWidth = 1.5
      ctx.setLineDash([3, 4])
      ctx.beginPath()
      ctx.arc(mouse.x, mouse.y, 22, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = "rgba(0, 255, 157, 0.8)"
      ctx.beginPath()
      ctx.arc(mouse.x, mouse.y, 2.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    animationFrameId = requestAnimationFrame(render)
  }

  render()

  onBeforeUnmount(() => {
    window.removeEventListener("resize", handleResize)
    window.removeEventListener("mousemove", handleMouseMove)
    window.removeEventListener("mouseleave", handleMouseLeave)
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId)
    }
  })
})
</script>

<template>
  <canvas ref="canvasRef" class="power-grid-canvas" />
</template>

<style scoped>
.power-grid-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: auto;
  z-index: 1;
}
</style>
