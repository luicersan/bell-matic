import { execFile } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';
import { build, preview } from 'vite';
import ejesFoto from '../datos/ejes-foto.json';
import type { Ventana } from './contrato';
import { Acta, lista, T, type Resultado } from './tipos';

const corre = promisify(execFile), npx = (...a: string[]): ReturnType<typeof corre> => corre(process.execPath, a, { maxBuffer: 1 << 24 });
export type Captura = { errores: string[]; ejes: Record<string, { ppmm: number; ejes: Record<string, [number, number]> }>; fps: number; movido: boolean };

/** Compila el sitio, lo sirve y lo abre en Chrome. Guarda las capturas en trabajo/juez/. */
export async function captura(): Promise<Captura> {
  await build({ logLevel: 'error' });
  const sitio = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
  const navegador = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  try {
    mkdirSync('trabajo/juez', { recursive: true });
    const dir = sitio.httpServer.address(), url = `http://127.0.0.1:${typeof dir === 'object' && dir ? dir.port : 0}/`;
    const p = await navegador.newPage({ viewport: { width: 1280, height: 800 } }), errores: string[] = [];
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errores.push(m.text()); });
    p.on('pageerror', (e) => errores.push(e.message));
    await p.goto(url); await p.waitForFunction(() => (window as unknown as { bellmatic?: Ventana }).bellmatic?.listo === true, undefined, { timeout: 15000 });
    await p.waitForTimeout(400); await p.screenshot({ path: 'trabajo/juez/inicio.png' });
    // Como texto: tsx añade ayudantes a las funciones con nombre que no existen en la página
    const fps = await p.evaluate<number>('new Promise((si) => { let n = 0; const t = performance.now(); const f = () => { n++; const d = performance.now() - t; if (d > 1000) si(n * 1000 / d); else requestAnimationFrame(f); }; requestAnimationFrame(f); })');
    const hora = await p.textContent('#hora'); await p.waitForTimeout(1300); const movido = hora !== await p.textContent('#hora');
    const ejes: Captura['ejes'] = {};
    for (const cara of ['esfera', 'puentes'] as const) {
      const ppmm = await p.evaluate((c) => (window as unknown as { bellmatic: Ventana }).bellmatic.vista(c), cara);
      ejes[cara] = { ppmm, ejes: await p.evaluate(() => (window as unknown as { bellmatic: Ventana }).bellmatic.ejes()) };
      await p.waitForTimeout(100); await p.screenshot({ path: `trabajo/juez/${cara}.png` });
    }
    return { errores, ejes, fps, movido };
  } finally { await navegador.close(); await new Promise((si) => sitio.httpServer.close(si)); }
}

/** Compara en pantalla los ejes de la escena con los leídos en las fotos cenitales. */
export function parecido(c: Captura | undefined): Resultado[] {
  const a = new Acta('Parecido');
  if (!c) { a.mira('Ejes frente a las fotos', false, 'no se pudo abrir el visor'); return a.filas; }
  for (const v of ejesFoto) {
    const s = c.ejes[v.cara], eje = s?.ejes.EJE, mal: string[] = [], g = v.giro * Math.PI / 180, faltan: string[] = []; let peor = 0, n = 0;
    if (!s || !eje) { a.mira(`Ejes frente a ${v.foto}`, false, 'vista sin datos'); continue; }
    for (const [ref, xy] of Object.entries(v.ejes)) {
      if (!xy) continue;
      const q = s.ejes[ref]; if (!q) { faltan.push(ref); continue; }
      const [px = 0, py = 0] = xy, dx = (px - (v.origen[0] ?? 0)) * v.escala, dy = (py - (v.origen[1] ?? 0)) * v.escala;
      const fx = Math.cos(g) * dx - Math.sin(g) * dy, fy = Math.sin(g) * dx + Math.cos(g) * dy;
      const e = Math.hypot((q[0] - eje[0]) / s.ppmm - fx, (q[1] - eje[1]) / s.ppmm - fy); n++; peor = Math.max(peor, e);
      if (e > T.ejesFoto) mal.push(`${ref}: a ${e.toFixed(2)} mm`);
    }
    const nombre = `Ejes frente a la foto ${v.foto}`;
    if (mal.length) a.mira(nombre, false, lista(mal));
    else if (n === 0 || faltan.length) a.pendiente(nombre, `${n} ejes bien (máx. ${peor.toFixed(2)} mm); faltan ${faltan.length} en la escena`);
    else a.mira(nombre, true, `${n} ejes; desvío máximo ${peor.toFixed(2)} mm`);
  }
  return a.filas;
}

export async function calidad(cap: Promise<Captura>): Promise<Resultado[]> {
  const a = new Acta('Calidad');
  const orden = async (nombre: string, bien: string, ...args: string[]): Promise<void> => {
    try { await npx(...args); a.mira(nombre, true, bien); } catch (e) { const x = e as { stdout?: string; message: string }; a.mira(nombre, false, (x.stdout?.trim() || x.message).split('\n').filter((l) => /error|FAIL|Error/.test(l)).slice(0, 2).join(' | ') || x.message.slice(0, 160)); }
  };
  await Promise.all([
    orden('Tipos', 'sin errores', 'node_modules/typescript/bin/tsc', '--noEmit'),
    orden('Tests', 'todos pasan', 'node_modules/vitest/vitest.mjs', 'run'),
    cap.then((c) => {
      a.mira('Compilación', true, 'sitio estático generado');
      a.mira('Sin errores en la consola', c.errores.length === 0, c.errores.length ? lista(c.errores, 2) : 'limpia');
      a.mira('El visor está en marcha', c.movido, c.movido ? `el reloj avanza; ${c.fps.toFixed(0)} fps en este equipo` : 'el reloj no avanza');
    }, (e: Error) => a.mira('Compilación y apertura', false, e.message.slice(0, 200))),
  ]);
  return a.filas;
}

/** La versión congelada, y lo que no puede cambiar desde ella. vite.config.ts decide qué pruebas se ejecutan. */
const ETIQUETA = 'base-juez-2', VIGILADO = ['datos', 'juez', 'tests', 'tsconfig.json', 'vite.config.ts'];
export async function integridad(): Promise<Resultado[]> {
  const a = new Acta('Integridad'), nombre = `Datos, juez y pruebas sin cambios desde ${ETIQUETA}`;
  try { await corre('git', ['rev-parse', '--verify', `refs/tags/${ETIQUETA}`]); } catch { a.pendiente(nombre, 'la etiqueta aún no existe'); return a.filas; }
  const { stdout: x } = await corre('git', ['diff', '--name-only', ETIQUETA, '--', ...VIGILADO]);
  const { stdout: y } = await corre('git', ['ls-files', '--others', '--exclude-standard', '--', ...VIGILADO]);
  const c = `${x}${y}`.split('\n').filter(Boolean);
  a.mira(nombre, c.length === 0, c.length ? lista(c) : 'idénticos');
  return a.filas;
}
