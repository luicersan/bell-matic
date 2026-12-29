import { Quaternion, Vector3 } from 'three';
import type { Datos } from '../src/datos';
import { dientes, pieza, relacion } from './calculo';
import type { Modelo, Simulacion } from './contrato';
import { Acta, lista, T, type Contexto, type Resultado } from './tipos';

const VUELTA = 2 * Math.PI, HORA = 3600, casi = (a: number, b: number, t: number): boolean => Math.abs(a - b) <= t;
type Manejable = Simulacion & Required<Pick<Simulacion, 'ajustarAlarma' | 'boton' | 'corona' | 'girarCorona' | 'girarRotor' | 'modo'>>;
const z = (d: Datos, ref: string, parte = 'rueda'): number => dientes(d, { ref, parte });

function crea({ datos: d, motor }: Contexto, hora = 10): Manejable {
  const s = motor.crearSimulacion(d, hora * HORA);
  for (const k of ['ajustarAlarma', 'boton', 'corona', 'girarCorona', 'girarRotor', 'modo'] as const) if (!s[k]) throw new Error(`falta ${k}()`);
  return s as Manejable;
}
const alarma = (s: Simulacion): { hora: number; cuerda: number } => { const a = s.estado().alarma; if (!a) throw new Error('estado sin alarma'); return a; };
const calendario = (s: Simulacion): { fecha: number; dia: number } => { const c = s.estado().calendario; if (!c) throw new Error('estado sin calendario'); return { ...c }; };
const cuerda = (s: Simulacion): number => { const c = s.estado().cuerda; if (c === undefined) throw new Error('estado sin cuerda'); return c; };
/** Diferencia entre dos horas de una esfera de 12, con signo. */
const dif12 = (a: number, b: number): number => ((a - b) % 12 + 18) % 12 - 6;

/** Giro alrededor del eje del reloj y sitio de una pieza, leídos en la escena. */
function lee(m: Modelo, ref: string): { giro: number; x: number; y: number; q: Quaternion } {
  const p = m.piezas.find((k) => k.ref === ref); if (!p) throw new Error(`${ref} no está en la escena`);
  const e = p.objeto.matrixWorld.elements, v = new Vector3().setFromMatrixPosition(p.objeto.matrixWorld);
  return { giro: Math.atan2(e[1], e[0]), x: v.x, y: v.y, q: p.objeto.getWorldQuaternion(new Quaternion()) };
}
const grados = (a: number, b: number): number => { const g = ((a - b) * 360 / VUELTA) % 360; return g > 180 ? g - 360 : g < -180 ? g + 360 : g; };

