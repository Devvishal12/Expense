'use client'
import dynamic from 'next/dynamic'

export const Chart = dynamic(() => import('./Analytics').then(module => module.Chart), {
  ssr: false,
  loading: () => <p role="status" className="p-4" style={{minHeight: 360}}>Loading spending chart…</p>
})

export const Calendar = dynamic(() => import('./Analytics').then(module => module.Calendar), {
  ssr: false,
  loading: () => <p role="status" className="p-4" style={{minHeight: 350}}>Loading calendar…</p>
})

export const Breakdown = dynamic(() => import('./Analytics').then(module => module.Breakdown), {
  ssr: false,
  loading: () => <p role="status" className="p-4" style={{minHeight: 240}}>Loading budget breakdown…</p>
})
