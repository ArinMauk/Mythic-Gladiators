"use client"

import React, { useRef, useEffect, useState, useMemo, Component } from "react"
import { useGLTF, useAnimations } from "@react-three/drei"
import * as THREE from "three"
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js"
import { Actor } from "@/lib/combat/actor"
import { BossVisualDefinition, resolveBossVisual } from "@/lib/cosmetics/boss-visuals"

interface BossModelRendererProps {
  actor: Actor
  visualId?: string
  onClick?: (e: any) => void
}

/**
 * High-quality stylized procedural boss fallback.
 * Renders an imposing red raid boss mesh if the GLB is unavailable or fails to load.
 */
export function ProceduralBossFallback({
  actor,
  onClick,
}: {
  actor: Actor
  onClick?: (e: any) => void
}) {
  return (
    <group scale={2.2} onClick={onClick}>
      {/* Massive armored chest */}
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 1.1, 0.6]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Armored Spiked Helm */}
      <mesh position={[0, 2.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Horns / Crown */}
      <mesh position={[-0.26, 2.4, 0]}>
        <coneGeometry args={[0.08, 0.4, 8]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.2} metalness={0.9} />
      </mesh>
      <mesh position={[0.26, 2.4, 0]}>
        <coneGeometry args={[0.08, 0.4, 8]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.2} metalness={0.9} />
      </mesh>

      {/* Fierce glowing eye visor */}
      <mesh position={[0, 2.08, 0.26]}>
        <boxGeometry args={[0.32, 0.08, 0.08]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      {/* Massive Pauldrons */}
      <mesh position={[-0.65, 1.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.4, 0.55]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position={[0.65, 1.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.4, 0.55]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* Heavy Arms */}
      <mesh position={[-0.6, 1.1, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.15, 0.8, 6, 12]} />
        <meshStandardMaterial color="#991b1b" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0.6, 1.1, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.15, 0.8, 6, 12]} />
        <meshStandardMaterial color="#991b1b" roughness={0.5} metalness={0.4} />
      </mesh>

      {/* Heavy Legs */}
      <mesh position={[-0.26, 0.45, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.18, 0.7, 6, 12]} />
        <meshStandardMaterial color="#450a0a" roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh position={[0.26, 0.45, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.18, 0.7, 6, 12]} />
        <meshStandardMaterial color="#450a0a" roughness={0.6} metalness={0.5} />
      </mesh>
    </group>
  )
}

/**
 * GLB loader and skeletal animation player for boss actors.
 */
