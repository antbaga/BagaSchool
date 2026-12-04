// Numériser un document (v0.101) : analyse de la page AVANT la lecture.
// On trie l'encre de la page redressée et nettoyée :
// - lettres (servent à mesurer la taille du texte) ;
// - décorations : grosses formes pleines (ronds, bandes de couleur au bord), retirées avant la lecture ;
// - bandeaux : forme pleine avec du texte clair dedans (titre blanc sur fond de couleur), lus en négatif ;
// - cadres : contours fermés, droits, arrondis ou en pointillés, qui deviennent des encadrés ;
// - dessins : le reste de l'encre qui n'a pas la forme d'un texte, gardé en image à sa place ;
// puis on découpe la page en blocs (coupes horizontales et verticales dans les blancs, colonnes regroupées)
// dans l'ordre de lecture. Chaque bloc est ensuite lu à part (scan-ocr.js).
import { composantes, dilater, eroder, traits, tableaux } from "./scan-image.js";

const med = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const inter = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const aire = (r) => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);
const dedans = (r, c, t = 0) => r.x0 >= c.x0 - t && r.x1 <= c.x1 + t && r.y0 >= c.y0 - t && r.y1 <= c.y1 + t;

// Couverture d'un côté d'un rectangle par l'encre d'une composante (étiquette lab === id) : part des positions touchées.
function cote(lab, w, id, r, sens, bande) {
  let n = 0, t = 0;
  const L = sens === "haut" || sens === "bas" ? r.x1 - r.x0 : r.y1 - r.y0, d = Math.round(L * 0.15);
  for (let k = d; k <= L - d; k++) {
    t++;
    let ok = false;
    for (let e = 0; e < bande && !ok; e++) {
      const x = sens === "haut" || sens === "bas" ? r.x0 + k : sens === "gauche" ? r.x0 + e : r.x1 - e;
      const y = sens === "gauche" || sens === "droite" ? r.y0 + k : sens === "haut" ? r.y0 + e : r.y1 - e;
      if (lab[y * w + x] === id) ok = true;
    }
    n += ok;
  }
  return t ? n / t : 0;
}

