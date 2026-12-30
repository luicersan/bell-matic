"""Vuelca las mediciones de la fase 1 a datos/*.json. Ejes: x hacia las 3 (corona), y hacia las 12, vistos desde la esfera; z=0 lado esfera, 7,15 lado rotor."""
import json,os,subprocess,sys,numpy as np
import letras
if subprocess.run(['git','tag','-l','base-juez*'],capture_output=True).stdout.strip() and '--forzar' not in sys.argv:
    sys.exit('datos/ está congelada por una etiqueta base-juez. No se ha escrito nada.')
os.makedirs('trabajo/fase1',exist_ok=True)
C=json.load(open('herramientas/contornos-catalogo.json'))
dd=lambda px,py:np.array([(px-846)*.02232,-(py-660)*.02232])           # n123, lado esfera
cc=lambda px,py:np.array([(px-783)*.02449,(py-695)*.02449])            # n108, tren
def bb(px,py): t=np.radians(62.4); x,y=(px-796)*.0247,(py-803)*.0247; return np.array([np.cos(t)*x-np.sin(t)*y,np.sin(t)*x+np.cos(t)*y])  # n104
def aa(px,py): t=np.radians(81.9); x,y=(px-752)*.0564,(py-513)*.0564; return np.array([np.cos(t)*x-np.sin(t)*y,np.sin(t)*x+np.cos(t)*y])  # jpm 11
def red(v): return [red(q) for q in v] if isinstance(v,(list,tuple)) else round(float(v),3)
def D(v,c,f,m=None,n=None):
    if isinstance(v,np.ndarray): v=v.tolist()
    if isinstance(v,(list,tuple)): v=red(v)
    elif isinstance(v,float): v=round(v,4)
    d=dict(valor=v,certeza=c,fuente=f)
    if m is not None: d['margen']=m
    if n: d['nota']=n
    return d
doc,med,ded,est=('documentado','medido','deducido','estimado')
EST='criterio'
# ---- ejes: cada rueda se coloca en la direccion medida y a la distancia exacta que piden sus dientes
u=lambda v:v/np.linalg.norm(v)
def junto(base,ref,a): return np.round(base+u(ref-base)*a,3)
O=np.zeros(2)
M=dict(centro=.0976,barrilete=.1785,tercera=.1095,segundos=.0838,horas=.162,minutera=.1298,desb=.131,ajuste=.2031,rochete=.180,alarma=.1504,alarma2=.1055)
A={}
A['tercera']=junto(O,cc(914,594),M['tercera']*37)
M['centro']=round(np.linalg.norm(A['tercera'])*2/83,5)
A['escape']=junto(O,cc(625,650),M['segundos']*48)
A['barrilete']=junto(O,cc(905,960),M['barrilete']*40)
A['trans']=junto(A['barrilete'],bb(1028,602),M['rochete']*30.5)
A['arbolal']=np.round(cc(900,370),3)
A['interal']=junto(A['arbolal'],bb(764,420),M['alarma']*40)
A['coronaal']=junto(A['interal'],bb(951,485),M['alarma']*32.5)
A['r934']=junto(A['arbolal'],bb(517,712),M['alarma']*27.5)
A['estrella']=junto(A['r934'],dd(737,1060),M['alarma2']*22.5)
A['minutera']=junto(O,dd(911,812),M['minutera']*27.5); M['horas']=round(np.linalg.norm(A['minutera'])/22,5)
A['r957']=junto(A['minutera'],dd(1075,785),M['minutera']*28)
_v,_c,_s=A['r957']-A['minutera'],np.cos(np.radians(3.2)),np.sin(np.radians(3.2)); A['r957']=A['minutera']+[_c*_v[0]-_s*_v[1],_s*_v[0]+_c*_v[1]]  # 0,2 mm más arriba: la de ajuste, en la báscula, no puede rozar la minutera
A['i820']=junto(O,dd(749,531),M['horas']*23); A['i817']=junto(A['i820'],dd(712,430),M['horas']*14)
A['r867']=junto(A['i817'],np.array([.15,6.06]),M['horas']*20)
A['i954']=junto(O,dd(437,682),M['ajuste']*45)
A['i950']=junto(O,dd(1035,580),M['desb']*35)
A['r281']=np.round(dd(1132,655),3)
def corte(p,r,q,s,cerca):
    v=q-p; d=np.linalg.norm(v); a=(d*d+r*r-s*s)/(2*d); h=np.sqrt(max(0,r*r-a*a)); b=p+v/d*a; n=np.array([-v[1],v[0]])/d
    return np.round(min((b+n*h,b-n*h),key=lambda x:np.linalg.norm(x-cerca)),3)
A['r803']=corte(A['i950'],M['desb']*14.5,A['r281'],M['desb']*17.5,dd(1036,668))
A['conex']=corte(O,M['desb']*44,A['i954'],M['desb']*26.5,np.array([-5.7,-1.5]))
A['volante']=np.round((cc(437,838)+bb(757,1170))/2,3); A['ancora']=np.round((cc(540,745)+bb(718,1042))/2,3)
ME={'tercera':'jpm16+jpm20','escape':'jpm16+jpm20','barrilete':'jpm16+jpm12','trans':'jpm12','arbolal':'jpm16+jpm12','interal':'jpm12+jpm30','coronaal':'jpm12+jpm30','r934':'jpm12+jpm15','estrella':'jpm22','minutera':'jpm22','r957':'jpm22','i820':'jpm22+jpm09','i817':'jpm22+jpm09','r867':'jpm24','i954':'jpm22','i950':'jpm22+jpm24','r281':'jpm22','r803':'jpm22','volante':'jpm16+jpm12','ancora':'jpm16+jpm12'}
pos=lambda k:D(A[k],med,ME[k],.15,'Dirección medida; distancia ajustada a los dientes')
eje=D([0,0],doc,'guia','' or None,'Eje central del calibre')
P=[]
def pieza(ref,nombre,orig,funcion,capa,p,z,cuerpos,dientes={},modulos={},med_=None,giro=None,cara=1,n=1,extra={}):
    o=C.get(ref); 
    if med_ is None and o:
        c2=ref.startswith('022') or ref in('390805','023968')
        med_=dict(ancho=D(o['ancho'],med,f"guia-p{o['pag']}",.05 if c2 else .1),alto=D(o['alto'],med,f"guia-p{o['pag']}",.05 if c2 else .1))
    q=dict(ref=ref,nombre=nombre,nombreOriginal=D(orig,doc,'guia-p23'),funcion=D(funcion,doc if capa in('alarma','cuerda de alarma','calendario','corona') else ded,'guia',None,None if capa in('alarma','cuerda de alarma','calendario','corona') else 'Deducida del nombre oficial y del funcionamiento descrito'),capa=capa,cantidad=n,posicion=p,giro=giro or D(0,est,EST,None,'Pieza de revolución o de fase libre'),cara=cara,
        medidas=med_ or {},altura=D(z,est,EST,.3,'Sin fuente de alturas: elegida para que encaje'),cuerpos=cuerpos)
    if dientes: q['dientes']=dientes; q['modulos']=modulos
    q.update(extra); P.append(q); return q
E=lambda parte,a,b,ri=0:dict(tipo='engrane',parte=parte,**({'interior':ri} if ri else {}),z=[a,b]); K=lambda r,a,b,ri=0,**k:dict(tipo='disco',radio=r,**({'interior':ri} if ri else {}),z=[a,b],**k); L=lambda a,b,**k:dict(tipo='contorno',z=[a,b],**k)
TIJA=3.5  # altura del eje de la corona
X=lambda r,h,largo,des=0,ri=0,**k:dict(tipo='eje',radio=r,**({'interior':ri} if ri else {}),largo=round(largo,3),desfase=round(des,3),alturaEje=h,**k)  # eje horizontal
AGU=lambda v:dict(origen=D(v,med,'guia-p18+guia-p19',.1,'Punto del contorno del catálogo que va en la posición de la pieza: su agujero o pivote'))
mod=lambda m,f='dientes y distancia entre ejes':D(m,ded,f,.004)
T='jpm'
PM=np.array([-.38,-11.91]); GM=-3.5  # eje del martillo (jpm22) y centro de su oscilación, en grados desde la postura de la foto
def rota(p,g): g=np.radians(g); return np.array([np.cos(g)*p[0]-np.sin(g)*p[1],np.sin(g)*p[0]+np.cos(g)*p[1]])
_cp=np.degrees(np.arctan2(*(PM-A['estrella'])[::-1]))
PAL=[(PM+rota(A['estrella']+2.4*np.array([np.cos(np.radians(_cp+k)),np.sin(np.radians(_cp+k))])-PM,-GM)).round(3).tolist() for k in(27,-27)]
BRA=[[-.45,-10.75],[-2.55,-12.35]]  # donde cada paleta se une al cuerpo
TETON=[-5.72,-7.12]  # tetón que entra en la ranura de la palanca de desconexión
# Ajustes calculados con herramientas/ajusta-mecanismos.ts para que cada pareja se toque sin atravesarse
GPAS,GDEDO=215.4,-79.4          # pasador y dedo de fecha a las 0:00
FFE,FDI=7.0,6.2                   # primer diente del disco de fecha y de la estrella del día
CERR,CORR,BASC=-5.15,-22,15.70      # cerrojo dentro, corrector a fondo, báscula en «hora»
GPIC=48.1; TRF,TRD=-9.5,-8                   # lo que ceden los trinquetes de fecha y de día
# ---- platina y puentes (vaciado automatico alrededor de lo que contienen)
TORRE=bb(452,1160).round(3).tolist()  # columna de la platina bajo el muelle sonoro
Pl=dict(vaciado=D(.08,est,EST,None,'La platina y los puentes se vacían con esta holgura alrededor de toda pieza que ocupa su altura'))
pieza('PLATINA','Platina principal','Main plate','Soporta todo el mecanismo','platina',eje,[1.5,3.6],[K(15.6,1.5,3.6),K(1.7,3.6,4.55,centro=TORRE),K(4.75,3.6,4.0,4.3,centro=A['arbolal'].tolist())],med_=dict(diametro=D(31.2,doc,'guia-p22')),extra=dict(**Pl,sinReferencia=True))
P[-1]['nombreOriginal']=D('Main plate',ded,'guia','' or None,'No figura en la lista: no se vendía suelta')
def dos(ref,a,b,pa,pb,cara):
    a,b=np.array(a,float),np.array(b,float); a2,b2=a*[cara,1],b*[cara,1]; v,w=b2-a2,pb-pa; g=np.arctan2(w[1],w[0])-np.arctan2(v[1],v[0]); R=np.array([[np.cos(g),-np.sin(g)],[np.sin(g),np.cos(g)]])
    t=(pa+pb)/2-R@((a2+b2)/2); return np.round(t,3),round(float(np.degrees(g)%360),1),cara,round(float(np.linalg.norm(w)/np.linalg.norm(v)),3)
def auto(ref,ang,cara,x,y): return np.round(dd(x,y),3),round(-ang%360,1),cara,1.0
G={ # ref:(pos,giro,cara,escala de control)
 '883805':dos('',(-8.5,-1.5),(-3.5,-1.5),dd(370,341),dd(598,363),1),'880805':dos('',(-2.25,-.3),(3.5,-.5),dd(1254,297),dd(1062,438),1),
 '936805':auto('',208.8,-1,649.5,1162),'942805':auto('',130,1,1221.5,1080),'947805':auto('',91.2,1,1436.5,556.5),
 '945805':dos('',(5.9,-1.6),(-5.9,.5),dd(628,920),dd(925,493),-1),'946805':dos('',(1.9,.1),(4.1,0),dd(918,1040),dd(990,1107),1),
 '388805':dos('',(3.8,-2.6),(4.8,2.6),dd(1160,857),dd(1360,990),1),'943805':dos('',(5.5,.6),(-1.1,1.5),dd(1440,828),dd(1478,527),1),
 '803805':dos('',(.2,-.5),(-2.1,-1.2),dd(1132,655),dd(1160,547),-1),'855805':dos('',(-3.2,-1.6),(4.1,2.4),dd(1232,425),dd(1515,655),1),
 '112806':dos('',(-3.95,4.94),(.74,4.8),A['interal'],A['coronaal'],-1),
 '171805':dos('',(-4.5,.5),(5.5,2.3),A['volante'],A['volante']+bb(1165,1250)-bb(757,1170),-1),
 '161805':dos('',(2.1,2.2),(-4.1,-1.6),bb(868,1095),bb(583,1165),-1),'941805':dos('',(-8.9,-8.0),(-8.3,-11.8),bb(452,1160),bb(520,1312),-1),
 '122805':dos('',(-2.3,-2.7),(2.1,3.0),cc(712,500),cc(975,650),-1),'934805':dos('',(2.8,-1.1),(0,.5),bb(495,840),A['r934'],1),
 '191805':dos('',(.1,-2.2),(8.7,-6.6),O,aa(898,604),-1),'808805':dos('',(0,.2),(-4.5,-.1),O,np.array([-2.1,3.95]),1)}
