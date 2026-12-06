#!/usr/bin/env python3
"""Version au trait (noir sur blanc, à colorier) des illustrations de l'imagier : img/anglais/ia -> img/anglais/trait.
Utilisée par les fiches d'exercices maternelle (js/imprimer-exos-mat.js). Traitement d'image seulement, aucun dessin ajouté.
À relancer après l'ajout d'illustrations (seulement les thèmes d'objets et d'animaux ; les scènes ne s'y prêtent pas) :
    mkdir /tmp/src && cp img/anglais/ia/{animals,body,christmas,clothes,food,halloween,house,school,toys,transport}-*.webp /tmp/src/
    python3 tools/illus-trait.py /tmp/src img/anglais/trait
"""
# Contour au trait (noir sur blanc) à partir des illustrations couleur : traits sombres fins (black-hat),
# bord de la silhouette, et frontières entre zones de couleurs très différentes.
import sys, os
from PIL import Image, ImageFilter
import numpy as np
def trait(path, taille=320):
    im=Image.open(path).convert("RGB")
    a=np.asarray(im).astype(float)
    lum=(0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2])
    L=Image.fromarray(lum.astype('uint8'))
    close=np.asarray(L.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))).astype(float)
    bh=close-lum
    sat=a.max(-1)-a.min(-1)
    fg=((lum<235)|(sat>25)).astype('uint8')*255
    F=Image.fromarray(fg).filter(ImageFilter.MedianFilter(5))
    edge=np.asarray(F.filter(ImageFilter.MaxFilter(3))).astype(float)-np.asarray(F.filter(ImageFilter.MinFilter(3))).astype(float)
    M=L.filter(ImageFilter.MedianFilter(7))
    g=np.asarray(M.filter(ImageFilter.MaxFilter(3))).astype(float)-np.asarray(M.filter(ImageFilter.MinFilter(3))).astype(float)
    ink=np.clip((bh-12)/40,0,1)
    ink=np.maximum(ink,edge/255)
    ink=np.maximum(ink,np.clip((g-70)/40,0,1))
    # Traits épaissis (les images sont imprimées petites, et les enfants colorient entre les traits).
    out=Image.fromarray((255-ink*255).astype('uint8')).filter(ImageFilter.MinFilter(3))
    # scène pleine image : coins non blancs
    h,w=lum.shape; c=[lum[5:25,5:25].mean(),lum[5:25,-25:-5].mean(),lum[-25:-5,5:25].mean(),lum[-25:-5,-25:-5].mean()]
    scene=sum(x<225 for x in c)>=2
    # Recadrage sur le dessin (les fiches ont des cases petites) : carré autour de l'encre, marge de 4 %.
    enc=np.argwhere(ink>0.25)
    if len(enc):
        (y0,x0),(y1,x1)=enc.min(0),enc.max(0)
        c=max(y1-y0,x1-x0)*1.08; cy,cx=(y0+y1)/2,(x0+x1)/2
        box=(int(cx-c/2),int(cy-c/2),int(cx+c/2),int(cy+c/2))
        fond=Image.new("L",(int(c),int(c)),255); fond.paste(out.crop((max(0,box[0]),max(0,box[1]),min(w,box[2]),min(h,box[3]))),(max(0,-box[0]),max(0,-box[1])))
        out=fond
    return out.resize((taille,taille),Image.LANCZOS), scene
if __name__=="__main__":
    src,dst=sys.argv[1],sys.argv[2]; os.makedirs(dst,exist_ok=True); sc=[]
    for f in sorted(os.listdir(src)):
        if not f.endswith(".webp"): continue
        o,s=trait(os.path.join(src,f))
        if s: sc.append(f[:-5]); continue
        o.save(os.path.join(dst,f),"WEBP",quality=72,method=6)
    print("scenes:",",".join(sc))
