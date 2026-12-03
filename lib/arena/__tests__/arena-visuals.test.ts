import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { ArenaVisualRegistry, resolveArenaVisual } from "../arena-visuals"
import { resolveCharacterVisual } from "../../cosmetics/class-visuals"
import enemiesData from "../../combat/data/enemies.json"

describe("Arena Visuals & Environment Architecture", () => {
  describe("ArenaVisualRegistry", () => {
    it("resolves level-1 with GLB model path and visual obstacles enabled", () => {
      const visual = resolveArenaVisual("level-1")
      assert.equal(visual.id, "level-1")
      assert.equal(visual.modelPath, "/assets/arenas/level-1.glb")
      assert.equal(visual.scale, 1.0)
      assert.equal(visual.hasVisualObstacles, true)
      assert.ok(visual.lighting)
      assert.equal(visual.lighting?.ambientIntensity, 0.9)
    })

    it("resolves level-2 with prepared GLB path and visual obstacles disabled until authored", () => {
      const visual = resolveArenaVisual("level-2")
      assert.equal(visual.id, "level-2")
      assert.equal(visual.modelPath, "/assets/arenas/level-2.glb")
      assert.equal(visual.hasVisualObstacles, false)
    })

    it("defaults safely to level-1 when levelId is undefined or null", () => {
      const visualNull = resolveArenaVisual(null)
      const visualUndefined = resolveArenaVisual(undefined)
      assert.equal(visualNull.id, "level-1")
      assert.equal(visualUndefined.id, "level-1")
    })

    it("returns a safe dynamic fallback definition for unconfigured future levels", () => {
      const visual = resolveArenaVisual("level-99")
      assert.equal(visual.id, "level-99")
      assert.equal(visual.modelPath, "/assets/arenas/level-99.glb")
      assert.equal(visual.hasVisualObstacles, false)
    })

    it("lists all registered arena environments", () => {
      const all = ArenaVisualRegistry.getAll()
      assert.ok(all.length >= 2)
      assert.ok(all.some((a) => a.id === "level-1"))
      assert.ok(all.some((a) => a.id === "level-2"))
    })
  })

  describe("Gameplay Collision & Level Obstacle Alignment", () => {
    it("verifies level-1 enemies.json defines the canonical 4 collision pillars at (+-12, +-8)", () => {
      const level1 = enemiesData.levels["level-1"]
      assert.ok(level1)
      assert.ok(level1.obstacles)
      assert.equal(level1.obstacles.length, 4)

      const expectedCoords = [
        { x: -12, z: -8 },
        { x: 12, z: -8 },
        { x: -12, z: 8 },
        { x: 12, z: 8 },
      ]

      expectedCoords.forEach((expected) => {
        const match = level1.obstacles.find(
          (obs) => obs.x === expected.x && obs.z === expected.z
        )
        assert.ok(
          match,
          `Expected obstacle at (${expected.x}, ${expected.z}) was not found in enemies.json`
        )
        assert.equal(match.radius, 2.0)
      })
    })
  })

  describe("Boss Visual Isolation Safeguard", () => {
    it("ensures actor.class === 'boss' does NOT fall through to warrior_male GLB", () => {
      const bossVisual = resolveCharacterVisual("boss", "male")
      assert.equal(bossVisual.class, "boss")
      assert.equal(bossVisual.id, "boss_procedural")
      // Crucial: modelPath must be empty string so CharacterModelRenderer does not load a playable warrior GLB
      assert.equal(bossVisual.modelPath, "")
      assert.notEqual(bossVisual.id, "warrior_male")
    })
  })
})
