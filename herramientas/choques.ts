/** Lista los choques de la escena quieta y lo que conserva cada pieza vaciada. Uso: npx tsx herramientas/choques.ts [ref] */
import { datos, pieza } from '../src/datos';
import { construye, crearModelo } from '../src/modelo';
import { crearSimulacion } from '../src/simulacion';
import { choque, solido } from '../juez/solidos';
import tol from '../juez/tolerancias.json';

const solo = process.argv[2], t0 = performance.now(), reloj = (): string => `${((performance.now() - t0) / 1000).toFixed(1)} s`;
const obra = construye(datos), modelo = crearModelo(datos); console.log(`Geometría: ${reloj()}`);
for (const [r, v] of Object.entries(obra.vaciados)) console.log(`  ${r} ${pieza(datos, r).nombre}: conserva el ${(v.conserva * 100).toFixed(0)} %; ${v.sueltos.toFixed(2)} mm³ sueltos quitados`);
modelo.colocar(crearSimulacion(datos).estado());
const ss = modelo.piezas.map((p) => ({ s: solido(p.ref, p.objeto, tol.muestra.valor), e: p.ejemplar })); console.log(`Sólidos: ${reloj()}; ${ss.reduce((n, x) => n + x.s.puntos.length / 3, 0)} puntos`);
const par = (a: string, b: string): string => [a, b].sort().join('|');
const engranes = new Set(datos.engranes.map((g) => par(g.a.ref, g.b.ref))), previstos = new Set(datos.contactos.map((c) => par(c.a, c.b)));
let n = 0;
for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++) {
  const a = ss[i], b = ss[j]; if (!a || !b || a.s.ref === b.s.ref || (solo && a.s.ref !== solo && b.s.ref !== solo)) continue;
  const k = par(a.s.ref, b.s.ref), limite = engranes.has(k) ? tol.engrane.valor : previstos.has(k) ? tol.contacto.valor : tol.choque.valor, p = choque(a.s, b.s, Infinity);
  if (p > limite) { n++; console.log(`${p.toFixed(3)}  ${a.s.ref}.${a.e} ${pieza(datos, a.s.ref).nombre} × ${b.s.ref}.${b.e} ${pieza(datos, b.s.ref).nombre}${limite > tol.choque.valor ? ' (contacto)' : ''}`); }
}
console.log(`${n} choques. ${reloj()}`);
