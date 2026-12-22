'use client'

import { useState } from 'react'

export default function AuthSwitch({ qr, form }) {
  const [tab, setTab] = useState('qr')
  return (
    <div className="authSwitch">
      <div className="authTabs" role="tablist" aria-label="Sign-in method">
        <button type="button" role="tab" aria-selected={tab === 'qr'} onClick={() => setTab('qr')}>Phone QR</button>
        <button type="button" role="tab" aria-selected={tab === 'form'} onClick={() => setTab('form')}>Email or phone</button>
      </div>
      <div className={tab === 'qr' ? 'authPane' : 'authPane authHidden'}>{qr}</div>
      <div className={tab === 'form' ? 'authPane' : 'authPane authHidden'}>{form}</div>
    </div>
  )
}
