import cv2,numpy as np,pymupdf,re
from scipy import ndimage as nd
PX=2094/(603/72*25.4); print(f'catalogo: {PX:.3f} px/mm segun el tamano de pagina del PDF')
def cat(p,x,y,w):
    g=cv2.imread(f'trabajo/guia/nativa-p{p}.jpg',0); c=g[y-w:y+w,x-w:x+w]<170; l,n=nd.label(nd.binary_closing(c,iterations=1)); k=np.bincount(l.ravel())[1:].argmax()+1
    ys,xs=np.where(l==k); return (np.ptp(xs)+1+np.ptp(ys)+1)/2/PX, (np.ptp(xs)+1)/PX,(np.ptp(ys)+1)/PX
for n,a in {'barrilete 205805':(18,1205,1001,75),'rochete 285690':(18,1368,1502,58),'segundos 241805':(18,678,1268,45),'tercera 231660':(18,503,1272,43),'centro 224805':(18,1766,1028,43),'horas 271805':(18,666,1515,36),'alarma 954805':(19,1231,1449,64),'platina cal. 195805':(18,1672,2297,150),'aro alarma 8608998':(19,1721,2281,165),'muelle caja 8133006':(19,1728,1845,165)}.items():
    d=cat(*a); print(f'{n:22s} diam {d[0]:.2f} mm (x {d[1]:.2f}, y {d[2]:.2f})')
# macros: circulo de la platina ajustado a puntos del borde leidos a ojo, comparado con 31,2 mm
def circ(P):
    P=np.array(P,float); A=np.c_[2*P,np.ones(len(P))]; s=np.linalg.lstsq(A,(P**2).sum(1),rcond=None)[0]; return s[0],s[1],np.sqrt(s[2]+s[0]**2+s[1]**2)
c=circ([(150,660),(330,190),(1290,150),(1525,560),(1330,1170),(760,1372),(330,1180)]); print('n123 platina r=%.0f px -> rueda alarma 954 = %.2f mm'%(c[2],248*2*31.2/(2*c[2])))
c=circ([(170,700),(300,430),(560,250),(1290,420),(1425,800),(1330,1130),(760,1440),(290,1170)]); print('n104 platina r=%.0f px -> rochete 285 = %.2f mm'%(c[2],188*31.2/c[2]))
c=circ([(148,700),(270,345),(780,75),(1290,300),(1405,570),(1360,1000),(740,1342),(280,1090)]); print('n108 platina r=%.0f px -> segundos=%.2f tercera=%.2f barrilete=%.2f mm'%(c[2],*(r*31.2/c[2] for r in (153,143,268))))
d=pymupdf.open('trabajo/guia/plus9time-4006A.pdf'); t=d[22].get_text()+d[23].get_text(); r=set(re.findall(r'\b(\d{6,7})\b',t)); print('referencias distintas en la lista de 17 rubies (OCR):',len(r))
