export interface BossVisualDefinition {
  id: string
  name: string
  modelPath: string
  scale: number
  yOffset: number
  rotationY: number
  color: string
  fallbackColor: string
  animationMap: {
    idle: string
    run: string
    smash: string
    cast: string
    hit: string
    death: string
  }
}

const bossRegistry = new Map<string, BossVisualDefinition>()

// Default Boss: Infernal Gladiator (Evil Raid Boss in Level 1)
bossRegistry.set("infernal_gladiator", {
  id: "infernal_gladiator",
  name: "Infernal Gladiator",
  modelPath: "/assets/bosses/infernal-gladiator.glb",
  scale: 1.0,
  yOffset: 0,
  rotationY: 0,
  color: "#ef4444",
  fallbackColor: "#7f1d1d",
  animationMap: {
    idle: "Idle",
    run: "Run",
    smash: "Smash",
    cast: "Cast",
    hit: "Hit",
    death: "Death",
  },
})

export class BossVisualRegistry {
  /**
   * Resolves the visual configuration for a boss visualId.
   * If unknown or null, falls back safely to infernal_gladiator.
   */
  static resolve(visualId?: string | null): BossVisualDefinition {
    const key = visualId || "infernal_gladiator"
    const found = bossRegistry.get(key)
    if (found) {
      return found
    }

    // Default fallback to registered default boss
    return bossRegistry.get("infernal_gladiator")!
  }

  static getAll(): BossVisualDefinition[] {
    return Array.from(bossRegistry.values())
  }
}

export function resolveBossVisual(visualId?: string | null): BossVisualDefinition {
  return BossVisualRegistry.resolve(visualId)
}
