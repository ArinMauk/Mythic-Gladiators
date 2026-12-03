"use client"

import React, { useState } from "react"
import {
  Shield,
  Heart,
  Crosshair,
  BadgeX as Dagger,
  Flame,
  Skull,
  Sun,
  Sparkles,
  Footprints,
  Hand,
  Crown,
  Layers,
  Sword,
  type LucideIcon,
} from "lucide-react"

const lucideMap: Record<string, LucideIcon> = {
  Sword,
  Shield,
  Crown,
  Footprints,
  Hand,
  Sparkles,
  Heart,
  Crosshair,
  Dagger,
  Flame,
  Skull,
  Sun,
  Layers,
}

interface ItemIconProps {
  itemId?: string
  iconUrl?: string
  iconName?: string
  alt?: string
  className?: string
  fallbackClassName?: string
}

export function ItemIcon({
  itemId,
  iconUrl,
  iconName = "Shield",
  alt = "Item icon",
  className = "w-8 h-8 rounded object-contain",
  fallbackClassName = "w-5 h-5 text-zinc-400",
}: ItemIconProps) {
  const [imgError, setImgError] = useState(false)

  const resolvedUrl = iconUrl || (itemId ? `/assets/items/icons/${itemId}.svg` : null)
  const FallbackLucide = lucideMap[iconName] || Shield

  if (!resolvedUrl || imgError) {
    return <FallbackLucide className={fallbackClassName} />
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      onError={() => setImgError(true)}
      className={className}
      loading="lazy"
    />
  )
}
