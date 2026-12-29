import { Box3, type Object3D, Vector3 } from 'three';
import type { Datos, Pieza } from '../src/datos';
import { pieza } from './calculo';
import type { Estado, Modelo, Simulacion } from './contrato';
import { choque, cuentaDientes, solido, type Solido } from './solidos';
import { Acta, lista, T, type Contexto, type Resultado } from './tipos';

const par = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Busca penetraciones entre todas las piezas en una serie de estados. Las parejas que no se mueven se miran una vez. */
function barrido(d: Datos, m: Modelo, estados: Iterable<Estado>): { malas: string[]; vistos: number; peor: number } {
  const dentados = new Set(d.engranes.map((g) => par(g.a.ref, g.b.ref))), previstos = new Set(d.contactos.map((c) => par(c.a, c.b)));
  const ss: Solido[] = m.piezas.map((p) => solido(p.ref, p.objeto, T.muestra));
  const malas = new Map<string, string>(), ultima = new Map<string, string>(); let vistos = 0, peor = 0;
  for (const e of estados) {
    m.colocar(e); vistos++;
    const pose = ss.map((s) => s.objeto.matrixWorld.elements.map((x) => x.toFixed(5)).join());
    for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++) {
      const a = ss[i], b = ss[j]; if (!a || !b || a.ref === b.ref) continue;
      const k = par(a.ref, b.ref), quien = `${i}|${j}`, clave = `${pose[i]}#${pose[j]}`;
      if (malas.has(k) || ultima.get(quien) === clave) continue;
      ultima.set(quien, clave);
      const t = dentados.has(k) ? T.engrane : previstos.has(k) ? T.contacto : T.choque, p = choque(a, b, t);
      peor = Math.max(peor, p);
      if (p > t) malas.set(k, `${a.ref} ${pieza(d, a.ref).nombre} × ${b.ref} ${pieza(d, b.ref).nombre} (>${t} mm a los ${e.tiempo.toFixed(1)} s)`);
    }
  }
  return { malas: [...malas.values()], vistos, peor };
}

function* hora(s: Simulacion, n: number): Generator<Estado> {
  // Instantes repartidos por toda la hora, sin coincidir con el paso del escape
  const paso = 3600 / n;
  for (let i = 0; i < n; i++) { yield s.estado(); s.avanzar(paso * (1 + 0.017 * Math.sin(i * 2.399))); }
}

export function choques({ datos: d, motor }: Contexto): Resultado[] {
  const a = new Acta('Choques');
  a.prueba('Una hora completa', () => {
    const r = barrido(d, motor.crearModelo(d), hora(motor.crearSimulacion(d), T.instantes));
    a.mira('Una hora completa', r.malas.length === 0, r.malas.length ? lista(r.malas, 3) : `${r.vistos} instantes; penetración máxima ${r.peor.toFixed(3)} mm`);
  });
  const s = motor.crearSimulacion(d);
  if (s.funciones.has('alarma') && s.ajustarAlarma && s.boton) a.prueba('Disparo de la alarma', () => {
    s.ponerHora(3600 * 4 - 400); s.ajustarAlarma?.(4, 1); s.boton?.('fuera');
    const r = barrido(d, motor.crearModelo(d), (function* () { for (let i = 0; i < 300; i++) { yield s.estado(); s.avanzar(s.estado().alarma?.sonando ? 0.0937 : 5); } })());
    a.mira('Disparo de la alarma', r.malas.length === 0, r.malas.length ? lista(r.malas, 3) : `${r.vistos} instantes`);
  }); else a.pendiente('Disparo de la alarma', 'la simulación no declara «alarma»');
  const c = motor.crearSimulacion(d);
  if (c.funciones.has('calendario')) a.prueba('Cambio de fecha y día', () => {
    c.ponerHora(3600 * 22);
    const r = barrido(d, motor.crearModelo(d), (function* () { for (let i = 0; i < 300; i++) { yield c.estado(); c.avanzar(48.7); } })());
    a.mira('Cambio de fecha y día', r.malas.length === 0, r.malas.length ? lista(r.malas, 3) : `${r.vistos} instantes`);
  }); else a.pendiente('Cambio de fecha y día', 'la simulación no declara «calendario»');
  return a.filas;
}

/** Radio máximo alrededor del eje de la pieza según sus formas en datos/. Sin valor si alguna forma no lo define. */
function radioPlanta(d: Datos, p: Pieza): number | undefined {
  if (p.centros || !p.cuerpos.length) return undefined;
  let r = 0;
  for (const c of p.cuerpos) {
    if (c.tipo === 'disco' && c.radio) r = Math.max(r, c.radio);
    else if (c.tipo === 'contorno') for (const [x = 0, y = 0] of d.contornos[p.ref]?.contorno ?? []) r = Math.max(r, Math.hypot(x, y));
    else if (c.tipo === 'engrane' && c.parte) {
      const z = p.dientes?.[c.parte]?.valor ?? 0, m = p.modulos?.[c.parte]?.valor ?? 0;
      // En el escape y en la estrella de alarma el módulo es diámetro exterior / dientes
      const puntas = p.ref === '251805' && c.parte === 'rueda' || c.parte === 'estrella';
      r = Math.max(r, m * z / 2 + (puntas ? 0 : m * d.calibre.perfilDiente.cabeza.valor));
    } else return undefined;
  }
  return r || undefined;
}