export function analyserMiseEnPage(propre) {
  const { w, h } = propre.norm, encre = propre.encre, rgba = propre.img.d;
  // 1. Composantes d'encre et taille typique des lettres.
  const { lab, comps } = composantes(encre, w, h);
  for (const c of comps) { c.bw = c.x1 - c.x0 + 1; c.bh = c.y1 - c.y0 + 1; c.fill = c.aire / (c.bw * c.bh); }
  const lettres = comps.filter((c) => c.aire >= 12 && c.bh >= 5 && c.bh <= h * 0.04 && c.bw <= c.bh * 12 && c.fill > 0.08);
  const th = Math.max(8, med(lettres.map((c) => c.bh)) || 20);

  // 2. Tableaux et traits (droits) : repris de scan-image.js.
  const T = traits(encre, w, h), tb = tableaux(T, w, h);

  // 3. Cadres : contours fermés (dilatés pour relier les pointillés et les petits trous).
  // Les aplats (frise de bord de page, pastilles, bandeaux pleins) sont retirés d'abord : un cadre qui les touche
  // ne doit pas se fondre avec eux. Aplat = tout ce qui est à moins de q d'un carré plein de côté 2q + 1.
  const q = Math.max(3, Math.round(th * 0.4)), aplats = dilater(eroder(encre, w, h, q), w, h, q + 2), sansAplat = new Uint8Array(encre.length);
  for (let i = 0; i < encre.length; i++) sansAplat[i] = encre[i] && !aplats[i] ? 1 : 0;
  const r = Math.max(2, Math.round(th * 0.22)), dil = dilater(sansAplat, w, h, r), D = composantes(dil, w, h);
  const cadres = [];
  for (const c of D.comps) {
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
    if (bw < th * 5 || bh < th * 2.6 || bw > w * 0.995) continue;
    const rr = { x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 }, bande = Math.max(4, Math.round(r * 2 + th * 0.35));
    const cov = ["haut", "bas", "gauche", "droite"].map((s) => cote(D.lab, w, c.id, rr, s, bande));
    if (Math.min(...cov) < 0.8) continue;
    // Creux : à l'intérieur (en retrait), presque pas d'encre de ce même contour.
    const m = bande + r, x0 = c.x0 + m, x1 = c.x1 - m, y0 = c.y0 + m, y1 = c.y1 - m;
    if (x1 - x0 < th || y1 - y0 < th * 0.8) continue;
    let n = 0, t = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { t++; if (D.lab[y * w + x] === c.id) n++; }
    if (n / t > 0.12) continue;
    // Pointillés : l'encre d'origine du bord est faite de nombreux petits morceaux.
    let morceaux = new Set(), bord = 0;
    for (let x = c.x0 + Math.round(bw * 0.2); x < c.x1 - bw * 0.2; x++) for (let y = c.y0; y < c.y0 + bande; y++) { const id = lab[y * w + x]; if (id) { morceaux.add(id); bord++; } }
    cadres.push({ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, pointille: morceaux.size > (bw * 0.6) / (th * 1.2), ep: bande, id: c.id });
  }
  // Encadré dont un côté se perd dans un aplat (rectangle blanc posé sur la frise de bord de page) : on le trouve par
  // son intérieur, un blanc rectangulaire entièrement entouré d'encre.
  const dilP = dilater(encre, w, h, r), vide = new Uint8Array(encre.length);
  for (let i = 0; i < vide.length; i++) vide[i] = dilP[i] ? 0 : 1;
  const V = composantes(vide, w, h);
  for (const c of V.comps) {
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
    if (c.x0 === 0 || c.y0 === 0 || c.x1 === w - 1 || c.y1 === h - 1 || bw < th * 5 || bh < th * 2.6 || c.aire < bw * bh * 0.7) continue;
    const rr = { x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 };
    if (Math.min(...["haut", "bas", "gauche", "droite"].map((sd) => cote(V.lab, w, c.id, rr, sd, 3))) < 0.8) continue; // côtés droits
    const m = r + Math.max(4, Math.round(th * 0.3)), k = { x0: Math.max(0, c.x0 - m), y0: Math.max(0, c.y0 - m), x1: Math.min(w - 1, c.x1 + m), y1: Math.min(h - 1, c.y1 + m) };
    if (cadres.some((o) => inter(o, k) > aire(k) * 0.6)) continue;
    cadres.push({ ...k, pointille: false, ep: Math.max(4, Math.round(r * 2 + th * 0.35)), interieur: rr });
  }
  // Un tableau d'une seule case est un cadre ; un « cadre » qui est en fait la grille d'un tableau est retiré.
  const cadresT = cadres.filter((c) => !tb.tableaux.some((t) => inter(t, c) > aire(c) * 0.6));
  for (const c of tb.cadres) if (!cadresT.some((k) => inter(k, c) > aire(c) * 0.6)) cadresT.push({ ...c, pointille: false, ep: 6 });
  // Cadre qui entoure toute la page ou presque : bordure décorative, pas un encadré.
  const cadresF = cadresT.filter((c) => aire(c) < w * h * 0.8);

  // 4. Décorations, bandeaux et dessins parmi les grosses composantes qui ne sont ni des lettres ni des cadres.
  // Composante qui appartient au contour d'un cadre : un de ses pixels porte l'étiquette du cadre dans l'image dilatée.
  const idsK = new Set(cadresF.filter((k) => k.id !== undefined).map((k) => k.id));
  const surCadre = (c) => {
    if (c.bw <= th * 3 && c.bh <= th * 3) return false;
    for (let x = c.x0; x <= c.x1; x++) { const i = c.y0 * w + x; if (lab[i] === c.id) return idsK.has(D.lab[i]); }
    return false;
  };
  // Cases à cocher : petit carré creux de la taille d'une lettre, quatre côtés et quatre coins encrés.
  const cases = [];
  for (const c of comps) {
    if (c.bw < th * 0.8 || c.bh < th * 0.8 || c.bw > th * 3.2 || c.bh > th * 3.2) continue;
    const ar = c.bw / c.bh; if (ar < 0.75 || ar > 1.33) continue;
    const r = caseACocher(lab, w, c);
    if (r) { cases.push({ x0: c.x0, y0: c.y0, x1: c.x1 + 1, y1: c.y1 + 1, cochee: r.cochee, id: c.id }); c.estCase = true; }
  }
  // Cases blanches sans bord sur papier teinté : petit carré plus clair que le papier, vide d'encre.
  if (propre.clair) {
    const C = composantes(propre.clair, w, h);
    for (const c of C.comps) {
      const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
      if (bw < th * 0.7 || bh < th * 0.7 || bw > th * 3.2 || bh > th * 2.6 || bw / bh < 0.7 || bw / bh > 1.8 || c.aire < bw * bh * 0.72) continue;
      let k = 0; for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) k += encre[y * w + x];
      if (k > bw * bh * 0.08 || cases.some((o) => o.x0 < c.x1 && o.x1 > c.x0 && o.y0 < c.y1 && o.y1 > c.y0)) continue;
      cases.push({ x0: c.x0, y0: c.y0, x1: c.x1 + 1, y1: c.y1 + 1, cochee: false, blanche: true });
    }
  }
  const enLigne = lettresEnLigne(comps.filter((c) => !c.estCase), th);
  // Étendue du texte (lettres en ligne) : ce qui est entièrement au-delà, dans la marge, est du décor.
  const xs0 = comps.filter((c) => enLigne.has(c.id)).map((c) => c.x0).sort((a, b) => a - b), xs1 = comps.filter((c) => enLigne.has(c.id)).map((c) => c.x1).sort((a, b) => a - b);
  const X0 = xs0.length ? xs0[Math.floor(xs0.length * 0.01)] : 0, X1 = xs1.length ? xs1[Math.ceil(xs1.length * 0.99) - 1] : w;
  const deco = [], bandeaux = [], dessins = [];
  // Rectangle d'un bandeau dans sa composante : la plus longue suite de rangées presque pleines, réduite aux colonnes
  // pleines (une ombre peut déborder sur les côtés), puis étendue aux rangées de texte (les deux bords encrés).
  const serrer = (c) => {
    const pleines = [];
    for (let y = c.y0; y <= c.y1; y++) { let k = 0; for (let x = c.x0; x <= c.x1; x += 2) k += encre[y * w + x]; pleines.push(k / Math.ceil((c.bw + 1) / 2) > 0.8); }
    let best = null;
    for (let i = 0; i < pleines.length; ) { if (!pleines[i]) { i++; continue; } let j = i; while (j < pleines.length && pleines[j]) j++; if (!best || j - i > best[1] - best[0]) best = [i, j]; i = j; }
    if (!best) return null;
    const r1 = { x0: c.x0, x1: c.x1 + 1, y0: c.y0 + best[0], y1: c.y0 + best[1] }, hb = r1.y1 - r1.y0;
    const col = (x) => { let k = 0; for (let y = r1.y0; y < r1.y1; y++) k += encre[y * w + x]; return k / Math.max(1, hb); };
    while (r1.x0 < r1.x1 && col(r1.x0) < 0.6) r1.x0++;
    while (r1.x1 - 1 > r1.x0 && col(r1.x1 - 1) < 0.6) r1.x1--;
    const bords = (y) => y >= 0 && y < h && encre[y * w + r1.x0 + 3] && encre[y * w + r1.x1 - 4];
    while (r1.y0 > c.y0 && bords(r1.y0 - 1)) r1.y0--;
    while (r1.y1 <= c.y1 && bords(r1.y1)) r1.y1++;
    return r1.x1 - r1.x0 > th * 4 ? r1 : null;
  };
  const lignesT = comps.filter((c) => c.bh >= th * 0.5 && c.bh <= th * 7 && c.bw <= c.bh * 6 && c.bw >= 2);
  for (const c of comps) {
    if (c.bw < th * 0.9 || c.bh < th * 0.9) continue;
    const r0 = { x0: c.x0, y0: c.y0, x1: c.x1 + 1, y1: c.y1 + 1 };
    if (surCadre(c) || c.estCase) continue; // le contour d'un cadre, une case à cocher
    if (tb.tableaux.some((t) => dedans(c, t, 6))) continue;
    if (T.h.concat(T.v).some((s) => dedans(c, s, 4))) continue; // un trait
    // Rond plein (pastille) : contour de disque, intérieur sans trou (contrairement à « o » ou « a »).
    const disque = c.fill > 0.66 && c.fill < 0.88 && c.bw / c.bh > 0.8 && c.bw / c.bh < 1.25;
    if (disque && plein(encre, w, c) > 0.97 && rond(lab, w, c)) { deco.push({ ...r0, id: c.id }); continue; }
    if (enLigne.has(c.id)) continue; // grosse lettre d'un titre
    // Marge extérieure (pastilles, numéro de page dans un rond, frise) : décor.
    const marge = c.x1 < Math.max(w * 0.09, X0) || c.x0 > Math.min(w * 0.91, X1) || c.y1 < h * 0.04 || c.y0 > h * 0.95;
    // … sauf une lettre collée à une ligne de texte (initiale d'une ligne qui commence près du bord).
    const colle = () => lignesT.some((o) => o !== c && Math.min(c.y1, o.y1) - Math.max(c.y0, o.y0) > Math.min(c.bh, o.bh) * 0.4 && Math.max(o.x0 - c.x1, c.x0 - o.x1) < Math.max(c.bh, th) * 1.0 && o.bh > c.bh * 0.35 && o.bh < c.bh * 2.5);
    // … ou un mot à la taille du texte, peu rempli (« non » en bout de ligne de formulaire).
    const motTexte = c.bh >= th * 0.8 && c.bh <= th * 1.6 && c.bw >= c.bh * 1.5 && c.fill < 0.6;
    if (marge && c.bw < w * 0.2 && c.bh < h * 0.2 && !motTexte && !colle()) { deco.push({ ...r0, id: c.id }); continue; }
    if (c.aire < th * th * 0.6) continue;
    // Trous clairs dans une forme pleine : du texte en négatif (bandeau de titre, parfois à peine plus haut que le texte).
    if (c.fill > 0.5 && c.bw >= th * 6 && c.bh <= th * 6 && c.bh >= th * 1.3) {
      let trous = 0;
      for (let y = c.y0 + 2; y < c.y1 - 1; y += 2) for (let x = c.x0 + 2; x < c.x1 - 1; x += 2) if (!encre[y * w + x]) trous++;
      if (trous > 30) {
        // Une ligne de texte collée au-dessus ou au-dessous fait partie de la composante : on garde les rangées du bandeau.
        const r1 = serrer(c), rb = { ...r0 };
        if (r1 && r1.y1 - r1.y0 >= th * 1.2) { if (r1.y0 - r0.y0 > th * 0.6) rb.y0 = r1.y0; if (r0.y1 - r1.y1 > th * 0.6) rb.y1 = r1.y1; }
        bandeaux.push({ ...rb, coul: couleurMoyenne(rgba, encre, w, rb) });
        continue;
      }
    }
    const grand = c.bw >= th * 2.2 && c.bh >= th * 2.2;
    if (!grand) continue;
    const auBord = c.x0 < w * 0.04 || c.x1 > w * 0.96 || c.y0 < h * 0.03 || c.y1 > h * 0.97;
    // Bandeau collé à une ombre de bord de page (détection trop large) : on cherche la bande de rangées pleines.
    if (auBord && c.fill > 0.45 && c.bw >= th * 6) {
      const r1 = serrer(c);
      if (r1) {
        const hb = r1.y1 - r1.y0;
        let trous = 0;
        for (let y = r1.y0 + 2; y < r1.y1 - 1; y += 2) for (let x = r1.x0 + 2; x < r1.x1 - 1; x += 2) if (!encre[y * w + x]) trous++;
        if (hb >= th * 1.3 && hb <= th * 6 && trous > 30) { deco.push({ ...r0, id: c.id }); bandeaux.push({ ...r1, coul: couleurMoyenne(rgba, encre, w, r1) }); continue; }
      }
    }
    if ((c.fill > 0.45 && auBord && (c.bh > h * 0.15 || c.bw > w * 0.15)) || (c.fill > 0.88 && !auBord)) { deco.push({ ...r0, id: c.id }); continue; }
    if (auBord && (c.bh > h * 0.25 || c.bw > w * 0.25)) { deco.push({ ...r0, id: c.id }); continue; }
    dessins.push({ ...r0, id: c.id });
  }
  // Bandeau coupé en deux par une pastille claire (« l'assuré(e) » avec le « e » dans un rond) : morceaux réunis.
  bandeaux.sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i < bandeaux.length; i++) for (let j = i + 1; j < bandeaux.length; j++) {
    const a = bandeaux[i], b = bandeaux[j], ha = Math.min(a.y1 - a.y0, b.y1 - b.y0);
    if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < ha * 0.6 || b.x0 - a.x1 > ha * 2.5 || b.x0 < a.x0) continue;
    Object.assign(a, { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) });
    bandeaux.splice(j, 1); j = i;
  }
  // Dessins proches regroupés (un dessin au trait est souvent fait de plusieurs morceaux).
  const figures = regrouper(dessins, th * 1.2).filter((f) => f.x1 - f.x0 >= th * 2.5 && f.y1 - f.y0 >= th * 2.5);
  const ids = new Set([...deco, ...dessins].map((d) => d.id));

  // 5. Masque du texte : encre sans décorations, dessins, contours de cadres ni traits de tableau.
  const texte = new Uint8Array(encre);
  for (let i = 0; i < texte.length; i++) if (texte[i] && ids.has(lab[i])) texte[i] = 0;
  // Contour des cadres (y compris les coins arrondis et les pointillés) : toute l'encre de la composante dilatée du cadre.
  const idsCadres = new Set(cadresF.filter((k) => k.id !== undefined).map((k) => k.id));
  for (let i = 0; i < texte.length; i++) if (texte[i] && idsCadres.has(D.lab[i])) texte[i] = 0;
  const bordsCadres = cadresF.filter((k) => k.id === undefined);
  // Cadre trouvé par son intérieur : son contour est l'encre entre l'intérieur et le rectangle extérieur.
  for (const k of cadresF) if (k.interieur) for (let y = k.y0; y <= k.y1; y++) for (let x = k.x0; x <= k.x1; x++) {
    const I = k.interieur; if (x >= I.x0 && x <= I.x1 && y >= I.y0 && y <= I.y1) continue; texte[y * w + x] = 0;
  }
  const idsCases = new Set(cases.map((k) => k.id));
  for (let i = 0; i < texte.length; i++) if (texte[i] && idsCases.has(lab[i])) texte[i] = 0; // les cases sont rendues à part
  for (const b of bandeaux) effacerRect(texte, w, h, b, 2); // le texte d'un bandeau est lu à part, en négatif
  for (const s of [...T.h, ...T.v, ...T.vCourts]) if (tb.tableaux.some((t) => dedans(s, t, 6)) || bordsCadres.some((k) => dedans(s, k, 6))) effacerRect(texte, w, h, s, 2);

  // 6. Traits isolés (lignes à compléter, soulignements) : hors tableaux et hors bords de cadres.
  const presCadre = (s) => cadresF.some((k) => (Math.abs(s.y - k.y0) < k.ep * 2 || Math.abs(s.y - k.y1) < k.ep * 2) && s.x0 >= k.x0 - 8 && s.x1 <= k.x1 + 8);
  const lignes = [...tb.restes, ...T.p].filter((s) => !tb.tableaux.some((t) => dedans(s, t, 8)) && !presCadre(s));

  // 7. Découpe en blocs dans l'ordre de lecture.
  const atomes = [
    ...tb.tableaux.map((t) => ({ genre: "tableau", ...rect(t), t })),
    ...cadresF.map((k) => ({ genre: "cadre", ...rect(k), k })),
    ...figures.map((f) => ({ genre: "figure", ...rect(f) })),
    ...bandeaux.map((b) => ({ genre: "bandeau", ...rect(b), coul: b.coul })),
  ].filter((a, i, all) => !(a.genre === "figure" && all.some((b, j) => j !== i && b.genre !== "cadre" && dedans(a, b, 4) && aire(b) > aire(a))));
  const arbre = decouper({ x0: 0, y0: 0, x1: w, y1: h }, { texte, w, h, th, atomes, lignes, cadres: cadresF, lettres: lettres.filter((c) => !ids.has(c.id)) });
  return { w, h, th, arbre, deco, cases, cadres: cadresF, tableaux: tb.tableaux, traits: lignes, bruts: T, texte, figures, bandeaux, lettres: lettres.filter((c) => !ids.has(c.id)) };
}

