'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Camera } from '@phosphor-icons/react'
import { REGIONS } from '@/context/Regional'
import UploadSquare from '../UploadSquare'
import MediaViewer from '../MediaViewer'
import UploadWide from '../UploadWide'
const AUTH_URL = 'https://auth.soeparnocorp.web.id'
type AccountUser = { id: string; email?: string | null; username?: string | null; yourname?: string | null; date_of_birth?: string | null; avatar?: string | null; header?: string | null; headline?: string | null; about?: string | null; socials?: string | null; location?: string | null; username_updated_at?: number | null }
type Socials = { facebook: string; instagram: string; x: string; tiktok: string; youtube: string; linkedin: string }
const EMPTY_SOCIALS: Socials = { facebook: '', instagram: '', x: '', tiktok: '', youtube: '', linkedin: '' }
function parseSocials(value: string | null): Socials {
  if (!value) return { ...EMPTY_SOCIALS }
  try {
    const parsed = JSON.parse(value)
    return { facebook: parsed.facebook || parsed.facebook_url || '', instagram: parsed.instagram || parsed.instagram_url || '', x: parsed.x || parsed.twitter || parsed.twitter_url || '', tiktok: parsed.tiktok || parsed.tiktok_url || '', youtube: parsed.youtube || parsed.youtube_url || '', linkedin: parsed.linkedin || parsed.linkedin_url || '' }
  } catch { return { ...EMPTY_SOCIALS } }
}
function socialsEqual(a: Socials, b: Socials) { return a.facebook === b.facebook && a.instagram === b.instagram && a.x === b.x && a.tiktok === b.tiktok && a.youtube === b.youtube && a.linkedin === b.linkedin }
function usernameRemainingDays(updatedAt: number | null | undefined): number {
  if (!updatedAt) return 0
  const elapsed = Math.floor((Date.now() - updatedAt * 1000) / 86400000)
  return Math.max(0, 60 - elapsed)
}
export default function Account({ token, userId, email, onBack, onSaved }: { token: string | null; userId: string; email: string; onBack?: () => void; onSaved?: () => void }) {
  const [loaded, setLoaded] = useState(false)
  const [initial, setInitial] = useState<{ username: string; yourname: string; dateOfBirth: string; headline: string; about: string; location: string; socials: Socials; avatar: string | null; header: string | null } | null>(null)
  const [username, setUsername] = useState('')
  const [yourname, setYourname] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [headline, setHeadline] = useState('')
  const [about, setAbout] = useState('')
  const [location, setLocation] = useState('')
  const [socials, setSocials] = useState<Socials>({ ...EMPTY_SOCIALS })
  const [avatar, setAvatar] = useState<string | null>(null)
  const [header, setHeader] = useState<string | null>(null)
  const [usernameRemaining, setUsernameRemaining] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [showAvatarPreview, setShowAvatarPreview] = useState(false)
  const avatarPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const avatarLongPressed = useRef(false)
  const [headerFile, setHeaderFile] = useState<File | null>(null)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const headerInputRef = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    if (!token) { setLoaded(true); return }
    fetch(`${AUTH_URL}/users`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => { const data = await res.json() as { users?: AccountUser[] }; return data.users || [] })
      .then((users) => {
        const found = users.find((u) => String(u.id) === String(userId)) || users.find((u) => u.email === email) || null
        if (found) {
          const parsed = parseSocials(found.socials || null)
          setUsername(found.username || '')
          setYourname(found.yourname || '')
          setDateOfBirth(found.date_of_birth || '')
          setHeadline(found.headline || '')
          setAbout(found.about || '')
          setLocation(found.location || '')
          setSocials(parsed)
          setAvatar(found.avatar || null)
          setHeader(found.header || null)
          setUsernameRemaining(usernameRemainingDays(found.username_updated_at))
          setInitial({ username: found.username || '', yourname: found.yourname || '', dateOfBirth: found.date_of_birth || '', headline: found.headline || '', about: found.about || '', location: found.location || '', socials: parsed, avatar: found.avatar || null, header: found.header || null })
        }
      })
      .catch(() => { setError('Failed to load account.') })
      .finally(() => setLoaded(true))
  }, [token, userId, email])
  const dirty = initial ? (username !== initial.username || yourname !== initial.yourname || dateOfBirth !== initial.dateOfBirth || headline !== initial.headline || about !== initial.about || location !== initial.location || !socialsEqual(socials, initial.socials) || avatar !== initial.avatar || header !== initial.header) : false
  const disabled = !dirty || isSaving || isUploading
  const handleSave = async () => {
    if (!token || disabled) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`${AUTH_URL}/settings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ username, yourname, date_of_birth: dateOfBirth, avatar: avatar || null, header: header || null, headline: headline || null, about: about || null, socials: JSON.stringify(socials), location }) })
      if (!res.ok) { setError('Failed to save profile.'); return }
      if (initial && username !== initial.username) setUsernameRemaining(60)
      setInitial({ username, yourname, dateOfBirth, headline, about, location, socials: { ...socials }, avatar, header })
      onSaved?.()
    } catch { setError('Error saving profile.') }
    finally { setIsSaving(false) }
  }
  const uploadFile = async (file: File): Promise<string | null> => {
    if (!token) return null
    setIsUploading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(`${AUTH_URL}/settings/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData })
      const data = await res.json() as { success?: boolean; url?: string; error?: string }
      if (!res.ok || !data.success || !data.url) { setError((data as { error?: string }).error || 'Failed to upload image.'); return null }
      return data.url
    } catch { setError('Error uploading image.'); return null }
    finally { setIsUploading(false) }
  }
  const handleAvatarCropped = async (file: File) => {
    setAvatarFile(null)
    const url = await uploadFile(file)
    if (url) setAvatar(url)
  }
  const handleHeaderCropped = async (file: File) => {
    setHeaderFile(null)
    const url = await uploadFile(file)
    if (url) setHeader(url)
  }
  const setSocial = (key: keyof Socials, value: string) => setSocials((prev) => ({ ...prev, [key]: value }))
  const fieldClass = 'add-focus add-size-base w-full rounded-xl border border-ob-border bg-ob-base-200 text-ob-base-300 outline-none px-3'
  const labelClass = 'block text-xs font-medium text-ob-base-100 mb-1'
  const usernameLocked = usernameRemaining > 0
  return (
    <div className="flex flex-col h-full w-full bg-ob-base-100 text-ob-base-300">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-ob-border">
        <button className="size-9 grid place-items-center rounded-full hover:bg-ob-base-300 shrink-0" aria-label="Back" onClick={onBack}><ArrowLeft size={20} weight="bold" /></button>
        <div className="text-[18px] font-bold leading-none truncate">Account</div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="relative w-full">
          <div className="relative w-full h-36 bg-ob-base-400 overflow-hidden">
            {header ? <img src={header} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-ob-base-400 grid place-items-center"><Camera size={32} className="text-ob-base-100" /></div>}
            <button className="absolute right-3 bottom-3 size-9 grid place-items-center rounded-full bg-black/60 text-white" aria-label="Change cover" onClick={() => headerInputRef.current?.click()}><Camera size={18} /></button>
          </div>
          <button className="absolute left-4 bottom-0 translate-y-1/2 size-20 rounded-full bg-ob-base-400 border-4 border-ob-base-100 overflow-hidden grid place-items-center" aria-label="Avatar" onPointerDown={() => { avatarLongPressed.current = false; avatarPressTimer.current = setTimeout(() => { avatarLongPressed.current = true; if (avatar) setShowAvatarPreview(true) }, 500) }} onPointerUp={() => { if (avatarPressTimer.current) clearTimeout(avatarPressTimer.current) }} onPointerLeave={() => { if (avatarPressTimer.current) clearTimeout(avatarPressTimer.current) }} onPointerCancel={() => { if (avatarPressTimer.current) clearTimeout(avatarPressTimer.current) }} onContextMenu={(e) => e.preventDefault()} onClick={() => { if (avatarLongPressed.current) { avatarLongPressed.current = false; return } avatarInputRef.current?.click() }}>
            {avatar ? <img src={avatar} alt={yourname || username || 'User'} className="w-full h-full object-cover" /> : <Camera size={24} className="text-ob-base-100" />}
          </button>
        </div>
        <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0] || null; if (file) setAvatarFile(file); e.target.value = '' }} />
        <input ref={headerInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0] || null; if (file) setHeaderFile(file); e.target.value = '' }} />
        <div className="px-4 pt-12 pb-4 flex flex-col gap-4">
          {!loaded && <div className="text-center text-[12px] text-ob-base-100">Loading account...</div>}
          {error && <div className="text-center text-[12px] text-ob-destructive">{error}</div>}
          {isUploading && <div className="text-center text-[12px] text-ob-base-100">Uploading image...</div>}
          <div>
            <label className={labelClass}>Email</label>
            <input type="text" value={email} disabled className={`${fieldClass} opacity-60`} />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className={labelClass}>Username</label>
              {usernameLocked && <span className="text-[11px] text-ob-destructive">Can be changed in {usernameRemaining} days</span>}
            </div>
            <input type="text" value={username} disabled={usernameLocked} onChange={(e) => setUsername(e.target.value)} placeholder="username" className={`${fieldClass} ${usernameLocked ? 'opacity-60' : ''}`} />
          </div>
          <div>
            <label className={labelClass}>Your Name</label>
            <input type="text" value={yourname} onChange={(e) => setYourname(e.target.value)} placeholder="Your Name" className={fieldClass} />
          </div>
          <div>
            <label className={labelClass}>Date of Birth</label>
            <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className={fieldClass} />
          </div>
          <div>
            <label className={labelClass}>Headline</label>
            <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Headline" className={fieldClass} />
          </div>
          <div>
            <label className={labelClass}>About</label>
            <textarea value={about} onChange={(e) => setAbout(e.target.value)} placeholder="About" rows={3} className={`${fieldClass} resize-y`} />
          </div>
          <div>
            <label className={labelClass}>Location</label>
            <select value={location} onChange={(e) => setLocation(e.target.value)} className={`${fieldClass} appearance-none`}>
              <option value="">Select Location</option>
              {location && !REGIONS.some((r) => r.code === location) && <option value={location}>{location}</option>}
              {REGIONS.map((r) => (<option key={r.code} value={r.code}>{r.nativeName} - {r.label}</option>))}
            </select>
          </div>
          <div>
            <div className="text-[15px] font-medium mb-2">Social Links</div>
            <div className="flex flex-col gap-4">
              <div><label className={labelClass}>Facebook Username</label><input type="text" value={socials.facebook} onChange={(e) => setSocial('facebook', e.target.value)} placeholder="username" className={fieldClass} /></div>
              <div><label className={labelClass}>Instagram Username</label><input type="text" value={socials.instagram} onChange={(e) => setSocial('instagram', e.target.value)} placeholder="username" className={fieldClass} /></div>
              <div><label className={labelClass}>X (Twitter) Username</label><input type="text" value={socials.x} onChange={(e) => setSocial('x', e.target.value)} placeholder="username" className={fieldClass} /></div>
              <div><label className={labelClass}>TikTok Username</label><input type="text" value={socials.tiktok} onChange={(e) => setSocial('tiktok', e.target.value)} placeholder="username" className={fieldClass} /></div>
              <div><label className={labelClass}>YouTube Username</label><input type="text" value={socials.youtube} onChange={(e) => setSocial('youtube', e.target.value)} placeholder="username" className={fieldClass} /></div>
              <div><label className={labelClass}>LinkedIn Username</label><input type="text" value={socials.linkedin} onChange={(e) => setSocial('linkedin', e.target.value)} placeholder="username" className={fieldClass} /></div>
            </div>
          </div>
          <button onClick={handleSave} disabled={disabled} className={`add-size-base w-full rounded-full font-medium ${disabled ? 'bg-ob-base-400 text-ob-base-100 cursor-not-allowed' : 'btn btn-primary'}`}>{isSaving ? 'Saving...' : 'Save Changes'}</button>
        </div>
      </div>
      {showAvatarPreview && avatar && <MediaViewer url={avatar} type="image" onClose={() => setShowAvatarPreview(false)} />}
      {avatarFile && <UploadSquare file={avatarFile} onClose={() => setAvatarFile(null)} onSave={handleAvatarCropped} />}
      {headerFile && <UploadWide file={headerFile} onClose={() => setHeaderFile(null)} onSave={handleHeaderCropped} />}
    </div>
  )
}
