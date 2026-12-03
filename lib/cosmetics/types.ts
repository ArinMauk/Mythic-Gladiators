import { GameClass } from "@/lib/progression/types"

export type BodyVariant = "male" | "female"

export interface CharacterCosmetics {
  bodyVariant: BodyVariant
}

export interface AnimationClipMapping {
  idle: string
  walk: string
  run: string
  jump: string
  attack_melee: string
  cast: string
  get_hit: string
  die: string
}

export interface CharacterVisualDefinition {
  id: string
  class: GameClass
  bodyVariant: BodyVariant
  modelPath: string
  scale: number
  yOffset: number
  rotationY: number
  sourceAssetId: string
  color: string
  fallbackColor: string
  animationMap: AnimationClipMapping
}

export function normalizeCosmetics(raw?: any): CharacterCosmetics {
  if (!raw || typeof raw !== "object") {
    return { bodyVariant: "male" }
  }
  const variant = raw.bodyVariant === "female" ? "female" : "male"
  return { bodyVariant: variant }
}
