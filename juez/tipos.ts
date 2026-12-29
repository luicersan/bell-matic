import type { Datos } from '../src/datos';
import tol from './tolerancias.json';
import type { Motor } from './contrato';

export type Resultado = { bloque: string; prueba: string; estado: 'ok' | 'FALLA' | 'pendiente'; detalle: string };
/** `visor` son los datos tal como los entrega src/datos.ts, para compararlos con los archivos. */
export interface Contexto { datos: Datos; motor: Motor; visor: Datos; /** Cuántos instantes mirar en cada barrido de choques; sin valor, todos. */ instantes?: number }
export const T = Object.fromEntries(Object.entries(tol).map(([k, v]) => [k, v.valor])) as Record<keyof typeof tol, number>;

export class Acta {
  readonly filas: Resultado[] = [];
  constructor(private readonly bloque: string) {}
  mira(prueba: string, bien: boolean, detalle: string): void { this.filas.push({ bloque: this.bloque, prueba, estado: bien ? 'ok' : 'FALLA', detalle }); }
  pendiente(prueba: string, detalle: string): void { this.filas.push({ bloque: this.bloque, prueba, estado: 'pendiente', detalle }); }
  /** Un fallo por excepción es un fallo del juez, no un salto. */
  prueba(nombre: string, f: () => void): void { try { f(); } catch (e) { this.mira(nombre, false, e instanceof Error ? e.message : String(e)); } }
}
export const lista = (v: string[], n = 4): string => v.slice(0, n).join('; ') + (v.length > n ? ` … y ${v.length - n} más` : '');
