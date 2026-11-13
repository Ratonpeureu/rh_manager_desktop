import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Video, VideoOff, MonitorUp, MessageSquare, PhoneOff, Minimize2, Maximize2, Send, X } from 'lucide-react'
import { Track, type Participant } from 'livekit-client'
import { useCall } from '@/lib/video/CallProvider'
import { tt } from '@/i18n/translate';

const initials = (n: string) => n.split(/\s+/).map((s) => s[0]).join('').slice(0, 2).toUpperCase() || '?'

function Tile({ p, source, speaking }: { p: Participant; source: Track.Source; speaking: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const pub = p.getTrackPublication(source)
  const track = pub?.track
  const on = !!track && !pub?.isMuted
  useEffect(() => {
    const el = ref.current
    if (!el || !track) return
    track.attach(el)
    return () => { track.detach(el) }
  }, [track, on])
  const name = p.name || p.identity
  return (
    <div className={['relative rounded-xl overflow-hidden bg-ink-800 aspect-video flex items-center justify-center', speaking ? 'ring-2 ring-accent-400' : ''].join(' ')}>
      {on ? <video ref={ref} autoPlay playsInline muted={p.isLocal} className="h-full w-full object-contain bg-black" />
        : <div className="h-16 w-16 rounded-full bg-accent-400 text-ink-900 font-bold text-xl flex items-center justify-center">{initials(name)}</div>}
      <div className="absolute start-2 bottom-2 flex items-center gap-1.5 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">
        {!p.isMicrophoneEnabled && <MicOff className="h-3 w-3 text-red-300" />}
        {name}{p.isLocal ? tt(" (vous)") : ''}{source === Track.Source.ScreenShare ? tt(" · écran") : ''}
      </div>
    </div>
  )
}

function AudioSink({ participants }: { participants: Participant[] }) {
  const sig = participants.filter((p) => !p.isLocal)
    .flatMap((p) => [Track.Source.Microphone, Track.Source.ScreenShareAudio].map((s) => p.getTrackPublication(s)?.trackSid ?? ''))
    .join('|')
  useEffect(() => {
    const els: HTMLMediaElement[] = []
    const tracks: any[] = []
    participants.forEach((p) => {
      if (p.isLocal) return
      for (const s of [Track.Source.Microphone, Track.Source.ScreenShareAudio]) {
        const t = p.getTrackPublication(s)?.track
        if (t) { const el = t.attach() as HTMLMediaElement; el.style.display = 'none'; document.body.appendChild(el); els.push(el); tracks.push(t) }
      }
    })
    return () => { tracks.forEach((t, i) => t.detach(els[i])); els.forEach((e) => e.remove()) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])
  return null
}

export function CallOverlay() {
  const c = useCall()
  const [chatOpen, setChatOpen] = useState(false)
  const [text, setText] = useState('')
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t) }, [])
  useEffect(() => { if (chatOpen) c.markChatRead() }, [chatOpen, c.chat.length])
  if (!c.meet) return null

  const elapsed = c.startedAt ? Math.floor((Date.now() - c.startedAt) / 1000) : 0
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`
  const shares = c.participants.filter((p) => p.getTrackPublication(Track.Source.ScreenShare)?.track)
  const Btn = ({ on, danger, onClick, children, title }: any) => (
    <button title={title} onClick={onClick} className={['h-10 w-10 rounded-full inline-flex items-center justify-center transition-colors relative', danger ? 'bg-red-600 text-white hover:bg-red-700' : on === false ? 'bg-white/10 text-red-300 hover:bg-white/20' : 'bg-white/10 text-white hover:bg-white/20'].join(' ')}>{children}</button>
  )

  if (c.view !== 'expanded') {
    if (c.view === 'hidden') return <AudioSink participants={c.participants} />
    return (
      <>
        <AudioSink participants={c.participants} />
        <div className="dk-chrome fixed end-4 bottom-10 z-[90] w-[300px] rounded-xl bg-ink-900 text-white shadow-raise-lg p-3 animate-slide-up">
          <div className="flex items-center gap-2 mb-2"><span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" /><span className="text-[12px] font-semibold truncate flex-1">{c.meet.titre}</span><span className="font-mono text-[11px] text-white/60">{clock}</span></div>
          <div className="flex items-center gap-2">
            <Btn on={c.isMicOn} onClick={c.toggleMic}>{c.isMicOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}</Btn>
            <Btn on={c.isCamOn} onClick={c.toggleCam}>{c.isCamOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}</Btn>
            <Btn onClick={() => c.setView('expanded')} title={tt("Agrandir")}><Maximize2 className="h-4 w-4" /></Btn>
            <div className="flex-1" />
            <Btn danger onClick={() => c.leaveMeet(false)} title={tt("Quitter")}><PhoneOff className="h-4 w-4" /></Btn>
          </div>
        </div>
      </>
    )
  }

  return (
    <div className="dk-chrome fixed start-0 end-0 z-[90] flex flex-col bg-ink-900 text-white animate-fade-in" style={{ top: 'var(--titlebar)', bottom: 'var(--statusbar)' }}>
      <AudioSink participants={c.participants} />
      <div className="h-11 px-4 flex items-center gap-3 border-b border-white/10">
        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
        <span className="font-semibold text-sm truncate">{c.meet.titre}</span>
        <span className="font-mono text-[12px] text-white/60">{clock}</span>
        <span className="text-[12px] text-white/50">{tt("{{length}} participant(s) · {{connectionState}}", { length: c.participants.length, connectionState: c.connectionState })}</span>
        <div className="flex-1" />
        <button className="h-8 px-3 rounded-md bg-white/10 hover:bg-white/20 text-[12px] inline-flex items-center gap-1.5" onClick={() => c.setView('minimized')}><Minimize2 className="h-3.5 w-3.5" />{" "}{tt("Réduire")}</button>
      </div>
      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 overflow-y-auto p-4">
          <div className={shares.length ? 'grid gap-3 grid-cols-1 xl:grid-cols-[2fr_1fr]' : 'grid gap-3 grid-cols-[repeat(auto-fit,minmax(280px,1fr))]'}>
            {shares.map((p) => <Tile key={p.identity + 'screen'} p={p} source={Track.Source.ScreenShare} speaking={false} />)}
            <div className={shares.length ? 'grid gap-3 grid-cols-2 xl:grid-cols-1 content-start' : 'contents'}>
              {c.participants.map((p) => <Tile key={p.identity} p={p} source={Track.Source.Camera} speaking={c.activeSpeakers.has(p.identity)} />)}
            </div>
          </div>
        </div>
        {chatOpen && (
          <div className="w-[320px] border-s border-white/10 flex flex-col">
            <div className="h-10 px-3 flex items-center border-b border-white/10 text-sm font-semibold"><span className="flex-1">{tt("Discussion")}</span><button onClick={() => setChatOpen(false)}><X className="h-4 w-4" /></button></div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {c.chat.map((m) => (
                <div key={m.id} className={m.mine ? 'text-end' : ''}>
                  <div className="text-[10px] text-white/40">{m.mine ? tt("Vous") : m.fromName}</div>
                  <div className={['inline-block rounded-lg px-3 py-1.5 text-[12.5px] max-w-full break-words', m.mine ? 'bg-accent-400 text-ink-900' : 'bg-white/10'].join(' ')}>{m.text}</div>
                </div>
              ))}
            </div>
            <form className="p-2 flex gap-2 border-t border-white/10" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { c.sendChat(text.trim()); setText('') } }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder={tt("Message…")} className="flex-1 h-9 rounded-md bg-white/10 px-3 text-[12.5px] outline-none select-text" />
              <button className="h-9 w-9 rounded-md bg-accent-400 text-ink-900 inline-flex items-center justify-center"><Send className="h-4 w-4" /></button>
            </form>
          </div>
        )}
      </div>
      <div className="h-16 flex items-center justify-center gap-3 border-t border-white/10">
        <Btn on={c.isMicOn} onClick={c.toggleMic} title={tt("Micro")}>{c.isMicOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}</Btn>
        <Btn on={c.isCamOn} onClick={c.toggleCam} title={tt("Caméra")}>{c.isCamOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}</Btn>
        <Btn on onClick={c.toggleScreen} title={tt("Partager l'écran")}><MonitorUp className="h-4 w-4" /></Btn>
        <Btn on onClick={() => setChatOpen((v) => !v)} title={tt("Discussion")}><MessageSquare className="h-4 w-4" />{c.unreadChat > 0 && <span className="absolute -top-1 -end-1 h-4 min-w-4 px-1 rounded-full bg-red-500 text-[9px] flex items-center justify-center">{c.unreadChat}</span>}</Btn>
        <Btn danger onClick={() => c.leaveMeet(false)} title={tt("Quitter")}><PhoneOff className="h-4 w-4" /></Btn>
        {c.isModerator && <button className="h-10 px-4 rounded-full bg-red-900/70 hover:bg-red-800 text-[12px] font-semibold" onClick={() => c.leaveMeet(true)}>{tt("Terminer pour tous")}</button>}
      </div>
    </div>
  )
}