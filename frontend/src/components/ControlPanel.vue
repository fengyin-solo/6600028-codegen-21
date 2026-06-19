<script setup lang="ts">
import { useFluidStore } from '../store/fluid'
import { PRESETS, DYE_PRESETS } from '../utils/sph-engine'
import type { Preset, DyePreset, InteractionMode } from '../types'

const store = useFluidStore()

function selectPreset(preset: Preset) {
  store.initSimulation(preset)
}

function toggleRun() {
  if (store.isRunning) {
    store.stop()
  } else {
    store.start()
  }
}

function reset() {
  store.reset()
}

function stepOnce() {
  store.stepOnce()
}

function setMode(mode: InteractionMode) {
  store.setMode(mode)
}

function selectDye(preset: DyePreset) {
  store.setCurrentDye(preset)
  if (store.mode !== 'dye') store.setMode('dye')
}

function onGravity(e: Event) {
  store.updateParam('gravity', parseFloat((e.target as HTMLInputElement).value))
}
function onViscosity(e: Event) {
  store.updateParam('viscosity', parseFloat((e.target as HTMLInputElement).value))
}
function onSmoothingRadius(e: Event) {
  store.updateParam('smoothingRadius', parseFloat((e.target as HTMLInputElement).value))
}
function onParticleCount(e: Event) {
  store.particleCount = parseInt((e.target as HTMLInputElement).value)
}
function onDt(e: Event) {
  store.updateParam('dt', parseFloat((e.target as HTMLInputElement).value))
}
function onDiffusion(e: Event) {
  store.updateDyeParam('diffusionRate', parseFloat((e.target as HTMLInputElement).value))
}
function onDecay(e: Event) {
  store.updateDyeParam('decayRate', parseFloat((e.target as HTMLInputElement).value))
}
function onDropRadius(e: Event) {
  store.updateDyeParam('dropRadius', parseFloat((e.target as HTMLInputElement).value))
}
function onDropAmount(e: Event) {
  store.updateDyeParam('dropAmount', parseFloat((e.target as HTMLInputElement).value))
}
</script>

