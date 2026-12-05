#!/usr/bin/env python3
"""Recopie les outils de BagaPDF dans editer/ et les met à la sauce BagaSchool.

Usage : python3 tools/sync-bagapdf.py CHEMIN/VERS/BagaPDF

Pour chaque fichier moteur de BagaPDF (FICHIERS) :
1. adresses des bibliothèques : CDN -> copies locales (VENDOR), la CSP de l'app interdit les CDN ;
2. points d'accroche BagaSchool : tools/bagapdf/patches.txt (chaque bloc doit se trouver exactement une fois) ;
3. traduction : tools/bagapdf/<fichier>.tsv (ancien<TAB>nouveau, remplacement littéral partout dans le fichier).
Puis le script liste les chaînes qui ressemblent encore à de l'anglais : à traduire dans le .tsv,
ou à ajouter à tools/bagapdf/ignorer.txt si ce n'est pas du texte affiché.
media.js n'est PAS repris : celui de BagaPDF utilise ffmpeg.wasm (GPL). editer/media.js est écrit pour BagaSchool.
"""
import os, re, sys, subprocess

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
DOSSIER = os.path.join(ICI, "bagapdf")
SORTIE = os.path.join(RACINE, "editer")
FICHIERS = ["app.js", "pdfedit.js", "tools.js", "images.js", "data.js", "svg.js", "ebook.js", "ui.js"]

# Bibliothèques : servies par l'app (editer/vendor, ou js/vendor quand l'app l'a déjà).
CDN = "https://cdn.jsdelivr.net/npm/"
VENDOR = {
    "pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js": "../js/vendor/pdfjs/pdf.worker.min.mjs",
    "xlsx@0.18.5/dist/xlsx.full.min.js": "vendor/xlsx.full.min.js",
    "docx@8.5.0/build/index.umd.js": "vendor/docx.umd.js",
    "pptxgenjs@3.12.0/dist/pptxgen.min.js": "vendor/pptxgen.min.js",
    "tesseract.js@5.1.1/dist/tesseract.min.js": "../js/vendor/tesseract/tesseract.esm.min.js",
    "tesseract.js@5.1.1/dist/worker.min.js": "../js/vendor/tesseract/worker.min.js",
    "tesseract.js-core@5.1.1": "../js/vendor/tesseract/core",
    "@cantoo/fontkit@2.0.12/dist/fontkit.umd.min.js": "vendor/fontkit.umd.min.js",
    "marked@18.4.0/lib/marked.umd.js": "vendor/marked.umd.js",
    "dejavu-fonts-ttf@2.37.3/ttf/": "vendor/dejavu/",
    "gifenc@1.0.3/dist/gifenc.esm.js": "./vendor/gifenc.esm.js",
    "@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs": "./vendor/mediapipe/vision_bundle.mjs",
    "@mediapipe/tasks-vision@0.10.14/wasm": "vendor/mediapipe/wasm",
    "svgo@4.1.0/dist/svgo.browser.js": "./vendor/svgo.browser.js",
}
AUTRES_URL = {
    "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite": "vendor/mediapipe/blaze_face_short_range.tflite",
    "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite": "vendor/mediapipe/selfie_segmenter.tflite",
}

def lire_patches():
    s = open(os.path.join(DOSSIER, "patches.txt"), encoding="utf-8").read()
    out = []
    for m in re.finditer(r"^### (\S+) : (.*?)\n<<<<\n(.*?)\n====\n(.*?)\n>>>>$", s, re.S | re.M):
        out.append((m.group(1), m.group(2), m.group(3), m.group(4)))
    return out

def lire_tsv(nom):
    p = os.path.join(DOSSIER, nom + ".tsv")
    if not os.path.exists(p): return []
    out = []
    for i, l in enumerate(open(p, encoding="utf-8").read().split("\n"), 1):
        if not l.strip() or l.startswith("#"): continue
        if "\t" not in l: sys.exit(f"{nom}.tsv ligne {i} : pas de tabulation")
        a, b = l.split("\t", 1)
        out.append((a, b))
    return out

LIT = re.compile(r"""'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`""")
ANGLAIS = re.compile(r"\b(the|your|you|this|that|with|from|file|files|page|pages|could|not|first|choose|select|add|remove|download|drop|here|and|or|of|to|is|are|no|only|each|every|click|drag|show|keep|image|images|text|size|width|height|colour|color|quality|new|use|all|none|top|bottom|left|right|center|before|after|ready|loading|working)\b", re.I)

def suspects(texte, ignorer):
    out = []
    for m in LIT.finditer(texte):
        lit = m.group(0); corps = re.sub(r"<[^>]*>|\$\{[^}]*\}", " ", lit[1:-1])
        if lit[:150] in ignorer or not re.search(r"[A-Za-z]{3,}", corps): continue
        if re.fullmatch(r"[\w.#:/@\-\[\]=*,+()% ]*", lit[1:-1]) and " " not in lit[1:-1] and not re.fullmatch(r"[A-Z][a-z]{2,}", lit[1:-1]): continue
        if re.search(r"[àâçéèêëîïôûùüœ’«»]", corps): continue
        frag = re.fullmatch(r"\s*[a-z]+( [a-z]+)*[.:,)]?\s*", corps) and corps != corps.strip()
        if frag or ANGLAIS.search(corps) or re.fullmatch(r"\s*[A-Z][a-z]+( [a-z]+)*[.…]?\s*", corps):
            out.append(lit)
    return out

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RACINE, "..", "BagaPDF")
    patches = lire_patches()
    ign_p = os.path.join(DOSSIER, "ignorer.txt")
    ignorer = set(l[:150] for l in open(ign_p, encoding="utf-8").read().split("\n") if l) if os.path.exists(ign_p) else set()
    erreurs = 0
    for nom in FICHIERS:
        t = open(os.path.join(src, nom), encoding="utf-8").read()
        t = t.replace("const CDN = '" + CDN + "';", "const CDN = '';")
        for a, b in VENDOR.items(): t = t.replace(CDN + a, b).replace("'" + a + "'", "'" + b + "'")
        for a, b in AUTRES_URL.items(): t = t.replace(a, b)
        for f, desc, old, new in patches:
            if f != nom: continue
            n = t.count(old)
            if n != 1: print(f"ERREUR {nom} : bloc « {desc} » trouvé {n} fois"); erreurs += 1; continue
            t = t.replace(old, new)
        for a, b in lire_tsv("_tous"): t = t.replace(a, b)
        tsv = lire_tsv(nom)
        faits = set(re.sub(r"^\W*|\W*$", "", b) for _, b in tsv) | set(x[1:-1] for _, b in tsv for x in LIT.findall(b))
        for a, b in tsv:
            if a not in t: print(f"  {nom} : absent (BagaPDF a changé ?) : {a[:90]}"); continue
            t = t.replace(a, b)
        reste = [x for x in dict.fromkeys(suspects(t, ignorer)) if re.sub(r"^\W*|\W*$", "", x) not in faits and x[1:-1] not in faits]
        if "cdn.jsdelivr" in t or "googleapis" in t: print(f"ERREUR {nom} : adresse externe restante"); erreurs += 1
        open(os.path.join(SORTIE, nom), "w", encoding="utf-8").write(t)
        print(f"{nom} : {len(reste)} chaîne(s) à vérifier")
        for x in reste: print("   ", x[:160])
    try:
        rev = subprocess.run(["git", "-C", src, "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
        if rev: open(os.path.join(SORTIE, "BAGAPDF_VERSION"), "w").write(rev + "\n")
    except Exception: pass
    sys.exit(1 if erreurs else 0)

main()
