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

/** Ángulo de un diente de la rueda `b` para que encaje con la rueda `a`, que tiene un diente en `fa`. Engrane exterior; todo en radianes. */
export function encaja(a: readonly [number, number], fa: number, za: number, b: readonly [number, number], zb: number): number {
  const pa = 2 * Math.PI / za, pb = 2 * Math.PI / zb, dir = Math.atan2(b[1] - a[1], b[0] - a[0]), u = (dir - fa) / pa;
  return dir + Math.PI - (0.5 - (u - Math.floor(u))) * pb;
}

const clave = (e: Extremo): string => `${e.ref}/${e.parte}`;

/** Fase inicial (rad) de cada parte dentada para que cada diente caiga en un hueco de su pareja. Empieza por `desde`; cada tren suelto arranca en cero. */
export function fases(d: Datos, desde: Extremo): Map<string, number> {
  const f = new Map<string, number>(d.piezas.flatMap((p) => Object.entries(p.fase?.valor ?? {}).map(([k, g]): [string, number] => [`${p.ref}/${k}`, g * Math.PI / 180]))), cola: Extremo[] = [];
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
          f.set(clave(y), encaja([ax, ay], fx, dientes(d, x), [bx, by], dientes(d, y)));
        }
        cola.push(y);
      }
    }
  };
  // Las fases fijadas en datos/ arrancan su propio tren
  for (const k of [...f.keys()]) { const [ref = '', parte = ''] = k.split('/'); cola.push({ ref, parte }); }
  propaga();
  for (const e of [desde, ...d.engranes.filter((g) => FIJOS.has(g.tipo)).map((g) => g.a)]) if (!f.has(clave(e))) { f.set(clave(e), 0); cola.push(e); propaga(); }
  return f;
}
