import type { Metadata } from 'next'
import { Chain } from '@/components/Chain'
import { Room } from '@/components/Room'
import { Battle } from '@/components/Battle'
import { PartnerFinder } from '@/components/Tools'
export const metadata: Metadata = { title: 'Together', description: 'Pass the microphone across India, open a practice room for two, or run a campus battle.' }
export default function Page() { return <>
  <Chain />
  <section className="wrap body" id="room"><h2 className="big">Practise with one other person</h2><p className="lead">A private voice room. One minute each, then swap.</p><Room /></section>
  <section className="band pink" id="battle"><div className="wrap"><h2 className="big">Run a campus battle</h2><p className="lead">A clock and a scoreboard for a real room. Put it on the projector.</p><Battle /></div></section>
  <section className="wrap body" id="partner"><h2 className="big">Find a practice partner</h2><p className="lead">Pick what suits you. We write the message, you post it in the community.</p><PartnerFinder /></section></> }
