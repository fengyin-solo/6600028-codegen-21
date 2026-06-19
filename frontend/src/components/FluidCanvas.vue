<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useFluidStore } from '../store/fluid'

const store = useFluidStore()
const canvas = ref<HTMLCanvasElement | null>(null)

const W = 800
const H = 500
let lastMouseX = -1
let lastMouseY = -1

function velocityToHSL(speed: number): { h: number; s: number; l: number } {
  const maxSpeed = 200
  const t = Math.min(speed / maxSpeed, 1)
  return {
    h: (1 - t) * 240,
    s: 80,
    l: 40 + t * 20,
  }
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  s /= 100
  l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return { r: f(0), g: f(8), b: f(4) }
}

function rgbToCss(r: number, g: number, b: number): string {
  const ri = Math.round(r * 255)
  const gi = Math.round(g * 255)
  const bi = Math.round(b * 255)
  return `rgb(${ri}, ${gi}, ${bi})`
}

function getParticleColor(p: { vx: number; vy: number; dyeR: number; dyeG: number; dyeB: number }): string {
  const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
  const dyeTotal = p.dyeR + p.dyeG + p.dyeB
  const dyeMix = Math.min(dyeTotal / 1.5, 1)

  if (dyeMix < 0.01) {
    const { h, s, l } = velocityToHSL(speed)
    return `hsl(${h}, ${s}%, ${l}%)`
  }

  let baseR: number, baseG: number, baseB: number
  if (store.showVelocityColor) {
    const { h, s, l } = velocityToHSL(speed)
    const rgb = hslToRgb(h, s, l)
    baseR = rgb.r
    baseG = rgb.g
    baseB = rgb.b
  } else {
    baseR = 0.3
    baseG = 0.6
    baseB = 0.95
  }

  const dyeScale = dyeTotal > 0 ? 1 / Math.max(dyeTotal, 0.01) : 1
  const normR = Math.min(p.dyeR * dyeScale, 1)
  const normG = Math.min(p.dyeG * dyeScale, 1)
  const normB = Math.min(p.dyeB * dyeScale, 1)

  const r = baseR * (1 - dyeMix) + normR * dyeMix
  const g = baseG * (1 - dyeMix) + normG * dyeMix
  const b = baseB * (1 - dyeMix) + normB * dyeMix

  return rgbToCss(r, g, b)
}

function draw() {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = '#0c1222'
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, W - 4, H - 4)

  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 0.3
  for (let x = 0; x < W; x += 50) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y < H; y += 50) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }

  if (!store.engine) return

  const gridSize = 20
  const gw = Math.ceil(W / gridSize)
  const gh = Math.ceil(H / gridSize)
  const densityGrid = new Float32Array(gw * gh)
  const dyeGridR = new Float32Array(gw * gh)
  const dyeGridG = new Float32Array(gw * gh)
  const dyeGridB = new Float32Array(gw * gh)
  for (const p of store.engine.particles) {
    const gx = Math.floor(p.x / gridSize)
    const gy = Math.floor(p.y / gridSize)
    if (gx >= 0 && gx < gw && gy >= 0 && gy < gh) {
      const idx = gy * gw + gx
      densityGrid[idx] += p.density
      dyeGridR[idx] += p.dyeR
      dyeGridG[idx] += p.dyeG
      dyeGridB[idx] += p.dyeB
    }
  }
  const maxDens = Math.max(...densityGrid, 1)
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const idx = gy * gw + gx
      const d = densityGrid[idx]
      if (d > 0) {
        const alpha = Math.min(d / maxDens * 0.2, 0.2)
        const dr = dyeGridR[idx]
        const dg = dyeGridG[idx]
        const db = dyeGridB[idx]
        const dyeSum = dr + dg + db
        if (dyeSum > 0.01) {
          const s = 1 / Math.max(dyeSum, 0.01)
          const nr = Math.min(dr * s, 1)
          const ng = Math.min(dg * s, 1)
          const nb = Math.min(db * s, 1)
          const mix = Math.min(dyeSum / 2, 1)
          const br = 0.23 * (1 - mix) + nr * mix
          const bg = 0.51 * (1 - mix) + ng * mix
          const bb = 0.96 * (1 - mix) + nb * mix
          ctx.fillStyle = `rgba(${Math.round(br * 255)}, ${Math.round(bg * 255)}, ${Math.round(bb * 255)}, ${alpha})`
        } else {
          ctx.fillStyle = `rgba(59, 130, 246, ${alpha})`
        }
        ctx.fillRect(gx * gridSize, gy * gridSize, gridSize, gridSize)
      }
    }
  }

  const particles = store.engine.particles
  for (const p of particles) {
    const color = getParticleColor(p)
    const radius = 4
    ctx.beginPath()
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }

  if (store.mode === 'dye' && lastMouseX >= 0 && lastMouseY >= 0) {
    ctx.strokeStyle = store.currentDye.hex + 'aa'
    ctx.lineWidth = 2
    ctx.setLineDash([5, 4])
    ctx.beginPath()
    ctx.arc(lastMouseX, lastMouseY, store.dyeParams.dropRadius, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = store.currentDye.hex + '33'
    ctx.beginPath()
    ctx.arc(lastMouseX, lastMouseY, store.dyeParams.dropRadius * 0.4, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(8, 5, store.mode === 'dye' ? 160 : 140, 22)
  ctx.fillStyle = store.mode === 'dye' ? '#ec4899' : '#60a5fa'
  ctx.font = 'bold 12px monospace'
  const modeLabel = store.mode === 'dye' ? `模式: 染色 [${store.currentDye.label}]` : '模式: 冲量'
  ctx.fillText(modeLabel, 14, 20)

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(W - 80, 5, 75, 22)
  ctx.fillStyle = '#22c55e'
  ctx.font = 'bold 12px monospace'
  ctx.fillText(`FPS: ${store.fps}`, W - 74, 20)

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(W - 120, 30, 115, 22)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '11px monospace'
  ctx.fillText(`Frame: ${store.frameCount}`, W - 114, 44)
}

let raf: number | null = null
function animate() {
  draw()
  raf = requestAnimationFrame(animate)
}

function toCanvasCoords(e: MouseEvent): { x: number; y: number } | null {
  if (!canvas.value) return null
  const rect = canvas.value.getBoundingClientRect()
  const scaleX = W / rect.width
  const scaleY = H / rect.height
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  }
}

function onMouseDown(e: MouseEvent) {
  if (!store.engine) return
  const coords = toCanvasCoords(e)
  if (!coords) return
  store.setMouseDown(true)
  store.interactAt(coords.x, coords.y)
}

function onMouseMove(e: MouseEvent) {
  const coords = toCanvasCoords(e)
  if (!coords) {
    lastMouseX = -1
    lastMouseY = -1
    return
  }
  lastMouseX = coords.x
  lastMouseY = coords.y
  if (store._isMouseDown && store.engine && store.mode === 'dye') {
    store.interactAt(coords.x, coords.y)
  }
}

function onMouseLeave() {
  lastMouseX = -1
  lastMouseY = -1
  store.setMouseDown(false)
}

function onMouseUp() {
  store.setMouseDown(false)
}

onMounted(() => {
  animate()
})

onUnmounted(() => {
  if (raf) cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="relative">
    <canvas
      ref="canvas"
      :width="W"
      :height="H"
      class="rounded-lg border border-gray-700 cursor-crosshair w-full max-w-[800px] select-none"
      @mousedown="onMouseDown"
      @mousemove="onMouseMove"
      @mouseup="onMouseUp"
      @mouseleave="onMouseLeave"
    />
  </div>
</template>