const rect = (r) => ({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 });
function effacerRect(m, w, h, r, marge) {
  const x0 = Math.max(0, Math.floor(r.x0 - marge)), x1 = Math.min(w - 1, Math.ceil(r.x1 + marge)), y0 = Math.max(0, Math.floor(r.y0 - marge)), y1 = Math.min(h - 1, Math.ceil(r.y1 + marge));
  for (let y = y0; y <= y1; y++) m.fill(0, y * w + x0, y * w + x1 + 1);
}
function regrouper(rs, d) {
  const out = rs.map(rect);
  for (let fait = true; fait;) {
    fait = false;
    for (let i = 0; i < out.length && !fait; i++) for (let j = i + 1; j < out.length && !fait; j++) {
      const a = out[i], b = out[j];
      if (a.x0 - d <= b.x1 && b.x0 - d <= a.x1 && a.y0 - d <= b.y1 && b.y0 - d <= a.y1) {
        out[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }; out.splice(j, 1); fait = true;
      }
    }
  }
  return out;
}
// Composantes qui font partie d'une ligne de texte : au moins deux voisines de taille proche, alignées, rapprochées.
function lettresEnLigne(comps, th) {
  const cand = comps.filter((c) => c.bh >= th * 0.5 && c.bh <= th * 7 && c.bw <= c.bh * 6), seaux = new Map(), out = new Set();
  const cle = (y) => Math.floor(y / th);
  for (const c of cand) { const k = cle((c.y0 + c.y1) / 2); if (!seaux.has(k)) seaux.set(k, []); seaux.get(k).push(c); }
  for (const c of cand) {
    if (c.bw < th * 1.2 && c.bh < th * 1.2) continue;
    const cy = (c.y0 + c.y1) / 2, k = cle(cy); let n = 0;
    for (let d = -Math.ceil(c.bh / th); d <= Math.ceil(c.bh / th) && n < 2; d++) for (const o of seaux.get(k + d) || []) {
      if (o === c || o.bh < c.bh * 0.35 || o.bh > c.bh * 2.5) continue;
      const vy = Math.min(c.y1, o.y1) - Math.max(c.y0, o.y0); if (vy < Math.min(c.bh, o.bh) * 0.4) continue;
      const gx = Math.max(o.x0 - c.x1, c.x0 - o.x1); if (gx > Math.max(c.bh, o.bh) * 0.6) continue;
      n++; break;
    }
    if (n >= 1) out.add(c.id);
  }
  return out;
}
// Part d'encre au centre d'une composante (moitié centrale de sa boîte).
// Vrai disque : coins de la boîte vides et largeur de chaque rangée proche de celle d'un cercle (pas « x » ni « a » gras).
function rond(lab, w, c) {
  const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2, rx = c.bw / 2, ry = c.bh / 2;
  let ecart = 0, n = 0;
  for (let y = c.y0; y <= c.y1; y++) {
    let k = 0; for (let x = c.x0; x <= c.x1; x++) if (lab[y * w + x] === c.id) k++;
    const v = (y + 0.5 - cy) / ry, attendu = v * v < 1 ? 2 * rx * Math.sqrt(1 - v * v) : 0;
    ecart += Math.abs(k - attendu); n += 2 * rx;
  }
  return n > 0 && ecart / n < 0.12;
}
// Petit carré creux : côtés presque entièrement encrés, coins encrés, intérieur clair (ou une croix : case cochée).
function caseACocher(lab, w, c) {
  const id = c.id, at = (x, y) => lab[y * w + x] === id;
  const e = Math.max(1, Math.round(Math.min(c.bw, c.bh) * 0.1)); // côtés droits : presque tout sur le bord même
  const cote = (pts) => pts.filter(([x, y]) => { for (let d = 0; d <= e; d++) if (at(x, y) || at(x + (pts.dx || 0) * d, y + (pts.dy || 0) * d)) return true; return false; }).length / pts.length;
  const H = [], B = [], G = [], D = [];
  for (let x = c.x0 + 1; x < c.x1; x++) { H.push([x, c.y0]); B.push([x, c.y1]); }
  for (let y = c.y0 + 1; y < c.y1; y++) { G.push([c.x0, y]); D.push([c.x1, y]); }
  H.dy = 1; B.dy = -1; G.dx = 1; D.dx = -1;
  const cmin = Math.min(cote(H), cote(B), cote(G), cote(D));
  if (cmin < 0.75) return null;
  const coin = (x, y, sx, sy) => { for (let i = 0; i <= e; i++) for (let j = 0; j <= e; j++) if (at(x + sx * i, y + sy * j)) return true; return false; };
  if (!coin(c.x0, c.y0, 1, 1) || !coin(c.x1, c.y0, -1, 1) || !coin(c.x0, c.y1, 1, -1) || !coin(c.x1, c.y1, -1, -1)) return null;
  let n = 0, t = 0;
  for (let y = c.y0 + e + 1; y < c.y1 - e; y++) for (let x = c.x0 + e + 1; x < c.x1 - e; x++) { t++; if (at(x, y)) n++; }
  if (!t) return null;
  const r = n / t;
  if (r < 0.06) return { cochee: false };
  // Case cochée : une croix, de l'encre sur les deux diagonales (pas une lettre ronde empâtée).
  const diag = (sens) => { let k = 0; for (let i = 2; i <= 8; i++) { const f = i / 10, x = Math.round(c.x0 + c.bw * f), y = Math.round(sens ? c.y0 + c.bh * f : c.y1 - c.bh * f); if (at(x, y) || at(x + 1, y) || at(x - 1, y)) k++; } return k >= 6; };
  return r < 0.45 && cmin >= 0.92 && diag(true) && diag(false) ? { cochee: true } : null; // côtés bien fermés (pas un « N »)
}
function plein(encre, w, c) {
  let n = 0, t = 0;
  for (let y = Math.round(c.y0 + c.bh * 0.25); y < c.y1 - c.bh * 0.25; y++) for (let x = Math.round(c.x0 + c.bw * 0.25); x < c.x1 - c.bw * 0.25; x++) { t++; n += encre[y * w + x]; }
  return t ? n / t : 0;
}
function couleurMoyenne(d, encre, w, r) {
  let R = 0, G = 0, B = 0, n = 0;
  for (let y = r.y0; y < r.y1; y += 3) for (let x = r.x0; x < r.x1; x += 3) { const i = y * w + x; if (!encre[i]) continue; R += d[i * 4]; G += d[i * 4 + 1]; B += d[i * 4 + 2]; n++; }
  return n ? "#" + [R, G, B].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("") : "#666666";
}

