"""Cuenta dientes por dos metodos. Uso: python dientes.py <nombre> [...]   (sin argumentos: todas)
A = periodicidad dominante del borde desenrollado (FFT).  B = deteccion diente a diente (picos).
C = vueltas de fase: demodula en N0 y suma el avance de fase en 360 grados; la perspectiva deforma la fase
    pero no cambia el numero entero de vueltas. 'amp' = amplitud minima/mediana: si es baja hay un tramo ciego."""
import sys, cv2, numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.optimize import minimize
from scipy.signal import find_peaks
from concurrent.futures import ProcessPoolExecutor
C18, C19 = 'trabajo/guia/nativa-p18.jpg', 'trabajo/guia/nativa-p19.jpg'
R = 'trabajo/recortes/'
# nombre: (imagen, cx, cy, radio exterior aprox., (Nmin, Nmax))
W = {
 'alarma954-macro': (R+'n123.jpg', 437, 685, 248, (40, 100)),
 'alarma954-cat':   (C19, 1231, 1449, 55, (40, 100)),
 'rochete285-macro':(R+'n104.jpg', 1088, 820, 188, (35, 90)),
 'rochete285-cat':  (C18, 1368, 1502, 46, (35, 90)),
 'segundos241-macro':(R+'n108.jpg', 782, 696, 153, (50, 120)),
 'segundos241-cat': (C18, 678, 1268, 37, (50, 110)),
 'barrilete205-cat':(C18, 1205, 1001, 62, (50, 120)),
 'tercera231-cat':  (C18, 503, 1272, 35, (50, 105)),
 'tercera231-macro':(R+'n108.jpg', 915, 592, 143, (50, 120)),
 'centro224-cat':   (C18, 1766, 1028, 35, (50, 105)),
 'horas271-cat':    (C18, 666, 1515, 28, (20, 80)),
 'horas271-macro':  (R+'n123.jpg', 846, 657, 135, (24, 80)),
 'rochete285-macro2': (R+'n135.jpg', 728, 950, 175, (35, 90)),
 'rochete285-17r-a': ('trabajo/web/b7021/22-bellmatic_20.jpg', 466, 416, 90, (35, 90)),
 'rochete285-17r-b': ('trabajo/web/b7021/18-bellmatic_15.jpg', 518, 339, 81, (35, 90)),
 'rochete285-17r-c': ('trabajo/web/b7021/28-bellmatic_26.jpg', 358, 305, 81, (35, 90)),
 'segundos241-macro2': (R+'n118.jpg', 688, 706, 157, (50, 120)),
 'tercera231-macro2': (R+'n118.jpg', 552, 808, 150, (50, 120)),
 'alarma954-macro2': ('trabajo/web/blue/13-4006a-alarm-works.jpg', 393, 471, 73, (40, 100)),
 'barrilete205-macro': ('trabajo/web/blue/18-4006a-mainspring.jpg', 388, 339, 213, (50, 100)),
 'escape251-cat': (C18, 853, 1280, 28, (8, 30)),
 'minutos261-cat':  (C18, 496, 1525, 26, (20, 75)),
}
def polar(g, cx, cy, rr, n=4096, e=0., phi=0.):
    t = np.arange(n)*2*np.pi/n; k = 1 + e*np.cos(2*(t-phi))
    return map_coordinates(g, [cy+np.outer(rr, k*np.sin(t)), cx+np.outer(rr, k*np.cos(t))], order=1, mode='nearest')
def espectro(g, p, rr, lim):
    P = polar(g, *p[:2], rr, e=p[2], phi=p[3]); P = P-P.mean(1, keepdims=True)
    return (abs(np.fft.rfft(P, axis=1))**2)[:, :lim[1]+30].sum(0)
