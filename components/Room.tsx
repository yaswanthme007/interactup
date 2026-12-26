'use client'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import data from '@/content/practice.json'
import { copy, tame, whatsapp } from '@/lib/share'

// Two people, one call, no server of ours. The invitation and the reply are carried by the people themselves.
type State = 'idle' | 'busy' | 'waiting' | 'replied' | 'on' | 'lost'
const b64 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
const squeeze = async (s: string) => b64(new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()))
const open = async (s: string) => new Response(new Blob([Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
const gathered = (pc: RTCPeerConnection) => new Promise<void>(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 3500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r() } }) })
const hashNow = () => location.hash, onHash = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
export function Room() {
  const hash = useSyncExternalStore(onHash, hashNow, () => ''), invite = hash.match(/^#room=([\w-]+)$/)?.[1] ?? null
  const [state, setState] = useState<State>('idle'), [code, setCode] = useState(''), [paste, setPaste] = useState(''), [err, setErr] = useState(''), [ok, setOk] = useState(false), [topic, setTopic] = useState(data.topics.en[0]), [turn, setTurn] = useState<{ mine: boolean; left: number } | null>(null)
  const x = useRef<{ pc: RTCPeerConnection | null; ch: RTCDataChannel | null; me: MediaStream | null; ctx: AudioContext | null; raf: number; host: boolean; id: number }>({ pc: null, ch: null, me: null, ctx: null, raf: 0, host: false, id: 0 }), ear = useRef<HTMLAudioElement>(null), pair = useRef<HTMLDivElement>(null)
  const stop = useCallback((to: State = 'idle') => { const c = x.current; clearInterval(c.id); cancelAnimationFrame(c.raf); c.ch?.close(); c.pc?.close(); c.me?.getTracks().forEach(t => t.stop()); c.ctx?.close(); Object.assign(c, { pc: null, ch: null, me: null, ctx: null }); setTurn(null); setState(to) }, [])
  useEffect(() => () => { const c = x.current; clearInterval(c.id); cancelAnimationFrame(c.raf); c.pc?.close(); c.me?.getTracks().forEach(t => t.stop()); c.ctx?.close() }, [])
  const clockOn = (mine: boolean, secs: number) => { const c = x.current, end = Date.now() + secs * 1000; clearInterval(c.id); setTurn({ mine, left: secs }); c.id = window.setInterval(() => { const l = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setTurn({ mine, left: l }); if (!l) clearInterval(c.id) }, 250) }
  const wire = (ch: RTCDataChannel) => { x.current.ch = ch; ch.onmessage = e => { try { const m = JSON.parse(String(e.data).slice(0, 2000)); if (m.k === 'topic') setTopic(tame(m.v, 140)); if (m.k === 'turn') clockOn(m.v === true, 60) } catch { /* not ours */ } } }
  const setup = async (host: boolean) => {
    const c = x.current; c.host = host; c.me = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    const pc = (c.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })); c.me.getTracks().forEach(t => pc.addTrack(t, c.me!)); c.ctx = new AudioContext(); void c.ctx.resume()
    const meter = (s: MediaStream, prop: string) => { const an = c.ctx!.createAnalyser(); an.fftSize = 512; c.ctx!.createMediaStreamSource(s).connect(an); const buf = new Float32Array(512); let l = 0; return () => { an.getFloatTimeDomainData(buf); let q = 0; for (const v of buf) q += v * v; l += (Math.min(1, Math.sqrt(q / 512) * 8) - l) * 0.3; pair.current?.style.setProperty(prop, l.toFixed(3)) } }
    const meters = [meter(c.me, '--me')], loop = () => { meters.forEach(f => f()); c.raf = requestAnimationFrame(loop) }; loop()
    pc.ontrack = e => { ear.current!.srcObject = e.streams[0]; void ear.current!.play().catch(() => {}); meters[1] = meter(e.streams[0], '--you') }
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'connected') setState('on'); if (pc.connectionState === 'failed') { setErr('The two networks would not connect. Mobile data and some college networks block direct calls. Try again on home Wi-Fi.'); stop('lost') } if (pc.connectionState === 'disconnected') { setErr('The other person dropped off.'); stop('lost') } }
    return pc
  }
  const fail = (e: unknown) => { setErr((e as Error)?.name === 'NotAllowedError' ? 'The microphone is off. Allow it from the icon beside the web address, then try again.' : 'That didn’t work. Check the code is complete, and that this browser can make calls.'); stop('idle') }
  const start = async () => { setErr(''); setState('busy'); try { const pc = await setup(true); wire(pc.createDataChannel('room')); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); setCode(await squeeze(pc.localDescription!.sdp)); setOk(false); setState('waiting') } catch (e) { fail(e) } }
  const answer = async () => { setErr(''); setState('busy'); try { const sdp = await open(invite!), pc = await setup(false); pc.ondatachannel = e => wire(e.channel); await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); setCode(await squeeze(pc.localDescription!.sdp)); setOk(false); setState('replied') } catch (e) { fail(e) } }
  const connect = async () => { setErr(''); try { await x.current.pc!.setRemoteDescription({ type: 'answer', sdp: await open(paste.trim()) }) } catch { setErr('That reply code isn’t complete. Ask them to copy all of it.') } }
  const send = (m: object) => { try { x.current.ch?.send(JSON.stringify(m)) } catch { /* the channel is still opening */ } }
  const deal = () => { const l = data.topics.en, t = l[Math.floor(Math.random() * l.length)]; setTopic(t); setTurn(null); clearInterval(x.current.id); send({ k: 'topic', v: t }) }
  const give = (mine: boolean) => { clockOn(mine, 60); send({ k: 'turn', v: !mine }) }
  const link = typeof window === 'undefined' ? '' : `${location.origin}/together#room=${code}`
  return <div className="room" data-state={state}>
    <div className="pair" ref={pair} aria-hidden="true"><svg viewBox="0 0 48 40"><path d="M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z" /></svg><svg viewBox="0 0 48 40" className="you"><path d="M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z" /></svg></div>
    <audio ref={ear} autoPlay />
    <div className="room-side" aria-live="polite">
      {(state === 'idle' || state === 'lost') && <>{invite ? <><h3>Someone is waiting for you.</h3><p>Join with your voice only. You’ll get a short code to send back, and then you’re connected.</p><div className="row"><button className="btn ink" onClick={answer}>Join the room</button></div></> : <><h3>Open a room for two</h3><p>Send the invitation to someone you know. They send a code back, you paste it, and you can hear each other.</p><div className="row"><button className="btn ink" onClick={start}>Open a room</button></div></>}</>}
      {state === 'busy' && <><h3>Getting ready</h3><p>Allow the microphone if your browser asks. This takes a few seconds.</p></>}
      {state === 'waiting' && <><h3>1. Send the invitation</h3><div className="row"><a className="btn ink" href={whatsapp(`Practise speaking with me. Open this, then send me the code it gives you: ${link}`)} target="_blank" rel="noopener">Send on WhatsApp</a><button className="btn line-ink" onClick={async () => setOk(await copy(link))}>{ok ? 'Link copied' : 'Copy the link'}</button></div><h3 className="then">2. Paste the code they send back</h3><div className="field"><label htmlFor="rp" className="sr">Reply code</label><textarea id="rp" rows={3} value={paste} onChange={e => setPaste(e.target.value)} placeholder="Paste it here" /></div><div className="row"><button className="btn ink" onClick={connect} disabled={!paste.trim()}>Connect</button><button className="plain" onClick={() => stop()}>Cancel</button></div><p className="hint">Keep this page open while you wait.</p></>}
      {state === 'replied' && <><h3>Send this code back</h3><p>As soon as they paste it, you’re connected. Keep this page open.</p><textarea readOnly rows={3} value={code} aria-label="Your reply code" onFocus={e => e.target.select()} className="code" /><div className="row"><button className="btn ink" onClick={async () => setOk(await copy(code))}>{ok ? 'Code copied' : 'Copy the code'}</button><button className="plain" onClick={() => stop()}>Cancel</button></div></>}
      {state === 'on' && <><p className="hint">You can hear each other.</p><p className="topic-now">{topic}</p>{turn && <p className="turn"><b>{turn.left}</b>{turn.left ? (turn.mine ? 'Your minute. Talk.' : 'Their minute. Just listen.') : 'Time. Tell them one thing they did well.'}</p>}<div className="row"><button className="btn ink" onClick={() => give(true)}>I’ll go first</button><button className="btn line-ink" onClick={() => give(false)}>You go</button><button className="btn line-ink" onClick={deal}>New topic</button><button className="plain" onClick={() => stop()}>Hang up</button></div></>}
      {err && <p className="err" role="alert">{err}</p>}
      <p className="hint">Your voices go straight from one device to the other and are not recorded. To find each other, your browsers ask a public Google address server, and the code contains your network address, so only send it to people you trust.</p>
    </div>
  </div>
}
