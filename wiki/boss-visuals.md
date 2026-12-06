# Boss Visual Architecture & Model Pipeline

## Overview

The Boss Visual system in **Mythic Gladiators** introduces a dedicated visual presentation layer for raid bosses and elite encounters (`infernal-gladiator.glb`), completely decoupling boss 3D rendering from the playable `ClassVisualRegistry`.

The boss presentation architecture preserves strict separation of concerns:

```mermaid
flowchart TD
    EnemyDef["Enemy Definition (enemies.json)<br/>visualId: 'infernal_gladiator'"]
    EnemyDef -->|"visualId"| BossRegistry["BossVisualRegistry.resolve('infernal_gladiator')"]
    BossRegistry -->|"modelPath: /assets/bosses/infernal-gladiator.glb"| BossRenderer["BossModelRenderer (R3F)"]

    CombatSim["CombatSimulation (lib/combat/simulation.ts)"]
    CombatSim -->|"Actor.position / Actor.yaw"| ActorMesh["ActorMesh World Transform"]
    CombatSim -->|"health, isCasting, castName, animState"| BossRenderer

    BossRenderer -->|"SkeletonUtils.clone + Sanitized Clips"| ThreeGLB["3D Infernal Gladiator Mesh<br/>(Idle, Run, Smash, Cast, Hit, Death)"]
    BossRenderer -->|"Asset Missing / Failure"| BossFallback["ProceduralBossFallback (Crimson Golem)"]
```

---

## Key Principles & Architectural Invariants

### 1. Separation from Playable Class Visuals
* Playable gladiators are resolved through `ClassVisualRegistry` (16 class $\times$ body variant combinations).
* Bosses are never registered in `ClassVisualRegistry`.
* `ClassVisualRegistry.resolve("boss")` is guarded to return an empty `modelPath`, preventing bosses from falling through to `warrior_male`.
* Boss actors are resolved exclusively via `BossVisualRegistry` using their semantic `visualId`.

### 2. Semantic `visualId` in Gameplay Data
* Static enemy data in `lib/combat/data/enemies.json` specifies a semantic identifier:
  ```json
  {
    "id": "boss",
    "name": "Evil Raid Boss",
    "class": "boss",
    "role": "tank",
    "visualId": "infernal_gladiator",
    "pos": { "x": 0, "y": 0, "z": -15 }
  }
  ```
* File paths (`/assets/bosses/...`) are never stored inside gameplay data, databases, or network packets.
* Multiplayer peers synchronize only the semantic `visualId`, and each client resolves the local 3D model through their local `BossVisualRegistry`.

### 3. Simulation Authoritative Movement
* The boss's world position is strictly owned by `CombatSimulation` (`actor.position`).
* `ActorMesh` updates its world position `groupRef.current.position.copy(actor.position)` and facing orientation `meshRef.current.rotation.y = actor.yaw`.
* The GLB model plays all skeletal animations in place.
* Horizontal root motion ($X$ and $Z$ translations on root and hip tracks) is sanitized to zero at runtime, ensuring no animation can cause the boss to drift away from its hitbox or collision boundaries.

---

## Boss Visual Registry (`lib/cosmetics/boss-visuals.ts`)

```ts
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
```

### Registered Bosses
| Visual ID | Name | Model Asset | Scale | Key Animations |
| :--- | :--- | :--- | :--- | :--- |
| `infernal_gladiator` | Infernal Gladiator | `/assets/bosses/infernal-gladiator.glb` | `1.0` (Height $3.77\text{m}$) | `Idle`, `Run`, `Smash`, `Cast`, `Hit`, `Death` |

---

## Animation State Mapping & Playback Stability

The `BossModelRenderer` listens directly to existing `Actor` state without adding a redundant presentation state machine:

| CombatSimulation State | Animation Clip Played | Transition & Loop Details |
| :--- | :--- | :--- |
| `actor.health <= 0` | `Death` | Crossfades in `0.2s`, `THREE.LoopOnce`, `clampWhenFinished = true`. Preserves collapsed corpse on arena floor without replaying. |
| `actor.isCasting` (`"Boss Smash"`) or `animState === "attack_melee"` | `Smash` | Two-handed heavy downward ground slam; one-shot playback during melee strike. |
| `actor.isCasting` (`"Rain of Fire"`) or `animState === "cast"` | `Cast` | Channeling spellcast animation with raised arms; loops during full cast timer. |
| `actor.animState === "get_hit"` | `Hit` | Stagger impact reaction (`LoopOnce`). |
| `actor.animState === "run"` or `velocity.lengthSq() > 0.05` | `Run` | Heavy forward stride locomotion (`LoopRepeat`). |
| Default / Stationary | `Idle` | Breathing combat stance (`LoopRepeat`). |

### Registry-Driven Semantic Resolution & Playback Stability
To prevent micro-stuttering and ensure extensible model mapping:
1. **Registry-Driven Mapping:** `GlbBossModel` maps authoritative simulation states to a semantic role (`death`, `smash`, `cast`, `hit`, `run`, `idle`), resolving the clip primarily through `visual.animationMap[semanticRole]`, falling back to aliases only if unmapped.
2. **Semantic Playback Policies:** Loop behavior (`LoopOnce` vs `LoopRepeat`) is determined directly by the semantic role (e.g. Smash and Hit are always `LoopOnce`, Death clamps, Cast and Locomotion loop), eliminating ambiguity.
3. **Action Deduping:** Maintains a `currentActionRef` tracking the currently playing `THREE.AnimationAction`, bypassing `.reset().play()` if the resolved clip is already active and running.
4. **Decoupled Hooks:** Decouples re-render hooks from raw floating-point velocity components (`velocity.x`, `velocity.z`), preventing per-frame animation restarts.

---

## Fallback Presentation (`ProceduralBossFallback`)

If `infernal-gladiator.glb` is missing, damaged, or fails to fetch over the network:
1. `BossErrorBoundary` catches the load failure gracefully without crashing the WebGL canvas.
2. The renderer seamlessly switches to `<ProceduralBossFallback />`, rendering a multi-part crimson golem with spiked pauldrons, glowing eye visor, and horns.
3. The game remains fully playable: targeting, combat damage, abilities, and victory conditions function normally.

---

## How to Add Another Boss Later (e.g. Level 2 Boss)

1. **Place Asset:** Save the exported GLB model in `public/assets/characters/enemies/bosses/<boss_name>.glb`.
2. **Register Definition:** In `lib/cosmetics/boss-visuals.ts`, add the entry:
   ```ts
   bossRegistry.set("gladiator_captain", {
     id: "gladiator_captain",
     name: "Gladiator Captain",
     modelPath: "/assets/bosses/gladiator-captain.glb",
     scale: 1.1,
     yOffset: 0,
     rotationY: 0,
     color: "#f59e0b",
     fallbackColor: "#78350f",
     animationMap: {
       idle: "Idle",
       run: "Run",
       smash: "Smash",
       cast: "Cast",
       hit: "Hit",
       death: "Death",
     },
   })
   ```
3. **Configure Enemy Data:** In `lib/combat/data/enemies.json`, set `"visualId": "gladiator_captain"` on the Level 2 boss:
   ```json
   {
     "id": "boss_captain",
     "name": "Gladiator Captain",
     "class": "boss",
     "role": "tank",
     "visualId": "gladiator_captain",
     "pos": { "x": 0, "y": 0, "z": -15 },
     "maxHealth": 500
   }
   ```
4. No modifications to `Arena3DCanvas`, `ActorMesh`, or `CombatSimulation` are required.
