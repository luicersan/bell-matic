"""Contorno exterior y agujeros de cada pieza del catalogo, en mm (9,844 px/mm; tornillos a 2:1), centrados en su caja."""
import cv2,numpy as np,json
K=9.844
ID={'18':{'112805':1,'122805':5,'161805':7,'171805':8,'205805':3,'213805':9,'401805':4,'224805':6,'225805':47,'231660':44,'241805':43,'251805':46,'301660':45,'310470':42,'315470':49,'331610':50,'341805':48,
 '345470':94,'261805':92,'271805':91,'281805':95,'282805':98,'283805':96,'285690':90,'381610':97,'383805':93,'384805':137,'385610':132,'388805':131,'480805':138,'957805':135,'014223':133,'014244':134,'014285':136,'014217':176,
 '354805':178,'191805':171,'505690':174,'821690':175,'831610':208,'835610':207,'838690':211,'839805':209,'550805':213,'556805':212,'803805':210,'810720':245,'811720':243,'817805':244,'820805':246,'808805':241,'855805':242,
 'perfil-224805':2,'perfil-231660':40,'perfil-241805':39,'perfil-251805':41},
 '19':{'867805':3,'875400':9,'880805':5,'883805':6,'218805':8,'254805':7,'290805':4,'416805':2,'419805':30,'934805':34,'936805':31,'942805':36,'943805':32,'944805':33,'945805':35,'946805':37,'947805':60,'948805':58,'949805':59,
 '950805':62,'952805':61,'954805':57,'8999984':63,'941805':56,'801805':83,'8133006':91,'8608998':196,'491400':252,'perfil-254805':1,
 '022150':90,'022250':88,'022251':84,'022254':85,'022256':86,'022257':87,'022266':134,'022268':133,'022365':135,'022450':137,'022455':138,'022458':136,'022462':199,'022464':200,'022466':201,'022474':203,'022573':205,'022574':204,'022575':248,'022662':249,'022776':250,'390805':251,'023968':247},
 '22':{'112806':151,'500808':155,'195806':150}}
seg=json.load(open('trabajo/fase1/seg.json')); out={}
for p,d in ID.items():
    g=cv2.imread(f'trabajo/guia/nativa-p{p}.jpg',0); L={q[0]:q for q in seg[p]}
    for ref,i in d.items():
        _,x,y,w,h,_=L[i]; m=6; c=g[y-m:y+h+m,x-m:x+w+m]; k=K*(2 if ref.startswith('022') or ref in('390805','023968') else 1)
        b=(cv2.GaussianBlur(cv2.resize(c,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC),(0,0),2.5)<200).astype(np.uint8)
        n,l,s,_=cv2.connectedComponentsWithStats(b); j=1+s[1:,4].argmax(); b=(l==j).astype(np.uint8)
        cs,hr=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); e=max(range(len(cs)),key=lambda q:cv2.contourArea(cs[q])*(hr[0][q][3]<0)); X=[]
        for q in range(len(cs)):
            if q==e or (hr[0][q][3]==e and cv2.contourArea(cs[q])>.03*(4*k)**2):
                a=cv2.approxPolyDP(cs[q],.035*4*k,True)[:,0,:].astype(float)/4
                if len(a)>2: X.append((q==e,((a-[c.shape[1]/2,c.shape[0]/2])/k*[1,-1]).round(3).tolist()))
        if ref in('112806','195806','500808','191805'): # SILUETA: trama clara; se cierra y rellena, sin agujeros
            b=(cv2.GaussianBlur(cv2.resize(c,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC),(0,0),4)<236).astype(np.uint8); b=cv2.copyMakeBorder(b,60,60,60,60,cv2.BORDER_CONSTANT); b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(37,37)))
            q=max(cv2.findContours(b,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea); a=(cv2.approxPolyDP(q,.05*4*k,True)[:,0,:].astype(float)-60)/4
            X=[(True,((a-[c.shape[1]/2,c.shape[0]/2])/k*[1,-1]).round(3).tolist())]
        X.sort(key=lambda t:-t[0]); out[ref]=dict(ancho=round(w/k,2),alto=round(h/k,2),pag=int(p),contorno=X[0][1],agujeros=[t[1] for t in X[1:]])
json.dump(out,open('trabajo/fase1/contornos.json','w')); print(len(out)); print({r:(o['ancho'],o['alto'],len(o['contorno']),len(o['agujeros'])) for r,o in out.items()})
