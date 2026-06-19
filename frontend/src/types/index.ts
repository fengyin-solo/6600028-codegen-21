export interface DyeColor {
  r: number;
  g: number;
  b: number;
}

export interface DyePreset {
  name: string;
  label: string;
  color: DyeColor;
  hex: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  density: number;
  pressure: number;
  fx: number;
  fy: number;
  dyeR: number;
  dyeG: number;
  dyeB: number;
}

export interface SimParams {
  gravity: number;
  viscosity: number;
  restDensity: number;
  gasConstant: number;
  smoothingRadius: number;
  particleMass: number;
  dt: number;
  damping: number;
  boundaryStiffness: number;
}

export interface DyeParams {
  diffusionRate: number;
  decayRate: number;
  dropRadius: number;
  dropAmount: number;
}

export type InteractionMode = 'impulse' | 'dye';

export interface Preset {
  name: string;
  label: string;
  description: string;
  params: Partial<SimParams>;
  particleCount: number;
  initialConfig: 'dam' | 'drop' | 'fountain' | 'wave';
}