G['941805']=(np.round(G['941805'][0]+[.34,.125],3),*G['941805'][1:])  # 0,36 mm hacia dentro, en su margen: libra el retén del anillo
for r,g in G.items(): print(r,g)
json.dump({r:[g[0].tolist(),g[1],g[2]] for r,g in G.items()},open('trabajo/fase1/colocacion.json','w'))
def lev(ref,nombre,orig,f,capa,z,foto,m=.3,cz=med,**k):
    p,g,c,s=G[ref]; return pieza(ref,nombre,orig,f,capa,D(p,cz,foto,m,f'Contorno del catálogo encajado en la foto; escala de control {s}'),z,k.pop('cuerpos',[L(*z)]),giro=D(g,cz,foto,3.0),cara=c,**k)
lev('112806','Puente de barrilete y rodaje','Barrel & train-wheel bridge','Sujeta por arriba el barrilete, la tercera, la segundera, el escape y la cuerda de alarma. Propio del 17 rubíes','puentes',[4.92,5.34],'jpm12',.4,cuerpos=[L(4.92,5.34),K(.85,5.34,5.6,centro=A['interal'].tolist())],extra=dict(**Pl,propiaDel17=True))
lev('122805','Puente de la rueda de centro','Center wheel bridge','Sujeta por arriba la rueda de centro; el muelle de alarma apoya en su costado','puentes',[3.62,3.97],'jpm16',extra=Pl)
lev('161805','Puente del áncora','Pallet cock','Sujeta por arriba el áncora','puentes',[3.75,4.1],'jpm12',extra=Pl)
lev('171805','Puente del volante','Balance cock','Sujeta por arriba el volante; lleva la escala F-S','puentes',[5.75,6.08],'jpm12',extra=Pl,cuerpos=[L(5.75,6.08),L(3.6,5.75,recorte=[*bb(1042,1272).round(3).tolist(),1.7])])
lev('191805','Armazón del automático','Framework for automatic device','Lleva el rodamiento del rotor y el rubí superior de la rueda de transmisión','automático',[6.0,6.24],'jpm11',extra=Pl,cuerpos=[L(6.0,6.24)]+[L(5.34,6.0,recorte=[*aa(*q).round(3).tolist(),1.2]) for q in((684,365),(590,571),(898,604))])
pieza('195806','Platina de calendario','Calendar plate','Cubre la minutería y sirve de base al calendario. Propia del 17 rubíes: sin 6 rubíes de apoyo del disco','calendario',D([0,0],ded,'guia-p22',.3,'Concéntrica'),[.7,1.45],[L(.7,1.45)],giro=D(270,ded,'guia-p22+jpm24',3.0,'El alojamiento de la 867 coincide con su eje'),extra=dict(**Pl,propiaDel17=True))
# ---- rodaje
Z=lambda n,c,f,m=None,nota=None:D(n,c,f,m,nota)
R31='Relación 60:1 con las demás ruedas ya contadas: solución única'
pieza('205805','Barrilete completo','Complete barrel with arbor','Contiene el muelle real y mueve la rueda de centro','rodaje',pos('barrilete'),[3.0,4.35],[E('rueda',3.02,3.36,5.28),K(5.28,3.02,3.18,.78),K(6.1,3.36,4.17,5.28),K(6.1,4.17,4.35,.78)],dict(rueda=Z(70,med,'jpm16+jpm20+blue18',0,'Contado con el centro sacado del borde: 69,96, 70,04 y 69,93. El catálogo da 71')),dict(rueda=mod(M['barrilete'])))
pieza('213805','Árbol del barrilete','Barrel arbor','Enrolla el muelle por dentro; lo gira el rochete','rodaje',pos('barrilete'),[2.6,5.62],[K(.75,2.6,3.9),K(.75,3.9,5.62,.345)])
pieza('401805','Muelle real','Mainspring with slipping attachment','Almacena la energía de la marcha; patina al llenarse','rodaje',pos('barrilete'),[3.2,4.15],[dict(tipo='espiral',z=[3.2,4.15],radio=5.25,interior=.9,vueltas=20.9,grosor=.12)],med_=dict(ancho=D(.95,doc,'ranfft',None,'Una sola fuente'),grosor=D(.12,doc,'ranfft'),largo=D(400,doc,'ranfft'),diametroBarrilete=D(10.5,doc,'ranfft')))
pieza('224805','Rueda y piñón de centro','Center wheel & pinion with cannon pinion','Da una vuelta por hora y lleva el minutero','rodaje',eje,[2.75,3.62],[E('rueda',2.75,2.87,.32),E('pinon',2.92,3.55,.32),K(.55,-1.0,2.75,.32),K(.6,2.75,2.92,.32),K(.4,3.55,3.97,.32)],dict(rueda=Z(75,ded,'relacion-60+b7021-20+blue19',None,R31+'. Medido por fase en dos arcos: 75 ± 4'),pinon=Z(10,ded,'guia-p18+jpm16',1,'Contado en el catálogo; lo confirma la distancia barrilete-centro')),dict(rueda=mod(M['centro']),pinon=mod(M['barrilete'])),extra=dict(sobresale=D(1.0,est,EST,None,'El tubo asoma por la esfera para llevar la aguja')))
pieza('225805','Piñón de cañón','Cannon pinion','Lleva el minutero y mueve la minutería; roza sobre el centro para poner la hora','minutería',eje,[-1.3,1.82],[E('pinon',1.5,1.8,.57),K(.85,-1.3,1.5,.57)],dict(pinon=Z(15,med,'jpm08+relacion-12',0,'Una foto y la relación 12:1')),dict(pinon=mod(M['minutera'])),extra=dict(sobresale=D(1.3,est,EST)))
pieza('231660','Rueda y piñón de tercera','Third wheel & pinion','Transmite del centro a la segundera','rodaje',pos('tercera'),[2.4,5.1],[E('pinon',2.7,2.95),K(.28,2.95,4.4),E('rueda',4.42,4.54),K(.12,4.54,5.1),K(.12,2.4,2.7)],dict(rueda=Z(64,med,'jpm16+jpm20',0,'Un tramo tapado en cada foto'),pinon=Z(8,med,'jpm16+jpm20',0)),dict(rueda=mod(M['tercera']),pinon=mod(M['centro'])))
pieza('241805','Rueda y piñón de segundos','Sweep second wheel & pinion','Da una vuelta por minuto y lleva el segundero central','rodaje',eje,[-1.8,5.1],[K(.13,-1.8,4.36),E('pinon',4.36,4.62),K(.3,4.62,4.68),E('rueda',4.68,4.8),K(.12,4.8,5.1)],dict(rueda=Z(88,ded,'jpm16+jpm20+alternancias',None,'Medido 88 ± 1; 88 es el único valor que da 19.800 con escape de 15'),pinon=Z(10,ded,'relacion-60',None,R31)),dict(rueda=mod(M['segundos']),pinon=mod(M['tercera'])),extra=dict(sobresale=D(1.8,est,EST)))
pieza('251805','Rueda y piñón de escape','Escape wheel & pinion','Entrega la energía al áncora diente a diente','escape',pos('escape'),[2.6,5.1],[E('rueda',3.25,3.37),K(.3,3.37,3.42),E('pinon',3.42,4.9),K(.1,4.9,5.1),K(.1,2.35,3.25)],dict(rueda=Z(15,med,'jpm16+guia-p18+alternancias',0),pinon=Z(8,ded,'alternancias',None,'Con 88 ± 1 y escape de 15, solo vale 8')),dict(rueda=D(.38,ded,'guia-p18',.02,'Diámetro exterior / dientes'),pinon=mod(M['segundos'])))
pieza('301660','Áncora con paletas','Jewelled pallet fork & staff','Frena y suelta la rueda de escape, e impulsa el volante','escape',pos('ancora'),[3.2,3.7],[L(3.22,3.4,muesca=[2.5,.4],taladros=[[*A['volante'].tolist(),.54]]),K(.22,3.08,3.6),K(.07,2.9,3.08),K(.07,3.6,3.95)],giro=D(137,ded,'jpm16+jpm12',2,'El brazo apunta del eje del áncora al del volante; ajustado 0,3° para que las dos paletas trabajen igual'),extra=dict(origen=D([-1.12,.15],est,'guia-p18',.2,'El catálogo no deja ver el eje: se toma el cruce de los brazos'),oscila=D(7.5,est,EST,2,'Grados a cada lado del centro: con menos, las paletas atraviesan los dientes del escape')))
pieza('310470','Volante completo con pitón','Balance complete with stud','Oscila a 19.800 alternancias por hora: es el que mide el tiempo','escape',pos('volante'),[4.95,5.72],[K(5.59,4.95,5.4,5.2),dict(tipo='brazo',ancho=.7,largo=10.5,interior=.3,z=[5.1,5.3]),K(.7,5.1,5.3,.3),dict(tipo='espiral',radio=2.6,interior=.5,vueltas=12,grosor=.04,z=[5.36,5.48]),K(.52,5.3,5.48,.3)],med_=dict(diametro=D(11.17,med,'guia-p18',.1)))
pieza('315470','Eje del volante','Balance staff','Eje sobre el que oscila el volante','escape',pos('volante'),[3.0,5.74],[K(.06,3.0,3.16),K(.2,3.16,3.45),K(.3,3.45,5.56),K(.06,5.56,5.74)])
pieza('331610','Platillo con elipse','Roller with jewel','Recibe el impulso del áncora','escape',pos('volante'),[3.2,3.72],[K(.9,3.48,3.72,.3),dict(tipo='disco',radio=.13,z=[3.2,3.48],centro=(A['volante']+.58*u(A['ancora']-A['volante'])).round(3).tolist(),rubi=True)])
pieza('341805','Raqueta','Regulator','Adelanta o atrasa variando el largo útil de la espiral','escape',pos('volante'),[6.09,6.15],[L(6.09,6.15)],giro=D(200,est,EST),extra=AGU([1.1,.03]))
pieza('345470','Portapitón','Stud holder','Sujeta el extremo exterior de la espiral','escape',pos('volante'),[6.16,6.22],[L(6.16,6.22)],giro=D(105.3,med,'jpm12',5,'Su brazo llega al tornillo del pitón'),extra=AGU([1.13,0]))
PAS=(A['r867']+1.62*np.array([np.cos(np.radians(GPAS)),np.sin(np.radians(GPAS))])).round(3).tolist()  # pasador de día y fecha: 1,71 mm en jpm24 y 1,53 en blue27
SUBE,RAMPA=.1,10  # mm que sube la rueda de horas y grados en los que su rampa la devuelve
SAL,HUE=[],[]
for i,rc in enumerate((1.5,1.95,2.4)):
    a=60+120*i  # tres radios distintos: solo casan una vez cada 12 h
    for k in range(5): SAL.append(dict(tipo='arco',radio=rc+.15,interior=rc-.15,angulos=[a-RAMPA*(k+1)/5,a+4],z=[round(.98+SUBE*k/5,3),round(.98+SUBE*(k+1)/5,3) if k<4 else 1.18],gira=True))
    HUE.append([round(rc+.2,3),round(rc-.2,3),a-RAMPA-.2,a+4.2])
