# Arena Visual Pipeline & Environment Architecture

## Overview

The Arena Visual system in **Mythic Gladiators** replaces primitive procedural wireframe arenas with lightweight, low-poly 3D environments (`level-1.glb`) rendered via React Three Fiber (Three.js / `@react-three/drei`).

A fundamental design tenet is the strict separation between **gameplay-authoritative simulation** and **visual presentation**:

```mermaid
flowchart TD
    LevelConfig["Level Configuration (enemies.json)"]
    LevelConfig -->|"obstacles: [p1..p4]"| SimCollision["CombatSimulation Obstacles<br/>(Authoritative Physics, Movement & LOS)"]
    LevelConfig -->|"selectedLevel: 'level-1'"| ArenaReg["ArenaVisualRegistry.resolve('level-1')"]

    ArenaReg -->|"modelPath: /assets/arenas/level-1.glb<br/>hasVisualObstacles: true"| EnvRenderer["ArenaEnvironmentRenderer<br/>(Three.js GLB)"]
    
    EnvRenderer -->|"Loaded successfully"| ThreeScene["3D Low-Poly Colosseum Mesh"]
    EnvRenderer -.->|"Visual Pillars Rendered"| SuppressProc["Suppress Duplicate Procedural Cylinders"]
    
    EnvRenderer -->|"Error / Asset Missing"| ProcFallback["ProceduralArenaFallback<br/>(Circle Floor + 12 Boundary Columns + Procedural Pillars)"]
```

---

## Architecture Boundaries

### 1. Gameplay Collision vs. Visual Geometry
* **Authoritative Obstacles:** All obstacle collision resolution, projectile raycasting, and line-of-sight checks are evaluated inside `lib/combat/simulation.ts` using the obstacle definitions from `lib/combat/data/enemies.json`.
* **Zero Automated Mesh Colliders:** GLB vertex meshes are never queried at runtime for collision detection. This guarantees that complex 3D meshes cannot introduce physics clipping bugs, camera desyncs, or CPU bottlenecks.
* **Pillar Alignment Guarantee:** In Level 1, the four collision pillars in `enemies.json` are situated at:
  * Northwest: `(-12.0, -8.0)`
  * Northeast: `(12.0, -8.0)`
  * Southwest: `(-12.0, 8.0)`
  * Southeast: `(12.0, 8.0)`
  The Blender asset `public/assets/arenas/level-1.glb` aligns exactly with these coordinates:
  * `Mesh "Pillar_NW"`: Centroid = `[-12.00, 3.25, -8.00]`, Size = `[3.0, 6.5, 3.0]`
  * `Mesh "Pillar_NE"`: Centroid = `[12.00, 3.25, -8.00]`, Size = `[3.0, 6.5, 3.0]`
  * `Mesh "Pillar_SW"`: Centroid = `[-12.00, 3.25, 8.00]`, Size = `[3.0, 6.5, 3.0]`
  * `Mesh "Pillar_SE"`: Centroid = `[12.00, 3.25, 8.00]`, Size = `[3.0, 6.5, 3.0]`
* **Duplicate Geometry Suppression:** When `visual.hasVisualObstacles === true` and the GLB renders successfully, `ObstacleMesh` does not render duplicate procedural cylinder meshes. If the GLB fails to load or for levels where `hasVisualObstacles === false`, `ObstacleMesh` dynamically renders the procedural cylinders so obstacles are always visible to players.

---

## Arena Visual Registry (`lib/arena/`)

The registry maps level identifiers to visual asset paths and rendering parameters without hardcoding them in canvas components:

```ts
export interface ArenaVisualDefinition {
  id: string
  name: string
  modelPath: string
  scale: number
  yOffset: number
  rotationY: number
  hasVisualObstacles: boolean
  lighting?: {
    ambientColor?: string
    ambientIntensity?: number
    sunColor?: string
    sunIntensity?: number
    sunPosition?: [number, number, number]
  }
}
```

### Registered Environments
| Level ID | Asset Path | Scale | Obstacles Mode | Lighting |
| :--- | :--- | :--- | :--- | :--- |
| `level-1` | `/assets/arenas/level-1.glb` | `1.0` | `hasVisualObstacles: true` | Directional `1.6`, Ambient `0.9` |
| `level-2` | `/assets/arenas/level-2.glb` | `1.0` | `hasVisualObstacles: false` (procedural fallback until GLB) | Directional `1.4`, Ambient `0.8` |
| `*` (fallback) | `/assets/arenas/<id>.glb` | `1.0` | `hasVisualObstacles: false` | Default Arena Lighting |

---

## Lighting & Shadow Performance Budget

1. **Hemisphere Light:** Uniform ambient clarity (`skyColor: "#384050"`, `groundColor: "#15161e"`, `intensity: 1.1`).
2. **Key Directional Light:** Positioned at `[18, 30, 18]`, intensity `1.6`, with a compact $42\text{m}$ orthographic shadow camera matching the arena floor.
3. **Selective Mesh Shadows:**
   * Floors and grounds: `receiveShadow = true`, `castShadow = false`.
   * Main pillars and gates: `receiveShadow = true`, `castShadow = true`.
   * Banners, spectator stands, perimeter barrels: `receiveShadow = true`, `castShadow = false`.
4. **No Real-Time Point Light Spam:** Perimeter torches and braziers rely on emissive materials rather than dozens of active Three.js point lights.

---

## Blender Coordinate & Asset Authoring Requirements

When modeling new arena GLB assets for future levels in Blender:

1. **Origin & Center:** World origin `(0, 0, 0)` must correspond to the dead center of the arena floor.
2. **Combat Surface Elevation:** The flat combat floor must sit at $Y = 0.00$.
3. **Playable Radius:** The combat surface diameter should be at least $80\text{m}$ ($R = 40\text{m}$) to accommodate the gladiator movement boundary clamped at $R \le 38\text{m}$.
4. **Pillar Centroids:** If the arena model contains built-in physical pillars, their centroid $(X, Z)$ coordinates in Blender must match the corresponding obstacle positions in `lib/combat/data/enemies.json`.
5. **Scale & Units:** Export with Blender Metric units (`1.0 Unit = 1 Meter`).
6. **Export Preset:** Use `glTF Binary (.glb)` with textures embedded and geometry normals preserved.

---

## How to Add Level 2 Arena Later

1. Place the exported GLB file at `public/assets/arenas/level-2.glb`.
2. In `lib/arena/arena-visuals.ts`, update `level-2`:
   ```ts
   arenaRegistry.set("level-2", {
     id: "level-2",
     name: "Trial of Champions",
     modelPath: "/assets/arenas/level-2.glb",
     scale: 1.0,
     yOffset: 0,
     rotationY: 0,
     hasVisualObstacles: true, // Switch to true once pillars are modeled in the GLB
     lighting: {
       ambientColor: "#ffffff",
       ambientIntensity: 0.85,
       sunColor: "#fde68a",
       sunIntensity: 1.5,
       sunPosition: [15, 28, 15],
     },
   })
   ```
3. No changes to `Arena3DCanvas` or `CombatSimulation` are required.

---

## Boss Visual Safeguard

In `lib/cosmetics/class-visuals.ts`, `actor.class === "boss"` is explicitly intercepted and assigned a dedicated `boss_procedural` visual definition with an empty `modelPath`. This completely prevents boss actors from accidentally defaulting to `warrior_male` or loading a playable gladiator GLB.

Dedicated boss 3D models and animation rigs will be integrated in branch `feature/boss-visuals`.
