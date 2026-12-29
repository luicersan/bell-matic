import { BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, type Texture, type WebGLRenderer } from 'three';

/** Estudio de fotografía: sala oscura con paneles de luz. El contraste entre paneles y fondo es lo que da aspecto de metal. */
export function estudio(pinta: WebGLRenderer): Texture {
  const s = new Scene(), sala = new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: new Color(0.15, 0.155, 0.165), side: BackSide })); s.add(sala);
  const panel = (x: number, y: number, z: number, w: number, h: number, i: number, tono: [number, number, number] = [1, 0.97, 0.92]): void => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tono[0] * i, tono[1] * i, tono[2] * i) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  for (const z of [1, -1]) {
    panel(-8, 9, 15 * z, 13, 8, 5.5); panel(12, 3, 12 * z, 4, 15, 3.2, [0.86, 0.93, 1]); panel(2, -13, 13 * z, 16, 4, 1.6); panel(-15, -6, 9 * z, 3, 10, 2.2);
  }
  // Las caras planas reflejan el lado contrario a la cámara: ahí va el panel principal de cada cara
  panel(7, 11, -14, 14, 6, 1.7); panel(2, 4, -18, 16, 4, 0.55); panel(-1, 10, 15, 14, 5, 1.6);
  panel(0, 18, 0, 22, 5, 3.5); panel(18, -2, 0, 10, 2.5, 2.4, [0.86, 0.93, 1]); panel(-18, 2, 0, 10, 2.5, 2);
  const g = new PMREMGenerator(pinta), t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}
