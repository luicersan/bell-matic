import { Box3, type BufferAttribute, type BufferGeometry, DoubleSide, Matrix4, type Mesh, type Object3D, Ray, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';

/** Un sólido de la escena listo para medir penetraciones. Todo en ejes locales de la pieza. */
export interface Solido { ref: string; objeto: Object3D; bvh: MeshBVH; puntos: Float32Array; caja: Box3; geometria: BufferGeometry }

const DIR = new Vector3(0.1234, 0.4567, 0.8811).normalize();

export function solido(ref: string, objeto: Object3D, paso: number): Solido {
  objeto.updateWorldMatrix(true, true);
  const inv = new Matrix4().copy(objeto.matrixWorld).invert(), gs: BufferGeometry[] = [];
  objeto.traverse((o) => {
    if (!('geometry' in o)) return;
    const g = (o as Mesh).geometry, h = (g.index ? g.toNonIndexed() : g.clone());
    for (const k of Object.keys(h.attributes)) if (k !== 'position') h.deleteAttribute(k);
    gs.push(h.applyMatrix4(new Matrix4().multiplyMatrices(inv, o.matrixWorld)));
  });
  if (!gs.length) throw new Error(`${ref} no tiene geometría`);
  const geometria = mergeGeometries(gs), pos = geometria.getAttribute('position') as BufferAttribute;
  const vistos = new Set<string>(), pts: number[] = [], v = [new Vector3(), new Vector3(), new Vector3()], q = new Vector3();
  const mete = (p: Vector3): void => { const k = `${Math.round(p.x * 500)},${Math.round(p.y * 500)},${Math.round(p.z * 500)}`; if (!vistos.has(k)) { vistos.add(k); pts.push(p.x, p.y, p.z); } };
  for (let i = 0; i < pos.count; i += 3) {
    v.forEach((w, k) => w.fromBufferAttribute(pos, i + k));
    const [A, B, C] = v as [Vector3, Vector3, Vector3];
    const n = Math.min(60, Math.max(1, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / paso)));
    for (let s = 0; s <= n; s++) for (let t = 0; t <= n - s; t++) mete(q.set(0, 0, 0).addScaledVector(A, s / n).addScaledVector(B, t / n).addScaledVector(C, (n - s - t) / n));
  }
  geometria.computeBoundingBox();
  const bvh = new MeshBVH(geometria);
  geometria.boundsTree = bvh;
  return { ref, objeto, bvh, puntos: new Float32Array(pts), caja: geometria.boundingBox ?? new Box3(), geometria };
}

const M = new Matrix4(), P = new Vector3(), rayo = new Ray(), caja = new Box3();
const destino = { point: new Vector3(), distance: 0, faceIndex: 0 };

/** ¿Está P dentro de b? Vueltas con signo: válido aunque la pieza sea la unión de varios sólidos solapados. */
function dentro(b: Solido): boolean {
  rayo.origin.copy(P); rayo.direction.copy(DIR);
  let w = 0;
  for (const h of b.bvh.raycast(rayo, DoubleSide)) w += (h.face?.normal.dot(DIR) ?? 0) > 0 ? 1 : -1;
  return w > 0;
}

/** Mayor profundidad (mm) de los puntos de la superficie de `a` dentro de `b`. Deja de buscar al superar `basta`. */
export function penetra(a: Solido, b: Solido, basta: number): number {
  M.copy(b.objeto.matrixWorld).invert().multiply(a.objeto.matrixWorld);
  if (!caja.copy(a.caja).applyMatrix4(M).intersectsBox(b.caja)) return 0;
  let peor = 0;
  const { puntos: p } = a;
  for (let i = 0; i < p.length; i += 3) {
    P.set(p[i] ?? 0, p[i + 1] ?? 0, p[i + 2] ?? 0).applyMatrix4(M);
    if (!b.caja.containsPoint(P)) continue;
    if (!dentro(b)) continue;
    const prof = b.bvh.closestPointToPoint(P, destino)?.distance ?? 0;
    if (prof > peor) { peor = prof; if (peor > basta) return peor; }
  }
  return peor;
}
const BA = new Matrix4();
/** Un punto de cada tantos: basta para saber si una pieza está entera dentro de otra cuando sus superficies no se tocan. */
function contenida(a: Solido, b: Solido): boolean {
  M.copy(b.objeto.matrixWorld).invert().multiply(a.objeto.matrixWorld);
  for (let i = 0; i < a.puntos.length; i += 3 * 97) {
    P.set(a.puntos[i] ?? 0, a.puntos[i + 1] ?? 0, a.puntos[i + 2] ?? 0).applyMatrix4(M);
    if (b.caja.containsPoint(P) && dentro(b)) return true;
  }
  return false;
}
export function choque(a: Solido, b: Solido, basta: number): number {
  BA.copy(a.objeto.matrixWorld).invert().multiply(b.objeto.matrixWorld);
  if (!caja.copy(b.caja).applyMatrix4(BA).intersectsBox(a.caja)) return 0;
  if (!a.bvh.intersectsGeometry(b.geometria, BA) && !contenida(a, b) && !contenida(b, a)) return 0;
  return Math.max(penetra(a, b, basta), penetra(b, a, basta));
}

/** Dientes contados en la propia geometría: armónico dominante del radio exterior entre las alturas dadas. */
export function cuentaDientes(s: Solido, z0: number, z1: number, max = 200): number {
  const N = 2048, pos = s.geometria.getAttribute('position') as BufferAttribute, r = new Float64Array(N);
  let re = 0;
  for (let i = 0; i < pos.count; i++) if (-pos.getZ(i) > z0 - 1e-6 && -pos.getZ(i) < z1 + 1e-6) re = Math.max(re, Math.hypot(pos.getX(i), pos.getY(i)));
  // Rayos desde fuera hacia el eje, a media altura
  for (let k = 0; k < N; k++) {
    const t = 2 * Math.PI * k / N; rayo.origin.set(Math.cos(t) * re * 1.1, Math.sin(t) * re * 1.1, -(z0 + z1) / 2); rayo.direction.set(-Math.cos(t), -Math.sin(t), 0);
    r[k] = re * 1.1 - (s.bvh.raycastFirst(rayo, DoubleSide)?.distance ?? re);
  }
  let mejor = 0, n = 0;
  for (let f = 3; f <= max; f++) {
    let c = 0, q = 0; for (let k = 0; k < N; k++) { const t = 2 * Math.PI * f * k / N, x = r[k] ?? 0; c += x * Math.cos(t); q += x * Math.sin(t); }
    const e = Math.hypot(c, q); if (e > mejor) { mejor = e; n = f; }
  }
  return n;
}
