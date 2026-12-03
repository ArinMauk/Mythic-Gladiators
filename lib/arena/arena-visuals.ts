import { ArenaVisualDefinition } from "./types"

const arenaRegistry = new Map<string, ArenaVisualDefinition>()

// Default Level 1 Arena: Low-poly Colosseum with 4 central pillars & perimeter wall
arenaRegistry.set("level-1", {
  id: "level-1",
  name: "Colosseum of the Ancients",
  modelPath: "/assets/arenas/level-1.glb",
  scale: 1.0,
  yOffset: 0,
  rotationY: 0,
  hasVisualObstacles: true,
  lighting: {
    ambientColor: "#ffffff",
    ambientIntensity: 0.9,
    sunColor: "#fff8eb",
    sunIntensity: 1.6,
    sunPosition: [18, 30, 18],
  },
})

// Level 2 Arena placeholder: Prepared for future GLB asset
arenaRegistry.set("level-2", {
  id: "level-2",
  name: "Trial of Champions",
  modelPath: "/assets/arenas/level-2.glb",
  scale: 1.0,
  yOffset: 0,
  rotationY: 0,
  hasVisualObstacles: false, // Uses procedural obstacles until level-2.glb is authored
  lighting: {
    ambientColor: "#ffffff",
    ambientIntensity: 0.8,
    sunColor: "#fde68a",
    sunIntensity: 1.4,
    sunPosition: [15, 25, 15],
  },
})

export class ArenaVisualRegistry {
  /**
   * Resolves the visual configuration for a level ID.
   * If not registered, falls back gracefully to a standard level-1 definition.
   */
  static resolve(levelId?: string | null): ArenaVisualDefinition {
    const key = levelId || "level-1"
    const found = arenaRegistry.get(key)
    if (found) {
      return found
    }

    return {
      id: key,
      name: `Arena ${key}`,
      modelPath: `/assets/arenas/${key}.glb`,
      scale: 1.0,
      yOffset: 0,
      rotationY: 0,
      hasVisualObstacles: false,
    }
  }

  static getAll(): ArenaVisualDefinition[] {
    return Array.from(arenaRegistry.values())
  }
}

export function resolveArenaVisual(levelId?: string | null): ArenaVisualDefinition {
  return ArenaVisualRegistry.resolve(levelId)
}
