"""Compares links and visible text of the original InteractUp pages with this site. Usage: python -I scripts/compare.py <folder with original files>"""
import re, sys, glob, html, os
sys.stdout.reconfigure(encoding='utf-8')
src = sys.argv[1]
old = {f: open(os.path.join(src, f), encoding='utf-8', errors='ignore').read() for f in ('index.html', 'app.js', 'immersion.html')}
new = ''
for g in ('content/*', 'components/*.tsx', 'story/*.tsx', 'app/**/*.tsx', 'lib/*.ts'):
    for f in glob.glob(g, recursive=True):
        if os.path.isfile(f): new += open(f, encoding='utf-8').read() + '\n'
norm = lambda s: re.sub(r'[^a-z0-9₹]+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s.replace('\\n', ' '))).lower()).strip()
links = set()
for t in old.values(): links |= set(re.findall(r'https?://[^\s"\'`<>\\)]+', t))
want = ('forms.gle', 'unstop.com', 'whatsapp', 'wa.me', 'linkedin.com', 'instagram.com', 'docs.google', 'youtube', 'calendly', 'x.com/')
miss = sorted(l for l in links if any(w in l for w in want) and l.rstrip('/').split('?')[0] not in new and '${' not in l)
print('LINKS not carried over:', len(miss)); [print('  ', m[:150]) for m in miss]
N = norm(new); words = set(N.split())
for f in ('index.html', 'immersion.html'):
    t = re.sub(r'<(script|style|svg|head)\b.*?</\1>', ' ', old[f], flags=re.S | re.I); t = re.sub(r'<!--.*?-->', ' ', t, flags=re.S)
    seen, out = set(), []
    for m in re.finditer(r'<(h[1-4]|p|li|strong|dt|dd|td)\b[^>]*>(.*?)</\1>', t, flags=re.S | re.I):
        s = norm(m[2])
        if len(s) < 14 or s in seen: continue
        seen.add(s)
        if s in N: continue
        w = s.split(); hit = sum(' '.join(w[i:i + 3]) in N for i in range(max(1, len(w) - 2))) / max(1, len(w) - 2)
        if hit < .45: out.append((round(hit, 2), m[1], s[:170]))
    print(f'\n{f}: {len(seen)} text blocks, {len(out)} not clearly present'); [print('  ', *o) for o in out]
