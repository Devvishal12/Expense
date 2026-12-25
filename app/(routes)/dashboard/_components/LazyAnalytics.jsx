'use client'
import dynamic from 'next/dynamic'

export const Chart = dynamic(() => import('./Analytics').then(module => module.Chart), {
  ssr: false,
  loading: () => <div style={{height: 360, background: 'var(--bg-inset)'}} />
})

export const Calendar = dynamic(() => import('./Analytics').then(module => module.Calendar), {
  ssr: false,
  loading: () => <div style={{height: 350, background: 'var(--bg-inset)'}} />
})

export const Breakdown = dynamic(() => import('./Analytics').then(module => module.Breakdown), {
  ssr: false,
  loading: () => <div style={{height: 240, background: 'var(--bg-inset)'}} />
})