// ---------- découpe en blocs ----------
// Profil d'encre (texte + atomes pleins) d'un rectangle, sur une grille réduite.
function profils(Z, rc) {
  const { texte, w, atomes } = Z, k = Z.k;
  const W = Math.ceil((rc.x1 - rc.x0) / k), H = Math.ceil((rc.y1 - rc.y0) / k), g = new Uint8Array(W * H), obs = new Uint8Array(W * H);
  for (let y = rc.y0; y < rc.y1; y++) {
    const gy = ((y - rc.y0) / k) | 0, o = y * w;
    for (let x = rc.x0; x < rc.x1; x++) if (texte[o + x]) g[gy * W + (((x - rc.x0) / k) | 0)] = 1;
  }
  for (const a of atomes) {
    if (!inter(a, rc)) continue;
    const gx0 = Math.max(0, ((a.x0 - rc.x0) / k) | 0), gx1 = Math.min(W - 1, ((a.x1 - rc.x0) / k) | 0), gy0 = Math.max(0, ((a.y0 - rc.y0) / k) | 0), gy1 = Math.min(H - 1, ((a.y1 - rc.y0) / k) | 0);
    for (let y = gy0; y <= gy1; y++) for (let x = gx0; x <= gx1; x++) { g[y * W + x] = 1; obs[y * W + x] = 1; }
  }
  for (const s of Z.lignes) {
    if (!inter({ x0: s.x0, x1: s.x1, y0: s.y0 - 1, y1: s.y1 + 1 }, rc)) continue;
    const gy = Math.min(H - 1, Math.max(0, ((s.y - rc.y0) / k) | 0));
    for (let x = Math.max(0, ((s.x0 - rc.x0) / k) | 0); x <= Math.min(W - 1, ((s.x1 - rc.x0) / k) | 0); x++) g[gy * W + x] = 1;
  }
  return { g, obs, W, H };
}
// Blancs d'un profil (suites de zéros d'au moins min cases), bords exclus.
function blancs(p, min) {
  const out = []; let d = -1;
  const deb = p.findIndex((v) => v), fin = p.length - 1 - [...p].reverse().findIndex((v) => v);
  if (deb < 0) return { out, deb: -1, fin: -1 };
  for (let i = deb; i <= fin + 1; i++) {
    if (i <= fin && !p[i]) { if (d < 0) d = i; continue; }
    if (d >= 0 && i - d >= min) out.push([d, i]);
    d = -1;
  }
  return { out, deb, fin };
}

