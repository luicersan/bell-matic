import { datos as visor } from '../src/datos';
import { motor } from '../src/motor';
import { datos } from './calculo';
import { choques, fidelidad, limitesEscena } from './escena';
import { certeza, completitud, engranes, limitesDatos, relaciones } from './estaticos';
import { alarma, calendario } from './funciones';
import { calidad, captura, integridad, parecido } from './navegador';
import { imprime } from './tabla';
import type { Contexto, Resultado } from './tipos';

const t0 = performance.now(), ctx: Contexto = { datos, motor, visor };
/** Un bloque que revienta cuenta como fallo; nunca se omite. */
const bloque = (nombre: string, f: (c: Contexto) => Resultado[]): Resultado[] => {
  try { const r = f(ctx); return r.length ? r : [{ bloque: nombre, prueba: 'Bloque', estado: 'FALLA', detalle: 'no comprobó nada' }]; } catch (e) { return [{ bloque: nombre, prueba: 'Bloque', estado: 'FALLA', detalle: e instanceof Error ? e.message : String(e) }]; }
};
const cap = captura(), calidades = calidad(cap), integro = integridad();
const abierto = await cap.catch(() => undefined);
const filas = [
  ...bloque('Relaciones', relaciones), ...bloque('Engranes', engranes), ...bloque('Choques', choques), ...bloque('Límites', limitesDatos), ...bloque('Límites', limitesEscena),
  ...bloque('Alarma', alarma), ...bloque('Calendario', calendario), ...bloque('Completitud', completitud), ...bloque('Fidelidad', fidelidad), ...bloque('Certeza', certeza),
  ...parecido(abierto), ...await calidades, ...await integro,
];
process.exitCode = imprime(filas, (performance.now() - t0) / 1000) ? 0 : 1;
