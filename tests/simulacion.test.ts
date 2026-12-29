import { describe, expect, it } from 'vitest';
import { datos } from '../src/datos';
import { crearSimulacion } from '../src/simulacion';

const H = 3600, TOTAL = Math.round((datos.calibre.alarma.golpesInicio.valor + datos.calibre.alarma.golpesFin.valor) / 2 * datos.calibre.alarma.duracion.valor);

describe('alarma', () => {
  it('suena a su hora, una vez cada doce, y agota la cuerda', () => {
    const s = crearSimulacion(datos); s.ponerHora(7.9 * H); s.ajustarAlarma(8, 1);
    s.avanzar(0.1 * H - 1); expect(s.estado().alarma.sonando).toBe(false);
    s.avanzar(3); expect(s.estado().alarma.sonando).toBe(true);
    s.avanzar(60); expect(s.estado().alarma).toMatchObject({ sonando: false, cuerda: 0, golpes: TOTAL });
    s.avanzar(12 * H); expect(s.estado().alarma.golpes).toBe(TOTAL);
  });
  it('da los mismos golpes en un paso largo que en muchos cortos', () => {
    const a = crearSimulacion(datos), b = crearSimulacion(datos);
    for (const s of [a, b]) { s.ponerHora(5.999 * H); s.ajustarAlarma(6, 1); }
    a.avanzar(9); for (let i = 0; i < 900; i++) b.avanzar(0.01);
    expect(b.estado().alarma.golpes).toBe(a.estado().alarma.golpes); expect(b.estado().angulos['254805']).toBeCloseTo(a.estado().angulos['254805'] ?? NaN, 5);
  });
  it('calla con el botón dentro y no suena si estaba dentro a su hora', () => {
    const s = crearSimulacion(datos); s.ponerHora(8 * H - 1); s.ajustarAlarma(8, 1); s.avanzar(3); const antes = s.estado().alarma;
    s.boton('dentro'); s.avanzar(5); expect(s.estado().alarma).toMatchObject({ sonando: false, armada: false, golpes: antes.golpes });
    expect(s.estado().alarma.cuerda).toBeGreaterThan(0);
    const t = crearSimulacion(datos); t.ponerHora(8 * H - 1); t.ajustarAlarma(8, 1); t.boton('dentro'); t.avanzar(1 * H); t.boton('fuera'); t.avanzar(60);
    expect(t.estado().alarma).toMatchObject({ golpes: 0, cuerda: 1 });
  });
});

describe('mandos', () => {
  it('la corona solo da cuerda a la alarma con el botón dentro y en su sentido', () => {
    const s = crearSimulacion(datos); s.girarCorona(5); expect(s.estado().alarma.cuerda).toBe(0);
    s.boton('dentro'); s.girarCorona(-5); expect(s.estado().alarma.cuerda).toBe(0);
    s.girarCorona(0.5); const c = s.estado().alarma.cuerda; expect(c).toBeGreaterThan(0); s.girarCorona(500); expect(s.estado().alarma.cuerda).toBe(1); expect(c).toBeLessThan(1);
  });
  it('en 2.ª posición mueve la alarma y no la hora; en 3.ª, al revés', () => {
    const s = crearSimulacion(datos); s.ponerHora(3 * H); s.corona(2); s.girarCorona(1);
    expect(s.estado().alarma.hora).not.toBeCloseTo(6, 3); expect(s.estado().tiempo).toBeCloseTo(3 * H, 6);
    const a = s.estado().alarma.hora; s.corona(3); s.girarCorona(1); expect(s.estado().tiempo).toBeLessThan(3 * H); expect(s.estado().alarma.hora).toBeCloseTo(a, 9);
  });
  it('sacar y meter la corona no mueve ni la hora ni la alarma', () => {
    const s = crearSimulacion(datos); s.ponerHora(10.3 * H); const a = s.estado();
    for (const p of [2, 3, 1, 3, 2, 1] as const) s.corona(p);
    const b = s.estado(); expect(b.tiempo).toBe(a.tiempo); expect(b.alarma.hora).toBe(a.alarma.hora);
    for (const ref of ['271805', '948805', '957805', 'ANILLO']) if (a.angulos[ref] !== undefined) expect(b.angulos[ref]).toBeCloseTo(a.angulos[ref] ?? NaN, 9);
  });
  it('a fondo adelanta un día la fecha y no el día de la semana', () => {
    const s = crearSimulacion(datos); s.ponerCalendario(31, 2); s.boton('dentro'); expect(s.estado().calendario).toEqual({ fecha: 31, dia: 2 });
    s.boton('fondo'); expect(s.estado().calendario).toEqual({ fecha: 1, dia: 2 }); s.boton('dentro'); expect(s.estado().calendario.fecha).toBe(1);
  });
});

