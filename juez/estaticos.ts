import type { Object3D } from 'three';
import exterior from '../datos/exterior.json';
import type { Dato, Extremo } from '../src/datos';
import { alturas, centro, dientes, modulo, pieza, relacion } from './calculo';
import { Acta, lista, T, type Contexto, type Resultado } from './tipos';

const casi = (a: number, b: number, t: number): boolean => Math.abs(a - b) <= t;

export function relaciones({ datos: d, motor }: Contexto): Resultado[] {
  const a = new Acta('Relaciones');
  const ver = (nombre: string, calculo: () => number, esperado: number): void =>
    a.prueba(nombre, () => { const v = calculo(); a.mira(nombre, casi(v, esperado, T.relacion * Math.max(1, Math.abs(esperado))), `${+v.toFixed(6)} (debe ser ${esperado})`); });
  ver('Minutos : horas', () => relacion(d, '271805', '225805'), 12);
  ver('Segundos : minutos', () => relacion(d, '224805', '241805'), 60);
  ver('Alternancias por hora', () => Math.abs(relacion(d, '224805', '251805')) * dientes(d, { ref: '251805', parte: 'rueda' }) * 2, d.calibre.alternanciasPorHora.valor);
  ver('Rueda de día y fecha, vueltas en 24 h', () => Math.abs(relacion(d, '271805', '867805')) * 2, 1);
  ver('Anillo de alarma : rueda de desbloqueo', () => Math.abs(relacion(d, '948805', '8608991')), 1);
  a.prueba('La simulación gira como dicen los dientes', () => {
    const s = motor.crearSimulacion(d), e0 = s.estado().angulos; s.avanzar(3600); const e1 = s.estado();
    const malas: string[] = []; let vistas = 0;
    for (const [ref, x] of Object.entries(e1.angulos)) {
      const p = d.piezas.find((q) => q.ref === ref);
      if (!p?.dientes || ref === '224805') continue;
      let r: number; try { r = relacion(d, '224805', ref); } catch { continue; }
      vistas++;
      const v = (x - (e0[ref] ?? 0)) / (-2 * Math.PI);
      if (!casi(v, r, 1e-6 * Math.max(1, Math.abs(r)))) malas.push(`${ref}: ${v.toFixed(4)} en vez de ${r.toFixed(4)}`);
    }
    const alt = e1.alternancias === d.calibre.alternanciasPorHora.valor;
    a.mira('La simulación gira como dicen los dientes', malas.length === 0 && vistas >= 4 && alt, malas.length ? lista(malas) : `${vistas} ruedas en una hora; ${e1.alternancias} alternancias`);
  });
  return a.filas;
}

export function engranes({ datos: d }: Contexto): Resultado[] {
  const a = new Acta('Engranes'), mod: string[] = [], dist: string[] = [], diam: string[] = [];
  let n = 0, nd = 0;
  const id = (e: Extremo): string => `${e.ref}/${e.parte}`;
  for (const g of d.engranes) {
    if (g.tipo !== 'exterior' && g.tipo !== 'interior') continue;
    n++;
    const ma = modulo(d, g.a), mb = modulo(d, g.b), za = dientes(d, g.a), zb = dientes(d, g.b);
    if (Math.abs(ma - mb) / ma > T.modulo) mod.push(`${id(g.a)} ${ma} – ${id(g.b)} ${mb}`);
    const [ax, ay] = centro(d, g.a), [bx, by] = centro(d, g.b);
    const real = Math.hypot(ax - bx, ay - by), debe = g.tipo === 'interior' ? Math.abs(mb * zb - ma * za) / 2 : (ma * za + mb * zb) / 2;
    if (!casi(real, debe, T.distanciaEjes)) dist.push(`${id(g.a)} – ${id(g.b)}: ${real.toFixed(3)} mm, debe ser ${debe.toFixed(3)}`);
  }
  for (const p of d.piezas) {
    const z = p.dientes?.rueda?.valor, m = p.modulos?.rueda?.valor, w = p.medidas.ancho;
    if (!z || !m || !w || w.certeza !== 'medido' || p.ref === '251805' || p.centros) continue;
    nd++;
    const e = m * (z + 2);
    if (Math.abs(e - w.valor) > Math.max(T.diametroMinimo, w.valor * T.diametroExterior)) diam.push(`${p.ref}: ${e.toFixed(2)} mm, medido ${w.valor}`);
  }
  const huerfanas = d.piezas.flatMap((p) => (p.engranaCon ?? []).filter((r) => !d.engranes.some((g) => (g.a.ref === p.ref && g.b.ref === r) || (g.b.ref === p.ref && g.a.ref === r))).map((r) => `${p.ref}→${r}`));
  a.mira('Mismo módulo en cada pareja', mod.length === 0, mod.length ? lista(mod) : `${n} parejas`);
  a.mira('Distancia entre ejes = radios primitivos', dist.length === 0, dist.length ? lista(dist) : `${n} parejas`);
  a.mira('Diámetro calculado = diámetro medido', diam.length === 0, diam.length ? lista(diam) : `${nd} ruedas`);
  a.mira('«Engrana con» coincide con engranes.json', huerfanas.length === 0, huerfanas.length ? lista(huerfanas) : 'sin discrepancias');
  return a.filas;
}