/** La escena no puede encoger, mover ni simplificar piezas para pasar las demás pruebas. */
export function fidelidad({ datos: d, motor }: Contexto): Resultado[] {
  const a = new Acta('Fidelidad'), pos: string[] = [], alt: string[] = [], dien: string[] = [], plan: string[] = [];
  const m = motor.crearModelo(d); m.colocar(motor.crearSimulacion(d).estado());
  const v = new Vector3(), w = new Vector3(); let nd = 0, np = 0;
  for (const e of m.piezas) {
    const p = d.piezas.find((q) => q.ref === e.ref); if (!p) continue;
    const c = p.posicion.valor, [x, y] = Array.isArray(c[0]) ? (c[e.ejemplar] as number[] | undefined) ?? [] : (c as number[]);
    e.objeto.getWorldPosition(v);
    if (x === undefined || y === undefined || Math.hypot(v.x - x, v.y - y) > T.distanciaEjes) pos.push(`${e.ref}: (${v.x.toFixed(2)}, ${v.y.toFixed(2)}) en vez de (${x}, ${y})`);
    const s = solido(e.ref, e.objeto, 5), [z0 = 0, z1 = 0] = p.altura.valor, caja = new Box3().setFromObject(e.objeto as Object3D);
    if (p.capa !== 'tornillos' && p.capa !== 'tubos' && p.capa !== 'rubíes') {
      if (Math.abs(-caja.max.z - z0) > T.limite || Math.abs(-caja.min.z - z1) > T.limite) alt.push(`${e.ref}: ${(-caja.max.z).toFixed(2)} a ${(-caja.min.z).toFixed(2)}, datos ${z0} a ${z1}`);
    }
    const debe = radioPlanta(d, p);
    if (debe !== undefined) {
      let r = 0; np++;
      for (let i = 0; i < s.puntos.length; i += 3) { w.set(s.puntos[i] ?? 0, s.puntos[i + 1] ?? 0, s.puntos[i + 2] ?? 0).applyMatrix4(e.objeto.matrixWorld); r = Math.max(r, Math.hypot(w.x - v.x, w.y - v.y)); }
      if (Math.abs(r - debe) > T.planta) plan.push(`${e.ref}: radio ${r.toFixed(2)}, debe ser ${debe.toFixed(2)}`);
    }
    if (!p.centros) for (const q of p.cuerpos) {
      if (q.tipo !== 'engrane' || !q.parte || !q.z) continue;
      const n = p.dientes?.[q.parte]?.valor ?? 0, k = cuentaDientes(s, q.z[0] ?? 0, q.z[1] ?? 0); nd++;
      if (n !== k) dien.push(`${e.ref}/${q.parte}: ${k} dientes en la escena, ${n} en datos`);
    }
  }
  a.mira('Posición de cada pieza', pos.length === 0, pos.length ? lista(pos) : `${m.piezas.length} piezas`);
  a.mira('Altura de cada pieza', alt.length === 0, alt.length ? lista(alt) : `${m.piezas.length} piezas`);
  a.mira('Tamaño en planta de cada pieza', plan.length === 0, plan.length ? lista(plan) : `${np} piezas`);
  a.mira('Dientes contados en la geometría', dien.length === 0, dien.length ? lista(dien) : `${nd} ruedas y piñones`);
  return a.filas;
}

export function limitesEscena({ datos: d, motor }: Contexto): Resultado[] {
  const a = new Acta('Límites'), mal: string[] = [], R = d.calibre.diametro.valor / 2, H = d.calibre.altura.valor;
  const m = motor.crearModelo(d); m.colocar(motor.crearSimulacion(d).estado());
  let r = 0, alto = 0;
  for (const e of m.piezas) {
    const p = pieza(d, e.ref), s = solido(e.ref, e.objeto, 5), q = new Vector3(); let rp = 0, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < s.puntos.length; i += 3) { q.set(s.puntos[i] ?? 0, s.puntos[i + 1] ?? 0, s.puntos[i + 2] ?? 0).applyMatrix4(e.objeto.matrixWorld); rp = Math.max(rp, Math.hypot(q.x, q.y)); z0 = Math.min(z0, -q.z); z1 = Math.max(z1, -q.z); }
    if (!p.sobresaleRadial) r = Math.max(r, rp); alto = Math.max(alto, z1);
    if (rp > R + (p.sobresaleRadial?.valor ?? 0) + T.limite || z1 > H + T.limite || z0 < -(p.sobresale?.valor ?? 0) - T.limite) mal.push(`${e.ref}: radio ${rp.toFixed(2)}, z ${z0.toFixed(2)} a ${z1.toFixed(2)}`);
  }
  a.mira(`La escena cabe en ${2 * R} × ${H} mm`, mal.length === 0, mal.length ? lista(mal) : `radio ${r.toFixed(2)}, altura ${alto.toFixed(2)}`);
  return a.filas;
}