PICO=(A['barrilete']+4.5*np.array([np.cos(np.radians(GPIC)),np.sin(np.radians(GPIC))])).round(3).tolist()  # diente del trinquete, en un hueco del rochete; jpm12: el brazo pasa por debajo y asoma al final
UNA=[5.21,5.41]  # punta del corrector que baja hasta el disco de fecha: estimada
ESD=[-2.3,3.68]; TDP=[1.83,-1.97]; MD=round(float(np.hypot(*ESD))*2/23,4)  # eje de la estrella del día, punta de su trinquete y módulo de la pareja
# ---- mineteria y calendario
pieza('261805','Rueda minutera','Minute wheel','Reduce del minutero a la hora','minutería',pos('minutera'),[1.0,1.76],[E('rueda',1.56,1.76),E('pinon',1.05,1.54)],dict(rueda=Z(40,med,'jpm08+relacion-12',0,'Una foto y la relación 12:1'),pinon=Z(8,med,'jpm08+relacion-12',0,'Una foto y la relación 12:1')),dict(rueda=mod(M['minutera']),pinon=mod(M['horas'])))
pieza('271805','Rueda de horas','Hour wheel','Lleva la aguja horaria; sus tres salientes caen en los huecos de la rueda de desbloqueo a la hora de la alarma','minutería',eje,[-.9,1.38],[E('rueda',1.18,1.38,.9),K(1.15,-.9,1.18,.9)]+SAL,dict(rueda=Z(36,med,'jpm09+guia-p18+relacion-12',0,'Y la relación 12:1')),dict(rueda=mod(M['horas'])),extra=dict(sobresale=D(.9,est,EST),alza=D(SUBE,est,EST,None,'Se desplaza hacia la esfera al caer los salientes')))
pieza('957805','Rueda intermedia de minutería','Intermediate minute wheel','Une la puesta en hora con la minutera','minutería',pos('r957'),[1.56,1.76],[E('rueda',1.56,1.76)],dict(rueda=Z(16,est,'guia-p18',1,'Solo catálogo; rueda loca: no altera ninguna relación')),dict(rueda=mod(M['minutera'])))
pieza('820805','Intermedia conductora de fecha','Intermediate date driving wheel','Toma el giro de la rueda de horas','calendario',pos('i820'),[1.18,1.38],[E('rueda',1.18,1.38)],dict(rueda=Z(10,med,'jpm09+jpm08',0,'Rueda loca')),dict(rueda=mod(M['horas'])))
pieza('817805','Intermedia de fecha','Intermediate date wheel','Reduce a la mitad de la rueda de horas','calendario',pos('i817'),[.96,1.38],[E('rueda',1.18,1.38),E('pinon',.96,1.16)],dict(rueda=Z(18,med,'jpm09+jpm08',0),pinon=Z(8,med,'jpm09+jpm24',0)),dict(rueda=mod(M['horas']),pinon=mod(M['horas'])))
pieza('867805','Rueda conductora de día y fecha','Day & date driving wheel','Da una vuelta en 24 horas y empuja el dedo de fecha y el día','calendario',pos('r867'),[.7,1.14],[E('rueda',1.0,1.14,.28),K(1.0,.7,1.0,.28),K(.48,.5,.7,.28),K(.14,.11,1.0,centro=PAS,gira=True)],dict(rueda=Z(32,med,'jpm24+vuelta-24h',0,'Tres dientes tapados; lo confirma la vuelta en 24 h')),dict(rueda=mod(M['horas'])))
pieza('556805','Dedo de fecha','Date finger','Salta y avanza el disco de fecha hacia medianoche','calendario',pos('r867'),[.46,.62],[L(.51,.62)],giro=D(GDEDO,est,EST,None,'A las 0:00 suelta el diente del disco de fecha'),extra=AGU([.41,.02]))
pieza('550805','Arandela','Date finger washer / Setting wheel rocker washer','Separa el dedo de fecha y el báscula de puesta en hora','calendario',pos('r867'),[.64,.7],[K(1.1,.64,.7,.6)],n=2)
pieza('801805','Disco de fecha','Date dial','Muestra el día del mes','calendario',eje,[.44,.62],[K(11.9,.44,.62,8.8),dict(tipo='puntas',parte='rueda',exterior=8.86,interior=7.9,ancho=.95,z=[.44,.62])],dict(rueda=Z(31,doc,'guia-p19',None,'31 posiciones')),{},med_=dict(diametro=D(23.8,med,'guia-p19',.2)))
pieza('870805','Disco del día con estrella','Day star with dial disk','Muestra el día de la semana; la semana va dos veces','calendario',eje,[0,.2],[K(8.7,0,.1,1.7),E('rueda',.1,.2,1.7)],dict(rueda=Z(14,ded,'guia-p19',None,'14 posiciones: la semana dos veces')),dict(rueda=mod(MD)),med_=dict(diametro=D(17.4,med,'guia-p19',.2)))
lev('808805','Guarda del disco de fecha','Date dial guard','Retiene el disco de fecha; lleva la rueda conductora del día y su trinquete','calendario',[.24,.4],'jpm25',.4,extra=Pl)
P[-1]['cuerpos']+=[K(1.05,.4,.69,centro=c) for c in([-5.26,4.85],[3.88,3.72],[-2.57,-6.5])]
P[-1]['cuerpos'].append(K(1.1,.24,.4,.32,centro=ESD))
P[-1]['cuerpos'][0]['taladros']=[[*A['r867'].tolist(),2.15],[*ESD,.32]]  # rebaje redondo por el que pasa el pasador (blue27) y eje de la estrella
pieza('RUEDA-DIA','Rueda conductora del día','(montada en la guarda)','Recibe el empuje del pasador y avanza la estrella del día','calendario',D(ESD,med,'jpm25+blue27',.3,'jpm25 da (-2,17, 3,82); llevada 0,2 mm dentro de su margen para respetar la distancia al pasador que se ve en blue27'),[.11,.4],[E('rueda',.11,.2),K(.3,.2,.4)],dict(rueda=Z(9,med,'blue27+jpm25',0)),dict(rueda=mod(MD)),med_=dict(diametro=D(4.1,med,'blue27',.3)),extra=dict(sinReferencia=True))
P[-1]['nombreOriginal']=D('Day driving wheel',doc,'guia')
pieza('TRINQUETE-DIA','Trinquete del día','(montado en la guarda)','Fija el disco del día en cada posición','calendario',D([-.66,-5.36],med,'blue27',.5),[.11,.22],[dict(tipo='placa',radio=.5,desde=[1.75,-3.95],centro=[-.66,-5.36],z=[.11,.22]),dict(tipo='placa',radio=.2,desde=[1.75,-3.95],centro=TDP,z=[.11,.2])],med_=dict(largo=D(3.5,med,'blue27',.5)),extra=dict(sinReferencia=True))
P[-1]['nombreOriginal']=D('Day jumper',doc,'guia')
pieza('810720','Trinquete de fecha','Date jumper','Fija el disco de fecha en su sitio','calendario',D([6.441,-2.328],est,'jpm25',.6,'Cerca de un agujero de la guarda a (6,8, -2,4); la punta, entre dos dientes del disco'),[.44,.62],[L(.44,.62)],giro=D(67.0,est,EST),extra=dict(origen=D([2.1,.03],med,'guia-p18',.1,'Su agujero')))
pieza('811720','Muelle del trinquete de fecha','Date jumper spring','Empuja el trinquete de fecha','calendario',D([3.2,-6.2],est,EST),[.63,.69],[L(.63,.69)],giro=D(0,est,EST))
lev('880805','Corrector de fecha','Date corrector','Avanza la fecha al apretar el botón a fondo','calendario',[.46,1.64],'jpm22',cuerpos=[L(1.47,1.64),K(.2,.46,1.47,centro=UNA)])
lev('883805','Muelle del corrector de fecha','Date corrector spring','Devuelve el corrector a su sitio','calendario',[1.66,1.8],'jpm22')
# ---- puesta en hora y remontuar
pieza('354805','Tija','Winding stem','Eje de la corona','corona',D([14.2,0],med,'jpm22',.3,'Centro de la pieza; eje según x'),[2.85,3.95],[X(.55,TIJA,5.7,-5.35),X(.38,TIJA,.5,-2.25),X(.55,TIJA,8.4,2.2)],extra=dict(sobresaleRadial=D(5.2,est,EST)))
pieza('281805','Rueda de transmisión de puesta en hora','Setting wheel','La mueve la rueda deslizante con la corona sacada','corona',pos('r281'),[1.56,2.5],[E('rueda',1.56,2.5,.82)],dict(rueda=Z(20,est,'guia-p18',1,'Solo catálogo; no altera ninguna relación')),dict(rueda=mod(M['desb'])))
pieza('480805','Casquillo de la rueda de puesta en hora','Setting wheel ring','Eje de la rueda de puesta en hora','corona',pos('r281'),[1.54,2.52],[K(.8,1.54,2.52,.3)])
pieza('282805','Rueda deslizante','Clutch wheel','Se desliza por la tija: da cuerda o pone en hora','corona',D([9.35,0],med,'jpm22',.3),[2.45,4.35],[X(.95,TIJA,.15,-1.025,.57,parte='rueda',corona=True),X(.95,TIJA,.1,-.9,.57),X(.68,TIJA,1.05,-.325,.57),X(.95,TIJA,.65,.525,.57),X(.95,TIJA,.25,.975,.57,parte='rueda',corona=True)],dict(rueda=Z(14,est,EST,3,'No se cuenta en ninguna imagen')),{})
pieza('283805','Piñón de remontuar','Winding pinion','Da cuerda a la alarma a través de la rueda de corona','corona',D([11.06,0],med,'jpm22+jpm16',.3),[1.8,5.0],[X(1.6,TIJA,.5,0,.57,parte='rueda')],dict(rueda=Z(22,est,'guia-p18',1,'Solo catálogo')),{})
lev('803805','Báscula de puesta en hora completa','Setting wheel lever complete','Lleva la rueda que engrana con la minutería o con el ajuste de alarma','corona',[1.34,1.5],'jpm22',)
_g=np.radians(-BASC); _w=A['i950']-A['r281']; P[-1]['cuerpos'][0]['taladros']=[[*A['r803'].tolist(),.32],[*A['i950'].tolist(),1.16],[*(A['r281']+[np.cos(_g)*_w[0]-np.sin(_g)*_w[1],np.sin(_g)*_w[0]+np.cos(_g)*_w[1]]).round(3).tolist(),1.16]]  # libra la 950805 en sus dos posturas
pieza('INTERMEDIA-AJUSTE','Rueda intermedia de ajuste','(montada en la báscula de puesta en hora)','Pasa el giro de la corona a la minutería o al ajuste de la alarma','corona',pos('r803'),[1.34,1.76],[E('rueda',1.56,1.76),K(.3,1.34,1.56)],dict(rueda=Z(15,est,'guia-p18',1,'Solo catálogo; rueda loca')),dict(rueda=mod(M['desb'])),med_=dict(diametro=D(2.23,ded,'dientes y distancia entre ejes',.1)),extra=dict(sinReferencia=True))
P[-1]['nombreOriginal']=D('Intermediate setting wheel',doc,'guia')
lev('855805','Báscula de cambio','Setting wheel rocker','Elige entre poner en hora y ajustar la alarma','corona',[1.66,1.82],'jpm22')
pieza('875400','Muelle de la báscula de puesta en hora','Setting wheel lever spring','Empuja la báscula','corona',D([10.1,-5.3],est,EST),[2.72,2.8],[L(2.72,2.8)],giro=D(240,est,EST))
pieza('383805','Tirete','Setting lever','Fija la tija en cada posición','corona',D(dos('',(-1.9,-.5),(.3,1),dd(1340,470),dd(1385,580),-1)[0]+np.array([.2,.15]),est,'jpm22',.5,'Casi tapado: solo asoman sus pasadores'),[2.34,2.5],[L(2.34,2.5)],cara=-1,giro=D(dos('',(-1.9,-.5),(.3,1),dd(1340,470),dd(1385,580),-1)[1],est,'jpm22'))
pieza('390805','Eje del tirete','Setting lever axle','Pivote del tirete','corona',D(dd(1385,580),med,'jpm22',.3),[1.7,3.2],[K(.45,2.52,2.83)])
pieza('384805','Báscula de la rueda deslizante','Yoke (Clutch lever)','Mueve la rueda deslizante','corona',D(dos('',(4,0),(-4.6,0),dd(1300,900),dd(1250,520),1)[0],est,'jpm22',.6),[2.54,2.7],[L(2.54,2.7)],giro=D(dos('',(4,0),(-4.6,0),dd(1300,900),dd(1250,520),1)[1],est,'jpm22'))
pieza('385610','Muelle de la báscula deslizante','Yoke spring (Clutch lever spring)','Empuja la báscula','corona',D([7.2,2.6],est,EST),[2.54,2.68],[L(2.54,2.68)],giro=D(90,est,EST))
lev('388805','Muelle del tirete','Setting lever spring','Marca las tres posiciones de la corona','corona',[2.02,2.27],'jpm22')
P[-1]['medidas']['grosor']=D(.25,doc,'guia',None,'La guía lo iguala a la arandela de esfera')
# ---- alarma
pieza('290805','Rochete de alarma','Alarm ratchet wheel','Tensa el muelle de alarma y mueve el tren de alarma al soltarse','cuerda de alarma',pos('arbolal'),[5.4,5.58],[E('rueda',5.4,5.58,.86)],dict(rueda=Z(40,med,'jpm12+jpm30',0)),dict(rueda=mod(M['alarma'])))
pieza('INTERMEDIA-ALARMA','Rueda intermedia de cuerda de alarma','(montada en el puente)','Une la rueda de corona con el rochete de alarma','cuerda de alarma',pos('interal'),[5.4,5.58],[E('rueda',5.4,5.58,.9)],dict(rueda=Z(40,med,'jpm12+jpm30',0,'40 y 41 en dos fotos; a ojo 40')),dict(rueda=mod(M['alarma'])),med_=dict(diametro=D(6.3,med,'jpm12',.15)),extra=dict(sinReferencia=True))
pieza('CORONA-ALARMA','Rueda de corona de alarma','(montada en el puente)','Recibe el giro del piñón de remontuar','cuerda de alarma',pos('coronaal'),[4.75,5.58],[E('rueda',4.75,5.58)],dict(rueda=Z(25,med,'jpm12+jpm30',0)),dict(rueda=mod(M['alarma'])),med_=dict(diametro=D(4.05,med,'jpm12',.15)),extra=dict(sinReferencia=True))
for q in P[-2:]: q['nombreOriginal']=D(q['nombreOriginal']['valor'],ded,'guia-p22',None,'Va remachada al puente: no tiene referencia propia')
pieza('218805','Árbol del barrilete de alarma','Alarm barrel arbor','Enrolla el muelle de alarma','cuerda de alarma',pos('arbolal'),[2.45,5.6],[K(.85,2.95,4.25),K(.85,4.25,5.6,.365)])
pieza('416805','Muelle de alarma','Alarm mainspring (self-greasing)','Da la energía del timbre; se aloja en la platina, sin barrilete','cuerda de alarma',pos('arbolal'),[2.55,3.5],[dict(tipo='espiral',radio=4.2,interior=.9,vueltas=13,grosor=.12,z=[3.05,3.95])])
pieza('419805','Asiento del muelle de alarma','Alarm mainspring seat','Tapa el alojamiento del muelle','cuerda de alarma',pos('arbolal'),[3.52,3.6],[K(4.4,4.02,4.1,.95)])
lev('934805','Báscula de la intermedia de alarma','Intermediate wheel rocker for alarm','Lleva la rueda que multiplica del rochete de alarma a la rueda de alarma','cuerda de alarma',[5.62,5.78],'jpm12+jpm15',cuerpos=[],extra={})
P[-1]['cuerpos']=[dict(tipo='placa',radio=.9,desde=bb(495,840).round(3).tolist(),centro=A['r934'].tolist(),z=[5.62,5.78],taladros=[[*A['r934'].tolist(),.32]])]
pieza('INTERMEDIA-TREN-ALARMA','Rueda intermedia de alarma','(montada en su báscula)','Multiplica el giro del rochete de alarma y lo pasa a la rueda de alarma','cuerda de alarma',pos('r934'),[5.08,5.78],[E('rueda',5.08,5.24),E('pinon',5.27,5.58),K(.3,5.24,5.27),K(.3,5.58,5.78)],dict(rueda=Z(34,est,'jpm15',2,'33,8 en un arco de 195°; el catálogo da 32. Sin segunda foto'),pinon=Z(15,ded,'jpm15+jpm12',None,'Paso visible de 24° y distancia al rochete')),dict(rueda=mod(M['alarma2']),pinon=mod(M['alarma'])),med_=dict(diametro=D(3.79,ded,'dientes y distancia entre ejes',.2)),extra=dict(sinReferencia=True))
P[-1]['nombreOriginal']=D('Alarm intermediate wheel',doc,'guia')
pieza('254805','Rueda de alarma','Alarm wheel','Su estrella hace oscilar el martillo','alarma',pos('estrella'),[1.9,5.26],[E('estrella',2.25,2.45),K(.45,2.45,2.5),E('pinon',2.5,5.24)],dict(estrella=Z(10,med,'jpm10+jpm22',0),pinon=Z(11,est,'jpm10',1,'Contado en una sola foto: no llega a «medido»')),dict(estrella=D(.488,ded,'guia-p19',.02,'Diámetro exterior (4,88 mm) / puntas'),pinon=mod(M['alarma2'])))
lev('936805','Martillo de alarma','Alarm hammer','Golpea el muelle sonoro','alarma',[1.94,4.86],'jpm22',.15,cuerpos=[L(2.1,2.22),L(2.22,2.42,taladros=[[*A['estrella'].tolist(),3.0]]),L(2.42,4.5,recorte=[-8.9,-9.0,2.9,0]),L(4.5,4.86,recorte=[-8.0,-8.5,1.66,0]),K(.2,1.94,2.1,centro=TETON)]+[dict(tipo='placa',radio=.14,centro=p,desde=q,z=[2.22,2.45]) for p,q in zip(PAL,BRA)])
lev('941805','Muelle sonoro','Sounding spring','Suena al recibir los golpes del martillo','alarma',[4.55,4.9],'jpm12',.4)
lev('942805','Cerrojo de alarma','Alarm bolt yoke','Bloquea o libera el martillo según el botón','alarma',[1.52,2.2],'jpm22',.15,cuerpos=[L(1.52,1.68),K(.32,1.68,2.2,centro=[3.01,-14.58])])
lev('943805','Palanca de ajuste de alarma','Alarm setting lever','Transmite la posición del botón al cerrojo','alarma',[1.84,2.0],'jpm22',.4)
pieza('944805','Muelle del cerrojo de alarma','Alarm bolt yoke spring','Empuja el cerrojo','alarma',D(dd(1165,920)+[.03,-.15],med,'jpm22',.4),[1.7,1.82],[L(1.7,1.82)],giro=D(0,est,EST))
lev('945805','Palanca de desconexión','Disconnecting lever','Suelta el martillo cuando la rueda de horas sube','alarma',[1.41,2.06],'jpm22',cuerpos=[L(1.92,2.06),K(.35,1.41,1.92,centro=[-2.0,-.45])])
lev('946805','Muelle de la palanca de desconexión','Disconnecting lever spring','Empuja la palanca','alarma',[2.24,2.36],'jpm22')
lev('947805','Muelle de la palanca de ajuste','Alarm setting lever spring','Marca las posiciones del botón','alarma',[1.82,1.9],'jpm22',.15)
pieza('948805','Rueda de desbloqueo','Unlocking wheel','Sus tres huecos marcan la hora de la alarma','alarma',eje,[.74,.98],[dict(E('rueda',.76,.98,1.25),huecos=HUE)],dict(rueda=Z(56,ded,'jpm24+blue26+anillo',None,'Medido 56 ± 1 en dos fotos; solo 56 da un anillo 1:1 con dientes enteros')),dict(rueda=mod(M['desb'])))
pieza('949805','Muelle de fricción de la rueda de desbloqueo','Friction spring for unlocking wheel','Mantiene la rueda de desbloqueo en su sitio y empuja la de horas','alarma',eje,[.62,.72],[K(2.6,.62,.72,1.3)])
pieza('950805','Rueda intermedia de desbloqueo','Intermediate unlocking wheel','Lleva el ajuste de la corona a la rueda de desbloqueo','alarma',pos('i950'),[.76,1.76],[E('rueda',.76,1.76)],dict(rueda=Z(14,med,'jpm09+jpm24',0)),dict(rueda=mod(M['desb'])))
pieza('CONEXION-ALARMA','Rueda de conexión del ajuste de alarma','(montada en la guarda)','Une la rueda de desbloqueo con la intermedia de ajuste','alarma',D(A['conex'],est,'guia',.8,'Nombrada en la guía; no se ve en ninguna foto'),[.76,.96],[E('rueda',.76,.96)],dict(rueda=Z(32,est,EST,8,'Rueda loca: no altera la relación')),dict(rueda=mod(M['desb'])),med_=dict(diametro=D(4.45,est,EST,1)),extra=dict(sinReferencia=True))
P[-1]['nombreOriginal']=D('Connecting wheel',doc,'guia')
pieza('954805','Rueda intermedia de ajuste de alarma','Intermediate alarm setting wheel','Mueve el anillo de alarma','alarma',pos('i954'),[.76,1.5],[E('rueda',1.34,1.5),E('pinon',.76,1.32)],dict(rueda=Z(54,med,'jpm22+blue13',0),pinon=Z(21,med,'jpm09+jpm08+jpm10',0)),dict(rueda=mod(M['ajuste']),pinon=mod(M['desb'])))
pieza('8608991','Anillo de alarma','Alarm setting wheel','Su triángulo marca la hora de la alarma alrededor de la esfera','alarma',eje,[1.34,1.5],[dict(tipo='anillo',parte='rueda',exterior=15.5,z=[1.34,1.5])],dict(rueda=Z(144,ded,'anillo',None,'Giro 1:1 con la rueda de desbloqueo: 56 × 54 / 21')),dict(rueda=mod(M['ajuste'])),med_=dict(diametro=D(30.6,med,'guia-p19',.3,'Medido en el 8608998 del 27 rubíes')),extra=dict(sobresale=D(1.5,est,EST,None,'El aro visible queda por encima de la esfera')))
RET=[[8.25,12.0],[-13.99,-5.07]]
pieza('952805','Retén del anillo de alarma','Alarm setting wheel holder','Sujeta el anillo al movimiento','alarma',D(RET,med,'jpm25',.5,'Sobre los dos rebajes del canto con tornillo que no son los de la esfera'),[1.54,5.1],[dict(tipo='lamina',ancho=.25,largo=4.06,z=[1.54,5.1],alturaEje=2.6,desfase=.175,interior=.275,angulo=round(float(np.degrees(np.arctan2(q[1],q[0]))),2),unidad=i) for i,q in enumerate(RET)],n=2,extra=dict(sobresaleRadial=D(.4,est,EST)))
pieza('8999984','Eje del botón','Button axle','Transmite el botón de las 2 al mecanismo','alarma',D([15.3,8.6],est,'jpm22',.6,'Centro de la pieza; radial hacia las 2'),[2.4,4.2],[X(.7,3.0,6.7,-.5,angulo=30)],extra=dict(sobresaleRadial=D(6,est,EST)))
pieza('023968','Empujador del botón de desbloqueo','Pusher for unlocking button','Recibe el empuje del eje del botón','alarma',D(dd(1345,300),est,'jpm22',.6),[2.1,2.9],[K(.6,2.1,2.9)])
# ---- automatico
pieza('285690','Rochete','Ratchet wheel','Da cuerda al muelle real desde el automático','automático',pos('barrilete'),[5.38,5.56],[E('rueda',5.38,5.56,.76)],dict(rueda=Z(51,med,'jpm12+jpm30',0,'El catálogo muestra 53, sin explicar')),dict(rueda=mod(M['rochete'])))
pieza('381610','Trinquete','Click','Impide que el rochete retroceda','automático',D(bb(1238,1085),med,'jpm12',.3,'Donde se ve su tornillo'),[5.2,5.55],[L(5.2,5.35),L(5.35,5.4,recorte=[*A['barrilete'].tolist(),20,4.95]),L(5.4,5.55,recorte=[*A['barrilete'].tolist(),20,4.95]),K(.1,5.35,5.55,centro=PICO)],cara=-1,giro=D(343,est,'jpm11',8,'Girado lo justo para que su brazo roce el rochete'),extra=dict(origen=D([5.3,.4],est,'guia-p18',.5,'El agujero del tornillo no se ve en el catálogo')))
pieza('505690','Rueda de transmisión','Transmission wheel','Rueda de dientes de sierra que mueve la palanca de trinquete; su piñón gira el rochete','automático',pos('trans'),[5.38,5.98],[E('pinon',5.38,5.78),K(.5,5.78,5.8),K(3.1,5.8,5.88),K(.1,4.95,5.38),K(.1,5.88,6.2)],dict(pinon=Z(10,ded,'guia-p18+jpm12',1,'Contado en el catálogo; lo confirma la distancia al rochete'),rueda=Z(100,est,EST,30,'Dientes de sierra demasiado finos para contarlos')),dict(pinon=mod(M['rochete'])))
EXC=(.45*u(A['trans'])).round(3).tolist()
pieza('831610','Palanca de trinquete','Pawl lever with jewel','Convierte el giro del rotor, en los dos sentidos, en avance de la rueda de transmisión','automático',D(EXC,est,'guia-p18+jpm12',.3,'En la excéntrica del rodamiento, hacia la rueda de transmisión'),[5.82,5.98],[L(5.89,5.98)],giro=D(213.5,ded,'guia-p18+jpm12',5,'Sus dos ganchos abrazan la rueda de transmisión'),extra=dict(**AGU([2.7,-1.6]),excentricidad=D(.45,est,EST)))
T839=[(aa(861,436)+.62*u(aa(861,436)-A['trans'])).round(3),[2.2,-3.95]]
pieza('839805','Sujeción de rueda de transmisión y palanca','Holder for transmission wheel & pawl lever','Sujeta por abajo la rueda de transmisión y la palanca','automático',D([2.6,.6],est,'guia-p18',1.5),[5.63,5.76],[L(5.63,5.76)],giro=D(90,est,EST),extra=Pl)
P[-1]['cuerpos']+=[K(.6,5.76,6.0,centro=c) for c in(T839[0].tolist(),T839[1])]
pieza('821690','Rodamiento del rotor','Ball-bearing for oscillating weight','Eje del rotor','automático',eje,[6.0,6.5],[K(.27,5.88,6.0,centro=EXC),K(2.8,6.0,6.24),K(2.6,6.24,6.5,.29)])
pieza('835610','Portarrodamiento','Ball-bearing holder','Sujeta el rodamiento al armazón','automático',eje,[6.14,6.24],[K(4.0,6.14,6.24,2.85)])
pieza('838690','Asiento de la palanca','Pawl lever seat','Apoyo de la palanca de trinquete','automático',eje,[5.84,5.88],[K(2.4,5.84,5.88)])
pieza('500808','Rotor','Oscillating weight','Gira con la muñeca y carga el muelle real. Propio del 17 rubíes por su grabado','automático',eje,[6.52,7.02],[L(6.42,7.02,recorte=[0,0,15,11.0]),L(6.62,6.82,recorte=[0,0,11.0,.28]),K(1.6,6.5,6.62,.28)],med_=dict(radio=D(14.6,med,'guia-p22',.15)),extra=dict(propiaDel17=True,**AGU([0,-6.32])))
# ---- antichoque, arandelas y varios
ENC=dict(encastrado=True)  # va a presión en la platina o el puente: sin holgura
pieza('014223','Montura superior antichoque','Diashock upper frame','Aloja los rubíes superiores del volante','escape',pos('volante'),[5.52,6.06],[K(1.65,5.52,5.58,.6),K(1.65,5.58,6.06,1.32)],extra=ENC)
pieza('014244','Montura inferior antichoque','Diashock lower frame','Aloja los rubíes inferiores del volante','escape',pos('volante'),[2.68,3.18],[K(1.45,3.12,3.18,.6),K(1.45,2.68,3.12,1.32)],extra=ENC)
pieza('014285','Rubí de paso antichoque con montura','Diashock hole jewel with frame','Guía el pivote del volante','escape',pos('volante'),[3.0,5.74],[K(.96,2.98,3.1,.55,unidad=0),K(.55,2.98,3.1,.07,rubi=True,unidad=0),K(.96,5.6,5.72,.55,unidad=1),K(.55,5.6,5.72,.07,rubi=True,unidad=1)],n=2)
pieza('011205','Contrarrubí superior antichoque','Diashock upper cap jewel','Limita el juego axial del volante','escape',pos('volante'),[5.74,5.86],[K(.6,5.74,5.86,rubi=True)],med_=dict(diametro=D(1.2,est,'guia-p18',.3)))
pieza('011210','Contrarrubí inferior antichoque','Diashock lower cap jewel','Limita el juego axial del volante','escape',pos('volante'),[2.86,2.98],[K(.6,2.86,2.98,rubi=True)],med_=dict(diametro=D(1.2,est,'guia-p18',.3)))
pieza('014217','Muelle antichoque','Diashock spring','Sujeta los rubíes y cede en un golpe','escape',pos('volante'),[2.8,5.94],[L(2.79,2.85,unidad=0),L(5.87,5.93,unidad=1)],n=2,extra=AGU([-.06,-.2]))
pieza('491400','Arandela de esfera','Dial washer','Separa la esfera del movimiento','calendario',eje,[-.25,0],[K(2.18,-.25,0,1.25)],med_=dict(diametro=D(4.37,med,'guia-p19',.1),grosor=D(.25,doc,'guia')),extra=dict(sobresale=D(.25,doc,'guia')))
pieza('8133006','Muelle de encaje en caja','Casing spring','Sujeta el movimiento dentro de la caja','caja',eje,[3.2,3.5],[dict(tipo='arco',radio=15.95,interior=15.62,angulos=[45,254],z=[3.2,3.5])],extra=dict(sobresaleRadial=D(.4,med,'guia-p19',.1)))
# ---- tornillos, tubos y rubies: ligados a lo que sujetan
MT={ # medidos en su silueta del catálogo (2:1): caña y altura de la cabeza
 '022150':(.33,.4),'022250':(.35,.4),'022251':(.39,.45),'022254':(.46,.35),'022256':(.51,.31),'022257':(.58,.32),'022266':(.49,.41),'022268':(.44,.41),'022365':(.68,.48),'022450':(.62,.42),'022455':(.51,.35),'022458':(.53,.33),'022462':(.67,.43),'022464':(.6,.32),'022466':(.65,.43),'022474':(.58,.37),'022573':(.53,.33),'022574':(.58,.35),'022575':(.71,.49),'022662':(.65,.4),'022776':(.38,.35)}