export function certeza({ datos: d }: Contexto): Resultado[] {
  const a = new Acta('Certeza'), NIVELES = ['documentado', 'medido', 'deducido', 'estimado'];
  const malos: string[] = [], sueltos: string[] = [], cuenta: Record<string, number> = {};
  const mira = (o: unknown, ruta: string): void => {
    if (Array.isArray(o)) { o.forEach((v, i) => mira(v, `${ruta}[${i}]`)); return; }
    if (typeof o !== 'object' || o === null) return;
    if ('valor' in o || 'certeza' in o) {
      const x = o as Partial<Dato<unknown>>;
      const f = (x.fuente ?? '').split('+').filter(Boolean);
      if (x.valor === undefined || x.valor === null) malos.push(`${ruta}: sin valor`);
      if (!x.certeza || !NIVELES.includes(x.certeza)) malos.push(`${ruta}: certeza «${x.certeza ?? ''}»`);
      else cuenta[x.certeza] = (cuenta[x.certeza] ?? 0) + 1;
      if (f.length === 0) malos.push(`${ruta}: sin fuente`);
      for (const k of f) if (!d.fuentes[k]) malos.push(`${ruta}: fuente «${k}» desconocida`);
      if (x.certeza !== 'estimado' && f.includes('criterio')) malos.push(`${ruta}: «${x.certeza}» sin más apoyo que el criterio`);
      return;
    }
    for (const [k, v] of Object.entries(o)) mira(v, `${ruta}.${k}`);
  };
  mira(d.calibre, 'calibre');
  // Lo de alrededor del calibre lleva las mismas reglas; su foto está en su propia lista de fuentes
  const { fuentes: propias, ...resto } = exterior, suelto = (o: unknown, ruta: string): void => {
    if (typeof o === 'number') { sueltos.push(ruta); return; } if (typeof o !== 'object' || o === null) return;
    if ('valor' in o) { const x = o as Dato<unknown>; if (!NIVELES.includes(x.certeza) || !x.fuente || x.fuente.split('+').some((k) => !(k in propias) && !d.fuentes[k])) malos.push(`${ruta}: certeza o fuente`); else cuenta[x.certeza] = (cuenta[x.certeza] ?? 0) + 1; if (x.certeza !== 'estimado' && x.fuente === 'criterio') malos.push(`${ruta}: sin más apoyo que el criterio`); return; }
    for (const [k, v] of Object.entries(o)) suelto(v, `${ruta}.${k}`);
  };
  suelto(resto, 'exterior');
  // En una pieza, todo número debe ir dentro de un dato con certeza, salvo los cuerpos (cubiertos por formaCuerpos) y estos campos
  const LIBRES = new Set(['ref', 'nombre', 'capa', 'cantidad', 'cara', 'cuerpos', 'engranaCon', 'sujeta', 'sinReferencia', 'propiaDel17', 'encastrado', 'haciaPuentes']);
  for (const p of d.piezas) {
    for (const [k, v] of Object.entries(p)) {
      if (LIBRES.has(k)) continue;
      if (typeof v === 'number' || typeof v === 'string') sueltos.push(`${p.ref}.${k}`);
      mira(v, `${p.ref}.${k}`);
    }
    for (const k of ['nombreOriginal', 'funcion', 'posicion', 'giro', 'altura', 'formaCuerpos', 'metal'] as const) if (!p[k]) malos.push(`${p.ref}: falta ${k}`);
    if (!p.cuerpos.length) malos.push(`${p.ref}: sin forma`);
    alturas(p).forEach(([a, b], i) => { for (const c of p.cuerpos) if ((c.unidad ?? i) === i && c.z && ((c.z[0] ?? 0) < a - 1e-9 || (c.z[1] ?? 0) > b + 1e-9)) malos.push(`${p.ref}: un cuerpo se sale de su altura`); });
  }
  for (const [r, c] of Object.entries(d.contornos)) if (!NIVELES.includes(c.certeza) || !d.fuentes[c.fuente]) malos.push(`contorno ${r}`);
  a.mira('Todo dato tiene nivel y fuente', malos.length === 0, malos.length ? lista(malos) : Object.entries(cuenta).map(([k, v]) => `${v} ${k}s`).join(', '));
  a.mira('Ningún valor suelto', sueltos.length === 0, sueltos.length ? lista(sueltos) : 'todos con certeza');
  // Sin una posición por unidad, la escena completa sería imposible
  const cortas: string[] = []; let unidades = 0;
  for (const p of d.piezas) {
    const v = p.posicion.valor, n = v.length === 0 ? 0 : Array.isArray(v[0]) ? v.length : p.cantidad;
    unidades += p.cantidad;
    if (n !== p.cantidad) cortas.push(`${p.ref}: ${n} posiciones para ${p.cantidad}`);
    if (p.cantidad > 1 && p.unidades?.valor !== p.cantidad) cortas.push(`${p.ref}: cantidad sin fuente`);
  }
  a.mira('Cada unidad tiene posición, y cada cantidad, fuente', cortas.length === 0, cortas.length ? lista(cortas) : `${unidades} unidades`);
  // Un número de dientes solo es «medido» con dos fotos de movimientos reales, o con una y un cálculo. El catálogo no cuenta
  const flojos: string[] = []; let contados = 0;
  for (const p of d.piezas) for (const [parte, z] of Object.entries(p.dientes ?? {})) {
    if (z.certeza !== 'medido') continue;
    contados++;
    const f = z.fuente.split('+'), fotos = f.filter((k) => /^(jpm|blue|b7021)/.test(k)).length, calculos = f.filter((k) => d.fuentes[k]?.startsWith('Cálculo')).length;
    if (fotos === 0 || fotos + calculos < 2) flojos.push(`${p.ref}/${parte}: ${z.fuente}`);
  }
  a.mira('Dientes medidos: dos fotos reales, o foto y cálculo', flojos.length === 0, flojos.length ? lista(flojos) : `${contados} conteos`);
  const rub = d.piezas.reduce((s, p) => s + (p.rubies?.valor ?? 0), 0);
  a.mira('Suma de rubíes', rub === d.calibre.rubies.valor, `${rub} de ${d.calibre.rubies.valor}`);
  return a.filas;
}

