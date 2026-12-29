import { type Datos, pieza } from './datos';
import { forma } from './formas';
import { corta, mueve, type Region, superficie } from './poligonos';
import { fases } from './tren';

const RAD = Math.PI / 180, ROCE = 2e-4;

/** Contorno en planta de una pieza entre dos alturas, en ejes locales. */
export function planta(d: Datos, ref: string, z0: number, z1: number): Region {
  const p = pieza(d, ref), f = fases(d, { ref: '224805', parte: 'pinon' });
  return forma(d, p, 0, (parte) => f.get(`${ref}/${parte}`) ?? 0).prismas.filter((q) => q.z0 < z1 - 1e-6 && q.z1 > z0 + 1e-6).flatMap((q) => q.area);
}
export interface Cuerpo2D { area: Region; x: number; y: number }
export function cuerpo(d: Datos, ref: string, z0: number, z1: number): Cuerpo2D {
  const [x = 0, y = 0] = pieza(d, ref).posicion.valor as number[]; return { area: planta(d, ref, z0, z1), x, y };
}
const caja = (r: Region): [number, number, number, number] => { let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity; for (const p of r) for (const q of p) { a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x); e = Math.max(e, q.y); } return [a, b, c, e]; };

/** ¿Se atraviesan dos cuerpos con esos giros (en grados)? */
export function atraviesa(a: Cuerpo2D, ga: number, b: Cuerpo2D, gb: number): boolean {
  const u = mueve(a.area, a.x, a.y, ga * RAD), [x0, y0, x1, y1] = caja(u);
  const v = mueve(b.area, b.x, b.y, gb * RAD).filter((p) => { const [a0, b0, a1, b1] = caja([p]); return a0 < x1 && a1 > x0 && b0 < y1 && b1 > y0; });
  return v.length > 0 && superficie(corta(u, v)) > ROCE;
}
/** Menor giro de `b` (grados, desde `de` hacia `a`) que lo libra de `a`. `undefined` si no lo libra ninguno. */
export function aparta(a: Cuerpo2D, ga: number, b: Cuerpo2D, de: number, hasta: number, paso = 0.5): number | undefined {
  if (!atraviesa(a, ga, b, de)) return de;
  const s = Math.sign(hasta - de) * paso, n = Math.floor(Math.abs(hasta - de) / paso);
  for (let i = 1; i <= n; i++) {
    const g = de + s * i; if (atraviesa(a, ga, b, g)) continue;
    let mal = g - s, bien = g; for (let k = 0; k < 8; k++) { const m = (mal + bien) / 2; if (atraviesa(a, ga, b, m)) mal = m; else bien = m; }
    return bien;
  }
  return undefined;
}

/**
 * Lo que `motriz` empuja a `seguidor` mientras gira de `g0` a `g1`: grados que se aparta de `reposo`, en cada paso.
 * Va paso a paso, sin volver atrás: si se mirase cada postura suelta, un diente que ya se ha pasado parecería libre.
 */
export function empuje(motriz: Cuerpo2D, g0: number, g1: number, seguidor: Cuerpo2D, reposo: number, sentido: 1 | -1, tope: number, pasos = 60): number[] {
  const r: number[] = []; let e = 0;
  for (let i = 0; i <= pasos; i++) {
    const g = aparta(motriz, g0 + (g1 - g0) * i / pasos, seguidor, reposo + sentido * e, reposo + sentido * tope, 0.3);
    if (g === undefined) throw new Error('La pieza motriz se queda atascada'); e = Math.abs(g - reposo); r.push(e);
  }
  return r;
}
