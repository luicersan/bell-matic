import { type BufferGeometry, Color, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { Modelo } from '../juez/contrato';
import type { Datos } from './datos';
import { forma, type Metal, type Prisma } from './formas';
import type { EstadoReloj, Postura } from './simulacion';
import { solido, tumba } from './solido';
import { fases } from './tren';
import { type Unidad, vacia } from './vaciado';

const METALES: Record<Metal, { color: number; metalness: number; roughness: number }> = {
  laton: { color: 0xd9b25a, metalness: 0.85, roughness: 0.42 },
  acero: { color: 0xaab0b8, metalness: 0.85, roughness: 0.45 },
  niquel: { color: 0xc9c6bb, metalness: 0.8, roughness: 0.55 },
  rubi: { color: 0xb3123c, metalness: 0.1, roughness: 0.2 },
};

export interface Construida { ref: string; ejemplar: number; x: number; y: number; mallas: { geometria: BufferGeometry; metal: Metal }[] }
export interface Obra { unidades: Construida[]; vaciados: Record<string, { conserva: number; sueltos: number }> }

const hechas = new WeakMap<Datos, Obra>();

/** Geometría de todas las unidades de datos/. Se calcula una vez por juego de datos. */
export function construye(d: Datos): Obra {
  const ya = hechas.get(d); if (ya) return ya;
  const f = fases(d, { ref: '224805', parte: 'pinon' });
  f.set('251805/rueda', d.calibre.escape.faseReposo.valor * Math.PI / 180);
  const us: Unidad[] = d.piezas.flatMap((p) => Array.from({ length: p.cantidad }, (_, ejemplar) => {
    const v = p.posicion.valor, [x = NaN, y = NaN] = (Array.isArray(v[0]) ? v[ejemplar] ?? [] : v) as number[];
    return { pieza: p, ejemplar, x, y, forma: forma(d, p, ejemplar, (parte) => f.get(`${p.ref}/${parte}`) ?? 0) };
  }));
  const vaciados: Obra['vaciados'] = {}, macizas = us.filter((u) => !u.pieza.vaciado), listas = [...macizas];
  // La platina, la última: cede el sitio a los puentes que se apoyan en ella
  const orden = us.filter((q) => q.pieza.vaciado).sort((a, b) => Number(a.pieza.ref === 'PLATINA') - Number(b.pieza.ref === 'PLATINA'));
  for (const u of orden) {
    const r = vacia(d, u, listas); u.forma = { ...u.forma, prismas: r.prismas }; vaciados[u.pieza.ref] = { conserva: r.conserva, sueltos: r.sueltos }; listas.push(u);
  }
  const porMetal = (ps: Prisma[]): [Metal, Prisma[]][] => [...new Set(ps.map((p) => p.metal))].map((m) => [m, ps.filter((p) => p.metal === m)]);
  const unidades = us.map((u): Construida => ({
    ref: u.pieza.ref, ejemplar: u.ejemplar, x: u.x, y: u.y,
    mallas: [
      ...porMetal(u.forma.prismas).map(([metal, ps]) => ({ geometria: solido(ps), metal })),
      ...u.forma.barras.flatMap((b) => porMetal(b.prismas).map(([metal, ps]) => ({ geometria: tumba(solido(ps), b), metal }))),
    ],
  }));
  const o = { unidades, vaciados }; hechas.set(d, o); return o;
}

const EJE_Z = new Vector3(0, 0, 1), eje = new Vector3(), giro = new Quaternion(), centro = new Vector3();
/** Lleva un objeto a su sitio más su postura. La bisagra gira sobre un eje horizontal a la altura dada. */
function coloca(o: Group, x: number, y: number, angulo: number, p: Postura | undefined): void {
  o.position.set(x + (p?.x ?? 0), y + (p?.y ?? 0), p?.z ?? 0); o.quaternion.setFromAxisAngle(EJE_Z, angulo);
  const b = p?.bisagra; if (!b) return;
  giro.setFromAxisAngle(eje.set(Math.cos(b.direccion), Math.sin(b.direccion), 0), b.giro); centro.set(0, 0, -b.altura);
  o.position.add(centro); o.position.sub(centro.applyQuaternion(giro)); o.quaternion.premultiply(giro);
}

export function crearModelo(d: Datos): Modelo {
  const raiz = new Group();
  const { unidades } = construye(d), piezas = unidades.map((u) => {
    const objeto = new Group(); objeto.name = u.ref;
    for (const m of u.mallas) { const { color, ...resto } = METALES[m.metal]; objeto.add(new Mesh(m.geometria, new MeshStandardMaterial({ color: new Color(color), ...resto }))); }
    objeto.position.set(u.x, u.y, 0); raiz.add(objeto);
    return { ref: u.ref, ejemplar: u.ejemplar, objeto };
  });
  return {
    raiz, piezas,
    colocar(e) {
      const posturas = (e as Partial<EstadoReloj>).posturas ?? {};
      piezas.forEach((p, i) => coloca(p.objeto, unidades[i]?.x ?? 0, unidades[i]?.y ?? 0, e.angulos[p.ref] ?? 0, posturas[p.ref]));
      raiz.updateMatrixWorld(true);
    },
  };
}
