import { NextResponse } from 'next/server'

const KINDS = new Set(['join', 'college', 'partner', 'immersion'])
const hits = new Map<string, number[]>()

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local', now = Date.now()
  const recent = (hits.get(ip) ?? []).filter(t => now - t < 60_000)
  if (recent.length >= 5) return NextResponse.json({ error: 'Too many tries. Wait a minute, then send again.' }, { status: 429 })
  hits.set(ip, [...recent, now]); if (hits.size > 5000) hits.clear()

  const text = await req.text(); if (text.length > 8000) return NextResponse.json({ error: 'That message is too long.' }, { status: 413 })
  let body: { kind?: unknown; fields?: unknown; website?: unknown }
  try { body = JSON.parse(text) } catch { return NextResponse.json({ error: 'Could not read the form.' }, { status: 400 }) }
  if (body?.website) return NextResponse.json({ saved: true })
  if (typeof body?.kind !== 'string' || !KINDS.has(body.kind) || !body.fields || typeof body.fields !== 'object' || Array.isArray(body.fields)) return NextResponse.json({ error: 'Could not read the form.' }, { status: 400 })
  const fields: Record<string, string> = {}
  for (const [k, v] of Object.entries(body.fields).slice(0, 12)) {
    if (typeof v !== 'string') continue
    const s = v.trim().slice(0, 1500); fields[k.slice(0, 40)] = /^[=+\-@]/.test(s) && !/^\+?[\d\s-]+$/.test(s) ? "'" + s : s // spreadsheets run cells that start like formulas
  }
  if (!fields.Name || !fields.Contact) return NextResponse.json({ error: 'Name and contact are needed.' }, { status: 400 })

  const hook = process.env.SHEET_WEBHOOK_URL
  if (!hook) return NextResponse.json({ saved: false })
  try {
    const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: body.kind, at: new Date().toISOString(), ...fields }), signal: AbortSignal.timeout(8000) })
    // Apps Script answers 200 even when the script fails, so only a plain "ok" counts as saved.
    if (!r.ok || (await r.text()).trim() !== 'ok') throw new Error('not saved')
    return NextResponse.json({ saved: true })
  } catch { return NextResponse.json({ saved: false }) }
}
