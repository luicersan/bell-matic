import { type BufferGeometry, Group, Mesh, Quaternion, Vector3 } from 'three';
import type { Modelo } from '../juez/contrato';
import type { Datos } from './datos';
import { forma, type Metal, type Prisma } from './formas';
import { material } from './materiales';
import type { EstadoReloj, Postura } from './simulacion';
import { solido, tumba } from './solido';
import { fases } from './tren';
import { type Unidad, vacia } from './vaciado';

export interface Construida { ref: string; ejemplar: number; x: number; y: number; mallas: { geometria: BufferGeometry; metal: Metal }[] }
export interface Obra { unidades: Construida[]; vaciados: Record<string, { conserva: number; sueltos: number }> }

const hechas = new WeakMap<Datos, Obra>();
/** Entrega la geometría ya calculada al compilar. */
export const siembraObra = (d: Datos, o: Obra): void => { hechas.set(d, o); };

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
/** Coloca la postura encima del sitio que ya tenga el objeto: el despiece también lo desplaza. `puesto` guarda lo aplicado la vez anterior. */
function coloca(o: Group, puesto: Vector3, angulo: number, p: Postura | undefined): void {
  o.position.sub(puesto); puesto.set(p?.x ?? 0, p?.y ?? 0, p?.z ?? 0); o.quaternion.setFromAxisAngle(EJE_Z, angulo);
  const b = p?.bisagra;
  if (b) {
    // El eje de la bisagra pasa a su altura, no por el origen del objeto
    giro.setFromAxisAngle(eje.set(Math.cos(b.direccion), Math.sin(b.direccion), 0), b.giro); centro.set(0, 0, -b.altura);
    puesto.add(centro); puesto.sub(centro.applyQuaternion(giro)); o.quaternion.premultiply(giro);
  }
  o.position.add(puesto);
}

export function crearModelo(d: Datos): Modelo {
  const raiz = new Group();
  const piezas = construye(d).unidades.map((u) => {
    const objeto = new Group(); objeto.name = u.ref;
    for (const m of u.mallas) objeto.add(new Mesh(m.geometria, material(m.metal)));
    objeto.position.set(u.x, u.y, 0); raiz.add(objeto);
    return { ref: u.ref, ejemplar: u.ejemplar, objeto };
  });
  const puestos = piezas.map(() => new Vector3());
  return {
    raiz, piezas,
    colocar(e) {
      const posturas = (e as Partial<EstadoReloj>).posturas ?? {};
      piezas.forEach((p, i) => { const q = puestos[i]; if (q) coloca(p.objeto, q, e.angulos[p.ref] ?? 0, posturas[p.ref]); });
      raiz.updateMatrixWorld(true);
    },
  };
}
