'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  Brain,
  Chats,
  DotsThree,
  GearSix,
  List,
  PencilSimple,
  Phone,
  Trash,
} from '@phosphor-icons/react'

export type Session = { id: string; title: string }
export type SidebarProps = {
  mobile?: boolean
  sessions: Session[]
  activeId: string
  onSelect?: (id: string) => void
  onNewChat?: () => void
  onCollapse?: () => void
  onExpand?: () => void
  onOpenSettings?: () => void
  onCloseMobile?: () => void
  onDeleteSession?: (id: string) => void
  onRenameSession?: (id: string, title: string) => void
}

type GuardUser = { id: string; username?: string; yourname?: string; avatar?: string | null; props?: Record<string, any> }

const TOKEN_KEY = 'token'
const USERS = 'authentication'

function getSession() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}
function broadcastLogout() {
  localStorage.removeItem(TOKEN_KEY)
  try { new BroadcastChannel(USERS).postMessage(null) } catch {}
  window.dispatchEvent(new CustomEvent('session-changed', { detail: null }))
}
function listenForSession(cb: (v: string | null) => void) {
  const ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(USERS) : null
  const onMsg = (e: MessageEvent) => cb(e.data)
  const onStorage = (e: StorageEvent) => { if (e.key === TOKEN_KEY) cb(e.newValue) }
  const onCustom = (e: Event) => cb((e as CustomEvent).detail)
  ch?.addEventListener('message', onMsg)
  window.addEventListener('storage', onStorage)
  window.addEventListener('session-changed', onCustom)
  return () => {
    ch?.removeEventListener('message', onMsg)
    ch?.close()
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('session-changed', onCustom)
  }
}

function parseUserFromValue(value: string | null): GuardUser | null {
  if (!value) return null
  try {
    const part = value.split('.')[1]
    if (!part) return null
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded))
    const p = payload.properties || payload || {}
    return {
      id: String(p.id || payload.sub || payload.id || ''),
      username: p.username || p.email || '',
      yourname: p.yourname || p.name || p.email || p.username || '',
      avatar: p.avatar || p.avatar_url || null,
      props: p,
    }
  } catch { return null }
}

function toAuthState(value: string | null) {
  const loggedIn = Boolean(value)
  return {
    loading: false,
    loggedIn,
    hasSession: loggedIn,
    code: value,
    user: parseUserFromValue(value),
    lastChecked: new Date().toLocaleTimeString(),
    source: 'localStorage: token',
  }
}

