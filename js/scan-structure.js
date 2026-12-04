// Numériser un document (v0.101) : de la page analysée et lue (scan-ocr.js) à un document modifiable.
// L'arbre de la page (scan-page.js) donne déjà l'ordre de lecture, les colonnes, les cadres, les tableaux et les images ;
// ici, chaque bloc devient des paragraphes, titres, listes, blancs à compléter et lignes d'écriture.
// Règles prudentes : gras seulement quand il est net et cohérent, mots parasites retirés,
// bloc illisible gardé en image à sa place plutôt que du texte faux.

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const med = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const recouvreX = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
const recouvreY = (a, b) => Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const boite = (l) => ({ x0: Math.min(...l.map((m) => m.x0)), y0: Math.min(...l.map((m) => m.y0)), x1: Math.max(...l.map((m) => m.x1)), y1: Math.max(...l.map((m) => m.y1)) });
export const SEUIL_DOUTE = 62;
// Confusions classiques de la reconnaissance (« 1er » lu « ler »…) : mots qui n'existent pas en français.
const CORRECTIONS = { ler: "1er", lère: "1ère", lre: "1re", "ler,": "1er,", Ier: "1er", "1€": "1e" };
// Noms qui suivent un ordinal abrégé (1re année, 4e groupe…) : l'exposant mal lu (1", 3°, 5*) est réécrit.
const INTITULE = /^(exercice|exo|ex\.?|activit[ée]|partie|le[çc]on|probl[èe]me|question|consigne|je retiens|r[ée]sum[ée]|rappel|calcul|[ée]tape)\s*(n°\s*)?\d*\s*[:.\-–]?$/i;
const APRES_ORDINAL = /^(ann[ée]e|classe|fois|p[ée]riode|partie|semaine|le[çc]on|groupe|trimestre|[ée]tape|s[ée]rie|niveau|ligne|colonne|si[èe]cle|place|rang|exercice|question|jour|mois|cycle|[ée]tage|rue|arrondissement)s?[,.;:]?$/i;
const FEMININ = /^(ann[ée]e|classe|fois|p[ée]riode|partie|semaine|le[çc]on|[ée]tape|s[ée]rie|ligne|colonne|place|question|rue)s?[,.;:]?$/i;

// Épaisseur moyenne du trait dans un rectangle : encre / nombre de segments horizontaux d'encre.
function epaisseur(encre, w, r) {
  let n = 0, runs = 0;
  for (let y = Math.max(0, Math.floor(r.y0)); y < Math.ceil(r.y1); y++) {
    let prev = 0;
    for (let x = Math.max(0, Math.floor(r.x0)); x < Math.min(w, Math.ceil(r.x1)); x++) { const v = encre[y * w + x]; n += v; if (v && !prev) runs++; prev = v; }
  }
  return runs ? n / runs : 0;
}

const PUCE = /^[•●○◦▪▫■□►▸➢➤✓✔☐❑*·∙◆◇–—-]$/;
const PUCE_LUE = /^[eo°«»©®@ö¢]$/; // puces souvent lues comme ces lettres : acceptées seulement si le « mot » est petit
const NUMERO = /^(\(?\d{1,2}[.)°]|\d{1,2}\s?[-–]|[a-hA-H][.)]|\(?[a-h]\)|[IVX]{1,4}[.)])$/;
function marqueur(l) {
  const m = l.mots[0]; if (!m || l.mots.length < 2 || m.blanc || m.caseACocher) return null;
  const petit = m.x1 - m.x0 < l.hl * 0.55 && m.y1 - m.y0 < l.hl * 0.6;
  if (PUCE.test(m.t) || (PUCE_LUE.test(m.t) && petit)) return { genre: "ul" };
  if (NUMERO.test(m.t)) {
    const n = m.t.replace(/[^0-9a-zA-Z]/g, "");
    return { genre: "ol", type: /^\d+$/.test(n) ? "1" : /^[IVX]+$/.test(n) ? "I" : /^[A-H]$/.test(n) ? "A" : "a", n };
  }
  return null;
}

