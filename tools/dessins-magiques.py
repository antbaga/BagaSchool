#!/usr/bin/env python3
"""Données des fiches « Points à relier » et « Coloriage magique » (js/imprimer-magique.js).

Source : dessins au trait en couleurs plates (traits noirs épais, fond blanc) générés pour ces fiches
(copies dans les fichiers du projet : bagaschool/dessins-magiques/sources, sujets dans sujets.json)
(Gemini gemini-3.1-flash-image, prompt dans PROMPT ci-dessous), un PNG par sujet.
Sortie : img/magique/<sujet>.json, chargé à la demande par la fiche :
  - "col" : coloriage magique dans un cadre de W x H mm : "trait" = chemin SVG des traits (dessin + morceaux
    du fond + cadre), "zones" = [couleur, [[x, y, rayon inscrit], ...], chemin de la zone] (couleur -1 = blanc ; une étiquette par lobe) ;
  - "pts" : points à relier, coordonnées 0-1000 dans le carré du dessin : "det" = détails intérieurs
    (chemin SVG plein), "n" = {nombre de points: [[x, y], ...]} en partant du haut, sens horaire.
Nécessite OpenCV (opencv-python-headless) :
    python3 tools/dessins-magiques.py dossier-des-png img/magique chat fusee ...
"""
import sys, os, json
import numpy as np, cv2

PROMPT = ("A children's colouring-book illustration of {s}, cute friendly cartoon style for 4 to 7 year olds, with the natural colours one expects for this subject. "
          "Thick, smooth, uniform pure black outlines of constant width (about 1% of the image width) around every shape; every coloured area is fully closed by black lines. "
          "Flat solid colours only: no gradients, no shading, no highlights, no texture, no hatching, no soft edges. "
          "Use only these colours: red #e53935, orange #fb8c00, yellow #fdd835, green #43a047, light green #9ccc65, blue #1e88e5, light blue #81d4fa, purple #8e24aa, pink #f48fb1, brown #8d5524, beige #e8c9a0, grey #9e9e9e, and black for small details like pupils. "
          "Few large simple areas (between 6 and 20), no tiny details, no thin isolated lines. "
          "A single subject, full body visible, centred, filling about 80% of the canvas, on a pure flat white #FFFFFF background. No ground, no shadow, no frame, no text.")

# Mêmes couleurs de crayon que COULEURS dans js/imprimer-magique.js (même ordre).
PAL = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#9ccc65", "#1e88e5", "#81d4fa", "#8e24aa", "#f48fb1", "#8d5524", "#e8c9a0", "#9e9e9e", "#263238"]
RGB = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in PAL], float)
W, H, PX = 182, 186, 5             # cadre du coloriage (mm), px par mm pour le calcul
FONDS = [6, 2, 4, 8, 10]           # bleu clair, jaune, vert clair, rose, beige : couleur du fond
NIVEAUX = [10, 15, 20, 30, 40, 60]

def proche(c):
    r, g, b = c; R = RGB
    rm = (r + R[:, 0]) / 2
    d = (2 + rm / 256) * (r - R[:, 0]) ** 2 + 4 * (g - R[:, 1]) ** 2 + (2 + (255 - rm) / 256) * (b - R[:, 2]) ** 2
    if 0.299 * r + 0.587 * g + 0.114 * b > 215 and max(c) - min(c) < 30: return -1
    return int(np.argmin(d))

def nombre(v):
    """v en dixièmes -> texte court (1.5 -> "1.5", 0.5 -> ".5", 2.0 -> "2")."""
    t = f"{v / 10:.1f}"
    if t.endswith(".0"): t = t[:-2]
    if t.startswith("0."): t = t[1:]
    elif t.startswith("-0."): t = "-" + t[2:]
    return t

def chemin(mask, k, eps=0.7, holes=True):
    """Contours d'un masque -> chemin SVG (coordonnées / k, 1 décimale)."""
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_CCOMP if holes else cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    d = []
    for c in cs:
        if cv2.contourArea(c) < 4: continue
        c = cv2.approxPolyDP(c, eps, True).reshape(-1, 2) / k
        if len(c) < 3: continue
        q = np.round(c * 10).astype(int)          # dixièmes de mm, puis déplacements relatifs (fichiers plus légers)
        f = nombre
        pas = q[1:] - q[:-1]
        d.append(f"M{f(q[0][0])} {f(q[0][1])}l" + " ".join(f"{f(a)} {f(b)}" for a, b in pas) + "z")
    return "".join(d)

def indices(img):
    """Indice de crayon le plus proche pour chaque pixel (13 = blanc)."""
    a = img.reshape(-1, 3).astype(float); best = np.full(len(a), np.inf); k = np.zeros(len(a), np.int32)
    for i, R in enumerate(RGB):
        rm = (a[:, 0] + R[0]) / 2
        d = (2 + rm / 256) * (a[:, 0] - R[0]) ** 2 + 4 * (a[:, 1] - R[1]) ** 2 + (2 + (255 - rm) / 256) * (a[:, 2] - R[2]) ** 2
        m = d < best; best[m] = d[m]; k[m] = i
    lum = a @ [0.299, 0.587, 0.114]; sat = a.max(1) - a.min(1)
    k[(lum > 215) & (sat < 30)] = 13
    return k.reshape(img.shape[:2])

def lire(path):
    bgr = cv2.imread(path); rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    lum = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    ink = cv2.GaussianBlur((lum < 60).astype(np.float32), (0, 0), 1.0) > 0.5
    libre = (~ink).astype(np.uint8)
    _, lab = cv2.connectedComponents(libre, connectivity=4)
    bord = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fond = np.isin(lab, list(bord))
    sujet = ~fond
    n, l, st, _ = cv2.connectedComponentsWithStats(sujet.astype(np.uint8), connectivity=8)
    princ = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    return rgb, ink, fond, sujet, l == princ

def epaisseur(ink):
    dt = cv2.distanceTransform(ink.astype(np.uint8), cv2.DIST_L2, 5)
    return 2 * float(np.percentile(dt[dt > 0], 92))

def coloriage(rgb, ink, sujet, seed):
    ys, xs = np.nonzero(sujet); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    GW, GH = W * PX, H * PX
    s = min((GW - 14 * PX) / (x1 - x0), (GH - 14 * PX) / (y1 - y0))
    cw, ch = int((x1 - x0) * s), int((y1 - y0) * s)
    ox, oy = (GW - cw) // 2, (GH - ch) // 2
    sub = cv2.resize(rgb[y0:y1, x0:x1], (cw, ch), interpolation=cv2.INTER_AREA)
    ik = cv2.resize(ink[y0:y1, x0:x1].astype(np.float32), (cw, ch), interpolation=cv2.INTER_AREA) > 0.5
    sj = cv2.resize(sujet[y0:y1, x0:x1].astype(np.uint8), (cw, ch), interpolation=cv2.INTER_NEAREST) > 0
    INK = np.zeros((GH, GW), bool); S = np.zeros((GH, GW), bool); C = np.full((GH, GW, 3), 255, np.uint8)
    INK[oy:oy + ch, ox:ox + cw] = ik; S[oy:oy + ch, ox:ox + cw] = sj; C[oy:oy + ch, ox:ox + cw] = sub
    # Traits ramenés à 1 mm environ.
    LW = 1.0 * PX
    # Grandes taches noires (tête de coccinelle...) : zone à colorier en noir, pas un trait.
    epais = cv2.morphologyEx(INK.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(5 * PX), int(5 * PX)))) > 0
    INK = INK & ~epais
    INK0 = INK.copy()
    t = epaisseur(INK); ner = int(round((t - LW) / 2)) if t > LW + 1.5 else 0
    if ner: INK = cv2.erode(INK.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=ner) > 0
    lw = int(round(LW))
    noyau = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (lw, lw))
    # Zones de couleur dans le dessin (une tache colorée sans trait noir autour devient une zone) ;
    # les franges d'anticrénelage le long des traits sont trop fines pour survivre et rejoignent la zone voisine.
    Q = indices(cv2.medianBlur(C, 5))
    Q[epais] = 12
    bord_noir = epais & (cv2.dilate((~S).astype(np.uint8), np.ones((5, 5), np.uint8), iterations=2) > 0)
    # Petites miettes de trait isolées (reflets, poussières) : retirées.
    n, l, st, _ = cv2.connectedComponentsWithStats(INK.astype(np.uint8), connectivity=8)
    INK = INK & np.isin(l, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 1.5 * PX * PX])
    Q[INK | INK0 | ~S] = 99   # le bord des traits affinés rejoint la zone voisine (sinon double trait)
    lab = np.zeros(Q.shape, np.int32); nl = 1
    for c in np.unique(Q):
        if c == 99: continue
        m = (Q == c).astype(np.uint8)
        noy = cv2.erode(m, np.ones((3, 3), np.uint8), iterations=3)
        n, l = cv2.connectedComponents(m, connectivity=4)
        bons = np.unique(l[noy > 0]); bons = bons[bons > 0]
        for j in bons:
            mm = l == j
            if mm.sum() < 3 * PX * PX: continue
            lab[mm] = nl; nl += 1
    trou = (lab == 0)
    if trou.any() and (~trou).any():
        _, idx = cv2.distanceTransformWithLabels(trou.astype(np.uint8), cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_PIXEL)
        ys, xs = np.nonzero(~trou); table = np.zeros(idx.max() + 1, np.int32); table[1:len(ys) + 1] = lab[ys, xs]
        lab[trou] = table[idx[trou]]
    lab[~S] = 0
    front = np.zeros(lab.shape, bool)
    front[:, 1:] |= (lab[:, 1:] != lab[:, :-1]) & (lab[:, 1:] > 0) & (lab[:, :-1] > 0)
    front[1:, :] |= (lab[1:, :] != lab[:-1, :]) & (lab[1:, :] > 0) & (lab[:-1, :] > 0)
    front &= S & ~INK
    INK = INK | (cv2.dilate((front | bord_noir).astype(np.uint8), noyau) > 0) & S
    # Fond en morceaux irréguliers : cellules de Voronoï autour de germes tirés loin du dessin.
    rng = np.random.default_rng(seed)
    dist = cv2.distanceTransform((~S).astype(np.uint8), cv2.DIST_L2, 5)
    germes = []
    for _ in range(6000):
        x, y = rng.uniform(0, GW), rng.uniform(0, GH)
        if dist[int(y), int(x)] < 8 * PX: continue
        if all((x - a) ** 2 + (y - b) ** 2 > (30 * PX) ** 2 for a, b in germes): germes.append((x, y))
    yy, xx = np.mgrid[0:GH, 0:GW]
    best = np.full((GH, GW), np.inf); cell = np.zeros((GH, GW), np.int32)
    for j, (x, y) in enumerate(germes):
        d = (xx - x) ** 2 + (yy - y) ** 2; m = d < best; best[m] = d[m]; cell[m] = j + 1
    lim = np.zeros((GH, GW), bool)
    lim[:, 1:] |= cell[:, 1:] != cell[:, :-1]; lim[1:, :] |= cell[1:, :] != cell[:-1, :]
    lim = cv2.dilate(lim.astype(np.uint8), noyau) > 0
    # Les limites du fond passent sous le trait du dessin (sinon des morceaux voisins se touchent le long du contour),
    # et le contour extérieur du dessin est toujours tracé en entier.
    dedans = cv2.erode(S.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * lw + 1, 2 * lw + 1))) > 0
    anneau = S & ~(cv2.erode(S.astype(np.uint8), noyau) > 0)
    # Là où le dessin avait déjà son trait de contour, l'anneau rejoint le trait affiné (pas de double trait).
    large = S & ~(cv2.erode(S.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=ner + lw) > 0) & INK0
    anneau = anneau | large
    TR = INK | (lim & ~dedans) | anneau
    TR[:lw, :] = TR[-lw:, :] = True; TR[:, :lw] = TR[:, -lw:] = True
    # Zones = composantes des pixels sans trait.
    n, L, st, _ = cv2.connectedComponentsWithStats((~TR).astype(np.uint8), connectivity=4)
    usage = {}
    info = []
    for i in range(1, n):
        m = L == i
        dans = S[m].mean() > 0.5
        c = proche(np.median(C[m], 0)) if dans else None
        info.append((i, m, dans, c))
        if dans and c is not None and c >= 0: usage[c] = usage.get(c, 0) + int(m.sum())
    tot = sum(usage.values()) or 1
    fondc = min(FONDS, key=lambda c: usage.get(c, 0))
    zones = []
    for i, m, dans, c in info:
        if not dans: c = fondc
        mu = m.astype(np.uint8)
        dt = cv2.distanceTransform(np.pad(mu, 1), cv2.DIST_L2, 5)[1:-1, 1:-1]
        r = float(dt.max()) / PX
        if r < 0.5: continue
        # Une étiquette par lobe de la zone (ailes, pattes séparées par un étranglement).
        ets = []; dd = dt.copy()
        while len(ets) < 4:
            v = float(dd.max()) / PX
            if ets and v < max(3.0, 0.45 * r): break
            y, x = np.unravel_index(dd.argmax(), dd.shape)
            ets.append([round(x / PX, 1), round(y / PX, 1), round(v, 1)])
            cv2.circle(dd, (int(x), int(y)), int(max(v * 2.6, 14) * PX), 0, -1)
        zd = chemin(cv2.dilate(mu, np.ones((3, 3), np.uint8), iterations=max(1, lw // 2)), PX, eps=0.8, holes=True)
        zones.append([c, ets, zd])
    trait = chemin(TR, PX, eps=0.6)
    return {"w": W, "h": H, "fond": fondc, "trait": trait, "zones": zones}

def points(ink, princ):
    ys, xs = np.nonzero(princ); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    s = max(x1 - x0, y1 - y0); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    nx = lambda x: (x - cx) / s * 1000 + 500
    ny = lambda y: (y - cy) / s * 1000 + 500
    t = epaisseur(ink & princ)
    plein = princ.astype(np.uint8)
    # Contour au milieu du trait extérieur.
    mil = cv2.erode(plein, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(t) | 1, int(t) | 1)))
    cs, _ = cv2.findContours(mil, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    # Détails intérieurs : traits du dessin sauf la bande du trait extérieur.
    dfond = cv2.distanceTransform(plein, cv2.DIST_L2, 5)
    det = ink & princ & (dfond > t * 1.25)
    det = cv2.morphologyEx(det.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
    k = 1000 / s
    M = np.float32([[k, 0, 500 - cx * k], [0, k, 500 - cy * k]])
    det2 = cv2.warpAffine(det.astype(np.uint8) * 255, M, (1000, 1000), flags=cv2.INTER_AREA) > 127
    per = cv2.arcLength(c, True); lv = {}; mini = None
    silh = np.zeros(mil.shape, np.uint8); cv2.drawContours(silh, [c], -1, 1, -1)
    for n in NIVEAUX:
        lo, hi = 0.1, per / 4; best = None
        for _ in range(50):
            eps = (lo + hi) / 2; a = cv2.approxPolyDP(c, eps, True)
            if len(a) > n: lo = eps
            else: hi = eps; best = a
        a = best.reshape(-1, 2).astype(float)
        # Compléter jusqu'à n points exactement : couper l'arête la plus longue sur le contour.
        idx = [int(np.argmin(((c.reshape(-1, 2) - p) ** 2).sum(1))) for p in a]
        cc = c.reshape(-1, 2)
        while len(idx) < n:
            o = sorted(range(len(idx)), key=lambda j: -((idx[(j + 1) % len(idx)] - idx[j]) % len(cc)))[0]
            g = (idx[(o + 1) % len(idx)] - idx[o]) % len(cc)
            idx.insert(o + 1, (idx[o] + g // 2) % len(cc))
        p = [[round(nx(cc[j][0])), round(ny(cc[j][1]))] for j in idx]
        # départ : le plus haut, sens horaire (y vers le bas : aire signée positive)
        ar = sum(p[j][0] * p[(j + 1) % n][1] - p[(j + 1) % n][0] * p[j][1] for j in range(n))
        if ar < 0: p = p[::-1]
        h = min(range(n), key=lambda j: (p[j][1], p[j][0]))
        lv[n] = p[h:] + p[:h]
        # Nombre de points minimal pour reconnaître le dessin : le polygone recouvre bien la silhouette.
        poly = np.zeros(mil.shape, np.uint8); cv2.fillPoly(poly, [cc[idx].astype(np.int32)], 1)
        iou = (poly & silh).sum() / max(1, (poly | silh).sum())
        if mini is None and iou >= 0.93: mini = n
    return {"det": chemin(det2, 1, eps=0.8), "n": lv, "min": mini or 99}

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
    for j, nom in enumerate(sys.argv[3:]):
        rgb, ink, fond, sujet, princ = lire(f"{src}/{nom}.png")
        out = {"col": coloriage(rgb, ink, sujet, seed=7 + j), "pts": points(ink, princ)}
        json.dump(out, open(f"{dst}/{nom}.json", "w"), separators=(",", ":"))
        print(nom, len(out["col"]["zones"]), "zones", os.path.getsize(f"{dst}/{nom}.json") // 1024, "Ko")
