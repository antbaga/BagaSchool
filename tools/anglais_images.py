"""Ajoute au dossier img/emoji/ les emojis Microsoft Fluent Emoji 3D (MIT) nécessaires qui manquent (WebP 256 px).
Les illustrations dessinées des thèmes d'anglais sont produites par tools/anglais_dessins.mjs.

Usage : python3 tools/anglais_images.py   (télécharge les sources depuis raw.githubusercontent.com)
"""
import io, os, urllib.parse, urllib.request
from PIL import Image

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

def main():
    emojis()

if __name__ == "__main__":
    main()
