#!/usr/bin/env python3
"""Points à relier (js/data/points.js + img/anglais/points/) depuis les illustrations de l'imagier.
Pour chaque sujet : contour extérieur simplifié (approxPolyDP) à 10-60 points, départ en haut, sens horaire,
coordonnées 0-1 dans un cadre carré ; et l'image des détails intérieurs (traits sans le contour) dans le même cadre.
Demande OpenCV (pip install opencv-python-headless numpy pillow). Usage :
    python3 tools/points-relier.py img/anglais/ia img/anglais/points /tmp/points.json sujet1,sujet2,...
puis recopier le JSON dans js/data/points.js (POINTS = ...). La liste des sujets et leur nombre de points minimal
sont dans js/data/points.js (SUJETS_POINTS).
"""
import sys, json, os, cv2, numpy as np
from PIL import Image
SRC, OUT_IMG, OUT_JSON = sys.argv[1], sys.argv[2], sys.argv[3]
SUJETS = sys.argv[4].split(",")
NIVEAUX = [10, 15, 20, 25, 30, 40, 50, 60]
os.makedirs(OUT_IMG, exist_ok=True)
data = {}
def trait(rgb):
    lum = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(float)
    k = cv2.getStructuringElement(cv2.MORPH_RECT, (9, 9))
    bh = cv2.morphologyEx(lum, cv2.MORPH_CLOSE, k) - lum
    med = cv2.medianBlur(lum.astype(np.uint8), 7).astype(float)
    g = cv2.dilate(med, np.ones((3, 3))) - cv2.erode(med, np.ones((3, 3)))
    ink = np.maximum(np.clip((bh - 12) / 40, 0, 1), np.clip((g - 70) / 40, 0, 1))
    return ink
for f in SUJETS:
    rgb = np.asarray(Image.open(f"{SRC}/{f}.webp").convert("RGB"))
    lum = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY); sat = rgb.max(-1).astype(int) - rgb.min(-1)
    # Fond = pixels clairs reliés au bord (les corps blancs entourés d'un trait restent dans le dessin ; le halo clair part avec le fond).
    clair = ((lum >= 222) & (sat <= 40)).astype(np.uint8)
    nlab, lab = cv2.connectedComponents(clair, connectivity=4)
    bord = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fond = np.isin(lab, list(bord)) & (clair > 0)
    m = (~fond).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    plein = np.zeros_like(m); cv2.drawContours(plein, [c], -1, 255, -1)
    x, y, w, h = cv2.boundingRect(c); s = max(w, h) * 1.04; cx, cy = x + w / 2, y + h / 2
    x0, y0 = cx - s / 2, cy - s / 2
    norm = lambda p: [round((p[0] - x0) / s, 4), round((p[1] - y0) / s, 4)]
    per = cv2.arcLength(c, True); pts = {}
    for n in NIVEAUX:
        lo, hi = 0.1, per / 4; best = None
        for _ in range(40):
            eps = (lo + hi) / 2; a = cv2.approxPolyDP(c, eps, True)
            if len(a) > n: lo = eps
            else: hi = eps; best = a
        a = best.reshape(-1, 2)
        # départ : le point le plus haut, puis sens des aiguilles d'une montre (y vers le bas)
        if cv2.contourArea(a.astype(np.float32), oriented=True) < 0: a = a[::-1]
        i = int(np.argmin(a[:, 1] * 1000 + a[:, 0])); a = np.roll(a, -i, axis=0)
        pts[n] = [norm(p) for p in a]
    # détails : traits intérieurs seulement (masque érodé de 14 px), même cadre carré
    ink = trait(rgb)
    inner = cv2.erode(plein, np.ones((29, 29), np.uint8)) > 0
    ink = np.where(inner, ink, 0)
    det = Image.fromarray((255 - ink * 255).astype(np.uint8))
    from PIL import ImageFilter
    det = det.filter(ImageFilter.MinFilter(3))
    fond = Image.new("L", (int(s), int(s)), 255); fond.paste(det.crop((max(0, int(x0)), max(0, int(y0)), min(rgb.shape[1], int(x0 + s)), min(rgb.shape[0], int(y0 + s)))), (max(0, -int(x0)), max(0, -int(y0))))
    fond.resize((320, 320), Image.LANCZOS).save(f"{OUT_IMG}/{f}.webp", "WEBP", quality=70, method=6)
    data[f] = pts
json.dump(data, open(OUT_JSON, "w"), separators=(",", ":"))
print(len(data))
