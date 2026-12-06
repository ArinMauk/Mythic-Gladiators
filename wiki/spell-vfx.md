# Semantic Spell VFX System & Visual Pipeline

## Overview

The Semantic Spell VFX system in **Mythic Gladiators** provides stylized, performant, and distinct visual presentations for all core combat spells, danger zones, casting states, and environmental hazards.

The VFX architecture enforces a strict boundary between authoritative gameplay simulation and client-side visual rendering:

```mermaid
flowchart TD
    AbilityDef["Ability Definition / Combat Event<br/>(abilities.json)"] -->|"semantic vfxId"| VfxRegistry["VfxRegistry.resolve(vfxId)"]
    
    CombatSim["CombatSimulation (simulation.ts)<br/>Damage, Healing, Cooldowns, Hit Timing"]
    CombatSim -->|"projectile positions & trajectory"| ProjVfx["VfxProjectileRenderer"]
    CombatSim -->|"danger zone coordinates & remaining time"| GroundVfx["VfxGroundTelegraph"]
    CombatSim -->|"impact position & effect lifecycle"| ImpactVfx["VfxImpactRenderer"]
    CombatSim -->|"actor.isCasting, castTimeTotal, castTimeRemaining, castVfxId"| CastVfx["VfxCastingAura"]

    VfxRegistry -->|"ProjectileConfig (Core, Glow, Trail, Shape)"| ProjVfx
    VfxRegistry -->|"GroundConfig (Ring, Pulsing Fill, Meteor)"| GroundVfx
    VfxRegistry -->|"ImpactConfig (Shockwave, Beams, Debris)"| ImpactVfx
    VfxRegistry -->|"CastConfig (GlowColor, HandMotesColor)"| CastVfx

    ProjVfx --> ThreeCanvas["WebGL Canvas Presentation<br/>(Three.js / React Three Fiber)"]
    GroundVfx --> ThreeCanvas
    ImpactVfx --> ThreeCanvas
    CastVfx --> ThreeCanvas
    ThreeCanvas --> PostProc["Post-Processing Pipeline<br/>(SubtleBloomPass + ACESFilmicToneMapping)"]
```

---

## Visual Design & Palette Standards

To maintain combat clarity during busy 4-player encounters, spells adhere to consistent visual language:

| Spell / Category | Semantic `vfxId` | Projectile / Cast Appearance | Impact / Ground Feedback |
| :--- | :--- | :--- | :--- |
| **Mage Fireball** | `mage_fireball` | Blazing yellow-orange core (`#fef08a`), pulsating orange glow (`#f97316`), trailing ember motes (`#ea580c`), orange casting circle | Expanding fiery shockwave ring + radiating spark burst |
| **Warlock Shadow Bolt** | `warlock_shadow_bolt` | Deep magenta-purple core (`#d8b4fe`), dark violet swirling aura (`#7e22ce`), trailing shadow smoke (`#4a044e`), violet casting circle | Dark-energy ring + shadowy purple burst sparks |
| **Priest Smite** | `priest_smite` | Radiant white-gold star (`#ffffff`), golden aura (`#fbbf24`), golden halo trail, radiant gold casting circle | Expanding golden runic ring + vertical pillar of holy light |
| **Healing Spells** | `priest_heal` | Emerald casting circle (`#34d399`) + ascending motes | Ascending emerald/gold motes (`#10b981`) + expanding soothing ring (`#34d399`) |
| **Shaman Lightning** | `shaman_lightning` | High-speed electric spindle (`#ffffff`), electric aura (`#38bdf8`), jagged branching arcs, cyan casting circle | Instant shockwave ring + jagged electric discharge sparks |
| **Boss Rain of Fire** | `boss_rain_of_fire` | Red perimeter danger ring (`#ef4444`), inner accent ring, accelerating pulsing fill (`#b91c1c`), falling fiery meteor | Ground fire explosion + burning embers (culminating impact burst) |
| **Boss Smash** | `boss_smash` | *(Melee ground slam)* Heavy downward windup | Low dust shockwave ring (`#78716c`) + radiating ground rock/debris particles |

---

## Core Components (`components/vfx/`)

