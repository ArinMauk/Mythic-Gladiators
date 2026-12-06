import { VfxDefinition } from "./types"

const vfxRegistry = new Map<string, VfxDefinition>()

// 1. Mage Fireball
vfxRegistry.set("mage_fireball", {
  id: "mage_fireball",
  name: "Mage Fireball",
  projectile: {
    coreColor: "#fef08a", // Bright yellow core
    glowColor: "#f97316", // Orange outer glow
    coreSize: 0.22,
    glowSize: 0.45,
    trailColor: "#ea580c", // Trailing fiery embers
    trailCount: 5,
    pulseSpeed: 18,
    shape: "orb",
  },
  impact: {
    ringColor: "#f97316",
    ringRadius: 1.8,
    burstColor: "#ea580c",
    particleCount: 10,
    duration: 0.5,
  },
  cast: {
    glowColor: "#f97316",
    handMotesColor: "#ea580c",
  },
})

// 2. Warlock Shadow Bolt
vfxRegistry.set("warlock_shadow_bolt", {
  id: "warlock_shadow_bolt",
  name: "Warlock Shadow Bolt",
  projectile: {
    coreColor: "#d8b4fe", // Magenta-purple core
    glowColor: "#7e22ce", // Dark violet outer wisp
    coreSize: 0.18,
    glowSize: 0.4,
    trailColor: "#4a044e", // Smoky shadow trail
    trailCount: 6,
    pulseSpeed: 12,
    shape: "shadow_orb",
  },
  impact: {
    ringColor: "#a855f7",
    ringRadius: 1.5,
    burstColor: "#6b21a8",
    particleCount: 8,
    duration: 0.45,
  },
  cast: {
    glowColor: "#9333ea",
    handMotesColor: "#581c87",
  },
})

// 3. Priest Smite (Holy Damage)
vfxRegistry.set("priest_smite", {
  id: "priest_smite",
  name: "Priest Smite",
  projectile: {
    coreColor: "#ffffff", // Pure white core
    glowColor: "#fbbf24", // Radiant gold glow
    coreSize: 0.2,
    glowSize: 0.42,
    trailColor: "#f59e0b",
    trailCount: 4,
    pulseSpeed: 20,
    shape: "holy_star",
  },
  impact: {
    ringColor: "#fef08a",
    ringRadius: 1.6,
    burstColor: "#f59e0b",
    particleCount: 8,
    duration: 0.4,
    hasVerticalBeam: true,
    beamColor: "#fef08a",
  },
  cast: {
    glowColor: "#fbbf24",
    handMotesColor: "#fef08a",
  },
})

// 4. Priest & Shaman Healing
vfxRegistry.set("priest_heal", {
  id: "priest_heal",
  name: "Restorative Heal",
  impact: {
    ringColor: "#34d399", // Soft emerald ring
    ringRadius: 1.6,
    burstColor: "#10b981", // Healing motes
    particleCount: 12,
    duration: 0.6,
  },
  cast: {
    glowColor: "#34d399",
    handMotesColor: "#10b981",
  },
})

// 5. Shaman Lightning
vfxRegistry.set("shaman_lightning", {
  id: "shaman_lightning",
  name: "Shaman Lightning Bolt",
  projectile: {
    coreColor: "#ffffff",
    glowColor: "#38bdf8", // Electric cyan
    coreSize: 0.18,
    glowSize: 0.38,
    trailColor: "#0284c7",
    trailCount: 6,
    pulseSpeed: 25,
    shape: "lightning",
  },
  impact: {
    ringColor: "#38bdf8",
    ringRadius: 1.4,
    burstColor: "#0284c7",
    particleCount: 12,
    duration: 0.35,
  },
  cast: {
    glowColor: "#38bdf8",
    handMotesColor: "#0284c7",
  },
})

// 6. Boss Rain of Fire
vfxRegistry.set("boss_rain_of_fire", {
  id: "boss_rain_of_fire",
  name: "Boss Rain of Fire",
  ground: {
    ringColor: "#ef4444", // Telegraph danger ring
    fillColor: "#b91c1c", // Pulsing danger fill
    pulseSpeed: 6,
    hasFallingMeteor: true,
    meteorColor: "#f97316",
    meteorHeight: 12,
  },
  impact: {
    ringColor: "#dc2626",
    ringRadius: 4.0,
    burstColor: "#f97316",
    particleCount: 16,
    duration: 0.7,
  },
  cast: {
    glowColor: "#ef4444",
    handMotesColor: "#b91c1c",
  },
})

// 7. Boss Smash
vfxRegistry.set("boss_smash", {
  id: "boss_smash",
  name: "Boss Smash",
  impact: {
    ringColor: "#78716c", // Dust shockwave ring
    ringRadius: 2.5,
    burstColor: "#a8a29e", // Ground debris sparks
    particleCount: 14,
    duration: 0.55,
    hasGroundDebris: true,
  },
  cast: {
    glowColor: "#dc2626",
    handMotesColor: "#78716c",
  },
})

export class VfxRegistry {
  /**
   * Resolves the VFX configuration for a semantic vfxId.
   * Falls back gracefully to generic styling if unknown.
   */
  static resolve(vfxId?: string | null): VfxDefinition {
    if (vfxId && vfxRegistry.has(vfxId)) {
      return vfxRegistry.get(vfxId)!
    }

    // Generic fallback definition
    return {
      id: vfxId || "generic",
      name: "Generic VFX",
      projectile: {
        coreColor: "#ffffff",
        glowColor: "#94a3b8",
        coreSize: 0.2,
        glowSize: 0.35,
        trailColor: "#64748b",
        trailCount: 3,
        pulseSpeed: 10,
      },
      impact: {
        ringColor: "#94a3b8",
        ringRadius: 1.2,
        burstColor: "#cbd5e1",
        particleCount: 6,
        duration: 0.4,
      },
      ground: {
        ringColor: "#ef4444",
        fillColor: "#ef4444",
        pulseSpeed: 4,
      },
      cast: {
        glowColor: "#e2e8f0",
        handMotesColor: "#94a3b8",
      },
    }
  }

  static getAll(): VfxDefinition[] {
    return Array.from(vfxRegistry.values())
  }
}

export function resolveVfx(vfxId?: string | null): VfxDefinition {
  return VfxRegistry.resolve(vfxId)
}
