import { aparta, cuerpo, type Cuerpo2D, empuje } from './contacto';
import { centro, type Datos, dientes, pieza } from './datos';

/** Curva con puntos a pasos iguales entre 0 y 1. */
export type Curva = readonly number[];
export function lee(c: Curva, t: number): number {
  const n = c.length - 1, x = Math.min(1, Math.max(0, t)) * n, i = Math.min(n - 1, Math.floor(x)), a = c[i] ?? 0, b = c[i + 1] ?? a;
  return a + (b - a) * (x - i);
}

/** Lo que hacen las piezas que se empujan, sacado de sus formas en datos/. Ángulos en grados. */
export interface Curvas {
  /** Giro de la rueda de día y fecha que abarca cada curva de empuje. */
  tramo: number;
  /** El dedo empuja el disco de fecha durante el tramo que acaba a las 24:00. */
  fecha: Curva;
  /** El pasador empuja la estrella del día durante el tramo que acaba a la 1:00, y la retiene en el siguiente. */
  dia: Curva; diaRetenida: Curva;
  /** El corrector empuja el disco al bajar; al volver, lo que lo retiene. */
  corrector: Curva; correctorVuelta: Curva;
  /** Lo que se aparta cada trinquete mientras pasa un diente de su rueda. */
  trinqueteFecha: Curva; trinqueteDia: Curva; trinquete: Curva;
}

/** Dos cuerpos en la franja de altura que comparten. */
function pareja(d: Datos, a: string, b: string): [Cuerpo2D, Cuerpo2D] {
  const [a0 = 0, a1 = 0] = pieza(d, a).altura.valor as number[], [b0 = 0, b1 = 0] = pieza(d, b).altura.valor as number[], z0 = Math.max(a0, b0), z1 = Math.min(a1, b1);
  return [cuerpo(d, a, z0, z1), cuerpo(d, b, z0, z1)];
}

/** Postura de una palanca que apoya en una rueda, a lo largo del paso de un diente. */
function leva(d: Datos, rueda: string, palanca: string, postura: string, puntos = 48): Curva {
  const [r, p] = pareja(d, rueda, palanca), paso = 360 / dientes(d, { ref: rueda, parte: 'rueda' }), alta = pieza(d, palanca).posturas?.valor[postura];
  if (alta === undefined) throw new Error(`${palanca}: sin postura «${postura}»`);
  return Array.from({ length: puntos + 1 }, (_, i) => {
    const g = aparta(r, paso * i / puntos, p, 0, alta * 1.5, 0.3);
    if (g === undefined) throw new Error(`${palanca} no libra los dientes de ${rueda}`);
    return g;
  });
}

const hechas = new WeakMap<Datos, Curvas>();
/** Entrega las curvas ya calculadas al compilar. */
export const siembraCurvas = (d: Datos, c: Curvas): void => { hechas.set(d, c); };
export function curvas(d: Datos): Curvas {
  const ya = hechas.get(d); if (ya) return ya;
  const tramo = 60, sueltaDia = (d.calibre.dia.salto.valor - 24) * 15, pf = 360 / dientes(d, { ref: '801805', parte: 'rueda' }), pd = 360 / dientes(d, { ref: 'RUEDA-DIA', parte: 'rueda' });
  const [dedo, disco] = pareja(d, '556805', '801805'), [pasador, estrella] = pareja(d, '867805', 'RUEDA-DIA'), [una, disco2] = pareja(d, '880805', '801805'), fondo = pieza(d, '880805').posturas?.valor.fondo ?? 0;
  const c: Curvas = {
    tramo,
    fecha: empuje(dedo, -tramo, 0, disco, 0, 1, pf),
    dia: empuje(pasador, sueltaDia - tramo, sueltaDia, estrella, 0, -1, pd),
    diaRetenida: empuje(pasador, sueltaDia + tramo, sueltaDia, estrella, -pd, 1, pd).reverse(),
    corrector: empuje(una, 0, fondo, disco2, 0, 1, pf),
    // Al volver roza el diente siguiente; el trinquete lo devuelve en cuanto lo suelta
    correctorVuelta: Array.from({ length: 31 }, (_, i) => (aparta(una, fondo * i / 30, disco2, pf, 0, 0.3) ?? pf) - pf),
    trinqueteFecha: leva(d, '801805', '810720', 'alta'), trinqueteDia: leva(d, '870805', 'TRINQUETE-DIA', 'alta'), trinquete: leva(d, '285690', '381610', 'alta'),
  };
  hechas.set(d, c); return c;
}

/** Recorrido de la palanca de trinquete: la excéntrica del rotor acerca y aleja su anillo de la rueda de transmisión. */
export class Excentrica {
  readonly radio: number; readonly dentro: number;
  private readonly lejos: number; private readonly rueda: readonly [number, number];
  constructor(d: Datos) {
    const [x = 0, y = 0] = pieza(d, '831610').posicion.valor as number[]; this.rueda = centro(d, { ref: '505690', parte: 'rueda' });
    this.radio = Math.hypot(x, y); this.dentro = Math.atan2(y, x); this.lejos = Math.hypot(...this.rueda);
  }
  /** Anillo y giro de la palanca con el rotor a `r` radianes de su reposo. */
  palanca(r: number): { x: number; y: number; giro: number } {
    const [rx, ry] = this.rueda, en = (a: number): [number, number, number] => { const x = this.radio * Math.cos(a), y = this.radio * Math.sin(a); return [x, y, Math.atan2(ry - y, rx - x)]; };
    const [x0, y0, g0] = en(this.dentro), [x, y, g] = en(this.dentro + r); return { x: x - x0, y: y - y0, giro: g - g0 };
  }
  /** mm recorridos por los ganchos al girar el rotor de 0 a `r`: crece siempre, porque un gancho empuja y el otro tira. */
  recorrido(r: number): number {
    // La distancia es mínima con la excéntrica hacia la rueda y máxima media vuelta después
    const f = (v: number): number => {
      const n = Math.floor(v / Math.PI), s = Math.sqrt(this.lejos ** 2 + this.radio ** 2 - 2 * this.lejos * this.radio * Math.cos(v)), corto = this.lejos - this.radio;
      return 2 * this.radio * n + (n % 2 === 0 ? s - corto : corto + 2 * this.radio - s);
    };
    const [rx, ry] = this.rueda, o = this.dentro - Math.atan2(ry, rx); return f(o + r) - f(o);
  }
}
