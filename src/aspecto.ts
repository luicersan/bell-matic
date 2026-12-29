import { Color, type Group, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import type { Modelo, PiezaEscena } from '../juez/contrato';
import { type Certeza, type Datos, dientes, pieza, type Pieza } from './datos';
import type { Exterior } from './exterior';
import { CERTEZAS, type Torsion } from './materiales';
import type { EstadoReloj } from './simulacion';

export type Criterio = 'metal' | 'dientes' | 'posicion' | 'forma' | 'altura';
/** Capas en el orden en que se quitan por el lado de los puentes y, al final, las de la esfera. */
export const CAPAS = ['automático', 'puentes', 'cuerda de alarma', 'rodaje', 'escape', 'platina', 'corona', 'minutería', 'alarma', 'calendario', 'rubíes', 'tornillos', 'tubos', 'caja'];

const RESALTE = new Color(0x6b4200), NADA = new Color(0);
interface Vista { p: PiezaEscena; dato: Pieza; capa: string; mallas: { m: Mesh; mat: MeshStandardMaterial; color: Color }[]; altura: number; aparte: number }

/** Qué se ve y cómo: capas, aislamiento, colores de certeza, resalte y despiece. */
export class Aspecto {
  readonly piezas: Vista[]; readonly capas: string[];
  private ocultas = new Set<string>(); private solo: Set<string> | undefined; private elegida: string | undefined; private abierto = 0;
  private readonly espirales: { t: Torsion; ref: string }[] = [];

  /** Vueltas del barrilete en toda la reserva: una vuelta del centro por hora. */
  private readonly vueltas: number;
  constructor(d: Datos, modelo: Modelo, private readonly exterior: Exterior) {
    this.vueltas = d.calibre.reservaHoras.valor * dientes(d, { ref: '224805', parte: 'pinon' }) / dientes(d, { ref: '205805', parte: 'rueda' });
    // Un tornillo o un tubo se oculta con la pieza que sujeta o que lo lleva
    const existe = (r: string): boolean => d.piezas.some((q) => q.ref === r);
    this.piezas = modelo.piezas.map((p) => {
      const dato = pieza(d, p.ref), s = dato.sujeta?.[p.ejemplar], h = dato.altura.valor, [a = 0, b = 0] = (Array.isArray(h[0]) ? h[p.ejemplar] ?? [] : h) as number[], mallas: Vista['mallas'] = [];
      p.objeto.traverse((o) => { const mat = (o as Mesh).material as MeshStandardMaterial | undefined; if (mat && !exterior.rotulos.includes(o as Mesh)) mallas.push({ m: o as Mesh, mat, color: mat.color.clone() }); });
      for (const { mat } of mallas) if (mat.userData.torsion) { const c = dato.cuerpos.find((q) => q.tipo === 'espiral'), t = mat.userData.torsion as Torsion; t.radios.value = [c?.interior ?? 0, c?.radio ?? 1]; this.espirales.push({ t, ref: p.ref }); }
      return { p, dato, capa: s && existe(s) ? pieza(d, s).capa : dato.sujeta ? 'platina' : dato.capa, mallas, altura: (a + b) / 2, aparte: 0 };
    });
    this.capas = CAPAS.filter((c) => this.piezas.some((v) => v.capa === c));
    this.ordena();
  }

  /** Reparte las piezas a lo largo del eje, en el orden de su altura. Un tornillo sale por delante de lo que sujeta. */
  private ordena(): void {
    const centro = 3, LARGO = 9;
    for (const v of this.piezas) {
      let z = v.altura; const sujeta = v.dato.sujeta?.[v.p.ejemplar];
      if (sujeta && v.dato.haciaPuentes) z += v.dato.haciaPuentes[v.p.ejemplar] ? 1.1 : -1.1;
      v.aparte = -(z - centro) * LARGO;
    }
  }
  /** Despiece, de 0 (montado) a 1. */
  despieza(k: number): void {
    const t = k * k * (3 - 2 * k), antes = this.abierto; if (t === antes) return; this.abierto = t;
    for (const v of this.piezas) v.p.objeto.position.z += v.aparte * (t - antes);
    this.exterior.esfera.position.z = 38 * t; this.exterior.caja.position.z = 62 * t;
  }
  get despiece(): number { return this.abierto; }

  /** La espiral del volante tiene fijo el extremo de fuera; los muelles, uno en el árbol y otro en su alojamiento. */
  muelles(e: EstadoReloj): void {
    for (const { t, ref } of this.espirales) {
      const g = (r: string): number => e.angulos[r] ?? 0;
      if (ref === '310470') { t.dentro.value = 0; t.fuera.value = -g(ref); }
      if (ref === '401805') { t.fuera.value = 0; t.dentro.value = -2 * Math.PI * this.vueltas * (1 - e.cuerda); }
      if (ref === '416805') { t.dentro.value = 0; t.fuera.value = -g(ref); }
    }
  }

  capa(c: string, visible: boolean): void { if (visible) this.ocultas.delete(c); else this.ocultas.add(c); this.pinta(); }
  visible(c: string): boolean { return !this.ocultas.has(c); }
  capasVisibles(cs: string[] | undefined): void { this.ocultas = new Set(cs ? this.capas.filter((c) => !cs.includes(c)) : []); this.pinta(); }
  /** Deja solo esas piezas; el resto queda como sombra. Sin valor, vuelven todas. */
  aisla(refs: string[] | undefined): void { this.solo = refs?.length ? new Set(refs) : undefined; this.exteriorVisible(); this.pinta(); }
  private esfera = true; private caja = false;
  /** La esfera y la caja estorban cuando se aíslan piezas: vuelven al terminar. */
  exteriorVisible(que: { esfera?: boolean; caja?: boolean } = {}): void {
    this.esfera = que.esfera ?? this.esfera; this.caja = que.caja ?? this.caja; this.exterior.esfera.visible = this.esfera && !this.solo; this.exterior.caja.visible = this.caja && !this.solo;
  }
  get aisladas(): boolean { return this.solo !== undefined; }
  elige(ref: string | undefined): void { this.elegida = ref; this.pinta(); }

  criterio: Criterio = 'metal';
  colorea(c: Criterio): void { this.criterio = c; this.pinta(); }
  certeza(p: Pieza): Certeza | undefined {
    if (this.criterio === 'posicion') return p.posicion.certeza;
    if (this.criterio === 'forma') return p.formaCuerpos.certeza;
    if (this.criterio === 'altura') return p.altura.certeza;
    const orden: Certeza[] = ['documentado', 'medido', 'deducido', 'estimado'], v = Object.values(p.dientes ?? {}).map((z) => orden.indexOf(z.certeza)); return v.length ? orden[Math.max(...v)] : undefined;
  }

  private pinta(): void {
    for (const v of this.piezas) {
      const fuera = this.ocultas.has(v.capa), sombra = this.solo !== undefined && !this.solo.has(v.p.ref); v.p.objeto.visible = !fuera || this.solo?.has(v.p.ref) === true;
      const c = this.criterio === 'metal' ? undefined : this.certeza(v.dato), gris = this.criterio === 'dientes' && !c;
      for (const { m, mat, color } of v.mallas) {
        mat.color.copy(c ? new Color(CERTEZAS[c].color) : gris ? new Color(0x3a4048) : color); mat.metalness = this.criterio === 'metal' ? mat.userData.metalness ??= mat.metalness : ((mat.userData.metalness ??= mat.metalness), 0.15);
        mat.emissive.copy(v.p.ref === this.elegida ? RESALTE : NADA);
        if (mat.transparent !== sombra) { mat.transparent = sombra; mat.needsUpdate = true; } mat.opacity = sombra ? 0.07 : 1; mat.depthWrite = !sombra; m.renderOrder = sombra ? 2 : 0; m.raycast = sombra ? () => undefined : Object.getPrototypeOf(m).raycast as Mesh['raycast'];
      }
      for (const r of this.exterior.rotulos) if (r.name === v.p.ref) r.visible = !sombra && this.criterio === 'metal';
    }
  }
}
export const objetoDe = (o: Object3D | null): string | undefined => { for (let q = o; q; q = q.parent) if (q.name && (q as Group).isGroup) return q.name; return undefined; };
