// Copies InteractUp's published content into /content. Usage: node scripts/extract.mjs <folder with app.js, immersion.html, public-data.json>
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'
const src = process.argv[2]
const read = f => fs.readFileSync(path.join(src, f), 'utf8')
const literal = (code, name) => {
  const at = code.search(new RegExp(`const ${name}\\s*=\\s*[\\[{]`)); if (at < 0) throw new Error('missing ' + name)
  let i = code.indexOf('=', at) + 1; while (!'[{'.includes(code[i])) i++
  const start = i; let depth = 0, q = null
  for (; i < code.length; i++) { const c = code[i]
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue }
    if (`"'\``.includes(c)) { q = c; continue }
    if ('[{'.includes(c)) depth++; if (']}'.includes(c) && --depth === 0) break }
  return JSON.parse(JSON.stringify(vm.runInNewContext('(' + code.slice(start, i + 1) + ')', Object.create(null), { timeout: 1000 })))
}
const out = (f, d) => fs.writeFileSync(path.join('content', f), JSON.stringify(d, null, 2) + '\n')
const app = read('app.js'), imm = read('immersion.html')
const pub = JSON.parse(read('public-data.json')); const data = pub.data || pub.teamData || pub
const find = k => { const w = [data, pub]; while (w.length) { const o = w.shift(); if (o && typeof o === 'object') { if (o[k]) return o[k]; w.push(...Object.values(o)) } } }
out('programme-details.json', literal(app, 'initiativesData').map(({ id, name, cost, costType, duration, desc, details, benefits, applyUrl }) => ({ id, name, cost, costType, duration, desc, details, benefits, applyUrl })))
out('topics.json', literal(app, 'genZTopics'))
out('ladder.json', literal(app, 'levels').map(({ name, badge }) => ({ name, badge })))
out('gallery.json', literal(app, 'galleryItems').map(({ id, type, category, tag, title, desc }) => ({ id, type, category, tag, title, desc })))
const people = find('committeeMembers')
fs.mkdirSync(path.join(src, 'media'), { recursive: true })
out('committee.json', people.map(p => { const slug = p.name.toLowerCase().split(' ')[0]; let image = null
  const m = /^data:image\/(\w+);base64,(.+)$/s.exec(p.image || '')
  if (m) { fs.writeFileSync(path.join(src, 'media', slug + '.png'), Buffer.from(m[2], 'base64')); image = slug } else if (/committee\//.test(p.image || '')) image = slug
  return { name: p.name, role: p.desc, trait: p.trait, tenure: p.tenure, image } }))
out('competitions-source.json', find('competitions').map(({ id, title, badge, desc, link }) => ({ id, title, badge, desc, link })))
out('impact.json', find('impactContent') || {})
const mon = literal(imm, 'featuredMonuments')
mon.forEach(m => { const s = m.name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, ''); fs.writeFileSync(path.join(src, 'media', 'delhi-' + s + '.jpg'), Buffer.from(m.img.split(',')[1], 'base64')); m.img = 'delhi-' + s })
out('immersion.json', { games: literal(imm, 'mindGames'), landmarks: mon, morePlaces: literal(imm, 'moreDelhiPlaces'), itinerary: literal(imm, 'itineraryData') })
