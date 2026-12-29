/** Demuestra que el juez detecta errores: parte de una base correcta e introduce uno cada vez. */
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { datos as reales, pieza, type Datos } from '../src/datos';
import { motor } from '../src/motor';
import type { Motor } from './contrato';
import { choques, fidelidad, limitesEscena } from './escena';
import { certeza, completitud, engranes, limitesDatos, relaciones } from './estaticos';
import { alarma, calendario } from './funciones';
import { motorDoble } from './pruebas/doble';
import type { Contexto, Resultado } from './tipos';

const BLOQUES = [relaciones, engranes, choques, limitesDatos, limitesEscena, alarma, calendario, completitud, fidelidad, certeza];
const fallos = (d: Datos, m: Motor): string[] => {
  const c: Contexto = { datos: d, motor: m };
  return BLOQUES.flatMap((f): Resultado[] => { try { return f(c); } catch (e) { return [{ bloque: f.name, prueba: 'excepción', estado: 'FALLA', detalle: String(e) }]; } })
    .filter((r) => r.estado === 'FALLA').map((r) => `${r.bloque}: ${r.prueba} → ${r.detalle}`);
};
const cambia = (f: (d: Datos) => void): Datos => { const d = structuredClone(reales); f(d); return d; };
const pon = (o: Record<string, { valor: number }> | undefined, k: string, v: number): void => { const x = o?.[k]; if (!x) throw new Error(`No hay ${k}`); x.valor = v; };
const sinRueda: Motor = { ...motorDoble(), crearModelo: (d) => { const m = motor.crearModelo(d); m.piezas = m.piezas.filter((p) => p.ref !== '231660'); return m; } };
const movida: Motor = { ...motorDoble(), crearModelo: (d) => { const m = motor.crearModelo(d), p = m.piezas.find((q) => q.ref === '251805'); if (p) p.objeto.position.x -= 0.3; return m; } };

const ERRORES: { que: string; espera: string; datos?: Datos; motor?: Motor }[] = [
  { que: 'La tercera pasa de 64 a 63 dientes', espera: 'Relaciones: Segundos : minutos', datos: cambia((d) => pon(pieza(d, '231660').dientes, 'rueda', 63)) },
  { que: 'La rueda de escape pasa de 15 a 16 dientes', espera: 'Relaciones: Alternancias por hora', datos: cambia((d) => pon(pieza(d, '251805').dientes, 'rueda', 16)) },
  { que: 'La minutera se desplaza 0,1 mm', espera: 'Engranes: Distancia entre ejes', datos: cambia((d) => { const p = pieza(d, '261805').posicion; p.valor = [(p.valor[0] as number) + 0.1, p.valor[1] as number]; }) },
  { que: 'La segundera baja 0,2 mm y toca la tercera', espera: 'Choques: Una hora completa', datos: cambia((d) => { const p = pieza(d, '241805'), c = p.cuerpos.find((q) => q.parte === 'rueda'); if (c) c.z = [4.48, 4.6]; }) },
  { que: 'El rotor sube hasta 7,40 mm', espera: 'Límites: Alturas', datos: cambia((d) => { const a = pieza(d, '500808').altura; a.valor = [6.42, 7.4]; }) },
  { que: 'Un dato medido pierde su fuente', espera: 'Certeza: Todo dato', datos: cambia((d) => { pieza(d, '285690').posicion.fuente = ''; }) },
  { que: 'La tercera desaparece de la escena', espera: 'Completitud: Tren de rodaje', motor: sinRueda },
  { que: 'El escape se dibuja 0,3 mm fuera de su sitio', espera: 'Fidelidad: Posición', motor: movida },
  { que: 'La alarma salta 7 minutos tarde', espera: 'Alarma: Salta a la hora', motor: motorDoble({ retrasoAlarma: 7 }) },
  { que: 'La alarma ignora el botón', espera: 'Alarma: No salta desactivada', motor: motorDoble({ ignoraBoton: true }) },
  { que: 'La fecha cambia dos veces al día', espera: 'Calendario: La fecha', motor: motorDoble({ saltosFecha: 2 }) },
];

const base = fallos(reales, motorDoble());
console.log(base.length ? `La base ya falla:\n  ${base.join('\n  ')}\n` : 'Base sin errores: ningún bloque falla.\n');
let bien = base.length === 0, n = 0;
const anota = (que: string, espera: string, f: string[]): void => {
  const dado = f.find((x) => x.startsWith(espera)); if (!dado) bien = false;
  console.log(`${String(++n).padStart(2)}. ${que}\n    ${dado ? 'DETECTADO' : 'NO DETECTADO'}  ${dado ?? (f.join(' | ') || 'ningún fallo')}${f.length > 1 && dado ? `  (y ${f.length - 1} más)` : ''}`);
};
for (const e of ERRORES) anota(e.que, e.espera, fallos(e.datos ?? reales, e.motor ?? motorDoble()));

const intruso = 'src/_error-de-prueba.ts';
try {
  writeFileSync(intruso, "export const dientes: number = 'sesenta y cuatro';\n");
  const r = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit'], { encoding: 'utf8' });
  anota('Un archivo con un error de tipos', 'Calidad: Tipos', r.status === 0 ? [] : [`Calidad: Tipos → ${r.stdout.trim().split('\n')[0] ?? ''}`]);
} finally { rmSync(intruso, { force: true }); }
console.log(`\n${bien ? `Los ${n} errores se detectan, cada uno en el bloque previsto.` : 'El juez NO detecta todo.'}`);
process.exitCode = bien ? 0 : 1;
