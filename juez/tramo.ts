/** Proceso auxiliar: busca choques en una parte de los instantes. Uso: tramo.ts k de [doble] */
import { datos as visor } from '../src/datos';
import { motor } from '../src/motor';
import { datos } from './calculo';
import { barre } from './escena';
import { motorDoble } from './pruebas/doble';

const [, , k, de, cual] = process.argv;
process.stdout.write(JSON.stringify(barre({ datos, motor: cual === 'doble' ? motorDoble() : motor, visor }, Number(k), Number(de))));
