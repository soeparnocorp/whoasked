'use client'

import { useState } from 'react'
import { Sidebar } from '@/components/Sidebar'
import { Chats, Phone, Brain, PaperPlaneTilt, PhoneCall } from '@phosphor-icons/react'

type Msg = { id: string; from: 'me' | 'you'; text: string; time: string }
type Chat = { id: string; name: string; last: string; time: string; unread: number; avatar: string; msgs: Msg[] }

const CHATS: Chat[] = [
  { id: '1', name: 'Soeparno', last: 'WhoAsked udah jalan?', time: '16:20', unread: 2, avatar: 'S', msgs: [{ id: 'm1', from: 'you', text: 'WhoAsked udah jalan?', time: '16:20' }, { id: 'm2', from: 'me', text: 'Udah, ini BlackBerry versi baru', time: '16:21' }] },
  { id: '2', name: 'WhoAsked Team', last: 'Call nya dites ya', time: '15:10', unread: 0, avatar: 'W', msgs: [{ id: 'm1', from: 'you', text: 'Call nya dites ya', time: '15:10' }] },
]

export default function Home() {
  const [activeId, setActiveId] = useState('1')
  const [mode, setMode] = useState<'chat' | 'call'>('chat')
  const [input, setInput] = useState('')
  const [chats, setChats] = useState(CHATS)
  const active = chats.find((c) => c.id === activeId) || chats[0]

  const send = () => {
    if (!input.trim()) return
    setChats((prev) => prev.map((c) => c.id === activeId ? { ...c, last: input, msgs: [...c.msgs, { id: Date.now().toString(), from: 'me', text: input, time: 'now' }] } : c))
    setInput('')
  }

  return (
    <div className="flex h-full w-full bg-ob-base-100 text-ob-base-300">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center justify-between px-4 h-11 border-b border-ob-border shrink-0">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs font-bold tracking-widest">WHOASKED</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-ob-base-100">
            <span>16:20</span>
            <span>4G</span>
            <span>87%</span>
          </div>
        </div>
        <div className="flex flex-1 min-h-0">
          <div className="w-full md:w-[340px] shrink-0 border-r border-ob-border flex flex-col max-md:hidden">
            <div className="p-3 flex items-center gap-2">
              <button onClick={() => setMode('chat')} className={`flex-1 h-9 rounded-full text-sm font-bold ${mode === 'chat' ? 'bg-ob-base-300' : 'bg-ob-base-200'}`}>Chat</button>
              <button onClick={() => setMode('call')} className={`flex-1 h-9 rounded-full text-sm font-bold ${mode === 'call' ? 'bg-ob-base-300' : 'bg-ob-base-200'}`}>Call</button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {chats.map((c) => (
                <button key={c.id} onClick={() => { setActiveId(c.id); setMode('chat') }} className={`w-full flex items-center gap-3 px-3 py-3 text-left ${c.id === activeId ? 'bg-ob-base-300' : ''}`}>
                  <span className="size-11 rounded-full bg-ob-base-400 flex items-center justify-center font-bold shrink-0">{c.avatar}</span>
                  <span className="flex-1 min-w-0">
                    <span className="flex justify-between"><span className="font-bold text-sm truncate">{c.name}</span><span className="text-[11px] text-ob-base-100">{c.time}</span></span>
                    <span className="flex justify-between"><span className="text-xs text-ob-base-100 truncate">{c.last}</span>{c.unread > 0 && <span className="size-5 rounded-full bg-red-500 text-white text-[11px] flex items-center justify-center">{c.unread}</span>}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 min-w-0 flex flex-col bg-ob-base-200">
            {mode === 'call' ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 p-4">
                <div className="size-24 rounded-full bg-ob-base-400 flex items-center justify-center text-3xl font-bold">{active.avatar}</div>
                <div className="text-center"><div className="font-bold">{active.name}</div><div className="text-xs text-ob-base-100">Calling via WhoAsked...</div></div>
                <div className="w-full max-w-[320px] aspect-video rounded-2xl bg-black text-white flex items-center justify-center text-sm">Lawan - layar gede</div>
                <div className="flex gap-3"><button className="size-12 rounded-full bg-ob-base-100 flex items-center justify-center"><Phone size={22} /></button><button className="size-12 rounded-full bg-red-500 text-white flex items-center justify-center"><PhoneCall size={22} /></button></div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 px-4 h-14 border-b border-ob-border bg-ob-base-100">
                  <span className="size-9 rounded-full bg-ob-base-400 flex items-center justify-center font-bold">{active.avatar}</span>
                  <span className="font-bold">{active.name}</span>
                  <span className="ml-auto text-xs text-emerald-500">● Online</span>
                </div>
                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                  {active.msgs.map((m) => (
                    <div key={m.id} className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${m.from === 'me' ? 'ml-auto bg-ob-base-1000 text-ob-inverted rounded-br-md' : 'bg-ob-base-100 rounded-bl-md'}`}>{m.text}<span className="block text-[10px] opacity-60 text-right">{m.time}</span></div>
                  ))}
                </div>
                <div className="p-3 bg-ob-base-100 border-t border-ob-border flex items-center gap-2">
                  <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Ketik pesan ala BBM..." className="flex-1 h-10 rounded-full bg-ob-base-200 px-4 text-sm outline-none" />
                  <button onClick={send} className="size-10 rounded-full bg-ob-base-1000 text-ob-inverted flex items-center justify-center"><PaperPlaneTilt size={18} /></button>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="md:hidden flex items-center justify-between px-4 h-10 border-t border-ob-border text-[11px] text-ob-base-100">
          <span className="flex items-center gap-1"><Chats size={14} /> BBM Mode</span>
          <span className="flex items-center gap-1"><Brain size={14} /> WhoAsked</span>
        </div>
      </div>
    </div>
  )
}