function decouper(rc, Z0) {
  const Z = { ...Z0, k: Math.max(2, Math.round(Z0.th / 5)) };
  const noeud = coupe(rc, Z, 0);
  return noeud;
}

// Coupe récursive. Renvoie { genre: "pile" (de haut en bas) | "rangee" (côte à côte) | "bloc" | atome, x0..y1, enfants }.
function coupe(rc, Z, prof) {
  const { th, k } = Z;
  const P = profils(Z, rc);
  const rows = new Uint8Array(P.H), cols = new Uint8Array(P.W);
  for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) if (P.g[y * P.W + x]) { rows[y] = 1; cols[x] = 1; }
  const by = blancs(rows, 1), bx = blancs(cols, 1);
  if (by.deb < 0) return null;
  // Rectangle resserré sur l'encre.
  const r = { x0: rc.x0 + bx.deb * k, x1: Math.min(rc.x1, rc.x0 + (bx.fin + 1) * k), y0: rc.y0 + by.deb * k, y1: Math.min(rc.y1, rc.y0 + (by.fin + 1) * k) };
  // Un atome qui occupe tout le rectangle : on s'arrête (un cadre est découpé à l'intérieur).
  // (sans texte notable qui dépasse : une ligne « Réponse : … » juste sous un encadré n'est pas avalée)
  const dehors = (a) => { let n = 0; for (let y = r.y0; y < r.y1; y += 2) for (let x = r.x0; x < r.x1; x += 2) if (Z.texte[y * Z.w + x] && (x < a.x0 || x > a.x1 || y < a.y0 || y > a.y1)) n += 4; return n; };
  const at = Z.atomes.find((a) => inter(a, r) > aire(r) * 0.85 && aire(a) <= aire(r) * 1.25 && dehors(a) < th * th * 1.5);
  if (at) return atomeNoeud(at, Z, prof);
  if (prof > 14) return { genre: "bloc", ...r };
  // Taille des lettres ici (un grand titre a de grands blancs entre ses mots).
  const ici = Z.lettres.filter((c) => c.x0 >= r.x0 && c.x1 <= r.x1 && c.y0 >= r.y0 && c.y1 <= r.y1).map((c) => c.bh);
  const thL = Math.max(th, ici.length >= 3 ? med(ici) : th);
  // Gouttières verticales sur toute la hauteur : larges (colonnes) ou étroites entre deux atomes (cadres côte à côte).
  // Une seule ligne de texte : on ne la coupe qu'aux très grands blancs (« Prénom : …… Date : …… »).
  const uneLigne = r.y1 - r.y0 < thL * 2.4;
  const gx = blancsColonnes(P, cols, uneLigne ? thL * 2 : thL, k).map(([a, b]) => rc.x0 + ((a + b) / 2) * k);
  if (gx.length) return assembler("rangee", r, [r.x0, ...gx, r.x1].slice(0, -1).map((x, i, a) => ({ ...r, x0: Math.round(x), x1: Math.round(i < a.length - 1 ? a[i + 1] : r.x1) })), Z, prof);
  // Blancs horizontaux : entre deux lignes de texte écartées d'au moins ~une hauteur de lettre.
  // Sauf entre deux lignes d'un même grand titre : des lettres hautes juste au-dessus et juste en dessous, l'une sous l'autre, avec un blanc petit pour leur taille.
  const memeTitre = ([a, b]) => {
    const ya = rc.y0 + a * k, yb = rc.y0 + b * k, gap = yb - ya;
    const haut = Z.lettres.filter((c) => c.y1 <= ya + k && c.y1 >= ya - c.bh * 0.5 && c.x0 >= r.x0 && c.x1 <= r.x1 && c.bh > gap / 0.55 && c.bh > th * 1.5);
    if (!haut.length) return false;
    return Z.lettres.some((c) => c.y0 >= yb - k && c.y0 <= yb + c.bh * 0.5 && c.bh > th * 1.5 && haut.some((d) => c.y0 - d.y1 < Math.min(c.bh, d.bh) * 0.6 && Math.min(c.x1, d.x1) - Math.max(c.x0, d.x0) > -c.bh * 3 && Math.abs(c.bh - d.bh) < Math.max(c.bh, d.bh) * 0.35));
  };
  // … et tout blanc, même mince, qui longe un bandeau ou un encadré large (collé à la ligne d'avant ou d'après).
  const bandeaux = Z.atomes.filter((a) => (a.genre === "bandeau" || a.genre === "cadre") && inter(a, r) > aire(a) * 0.8 && a.x1 - a.x0 > (r.x1 - r.x0) * 0.5);
  const longe = ([a, b]) => bandeaux.some((t) => Math.abs(rc.y0 + b * k - t.y0) <= k * 2 || Math.abs(rc.y0 + a * k - t.y1) <= k * 2);
  const gy = blancs(rows, 1).out.filter((g) => (g[1] - g[0] >= Math.max(1, Math.round((th * 0.85) / k)) && !memeTitre(g)) || longe(g)).map(([a, b]) => rc.y0 + ((a + b) / 2) * k);
  if (!gy.length) return { genre: "bloc", ...r };
  const bandes = [r.y0, ...gy].map((y, i, a) => ({ ...r, y0: Math.round(y), y1: Math.round(i < a.length - 1 ? a[i + 1] : r.y1) }));
  // Bandes voisines qui ont les mêmes gouttières (deux colonnes dont les lignes tombent au même niveau) : regroupées.
  const groupes = [];
  for (const b of bandes) {
    const Pb = profils(Z, b), cb = new Uint8Array(Pb.W);
    for (let y = 0; y < Pb.H; y++) for (let x = 0; x < Pb.W; x++) if (Pb.g[y * Pb.W + x]) cb[x] = 1;
    const gut = blancsColonnes(Pb, cb, thL, k).map(([a, c]) => [b.x0 + a * k, b.x0 + c * k]);
    const der = groupes[groupes.length - 1];
    const compat = der && der.gut.length && gut.length && gut.length === der.gut.length && gut.every((g, i) => Math.min(g[1], der.gut[i][1]) - Math.max(g[0], der.gut[i][0]) > th * 0.5) && b.y0 - der.y1 < th * 3;
    if (compat) { der.y1 = b.y1; der.gut = gut.map((g, i) => [Math.max(g[0], der.gut[i][0]), Math.min(g[1], der.gut[i][1])]); }
    else groupes.push({ ...b, gut });
  }
  const enfants = groupes.map((g) => ({ x0: g.x0, x1: g.x1, y0: g.y0, y1: g.y1 }));
  if (enfants.length === 1) {
    // Rien à couper au-dessus de ce niveau : bloc de lignes (ou colonnes qui n'ont plus de blanc horizontal commun).
    const g = groupes[0];
    if (g.gut.length) return assembler("rangee", r, [r.x0, ...g.gut.map(([a, b]) => (a + b) / 2)].map((x, i, a) => ({ ...r, x0: Math.round(x), x1: Math.round(i < a.length - 1 ? a[i + 1] : r.x1) })), Z, prof);
    return { genre: "bloc", ...r };
  }
  return assembler("pile", r, enfants, Z, prof);
}

