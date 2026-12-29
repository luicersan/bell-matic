import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
import { datos as visor } from '../src/datos';
import { motor } from '../src/motor';
import { datos } from './calculo';
import { choques, fidelidad, limitesEscena, type Parte } from './escena';
import { certeza, completitud, engranes, limitesDatos, relaciones } from './estaticos';
import { alarma, calendario } from './funciones';
import { automatico, corona } from './mandos';
import { calidad, captura, integridad, parecido } from './navegador';
import { imprime } from './tabla';
import type { Contexto, Resultado } from './tipos';

const t0 = performance.now(), ctx: Contexto = { datos, motor, visor };
/** Un bloque que revienta cuenta como fallo; nunca se omite. */
const bloque = (nombre: string, f: (c: Contexto) => Resultado[]): Resultado[] => {
  try { const r = f(ctx); return r.length ? r : [{ bloque: nombre, prueba: 'Bloque', estado: 'FALLA', detalle: 'no comprobó nada' }]; } catch (e) { return [{ bloque: nombre, prueba: 'Bloque', estado: 'FALLA', detalle: e instanceof Error ? e.message : String(e) }]; }
};
// Los choques se reparten entre procesos: son, con mucho, lo más lento
const DE = Math.max(1, Math.min(8, Math.floor(availableParallelism() / 2))), corre = promisify(execFile);
const barridos = Promise.all(Array.from({ length: DE }, async (_, k) => JSON.parse((await corre(process.execPath, [...process.execArgv, 'juez/tramo.ts', String(k), String(DE)], { maxBuffer: 1 << 24 })).stdout) as Parte));
barridos.catch(() => undefined);
const cap = captura(), calidades = calidad(cap), integro = integridad();
const abierto = await cap.catch(() => undefined);
const partes = await barridos.catch((e: Error) => e);
const filas = [
  ...bloque('Relaciones', relaciones), ...bloque('Engranes', engranes), ...bloque('Choques', (c) => { if (partes instanceof Error) throw partes; return choques(c, partes); }), ...bloque('Límites', limitesDatos), ...bloque('Límites', limitesEscena),
  ...bloque('Alarma', alarma), ...bloque('Calendario', calendario), ...bloque('Corona y botón', corona), ...bloque('Automático', automatico), ...bloque('Completitud', completitud), ...bloque('Fidelidad', fidelidad), ...bloque('Certeza', certeza),
  ...parecido(abierto), ...await calidades, ...await integro,
];
process.exitCode = imprime(filas, (performance.now() - t0) / 1000) ? 0 : 1;
