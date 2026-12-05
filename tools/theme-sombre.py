#!/usr/bin/env python3
"""Génère css/sombre-auto.css : version sombre des couleurs codées en dur des pages (pas des outils).

À relancer après une modification de couleurs dans les feuilles listées dans SOURCES :
    python3 tools/theme-sombre.py
Règles : fond clair -> mêlé au fond de carte sombre (garde la teinte) ; texte foncé -> clair ; bordure claire -> discrète.
Les zones qui restent claires (outil ouvert, Mon tableau, outils flottants) sont exclues par :not(...).
Les retouches à la main vont dans css/themes.css, pas ici."""
import re, pathlib
RACINE = pathlib.Path(__file__).resolve().parent.parent
SOURCES = ["css/app.css", "css/montableau.css", "css/edt-grille.css", "css/partage.css", "css/numeriser.css", "css/visite.css"]
CLAIRS = ".board,.qt-calque,body[data-view=\"montableau\"] #app,.page"
HEX = re.compile(r"#([0-9a-fA-F]{3,8})(?![0-9a-fA-F])")

def rgb(h):
    if len(h) in (3, 4): h = "".join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    a = int(h[6:8], 16) / 255 if len(h) == 8 else 1
    return r, g, b, a

def lum(h):
    r, g, b, _ = rgb(h)
    f = lambda v: (v / 255) / 12.92 if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4
    return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)

def sat(h):
    r, g, b, _ = rgb(h); return max(r, g, b) - min(r, g, b)

def fond(h):
    """Fond clair -> sombre : blanc cassé neutre = surface douce, couleur pastel = sa teinte sur la carte sombre."""
    if rgb(h)[3] < .6 or lum(h) <= .5: return None
    if sat(h) < 28 and lum(h) > .75: return "var(--doux)"
    return f"color-mix(in srgb,#{h} 22%,var(--panel))"

def fonds(val):
    vu = [False]
    def r(x):
        n = fond(x.group(1))
        if n: vu[0] = True; return n
        return x.group(0)
    v = HEX.sub(r, val)
    return v if vu[0] else None

def conv(prop, val):
    """Valeur sombre pour une déclaration, ou None si rien à changer."""
    if "url(" in val: return None
    m = HEX.search(val)
    if not m: return None
    if prop in ("background", "background-color", "background-image"): return fonds(val)
    h = m.group(1); a = rgb(h)[3]
    if a < .6: return None
    L = lum(h)
    if prop in ("background", "background-color"):
        return fonds(val)
    if prop == "color":
        if L < .12: return f"color-mix(in srgb,#{h} {35 if sat(h) > 60 else 0}%,var(--ink))"
        if L < .25 and sat(h) > 60: return f"color-mix(in srgb,#{h} 55%,#fff)"
        return None
    if prop.startswith("border") and "radius" not in prop and "width" not in prop and "collapse" not in prop:
        if L > .5: return HEX.sub(lambda x: f"color-mix(in srgb,#{x.group(1)} 20%,var(--line))" if lum(x.group(1)) > .5 else x.group(0), val)
        return None
    return None

def blocs(css):
    """Parcourt la feuille : rend (prélude @media ou None, sélecteur, déclarations)."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    i, pile = 0, []
    sel_debut = 0
    while i < len(css):
        c = css[i]
        if c == "{":
            prel = css[sel_debut:i].strip()
            if prel.startswith("@"):
                pile.append(prel); sel_debut = i + 1
            else:
                j = css.index("}", i)
                yield (pile[-1] if pile else None), prel, css[i + 1:j]
                i = j; sel_debut = j + 1
        elif c == "}":
            if pile: pile.pop()
            sel_debut = i + 1
        i += 1

# Feuilles de papier et aperçus d'impression : restent clairs comme sur la feuille imprimée.
PAPIER = re.compile(r"paper|seyes|apercu|preview|feuille|imprim")

def portee(sel):
    if PAPIER.search(sel): return None
    parts = [s.strip() for s in sel.split(",") if s.strip()]
    out = []
    for s in parts:
        if s.startswith(":root") or s.startswith("html") or "@" in s: return None
        # :where() partout : même spécificité que la règle d'origine, pour que ses variantes (.on, :hover…) gardent la main.
        out.append(f":where(html.sombre) {s}:where(:not(:is({CLAIRS}) *))")
    return ",".join(out)

def main():
    lignes = ["/* Généré par tools/theme-sombre.py : ne pas modifier à la main. */", "@media screen{"]
    for src in SOURCES:
        lignes.append(f"/* {src} */")
        for media, sel, decl in blocs((RACINE / src).read_text()):
            if media and ("print" in media or not media.startswith("@media")): continue
            nouv = []
            for d in decl.split(";"):
                if ":" not in d: continue
                p, v = d.split(":", 1); p = p.strip().lower(); v = v.strip()
                imp = "!important" in v
                v2 = conv(p, v.replace("!important", "").strip())
                if v2: nouv.append(f"{p}:{v2}{'!important' if imp else ''}")
            if not nouv: continue
            s2 = portee(sel)
            if not s2: continue
            regle = f"{s2}{{{';'.join(nouv)}}}"
            lignes.append(f"{media}{{{regle}}}" if media else regle)
    lignes.append("}")
    (RACINE / "css/sombre-auto.css").write_text("\n".join(lignes) + "\n")
    print(len(lignes) - 3, "règles")

main()
