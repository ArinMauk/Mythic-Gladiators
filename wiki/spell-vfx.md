# Semantic Spell VFX System & Visual Pipeline

## Overview

The Semantic Spell VFX system in **Mythic Gladiators** replaces generic, monochromatic placeholder spheres with stylized, performant, and distinct visual presentations for all core combat spells.

The VFX architecture enforces a strict boundary between authoritative gameplay simulation and client-side visual rendering:

```mermaid
flowchart TD
    AbilityDef["Ability Definition / Combat Event<br/>(abilities.json)"] -->|"semantic vfxId"| VfxRegistry["VfxRegistry.resolve(vfxId)"]
    
    CombatSim["CombatSimulation (simulation.ts)<br/>Damage, Healing, Cooldowns, Hit Timing"]
    CombatSim -->|"projectile positions & trajectory"| ProjVfx["VfxProjectileRenderer"]
    CombatSim -->|"danger zone coordinates & remaining time"| GroundVfx["VfxGroundTelegraph"]
    CombatSim -->|"impact position & effect lifecycle"| ImpactVfx["VfxImpactRenderer"]

    VfxRegistry -->|"ProjectileConfig (Core, Glow, Trail)"| ProjVfx
    VfxRegistry -->|"GroundConfig (Ring, Pulsing Fill, Meteor)"| GroundVfx
    VfxRegistry -->|"ImpactConfig (Shockwave, Beams, Debris)"| ImpactVfx

    ProjVfx --> ThreeCanvas["WebGL Canvas Presentation<br/>(Three.js / React Three Fiber)"]
    GroundVfx --> ThreeCanvas
    ImpactVfx --> ThreeCanvas
```

---

## Visual Design & Palette Standards

To maintain combat clarity during busy 4-player encounters, spells adhere to consistent visual language:

| Spell / Category | Semantic `vfxId` | Projectile Appearance | Impact / Ground Feedback |
| :--- | :--- | :--- | :--- |
| **Mage Fireball** | `mage_fireball` | Blazing yellow-orange core (`#fef08a`), pulsating orange glow (`#f97316`), trailing ember motes (`#ea580c`) | Expanding fiery shockwave ring + radiating spark burst |
| **Warlock Shadow Bolt** | `warlock_shadow_bolt` | Deep magenta-purple core (`#d8b4fe`), dark violet swirling aura (`#7e22ce`), trailing shadow smoke (`#4a044e`) | Dark-energy ring + shadowy purple burst sparks |
| **Priest Smite** | `priest_smite` | Radiant white-gold star (`#ffffff`), golden aura (`#fbbf24`), golden halo trail | Expanding golden runic ring + vertical pillar of holy light |
| **Healing Spells** | `priest_heal` | *(Instant/channeled)* | Ascending emerald/gold motes (`#10b981`) + expanding soothing ring (`#34d399`) |
| **Shaman Lightning** | `shaman_lightning` | High-speed electric cyan core (`#ffffff`), electric aura (`#38bdf8`), rapid pulse | Instant shockwave ring + cyan electric sparks |
| **Boss Rain of Fire** | `boss_rain_of_fire` | *(Telegraph & Meteor)* Red perimeter danger ring (`#ef4444`), accelerating pulsing fill (`#b91c1c`), falling fiery meteor | Ground fire explosion + burning embers |
| **Boss Smash** | `boss_smash` | *(Melee ground slam)* | Low dust shockwave ring (`#78716c`) + radiating ground rock/debris particles |

---

## Core Components (`components/vfx/`)

### 1. `VfxProjectileRenderer`
* Renders 3D spell projectiles in flight.
* Composed of:
  1. **Emissive Core Mesh:** Octahedron (holy star), dodecahedron (shadow orb), or smooth sphere (fireball).
  2. **Outer Glow Aura:** Additive blended sphere pulsating with high-frequency sine modulation.
  3. **Trailing Particles:** Pre-calculated trailing offsets dynamically oriented opposite the projectile's movement vector.

### 2. `VfxImpactRenderer`
* Renders instantaneous hit reactions, spell bursts, and restorative heals.
* Composed of:
  1. **Shockwave Ring:** Additive expanding ground ring scaling outward over effect duration.
  2. **Holy Beam:** Vertical cylinder rendered during Smite impacts that fades upward.
  3. **Particle Dispersal:** Lightweight directional motes (upward floating for heals, low ground-hugging for physical smash, 3D burst for magic hits).

### 3. `VfxGroundTelegraph`
* Renders authoritative danger zones (e.g. Boss *Rain of Fire*).
* **Telegraph Clarity:** Displays an outer danger boundary with high visual opacity (`0.85`), ensuring players can always read the hazard radius.
* **Accelerating Pulse:** Inner fill pulsation accelerates as `elapsed / duration` approaches completion.
* **Falling Meteor:** During the final $0.75\text{s}$ before impact, a flaming meteor descends from $Y = 12\text{m} \rightarrow 0\text{m}$ to give intuitive visual feedback on impact timing.

---

## Performance & Lifecycle Invariants

1. **Lightweight Geometries:** Primitives use low-polygon segments (octahedrons, low-poly spheres, thin rings). No complex Blender meshes are loaded for particle effects.
2. **Deterministic Particle Counts:** Effects limit active particle sprites to 6–16 motes per impact.
3. **Additive Blending without Dynamic Lights:** Spells achieve vibrant emissive illumination via `THREE.AdditiveBlending` rather than spawning performance-intensive real-time WebGL point lights.
4. **Zero Memory Leaks:** Effects exist only while their simulation entity (`Projectile`, `DangerZone`, `VisualEffect`) is alive in `CombatSimulation`. When removed by the simulation, React Three Fiber unmounts the corresponding visual components immediately.
5. **Multiplayer Safety:** Particle positions are **never** transmitted across WebRTC. Clients synchronize only semantic game events (`cast`, `projectile`, `damage`); each peer resolves and renders VFX locally through their local `VfxRegistry`.

---

## How to Add a New Spell VFX

1. **Define Semantic ID:** In `lib/vfx/types.ts`, add the new identifier to `SemanticVfxId` (e.g. `mage_frostbolt`).
2. **Register Configuration:** In `lib/vfx/registry.ts`, register projectile, impact, or ground configurations:
   ```ts
   vfxRegistry.set("mage_frostbolt", {
     id: "mage_frostbolt",
     name: "Frostbolt",
     projectile: {
       coreColor: "#e0f2fe",
       glowColor: "#38bdf8",
       coreSize: 0.2,
       glowSize: 0.4,
       trailColor: "#0284c7",
       trailCount: 5,
       shape: "orb",
     },
     impact: {
       ringColor: "#38bdf8",
       ringRadius: 1.4,
       burstColor: "#bae6fd",
       particleCount: 8,
       duration: 0.4,
     },
   })
   ```
3. **Tag Game Ability:** In `lib/combat/data/abilities.json`, add `"vfxId": "mage_frostbolt"` to the ability definition.
4. **Pass to Simulation Call:** In the ability executor, pass `vfxId: "mage_frostbolt"` to `simulation.spawnProjectile(...)` or `simulation.spawnVisualEffect(...)`.
