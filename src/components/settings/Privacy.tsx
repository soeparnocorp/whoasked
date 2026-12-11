'use client'

import { useState } from 'react'
import { ArrowLeft } from '@phosphor-icons/react'
export type PrivacyAuthUser = { id: string; username?: string; yourname?: string; avatar?: string | null; props?: Record<string, any> }
export type PrivacyAuth = { loading: boolean; loggedIn: boolean; hasSession: boolean; code: string | null; user: PrivacyAuthUser | null; lastChecked: string; source: string }
export type PrivacyProps = { auth: PrivacyAuth; onBack?: () => void; onRecheck?: () => void; onLogout?: () => void; onDeleteAccount?: () => void }
function shortToken(code: string | null) {
  if (!code) return '-'
  if (code.length <= 24) return code
  return code.slice(0, 12) + '...' + code.slice(-6)
}
export default function Privacy({ auth, onBack, onRecheck, onLogout, onDeleteAccount }: PrivacyProps) {
  const user = auth.user
  const props = user?.props || {}
  const [confirmDelete, setConfirmDelete] = useState(false)
  const rows: Array<[string, string]> = [
    ['Status', auth.loggedIn ? 'LOGGED IN' : 'LOGGED OUT'],
    ['Session', auth.hasSession ? 'ACTIVE' : 'INACTIVE'],
    ['Token', shortToken(auth.code)],
    ['ID', user?.id || '-'],
    ['Email', props.email || user?.username || '-'],
    ['Last check', auth.lastChecked || '-'],
  ]
  return (
    <div className="flex flex-col h-full w-full bg-ob-base-100 text-ob-base-300">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-ob-border">
        <button className="size-9 grid place-items-center rounded-full hover:bg-ob-base-300 shrink-0" aria-label="Back" onClick={onBack}><ArrowLeft size={20} weight="bold" /></button>
        <div className="text-[18px] font-bold leading-none truncate">Privacy</div>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <div className="border border-ob-border rounded-xl overflow-hidden">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2.5 border-b border-ob-border last:border-b-0">
              <span className="text-[12px] font-medium text-ob-base-100 shrink-0">{label}</span>
              <span className="text-[13px] truncate text-right">{value}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 border border-ob-border rounded-xl overflow-hidden">
          <div className="px-3 py-2.5 border-b border-ob-border text-[12px] font-medium text-ob-base-100">Full Token</div>
          <div className="px-3 py-2.5 text-[11px] leading-[16px] break-all text-ob-base-300">{auth.code || '-'}</div>
        </div>
        {!user && <div className="mt-4 text-center text-[12px] text-ob-base-100">Not logged in, token not found.</div>}
        <div className="mt-4 flex gap-2">
          <button className="btn btn-ghost add-size-base flex-1" onClick={onRecheck}>Recheck</button>
          <button className="btn btn-ghost add-size-base flex-1 text-ob-destructive" onClick={onLogout}>Logout</button>
        </div>
        <div className="mt-6 border border-ob-border rounded-xl overflow-hidden">
          <div className="px-3 py-2.5 border-b border-ob-border text-[12px] font-medium text-ob-base-100">Delete Account</div>
          {!confirmDelete && (
            <button className="w-full text-left px-3 py-2.5 text-[13px] text-ob-destructive hover:bg-ob-base-300" onClick={() => setConfirmDelete(true)}>Delete Account</button>
          )}
          {confirmDelete && (
            <div className="px-3 py-2.5 flex flex-col gap-2">
              <span className="text-[13px]">Delete this account permanently?</span>
              <div className="flex gap-2">
                <button className="btn btn-ghost add-size-base flex-1" onClick={() => setConfirmDelete(false)}>Cancel</button>
                <button className="btn btn-ghost add-size-base flex-1 text-ob-destructive" onClick={onDeleteAccount}>Delete</button>
              </div>
            </div>
          )}
        </div>
        <div className="mt-3 text-[11px] text-ob-base-100 text-center">Data from real token.</div>
      </div>
    </div>
  )
}
