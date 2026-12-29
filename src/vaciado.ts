import type { Datos, Pieza } from './datos';
import type { Forma, Prisma } from './formas';
import { corta, crece, mueve, rectangulo, type Region, resta, simplifica, superficie, trozos, une } from './poligonos';
import { cota } from './solido';

export interface Unidad { pieza: Pieza; ejemplar: number; x: number; y: number; forma: Forma }
/** Se montan por el lado de la esfera: en la platina real (foto jpm22), su hueco está abierto hacia ese lado. La tija entra de costado. */
const POR_LA_ESFERA = ['alarma', 'corona', 'minutería', 'calendario'];
interface Estorbo { area: Region; z0: number; z1: number; holgura: number; axial: number }

/** Lo que ocupa una unidad en ejes del calibre. Las cabezas de tornillo dejan libre el paso del destornillador en la pieza que sujetan. */
function estorbos(u: Unidad, v: Pieza, holgura: number, libre: number): Estorbo[] {
  const h = u.pieza.encastrado ? 0 : holgura, axial = u.pieza.encastrado || u.pieza.vaciado || u.pieza.sujeta ? 0 : libre, lista: Estorbo[] = [], sujeta = u.pieza.sujeta?.[u.ejemplar] === v.ref;
  const [p0 = 0, p1 = 0] = v.altura.valor as number[], alto = Math.min(...u.pieza.altura.valor.flat()), abierto = v.ref === 'PLATINA' && POR_LA_ESFERA.includes(u.pieza.capa) && u.pieza.ref !== '354805' && alto < (p0 + p1) / 2; // el muelle sonoro va por el otro lado
  const cabeza = Math.max(0, ...u.forma.prismas.map((p) => superficie(p.barrido)));
  for (const p of u.forma.prismas) {
    let { z0, z1 } = p; z0 -= u.pieza.alza?.valor ?? 0;
    const esCabeza = superficie(p.barrido) > cabeza * 0.8;
    if (sujeta && esCabeza) { if (u.pieza.haciaPuentes?.[u.ejemplar]) z1 = Infinity; else z0 = -Infinity; }
    lista.push({ area: mueve(p.barrido, u.x, u.y), z0: abierto ? -Infinity : z0, z1, holgura: h, axial });
  }
  for (const b of u.forma.barras) for (const p of b.prismas) {
    const pts = p.barrido.flat(), r = Math.max(...pts.map((q) => q.x)), ys = pts.map((q) => q.y), fuera = u.pieza.sujeta && r > 0.5 ? 3 : 0;
    const d = u.pieza.desliza?.valor ?? [0], e0 = p.z0 + Math.min(...d), e1 = p.z1 + fuera + Math.max(...d), m = (e0 + e1) / 2;
    lista.push({ area: rectangulo(e1 - e0, 2 * r, u.x + m * Math.cos(b.angulo), u.y + m * Math.sin(b.angulo), b.angulo), z0: abierto ? -Infinity : b.altura - Math.max(...ys), z1: b.altura - Math.min(...ys), holgura: h, axial });
  }
  return lista;
}

/** Quita a la platina y a los puentes el sitio de todo lo que ocupa su altura. Devuelve sus prismas y la parte de volumen que conservan. */
export function vacia(d: Datos, v: Unidad, otras: Unidad[]): { prismas: Prisma[]; conserva: number; sueltos: number } {
  const q = d.calibre.vaciado, holgura = v.pieza.vaciado?.valor ?? 0, todo = otras.flatMap((u) => estorbos(u, v.pieza, holgura, q.holguraAxial.valor)).map((e) => ({ ...e, z0: e.z0 - e.axial, z1: e.z1 + e.axial }));
  const capas: Prisma[] = [], volumen = (p: Prisma): number => superficie(p.area) * (p.z1 - p.z0);
  for (const p of v.forma.prismas) {
    const base = mueve(p.area, v.x, v.y);
    if (p.gira) { capas.push({ ...p, area: base }); continue; }
    const cerca = todo.filter((e) => e.z1 > p.z0 + 1e-4 && e.z0 < p.z1 - 1e-4).map((e) => ({
      // Una piel demasiado fina para existir se quita entera
      ...e, z0: e.z0 - p.z0 < q.pielMinima.valor ? p.z0 : cota(e.z0), z1: p.z1 - e.z1 < q.pielMinima.valor ? p.z1 : cota(e.z1),
    }));
    const zs = [...new Set([p.z0, p.z1, ...cerca.flatMap((e) => [e.z0, e.z1])].map(cota))].sort((a, b) => a - b);
    for (let i = 0; i + 1 < zs.length; i++) {
      const z0 = zs[i] ?? 0, z1 = zs[i + 1] ?? 0, aqui = cerca.filter((e) => e.z0 <= z0 && e.z1 >= z1);
      const huecos = une(...[...new Set(aqui.map((e) => e.holgura))].map((h) => crece(une(...aqui.filter((e) => e.holgura === h).map((e) => e.area)), h)));
      const a = resta(base, huecos), g = q.paredMinima.valor / 2;
      capas.push({ ...p, area: simplifica(corta(crece(crece(a, -g), g + 0.001), a)), z0, z1 });
    }
  }
  // Solo queda el trozo principal: lo demás flotaría sin apoyo
  const nodos = capas.flatMap((c) => trozos(c.area).map((area) => ({ c: { ...c, area }, grupo: -1 })));
  let grupos = 0;
  for (const n of nodos) {
    if (n.grupo >= 0) continue;
    const cola = [n]; n.grupo = grupos;
    for (let a = cola.pop(); a; a = cola.pop()) for (const b of nodos) {
      if (b.grupo >= 0 || (b.c.z0 !== a.c.z1 && b.c.z1 !== a.c.z0 && !(b.c.z0 < a.c.z1 && a.c.z0 < b.c.z1)) || superficie(corta(a.c.area, b.c.area)) < 0.05) continue;
      b.grupo = grupos; cola.push(b);
    }
    grupos++;
  }
  const v3 = Array.from({ length: grupos }, (_, i) => nodos.filter((n) => n.grupo === i).reduce((s, n) => s + volumen(n.c), 0)), mayor = v3.indexOf(Math.max(...v3));
  const quedan = nodos.filter((n) => n.grupo === mayor).map((n) => ({ ...n.c, area: mueve(n.c.area, -v.x, -v.y) }));
  const total = v.forma.prismas.reduce((s, p) => s + volumen(p), 0), queda = quedan.reduce((s, p) => s + volumen(p), 0);
  return { prismas: quedan, conserva: queda / total, sueltos: v3.reduce((s, x) => s + x, 0) - queda };
}
