"use client"

import React, { useRef, useEffect, useState, useMemo, Component } from "react"
import { useFrame } from "@react-three/fiber"
import { useGLTF, useAnimations } from "@react-three/drei"
import * as THREE from "three"
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js"
import { Actor } from "@/lib/combat/actor"
import { BodyVariant, CharacterVisualDefinition } from "@/lib/cosmetics/types"
import { resolveCharacterVisual } from "@/lib/cosmetics/class-visuals"

interface CharacterModelRendererProps {
  actor: Actor
  bodyVariant?: BodyVariant
  sizeMultiplier?: number
  onClick?: (e: any) => void
}

/**
 * High-quality stylized low-poly humanoid fallback mesh.
 * Renders cleanly when external GLB assets are not present or fail to load.
 */
function FallbackHumanoidModel({
  actor,
  visual,
  sizeMultiplier = 1.0,
  onClick,
}: {
  actor: Actor
  visual: CharacterVisualDefinition
  sizeMultiplier?: number
  onClick?: (e: any) => void
}) {
  const isBoss = actor.class === "boss"
  const isFemale = visual.bodyVariant === "female"
  const baseScale = isBoss ? 2.2 : isFemale ? 0.95 : 1.0
  const totalScale = sizeMultiplier * baseScale

  // Visual archetype differentiation based on class
  const isCaster = actor.class === "priest" || actor.class === "mage" || actor.class === "warlock"
  const isHeavy = actor.class === "warrior" || actor.class === "paladin"
  const isAgile = actor.class === "rogue" || actor.class === "hunter"

  return (
    <group scale={totalScale} onClick={onClick}>
      {/* Torso / Chest Armor / Robes */}
      <mesh position={[0, 1.15, 0]}>
        {isCaster ? (
          // Robe taper
          <cylinderGeometry args={[0.3, 0.45, 1.1, 12]} />
        ) : (
          // Armored Chest plate
          <boxGeometry args={[0.55, 0.75, 0.35]} />
        )}
        <meshStandardMaterial
          color={visual.color}
          roughness={isHeavy ? 0.3 : 0.6}
          metalness={isHeavy ? 0.5 : 0.1}
        />
      </mesh>

      {/* Head / Helm / Hood */}
      <mesh position={[0, 1.75, 0]}>
        {isHeavy ? (
          // Armored helm
          <boxGeometry args={[0.36, 0.38, 0.38]} />
        ) : (
          <sphereGeometry args={[0.22, 16, 16]} />
        )}
        <meshStandardMaterial
          color={visual.fallbackColor}
          roughness={isHeavy ? 0.2 : 0.8}
          metalness={isHeavy ? 0.6 : 0.05}
        />
      </mesh>

      {/* Visor / Face orientation indicator */}
      <mesh position={[0, 1.76, 0.2]}>
        <boxGeometry args={[0.22, 0.08, 0.08]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Pauldrons / Shoulder Guards */}
      {isHeavy && (
        <>
          <mesh position={[-0.38, 1.48, 0]}>
            <boxGeometry args={[0.22, 0.2, 0.28]} />
            <meshStandardMaterial color={visual.fallbackColor} metalness={0.7} roughness={0.2} />
          </mesh>
          <mesh position={[0.38, 1.48, 0]}>
            <boxGeometry args={[0.22, 0.2, 0.28]} />
            <meshStandardMaterial color={visual.fallbackColor} metalness={0.7} roughness={0.2} />
          </mesh>
        </>
      )}

      {/* Arms */}
      <mesh position={[-0.34, 1.05, 0]}>
        <capsuleGeometry args={[0.08, 0.55, 4, 8]} />
        <meshStandardMaterial color={visual.fallbackColor} />
      </mesh>
      <mesh position={[0.34, 1.05, 0]}>
        <capsuleGeometry args={[0.08, 0.55, 4, 8]} />
        <meshStandardMaterial color={visual.fallbackColor} />
      </mesh>

      {/* Legs */}
      {!isCaster && (
        <>
          <mesh position={[-0.16, 0.45, 0]}>
            <capsuleGeometry args={[0.1, 0.65, 4, 8]} />
            <meshStandardMaterial color={visual.fallbackColor} />
          </mesh>
          <mesh position={[0.16, 0.45, 0]}>
            <capsuleGeometry args={[0.1, 0.65, 4, 8]} />
            <meshStandardMaterial color={visual.fallbackColor} />
          </mesh>
        </>
      )}

      {/* Boss Extra Eyes & Glowing Spikes */}
      {isBoss && (
        <>
          <mesh position={[-0.12, 1.82, 0.22]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          <mesh position={[0.12, 1.82, 0.22]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          {/* Horns */}
          <mesh position={[-0.24, 2.05, -0.05]} rotation={[0, 0, -0.4]}>
            <coneGeometry args={[0.08, 0.35, 8]} />
            <meshStandardMaterial color="#18181b" />
          </mesh>
          <mesh position={[0.24, 2.05, -0.05]} rotation={[0, 0, 0.4]}>
            <coneGeometry args={[0.08, 0.35, 8]} />
            <meshStandardMaterial color="#18181b" />
          </mesh>
        </>
      )}
    </group>
  )
}

/**
 * GLB Loader component that loads the actual rigged character model and applies animations.
 */
function GlbCharacterModel({
  actor,
  visual,
  sizeMultiplier = 1.0,
  onClick,
  onError,
}: {
  actor: Actor
  visual: CharacterVisualDefinition
  sizeMultiplier?: number
  onClick?: (e: any) => void
  onError: () => void
}) {
  const group = useRef<THREE.Group>(null)
  const gltf = useGLTF(visual.modelPath)

  // Use SkeletonUtils.clone to correctly rebind SkinnedMesh and bones
  const clonedScene = useMemo(() => {
    if (!gltf.scene) return null
    return SkeletonUtils.clone(gltf.scene)
  }, [gltf.scene])

  // Sanitize animation clips: strip horizontal root-motion X/Z translations from Root/Hips
  const sanitizedClips = useMemo(() => {
    if (!gltf.animations) return []
    return gltf.animations.map((clip) => {
      const clonedClip = clip.clone()
      clonedClip.tracks.forEach((track) => {
        const lowerName = track.name.toLowerCase()
        if (
          track.name.endsWith(".position") &&
          (lowerName.includes("root") || lowerName.includes("hip") || lowerName.includes("armature"))
        ) {
          // Zero out X and Z components in translation keyframes to eliminate root motion
          for (let i = 0; i < track.values.length; i += 3) {
            track.values[i] = 0 // Lock horizontal X
            // track.values[i + 1] preserved (vertical Y bobbing)
            track.values[i + 2] = 0 // Lock horizontal Z
          }
        }
      })
      return clonedClip
    })
  }, [gltf.animations])

  const { actions, names } = useAnimations(sanitizedClips, group)
  const currentActionRef = useRef<THREE.AnimationAction | null>(null)

  // Manage crossfading animation clips matching actor.animState
  useEffect(() => {
    if (!actions || names.length === 0) return

    const targetKey = actor.animState || "idle"
    let actionToPlay: THREE.AnimationAction | null = null

    // Helper to find action matching any alias
    const findAction = (aliases: string[]) => {
      for (const alias of aliases) {
        if (actions[alias]) return actions[alias]
        const match = names.find(
          (n) => n.toLowerCase().replace(/[\s_-]/g, "") === alias.toLowerCase().replace(/[\s_-]/g, "")
        )
        if (match && actions[match]) return actions[match]
      }
      return null
    }

    if (targetKey === "run" || targetKey === "walk") {
      actionToPlay = findAction(["Run", "Walk", "run", "walk"])
    } else if (targetKey === "idle") {
      actionToPlay = findAction(["Idle", "idle"])
    } else if (targetKey === "cast") {
      actionToPlay = findAction(["Cast", "cast", "Spellcast"])
    } else if (targetKey === "attack_melee") {
      actionToPlay = findAction(["Melee Attack", "Attack_Melee", "Attack", "attack"])
    } else if (targetKey === "die") {
      actionToPlay = findAction(["Death", "Die", "death", "die"])
    } else if (targetKey === "get_hit") {
      actionToPlay = findAction(["Hit Reaction", "Get_Hit", "Hit", "hit"])
    }

    if (!actionToPlay) {
      const mapped = visual.animationMap[targetKey]
      if (mapped && actions[mapped]) {
        actionToPlay = actions[mapped]
      } else {
        actionToPlay = findAction(["Idle", "idle"]) || (names.length > 0 ? actions[names[0]] : null)
      }
    }

    if (!actionToPlay) return

    if (currentActionRef.current === actionToPlay && actionToPlay.isRunning()) {
      return
    }

    if (targetKey === "die") {
      actionToPlay.setLoop(THREE.LoopOnce, 1)
      actionToPlay.clampWhenFinished = true
    } else if (targetKey === "get_hit" || targetKey === "attack_melee") {
      actionToPlay.setLoop(THREE.LoopOnce, 1)
      actionToPlay.clampWhenFinished = false
    } else {
      actionToPlay.setLoop(THREE.LoopRepeat, Infinity)
      actionToPlay.clampWhenFinished = false
    }

    const prevAction = currentActionRef.current
    if (prevAction && prevAction !== actionToPlay) {
      prevAction.fadeOut(0.2)
    }

    actionToPlay.reset().fadeIn(0.2).play()
    currentActionRef.current = actionToPlay
  }, [actions, names, actor.animState, visual.animationMap])

  if (!clonedScene) {
    onError()
    return null
  }

  const effectiveScale = sizeMultiplier * visual.scale

  return (
    <group
      ref={group}
      scale={effectiveScale}
      position={[0, visual.yOffset, 0]}
      rotation={[0, visual.rotationY, 0]}
      onClick={onClick}
    >
      <primitive object={clonedScene} />
    </group>
  )
}

/**
 * Catch React render errors during GLB loading and fall back gracefully.
 */
class GlbErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: any) {
    // Suppress console spam for expected missing GLB files in test/offline environments
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

/**
 * Main CharacterModelRenderer Component
 * Integrates directly inside ActorMesh, replacing the primitive capsule.
 */
export function CharacterModelRenderer({
  actor,
  bodyVariant,
  sizeMultiplier = 1.0,
  onClick,
}: CharacterModelRendererProps) {
  const variant = actor.bodyVariant || bodyVariant || "male"
  const visual = useMemo(
    () => resolveCharacterVisual(actor.class, variant),
    [actor.class, variant]
  )

  const [hasGlbError, setHasGlbError] = useState(false)

  // Boss actors or definitions without modelPath use procedural presentation directly
  if (actor.class === "boss" || !visual.modelPath || hasGlbError) {
    return (
      <FallbackHumanoidModel
        actor={actor}
        visual={visual}
        sizeMultiplier={sizeMultiplier}
        onClick={onClick}
      />
    )
  }

  return (
    <GlbErrorBoundary
      fallback={
        <FallbackHumanoidModel
          actor={actor}
          visual={visual}
          sizeMultiplier={sizeMultiplier}
          onClick={onClick}
        />
      }
    >
      <React.Suspense
        fallback={
          <FallbackHumanoidModel
            actor={actor}
            visual={visual}
            sizeMultiplier={sizeMultiplier}
            onClick={onClick}
          />
        }
      >
        <GlbCharacterModel
          actor={actor}
          visual={visual}
          sizeMultiplier={sizeMultiplier}
          onClick={onClick}
          onError={() => setHasGlbError(true)}
        />
      </React.Suspense>
    </GlbErrorBoundary>
  )
}
