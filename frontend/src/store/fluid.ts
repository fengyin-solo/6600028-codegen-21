import { defineStore } from 'pinia'
import { SPHEngine, DEFAULT_PARAMS, PRESETS, DYE_PRESETS, DEFAULT_DYE_PARAMS } from '../utils/sph-engine'
import type { SimParams, Preset, Particle, DyeParams, DyePreset, DyeColor, InteractionMode } from '../types'

export const useFluidStore = defineStore('fluid', {
  state: () => ({
    engine: null as SPHEngine | null,
    isRunning: false,
    particleCount: 800,
    currentPreset: PRESETS[0],
    params: { ...DEFAULT_PARAMS } as SimParams,
    fps: 0,
    frameCount: 0,
    _animId: null as number | null,
    _lastTime: 0,
    _fpsAccum: 0,
    _fpsFrames: 0,
    mode: 'impulse' as InteractionMode,
    dyeParams: { ...DEFAULT_DYE_PARAMS } as DyeParams,
    currentDye: DYE_PRESETS[0] as DyePreset,
    showVelocityColor: false,
    _isMouseDown: false,
  }),
  getters: {
    particleArray: (state) => state.engine?.particles ?? [],
    avgDensity: (state) => {
      if (!state.engine || state.engine.particles.length === 0) return 0
      const sum = state.engine.particles.reduce((s, p) => s + p.density, 0)
      return sum / state.engine.particles.length
    },
    maxVelocity: (state) => {
      if (!state.engine || state.engine.particles.length === 0) return 0
      return Math.max(...state.engine.particles.map(p => Math.sqrt(p.vx * p.vx + p.vy * p.vy)))
    },
    totalDyeAmount: (state) => {
      if (!state.engine || state.engine.particles.length === 0) return 0
      let sum = 0
      for (const p of state.engine.particles) {
        sum += (p.dyeR + p.dyeG + p.dyeB) / 3
      }
      return sum / state.engine.particles.length
    },
  },
  actions: {
    initSimulation(preset?: Preset) {
      if (preset) {
        this.currentPreset = preset
        this.params = { ...DEFAULT_PARAMS, ...preset.params }
        this.particleCount = preset.particleCount
      }
      const canvas = { width: 800, height: 500 }
      this.engine = new SPHEngine(this.particleCount, canvas.width, canvas.height, this.params, this.dyeParams)
      this.engine.initParticles(this.currentPreset.initialConfig, this.particleCount)
      this.frameCount = 0
      this.fps = 0
    },
    start() {
      if (this.isRunning || !this.engine) return
      this.isRunning = true
      this._lastTime = performance.now()
      this._fpsAccum = 0
      this._fpsFrames = 0
      const loop = (now: number) => {
        if (!this.isRunning || !this.engine) return
        const elapsed = now - this._lastTime
        this._lastTime = now
        this._fpsAccum += elapsed
        this._fpsFrames++
        if (this._fpsAccum >= 500) {
          this.fps = Math.round(this._fpsFrames / (this._fpsAccum / 1000))
          this._fpsAccum = 0
          this._fpsFrames = 0
        }
        const subSteps = 3
        for (let s = 0; s < subSteps; s++) {
          this.engine.step()
        }
        this.frameCount++
        this._animId = requestAnimationFrame(loop)
      }
      this._animId = requestAnimationFrame(loop)
    },
    stop() {
      this.isRunning = false
      if (this._animId !== null) {
        cancelAnimationFrame(this._animId)
        this._animId = null
      }
    },
    reset() {
      this.stop()
      this.initSimulation(this.currentPreset)
    },
    stepOnce() {
      if (!this.engine || this.isRunning) return
      const subSteps = 3
      for (let s = 0; s < subSteps; s++) {
        this.engine.step()
      }
      this.frameCount++
    },
    updateParam(key: keyof SimParams, value: number) {
      this.params[key] = value
      if (this.engine) {
        this.engine.params[key] = value
        if (key === 'smoothingRadius') {
          this.engine['cellSize'] = value
        }
      }
    },
    setMode(mode: InteractionMode) {
      this.mode = mode
    },
    setCurrentDye(preset: DyePreset) {
      this.currentDye = preset
    },
    updateDyeParam(key: keyof DyeParams, value: number) {
      this.dyeParams[key] = value
      if (this.engine) {
        this.engine.dyeParams[key] = value
      }
    },
    interactAt(x: number, y: number) {
      if (!this.engine) return
      if (this.mode === 'impulse') {
        this.engine.applyImpulse(x, y, 300)
      } else if (this.mode === 'dye') {
        this.engine.dropDye(x, y, this.currentDye.color)
      }
    },
    dropDyeAt(x: number, y: number, color: DyeColor) {
      this.engine?.dropDye(x, y, color)
    },
    clearDye() {
      this.engine?.clearDye()
    },
    setMouseDown(down: boolean) {
      this._isMouseDown = down
    },
    toggleVelocityColor() {
      this.showVelocityColor = !this.showVelocityColor
    },
  },
})
