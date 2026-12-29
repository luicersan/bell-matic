/**
 * Lectura de datos/ y cálculo de relaciones propios del juez. Repite a propósito parte de src/datos.ts y src/tren.ts:
 * si el juez usara el código del visor, un cambio en el visor podría cambiar el veredicto.
 */
import calibre from '../datos/calibre.json';
import contactos from '../datos/contactos.json';
import contornos from '../datos/contornos.json';
import engranes from '../datos/engranes.json';
import fuentes from '../datos/fuentes.json';
import piezas from '../datos/piezas.json';
import type { Contorno, Datos, Extremo, Par, Pieza } from '../src/datos';

export const datos: Datos = { calibre, engranes, contactos, fuentes, piezas: piezas as unknown as Pieza[], contornos: contornos as Record<string, Contorno> };

export function pieza(d: Datos, ref: string): Pieza {
  const p = d.piezas.find((q) => q.ref === ref);
  if (!p) throw new Error(`No existe la pieza ${ref} en datos/`);
  return p;
}
const numero = (d: Datos, e: Extremo, campo: 'dientes' | 'modulos'): number => {
  const n = pieza(d, e.ref)[campo]?.[e.parte]?.valor;
  if (n === undefined) throw new Error(`Sin ${campo}: ${e.ref}/${e.parte}`);
  return n;
};
export const dientes = (d: Datos, e: Extremo): number => numero(d, e, 'dientes');
export const modulo = (d: Datos, e: Extremo): number => numero(d, e, 'modulos');
export function centro(d: Datos, e: Extremo): Par {
  const p = pieza(d, e.ref), c = p.centros?.[e.parte]?.valor ?? p.posicion.valor;
  if (typeof c[0] !== 'number' || typeof c[1] !== 'number') throw new Error(`${e.ref} tiene varias posiciones`);
  return [c[0], c[1]];
}

/** Alturas [z0, z1] de cada unidad: `altura.valor` lleva un par común o uno por unidad. */
export function alturas(p: Pieza): Par[] {
  const v = p.altura.valor, uno = (x: number[] | number | undefined): Par => { if (!Array.isArray(x) || x[0] === undefined || x[1] === undefined) throw new Error(`${p.ref}: altura incompleta`); return [x[0], x[1]]; };
  return Array.from({ length: p.cantidad }, (_, i) => uno(Array.isArray(v[0]) ? v[i] : v as number[]));
}

/** Vueltas de `hasta` por cada vuelta de `desde`. Negativo: giran en sentidos contrarios. */
export function relacion(d: Datos, desde: string, hasta: string): number {
  const v = new Map([[desde, 1]]);
  for (let crece = true; crece && !v.has(hasta);) {
    crece = false;
    for (const g of d.engranes) {
      if (g.tipo !== 'exterior' && g.tipo !== 'interior') continue;
      const va = v.get(g.a.ref), vb = v.get(g.b.ref), k = (g.tipo === 'interior' ? 1 : -1) * dientes(d, g.a) / dientes(d, g.b);
      if (va !== undefined && vb === undefined) { v.set(g.b.ref, va * k); crece = true; }
      if (vb !== undefined && va === undefined) { v.set(g.a.ref, vb / k); crece = true; }
    }
  }
  const r = v.get(hasta);
  if (r === undefined) throw new Error(`No hay tren de engranes de ${desde} a ${hasta}`);
  return r;
}
