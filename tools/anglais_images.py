"""Images composées pour les jeux d'anglais (img/anglais/), à partir de Microsoft Fluent Emoji 3D (MIT).

- Famille : un arbre généalogique ; la personne demandée est en couleur, agrandie et entourée,
  les autres sont en gris. « me » est repéré par une étoile.
- Ajoute aussi au dossier img/emoji/ les emojis Fluent nécessaires qui manquent (WebP 256 px).

Usage : python3 tools/anglais_images.py   (télécharge les sources depuis raw.githubusercontent.com)
"""
import io, os, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageOps

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets"

def fluent(nom, personne=False):
    f = nom.lower().replace(" ", "_").replace(":", "")
    chemin = f"{urllib.parse.quote(nom)}/Default/3D/{f}_3d_default.png" if personne else f"{urllib.parse.quote(nom)}/3D/{f}_3d.png"
    with urllib.request.urlopen(f"{BASE}/{chemin}") as r:
        return Image.open(io.BytesIO(r.read())).convert("RGBA")

# Emojis ajoutés à img/emoji/ (code Unicode sans FE0F -> nom Fluent, personne ?)
EMOJIS = {"1f971": ("Yawning face", False), "1fae3": ("Face with peeking eye", False), "1f6cc": ("Person in bed", True)}

def emojis():
    for code, (nom, p) in EMOJIS.items():
        dest = os.path.join(RACINE, "img/emoji", code + ".webp")
        if not os.path.exists(dest):
            fluent(nom, p).resize((256, 256), Image.LANCZOS).save(dest, "WEBP", quality=90, method=6)

# ---------- Famille ----------
T = 1024  # image carrée : s'affiche partout (flashcard, memory, morpion…)
TETES = {  # rôle -> (source, position du centre)
    "grandpa": ("e:1f474", (375, 150)), "grandma": ("e:1f475", (565, 150)),
    "aunt": ("Woman red hair", (120, 500)), "uncle": ("Man beard", (290, 500)),
    "mum": ("e:1f469", (650, 500)), "dad": ("e:1f468", (820, 500)),
    "cousin": ("e:1f467", (205, 860)),
    "sister": ("e:1f467", (560, 860)), "me": ("Child", (735, 860)), "brother": ("e:1f466", (910, 860)),
}
TAILLE, GRAND = 160, 240
LIENS = [  # traits de l'arbre (les têtes, opaques, les recouvrent)
    ((375, 150), (565, 150)), ((470, 150), (470, 330)), ((205, 330), (735, 330)),
    ((205, 330), (205, 500)), ((735, 330), (735, 500)),
    ((120, 500), (290, 500)), ((650, 500), (820, 500)),
    ((205, 500), (205, 860)), ((735, 500), (735, 700)), ((560, 700), (910, 700)),
    ((560, 700), (560, 860)), ((910, 700), (910, 860)),
]

def tete(src):
    if src.startswith("e:"):
        return Image.open(os.path.join(RACINE, "img/emoji", src[2:] + ".webp")).convert("RGBA")
    return fluent(src, True)

def gris(im):
    # gris clair mais opaque : on reconnaît les autres membres sans les confondre avec la réponse
    g = ImageOps.grayscale(im).point(lambda v: int(120 + v * 0.5)).convert("RGBA")
    g.putalpha(im.getchannel("A"))
    return g

def coller(fond, im, centre, taille):
    im = im.resize((taille, taille), Image.LANCZOS)
    fond.alpha_composite(im, (centre[0] - taille // 2, centre[1] - taille // 2))

def famille(cible, images, etoile):
    S = 2  # suréchantillonnage pour des traits lisses
    calque = Image.new("RGBA", (T * S, T * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(calque)
    for a, b in LIENS:
        d.line([(a[0] * S, a[1] * S), (b[0] * S, b[1] * S)], fill=(200, 205, 215, 255), width=10 * S)
    fond = calque.resize((T, T), Image.LANCZOS)
    for role, (src, c) in TETES.items():
        if role != cible:
            coller(fond, gris(images[role]), c, TAILLE)
    # étoile « me »
    mc = TETES["me"][1]
    coller(fond, etoile, (mc[0] + 62, mc[1] - 62), 78)
    # la personne demandée : halo + grande tête en couleur
    c = TETES[cible][1]
    cx, cy = min(max(c[0], GRAND // 2 + 12), T - GRAND // 2 - 12), min(max(c[1], GRAND // 2 + 12), T - GRAND // 2 - 12)
    halo = Image.new("RGBA", (T * S, T * S), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    r = (GRAND // 2 + 6) * S
    hd.ellipse([cx * S - r, cy * S - r, cx * S + r, cy * S + r], fill=(255, 241, 196, 255), outline=(255, 170, 0, 255), width=12 * S)
    fond.alpha_composite(halo.resize((T, T), Image.LANCZOS))
    coller(fond, images[cible], (cx, cy + 4), GRAND - 30)
    return fond

def main():
    emojis()
    images = {role: tete(src) for role, (src, _) in TETES.items()}
    etoile = Image.open(os.path.join(RACINE, "img/emoji/2b50.webp")).convert("RGBA")
    for role in TETES:
        if role == "me":
            continue
        famille(role, images, etoile).save(os.path.join(RACINE, f"img/anglais/family-{role}.webp"), "WEBP", quality=88, method=6)

if __name__ == "__main__":
    main()
