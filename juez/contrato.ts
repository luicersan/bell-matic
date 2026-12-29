import type { Object3D } from 'three';
import type { Datos } from '../src/datos';

/**
 * Lo que el visor debe ofrecer al juez. Se congela con la etiqueta del juez.
 * Ejes de la escena: +x hacia las 3, +y hacia las 12, +z hacia la esfera; milímetros. Alto en datos z = -z de escena.
 * Ángulos en radianes, positivos en sentido antihorario visto desde la esfera.
 */
export type Funcion = 'rodaje' | 'minuteria' | 'calendario' | 'alarma' | 'corona' | 'automatico';

export interface Estado {
  /** Segundos de reloj desde las 0:00 del primer día. */
  tiempo: number;
  alternancias: number;
  /** Ángulo de cada pieza giratoria, por referencia. */
  angulos: Record<string, number>;
  /** Obligatorios cuando la función está declarada. */
  calendario?: { fecha: number; dia: number };
  alarma?: { hora: number; armada: boolean; cuerda: number; sonando: boolean; golpes: number };
  /** Carga del muelle real, de 0 a 1. */
  cuerda?: number;
}

export interface Simulacion {
  readonly funciones: ReadonlySet<Funcion>;
  estado(): Estado;
  /** Avanza el tiempo simulado. Debe dar lo mismo en un paso que en muchos. */
  avanzar(segundos: number): void;
  ponerHora(segundos: number): void;
  /** Hora de la alarma, de 0 a 12, y cuerda de 0 a 1. */
  ajustarAlarma?(hora: number, cuerda: number): void;
  /** dentro = martillo bloqueado; fuera = armada; fondo = avanza la fecha. */
  boton?(posicion: 'dentro' | 'fuera' | 'fondo'): void;
  corona?(posicion: 1 | 2 | 3): void;
  /** Positivo: en sentido horario mirando la corona de frente. */
  girarCorona?(vueltas: number): void;
  girarRotor?(vueltas: number): void;
  /** Sobre la mesa nadie mueve el rotor. Al empezar, el muelle está lleno. */
  modo?(m: 'muñeca' | 'mesa'): void;
}

export interface PiezaEscena { ref: string; ejemplar: number; objeto: Object3D }
export interface Modelo {
  raiz: Object3D;
  piezas: PiezaEscena[];
  /** Mueve la escena al estado dado y actualiza las matrices. */
  colocar(e: Estado): void;
}
export interface Motor {
  crearModelo(d: Datos): Modelo;
  crearSimulacion(d: Datos, inicio?: number): Simulacion;
}

/** En el navegador, `window.bellmatic` permite capturar y proyectar desde los ángulos de las fotos. */
export interface Ventana {
  listo: boolean;
  /** Coloca una cámara cenital por el lado indicado. Devuelve píxeles por milímetro. */
  vista(cara: 'esfera' | 'puentes'): number;
  /** Centro en pantalla (px) de cada pieza con eje, y del eje central. */
  ejes(): Record<string, [number, number]>;
}
