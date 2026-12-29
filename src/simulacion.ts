import type { Estado, Funcion, Simulacion } from '../juez/contrato';
import { centro, type Datos, dientes, type Extremo, type Par, pieza } from './datos';
import { curvas, Excentrica, lee } from './mecanismos';
import { encaja, fases, relacion, velocidades } from './tren';

const VUELTA = 2 * Math.PI, RAD = Math.PI / 180, HORA = 3600, DIA = 86400, SEMANA = 7;

const suave = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const resto = (x: number, m: number): number => x - m * Math.floor(x / m);
/** El valor equivalente a `x`, sumando pasos enteros, que queda más cerca de `ref`. */
const cerca = (x: number, ref: number, paso: number): number => x + Math.round((ref - x) / paso) * paso;
/** Valor entre los de una lista, con posición fraccionaria. */
const entre = (v: readonly number[], x: number): number => lee(v, x / (v.length - 1));

/** Desplazamiento de una pieza respecto a su sitio en datos/. `bisagra`: giro sobre un eje horizontal que pasa por su origen. */
export interface Postura { x?: number; y?: number; z?: number; bisagra?: { direccion: number; altura: number; giro: number } }
export type Boton = 'dentro' | 'fuera' | 'fondo';
/** Posición de los mandos en pantalla. La simulación cambia de golpe; la vista puede pasar por posturas intermedias. */
export interface Mandos { /** 1 a 3 */ corona: number; /** 0 fuera, 1 dentro, 2 a fondo */ boton: number; /** De 0 a 1 mientras se da cuerda. */ cuerda: number }
export interface EstadoReloj extends Estado {
  calendario: NonNullable<Estado['calendario']>; alarma: NonNullable<Estado['alarma']>; cuerda: number;
  posturas: Record<string, Postura>; corona: 1 | 2 | 3; boton: Boton; enMarcha: boolean; modo: Modo;
}
/** `muñeca`: el rotor oscila y mantiene la cuerda. `mesa`: nadie lo mueve y la reserva se agota. */
export type Modo = 'muñeca' | 'mesa';
export interface Reloj extends Simulacion {
  estado(m?: Mandos): EstadoReloj; mandos(): Mandos;
  ajustarAlarma(hora: number, cuerda: number): void; boton(p: Boton): void; corona(p: 1 | 2 | 3): void; girarCorona(vueltas: number): void; girarRotor(vueltas: number): void;
  /** Fecha del 1 al 31 y día de la semana de 0 a 6. */
  ponerCalendario(fecha: number, dia: number): void;
  modo(m: Modo): void; ponerCuerda(c: number): void;
}
const BOTON: Record<Boton, number> = { fuera: 0, dentro: 1, fondo: 2 };

