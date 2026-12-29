import { ACESFilmicToneMapping, AmbientLight, Color, DirectionalLight, type Mesh, type MeshStandardMaterial, OrthographicCamera, PerspectiveCamera, PMREMGenerator, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Ventana } from '../juez/contrato';
import { datos, pieza } from './datos';
import { motor } from './motor';

declare global { interface Window { bellmatic: Ventana } }

const el = <T extends HTMLElement>(id: string): T => {
  const e = document.getElementById(id); if (!e) throw new Error(`Falta #${id}`); return e as T;
};
const lienzo = el<HTMLCanvasElement>('lienzo');
const pinta = new WebGLRenderer({ canvas: lienzo, antialias: true, preserveDrawingBuffer: true });
pinta.setPixelRatio(Math.min(devicePixelRatio, 2));
pinta.toneMapping = ACESFilmicToneMapping; pinta.toneMappingExposure = 0.9;

const escena = new Scene();
escena.background = new Color(0x14181d);
escena.environment = new PMREMGenerator(pinta).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.55;
escena.add(new AmbientLight(0xffffff, 0.25));
for (const [x, y, z] of [[26, 10, -14], [-26, 12, 16]] as const) { const l = new DirectionalLight(0xfff4e2, 0.7); l.position.set(x, y, z); escena.add(l); }

const sim = motor.crearSimulacion(datos, 10 * 3600 + 8 * 60), modelo = motor.crearModelo(datos);
escena.add(modelo.raiz);

const camara = new PerspectiveCamera(30, 1, 0.5, 200), foco = new Vector3(0, 0, -3.5);
const orbita = new OrbitControls(camara, lienzo);
orbita.enableDamping = true; orbita.minDistance = 8; orbita.maxDistance = 160;
let desdePuentes = true;
function mira(puentes: boolean): void {
  desdePuentes = puentes;
  camara.position.copy(foco).add(new Vector3(puentes ? -23 : 23, -34, puentes ? -61 : 61));
  // Un móvil en vertical necesita alejarse para que quepa el tren
  if (camara.aspect < 1) camara.position.sub(foco).divideScalar(Math.max(0.45, camara.aspect)).add(foco);
  orbita.target.copy(foco); orbita.update();
  el('cara').textContent = puentes ? 'Ver desde la esfera' : 'Ver desde los puentes';
}

let foto: OrthographicCamera | undefined;
function talla(): void {
  const w = innerWidth, h = innerHeight;
  pinta.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
}
addEventListener('resize', talla); talla(); mira(true);

let marcha = true, velocidad = 1, antes = performance.now();
el('marcha').addEventListener('click', () => { marcha = !marcha; el('marcha').textContent = marcha ? 'Pausa' : 'Marcha'; });
el<HTMLSelectElement>('velocidad').addEventListener('change', (e) => { velocidad = Number((e.target as HTMLSelectElement).value); });
el('cara').addEventListener('click', () => mira(!desdePuentes));

// Un tornillo o un tubo se oculta con la pieza que sujeta o que lo lleva
const capa = (ref: string, i: number): string => { const p = pieza(datos, ref), s = p.sujeta?.[i]; return s && datos.piezas.some((q) => q.ref === s) ? pieza(datos, s).capa : p.sujeta ? 'platina' : p.capa; };
for (const c of new Set(modelo.piezas.map((p) => capa(p.ref, p.ejemplar)))) {
  const l = document.createElement('label'), i = document.createElement('input');
  i.type = 'checkbox'; i.checked = true; i.value = c; l.append(i, c);
  i.addEventListener('change', () => { for (const p of modelo.piezas) if (capa(p.ref, p.ejemplar) === c) p.objeto.visible = i.checked; });
  el('capas').append(l);
}

const rayo = new Raycaster(), raton = new Vector2();
let abajo: [number, number] = [0, 0];
lienzo.addEventListener('pointerdown', (e) => { abajo = [e.clientX, e.clientY]; });
lienzo.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) > 5) return;
  raton.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rayo.setFromCamera(raton, camara);
  ficha(rayo.intersectObject(modelo.raiz, true).find((h) => h.object.parent?.visible)?.object.parent?.name);
});
function ficha(ref: string | undefined): void {
  for (const p of modelo.piezas) p.objeto.traverse((o) => { if ('material' in o) ((o as Mesh).material as MeshStandardMaterial).emissive.set(p.ref === ref ? 0x4a3300 : 0); });
  const f = el('ficha'); f.replaceChildren(); if (!ref) return;
  const p = pieza(datos, ref), t = document.createElement('h2'), l = document.createElement('dl');
  t.textContent = p.nombre;
  const fila = (a: string, b: string): void => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; l.append(x, y); };
  fila('Referencia', p.ref); fila('Función', p.funcion.valor);
  for (const [k, n] of Object.entries(p.dientes ?? {})) fila(k === 'pinon' ? 'Piñón' : 'Rueda', `${n.valor} dientes (${n.certeza}${n.margen ? `, ±${n.margen}` : ''})`);
  fila('Planta', p.posicion.certeza); fila('Altura', p.altura.certeza);
  f.append(t, l);
}

const dos = (n: number): string => String(Math.floor(n)).padStart(2, '0');
function cuadro(ahora: number): void {
  // El primer cuadro puede traer una marca anterior al arranque, y un tirón de la pestaña no debe convertirse en un salto del reloj
  const dt = Math.min(0.1, Math.max(0, ahora - antes) / 1000); antes = ahora;
  if (marcha && !foto) sim.avanzar(dt * velocidad);
  const e = sim.estado(); modelo.colocar(e);
  el('hora').textContent = `${dos(e.tiempo / 3600 % 24)}:${dos(e.tiempo / 60 % 60)}:${dos(e.tiempo % 60)}`;
  orbita.update(); pinta.render(escena, foto ?? camara);
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);

window.bellmatic = {
  listo: true,
  vista(cara) {
    const alto = 34, ancho = alto * innerWidth / innerHeight, s = cara === 'puentes' ? -1 : 1;
    foto = new OrthographicCamera(-ancho / 2, ancho / 2, alto / 2, -alto / 2, 0.1, 200);
    // En las fotos por el lado de los puentes la corona queda a la derecha: las 12 miran hacia abajo
    foto.up.set(0, s, 0); foto.position.set(0, 0, 60 * s); foto.lookAt(0, 0, 0); foto.updateMatrixWorld(true);
    pinta.render(escena, foto);
    return innerHeight / alto;
  },
  ejes() {
    const c = foto ?? camara, r: Record<string, [number, number]> = {}, v = new Vector3();
    const pon = (k: string, q: Vector3): void => { q.project(c); r[k] = [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; };
    pon('EJE', new Vector3(0, 0, 0));
    for (const p of modelo.piezas) pon(p.ref, p.objeto.getWorldPosition(v));
    return r;
  },
};
