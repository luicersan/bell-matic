"""Contornos de los rótulos de la esfera, en mm desde el eje. Leídos sobre la foto frontal enderezada.
Cada letra es una lista de polígonos que se solapan: quien los dibuja los une."""
import re
import numpy as np

def camino(d, n=10):
    """Puntos de un camino con M, L y C."""
    p=[]
    for o,a in re.findall(r'([MLC])([^MLC]*)',d):
        v=[float(x) for x in re.findall(r'-?\d*\.?\d+',a)]; q=np.array(v).reshape(-1,2)
        if o in 'ML': p+=list(q); continue
        for i in range(0,len(q),3):
            a0=p[-1]; b,c,e=q[i:i+3]
            for t in np.linspace(0,1,n+1)[1:]: p.append((1-t)**3*a0+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*e)
    return np.array(p)

def trazo(p, w, cerrado=False):
    """Polígonos de una línea de grueso w: uno por tramo, con las esquinas en inglete."""
    p=np.asarray(p,float); p=p[np.r_[True,np.hypot(*np.diff(p,axis=0).T)>1e-6]]
    if cerrado and np.allclose(p[0],p[-1]): p=p[:-1]
    n=len(p); t=np.roll(p,-1,0)-p if cerrado else np.diff(p,axis=0); t=t/np.hypot(*t.T)[:,None]; m=np.c_[-t[:,1],t[:,0]]; lado=[]
    for i in range(n):
        a=m[i-1] if (cerrado or i>0) else m[0]; b=m[i] if (cerrado or i<n-1) else m[-1]
        s=a+b; lado.append(s/max(np.dot(s,s)/2,.5)*w/2)   # el inglete se corta en las esquinas muy cerradas
    lado=np.array(lado); k=range(n if cerrado else n-1)
    return [np.array([p[i]-lado[i],p[(i+1)%n]-lado[(i+1)%n],p[(i+1)%n]+lado[(i+1)%n],p[i]+lado[i]]) for i in k]

def barra(xa, ya, xb, yb, w):
    """Trazo recto con los extremos horizontales; w es el ancho en horizontal."""
    return [np.array([[xa-w/2,ya],[xa+w/2,ya],[xb+w/2,yb],[xb-w/2,yb]])]
def caja(x0, y0, x1, y1): return [np.array([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])]

def redondea(ps):
    r=[]
    for p in ps:
        x,y=p.T; s=np.sum(x*np.roll(y,-1)-np.roll(x,-1)*y); r.append(np.round(p if s>0 else p[::-1],3).tolist())
    return r

# ---- SEIKO: aplicado, de remates cuadrados y con la base corrida
def seiko():
    s=trazo(camino('M -2.24 6.5 C -2.5 6.71 -2.9 6.75 -3.12 6.68 C -3.54 6.55 -3.52 6.28 -3.12 6.21 L -2.42 6.12 C -2.14 6.06 -2.05 5.9 -1.86 5.72'),.21)+trazo(camino('M -3.42 5.82 C -3.2 5.7 -2.95 5.69 -2.7 5.69 L -1.8 5.71'),.21)+caja(-2.34,6.37,-2.1,6.75)+caja(-3.53,5.61,-3.29,6.06)
    e=caja(-1.96,6.55,-.44,6.75)+caja(-.68,6.36,-.44,6.75)+caja(-1.78,5.6,-1.55,6.75)+caja(-1.78,6.1,-.95,6.29)+caja(-1.12,5.96,-.88,6.42)+caja(-2.35,5.6,-.44,5.81)+caja(-.68,5.6,-.44,6.0)
    i=caja(-.27,6.55,.31,6.75)+caja(-.07,5.6,.16,6.75)+caja(-.5,5.6,1.11,5.73)+caja(-.3,5.6,1.11,5.8)
    k=caja(.51,6.55,1.13,6.75)+caja(.71,5.6,.94,6.75)+caja(1.4,6.55,2.03,6.75)+trazo([[.84,6.0],[1.76,6.66]],.23)+trazo([[1.24,6.27],[1.84,5.68]],.23)+caja(1.44,5.6,2.4,5.77)
    o=trazo(camino('M 2.77 6.69 C 3.15 6.69 3.39 6.48 3.39 6.18 C 3.39 5.87 3.15 5.66 2.77 5.66 C 2.39 5.66 2.15 5.87 2.15 6.18 C 2.15 6.48 2.39 6.69 2.77 6.69',14),.21,True)
    return redondea(s+e+i+k+o)

