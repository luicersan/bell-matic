/** Calcula los ajustes de las parejas que se empujan. Los valores se copian a mano al principio de genera-datos.py. Uso: npx tsx herramientas/ajusta-mecanismos.ts */
import { atraviesa, cuerpo, empuje } from '../src/contacto';
import { datos as d, pieza } from '../src/datos';

const n = (x: number | undefined, k = 2): string => (x === undefined ? '—' : x.toFixed(k));
// Pasador y dedo: el pasador, detrás del dedo en su giro antihorario
const pas = cuerpo(d, '867805', 0.51, 0.62), dedo = cuerpo(d, '556805', 0.51, 0.62); pas.area = pas.area.filter((p) => p.every((q) => Math.hypot(q.x, q.y) > 1.2));
let toca = 0; while (atraviesa(dedo, 0, pas, toca) && toca < 90) toca += 0.1;
let suelto = 0; while (!atraviesa(dedo, 0, pas, suelto) && suelto < 90) suelto += 0.1;
console.log(`GPAS: ${toca > 0.05 ? `sumar ${n(toca)} (o restar ${n(-(() => { let g = 0; while (atraviesa(dedo, 0, pas, g) && g > -90) g -= 0.1; return g; })())})` : `libre; empuja si suma ${n(suelto)}`}`);
// Disco de fecha: a las 0:00 el dedo lo ha empujado medio paso
const disco = cuerpo(d, '801805', 0.44, 0.62), PASO = 360 / 31;
let g0: number | undefined; for (let g = 0; g < PASO; g += 0.05) if (!atraviesa(dedo, 0, disco, g) && atraviesa(dedo, 0, disco, g - 0.05)) { g0 = g; break; }
const FFE = (pieza(d, '801805').fase?.valor.rueda ?? 0) + (g0 ?? 0) - PASO / 2;
console.log(`FFE = ${n(((FFE % PASO) + PASO) % PASO)}`);
const fase = FFE - (pieza(d, '801805').fase?.valor.rueda ?? 0);
const cada = (v: number[], h0: number, h1: number): string => v.map((e, i) => [h0 + (h1 - h0) * i / (v.length - 1), e] as const).filter(([, e], i) => i % 5 === 0 || (e > 0 && !v[i - 1])).map(([h, e]) => `${h.toFixed(2)}h ${n(e, 1)}`).join('  ');
console.log('disco antes de las 0:00:', cada(empuje(dedo, -60, 0, disco, fase, 1, PASO), -4, 0));
console.log('disco después del salto:', cada(empuje(dedo, 0, 60, disco, fase + PASO, 1, PASO), 0, 4));
// Estrella del día: a la 1:00 el pasador la ha empujado medio paso, en sentido horario
const pin = cuerpo(d, '867805', 0.11, 0.2), est = cuerpo(d, 'RUEDA-DIA', 0.11, 0.2), P9 = 40;
let e0: number | undefined; for (let g = 0; g > -P9; g -= 0.1) if (!atraviesa(pin, 15, est, g) && atraviesa(pin, 15, est, g + 0.1)) { e0 = g; break; }
const f9 = pieza(d, 'RUEDA-DIA').fase?.valor.rueda ?? 0, FDI = f9 + (e0 ?? 0) + P9 / 2;
console.log(`FDI = ${n(((FDI % P9) + P9) % P9)}`);
const r9 = FDI - f9;
console.log('estrella antes de la 1:00:', cada(empuje(pin, -45, 15, est, r9, -1, P9), -3, 1));
console.log('estrella después del salto:', cada(empuje(pin, 15, 75, est, r9 - P9, -1, P9), 1, 5));
// Huecos donde reposan los trinquetes
const h1 = FFE, cerca = (p: number, f: number, objetivo: number): number => f + (Math.round((objetivo - f) / p - 0.5) + 0.5) * p;
console.log('huecos del disco de fecha cerca de -56°:', n(cerca(PASO, h1, -56)));
