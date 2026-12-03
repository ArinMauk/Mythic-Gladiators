import { GameClass } from "@/lib/progression/types"
import {
  BodyVariant,
  CharacterVisualDefinition,
  AnimationClipMapping,
} from "./types"

const defaultAnimationMap: AnimationClipMapping = {
  idle: "Idle",
  walk: "Run",
  run: "Run",
  jump: "Jump",
  attack_melee: "Melee Attack",
  cast: "Cast",
  get_hit: "Hit Reaction",
  die: "Death",
}

const classColors: Record<GameClass, { primary: string; fallback: string }> = {
  warrior: { primary: "#f59e0b", fallback: "#b45309" },
  priest: { primary: "#10b981", fallback: "#047857" },
  hunter: { primary: "#22c55e", fallback: "#15803d" },
  rogue: { primary: "#eab308", fallback: "#a16207" },
  mage: { primary: "#3b82f6", fallback: "#1d4ed8" },
  warlock: { primary: "#a855f7", fallback: "#7e22ce" },
  paladin: { primary: "#fbbf24", fallback: "#d97706" },
  shaman: { primary: "#06b6d4", fallback: "#0e7490" },
}

const ALL_CLASSES: GameClass[] = [
  "warrior",
  "priest",
  "hunter",
  "rogue",
  "mage",
  "warlock",
  "paladin",
  "shaman",
]

const visualRegistry = new Map<string, CharacterVisualDefinition>()

// Populate the canonical 16 visual definitions
for (const cls of ALL_CLASSES) {
  for (const variant of ["male", "female"] as BodyVariant[]) {
    const key = `${cls}_${variant}`
    const colors = classColors[cls]

    visualRegistry.set(key, {
      id: key,
      class: cls,
      bodyVariant: variant,
      modelPath: `/assets/characters/${cls}/${variant}.glb`,
      scale: variant === "female" ? 0.52 : 0.56,
      yOffset: 0,
      rotationY: 0,
      sourceAssetId: `quaternius-fantasy-${cls}-${variant}`,
      color: colors.primary,
      fallbackColor: colors.fallback,
      animationMap: { ...defaultAnimationMap },
    })
  }
}

export class ClassVisualRegistry {
  /**
   * Resolves the visual definition for a class and body variant.
   * If an invalid class or variant is supplied, falls back gracefully to warrior male.
   */
  static resolve(
    cls: GameClass | string,
    variant: BodyVariant | string = "male"
  ): CharacterVisualDefinition {
    // Boss actors are managed via dedicated boss presentation (GLB in feature/boss-visuals)
    if (cls === "boss") {
      return {
        id: "boss_procedural",
        class: "boss" as any,
        bodyVariant: "male",
        modelPath: "", // Empty path ensures it never accidentally loads a player class GLB
        scale: 2.2,
        yOffset: 0,
        rotationY: 0,
        sourceAssetId: "procedural-boss",
        color: "#ef4444",
        fallbackColor: "#991b1b",
        animationMap: { ...defaultAnimationMap },
      }
    }

    const safeClass = (ALL_CLASSES.includes(cls as GameClass) ? cls : "warrior") as GameClass
    const safeVariant: BodyVariant = variant === "female" ? "female" : "male"
    const key = `${safeClass}_${safeVariant}`

    const found = visualRegistry.get(key)
    if (found) {
      return found
    }

    // Ultimate fallback
    return visualRegistry.get("warrior_male")!
  }

  static getAll(): CharacterVisualDefinition[] {
    return Array.from(visualRegistry.values())
  }
}

export function resolveCharacterVisual(
  cls: GameClass | string,
  variant: BodyVariant | string = "male"
): CharacterVisualDefinition {
  return ClassVisualRegistry.resolve(cls, variant)
}
