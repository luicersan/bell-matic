/** Busca todas las combinaciones de dientes compatibles con los conteos y las relaciones de SPEC.md. */
import { datos, pieza } from '../src/datos';

const rango = (n: number, m: number): number[] => Array.from({ length: 2 * m + 1 }, (_, i) => n - m + i);
const v = (r: string, k: string): number => pieza(datos, r).dientes?.[k]?.valor ?? NaN;
const [c0, t0, pt0, s0, e0] = [v('224805', 'rueda'), v('231660', 'rueda'), v('231660', 'pinon'), v('241805', 'rueda'), v('251805', 'rueda')];

console.log('Centro → tercera → segundos: (centro / piñón 3.ª) × (tercera / piñón segundos) = 60');
const tabla = (titulo: string, dc: number, dt: number): void => {
  const r: string[] = [];
  for (const c of rango(c0, dc)) for (const t of rango(t0, dt)) for (let p = 6; p <= 14; p++) if (c * t === 60 * pt0 * p) r.push(`${c}/${pt0} × ${t}/${p}`);
  console.log(`  ${titulo}: ${r.length} → ${r.join('   ') || 'ninguna'}`);
};
tabla('Con el margen de lo contado (centro ±4, tercera ±0)', 4, 0);
tabla('Si la tercera estuviera mal contada en ±1', 4, 1);
tabla('Si la tercera estuviera mal contada en ±4', 4, 4);

console.log('\nSegundos → escape: segundos / piñón × dientes × 2 × 60 = 19.800');
const r: string[] = [];
for (const s of rango(s0, 1)) for (let p = 6; p <= 12; p++) if (s * e0 * 120 === 19800 * p) r.push(`${s}/${p} con escape de ${e0}`);
console.log(`  Segundos ±1: ${r.length} → ${r.join('   ')}`);

console.log('\nAjuste de alarma: anillo = desbloqueo × 54 / 21, entero');
const a: string[] = [], u0 = v('948805', 'rueda');
for (const u of rango(u0, 1)) { const n = u * v('954805', 'rueda') / v('954805', 'pinon'); if (Number.isInteger(n)) a.push(`desbloqueo ${u}, anillo ${n}`); }
console.log(`  Desbloqueo ±1: ${a.length} → ${a.join('   ')}`);

const b = v('205805', 'rueda'), p = v('224805', 'pinon');
console.log('\nBarrilete → centro: ninguna relación lo fija');
for (const x of rango(b, 1)) console.log(`  ${x}/${p}: una vuelta del barrilete cada ${(x / p).toFixed(1)} h; ${(datos.calibre.reservaHoras.valor / (x / p)).toFixed(2)} vueltas en las ${datos.calibre.reservaHoras.valor} h de reserva`);
