import { describe, expect, it } from 'vitest';
import { centro, datos, dientes, modulo } from '../src/datos';
import { motor } from '../src/motor';
import { fases, relacion } from '../src/tren';

describe('tren de rodaje', () => {
  it('cumple las relaciones de SPEC.md con los dientes de datos/', () => {
    expect(relacion(datos, '224805', '241805')).toBeCloseTo(60, 10);
    expect(relacion(datos, '271805', '225805')).toBeCloseTo(12, 10);
  });
  it('pone cada diente frente a un hueco', () => {
    const f = fases(datos, { ref: '224805', parte: 'pinon' });
    const a = { ref: '224805', parte: 'rueda' }, b = { ref: '231660', parte: 'pinon' };
    const [ax, ay] = centro(datos, a), [bx, by] = centro(datos, b), dir = Math.atan2(by - ay, bx - ax);
    const resto = (ang: number, z: number): number => { const u = ang * z / (2 * Math.PI); return u - Math.floor(u); };
    const u = resto(dir - (f.get('224805/rueda') ?? NaN), dientes(datos, a)), w = resto(dir + Math.PI - (f.get('231660/pinon') ?? NaN), dientes(datos, b));
    expect((u + w) % 1).toBeCloseTo(0.5, 6);
    expect(modulo(datos, a)).toBe(modulo(datos, b));
  });
});

describe('simulación', () => {
  it('no depende del tamaño del paso', () => {
    const a = motor.crearSimulacion(datos), b = motor.crearSimulacion(datos);
    a.avanzar(1234.5); for (let i = 0; i < 12345; i++) b.avanzar(0.1);
    for (const [ref, x] of Object.entries(a.estado().angulos)) expect(b.estado().angulos[ref]).toBeCloseTo(x, 5);
  });
  it('da 5,5 alternancias por segundo y se detiene entre ellas', () => {
    const s = motor.crearSimulacion(datos); s.avanzar(1); expect(s.estado().alternancias).toBe(5);
    s.ponerHora(0.12 / 1); const x = s.estado().angulos['251805']; s.ponerHora(0.17); expect(s.estado().angulos['251805']).toBe(x);
  });
  it('el segundero avanza en sentido horario visto desde la esfera', () => {
    const s = motor.crearSimulacion(datos); s.avanzar(10); expect(s.estado().angulos['241805']).toBeCloseTo(-2 * Math.PI / 6, 6);
  });
  it('no retrocede', () => { expect(() => motor.crearSimulacion(datos).avanzar(-1)).toThrow(); });
});
