"use client"

import React, { useRef, useEffect, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

interface LightningArcProps {
  start?: THREE.Vector3
  end?: THREE.Vector3
  color?: string
  glowColor?: string
  segments?: number
  jitter?: number
}

/**
 * Lightweight procedural electric arc for Lightning spells.
 * Generates an intensely bright core line and secondary crackling branch,
 * updating intermediate offsets at high frequency to simulate electric discharge.
 */
export function LightningArc({
  start = new THREE.Vector3(0, 0, 1.4),
  end = new THREE.Vector3(0, 0, -0.4),
  color = "#ffffff",
  glowColor = "#38bdf8",
  segments = 7,
  jitter = 0.18,
}: LightningArcProps) {
  // Pre-allocate point arrays to avoid GC allocations during 60 FPS animation
  const mainPoints = useMemo(() => {
    return Array.from({ length: segments + 1 }, () => new THREE.Vector3())
  }, [segments])

  const branchPoints = useMemo(() => {
    return Array.from({ length: 4 }, () => new THREE.Vector3())
  }, [])

  // Create Three.js Line objects with AdditiveBlending
  const { mainLine, branchLine } = useMemo(() => {
    const mainGeom = new THREE.BufferGeometry().setFromPoints(mainPoints)
    const mainMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const mLine = new THREE.Line(mainGeom, mainMat)

    const branchGeom = new THREE.BufferGeometry().setFromPoints(branchPoints)
    const branchMat = new THREE.LineBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const bLine = new THREE.Line(branchGeom, branchMat)

    return { mainLine: mLine, branchLine: bLine }
  }, [color, glowColor, mainPoints, branchPoints])

  // Dispose geometries and materials on unmount
  useEffect(() => {
    return () => {
      mainLine.geometry.dispose()
      ;(mainLine.material as THREE.Material).dispose()
      branchLine.geometry.dispose()
      ;(branchLine.material as THREE.Material).dispose()
    }
  }, [mainLine, branchLine])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()

    // 1. Update procedural main arc intermediate vertices
    const count = mainPoints.length
    for (let i = 0; i < count; i++) {
      const alpha = i / (count - 1)
      mainPoints[i].lerpVectors(start, end, alpha)

      // Jitter intermediate points perpendicular to flight axis
      if (i > 0 && i < count - 1) {
        const noiseX = (Math.sin(t * 50 + i * 17) + (Math.random() - 0.5) * 0.8) * jitter
        const noiseY = (Math.cos(t * 45 + i * 13) + (Math.random() - 0.5) * 0.8) * jitter
        mainPoints[i].x += noiseX
        mainPoints[i].y += noiseY
      }
    }
    mainLine.geometry.setFromPoints(mainPoints)

    // 2. Secondary electric branch branching off midway
    const midIdx = Math.floor(count / 2)
    const branchOrigin = mainPoints[midIdx]
    branchPoints[0].copy(branchOrigin)

    for (let j = 1; j < branchPoints.length; j++) {
      const bAlpha = j / (branchPoints.length - 1)
      const sideX = Math.sin(t * 30 + j * 5) > 0 ? 1 : -1
      branchPoints[j].set(
        branchOrigin.x + sideX * bAlpha * 0.4 + (Math.random() - 0.5) * jitter,
        branchOrigin.y + (Math.random() - 0.5) * jitter,
        branchOrigin.z - bAlpha * 0.45
      )
    }
    branchLine.geometry.setFromPoints(branchPoints)
  })

  return (
    <group>
      <primitive object={mainLine} />
      <primitive object={branchLine} />
    </group>
  )
}
