import { BufferAttribute, BufferGeometry } from 'three';
import type { Metal } from './formas';
import type { Curvas } from './mecanismos';
import type { Obra } from './modelo';

/**
 * La geometría y las curvas se calculan al compilar el sitio, con el mismo código que usa el juez, y viajan en un archivo binario.
 * Así un móvil no tiene que recortar la platina. Formato: longitud de la cabecera, cabecera JSON y bloques alineados a 4 bytes.
 */
interface Malla { metal: Metal; vertices: number; indices: number; escala: number }
interface Cabecera { unidades: { ref: string; ejemplar: number; x: number; y: number; mallas: Malla[] }[]; vaciados: Obra['vaciados']; curvas: Curvas }

const alinea = (n: number): number => Math.ceil(n / 4) * 4;

export function empaqueta(o: Obra, curvas: Curvas): Uint8Array {
  const bloques: Uint8Array[] = [], bytes = (a: ArrayBufferView): void => { const b = new Uint8Array(alinea(a.byteLength)); b.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); bloques.push(b); };
  const cabecera: Cabecera = { vaciados: o.vaciados, curvas, unidades: o.unidades.map((u) => ({ ref: u.ref, ejemplar: u.ejemplar, x: u.x, y: u.y, mallas: u.mallas.map(({ geometria: g, metal }) => {
    const p = g.getAttribute('position'), q = g.getAttribute('normal'), visto = new Map<string, number>(), indice = new Uint32Array(p.count), pos: number[] = [], nor: number[] = [];
    let lejos = 0; for (let i = 0; i < p.count; i++) lejos = Math.max(lejos, Math.abs(p.getX(i)), Math.abs(p.getY(i)), Math.abs(p.getZ(i)));
    const escala = lejos / 32767, e = (x: number): number => Math.round(x / escala), n = (x: number): number => Math.round(x * 127);
    for (let i = 0; i < p.count; i++) {
      const v = [e(p.getX(i)), e(p.getY(i)), e(p.getZ(i))], w = [n(q.getX(i)), n(q.getY(i)), n(q.getZ(i))], k = `${v.join()}|${w.join()}`; let j = visto.get(k);
      if (j === undefined) { j = visto.size; visto.set(k, j); pos.push(...v, 0); nor.push(...w, 0); }
      indice[i] = j;
    }
    bytes(new Int16Array(pos)); bytes(new Int8Array(nor)); bytes(visto.size < 65536 ? new Uint16Array(indice) : indice);
    return { metal, vertices: visto.size, indices: p.count, escala };
  }) })) };
  const texto = new TextEncoder().encode(JSON.stringify(cabecera)), total = new Uint8Array(4 + alinea(texto.length) + bloques.reduce((s, b) => s + b.length, 0));
  new DataView(total.buffer).setUint32(0, texto.length, true); total.set(texto, 4);
  let i = 4 + alinea(texto.length); for (const b of bloques) { total.set(b, i); i += b.length; }
  return total;
}

export function desempaqueta(b: ArrayBuffer): { obra: Obra; curvas: Curvas } {
  const n = new DataView(b).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Cabecera; let i = 4 + alinea(n);
  const toma = (bytes: number): number => { const j = i; i += alinea(bytes); return j; };
  const unidades = c.unidades.map((u) => ({ ...u, mallas: u.mallas.map((m) => {
    const g = new BufferGeometry(), corto = new Int16Array(b, toma(m.vertices * 8), m.vertices * 4), pos = new Float32Array(m.vertices * 3);
    for (let k = 0; k < m.vertices; k++) for (let e = 0; e < 3; e++) pos[k * 3 + e] = (corto[k * 4 + e] ?? 0) * m.escala;
    g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(new Int8Array(b, toma(m.vertices * 4), m.vertices * 4), 4, true));
    g.setIndex(new BufferAttribute(m.vertices < 65536 ? new Uint16Array(b, toma(m.indices * 2), m.indices) : new Uint32Array(b, toma(m.indices * 4), m.indices), 1));
    return { geometria: g, metal: m.metal };
  }) }));
  return { obra: { unidades, vaciados: c.vaciados }, curvas: c.curvas };
}