describe('calendario', () => {
  it('la fecha salta a medianoche y el día, después', () => {
    const s = crearSimulacion(datos); s.ponerHora(12 * H); s.ponerCalendario(5, 3); s.ponerHora(24 * H - 1); expect(s.estado().calendario).toEqual({ fecha: 5, dia: 3 });
    s.ponerHora(24 * H + 1); expect(s.estado().calendario).toEqual({ fecha: 6, dia: 3 });
    s.ponerHora(27 * H); expect(s.estado().calendario).toEqual({ fecha: 6, dia: 4 });
  });
});

describe('automático', () => {
  it('carga girando en los dos sentidos', () => {
    for (const giro of [10, -10]) { const s = crearSimulacion(datos); s.ponerCuerda(0.2); s.girarRotor(giro); expect(s.estado().cuerda).toBeGreaterThan(0.2); }
  });
  it('sobre la mesa se para al agotar la reserva; en la muñeca, no', () => {
    const R = datos.calibre.reservaHoras.valor * H, a = crearSimulacion(datos); a.modo('mesa'); a.avanzar(R + 5000);
    expect(a.estado().enMarcha).toBe(false); expect(a.estado().tiempo).toBeCloseTo(R, 3);
    const b = crearSimulacion(datos); b.avanzar(R + 5000); expect(b.estado().tiempo).toBeCloseTo(R + 5000, 3); expect(b.estado().cuerda).toBeGreaterThan(0.5);
  });
});

describe('atrasar las agujas', () => {
  const gira = (s: ReturnType<typeof crearSimulacion>, hasta: number): void => { for (let i = 0; i < 20000 && Math.abs(s.estado().tiempo - hasta) > 60; i++) s.girarCorona(s.estado().tiempo < hasta ? -0.002 : 0.002); };
  it('ir y venir entre las 21:30 y la 1:15 adelanta el día cada vez, como dice la guía', () => {
    const s = crearSimulacion(datos); s.ponerHora(21.5 * H); s.ponerCalendario(10, 2); s.corona(3); const dias: number[] = [];
    for (let i = 0; i < 3; i++) { gira(s, 25.25 * H); dias.push(s.estado().calendario.dia); gira(s, 21.5 * H); expect(s.estado().calendario.dia).toBe(dias.at(-1)); }
    expect(dias).toEqual([3, 4, 5]); expect(s.estado().calendario.fecha).toBe(13);
  });
  it('un retroceso corto no adelanta nada al volver', () => {
    const s = crearSimulacion(datos); s.ponerHora(24.2 * H); s.ponerCalendario(10, 2); s.corona(3); gira(s, 23.5 * H); expect(s.estado().calendario.fecha).toBe(10); gira(s, 24.3 * H); expect(s.estado().calendario.fecha).toBe(10);
  });
  it('mover la corona mientras suena no gasta la cuerda en silencio', () => {
    const s = crearSimulacion(datos); s.ponerHora(8 * H - 0.5); s.ajustarAlarma(8, 1); s.corona(3); s.avanzar(1.5); const a = s.estado().alarma;
    for (let i = 0; i < 60; i++) { s.girarCorona(-0.0001); s.avanzar(1 / 60); } const b = s.estado().alarma;
    expect(b.sonando).toBe(true); expect(b.golpes - a.golpes).toBeGreaterThan(40); expect((a.cuerda - b.cuerda) * TOTAL).toBeCloseTo(b.golpes - a.golpes, -0.5);
  });
});
