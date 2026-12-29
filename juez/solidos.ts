import { Box3, type BufferAttribute, type BufferGeometry, DoubleSide, Matrix4, type Mesh, type Object3D, Ray, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH, SAH } from 'three-mesh-bvh';

/** Un sólido de la escena listo para medir penetraciones. Todo en ejes locales de la pieza. */
export interface Solido { ref: string; objeto: Object3D; bvh: MeshBVH; puntos: Float32Array; caja: Box3; geometria: BufferGeometry; /** Un punto de cada superficie conexa. */ cascaras: Float32Array }

/** Tres direcciones sin relación con los ejes. Decide la mayoría: un rayo puede colarse por la arista entre dos triángulos. */
const DIRS = [[0.1234, 0.4567, 0.8811], [-0.7213, 0.3127, -0.6177], [0.5391, -0.7717, 0.3373]].map((v) => new Vector3(...v).normalize());

/** Un punto de cada superficie conexa: triángulos que comparten vértice. */
function cascarasDe(g: BufferGeometry): Float32Array {
  const pos = g.getAttribute('position') as BufferAttribute, ix = g.index, n = ix ? ix.count : pos.count;
  const padre: number[] = [], indice = new Map<string, number>(), raiz = (i: number): number => { let r = i; while (padre[r] !== r) r = padre[r] ?? r; while (padre[i] !== r) { const s = padre[i] ?? r; padre[i] = r; i = s; } return r; };
  const id = (t: number): number => { const i = ix ? ix.getX(t) : t, k = `${Math.round(pos.getX(i) * 1e3)},${Math.round(pos.getY(i) * 1e3)},${Math.round(pos.getZ(i) * 1e3)}`; let n = indice.get(k); if (n === undefined) { n = padre.length; padre.push(n); indice.set(k, n); } return n; };
  const casc = new Map<number, number>();
  for (let i = 0; i < n; i += 3) { const x = raiz(id(i)); padre[raiz(id(i + 1))] = x; padre[raiz(id(i + 2))] = x; }
  for (let i = 0; i < n; i += 3) { const r = raiz(id(i)); if (!casc.has(r)) casc.set(r, ix ? ix.getX(i) : i); }
  return new Float32Array([...casc.values()].flatMap((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]));
}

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
  const vistos = new Set<string>(), pts: number[] = [], v = [new Vector3(), new Vector3(), new Vector3()], q = new Vector3(), e1 = new Vector3(), e2 = new Vector3();
  const mete = (p: Vector3): void => { const k = `${Math.round(p.x * 500)},${Math.round(p.y * 500)},${Math.round(p.z * 500)}`; if (!vistos.has(k)) { vistos.add(k); pts.push(p.x, p.y, p.z); } };
  for (let i = 0; i < pos.count; i += 3) {
    v.forEach((w, k) => w.fromBufferAttribute(pos, i + k));
    const [A, B, C] = v as [Vector3, Vector3, Vector3];
    // Filas paralelas al lado más largo: un triángulo largo y estrecho no multiplica los puntos
    const lados = [B.distanceTo(C), C.distanceTo(A), A.distanceTo(B)], i0 = lados.indexOf(Math.max(...lados));
    const [P0, P1, P2] = i0 === 0 ? [A, B, C] : i0 === 1 ? [B, C, A] : [C, A, B], base = lados[i0] ?? 0, alto = base ? e1.subVectors(P2, P1).cross(e2.subVectors(P0, P1)).length() / base : 0;
    const filas = Math.max(1, Math.ceil(alto / paso));
    for (let s = 0; s <= filas; s++) {
      const u = s / filas, n = Math.max(1, Math.ceil(base * (1 - u) / paso));
      for (let t = 0; t <= n; t++) mete(q.set(0, 0, 0).addScaledVector(P0, u).addScaledVector(P1, (1 - u) * (1 - t / n)).addScaledVector(P2, (1 - u) * t / n));
    }
  }
  geometria.computeBoundingBox();
  let bvh: MeshBVH | undefined, casc: Float32Array | undefined;
  return {
    ref, objeto, puntos: new Float32Array(pts), caja: geometria.boundingBox ?? new Box3(), geometria,
    // Solo se calculan si alguien los usa. El índice reordena los triángulos, así que las cáscaras no dependen de cuál va antes
    get bvh() { if (!bvh) geometria.boundsTree = bvh = new MeshBVH(geometria, { strategy: SAH }); return bvh; },
    get cascaras() { return casc ??= cascarasDe(geometria); },
  };
}

const M = new Matrix4(), P = new Vector3(), rayo = new Ray(), caja = new Box3();
const destino = { point: new Vector3(), distance: 0, faceIndex: 0 };

/** ¿Está P dentro de b? Vueltas con signo: válido aunque la pieza sea la unión de varios sólidos solapados. */
function dentro(b: Solido): boolean {
  const rayoDentro = (dir: Vector3): boolean => {
    rayo.origin.copy(P); rayo.direction.copy(dir);
    let w = 0;
    for (const h of b.bvh.raycast(rayo, DoubleSide)) w += (h.face?.normal.dot(dir) ?? 0) > 0 ? 1 : -1;
    return w > 0;
  };
  const [a, c, e] = DIRS as [Vector3, Vector3, Vector3], x = rayoDentro(a);
  return x === rayoDentro(c) ? x : rayoDentro(e);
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
/** Si las superficies no se tocan, un punto de cada cáscara basta para saber si alguna está dentro de la otra pieza. */
function contenida(a: Solido, b: Solido): boolean {
  M.copy(b.objeto.matrixWorld).invert().multiply(a.objeto.matrixWorld);
  for (let i = 0; i < a.cascaras.length; i += 3) {
    P.set(a.cascaras[i] ?? 0, a.cascaras[i + 1] ?? 0, a.cascaras[i + 2] ?? 0).applyMatrix4(M);
    if (b.caja.containsPoint(P) && dentro(b)) return true;
  }
  return false;
}
export function choque(a: Solido, b: Solido, basta: number): number {
  BA.copy(a.objeto.matrixWorld).invert().multiply(b.objeto.matrixWorld);
  if (!caja.copy(b.caja).applyMatrix4(BA).intersectsBox(a.caja)) return 0;
  void b.bvh; // crea el índice de b: sin él, la comparación recorre todos sus triángulos
  if (!a.bvh.intersectsGeometry(b.geometria, BA) && !contenida(a, b) && !contenida(b, a)) return 0;
  return Math.max(penetra(a, b, basta), penetra(b, a, basta));
}

/** Volumen encerrado en la escena, en mm³: cuenta la escala del objeto. */
export function volumen(s: Solido): number {
  const p = s.geometria.getAttribute('position') as BufferAttribute, ix = s.geometria.index, a = new Vector3(), b = new Vector3(), c = new Vector3(), n = ix ? ix.count : p.count; let v = 0;
  const lee = (w: Vector3, i: number): Vector3 => w.fromBufferAttribute(p, ix ? ix.getX(i) : i);
  for (let i = 0; i < n; i += 3) v += lee(a, i).dot(lee(b, i + 1).cross(lee(c, i + 2))) / 6;
  return v * s.objeto.matrixWorld.determinant();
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