function GlbBossModel({
  actor,
  visual,
  onClick,
  onError,
}: {
  actor: Actor
  visual: BossVisualDefinition
  onClick?: (e: any) => void
  onError: () => void
}) {
  const group = useRef<THREE.Group>(null)
  const gltf = useGLTF(visual.modelPath)

  // Use SkeletonUtils.clone to correctly rebind the SkinnedMesh and bones
  const clonedScene = useMemo(() => {
    if (!gltf.scene) return null
    return SkeletonUtils.clone(gltf.scene)
  }, [gltf.scene])

  // Sanitize animation clips: lock horizontal root-motion X/Z translations to zero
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
          // Zero out X and Z components in translation keyframes
          for (let i = 0; i < track.values.length; i += 3) {
            track.values[i] = 0 // Lock X
            // track.values[i + 1] preserved (vertical bobbing)
            track.values[i + 2] = 0 // Lock Z
          }
        }
      })
      return clonedClip
    })
  }, [gltf.animations])

  const { actions, names } = useAnimations(sanitizedClips, group)
  const currentActionRef = useRef<THREE.AnimationAction | null>(null)

  // Map boss combat state to corresponding skeletal animation action
  useEffect(() => {
    if (!actions || names.length === 0) return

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

    // 1. Resolve semantic animation role from authoritative combat state
    type BossSemanticRole = "death" | "smash" | "cast" | "hit" | "run" | "idle"
    let semanticRole: BossSemanticRole = "idle"

    if (actor.health <= 0) {
      semanticRole = "death"
    } else if (
      (actor.isCasting && actor.castName?.toLowerCase().includes("smash")) ||
      actor.animState === "attack_melee"
    ) {
      semanticRole = "smash"
    } else if (
      (actor.isCasting && actor.castName?.toLowerCase().includes("rain")) ||
      actor.animState === "cast"
    ) {
      semanticRole = "cast"
    } else if (actor.animState === "get_hit") {
      semanticRole = "hit"
    } else if (
      actor.animState === "run" ||
      Boolean(actor.velocity && (actor.velocity.x * actor.velocity.x + actor.velocity.z * actor.velocity.z > 0.05))
    ) {
      semanticRole = "run"
    } else {
      semanticRole = "idle"
    }

    // 2. Resolve animation clip from visual.animationMap, using aliases as fallback
    let actionToPlay: THREE.AnimationAction | null = null
    const mappedName = visual.animationMap[semanticRole]
    if (mappedName && actions[mappedName]) {
      actionToPlay = actions[mappedName]
    } else {
      const aliasMap: Record<BossSemanticRole, string[]> = {
        death: ["Death", "Die", "death"],
        smash: ["Smash", "Attack", "Melee Attack", "attack_melee"],
        cast: ["Cast", "Spellcast", "cast"],
        hit: ["Hit", "Hit Reaction", "get_hit"],
        run: ["Run", "Walk", "run"],
        idle: ["Idle", "idle"],
      }
      actionToPlay = findAction(aliasMap[semanticRole] || [mappedName])
    }

    // Ultimate fallback if requested clip name wasn't matched
    if (!actionToPlay) {
      actionToPlay =
        actions[visual.animationMap.idle] ||
        findAction(["Idle", "idle"]) ||
        (names.length > 0 ? actions[names[0]] : null)
    }

    if (!actionToPlay) return

    // If the resolved action is already active and playing, do not interrupt/reset it
    if (currentActionRef.current === actionToPlay && actionToPlay.isRunning()) {
      return
    }

    // 3. Configure playback policy strictly based on semantic role
    switch (semanticRole) {
      case "death":
        actionToPlay.setLoop(THREE.LoopOnce, 1)
        actionToPlay.clampWhenFinished = true
        break
      case "smash":
      case "hit":
        actionToPlay.setLoop(THREE.LoopOnce, 1)
        actionToPlay.clampWhenFinished = false
        break
      case "cast":
        // Rain of Fire channels 2.5s while Cast clip is 1.8s -> loop smoothly while casting
        actionToPlay.setLoop(THREE.LoopRepeat, Infinity)
        actionToPlay.clampWhenFinished = false
        break
      case "run":
      case "idle":
      default:
        actionToPlay.setLoop(THREE.LoopRepeat, Infinity)
        actionToPlay.clampWhenFinished = false
        break
    }

    const prevAction = currentActionRef.current
    if (prevAction && prevAction !== actionToPlay) {
      prevAction.fadeOut(0.2)
    }

    actionToPlay.reset().fadeIn(0.2).play()
    currentActionRef.current = actionToPlay
  }, [
    actions,
    names,
    actor.health,
    actor.animState,
    actor.isCasting,
    actor.castName,
    actor.animTimer,
    visual.animationMap,
  ])

  if (!clonedScene) {
    onError()
    return null
  }

  return (
    <group
      ref={group}
      scale={visual.scale}
      position={[0, visual.yOffset, 0]}
      rotation={[0, visual.rotationY, 0]}
      onClick={onClick}
    >
      <primitive object={clonedScene} />
    </group>
  )
}

/**
 * Catch React render errors during Boss GLB loading and fall back gracefully.
 */
class BossErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode; onError?: () => void },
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
    if (this.props.onError) {
      this.props.onError()
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

/**
 * Main BossModelRenderer Component
 * Responsible for rendering boss characters in 3D arena.
 */
export function BossModelRenderer({
  actor,
  visualId,
  onClick,
}: BossModelRendererProps) {
  const resolvedVisualId = actor.visualId || visualId || "infernal_gladiator"
  const visual = useMemo(
    () => resolveBossVisual(resolvedVisualId),
    [resolvedVisualId]
  )

  const [hasError, setHasError] = useState(false)

  if (hasError || !visual.modelPath) {
    return <ProceduralBossFallback actor={actor} onClick={onClick} />
  }

  return (
    <BossErrorBoundary
      fallback={<ProceduralBossFallback actor={actor} onClick={onClick} />}
      onError={() => setHasError(true)}
    >
      <React.Suspense fallback={<ProceduralBossFallback actor={actor} onClick={onClick} />}>
        <GlbBossModel
          actor={actor}
          visual={visual}
          onClick={onClick}
          onError={() => setHasError(true)}
        />
      </React.Suspense>
    </BossErrorBoundary>
  )
}
