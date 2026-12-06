"use client"

import React, { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { DangerZone } from "@/lib/combat/simulation"
import { resolveVfx } from "@/lib/vfx/registry"

interface VfxGroundTelegraphProps {
  zone: DangerZone
}

export function VfxGroundTelegraph({ zone }: VfxGroundTelegraphProps) {
  const ringRef = useRef<THREE.Mesh>(null)
  const innerRingRef = useRef<THREE.Mesh>(null)
  const fillRef = useRef<THREE.Mesh>(null)
  const meteorRef = useRef<THREE.Group>(null)

  const vfxDef = useMemo(() => resolveVfx(zone.vfxId || "boss_rain_of_fire"), [zone.vfxId])
  const gConf = vfxDef.ground || {
    ringColor: "#ef4444",
    fillColor: "#b91c1c",
    pulseSpeed: 6,
    hasFallingMeteor: true,
    meteorColor: "#f97316",
    meteorHeight: 12,
  }

  useFrame((state) => {
    const progress = Math.min(zone.elapsed / zone.duration, 1.0)
    const t = state.clock.getElapsedTime()

    // Pulse rate accelerates as impact approaches
    const pulseFreq = gConf.pulseSpeed + progress * 10
    const pulse = 0.2 + Math.abs(Math.sin(t * pulseFreq)) * 0.25

    if (fillRef.current && fillRef.current.material) {
      ;(fillRef.current.material as THREE.MeshBasicMaterial).opacity = pulse
    }

    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = t * 0.75
      if (innerRingRef.current.material) {
        ;(innerRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0.4 + pulse * 0.5
      }
    }

    // Meteor descent during final 0.75 seconds before impact
    if (gConf.hasFallingMeteor && meteorRef.current) {
      const remainingTime = Math.max(zone.duration - zone.elapsed, 0)
      if (remainingTime <= 0.75) {
        const fallProgress = 1 - remainingTime / 0.75 // 0 -> 1
        const meteorY = (gConf.meteorHeight || 12) * (1 - fallProgress)
        meteorRef.current.position.set(0, meteorY, 0)
        meteorRef.current.rotation.y = t * 6
        meteorRef.current.rotation.z = Math.sin(t * 10) * 0.15
        meteorRef.current.visible = true
      } else {
        meteorRef.current.visible = false
      }
    }
  })

  return (
    <group position={[zone.position.x, 0, zone.position.z]}>
      {/* 1. Authoritative Outer Danger Ring (sharp, highly readable perimeter) */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[zone.radius - 0.15, zone.radius, 48]} />
        <meshBasicMaterial
          color={gConf.ringColor}
          transparent
          opacity={0.85}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Inner Rotating Accent Ring for tactical depth */}
      <mesh ref={innerRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
        <ringGeometry args={[zone.radius * 0.55, zone.radius * 0.6, 24]} />
        <meshBasicMaterial
          color={gConf.ringColor}
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3. Inner Pulsing Danger Fill */}
      <mesh ref={fillRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <circleGeometry args={[zone.radius - 0.15, 32]} />
        <meshBasicMaterial
          color={gConf.fillColor}
          transparent
          opacity={0.25}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3. Falling Fiery Meteor (Final countdown impact visual) */}
      {gConf.hasFallingMeteor && (
        <group ref={meteorRef} visible={false}>
          {/* Meteor Core */}
          <mesh>
            <sphereGeometry args={[0.45, 16, 16]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>
          {/* Fiery Outer Aura */}
          <mesh>
            <sphereGeometry args={[0.75, 16, 16]} />
            <meshBasicMaterial
              color={gConf.meteorColor || "#f97316"}
              transparent
              opacity={0.6}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          {/* Trailing fiery ember tail */}
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.1, 0.5, 1.4, 8]} />
            <meshBasicMaterial
              color="#dc2626"
              transparent
              opacity={0.7}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}
    </group>
  )
}
