import { type PerspectiveCamera, Vector3 } from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type Lado = 'esfera' | 'puentes' | 'perfil';
/** Dirección de la cámara desde el centro, y lo que debe caber, en mm. */
const LADOS: Record<Lado, [number, number, number]> = { esfera: [0.1, -0.3, 1], puentes: [-0.3, -0.45, -1], perfil: [-1, 0.32, 0.42] };

/** Vuelos de la cámara. Un gesto del usuario los corta. */
export class Vuelo {
  private de?: { p: Vector3; o: Vector3 }; private a?: { p: Vector3; o: Vector3 }; private t = 1;
  constructor(private readonly camara: PerspectiveCamera, private readonly orbita: OrbitControls) { orbita.addEventListener('start', () => { this.t = 1; }); }
  /** `ancho`: mm que deben verse alrededor de `centro`. `hueco`: parte de la pantalla libre de paneles. */
  mira(lado: Lado | [number, number, number], centro: [number, number, number] = [0, 0, -3.5], ancho = 36, hueco: { x: number; y: number } = { x: 1, y: 1 }, deprisa = false): void {
    const d = new Vector3(...(typeof lado === 'string' ? LADOS[lado] : lado)).normalize(), tan = Math.tan(this.camara.fov * Math.PI / 360), o = new Vector3(...centro);
    const lejos = ancho / 2 / tan / Math.min(hueco.y, this.camara.aspect * hueco.x) * 1.08;
    this.de = { p: this.camara.position.clone(), o: this.orbita.target.clone() }; this.a = { p: d.multiplyScalar(lejos).add(o), o }; this.t = deprisa || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.999 : 0;
  }
  avanza(dt: number): void {
    if (this.t >= 1 || !this.de || !this.a) return;
    this.t = Math.min(1, this.t + dt / 0.9); const k = this.t * this.t * (3 - 2 * this.t), { de, a } = this;
    this.orbita.target.lerpVectors(de.o, a.o, k);
    // Gira alrededor del centro en vez de atravesarlo al cambiar de cara
    const u = de.p.clone().sub(de.o), v = a.p.clone().sub(a.o), l = u.length() + (v.length() - u.length()) * k, w = u.normalize().lerp(v.normalize(), k); if (w.lengthSq() < 0.05) w.add(new Vector3(0, -0.5, 0));
    this.camara.position.copy(this.orbita.target).addScaledVector(w.normalize(), l);
  }
}
