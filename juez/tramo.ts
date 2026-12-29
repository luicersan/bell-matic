/** Proceso auxiliar: busca choques en una parte de los instantes. Uso: tramo.ts k de */
import { datos as visor } from '../src/datos';
import { motor } from '../src/motor';
import { datos } from './calculo';
import { barre } from './escena';

const [, , k, de] = process.argv;
process.stdout.write(JSON.stringify(barre({ datos, motor, visor }, Number(k), Number(de))));
