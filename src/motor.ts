import type { Motor } from '../juez/contrato';
import { crearModelo } from './modelo';
import { crearSimulacion } from './simulacion';

/** Punto de entrada que usa el juez. */
export const motor: Motor = { crearModelo, crearSimulacion };
