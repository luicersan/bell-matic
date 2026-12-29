import { type BufferGeometry, ExtrudeGeometry, Path, Shape } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Cuerpo, type Datos, type Pieza } from './datos';

const VUELTA = 2 * Math.PI;

function circulo<T extends Path>(p: T, r: number, x = 0, y = 0): T {
  p.absarc(x, y, r, 0, VUELTA, false);
  return p;
}

/** Contorno de engrane: fondo recto, flanco radial y cabeza ojival. */
function perfil(d: Datos, z: number, m: number, esPinon: boolean, fase: number): Shape {
  const q = d.calibre.perfilDiente;
  const rp = m * z / 2, re = rp + m * q.cabeza.valor, ri = Math.max(rp * 0.45, rp - m * q.pie.valor);
  const medio = (esPinon ? q.grosorPinon : q.grosorRueda).valor * m / 2 / rp;
  const s = new Shape();
  const punto = (r: number, a: number, primero = false): void => {
    if (primero) s.moveTo(r * Math.cos(a), r * Math.sin(a)); else s.lineTo(r * Math.cos(a), r * Math.sin(a));
  };
  const OJIVA = 5;
  for (let i = 0; i < z; i++) {
    const c = fase + VUELTA * i / z;
    punto(ri, c - medio, i === 0);
    for (let k = 0; k <= OJIVA; k++) { const h = k / OJIVA; punto(rp + (re - rp) * h, c - medio * Math.sqrt(1 - h * h * 0.94)); }
    for (let k = OJIVA; k >= 0; k--) { const h = k / OJIVA; punto(rp + (re - rp) * h, c + medio * Math.sqrt(1 - h * h * 0.94)); }
    punto(ri, c + medio);
    punto(ri, c + VUELTA / z / 2);
  }
  s.closePath();
  return s;
}

/** Rueda de escape: dientes de talón inclinados en el sentido de avance (horario visto desde la esfera negado). */
function perfilEscape(d: Datos, z: number, re: number, fase: number, sentido: number): Shape {
  const s = new Shape();
  const pts = d.calibre.perfilEscape.silueta.valor.map(([r = 0, f = 0]): [number, number] => [r * re, f]);
  for (let i = 0; i < z; i++) {
    const orden = sentido > 0 ? pts : [...pts].reverse();
    orden.forEach(([r, f], k) => {
      const a = fase + (VUELTA / z) * (i + (sentido > 0 ? f : 1 - f));
      if (i === 0 && k === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a)); else s.lineTo(r * Math.cos(a), r * Math.sin(a));
    });
  }
  s.closePath();
  return s;
}

/** Ventanas entre brazos, si la rueda las lleva. */
function ventanas(s: Shape, d: Datos, n: number, rLlanta: number, m: number): void {
  const q = d.calibre.perfilDiente, rCubo = m * q.cubo.valor, medio = m * q.brazo.valor / 2;
  if (rLlanta - rCubo < 2 * m) return;
  for (let i = 0; i < n; i++) {
    const a0 = VUELTA * i / n, a1 = VUELTA * (i + 1) / n, w = new Path();
    const de = Math.asin(medio / rLlanta), di = Math.asin(medio / rCubo);
    w.absarc(0, 0, rLlanta, a0 + de, a1 - de, false);
    w.absarc(0, 0, rCubo, a1 - di, a0 + di, true);
    w.closePath();
    s.holes.push(w);
  }
}

function extruir(s: Shape, z: number[]): BufferGeometry {
  const [z0, z1] = z;
  if (z0 === undefined || z1 === undefined || z1 <= z0) throw new Error('Altura no válida');
  const g = new ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 48 });
  g.translate(0, 0, -z1); // en datos/ z crece hacia el rotor; en la escena, +z mira a la esfera
  g.deleteAttribute('uv');
  return g;
}

function cuerpo(d: Datos, p: Pieza, c: Cuerpo, fase: number): BufferGeometry {
  if (!c.z) throw new Error(`${p.ref}: cuerpo sin altura`);
  if (c.tipo === 'disco' && c.radio) {
    const s = circulo(new Shape(), c.radio);
    if (c.interior) s.holes.push(circulo(new Path(), c.interior));
    return extruir(s, c.z);
  }
  if (c.tipo === 'engrane' && c.parte) {
    const z = p.dientes?.[c.parte]?.valor, m = p.modulos?.[c.parte]?.valor;
    if (!z || !m) throw new Error(`${p.ref}: engrane sin dientes o módulo`);
    const escape = p.ref === '251805' && c.parte === 'rueda';
    const s = escape ? perfilEscape(d, z, z * m / 2, fase, 1) : perfil(d, z, m, c.parte === 'pinon', fase);
    const brazos = p.medidas.brazos?.valor;
    if (brazos && c.parte === 'rueda') {
      const paso = d.calibre.perfilDiente, pe = d.calibre.perfilEscape;
      ventanas(s, d, brazos, escape ? z * m / 2 * pe.llanta.valor : m * (z / 2 - paso.llanta.valor), escape ? m * pe.brazo.valor : m);
    }
    if (c.interior) s.holes.push(circulo(new Path(), c.interior));
    return extruir(s, c.z);
  }
  throw new Error(`${p.ref}: forma «${c.tipo}» sin implementar`);
}

export interface Trozo { geometria: BufferGeometry; metal: 'laton' | 'acero' }

/** Geometría de una pieza en sus ejes locales, separada por material. `fase` da el giro inicial de cada parte dentada. */
export function geometriaPieza(d: Datos, p: Pieza, fase: (parte: string) => number): Trozo[] {
  const laton: BufferGeometry[] = [], acero: BufferGeometry[] = [];
  for (const c of p.cuerpos) {
    (c.parte === 'rueda' && p.ref !== '251805' && p.ref !== '205805' ? laton : acero).push(cuerpo(d, p, c, c.parte ? fase(c.parte) : 0));
  }
  const t: Trozo[] = [];
  if (laton.length) t.push({ geometria: mergeGeometries(laton), metal: 'laton' });
  if (acero.length) t.push({ geometria: mergeGeometries(acero), metal: 'acero' });
  return t;
}