PIVC=[9.37,-9.21]  # jpm22, vista cenital: es también el pivote del cerrojo. jpm25, oblicua, daba (9,22, -8,67)
CAL2=[-11.04,-6.17]  # jpm25 da (-10,99, -6,02) ±0,3; corrido 0,16 mm para librar la 954805
def torn(ref,nm,o,sujeta,ps,f,asiento,hacia=1,cz=med,radial=False,hc=None):
    """asiento: altura de la cara donde apoya la cabeza, una por unidad. hacia: +1, cabeza hacia los puentes; -1, hacia la esfera."""
    pieza(ref,nm,o,nm,'tornillos',D([list(p) for p in ps] if len(ps)>1 else ps[0],cz,f,.3),None,[],n=len(ps),extra=dict(sujeta=sujeta))
    q=P[-1]; c,h=MT[ref]; m=q['medidas']; fu=m['ancho']['fuente']; m['cana'],m['cabeza']=D(c,med,fu,.05,'Diámetro de la caña'),D(h,med,fu,.05,'Altura de la cabeza')
    h=hc or h; R,r,l=m['ancho']['valor']/2,c/2,m['alto']['valor']-m['cabeza']['valor']; asiento=asiento if isinstance(asiento,list) else [asiento]*len(ps)
    for i,(p,z) in enumerate(zip(ps,asiento)):
        n=dict(unidad=i) if len(ps)>1 else {}
        if radial:
            t=dict(angulo=round(float(np.degrees(np.arctan2(p[1],p[0]))),2),**n); q['cuerpos']+=[X(R,z,h-.12,radial+(h-.12)/2,**t),X(R,z,.12,radial+h-.06,ranura=.16,**t),X(r,z,l,radial-l/2,**t)]; continue
        a=lambda x,y:sorted([round(z+hacia*x,3),round(z+hacia*y,3)])
        q['cuerpos']+=[K(R,*a(0,h-.12),**n),K(R,*a(h-.12,h),ranura=.16,**n),K(r,*a(-l,0),**n)]
    if not radial: q['haciaPuentes']=[hacia>0]*len(ps)
