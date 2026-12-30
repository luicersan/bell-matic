import type { Datos } from './datos';

/** Timbre y tictac sintetizados. Los tonos del timbre están medidos en el vídeo 3; su reparto, su caída y todo el tictac son inventados. */
export class Sonido {
  activo = false;
  private ctx?: AudioContext; private salida?: AudioNode; private golpe?: AudioBuffer; private tic?: AudioBuffer;
  constructor(private readonly d: Datos) {}

  /** Solo puede llamarse desde un gesto del usuario: los navegadores no dejan sonar antes. */
  async enciende(): Promise<void> {
    this.activo = true; if (this.ctx) { await this.ctx.resume(); return; }
    const ctx = this.ctx = new AudioContext(), freno = ctx.createDynamicsCompressor(); freno.connect(ctx.destination); this.salida = freno;
    const onda = (dura: number, f: (t: number) => number): AudioBuffer => { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dura), ctx.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = f(i / ctx.sampleRate); return b; };
    const tonos = this.d.calibre.alarma.tonos.valor, pesos = [0.55, 1, 0.8, 0.35], ataque = (t: number): number => Math.min(1, t / 0.0004);
    this.golpe = onda(0.12, (t) => ataque(t) * (tonos.reduce((s, f, i) => s + (pesos[i] ?? 0.3) * Math.sin(2 * Math.PI * f * t + i) * Math.exp(-t * (38 + 14 * i)), 0) * 0.16 + (Math.random() - 0.5) * 0.3 * Math.exp(-t * 900)));
    this.tic = onda(0.03, (t) => ataque(t) * Math.exp(-t * 320) * (Math.sin(2 * Math.PI * 4200 * t) * 0.1 + (Math.random() - 0.5) * 0.16));
    await ctx.resume();
  }
  /** Verdadero cuando de verdad se oye: el navegador puede tenerlo en espera. */
  get oyendose(): boolean { return this.activo && this.ctx?.state === 'running'; }
  apaga(): void { this.activo = false; }
  private suena(b: AudioBuffer | undefined, dentroDe: number, volumen: number): void {
    if (!this.activo || !this.ctx || !this.salida || !b) return;
    const n = this.ctx.createBufferSource(), g = this.ctx.createGain(); n.buffer = b; g.gain.value = volumen; n.connect(g).connect(this.salida); n.start(this.ctx.currentTime + dentroDe);
  }
  /** Reparte `n` golpes por los `dt` segundos siguientes. */
  golpes(n: number, dt: number): void { for (let i = 0; i < Math.min(n, 8); i++) this.suena(this.golpe, 0.02 + dt * i / n, 0.75 + 0.25 * Math.random()); }
  tictac(par: boolean): void { this.suena(this.tic, 0, par ? 1 : 0.7); }
}
