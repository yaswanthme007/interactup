import Link from 'next/link'
import people from '@/content/committee.json'

/** The committee, passing by as you scroll. */
export function Faces() {
  return <section className="faces"><div className="wrap"><h2 className="big">Meet the people in the room.</h2><p className="lead">InteractUp’s National Core Committee. Keep scrolling and they’ll come past.</p></div>
    <div className="faces-row" tabIndex={0} role="group" aria-label="Committee members"><ul>{people.filter(p => p.image).map((p, i) => <li key={p.name}><div className={`pic c${i % 4}`}><img src={`/img/${p.image}.webp`} alt="" loading="lazy" /></div><div className="face-say"><h3>{p.name}</h3><p>{p.trait.split(' | ')[0]}</p></div></li>)}</ul></div>
    <div className="wrap"><Link className="link" href="/about#committee">Meet the whole committee</Link></div></section>
}
