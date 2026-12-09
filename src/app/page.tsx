'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar, SessionItem } from '@/components/Sidebar'
import type { Session } from '@/components/Sidebar'
import { Phone, MagnifyingGlass, GearSix, ArrowUp, ArrowLeft, DotsThreeVertical, Paperclip, Camera, Microphone, Plus } from '@phosphor-icons/react'

type Message = { role: string; content: string; time: string; status: 'D' | 'R' }

function bbmTime() {
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

export default function Home() {
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeId, setActiveId] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [showDotMenu, setShowDotMenu] = useState(false)
  const [tab, setTab] = useState<'chats' | 'groups' | 'calls'>('chats')
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const [leftPercent, setLeftPercent] = useState(35)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      let p = ((e.clientX - rect.left) / rect.width) * 100
      p = Math.min(Math.max(p, 25), 45)
      setLeftPercent(p)
    }
    const stop = () => { isDragging.current = false }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', stop)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', stop)
    }
  }, [])

  useEffect(() => { setMessages([]); setStreamingText('') }, [activeId])
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight }, [messages, streamingText])

  const handleNewChat = () => {
    const id = String(Date.now())
    setSessions((s) => [{ id, title: 'New Chat' }, ...s])
    setActiveId(id)
    setTab('chats')
  }
  const handleSelect = (id: string) => setActiveId(id)
  const handleDelete = (id: string) => {
    setSessions((prev) => prev.filter((x) => x.id !== id))
    if (activeId === id) setActiveId('')
  }
  const handleRename = (id: string, title: string) => {
    setSessions((prev) => prev.map((x) => x.id === id ? { ...x, title } : x))
  }
  const goSettings = () => { setShowDotMenu(false); router.push('/settings') }

  const handleSend = async () => {
    if (!inputValue.trim() || isStreaming) return
    const text = inputValue.trim()
    setInputValue('')
    const history = [...messages, { role: 'user', content: text, time: bbmTime(), status: 'D' as const }]
    setMessages(history)
    setIsStreaming(true)
    setStreamingText('')
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages: history }),
      })
      if (!res.ok || !res.body) throw new Error('API error ' + res.status)
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let full = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        for (const line of chunk.split('\n')) {
          if (!line.startsWith('data:')) continue
          const data = line.slice(5).trim()
          if (!data || data === '[DONE]') continue
          try {
            const j = JSON.parse(data)
            if (j.response) { full += j.response; setStreamingText(full) }
          } catch {}
        }
      }
      setMessages([...history, { role: 'assistant', content: full, time: bbmTime(), status: 'R' }])
      setStreamingText('')
    } catch (e) {
      setMessages([...history, { role: 'assistant', content: 'Sorry, failed connecting AI.', time: bbmTime(), status: 'R' }])
    } finally {
      setIsStreaming(false)
    }
  }

  const canSend = inputValue.trim().length > 0 && !isStreaming
  const hasMessages = messages.length > 0 || streamingText.length > 0
  const activeTitle = sessions.find((s) => s.id === activeId)?.title || 'WhoAsked'
  const activeSession = sessions.find((s) => s.id === activeId)

  return (
    <div ref={containerRef} style={{ '--sidebar-w': `${leftPercent}%` } as React.CSSProperties} className="flex w-full h-dvh bg-white text-black overflow-hidden">
      {/* WILAYAH PAGE - SIDEBAR + BBM LIST */}
      {!collapsed && (
        <div className={`flex shrink-0 overflow-hidden ${activeId ? 'max-md:hidden' : 'max-md:w-full max-md:!w-full'}`} style={{ width: 'var(--sidebar-w)' }}>
          <Sidebar sessions={sessions} activeId={activeId} onSelect={handleSelect} onNewChat={handleNewChat} onCollapse={() => setCollapsed(true)} onOpenSettings={goSettings} onDeleteSession={handleDelete} onRenameSession={handleRename} />
          {/* BBM LIST */}
          <div className="flex flex-col flex-1 min-w-0 h-full bg-white border-r border-zinc-200">
            {/* BBM HEADER */}
            <div className="flex flex-none items-center gap-2 px-3 py-3 border-b border-zinc-200 bg-white">
              <span className="size-8 rounded-full bg-black text-white grid place-items-center text-[11px] font-black tracking-tighter">W</span>
              <div className="flex-1 min-w-0">
                <div className="text-[16px] font-bold leading-none">WhoAsked</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">PIN: 2A3B4C5D • Available</div>
              </div>
              <button className="size-9 grid place-items-center rounded-full hover:bg-zinc-100"><MagnifyingGlass size={18} /></button>
              <button onClick={handleNewChat} className="size-9 grid place-items-center rounded-full hover:bg-zinc-100"><Plus size={20} weight="bold" /></button>
            </div>
            {/* BBM TABS - Chats / Groups / Calls */}
            <div className="flex flex-none border-b border-zinc-200 text-[13px] font-semibold">
              {(['chats', 'groups', 'calls'] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2.5 capitalize relative ${tab === t ? 'text-black' : 'text-zinc-400'}`}>{t}{tab === t && <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-black" />}</button>
              ))}
            </div>
            {/* BBM LIST - padet kayak BBM */}
            <div className="flex-1 overflow-y-auto">
              {tab === 'chats' && sessions.length === 0 && (
                <div className="p-4 text-center">
                  <div className="text-[14px] font-bold">No chats yet</div>
                  <div className="text-[12px] text-zinc-500 mt-1 leading-relaxed">Pencet + buat mulai chat baru.<br />Chat = pengganti SMS.</div>
                  <button onClick={handleNewChat} className="mt-3 px-4 py-2 rounded-full bg-black text-white text-[12px] font-bold">+ New Chat</button>
                </div>
              )}
              {tab === 'chats' && sessions.map((s) => (
                <SessionItem key={s.id} session={s} active={s.id === activeId} onSelect={() => handleSelect(s.id)} onDelete={() => handleDelete(s.id)} onRename={(title) => handleRename(s.id, title)} />
              ))}
              {tab === 'groups' && (
                <div className="p-4 text-center text-[12px] text-zinc-500">No groups yet.<br />BBM Groups nanti di sini.</div>
              )}
              {tab === 'calls' && (
                <div className="p-4 text-center text-[12px] text-zinc-500">No calls yet.<br />Call = pengganti Telepon.<br />Pencet ikon telpon di chat buat mulai.</div>
              )}
            </div>
            {/* BBM BOTTOM - status */}
            <div className="flex-none px-3 py-2 border-t border-zinc-200 text-[11px] text-zinc-500 flex items-center justify-between">
              <span>● Available</span><span>{sessions.length} chats</span>
            </div>
          </div>
        </div>
      )}
      {!collapsed && <div onMouseDown={() => { isDragging.current = true }} className="hidden md:block w-[4px] shrink-0 cursor-col-resize bg-zinc-200 hover:bg-black active:bg-black" />}

      {/* BBM CHATROOM */}
      <div className={`flex-1 flex flex-col min-w-0 min-h-0 relative bg-[#eef0f1] ${!activeId && !collapsed ? 'max-md:hidden' : ''}`}>
        {/* BBM CHAT HEADER */}
        <div className="flex flex-none items-center gap-2 px-3 py-2 bg-white border-b border-zinc-200">
          {isMobile && activeId && <button className="size-9 grid place-items-center rounded-full" aria-label="Back" onClick={() => setActiveId('')}><ArrowLeft size={20} weight="bold" /></button>}
          <span className="size-9 rounded-full bg-zinc-200 grid place-items-center font-bold text-[13px]">{activeTitle.slice(0, 1).toUpperCase()}</span>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-bold truncate">{activeTitle}</div>
            <div className="text-[11px] text-zinc-500 truncate">{activeSession ? 'PIN: 2A3B4C5D • Available' : 'WhoAsked'}</div>
          </div>
          <button onClick={() => setTab('calls')} className="size-9 grid place-items-center rounded-full hover:bg-zinc-100"><Phone size={18} /></button>
          <div className="relative">
            <button className="size-9 grid place-items-center rounded-full hover:bg-zinc-100" aria-label="More" onClick={() => setShowDotMenu((v) => !v)}><DotsThreeVertical size={20} weight="bold" /></button>
            {showDotMenu && (
              <>
                <div className="fixed inset-0 z-[99] bg-transparent" onClick={() => setShowDotMenu(false)} />
                <div className="absolute right-0 top-[44px] z-[100] min-w-[180px] bg-white border border-zinc-200 rounded-xl shadow-xl p-1.5 flex flex-col">
                  <button className="flex items-center gap-2 text-left px-3 py-2.5 rounded-lg text-sm hover:bg-zinc-100" onClick={goSettings}><GearSix size={18} /> Settings</button>
                  <button className="flex items-center gap-2 text-left px-3 py-2.5 rounded-lg text-sm hover:bg-zinc-100" onClick={() => setCollapsed(true)}>Hide Sidebar</button>
                </div>
              </>
            )}
          </div>
        </div>

        {activeId ? (
          <>
            {/* BBM BUBBLES - padet, D/R, bukan bubble gede READTalk */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 flex flex-col gap-2" ref={scrollRef}>
              {!hasMessages ? (
                <div className="flex-1 flex items-center justify-center text-center px-6">
                  <div className="bg-white border border-zinc-200 rounded-xl px-4 py-3 text-[12px] text-zinc-500 leading-relaxed">This is the start of your chat.<br /><b className="text-black">Chat = pengganti SMS.</b></div>
                </div>
              ) : (
                <>
                  {messages.map((m, i) => (
                    m.role === 'user' ? (
                      <div key={i} className="self-end max-w-[82%]">
                        <div className="bg-[#d6f0c9] px-3 py-2 rounded-lg rounded-br-[2px] text-[13px] leading-[1.45] shadow-[0_1px_0_rgba(0,0,0,0.05)]">{m.content}</div>
                        <div className="text-right text-[10px] text-zinc-500 mt-0.5">{m.time} <span className="text-blue-600 font-bold">{m.status === 'R' ? 'R' : 'D'} ✓</span></div>
                      </div>
                    ) : (
                      <div key={i} className="self-start max-w-[82%]">
                        <div className="bg-white px-3 py-2 rounded-lg rounded-bl-[2px] text-[13px] leading-[1.45] shadow-[0_1px_0_rgba(0,0,0,0.05)]"><div className="text-[11px] font-bold text-zinc-600 mb-0.5">WhoAsked</div>{m.content}</div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">{m.time}</div>
                      </div>
                    )
                  ))}
                  {streamingText && <div className="self-start max-w-[82%] bg-white px-3 py-2 rounded-lg text-[13px]">{streamingText}<span className="opacity-50">▍</span></div>}
                  {isStreaming && !streamingText && <div className="self-start text-[12px] text-zinc-500">Typing...</div>}
                </>
              )}
            </div>
            {/* BBM INPUT - kayak BBM: + , kamera, mic, kirim */}
            <div className="flex-none px-2 py-2 bg-white border-t border-zinc-200">
              <div className="flex items-center gap-1">
                <button className="size-9 shrink-0 grid place-items-center rounded-full hover:bg-zinc-100"><Plus size={18} /></button>
                <button className="size-9 shrink-0 grid place-items-center rounded-full hover:bg-zinc-100"><Paperclip size={17} /></button>
                <textarea className="flex-1 bg-zinc-100 rounded-full px-3 py-2 text-[13px] outline-none resize-none placeholder:text-zinc-500 max-h-[80px]" rows={1} placeholder="Type a message..." value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }} />
                <button className="size-9 shrink-0 grid place-items-center rounded-full hover:bg-zinc-100"><Camera size={18} /></button>
                {canSend ? (
                  <button onClick={handleSend} className="size-9 shrink-0 grid place-items-center rounded-full bg-black text-white"><ArrowUp size={17} weight="bold" /></button>
                ) : (
                  <button className="size-9 shrink-0 grid place-items-center rounded-full hover:bg-zinc-100"><Microphone size={17} /></button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-center px-6">
            <div className="bg-white border border-zinc-200 rounded-xl p-5 max-w-[340px]">
              <div className="text-[16px] font-bold">WhoAsked • BBM</div>
              <div className="text-[12px] text-zinc-500 leading-relaxed mt-1">Chat = pengganti SMS.<br />Call = pengganti Telepon.<br />Pilih chat di kiri, atau pencet + buat baru.</div>
              <button onClick={handleNewChat} className="mt-3 px-4 py-2 rounded-full bg-black text-white text-[12px] font-bold">+ New Chat</button>
            </div>
          </div>
        )}
      </div>

      {isMobile && !activeId && <button onClick={handleNewChat} className="flex items-center justify-center fixed right-4 bottom-20 z-[55] size-14 rounded-full bg-black text-white shadow-xl text-[24px] font-bold">+</button>}
    </div>
  )
}
