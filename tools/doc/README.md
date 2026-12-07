# Captures et vidéos de l'aide (site/aide)

Scripts qui filment l'app avec l'exemple complet (classe de CM1 fictive, `js/demo.js`) pour la documentation.
Rien ici n'est livré dans l'app.

## Lancer

```sh
python3 -m http.server 8800 --bind 127.0.0.1   # à la racine du dépôt
cd tools/doc
node pages/cahier-journal.mjs    # captures d'une page -> site/aide/img/*.webp (+ repères à recopier)
node videos/cahier-journal.mjs   # vidéo -> site/aide/videos/cahier-journal.mp4 + affiche .webp
```

Prérequis : Node + Playwright (Chromium), Python 3 + Pillow, ffmpeg.
Le premier lancement charge l'exemple puis garde l'état dans `/tmp/doc-etat-pc.json` (ou `-tel`) : supprime-le
si l'exemple ou l'app change. Les dates de l'exemple suivent le jour du lancement.

## Fichiers

- `lib.mjs` : `ouvrir({mode:"pc"|"tel"})`, `aller(page, "#/journal")`, `capture(page, nom, {clip})`,
  `repsHTML(page, [sélecteurs], {clip})`, gestes visibles `clic`, `taper`, `glisser`, `viser`,
  annotations `doc(page, "anneau"|"etiquette"|"fleche"|"pastille"|"spot"|"titre"|"effacer", …)`,
  enregistrement `enregistreur(page, nom)` avec `start`, `camera`, `cameraSur`, `large`, `legende`,
  `sansLegende`, `affiche`, `stop`.
- `overlay.js` : calque d'annotations injecté dans la page (curseur, anneaux tracés, flèches, étiquettes, titres).
- `compose.py` : montage (zooms adoucis, légendes en bas, cadre téléphone), H.264 1600x900, 30 i/s, sans son.
- `webp.py` : PNG -> WebP.

## Règles de la doc

- Français, tutoiement, phrases courtes. Le détail va dans une infobulle `<i class="q">…</i>`.
- Pas d'emoji. Pictos Lucide via `data-i="nom"` (noms de `js/pictos.js`), logos de l'app dans `img/ico/`.
- Ne documenter que ce qui existe (vérifier dans le code). Les données restent sur l'appareil.
- Captures : recadrer (`clip`) sur la zone utile pour que le texte reste lisible. Repères sur le bord
  gauche de la cible (par défaut), légende numérotée `.reps` juste après la figure.
- Vidéos : « montrer plutôt qu'expliquer ». Un titre (2 s), 4 à 6 gestes réels avec des légendes de
  quelques mots, des anneaux ou flèches sur ce qui compte, une carte de fin. 30 à 60 s.
- Toujours `rec.large()` avant un `titre` (il couvre l'écran entier).
