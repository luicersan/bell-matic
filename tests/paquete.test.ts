import { BoxGeometry } from 'three';
import { expect, it } from 'vitest';
import type { Curvas } from '../src/mecanismos';
import type { Obra } from '../src/modelo';
import { desempaqueta, empaqueta } from '../src/paquete';

it('el paquete binario devuelve la misma geometría', () => {
  const g = new BoxGeometry(3, 0.7, 12).toNonIndexed(), obra = { unidades: [{ ref: 'X', ejemplar: 0, x: 1, y: -2, mallas: [{ geometria: g, metal: 'acero' }] }], vaciados: [] } as unknown as Obra;
  const curvas = { tramo: 1 } as unknown as Curvas, b = empaqueta(obra, curvas), v = desempaqueta(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  expect(v.curvas).toEqual(curvas); expect(v.obra.unidades[0]).toMatchObject({ ref: 'X', x: 1, y: -2 });
  const w = v.obra.unidades[0]?.mallas[0]?.geometria, p = g.getAttribute('position'), q = w?.getAttribute('position'), n = w?.getIndex();
  expect(n?.count).toBe(p.count);
  for (let i = 0; i < p.count; i++) for (const e of ['getX', 'getY', 'getZ'] as const) expect(q?.[e](n?.getX(i) ?? 0)).toBeCloseTo(p[e](i), 3);
});
