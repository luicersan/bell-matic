import type { Lado } from './camara';
import { datos, dientes } from './datos';
import type { Reloj } from './simulacion';

export interface Paso {
  titulo: string; texto: string;
  /** Piezas que quedan a la vista; las demás se vuelven sombra. */
  piezas: string[];
  lado: Lado; centro?: [number, number, number]; ancho?: number; velocidad: number;
  /** Prepara el reloj al entrar en el paso. */
  prepara?: (s: Reloj) => void;
  /** Lo que ocurre solo, unos segundos después de entrar. */
  luego?: { segundos: number; haz: (s: Reloj) => void };
}
export interface Recorrido { id: string; nombre: string; resumen: string; pasos: Paso[] }

const z = (ref: string, parte = 'rueda'): number => dientes(datos, { ref, parte });
const HORA = 3600, dia = (s: Reloj): number => Math.floor(s.estado().tiempo / 86400) * 86400;
const RODAJE = ['205805', '401805', '213805', '224805', '231660', '241805', '251805'], ESCAPE = ['251805', '301660', '310470', '315470', '331610', '011503', '011312', '011406'];
const AUTO = ['500808', '821690', '831610', '505690', '285690', '381610', '213805', '205805', '401805', '022458'];
const DISPARO = ['271805', '948805', '945805', '946805', '936805', '254805', '941805'], CUERDA = ['416805', '218805', '290805', 'INTERMEDIA-TREN-ALARMA', '934805', '254805', '936805'];
const FECHA = ['271805', '820805', '817805', '867805', '556805', '801805', '810720', '811720'], DIA = ['867805', 'RUEDA-DIA', '870805', 'TRINQUETE-DIA'];
const normal = (s: Reloj): void => { s.corona(1); s.boton('fuera'); };

