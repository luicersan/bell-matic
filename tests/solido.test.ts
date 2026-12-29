import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { datos, pieza } from '../src/datos';
import { forma, type Prisma } from '../src/formas';
import { corona, corta, mueve, superficie } from '../src/poligonos';
import { solido } from '../src/solido';
import { fases } from '../src/tren';

const volumen = (g: BufferGeometry): number => {
  const p = g.getAttribute('position').array; let v = 0;
  for (let i = 0; i < p.length; i += 9) {
    const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, x = 0, y = 0, z = 0] = p.slice(i, i + 9);
    v += (a * (e * z - f * y) + b * (f * x - d * z) + c * (d * y - e * x)) / 6;
  }
  return v;
};
const disco = (r: number, ri: number, z0: number, z1: number): Prisma => ({ area: corona(r, ri), barrido: corona(r), z0, z1, metal: 'acero' });

describe('sólidos por capas', () => {
  it('une cuerpos solapados sin contar dos veces el volumen', () => {
    expect(volumen(solido([disco(2, 0, 0, 1), disco(1, 0, 0.5, 2)]))).toBeCloseTo(Math.PI * (4 + 1), 1);
  });
  it('respeta los agujeros y mira hacia fuera', () => {
    expect(volumen(solido([disco(2, 1, 0, 1)]))).toBeCloseTo(Math.PI * 3, 1);
  });
  it('rechaza una forma desconocida', () => {
    expect(() => forma(datos, { ...pieza(datos, '213805'), cuerpos: [{ tipo: 'inventada', z: [0, 1] }] }, 0, () => 0)).toThrow('sin implementar');
  });
});

describe('dentado interior', () => {
  it('el piñón de ajuste entra en los huecos del anillo sin solaparse', () => {
    const f = fases(datos, { ref: '224805', parte: 'pinon' }), area = (ref: string): ReturnType<typeof corona> => {
      const p = pieza(datos, ref), [x = 0, y = 0] = p.posicion.valor as number[];
      return mueve(forma(datos, p, 0, (parte) => f.get(`${ref}/${parte}`) ?? 0).prismas[0]?.area ?? [], x, y);
    };
    expect(superficie(corta(area('8608991'), area('954805')))).toBeLessThan(0.002);
  });
});
