import { BufferAttribute, BufferGeometry, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three';
import type { Barra, Prisma } from './formas';
import { crece, type Region, resta, trozos, une } from './poligonos';

export const cota = (z: number): number => Math.round(z * 1e4) / 1e4;
const SUAVE = Math.cos(35 * Math.PI / 180);
/** Ancho en mm del canto redondeado. Solo se inclinan las normales para que el borde brille: la forma no cambia. */
const CANTO = 0.045;

/** Une prismas en un sólido cerrado, sin caras internas. En datos/ z crece hacia el rotor; en la escena, +z mira a la esfera. */
export function solido(prismas: Prisma[]): BufferGeometry {
  const pos: number[] = [], nor: number[] = [];
  const zs = [...new Set(prismas.flatMap((p) => [cota(p.z0), cota(p.z1)]))].sort((a, b) => a - b);
  let antes: Region = [], clave = '';
  /** Paredes abiertas: cada contorno sigue subiendo mientras no cambie. */
  let abiertas = new Map<string, { p: Region[number]; z: number }>();
  const firma = (p: Region[number]): string => {
    let k = 0; p.forEach((q, i) => { const m = p[k]; if (m && (q.x < m.x || (q.x === m.x && q.y < m.y))) k = i; });
    return [...p.slice(k), ...p.slice(0, k)].map((q) => `${q.x.toFixed(4)},${q.y.toFixed(4)}`).join(' ');
  };
  const triangula = (r: Region, z: number, s: number, normal: (x: number, y: number) => readonly [number, number, number]): void => {
    for (const t of trozos(r)) {
      const [f = [], ...h] = t.map((p) => p.map((q) => new Vector2(q.x, q.y))), v = [f, ...h].flat();
      for (const c of ShapeUtils.triangulateShape(f, h)) for (const i of s > 0 ? c : [...c].reverse()) { const q = v[i]; if (q) { pos.push(q.x, q.y, -z); nor.push(...normal(q.x, q.y)); } }
    }
  };
  const punto = (x: number, y: number): string => `${x.toFixed(3)},${y.toFixed(3)}`;
  /** Cara plana. `capa`: el contorno propio de la pieza a esa altura; donde la cara muere contra otro escalón no hay canto. */
  const tapa = (r: Region, z: number, s: number, capa: Region): void => {
    if (!r.length) return;
    const plana = [0, 0, s] as const, dentro = crece(r, -CANTO), borde = dentro.length ? resta(r, dentro) : [];
    if (!borde.length) { triangula(r, z, s, () => plana); return; }
    const fuera = new Map<string, readonly [number, number, number]>();
    for (const p of capa) p.forEach((q, i) => {
      const a = p[(i + p.length - 1) % p.length] ?? q, b = p[(i + 1) % p.length] ?? q, l0 = Math.hypot(q.x - a.x, q.y - a.y) || 1, l1 = Math.hypot(b.x - q.x, b.y - q.y) || 1;
      const nx = (q.y - a.y) / l0 + (b.y - q.y) / l1, ny = (a.x - q.x) / l0 + (q.x - b.x) / l1, l = Math.hypot(nx, ny) || 1; fuera.set(punto(q.x, q.y), [nx / l * Math.SQRT1_2, ny / l * Math.SQRT1_2, s * Math.SQRT1_2]);
    });
    triangula(dentro, z, s, () => plana); triangula(borde, z, s, (x, y) => fuera.get(punto(x, y)) ?? plana);
  };
  const pared = (r: Region, z0: number, z1: number): void => {
    for (const p of r) {
      const n = p.length, w = p.map((a, i) => { const b = p[(i + 1) % n] ?? a, l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.y - a.y) / l, (a.x - b.x) / l] as const; });
      const normal = (i: number, j: number): [number, number] => {
        const [a, b] = w[(i + n) % n] ?? [0, 0], [c, d] = w[(j + n) % n] ?? [0, 0]; if (a * c + b * d < SUAVE) return [a, b];
        const l = Math.hypot(a + c, b + d); return [(a + c) / l, (b + d) / l];
      };
      p.forEach((a, i) => {
        const b = p[(i + 1) % n] ?? a, na = normal(i, i - 1), nb = normal(i, i + 1);
        for (const [q, m, z] of [[a, na, z1], [b, nb, z1], [b, nb, z0], [a, na, z1], [b, nb, z0], [a, na, z0]] as const) { pos.push(q.x, q.y, -z); nor.push(m[0], m[1], 0); }
      });
    }
  };
  for (let i = 0; i < zs.length; i++) {
    const z = zs[i] ?? 0, sig = zs[i + 1], dentro = sig === undefined ? [] : prismas.filter((p) => cota(p.z0) <= z && cota(p.z1) >= sig);
    const k = dentro.map((p) => prismas.indexOf(p)).join(); if (i > 0 && k === clave) continue;
    const capa = dentro.length ? une(...dentro.map((p) => p.area)) : [];
    const siguen = new Map<string, { p: Region[number]; z: number }>();
    for (const p of capa) { const s = firma(p); siguen.set(s, abiertas.get(s) ?? { p, z }); }
    for (const [s, a] of abiertas) if (!siguen.has(s)) pared([a.p], a.z, z);
    abiertas = siguen;
    tapa(resta(capa, antes), z, 1, capa); tapa(resta(antes, capa), z, -1, antes);
    antes = capa; clave = k;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  return g;
}

/** Tumba un sólido para que su altura siga el eje horizontal de la barra. */
export function tumba(g: BufferGeometry, b: Barra): BufferGeometry {
  const c = Math.cos(b.angulo), s = Math.sin(b.angulo);
  return g.applyMatrix4(new Matrix4().makeBasis(new Vector3(s, -c, 0), new Vector3(0, 0, 1), new Vector3(-c, -s, 0)).setPosition(0, 0, -b.altura));
}
