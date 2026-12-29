/** Demuestra que el juez detecta errores: parte de una base correcta e introduce uno cada vez. */
import { execFile, spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
import { datos as delVisor, type Datos } from '../src/datos';
import { motor } from '../src/motor';
import { datos as reales, pieza } from './calculo';
import type { Motor, Simulacion } from './contrato';
import { choques, fidelidad, limitesEscena, type Parte } from './escena';
import { certeza, completitud, engranes, limitesDatos, relaciones } from './estaticos';
import { alarma, calendario } from './funciones';
import { automatico, corona } from './mandos';
import { motorDoble } from './pruebas/doble';
import type { Contexto, Resultado } from './tipos';

const BLOQUES: ((c: Contexto) => Resultado[])[] = [relaciones, engranes, choques, limitesDatos, limitesEscena, alarma, calendario, corona, automatico, completitud, fidelidad, certeza];
const fallos = (d: Datos, m: Motor, visor: Datos): string[] => {
  const c: Contexto = { datos: d, motor: m, visor, instantes: 8 };
  return BLOQUES.flatMap((f): Resultado[] => { try { return f(c); } catch (e) { return [{ bloque: f.name, prueba: 'excepción', estado: 'FALLA', detalle: String(e) }]; } })
    .filter((r) => r.estado === 'FALLA').map((r) => `${r.bloque}: ${r.prueba} → ${r.detalle}`);
};
const cambia = (f: (d: Datos) => void): Datos => { const d = structuredClone(reales); f(d); return d; };
const pon = (o: Record<string, { valor: number }> | undefined, k: string, v: number): void => { const x = o?.[k]; if (!x) throw new Error(`No hay ${k}`); x.valor = v; };
const sinRueda: Motor = { ...motorDoble(), crearModelo: (d) => { const m = motor.crearModelo(d); m.piezas = m.piezas.filter((p) => p.ref !== '231660'); return m; } };
const movida: Motor = { ...motorDoble(), crearModelo: (d) => { const m = motor.crearModelo(d), p = m.piezas.find((q) => q.ref === '251805'); if (p) p.objeto.position.x -= 0.3; return m; } };
const menor: Motor = { ...motorDoble(), crearModelo: (d) => { const m = motor.crearModelo(d); m.piezas.find((q) => q.ref === '231660')?.objeto.scale.set(0.95, 0.95, 1); return m; } };

/** Estos parten del motor real: el doble no tiene mandos ni automático. */
const cambiada = (ref: string, f: (o: import('three').Object3D) => void): Motor => ({ ...motorDoble(), crearModelo: (d) => { const m = motor.crearModelo(d), p = m.piezas.find((q) => q.ref === ref); if (!p) throw new Error(`No hay ${ref}`); f(p.objeto); return m; } });
const girada = (ref: string, g: number): Motor => cambiada(ref, (o) => { for (const h of o.children) h.rotation.z = g * Math.PI / 180; });
const averiada = (f: (s: Simulacion) => Partial<Simulacion>): Motor => ({ ...motor, crearSimulacion: (d, i) => { const s = motor.crearSimulacion(d, i); return { ...s, ...f(s) }; } });
const sinTija: Motor = averiada((s) => ({ estado: () => { const e = s.estado() as ReturnType<Simulacion['estado']> & { posturas: Record<string, object> }; return { ...e, posturas: { ...e.posturas, '354805': {} } } as never; } }));
const hueca: Motor = { ...motorDoble(), crearModelo: (d) => { const m = motor.crearModelo(d); m.piezas.find((q) => q.ref === 'PLATINA')?.objeto.scale.set(1, 1, 0.5); return m; } };

const ERRORES: { que: string; espera: string; datos?: Datos; motor?: Motor; visor?: Datos }[] = [
  { que: 'La tercera pasa de 64 a 63 dientes', espera: 'Relaciones: Segundos : minutos', datos: cambia((d) => pon(pieza(d, '231660').dientes, 'rueda', 63)) },
  { que: 'La rueda de escape pasa de 15 a 16 dientes', espera: 'Relaciones: Alternancias por hora', datos: cambia((d) => pon(pieza(d, '251805').dientes, 'rueda', 16)) },
  { que: 'La minutera se desplaza 0,1 mm', espera: 'Engranes: Distancia entre ejes', datos: cambia((d) => { const p = pieza(d, '261805').posicion; p.valor = [(p.valor[0] as number) + 0.1, p.valor[1] as number]; }) },
  { que: 'La segundera baja 0,2 mm y toca la tercera', espera: 'Choques: Una hora completa', datos: cambia((d) => { const p = pieza(d, '241805'), c = p.cuerpos.find((q) => q.parte === 'rueda'); if (c) c.z = [4.48, 4.6]; }) },
  { que: 'El rotor sube hasta 7,40 mm', espera: 'Límites: Alturas', datos: cambia((d) => { const a = pieza(d, '500808').altura; a.valor = [6.42, 7.4]; }) },
  { que: 'Un dato medido pierde su fuente', espera: 'Certeza: Todo dato', datos: cambia((d) => { pieza(d, '285690').posicion.fuente = ''; }) },
  { que: 'Un conteo de dientes se queda en una foto', espera: 'Certeza: Dientes medidos', datos: cambia((d) => { const z = pieza(d, '205805').dientes?.rueda; if (z) z.fuente = 'blue18+guia-p18'; }) },
  { que: 'Un tornillo se queda sin posición', espera: 'Certeza: Cada unidad', datos: cambia((d) => { (pieza(d, '022257').posicion.valor as number[][]).pop(); }) },
  { que: 'La tercera desaparece de la escena', espera: 'Completitud: Tren de rodaje', motor: sinRueda },
  { que: 'El escape se dibuja 0,3 mm fuera de su sitio', espera: 'Fidelidad: Posición', motor: movida },
  { que: 'La tercera se dibuja un 5 % más pequeña', espera: 'Fidelidad: Tamaño en planta', motor: menor },
  { que: 'La platina pierde la mitad de su material', espera: 'Fidelidad: Material', motor: hueca },
  { que: 'El visor retoca los datos al leerlos', espera: 'Completitud: El visor recibe', visor: cambia((d) => pon(pieza(d, '231660').dientes, 'rueda', 63)) },
  { que: 'La alarma salta 7 minutos tarde', espera: 'Alarma: Salta a la hora', motor: motorDoble({ retrasoAlarma: 7 }) },
  { que: 'La alarma ignora el botón', espera: 'Alarma: No salta desactivada', motor: motorDoble({ ignoraBoton: true }) },
  { que: 'El rotor se dibuja del revés', espera: 'Fidelidad: Orientación', motor: girada('500808', 180) },
  { que: 'El muelle sonoro se dibuja girado 4°', espera: 'Fidelidad: Orientación', motor: girada('941805', 4) },
  { que: 'El disco de fecha es invisible', espera: 'Completitud: Toda pieza de la escena se ve', motor: cambiada('801805', (o) => { o.visible = false; }) },
  { que: 'La corona da cuerda con el botón fuera', espera: 'Corona y botón: 1.ª posición', motor: averiada((s) => ({ girarCorona(x) { const antes = s.estado().alarma; s.girarCorona?.(x); if (antes?.armada && x > 0) s.ajustarAlarma?.(antes.hora, Math.min(1, antes.cuerda + x * 0.2)); } })) },
  { que: 'La corona pone la hora un 10 % más deprisa', espera: 'Corona y botón: 3.ª posición', motor: averiada((s) => ({ girarCorona: (x) => s.girarCorona?.(x * 1.1) })) },
  { que: 'La tija no sale al tirar de la corona', espera: 'Corona y botón: Las piezas', motor: sinTija },
  { que: 'El rotor solo carga en un sentido', espera: 'Automático: Carga en los dos', motor: averiada((s) => ({ girarRotor: (x) => { if (x > 0) s.girarRotor?.(x); } })) },
  { que: 'El rotor carga un 10 % de más', espera: 'Automático: La cuerda cuadra', motor: averiada((s) => ({ estado: () => { const e = s.estado(); return { ...e, cuerda: Math.min(1, (e.cuerda ?? 0) + 0.1 * Math.max(0, (e.cuerda ?? 0) - 0.5)) }; } })) },
  { que: 'La fecha cambia dos veces al día', espera: 'Calendario: La fecha', motor: motorDoble({ saltosFecha: 2 }) },
];

/** Cada caso repite el juez entero, así que va en su propio proceso. El caso 0 es la base sin errores. Cada caso mira 8 instantes de cada barrido de choques; la base, además, todos, repartidos en `PARTES` procesos. */
const caso = process.argv[2];
if (caso !== undefined) {
  const e = ERRORES[Number(caso) - 1];
  if (caso !== '0' && !e) throw new Error(`No existe el caso ${caso}`);
  process.stdout.write(JSON.stringify(fallos(e?.datos ?? reales, e?.motor ?? motorDoble(), e?.visor ?? e?.datos ?? delVisor)));
  process.exit(0);
}
const PARTES = 12, corre = promisify(execFile), salidas: string[][] = [], partes: Parte[] = [];
const lanza = async (...a: string[]): Promise<unknown> => JSON.parse((await corre(process.execPath, [...process.execArgv, ...a], { maxBuffer: 1 << 24 })).stdout) as unknown;
const tareas = [
  ...Array.from({ length: PARTES }, (_, k) => async (): Promise<void> => { partes[k] = await lanza('juez/tramo.ts', String(k), String(PARTES)) as Parte; }),
  ...Array.from({ length: ERRORES.length + 1 }, (_, i) => async (): Promise<void> => { salidas[i] = await lanza('juez/errores.ts', String(i)) as string[]; }),
];
const obrero = async (): Promise<void> => { for (let t = tareas.shift(); t; t = tareas.shift()) await t(); };
await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() * 2 / 3)) }, obrero));
const base = [...salidas[0] ?? ['la base no se ha ejecutado'], ...choques({ datos: reales, motor, visor: delVisor }, partes).filter((r) => r.estado !== 'ok').map((r) => `${r.bloque}: ${r.prueba} → ${r.detalle}`)];
console.log(base.length ? `La base ya falla:\n  ${base.join('\n  ')}\n` : 'Base sin errores: ningún bloque falla.\n');
let bien = base.length === 0, n = 0;
const anota = (que: string, espera: string, f: string[]): void => {
  const dado = f.find((x) => x.startsWith(espera)); if (!dado) bien = false;
  console.log(`${String(++n).padStart(2)}. ${que}\n    ${dado ? 'DETECTADO' : 'NO DETECTADO'}  ${dado ?? (f.join(' | ') || 'ningún fallo')}${f.length > 1 && dado ? `  (y ${f.length - 1} más)` : ''}`);
};
ERRORES.forEach((e, i) => { anota(e.que, e.espera, salidas[i + 1] ?? []); });

const intruso = 'src/_error-de-prueba.ts';
try {
  writeFileSync(intruso, "export const dientes: number = 'sesenta y cuatro';\n");
  const r = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit'], { encoding: 'utf8' });
  anota('Un archivo con un error de tipos', 'Calidad: Tipos', r.status === 0 ? [] : [`Calidad: Tipos → ${r.stdout.trim().split('\n')[0] ?? ''}`]);
} finally { rmSync(intruso, { force: true }); }
console.log(`\n${bien ? `Los ${n} errores se detectan, cada uno en el bloque previsto.` : 'El juez NO detecta todo.'}`);
process.exitCode = bien ? 0 : 1;