// ---------- construction ----------
// A : résultat de analyserPage ; encre : masque ; couleur : image affichée ; decouper(rect) → URL d'image.
export function construire(A, { encre, couleur = null, decouper, page = 0 }) {
  const { w, h } = A;
  const blocs = [], cadres = [];
  const parcourir = (n) => { if (!n) return; if (n.genre === "bloc" || n.genre === "bandeau") blocs.push(n); if (n.genre === "cadre") cadres.push(n); (n.enfants || []).forEach(parcourir); if (n.contenu) parcourir(n.contenu); };
  parcourir(A.arbre);

  // 1. Mots de chaque bloc : bruit retiré, mots lus deux fois dédoublonnés.
  for (const b of blocs) {
    let ls = (b.lignes || []).map((l) => ({ ...l, mots: l.mots.filter((m, i) => {
      if (/^[|_=~\\/'`"¦]+$/.test(m.t)) return false;
      if (i === 0 && l.mots.length > 1 && (PUCE.test(m.t) || PUCE_LUE.test(m.t))) return true;
      if (m.conf >= 15 || /\p{L}{3,}/u.test(m.t)) return true;
      return false;
    }) })).filter((l) => l.mots.length);
    const tous = ls.flatMap((l) => l.mots).sort((a, b) => b.conf - a.conf), gardes = [];
    for (const m of tous) {
      const a = (m.x1 - m.x0) * (m.y1 - m.y0);
      // Lu deux fois : les deux boîtes se recouvrent en grande partie, ou même texte sur la moitié du plus petit.
      const norme = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      if (gardes.some((g) => { const r = recouvreX(g, m) * recouvreY(g, m), ag = (g.x1 - g.x0) * (g.y1 - g.y0); return r > Math.max(a, ag) * 0.5 || (r > Math.min(a, ag) * 0.5 && norme(g.t) === norme(m.t)); })) m.double = true; else gardes.push(m);
    }
    ls = ls.map((l) => ({ ...l, mots: l.mots.filter((m) => !m.double) })).filter((l) => l.mots.length);
    // Parasites : mot court, peu sûr, inconnu, sans lettre ni chiffre utile (taches, bouts de décor).
    for (const l of ls) l.mots = l.mots.filter((m) => !(m.conf < 45 && m.connu === false && m.t.replace(/[^\p{L}\p{N}]/gu, "").length <= 2) && !(m.conf < 30 && !/[\p{L}\p{N}]/u.test(m.t)));
    // Ligne entière de parasites (bout d'image lu comme du texte) : retirée.
    b.lignes = ls.filter((l) => l.mots.length && !(l.mots.every((m) => m.conf < 50 && m.connu === false)));
    // Bloc collé au bord de la page sans aucun mot connu : ombre ou bout de fond lu comme du texte.
    const auBord = b.y0 < h * 0.01 || b.y1 > h * 0.99 || b.x0 < w * 0.01 || b.x1 > w * 0.99;
    if (auBord && A.dico && !b.lignes.some((l) => l.mots.some((m) => m.connu && /\p{L}{3,}/u.test(m.t)))) b.lignes = [];
  }
  const toutes = blocs.flatMap((b) => b.lignes);
  const corps = med(toutes.filter((l) => l.mots.length >= 3).map((l) => l.hl)) || med(toutes.map((l) => l.hl)) || A.th * 1.6 || 30;
  const tousMots = toutes.flatMap((l) => l.mots.map((m) => { m.hl = l.hl; return m; }));

  // 2. Gras : épaisseur du trait comparée aux mots de même taille ; ensuite cohérence par bloc.
  if (encre) {
    tousMots.forEach((m) => (m.ep = epaisseur(encre, w, m)));
    const longs = tousMots.filter((v) => v.t.length >= 4);
    for (const m of tousMots) {
      const voisins = longs.filter((v) => Math.abs(v.hl - m.hl) <= m.hl * 0.25).map((v) => v.ep);
      const ref = med(voisins.length >= 8 ? voisins : longs.map((v) => v.ep));
      m.r = ref > 0 ? m.ep / ref : 1;
      m.gras = m.r > 1.38 && /[\p{L}\p{N}]{2,}/u.test(m.t);
    }
    for (const b of blocs) {
      const ms = b.lignes.flatMap((l) => l.mots).filter((m) => /[\p{L}\p{N}]{2,}/u.test(m.t));
      if (!ms.length) continue;
      const part = ms.filter((m) => m.gras).length / ms.length;
      if (part >= 0.5) b.lignes.forEach((l) => l.mots.forEach((m) => { if (!m.blanc) m.gras = true; })); // bloc en gras (énoncé, titre) : tout en gras, petits mots compris
      else if (part <= 0.3) ms.forEach((m) => (m.gras = m.r > 1.7 && m.t.length >= 4)); // texte normal : seuls les mots très nets
      // Entre les deux : mots isolés seulement s'ils ont un voisin gras (groupe de mots mis en évidence).
      // Petit mot (« à », « M. ») entre deux mots gras : gras aussi.
      for (const l of b.lignes) l.mots.forEach((m, i) => { if (!m.gras && !/[\p{L}\p{N}]{2,}/u.test(m.t) && l.mots[i - 1]?.gras && l.mots[i + 1]?.gras) m.gras = true; });
      for (const l of b.lignes) l.mots.forEach((m, i) => { if (m.gras && part > 0.3 && part < 0.5 && !l.mots[i - 1]?.gras && !l.mots[i + 1]?.gras && m.r < 1.6) m.gras = false; });
    }
  }

  // 3. Couleur des mots : moyenne des pixels d'encre ; teintes voisines regroupées ; couleur dominante = texte normal.
  if (encre && couleur) {
    const cd = couleur.d;
    for (const m of tousMots) {
      let r = 0, g = 0, b = 0, n = 0;
      const pas = Math.max(1, Math.round((m.y1 - m.y0) / 12));
      for (let y = Math.max(0, m.y0 | 0); y < Math.min(h, m.y1); y += pas) for (let x = Math.max(0, m.x0 | 0); x < Math.min(w, m.x1); x += pas) {
        const i = y * w + x; if (!encre[i]) continue;
        const o = i * 4; r += cd[o]; g += cd[o + 1]; b += cd[o + 2]; n++;
      }
      if (n < 6) continue;
      r /= n; g /= n; b /= n;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx - mn < 55 || mx > 235) continue;
      const k = Math.min(1, 200 / mx);
      m.coul = "#" + [r, g, b].map((v) => Math.round(Math.max(0, v * k - (mn * k) * 0.15)).toString(16).padStart(2, "0")).join("");
    }
    const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), dist = (a, b) => { const u = rgb(a), v = rgb(b); return u.reduce((s, x, i) => s + Math.abs(x - v[i]), 0); };
    const palette = [];
    for (const m of tousMots.filter((m) => m.coul)) { const p = palette.find((p) => dist(p, m.coul) < 60); if (p) m.coul = p; else palette.push(m.coul); }
    const poids = new Map(); let total = 0;
    for (const m of tousMots) { total += m.t.length; if (m.coul) poids.set(m.coul, (poids.get(m.coul) || 0) + m.t.length); }
    const dom = [...poids.keys()].map((c) => ({ c, n: [...poids].filter(([d]) => dist(c, d) < 110).reduce((s, [, n]) => s + n, 0) })).sort((a, b) => b.n - a.n)[0];
    if (dom && dom.n >= total * 0.4) for (const m of tousMots) if (m.coul && dist(m.coul, dom.c) < 110) m.coul = null;
    for (const l of toutes) l.mots.forEach((m, i) => { if (m.coul && m.t.length < 4 && !l.mots[i - 1]?.coul && !l.mots[i + 1]?.coul) m.coul = null; });
  }

  // Calcul collé (« c)58+27+14=.. ») : espaces autour des signes, points de fin retirés (le blanc vient des traits).
  for (const l of toutes) for (const m of l.mots) {
    const k = m.t.match(/^([a-z]\)|\d+\))?([\d.,]+(?:[+\-×x÷:][\d.,]+)+=?)(?:\.*|(?<==)[^\d=]{1,3})$/);
    if (k && /[+\-×x÷:]/.test(k[2])) m.t = ((k[1] ? k[1] + " " : "") + k[2].replace(/\s*([+\-×x÷=:])\s*/g, " $1 ")).trim();
  }
  // 4. Ordinaux abrégés : « 1" année » → 1re année, « 3° année » → 3e année.
  for (const l of toutes) l.mots.forEach((m, i) => {
    const s = l.mots[i + 1]; if (!s) return;
    const o = m.t.match(/^(\d{1,2})(re|er|ère|ème|e|è|°|"|”|“|\*|'|’|ᵉ|º|\^)$/);
    if (o && APRES_ORDINAL.test(s.t)) { const n = +o[1]; m.t = String(n); m.sup = n === 1 ? (FEMININ.test(s.t) ? "re" : "er") : "e"; m.conf = Math.max(m.conf, 80); }
  });

  // 5. Traits : blancs à compléter dans une ligne, soulignements, ou lignes d'écriture seules.
  // Cases à cocher : placées dans la ligne qu'elles précèdent (ou suivent), à leur position.
  for (const k of A.cases || []) {
    const cy = (k.y0 + k.y1) / 2;
    const bw = k.x1 - k.x0;
    const l = toutes.filter((l) => cy >= l.y0 - l.hl * 0.2 && cy <= l.y1 + l.hl * 0.2 && k.x0 < l.x1 + bw * 2.5 && k.x1 > l.x0 - bw * 2.5)
      .sort((a, b) => Math.abs((a.y0 + a.y1) / 2 - cy) - Math.abs((b.y0 + b.y1) / 2 - cy))[0];
    if (!l) continue;
    // Lecture parasite de la case elle-même (« [J », « O », « D »…) retirée.
    l.mots = l.mots.filter((m) => !(recouvreX(m, k) > (m.x1 - m.x0) * 0.5 && recouvreY(m, k) > 0 && m.t.replace(/[^\p{L}\p{N}]/gu, "").length <= 2 && !/^\d+$/.test(m.t)));
    l.mots.push({ t: k.cochee ? "☒" : "☐", caseACocher: true, conf: 100, x0: k.x0, x1: k.x1, y0: k.y0, y1: k.y1, hl: l.hl });
    l.mots.sort((a, b) => a.x0 - b.x0);
  }
  // « ☐ ou » en fin de ligne : la réponse « oui » d'un formulaire (le « i » fin se perd souvent).
  for (const l of toutes) l.mots.forEach((m, i) => {
    const av = l.mots[i - 1];
    if (av?.caseACocher && /^(ou|oul|oui|0ui|Oui|OUI)[.,]?$/.test(m.t) && l.mots.length - i <= 2) m.t = "oui";
  });
  const lignesSeules = [];
  for (const s of A.traits) {
    const l = toutes.find((l) => s.y >= l.y0 - l.hl * 0.1 && s.y <= l.y1 + l.hl * 0.4 && s.x0 < l.x1 + l.hl * 6 && s.x1 > l.x0 - l.hl * 6);
    if (!l) { lignesSeules.push(s); continue; }
    if (s.pointille && l.mots.some((m) => ((m.conf >= 60 && /\p{L}{2,}/u.test(m.t)) || /\p{L}{4,}/u.test(m.t)) && recouvreX(m, s) > Math.min(m.x1 - m.x0, s.x1 - s.x0) * 0.3)) continue;
    l.mots = l.mots.filter((m) => !(recouvreX(m, s) > (m.x1 - m.x0) * 0.5 && (/^[._…\-—–:]+$/.test(m.t) || m.conf < 50)));
    const dessous = l.mots.filter((m) => recouvreX(m, s) > (m.x1 - m.x0) * 0.6);
    if (!s.pointille && dessous.length && dessous.reduce((a, m) => a + (m.x1 - m.x0), 0) > (s.x1 - s.x0) * 0.5) { dessous.forEach((m) => (m.souligne = true)); continue; }
    l.mots.push({ t: "", blanc: s.pointille ? "pointille" : "plein", lon: s.x1 - s.x0, hl: l.hl, x0: s.x0, x1: s.x1, y0: l.y0, y1: l.y1, conf: 100 });
    l.mots.sort((a, b) => a.x0 - b.x0);
  }
  // Points ou tirets lus comme du texte (« ........ ») : un blanc à compléter.
  for (const l of toutes) l.mots.forEach((m) => { if (/^[._…]{4,}[,.;:]?$/.test(m.t)) Object.assign(m, { blanc: "pointille", lon: m.x1 - m.x0 }); });

  // 6. Rendu HTML.
  let doutes = 0;
  const motHTML = (m) => {
    if (m.blanc) {
      const n = m.blanc === "pointille" ? Math.max(4, Math.min(90, Math.round(m.lon / (m.hl || corps) / 0.27))) : Math.max(3, Math.min(60, Math.round(m.lon / (m.hl || corps) / 0.5)));
      return `<span class="sc-blanc">${(m.blanc === "pointille" ? "." : "_").repeat(n)}</span>`;
    }
    if (m.caseACocher) return `<span class="sc-case">${m.t}</span>`;
    let t = esc(CORRECTIONS[m.t] ?? m.t);
    if (m.sup) t += `<sup>${m.sup}</sup>`;
    if (m.conf < SEUIL_DOUTE && /[\p{L}\p{N}]/u.test(m.t)) { doutes++; t = `<span class="sc-doute" data-zone="${page},${Math.round(m.x0)},${Math.round(m.y0)},${Math.round(m.x1)},${Math.round(m.y1)}">${t}</span>`; }
    if (m.souligne) t = `<u>${t}</u>`;
    return t;
  };
  const motsHTML = (ms, sansCouleur = false, sansGras = false) => {
    const runs = [];
    for (const m of ms) {
      const g = !sansGras && !!m.gras && !m.blanc, c = sansCouleur || m.blanc ? null : m.coul || null, r = runs[runs.length - 1];
      if (r && r.g === g && r.c === c) r.ms.push(m); else runs.push({ g, c, ms: [m] });
    }
    return runs.map((r) => {
      let t = r.ms.map(motHTML).join(" ");
      if (r.g) t = `<b>${t}</b>`;
      if (r.c) t = `<span style="color:${r.c}">${t}</span>`;
      return t;
    }).join(" ");
  };
  const joindre = (ls) => {
    const ms = [];
    ls.forEach((l, i) => {
      const mots = l.mots.map((m) => ({ ...m }));
      if (i && ms.length) {
        const der = ms[ms.length - 1], prem = mots[0];
        if (der && prem && !der.blanc && !prem.blanc && /\p{L}-$/u.test(der.t) && /^\p{Ll}/u.test(prem.t)) { der.t = der.t.slice(0, -1) + prem.t; der.conf = Math.min(der.conf, prem.conf); der.x1 = Math.max(der.x1, prem.x1); mots.shift(); }
      }
      ms.push(...mots);
    });
    return ms;
  };
  const alignement = (ls, c0, c1) => {
    const L = c1 - c0;
    if (L < corps * 8) return "";
    if (ls.every((l) => { const g = l.x0 - c0, d = c1 - l.x1; return g > L * 0.06 && Math.abs(g - d) < L * 0.07; })) return "center";
    if (ls.every((l) => c1 - l.x1 < L * 0.03 && l.x0 - c0 > L * 0.3)) return "right";
    return "";
  };

  // Lignes d'un bloc → paragraphes.
  const paragraphes = (its, c0, c1) => {
    const ps = [];
    for (const it of its) {
      const mk = marqueur(it), p = ps[ps.length - 1], prev = p?.lignes[p.lignes.length - 1];
      let nouveau = !p || !!mk;
      if (!nouveau) {
        const ecart = it.y0 - prev.y1, tailleChange = Math.abs(it.hl - prev.hl) > Math.max(it.hl, prev.hl) * 0.22;
        const prevCourte = prev.x1 < c1 - (c1 - c0) * 0.15 && /[.!?:»]$/.test(prev.mots[prev.mots.length - 1]?.t || "");
        const grasChange = prev.mots.every((m) => m.gras) !== it.mots.every((m) => m.gras);
        const retrait = p.marqueur ? Math.abs(it.x0 - p.texteX0) > corps * 1.2 && it.x0 < p.texteX0 - corps * 0.8 : Math.abs(it.x0 - prev.x0) > corps * 1.2 && p.lignes.length > 1;
        const courtes = prev.mots.length <= 2 && it.mots.length <= 2 && !/\p{L}-$/u.test(prev.mots[prev.mots.length - 1]?.t || "");
        // Ligne à compléter (« Argent de la maternelle : ____ ») : une par ligne.
        const aCompleter = prev.mots[prev.mots.length - 1]?.blanc || it.mots[it.mots.length - 1]?.blanc;
        // Ligne d'intitulé seule (« Calcul 1 », « Exercice 2 : ») : le texte qui suit est un autre paragraphe.
        const intitule = p.lignes.length === 1 && prev.mots.length <= 4 && INTITULE.test(prev.mots.map((m) => m.t).join(" ").trim());
        nouveau = !!it.image || !!prev.image || ecart > Math.min(it.hl, prev.hl) * 0.75 || tailleChange || prevCourte || grasChange || retrait || courtes || aCompleter || intitule || !!p.titre;
      }
      if (nouveau) {
        const np = { lignes: [it], marqueur: mk, texteX0: mk ? it.mots[1]?.x0 ?? it.x0 : it.x0, motMarqueur: mk ? it.mots[0] : null };
        if (mk) it.mots = it.mots.slice(1);
        ps.push(np);
      } else p.lignes.push(it);
      const q = ps[ps.length - 1];
      q.hl = med(q.lignes.map((l) => l.hl));
    }
    for (const p of ps) {
      const ms = p.lignes.flatMap((l) => l.mots), txt = ms.map((m) => m.t).join(" ");
      const rapport = p.hl / corps, toutGras = ms.length && ms.filter((m) => m.gras).length >= ms.length * 0.8;
      const enCouleur = ms.length && ms.every((m) => m.coul && m.coul === ms[0].coul);
      if (p.marqueur?.genre === "ol" && p.lignes.length === 1 && txt.length <= 90 && (toutGras || enCouleur || rapport >= 1.15)) {
        p.lignes[0].mots.unshift(p.motMarqueur); p.marqueur = null; ms.unshift(p.motMarqueur);
        p.titre = rapport >= 1.2 ? 2 : 3;
      }
      if (!p.marqueur && p.lignes.length <= 3 && rapport >= 1.55) p.titre = 1;
      else if (!p.marqueur && p.lignes.length <= 3 && rapport >= 1.2) p.titre = 2;
      else if (!p.marqueur && !p.titre && p.lignes.length <= 2 && txt.length <= 80 && !ms.some((m) => m.blanc) && (toutGras && !p.blocGras || /^(exercice|exo|ex\.?|activit[ée]|partie|le[çc]on|probl[èe]me|question|consigne|je retiens|r[ée]sum[ée]|rappel|calcul)\s*(n°\s*)?\d*\s*[:.\-–]?/i.test(txt) && txt.length <= 40)) p.titre = 3;
      if (p.titre) {
        ms.forEach((m) => (m.gras = false));
        if (ms.length && ms.every((m) => m.coul && m.coul === ms[0].coul)) p.couleur = ms[0].coul;
      }
      p.align = alignement(p.lignes, c0, c1);
    }
    for (const p of ps) p.c0 = c0;
    // Titre sur plusieurs lignes : un seul titre.
    for (let i = ps.length - 1; i > 0; i--) {
      const a = ps[i - 1], b = ps[i], la = a.lignes[a.lignes.length - 1];
      if (a.titre && a.titre === b.titre && !a.marqueur && !b.marqueur && Math.abs(a.hl - b.hl) <= Math.max(a.hl, b.hl) * 0.12 && b.lignes[0].y0 - la.y1 < a.hl * 1.2 && !/[.!?:]$/.test(la.mots[la.mots.length - 1]?.t || "")) {
        a.lignes.push(...b.lignes); ps.splice(i, 1);
      }
    }
    return ps;
  };
  const parasHTML = (ps) => {
    let out = "", liste = null;
    const fermer = () => { if (liste) { out += `</${liste.genre}>`; liste = null; } };
    for (const p of ps) {
      if (p.lignes.every((l) => l.image)) {
        // Ligne illisible : son image, à sa position dans la largeur du bloc.
        fermer();
        const r = { x0: Math.min(...p.lignes.map((l) => l.x0)) - 3, x1: Math.max(...p.lignes.map((l) => l.x1)) + 3, y0: Math.min(...p.lignes.map((l) => l.y0)) - 3, y1: Math.max(...p.lignes.map((l) => l.y1)) + 3 };
        const src = decouper(r);
        if (src) { figures++; out += `<p class="sc-ligne-img" style="margin-left:${Math.max(0, Math.round(((r.x0 - (p.c0 ?? r.x0)) / larg) * 100))}%"><img src="${src}" alt="" style="width:${pctDe(r)}%"></p>`; continue; }
      }
      const contenu = motsHTML(joindre(p.lignes), !!p.couleur) || "<br>";
      const css = [p.align ? `text-align:${p.align}` : "", p.couleur ? `color:${p.couleur}` : ""].filter(Boolean).join(";");
      const st = css ? ` style="${css}"` : "";
      if (p.marqueur) {
        const mk = p.marqueur;
        if (!liste || liste.genre !== mk.genre || (mk.genre === "ol" && liste.type !== mk.type)) {
          fermer(); liste = mk;
          const start = mk.genre === "ol" && mk.type === "1" && +mk.n > 1 ? ` start="${+mk.n}"` : "";
          out += mk.genre === "ol" ? `<ol${mk.type !== "1" ? ` type="${mk.type}"` : ""}${start}>` : "<ul>";
        }
        out += `<li>${contenu}</li>`;
        continue;
      }
      fermer();
      out += p.titre ? `<h${p.titre}${st}>${contenu}</h${p.titre}>` : `<p${st}>${contenu}</p>`;
    }
    fermer();
    return out;
  };

  // Lignes d'un bloc → éléments (une ligne coupée par un très grand blanc donne deux morceaux côte à côte).
  const larg = Math.max(1, w * 0.85);
  for (const b of blocs) {
    const ls = b.lignes.slice().sort((a, c) => a.y0 - c.y0 || a.x0 - c.x0);
    // Lignes du moteur à la même hauteur (une ligne lue en deux morceaux) : réunies.
    const rangs = [];
    for (const l of ls) {
      const r = rangs.find((r) => Math.abs((r.y0 + r.y1) / 2 - (l.y0 + l.y1) / 2) < Math.min(r.hl, l.hl, r.y1 - r.y0, l.y1 - l.y0) * 0.5);
      if (r) { r.mots.push(...l.mots); r.x0 = Math.min(r.x0, l.x0); r.x1 = Math.max(r.x1, l.x1); r.y0 = Math.min(r.y0, l.y0); r.y1 = Math.max(r.y1, l.y1); r.hl = Math.max(r.hl, l.hl); }
      else rangs.push({ ...l, mots: [...l.mots] });
    }
    rangs.forEach((r) => r.mots.sort((a, c) => a.x0 - c.x0));
    // Ligne illisible (la moitié des mots inconnus ou peu sûrs) : gardée en image à sa place plutôt que du texte faux.
    for (const r of rangs) {
      const ms = r.mots.filter((m) => !m.blanc && !m.caseACocher && /[\p{L}\p{N}]{2,}/u.test(m.t));
      const mauvais = ms.filter((m) => m.conf < 55 || (m.connu === false && m.conf < 85)).length;
      r.image = !!decouper && ms.length >= 2 && mauvais / ms.length >= 0.5;
    }
    b.items = rangs;
    const ms = rangs.flatMap((r) => r.mots).filter((m) => /[\p{L}\p{N}]{2,}/u.test(m.t));
    b.blocGras = ms.length >= 6 && ms.every((m) => m.gras);
    b.paras = paragraphes(rangs, b.x0, b.x1);
    if (b.blocGras) b.paras.forEach((p) => (p.blocGras = true));
  }
  const illisible = (b) => {
    if (b.genre !== "bloc" || !b.lignes.length) return false;
    const ms = b.lignes.flatMap((l) => l.mots).filter((m) => !m.blanc);
    if (!ms.length) return false;
    const bons = ms.filter((m) => m.conf >= 60 && m.connu !== false).length;
    const connus = ms.filter((m) => m.connu !== false).length / ms.length;
    return ((b.note ?? 100) < 45 && connus < 0.6) || (ms.length >= 3 && bons / ms.length < 0.35);
  };
  // Titre coupé en deux blocs l'un sous l'autre (dans une même pile) : réuni avant d'harmoniser les niveaux.
  const fusionnerTitres = (n) => {
    if (!n) return;
    if (n.genre === "pile") {
      for (let i = 1; i < n.enfants.length; i++) {
        const a = n.enfants[i - 1], b = n.enfants[i];
        if (a?.genre !== "bloc" || b?.genre !== "bloc" || !a.paras?.length || b.paras?.length !== 1) continue;
        const pa = a.paras[a.paras.length - 1], pb = b.paras[0], la = pa.lignes[pa.lignes.length - 1];
        if (pa.titre && pb.titre && Math.abs(pa.titre - pb.titre) <= 1 && !pa.marqueur && !pb.marqueur && (Math.abs(pa.hl - pb.hl) <= Math.max(pa.hl, pb.hl) * 0.12 || (a.th && b.th && Math.abs(a.th - b.th) <= Math.max(a.th, b.th) * 0.12)) && pb.lignes[0].y0 - la.y1 < Math.max(pa.hl, pb.hl) * 1.2 && !/[.!?:]$/.test(la.mots[la.mots.length - 1]?.t || "")) {
          pa.lignes.push(...pb.lignes); pa.titre = Math.min(pa.titre, pb.titre); pa.hl = Math.max(pa.hl, pb.hl); b.paras = []; b.fusionne = true;
          n.enfants[i] = a; n.enfants[i - 1] = null;
        }
      }
      // Phrase coupée entre deux blocs (écart un peu plus grand, exposant…) : le paragraphe continue.
      for (let i = 1; i < n.enfants.length; i++) {
        const a = n.enfants[i - 1], b = n.enfants[i];
        if (a?.genre !== "bloc" || b?.genre !== "bloc" || !a.paras?.length || !b.paras?.length || illisible(a) || illisible(b)) continue;
        const pa = a.paras[a.paras.length - 1], pb = b.paras[0], la = pa.lignes[pa.lignes.length - 1], fin = la.mots[la.mots.length - 1], debut = pb.lignes[0].mots[0];
        if (pa.titre || pb.titre || pb.marqueur || !fin || !debut || fin.blanc || debut.blanc) continue;
        if (/[.!?:;]$/.test(fin.t) || !/^\p{Ll}/u.test(debut.t)) continue;
        if (Math.abs(pb.lignes[0].x0 - (pa.marqueur ? pa.texteX0 : pa.lignes[0].x0)) > corps * 1.2 || Math.abs(pa.hl - pb.hl) > Math.max(pa.hl, pb.hl) * 0.22) continue;
        if (pb.lignes[0].y0 - la.y1 > Math.max(pa.hl, pb.hl) * 1.6) continue;
        pa.lignes.push(...pb.lignes); b.paras.shift();
        if (!b.paras.length) { b.fusionne = true; n.enfants[i] = a; n.enfants[i - 1] = null; }
      }
    }
    (n.enfants || []).forEach(fusionnerTitres); if (n.contenu) fusionnerTitres(n.contenu);
  };
  fusionnerTitres(A.arbre);
  // Niveaux de titres harmonisés : un seul grand titre en h1 s'il se détache.
  const titres = blocs.filter((b) => !b.fusionne).flatMap((b) => b.paras || []).filter((p) => p.titre);
  for (const t of titres) for (const u of titres) if (u.titre < t.titre && t.titre > 1 && Math.abs(u.hl - t.hl) <= Math.max(u.hl, t.hl) * 0.15) t.titre = Math.max(2, u.titre);
  // Plusieurs h1 : on garde le plus grand (le premier à taille égale), les autres passent en h2.
  // Un « titre » fait de mots inconnus (lecture ratée d'une zone dense) ne prend pas la place du vrai.
  const lisible = (t) => { const ms = t.lignes.flatMap((l) => l.mots).filter((m) => !m.blanc && /\p{L}{2,}/u.test(m.t)); return !ms.length || ms.filter((m) => m.connu !== false && m.conf >= 60).length / ms.length >= 0.5; };
  const h1 = titres.filter((t) => t.titre === 1), h1L = h1.filter(lisible);
  if (h1.length > 1) { const garde = (h1L.length ? h1L : h1).reduce((a, b) => (b.hl > a.hl * 1.1 ? b : a)); h1.forEach((t) => { if (t !== garde) t.titre = 2; }); }
  if (!titres.some((t) => t.titre === 1) && titres.length) { const big = titres.reduce((a, b) => (b.hl > a.hl ? b : a)); if (big.hl >= corps * 1.3 && (titres.filter((t) => t.hl >= big.hl * 0.9).length === 1 || big === titres[0])) big.titre = 1; }

  // Bloc illisible (note basse, ou lignes presque toutes douteuses) : gardé en image à sa place.
  let figures = 0;
  const image = (r, pct) => {
    const src = decouper?.(r); if (!src) return "";
    figures++;
    const cx = (r.x0 + r.x1) / 2, marge = cx > w * 0.62 ? "margin-left:auto" : cx > w * 0.38 ? "margin-left:auto;margin-right:auto" : "";
    return `<figure class="sc-fig" style="width:${pct}%${marge ? ";" + marge : ""}"><img src="${src}" alt=""></figure>`;
  };
  const pctDe = (r) => Math.max(10, Math.min(100, Math.round(((r.x1 - r.x0) / larg) * 100)));

  // Formulaire : rangée « libellé | réponses courtes » (« l'arrêt fait suite à … | ☐ oui | date | ☐ non »).
  // questions(rangée) → une entrée par ligne de question : { lab: lignes du libellé, rep: [{ x, its }] }, ou null.
  const lignesBloc = (b) => b.paras ? b.paras.flatMap((p) => p.marqueur && p.motMarqueur ? [{ ...p.lignes[0], mots: [p.motMarqueur, ...p.lignes[0].mots] }, ...p.lignes.slice(1)] : p.lignes) : b.items || [];
  const feuillesBlocs = (n) => !n ? [] : n.genre === "bloc" ? [n] : n.genre === "pile" ? n.enfants.flatMap(feuillesBlocs) : [null];
  const nbMots = (it) => it.mots.filter((m) => !m.blanc).length;
  const questions = (n) => {
    if (n?.genre !== "rangee") return null;
    const e = n.enfants.filter(Boolean);
    if (e.length < 2) return null;
    const cols = e.map(feuillesBlocs);
    if (cols.some((c) => !c.length || c.includes(null) || c.some((b) => illisible(b)))) return null;
    const lignesCol = cols.map((c) => c.flatMap(lignesBloc).filter((it) => it.mots.length).sort((a, b) => a.y0 - b.y0));
    if (lignesCol.some((ls) => !ls.length)) return null;
    const reps = lignesCol.slice(1);
    if (!reps.every((ls) => ls.every((it) => nbMots(it) <= 4))) return null;
    if (lignesCol[0].reduce((k, it) => k + nbMots(it), 0) / lignesCol[0].length < 4) return null; // la première colonne porte les libellés
    if (!reps.some((ls) => ls.some((it) => it.mots.some((m) => m.caseACocher || /^(oui|non|date)$/i.test(m.t))))) return null;
    // Une rangée de tableau par ligne de réponse ; les lignes du libellé vont à la rangée à leur niveau, sinon à celle du dessus.
    const tol = (it) => Math.max(it.hl, it.y1 - it.y0, A.th) * 0.6; // « ☐ ou » : hauteur de ligne lue trop petite
    const centres = [];
    for (const ls of reps) for (const it of ls) { const cy = (it.y0 + it.y1) / 2; if (!centres.some((c) => Math.abs(c - cy) < tol(it))) centres.push(cy); }
    centres.sort((a, b) => a - b);
    const out = centres.map(() => ({ lab: [], rep: [] }));
    lignesCol.forEach((ls, ci) => ls.forEach((it) => {
      const cy = (it.y0 + it.y1) / 2;
      let ri = centres.findIndex((c) => Math.abs(c - cy) < tol(it));
      if (ri < 0) ri = Math.max(0, centres.filter((c) => c < cy).length - 1);
      if (ci === 0) out[ri].lab.push(it); else out[ri].rep.push({ x: it.x0, its: [it] });
    }));
    return out;
  };
  // Suite de rangées-questions : un seul tableau sans bordure, colonnes de réponses alignées sur toute la suite.
  const tableauQuestions = (lignes) => {
    const xs = [];
    for (const q of lignes) for (const r of q.rep) if (!xs.some((v) => Math.abs(v - r.x) < A.th * 4)) xs.push(r.x);
    xs.sort((a, b) => a - b);
    const trs = lignes.map((q) => {
      const cells = xs.map(() => []);
      for (const r of q.rep) { let k = 0, d = Infinity; xs.forEach((v, i) => { if (Math.abs(v - r.x) < d) { d = Math.abs(v - r.x); k = i; } }); cells[k].push(...r.its); }
      return `<tr><td>${motsHTML(joindre(q.lab))}</td>${cells.map((its) => `<td>${motsHTML(joindre(its.sort((a, b) => a.x0 - b.x0)))}</td>`).join("")}</tr>`;
    });
    return `<table class="sc-grille"><tbody>${trs.join("")}</tbody></table>`;
  };

  const rendre = (n) => {
    if (!n) return "";
    if (n.genre === "pile") {
      // Plusieurs rangées de formulaire à la suite (une question par rangée) : un seul tableau, colonnes alignées.
      let out = "";
      const aplatir = (m) => m.enfants.filter(Boolean).flatMap((c) => (c.genre === "pile" ? aplatir(c) : [c])); // une pile dans une pile : même suite verticale
      const enf = aplatir(n);
      for (let i = 0; i < enf.length; ) {
        const qs = [];
        let j = i, q;
        while (j < enf.length && (q = questions(enf[j]))) { qs.push(...q); j++; }
        if (qs.length) { out += tableauQuestions(qs); i = j; }
        else { out += rendre(enf[i]); i++; }
      }
      return out;
    }
    if (n.genre === "rangee") {
      // Colonnes vides (bruit, ombre) retirées ; une seule colonne restante : rendue seule.
      const e = n.enfants.filter(Boolean).filter((c) => c.genre !== "bloc" || c.lignes.length || lignesSeules.some((s) => s.y >= c.y0 - 4 && s.y <= c.y1 + 4 && s.x0 < c.x1 && s.x1 > c.x0 && !s.rendue));
      if (!e.length) return "";
      if (e.length === 1) return rendre(e[0]);
      const qs = questions(n);
      if (qs) return tableauQuestions(qs);
      // Deux morceaux d'une même ligne (« Prénom : …… Date : …… »).
      const court = e.every((c) => c.genre === "bloc" && c.items?.length === 1 && c.items[0].mots.length <= 8);
      if (court && e.length === 2) {
        const [g, d] = e;
        return `<p class="sc-deux"><span>${motsHTML(g.items[0].mots)}</span><span>${motsHTML(d.items[0].mots)}</span></p>`;
      }
      if (court) return `<p>${e.map((c) => motsHTML(c.items[0].mots)).join(" &nbsp; &nbsp; ")}</p>`;
      return `<div class="sc-cols" style="--n:${e.length}">${e.map((c) => `<div class="sc-col">${rendre(c) || "<p><br></p>"}</div>`).join("")}</div>`;
    }
    if (n.genre === "cadre") {
      const contenu = rendre(n.contenu);
      // Grand cadre presque vide (place pour calculer) : la hauteur est gardée.
      const hEm = ((n.y1 - n.y0) / corps) * 1.15, hc = n.contenu ? ((n.contenu.y1 - n.contenu.y0) / corps) * 1.15 : 0;
      const st = hEm > hc * 1.6 + 2 ? ` style="min-height:${Math.round(hEm * 0.8)}em"` : "";
      return `<div class="sc-encadre${n.pointille ? " sc-pointille" : ""}"${st}>${contenu || "<p><br></p>"}</div>`;
    }
    if (n.genre === "tableau") return tableauHTML(n);
    if (n.genre === "figure") return image(n, pctDe(n));
    if (n.genre === "bandeau") {
      const t = motsHTML(n.lignes ? joindre(n.lignes.filter((l) => l.mots.length)) : [], true, true);
      // Rien de lisible (logo, motif) : le bandeau reste une image.
      if (!t || (n.lignes || []).flatMap((l) => l.mots).map((m) => m.t).join("").replace(/[^\p{L}\p{N}]/gu, "").length < 3 || (n.note ?? 100) < 60) return image(n, pctDe(n));
      const grand = (n.y1 - n.y0) > corps * 1.6;
      return `<${grand ? "h2" : "p"} class="sc-bandeau" style="background:${n.coul || "#555"};color:#fff">${t}</${grand ? "h2" : "p"}>`;
    }
    if (n.genre === "bloc") {
      if (illisible(n)) return image(n, pctDe(n));
      if (!n.lignes.length) {
        // Bloc sans texte : lignes d'écriture qu'il porte, sinon rien.
        const ls = lignesSeules.filter((s) => s.y >= n.y0 - 4 && s.y <= n.y1 + 4 && s.x0 < n.x1 && s.x1 > n.x0 && !s.rendue);
        return ls.map((s) => (s.rendue = true) && `<p class="sc-ligne${s.pointille ? " sc-pointille" : ""}"><br></p>`).join("");
      }
      const seules = lignesSeules.filter((s) => s.y >= n.y0 - 4 && s.y <= n.y1 + 4 && s.x0 < n.x1 && s.x1 > n.x0 && !s.rendue).map((s) => { s.rendue = true; return `<p class="sc-ligne${s.pointille ? " sc-pointille" : ""}"><br></p>`; });
      return parasHTML(n.paras) + seules.join("");
    }
    return "";
  };
  const tableauHTML = (n) => {
    const cellules = n.cellules || [];
    for (const c of cellules.flat()) c.mots = (c.mots || []).filter((m) => m.conf >= 15 || /\p{L}{3,}/u.test(m.t));
    const pleines = (cellules[0] || []).filter((c) => c.mots.length);
    const ep = (m) => (encre ? epaisseur(encre, w, m) : 0), toutes = cellules.flat().flatMap((c) => c.mots), ref = med(toutes.filter((m) => m.t.length >= 3).map(ep));
    const gras = (m) => ref > 0 && ep(m) > ref * 1.3;
    const entete = pleines.length >= 2 && pleines.filter((c) => c.mots.every(gras)).length >= pleines.length * 0.7;
    return `<table class="sc-table"><tbody>${cellules.map((ligne, r) => `<tr>${ligne.map((c) => {
      const ms = c.mots.sort((a, b) => (a.ln !== undefined && b.ln !== undefined ? (a.ln === b.ln ? a.x0 - b.x0 : (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2) : Math.abs(a.y0 - b.y0) > (a.hl || corps) * 0.5 ? a.y0 - b.y0 : a.x0 - b.x0));
      const tag = r === 0 && entete ? "th" : "td";
      // Lignes de la case ; retour à la ligne avant un élément de liste (« - », « 1. ») ou après une phrase finie.
      const lgs = [];
      // (même ligne lue par le moteur quand il le dit : un « _ » en début de ligne est plus bas que les lettres)
      for (const m of ms) { const d = lgs[lgs.length - 1]; if (d && (m.ln !== undefined && d[0].ln !== undefined ? m.ln === d[0].ln : Math.abs(m.y0 - d[0].y0) <= (m.hl || corps) * 0.5)) d.push(m); else lgs.push([m]); }
      const groupes = [];
      for (const l of lgs) {
        const prec = groupes[groupes.length - 1], fin = prec?.[prec.length - 1]?.t || "", debut = l[0].t;
        const ecart = prec ? Math.min(...l.map((m) => m.y0)) - Math.max(...prec.map((m) => m.y1)) : 0;
        const neuf = !prec || /^([-_•–—]|\d{1,2}[.)°]|[a-h]\))/.test(debut) || (/[.?!:]$/.test(fin) && /^\p{Lu}/u.test(debut)) || ecart > (l[0].hl || corps) * 1.2;
        if (neuf) groupes.push([...l]); else prec.push(...l);
      }
      const contenu = groupes.map((g) => motsHTML(g, false, true)).filter(Boolean).join("<br>");
      return `<${tag}${c.span > 1 ? ` colspan="${c.span}"` : ""}>${contenu || "<br>"}</${tag}>`;
    }).join("")}</tr>`).join("")}</tbody></table>`;
  };

  const html = rendre(A.arbre);
  return { html, doutes, figures, tableaux: 0 };
}
