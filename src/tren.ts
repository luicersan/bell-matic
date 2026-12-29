import { centro, dientes, pieza, type Datos, type Extremo } from './datos';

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

/** Fase inicial (rad) de cada parte dentada para que cada diente caiga en un hueco de su pareja. Empieza por `desde`; cada tren suelto arranca en cero. */
export function fases(d: Datos, desde: Extremo): Map<string, number> {
  const f = new Map<string, number>(), cola: Extremo[] = [];
  const propaga = (): void => {
    for (let x = cola.shift(); x !== undefined; x = cola.shift()) {
      const fx = f.get(clave(x)) ?? 0, p = pieza(d, x.ref);
      for (const parte of Object.keys(p.dientes ?? {})) {
        const o = { ref: x.ref, parte }; if (!f.has(clave(o))) { f.set(clave(o), 0); cola.push(o); }
      }
      for (const g of d.engranes) {
        const y = clave(g.a) === clave(x) ? g.b : clave(g.b) === clave(x) ? g.a : undefined;
        if (!y || f.has(clave(y)) || !FIJOS.has(g.tipo)) continue;
        const [ax, ay] = centro(d, x), [bx, by] = centro(d, y), px = 2 * Math.PI / dientes(d, x), py = 2 * Math.PI / dientes(d, y);
        if (g.tipo === 'interior') {
          // Del centro del anillo al del piñón. La fase del anillo es la de sus huecos, que reciben los dientes del piñón
          const dir = g.b === y ? Math.atan2(ay - by, ax - bx) : Math.atan2(by - ay, bx - ax);
          f.set(clave(y), dir + (fx - dir) * py / px);
        } else {
          const dir = Math.atan2(by - ay, bx - ax), u = (dir - fx) / px;
          f.set(clave(y), dir + Math.PI - (0.5 - (u - Math.floor(u))) * py);
        }
        cola.push(y);
      }
    }
  };
  for (const e of [desde, ...d.engranes.filter((g) => FIJOS.has(g.tipo)).map((g) => g.a)]) if (!f.has(clave(e))) { f.set(clave(e), 0); cola.push(e); propaga(); }
  return f;
}