<template>
  <div class="w-72 bg-gray-800 rounded-lg border border-gray-700 p-4 flex flex-col gap-4 overflow-auto h-full">
    <!-- Interaction Mode -->
    <div>
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">交互模式</h3>
      <div class="grid grid-cols-2 gap-2">
        <button
          @click="setMode('impulse')"
          class="text-xs px-2 py-2 rounded font-medium transition"
          :class="store.mode === 'impulse'
            ? 'bg-blue-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          💨 冲量
        </button>
        <button
          @click="setMode('dye')"
          class="text-xs px-2 py-2 rounded font-medium transition"
          :class="store.mode === 'dye'
            ? 'bg-pink-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          🎨 染色
        </button>
      </div>
    </div>

    <!-- Dye Experiment Panel -->
    <div :class="['space-y-3 pb-3 border-b border-gray-700', store.mode !== 'dye' ? 'opacity-60' : '']">
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">
        <span class="mr-1">🧪</span>流体染色实验
      </h3>

      <!-- Color presets -->
      <div>
        <label class="text-xs text-gray-400 mb-1.5 block">染料颜色</label>
        <div class="grid grid-cols-3 gap-1.5">
          <button
            v-for="dye in DYE_PRESETS"
            :key="dye.name"
            @click="selectDye(dye)"
            class="flex items-center gap-1.5 px-1.5 py-1.5 rounded transition text-xs"
            :class="store.currentDye.name === dye.name
              ? 'bg-gray-600 ring-2 ring-offset-1 ring-offset-gray-800'
              : 'bg-gray-700 hover:bg-gray-600'"
            :style="{ '--tw-ring-color': dye.hex } as any"
          >
            <span
              class="w-4 h-4 rounded-full border border-gray-500 flex-shrink-0"
              :style="{ backgroundColor: dye.hex }"
            />
            <span class="text-gray-200 truncate">{{ dye.label }}</span>
          </button>
        </div>
      </div>

      <!-- Dye params -->
      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>投放半径</span>
          <span class="text-gray-300 font-mono">{{ store.dyeParams.dropRadius.toFixed(0) }}px</span>
        </label>
        <input
          type="range" min="20" max="150" step="5"
          :value="store.dyeParams.dropRadius"
          @input="onDropRadius"
          class="w-full accent-pink-500 h-1.5"
        />
      </div>
      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>投放浓度</span>
          <span class="text-gray-300 font-mono">{{ store.dyeParams.dropAmount.toFixed(2) }}</span>
        </label>
        <input
          type="range" min="0.1" max="2.0" step="0.05"
          :value="store.dyeParams.dropAmount"
          @input="onDropAmount"
          class="w-full accent-pink-500 h-1.5"
        />
      </div>
      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>扩散强度</span>
          <span class="text-gray-300 font-mono">{{ store.dyeParams.diffusionRate.toFixed(3) }}</span>
        </label>
        <input
          type="range" min="0" max="0.8" step="0.01"
          :value="store.dyeParams.diffusionRate"
          @input="onDiffusion"
          class="w-full accent-pink-500 h-1.5"
        />
      </div>
      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>衰减速率</span>
          <span class="text-gray-300 font-mono">{{ (store.dyeParams.decayRate * 1000).toFixed(2) }}e-3</span>
        </label>
        <input
          type="range" min="0" max="0.01" step="0.0002"
          :value="store.dyeParams.decayRate"
          @input="onDecay"
          class="w-full accent-pink-500 h-1.5"
        />
      </div>

      <!-- Dye controls -->
      <div class="flex gap-2 pt-1">
        <button
          @click="store.clearDye()"
          class="flex-1 bg-gray-700 hover:bg-gray-600 text-gray-200 py-1.5 rounded text-xs transition"
        >
          🧽 清除染料
        </button>
        <button
          @click="store.toggleVelocityColor()"
          class="flex-1 py-1.5 rounded text-xs transition"
          :class="store.showVelocityColor
            ? 'bg-amber-600 hover:bg-amber-700 text-white'
            : 'bg-gray-700 hover:bg-gray-600 text-gray-200'"
        >
          {{ store.showVelocityColor ? '✓ 速度着色' : '○ 速度着色' }}
        </button>
      </div>

      <!-- Tip -->
      <div class="bg-gray-900 rounded px-2.5 py-2 text-[11px] text-gray-400 leading-relaxed">
        <p class="mb-1">🖱️ <span class="text-gray-300">点击</span>投放染料</p>
        <p class="mb-1">✏️ <span class="text-gray-300">拖拽</span>绘制染色路径</p>
        <p>🔀 投放不同颜色观察<span class="text-pink-400">混合扩散</span></p>
      </div>
    </div>

    <!-- Presets -->
    <div>
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">预设场景</h3>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="preset in PRESETS"
          :key="preset.name"
          @click="selectPreset(preset)"
          class="text-xs px-2 py-2 rounded transition text-left"
          :class="store.currentPreset.name === preset.name
            ? 'bg-blue-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          {{ preset.label }}
        </button>
      </div>
      <p class="text-xs text-gray-500 mt-1">{{ store.currentPreset.description }}</p>
    </div>

    <!-- Controls -->
    <div class="flex gap-2">
      <button
        @click="toggleRun"
        class="flex-1 py-2 rounded text-sm font-medium transition"
        :class="store.isRunning
          ? 'bg-red-600 hover:bg-red-700 text-white'
          : 'bg-green-600 hover:bg-green-700 text-white'"
      >
        {{ store.isRunning ? '暂停' : '开始' }}
      </button>
      <button
        @click="reset"
        class="flex-1 bg-gray-700 hover:bg-gray-600 text-gray-200 py-2 rounded text-sm transition"
      >
        重置
      </button>
      <button
        @click="stepOnce"
        :disabled="store.isRunning"
        class="flex-1 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 text-gray-200 py-2 rounded text-sm transition"
      >
        单步
      </button>
    </div>

    <!-- Parameters -->
    <div class="space-y-3">
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">模拟参数</h3>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>重力</span>
          <span class="text-gray-300">{{ store.params.gravity.toFixed(1) }}</span>
        </label>
        <input
          type="range" min="0" max="20" step="0.1"
          :value="store.params.gravity"
          @input="onGravity"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>粘性</span>
          <span class="text-gray-300">{{ store.params.viscosity.toFixed(1) }}</span>
        </label>
        <input
          type="range" min="0" max="5" step="0.1"
          :value="store.params.viscosity"
          @input="onViscosity"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>光滑半径</span>
          <span class="text-gray-300">{{ store.params.smoothingRadius.toFixed(0) }}</span>
        </label>
        <input
          type="range" min="10" max="50" step="1"
          :value="store.params.smoothingRadius"
          @input="onSmoothingRadius"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>粒子数量</span>
          <span class="text-gray-300">{{ store.particleCount }}</span>
        </label>
        <input
          type="range" min="200" max="2000" step="50"
          :value="store.particleCount"
          @input="onParticleCount"
          class="w-full accent-blue-500 h-1.5"
        />
        <p class="text-xs text-gray-600 mt-0.5">重置后生效</p>
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>时间步长</span>
          <span class="text-gray-300">{{ store.params.dt.toFixed(4) }}</span>
        </label>
        <input
          type="range" min="0.001" max="0.02" step="0.001"
          :value="store.params.dt"
          @input="onDt"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>
    </div>

    <!-- Stats -->
    <div class="mt-auto pt-3 border-t border-gray-700">
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">运行状态</h3>
      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">FPS</span>
          <p class="text-green-400 font-mono text-sm">{{ store.fps }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">粒子数</span>
          <p class="text-blue-400 font-mono text-sm">{{ store.particleArray.length }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">平均密度</span>
          <p class="text-yellow-400 font-mono text-sm">{{ store.avgDensity.toFixed(0) }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">最大速度</span>
          <p class="text-red-400 font-mono text-sm">{{ store.maxVelocity.toFixed(1) }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5 col-span-2">
          <span class="text-gray-500">染料总量</span>
          <p class="text-pink-400 font-mono text-sm">{{ (store.totalDyeAmount * 100).toFixed(1) }}%</p>
        </div>
      </div>
    </div>
  </div>
</template>