/** El calibre entero. El estado depende solo del tiempo simulado y de los mandos, nunca de los fotogramas. */
export function crearSimulacion(d: Datos, inicio = 0): Reloj {
  // ---- rodaje y escape
  const v = velocidades(d, '224805'), escape = Math.abs(v.get('251805') ?? 0);
  // Alternancias por vuelta del centro (una hora), sacadas de los dientes
  const porSegundo = escape * dientes(d, { ref: '251805', parte: 'rueda' }) * 2 / HORA;
  const e = d.calibre.escape, oscila = (pieza(d, '301660').oscila?.valor ?? 0) * RAD, impulso = d.calibre.fraccionImpulso.valor;
  // Fracción de alternancia en la que el áncora pasa por el centro: suave(suave(x)/giro) = 1/2
  let cruce = 0; while (suave(cruce / impulso) < e.giroAncora.valor / 2) cruce += 1e-4;

  // ---- trenes que no engranan con el centro: cada uno, por vuelta de su primera rueda
  const minuteria = velocidades(d, '225805'), ajuste = velocidades(d, '948805'), alarmaTren = velocidades(d, '254805'), conDia = velocidades(d, 'RUEDA-DIA'), automatico = velocidades(d, '505690');
  const c = curvas(d), exc = new Excentrica(d), q = d.calibre.alarma, m = d.calibre.martillo, f = fases(d, { ref: '224805', parte: 'pinon' });
  const parte = (ref: string, p = 'rueda'): Extremo => ({ ref, parte: p }), z = (ref: string, p?: string): number => dientes(d, parte(ref, p)), fase = (ref: string): number => f.get(`${ref}/rueda`) ?? 0;
  const pasoFecha = 360 / z('801805'), pasoDia = 360 / z('RUEDA-DIA'), postura = (ref: string, ...k: string[]): number[] => k.map((n) => { const x = pieza(d, ref).posturas?.valor[n]; if (x === undefined) throw new Error(`${ref}: sin postura «${n}»`); return x; });
  const desliza = (ref: string): number[] => pieza(d, ref).desliza?.valor ?? [0], direccion = (ref: string): number => (pieza(d, ref).direccion?.valor ?? 0) * RAD;
  const eje = (ref: string): number => pieza(d, ref).cuerpos.find((k) => k.tipo === 'eje')?.alturaEje ?? 0;
  const P = {
    cerrojo: postura('942805', 'fuera', 'dentro', 'dentro'), ajuste: postura('943805', 'fuera', 'dentro', 'fondo'), corrector: postura('880805', 'reposo', 'reposo', 'fondo'),
    tirete: postura('383805', 'tija1', 'tija2', 'tija3'), cambio: postura('855805', 'tija1', 'tija2', 'tija3'), hora: postura('803805', 'alarma', 'alarma', 'hora'), yugo: postura('384805', 'libre', 'cuerda', 'ajuste'), bascula: postura('934805', 'engranada', 'cuerda'),
  };
  const [libre = 0, dando = 0, ajustando = 0] = desliza('282805');

  // ---- martillo: una oscilación por diente de la estrella
  const puntas = z('254805', 'estrella'), golpe = 360 / puntas, reposo = pieza(d, '254805').fase?.valor.estrella ?? 0;
  const martilloEn = (psi: number): number => m.centro.valor + m.amplitud.valor * Math.sin((puntas * psi + m.fase.valor) * RAD);
  // Cadencia lineal entre la medida al empezar y la medida al acabar
  const TOTAL = Math.round((q.golpesInicio.valor + q.golpesFin.valor) / 2 * q.duracion.valor), DURA = q.duracion.valor, g0 = q.golpesInicio.valor, freno = (g0 - q.golpesFin.valor) / DURA;
  const dados = (t: number): number => TOTAL * (g0 * t - freno * t * t / 2) / (g0 * DURA - freno * DURA * DURA / 2);
  const cuando = (n: number): number => { const k = n / TOTAL * (g0 * DURA - freno * DURA * DURA / 2); return (g0 - Math.sqrt(Math.max(0, g0 * g0 - 2 * freno * k))) / freno; };
  const golpesPorDiente = 360 / z('290805') * Math.abs(relacion(d, '290805', '254805')) / golpe;
  const sentidoCuerda = -Math.sign(relacion(d, '254805', '290805')), RAMPA = d.calibre.disparo.rampa.valor, SUBE = d.calibre.disparo.subida.valor;

  // ---- báscula de puesta en hora: su rueda pasa de la 950805 a la 957805
  const INT = 'INTERMEDIA-AJUSTE', S = '281805', pivote = centro(d, parte(S)), ci = centro(d, parte(INT)), giraB = (P.hora[2] ?? 0) * RAD;
  const cb: Par = [pivote[0] + Math.cos(giraB) * (ci[0] - pivote[0]) - Math.sin(giraB) * (ci[1] - pivote[1]), pivote[1] + Math.sin(giraB) * (ci[0] - pivote[0]) + Math.cos(giraB) * (ci[1] - pivote[1])];
  const razon = (a: string, b: string): number => -z(a) / z(b), kI = razon('957805', INT), kS = razon(INT, S), kT = z(S) / z('282805');

  // ---- palanca de desconexión: bascula sobre su cabeza
  const lp = pieza(d, '945805'), [lx = 0, ly = 0] = lp.posicion.valor as number[], [tx = 0, ty = 0] = lp.cuerpos.find((k) => k.centro)?.centro ?? [], largoL = Math.hypot(tx - lx, ty - ly);
  const bisagraL = { direccion: Math.atan2(-(tx - lx) / largoL, (ty - ly) / largoL), altura: ((lp.cuerpos[0]?.z?.[0] ?? 0) + (lp.cuerpos[0]?.z?.[1] ?? 0)) / 2 };

  // ---- automático
  const A = d.calibre.rotor.amplitud.valor * RAD, T = d.calibre.rotor.periodo.valor, reserva = d.calibre.reservaHoras.valor * HORA;
  const radioSierra = Math.max(...pieza(d, '505690').cuerpos.map((k) => k.radio ?? 0));
  // Cada vuelta del rochete enrolla lo que el barrilete suelta en una de las suyas: toda la reserva son las que da en esas horas.
  // La carga sale de los dientes y de la excéntrica; no es un dato aparte que pueda contradecirlos
  const vueltasReserva = d.calibre.reservaHoras.valor * Math.abs(v.get('205805') ?? 0), porMm = Math.abs(automatico.get('285690') ?? 0) / (VUELTA * radioSierra) / vueltasReserva;

  // ---- estado
  let marcha = inicio, desfase = 0, cuerda = 1, modo: Modo = 'muñeca';
  let rotor0 = 0, tRotor = 0, sierra = 0; // reposo del rotor, segundos de vaivén y mm ya acumulados en la rueda de sierra
  let masFecha = 0, masDia = 0, hAlarma = 6, quedan = 0, sonados = 0, psi = reposo, psiAntes = reposo, dadas = 0, boton: Boton = 'fuera', corona: 1 | 2 | 3 = 1;
  let tija = 0, tijaFija = 0, oI = 0, oS = 0, bI = 0, bS = 0, ref957 = 0, sonando = false;
  const armada = (): boolean => boton === 'fuera';
  // El dedo de fecha solo arrastra en un sentido (guía, pág. 3): al atrasar las agujas, los discos se quedan donde están.
  // Mientras el dedo sigue delante del diente siguiente está libre; cuando queda detrás, puede volver a empujar.
  const tramo = c.tramo / 15, SALTO_DIA = d.calibre.dia.salto.valor - 24; let libreFecha = NaN, libreDia = NaN;
  /** Horas antes del salto en las que el dedo toca ya el diente, según la curva. */
  const toca = (curva: readonly number[]): number => { let x = 0; while (x < 1 && lee(curva, x) < 0.01) x += 0.002; return tramo * (1 - x); };
  const TOCA_FECHA = toca(c.fecha), TOCA_DIA = toca(c.dia);
  const suelto = (h: number, k: number, antes: number): boolean => h < 24 * k && h >= 24 * k - antes;
  /** Saltos que no se deshacen al pasar de la hora `a` a la `b`, anterior, y medianoche ante la que queda libre el dedo. */
  const atras = (a: number, b: number, k0: number, antes: number): [number, number] => {
    let mas = 0, k1 = suelto(a, k0, antes) ? k0 : NaN; if (suelto(a, k0, antes) && b < 24 * k0 - antes) { mas++; k1 = NaN; }
    for (let k = Math.floor(a / 24); 24 * k > b; k--) if (b < 24 * k - antes) mas++; else k1 = k;
    return [mas, k1];
  };

  const andadoDe = (t: number): { n: number; entero: number; avance: number; andado: number } => { const n = t * porSegundo, entero = Math.floor(n), avance = suave((n - entero) / impulso); return { n, entero, avance, andado: (entero + avance) / porSegundo }; };
  /** Grados que ha pasado la rueda de horas desde la hora de la alarma. */
  const phi = (t: number): number => { const x = resto(30 * t / HORA - 30 * hAlarma, 360); return x > 360 - 1e-7 ? 0 : x; };
  const subida = (x: number): number => (x < RAMPA ? SUBE * (1 - x / RAMPA) : 0);
  const SUELTA = RAMPA / 2; // la palanca libera el martillo mientras sube al menos la mitad
  const reposa = (en: number): void => { psi += resto(en - psi, golpe); };

  /** Mueve el rotor `dt` segundos en vaivén y devuelve los mm de sierra acumulados desde `tRotor` = 0. */
  const vaiven = (t: number): number => {
    const F = (a: number): number => exc.recorrido(rotor0 + a), cuarto = Math.floor(4 * t / T), a = A * Math.sin(VUELTA * t / T), alto = F(A) - F(0), bajo = F(0) - F(-A), vueltas = Math.floor(cuarto / 4);
    const x = F(a) - F(0), dentro = [x, 2 * alto - x, 2 * alto - x, 2 * alto + 2 * bajo + x][cuarto % 4] ?? 0; return vueltas * 2 * (alto + bajo) + dentro;
  };
  const rotor = (): number => rotor0 + A * Math.sin(VUELTA * tRotor / T);
  const mmSierra = (): number => sierra + vaiven(tRotor);
  const paraRotor = (): void => { sierra = mmSierra(); rotor0 = rotor(); tRotor = 0; };
  const cargaPorSegundo = (): number => vaiven(T) / T * porMm;

  /** Hace sonar la alarma durante `dt` segundos. */
  const suena = (dt: number): void => {
    const t0 = cuando(TOTAL - quedan), t1 = Math.min(DURA, t0 + dt), n = Math.min(quedan, dados(t1) - dados(t0));
    quedan -= n; sonados += n; psi += golpe * n; sonando = true;
    if (t0 + dt >= DURA || quedan < 1e-6) { quedan = 0; sonados = Math.round(sonados); sonando = false; psi = cerca(reposo, psi, golpe); }
  };
  const calla = (): void => { sonando = false; quedan = Math.floor(quedan + 1e-6); sonados = Math.floor(sonados + 1e-6); reposa(reposo); };
  /** Alarma mientras el reloj va de `t` a `t + dt`; `anda` = false si está parado. */
  const vigila = (t: number, dt: number, anda: boolean): void => {
    let falta = dt, x = phi(t);
    while (falta > 0 && armada() && quedan > 0) {
      if (x < SUELTA) { const s = Math.min(falta, anda ? (SUELTA - x) * 120 : falta); suena(s); falta -= s; x += anda ? s / 120 : 0; if (x >= SUELTA - 1e-9 && sonando) calla(); if (quedan <= 0 || !anda) return; if (falta <= 0) return; }
      if (!anda) return;
      const s = (360 - x) * 120; if (s > falta) return; falta -= s; x = 0; if (falta === 0) { sonando = quedan > 0; return; }
    }
  };

  /** Ángulos de la rueda de la báscula y de la de puesta en hora, engranadas con la alarma o con la minutería. */
  const conAlarma = (g948: number): [number, number] => [oI + g948 * (ajuste.get(INT) ?? 0), oS + g948 * (ajuste.get(S) ?? 0)];
  const conHora = (g957: number): [number, number] => { const i = bI + (g957 - ref957) * kI; return [i, bS + (i - bI) * kS]; };
  const g948 = (): number => -30 * RAD * hAlarma, g957 = (): number => -VUELTA * (andadoDe(marcha).andado + desfase) / HORA * (minuteria.get('957805') ?? 0);
  const ruedas = (): [number, number] => (corona === 3 ? conHora(g957()) : conAlarma(g948()));
  const giroTija = (): number => (corona === 1 ? tija : tijaFija - ruedas()[1] * kT);
  /** Pasa la báscula a otra posición. Las ruedas quedan diente a hueco sin girar más de medio diente. */
  const cambiaCorona = (nueva: 1 | 2 | 3): void => {
    const t = giroTija(), [i, s] = ruedas(), pI = VUELTA / z(INT), pS = VUELTA / z(S), antes = corona; corona = nueva;
    // La báscula arrastra su rueda rodando sobre la de puesta en hora: siguen encajadas por el camino
    if (nueva === 3 && antes !== 3) {
      ref957 = g957(); bI = cerca(encaja(centro(d, parte('957805')), fase('957805') + ref957, z('957805'), cb, z(INT)) - fase(INT), i, pI);
      bS = s + giraB * (1 - kS) + (bI - i) * kS;
    } else if (nueva !== 3 && antes === 3) {
      const [i0, s0] = conAlarma(g948()), i1 = cerca(i0, i, pI); oI += i1 - i0; oS += cerca(s0, s - giraB * (1 - kS) + (i1 - i) * kS, pS) - s0;
    }
    if (nueva === 1) tija = t; else tijaFija = t + ruedas()[1] * kT;
  };
  const mandos = (): Mandos => ({ corona, boton: BOTON[boton], cuerda: 0 });

  const estado = (p: Mandos = mandos()): EstadoReloj => {
    const { n, entero, avance, andado } = andadoDe(marcha), angulos: Record<string, number> = {}, posturas: Record<string, Postura> = {}, g = (ref: string, grados: number): void => { angulos[ref] = grados * RAD; };
    const tren = (w: Map<string, number>, giro: number, salvo: string[] = []): void => { for (const [ref, r] of w) if (!salvo.includes(ref)) angulos[ref] = giro * r; };
    // Rodaje. El minutero avanza en sentido horario visto desde la esfera: ángulo negativo
    tren(v, -VUELTA * andado / HORA); angulos['401805'] = angulos['205805'] ?? 0;
    // El áncora cambia de lado al empezar cada impulso; el volante cruza el centro a la vez y en sentido contrario
    angulos['301660'] = (entero % 2 === 0 ? 1 : -1) * oscila * (1 - 2 * suave(avance / e.giroAncora.valor));
    const volante = e.amplitudVolante.valor * RAD * Math.sin(Math.PI * (n - cruce));
    for (const ref of ['310470', '315470', '331610']) angulos[ref] = volante;

    // Minutería y calendario
    const reloj = andado + desfase, h = reloj / HORA; tren(minuteria, -VUELTA * h); angulos['556805'] = angulos['867805'] ?? 0;
    const dF = Math.floor(h / 24), hF = h - 24 * dF, dD = Math.floor((h - SALTO_DIA) / 24), hD = h - SALTO_DIA - 24 * dD, sueltaF = suelto(h, libreFecha, TOCA_FECHA), sueltaD = suelto(h - SALTO_DIA, libreDia, TOCA_DIA);
    let disco = pasoFecha * (dF + masFecha + (sueltaF ? 1 : 0)) + (hF > 24 - tramo && !sueltaF ? lee(c.fecha, (hF - 24 + tramo) / tramo) : 0);
    const corrige = Math.max(0, p.boton - 1);
    if (corrige > 0) { const baja = lee(c.corrector, corrige); disco += boton === 'fondo' && corrige < 1 && baja < pasoFecha / 2 ? baja - pasoFecha : lee(c.correctorVuelta, corrige); }
    g('801805', disco); g('810720', lee(c.trinqueteFecha, resto(disco, pasoFecha) / pasoFecha));
    const estrella = -pasoDia * (dD + 1 + masDia + (sueltaD ? 1 : 0)) - (hD > 24 - tramo && !sueltaD ? lee(c.dia, (hD - 24 + tramo) / tramo) : 0) + (hD < tramo ? lee(c.diaRetenida, hD / tramo) : 0);
    tren(conDia, estrella * RAD); const pasoD = 360 / z('870805'); g('TRINQUETE-DIA', lee(c.trinqueteDia, resto((angulos['870805'] ?? 0) / RAD, pasoD) / pasoD));

    // Alarma: la rueda de horas cae en los huecos de la de desbloqueo y levanta la palanca
    const sube = subida(phi(marcha + desfase)); posturas['271805'] = { z: sube };
    posturas['945805'] = { bisagra: { ...bisagraL, giro: (lp.bascula?.valor ?? 0) * RAD * sube / SUBE } };
    // Al cambiar el botón, la estrella avanza medio diente con el martillo
    const b = Math.min(1, p.boton), falta = sonando ? 0 : Math.abs(b - Math.min(1, BOTON[boton])), psiVista = psi - (psi - psiAntes) * falta;
    g('936805', martilloEn(psiVista)); tren(alarmaTren, (psiVista - reposo) * RAD);
    for (const ref of ['290805', 'INTERMEDIA-ALARMA', 'CORONA-ALARMA']) angulos[ref] = (angulos[ref] ?? 0) + sentidoCuerda * Math.round(dadas) * VUELTA / z('290805') * relacion290(ref);
    for (const ref of ['218805', '416805', '022575']) angulos[ref] = angulos['290805'] ?? 0;
    tren(ajuste, g948(), [INT, S]);

    // Automático
    const r = rotor(); for (const ref of ['500808', '821690', '022458']) angulos[ref] = r;
    const pl = exc.palanca(r); angulos['831610'] = pl.giro; posturas['831610'] = { x: pl.x, y: pl.y };
    tren(automatico, -mmSierra() / radioSierra); for (const ref of ['213805', '022462']) angulos[ref] = angulos['285690'] ?? 0;
    const pasoR = 360 / z('285690'); g('381610', lee(c.trinquete, resto((angulos['285690'] ?? 0) / RAD, pasoR) / pasoR));

    // Mandos
    g('942805', entre(P.cerrojo, p.boton)); g('943805', entre(P.ajuste, p.boton)); g('880805', entre(P.corrector, p.boton));
    for (const ref of ['023968', '8999984']) { const s = entre(desliza(ref), p.boton), a = direccion(ref); posturas[ref] = { x: s * Math.cos(a), y: s * Math.sin(a) }; }
    const k = p.corona - 1, sale = Math.min(1, k), [yLibre = 0, yCuerda = 0, yAjuste = 0] = P.yugo, mezcla = (l: number, cu: number, aj: number): number => { const x = l + (cu - l) * b; return x + (aj - x) * sale; };
    g('383805', entre(P.tirete, k)); g('855805', entre(P.cambio, k)); g('384805', mezcla(yLibre, yCuerda, yAjuste));
    const brazo = entre(P.hora, k) * RAD, cambia = Math.max(0, k - 1), [aI, aS] = conAlarma(g948()), [hI, hS] = conHora(g957()); angulos['803805'] = brazo;
    angulos[INT] = aI + (hI - aI) * cambia; angulos[S] = aS + (hS - aS) * cambia;
    const gira = (ref: string, a: number, por: Par): Postura => { const [x, y] = centro(d, parte(ref)), u = x - por[0], w = y - por[1]; return { x: Math.cos(a) * u - Math.sin(a) * w - u, y: Math.sin(a) * u + Math.cos(a) * w - w }; };
    posturas[INT] = gira(INT, brazo, pivote);
    const ba = entre(P.bascula, p.cuerda) * RAD, pv = pieza(d, '934805').posicion.valor as number[]; angulos['934805'] = ba; 
    // Al ceder la báscula, su rueda se separa de la estrella rodando sobre el rochete
    const TA = 'INTERMEDIA-TREN-ALARMA', cede = gira(TA, ba, [pv[0] ?? 0, pv[1] ?? 0]), [ix, iy] = centro(d, parte(TA)), [ax, ay] = centro(d, parte('290805')); posturas[TA] = cede;
    angulos[TA] = (angulos[TA] ?? 0) + (Math.atan2(iy + (cede.y ?? 0) - ay, ix + (cede.x ?? 0) - ax) - Math.atan2(iy - ay, ix - ax)) * (1 + z('290805') / z(TA, 'pinon'));
    const rueda = (ref: string, x: number, giro: number): void => { posturas[ref] = { x, bisagra: { direccion: 0, altura: eje(ref), giro } }; };
    rueda('354805', entre(desliza('354805'), k), giroTija()); rueda('282805', mezcla(libre, dando, ajustando), giroTija()); rueda('283805', 0, (angulos['CORONA-ALARMA'] ?? 0) * z('CORONA-ALARMA') / z('283805'));

    const t = marcha + desfase;
    return {
      tiempo: t, alternancias: entero, angulos, posturas, corona, boton, modo, enMarcha: cuerda > 0, cuerda,
      calendario: { fecha: resto(Math.floor(t / DIA) + masFecha + (suelto(t / HORA, libreFecha, TOCA_FECHA) ? 1 : 0), z('801805')) + 1, dia: resto(Math.floor((t - SALTO_DIA * HORA) / DIA) + 1 + masDia + (suelto(t / HORA - SALTO_DIA, libreDia, TOCA_DIA) ? 1 : 0), SEMANA) },
      alarma: { hora: hAlarma, armada: armada(), cuerda: quedan / TOTAL, sonando, golpes: Math.floor(sonados + 1e-6) },
    };
  };
  const rel290 = velocidades(d, '290805'), relacion290 = (ref: string): number => rel290.get(ref) ?? 0;

  const avanzar = (s: number): void => {
    if (!(s >= 0)) throw new Error('El tiempo simulado no retrocede');
    let anda = s;
    if (modo === 'mesa') { anda = Math.min(s, cuerda * reserva); cuerda = anda < s ? 0 : cuerda - anda / reserva; }
    else { cuerda = Math.min(1, Math.max(0, cuerda + s * (cargaPorSegundo() - 1 / reserva))); tRotor += s; }
    const t = marcha + desfase; marcha += anda;
    if (anda > 0) vigila(t, anda, true); if (s > anda) vigila(t + anda, s - anda, false);
  };
  return {
    funciones: new Set<Funcion>(['rodaje', 'minuteria', 'calendario', 'alarma', 'corona', 'automatico']), estado, mandos, avanzar,
    ponerHora(s) { if (sonando) calla(); const c0 = corona; if (c0 === 3) cambiaCorona(2); marcha = s; desfase = 0; libreFecha = libreDia = NaN; if (c0 === 3) cambiaCorona(3); },
    ajustarAlarma(hora, carga) { if (sonando) calla(); const c0 = corona; if (c0 === 2) cambiaCorona(1); hAlarma = resto(hora, 12); if (c0 === 2) cambiaCorona(2); quedan = Math.round(Math.min(1, Math.max(0, carga)) * TOTAL); },
    boton(b) {
      if (b === 'fondo' && boton !== 'fondo') masFecha++;
      const antes = armada(); boton = b; if (antes === armada()) return;
      const callar = sonando; if (callar) calla(); psiAntes = psi; psi += golpe / 2; if (callar) psiAntes = psi;
    },
    corona: cambiaCorona,
    /** Positivo: en sentido horario mirando la corona de frente. Da cuerda, adelanta la alarma o atrasa la hora. */
    girarCorona(x) {
      if (corona === 1) {
        tija -= VUELTA * x; if (armada() || x <= 0) return;
        const nuevas = Math.min(x * z('283805'), (TOTAL - quedan) / golpesPorDiente); dadas += nuevas; quedan = Math.min(TOTAL, quedan + nuevas * golpesPorDiente); return;
      }
      const g281 = VUELTA * x / kT, h1 = (marcha + desfase) / HORA;
      if (corona === 2) hAlarma = resto(hAlarma + g281 / (ajuste.get(S) ?? 1) / (-30 * RAD), 12);
      else {
        desfase -= g281 / kS / kI / (minuteria.get('957805') ?? 1) * HORA / VUELTA; const h2 = (marcha + desfase) / HORA;
        if (h2 < h1) { const [f1, k1] = atras(h1, h2, libreFecha, TOCA_FECHA), [f2, k2] = atras(h1 - SALTO_DIA, h2 - SALTO_DIA, libreDia, TOCA_DIA); masFecha += f1; libreFecha = k1; masDia += f2; libreDia = k2; }
      }
      // Sigue sonando mientras la rueda de horas no se salga de los huecos
      if (sonando && phi(marcha + desfase) >= SUELTA) calla();
    },
    girarRotor(x) { paraRotor(); const a = exc.recorrido(rotor0), b = exc.recorrido(rotor0 + VUELTA * x); sierra += Math.abs(b - a); rotor0 += VUELTA * x; cuerda = Math.min(1, cuerda + Math.abs(b - a) * porMm); },
    ponerCalendario(fecha, dia) { const x = estado().calendario; masFecha += fecha - x.fecha; masDia += dia - x.dia; },
    modo(k) { if (k !== modo) { paraRotor(); modo = k; } },
    ponerCuerda(k) { cuerda = Math.min(1, Math.max(0, k)); },
  };
}
