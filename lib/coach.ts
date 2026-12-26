import type { Result } from './measure'
import type { Round } from './practice'
// A coach made of plain rules. No server, no account, no guessing: every line below points at a number you can see.
export type Advice = { good: string; fix: string; drill: string; mode: 'open' | 'breathe' | 'twister' | 'debate' | 'script'; shape: [string, boolean][] | null }
const s1 = (n: number) => n.toFixed(1)
export function coach(r: Result, len: number, mode: string, lang: string): Advice {
  const share = r.talk / len, good = r.talk < 4 ? 'You stood on the stage. Most people never do.'
    : r.pause <= 1.6 && r.talk > 12 ? `You never went quiet for more than ${s1(Math.max(r.pause, 0.1))} seconds. You sounded like you knew where you were going.`
      : r.fillers === 0 ? 'Not one filler word that we caught. That is rare.' : r.steady !== null && r.steady > 65 ? 'Your volume stayed level, so the last row heard the end of your sentences too.'
        : share > 0.7 ? `You filled ${Math.round(share * 100)}% of your time with actual talking.` : `You spoke for ${Math.round(r.talk)} seconds. That is ${Math.round(r.talk)} more than staying quiet.`
  let fix = 'Say it again with one real example in it. A story is easier to remember than a point.', drill = 'Try a debate next', to: Advice['mode'] = 'debate'
  if (r.talk < 6) [fix, drill, to] = ['Read the topic out loud as your first sentence. It buys you five seconds to think.', 'Breathe first, then try again', 'breathe']
  else if (r.pause > 4) [fix, drill, to] = [`Your longest gap was ${s1(r.pause)} seconds. When you get stuck, turn your last point into a question and answer it.`, 'Same length, new topic', 'open']
  else if (r.fillers !== null && r.fillers > 4) [fix, drill, to] = [`We caught ${r.fillers} filler words. Close your mouth between sentences. A silent pause sounds surer than “um”.`, 'Slow down with a tongue twister', 'twister']
  else if (r.wpm !== null && r.wpm > 170) [fix, drill, to] = [`${r.wpm} words a minute is quick. Land one idea, breathe, then start the next.`, 'Read a script at a set pace', 'script']
  else if (r.wpm !== null && r.wpm < 95 && lang === 'en') [fix, drill, to] = [`${r.wpm} words a minute is slow for a talk. Try joining two short sentences with “because”.`, 'Read a script at a set pace', 'script']
  else if (r.steady !== null && r.steady < 45) [fix, drill, to] = ['Your volume moved around a lot. Pick one bubble in the last row and talk to that one.', 'Same length, new topic', 'open']
  else if (mode === 'debate') [fix, drill, to] = ['Before you disagree, repeat their point in one line. People listen harder once they feel heard.', 'Argue the other side', 'debate']
  const t = r.text.toLowerCase(), shape: Advice['shape'] = r.text && lang === 'en' && (r.words ?? 0) > 25 ? [
    ['Gave a reason', /\b(because|since|so that|the reason|that's why|that is why)\b/.test(t)], ['Gave an example', /\b(for example|for instance|such as|imagine|once|last (week|year|month)|when i)\b/.test(t)],
    ['Asked a question', /\b(what if|why do|why does|have you|do you|would you|how many|who here)\b/.test(t)], ['Closed on purpose', /\b(in the end|to sum up|in short|finally|so next time|that's all|thank you|to conclude)\b/.test(t)]] : null
  return { good, fix, drill, mode: to, shape }
}
/** What moved between the last comparable round and this one. */
export function compare(now: Round, list: Round[]) {
  const was = [...list].reverse().find(r => r.at < now.at && r.mode === now.mode && r.len === now.len); if (!was) return null
  const row = (label: string, a: number | null, b: number | null, unit: string, up: boolean, slack: number) => (a === null || b === null ? null : { label, was: a, now: b, unit, better: Math.abs(b - a) <= slack ? null : up ? b > a : b < a })
  return [row('Time spent talking', Math.round(was.talk), Math.round(now.talk), 's', true, 1), row('Longest pause', +s1(was.pause), +s1(now.pause), 's', false, 0.3), row('Steady volume', was.steady, now.steady, '%', true, 3), row('Filler words', was.fillers, now.fillers, '', false, 0)].filter(x => x !== null)
}
