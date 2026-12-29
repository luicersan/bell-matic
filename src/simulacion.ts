import type { Estado, Funcion, Simulacion } from '../juez/contrato';
import { dientes, pieza, type Datos } from './datos';
import { velocidades } from './tren';

const VUELTA = 2 * Math.PI, RAD = Math.PI / 180;

const suave = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Tren de rodaje y escape. El estado depende solo del tiempo simulado, nunca de los fotogramas. */
export function crearSimulacion(d: Datos, inicio = 0): Simulacion {
  const v = velocidades(d, '224805');
  const escape = Math.abs(v.get('251805') ?? 0);
  // Alternancias por vuelta del centro (una hora), sacadas de los dientes
  const porSegundo = escape * dientes(d, { ref: '251805', parte: 'rueda' }) * 2 / 3600;
  const e = d.calibre.escape, oscila = (pieza(d, '301660').oscila?.valor ?? 0) * RAD;
  // Fracción de alternancia en la que el áncora pasa por el centro: suave(suave(x)/giro) = 1/2
  let cruce = 0; while (suave(cruce / d.calibre.fraccionImpulso.valor) < e.giroAncora.valor / 2) cruce += 1e-4;
  let tiempo = inicio;
  const funciones: ReadonlySet<Funcion> = new Set<Funcion>(['rodaje']);
  const estado = (): Estado => {
    const n = tiempo * porSegundo, entero = Math.floor(n);
    const avance = suave((n - entero) / d.calibre.fraccionImpulso.valor), andado = (entero + avance) / porSegundo;
    const angulos: Record<string, number> = {};
    // El minutero avanza en sentido horario visto desde la esfera: ángulo negativo
    for (const [ref, r] of v) angulos[ref] = -VUELTA * r * andado / 3600;
    // El áncora cambia de lado al empezar cada impulso; el volante cruza el centro a la vez y en sentido contrario
    const lado = entero % 2 === 0 ? 1 : -1;
    angulos['301660'] = lado * oscila * (1 - 2 * suave(avance / e.giroAncora.valor));
    const volante = e.amplitudVolante.valor * RAD * Math.sin(Math.PI * (n - cruce));
    for (const ref of ['310470', '315470', '331610']) angulos[ref] = volante;
    return { tiempo, alternancias: entero, angulos };
  };
  return {
    funciones, estado,
    avanzar(s) { if (!(s >= 0)) throw new Error('El tiempo simulado no retrocede'); tiempo += s; },
    ponerHora(s) { tiempo = s; },
  };
}
