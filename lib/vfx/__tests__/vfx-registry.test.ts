import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { VfxRegistry, resolveVfx } from "../registry"
import abilitiesData from "../../combat/data/abilities.json"
import { Projectile } from "../../combat/projectile"
import { Actor } from "../../combat/actor"
import * as THREE from "three"

describe("Semantic Spell VFX Architecture & Registry", () => {
  describe("VfxRegistry Resolution", () => {
    it("resolves mage_fireball with burning orange projectile and impact burst", () => {
      const vfx = resolveVfx("mage_fireball")
      assert.equal(vfx.id, "mage_fireball")
      assert.ok(vfx.projectile)
      assert.equal(vfx.projectile.coreColor, "#fef08a")
      assert.equal(vfx.projectile.glowColor, "#f97316")
      assert.equal(vfx.projectile.shape, "orb")
      assert.ok(vfx.impact)
      assert.equal(vfx.impact.ringColor, "#f97316")
    })

    it("resolves warlock_shadow_bolt with dark violet wisps and shadow trail", () => {
      const vfx = resolveVfx("warlock_shadow_bolt")
      assert.equal(vfx.id, "warlock_shadow_bolt")
      assert.ok(vfx.projectile)
      assert.equal(vfx.projectile.coreColor, "#d8b4fe")
      assert.equal(vfx.projectile.glowColor, "#7e22ce")
      assert.equal(vfx.projectile.shape, "shadow_orb")
      assert.ok(vfx.impact)
      assert.equal(vfx.impact.ringColor, "#a855f7")
    })

    it("resolves priest_smite with radiant gold core and vertical holy beam", () => {
      const vfx = resolveVfx("priest_smite")
      assert.equal(vfx.id, "priest_smite")
      assert.ok(vfx.projectile)
      assert.equal(vfx.projectile.coreColor, "#ffffff")
      assert.equal(vfx.projectile.glowColor, "#fbbf24")
      assert.equal(vfx.projectile.shape, "holy_star")
      assert.ok(vfx.impact)
      assert.equal(vfx.impact.hasVerticalBeam, true)
      assert.equal(vfx.impact.beamColor, "#fef08a")
    })

    it("resolves priest_heal with emerald/gold motes and friendly ring", () => {
      const vfx = resolveVfx("priest_heal")
      assert.equal(vfx.id, "priest_heal")
      assert.ok(vfx.impact)
      assert.equal(vfx.impact.ringColor, "#34d399")
      assert.equal(vfx.impact.burstColor, "#10b981")
    })

    it("resolves shaman_lightning with electric cyan glow and high-speed pulse", () => {
      const vfx = resolveVfx("shaman_lightning")
      assert.equal(vfx.id, "shaman_lightning")
      assert.ok(vfx.projectile)
      assert.equal(vfx.projectile.glowColor, "#38bdf8")
      assert.equal(vfx.projectile.pulseSpeed, 25)
      assert.equal(vfx.projectile.shape, "lightning")
      assert.ok(vfx.cast)
      assert.equal(vfx.cast.glowColor, "#38bdf8")
    })

    it("resolves boss_rain_of_fire with red telegraph and falling meteor", () => {
      const vfx = resolveVfx("boss_rain_of_fire")
      assert.equal(vfx.id, "boss_rain_of_fire")
      assert.ok(vfx.ground)
      assert.equal(vfx.ground.ringColor, "#ef4444")
      assert.equal(vfx.ground.hasFallingMeteor, true)
      assert.ok(vfx.impact)
      assert.equal(vfx.impact.ringRadius, 4.0)
    })

    it("resolves boss_smash with ground shockwave ring and debris particles", () => {
      const vfx = resolveVfx("boss_smash")
      assert.equal(vfx.id, "boss_smash")
      assert.ok(vfx.impact)
      assert.equal(vfx.impact.ringColor, "#78716c")
      assert.equal(vfx.impact.hasGroundDebris, true)
    })

    it("falls back gracefully for null, undefined, or unknown semantic IDs", () => {
      const vfxNull = resolveVfx(null)
      const vfxUndefined = resolveVfx(undefined)
      const vfxUnknown = resolveVfx("arcane_barrage_v99")

      assert.equal(vfxNull.id, "generic")
      assert.equal(vfxUndefined.id, "generic")
      assert.equal(vfxUnknown.id, "arcane_barrage_v99")
      assert.ok(vfxUnknown.projectile)
      assert.ok(vfxUnknown.impact)
    })

    it("lists all registered spell VFX definitions", () => {
      const all = VfxRegistry.getAll()
      assert.ok(all.length >= 7)
      assert.ok(all.some((v) => v.id === "mage_fireball"))
      assert.ok(all.some((v) => v.id === "warlock_shadow_bolt"))
      assert.ok(all.some((v) => v.id === "boss_rain_of_fire"))
    })
  })

  describe("Abilities Data Semantic Tagging", () => {
    it("verifies abilities.json carries semantic vfxId for core combat spells", () => {
      const data = abilitiesData as Record<string, any>
      assert.equal(data.fireball.vfxId, "mage_fireball")
      assert.equal(data.shadow_bolt.vfxId, "warlock_shadow_bolt")
      assert.equal(data.smite.vfxId, "priest_smite")
      assert.equal(data.flash_heal.vfxId, "priest_heal")
      assert.equal(data.lightning_bolt.vfxId, "shaman_lightning")
      assert.equal(data.boss_smash.vfxId, "boss_smash")
      assert.equal(data.boss_fire_rain.vfxId, "boss_rain_of_fire")
    })
  })

  describe("Projectile Domain Object Integration", () => {
    it("instantiates Projectile with semantic vfxId", () => {
      const dummyTarget = new Actor("target_1", "Target", "warrior", "enemy", "tank", new THREE.Vector3(0, 0, 0))
      const proj = new Projectile({
        id: "proj_test_1",
        start: new THREE.Vector3(0, 1, 0),
        target: dummyTarget,
        speed: 25,
        color: "#f97316",
        size: 0.35,
        onHit: () => {},
        vfxId: "mage_fireball"
      })

      assert.equal(proj.vfxId, "mage_fireball")
      assert.equal(proj.speed, 25)
      assert.equal(proj.isDead, false)
    })
  })
})
