import { areaPathsD, differenceD, EndType, FillRule, inflatePathsD, intersectD, JoinType, type PathD, type PathsD, simplifyPathsD, unionD } from 'clipper2-ts';

/** Regiones planas en mm: contornos exteriores en sentido antihorario y agujeros en horario. */
export type Region = PathsD;
const VUELTA = 2 * Math.PI, DECIMALES = 4, REGLA = FillRule.NonZero;

export const une = (...r: Region[]): Region => unionD(r.flat(), REGLA, DECIMALES);
export const resta = (a: Region, b: Region): Region => (b.length ? differenceD(a, b, REGLA, DECIMALES) : a);
export const corta = (a: Region, b: Region): Region => intersectD(a, b, REGLA, DECIMALES);
export const crece = (a: Region, mm: number): Region => (mm ? inflatePathsD(a, mm, JoinType.Round, EndType.Polygon, 2, DECIMALES, 0.004) : a);
/** Quita vértices que se apartan menos de 2 µm de la línea. */
export const simplifica = (a: Region): Region => simplifyPathsD(a, 0.002).filter((p) => p.length > 2);
export const superficie = (a: Region): number => areaPathsD(a);

/** Círculo con error de cuerda menor de 1 µm en los pequeños y de 5 µm en los grandes. */
export function circulo(r: number, x = 0, y = 0): Region {
  const n = Math.min(240, Math.max(24, Math.ceil(Math.PI / Math.acos(1 - Math.min(0.5, 0.002 / r)) / 4) * 4)), p: PathD = [];
  for (let i = 0; i < n; i++) p.push({ x: x + r * Math.cos(VUELTA * i / n), y: y + r * Math.sin(VUELTA * i / n) });
  return [p];
}
export const corona = (r: number, interior = 0, x = 0, y = 0): Region => (interior ? resta(circulo(r, x, y), circulo(interior, x, y)) : circulo(r, x, y));
export function sector(r: number, interior: number, a0: number, a1: number): Region {
  const n = Math.max(2, Math.ceil((a1 - a0) / VUELTA * 160)), p: PathD = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push({ x: r * Math.cos(a), y: r * Math.sin(a) }); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push({ x: interior * Math.cos(a), y: interior * Math.sin(a) }); }
  return [p];
}
/** Rectángulo centrado en (x, y), girado `a`. */
export function rectangulo(largo: number, ancho: number, x = 0, y = 0, a = 0): Region {
  return mueve([[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u = 0, v = 0]) => ({ x: u * largo / 2, y: v * ancho / 2 }))], x, y, a);
}
export function mueve(r: Region, x: number, y: number, a = 0): Region {
  const c = Math.cos(a), s = Math.sin(a);
  return r.map((p) => p.map((q) => ({ x: x + c * q.x - s * q.y, y: y + s * q.x + c * q.y })));
}
export function radio(r: Region, x = 0, y = 0): number {
  let m = 0; for (const p of r) for (const q of p) m = Math.max(m, Math.hypot(q.x - x, q.y - y)); return m;
}
const area = (p: PathD): number => areaPathsD([p]);
function contiene(p: PathD, x: number, y: number): boolean {
  let d = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], b = p[j]; if (!a || !b) continue;
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) d = !d;
  }
  return d;
}
/** Separa una región en trozos: cada contorno exterior con sus agujeros. */
export function trozos(r: Region): Region[] {
  const fuera = r.filter((p) => p.length > 2 && area(p) > 0).sort((a, b) => area(a) - area(b)).map((p): Region => [p]);
  for (const h of r) {
    const q = h[0]; if (!q || h.length < 3 || area(h) >= 0) continue;
    fuera.find((f) => f[0] && area(f[0]) > -area(h) && h.some((v) => contiene(f[0] as PathD, v.x, v.y)))?.push(h);
  }
  return fuera;
}