# ---- BELL-MATIC: cursiva ancha, con los palos gruesos y los travesaños finos
def bellmatic():
    H,V,T,Y,INCL=.71,.21,.115,-4.9,.18; r=[]
    def pon(x0,ps): r.extend([np.c_[p[:,0]+x0+INCL*p[:,1],p[:,1]+Y] for p in ps])
    palo=caja(0,0,V,H); arriba,medio,abajo=H-T,.303,0
    def lobulo(x,y0,y1): return trazo(camino(f'M .5 {y1} L .62 {y1} C {x} {y1} {x} {y0} .62 {y0} L .5 {y0}'),T)
    pon(-3.905,palo+caja(0,arriba,.62,H)+caja(0,medio,.62,medio+T)+caja(0,0,.62,T)+lobulo(.9,.36,H-T/2)+lobulo(.8,.36,H-T/2)+lobulo(.95,T/2,.36)+lobulo(.84,T/2,.36))
    pon(-2.86,palo+caja(0,arriba,.75,H)+caja(0,medio,.7,medio+T)+caja(0,0,.75,T))
    for x in (-1.967,-1.166): pon(x,palo+caja(0,0,.735,T))
    pon(0,caja(-.48,.32,-.075,.49))
    pon(.065,barra(.075,0,.13,H,.13)+barra(.43,0,.2,H,.2)+barra(.43,0,.8,H,.15)+barra(.92,0,.9,H,.22))
    pon(1.086,barra(.075,0,.41,H,.15)+barra(.73,0,.47,H,.23)+caja(.2,.16,.66,.26))
    pon(0,caja(1.79,arriba,2.48,H)+caja(2.01,0,2.22,H)+caja(2.515,0,2.725,H))
    for x in (.02,.1): pon(2.89,trazo(camino(f'M .85 .5 C .8 .63 .68 .66 .5 .66 C .2 .66 {x+.04} .54 {x+.04} .355 C {x+.04} .17 .2 .05 .5 .05 C .68 .05 .82 .1 .86 .23'),.125))
    return redondea(r)

# ---- Letra fina, en una caja de lado 1 que se estira a su sitio
FINA={'1':['M .5 0 L .5 1'],'7':['M 0 1 L 1 1 L .38 0'],'J':['M 1 1 L 1 .4 C 1 -.13 .1 -.13 0 .3'],'E':['M 1 1 L 0 1 L 0 0 L 1 0','M 0 .5 L .9 .5'],'W':['M 0 1 L .28 0 L .5 1 L .72 0 L 1 1'],'L':['M 0 1 L 0 0 L 1 0'],
 'S':['M .96 .76 C .9 1 .7 1 .5 1 C .15 1 .02 .92 .02 .74 C .02 .5 .35 .54 .5 .51 C .8 .47 1 .46 1 .25 C 1 .05 .8 0 .5 0 C .2 0 .06 .04 0 .24'],'A':['M 0 0 L .5 1 L 1 0','M .2 .33 L .8 .33'],'P':['M 0 0 L 0 1 L .6 1 C 1.13 1 1.13 .42 .6 .42 L 0 .42'],'N':['M 0 0 L 0 1 L 1 0 L 1 1'],
 '4':['M .75 0 L .75 1 L 0 .3 L 1.05 .3'],'0':['M .5 1 C 1.17 1 1.17 0 .5 0 C -.17 0 -.17 1 .5 1'],'6':['M .9 .95 C .25 1.05 0 .65 0 .33 C 0 -.11 1 -.11 1 .3 C 1 .68 .15 .68 .03 .38'],'8':['M .5 .53 C .02 .53 .02 1 .5 1 C .98 1 .98 .53 .5 .53','M .5 .53 C -.17 .53 -.17 0 .5 0 C 1.17 0 1.17 .53 .5 .53'],'T':['M 0 1 L 1 1','M .5 1 L .5 0'],'-':['M 0 .5 L 1 .5']}
def fina(ch, w, h, g):
    r=[]
    for d in FINA[ch]:
        p=camino(d); r+=trazo(np.c_[g/2+p[:,0]*(w-g),g/2+p[:,1]*(h-g)],g)
    return r
def joyas():
    y,h,g=-5.925,.565,.11; r=[]
    for ch,a,b in [('1',-2.9,-2.78),('7',-2.54,-1.99),('J',-1.775,-1.265),('E',-1.01,-.458),('W',-.266,.535),('E',.75,1.3),('L',1.533,2.096),('S',2.212,2.85)]: r+=[p+[a,y] for p in fina(ch,b-a,h,g)]
    return redondea(r)
def arco(letras, R=12.5, h=.35, w=.31, g=.08):
    """Letras de pie sobre un arco, con la cabeza hacia el eje. Ángulos en grados desde las 6, positivos hacia las 9."""
    r=[]
    for ch,ang in letras:
        a=np.radians(ang); c,s=np.cos(a),np.sin(a); ww=w*.7 if ch=='-' else w
        for p in fina(ch,ww,h,g): x,y=p[:,0]-ww/2,p[:,1]-R; r.append(np.c_[c*x+s*y,-s*x+c*y])
    return redondea(r)
def japan(): return arco(zip('JAPAN4006',(22.3,20.5,18.7,16.9,15.1,12.4,10.6,8.8,7.0)))
def referencia(): return arco(zip('-7080T',(-6.7,-8.2,-9.9,-11.6,-13.3,-15.0)))

# ---- Emblemas
def emblema():
    m=[(645,978),(660,957),(703,914),(718,906),(770,906),(768,920),(752,938),(757,950),(800,964)]; c=np.array([734.,981.]); m=np.array(m,float); p=np.r_[m,2*c-m]
    return redondea([np.c_[p[:,0]/172.3-4.3,-3.8-(p[:,1]-475)/172.3]])[0]
def llama():
    f=lambda d: np.array([[x/330+2.3,12-y/330] for x,y in camino(d)])
    return redondea(trazo(f('M 317 150 C 316 195 300 210 285 220 C 235 245 235 262 250 290 C 260 315 270 322 288 335'),.055)+trazo(f('M 350 228 C 356 290 350 330 325 362 C 312 376 303 382 288 392'),.075))
