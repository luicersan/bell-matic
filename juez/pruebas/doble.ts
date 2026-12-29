import type { Funcion, Motor, Simulacion } from '../contrato';
import type { Datos } from '../../src/datos';
import { motor } from '../../src/motor';

/**
 * Doble de pruebas del juez: alarma y calendario correctos y mínimos, para comprobar que esos bloques
 * aprueban lo bueno y suspenden lo malo. No forma parte del visor ni sirve para superar el juez.
 */
export interface Averia { retrasoAlarma?: number; ignoraBoton?: boolean; saltosFecha?: number; duracion?: number }

export function motorDoble(averia: Averia = {}): Motor {
  return { crearModelo: motor.crearModelo, crearSimulacion: (d, inicio = 0) => doble(d, inicio, averia) };
}

function doble(d: Datos, inicio: number, av: Averia): Simulacion {
  const base = motor.crearSimulacion(d, inicio), q = d.calibre.alarma, dur = av.duracion ?? q.duracion.valor;
  let hora = 0, cuerda = 0, armada = false, desde: number | undefined;
  const t = (): number => base.estado().tiempo;
  const golpes = (x: number): number => q.golpesInicio.valor * x + (q.golpesFin.valor - q.golpesInicio.valor) * x * x / (2 * dur);
  return {
    funciones: new Set<Funcion>(['rodaje', 'alarma', 'calendario']),
    estado() {
      const e = base.estado(), h = e.tiempo / 3600, n = av.saltosFecha ?? 1;
      const x = desde === undefined ? 0 : e.tiempo - desde, sonando = desde !== undefined && x < dur && cuerda > 0;
      return { ...e, calendario: { fecha: (Math.floor(h / 24 * n) % 31) + 1, dia: Math.floor((h - 1) / 24 + 7) % 7 },
        alarma: { hora, armada, cuerda, sonando, golpes: Math.floor(golpes(Math.min(x, dur))) } };
    },
    avanzar(s) {
      const a = t(); base.avanzar(s);
      const debe = hora * 3600 + (av.retrasoAlarma ?? 0) * 60, ciclo = 43200;
      if (Math.floor((t() - debe) / ciclo) > Math.floor((a - debe) / ciclo) && (armada || av.ignoraBoton) && cuerda > 0) desde = debe + Math.floor((t() - debe) / ciclo) * ciclo;
    },
    ponerHora(s) { base.ponerHora(s); desde = undefined; },
    ajustarAlarma(h, c) { hora = h; cuerda = c; desde = undefined; },
    boton(p) { if (p !== 'fondo') armada = p === 'fuera'; },
  };
}
