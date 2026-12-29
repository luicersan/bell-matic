import type { Resultado } from './tipos';

/** Imprime la tabla. Devuelve true solo si todo está bien: lo pendiente también cuenta como no superado. */
export function imprime(filas: Resultado[], segundos: number): boolean {
  const w = [0, 1].map((i) => Math.max(...filas.map((f) => [f.bloque, f.prueba][i]?.length ?? 0)));
  let antes = '';
  for (const f of filas) { console.log(`${(f.bloque === antes ? '' : f.bloque).padEnd(w[0] ?? 0)}  ${f.prueba.padEnd(w[1] ?? 0)}  ${f.estado.padEnd(9)}  ${f.detalle}`); antes = f.bloque; }
  const n = (e: Resultado['estado']): number => filas.filter((f) => f.estado === e).length;
  console.log(`\n${n('ok')} bien, ${n('FALLA')} fallan, ${n('pendiente')} pendientes de construir. ${segundos.toFixed(1)} s`);
  return n('FALLA') === 0 && n('pendiente') === 0;
}