/** Los límites declarados en datos/: 31,2 × 7,15 mm sin esfera, agujas, anillo visible, tija, botón ni retenes. */
export function limitesDatos({ datos: d }: Contexto): Resultado[] {
  const a = new Acta('Límites'), mal: string[] = [], alto = d.calibre.altura.valor;
  for (const p of d.piezas) {
    const z0 = Math.min(...alturas(p).map((h) => h[0])), z1 = Math.max(...alturas(p).map((h) => h[1]));
    if (z1 > alto + T.limite || z0 < -(p.sobresale?.valor ?? 0) - T.limite) mal.push(`${p.ref} (${p.nombre}): z ${z0} a ${z1}`);
  }
  a.mira(`Alturas de datos/ en 0–${alto} mm`, mal.length === 0, mal.length ? lista(mal) : `${d.piezas.length} referencias`);
  return a.filas;
}

export function completitud({ datos: d, motor, visor }: Contexto): Resultado[] {
  const a = new Acta('Completitud');
  const retocados = (Object.keys(d) as (keyof typeof d)[]).filter((k) => JSON.stringify(d[k]) !== JSON.stringify(visor[k]));
  a.mira('El visor recibe datos/ sin retocar', retocados.length === 0, retocados.length ? lista(retocados) : 'idénticos');
  const m = motor.crearModelo(d), escena = new Map<string, number>();
  for (const p of m.piezas) escena.set(p.ref, (escena.get(p.ref) ?? 0) + 1);
  const sobran = [...escena.keys()].filter((r) => !d.piezas.some((p) => p.ref === r));
  const vacias = m.piezas.filter((p) => { let n = 0; p.objeto.traverse((o) => { if ('geometry' in o) n++; }); return n === 0; }).map((p) => p.ref);
  const faltan = d.piezas.filter((p) => (escena.get(p.ref) ?? 0) < p.cantidad);
  a.mira('Nada en la escena fuera de datos/', sobran.length === 0, sobran.length ? lista(sobran) : `${escena.size} referencias`);
  a.mira('Toda pieza de la escena tiene geometría', vacias.length === 0, vacias.length ? lista(vacias) : 'sí');
  const seVe = (o: Object3D): boolean => { let n = 0; o.traverseVisible((q) => { const mat = (q as { material?: { visible: boolean; opacity: number } }).material; if ('geometry' in q && mat?.visible && mat.opacity === 1) n++; }); for (let q: Object3D | null = o; q; q = q.parent) if (!q.visible || q.scale.x * q.scale.y * q.scale.z === 0) return false; return n > 0; };
  const ocultas = m.piezas.filter((p) => !seVe(p.objeto)).map((p) => p.ref);
  a.mira('Toda pieza de la escena se ve', ocultas.length === 0, ocultas.length ? lista(ocultas) : `${m.piezas.length} unidades`);
  const rodaje = ['205805', '224805', '231660', '241805', '251805'].filter((r) => !escena.has(r));
  a.mira('Tren de rodaje completo', rodaje.length === 0, rodaje.length ? `faltan ${lista(rodaje.map((r) => `${r} ${pieza(d, r).nombre}`))}` : '5 ruedas');
  if (faltan.length) a.pendiente('Toda pieza de datos/ está en la escena', `faltan ${faltan.length} de ${d.piezas.length} referencias`);
  else a.mira('Toda pieza de datos/ está en la escena', true, `${d.piezas.length} referencias`);
  return a.filas;
}
