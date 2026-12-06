"use client"

import React, { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { VisualEffect } from "@/lib/combat/types"
import { resolveVfx } from "@/lib/vfx/registry"

interface VfxImpactRendererProps {
  effect: VisualEffect
}

export function VfxImpactRenderer({ effect }: VfxImpactRendererProps) {
  const groupRef = useRef<THREE.Group>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const beamRef = useRef<THREE.Mesh>(null)
  const particlesRef = useRef<THREE.Group>(null)

  const vfxDef = useMemo(() => resolveVfx(effect.vfxId), [effect.vfxId])
  const iConf = vfxDef.impact || {
    ringColor: effect.color,
    ringRadius: effect.size * 1.5,
    burstColor: effect.color,
    particleCount: 8,
    duration: effect.duration,
  }

  // Precompute random burst directions for lightweight particles
  const particleDirs = useMemo(() => {
    const count = iConf.particleCount || 8
    return Array.from({ length: count }).map((_, i) => {
      const angle = (i / count) * Math.PI * 2
      const elevation = (Math.random() - 0.2) * 1.2
      return new THREE.Vector3(
        Math.cos(angle) * (0.8 + Math.random() * 0.4),
        elevation,
        Math.sin(angle) * (0.8 + Math.random() * 0.4)
      ).normalize()
    })
  }, [iConf.particleCount])

  useFrame(() => {
    if (!groupRef.current) return
    const progress = Math.min(effect.elapsed / effect.duration, 1.0)
    const fade = Math.max(1 - progress, 0)

    // Expand shockwave ring
    if (ringRef.current) {
      const scale = 0.2 + progress * (iConf.ringRadius || 1.5)
      ringRef.current.scale.set(scale, scale, 1)
      if (ringRef.current.material) {
        ;(ringRef.current.material as THREE.MeshBasicMaterial).opacity = 0.8 * fade
      }
    }

    // Holy beam fade
    if (beamRef.current) {
      if (beamRef.current.material) {
        ;(beamRef.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * fade
      }
    }

    // Expand particles outward
    if (particlesRef.current) {
      particlesRef.current.children.forEach((child, idx) => {
        const dir = particleDirs[idx]
        if (!dir) return
        const speed = iConf.hasGroundDebris ? 1.8 : 2.5
        const dist = progress * speed

        if (effect.vfxId === "priest_heal") {
          // Healing motes gently rise upward
          child.position.set(dir.x * 0.6, progress * 2.2, dir.z * 0.6)
        } else if (effect.vfxId === "shaman_lightning") {
          // Electric discharge sparks jittering outwards
          const electricJitter = Math.sin(progress * 30 + idx * 4) * 0.12
          child.position.set(
            dir.x * dist + electricJitter,
            dir.y * dist + 0.2 + electricJitter,
            dir.z * dist + electricJitter
          )
        } else if (iConf.hasGroundDebris) {
          // Dust shockwave stays low to ground
          child.position.set(dir.x * dist, Math.max(dir.y * dist * 0.3, 0.05), dir.z * dist)
        } else {
          // General 3D burst
          child.position.set(dir.x * dist, dir.y * dist + 0.2, dir.z * dist)
        }

        const meshChild = child as THREE.Mesh
        if (meshChild.material) {
          ;(meshChild.material as THREE.MeshBasicMaterial).opacity = fade
        }
      })
    }
  })

  // Handle standard ground AOE effects
  if (effect.type === "aoe") {
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[effect.position.x, 0.04, effect.position.z]}>
        <circleGeometry args={[effect.size, 32]} />
        <meshBasicMaterial
          color={effect.color}
          transparent
          opacity={0.3 * (1 - effect.elapsed / effect.duration)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
    )
  }

  return (
    <group ref={groupRef} position={effect.position}>
      {/* 1. Ground Expanding Shockwave Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.8, 1.0, 32]} />
        <meshBasicMaterial
          color={iConf.ringColor}
          transparent
          opacity={0.8}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Optional Vertical Pillar of Holy Light (Smite) */}
      {iConf.hasVerticalBeam && (
        <mesh ref={beamRef} position={[0, 3.5, 0]}>
          <cylinderGeometry args={[0.25, 0.45, 7.0, 16]} />
          <meshBasicMaterial
            color={iConf.beamColor || "#ffffff"}
            transparent
            opacity={0.7}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}

      {/* 3. Dispersing Particle Sparks / Debris */}
      <group ref={particlesRef}>
        {particleDirs.map((_, idx) => (
          <mesh key={idx}>
            <sphereGeometry args={[effect.vfxId === "priest_heal" ? 0.08 : 0.06, 8, 8]} />
            <meshBasicMaterial
              color={iConf.burstColor}
              transparent
              opacity={1}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}
