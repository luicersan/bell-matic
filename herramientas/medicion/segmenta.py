"""Recorta cada pieza del catalogo (tamano natural, 9,844 px/mm) y numera los componentes para asignarles referencia."""
import cv2,numpy as np,json
K=9.844; out={}
for p,(y0,y1,x0,x1) in {'18':(860,2590,195,1855),'19':(860,2560,240,1905),'22':(300,2700,100,2000)}.items():
    im=cv2.imread(f'trabajo/guia/nativa-p{p}.jpg'); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); m=np.zeros_like(g)
    m[y0:y1,x0:x1]=(cv2.GaussianBlur(g,(0,0),1.0)[y0:y1,x0:x1]<205)*255
    c=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); n,l,s,ce=cv2.connectedComponentsWithStats(c); v=im.copy(); L=[]
    for i in range(1,n):
        x,y,w,h,a=s[i]
        if a<40 or max(w,h)<8 or w>1200: continue
        L.append((int(i),int(x),int(y),int(w),int(h),int(a)))
    # los rotulos son digitos: ~10-14 px de alto y area pequena, en fila; se omiten al dibujar si h<20 y w<14
    L=[q for q in L if not(q[4]<=21 and q[3]<=15)]
    for q in L: cv2.rectangle(v,(q[1],q[2]),(q[1]+q[3],q[2]+q[4]),(0,0,255),1); cv2.putText(v,str(q[0]),(q[1],q[2]-3),0,.55,(200,0,0),2)
    out[p]=L; cv2.imwrite(f'trabajo/fase1/seg{p}.png',v[y0-20:y1+20]); print(p,len(L))
json.dump(out,open('trabajo/fase1/seg.json','w'))
