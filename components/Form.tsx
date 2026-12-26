'use client'
import { useId, useRef, useState } from 'react'
import { links } from '@/content/site'

export type Field = { name: string; label: string; type?: 'text' | 'email' | 'tel' | 'number' | 'area' | 'select'; options?: string[]; hint?: string; optional?: boolean; value?: string; auto?: string }
export function Form({ kind, fields, send, extra }: { kind: 'join' | 'college' | 'partner' | 'immersion'; fields: Field[]; send: string; extra?: Record<string, string> }) {
  const id = useId(), form = useRef<HTMLFormElement>(null)
  const [err, setErr] = useState<Record<string, string>>({}), [state, setState] = useState<'idle' | 'busy' | 'saved' | 'ready'>('idle'), [msg, setMsg] = useState(''), [wa, setWa] = useState('')
  const check = (f: Field, v: string) => {
    if (!v.trim()) return f.optional ? '' : f.name === 'Name' ? 'What should we call you?' : f.name === 'Contact' ? 'Add a phone number or an email so someone can reply.' : f.type === 'select' ? 'Pick the closest one.' : 'This one is needed.'
    if (f.name === 'Contact' && !/^\S+@\S+\.\S{2,}$/.test(v.trim()) && v.replace(/\D/g, '').length < 10) return 'That is not a full email or a 10-digit number yet.'
    return ''
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); const d = new FormData(form.current!), out: Record<string, string> = { ...extra }, bad: Record<string, string> = {}
    for (const f of fields) { const v = String(d.get(f.name) ?? ''); const m = check(f, v); if (m) bad[f.name] = m; if (v.trim()) out[f.name] = v.trim() }
    setErr(bad); const firstBad = fields.find(f => bad[f.name]); if (firstBad) { (form.current!.elements.namedItem(firstBad.name) as HTMLElement).focus(); return }
    setState('busy'); setMsg('')
    setWa(`https://api.whatsapp.com/send?phone=${links.whatsappNumber}&text=` + encodeURIComponent(`Hi InteractUp! (${kind})\n` + Object.entries(out).map(([k, v]) => `${k}: ${v}`).join('\n')))
    try {
      const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, fields: out, website: d.get('website') }) }), j = await r.json()
      if (!r.ok) { setMsg(j.error); setState('idle'); return }
      setState(j.saved ? 'saved' : 'ready')
    } catch { setState('ready') }
  }
  if (state === 'saved' || state === 'ready') return <div className="sent" role="status" tabIndex={-1} ref={n => n?.focus()}>
    <svg viewBox="0 0 48 40" aria-hidden="true"><path className="b" d="M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z" /><path className="t" d="m15 18 6 6 12-12" pathLength={1} /></svg>
    <h3>{state === 'saved' ? 'Sent.' : 'Your message is ready.'}</h3>
    <p>{state === 'saved' ? 'It is saved in our demo sheet. You can also say hello directly on WhatsApp.' : 'Send it to InteractUp on WhatsApp. Everything you typed is already filled in.'}</p>
    <div className="row"><a className="btn ink" href={wa} target="_blank" rel="noopener">Open WhatsApp</a><button className="plain" onClick={() => setState('idle')}>Send another</button></div>
  </div>
  return <form ref={form} className="form" onSubmit={submit} noValidate>
    {fields.map(f => { const fid = id + f.name, e = err[f.name], p = { id: fid, name: f.name, defaultValue: f.value ?? '', 'aria-invalid': !!e, 'aria-describedby': e ? fid + 'e' : f.hint ? fid + 'h' : undefined, autoComplete: f.auto, onChange: () => e && setErr(x => ({ ...x, [f.name]: '' })) }
      return <div key={f.name + (f.value ?? '')} className={`field ${f.type === 'area' ? 'wide' : ''}`}>
        <label htmlFor={fid}>{f.label}{f.optional && <small> (optional)</small>}</label>
        {f.type === 'area' ? <textarea rows={4} maxLength={1500} {...p} /> : f.type === 'select' ? <select {...p}><option value="">Choose one</option>{f.options!.map(o => <option key={o}>{o}</option>)}</select> : <input type={f.type ?? 'text'} maxLength={200} {...p} />}
        {e ? <p className="err" id={fid + 'e'}>{e}</p> : f.hint && <p className="hint" id={fid + 'h'}>{f.hint}</p>}
      </div> })}
    <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <div className="wide"><button className="btn ink" disabled={state === 'busy'}>{state === 'busy' ? <span className="typing" aria-label="Sending"><i /><i /><i /></span> : send}</button>{msg && <p className="err" role="alert">{msg}</p>}</div>
  </form>
}
