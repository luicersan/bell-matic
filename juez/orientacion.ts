import type { Object3D } from 'three';
import { Vector3 } from 'three';
import type { Cuerpo, Datos, Pieza } from '../src/datos';
import type { Solido } from './solidos';
import { T } from './tipos';

const RAD = Math.PI / 180, PASO = 0.3;
type P3 = [number, number, number];

/** Puntos cada PASO mm a lo largo de un contorno cerrado. */
function recorre(v: number[][]): number[][] {
  return v.flatMap(([x = 0, y = 0], i) => { const [u = 0, w = 0] = v[(i + 1) % v.length] ?? [], n = Math.max(1, Math.round(Math.hypot(u - x, w - y) / PASO)); return Array.from({ length: n }, (_, k) => [x + (u - x) * k / n, y + (w - y) * k / n]); });
}
const circulo = (x: number, y: number, r: number, a0 = 0, a1 = 360): number[][] => { const n = Math.max(6, Math.ceil((a1 - a0) * RAD * r / PASO)); return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * RAD; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }); };

/**
 * Puntos del borde que debe tener una unidad según datos/, respecto a su posición y con sus ejes en reposo; z como en datos/.
 * Solo de los cuerpos cuyo giro se nota: contornos, placas, arcos, discos descentrados y cuerpos de eje horizontal.
 */
export function bordes(d: Datos, p: Pieza, unidad: number, [px, py]: [number, number]): P3[] {
  const r: P3[] = [], [ox = 0, oy = 0] = p.origen?.valor ?? [], g = p.giro.valor * RAD, c = Math.cos(g), s = Math.sin(g);
  const cortado = (q: Cuerpo, x: number, y: number): boolean => {
    const [cx = 0, cy = 0, re = Infinity, ri = 0] = q.recorte ?? [], l = Math.hypot(x + px - cx, y + py - cy);
    return (q.recorte !== undefined && (l > re || l < ri)) || (q.taladros ?? []).some(([u = 0, v = 0, t = 0]) => Math.hypot(x + px - u, y + py - v) < t);
  };
  for (const q of p.cuerpos) {
    if (q.unidad !== undefined && q.unidad !== unidad) continue;
    const zm = ((q.z?.[0] ?? 0) + (q.z?.[1] ?? 0)) / 2, mete = (x: number, y: number): void => { if (!cortado(q, x, y)) r.push([x, y, zm]); };
    if (q.tipo === 'contorno') {
      const k = d.contornos[p.ref], [de = Infinity, ancho = 0] = q.muesca ?? []; if (!k) throw new Error(`${p.ref}: sin contorno`);
      for (const v of [k.contorno, ...k.agujeros]) for (const [x = 0, y = 0] of recorre(v)) { const u = (x - ox) * p.cara, w = y - oy; if (!(u > de && Math.abs(w) < ancho / 2)) mete(c * u - s * w, s * u + c * w); }
    } else if (q.tipo === 'placa') {
      const [x0 = 0, y0 = 0] = q.desde ?? [], [x1 = px, y1 = py] = q.centro ?? [], w = q.radio ?? 0, l = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0) / RAD;
      for (const [x = 0, y = 0] of circulo(x1 - px, y1 - py, w, a - 90, a + 90)) mete(x, y);
      if (l > 0) for (const [x = 0, y = 0] of circulo(x0 - px, y0 - py, w, a + 90, a + 270)) mete(x, y);
    } else if (q.tipo === 'arco') { for (const [x = 0, y = 0] of circulo(0, 0, q.radio ?? 0, q.angulos?.[0], q.angulos?.[1])) mete(x, y);
    } else if (q.tipo === 'disco' && q.centro) { for (const [x = 0, y = 0] of circulo((q.centro[0] ?? 0) - px, (q.centro[1] ?? 0) - py, q.radio ?? 0)) mete(x, y);
    } else if ((q.tipo === 'eje' && !q.parte) || q.tipo === 'lamina') {
      const a = (q.angulo ?? 0) * RAD, m = q.desfase ?? 0, l = ((q.tipo === 'eje' ? q.largo : q.ancho) ?? 0) / 2, w = q.tipo === 'eje' ? q.radio ?? 0 : (q.largo ?? 0) / 2, z = q.tipo === 'eje' ? q.alturaEje ?? 0 : zm;
      for (const e of [m - l, m + l]) for (const f of [-w, w]) r.push([e * Math.cos(a) - f * Math.sin(a), e * Math.sin(a) + f * Math.cos(a), z]);
    }
  }
  return r;
}

const M = new Vector3(), destino = { point: new Vector3(), distance: 0, faceIndex: 0 };
/** Parte de esos puntos que cae sobre la superficie de la pieza en la escena, si debe estar en (x, y) y girada `angulo` radianes. */
export function coincide(s: Solido, objeto: Object3D, puntos: P3[], [x, y]: [number, number], angulo: number): number {
  const c = Math.cos(angulo), e = Math.sin(angulo); let bien = 0;
  for (const [u, v, z] of puntos) { M.set(x + c * u - e * v, y + e * u + c * v, -z); objeto.worldToLocal(M); if ((s.bvh.closestPointToPoint(M, destino)?.distance ?? Infinity) <= T.planta) bien++; }
  return puntos.length ? bien / puntos.length : 1;
}
