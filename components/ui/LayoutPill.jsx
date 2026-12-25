'use client'
import dynamic from 'next/dynamic'

// Keep the full projection features local to shared layout transitions.
const Pill = dynamic(() => import('motion/react').then(module => module.motion.i))

export default function LayoutPill(props) {
  return <Pill ignoreStrict {...props} />
}
