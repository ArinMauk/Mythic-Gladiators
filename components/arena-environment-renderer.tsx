"use client"

import React, { useRef, useMemo, Component } from "react"
import { useGLTF } from "@react-three/drei"
import * as THREE from "three"
import { ArenaVisualDefinition } from "@/lib/arena/types"

interface ArenaEnvironmentRendererProps {
  visual: ArenaVisualDefinition
  onError?: () => void
}

/**
 * GLB loader and renderer for static arena environments.
 */
function GlbArenaModel({
  visual,
  onError,
}: {
  visual: ArenaVisualDefinition
  onError?: () => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const gltf = useGLTF(visual.modelPath)

  // Clone or prepare the static environment scene
  const preparedScene = useMemo(() => {
    if (!gltf.scene) return null

    // Clone the static environment hierarchy once
    const cloned = gltf.scene.clone(true)

    // Optimize shadow and material settings across environment meshes
    cloned.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh
        const nameLower = mesh.name.toLowerCase()

        // Floors and ground receive player/combat shadows
        if (nameLower.includes("floor") || nameLower.includes("ground") || nameLower.includes("surface")) {
          mesh.receiveShadow = true
          mesh.castShadow = false
        } else if (nameLower.includes("pillar") || nameLower.includes("wall") || nameLower.includes("gate")) {
          // Main structural silhouettes receive shadows
          mesh.receiveShadow = true
          mesh.castShadow = true
        } else {
          // Banners, spectator stands, props do not cast heavy real-time shadows
          mesh.receiveShadow = true
          mesh.castShadow = false
        }

        // Ensure materials have correct depth test and proper double-side where appropriate
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((mat) => {
              mat.depthWrite = true
            })
          } else {
            mesh.material.depthWrite = true
          }
        }
      }
    })

    return cloned
  }, [gltf.scene])

  if (!preparedScene) {
    if (onError) onError()
    return null
  }

  return (
    <group
      ref={groupRef}
      scale={visual.scale}
      position={[0, visual.yOffset, 0]}
      rotation={[0, visual.rotationY, 0]}
    >
      <primitive object={preparedScene} />
    </group>
  )
}

/**
 * Error boundary catching GLB load failures (e.g. missing files / network errors)
 */
class ArenaErrorBoundary extends Component<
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
 * Procedural fallback arena rendered when GLB asset is unavailable.
 */
export function ProceduralArenaFallback({ withPillars = true }: { withPillars?: boolean }) {
  return (
    <group>
      {/* Arena Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial color="#1a1c24" roughness={0.8} />
      </mesh>

      {/* Floor Grid */}
      <gridHelper args={[80, 40, "#475569", "#334155"]} position={[0, 0, 0]} />

      {/* Outer boundary ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[38.5, 39, 64]} />
        <meshBasicMaterial color="#3b82f6" transparent opacity={0.4} />
      </mesh>

      {/* Perimeter boundary columns */}
      {withPillars &&
        Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * Math.PI * 2) / 12
          const radius = 39.0
          const x = radius * Math.cos(angle)
          const z = radius * Math.sin(angle)
          return (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[1.2, 1.2, 3, 8]} />
                <meshStandardMaterial color="#334155" roughness={0.9} />
              </mesh>
              <mesh position={[0, 3.2, 0]}>
                <sphereGeometry args={[0.5, 8, 8]} />
                <meshBasicMaterial color="#3b82f6" />
              </mesh>
            </group>
          )
        })}
    </group>
  )
}

/**
 * Main Arena Environment Component
 */
export function ArenaEnvironmentRenderer({
  visual,
  onError,
}: ArenaEnvironmentRendererProps) {
  return (
    <ArenaErrorBoundary
      fallback={<ProceduralArenaFallback withPillars={true} />}
      onError={onError}
    >
      <React.Suspense fallback={<ProceduralArenaFallback withPillars={true} />}>
        <GlbArenaModel visual={visual} onError={onError} />
      </React.Suspense>
    </ArenaErrorBoundary>
  )
}
