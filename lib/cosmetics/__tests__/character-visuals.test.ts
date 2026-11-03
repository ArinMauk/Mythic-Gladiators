import { describe, it } from "node:test"
import assert from "node:assert"
import { normalizeCosmetics } from "../types"
import { ClassVisualRegistry, resolveCharacterVisual } from "../class-visuals"
import { initDatabase } from "@/lib/db/db"
import { UserRepository } from "@/lib/db/repositories/user-repository"
import { CharacterRepository } from "@/lib/db/repositories/character-repository"
import { ItemService } from "@/lib/items/item-service"

describe("Character Visuals & Cosmetics", () => {
  describe("Cosmetics Validation & Normalization", () => {
    it("accepts valid body variants", () => {
      assert.deepStrictEqual(normalizeCosmetics({ bodyVariant: "male" }), { bodyVariant: "male" })
      assert.deepStrictEqual(normalizeCosmetics({ bodyVariant: "female" }), { bodyVariant: "female" })
    })

    it("defaults safely to male for invalid, null, or empty inputs", () => {
      assert.deepStrictEqual(normalizeCosmetics(undefined), { bodyVariant: "male" })
      assert.deepStrictEqual(normalizeCosmetics(null), { bodyVariant: "male" })
      assert.deepStrictEqual(normalizeCosmetics({}), { bodyVariant: "male" })
      assert.deepStrictEqual(normalizeCosmetics({ bodyVariant: "alien" }), { bodyVariant: "male" })
    })
  })

  describe("Class Visual Registry", () => {
    const classes = [
      "warrior",
      "priest",
      "hunter",
      "rogue",
      "mage",
      "warlock",
      "paladin",
      "shaman",
    ] as const

    it("has visual definitions for all 16 class and gender combinations", () => {
      const allVisuals = ClassVisualRegistry.getAll()
      assert.strictEqual(allVisuals.length, 16)

      for (const cls of classes) {
        const maleDef = resolveCharacterVisual(cls, "male")
        assert.ok(maleDef)
        assert.strictEqual(maleDef.class, cls)
        assert.strictEqual(maleDef.bodyVariant, "male")
        assert.strictEqual(maleDef.modelPath, `/assets/characters/${cls}/male.glb`)

        const femaleDef = resolveCharacterVisual(cls, "female")
        assert.ok(femaleDef)
        assert.strictEqual(femaleDef.class, cls)
        assert.strictEqual(femaleDef.bodyVariant, "female")
        assert.strictEqual(femaleDef.modelPath, `/assets/characters/${cls}/female.glb`)
      }
    })

    it("gracefully falls back to warrior male when unknown class is requested", () => {
      const unknownDef = resolveCharacterVisual("necromancer", "unknown")
      assert.ok(unknownDef)
      assert.strictEqual(unknownDef.class, "warrior")
      assert.strictEqual(unknownDef.bodyVariant, "male")
    })

    it("defines valid animation clip mappings for all semantic states", () => {
      const def = resolveCharacterVisual("warrior", "female")
      assert.ok(def.animationMap.idle)
      assert.ok(def.animationMap.run)
      assert.ok(def.animationMap.cast)
      assert.ok(def.animationMap.attack_melee)
      assert.ok(def.animationMap.die)
    })
  })

  describe("Character Persistence & Cosmetics Integration", () => {
    it("persists and retrieves chosen body variant in SQLite", () => {
      const db = initDatabase(":memory:")
      const userRepo = new UserRepository(db)
      const charRepo = new CharacterRepository(db)

      const user = userRepo.createUser("VisualTester", "visuals@test.com", "pass123")

      // Create Female Mage
      const femaleMage = charRepo.createCharacter({
        userId: user.id,
        name: "Jaina",
        class: "mage",
        bodyVariant: "female",
      })

      assert.strictEqual(femaleMage.name, "Jaina")
      assert.strictEqual(femaleMage.class, "mage")
      assert.strictEqual(femaleMage.cosmetics.bodyVariant, "female")

      // Re-read from database
      const reloaded = charRepo.getCharacterById(femaleMage.id)!
      assert.strictEqual(reloaded.cosmetics.bodyVariant, "female")

      // Create Male Warrior (defaults if omitted)
      const maleWarrior = charRepo.createCharacter({
        userId: user.id,
        name: "Varian",
        class: "warrior",
      })
      assert.strictEqual(maleWarrior.cosmetics.bodyVariant, "male")
    })

    it("safely assigns deterministic default male variant to legacy records", () => {
      const db = initDatabase(":memory:")
      const userRepo = new UserRepository(db)
      const charRepo = new CharacterRepository(db)

      const user = userRepo.createUser("LegacyUser", "legacy@test.com", "pass123")

      // Insert raw row with empty cosmetics JSON
      const id = "legacy-char-id"
      db.prepare(`
        INSERT INTO characters (
          id, user_id, name, class, level, xp, gold,
          unspent_talent_points, selected_talents, inventory,
          equipment, cosmetics, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 1, 0, 0, 0, '[]', '[]', '{}', '{}', 100, 100)
      `).run(id, user.id, "OldGladiator", "paladin")

      const loaded = charRepo.getCharacterById(id)!
      assert.ok(loaded)
      assert.strictEqual(loaded.cosmetics.bodyVariant, "male")
    })
  })

  describe("Item Artwork & Icon Resolver", () => {
    it("resolves icon asset paths for every item in catalog", () => {
      const items = ItemService.getAllDefinitions()
      for (const item of items) {
        const iconUrl = ItemService.getItemIconUrl(item.id)
        assert.ok(iconUrl)
        assert.strictEqual(iconUrl, `/assets/items/icons/${item.id}.svg`)
        assert.ok(item.iconUrl)
      }
    })

    it("returns null for non-existent item IDs", () => {
      const iconUrl = ItemService.getItemIconUrl("non_existent_sword_999")
      assert.strictEqual(iconUrl, null)
    })
  })
})