/** La corona y el botón de las 2, según la guía (págs. 3 a 6) y los dientes de datos/. */
export function corona(c: Contexto): Resultado[] {
  const a = new Acta('Corona y botón'), { datos: d, motor } = c;
  const P = ['1.ª posición: cuerda de la alarma', '2.ª posición: hora de la alarma', '3.ª posición: hora', 'Cambiar de posición no mueve nada', 'Botón a fondo: solo la fecha', 'El día se corrige con las agujas', 'Las piezas siguen a los mandos'] as const;
  if (!motor.crearSimulacion(d).funciones.has('corona')) { for (const p of P) a.pendiente(p, 'la simulación no declara «corona»'); return a.filas; }

  a.prueba(P[0], () => {
    const q = d.calibre.alarma, total = Math.round((q.golpesInicio.valor + q.golpesFin.valor) / 2 * q.duracion.valor), mal: string[] = [];
    // De la corona al rochete de alarma, y de este a la estrella, que da un golpe por punta
    const porVuelta = z(d, '283805') / z(d, '290805') * Math.abs(relacion(d, '290805', '254805')) * z(d, '254805', 'estrella') / total;
    const s = crea(c), t = s.estado().tiempo; s.ajustarAlarma(6, 0); s.corona(1);
    s.boton('fuera'); s.girarCorona(5); s.girarCorona(-5); if (alarma(s).cuerda !== 0) mal.push('carga con el botón fuera');
    s.boton('dentro'); s.girarCorona(-5); if (alarma(s).cuerda !== 0) mal.push('carga girando al revés');
    s.girarCorona(1); const una = alarma(s).cuerda; if (!casi(una, porVuelta, T.mandos)) mal.push(`una vuelta da ${una.toFixed(4)} de cuerda, y los dientes ${porVuelta.toFixed(4)}`);
    s.girarCorona(500); if (alarma(s).cuerda !== 1) mal.push(`llena marca ${alarma(s).cuerda}`);
    if (s.estado().tiempo !== t || !casi(dif12(alarma(s).hora, 6), 0, 1e-9)) mal.push('mueve la hora o la de la alarma');
    a.mira(P[0], mal.length === 0, mal.length ? lista(mal) : `solo con el botón dentro; se llena en ${(1 / porVuelta).toFixed(1)} vueltas`);
  });
  // Rueda deslizante, rueda de puesta en hora, intermedia y, desde ella, la 950805 (alarma) o la 957805 (hora)
  const hastaAlarma = z(d, '282805') / z(d, '281805') * Math.abs(relacion(d, '281805', '948805')) * 12, hastaHora = z(d, '282805') / z(d, '957805') * Math.abs(relacion(d, '957805', '225805'));
  for (const [p, pos, debe] of [[P[1], 2, hastaAlarma], [P[2], 3, hastaHora]] as const) a.prueba(p, () => {
    const mal: string[] = []; let da = 0;
    for (const x of [0.25, -0.25]) {
      const s = crea(c); s.ajustarAlarma(6, 0); s.corona(pos); const t = s.estado().tiempo, h = alarma(s).hora; s.girarCorona(x);
      const dt = (s.estado().tiempo - t) / HORA, dh = dif12(alarma(s).hora, h), si = pos === 2 ? dh : dt, no = pos === 2 ? dt : dh; da = Math.abs(si / x);
      if (!casi(no, 0, 1e-9)) mal.push(pos === 2 ? 'mueve también la hora' : 'mueve también la alarma');
      if (!casi(da, debe, T.mandos)) mal.push(`${da.toFixed(3)} h por vuelta; los dientes dan ${debe.toFixed(3)}`);
      if (alarma(s).cuerda !== 0) mal.push('da cuerda');
      const antes = c.motor.crearSimulacion(d, 10 * HORA); if (x < 0 && antes.girarCorona && antes.ajustarAlarma && antes.corona) { antes.ajustarAlarma(6, 0); antes.corona(pos); antes.girarCorona(-x); const otro = pos === 2 ? dif12(alarma(antes).hora, h) : (antes.estado().tiempo - t) / HORA; if (otro * si >= 0) mal.push('gira igual en los dos sentidos'); }
    }
    a.mira(p, mal.length === 0, mal.length ? lista([...new Set(mal)]) : `${da.toFixed(2)} h por vuelta de corona, como los dientes`);
  });
  a.prueba(P[3], () => {
    const s = crea(c, 10.3); s.ajustarAlarma(6.4, 0.5); s.boton('dentro'); const e0 = s.estado(), a0 = { ...alarma(s) }, mal = new Set<string>();
    for (const p of [2, 3, 1, 3, 2, 1] as const) {
      s.corona(p); const e = s.estado();
      if (e.tiempo !== e0.tiempo) mal.add('la hora'); if (!casi(dif12(alarma(s).hora, a0.hora), 0, 1e-9)) mal.add('la alarma'); if (!casi(alarma(s).cuerda, a0.cuerda, 1e-9)) mal.add('la cuerda');
      for (const r of ['225805', '271805', '948805', '8608991']) if (!casi(e.angulos[r] ?? NaN, e0.angulos[r] ?? NaN, 1e-6)) mal.add(r);
    }
    a.mira(P[3], mal.size === 0, mal.size ? `se mueve ${lista([...mal])}` : 'seis cambios seguidos');
  });
  a.prueba(P[4], () => {
    const s = crea(c), v: string[] = []; s.boton('dentro'); let vuelta = false, antes = calendario(s); const dia = antes.dia;
    for (let i = 0; i < 31; i++) {
      s.boton('fondo'); s.boton('dentro'); const n = calendario(s);
      if (n.fecha !== antes.fecha % 31 + 1) v.push(`${antes.fecha}→${n.fecha}`); if (n.dia !== dia) v.push('cambia el día'); if (antes.fecha === 31 && n.fecha === 1) vuelta = true; antes = n;
    }
    a.mira(P[4], v.length === 0 && vuelta, v.length ? lista(v) : '31 pulsaciones, de vuelta a la misma fecha');
  });
  a.prueba(P[5], () => {
    // Guía, pág. 3: el día se pone llevando las agujas de las 21:30 a la 1:00 y vuelta
    const s = crea(c, 21.5), dias: number[] = [calendario(s).dia], paso = 0.1 / hastaHora; s.corona(3);
    const lleva = (h: number): void => { const de = s.estado().tiempo / HORA; s.girarCorona(1e-3); const signo = Math.sign(s.estado().tiempo / HORA - de) * Math.sign(h - de); s.girarCorona(-1e-3); for (let i = 0; i < 400 && Math.abs(s.estado().tiempo / HORA - h) > 0.06; i++) s.girarCorona(signo * paso); };
    for (let i = 0; i < 3; i++) { lleva(25.5); lleva(21.5); dias.push(calendario(s).dia); }
    const bien = dias.every((x, i) => i === 0 || x === ((dias[i - 1] ?? 0) + 1) % 7); a.mira(P[5], bien, bien ? 'tres vaivenes, tres días' : `días ${dias.join(', ')}`);
  });
  a.prueba(P[6], () => {
    const m = motor.crearModelo(d), s = crea(c), mal: string[] = []; let n = 0; s.ajustarAlarma(6, 0);
    const reposo = (): Map<string, ReturnType<typeof lee>> => { s.corona(1); s.boton('fuera'); m.colocar(s.estado()); return new Map(m.piezas.map((p) => [p.ref, lee(m, p.ref)])); }, base = reposo();
    const mira = (donde: string, ref: string, que: { mm?: number; g?: number }): void => {
      const x = lee(m, ref), y = base.get(ref); if (!y) throw new Error(`${ref} sin reposo`); n++;
      if (que.mm !== undefined) { const w = (pieza(d, ref).direccion?.valor ?? 0) * VUELTA / 360, l = (x.x - y.x) * Math.cos(w) + (x.y - y.y) * Math.sin(w); if (!casi(l, que.mm, T.distanciaEjes)) mal.push(`${ref} ${donde}: se desplaza ${l.toFixed(2)} mm, debe ser ${que.mm}`); }
      if (que.g !== undefined && !casi(grados(x.giro, y.giro), que.g, 0.05)) mal.push(`${ref} ${donde}: gira ${grados(x.giro, y.giro).toFixed(1)}°, debe ser ${que.g.toFixed(1)}`);
    };
    const mm = (ref: string, i: number): number => pieza(d, ref).desliza?.valor[i] ?? NaN, g = (ref: string, k: string): number => { const v = pieza(d, ref).posturas?.valor; return (v?.[k] ?? NaN); };
    for (const p of [1, 2, 3] as const) {
      reposo(); s.corona(p); m.colocar(s.estado()); const donde = `en ${p}.ª`; mira(donde, '354805', { mm: mm('354805', p - 1) });
      for (const r of ['383805', '855805']) mira(donde, r, { g: g(r, `tija${p}`) - g(r, 'tija1') }); mira(donde, '803805', { g: g('803805', p === 3 ? 'hora' : 'alarma') - g('803805', 'alarma') });
      if (p > 1) mira(donde, '282805', { mm: mm('282805', 2) - mm('282805', 0) });
      const q = lee(m, '354805').q; s.girarCorona(0.1); m.colocar(s.estado()); const giro = q.angleTo(lee(m, '354805').q) * 360 / VUELTA; n++; if (!casi(giro, 36, 0.1)) mal.push(`la tija gira ${giro.toFixed(1)}° en vez de 36 ${donde}`);
    }
    for (const [b, i] of [['fuera', 0], ['dentro', 1], ['fondo', 2]] as const) {
      reposo(); s.boton('dentro'); s.boton(b); m.colocar(s.estado()); const donde = `con el botón ${b}`;
      for (const r of ['8999984', '023968']) mira(donde, r, { mm: mm(r, i) }); mira(donde, '943805', { g: g('943805', b) - g('943805', 'fuera') }); mira(donde, '942805', { g: g('942805', b === 'fuera' ? 'fuera' : 'dentro') - g('942805', 'fuera') }); mira(donde, '880805', { g: g('880805', b === 'fondo' ? 'fondo' : 'reposo') });
    }
    a.mira(P[6], mal.length === 0, mal.length ? lista(mal) : `${n} posturas comprobadas en la escena`);
  });
  return a.filas;
}

