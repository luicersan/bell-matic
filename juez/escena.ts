import { Box3, type Object3D, Vector3 } from 'three';
import type { Datos, Pieza } from '../src/datos';
import { alturas, pieza } from './calculo';
import type { Estado, Modelo, Simulacion } from './contrato';
import { choque, cuentaDientes, solido, type Solido, volumen } from './solidos';
import { Acta, lista, T, type Contexto, type Resultado } from './tipos';

const par = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

export interface Barrido { malas: string[]; vistos: number; peor: number }

/** Busca penetraciones entre todas las piezas en una serie de estados. Las parejas que no se mueven se miran una vez. */
function barrido(d: Datos, m: Modelo, estados: Iterable<Estado>): Barrido {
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

type Tramo = 'hora' | 'alarma' | 'calendario';
/** Estados de cada barrido. `undefined`: la simulación aún no tiene esa función. */
const RECORRIDOS: Record<Tramo, { instantes: number; nombre: string; falta: string; empieza(s: Simulacion): boolean; avanza(s: Simulacion, i: number, n: number): void }> = {
  // Instantes repartidos por toda la hora, sin coincidir con el paso del escape
  hora: { instantes: T.instantes, nombre: 'Una hora completa', falta: '', empieza: () => true, avanza: (s, i, n) => s.avanzar(3600 / n * (1 + 0.017 * Math.sin(i * 2.399))) },
  alarma: {
    instantes: 300, nombre: 'Disparo de la alarma', falta: 'la simulación no declara «alarma»',
    empieza(s) { if (!s.funciones.has('alarma') || !s.ajustarAlarma || !s.boton) return false; s.ponerHora(3600 * 4 - 400); s.ajustarAlarma(4, 1); s.boton('fuera'); return true; },
    avanza: (s) => s.avanzar(s.estado().alarma?.sonando ? 0.0937 : 5),
  },
  calendario: { instantes: 300, nombre: 'Cambio de fecha y día', falta: 'la simulación no declara «calendario»', empieza(s) { if (!s.funciones.has('calendario')) return false; s.ponerHora(3600 * 22); return true; }, avanza: (s) => s.avanzar(48.7) },
};
const TRAMOS = Object.keys(RECORRIDOS) as Tramo[];
export type Parte = Partial<Record<Tramo, Barrido>>;

/** Los tres barridos, mirando 1 instante de cada `de` a partir de `k`. Con `instantes` se mira solo esa cantidad, repartida por todo el recorrido. */
export function barre({ datos: d, motor, instantes }: Contexto, k = 0, de = 1): Parte {
  const p: Parte = {}, m = motor.crearModelo(d);
  for (const t of TRAMOS) {
    const r = RECORRIDOS[t], s = motor.crearSimulacion(d); if (!r.empieza(s)) continue;
    const salto = instantes ? Math.ceil(r.instantes / instantes) : de;
    p[t] = barrido(d, m, (function* () { for (let i = 0; i < r.instantes; i++) { if (i % salto === k % salto) yield s.estado(); r.avanza(s, i, r.instantes); } })());
  }
  return p;
}

/** `partes`: los barridos ya repartidos entre procesos; entre todas deben cubrir todos los instantes. */
export function choques(c: Contexto, partes = [barre(c)]): Resultado[] {
  const a = new Acta('Choques');
  for (const t of TRAMOS) {
    const { nombre, falta, instantes } = RECORRIDOS[t], p = partes.flatMap((x) => x[t] ?? []);
    if (!p.length) { a.pendiente(nombre, falta); continue; }
    const malas = [...new Map(p.flatMap((x) => x.malas).map((m) => [m.replace(/ a los .*/, ''), m])).values()], vistos = p.reduce((n, x) => n + x.vistos, 0);
    if (!c.instantes && vistos !== instantes) a.mira(nombre, false, `solo se miraron ${vistos} de ${instantes} instantes`);
    else a.mira(nombre, malas.length === 0, malas.length ? lista(malas, 3) : `${vistos} instantes; penetración máxima ${Math.max(...p.map((x) => x.peor)).toFixed(3)} mm`);
  }
  return a.filas;
}

/** Radio máximo alrededor del eje de la unidad según sus formas en datos/. Sin valor si lleva cuerpos de eje horizontal. */
function radioPlanta(d: Datos, p: Pieza, unidad: number, [px, py]: [number, number]): number | undefined {
  let r = 0;
  const [ox = 0, oy = 0] = p.origen?.valor ?? [], lejos = ([x = px, y = py]: number[] = []): number => Math.hypot(x - px, y - py);
  for (const c of p.cuerpos) {
    if (c.unidad !== undefined && c.unidad !== unidad) continue;
    const fuera = lejos(c.centro ?? (c.parte ? p.centros?.[c.parte]?.valor : undefined)), z = c.parte ? p.dientes?.[c.parte]?.valor ?? 0 : 0, m = c.parte ? p.modulos?.[c.parte]?.valor ?? 0 : 0;
    // En el escape y en la estrella de alarma el módulo es diámetro exterior / dientes
    const puntas = p.ref === '251805' && c.parte === 'rueda' || c.parte === 'estrella';
    if (c.tipo === 'contorno') { 
      const [de = Infinity, ancho = 0] = c.muesca ?? [];
      for (const [x = 0, y = 0] of d.contornos[p.ref]?.contorno ?? []) if (!((x - ox) * p.cara > de && Math.abs(y - oy) < ancho / 2)) r = Math.max(r, Math.hypot(x - ox, y - oy));
      continue;
    }
    if (c.tipo === 'eje' || c.tipo === 'lamina') return undefined;
    if (c.tipo === 'placa') { r = Math.max(r, fuera + (c.radio ?? 0), lejos(c.desde) + (c.radio ?? 0)); continue; }
    if (c.tipo === 'brazo') { r = Math.max(r, Math.hypot(c.largo ?? 0, c.ancho ?? 0) / 2); continue; }
    r = Math.max(r, fuera + (c.tipo === 'engrane' ? m * z / 2 + (puntas ? 0 : m * d.calibre.perfilDiente.cabeza.valor) : c.exterior ?? c.radio ?? NaN));
  }
  if (Number.isNaN(r)) throw new Error(`${p.ref}: forma sin radio`);
  return r;
}

/** Volumen macizo de las piezas que se vacían: discos, contornos y pies, sin partes dentadas. Los pies cuentan enteros aunque se salgan del contorno. */
function volumenMacizo(d: Datos, p: Pieza): number {
  const area = (v: number[][]): number => Math.abs(v.reduce((s, [x = 0, y = 0], i) => { const [u = 0, w = 0] = v[(i + 1) % v.length] ?? []; return s + x * w - u * y; }, 0)) / 2;
  let v = 0;
  for (const c of p.cuerpos) {
    const h = (c.z?.[1] ?? 0) - (c.z?.[0] ?? 0), k = d.contornos[p.ref];
    if (c.tipo === 'contorno' && !c.recorte && k) v += h * (area(k.contorno) - k.agujeros.reduce((s, a) => s + area(a), 0));
    if (c.recorte) v += h * Math.PI * (c.recorte[2] ?? 0) ** 2;
    if (c.tipo === 'disco') v += h * Math.PI * ((c.radio ?? 0) ** 2 - (c.interior ?? 0) ** 2);
  }
  return v;
}

/** La escena no puede encoger, mover ni simplificar piezas para pasar las demás pruebas. */
export function fidelidad({ datos: d, motor }: Contexto): Resultado[] {
  const a = new Acta('Fidelidad'), pos: string[] = [], alt: string[] = [], dien: string[] = [], plan: string[] = [], mat: string[] = [], queda: string[] = [];
  const m = motor.crearModelo(d); m.colocar(motor.crearSimulacion(d).estado());
  const v = new Vector3(), w = new Vector3(); let nd = 0, np = 0;
  for (const e of m.piezas) {
    const p = d.piezas.find((q) => q.ref === e.ref); if (!p) continue;
    const c = p.posicion.valor, [x, y] = Array.isArray(c[0]) ? (c[e.ejemplar] as number[] | undefined) ?? [] : (c as number[]);
    e.objeto.getWorldPosition(v);
    if (x === undefined || y === undefined || Math.hypot(v.x - x, v.y - y) > T.distanciaEjes) pos.push(`${e.ref}: (${v.x.toFixed(2)}, ${v.y.toFixed(2)}) en vez de (${x}, ${y})`);
    const s = solido(e.ref, e.objeto, 5), [z0, z1] = alturas(p)[e.ejemplar] ?? [NaN, NaN], caja = new Box3().setFromObject(e.objeto as Object3D);
    if (!(Math.abs(-caja.max.z - z0) <= T.limite && Math.abs(-caja.min.z - z1) <= T.limite)) alt.push(`${e.ref}: ${(-caja.max.z).toFixed(2)} a ${(-caja.min.z).toFixed(2)}, datos ${z0} a ${z1}`);
    if (p.vaciado) {
      const k = volumen(s) / volumenMacizo(d, p); queda.push(`${e.ref} ${(k * 100).toFixed(0)} %`);
      if (!(k >= T.material)) mat.push(`${e.ref} ${p.nombre}: conserva el ${(k * 100).toFixed(0)} %`);
    }
    const debe = radioPlanta(d, p, e.ejemplar, [x ?? NaN, y ?? NaN]);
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
  a.mira('Material de la platina y los puentes', mat.length === 0 && queda.length > 0, mat.length ? lista(mat) : lista(queda, 9));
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