torn('022150','Tornillo del pitón','Stud screw',['345470'],[A['volante']+bb(660,1080)-bb(757,1170)],'jpm12',6.22,hc=.37)
torn('022250','Tornillo de la sujeción de transmisión','Holder screw for transmission wheel & pawl lever',['839805','839805'],T839,EST,6.1,cz=est)
P[-1]['posicion'].update(margen=1.5,nota='El primero está medido en jpm11 (±0,3). El segundo no se ve en ninguna foto: puesto cerca del otro extremo de la pieza, fuera del portarrodamiento. Unen la pieza al armazón: debajo está el rochete')
torn('022251','Tornillo del trinquete','Click screw',['381610'],[bb(1238,1085)],'jpm12',5.55)
torn('022254','Tornillo del muelle de desconexión','Disconnecting lever spring screw',['946805'],[dd(918,1040)],'jpm22',2.24,-1)
torn('022256','Tornillo del puente del áncora','Pallet cock screw',['161805']*2,[bb(868,1095),bb(583,1165)],'jpm12',4.1)
torn('022257','Tornillo común','Center wheel bridge / setting lever spring / date corrector spring / calendar plate / alarm setting lever spring screw',['122805','122805','388805','883805','947805','195806','195806','195806'],[cc(712,500),cc(975,650),dd(1360,990),dd(473,323),dd(1478,527),[5.31,11.4],CAL2,PIVC],'jpm16+jpm22+jpm25',3.97)
P[-1]['cuerpos']=[]; h=.32; l=1.2
P[-1]['haciaPuentes']=[True,True]+[False]*6
for i,z in enumerate([3.97,3.97,2.02,1.66,1.82,1.02,1.02,1.02]):
    s_=1 if i<2 else -1; a=lambda x,y:sorted([round(z+s_*x,3),round(z+s_*y,3)]); P[-1]['cuerpos']+=[K(.785,*a(0,.2),unidad=i),K(.785,*a(.2,h),ranura=.16,unidad=i),K(.29,*a(-l,0),unidad=i)]
torn('022266','Tornillo del retén del anillo','Alarm setting wheel holder screw',['952805','952805'],RET,'jpm25',2.6,radial=.3)
torn('022268','Tornillo del armazón del automático','Framework screw for automatic device',['191805']*3,[aa(684,365),aa(590,571),aa(898,604)],'jpm11',6.1)
torn('022365','Tornillo del muelle sonoro','Sounding spring screw',['941805'],[bb(452,1160)],'jpm12',4.9)
torn('022450','Tornillo de puente','Bridge screw',['112806','112806','112806','171805'],[bb(1130,475),bb(330,740),bb(1135,1130),bb(1042,1272)],'jpm12',[5.2,5.2,5.2,4.6])
torn('022455','Tornillo de esfera','Dial screw',['ESFERA','ESFERA'],[[-3.42,13.75],[8.98,-11.6]],'jpm25',2.6,radial=.001)
P[-1]['posicion']['nota']='En el canto, junto a los agujeros de las patas de la esfera'
torn('022458','Tornillo del rotor','Screw for oscillating weight',['500808'],[O],'guia-p22',6.82)
torn('022462','Tornillo del rochete','Ratchet wheel screw',['285690'],[A['barrilete']],'jpm12',5.62)
torn('022464','Tornillo del cerrojo de alarma','Alarm bolt yoke screw',['942805'],[dd(1135,1045)],'jpm22',1.52,-1)
torn('022466','Tornillo de la báscula de alarma','Intermediate wheel rocker screw for alarm',['934805'],[bb(495,840)],'jpm12',5.78)
torn('022474','Tornillo de la guarda de fecha','Date dial guard screw',['808805']*3,[[-5.26,4.85],[3.88,3.72],[-2.57,-6.5]],'jpm25+jpm24',.58,-1)
torn('022573','Tornillo de la rueda de día y fecha','Screw for day & date driving wheel',['867805'],[A['r867']],'blue27',.5,-1,hc=.28)
torn('022574','Tornillo de la báscula de puesta en hora','Setting wheel lever screw',['803805'],[dd(1132,655)],'jpm22',1.34,-1)
torn('022575','Tornillo del rochete de alarma','Alarm ratchet wheel screw',['290805'],[A['arbolal']],'jpm12',5.6)
torn('022662','Tornillo escalonado del muelle del tirete','Setting lever spring screw (Step screw)',['388805'],[dd(1160,857)],'jpm22',2.02,-1)
torn('022776','Tornillo del portarrodamiento','Ball-bearing holder screw',['835610']*3,[aa(723,463),aa(811,511),aa(724,563)],'jpm11',6.24)
next(c for q in P if q['ref']=='942805' for c in q['cuerpos'])['taladros']=[[*PIVC,.62]]  # gira sobre el tubo; ajusta el agujero del catálogo a su diámetro
for q in [q for q in P if q['capa']=='tornillos' and 'haciaPuentes' in q]:
    pp=q['posicion']['valor']; pp=pp if isinstance(pp[0],list) else [pp]
    for s_,p_ in zip(q['sujeta'],pp):
        t=next((x for x in P if x['ref']==s_),None)
        if t and 'vaciado' not in t:
            for c in t['cuerpos']:
                if c['tipo'] in('contorno','placa','disco'): c.setdefault('taladros',[]).append([*p_,round(q['medidas']['cana']['valor']/2+.03,3)])
