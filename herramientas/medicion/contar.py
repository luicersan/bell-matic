"""Cuenta dientes en las macros. Cada tira lleva encima el peine de N dientes (verde): si encaja en toda la vuelta, N es correcto."""
import sys,glob,cv2,numpy as np
sys.path.insert(0,'herramientas/medicion')
from dientes import polar,espectro
from scipy.optimize import minimize
from concurrent.futures import ProcessPoolExecutor
J=lambda n:glob.glob(f'trabajo/web/jpm/{n}-*')[0].replace('\\','/')
def a(n,s,ox=0,oy=0): return lambda x,y,r:(J(n),ox+x/s,oy+y/s,r/s)
m09=a('09',.85,0,700); m08=a('08',.85,0,300); m10=a('10',.8,300,0); m24=a('24',.75,300,300); m14=a('14',.55); m15=a('15',.55)
B='trabajo/web/blue/26-4006a-unlocking-wheel.jpg'
W={ # nombre:(imagen,cx,cy,rext),(Nmin,Nmax),(rint,rext) fraccion
 '954pin':(m09(283,1122,185),(14,30),(.86,1.0)),
 '954pin-b':(m08(393,948,160),(14,30),(.86,1.0)),
 '954pin-c':(m10(495,195,165),(14,30),(.86,1.0)),
 '817rueda':(m09(1030,443,200),(12,30),(.80,1.0)),
 '817rueda-b':(m08(932,258,175),(12,30),(.80,1.0)),
 '817pin':(m09(1030,443,97),(6,14),(.65,1.0)),
 '820':(m09(1140,705,115),(6,18),(.65,1.0)),
 '820-b':(m08(1059,474,102),(6,18),(.65,1.0)),
 '271horas':(m09(1385,1090,378),(28,50),(.88,1.0)),
 '950':(m09(1895,883,124),(8,24),(.75,1.0)),
 '950-b':(m24(1605,1245,130),(8,24),(.75,1.0)),
 '225canon':(m08(1340,765,115),(8,26),(.80,1.0)),
 '261pin':(m08(1545,1076,86),(5,14),(.6,1.0)),
 '261rueda':(m08(1555,1070,285),(30,60),(.90,1.0)),
 '254estrella':(m10(1303,1137,290),(7,16),(.70,.98)),
 '254pin':(m10(1303,1137,56),(6,16),(.75,1.0)),
 '867':(m24(1105,682,335),(20,50),(.86,1.0)),
 '290rochete':(('trabajo/recortes/n104.jpg',557,553,130),(30,70),(.88,1.0)),
 '290interm':(('trabajo/recortes/n104.jpg',766,420,130),(30,70),(.88,1.0)),
 'corona-al':(('trabajo/recortes/n104.jpg',952,483,86),(16,40),(.84,1.0)),
 '290rochete-b':(('trabajo/recortes/n135.jpg',726,436,115),(30,70),(.88,1.0)),
 '290interm-b':(('trabajo/recortes/n135.jpg',918,548,115),(30,70),(.88,1.0)),
 'corona-al-b':(('trabajo/recortes/n135.jpg',936,721,75),(16,40),(.84,1.0)),
 '957':(('trabajo/recortes/n123.jpg',1075,785,47),(10,40),(.80,1.0)),
 '281-cat':(('trabajo/guia/nativa-p18.jpg',835,1533,13.8),(12,30),(.78,1.0)),
 '283-cat':(('trabajo/guia/nativa-p18.jpg',1185.4,1536.5,15.4),(12,32),(.80,1.0)),
 '957-cat':(('trabajo/guia/nativa-p18.jpg',1048.6,1762.2,11.2),(10,26),(.75,1.0)),
 '505pin-cat':(('trabajo/guia/nativa-p18.jpg',1561.8,1978.7,10.5),(6,18),(.65,1.0)),
 '224pin-cat':(('trabajo/guia/nativa-p18.jpg',1765.8,1028.4,10.1),(6,18),(.65,1.0)),
 '803-cat':(('trabajo/guia/nativa-p18.jpg',1407.8,2192.8,10.3),(10,28),(.78,1.0)),
 '948-cat':(('trabajo/guia/nativa-p19.jpg',512.7,1465.9,37),(40,72),(.90,1.0)),
 '934-cat':(('trabajo/guia/nativa-p19.jpg',539.1,1215.8,18.2),(20,48),(.85,1.0)),
 'dia-cat':(('trabajo/guia/nativa-p18.jpg',1107.8,2405.6,19.8),(6,14),(.65,1.0)),
 'dia-blue':(('trabajo/web/blue/27-bellmatic-date-finger.jpg',350,314,60),(6,14),(.65,1.0)),
 'dia-jpm':((J('25'),1674.5,1101,76),(6,14),(.65,1.0)),
 '948-blue':((B,412,318,166),(36,80),(.90,1.0)),
}
def mide(n):
    (f,cx,cy,r),lim,(ri,re)=W[n]; g=cv2.imread(f,0).astype(float); rr=np.linspace(r*ri,r*re,16); best=None; d=r*.03
    for x0 in(-d,0,d):
        for y0 in(-d,0,d):
            fun=lambda q:-max(espectro(g,(cx+q[0],cy+q[1],0,0),rr,lim)[lim[0]:lim[1]+1])
            s=minimize(fun,[x0,y0],method='Nelder-Mead',options=dict(maxiter=60,xatol=.1,fatol=1))
            if best is None or s.fun<best.fun: best=s
    X,Y=cx+best.x[0],cy+best.x[1]; E=espectro(g,(X,Y,0,0),rr,lim); ra=np.arange(lim[0],lim[1]+1); o=ra[np.argsort(-E[ra])]; N=int(o[0])
    P=polar(g,X,Y,rr); P-=P.mean(1,keepdims=True); F=np.fft.rfft(P,axis=1)[:,N]; ph=np.angle(F[np.argmax(abs(F))])
    T=polar(g,X,Y,np.linspace(r*max(.3,ri-.25),r*1.12,110),n=3600)[::-1]; T=cv2.resize(T,(3600,200)).clip(0,255).astype(np.uint8)
    T=cv2.cvtColor(cv2.createCLAHE(3,(4,18)).apply(T),cv2.COLOR_GRAY2BGR)
    for k in range(N):
        t=((2*np.pi*k-ph)/N)%(2*np.pi); x=int(t/(2*np.pi)*3600); cv2.line(T,(x,0),(x,28),(0,255,0),2); cv2.putText(T,str(k),(x+3,20),0,.5,(0,255,255),1)
    S=np.vstack([T[:,:1800],T[:,1800:]]); cv2.putText(S,f'{n} N={N}',(8,60),0,.8,(0,0,255),2); cv2.imwrite(f'trabajo/fase1/t-{n}.png',S)
    return f'{n:12s} N={N} | siguientes '+' '.join(f'{int(k)}:{E[k]/E[N]:.0%}' for k in o[1:4])+f' | centro nativo ({X:.1f},{Y:.1f}) r~{r:.0f}'
if __name__=='__main__':
    ns=sys.argv[1:] or list(W)
    with ProcessPoolExecutor(8) as ex:
        for l in ex.map(mide,ns): print(l,flush=True)
    for i in range(0,len(ns),5): cv2.imwrite(f'trabajo/fase1/hoja{i//5+1}.jpg',np.vstack([cv2.imread(f'trabajo/fase1/t-{n}.png') for n in ns[i:i+5]]))
