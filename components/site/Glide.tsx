'use client'

import { useEffect } from 'react'
import { startGliding } from '@/motion/scroll/glide'

/** Smooth scrolling for every page. */
export function Glide() {
  useEffect(startGliding, [])
  return null
}
