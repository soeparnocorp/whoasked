'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  ArrowLeft,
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
  settingsOpen?: boolean
  onSettingsOpenChange?: (open: boolean) => void
}

type GuardUser = { id: string; username?: string; yourname?: string; avatar?: string | null; props?: Record<string, any> }

type AuthState = {
  loading: boolean
  loggedIn: boolean
  hasSession: boolean
  code: string | null
  user: GuardUser | null
  lastChecked: string
  source: string
}

const TOKEN_KEY = 'token'
const USERS = 'authentication'
const THEME_KEY = 'theme'
const LANGUAGE_KEY = 'language'

// CARA NGAMBIL DATA TOKEN: TIRU MASTER, BUKAN UI-NYA
// getSession + listenForSession + parseUserFromValue + toAuthState
// Istilah + class tetap WhoAsked yang udah ada di file ini.
// TIDAK ADA TOKEN PALSU. Semua dari localStorage yang Shield simpen.
// PWA di-close: localStorage JANGAN dihapus, biar tetep login.
// Tombol Logout diteken: localStorage HARUS dihapus, biar beneran bersih.
function getSession() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

function broadcastLogout() {
  // Ini yang nangani localStorage pas tombol Logout diteken.
  // Bukan cuma hapus cookie session yang kosong, bukan cuma nutup Settings.
  // 1. Hapus token
  localStorage.removeItem(TOKEN_KEY)
  // 2. Reset ke default PWA ini: theme light, language English native
  // Biar user baru login nggak dapet theme + language-nya user lama.
  try { localStorage.setItem(THEME_KEY, 'light') } catch {}
  try { localStorage.setItem(LANGUAGE_KEY, 'en') } catch {}
  try { document.documentElement.setAttribute('data-theme', 'light') } catch {}
  try { document.documentElement.setAttribute('lang', 'en') } catch {}
  // 3. Kasih tau Shield + tab lain kalau udah logout, biar Shield nyambut.
  // Channel + event harus sama persis kayak yang Shield dengerin.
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

function toAuthState(value: string | null): AuthState {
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

function shortToken(code: string | null) {
  if (!code) return '-'
  if (code.length <= 24) return code
  return code.slice(0, 12) + '...' + code.slice(-6)
}

export function SessionItem({ session, active, onSelect, onDelete, onRename }: { session: Session; active: boolean; onSelect?: () => void; onDelete?: () => void; onRename?: (title: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(session.title)
  const [menuOpen, setMenuOpen] = useState(false)
  const displayTitle = title || 'Untitled chat'
  if (editing) {
    return (
      <input className="w-full h-10 px-2.5 rounded-xl border border-ob-border-active bg-ob-base-200 text-ob-base-300 text-sm outline-none" defaultValue={displayTitle} autoFocus onFocus={(e) => e.target.select()} onBlur={(e) => { const v = e.target.value.trim(); if (v) { setTitle(v); onRename?.(v) } setEditing(false) }} onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value.trim(); if (v) { setTitle(v); onRename?.(v) } setEditing(false) } if (e.key === 'Escape') setEditing(false) }} />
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

// Settings milik Sidebar: 1 barang, state only, meniru newchat.
// Bukan page, bukan popup. Dibuka dari Gear Sidebar ATAU dropdown page.
// MINIMAL, BUKAN PALSU: Status login, Session, Token, ID, Email, Last check.
// Semua dari toAuthState(getSession()) - dari token asli yang Shield simpen di localStorage.
// Sebagai bukti rute Shield ke Sidebar file tidak terputus.
// Desktop: nutupin chatlist doank, lebar 30 persen layar, TANPA ArrowLeft.
// Smartphone: full layar, PAKAI ArrowLeft buat balik.
export function SidebarSettings({ auth, onClose, onRecheck, onLogout }: { auth: AuthState; onClose?: () => void; onRecheck?: () => void; onLogout?: () => void }) {
  const user = auth.user
  const props = user?.props || {}
  // MINIMAL: Status login, Session, Token, ID, Email, Last check. Bukan palsu.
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
        {/* ArrowLeft HANYA di smartphone. Desktop gak pake ArrowLeft, baliknya lewat Gear lagi. */}
        <button className="size-9 grid place-items-center rounded-full hover:bg-ob-base-300 shrink-0 md:hidden" aria-label="Back" onClick={onClose}><ArrowLeft size={20} weight="bold" /></button>
        <div className="text-[18px] font-bold leading-none truncate">Settings</div>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col items-center text-center">
          {user?.avatar ? <img src={user.avatar} alt={user.yourname || user.username || 'User'} className="size-20 rounded-full object-cover bg-ob-base-400" /> : <div className="size-20 rounded-full bg-ob-base-400 grid place-items-center font-bold text-2xl">{user?.yourname?.[0]?.toUpperCase() || user?.username?.[0]?.toUpperCase() || '?'}</div>}
          <div className="mt-3 text-[16px] font-bold truncate">{user?.yourname || '-'}</div>
          <div className="text-[13px] text-ob-base-100 truncate">@{user?.username || '-'}</div>
        </div>
        <div className="mt-4 border border-ob-border rounded-xl overflow-hidden">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2.5 border-b border-ob-border last:border-b-0">
              <span className="text-[12px] font-medium text-ob-base-100 shrink-0">{label}</span>
              <span className="text-[13px] truncate text-right">{value}</span>
            </div>
          ))}
        </div>
        {/* Full Token: bukti token asli dari Shield beneran nyampe ke Sidebar file. Bukan palsu. */}
        <div className="mt-4 border border-ob-border rounded-xl overflow-hidden">
          <div className="px-3 py-2.5 border-b border-ob-border text-[12px] font-medium text-ob-base-100">Full Token</div>
          <div className="px-3 py-2.5 text-[11px] leading-[16px] break-all text-ob-base-300">{auth.code || '-'}</div>
        </div>
        {!user && <div className="mt-4 text-center text-[12px] text-ob-base-100">Belum login — token belum kebaca.</div>}
        <div className="mt-4 flex gap-2">
          <button className="btn btn-ghost add-size-base flex-1" onClick={onRecheck}>Recheck</button>
          <button className="btn btn-ghost add-size-base flex-1 text-ob-destructive" onClick={onLogout}>Logout</button>
        </div>
        <div className="mt-3 text-[11px] text-ob-base-100 text-center">Data dari token asli — cara ambil tiru master, UI WhoAsked. Bukti rute Shield ke Sidebar file tidak terputus.</div>
      </div>
    </div>
  )
}

