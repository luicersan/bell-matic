"""Rueda de centro: mascara por color (laton), elipse ajustada al fondo de los dientes y conteo por fase en el arco visible."""
import cv2,numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter1d
from scipy.optimize import least_squares
from scipy.signal import find_peaks
V={'b20':('trabajo/web/b7021/20-bellmatic_17.jpg',275,243,49,(5,175)),
   'blue19':('trabajo/web/blue/19-4006a-assemble.jpg',906.7,255,46,(-150,50))}
filas=[]
for n,(f,cx,cy,r,(a0,a1)) in V.items():
    im=cv2.imread(f).astype(np.float32); S=im[...,2]-im[...,0]   # rojo-azul: el laton destaca, sombra y acero no
    th=np.radians(np.linspace(a0,a1,2400)); par=np.array([cx,cy,r,r,0.])
    def pts(p,k): # elipse escalada k
        c,s=np.cos(p[4]),np.sin(p[4]); u=k*p[2]*np.cos(th-p[4]); v=k*p[3]*np.sin(th-p[4]); return p[0]+c*u-s*v,p[1]+s*u+c*v
    ks=np.linspace(.70,1.2,200)
    for it in range(6): # borde interior del aro y borde exterior suavizado
        P=np.array([map_coordinates(S,pts(par,k)[::-1],order=1) for k in ks]); Ps=gaussian_filter1d(P,40,axis=1)
        lim=np.percentile(Ps,95)*.5; out=[]
        for j in range(0,2400,12):
            c=Ps[:,j]; i=np.where((c[:-1]>lim)&(c[1:]<=lim)&(ks[1:]>.9))[0]
            if len(i): x,y=pts(par,ks[i[-1]]); out.append((x[j],y[j]))
        q=np.array(out)
        def res(p): 
            c,s=np.cos(p[4]),np.sin(p[4]); dx,dy=q[:,0]-p[0],q[:,1]-p[1]; u=(c*dx+s*dy)/p[2]; v=(-s*dx+c*dy)/p[3]
            return np.r_[(np.hypot(u,v)-1)*p[2],(p[2]-p[3])*.02]
        par=least_squares(res,par,loss='soft_l1',f_scale=.4).x
    P=np.array([map_coordinates(S,pts(par,k)[::-1],order=1) for k in np.linspace(.97,1.05,8)]).mean(0)
    z=P-gaussian_filter1d(P,30); Ns=np.arange(60,96,.1); w=np.hanning(2400)**.5
    E=abs(np.exp(-1j*np.outer(Ns,th))@(z*w)); N=Ns[E.argmax()]
    k,_=find_peaks(gaussian_filter1d(z,4),distance=2400/((a1-a0)/360*N)*.6); g=np.degrees(th[k]); 
    print(n,'elipse',par.round(2),'resid',np.abs(res(par.copy())).mean().round(2),'N fase',round(N,1),'| dientes',len(k),'en',round(g[-1]-g[0],1),'grados ->',round((len(k)-1)/(g[-1]-g[0])*360,2))
    T=np.array([map_coordinates(im.mean(2),pts(par,q)[::-1],order=1) for q in np.linspace(1.15,.8,120)]); T=cv2.cvtColor(T.clip(0,255).astype(np.uint8),cv2.COLOR_GRAY2BGR)
    for i,x in enumerate(k): cv2.line(T,(int(x),0),(int(x),12),(0,255,0),2); cv2.putText(T,str(i),(int(x)-8,24),0,.4,(0,0,255),1)
    filas+=[T[:,:1200],T[:,1200:]]
cv2.imwrite('trabajo/fase1/centro-tira.png',cv2.resize(np.vstack(filas),None,fx=1.5,fy=1.5))