// Gouttières verticales d'un profil : blanc de colonne sur toute la hauteur, large (≥ 2 lettres) ou bordé d'atomes des deux côtés.
function blancsColonnes(P, cols, th, k) {
  const { out } = blancs(cols, Math.max(1, Math.round((th * 0.45) / k)));
  return out.filter(([a, b]) => {
    if ((b - a) * k >= th * 2) return true;
    const couvert = (x) => { let n = 0, t = 0; for (let y = 0; y < P.H; y++) { if (!P.g[y * P.W + x]) continue; t++; n += P.obs[y * P.W + x]; } return t ? n / t : 0; };
    if (a <= 0 || b >= P.W) return false;
    const ca = couvert(a - 1) > 0.6, cb = couvert(b) > 0.6;
    return (ca && cb) || ((ca || cb) && (b - a) * k >= th * 0.8); // un encadré d'un côté (texte vertical dans la marge à côté)
  });
}

// Bloc minuscule (reste de bordure, point isolé) : ignoré, sauf s'il porte une ligne à compléter.
const bruit = (n, Z) => n.genre === "bloc" && (n.x1 - n.x0 < Z.th * 0.7 || ((n.x0 > Z.w * 0.92 || n.x1 < Z.w * 0.08) && n.y1 - n.y0 > (n.x1 - n.x0) * 3) /* texte vertical en marge (crédit, site) */ || n.y1 - n.y0 < Z.th * 0.45 || ((n.x0 > Z.w * 0.97 || n.x1 < Z.w * 0.03) && n.x1 - n.x0 < Z.th * 2)) && !Z.lignes.some((s) => s.x1 - s.x0 > Z.th * 2 && inter({ x0: s.x0, x1: s.x1, y0: s.y - 2, y1: s.y + 2 }, n) > 0);
function assembler(genre, r, parts, Z, prof) {
  const enfants = parts.map((p) => coupe(p, Z, prof + 1)).filter((n) => n && !bruit(n, Z));
  if (!enfants.length) return null;
  if (enfants.length === 1) return enfants[0];
  return { genre, ...r, enfants };
}

function atomeNoeud(a, Z, prof) {
  if (a.genre !== "cadre") return { ...a };
  const e = Math.max(3, Math.round(Z.th * 0.25));
  const int = { x0: a.x0 + e, y0: a.y0 + e, x1: a.x1 - e, y1: a.y1 - e };
  const Z2 = { ...Z, atomes: Z.atomes.filter((b) => b !== a && dedans(b, int, 4)) };
  const contenu = int.x1 > int.x0 && int.y1 > int.y0 ? coupe(int, Z2, prof + 1) : null;
  return { genre: "cadre", x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1, pointille: !!a.k?.pointille, contenu };
}
