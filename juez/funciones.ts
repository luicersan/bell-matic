import type { Simulacion } from './contrato';
import { Acta, lista, T, type Contexto, type Resultado } from './tipos';

/** Avanza hasta que cambie `mira` o pasen `max` segundos. Devuelve el tiempo del cambio. */
function hasta(s: Simulacion, paso: number, max: number, mira: () => boolean): number | undefined {
  const t0 = s.estado().tiempo;
  while (s.estado().tiempo - t0 < max) { s.avanzar(paso); if (mira()) return s.estado().tiempo; }
  return undefined;
}

export function alarma({ datos: d, motor }: Contexto): Resultado[] {
  const a = new Acta('Alarma'), q = d.calibre.alarma;
  const nueva = (hora: number, inicio: number, cuerda: number, boton: 'dentro' | 'fuera'): Simulacion => {
    const s = motor.crearSimulacion(d, inicio);
    if (!s.ajustarAlarma || !s.boton) throw new Error('faltan ajustarAlarma() o boton()');
    s.ajustarAlarma(hora, cuerda); s.boton(boton); return s;
  };
  const suena = (s: Simulacion): boolean => s.estado().alarma?.sonando === true;
  if (!motor.crearSimulacion(d).funciones.has('alarma')) {
    for (const p of ['Salta a la hora ajustada', 'No salta desactivada', 'No salta sin cuerda', 'Se agota sola', 'Cadencia de los golpes']) a.pendiente(p, 'la simulación no declara «alarma»');
    return a.filas;
  }
  a.prueba('Salta a la hora ajustada', () => {
    const mal: string[] = []; let peor = 0;
    for (const h of [0.5, 3, 6.25, 9.75, 11.9]) {
      const s = nueva(h, h * 3600 - 5400 + (h < 1.5 ? 43200 : 0), 1, 'fuera');
      const t = hasta(s, 1, 3 * 3600, () => suena(s)), debe = h * 3600 + (h < 1.5 ? 43200 : 0), e = t === undefined ? Infinity : (t - debe) / 60;
      peor = Math.max(peor, Math.abs(e)); if (Math.abs(e) > T.alarmaMinutos) mal.push(`${h} h: ${t === undefined ? 'no salta' : `${e.toFixed(1)} min`}`);
    }
    a.mira('Salta a la hora ajustada', mal.length === 0, mal.length ? lista(mal) : `5 horas probadas; error máximo ${peor.toFixed(1)} min`);
  });
  for (const [n, c, b] of [['No salta desactivada', 1, 'dentro'], ['No salta sin cuerda', 0, 'fuera']] as const) a.prueba(n, () => {
    const s = nueva(5, 4 * 3600, c, b), t = hasta(s, 1, 2 * 3600, () => suena(s));
    a.mira(n, t === undefined, t === undefined ? 'en silencio durante dos horas' : `suena a las ${(t / 3600).toFixed(2)} h`);
  });
  a.prueba('Se agota sola', () => {
    const s = nueva(5, 4 * 3600, 1, 'fuera'), t0 = hasta(s, 0.05, 2 * 3600, () => suena(s)); if (t0 === undefined) throw new Error('no llega a sonar');
    const g: [number, number][] = [[t0, s.estado().alarma?.golpes ?? 0]];
    const t1 = hasta(s, 0.05, 60, () => { const e = s.estado(); g.push([e.tiempo, e.alarma?.golpes ?? 0]); return !suena(s); });
    const dur = (t1 ?? Infinity) - t0; a.mira('Se agota sola', Math.abs(dur - q.duracion.valor) <= T.alarmaDuracion, `${dur.toFixed(1)} s (medido ${q.duracion.valor})`);
    const ritmo = (x: number, y: number): number => { const v = g.filter(([t]) => t >= t0 + x && t <= t0 + y), p = v[0], u = v[v.length - 1]; return p && u ? (u[1] - p[1]) / (u[0] - p[0]) : 0; };
    const r0 = ritmo(0, 1), r1 = ritmo(dur - 1, dur);
    a.mira('Cadencia de los golpes', Math.abs(r0 - q.golpesInicio.valor) <= T.alarmaCadencia && Math.abs(r1 - q.golpesFin.valor) <= T.alarmaCadencia, `de ${r0.toFixed(0)} a ${r1.toFixed(0)} por segundo (medido ${q.golpesInicio.valor} a ${q.golpesFin.valor})`);
  });
  return a.filas;
}

export function calendario({ datos: d, motor }: Contexto): Resultado[] {
  const a = new Acta('Calendario');
  if (!motor.crearSimulacion(d).funciones.has('calendario')) { for (const p of ['La fecha cambia una vez cada 24 h', 'El día cambia una vez cada 24 h', 'Del 31 al 1']) a.pendiente(p, 'la simulación no declara «calendario»'); return a.filas; }
  a.prueba('Calendario', () => {
    const DIAS = 33, s = motor.crearSimulacion(d, 12 * 3600), f: number[] = [], w: number[] = [], saltos: string[] = [];
    let e = s.estado().calendario; if (!e) throw new Error('estado sin calendario');
    let vuelta = false;
    for (let i = 0; i < DIAS * 24 * 12; i++) {
      s.avanzar(300); const n = s.estado(), c = n.calendario; if (!c) throw new Error('estado sin calendario');
      if (c.fecha !== e.fecha) { f.push(n.tiempo / 3600); if (c.fecha !== e.fecha % 31 + 1) saltos.push(`${e.fecha}→${c.fecha}`); if (e.fecha === 31 && c.fecha === 1) vuelta = true; }
      if (c.dia !== e.dia) { w.push(n.tiempo / 3600); if (c.dia !== (e.dia + 1) % 7) saltos.push(`día ${e.dia}→${c.dia}`); }
      e = c;
    }
    const mira = (nombre: string, h: number[], debe: number): void => {
      const lejos = h.filter((t) => { const x = ((t - debe) % 24 + 36) % 24 - 12; return Math.abs(x) > T.saltoCalendario; });
      a.mira(nombre, h.length === DIAS && lejos.length === 0, `${h.length} cambios en ${DIAS} días${lejos.length ? `, ${lejos.length} fuera de hora` : ''}`);
    };
    mira('La fecha cambia una vez cada 24 h', f, d.calibre.fecha.salto.valor);
    mira('El día cambia una vez cada 24 h', w, d.calibre.dia.salto.valor);
    a.mira('Del 31 al 1', vuelta && saltos.length === 0, saltos.length ? lista(saltos) : 'orden correcto');
  });
  return a.filas;
}
