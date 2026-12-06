import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { VfxRegistry, resolveVfx } from "../registry"
import abilitiesData from "../../combat/data/abilities.json"
import { Projectile } from "../../combat/projectile"
import { Actor } from "../../combat/actor"
import { CombatSimulation } from "../../combat/simulation"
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

  describe("Casting VFX & Lifecycle State Integration", () => {
    it("assigns and clears castVfxId on Actor during cast lifecycle", () => {
      const actor = new Actor("caster_1", "Mage", "mage", "player", "damage", new THREE.Vector3(0, 0, 0))
      assert.equal(actor.isCasting, false)
      assert.equal(actor.castVfxId, undefined)

      // Start cast
      actor.startCastTimer("Fireball", 2.0, () => {}, "mage_fireball")
      assert.equal(actor.isCasting, true)
      assert.equal(actor.castName, "Fireball")
      assert.equal(actor.castVfxId, "mage_fireball")

      // Interrupt cast
      actor.interruptCast()
      assert.equal(actor.isCasting, false)
      assert.equal(actor.castVfxId, undefined)

      // Complete cast
      let executed = false
      actor.startCastTimer("Smite", 1.5, () => { executed = true }, "priest_smite")
      assert.equal(actor.castVfxId, "priest_smite")

      actor.update(1.6) // Elapses past 1.5s castTimeTotal
      assert.equal(executed, true)
      assert.equal(actor.isCasting, false)
      assert.equal(actor.castVfxId, undefined)
    })

    it("verifies casting visual definitions across core spell catalog", () => {
      const fireball = resolveVfx("mage_fireball")
      assert.ok(fireball.cast)
      assert.equal(fireball.cast.glowColor, "#f97316")

      const smite = resolveVfx("priest_smite")
      assert.ok(smite.cast)
      assert.equal(smite.cast.glowColor, "#fbbf24")

      const shadowBolt = resolveVfx("warlock_shadow_bolt")
      assert.ok(shadowBolt.cast)
      assert.equal(shadowBolt.cast.glowColor, "#9333ea")

      const generic = resolveVfx("unknown_spell")
      assert.ok(generic.cast)
      assert.equal(generic.cast.glowColor, "#e2e8f0")
    })
  })

  describe("Danger Zone Lifecycle & Culmination VFX", () => {
    it("spawns danger zone without duplicate visual plane and spawns culmination burst on expiration", () => {
      const sim = new CombatSimulation("Hero", "mage", "level-1")
      const initialEffectsCount = sim.visualEffects.length

      // Spawn danger zone (4m radius, 2.0s duration)
      sim.spawnDangerZone(new THREE.Vector3(0, 0, 0), 4.0, 2.0, 50, sim.bossActor, "boss_rain_of_fire")

      // Verify danger zone is tracked without polluting visualEffects with duplicate flat aoe
      assert.equal(sim.dangerZones.length, 1)
      assert.equal(sim.visualEffects.length, initialEffectsCount)

      // Advance time before expiration (1.9s total)
      sim.update(1.0)
      sim.update(0.9)
      assert.equal(sim.dangerZones.length, 1)
      assert.equal(sim.visualEffects.length, initialEffectsCount)

      // Advance time to expire danger zone (0.2s -> total 2.1s > 2.0s duration)
      sim.update(0.2)
      assert.equal(sim.dangerZones.length, 0) // Zone has expired

      // Culmination impact burst spawned
      const culminationEffect = sim.visualEffects.find(
        (eff: any) => eff.vfxId === "boss_rain_of_fire" && eff.type === "damage_burst"
      )
      assert.ok(culminationEffect, "Expected culmination damage_burst effect was not spawned on zone expiration")
      assert.equal(culminationEffect.size, 4.0)
    })
  })
})