export function Sidebar({ onNewChat, settingsOpen, onSettingsOpenChange }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [auth, setAuth] = useState<AuthState>(() => toAuthState(getSession()))
  // Settings state milik Sidebar file, meniru newchat: state only.
  const [internalSettingsOpen, setInternalSettingsOpen] = useState(false)
  const refreshAuth = useCallback(() => { setAuth(toAuthState(getSession())) }, [])
  // Tombol Logout: nangani localStorage ini yang selama ini kurang.
  // Close PWA: JANGAN hapus localStorage, biar tetep login.
  // Logout diteken: HARUS hapus localStorage + session + reset ke default.
  const handleLogout = useCallback(() => {
    broadcastLogout()
    setAuth(toAuthState(null))
  }, [])
  useEffect(() => {
    refreshAuth()
    // Login lagi pastinya token value ganti: Shield broadcast token baru, Sidebar dengerin di sini, auth ke-update.
    const unsub = listenForSession((value) => { setAuth(toAuthState(value || null)) })
    return unsub
  }, [refreshAuth])
  useEffect(() => { if (typeof window !== 'undefined') { ;(window as any).whoasked_auth = { token: auth.code, user: auth.user, loggedIn: auth.loggedIn }; window.dispatchEvent(new CustomEvent('whoasked-auth-changed', { detail: { token: auth.code, user: auth.user } })) } }, [auth])

  // Settings state (Sidebar) <> chatlist state (page) tampil bergantian.
  // INTINYA: TIDAK ADA SLUG Settings. Settings cuma state di Sidebar, bukan route.
  // Page yang pegang chatlist state, Sidebar yang pegang Settings state.
  // Keduanya sinkron lewat settingsOpen / onSettingsOpenChange. TIDAK lewat onOpenSettings yang di page itu ujungnya push ke slug.
  const isSettingsOpen = settingsOpen ?? internalSettingsOpen
  const setSettingsOpen = (v: boolean) => {
    setInternalSettingsOpen(v)
    onSettingsOpenChange?.(v)
  }
  // GEAR BUKA-TUTUP: tekan sekali buka, tekan lagi tutup. TIDAK ADA SLUG.
  const handleToggleSettings = () => setSettingsOpen(!isSettingsOpen)
  const handleCloseSettings = () => setSettingsOpen(false)
  const handleGoChat = () => { handleCloseSettings(); router.push('/') }
  const handleGoCall = () => { handleCloseSettings(); router.push('/call') }
  // Avatar juga buka-tutup Settings yang sama, bukan popup terpisah.
  const handleAvatar = () => { refreshAuth(); setSettingsOpen(!isSettingsOpen) }

  const avatarNode = auth.user?.avatar ? <img src={auth.user.avatar} alt={auth.user.yourname || auth.user.username || 'User'} className="w-full h-full object-cover" /> : <span>{auth.user?.yourname?.[0]?.toUpperCase() || auth.user?.username?.[0]?.toUpperCase() || '?'}</span>
  const isSettings = isSettingsOpen
  const isCall = pathname === '/call' || pathname?.startsWith('/call')
  const isChat = !isSettings && !isCall

  return (
    <div className="flex h-full bg-ob-base-100 text-ob-base-300 max-md:block max-md:h-auto">
      <div className="flex flex-col items-center shrink-0 w-[72px] h-full py-3 bg-ob-base-100 border-r border-ob-border max-md:hidden">
        <button className={`btn btn-ghost add-size-base square ${isChat ? 'bg-ob-base-300' : ''}`} title="Chat" aria-label="Chat" onClick={handleGoChat}><Chats size={24} /></button>
        <button className={`btn btn-ghost add-size-base square ${isCall ? 'bg-ob-base-300' : ''}`} title="Call" aria-label="Call" onClick={handleGoCall}><Phone size={24} /></button>
        <button className="flex items-center justify-center size-12 rounded-full cursor-pointer text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]" title="New chat" aria-label="New chat" onClick={onNewChat}><Brain size={28} weight="fill" /></button>
        <div className="flex-1" />
        {/* GEAR: buka-tutup Settings state, lebar 30 persen layar. TIDAK ADA SLUG. */}
        <button className={`btn btn-ghost add-size-base square ${isSettings ? 'bg-ob-base-300' : ''}`} title="Settings" aria-label="Settings" onClick={handleToggleSettings}><GearSix size={24} /></button>
        <button className={`size-10 rounded-full bg-ob-base-400 text-ob-base-300 flex items-center justify-center font-bold text-base mt-2 overflow-hidden shrink-0 cursor-pointer p-0`} title={auth.user?.yourname || auth.user?.username || 'Profile'} aria-label="Profile" onClick={handleAvatar}>{avatarNode}</button>
      </div>

      {/* Settings state: lebar 30 persen layar di desktop, menutupi chatlist doank. Di HP full layar. */}
      {isSettingsOpen && (
        <div className="shrink-0 h-full w-[30vw] min-w-[280px] max-w-[420px] bg-ob-base-100 border-r border-ob-border max-md:fixed max-md:inset-0 max-md:z-[60] max-md:w-full max-md:max-w-none max-md:border-r-0">
          <SidebarSettings auth={auth} onClose={handleCloseSettings} onRecheck={refreshAuth} onLogout={handleLogout} />
        </div>
      )}

      <div className="hidden max-md:flex fixed left-0 right-0 bottom-0 z-50 items-center justify-between h-16 px-4 pb-[env(safe-area-inset-bottom)] bg-ob-base-100 border-t border-ob-border">
        <button className={`btn btn-ghost add-size-base square ${isChat ? 'bg-ob-base-300' : ''}`} aria-label="Chat" onClick={handleGoChat}><Chats size={26} /></button>
        <button className={`btn btn-ghost add-size-base square ${isCall ? 'bg-ob-base-300' : ''}`} aria-label="Call" onClick={handleGoCall}><Phone size={26} /></button>
        <button className="flex items-center justify-center size-10 rounded-full text-white bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)] shadow-[0_8px_24px_rgba(0,198,255,0.45)]" aria-label="New chat" onClick={() => { onNewChat?.() }}><Brain size={20} weight="fill" /></button>
      </div>
    </div>
  )
}

export function MobileSidebar({ open, sessions, activeId, onSelect, onNewChat, onOpenSettings, onCloseMobile, onDeleteSession, onRenameSession }: { open: boolean; sessions: Session[]; activeId: string; onSelect?: (id: string) => void; onNewChat?: () => void; onOpenSettings?: () => void; onCloseMobile?: () => void; onDeleteSession?: (id: string) => void; onRenameSession?: (id: string, title: string) => void }) {
  if (!open) return null
  return (<Sidebar sessions={sessions} activeId={activeId} onSelect={onSelect} onNewChat={onNewChat} onOpenSettings={onOpenSettings} onCloseMobile={onCloseMobile} onDeleteSession={onDeleteSession} onRenameSession={onRenameSession} />)
}