/** La carga automática: del giro del rotor al muelle, y de ahí a las horas de marcha. */
export function automatico(c: Contexto): Resultado[] {
  const a = new Acta('Automático'), { datos: d, motor } = c;
  const P = ['Carga en los dos sentidos', 'El rochete avanza lo que mandan los dientes', 'La cuerda cuadra con las vueltas del rochete', 'Lleno, no pasa de lleno', 'Sobre la mesa se para', 'En la muñeca no se para', 'Las piezas siguen al rotor'] as const;
  if (!motor.crearSimulacion(d).funciones.has('automatico')) { for (const p of P) a.pendiente(p, 'la simulación no declara «automatico»'); return a.filas; }
  const reserva = d.calibre.reservaHoras.valor * HORA, media = (): Manejable => { const s = crea(c); s.modo('mesa'); s.avanzar(reserva / 2); return s; }, rochete = (s: Simulacion): number => (s.estado().angulos['285690'] ?? NaN) / VUELTA;
  const GIROS = [12, -12];

  a.prueba(P[0], () => {
    const g = GIROS.map((x) => { const s = media(), c0 = cuerda(s); s.girarRotor(x); return cuerda(s) - c0; }), [si = 0, no = 0] = g;
    a.mira(P[0], si > 0 && no > 0 && casi(si, no, 1e-6), `${(si * 100).toFixed(2)} % a un lado y ${(no * 100).toFixed(2)} % al otro en 12 vueltas`);
  });
  a.prueba(P[1], () => {
    // En cada media vuelta la excéntrica lleva la palanca de un extremo al otro, dos veces su radio, y un gancho u otro mueve la rueda
    const [ex = 0, ey = 0] = pieza(d, '831610').posicion.valor as number[], sierra = Math.max(...pieza(d, '505690').cuerpos.map((k) => k.radio ?? 0));
    const debe = 4 * Math.hypot(ex, ey) / (VUELTA * sierra) * z(d, '505690', 'pinon') / z(d, '285690'), mal: string[] = []; let da = 0;
    for (const x of GIROS) {
      const s = media(), r0 = rochete(s); let antes = r0, sentido = 0;
      for (let i = 0; i < 480; i++) { s.girarRotor(x / 480); const r = rochete(s), k = Math.abs(r - antes) < 1e-12 ? 0 : Math.sign(r - antes); if (k && sentido && k !== sentido) { mal.push('retrocede'); break; } sentido ||= k; antes = r; }
      da = Math.abs(rochete(s) - r0) / Math.abs(x); if (!casi(da, debe, debe * T.mandos)) mal.push(`${da.toFixed(5)} vueltas por vuelta de rotor; debe ser ${debe.toFixed(5)}`);
    }
    a.mira(P[1], mal.length === 0, mal.length ? lista([...new Set(mal)]) : `una vuelta cada ${(1 / da).toFixed(0)} del rotor, siempre hacia el mismo lado`);
  });
  a.prueba(P[2], () => {
    // Una vuelta del rochete enrolla lo que el barrilete suelta en una de las suyas
    const debe = d.calibre.reservaHoras.valor * z(d, '224805', 'pinon') / z(d, '205805'), s = media(), c0 = cuerda(s), r0 = rochete(s); s.girarRotor(60); const da = Math.abs(rochete(s) - r0) / (cuerda(s) - c0), tope = d.calibre.cuerdaCompleta.valor;
    a.mira(P[2], casi(da, debe, debe * T.mandos) && debe <= tope, `${da.toFixed(2)} vueltas para ${d.calibre.reservaHoras.valor} h; el barrilete da ${debe.toFixed(2)}, y la guía pide ${tope} o más con el muelle suelto`);
  });
  a.prueba(P[3], () => { const s = media(); s.girarRotor(5000); const x = cuerda(s); s.girarRotor(50); a.mira(P[3], x === 1 && cuerda(s) === 1, `cuerda ${cuerda(s)} tras 5.050 vueltas`); });
  a.prueba(P[4], () => {
    const s = crea(c, 0); s.modo('mesa'); s.avanzar(reserva - 60); const antes = s.estado(), anda = casi(antes.tiempo, reserva - 60, 1); s.avanzar(7200); const e = s.estado();
    a.mira(P[4], anda && casi(e.tiempo, reserva, 1) && cuerda(s) === 0, `se para a las ${(e.tiempo / HORA).toFixed(2)} h (reserva ${d.calibre.reservaHoras.valor})`);
  });
  a.prueba(P[5], () => {
    const s = crea(c, 0); s.modo('muñeca'); let menos = 1; for (let i = 0; i < 80; i++) { s.avanzar(HORA); menos = Math.min(menos, cuerda(s)); }
    a.mira(P[5], casi(s.estado().tiempo, 80 * HORA, 1e-3) && menos > 0, `80 h seguidas; cuerda mínima ${(menos * 100).toFixed(0)} %`);
  });
  a.prueba(P[6], () => {
    const s = media(), m = motor.crearModelo(d), mal: string[] = []; m.colocar(s.estado()); const r0 = lee(m, '500808').giro, p0 = lee(m, '831610');
    const [ex = 0, ey = 0] = pieza(d, '831610').posicion.valor as number[], e = Math.hypot(ex, ey); let lejos = 0;
    for (let i = 1; i <= 8; i++) {
      s.girarRotor(1 / 8); m.colocar(s.estado()); const g = grados(lee(m, '500808').giro, r0), p = lee(m, '831610'); lejos = Math.max(lejos, Math.hypot(p.x - p0.x, p.y - p0.y));
      if (!casi(Math.abs(grados(g * VUELTA / 360, 45 * i * VUELTA / 360)), 0, 0.05)) mal.push(`el rotor gira ${g.toFixed(1)}° en vez de ${45 * i}`); if (!casi(Math.hypot(p.x, p.y), e, T.distanciaEjes)) mal.push('la palanca se sale de la excéntrica');
    }
    if (!casi(lejos, 2 * e, T.distanciaEjes)) mal.push(`la palanca recorre ${lejos.toFixed(2)} mm, debe ser ${(2 * e).toFixed(2)}`);
    a.mira(P[6], mal.length === 0, mal.length ? lista(mal) : `la palanca recorre ${lejos.toFixed(2)} mm en cada vuelta`);
  });
  return a.filas;
}
