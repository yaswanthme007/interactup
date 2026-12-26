'use client'
import { Fragment, useEffect, useRef, type CSSProperties } from 'react'

/** Splits a line into words that can each move on their own. */
export function Words({ text }: { text: string }) {
  const lines = text.split('\n'), n = text.split(/\s+/).length; let i = 0
  return <>{lines.map((l, k) => <Fragment key={k}>{k > 0 && <br />}{l.split(' ').map((w, j) => <Fragment key={j}>{j > 0 && ' '}<span className="w" style={{ '--i': i++, '--n': n } as CSSProperties}>{w}</span></Fragment>)}</Fragment>)}</>
}

/** A paragraph that is spoken as you scroll: each word lights up in turn. */
export function Spoken({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = ref.current!
    const f = () => { const r = el.getBoundingClientRect(), h = innerHeight; if (r.bottom < -h || r.top > h * 2) return; el.style.setProperty('--p', Math.max(0, Math.min(1, (h * 0.86 - r.top) / (r.height + h * 0.36))).toFixed(4)) }
    f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); return () => { removeEventListener('scroll', f); removeEventListener('resize', f) }
  }, [])
  return <p ref={ref} className="spoken"><Words text={text} /></p>
}