export const RECORRIDOS: Recorrido[] = [
  { id: 'rodaje', nombre: 'El tren de rodaje', resumen: 'Del muelle a la aguja de los segundos', pasos: [
    { titulo: 'El barrilete', texto: `Aquí está el muelle real enrollado. Al desenrollarse, hace girar todo el barrilete, muy despacio: ${z('205805')} dientes empujan a un piñón de ${z('224805', 'pinon')}.`, piezas: ['205805', '401805', '213805'], lado: 'puentes', centro: [3, 6.5, -3.7], ancho: 20, velocidad: 600, prepara: normal },
    { titulo: 'La rueda de centro', texto: 'Da una vuelta por hora y lleva la aguja de los minutos. Su tubo atraviesa el reloj hasta la esfera.', piezas: ['205805', '224805', '225805'], lado: 'puentes', ancho: 30, velocidad: 600 },
    { titulo: 'Tercera y segundos', texto: `Cada pareja de rueda y piñón multiplica el giro: ${z('224805')} dientes contra ${z('231660', 'pinon')}, y ${z('231660')} contra ${z('241805', 'pinon')}. Del centro a los segundos salen 60 vueltas exactas.`, piezas: RODAJE.slice(0, 6), lado: 'puentes', ancho: 26, velocidad: 60 },
    { titulo: 'La rueda de escape', texto: 'La última del tren. Avanza y se para cinco veces y media por segundo, y con ella todas las demás: cuanto más cerca del barrilete, menos se nota.', piezas: RODAJE, lado: 'puentes', centro: [-2, 0, -4], ancho: 18, velocidad: 0.1 },
  ] },
  { id: 'escape', nombre: 'El escape', resumen: 'Lo que hace tictac', pasos: [
    { titulo: 'El freno', texto: 'El áncora tiene dos paletas de rubí. Mientras una retiene un diente, la rueda de escape no puede moverse, y con ella todo el tren.', piezas: ESCAPE, lado: 'puentes', centro: [-5, 0, -3.5], ancho: 11, velocidad: 0.1, prepara: normal },
    { titulo: 'El volante', texto: 'Se balancea como un péndulo: 19.800 pasos por hora, entre idas y vueltas. Al pasar por el centro, su elipse empuja la horquilla del áncora y suelta un diente.', piezas: ESCAPE, lado: 'puentes', centro: [-7.5, 2.5, -4], ancho: 16, velocidad: 0.1 },
    { titulo: 'El impulso', texto: 'Al escapar, el diente empuja la paleta y le devuelve al volante la energía que pierde. Así el muelle mantiene el vaivén y el vaivén mide el tiempo.', piezas: [...ESCAPE, '241805'], lado: 'puentes', centro: [-5.5, 1, -3.5], ancho: 13, velocidad: 0.1 },
  ] },
  { id: 'automatico', nombre: 'La cuerda automática', resumen: 'Del movimiento de la muñeca al muelle', pasos: [
    { titulo: 'El rotor', texto: 'Una masa excéntrica que gira libre con cada gesto. Esta corona no da cuerda a la marcha: el Bell-Matic solo se carga moviéndolo.', piezas: AUTO, lado: 'puentes', ancho: 34, velocidad: 1, prepara: (s) => { normal(s); s.modo('muñeca'); } },
    { titulo: 'La palanca mágica', texto: 'El rotor lleva un anillo descentrado que acerca y aleja la palanca. De sus dos ganchos, uno empuja y el otro tira: la rueda avanza gire el rotor hacia donde gire.', piezas: AUTO.filter((r) => r !== '500808'), lado: 'puentes', centro: [3.5, 1.5, -5.8], ancho: 15, velocidad: 1 },
    { titulo: 'El rochete', texto: `El piñón de ${z('505690', 'pinon')} dientes mueve el rochete de ${z('285690')} y enrolla el muelle. El trinquete impide que se suelte. Cuando está lleno, el muelle patina para no romperse.`, piezas: AUTO.filter((r) => r !== '500808'), lado: 'puentes', centro: [3.5, 6, -5.4], ancho: 16, velocidad: 1 },
  ] },
  { id: 'alarma', nombre: 'La alarma', resumen: 'Cómo sabe la hora y cómo suena', pasos: [
    { titulo: 'La hora de la alarma', texto: 'La rueda de horas tiene tres salientes, y la de desbloqueo, tres huecos a distintas distancias del centro. Solo coinciden una vez cada doce horas. Girar el anillo gira los huecos.', piezas: ['271805', '948805', '954805', 'CONEXION-ALARMA', '8608991'], lado: 'esfera', ancho: 34, velocidad: 60, prepara: (s) => { normal(s); s.ponerHora(dia(s) + 7.9 * HORA); s.ajustarAlarma(8.4, 1); } },
    { titulo: 'La espera', texto: 'La palanca de desconexión se apoya en la rueda de horas. Con su punta sujeta el martillo, aunque el muelle de la alarma ya empuja.', piezas: DISPARO, lado: 'esfera', centro: [-3, -5, -2], ancho: 24, velocidad: 60, prepara: (s) => { normal(s); s.ponerHora(dia(s) + 7.96 * HORA); s.ajustarAlarma(8, 1); } },
    { titulo: '¡Las ocho!', texto: 'Los salientes coinciden con los huecos, la rueda de horas sube hacia la esfera, la palanca la sigue y el martillo queda libre. Lo ves diez veces más lento.', piezas: DISPARO, lado: 'perfil', centro: [-3, -6, -2], ancho: 20, velocidad: 0.1, prepara: (s) => { normal(s); s.ponerHora(dia(s) + 8 * HORA - 0.4); s.ajustarAlarma(8, 1); } },
    { titulo: 'El timbre', texto: 'El muelle de la alarma hace girar una estrella de diez puntas. Cada punta mueve el martillo, que golpea el muelle sonoro: 59 golpes por segundo al empezar y 32 al acabar, nueve segundos después.', piezas: [...CUERDA, '941805'], lado: 'puentes', centro: [-3, -9.5, -3.5], ancho: 22, velocidad: 1, prepara: (s) => { normal(s); s.ponerHora(dia(s) + 8 * HORA - 1); s.ajustarAlarma(8, 1); } },
    { titulo: 'El botón de las 2', texto: 'Está sonando. Al meter el botón, el cerrojo sujeta la cola del martillo y la alarma calla. Solo así puede la corona darle cuerda.', piezas: ['8999984', '023968', '943805', '947805', '942805', '944805', '936805', '254805'], lado: 'esfera', centro: [4, -3, -2], ancho: 32, velocidad: 1, prepara: (s) => { normal(s); s.ponerHora(dia(s) + 8 * HORA - 0.5); s.ajustarAlarma(8, 1); }, luego: { segundos: 3, haz: (s) => { s.boton('dentro'); } } },
  ] },
  { id: 'calendario', nombre: 'El calendario', resumen: 'Dos saltos cada noche', pasos: [
    { titulo: 'Una vuelta al día', texto: 'Dos ruedas intermedias llevan el giro de la rueda de horas a otra que tarda 24 horas en dar una vuelta. Encima lleva el dedo de la fecha.', piezas: FECHA.filter((r) => r !== '801805' && !r.startsWith('81')), lado: 'esfera', centro: [0, 4, -1], ancho: 18, velocidad: 600, prepara: (s) => { normal(s); s.ponerHora(dia(s) + 18 * HORA); } },
    { titulo: 'Medianoche', texto: 'El dedo empieza a empujar un diente del disco antes de medianoche (aquí, hacia las diez y media). A las doce el trinquete pasa la cresta, cae en el hueco siguiente y la fecha salta.', piezas: FECHA, lado: 'esfera', ancho: 27, velocidad: 600, prepara: (s) => { normal(s); s.ponerHora(dia(s) + 22.3 * HORA); } },
    { titulo: 'La una', texto: 'El día va aparte: un pasador de la misma rueda empuja una estrella de nueve puntas, que mueve el disco una hora después que la fecha. Se ve desde detrás: por delante lo tapa el propio disco.', piezas: DIA, lado: 'puentes', centro: [0, 1.5, -0.5], ancho: 20, velocidad: 600, prepara: (s) => { normal(s); s.ponerHora(dia(s) + 23.3 * HORA); } },
    { titulo: 'Corregir la fecha', texto: 'Con el botón de las 2 apretado a fondo, el corrector entra en el dentado del disco y lo adelanta un día. El día de la semana solo cambia moviendo las agujas.', piezas: ['8999984', '023968', '943805', '880805', '883805', '801805', '810720'], lado: 'esfera', centro: [4, 3, -1], ancho: 28, velocidad: 1, prepara: (s) => { s.corona(1); s.boton('fondo'); } },
  ] },
];
