# Wiki: Character Visuals & Equipment Artwork (V1)

This document is the authoritative guide to the **V1 Character Visuals, Model Registry, and Equipment Artwork System** in **Mythic-Gladiators**, implemented on the `feature/character-visuals` branch.

---

## 1. V1 Visual Philosophy & Scope

Mythic Gladiators V1 adopts a **fixed class appearance model**:

* **No complex character creators:** There are no facial sliders, hair selectors, body morphs, or runtime modular mesh attachments in this version.
* **Deterministic archetypes:** When an authenticated gladiator is created, the player chooses:
  1. Character Name
  2. Class (one of 8 playable classes)
  3. Body Variant (`male` or `female`)
* **16 Canonical Character Visuals:** Each class possesses exactly one male visual archetype and one female visual archetype:
  * Warrior Male / Female
  * Priest Male / Female
  * Hunter Male / Female
  * Rogue Male / Female
  * Mage Male / Female
  * Warlock Male / Female
  * Paladin Male / Female
  * Shaman Male / Female

---

## 2. Architecture & Service Boundaries

The visual system adheres strictly to the project's separation between **CombatSimulation** (physics/state authority) and **Presentation** (visual rendering):

```mermaid
flowchart TD
  subgraph Auth [Player Selection & Creation]
    UI[CharacterSelectionScreen]
    API[/api/characters]
    DB[(SQLite: characters.cosmetics)]
  end

  subgraph Registry [Centralized Visual Registry]
    CVR[ClassVisualRegistry.resolve]
    Meta[modelPath, scale, color, animationMap]
  end

  subgraph Combat [60 FPS Simulation & R3F Presentation]
    Sim[CombatSimulation / Actor]
    ActorMesh[ActorMesh: Yaw, Position, UI Overlays]
    Renderer[CharacterModelRenderer]
    GLB[GlbCharacterModel / useAnimations]
    Fallback[FallbackHumanoidModel]
  end

  UI -->|bodyVariant: 'male' / 'female'| API
  API --> DB
  DB -->|cosmetics.bodyVariant| Sim
  Sim -->|actor.class + actor.bodyVariant| ActorMesh
  ActorMesh --> Renderer
  Renderer --> CVR
  CVR --> Meta
  Renderer -->|Loads /assets/characters/:class/:variant.glb| GLB
  Renderer -.->|Missing or Offline Asset Graceful Fallback| Fallback
```

### Key Architectural Tenets:
1. **Asset Paths are NEVER stored in SQLite:**
   * SQLite stores only the player's semantic choice: `{"bodyVariant": "female"}`.
   * `ClassVisualRegistry` resolves that semantic choice into the current disk path (e.g. `/assets/characters/mage/female.glb`). Models can be swapped, upgraded, or optimized without database migrations.
2. **CombatSimulation Remains Authoritative:**
   * The 3D model renderer does not run damage formulas, cooldowns, or targeting logic.
   * Animation states (`actor.animState`) are purely a presentation reflection of the underlying simulation.
3. **Graceful Fallbacks Guaranteed:**
   * If an external GLB is missing, corrupted, or pending export, `<CharacterModelRenderer>` seamlessly switches to an enhanced class-tailored low-poly humanoid fallback with appropriate armor silhouettes, class colors, and posture. The arena never crashes.

---

## 3. Class Visual Registry & Asset Mapping

The centralized registry is implemented in `lib/cosmetics/class-visuals.ts`:

| Class | Male Asset Path | Female Asset Path | Primary Archetype |
|---|---|---|---|
| **Warrior** | `/assets/characters/warrior/male.glb` | `/assets/characters/warrior/female.glb` | Heavy plate, gladiator crest, iron pauldrons |
| **Priest** | `/assets/characters/priest/male.glb` | `/assets/characters/priest/female.glb` | Holy cowl, consecrated vestments, linen robes |
| **Hunter** | `/assets/characters/hunter/male.glb` | `/assets/characters/hunter/female.glb` | Ranger leather, studded bracers, scout boots |
| **Rogue** | `/assets/characters/rogue/male.glb` | `/assets/characters/rogue/female.glb` | Shadow hood, dual-dagger wraps, darkened tunic |
| **Mage** | `/assets/characters/mage/male.glb` | `/assets/characters/mage/female.glb` | Arcane mantle, rune embroidery, pointed cowl |
| **Warlock** | `/assets/characters/warlock/male.glb` | `/assets/characters/warlock/female.glb` | Demonology horns, occult robes, shadowed collar |
| **Paladin** | `/assets/characters/paladin/male.glb` | `/assets/characters/paladin/female.glb` | Gilded steel armor, sun-crested visor, golden trim |
| **Shaman** | `/assets/characters/shaman/male.glb` | `/assets/characters/shaman/female.glb` | Elemental headdress, fur-trimmed mantle, totemic beads |

