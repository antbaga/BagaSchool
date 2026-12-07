"""PNG -> WebP pour les captures de la documentation. Usage : webp.py entree.png sortie.webp [largeur_max]"""
import sys
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
maxw = int(sys.argv[3]) if len(sys.argv) > 3 else 2400
im = Image.open(src).convert("RGB")
if im.width > maxw:
    im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
im.save(out, "WEBP", quality=82, method=6)
