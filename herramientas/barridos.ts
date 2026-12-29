/**
 * Busca choques en movimientos que el juez no recorre: mandos en posturas intermedias, vuelta entera del rotor, corrector y corona.
 * Uso: npx tsx herramientas/barridos.ts [escena…]   Cada escena va en su propio proceso.
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { datos, pieza } from '../src/datos';
import { crearModelo } from '../src/modelo';
import { crearSimulacion, type EstadoReloj } from '../src/simulacion';
import { choque, solido } from '../juez/solidos';
import tol from '../juez/tolerancias.json';

type Escena = () => Generator<[string, EstadoReloj]>;
const paso = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i / n);
function* corona(b: 'fuera' | 'dentro'): Generator<[string, EstadoReloj]> {
  const s = crearSimulacion(datos), boton = b === 'fuera' ? 0 : 1; s.boton(b);
  for (let i = 0; i < 8; i++) { yield [`corona 1, giro ${i}`, s.estado()]; s.girarCorona(0.037); }
  for (const x of paso(5)) yield [`dando cuerda ${x.toFixed(2)}`, s.estado({ corona: 1, boton, cuerda: x })];
  s.corona(2); for (const x of paso(8)) yield [`corona de 1 a 2, ${x.toFixed(2)}`, s.estado({ corona: 1 + x, boton, cuerda: 0 })];
  for (let i = 0; i < 16; i++) { yield [`corona 2, giro ${i}`, s.estado()]; s.girarCorona(0.021 + 0.09 * (i % 5)); }
  s.corona(3); for (const x of paso(8)) yield [`báscula hacia la hora, ${x.toFixed(2)}`, s.estado({ corona: 2 + x, boton, cuerda: 0 })];
  for (let i = 0; i < 16; i++) { yield [`corona 3, giro ${i}`, s.estado()]; s.girarCorona(-0.017 - 0.03 * (i % 5)); s.avanzar(17); }
  s.corona(2); for (const x of paso(8)) yield [`báscula hacia la alarma, ${x.toFixed(2)}`, s.estado({ corona: 3 - x, boton, cuerda: 0 })];
}
function* alarma(h: number): Generator<[string, EstadoReloj]> {
  const s = crearSimulacion(datos, h * 3600 - 20); s.ajustarAlarma(h, 1);
  for (let i = 0; i < 80; i++) { const e = s.estado(); yield [`alarma de las ${h}, ${i}`, e]; s.avanzar(e.alarma.sonando ? 0.127 : e.alarma.cuerda ? 5 : 100); }
}
const ESCENAS: Record<string, Escena> = {
  *rotor() { const s = crearSimulacion(datos); s.modo('mesa'); for (let i = 0; i < 90; i++) { yield [`rotor a ${i * 4}°`, s.estado()]; s.girarRotor(4 / 360); } },
  *boton() {
    const s = crearSimulacion(datos), m = { corona: 1, cuerda: 0 };
    s.boton('dentro'); for (const x of paso(12)) yield [`botón entrando ${x.toFixed(2)}`, s.estado({ ...m, boton: x })];
    s.boton('fondo'); for (const x of paso(24)) yield [`a fondo ${x.toFixed(2)}`, s.estado({ ...m, boton: 1 + x })];
    s.boton('dentro'); for (const x of paso(24)) yield [`vuelve del fondo ${x.toFixed(2)}`, s.estado({ ...m, boton: 2 - x })];
    s.boton('fuera'); for (const x of paso(12)) yield [`botón saliendo ${x.toFixed(2)}`, s.estado({ ...m, boton: 1 - x })];
  },
  coronaFuera: () => corona('fuera'), coronaDentro: () => corona('dentro'), alarma4: () => alarma(4), alarma9: () => alarma(9.3),
  *calendario() { const s = crearSimulacion(datos, 20 * 3600); for (let i = 0; i < 150; i++) { yield [`${(20 + i * 8 / 100).toFixed(2)} h`, s.estado()]; s.avanzar(288); } },
  *dia() { const s = crearSimulacion(datos, 3600 * 24 * 3 + 1800); for (let i = 0; i < 120; i++) { yield [`día 4, ${(0.5 + i * 0.05).toFixed(2)} h`, s.estado()]; s.avanzar(180); } },
};

/** Capas que se mueven de forma propia en cada escena: solo se miran las parejas con alguna de ellas. El rodaje ya lo recorre el juez. */
const CAPAS: Record<string, string[]> = { rotor: ['automático', 'tornillos'], calendario: ['calendario', 'minutería'], dia: ['calendario', 'minutería'], alarma4: ['alarma', 'cuerda de alarma', 'minutería'], alarma9: ['alarma', 'cuerda de alarma', 'minutería'] };
/** Las escenas largas se reparten entre dos procesos. */
const MITADES = new Set(['rotor', 'boton', 'calendario', 'dia']);
function mira(cual: string): void {
  const [nombre = '', k = '0', de = '1'] = cual.split(':'), escena = ESCENAS[nombre]; if (!escena) throw new Error(`No existe la escena ${nombre}`);
  const m = crearModelo(datos), par = (a: string, b: string): string => [a, b].sort().join('|');
  const engranes = new Set(datos.engranes.map((g) => par(g.a.ref, g.b.ref))), previstos = new Set(datos.contactos.map((c) => par(c.a, c.b)));
  const ss = m.piezas.map((p) => solido(p.ref, p.objeto, tol.muestra.valor)), ultima = new Map<string, string>(), peor = new Map<string, { p: number; donde: string; n: number }>(); let vistos = 0, i0 = 0;
  const capas = CAPAS[nombre], toca = ss.map((s) => !capas || capas.includes(pieza(datos, s.ref).capa));
  for (const [donde, e] of escena()) {
    if (i0++ % Number(de) !== Number(k)) continue;
    m.colocar(e); vistos++; const pose = ss.map((s) => s.objeto.matrixWorld.elements.map((x) => x.toFixed(5)).join());
    for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++) {
      const a = ss[i], b = ss[j]; if (!a || !b || a.ref === b.ref || !(toca[i] || toca[j])) continue;
      const quien = `${i}|${j}`, clave = `${pose[i]}#${pose[j]}`; if (ultima.get(quien) === clave) continue; ultima.set(quien, clave);
      const k = par(a.ref, b.ref), t = engranes.has(k) ? tol.engrane.valor : previstos.has(k) ? tol.contacto.valor : tol.choque.valor, p = choque(a, b, Infinity);
      if (p > t) { const x = peor.get(k); peor.set(k, { p: Math.max(p, x?.p ?? 0), donde: p > (x?.p ?? 0) ? donde : x?.donde ?? donde, n: (x?.n ?? 0) + 1 }); }
    }
  }
  console.log(`${cual}: ${vistos} posturas, ${peor.size} parejas que chocan`);
  for (const [k, x] of [...peor].sort((a, b) => b[1].p - a[1].p)) console.log(`  ${x.p.toFixed(3)} mm  ${k.split('|').map((r) => `${r} ${pieza(datos, r).nombre}`).join(' × ')}  (${x.n} posturas; peor: ${x.donde})`);
}

const [una, ...mas] = process.argv.slice(2);
if (una && !mas.length) mira(una);
else {
  const corre = promisify(execFile), lista = (una ? [una, ...mas] : Object.keys(ESCENAS)).flatMap((n) => (MITADES.has(n) ? [`${n}:0:2`, `${n}:1:2`] : [n]));
  await Promise.all(lista.map((n) => corre(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'herramientas/barridos.ts', n], { maxBuffer: 1 << 24 }).then((r) => process.stdout.write(r.stdout))));
}
