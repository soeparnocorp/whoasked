'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft } from '@phosphor-icons/react'
const AUTH_URL = 'https://auth.soeparnocorp.web.id'
type AccountUser = { id: string; email?: string | null; username?: string | null; yourname?: string | null; date_of_birth?: string | null; avatar?: string | null; header?: string | null; headline?: string | null; about?: string | null; socials?: string | null; location?: string | null }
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
export default function Account({ token, userId, email, onBack }: { token: string | null; userId: string; email: string; onBack?: () => void }) {
  const [loaded, setLoaded] = useState(false)
  const [initial, setInitial] = useState<{ username: string; yourname: string; dateOfBirth: string; headline: string; about: string; location: string; socials: Socials } | null>(null)
  const [username, setUsername] = useState('')
  const [yourname, setYourname] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [headline, setHeadline] = useState('')
  const [about, setAbout] = useState('')
  const [location, setLocation] = useState('')
  const [socials, setSocials] = useState<Socials>({ ...EMPTY_SOCIALS })
  const [avatar, setAvatar] = useState<string | null>(null)
  const [header, setHeader] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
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
          setInitial({ username: found.username || '', yourname: found.yourname || '', dateOfBirth: found.date_of_birth || '', headline: found.headline || '', about: found.about || '', location: found.location || '', socials: parsed })
        }
      })
      .catch(() => { setError('Failed to load account.') })
      .finally(() => setLoaded(true))
  }, [token, userId, email])
  const dirty = initial ? (username !== initial.username || yourname !== initial.yourname || dateOfBirth !== initial.dateOfBirth || headline !== initial.headline || about !== initial.about || location !== initial.location || !socialsEqual(socials, initial.socials)) : false
  const disabled = !dirty || isSaving
  const handleSave = async () => {
    if (!token || disabled) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`${AUTH_URL}/settings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ username, yourname, date_of_birth: dateOfBirth, avatar: avatar || null, header: header || null, headline: headline || null, about: about || null, socials: JSON.stringify(socials), location }) })
      if (!res.ok) { setError('Failed to save profile.'); return }
      setInitial({ username, yourname, dateOfBirth, headline, about, location, socials: { ...socials } })
    } catch { setError('Error saving profile.') }
    finally { setIsSaving(false) }
  }
  const setSocial = (key: keyof Socials, value: string) => setSocials((prev) => ({ ...prev, [key]: value }))
  const fieldClass = 'add-focus add-size-base w-full rounded-xl border border-ob-border bg-ob-base-200 text-ob-base-300 outline-none px-3'
  const labelClass = 'block text-xs font-medium text-ob-base-100 mb-1'
  return (
    <div className="flex flex-col h-full w-full bg-ob-base-100 text-ob-base-300">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-ob-border">
        <button className="size-9 grid place-items-center rounded-full hover:bg-ob-base-300 shrink-0" aria-label="Back" onClick={onBack}><ArrowLeft size={20} weight="bold" /></button>
        <div className="text-[18px] font-bold leading-none truncate">Account</div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="relative w-full h-36 bg-ob-base-400 overflow-hidden">
          {header ? <img src={header} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-[radial-gradient(circle_at_30%_25%,#BFE9FF_0%,#00C6FF_28%,#4248C7_62%,#15166F_100%)]" />}
          <div className="absolute left-4 -bottom-0 translate-y-1/2 size-20 rounded-full bg-ob-base-400 border-4 border-ob-base-100 overflow-hidden grid place-items-center font-bold text-2xl">
            {avatar ? <img src={avatar} alt={yourname || username || 'User'} className="w-full h-full object-cover" /> : <span>{yourname?.[0]?.toUpperCase() || username?.[0]?.toUpperCase() || '?'}</span>}
          </div>
        </div>
        <div className="px-4 pt-12 pb-4 flex flex-col gap-4">
          {!loaded && <div className="text-center text-[12px] text-ob-base-100">Loading account...</div>}
          {error && <div className="text-center text-[12px] text-ob-destructive">{error}</div>}
          <div>
            <label className={labelClass}>Email</label>
            <input type="text" value={email} disabled className={`${fieldClass} opacity-60`} />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className={labelClass}>Username</label>
              <span className="text-[11px] text-ob-destructive">Can be changed in 36 days</span>
            </div>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" className={fieldClass} />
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
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className={fieldClass} />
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
    </div>
  )
}
