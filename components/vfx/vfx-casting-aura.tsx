"use client"

import React, { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { Actor } from "@/lib/combat/actor"
import { resolveVfx } from "@/lib/vfx/registry"

interface VfxCastingAuraProps {
  actor: Actor
  sizeMultiplier?: number
}

export function VfxCastingAura({ actor, sizeMultiplier = 1.0 }: VfxCastingAuraProps) {
  const outerRingRef = useRef<THREE.Mesh>(null)
  const innerRingRef = useRef<THREE.Mesh>(null)
  const fillRef = useRef<THREE.Mesh>(null)
  const motesGroupRef = useRef<THREE.Group>(null)

  const vfxDef = useMemo(() => resolveVfx(actor.castVfxId), [actor.castVfxId])
  const cConf = vfxDef.cast || {
    glowColor: "#fbbf24",
    handMotesColor: "#fef08a",
  }

  const radius = sizeMultiplier * 1.35

  // Pre-generate 6 ascending casting motes
  const motes = useMemo(() => {
    return Array.from({ length: 6 }).map((_, i) => {
      const angle = (i / 6) * Math.PI * 2
      const dist = (0.4 + Math.random() * 0.4) * radius
      return {
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        speed: 1.2 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        heightOffset: Math.random() * 0.8,
      }
    })
  }, [radius])

  useFrame((state) => {
    if (!actor.isCasting || actor.castTimeTotal <= 0) return

    const t = state.clock.getElapsedTime()
    const progress = Math.min(1 - actor.castTimeRemaining / actor.castTimeTotal, 1.0)

    // Accelerating pulse towards cast release
    const pulseFreq = 8 + progress * 10
    const pulse = 0.35 + Math.sin(t * pulseFreq) * (0.15 + progress * 0.2)

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 1.2
      if (outerRingRef.current.material) {
        ;(outerRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0.6 + progress * 0.3
      }
    }

    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 1.8
      if (innerRingRef.current.material) {
        ;(innerRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0.4 + progress * 0.4
      }
    }

    if (fillRef.current && fillRef.current.material) {
      ;(fillRef.current.material as THREE.MeshBasicMaterial).opacity = pulse
    }

    // Gentle upward rising motes around the caster
    if (motesGroupRef.current) {
      motesGroupRef.current.children.forEach((child, idx) => {
        const mote = motes[idx]
        if (!mote) return
        const y = ((t * mote.speed + mote.phase) % 1.8) + 0.1
        const fade = Math.sin((y / 1.8) * Math.PI)
        child.position.set(mote.x, y, mote.z)
        const meshChild = child as THREE.Mesh
        if (meshChild.material) {
          ;(meshChild.material as THREE.MeshBasicMaterial).opacity = fade * (0.5 + progress * 0.5)
        }
      })
    }
  })

  if (!actor.isCasting || actor.health <= 0) {
    return null
  }

  return (
    <group position={[0, 0.025, 0]}>
      {/* 1. Outer Rotating Runic Casting Ring */}
      <mesh ref={outerRingRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.9, radius, 36]} />
        <meshBasicMaterial
          color={cConf.glowColor}
          transparent
          opacity={0.7}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Inner Counter-Rotating Concentric Accent Ring */}
      <mesh ref={innerRingRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.55, radius * 0.62, 24]} />
        <meshBasicMaterial
          color={cConf.handMotesColor || cConf.glowColor}
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3. Pulsing Inner Magic Disc */}
      <mesh ref={fillRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
        <circleGeometry args={[radius * 0.55, 32]} />
        <meshBasicMaterial
          color={cConf.glowColor}
          transparent
          opacity={0.3}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 4. Rising Magic Casting Motes */}
      <group ref={motesGroupRef}>
        {motes.map((_, idx) => (
          <mesh key={idx}>
            <sphereGeometry args={[0.04 * sizeMultiplier, 8, 8]} />
            <meshBasicMaterial
              color={cConf.handMotesColor || cConf.glowColor}
              transparent
              opacity={0.6}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}