---

## 4. Animation Mapping & Crossfading

The `Actor` finite state machine drives animations through standard semantic state keys. The registry maps these states to standard humanoid animation clips:

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Run: velocity.lengthSq() > 0.05
  Run --> Idle: velocity.lengthSq() <= 0.05
  Idle --> Cast: actor.isCasting
  Run --> Cast: actor.isCasting (stops movement)
  Cast --> Idle: Cast finished or interrupted
  Idle --> Attack_Melee: ability.execute()
  Attack_Melee --> Idle: Melee swing complete
  any_state --> Get_Hit: takeDamage()
  Get_Hit --> Idle: animTimer <= 0
  any_state --> Die: health <= 0
```

### Standard Clip Identifiers:
* `idle` $\rightarrow$ `"Idle"`
* `walk` $\rightarrow$ `"Walk"`
* `run` $\rightarrow$ `"Run"`
* `jump` $\rightarrow$ `"Jump"`
* `attack_melee` $\rightarrow$ `"Attack_Melee"`
* `cast` $\rightarrow$ `"Cast"`
* `get_hit` $\rightarrow$ `"Get_Hit"`
* `die` $\rightarrow$ `"Die"`

---

## 5. 2D Equipment Artwork Pipeline

All inventory and shop equipment use dedicated 2D vector artwork located in `public/assets/items/icons/`:

* `rusted_gladiator_sword.svg`
* `iron_gladiator_helm.svg`
* `iron_breastplate.svg`
* `initiate_staff.svg`
* `acolyte_hood.svg`
* `acolyte_robe.svg`
* `worn_boots.svg`
* `reinforced_gloves.svg`
* `berserker_greaves.svg`
* `champions_greatsword.svg`
* `mythic_gladiator_crown.svg`

### Reusable `<ItemIcon>` Component:
* Renders the transparent 2D icon artwork.
* Implements automatic `onError` handling: if an icon asset is missing or blocked, it gracefully falls back to the corresponding Lucide icon (`Sword`, `Shield`, `Crown`, etc.).

---

## 6. Multiplayer Appearance Synchronization

Remote gladiators in Co-Op and PvP duels synchronize appearance without altering the WebRTC protocol:

```mermaid
sequenceDiagram
  autonumber
  actor Client as Player B (Female Mage)
  participant P2P as WebRTC (PeerJS)
  actor Host as Player A (Host)

  Client->>Host: conn.send({ type: "CLIENT_JOIN", username: "Jaina", class: "mage", bodyVariant: "female" })
  Host->>Host: Store conn.lobbyData with bodyVariant
  Host->>P2P: broadcastLobbyPlayers() with bodyVariant included
  Host->>Host: Spawn remote Actor with bodyVariant: "female"
  Host->>Client: Send "START_MATCH"
  Client->>Client: Instantiate ActorMesh with CharacterModelRenderer(bodyVariant)
  Note over Host,Client: Both peers render each other with correct class and gender models!
```

---

## 7. Asset Provenance & Licensing

* **Asset Manifest:** Recorded in `public/assets/manifest.json`.
* **License:** All 3D character authoring sources (Quaternius) and 2D equipment icon assets are licensed under **CC0 1.0 Universal (Public Domain)**. Full legal deed included in `public/assets/licenses/CC0.txt`.

---

## 8. Manual Asset Preparation Guide (Blender Workflow)

When compiling final production `.glb` character files from Quaternius sources:

1. **Import:** Open Blender 4.x+, import the desired body mesh from *Quaternius Universal Base Characters* (`Male.fbx` or `Female.fbx`).
2. **Dress:** Append the class-specific fantasy armor from *Quaternius Modular Character Outfits - Fantasy* and join meshes to the armature using automatic weights.
3. **Animations:** Append standard animations from *Quaternius Universal Animation Library* (name actions: `Idle`, `Run`, `Walk`, `Attack_Melee`, `Cast`, `Get_Hit`, `Die`).
4. **Export:** Export as a single consolidated `.glb`:
   * Format: `glTF Binary (.glb)`
   * Include: `Selected Objects` (Armature + Meshes)
   * Geometry: `Apply Modifiers`
   * Animation: `Animation`, `NLA Strips`, `Export Deformation Bones Only`
5. **Destination:** Place the resulting file in `public/assets/characters/<class>/<male|female>.glb`.

---

## 9. Scope Deferred to `feature/visible-equipment`

The following features are intentionally out of scope for V1 and will be introduced in subsequent branches:
* Dynamic 3D armor attachment to character skeletal bones.
* Visible weapon mesh swaps (`modelId` and `attachmentPoint` are prepared in `ItemDefinition` metadata).
* Dye systems and cosmetic color customizations.