def tubo(ref,nm,o,ps,zs,re,cana):
    pieza(ref,nm,o,nm,'tubos',D([list(p) for p in ps] if len(ps)>1 else ps[0],med,'jpm12+jpm16+jpm22+jpm25',.3),None,[K(re,*z,cana/2+.01,**(dict(unidad=i) if len(ps)>1 else {})) for i,z in enumerate(zs)],n=len(ps),med_=dict(diametro=D(2*re,est,EST,.4),rosca=D(cana,med,'guia-p19',.05,'La caña de su tornillo')),extra=dict(sujeta=['PLATINA']*len(ps),encastrado=True))
tubo('023150','Tubo del tornillo del puente del áncora','Tube for pallet cock screw',[bb(868,1095),bb(583,1165)],[[2.7,3.75]]*2,.6,.51)
tubo('023151','Tubo del puente de centro y de la palanca de ajuste','Tube for center wheel bridge screw / alarm setting lever screw',[cc(712,500),cc(975,650),dd(1478,527)],[[2.5,3.62],[2.5,3.62],[2.02,3.1]],.6,.58)
tubo('023155','Tubo del muelle del tirete y de la platina de calendario','Tube for setting lever spring screw / calendar plate screw',[dd(1360,990),[5.31,11.4],CAL2,PIVC],[[2.27,3.3],[1.52,2.4],[1.52,2.4],[1.83,2.6]],.6,.58)
tubo('023168','Tubo de la báscula de alarma','Tube for alarm intermediate wheel rocker screw',[bb(495,840)],[[4.92,5.62]],.7,.65)
tubo('023169','Tubo del cerrojo de alarma','Tube for alarm bolt yoke screw',[dd(1135,1045)],[[1.68,2.5]],.65,.6)
tubo('023177','Tubo del puente de barrilete','Tube for barrel & train-wheel bridge screw',[bb(1130,475),bb(330,740),bb(1135,1130)],[[2.6,4.92]]*3,.8,.62)
def rubi(ref,nm,o,k,zs,ri,r=.7):
    pieza(ref,nm,o,'Reduce el roce del pivote','rubíes',eje if k is None else pos(k),None,[K(r,*z,h,**(dict(unidad=i) if len(zs)>1 else {})) for i,(z,h) in enumerate(zip(zs,ri))],n=len(zs),med_=dict(diametro=D(2*r,med,'jpm12' if len(zs)>1 else 'jpm16',.2)),extra=dict(encastrado=True))
rubi('011145','Rubí del centro','Upper / lower hole jewel for center wheel',None,[[2.25,2.6],[3.64,3.95]],[.57,.42],.8)
rubi('011405','Rubí inferior de tercera','Lower hole jewel for 3rd wheel','tercera',[[2.42,2.62]],[.13])
rubi('011312','Rubí superior de escape','Upper hole jewel for escape wheel','escape',[[4.95,5.12]],[.11])
rubi('011406','Rubí inferior de escape','Lower hole jewel for escape wheel','escape',[[2.4,2.6]],[.11])
rubi('011503','Rubí del áncora','Upper / lower hole jewel for pallet','ancora',[[2.88,3.04],[3.79,3.95]],[.08,.08])
rubi('011112','Rubí de la rueda de transmisión','Upper / lower hole jewel for transmission wheel','trans',[[5.0,5.2],[6.02,6.2]],[.11,.11])
for r,n in (('224805',5),('231660',5),('241805',6),('251805',4)):
    next(q for q in P if q['ref']==r)['medidas']['brazos']=D(n,med,{'224805':'b7021-20+guia-p18','251805':'jpm16+guia-p18'}.get(r,'jpm16+jpm20'),0)
for q in P: q['formaCuerpos']=D('por capas',est,EST,None,'Radios y alturas internas repartidos dentro de la altura total; los contornos vienen del catálogo')
RUB={'011145':2,'011405':1,'011312':1,'011406':1,'011503':2,'011112':2,'014285':2,'011205':1,'011210':1,'301660':2,'331610':1,'831610':1}
for q in P:
    if q['ref'] in RUB: q['rubies']=D(RUB[q['ref']],ded if q['ref'] in('301660','331610','831610') else doc,'guia-p23')
# ---- cantidades: la lista de piezas no las da; salen del desmontaje de la guía
UNI={'022250':2,'022256':2,'022266':2,'022268':3,'022474':3,'022776':3}
SUMA={'022257':'2 del puente de centro + 1 + 1 + 1 + 3 de la platina de calendario','022450':'3 del puente de barrilete + 1 del puente del volante','023150':'Uno por tornillo','023151':'Uno por tornillo','023155':'Uno por tornillo: 1 + 3','023177':'Uno por tornillo'}
for q in P:
    r=q['ref']; n=q['cantidad']
    if n==1: continue
    if r in UNI: assert UNI[r]==n; q['unidades']=D(n,doc,'guia')
    elif r in SUMA: q['unidades']=D(n,ded,'guia',None,SUMA[r])
    elif r=='952805': q['unidades']=D(n,doc,'guia',None,'Dos tornillos, uno por retén; los dos se ven en la foto jpm18')
    elif r=='022455': q['unidades']=D(n,med,'jpm25',0,'Uno por pata de la esfera')
    else: q['unidades']=D(n,doc,'guia-p23',None,'Superior e inferior')
# ---- metal a la vista: lo que se distingue en las fotos es el color, no la aleación
GRIS={'jpm16':['205805','251805'],'jpm12+b7021-20':['285690','290805','INTERMEDIA-ALARMA','CORONA-ALARMA'],'jpm22':['954805','254805','936805','943805','945805','803805']}
NIQUEL={'jpm12+b7021-20':['112806','171805'],'jpm22':['PLATINA']}
VISTO='Por su color en la foto; la aleación no consta'
visto=lambda t:{r:f for f,v in t.items() for r in v}
for q in P:
    r=q['ref']
    if q['capa']=='rubíes': q['metal']=D('rubi',doc,'guia-p23')
    elif r in('401805','416805'): q['metal']=D('muelle',est,EST)
    elif r=='310470': q['metal']=D('laton',med,'jpm12+b7021-20',None,VISTO+'. La espiral es de acero de muelle')
    elif r=='8608991': q['metal']=D('laton',est,EST)
    elif r in visto(GRIS): q['metal']=D('acero',med,visto(GRIS)[r],None,VISTO)
    elif r in visto(NIQUEL): q['metal']=D('niquel',med,visto(NIQUEL)[r],None,VISTO)
    else: q['metal']=D('niquel' if 'vaciado' in q else 'acero',est,EST)
    if r in('231660','241805'): q['metalPartes']=dict(rueda=D('laton',med,'jpm16',None,VISTO))
    if r=='224805': q['metalPartes']=dict(rueda=D('laton',est,EST,None,'Supuesto, como la tercera y los segundos'))
# ---- mecanismos: pivotes, recorridos y posturas
def Q(ref): return next(q for q in P if q['ref']==ref)
def anclar(ref,p,cz,f,m,nota):
    """Lleva la posición de la pieza a su pivote sin mover su contorno."""
    q=Q(ref); p=np.array(p,float); v=rota(p-np.array(q['posicion']['valor']),-q['giro']['valor'])*[q['cara'],1]; o=np.array(q.get('origen',{}).get('valor',[0,0]))+v
    q['posicion']=D(p,cz,f,m,nota); q['origen']=D(o,ded,'calculo',.15,'Punto del contorno que cae en el pivote')
exec(open('herramientas/mecanismos.py',encoding='utf8').read())
# ALTURA REAL: la que ocupan sus cuerpos
for q in P:
    def zs(i): return [x for c in q['cuerpos'] if c.get('unidad',i)==i for x in(c['z'] if 'z' in c else [c['alturaEje']-c['radio'],c['alturaEje']+c['radio']])]
    v=[[round(min(z),3),round(max(z),3)] for z in map(zs,range(q['cantidad']))]
    q['altura']['valor']=v if any(x!=v[0] for x in v) else v[0]
# ---- engranes
g=lambda a,pa,b,pb,t='exterior':dict(a=dict(ref=a,parte=pa),b=dict(ref=b,parte=pb),tipo=t)
Gg=[g('205805','rueda','224805','pinon'),g('224805','rueda','231660','pinon'),g('231660','rueda','241805','pinon'),g('241805','rueda','251805','pinon'),
 g('225805','pinon','261805','rueda'),g('261805','pinon','271805','rueda'),g('271805','rueda','820805','rueda'),g('820805','rueda','817805','rueda'),g('817805','pinon','867805','rueda'),
 g('261805','rueda','957805','rueda'),g('281805','rueda','INTERMEDIA-AJUSTE','rueda'),g('INTERMEDIA-AJUSTE','rueda','950805','rueda'),g('950805','rueda','948805','rueda'),g('948805','rueda','CONEXION-ALARMA','rueda'),g('CONEXION-ALARMA','rueda','954805','pinon'),g('954805','rueda','8608991','rueda','interior'),
 g('CORONA-ALARMA','rueda','INTERMEDIA-ALARMA','rueda'),g('INTERMEDIA-ALARMA','rueda','290805','rueda'),g('290805','rueda','INTERMEDIA-TREN-ALARMA','pinon'),g('INTERMEDIA-TREN-ALARMA','rueda','254805','pinon'),g('505690','pinon','285690','rueda'),
 g('282805','rueda','281805','rueda','angulo'),g('283805','rueda','CORONA-ALARMA','rueda','angulo'),g('INTERMEDIA-AJUSTE','rueda','957805','rueda','basculante'),
 g('RUEDA-DIA','rueda','870805','rueda'),g('251805','rueda','301660','paletas','escape'),g('254805','estrella','936805','paletas','escape')]
for q in P:
    e=sorted({x['b']['ref'] if x['a']['ref']==q['ref'] else x['a']['ref'] for x in Gg if q['ref'] in(x['a']['ref'],x['b']['ref'])})
    if e: q['engranaCon']=e
F={'guia':'Guía técnica Seiko 4006A (Plus9Time), págs. 1-17','guia-p18':'Catálogo Seiko 40-06-1, pág. 18: piezas a tamaño natural (27 rubíes)','guia-p19':'Catálogo Seiko 40-06-1, pág. 19: piezas a tamaño natural (27 rubíes); tornillos a 2:1','guia-p22':'Catálogo Seiko 40-06-2, pág. 22: piezas propias del 17 rubíes','guia-p23':'Lista de piezas del 17 rubíes, págs. 23-24','ranfft':'Base de datos Ranfft, ficha del 4006A',
 **{f'jpm{n:02d}':f'jpmoeller, 4006-7020 de 27 rubíes, foto {n:02d}' for n in(8,9,10,11,12,15,16,18,20,22,24,25,30)},'blue13':'Blue Bell, 4006-6029 de 17 rubíes, foto 13','blue18':'Blue Bell, foto 18','blue19':'Blue Bell, foto 19','blue26':'Blue Bell, foto 26','blue27':'Blue Bell, foto 27','b7021-20':'4006-7021 de 17 rubíes, foto 20','b7021-10':'4006-7021 de 17 rubíes, foto 10',
 'video3':'Vídeo propio 3: la alarma completa','relacion-12':'Cálculo: el minutero da 12 vueltas por cada una de la rueda de horas','vuelta-24h':'Cálculo: la rueda conductora de día y fecha da una vuelta en 24 h','relacion-60':'Cálculo: el segundero da 60 vueltas por cada una del minutero','alternancias':'Cálculo: 19.800 alternancias por hora con escape de 15 dientes','anillo':'Cálculo: el anillo de alarma y la rueda de desbloqueo giran a la vez, 1:1','dientes y distancia entre ejes':'Cálculo: módulo = 2 × distancia / suma de dientes','calculo':'Cálculo a partir de otros datos','criterio':'Sin fuente: elegido para que el modelo encaje'}
