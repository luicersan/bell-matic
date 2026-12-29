import json,cv2,numpy as np,itertools
P={q['ref']:q for q in json.load(open('datos/piezas.json',encoding='utf8'))}; C=json.load(open('datos/contornos.json',encoding='utf8')); K={frozenset((c['a'],c['b'])) for c in json.load(open('datos/contactos.json',encoding='utf8'))}; G={frozenset((c['a']['ref'],c['b']['ref'])) for c in json.load(open('datos/engranes.json',encoding='utf8'))}
e=30; N=int(36*e); px=lambda p:(np.array([N/2,N/2])+np.array(p)*[e,-e]).round().astype(int)
def tr(ref,pts):
    q=P[ref]; a=np.radians(q['giro']['valor']); R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]); return (np.array(pts)*[q['cara'],1])@R.T+np.array(q['posicion']['valor'])
def masks(ref):
    q=P[ref]; o=[]; p=q['posicion']['valor']
    if isinstance(p[0],list): return o
    for c in q['cuerpos']:
        m=np.zeros((N,N),np.uint8); t=c['tipo']; z=c['z'] if 'z' in c else None; ctr=p
        if t=='contorno':
            cv2.fillPoly(m,[px(tr(ref,C[ref]['contorno']))],1)
            for h in C[ref]['agujeros']: cv2.fillPoly(m,[px(tr(ref,h))],0)
        elif t in('engrane',):
            if 'centros' in q and c['parte'] in q['centros']: ctr=q['centros'][c['parte']]['valor']
            mo=q['modulos'][c['parte']]['valor']; r=mo*(q['dientes'][c['parte']]['valor']/2+(1 if c['parte'] not in('estrella',) else 0)); 
            ri=c.get('interior',0)
            if q['ref']=='251805' and c['parte']=='rueda' or c['parte']=='estrella': r=mo*q['dientes'][c['parte']]['valor']/2
            cv2.circle(m,tuple(int(v) for v in px(ctr)),int(r*e),1,-1)
            if ri: cv2.circle(m,tuple(int(v) for v in px(ctr)),int(np.ceil(ri*e)),0,-1)
        elif t=='disco':
            cv2.circle(m,tuple(int(v) for v in px(ctr)),int(c['radio']*e),1,-1)
            if c.get('interior'): cv2.circle(m,tuple(int(v) for v in px(ctr)),int(np.ceil(c['interior']*e)),0,-1)
        elif t=='espiral' and 'radio' in c: cv2.circle(m,tuple(int(v) for v in px(ctr)),int(c['radio']*e),1,-1)
        elif t=='anillo': cv2.circle(m,tuple(int(v) for v in px(ctr)),int(c['exterior']*e),1,-1); cv2.circle(m,tuple(int(v) for v in px(ctr)),int(14.45*e),0,-1)
        elif t=='eje':
            w=c['radio']; cv2.rectangle(m,tuple(int(v) for v in px([p[0]-c['largo']/2,p[1]+w])),tuple(int(v) for v in px([p[0]+c['largo']/2,p[1]-w])),1,-1) if 'angulo' not in c else None; z=[c['alturaEje']-w,c['alturaEje']+w]
        elif t=='sector': cv2.ellipse(m,tuple(int(v) for v in px([0,0])),(int(c['radio']*e),)*2,0,0,360,1,-1); cv2.circle(m,tuple(int(v) for v in px([0,0])),int(c['interior']*e),0,-1) if c['interior'] else 0
        else: continue
        o.append((t,z,m))
    return o
def main():
    Ms={r:masks(r) for r in P if P[r]['cuerpos'] and 'vaciado' not in P[r]}; n=0
    for a,b in itertools.combinations(Ms,2):
        if frozenset((a,b)) in K|G: continue
        for ta,za,ma in Ms[a]:
            for tb,zb,mb in Ms[b]:
                d=min(za[1],zb[1])-max(za[0],zb[0])
                if d>1e-6:
                    s=cv2.countNonZero(ma&mb)/e/e
                    if s>.03: print(f'{a} {P[a]["nombre"][:26]:26s} x {b} {P[b]["nombre"][:26]:26s} z {max(za[0],zb[0]):.2f}-{min(za[1],zb[1]):.2f} area {s:.2f}'); n+=1
    print('cruces:',n)
    for r,q in P.items():
        for t,z,m in Ms.get(r,[]):
            y,x=np.nonzero(m)
            if not len(x): continue
            R=np.hypot(x-N/2,y-N/2).max()/e
            if R>15.62 and 'sobresaleRadial' not in q: print('fuera de radio',r,round(R,2))
    def dib(caps,out,flip,orden):
        im=np.full((N,N,3),245,np.uint8); cv2.circle(im,(N//2,N//2),int(15.6*e),(120,120,120),2); rng=np.random.default_rng(4)
        L=sorted([(z[0]+z[1],r,m) for r in P if P[r]['capa'] in caps for t,z,m in masks(r) if r not in('PLATINA','195806')],key=lambda t:orden*t[0])
        for _,r,m in L:
            c=rng.integers(90,235,3); im[m>0]=(im[m>0]*.25+c*.75).astype(np.uint8); k,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); cv2.drawContours(im,k,-1,(40,40,40),1)
        if flip: im=im[::-1].copy()
        cv2.imwrite(out,im)
    dib(('minutería','alarma','corona'),'trabajo/fase1/planta-esfera.png',False,-1)
    dib(('puentes','rodaje','escape','cuerda de alarma','automático'),'trabajo/fase1/planta-puentes.png',True,1)
    dib(('puentes',),'trabajo/fase1/solo-puentes.png',True,1); dib(('calendario',),'trabajo/fase1/calendario.png',False,-1); dib(('rodaje','escape','cuerda de alarma'),'trabajo/fase1/solo-tren.png',True,1)
main()
