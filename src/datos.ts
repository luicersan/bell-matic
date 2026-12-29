import calibre from '../datos/calibre.json';
import contactos from '../datos/contactos.json';
import contornos from '../datos/contornos.json';
import engranes from '../datos/engranes.json';
import fuentes from '../datos/fuentes.json';
import piezas from '../datos/piezas.json';

export type Certeza = 'documentado' | 'medido' | 'deducido' | 'estimado';
export interface Dato<T> { valor: T; certeza: Certeza; fuente: string; margen?: number; nota?: string }
export type Par = [number, number];
/** `muelle`: acero de las espirales, que la vista enrolla y desenrolla. */
export type Metal = 'laton' | 'acero' | 'niquel' | 'rubi' | 'muelle';

export interface Cuerpo {
  tipo: string; z?: number[]; parte?: string; radio?: number; interior?: number; exterior?: number;
  largo?: number; ancho?: number; alturaEje?: number; angulo?: number; desfase?: number; centro?: number[]; desde?: number[]; angulos?: number[];
  vueltas?: number; grosor?: number; ranura?: number; taladros?: number[][]; recorte?: number[]; muesca?: number[]; corona?: boolean; rubi?: boolean;
  /** Ventanas en arco de una rueda: [radio exterior, interior, desde, hasta] en grados. */
  huecos?: number[][];
  /** Descentrado en una pieza que gira: barre un anillo entero. */
  gira?: boolean;
  /** Solo para esa unidad de la pieza; sin valor, para todas. */
  unidad?: number;
}
export interface Pieza {
  ref: string; nombre: string; nombreOriginal: Dato<string>; funcion: Dato<string>; capa: string; cantidad: number; unidades?: Dato<number>;
  posicion: Dato<number[] | number[][]>; giro: Dato<number>; cara: number; medidas: Record<string, Dato<number>>;
  altura: Dato<number[] | number[][]>; cuerpos: Cuerpo[]; formaCuerpos: Dato<string>;
  dientes?: Record<string, Dato<number>>; modulos?: Record<string, Dato<number>>; centros?: Record<string, Dato<number[]>>;
  origen?: Dato<number[]>; oscila?: Dato<number>;
  /** Grados entre las posturas extremas de una palanca, y cada postura por su nombre. */
  recorrido?: Dato<number[]>; posturas?: Dato<Record<string, number>>;
  /** Grados del primer diente de una parte. */
  fase?: Dato<Record<string, number>>;
  /** Lo que sube hacia la esfera (mm) y el giro de su bisagra (grados). */
  alza?: Dato<number>; bascula?: Dato<number>;
  /** Rueda montada en una palanca: gira con ella alrededor de su pivote. */
  arrastre?: Dato<{ pivote: number[]; angulos: number[] }>;
  /** Posiciones a lo largo de su eje (mm) y dirección de ese eje (grados; sin valor, hacia las 3). */
  desliza?: Dato<number[]>; direccion?: Dato<number>; orbita?: Dato<number>; encastrado?: boolean; haciaPuentes?: boolean[];
  /** Metal a la vista, y el de las partes que son de otro. */
  metal: Dato<Metal>; metalPartes?: Record<string, Dato<Metal>>;
  engranaCon?: string[]; sujeta?: string[]; rubies?: Dato<number>; vaciado?: Dato<number>;
  sobresale?: Dato<number>; sobresaleRadial?: Dato<number>; sinReferencia?: boolean; propiaDel17?: boolean;
}
export interface Extremo { ref: string; parte: string }
export interface Engrane { a: Extremo; b: Extremo; tipo: string }
export interface Contorno { ancho: number; alto: number; certeza: string; fuente: string; margen: number; contorno: number[][]; agujeros: number[][][] }
export interface Datos {
  calibre: typeof calibre; piezas: Pieza[]; engranes: Engrane[]; contactos: { a: string; b: string; motivo: string }[];
  contornos: Record<string, Contorno>; fuentes: Record<string, string>;
}

export const datos: Datos = {
  calibre, engranes, contactos, fuentes,
  piezas: piezas as unknown as Pieza[],
  contornos: contornos as Record<string, Contorno>,
};

export function pieza(d: Datos, ref: string): Pieza {
  const p = d.piezas.find((q) => q.ref === ref);
  if (!p) throw new Error(`No existe la pieza ${ref} en datos/`);
  return p;
}
export function dientes(d: Datos, e: Extremo): number {
  const n = pieza(d, e.ref).dientes?.[e.parte]?.valor;
  if (n === undefined) throw new Error(`Sin dientes: ${e.ref}/${e.parte}`);
  return n;
}
export function modulo(d: Datos, e: Extremo): number {
  const m = pieza(d, e.ref).modulos?.[e.parte]?.valor;
  if (m === undefined) throw new Error(`Sin módulo: ${e.ref}/${e.parte}`);
  return m;
}
/** Centro de una parte dentada, en mm, visto desde la esfera (x a las 3, y a las 12). */
export function centro(d: Datos, e: Extremo): Par {
  const p = pieza(d, e.ref);
  const c = p.centros?.[e.parte]?.valor ?? p.posicion.valor;
  if (typeof c[0] !== 'number' || typeof c[1] !== 'number') throw new Error(`${e.ref} tiene varias posiciones`);
  return [c[0], c[1]];
}