export function SessionItem({ session, active, onSelect, onDelete, onRename }: { session: Session; active: boolean; onSelect?: () => void; onDelete?: () => void; onRename?: (title: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(session.title)
  const [menuOpen, setMenuOpen] = useState(false)
  const displayTitle = title || 'Untitled chat'
  if (editing) {
    return (
      <input
        className="w-full h-10 px-2.5 rounded-xl border border-ob-border-active bg-ob-base-200 text-ob-base-300 text-sm outline-none"
        defaultValue={displayTitle}
        autoFocus
        onFocus={(e) => e.target.select()}
        onBlur={(e) => { const v = e.target.value.trim(); if (v) { setTitle(v); onRename?.(v) } setEditing(false) }}
        onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value.trim(); if (v) { setTitle(v); onRename?.(v) } setEditing(false) } if (e.key === 'Escape') setEditing(false) }}
      />
    )
  }
  return (
    <div className={`group relative flex items-center h-10 px-2.5 rounded-xl text-sm text-ob-base-300 cursor-pointer hover:bg-ob-base-300 ${active ? 'bg-ob-base-300' : ''}`} onClick={onSelect}>
      <div className="flex-1 min-w-0 overflow-hidden whitespace-nowrap text-ellipsis leading-[18px]">{displayTitle}</div>
      <div className="hidden group-hover:flex data-[active=true]:flex shrink-0 ml-1" data-active={active} onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <button className="btn btn-ghost add-size-sm square" aria-label="More" onClick={() => setMenuOpen(!menuOpen)}><DotsThree size={20} weight="bold" /></button>
          {menuOpen && (
            <div className="absolute right-0 top-8 z-50 min-w-[140px] bg-ob-base-100 text-ob-base-300 border border-ob-border rounded-xl shadow-lg p-1.5 flex flex-col">
              <button className="flex items-center gap-2 text-left px-2.5 py-2 rounded-lg text-[13px] hover:bg-ob-base-300" onClick={() => { setMenuOpen(false); setEditing(true) }}><PencilSimple size={16} /> Rename</button>
              <button className="flex items-center gap-2 text-left px-2.5 py-2 rounded-lg text-[13px] text-ob-destructive hover:bg-ob-base-300" onClick={() => { setMenuOpen(false); onDelete?.() }}><Trash size={16} /> Delete</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function CollapsedSidebar({ onExpand, onNewChat }: { onExpand?: () => void; onNewChat?: () => void }) {
  return (
    <div className="flex gap-2 p-3">
      <button className="btn btn-ghost add-size-base square" title="Expand" onClick={onExpand}><List size={22} /></button>
      <button className="flex items-center justify-center size-12 rounded-full cursor-pointer text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]" title="New chat" onClick={onNewChat}><Brain size={22} weight="fill" /></button>
    </div>
  )
}

export function Sidebar({ onNewChat, onOpenSettings }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [showAuthentication, setShowAuthentication] = useState(false)
  const [auth, setAuth] = useState(() => toAuthState(getSession()))
  const refreshAuth = useCallback(() => { setAuth(toAuthState(getSession())) }, [])

  useEffect(() => {
    refreshAuth()
    const unsub = listenForSession((value) => { setAuth(toAuthState(value || null)) })
    return unsub
  }, [refreshAuth])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      ;(window as any).whoasked_auth = { token: auth.code, user: auth.user, loggedIn: auth.loggedIn }
      window.dispatchEvent(new CustomEvent('whoasked-auth-changed', { detail: { token: auth.code, user: auth.user } }))
    }
  }, [auth])

  const handleGoChat = () => { router.push('/') }
  const handleGoCall = () => { router.push('/call') }
  const handleOpenSettings = () => { router.push('/settings') }
  const handleAvatar = () => { setShowAuthentication(true); refreshAuth() }

  const avatarNode = auth.user?.avatar ? (
    <img src={auth.user.avatar} alt={auth.user.yourname || auth.user.username || 'User'} className="w-full h-full object-cover" />
  ) : (
    <span>{auth.user?.yourname?.[0]?.toUpperCase() || auth.user?.username?.[0]?.toUpperCase() || '?'}</span>
  )

  const isSettings = pathname === '/settings' || pathname?.startsWith('/settings')
  const isCall = pathname === '/call' || pathname?.startsWith('/call')
  const isChat = !isSettings && !isCall

  return (
    <div className="flex h-full bg-ob-base-100 text-ob-base-300 max-md:block max-md:h-auto">
      <div className="flex flex-col items-center shrink-0 w-[72px] h-full py-3 bg-ob-base-100 border-r border-ob-border max-md:hidden">
        <button className={`btn btn-ghost add-size-base square ${isChat ? 'bg-ob-base-300' : ''}`} title="Chat" aria-label="Chat" onClick={handleGoChat}><Chats size={24} /></button>
        <button className={`btn btn-ghost add-size-base square ${isCall ? 'bg-ob-base-300' : ''}`} title="Call" aria-label="Call" onClick={handleGoCall}><Phone size={24} /></button>
        <button className="flex items-center justify-center size-12 rounded-full cursor-pointer text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]" title="New chat" aria-label="New chat" onClick={onNewChat}><Brain size={28} weight="fill" /></button>
        <div className="flex-1" />
        <button className={`btn btn-ghost add-size-base square ${isSettings ? 'bg-ob-base-300' : ''}`} title="Settings" aria-label="Settings" onClick={handleOpenSettings}><GearSix size={24} /></button>
        <button className={`size-10 rounded-full bg-ob-base-400 text-ob-base-300 flex items-center justify-center font-bold text-base mt-2 overflow-hidden shrink-0 cursor-pointer p-0 ${showAuthentication ? 'outline-2 outline-ob-base-1000 outline-offset-2' : ''}`} title={auth.user?.yourname || auth.user?.username || 'Profile'} aria-label="Profile" onClick={handleAvatar}>{avatarNode}</button>
      </div>

      <div className="hidden max-md:flex fixed left-0 right-0 bottom-0 z-50 items-center justify-between h-16 px-4 pb-[env(safe-area-inset-bottom)] bg-ob-base-100 border-t border-ob-border">
        <button className={`btn btn-ghost add-size-base square ${isChat ? 'bg-ob-base-300' : ''}`} aria-label="Chat" onClick={handleGoChat}><Chats size={26} /></button>
        <button className={`btn btn-ghost add-size-base square ${isCall ? 'bg-ob-base-300' : ''}`} aria-label="Call" onClick={handleGoCall}><Phone size={26} /></button>
        <button className="flex items-center justify-center size-10 rounded-full text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]" aria-label="New chat" onClick={() => { onNewChat?.() }}><Brain size={20} weight="fill" /></button>
        <button className={`btn btn-ghost add-size-base square ${isSettings ? 'bg-ob-base-300' : ''}`} aria-label="Settings" onClick={handleOpenSettings}><GearSix size={26} /></button>
        <button className="size-10 rounded-full bg-ob-base-400 flex items-center justify-center font-bold text-sm overflow-hidden shrink-0 cursor-pointer" aria-label="Profile" onClick={handleAvatar}>{avatarNode}</button>
      </div>
    </div>
  )
}

export function MobileSidebar({ open, sessions, activeId, onSelect, onNewChat, onOpenSettings, onCloseMobile, onDeleteSession, onRenameSession }: { open: boolean; sessions: Session[]; activeId: string; onSelect?: (id: string) => void; onNewChat?: () => void; onOpenSettings?: () => void; onCloseMobile?: () => void; onDeleteSession?: (id: string) => void; onRenameSession?: (id: string, title: string) => void }) {
  if (!open) return null
  return (<Sidebar sessions={sessions} activeId={activeId} onSelect={onSelect} onNewChat={onNewChat} onOpenSettings={onOpenSettings} onCloseMobile={onCloseMobile} onDeleteSession={onDeleteSession} onRenameSession={onRenameSession} />)
}

export default Sidebar