def medir(nom):
    f, cx, cy, r, lim = W[nom]; g = cv2.imread(f, 0).astype(float); rr = np.linspace(r*.90, r*1.02, 14)
    best = None
    d = max(1.5, r*.02)
    for x0 in (-d, 0, d):
        for y0 in (-d, 0, d):
            fun = lambda q: -max(espectro(g, (cx+q[0], cy+q[1], q[2]*.01, q[3]), rr, lim)[lim[0]:lim[1]+1])
            s = minimize(fun, [x0, y0, .1, .5], method='Nelder-Mead', options=dict(maxiter=130, xatol=.05, fatol=1))
            if best is None or s.fun < best.fun: best = s
    q = best.x; p = (cx+q[0], cy+q[1], q[2]*.01, q[3]); E = espectro(g, p, rr, lim)
    rango = np.arange(lim[0], lim[1]+1); o = rango[np.argsort(-E[rango])]
    A = int(o[0]); seg = int(next(x for x in o if abs(x-A) > 1))
    # B: radio con mas contraste al paso A, normalizacion local, picos separados al menos 0,55 pasos
    PR = polar(g, *p[:2], rr, e=p[2], phi=p[3]); F = abs(np.fft.rfft(PR-PR.mean(1, keepdims=True), axis=1))[:, A]
    j = int(np.argmax(F)); w = 4096/A
    s = gaussian_filter1d(PR[max(0, j-1):j+2].mean(0), w*.12, mode='wrap')
    m = gaussian_filter1d(s, w*.8, mode='wrap'); sd = np.sqrt(gaussian_filter1d((s-m)**2, w*1.5, mode='wrap'))+1e-6
    z = (s-m)/sd; zz = np.r_[z, z, z]
    k, _ = find_peaks(zz, distance=w*.55, prominence=.5); k = k[(k >= 4096) & (k < 8192)]-4096
    paso = np.diff(np.r_[k, k[0]+4096])/w
    # C
    def vueltas(N0):
        th = np.arange(4096)*2*np.pi/4096; Z = np.fft.fft(z*np.exp(-1j*N0*th)); fr = np.fft.fftfreq(4096, 1/4096)
        Z *= np.exp(-(fr/7.)**2); u = np.fft.ifft(Z); a = abs(u)
        return N0+int(round((np.angle(np.roll(u, -1)/u)).sum()/(2*np.pi))), a.min()/np.median(a)
    C = [vueltas(n) for n in range(A-3, A+4)]; cs = [c for c, _ in C]; am = C[3][1]
    # tira desenrollada para revisar a ojo
    alto = np.linspace(r*.80, r*1.08, 60); T = polar(g, *p[:2], alto, n=4800, e=p[2], phi=p[3])[::-1]
    T = cv2.resize(T, (4800, 150)).clip(0, 255).astype(np.uint8); filas = []
    T = cv2.cvtColor(T, cv2.COLOR_GRAY2BGR); T = cv2.copyMakeBorder(T, 0, 40, 0, 0, cv2.BORDER_CONSTANT, value=(255,)*3)
    for i, a in enumerate(k):
        x = int(a*4800/4096); cv2.line(T, (x, 150), (x, 160), (0, 0, 255), 2)
        cv2.putText(T, str(i+1), (max(0, x-12), 182), 0, .6, (0, 0, 200), 2)
    cv2.imwrite(f'trabajo/medicion/{nom}.png', np.vstack([T[:, i*1200:(i+1)*1200] for i in range(4)]))
    irreg = int(((paso < .75) | (paso > 1.25)).sum())
    return f'{nom:20s} A={A:3d} (2.o {seg}: {E[seg]/E[A]:.0%})  vecinos N-1 {E[A-1]/E[A]:.0%} N+1 {E[A+1]/E[A]:.0%} | B={len(k):3d}, irreg={irreg} | C={cs} amp={am:.2f} | radio~{r}px, {2*np.pi*r/A:.1f}px/diente, exc={abs(p[2]):.3f}'
if __name__ == '__main__':
    n = sys.argv[1:] or list(W)
    with ProcessPoolExecutor(4) as ex:
        for l in ex.map(medir, n): print(l, flush=True)
