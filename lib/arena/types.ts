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
