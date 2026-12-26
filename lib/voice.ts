// Measures how loud you are, on the device. Nothing is recorded or sent anywhere.
type Voice = { readonly stream: MediaStream | null; level: number; raw: number; on: boolean; held: boolean; start(): Promise<void>; stop(): void; hold(v: boolean): void }
let ctx: AudioContext | null = null, stream: MediaStream | null = null, timer = 0

export const voice: Voice = {
  get stream() { return stream },
  level: 0, raw: 0, on: false, held: false,
  async start() {
    if (voice.on) return
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    ctx = new AudioContext(); await ctx.resume()
    const an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.2
    ctx.createMediaStreamSource(stream).connect(an)
    const buf = new Float32Array(an.fftSize); voice.on = true
    timer = window.setInterval(() => {
      an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x
      const rms = Math.sqrt(s / buf.length)
      voice.raw = rms; if (!voice.held) voice.level = Math.min(1, Math.max(0, (rms - 0.012) * 7.5))
    }, 33)
  },
  stop() {
    clearInterval(timer); stream?.getTracks().forEach(t => t.stop()); ctx?.close(); ctx = null; stream = null
    voice.on = false; voice.raw = 0; if (!voice.held) voice.level = 0
  },
  hold(v) {
    voice.held = v; if (!v) { voice.level = 0; return }
    const t0 = performance.now()
    const run = () => { if (!voice.held) return; const t = (performance.now() - t0) / 1000; voice.level = Math.min(1, t * 1.4) * (0.72 + 0.28 * Math.sin(t * 9) * Math.sin(t * 3.7)); requestAnimationFrame(run) }
    run()
  },
}
