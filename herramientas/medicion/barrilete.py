"""Dientes del barrilete 205805 en tres fotos reales, con parte del borde tapado.
Las posiciones son los fondos de los huecos leídos en las tiras desenrolladas (x, y en px de tira; 4 filas de 1800 × 220).
El centro y la elipse salen SOLO de la forma del borde; los huecos se usan después, para contar.
Se comparan tres modelos: borde; borde + descentrado residual por perspectiva; y descentrado libre sin usar el borde."""
import numpy as np
from scipy.optimize import least_squares
V={ # nombre: (radio usado en la tira, a0, abarcado, elipse, [(primer índice, fila, xs, ys)])
 'jpm16 (27 rubíes)':(268,-70,285,False,[(0,0,[45,170,310,435,580,713,850,985,1120,1250,1382,1512,1645],[180,181,178,174,173,172,170,166,162,158,152,150,146]),
   (42,3,[35,162,290,415,542,670,797,925,1055,1183,1315,1447,1575],[112,113,114,116,118,122,128,132,138,142,146,150,154])]),
 'jpm20 (27 rubíes)':(268,-225,290,False,[(0,0,[110,232,357,480,600,725,847,970,1092,1215,1345,1470],[113,113,115,119,123,127,131,136,146,148,150,155]),
   (35,2,[1085,1215,1350,1477,1600,1722],[163,155,150,146,143,141]),(41,3,[50,173,300,422,543,667,790],[136,128,125,122,121,121,119])]),
 'blue18 (17 rubíes)':(213,-20,235,True,[(0,0,[105,262,410,560,710,857,1007,1155,1308,1460,1612,1773],[77,81,84,86,88,91,95,98,102,107,112,118]),
   (12,1,[130,290,457,622,787,957,1127,1299,1470,1645],[127,134,139,144,151,155,158,162,162,162]),
   (22,2,[17,187,360,530,697,863,1027,1187,1345,1500,1655],[160,157,151,146,140,134,126,117,108,102,94]),
   (33,3,[10,155,305,452,597,742,888,1030,1180,1328],[86,80,75,71,66,65,64,62,62,62])]),
}
for nom,(R,a0,sp,elip,F) in V.items():
    k=np.concatenate([i+np.arange(len(x)) for i,_,x,_ in F]).astype(float)
    t=np.radians(np.concatenate([a0+(f*1800+np.array(x))/7200*sp for _,f,x,_ in F])); r=R*(1.06-.20*np.concatenate([y for *_,y in F])/220)
    P=np.c_[r*np.cos(t),r*np.sin(t)]
    def borde(p):
        d=P-p[:2]; c,s=np.cos(p[4]),np.sin(p[4]); return np.hypot((c*d[:,0]+s*d[:,1])/p[2],(-s*d[:,0]+c*d[:,1])/p[3])
    f=(lambda p:(borde(p)-1)*p[2]) if elip else (lambda p:np.r_[(borde(p)-1)*p[2],(p[2]-p[3])*100,p[4]*100])
    p=min((least_squares(f,[0,0,R*.93,R*.93*q,b],loss='soft_l1',f_scale=.5) for q in(1,.93) for b in(0,.8,1.6)),key=lambda s:s.cost).x
    d=P-p[:2]; c,s=np.cos(p[4]),np.sin(p[4]); th=np.arctan2((-s*d[:,0]+c*d[:,1])/p[3],(c*d[:,0]+s*d[:,1])/p[2])
    th=th-th[0]; th+=2*np.pi*np.round((t-t[0]-th)/(2*np.pi)); e=np.median(abs((borde(p)-1)*p[2]))
    print(f'{nom}: centro ({p[0]:+.1f},{p[1]:+.1f}) ejes {max(p[2:4]):.1f}/{min(p[2:4]):.1f} px, borde ±{e:.2f} px')
    for m,base in(('borde',[np.ones_like(t)]),('borde + perspectiva',[np.ones_like(t),np.cos(t),np.sin(t)])):
        A=np.c_[tuple(base)+(k,)]; q,*_=np.linalg.lstsq(A,th,rcond=None); o=[]
        for N in(69,70,71,72): z=th-k*2*np.pi/N; B=np.c_[tuple(base)]; o.append(f'{N}: {np.degrees(np.sqrt(np.mean((z-B@np.linalg.lstsq(B,z,rcond=None)[0])**2))):.2f}°')
        print(f'   {m:20s} N={2*np.pi/q[-1]:.2f}   error con N fijo  {"  ".join(o)}'+(f'   descentrado residual {np.degrees(np.hypot(q[1],q[2])):.2f}°' if len(base)>1 else ''))