### 1. `VfxProjectileRenderer` & `LightningArc`
* Renders 3D spell projectiles in flight.
* **Trajectory & Velocity Alignment:** Tracks actual recent coordinate changes (`proj.position - previousPosition`) to orient the projectile and its trailing wake strictly behind the physical movement vector rather than just pointing away from the target.
* **Procedural `LightningArc`:** For `shaman_lightning`, generates high-frequency procedural line segments (`BufferGeometry.setFromPoints`) with an intense white/cyan core and secondary electric branches traveling along the projectile wake.
* **Shape Variations:**
  - `holy_star`: Octahedron with continuous spin on $Z$.
  - `shadow_orb`: Dodecahedron with chaotic multi-axis swirl.
  - `lightning`: High-speed electric spindle with procedural crackling `LightningArc`.
  - `arrow`: Tapered cone and shaft aligned with flight vector.
  - `orb`: Stylized low-poly emissive sphere.
* **Trailing Wake:** Emits trailing motes along the local `-Z` axis (behind the forward-oriented velocity vector) with high-frequency electric branching jitter for lightning.

### 2. `VfxCastingAura`
* Renders a 3D ground magic circle underneath any casting character or boss when `actor.isCasting` is active.
* **Dual Runic Rings:** Outer rotating runic ring and inner counter-rotating concentric ring scaled to the entity's size (`radius = sizeMultiplier * 1.35`).
* **Progressive Intensity:** Pulsing magic disc accelerating in frequency as `(1 - castTimeRemaining / castTimeTotal)` nears completion.
* **Ascending Magic Motes:** Lightweight motes floating upwards around the caster's silhouette during channeling.

### 3. `VfxImpactRenderer`
* Renders instantaneous hit reactions, spell bursts, and restorative heals.
* **Shockwave Ring:** Additive expanding ground ring scaling outward over effect duration.
* **Holy Beam:** Vertical cylinder rendered during Smite impacts that fades upward.
* **Directional Sparks & Dispersal:** Upward floating motes for heals, low ground-hugging dust for boss smash, jagged discharge sparks for lightning.

### 4. `VfxGroundTelegraph`
* Renders authoritative danger zones (e.g. Boss *Rain of Fire*).
* **Telegraph Clarity:** Displays an outer boundary ring with high visual opacity (`0.85`) and an inner rotating accent ring at $0.6 \times \text{radius}$.
* **Accelerating Pulse:** Inner fill pulsation accelerates as `elapsed / duration` approaches completion.
* **Falling Fiery Meteor:** During the final $0.75\text{s}$ before impact, a flaming meteor descends from $Y = 12\text{m} \rightarrow 0\text{m}$ with aerodynamic tilt and trailing flare.
* **Single Authority:** Danger zone visual planes are decoupled from generic AOE visual effects, preventing duplicate z-fighting planes. Upon expiration, `CombatSimulation` triggers a culminating `damage_burst` impact shockwave.

---

## Post-Processing & Presentation (`SubtleBloomPass` & `OutputPass`)

The 3D arena integrates a custom, lightweight post-processing pass directly in Three.js / React Three Fiber:

* **Official Output Pipeline:**
  ```text
  RenderPass
     ↓
  UnrealBloomPass
     ↓
  OutputPass (final tone mapping & color space conversion)
     ↓
  screen
  ```
* **ACES Filmic Tone Mapping & Color Space:** Applied through `OutputPass` honoring `<Canvas gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }} />` to prevent blown-out highlights while preserving high color saturation on emissive spell cores.
* **Subtle UnrealBloomPass:**
  - **Threshold (`0.85`):** Excludes standard environment diffuse meshes, ensuring only intensely emissive spell cores, motes, and casting runes bloom.
  - **Strength (`0.35`):** Soft, restrained glow that enhances magical luminescence without blinding combat readability.
  - **Radius (`0.40`):** Tight bloom aura around projectiles and impacts.
* **Lifecycle Discipline:** Disposes `EffectComposer` upon unmount and resizes synchronously with Canvas dimensions and device pixel ratio.

---

## Performance & Lifecycle Invariants

1. **Lightweight Geometries:** Primitives use low-polygon segments (octahedrons, low-poly spheres, thin rings). No external Blender meshes are loaded for particle effects.
2. **Deterministic Particle Counts:** Effects limit active particle sprites to 6–16 motes per impact.
3. **Additive Blending without Dynamic Lights:** Spells achieve vibrant emissive illumination via `THREE.AdditiveBlending` rather than spawning performance-intensive real-time WebGL point lights.
4. **Zero Memory Leaks:** Effects exist only while their simulation entity (`Projectile`, `DangerZone`, `VisualEffect`) is alive in `CombatSimulation`. When removed by the simulation, React Three Fiber unmounts the corresponding visual components immediately.
5. **Multiplayer Safety:** Particle positions are **never** transmitted across WebRTC. Clients synchronize only semantic game events (`cast`, `projectile`, `damage`); each peer resolves and renders VFX locally through their local `VfxRegistry`.
