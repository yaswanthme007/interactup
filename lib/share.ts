// Links that carry their own contents. Everything after # stays in the browser and is never sent to our server.
export const pack = (v: unknown) => { const b = new TextEncoder().encode(JSON.stringify(v)); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
export function unpack(s: string): unknown { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))) } catch { return null } }
/** Text that came from somebody else's link: short, one line, and no web addresses. */
export const tame = (v: unknown, max: number) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/(https?:\/\/|www\.)\S+/gi, '').replace(/\S+\.(com|in|net|org|io|me|ly|xyz)(\/\S*)?/gi, '').replace(/\s+/g, ' ').trim().slice(0, max)
export const whatsapp = (text: string) => 'https://api.whatsapp.com/send?text=' + encodeURIComponent(text)
export function save(what: Blob | string, name: string, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(typeof what === 'string' ? new Blob([what], { type: type + ';charset=utf-8' }) : what); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }
export async function saveCanvas(c: HTMLCanvasElement, name: string) { const b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/png')); if (b) save(b, name) }
export async function copy(s: string) { try { await navigator.clipboard.writeText(s); return true } catch { const t = document.createElement('textarea'); t.value = s; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok } }
