# Coloriages (À imprimer, maternelle) : dessins Gemini (PNG noir et blanc) -> img/coloriages/<id>.svg vectorisés.
# Usage : python tools/coloriages.py <dossier png> <img/coloriages> [id,id…]
# Besoin : pip install potracer pillow numpy scipy (venv). Prompt de génération : project files bagaschool/coloriages/gen.py.
# Étapes : seuil, retrait d'un éventuel cadre (composante qui touche le bord et fait presque toute la largeur),
# retrait des poussières, recadrage avec marge, vectorisation potrace (courbes), un seul <path> en evenodd.
import sys, os, numpy as np, concurrent.futures as cf
from PIL import Image
from scipy import ndimage
import potrace

def traiter(src, dst):
    im = np.array(Image.open(src).convert("L"))
    noir = im < 150
    lab, n = ndimage.label(noir)
    if n:
        H, W = noir.shape
        for i, sl in enumerate(ndimage.find_objects(lab), 1):
            h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            bord = sl[0].start <= 2 or sl[1].start <= 2 or sl[0].stop >= H - 2 or sl[1].stop >= W - 2
            surf = (lab[sl] == i).sum()
            if (bord and (w > 0.9 * W or h > 0.9 * H) and surf < 0.12 * h * w) or surf < 25:
                noir[lab == i] = False  # cadre fin ou poussière
    ys, xs = np.nonzero(noir)
    if not len(xs): raise ValueError("vide")
    m = 12
    y0, y1, x0, x1 = max(0, ys.min() - m), min(noir.shape[0], ys.max() + m), max(0, xs.min() - m), min(noir.shape[1], xs.max() + m)
    noir = noir[y0:y1, x0:x1]
    path = potrace.Bitmap(~noir).trace(turdsize=20, alphamax=1.0, opticurve=True, opttolerance=0.3)
    f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
    d = []
    for c in path:
        s = c.start_point
        d.append(f"M{f(s.x)} {f(s.y)}")
        for seg in c:
            if seg.is_corner: d.append(f"L{f(seg.c.x)} {f(seg.c.y)}L{f(seg.end_point.x)} {f(seg.end_point.y)}")
            else: d.append(f"C{f(seg.c1.x)} {f(seg.c1.y)} {f(seg.c2.x)} {f(seg.c2.y)} {f(seg.end_point.x)} {f(seg.end_point.y)}")
        d.append("Z")
    h, w = noir.shape
    open(dst, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><path fill="#000" fill-rule="evenodd" d="{"".join(d)}"/></svg>')
    return os.path.basename(dst), w, h, os.path.getsize(dst)

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
    only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None
    jobs = [(f"{src}/{f}", f"{dst}/{f[:-4]}.svg") for f in sorted(os.listdir(src)) if f.endswith(".png") and (not only or f[:-4] in only)]
    with cf.ProcessPoolExecutor() as ex:
        for r in ex.map(traiter, *zip(*jobs)): print(*r, flush=True)
