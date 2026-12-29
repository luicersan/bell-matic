import { centro, dientes, type Datos, type Engrane, type Extremo } from './datos';

/** Tipos de engrane que transmiten giro con relación fija entre ejes paralelos. */
const FIJOS = new Set(['exterior', 'interior']);

/** Vueltas de `hasta` por cada vuelta de `desde`, recorriendo los engranes de datos/. Signo: sentido de giro. */
export function relacion(d: Datos, desde: string, hasta: string): number {
  const v = velocidades(d, desde).get(hasta);
  if (v === undefined) throw new Error(`No hay tren de engranes de ${desde} a ${hasta}`);
  return v;
}

export function velocidades(d: Datos, desde: string): Map<string, number> {
  const v = new Map([[desde, 1]]);
  const cola = [desde];
  for (let r = cola.shift(); r !== undefined; r = cola.shift()) {
    for (const g of d.engranes) {
      if (!FIJOS.has(g.tipo)) continue;
      for (const [x, y] of [[g.a, g.b], [g.b, g.a]] as const) {
        if (x.ref !== r || v.has(y.ref)) continue;
        const s = g.tipo === 'interior' ? 1 : -1;
        v.set(y.ref, (v.get(r) ?? 0) * s * dientes(d, x) / dientes(d, y));
        cola.push(y.ref);
      }
    }
  }
  return v;
}

const clave = (e: Extremo): string => `${e.ref}/${e.parte}`;

/** Fase inicial (rad) de cada parte dentada para que cada diente caiga en un hueco de su pareja. */
export function fases(d: Datos, desde: Extremo): Map<string, number> {
  const f = new Map([[clave(desde), 0]]);
  const cola: Extremo[] = [desde];
  const hechas = new Set<Engrane>();
  for (let x = cola.shift(); x !== undefined; x = cola.shift()) {
    for (const otra of Object.keys(d.piezas.find((p) => p.ref === x?.ref)?.dientes ?? {})) {
      const o = { ref: x.ref, parte: otra };
      if (!f.has(clave(o))) { f.set(clave(o), 0); cola.push(o); }
    }
    for (const g of d.engranes) {
      if (g.tipo !== 'exterior' || hechas.has(g)) continue;
      const y = clave(g.a) === clave(x) ? g.b : clave(g.b) === clave(x) ? g.a : undefined;
      if (!y || f.has(clave(y))) continue;
      hechas.add(g);
      const [ax, ay] = centro(d, x), [bx, by] = centro(d, y);
      const dir = Math.atan2(by - ay, bx - ax);
      const px = 2 * Math.PI / dientes(d, x), py = 2 * Math.PI / dientes(d, y);
      const u = (dir - (f.get(clave(x)) ?? 0)) / px;
      f.set(clave(y), dir + Math.PI - (0.5 - (u - Math.floor(u))) * py);
      cola.push(y);
    }
  }
  return f;
}
