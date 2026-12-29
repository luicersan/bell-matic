import type { Estado, Funcion, Simulacion } from '../juez/contrato';
import { dientes, type Datos } from './datos';
import { velocidades } from './tren';

const VUELTA = 2 * Math.PI;
/** Parte de cada alternancia en la que el escape avanza; el resto está en reposo. */
const FRACCION_IMPULSO = 0.35;

/** Tren de rodaje. El estado depende solo del tiempo simulado, nunca de los fotogramas. */
export function crearSimulacion(d: Datos, inicio = 0): Simulacion {
  const v = velocidades(d, '224805');
  const escape = Math.abs(v.get('251805') ?? 0);
  // Alternancias por vuelta del centro (una hora), sacadas de los dientes
  const porSegundo = escape * dientes(d, { ref: '251805', parte: 'rueda' }) * 2 / 3600;
  let tiempo = inicio;
  const funciones: ReadonlySet<Funcion> = new Set<Funcion>(['rodaje']);
  const estado = (): Estado => {
    const n = tiempo * porSegundo, entero = Math.floor(n);
    const f = Math.min(1, (n - entero) / FRACCION_IMPULSO);
    const andado = (entero + f * f * (3 - 2 * f)) / porSegundo;
    const angulos: Record<string, number> = {};
    // El minutero avanza en sentido horario visto desde la esfera: ángulo negativo
    for (const [ref, r] of v) angulos[ref] = -VUELTA * r * andado / 3600;
    return { tiempo, alternancias: entero, angulos };
  };
  return {
    funciones, estado,
    avanzar(s) { if (!(s >= 0)) throw new Error('El tiempo simulado no retrocede'); tiempo += s; },
    ponerHora(s) { tiempo = s; },
  };
}
