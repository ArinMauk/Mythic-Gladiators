"use client"

import React, { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { Projectile } from "@/lib/combat/projectile"
import { resolveVfx } from "@/lib/vfx/registry"
import { LightningArc } from "./vfx-lightning-arc"

interface VfxProjectileRendererProps {
  proj: Projectile
}

export function VfxProjectileRenderer({ proj }: VfxProjectileRendererProps) {
  const groupRef = useRef<THREE.Group>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const glowRef = useRef<THREE.Mesh>(null)
  const trailGroupRef = useRef<THREE.Group>(null)
  const previousPosition = useRef<THREE.Vector3>(proj.position.clone())

  const vfxDef = useMemo(() => resolveVfx(proj.vfxId), [proj.vfxId])
  const pConf = vfxDef.projectile || {
    coreColor: proj.color || "#ffffff",
    glowColor: proj.color || "#f97316",
    coreSize: proj.size || 0.2,
    glowSize: (proj.size || 0.2) * 1.8,
    trailColor: proj.color || "#ea580c",
    trailCount: 4,
    pulseSpeed: 16,
    shape: "orb" as const,
  }

  // Generate fixed trail offsets for lightweight local trailing motes
  const trailOffsets = useMemo(() => {
    return Array.from({ length: pConf.trailCount }).map((_, i) => {
      const dist = (i + 1) * 0.25
      return { dist, scale: 1 - i * 0.18, phase: i * 1.2 }
    })
  }, [pConf.trailCount])

  useFrame((state) => {
    if (!groupRef.current) return

    // Track actual movement direction from recent coordinate changes
    const currentPos = proj.position
    const movement = new THREE.Vector3().subVectors(currentPos, previousPosition.current)

    groupRef.current.position.copy(currentPos)

    // Orient along real velocity vector if moving, or toward target if stationary / just spawned
    if (movement.lengthSq() > 0.0001) {
      groupRef.current.lookAt(currentPos.clone().add(movement))
      previousPosition.current.copy(currentPos)
    } else if (proj.target && proj.target.position) {
      const torsoHeight = proj.target.class === "boss" ? 2.5 : 1.0
      groupRef.current.lookAt(proj.target.position.clone().add(new THREE.Vector3(0, torsoHeight, 0)))
    }

    const t = state.clock.getElapsedTime()
    const pulseSpeed = pConf.pulseSpeed || 14
    const pulse = 1 + Math.sin(t * pulseSpeed) * 0.15

    if (glowRef.current) {
      glowRef.current.scale.setScalar(pulse)
    }

    if (pConf.shape === "shadow_orb" && coreRef.current) {
      // Swirling shadow wisps
      coreRef.current.rotation.x = t * 6
      coreRef.current.rotation.y = t * 8
    } else if (pConf.shape === "holy_star" && coreRef.current) {
      coreRef.current.rotation.z = t * 4
    } else if (pConf.shape === "lightning" && coreRef.current) {
      // Rapid electric spindle spin and jagged twitch
      coreRef.current.rotation.z = t * 30
      coreRef.current.rotation.x = Math.sin(t * 40) * 0.3
    }

    // Update trailing embers/motes behind the projectile's movement vector (local +Z)
    if (trailGroupRef.current) {
      const isLightning = pConf.shape === "lightning"

      trailGroupRef.current.children.forEach((child, idx) => {
        const offset = trailOffsets[idx]
        if (!offset) return
        const jitterX = isLightning
          ? (Math.sin(t * 40 + offset.phase) + Math.cos(t * 30 + idx)) * 0.12
          : Math.sin(t * 15 + offset.phase) * 0.08
        const jitterY = isLightning
          ? (Math.cos(t * 45 + offset.phase) + Math.sin(t * 35 + idx)) * 0.12
          : Math.cos(t * 15 + offset.phase) * 0.08
        const jitterZ = isLightning ? Math.sin(t * 30 + idx) * 0.08 : 0

        // Trail extends along local -Z directly behind the projectile's motion vector
        child.position.set(jitterX, jitterY, -offset.dist + jitterZ)
      })
    }
  })

  return (
    <group ref={groupRef} position={proj.position}>
      {/* 0. Procedural Crackling Lightning Arc (Electric Spells) */}
      {pConf.shape === "lightning" && (
        <LightningArc
          start={new THREE.Vector3(0, 0, 1.4)}
          end={new THREE.Vector3(0, 0, -0.4)}
          color={pConf.coreColor}
          glowColor={pConf.glowColor}
        />
      )}

      {/* 1. Emissive Center Core */}
      <mesh ref={coreRef}>
        {pConf.shape === "holy_star" ? (
          <octahedronGeometry args={[pConf.coreSize * 1.1, 0]} />
        ) : pConf.shape === "shadow_orb" ? (
          <dodecahedronGeometry args={[pConf.coreSize, 0]} />
        ) : pConf.shape === "lightning" ? (
          <octahedronGeometry args={[pConf.coreSize * 1.25, 0]} />
        ) : pConf.shape === "arrow" ? (
          <coneGeometry args={[pConf.coreSize * 0.5, pConf.coreSize * 2.0, 8]} />
        ) : (
          <sphereGeometry args={[pConf.coreSize, 16, 16]} />
        )}
        <meshBasicMaterial color={pConf.coreColor} />
      </mesh>

      {/* 2. Soft Outer Glowing Aura */}
      <mesh ref={glowRef}>
        {pConf.shape === "lightning" ? (
          <sphereGeometry args={[pConf.glowSize, 12, 12]} />
        ) : (
          <sphereGeometry args={[pConf.glowSize, 16, 16]} />
        )}
        <meshBasicMaterial
          color={pConf.glowColor}
          transparent
          opacity={0.45}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* 3. Trailing Motes / Embers */}
      <group ref={trailGroupRef}>
        {trailOffsets.map((off, idx) => (
          <mesh key={idx} scale={off.scale}>
            <sphereGeometry args={[pConf.coreSize * 0.45, 8, 8]} />
            <meshBasicMaterial
              color={pConf.trailColor}
              transparent
              opacity={0.5 * off.scale}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}
