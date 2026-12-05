import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { BossVisualRegistry, resolveBossVisual } from "../boss-visuals"
import { ClassVisualRegistry, resolveCharacterVisual } from "../class-visuals"
import enemiesData from "../../combat/data/enemies.json"
import { CombatSimulation } from "../../combat/simulation"

describe("Boss Visuals Architecture & Model Registry", () => {
  describe("BossVisualRegistry", () => {
    it("resolves infernal_gladiator with correct GLB model path and scale", () => {
      const visual = resolveBossVisual("infernal_gladiator")
      assert.equal(visual.id, "infernal_gladiator")
      assert.equal(visual.modelPath, "/assets/bosses/infernal-gladiator.glb")
      assert.equal(visual.scale, 1.0)
      assert.equal(visual.color, "#ef4444")
      assert.ok(visual.animationMap)
      assert.equal(visual.animationMap.idle, "Idle")
      assert.equal(visual.animationMap.run, "Run")
      assert.equal(visual.animationMap.smash, "Smash")
      assert.equal(visual.animationMap.cast, "Cast")
      assert.equal(visual.animationMap.hit, "Hit")
      assert.equal(visual.animationMap.death, "Death")
    })

    it("defaults safely to infernal_gladiator for null or undefined visualId", () => {
      const visualNull = resolveBossVisual(null)
      const visualUndefined = resolveBossVisual(undefined)
      assert.equal(visualNull.id, "infernal_gladiator")
      assert.equal(visualUndefined.id, "infernal_gladiator")
    })

    it("defaults safely for unknown future boss visual IDs", () => {
      const visualUnknown = resolveBossVisual("unknown_boss_dragon")
      assert.equal(visualUnknown.id, "infernal_gladiator")
      assert.equal(visualUnknown.modelPath, "/assets/bosses/infernal-gladiator.glb")
    })

    it("lists all registered bosses", () => {
      const all = BossVisualRegistry.getAll()
      assert.ok(all.length >= 1)
      assert.ok(all.some((b) => b.id === "infernal_gladiator"))
    })
  })

  describe("Enemies Data & CombatSimulation Integration", () => {
    it("specifies visualId 'infernal_gladiator' for level-1 boss in enemies.json", () => {
      const level1 = enemiesData.levels["level-1"]
      assert.ok(level1)
      assert.ok(level1.enemies)
      const boss = level1.enemies.find((e) => e.id === "boss")
      assert.ok(boss)
      assert.equal(boss.visualId, "infernal_gladiator")
    })

    it("initializes CombatSimulation bossActor with visualId from enemies.json", () => {
      const sim = new CombatSimulation("TestPlayer", "warrior", "level-1")
      assert.ok(sim.bossActor)
      assert.equal(sim.bossActor.class, "boss")
      assert.equal(sim.bossActor.visualId, "infernal_gladiator")
    })
  })

  describe("Separation of Concerns & Registry Isolation", () => {
    it("ensures ClassVisualRegistry does not resolve playable gladiator model for boss", () => {
      const charVisual = resolveCharacterVisual("boss", "male")
      assert.equal(charVisual.class, "boss")
      // Crucial: modelPath must be empty string so CharacterModelRenderer does not load a playable warrior GLB
      assert.equal(charVisual.modelPath, "")
      assert.notEqual(charVisual.id, "warrior_male")
    })

    it("ensures BossVisualRegistry remains distinct from playable classes", () => {
      const bossVisual = resolveBossVisual("warrior")
      assert.equal(bossVisual.id, "infernal_gladiator")
      assert.equal(bossVisual.modelPath, "/assets/bosses/infernal-gladiator.glb")
    })
  })
})
