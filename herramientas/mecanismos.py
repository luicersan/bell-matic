# Lo ejecuta genera-datos.py, con sus funciones a la vista. Pivotes, recorridos y posturas de todo lo que se mueve sin ser una rueda.
# Los ángulos van en grados desde la postura dibujada (la de jpm22: botón fuera, corona dentro), positivos en sentido antihorario visto desde la esfera.
def agujero(ref,h):
    q=Q(ref); return np.array(q['posicion']['valor'])+rota(np.array(h)*[q['cara'],1],q['giro']['valor'])
JP='jpm22'
anclar('936805',PM,med,JP,.1,'Eje visible junto a la estrella')
anclar('945805',agujero('945805',[-5.956,.572]),med,JP,.3,'Bisagra en el agujero de su cabeza')
anclar('942805',PIVC,med,JP,.1,'Gira sobre el tubo del tornillo de la platina de calendario')
anclar('943805',Q('947805')['cuerpos'][0]['taladros'][0][:2],med,JP,.15,'Gira sobre el tubo de su tornillo')
anclar('880805',agujero('880805',[-2.24,-.2]),med,JP,.3,'Agujero de su contorno; en la foto lo llena un perno remachado')
anclar('384805',agujero('384805',[3.95,.01]),est,JP,.6,'Agujero de su contorno; tapado por el cerrojo en la foto')
anclar('383805',Q('390805')['posicion']['valor'],med,JP,.3,'Gira sobre su eje')
anclar('803805',A['r281'],med,JP,.15,'Gira sobre el casquillo de la rueda de puesta en hora')
anclar('855805',agujero('855805',[-3.17,-1.61]),med,JP,.3,'Agujero de su contorno')
anclar('934805',bb(495,840),med,'jpm12',.15,'Gira sobre el tubo de su tornillo')
def mueve_(ref,posturas,cert,nota,**k):
    """posturas: ángulo en cada situación. El recorrido es lo que barren; por él se vacía la platina."""
    q=Q(ref); v=list(posturas.values()); q['posturas']=D(None,cert,EST if cert==est else 'calculo',None,nota); q['posturas']['valor']=posturas; q['recorrido']=D([min(v+[0]),max(v+[0])],cert,EST if cert==est else 'calculo',None,'Grados entre sus posturas extremas'); q.update(k)
mueve_('936805',dict(centro=GM,dentro=GM+6.5,fuera=GM-6.5),est,'Dentro: lo sujeta el cerrojo. Fuera: lo sujeta la palanca de desconexión. Al sonar oscila entre las dos')
mueve_('945805',{'suelta':0},est,'No gira en planta: bascula'); Q('945805').update(bascula=D(1.05,est,EST,None,'Grados que sube su punta al soltar el martillo, sobre la bisagra de la cabeza'),alza=D(.23,ded,'calculo',None,'Lo que sube la punta con ese giro'))
mueve_('942805',dict(fuera=0,dentro=CERR),est,'El ángulo de dentro es el que lleva su punta al martillo')
mueve_('943805',dict(fuera=0,dentro=8.5,fondo=14),est,'El botón entra y empuja su extremo superior')
mueve_('880805',dict(reposo=0,fondo=CORR),est,'Lo empuja la palanca al apretar el botón a fondo')
mueve_('383805',dict(tija1=0,tija2=11,tija3=22),est,'Sigue la garganta de la tija')
mueve_('384805',dict(libre=0,cuerda=-3.4,ajuste=5.2),est,'Con el botón fuera deja la rueda deslizante libre; dentro, contra el piñón de remontuar; con la corona sacada, contra la rueda de puesta en hora')
mueve_('803805',dict(alarma=0,hora=BASC),ded,'El ángulo que lleva su rueda de la 950805 a la 957805')
mueve_('855805',dict(tija1=0,tija2=0,tija3=-5),est,'La empuja el tirete')
mueve_('934805',dict(engranada=0,cuerda=4),est,'Cede al dar cuerda y desengrana')
mueve_('381610',dict(baja=0,alta=3),est,'Salta de diente en diente del rochete')
mueve_('810720',dict(baja=0,alta=TRF),ded,'Lo que se aparta al pasar un diente del disco')
mueve_('TRINQUETE-DIA',dict(baja=0,alta=TRD),ded,'Lo que se aparta al pasar un diente de la estrella')
Q('831610')['recorrido']=D([-4,4],est,EST,None,'Cabeceo al seguir la excéntrica'); Q('831610')['orbita']=D(.45,est,EST,None,'Radio que describe su anillo con la excéntrica')
Q('INTERMEDIA-AJUSTE')['orbita']=D(0,est,EST); Q('INTERMEDIA-AJUSTE')['arrastre']=D(dict(pivote=A['r281'].tolist(),angulos=[0,BASC]),ded,'calculo',None,'Va montada en la 803805 y se mueve con ella')
Q('INTERMEDIA-TREN-ALARMA')['arrastre']=D(dict(pivote=Q('934805')['posicion']['valor'],angulos=[0,4]),ded,'calculo',None,'Va montada en la 934805 y se mueve con ella')
del Q('INTERMEDIA-AJUSTE')['orbita']
for ref,v,n in (('354805',[0,.4,.8],'Lo que sale la tija en cada posición de la corona'),('282805',[0,.33,-.5],'Libre, dando cuerda y ajustando'),('8999984',[0,-.9,-1.5],'Botón fuera, dentro y a fondo'),('023968',[0,-.9,-1.5],'Lo empuja el eje del botón')):
    Q(ref)['desliza']=D(v,est,EST,None,n+', en mm a lo largo de su eje')
Q('023968')['direccion']=D(30,est,EST,None,'Grados: radial, hacia las 2'); Q('8999984')['direccion']=D(30,est,EST,None,'Grados: radial, hacia las 2')
Q('254805')['fase']=D(dict(estrella=11),est,EST,None,'Grados: deja la estrella en reposo con el martillo sujeto por la palanca')
Q('801805')['fase']=D(dict(rueda=FFE),est,EST,None,'Grados del primer diente: el dedo lo suelta a las 24:00')
Q('RUEDA-DIA')['fase']=D(dict(rueda=FDI),est,EST,None,'Grados del primer diente: el pasador lo suelta a la 1:00')
MECANISMOS=dict(
 disparo=dict(rampa=D(RAMPA,est,EST,None,'Grados de rueda de horas en los que la palanca vuelve a bajar: 0,5° por minuto'),subida=D(SUBE,est,EST,None,'mm')),
 martillo=dict(amplitud=D(6.5,est,EST,1.5,'Grados a cada lado; los topes de jpm22 dan unos 13° en total'),fase=D(160,est,EST,None,'Grados de adelanto del martillo respecto a la estrella: con él, las paletas la rozan sin atravesarla'),centro=D(GM,ded,'calculo',1)),
 corona=dict(pasoLibre=D(3,est,EST,None,'Posiciones de la tija')),
 rotor=dict(amplitud=D(110,est,EST,None,'Grados a cada lado con el reloj puesto: dibujado, no medido'),periodo=D(2.6,est,EST,None,'Segundos por vaivén con el reloj puesto: dibujado')),
 cuerdaCompleta=D(8,doc,'guia',None,'Vueltas del rochete; la guía (pág. 13) dice «8 or more», con el muelle suelto del todo. Las 42 h de marcha gastan 6: el resto, por deducción, es lo que conserva un reloj ya parado'))