F['jpm-mecanismo']='Foto jpm22 en vista cenital: pivotes y topes leídos sobre ella'
F['watchguy']='Lista de ángulos de elevación de WatchGuy'
cal=dict(nombre='Seiko 4006A, 17 rubíes',diametro=D(31.2,doc,'guia-p22'),altura=D(7.15,doc,'guia-p22'),alternanciasPorHora=D(19800,doc,'guia-p22'),anguloElevacion=D(58.4,doc,'ranfft+watchguy',None,'Sin fuente de Seiko'),reservaHoras=D(42,doc,'ranfft'),rubies=D(17,doc,'guia-p22'),amplitudMinima=D(180,doc,'guia'),
 fecha=dict(salto=D(24.0,doc,'guia',.5,'Hora del reloj; la guía dice «hacia medianoche»')),dia=dict(salto=D(25.0,doc,'guia',.75,'Hacia la 1:00')),
 alarma=dict(duracion=D(9.0,med,'video3',.3),golpesInicio=D(59,med,'video3',2),golpesFin=D(32,med,'video3',2),tonos=D([2000,4750,5500,10700],med,'video3',350),precisionMinutos=D(5,est,EST,None,'Requisito de SPEC.md')))
cal['perfilDiente']={k:D(v,est,EST,None,'En módulos; perfil de dibujo, no el de Seiko' if k!='brazo' else 'En módulos') for k,v in dict(cabeza=.95,pie=1.45,grosorRueda=1.35,grosorPinon=1.0,llanta=3.2,brazo=4.0,cubo=8.0).items()}
cal['perfilEscape']=dict(silueta=D([[.72,0],[.93,.36],[1,.44],[.985,.6],[.9,.52],[.72,.3]],est,EST,None,'Vértices de un diente: radio en fracciones del exterior y ángulo en pasos. Dibujado'),
 llanta=D(.62,est,EST,None,'Radio interior del aro, en fracciones del exterior'),brazo=D(.25,est,EST,None,'Ancho de brazos y cubo frente a una rueda normal'))
cal['vaciado']=dict(holguraAxial=D(.03,est,EST,None,'Hueco por encima y por debajo de cada pieza alojada que no va a presión'),pielMinima=D(.12,est,EST,None,'Una piel de metal más fina que esto se quita entera'),paredMinima=D(.12,est,EST,None,'Una pared más fina que esto entre dos huecos se quita'))
cal.update(MECANISMOS)
cal['escape']=dict(faseReposo=D(1,est,EST,None,'Grados de la rueda de escape en reposo: hace que cada diente caiga en su paleta'),giroAncora=D(.4,est,EST,None,'Parte del avance del escape en la que el áncora cambia de lado'),
 amplitudVolante=D(270,est,EST,None,'Grados a cada lado; la guía solo da el mínimo, 180'))
cal['fraccionImpulso']=D(.35,est,EST,None,'Parte de cada alternancia en la que avanza el escape; el resto está en reposo')
EJ=[('n108',dict(foto='jpm16',origen=[783,695],escala=.02449,giro=0,cara='puentes'),{'231660':[914,594],'251805':[625,650],'205805':[905,960],'290805':[900,370],'310470':[437,838],'301660':[540,745]}),
 ('n104',dict(foto='jpm12',origen=[796,803],escala=.0247,giro=62.4,cara='puentes'),{'231660':[763,645],'251805':[681,915],'205805':[1088,818],'290805':[557,553],'310470':[757,1170],'301660':[718,1042],'505690':[1028,602],'INTERMEDIA-ALARMA':[764,420],'CORONA-ALARMA':[951,485]}),
 ('n123',dict(foto='jpm22',origen=[846,660],escala=.02232,giro=0,cara='esfera'),{'954805':[437,682],'817805':[712,430],'820805':[749,531],'261805':[911,812],'950805':[1035,580],'957805':[1075,785],'254805':[737,1060],'281805':[1132,655]})]
