'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar, SessionItem } from '@/components/Sidebar'
import type { Session } from '@/components/Sidebar'
import { Phone, ChatCircleText, GearSix, ArrowUp, ArrowLeft, MagnifyingGlass, DotsThreeVertical, Microphone } from '@phosphor-icons/react'

type Message = { role: string; content: string }

export default function Home() {
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeId, setActiveId] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [showDotMenu, setShowDotMenu] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [mode, setMode] = useState<'chat' | 'call'>('chat')
  const scrollRef = useRef<HTMLDivElement>(null)
  const [leftPercent, setLeftPercent] = useState(35)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const [isMobile, setIsMobile] = useState(false)
  const [now, setNow] = useState('')

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const t = () => setNow(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }))
    t()
    const id = setInterval(t, 30000)
    return () => clearInterval(id)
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

  useEffect(() => {
    setMessages([])
    setStreamingText('')
  }, [activeId])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, streamingText])

  const handleNewChat = () => {
    const id = String(Date.now())
    setSessions((s) => [{ id, title: 'New Chat' }, ...s])
    setActiveId(id)
    setMode('chat')
  }
  const handleSelect = (id: string) => { setActiveId(id); setMode('chat') }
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
    const history = [...messages, { role: 'user', content: text }]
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
      setMessages([...history, { role: 'assistant', content: full }])
      setStreamingText('')
    } catch (e) {
      setMessages([...history, { role: 'assistant', content: 'Sorry, failed connecting AI.' }])
    } finally {
      setIsStreaming(false)
    }
  }

  const canSend = inputValue.trim().length > 0 && !isStreaming
  const hasMessages = messages.length > 0 || streamingText.length > 0
  const activeTitle = sessions.find((s) => s.id === activeId)?.title || 'WhoAsked'

  return (
    <div ref={containerRef} style={{ '--sidebar-w': `${leftPercent}%` } as React.CSSProperties} className="flex flex-col w-full h-dvh bg-black text-white overflow-hidden font-sans">
      {/* BLACKBERRY STATUS BAR - LED + SIGNAL + BATTERY + JAM */}
      <div className="flex flex-none items-center gap-2 px-3 h-7 bg-black border-b border-zinc-800 text-[11px] tracking-wide">
        <span className="size-1.5 rounded-full bg-red-600 shadow-[0_0_6px_rgba(220,38,38,0.9)]" />
        <span className="text-zinc-400">3G</span>
        <span className="flex gap-[2px] items-end"><i className="block w-[3px] h-[4px] bg-white" /><i className="block w-[3px] h-[7px] bg-white" /><i className="block w-[3px] h-[10px] bg-white" /><i className="block w-[3px] h-[13px] bg-zinc-600" /></span>
        <span className="flex-1 text-center font-bold tracking-[0.2em]">WhoAsked</span>
        <span className="text-zinc-300">{now}</span>
        <span className="flex items-center gap-1"><span className="w-5 h-2.5 border border-zinc-400 rounded-[2px] p-[1px] flex"><i className="block h-full w-[80%] bg-emerald-400" /></span></span>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* WILAYAH PAGE - SIDEBAR + LIST */}
        {!collapsed && (
          <div className={`flex shrink-0 overflow-hidden ${activeId ? 'max-md:hidden' : 'max-md:w-full max-md:!w-full'}`} style={{ width: 'var(--sidebar-w)' }}>
            <Sidebar
              sessions={sessions}
              activeId={activeId}
              onSelect={handleSelect}
              onNewChat={handleNewChat}
              onCollapse={() => setCollapsed(true)}
              onOpenSettings={goSettings}
              onDeleteSession={handleDelete}
              onRenameSession={handleRename}
            />
            {/* BLACKBERRY LIST - kayak daftar SMS / Call Log */}
            <div className="flex flex-col flex-1 min-w-0 h-full bg-zinc-950 border-r border-zinc-800">
              <div className="flex flex-none items-center gap-2 px-3 py-3 border-b border-zinc-800">
                <button onClick={() => setMode('chat')} className={`flex-1 py-2 text-[12px] font-bold rounded-full border ${mode === 'chat' ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-300 border-zinc-700'}`}>CHAT • SMS</button>
                <button onClick={() => setMode('call')} className={`flex-1 py-2 text-[12px] font-bold rounded-full border flex items-center justify-center gap-1 ${mode === 'call' ? 'bg-emerald-400 text-black border-emerald-400' : 'bg-transparent text-zinc-300 border-zinc-700'}`}><Phone size={13} weight="fill" /> CALL</button>
                <button className="size-9 grid place-items-center rounded-full border border-zinc-700 text-zinc-300"><MagnifyingGlass size={16} /></button>
              </div>
              <div className="px-3 py-2 text-[11px] tracking-[0.15em] text-zinc-500 font-bold">{mode === 'chat' ? 'MESSAGES' : 'CALL LOG'} • {sessions.length}</div>
              <div className="flex-1 overflow-y-auto px-2 pb-2">
                {sessions.length === 0 ? (
                  <div className="mx-1 mt-2 rounded-xl border border-dashed border-zinc-800 p-4 text-center">
                    <div className="text-[13px] font-bold">No chats yet</div>
                    <div className="text-[12px] text-zinc-400 mt-1 leading-relaxed">Pencet tombol + di Sidebar.<br />List muncul di sini, chat-nya di kanan.</div>
                    <button onClick={handleNewChat} className="mt-3 px-4 py-2 rounded-full bg-white text-black text-[12px] font-bold">+ New Chat</button>
                  </div>
                ) : (
                  sessions.map((s) => (
                    <SessionItem key={s.id} session={s} active={s.id === activeId} onSelect={() => handleSelect(s.id)} onDelete={() => handleDelete(s.id)} onRename={(title) => handleRename(s.id, title)} />
                  ))
                )}
              </div>
              {/* BLACKBERRY TRACKPAD */}
              <div className="hidden md:flex flex-none items-center justify-center py-3 border-t border-zinc-800">
                <div className="flex items-center gap-3">
                  <span className="size-7 rounded-full bg-zinc-900 border border-zinc-700 grid place-items-center text-emerald-400 text-[10px]">◉</span>
                  <span className="w-14 h-9 rounded-md bg-zinc-900 border border-zinc-700 shadow-inner" />
                  <span className="size-7 rounded-full bg-zinc-900 border border-zinc-700 grid place-items-center text-red-500 text-[10px]">✕</span>
                </div>
              </div>
            </div>
          </div>
        )}
        {!collapsed && <div onMouseDown={() => { isDragging.current = true }} className="hidden md:block w-[4px] shrink-0 cursor-col-resize bg-zinc-800 hover:bg-white active:bg-white" />}

        {/* BLACKBERRY CHATROOM - kayak SMS, bukan AI chat READTalk */}
        <div className={`flex-1 flex flex-col min-w-0 min-h-0 relative bg-zinc-950 ${!activeId && !collapsed ? 'max-md:hidden' : ''}`}>
          <div className="flex flex-none items-center gap-2 px-3 py-2.5 bg-black border-b border-zinc-800">
            {isMobile && activeId && <button className="size-9 grid place-items-center rounded-full" aria-label="Back" onClick={() => setActiveId('')}><ArrowLeft size={20} weight="bold" /></button>}
            <span className="size-9 rounded-full bg-zinc-800 grid place-items-center font-bold text-[13px]">{activeTitle.slice(0, 1).toUpperCase()}</span>
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-bold truncate">{activeTitle}</div>
              <div className="text-[11px] text-emerald-400">● Available • {mode === 'chat' ? 'Chat' : 'Call'}</div>
            </div>
            <button onClick={() => setMode('call')} className="size-9 grid place-items-center rounded-full bg-emerald-500 text-black"><Phone size={17} weight="fill" /></button>
            <div className="relative">
              <button className="size-9 grid place-items-center rounded-full" aria-label="More" onClick={() => setShowDotMenu((v) => !v)}><DotsThreeVertical size={22} weight="bold" /></button>
              {showDotMenu && (
                <>
                  <div className="fixed inset-0 z-[99] bg-transparent" onClick={() => setShowDotMenu(false)} />
                  <div className="absolute right-0 top-[44px] z-[100] min-w-[180px] bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl p-1.5 flex flex-col">
                    <button className="flex items-center gap-2 text-left px-3 py-2.5 rounded-lg text-sm hover:bg-zinc-800" onClick={goSettings}><GearSix size={18} /> Settings</button>
                    <button className="flex items-center gap-2 text-left px-3 py-2.5 rounded-lg text-sm hover:bg-zinc-800" onClick={() => setCollapsed(true)}>Hide Sidebar</button>
                  </div>
                </>
              )}
            </div>
          </div>

          {activeId ? (
            <>
              <div className="flex-1 min-h-0 overflow-y-auto px-3 py-4 flex flex-col gap-3 bg-[#0a0a0a]" ref={scrollRef}>
                {!hasMessages ? (
                  <div className="flex-1 flex items-center justify-center text-center px-6">
                    <div>
                      <div className="mx-auto size-14 rounded-full bg-zinc-900 border border-zinc-800 grid place-items-center"><ChatCircleText size={26} /></div>
                      <div className="mt-3 font-bold text-[16px]">Mulai Chat</div>
                      <div className="text-[12px] text-zinc-400 leading-relaxed mt-1">Ini pengganti SMS, cuyy.<br />Ketik di bawah, kirim kayak SMS.</div>
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map((m, i) => (
                      m.role === 'user' ? (
                        <div key={i} className="self-end max-w-[85%]">
                          <div className="bg-emerald-500 text-black px-3 py-2.5 rounded-2xl rounded-br-[4px] text-[13px] leading-[1.5]">{m.content}</div>
                          <div className="text-right text-[10px] text-zinc-500 mt-1">{now} • ✓✓</div>
                        </div>
                      ) : (
                        <div key={i} className="self-start max-w-[85%]">
                          <div className="bg-zinc-800 text-white px-3 py-2.5 rounded-2xl rounded-bl-[4px] text-[13px] leading-[1.5]"><div className="text-[10px] font-bold text-zinc-400 mb-1">WhoAsked</div>{m.content}</div>
                          <div className="text-[10px] text-zinc-500 mt-1">{now}</div>
                        </div>
                      )
                    ))}
                    {streamingText && (
                      <div className="self-start max-w-[85%]"><div className="bg-zinc-800 px-3 py-2.5 rounded-2xl rounded-bl-[4px] text-[13px]">{streamingText}<span className="opacity-50">▍</span></div></div>
                    )}
                    {isStreaming && !streamingText && <div className="self-start text-[12px] text-zinc-400">Berpikir...</div>}
                  </>
                )}
              </div>
              {/* BLACKBERRY INPUT + KEYBOARD FEEL */}
              <div className="flex-none px-3 pt-2 pb-3 bg-black border-t border-zinc-800">
                <div className="flex items-end gap-2">
                  <button className="size-10 shrink-0 grid place-items-center rounded-full border border-zinc-700"><Microphone size={17} /></button>
                  <textarea className="flex-1 bg-zinc-900 border border-zinc-700 rounded-2xl px-3 py-2.5 text-[13px] outline-none resize-none placeholder:text-zinc-500" rows={1} placeholder="Type message — kayak SMS..." value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }} />
                  <button disabled={!canSend} onClick={handleSend} className="size-10 shrink-0 grid place-items-center rounded-full bg-white text-black disabled:opacity-30 disabled:cursor-not-allowed"><ArrowUp size={18} weight="bold" /></button>
                </div>
                {/* BLACKBERRY KEYBOARD STRIP - touchscreen feel */}
                <div className="hidden max-md:flex justify-between mt-2 px-1 text-[10px] text-zinc-500"><span>QWERTY</span><span>SPACE</span><span>SYM</span><span>ENTER ↵</span></div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center px-6">
              <div>
                <div className="mx-auto w-20 h-32 rounded-[18px] border-2 border-zinc-700 bg-zinc-950 p-2 flex flex-col gap-2"><div className="h-12 rounded-lg bg-zinc-900" /><div className="grid grid-cols-3 gap-1 flex-1">{Array.from({ length: 9 }).map((_, i) => <span key={i} className="rounded-[4px] bg-zinc-800" />)}</div></div>
                <div className="text-[18px] font-bold mt-4">WhoAsked • BlackBerry</div>
                <div className="text-[12px] text-zinc-400 leading-relaxed mt-1 max-w-[360px]">Chat = pengganti SMS.<br />Call = pengganti Telepon.<br />Pencet + di Sidebar buat mulai.</div>
                <button onClick={handleNewChat} className="mt-4 px-5 py-2.5 rounded-full bg-white text-black text-[13px] font-bold">+ New Chat</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FAB - cuma smartphone + belum ngobrol */}
      {isMobile && !activeId && <button onClick={handleNewChat} className="flex items-center justify-center fixed right-4 bottom-20 z-[55] size-14 rounded-full text-black bg-white shadow-[0_8px_24px_rgba(255,255,255,0.25)] font-bold">+</button>}
    </div>
  )
}
