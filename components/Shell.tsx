'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { smoothScroll, settle } from '@/lib/scroll'
import { setSound, useSound } from '@/lib/sound'
import { loadPrefs, setPrefs, usePrefs } from '@/lib/prefs'
import { useT } from '@/lib/lang'
import { Finder } from './Finder'

const nav = [['/programs', 'Programs'], ['/events', 'Events'], ['/speak', 'Speak'], ['/hall', 'The hall'], ['/colleges', 'Colleges'], ['/partners', 'Partners']] as const
export const pageColor: Record<string, string> = { '/': '#cb220f', '/programs': '#a9cbf0', '/events': '#cb220f', '/speak': '#1f0410', '/colleges': '#ff9dbf', '/partners': '#a9cbf0', '/about': '#ff9dbf', '/join': '#ff9dbf', '/immersion': '#cb220f', '/streak': '#1f0410', '/hall': '#1f0410', '/together': '#1f0410', '/progress': '#ffd0dc', '/record': '#ff9dbf', '/editor': '#cb220f' }

export function BubbleMark({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 48 40" aria-hidden="true"><path fill="currentColor" d="M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z" /></svg>
}

/** A bubble grows out of the exact point you clicked and becomes the next page. */
function Transition() {
  const ref = useRef<HTMLCanvasElement>(null), path = usePathname(), router = useRouter()
  const st = useRef<{ mode: 'idle' | 'in' | 'wait' | 'out'; x: number; y: number; t: number; color: string; to: string }>({ mode: 'idle', x: 0, y: 0, t: 0, color: '', to: '' })

  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!, s = st.current
    let raf = 0
    const size = () => { const d = Math.min(devicePixelRatio, 1.5); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0) }
    const far = () => Math.hypot(Math.max(s.x, innerWidth - s.x), Math.max(s.y, innerHeight - s.y)) * 1.35
    const shape = (x: number, y: number, r: number, tail: number) => {
      g.beginPath(); g.ellipse(x, y - tail * 0.55, r * 1.12, r * 0.94, 0, 0, 7); g.fill()
      if (tail > 1) { g.beginPath(); g.moveTo(x, y + r * 0.62); g.quadraticCurveTo(x - r * 0.35, y + r * 0.3, x - r * 0.62, y - tail * 0.2); g.lineTo(x + r * 0.1, y); g.closePath(); g.fill() }
    }
    const draw = (now: number) => {
      const W = innerWidth, H = innerHeight, k = Math.max(0, Math.min(1, (now - s.t) / (s.mode === 'in' ? 460 : 520)))
      g.clearRect(0, 0, W, H); g.fillStyle = s.color
      if (s.mode === 'in') { const e = k * k * (3 - 2 * k), r = 14 + far() * Math.pow(e, 1.5); shape(s.x, s.y, r, r * (1 - e) * 0.9); if (k >= 1) { s.mode = 'wait'; s.t = now; router.push(s.to) } }
      else if (s.mode === 'wait') { g.fillRect(0, 0, W, H); if (now - s.t > 3000) { s.mode = 'out'; s.t = now } }
      else if (s.mode === 'out') {
        const e = 1 - Math.pow(1 - k, 3); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'
        const x = s.x, y = s.y; g.beginPath(); g.ellipse(x, y, far() * e * 1.12, far() * e, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'
        if (k >= 1) { s.mode = 'idle'; g.clearRect(0, 0, W, H); cv.style.visibility = 'hidden'; return }
      }
      raf = requestAnimationFrame(draw)
    }
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return
      const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname) return
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off') return
      e.preventDefault(); if (s.mode !== 'idle') return
      const b = a.getBoundingClientRect(), key = !e.clientX && !e.clientY
      Object.assign(s, { mode: 'in', x: key ? b.left + b.width / 2 : e.clientX, y: key ? b.top + b.height / 2 : e.clientY, t: performance.now(), color: pageColor[u.pathname] ?? '#ff9dbf', to: u.pathname + u.search + u.hash })
      router.prefetch(s.to); size(); cv.style.visibility = 'visible'; raf = requestAnimationFrame(draw)
    }
    document.addEventListener('click', click, true)
    if (s.mode !== 'idle') { size(); raf = requestAnimationFrame(draw) }
    return () => { document.removeEventListener('click', click, true); cancelAnimationFrame(raf) }
  }, [router])

  useLayoutEffect(() => {
    const s = st.current; if (s.mode !== 'wait') return
    const id = setTimeout(() => { s.mode = 'out'; s.t = performance.now() }, 60); return () => clearTimeout(id)
  }, [path])
  return <canvas ref={ref} className="wipe" aria-hidden="true" />
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(), [float, setFloat] = useState(false), [open, setOpen] = useState(false), [motion, setMotion] = useState(true), [find, setFind] = useState(false), sound = useSound(), prefs = usePrefs(), t = useT()
  const dlg = useRef<HTMLDialogElement>(null), list = useRef<HTMLUListElement>(null), blob = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const f = () => setFloat(scrollY > 40); f(); addEventListener('scroll', f, { passive: true })
    // Button tails follow the pointer.
    const p = (e: PointerEvent) => { const b = (e.target as Element).closest?.('.btn') as HTMLElement | null; if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--tail', Math.max(16, Math.min(r.width - 30, e.clientX - r.left - 7)) + 'px') }
    addEventListener('pointermove', p, { passive: true })
    const off = localStorage.getItem('motion') === 'off'; setMotion(!off); document.documentElement.dataset.motion = off ? 'off' : 'on'; smoothScroll(!off)
    return () => { smoothScroll(false); removeEventListener('scroll', f); removeEventListener('pointermove', p) }
  }, [])
  useEffect(() => { loadPrefs(); if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}) }, [])
  useEffect(() => { setOpen(false); settle() }, [path])
  useEffect(() => { const d = dlg.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  useLayoutEffect(() => {
    const f = () => { const a = list.current?.querySelector<HTMLElement>('[aria-current]'), b = blob.current!; if (!a) { b.style.opacity = '0'; return } b.style.opacity = '1'; b.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2 - 7}px)` }
    f(); document.fonts?.ready.then(f); addEventListener('resize', f); return () => removeEventListener('resize', f)
  }, [path, float])
  const toggle = () => { const n = !motion; setMotion(n); document.documentElement.dataset.motion = n ? 'on' : 'off'; localStorage.setItem('motion', n ? 'on' : 'off'); smoothScroll(n) }

  const dark = ['/', '/speak', '/streak', '/events', '/immersion', '/hall', '/together', '/editor'].includes(path) || !(path in pageColor)
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className={`bar ${float ? 'float' : ''} ${dark ? 'dark' : ''}`}>
      <Link href="/" className="brand"><BubbleMark />InteractUp</Link>
      <nav aria-label="Main"><ul ref={list}>{nav.map(([h, n]) => <li key={h}><Link href={h} aria-current={path === h ? 'page' : undefined}>{t(n)}</Link></li>)}</ul><span ref={blob} className="here" aria-hidden="true"><BubbleMark /></span></nav>
      <button className="find" onClick={() => setFind(true)} aria-haspopup="dialog" aria-label="Search" title="Search (press /)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg></button>
      <button className="sound" onClick={() => setSound(!sound)} aria-pressed={sound} aria-label="Sound" title={sound ? 'Turn sound off' : 'Turn sound on'}><i /><i /><i /><i /></button>
      <Link href="/join" className="btn small">{t('Join')}</Link>
      <button className="burger" onClick={() => setOpen(true)} aria-haspopup="dialog">{t('Menu')}</button>
    </header>
    <dialog ref={dlg} className="menu" onClose={() => setOpen(false)} aria-label="Menu">
      <button className="burger" onClick={() => setOpen(false)}>{t('Close')}</button>
      <ul>{[['/', 'Home'], ...nav, ['/together', 'Together'], ['/progress', 'Your garland'], ['/immersion', 'Delhi immersion'], ['/about', 'About']].map(([h, n]) => <li key={h}><Link href={h} onClick={() => path === h && setOpen(false)} aria-current={path === h ? 'page' : undefined}>{t(n)}</Link></li>)}</ul>
      <Link href="/join" className="btn">{t('Join InteractUp')}</Link>
    </dialog>
    <main id="main" tabIndex={-1}>{children}</main>
    <footer className="foot">
      <p className="foot-line">You don’t have to be great to start, but you have to start to be great.</p>
      <div className="foot-cols">
        <ul><li><Link href="/programs">Programs</Link></li><li><Link href="/events">Events</Link></li><li><Link href="/speak">Speak for 30 seconds</Link></li><li><Link href="/hall">The hall</Link></li><li><Link href="/progress">Your garland</Link></li><li><Link href="/together">Together</Link></li><li><Link href="/streak">Streak ladder</Link></li></ul>
        <ul><li><Link href="/colleges">Start a campus chapter</Link></li><li><Link href="/immersion">Delhi immersion</Link></li><li><Link href="/partners">Partner with us</Link></li><li><Link href="/about">About and committee</Link></li><li><Link href="/editor">Edit events</Link></li></ul>
        <ul><li><a href="https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0" target="_blank" rel="noopener">WhatsApp community</a></li><li><a href="https://www.linkedin.com/company/interactup/" target="_blank" rel="noopener">LinkedIn</a></li><li><a href="https://www.instagram.com/interactup/" target="_blank" rel="noopener">Instagram</a></li><li><a href="https://interactup.in/streak" target="_blank" rel="noopener">Verify a certificate</a></li></ul>
        <div className="comfort"><div className="pills" role="group" aria-label="Language of the home story and menu">{([['en', 'English'], ['hi', 'हिन्दी'], ['ta', 'தமிழ்']] as const).map(([k, n]) => <button key={k} lang={k} aria-pressed={prefs.ui === k} onClick={() => setPrefs({ ui: k })}>{n}</button>)}</div><button className="plain" onClick={() => setPrefs({ big: !prefs.big })} aria-pressed={prefs.big}>{prefs.big ? 'Normal text' : 'Larger text'}</button><button className="plain" onClick={() => setPrefs({ contrast: !prefs.contrast })} aria-pressed={prefs.contrast}>{prefs.contrast ? 'Normal contrast' : 'High contrast'}</button><button className="plain" onClick={toggle} aria-pressed={!motion}>{motion ? 'Pause all motion' : 'Resume motion'}</button><p className="fine">A concept redesign made for the InteractUp Nexus National Hackathon, not InteractUp’s official site. India boundary: <a href="https://github.com/datameet/maps" target="_blank" rel="noopener">DataMeet</a>, CC BY 4.0.</p></div>
      </div>
    </footer>
    <Finder open={find} setOpen={setFind} motion={motion} toggleMotion={toggle} />
    <Transition />
  </>
}
