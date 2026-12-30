import { ACESFilmicToneMapping, AmbientLight, Color, DirectionalLight, OrthographicCamera, PerspectiveCamera, Raycaster, Scene, Spherical, Vector2, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import exteriorDatos from '../datos/exterior.json';
import type { Ventana } from '../juez/contrato';
import { Aspecto, type Criterio, objetoDe } from './aspecto';
import { type Lado, Vuelo } from './camara';
import { datos, pieza } from './datos';
import { crearExterior } from './exterior';
import { pintaFicha, sello } from './ficha';
import { estudio } from './luz';
import { CERTEZAS } from './materiales';
import { siembraCurvas } from './mecanismos';
import { crearModelo, siembraObra } from './modelo';
import { desempaqueta } from './paquete';
import { type Recorrido, RECORRIDOS } from './recorridos';
import { type Boton, crearSimulacion, type Mandos, type Modo, type Reloj } from './simulacion';
import { Sonido } from './sonido';

declare global { interface Window { bellmatic: Ventana } }

const el = <T extends HTMLElement>(id: string): T => { const e = document.getElementById(id); if (!e) throw new Error(`Falta #${id}`); return e as T; };
const nodo = <K extends keyof HTMLElementTagNameMap>(t: K, texto = ''): HTMLElementTagNameMap[K] => { const n = document.createElement(t); if (texto) n.textContent = texto; return n; };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Si la última vez se dejó en silencio. En una ventana privada puede no haber dónde guardarlo: entonces no se recuerda. */
function recuerda(v?: string): string | null { try { if (v) localStorage.setItem('sonido', v); return localStorage.getItem('sonido'); } catch { return null; } }
/** El rótulo de la cabecera es el de la esfera, con sus mismas medidas. */
function pintaRotulo(): void {
  const t = exteriorDatos.textos.find((k) => k.texto === 'BELL-MATIC'), ps = (t?.contornos.valor ?? []) as number[][][], xs = ps.flat().map((p) => p[0] ?? 0), ys = ps.flat().map((p) => -(p[1] ?? 0)), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const svg = document.getElementById('rotulo'), d = document.createElementNS('http://www.w3.org/2000/svg', 'path'); d.setAttribute('d', ps.map((p) => `M${p.map(([u = 0, v = 0]) => `${u} ${-v}`).join('L')}Z`).join('')); svg?.setAttribute('viewBox', `${x0} ${y0} ${Math.max(...xs) - x0} ${Math.max(...ys) - y0}`); svg?.append(d);
}

/** Descarga la geometría calculada al compilar. */
async function descarga(): Promise<void> {
  const r = await fetch(`${import.meta.env.BASE_URL}modelo.bin`); if (!r.ok || !r.body) throw new Error(`No se pudo descargar el modelo (${r.status})`);
  const total = Number(r.headers.get('Content-Length')) || 0; let van = 0; const barra = el<HTMLProgressElement>('avance');
  const cuenta = new TransformStream<Uint8Array, Uint8Array>({ transform(t, c) { van += t.length; if (total) barra.value = Math.min(1, van / total); c.enqueue(t); } });
  const { obra, curvas } = desempaqueta(await new Response(r.body.pipeThrough(cuenta).pipeThrough(new DecompressionStream('gzip') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
  siembraObra(datos, obra); siembraCurvas(datos, curvas);
}

function arranca(): void {
  const lienzo = el<HTMLCanvasElement>('lienzo'), pinta = new WebGLRenderer({ canvas: lienzo, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  const estrecho = matchMedia('(max-width: 760px) and (max-aspect-ratio: 5/4)'), bajo = matchMedia('(max-height: 480px)');
  pinta.setPixelRatio(Math.min(devicePixelRatio, 2)); pinta.toneMapping = ACESFilmicToneMapping; pinta.toneMappingExposure = 0.95;
  const escena = new Scene(); escena.background = new Color(getComputedStyle(document.body).backgroundColor);
  escena.environment = estudio(pinta); escena.environmentIntensity = 0.85;
  escena.add(new AmbientLight(0xffffff, 0.12));
  for (const [x, y, z, i] of [[-18, 24, -26, 0.55], [-18, 24, 26, 0.55]] as const) { const l = new DirectionalLight(0xfff3e0, i); l.position.set(x, y, z); escena.add(l); }

  let sim = crearSimulacion(datos, 10 * 3600 + 8 * 60);
  const modelo = crearModelo(datos), exterior = crearExterior(datos, modelo), aspecto = new Aspecto(datos, modelo, exterior), sonido = new Sonido(datos);
  escena.add(modelo.raiz); sim.ponerCalendario(1, 3); aspecto.exteriorVisible(); exterior.segundero.visible = false; // como en la foto: miércoles 1

  const camara = new PerspectiveCamera(28, 1, 0.5, 400), orbita = new OrbitControls(camara, lienzo), vuelo = new Vuelo(camara, orbita);
  orbita.enableDamping = true; orbita.minDistance = 6; orbita.maxDistance = 260; orbita.zoomToCursor = true;
  let foto: OrthographicCamera | undefined, lado: Lado = 'puentes', panel: string | undefined;

  /** Al abrir o cerrar un panel, la vista se aleja o se acerca para que siga cabiendo lo que se veía. */
  let encuadrado = 1, acerca = 1; const libre = (): number => { const g = hueco(); return Math.min(g.y, innerWidth / innerHeight * g.x); };
  const mira = (...a: Parameters<Vuelo['mira']>): void => { encuadrado = libre(); acerca = 1; vuelo.mira(...a); };
  /** La escena se centra en la parte de la pantalla que dejan libre los paneles. */
  const talla = (): void => {
    const w = innerWidth, h = innerHeight; pinta.setSize(w, h, false); camara.aspect = w / h; const g = hueco();
    camara.setViewOffset(w, h, g.dx, g.dy, w, h); camara.updateProjectionMatrix(); acerca = libre() / encuadrado;
  };
  const hueco = (): { x: number; y: number; dx: number; dy: number } => {
    const w = innerWidth, h = innerHeight, guiado = document.body.classList.contains('guiado'), alto = (id: string): number => { const e = el(id); return e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed' ? 0 : e.offsetHeight; };
    if (estrecho.matches) { const abajo = Math.max(guiado ? alto('guia') : alto('mesa'), guiado ? 0 : alto('ficha')), arriba = el('cabecera').offsetHeight; return { x: 1, y: (h - abajo - arriba) / h, dx: 0, dy: (abajo - arriba) / 2 }; }
    const izq = el(guiado ? 'guia' : 'mesa').offsetWidth, der = guiado || el('ficha').hidden ? (bajo.matches ? 90 : 0) : el('ficha').offsetWidth; return { x: (w - izq - der) / w, y: (h - 40) / h, dx: (der - izq) / 2, dy: 0 };
  };
  const encuadra = (deprisa = false): void => { const k = aspecto.despiece; mira(k > 0.3 ? 'perfil' : lado, k > 0.3 ? [0, 0, 5 * k] : undefined, (exterior.caja.visible ? 46 : 36) + 40 * k, hueco(), deprisa); };
  addEventListener('resize', talla);

  // ---- paneles
  const pestanas = [...document.querySelectorAll<HTMLButtonElement>('#mesa .indice')];
  const abre = (cual: string | undefined): void => {
    panel = cual; for (const b of pestanas) { const si = b.dataset.panel === cual; b.setAttribute('aria-expanded', String(si)); el(`panel-${b.dataset.panel}`).hidden = !si; }
    document.body.classList.toggle('abierto', !!cual); if (cual && (estrecho.matches || bajo.matches)) cierraFicha(); talla();
  };
  for (const b of pestanas) b.addEventListener('click', () => { abre(panel === b.dataset.panel ? undefined : b.dataset.panel); });
  const radios = (grupo: string, f: (v: string) => void): void => { el(grupo).addEventListener('change', (e) => { f((e.target as HTMLInputElement).value); }); };
  const marca = (nombre: string, v: string): void => { const i = document.querySelector<HTMLInputElement>(`input[name="${nombre}"][value="${v}"]`); if (i) i.checked = true; };
  /** Repite una acción mientras el botón está pulsado, con el ratón, el dedo o el teclado. */
  const pulsados = new Map<HTMLElement, (dt: number) => void>();
  const mantiene = (id: string, f: (dt: number) => void): void => {
    const b = el(id), si = (): void => { if (!(b as HTMLButtonElement).disabled) pulsados.set(b, f); }, no = (): void => { pulsados.delete(b); };
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); si(); }); for (const t of ['pointerup', 'pointercancel', 'blur', 'keyup']) b.addEventListener(t, no);
    b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) si(); }); b.addEventListener('contextmenu', (e) => { e.preventDefault(); });
  };

  // ---- marcha
  let marcha = true, velocidad = 1, frenada = 0, golpes = 0, alternancias = 0;
  const ponMarcha = (si: boolean): void => { marcha = si; for (const b of ['marcha', 'guia-pausa']) el(b).textContent = si ? 'Pausa' : 'Marcha'; }, ponVelocidad = (v: number): void => { velocidad = v; marca('velocidad', String(v)); };
  for (const b of ['marcha', 'guia-pausa']) el(b).addEventListener('click', () => { ponMarcha(!marcha); });
  radios('velocidad', (v) => { velocidad = Number(v); frenada = 0; });
  /** A más velocidad que la real, la alarma pasaría en un parpadeo: el reloj frena mientras suena y luego recupera su ritmo. */
  const pasoDe = (dt: number): number => {
    const e = sim.estado(), a = e.alarma; if (frenada && !a.sonando) { velocidad = frenada; frenada = 0; }
    if (velocidad <= 1 || !a.armada || a.cuerda <= 0) return dt * velocidad;
    const falta = ((a.hora * 3600 - e.tiempo) % 43200 + 43200) % 43200; if (!a.sonando && falta > dt * velocidad) return dt * velocidad;
    frenada = velocidad; velocidad = 1; return a.sonando ? dt : falta + 0.01;
  };
  const horaEntrada = el<HTMLInputElement>('pon-hora');
  horaEntrada.addEventListener('change', () => { const [h, m] = horaEntrada.value.split(':').map(Number); if (h !== undefined && m !== undefined && !Number.isNaN(h + m)) sim.ponerHora(Math.floor(sim.estado().tiempo / 86400) * 86400 + h * 3600 + m * 60); });
  const ponModo = (m: Modo): void => { sim.modo(m); marca('modo', m); (el('rotor') as HTMLButtonElement).disabled = m === 'muñeca'; };
  radios('modo', (m) => { ponModo(m as Modo); }); mantiene('rotor', (dt) => { sim.girarRotor(dt * 1.1); });

  // ---- mandos: la simulación cambia al momento y la vista llega poco a poco
  const vista: Mandos = { corona: 1, boton: 0, cuerda: 0 }; let vuelve = 0;
  const BOTON: Record<Boton, string> = { fuera: 'Alarma armada: sonará a su hora si tiene cuerda.', dentro: 'Martillo bloqueado: no suena, y la corona puede dar cuerda a la alarma.', fondo: 'Adelanta la fecha un día y vuelve solo a «dentro».' };
  const refresca = (): void => {
    const e = sim.estado(); marca('boton', e.boton); marca('corona', String(e.corona)); el('boton-texto').textContent = BOTON[e.boton];
    el('corona-texto').textContent = e.corona === 1 ? (e.boton === 'fuera' ? 'Da cuerda a la alarma, pero solo con el botón de las 2 dentro.' : 'Da cuerda a la alarma.') : e.corona === 2 ? 'Mueve el anillo: elige la hora de la alarma.' : 'Mueve las agujas y, al pasar la medianoche, la fecha.';
    el('gira-menos').textContent = e.corona === 1 ? 'Girar en vacío' : 'Atrasar'; el('gira-mas').textContent = e.corona === 1 ? 'Dar cuerda' : 'Adelantar'; (el('gira-mas') as HTMLButtonElement).disabled = e.corona === 1 && e.boton === 'fuera';
  };
  const pulsa = (b: Boton): void => { sim.boton(b); vuelve = b === 'fondo' ? 0.9 : 0; refresca(); }, saca = (c: 1 | 2 | 3): void => { sim.corona(c); refresca(); };
  radios('boton', (b) => { pulsa(b as Boton); }); el('fondo').addEventListener('click', () => { pulsa('fondo'); }); radios('corona', (c) => { saca(Number(c) as 1 | 2 | 3); });
  // En la 3.ª posición, girar en sentido horario atrasa las agujas
  const RITMO = { 1: 0.9, 2: 0.35, 3: 0.6 } as const, gira = (s: number) => (dt: number): void => { const c = sim.estado().corona; sim.girarCorona((c === 3 ? -s : s) * RITMO[c] * dt); if (c === 1 && s > 0) vista.cuerda = 1; };
  mantiene('gira-mas', gira(1)); mantiene('gira-menos', gira(-1));
  // ---- sonido: el navegador no deja sonar hasta que alguien toca la página, así que arranca con el primer toque
  let quiereOir = recuerda() !== 'no'; const altavoz = el('sonido');
  const pintaSonido = (): void => { const si = quiereOir && sonido.oyendose; altavoz.setAttribute('aria-pressed', String(si)); el('sonido-texto').textContent = si ? 'Con sonido' : quiereOir ? 'Toca para oírlo' : 'En silencio'; altavoz.classList.toggle('espera', quiereOir && !si); };
  const ponSonido = (si: boolean): void => { quiereOir = si; recuerda(si ? 'si' : 'no'); if (si) void sonido.enciende().then(pintaSonido); else sonido.apaga(); pintaSonido(); };
  altavoz.addEventListener('click', () => { ponSonido(!(quiereOir && sonido.oyendose)); }); pintaSonido();
  // Se queda escuchando: el teléfono también lo corta al cambiar de aplicación o al recibir una llamada
  for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, (e) => { if (quiereOir && !sonido.oyendose && !altavoz.contains(e.target as Node)) void sonido.enciende().then(pintaSonido); }, { capture: true, passive: true });
  el('prueba').addEventListener('click', () => { ponSonido(true); ponMarcha(true); ponVelocidad(1); saca(1); pulsa('fuera'); sim.ajustarAlarma(((sim.estado().tiempo + 1.2) / 3600) % 12, 1); });

  // ---- vista
  const ponLado = (l: Lado): void => { lado = l; encuadra(); };
  el('lado').addEventListener('click', (e) => { const l = (e.target as HTMLElement).dataset.lado; if (l) ponLado(l as Lado); });
  let quiere = 0; const deslizador = el<HTMLInputElement>('despiece'); deslizador.addEventListener('input', () => { quiere = Number(deslizador.value); }); deslizador.addEventListener('change', () => { encuadraDespues = 0.5; }); let encuadraDespues = 0, abierto = 0;
  radios('color', (c) => { aspecto.colorea(c as Criterio); el('leyenda').hidden = c === 'metal'; });
  for (const [k, { texto }] of Object.entries(CERTEZAS)) { const li = nodo('li'); li.append(sello(k as keyof typeof CERTEZAS), nodo('span', texto)); el('leyenda').append(li); }
  const casilla = (id: string, f: (si: boolean) => void): HTMLInputElement => { const c = el<HTMLInputElement>(id); c.addEventListener('change', () => { f(c.checked); }); return c; };
  const verEsfera = casilla('ver-esfera', (s) => { aspecto.exteriorVisible({ esfera: s }); }); casilla('ver-segundero', (s) => { exterior.segundero.visible = s; });
  casilla('ver-caja', (s) => { aspecto.exteriorVisible(s ? { caja: true, esfera: true } : { caja: false }); if (s) { verEsfera.checked = true; ponLado('esfera'); } });
  const capas = new Map<string, HTMLInputElement>();
  for (const c of aspecto.capas) { const l = nodo('label'), i = nodo('input'); i.type = 'checkbox'; i.checked = true; i.addEventListener('change', () => { aspecto.capa(c, i.checked); }); l.append(i, nodo('span', c === 'caja' ? 'sujeción a la caja' : c)); el('capas').append(l); capas.set(c, i); }

  // ---- piezas y ficha
  let elegida: string | undefined;
  const cierraFicha = (): void => { if (el('ficha').hidden && !elegida) return; elegida = undefined; el('ficha').hidden = true; aspecto.elige(undefined); aspecto.aisla(undefined); talla(); };
  const elige = (ref: string | undefined): void => {
    if (!ref) { cierraFicha(); return; }
    elegida = ref; if (estrecho.matches || bajo.matches) abre(undefined); el('ficha').hidden = false; el('ficha').scrollTop = 0; pintaFicha(el('ficha-datos'), datos, ref, elige);
    aspecto.elige(ref); if (aspecto.aisladas) aspecto.aisla(vecinas(ref)); el('aisla').textContent = aspecto.aisladas ? 'Ver todas' : 'Aislar'; talla();
  };
  const vecinas = (ref: string): string[] => [ref, ...pieza(datos, ref).engranaCon ?? []];
  el('ficha-cierra').addEventListener('click', cierraFicha);
  el('aisla').addEventListener('click', () => { if (!elegida) return; aspecto.aisla(aspecto.aisladas ? undefined : vecinas(elegida)); el('aisla').textContent = aspecto.aisladas ? 'Ver todas' : 'Aislar'; });
  el('acerca').addEventListener('click', () => {
    const p = modelo.piezas.find((q) => q.ref === elegida); if (!p) return; const c = p.objeto.getWorldPosition(new Vector3()), h = pieza(datos, p.ref).altura.valor.flat() as number[]; let r = 1.5;
    p.objeto.traverse((o) => { const g = (o as { geometry?: { computeBoundingSphere(): void; boundingSphere: { radius: number } | null } }).geometry; if (g) { g.computeBoundingSphere(); r = Math.max(r, g.boundingSphere?.radius ?? 0); } });
    c.z -= ((h[0] ?? 0) + (h[1] ?? 0)) / 2; const v = camara.position.clone().sub(orbita.target); mira([v.x, v.y, v.z], [c.x, c.y, c.z], Math.min(40, r * 3.2), hueco());
  });
  const lista = el('piezas'), busca = el<HTMLInputElement>('busca'), llano = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filtra = (): void => {
    const q = llano(busca.value.trim()), hay = datos.piezas.filter((p) => !q || llano(`${p.nombre} ${p.ref} ${p.nombreOriginal.valor} ${p.capa}`).includes(q));
    lista.replaceChildren(...hay.map((p) => { const li = nodo('li'), b = nodo('button'); b.type = 'button'; b.append(nodo('span', p.nombre), nodo('small', `${p.sinReferencia ? 'sin referencia' : p.ref} · ${p.capa}`)); b.addEventListener('click', () => { elige(p.ref); }); li.append(b); return li; }));
    if (!hay.length) lista.append(nodo('li', 'Ninguna pieza se llama así. Prueba con parte del nombre.'));
  };
  busca.addEventListener('input', filtra); filtra();
  const rayo = new Raycaster(), raton = new Vector2(); let abajo: [number, number, number] = [0, 0, 0];
  lienzo.addEventListener('pointerdown', (e) => { abajo = [e.clientX, e.clientY, performance.now()]; });
  lienzo.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) > 6 || performance.now() - abajo[2] > 600 || document.body.classList.contains('guiado')) return;
    raton.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rayo.setFromCamera(raton, camara); const corta = rayo.intersectObject(modelo.raiz, true).find((h) => visible(h.object)); elige(corta && objetoDe(corta.object));
  });
  const visible = (o: { visible: boolean; parent: unknown }): boolean => { for (let q: typeof o | null = o; q; q = q.parent as typeof o | null) if (!q.visible) return false; return true; };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (guia) sale(); else cierraFicha(); } });

  // Con el teclado, las flechas giran la escena alrededor de su centro
  lienzo.addEventListener('keydown', (e) => {
    const g = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (!g) return; e.preventDefault();
    const s = new Spherical().setFromVector3(camara.position.clone().sub(orbita.target)); s.theta += g[0] * 0.12; s.phi += g[1] * 0.12; camara.position.setFromSpherical(s.makeSafe()).add(orbita.target);
  });

  // ---- recorridos
  let guia: { r: Recorrido; i: number; velocidad: number; marcha: boolean; sim: Reloj; luego?: { segundos: number; haz: (s: Reloj) => void } } | undefined;
  /** El recorrido usa su propio reloj: al salir, el del usuario sigue como estaba. */
  const cambiaReloj = (s: Reloj): void => { sim = s; const e = s.estado(); golpes = e.alarma.golpes; alternancias = e.alternancias; frenada = 0; vuelve = 0; };
  const paso = (i: number): void => {
    if (!guia) return; const s = guia.r.pasos[i]; if (!s) { sale(); return; } guia.i = i;
    el('guia-donde').textContent = `${guia.r.nombre} · ${i + 1} de ${guia.r.pasos.length}`; el('guia-titulo').textContent = s.titulo; el('guia-texto').textContent = s.texto;
    (el('guia-antes') as HTMLButtonElement).disabled = i === 0; el('guia-despues').textContent = i + 1 === guia.r.pasos.length ? 'Terminar' : 'Siguiente';
    guia.luego = s.luego && { ...s.luego }; s.prepara?.(sim); vuelve = sim.estado().boton === 'fondo' ? 1.6 : 0; ponModo(sim.estado().modo); refresca(); ponVelocidad(s.velocidad); ponMarcha(true); aspecto.aisla(s.piezas); talla(); lado = s.lado; mira(s.lado, s.centro, s.ancho ?? 34, hueco());
  };
  const entra = (r: Recorrido): void => { cierraFicha(); quiere = 0; deslizador.value = '0'; guia = { r, i: 0, velocidad: frenada || velocidad, marcha, sim };
    const e = sim.estado(), otro = crearSimulacion(datos, e.tiempo); otro.ponerCalendario(e.calendario.fecha, e.calendario.dia); cambiaReloj(otro); document.body.classList.add('guiado'); el('guia').hidden = false; paso(0); el('guia-despues').focus(); };
  const sale = (): void => { if (!guia) return; cambiaReloj(guia.sim); ponVelocidad(guia.velocidad); ponMarcha(guia.marcha); marca('modo', sim.estado().modo); (el('rotor') as HTMLButtonElement).disabled = sim.estado().modo === 'muñeca'; refresca(); guia = undefined; document.body.classList.remove('guiado'); el('guia').hidden = true; aspecto.aisla(undefined); talla(); encuadra(); };
  for (const r of RECORRIDOS) { const li = nodo('li'), b = nodo('button'); b.type = 'button'; b.append(nodo('span', r.nombre), nodo('small', r.resumen)); b.addEventListener('click', () => { entra(r); }); li.append(b); el('recorridos').append(li); }
  el('guia-antes').addEventListener('click', () => { if (guia) paso(guia.i - 1); }); el('guia-despues').addEventListener('click', () => { if (guia) paso(guia.i + 1); }); el('guia-cierra').addEventListener('click', sale);

  // ---- bucle
  const dos = (n: number): string => String(Math.floor(n)).padStart(2, '0'), escribe = (id: string, t: string): void => { const e = el(id); if (e.textContent !== t) e.textContent = t; };
  const hacia = (x: number, a: number, v: number): number => (x < a ? Math.min(a, x + v) : Math.max(a, x - v));
  let antes = performance.now();
  const cuadro = (ahora: number): void => {
    // El primer cuadro puede traer una marca anterior al arranque, y un tirón de la pestaña no debe convertirse en un salto del reloj
    const dt = Math.min(0.1, Math.max(0, ahora - antes) / 1000); antes = ahora;
    if (!foto) {
      for (const f of pulsados.values()) f(dt); if (marcha) sim.avanzar(pasoDe(dt));
      if (guia?.luego && marcha && (guia.luego.segundos -= dt) <= 0) { guia.luego.haz(sim); delete guia.luego; refresca(); }
      if (vuelve > 0 && (vuelve -= dt) <= 0) { sim.boton('dentro'); refresca(); }
    }
    const meta = sim.mandos(); vista.corona = hacia(vista.corona, meta.corona, dt * 3); vista.boton = hacia(vista.boton, meta.boton, dt * 3.5); vista.cuerda = hacia(vista.cuerda, pulsados.has(el('gira-mas')) && meta.corona === 1 ? 1 : 0, dt * 6);
    const e = sim.estado(foto ? meta : vista); modelo.colocar(e); exterior.coloca(e); aspecto.muelles(e);
    if (abierto !== quiere) { abierto = hacia(abierto, quiere, dt * 1.6); aspecto.despieza(abierto); } if (encuadraDespues > 0 && (encuadraDespues -= dt) <= 0) encuadra();
    if (marcha && velocidad <= 1) { if (e.alarma.golpes > golpes) sonido.golpes(e.alarma.golpes - golpes, dt); else if (e.alternancias > alternancias && !e.alarma.sonando) sonido.tictac(e.alternancias % 2 === 0); } golpes = e.alarma.golpes; alternancias = e.alternancias;
    const t = ((e.tiempo % 86400) + 86400) % 86400, a = e.alarma; escribe('hora', `${dos(t / 3600)}:${dos(t / 60 % 60)}:${dos(t % 60)}`); escribe('fecha', `${DIAS[e.calendario.dia]} ${e.calendario.fecha}${a.sonando ? (frenada ? ' · sonando, a velocidad real' : ' · sonando') : a.armada && a.cuerda > 0 ? ' · alarma armada' : ''}`);
    if (panel === 'marcha') { el<HTMLMeterElement>('cuerda').value = e.cuerda; escribe('cuerda-texto', e.enMarcha ? `${Math.round(e.cuerda * datos.calibre.reservaHoras.valor)} h` : 'Parado'); if (document.activeElement !== horaEntrada) { const v = `${dos(t / 3600)}:${dos(t / 60 % 60)}`; if (horaEntrada.value !== v) horaEntrada.value = v; } }
    if (panel === 'mandos') { const m = Math.round(a.hora * 60) % 720; escribe('alarma-hora', `${Math.floor(m / 60) || 12}:${dos(m % 60)}`); el<HTMLMeterElement>('alarma-cuerda').value = a.cuerda; escribe('alarma-texto', a.sonando ? 'Sonando' : a.cuerda > 0 ? `${Math.round(a.cuerda * 100)} % de cuerda` : 'Sin cuerda'); }
    vuelo.avanza(dt); orbita.update(); if (Math.abs(camara.zoom - acerca) > 1e-4) { camara.zoom += (acerca - camara.zoom) * Math.min(1, dt * 7); camara.updateProjectionMatrix(); } pinta.render(escena, foto ?? camara); requestAnimationFrame(cuadro);
  };

  window.bellmatic = {
    listo: true,
    vista(cara) {
      const alto = 34, ancho = alto * innerWidth / innerHeight, s = cara === 'puentes' ? -1 : 1; exterior.esfera.visible = false; exterior.caja.visible = false;
      foto = new OrthographicCamera(-ancho / 2, ancho / 2, alto / 2, -alto / 2, 0.1, 200);
      // En las fotos por el lado de los puentes la corona queda a la derecha: las 12 miran hacia abajo
      foto.up.set(0, s, 0); foto.position.set(0, 0, 60 * s); foto.lookAt(0, 0, 0); foto.updateMatrixWorld(true); pinta.render(escena, foto); return innerHeight / alto;
    },
    ejes() {
      const c = foto ?? camara, r: Record<string, [number, number]> = {}, v = new Vector3(), pon = (k: string, q: Vector3): void => { q.project(c); r[k] = [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; };
      pon('EJE', new Vector3(0, 0, 0)); for (const p of modelo.piezas) pon(p.ref, p.objeto.getWorldPosition(v)); return r;
    },
  };
  refresca(); abre(estrecho.matches ? undefined : 'marcha'); camara.position.set(-20, -34, -61); encuadra(true); vuelo.avanza(1); requestAnimationFrame(cuadro);
}

pintaRotulo();
descarga().then(() => { arranca(); el('carga').classList.add('listo'); }).catch((e: unknown) => { el('carga').replaceChildren(nodo('p', `No se ha podido montar el movimiento: ${e instanceof Error ? e.message : String(e)}`), nodo('p', 'Recarga la página. Hace falta un navegador reciente con WebGL.')); throw e; });
