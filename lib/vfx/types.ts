export type SemanticVfxId =
  | "mage_fireball"
  | "warlock_shadow_bolt"
  | "priest_smite"
  | "priest_heal"
  | "shaman_lightning"
  | "boss_rain_of_fire"
  | "boss_smash"
  | (string & {})

export interface ProjectileVfxConfig {
  coreColor: string
  glowColor: string
  coreSize: number
  glowSize: number
  trailColor: string
  trailCount: number
  pulseSpeed?: number
  shape?: "orb" | "shadow_orb" | "holy_star" | "arrow" | "lightning"
}

export interface ImpactVfxConfig {
  ringColor: string
  ringRadius: number
  burstColor: string
  particleCount: number
  duration: number
  hasVerticalBeam?: boolean
  beamColor?: string
  hasGroundDebris?: boolean
}

export interface GroundVfxConfig {
  ringColor: string
  fillColor: string
  pulseSpeed: number
  hasFallingMeteor?: boolean
  meteorColor?: string
  meteorHeight?: number
}

export interface CastVfxConfig {
  glowColor: string
  handMotesColor?: string
}

export interface VfxDefinition {
  id: string
  name: string
  projectile?: ProjectileVfxConfig
  impact?: ImpactVfxConfig
  ground?: GroundVfxConfig
  cast?: CastVfxConfig
}