json.dump([dict(vista=v,**m,certeza=med,fuente=m['foto'],ejes=e,nota='Píxeles leídos en el recorte; cada eje es donde se ve el centro de la rueda') for v,m,e in EJ],open('datos/ejes-foto.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=1)
contactos=[dict(a='936805',b='254805',motivo='La estrella de alarma empuja las paletas del martillo'),dict(a='936805',b='941805',motivo='El martillo golpea el muelle sonoro'),dict(a='936805',b='942805',motivo='El cerrojo sujeta el martillo'),dict(a='936805',b='945805',motivo='La palanca de desconexión retiene el martillo'),
 dict(a='945805',b='946805',motivo='El muelle empuja la palanca'),dict(a='251805',b='301660',motivo='Escape'),dict(a='301660',b='331610',motivo='Impulso al volante'),dict(a='331610',b='315470',motivo='El platillo va calado en el eje'),dict(a='310470',b='315470',motivo='El volante va calado en el eje'),
 dict(a='505690',b='831610',motivo='Los ganchos de la palanca empujan la rueda de sierra'),dict(a='867805',b='556805',motivo='La rueda arrastra el dedo'),dict(a='556805',b='801805',motivo='El dedo avanza el disco de fecha'),dict(a='810720',b='801805',motivo='El trinquete fija el disco'),dict(a='810720',b='811720',motivo='El muelle empuja el trinquete'),dict(a='880805',b='883805',motivo='El muelle empuja el corrector'),dict(a='880805',b='801805',motivo='El corrector avanza el disco de fecha'),
 dict(a='384805',b='282805',motivo='La báscula mueve la rueda deslizante'),dict(a='384805',b='385610',motivo='El muelle empuja la báscula'),dict(a='383805',b='354805',motivo='El tirete entra en la garganta de la tija'),dict(a='383805',b='384805',motivo='El tirete empuja la báscula'),dict(a='383805',b='388805',motivo='El muelle marca las posiciones'),dict(a='383805',b='390805',motivo='Pivote'),dict(a='354805',b='282805',motivo='La rueda desliza sobre la tija'),dict(a='354805',b='283805',motivo='El piñón gira sobre la tija'),dict(a='282805',b='283805',motivo='Dientes de rueda contra piñón al dar cuerda'),
 dict(a='942805',b='944805',motivo='El muelle empuja el cerrojo'),dict(a='943805',b='942805',motivo='La palanca mueve el cerrojo'),dict(a='943805',b='947805',motivo='El muelle marca las posiciones'),dict(a='943805',b='023968',motivo='El empujador mueve la palanca'),dict(a='8999984',b='023968',motivo='El botón empuja'),dict(a='855805',b='803805',motivo='La báscula de cambio orienta la de puesta en hora'),dict(a='875400',b='803805',motivo='El muelle empuja la báscula'),
 dict(a='205805',b='213805',motivo='El árbol gira dentro del barrilete'),dict(a='205805',b='401805',motivo='El muelle va dentro'),dict(a='213805',b='401805',motivo='El muelle engancha en el árbol'),dict(a='213805',b='285690',motivo='Cuadrado del árbol'),dict(a='218805',b='416805',motivo='El muelle engancha en el árbol'),dict(a='218805',b='290805',motivo='Cuadrado del árbol'),dict(a='381610',b='285690',motivo='El trinquete frena el rochete'),dict(a='281805',b='480805',motivo='Gira sobre su casquillo'),dict(a='803805',b='480805',motivo='La báscula pivota en el casquillo'),dict(a='803805',b='281805',motivo='Comparten eje'),
 dict(a='224805',b='225805',motivo='Roce del piñón de cañón'),dict(a='271805',b='948805',motivo='Los salientes caen en los huecos'),dict(a='948805',b='949805',motivo='El muelle la frena'),dict(a='821690',b='500808',motivo='El rotor va fijo al rodamiento'),dict(a='821690',b='835610',motivo='El soporte sujeta el rodamiento'),dict(a='838690',b='831610',motivo='Apoyo de la palanca'),dict(a='821690',b='831610',motivo='La excéntrica del rodamiento mueve la palanca'),dict(a='831610',b='839805',motivo='Apoyo'),dict(a='341805',b='310470',motivo='Los pasadores guían la espiral'),dict(a='345470',b='310470',motivo='Sujeta el pitón'),dict(a='014223',b='315470',motivo='Pivote'),dict(a='014244',b='315470',motivo='Pivote'),dict(a='867805',b='RUEDA-DIA',motivo='El pasador mueve la estrella del día'),dict(a='RUEDA-DIA',b='808805',motivo='Gira en la guarda'),dict(a='TRINQUETE-DIA',b='870805',motivo='El trinquete fija el disco del día'),dict(a='TRINQUETE-DIA',b='808805',motivo='Pivota en la guarda'),dict(a='867805',b='550805',motivo='Arandela'),dict(a='556805',b='550805',motivo='Arandela'),dict(a='934805',b='INTERMEDIA-TREN-ALARMA',motivo='La báscula lleva la rueda'),dict(a='803805',b='INTERMEDIA-AJUSTE',motivo='La báscula lleva la rueda'),dict(a='271805',b='945805',motivo='La rueda de horas pisa el talón de la palanca'),dict(a='942805',b='023155',motivo='El cerrojo gira sobre el tubo')]
W=lambda n,o:json.dump(o,open(f'datos/{n}.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=1)
W('piezas',P); W('engranes',Gg); W('fuentes',F); W('calibre',cal); W('contactos',contactos)
# ---- exterior: lo que rodea al calibre. No son piezas del 4006A: salen de una foto propia del reloj
F2,F4='frontal','videos'; fr=lambda v,m=.4,n=None:D(v,med,F2,m,n); es=lambda v,n=None:D(v,est,EST,None,n)
TR,PE,MA,AU,AN='trasera','perfiles','mandos','grabacion','anuncios'
tr=lambda v,m=.3,n=None:D(v,med,TR,m,n); pe=lambda v,m=.5,n=None:D(v,med,PE,m,n); ma=lambda v,m=.3,n=None:D(v,med,MA,m,n)
W('exterior',dict(
 fuentes={F2:'Foto propia reloj-frontal.jpeg, enderezada con una homografía (error medio 1 px, 33,5 px/mm). Escala: la punta exterior de los índices a 13,0 mm del eje; las piezas más altas que la esfera salen hasta 0,1 mm más grandes',F4:'Vídeos propios video-1 y video-2, con sol directo',
  TR:'Foto propia reloj-trasera.jpeg, enderezada con las seis muescas del fondo (error máximo 3,5 px). Escala: 16,8 mm del eje al centro de una muesca, para que la caja mida lo mismo que por delante',
  PE:'Fotos propias de los dos costados, del 30-12-2026 a las 09.33. Escala: 45 mm de punta a punta de las asas. Están algo picadas: las alturas se corrigieron con la inclinación y se ajustaron comparando capturas',
  MA:'Fotos propias del botón de las 2 fuera y dentro, del 30-12-2026 a las 09.31. Escala: el diámetro de la tapa del botón en la foto frontal',
  AU:'Grabación propia audio-tick-reloj.mp4, con el móvil pegado al reloj: el tictac solo asoma por encima de 8 kHz',
  AN:'Anuncios de relojes hermanos: 4006-7002 y 4006-7012 con cristal acrílico, y 4006-6031 con unos 13 mm de grueso. Ninguno es de la referencia de este reloj'},
 esfera=dict(radio=fr(14.6),agujero=es(.95,'Radio del paso de las agujas'),z=es([-.65,-.25],'Apoya en la arandela 491400'),color=es('#817f78','Metal bajo el barniz oscuro: ajustado a ojo para que pase de casi negro a champán como en los vídeos'),
  cepillado=D('vertical',med,F4,None,'Rayas finas de las 12 a las 6: la esfera entera se enciende y se apaga al inclinarla'),rayas=es([22,70],'Rayas por milímetro, gruesas y finas'),brillo=es([.42,.86,.16],'Aspereza, anisotropía y cuánto cambia el brillo de una raya a otra'),referencia=D('4006-7080T',doc,F2,None,'Impresa en la esfera')),
 textos=[dict(texto='SEIKO',relieve=es(.16,'Alto de las letras, que son una pieza aplicada'),contornos=fr(letras.seiko(),.05)),dict(texto='BELL-MATIC',contornos=fr(letras.bellmatic(),.05)),dict(texto='17 JEWELS',contornos=fr(letras.joyas(),.05)),dict(texto='JAPAN 4006',contornos=fr(letras.japan(),.08)),dict(texto='-7080T',contornos=fr(letras.referencia(),.08))],
 emblemas=dict(grande=fr([letras.emblema()],.04,'Bajo «17 JEWELS»'),ojo=fr([-.034,-6.73,.14],.03,'Centro y radio de su agujero')),
 indices=dict(interior=fr(9.2),exterior=fr(13.0),ancho=fr(1.13,.08),ancho12=fr(1.77,.08),z=es([-.95,-.65]),carril=fr([.27,.18],.04,'Ancho de los dos carriles laterales: índice normal y el de las 12'),ranura=es(.045,'Hueco entre los carriles y la barra central'),hueco=fr(1.08,.08,'Largo del hueco con pasta luminosa, en el extremo de fuera'),borde=fr(.07,.03,'Grueso de la pared que cierra el hueco por fuera'),barraZ=es(.03,'Lo que la barra central queda por debajo de los carriles'),luzZ=es(.15,'Hondura de la pasta'),bisel=es(.035)),
 minutos=dict(interior=fr(12.67,.06),exterior=fr(13.0,.06),trazo=fr(.11,.03),nota='Cuatro marcas entre cada dos índices, impresas en la esfera'),
 escala=dict(interior=fr(13.45,.1),exterior=fr(14.4,.1),marca=fr([13.6,14.36],.08,'De dónde a dónde llega cada marca'),marcas=D(72,med,F2,None,'Una cada 5°: diez minutos de la hora de la alarma'),gruesa=D(3,med,F2,None,'Una de cada tres es gruesa: las medias horas'),trazo=fr([.07,.2],.03,'Ancho de la fina y de la gruesa'),z=es([-1.1,-.65]),color=es('#23241f'),falda=es('#4a4b44','Franja lisa de 14,4 a 14,6 mm'),nota='Aro oscuro fijo'),
 ventana=dict(x=fr([4.95,13.6],.1),alto=fr(3.92,.1),canto=fr(.41,.05,'Ancho del borde plano del marco'),hueco=fr([5.76,12.6],.12,'Fondo del embudo'),altoHueco=fr(2.15,.1),esquina=fr([.62,.12],.12,'Radio de las esquinas del marco, por fuera y por dentro'),z=es([-1.18,-.25],'Del canto del marco al fondo del embudo'),bisel=es(.04)),
 manecillas=dict(eje=es(.1,'Radio del agujero del cubo'),caida=es(.07,'Lo que bajan los costados desde la arista central'),hondo=es(.07,'Hondura de la pasta luminosa'),filete=fr(.035,.02,'Línea oscura alrededor de la pasta'),
  hora=dict(cubo=fr(1.18,.08),largo=fr(7.97),cola=fr(2.68),ancho=fr(1.44,.06),punta=fr(.42,.08,'Radio de las esquinas'),luz=fr([4.3,7.2],.1,'De dónde a dónde llega la pasta luminosa'),anchoLuz=fr(.6,.05),z=es([-1.42,-1.22])),
  minuto=dict(cubo=fr(.88,.08),largo=fr(12.1),cola=fr(2.64),ancho=fr(1.1,.06),punta=fr(.36,.08,'Radio de las esquinas'),luz=fr([4.44,10.9],.1,'De dónde a dónde llega la pasta luminosa'),anchoLuz=fr(.44,.05),z=es([-1.85,-1.65])),
  centro=fr([.48,.36,.28],.05,'Arandela, su agujero y la punta del eje'),
  segundo=dict(cubo=es(.45),largo=es(12.4),cola=es(3.5),ancho=es(.18),z=es([-2.25,-2.14]),nota='Al reloj fotografiado le falta: su forma es inventada, solo para ver girar la rueda de segundos'),
  sombra=es([.16,-.2,.22,.5],'Desplazamiento en x e y, difuminado y fuerza de las sombras que se dibujan bajo las agujas y los índices')),
 aro=dict(interior=fr(14.6),exterior=fr(16.8,.6),z=es([-1.6,-.3]),estriado=fr([14.85,16.05],.12,'Franja estriada'),estrias=D(120,med,F2,2,'Vueltas de fase en las zonas nítidas de la foto: entre 119 y 121'),diente=fr(.5,.06,'Parte del paso que ocupa el canto'),inclinacion=es(.42,'Lo que baja la franja de fuera a dentro'),hondo=es(.26,'Hondura entre dientes'),fondo=es('#3a352e','Color del fondo, que en la foto casi siempre queda en sombra'),color=es('#c22a3a'),
  marca=fr([3.15,.62,.82],.1,'Largo del encaste rojo, y parte de su ancho y de su alto que ocupa el triángulo claro'),bordeMarca=es(.07,'Filete metálico alrededor'),colorClaro=es('#b9b48f','Pasta luminosa envejecida')),
 fechas=dict(radio=D(10.3,med,'blue27',.3),alto=D(1.45,med,F2,.2)),dias=dict(radio=fr(7.25,.2),alto=fr(.98,.15),ancho=fr(2.7,.15,'Ancho del texto: la letra es estrecha'),textos=dict(valor=['SUN','MON','TUE','WED','THU','FRI','SAT'],certeza=ded,fuente=F2,nota='En la foto solo se lee WED; el disco lleva la semana dos veces')),
 caja=dict(
  contorno=fr([[22.3,9.7],[22.25,10.6],[21.7,11.3],[19.6,13.1],[15.3,15.7],[12.3,17.1],[10,18.0],[5,19.15],[0,19.4]],.4,'Media silueta de un costado: distancia a la línea de las 3 y a la de las 12. Las cuatro asas son iguales'),
  alturas=pe([[0,-.6,2.2,4.5],[10,-.9,2.3,4.7],[16,-.9,2.6,5.3],[19,-.3,2.85,5.8],[21,.9,3.1,6.2],[22.3,2.6,3.3,6.4]],.5,'Por cada distancia a la línea de las 3: altura del canto de arriba, de la arista del costado y del borde de abajo'),
  arriba=es([[0,-1.1],[15,-1.2],[19,-.5],[21,.7],[22.3,2.4]],'Altura de la cara de arriba junto al bisel y junto a la correa'),
  chaflan=fr([.35,1.5],.3,'Lo que el costado pulido se mete hacia dentro por arriba: en las 3 y en la punta de las asas'),mete=pe(.45,.3,'Lo que se mete hacia dentro por abajo'),
  hueco=fr(9.7,.3,'Media separación entre las asas'),nucleo=fr(18.9,.4,'Radio del cuerpo entre las asas'),paso=es(16.95,'Radio interior'),
  bisel=pe([[18.55,-1.0],[18.55,-1.4],[18.95,-1.45],[19.0,-1.75],[18.85,-2.15],[18.6,-2.25],[18.5,-2.55],[18.1,-2.9],[17.6,-3.05],[17.15,-3.05]],.4,'Perfil del aro que sujeta el cristal: radio y altura, de atrás adelante'),
  cristal=dict(material=D('acrílico',ded,AN,None,'Lo dice el dueño del reloj, y así se anuncian dos relojes hermanos'),canto=pe([[17.15,-2.9],[17.1,-3.85],[16.95,-4.1],[16.6,-4.3]],.4,'Perfil del canto: radio y altura'),cupula=pe(1.0,.4,'Lo que el centro sobresale del canto'),
   brillo=es([.04,.55],'Aspereza y fuerza de los reflejos'),tinte=es('#8a7350','El canto amarillea'),tapa=es([.22,.5],'Opacidad del canto y de la franja lisa que se ve a través de él'),franja=fr([16.1,17.15],.15,'Franja lisa entre las estrías y el bisel'),franjaZ=es(-1.9),colorFranja=es('#4d4638')),
  aroFondo=tr([18.4,6.0],.4,'Aro de la caja en el que enrosca el fondo: radio y altura'),ranuraFondo=tr([18.02,5.4],.3,'Rendija entre el fondo y ese aro: radio exterior y altura a la que llega'),
  fondo=dict(canto=tr([[17.8,6.0],[17.8,7.2],[17.6,7.45],[14.9,7.45]],.4,'Perfil del aro del fondo: radio y altura'),escalon=tr([[14.9,7.45],[14.55,7.5],[14.1,7.9],[13.9,7.95]],.4,'Perfil del paso al centro'),
   muescas=D(6,doc,TR,None,'Para la llave'),muesca=tr([15.9,2.5,.45],.3,'Radio interior, ancho y hondo'),torcida=tr(-2,1,'Giro de las muescas, en grados'),
   circulos=tr([8.7,.1],.2,'Radio y ancho del círculo completo'),banda=tr([9.58,11.93,190.5,481],.2,'Franja de los rótulos: radios y ángulos, en sentido horario desde las 6 vista por detrás'),hondo=es(.09,'Hondura de lo grabado'),
   logo=tr(letras.logo_fondo(),.2,'«SEIKO», con la letra de la esfera, y el emblema en hueco'),ojoLogo=tr([1.6,3.7,.47],.1,'Centro y radio del círculo que parte el emblema en dos ganchos'),afina=tr(.07,.03,'Lo que sus trazos son más finos por cada lado que los de la esfera ampliados'),
   grabados=tr(letras.fondo(),.2,'Sin el número de serie, que es de este reloj, y sin la última cifra de la referencia, que está gastada')),
  corona=dict(radio=fr(2.75,.2),desde=es(18.7,'Donde empieza, dentro de su muesca'),hasta=fr(21.2,.3,'Final de las estrías, con la corona dentro'),estrias=ma(24,3,'Contadas por su separación en el centro'),hondo=es(.2,'Hondura de las estrías'),canto=es(.16),tapa=pe([[2.35,0],[2.3,.12],[1.9,.24],[1.2,.33],[0,.38]],.3,'Perfil de la tapa: radio y lo que sobresale')),
  boton=dict(fuera=ma(22.85,.4,'Del eje a lo más saliente de la tapa, con el botón fuera'),perfil=ma([[1.55,-5],[1.55,-2.35],[1.75,-2.3],[1.75,-2.05],[1.6,-1.95],[1.58,-1.2],[1.7,-.95],[1.72,-.8],[1.5,-.72],[1.5,-.62],[2.05,-.58],[2.12,-.45],[2.1,-.3],[1.95,-.2],[1.2,-.06],[0,0]],.3,'Radio y distancia a lo más saliente: cuello, anillo, ranura y tapa'),pliegues=ma([1,2,3,4,6,7,8,9,10,12],None,'Puntos del perfil en los que hay arista')),
  rebajes=ma([3.0,18.75,2.3,19.3],.4,'Muescas de la caja: radio y distancia al eje de la de la corona, y de la del botón')),
 tictac=dict(banda=D([8000,14000],med,AU,1000,'Hz en los que asoma'),chasquido=D(.0015,med,AU,.001,'Segundos que dura cada golpe seco'),antes=D(.016,med,AU,.003,'Segundos entre el primer roce y el golpe'),pesos=D([.45,1],ded,AU,None,'Fuerza del primer roce y del golpe'),segundo=D(.6,med,AU,.2,'Fuerza de un golpe de cada dos'),volumen=es(.02,'Casi imperceptible, como en el reloj real: el pico queda unas nueve veces más flojo que antes'))))
usa={q['ref'] for q in P if any(c['tipo']=='contorno' for c in q['cuerpos'])}
W('contornos',{r:dict(ancho=o['ancho'],alto=o['alto'],certeza=med,fuente=f"guia-p{o['pag']}",margen=.1,contorno=o['contorno'],agujeros=[a for a in o['agujeros'] if len(a)>4 and r not in('191805','112806','500808','195806')]) for r,o in C.items() if r in usa})
print(len(P),'piezas;',sum(q['cantidad'] for q in P),'unidades; rubies',sum(q['rubies']['valor'] for q in P if 'rubies' in q)); print({k:v.tolist() for k,v in A.items()}); print(M)
