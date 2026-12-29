"""Encaja contornos del catalogo (escala conocida) en las fotos cenitales: chamfer sobre bordes, 360 grados y ambas caras."""
import cv2,numpy as np,json,sys
from concurrent.futures import ProcessPoolExecutor
C=json.load(open('trabajo/fase1/contornos.json'))
F={'n123':('trabajo/recortes/n123.jpg',.02232),'n104':('trabajo/recortes/n104.jpg',.0247),'n108':('trabajo/recortes/n108.jpg',.02449)}
P={'883805':('n123',745,290),'880805':('n123',1190,360),'936805':('n123',660,1120),'942805':('n123',1190,1045),'388805':('n123',1300,930),'945805':('n123',740,690),'946805':('n123',880,990),'947805':('n123',1440,560),
'803805':('n123',1115,650),'855805':('n123',1370,480),'384805':('n123',1275,740),'943805':('n123',1300,850),
'112806':('n104',860,700),'171805':('n104',960,1210),'941805':('n104',700,800),'161805':('n104',770,1130),'341805':('n104',740,1130),'122805':('n108',790,600),'345470':('n104',710,1190)}
def dens(p,paso):
    p=np.array(p+[p[0]]); o=[]
    for a,b in zip(p[:-1],p[1:]): n=max(1,int(np.hypot(*(b-a))/paso)); o.append(a+(b-a)*np.arange(n)[:,None]/n)
    return np.vstack(o)
def uno(ref):
    f,cx,cy=P[ref]; f,s=F[f]; g=cv2.imread(f,0); E=cv2.Canny(cv2.GaussianBlur(g,(0,0),1.8),25,60); D=np.minimum(cv2.distanceTransform(255-E,cv2.DIST_L2,5),12).astype(np.float32); H,W=D.shape
    q=np.vstack([dens(k,.18) for k in [C[ref]['contorno']]+C[ref]['agujeros']])/s*[1,-1]
    q=q[np.random.default_rng(0).permutation(len(q))[:420]]
    def cost(a,fl,tx,ty): # tx,ty arrays
        c,n=np.cos(a),np.sin(a); x=q[:,0]*fl; u=c*x-n*q[:,1]; v=n*x+c*q[:,1]
        X=np.clip((u[:,None]+tx.ravel()).round().astype(int),0,W-1); Y=np.clip((v[:,None]+ty.ravel()).round().astype(int),0,H-1); return D[Y,X].mean(0)
    R=90; t=np.arange(-R,R+1,6); TX,TY=np.meshgrid(cx+t,cy+t); B=[]
    for fl in(1,-1):
        for a in np.radians(np.arange(0,360,3)):
            c=cost(a,fl,TX,TY); i=c.argmin(); B.append((c[i],a,fl,TX.ravel()[i],TY.ravel()[i]))
    B.sort(); B=B[:12]
    for r,da,n in((6,3,1.5),(2,.6,.5)):
        N=[]
        for _,a,fl,x,y in B:
            t=np.arange(-r,r+.1,n if n>=1 else .5); X2,Y2=np.meshgrid(x+t,y+t)
            for e in np.linspace(-da,da,7): c=cost(a+np.radians(e),fl,X2,Y2); i=c.argmin(); N.append((c[i],a+np.radians(e),fl,X2.ravel()[i],Y2.ravel()[i]))
        B=sorted(N)[:4]
    b=B[0]; return ref,dict(foto=P[ref][0],coste=round(float(b[0]),2),ang=round(float(np.degrees(b[1])%360),1),cara=int(b[2]),x=float(b[3]),y=float(b[4]))
if __name__=='__main__':
    R={}
    with ProcessPoolExecutor(10) as ex:
        for r,d in ex.map(uno,sys.argv[1:] or list(P)): R[r]=d; print(r,d,flush=True)
    json.dump(R,open('trabajo/fase1/encaje.json','w'))
    for n,(f,s) in F.items():
        im=cv2.imread(f); im=(im*.75).astype(np.uint8); cols=[(0,0,255),(0,255,0),(255,128,0),(0,255,255),(255,0,255),(255,255,0),(80,160,255)]
        for j,(r,d) in enumerate((r,d) for r,d in R.items() if d['foto']==n):
            a=np.radians(d['ang'])
            for k in [C[r]['contorno']]+C[r]['agujeros']:
                p=np.array(k)/s*[d['cara'],-1]; u=np.cos(a)*p[:,0]-np.sin(a)*p[:,1]+d['x']; v=np.sin(a)*p[:,0]+np.cos(a)*p[:,1]+d['y']; cv2.polylines(im,[np.stack([u,v],1).round().astype(int)],True,cols[j%7],2)
            cv2.putText(im,r,(int(d['x']),int(d['y'])),0,.7,cols[j%7],2)
        cv2.imwrite(f'trabajo/fase1/enc-{n}.jpg',im)
