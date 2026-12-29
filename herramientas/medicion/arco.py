"""Ruedas visibles solo en un arco: ajusta el circulo de puntas y mide el paso angular. N = 360/paso, con decimales.
Un N fraccionario lejos de entero indica centro mal ajustado (perspectiva)."""
import sys,glob,cv2,numpy as np
from scipy.ndimage import map_coordinates
from scipy.optimize import minimize
from concurrent.futures import ProcessPoolExecutor
J=lambda n:glob.glob(f'trabajo/web/jpm/{n}-*')[0].replace('\\','/')
k=3504/1900
v=lambda n,x,y,r:(J(n),x*k,y*k,r*k)
B='trabajo/web/b7021/20-bellmatic_17.jpg'
k4=3504/1700
W={
 '948-m24':((J('24'),822*k4,1090*k4,313*k4),(-175,-65),(46,66)),
 '948-m24d':((J('24'),822*k4,1090*k4,313*k4),(-120,-40),(46,66)),
 '954pin-m24':((J('24'),116*k4,1112*k4,122*k4),(-140,-10),(14,28)),
 '934-m15':(v('15',505,545,220),(-65,110),(24,48)),# (imagen,cx,cy,rext), (a0,a1) grados imagen (y hacia abajo), (Nmin,Nmax)
 'barrilete-m14':(v('14',978,678,722),(-42,55),(60,84)),
 'segundos-m14':(v('14',195,660,414),(-35,35),(76,100)),
 'tercera-m15':(v('15',743,1210,410),(-100,-35),(54,76)),
 'centro-b20':((B,275.9,244,49.6),(-5,185),(60,96)),
 'centro-blue19':(('trabajo/web/blue/19-4006a-assemble.jpg',906.7,255,46),(-150,50),(60,96)),
 'centro-blue14':(('trabajo/web/blue/14-4006a-mainsprings.jpg',378,353,57),(80,170),(60,96)),
}
def mide(n):
    (f,cx,cy,r),(a0,a1),lim=W[n]; g=cv2.imread(f,0).astype(float); th=np.radians(np.linspace(a0,a1,3000)); Ns=np.arange(lim[0],lim[1],.1)
    w=np.hanning(3000)**.5; K=np.exp(-1j*np.outer(Ns,th))*w
    def E(q,det=False):
        rr=r*(1+q[2])*np.linspace(.94,.995,10); P=map_coordinates(g,[cy+q[1]+np.outer(rr,np.sin(th)),cx+q[0]+np.outer(rr,np.cos(th))],order=1,mode='nearest')
        P=P-cv2.GaussianBlur(P.astype(np.float32),(0,0),3000/((a1-a0)/360*70)*.9,sigmaY=.01); s=(abs(K@P.T)**2).sum(1)/((P*P).sum()*3000)
        return s if det else -s.max()
    d=r*.03; best=None
    for x in(-d,0,d):
        for y in(-d,0,d):
            s=minimize(lambda q:E(q)+.5*(max(0,np.hypot(q[0],q[1])/r-.06)+max(0,abs(q[2])-.05)),[x,y,0],method='Nelder-Mead',options=dict(maxiter=120,initial_simplex=[[x,y,0],[x+d,y,0],[x,y+d,0],[x,y,.02]]))
            if best is None or s.fun<best.fun: best=s
    q=best.x; s=E(q,True); N=Ns[s.argmax()]
    A=np.radians(np.linspace(a0-10,a1+10,3600)); rr=r*(1+q[2])*np.linspace(.80,1.1,150)
    T=map_coordinates(g,[cy+q[1]+np.outer(rr,np.sin(A)),cx+q[0]+np.outer(rr,np.cos(A))],order=1,mode='nearest')[::-1]
    T=cv2.cvtColor(cv2.createCLAHE(3,(2,12)).apply(T.clip(0,255).astype(np.uint8)),cv2.COLOR_GRAY2BGR)
    rb=r*(1+q[2])*.97; p=map_coordinates(g,[cy+q[1]+rb*np.sin(th),cx+q[0]+rb*np.cos(th)],order=1); ph=np.angle(((p-p.mean())*w*np.exp(-1j*N*th)).sum())
    for i in range(-200,200):
        t=(2*np.pi*i-ph)/N
        if A[0]<t<A[-1]:
            x=int((t-A[0])/(A[-1]-A[0])*3600); cv2.line(T,(x,0),(x,22),(0,255,0),2)
    S=np.vstack([T[:,:1800],T[:,1800:]]); cv2.putText(S,f'{n} N={N:.1f}',(8,60),0,.8,(0,0,255),2); cv2.imwrite(f'trabajo/fase1/a-{n}.png',S)
    return f'{n:15s} N={N:.1f} coherencia={s.max():.2f} ({q[0]/r:+.3f},{q[1]/r:+.3f},{q[2]:+.3f}) r={r*(1+q[2]):.1f}px'
if __name__=='__main__':
    ns=sys.argv[1:] or list(W)
    with ProcessPoolExecutor(8) as ex:
        for l in ex.map(mide,ns): print(l,flush=True)
    cv2.imwrite('trabajo/fase1/arcos.jpg',np.vstack([cv2.imread(f'trabajo/fase1/a-{n}.png') for n in ns]))
