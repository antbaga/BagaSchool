// Maths « La balance » (CP à CM2) : une balance à deux plateaux qui penche vraiment.
// Modes : comparer des objets (sans nombres), peser un objet avec des masses marquées,
// égalités (des nombres sur chaque plateau : 8 + 5 = 10 + …), boîte mystère (la boîte pèse combien ?).
// Le fléau et les plateaux tournent en CSS (même durée, angles opposés) : les plateaux restent horizontaux.
// Mise à jour légère : seuls les plateaux et la caisse sont redessinés quand on pose ou retire quelque chose.
import { niveauJeux, segNiveau, surNiveau, rang } from "./niveau.js";
import { picto } from "./pictos.js";
import { illu, aIllu } from "./illus.js";
import { glisser } from "./glisser.js";
import { moinsAnim } from "./anim.js";

const NB = " ", FINE = " ";
const hasard = (n) => Math.floor(Math.random() * n);
const entre = (a, b) => a + hasard(b - a + 1);
const choisir = (a) => a[hasard(a.length)];
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, FINE);
// Masse lisible : g sous 1 kg ; au-delà « 1 kg 250 g » (CE) ou « 1,25 kg » (CM).
const masse = (g, niv = "CE1") => {
  if (g < 1000) return `${fmt(g)}${NB}g`;
  const kg = Math.floor(g / 1000), r = g % 1000;
  if (!r) return `${kg}${NB}kg`;
  return rang(niv) >= 3 ? `${String(g / 1000).replace(".", ",")}${NB}kg` : `${kg}${NB}kg ${r}${NB}g`;
};

// Objets à peser : illustration, nom, fourchette de masse en grammes.
const OBJETS = [
  ["🍓", "une fraise", 15, 30], ["✏️", "un crayon", 5, 10], ["🔑", "une clé", 10, 40], ["🍒", "des cerises", 40, 120],
  ["🍎", "une pomme", 120, 250], ["🍌", "une banane", 100, 200], ["🥕", "une carotte", 60, 150], ["🍫", "une tablette de chocolat", 100, 200],
  ["📓", "un cahier", 150, 350], ["📕", "un livre", 250, 900], ["🧸", "une peluche", 150, 600], ["🥖", "une baguette", 230, 280],
  ["🧶", "une pelote de laine", 50, 100], ["🥾", "une botte", 400, 1200], ["📦", "un colis", 500, 3500], ["🧱", "une brique", 1500, 3000],
  ["🎂", "un gâteau", 500, 1400], ["📷", "un appareil photo", 300, 900], ["🥛", "un verre de lait", 200, 260], ["📱", "un téléphone", 150, 230],
];
// Boîte de masses marquées (comme en classe : 2, 20 et 200 g en double). Par niveau.
const BOITES = {
  CE1: [1000, 500, 200, 200, 100, 50, 20, 20, 10, 5, 2, 2, 1],
  CE2: [2000, 1000, 500, 200, 200, 100, 50, 20, 20, 10, 5, 2, 2, 1],
  CM1: [2000, 1000, 1000, 500, 200, 200, 100, 50, 20, 20, 10, 5, 2, 2, 1],
  CM2: [2000, 1000, 1000, 500, 200, 200, 100, 50, 20, 20, 10, 5, 2, 2, 1],
};
// Pesée : masse max de l'objet et arrondi par niveau.
const PESEE = { CE1: [1000, 10], CE2: [3000, 5], CM1: [4000, 1], CM2: [4000, 1] };
// Égalités : nombres de la réserve et plage des sommes.
const EGAL = {
  CP: { reserve: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], max: 20, termes: 2 },
  CE1: { reserve: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 50], max: 100, termes: 2 },
  CE2: { reserve: [1, 2, 5, 10, 20, 50, 100, 200, 500], max: 1000, termes: 3 },
  CM1: { reserve: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], max: 10000, termes: 3 },
  CM2: { reserve: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], max: 10000, termes: 3 },
};
// Boîte mystère : valeur de la boîte, nombre de boîtes.
const MYST = { CE2: { x: [2, 10], k: [1, 2] }, CM1: { x: [2, 15], k: [1, 3] }, CM2: { x: [3, 25], k: [2, 4] } };

const MODES = [
  ["comparer", picto("arrow-left-right"), "Comparer", 0],
  ["peser", picto("weight"), "Peser", 1],
  ["egalites", picto("equal"), "Égalités", 0],
  ["mystere", picto("package"), "Boîte mystère", 2],
];

// ---------- éléments posés ----------
// { t: "obj", e, nom, m } objet ; { t: "poids", m } masse marquée ; { t: "nb", v, fixe } nombre ; { t: "boite" } boîte mystère.
let uidB = 0;
const nouveauId = () => "o" + (++uidB);
const ITEM_HTML = {
  obj: (it, voir) => `<span class="bal-ill">${illu(it.e)}</span>${voir ? `<small class="bal-et">${masse(it.m)}</small>` : ""}`,
  poids: (it) => it.m >= 1000 ? `<span class="bal-fonte"><i></i><b>${it.m / 1000}${NB}kg</b></span>` : `<span class="bal-laiton"><i></i><b>${it.m}${NB}g</b></span>`,
  nb: (it) => `<b>${fmt(it.v)}</b>`,
  boite: (it, voir, x) => `<span class="bal-boite-c"><b>${voir ? x : "?"}</b></span>`,
};
// Taille d'un poids : suit (à peu près) la racine cubique de la masse, comme les vrais.
const taillePoids = (m) => Math.min(1.3, Math.max(0.4, Math.cbrt(m) / 10)).toFixed(3);
const tailleNb = (v) => (0.8 + Math.min(1, Math.log10(v + 1) / 3) * 0.6).toFixed(3);

function balance(el) {
  let niv = niveauJeux(), mode = rang(niv) >= 1 ? "peser" : "comparer";
  let G = [], D = [], reserve = [], verdict = "", bloquee = false, voirMasses = false, voirSomme = true, ouvrir = false, garder = true, x = 0, note = "";
  const modesDispo = () => MODES.filter(([, , , r]) => rang(niv) >= r);

  const masseDe = (it) => (it.t === "obj" ? it.m : it.t === "poids" ? it.m : it.t === "nb" ? it.v : x);
  const poidsPlateau = (l) => l.reduce((a, it) => a + masseDe(it), 0);

  // ---------- tirages ----------
  const objetsNiveau = (max) => OBJETS.filter(([e, , a]) => aIllu(e) && a <= max);
  const tirerObjet = (max, pas) => {
    const [e, nom, a, b] = choisir(objetsNiveau(max));
    const m = Math.max(pas, Math.round(entre(a, Math.min(b, max)) / pas) * pas);
    return { id: nouveauId(), t: "obj", e, nom, m };
  };
  const nouveau = () => {
    G = []; D = []; verdict = ""; note = ""; ouvrir = false; bloquee = false;
    if (mode === "comparer") {
      // CP : objets aux masses bien différentes ; une étagère de 5 objets.
      const choix = melange(objetsNiveau(4000)).slice(0, 5);
      reserve = choix.map(([e, nom, a, b]) => ({ id: nouveauId(), t: "obj", e, nom, m: Math.round(entre(a, b) / 5) * 5 || 5 }));
      bloquee = true;
    } else if (mode === "peser") {
      const [max, pas] = PESEE[niv] ?? PESEE.CE1;
      G = [{ ...tirerObjet(max, pas), fixe: true }];
      reserve = (BOITES[niv] ?? BOITES.CE1).map((m) => ({ id: nouveauId(), t: "poids", m }));
    } else if (mode === "egalites") {
      const E = EGAL[niv];
      const tot = entre(Math.ceil(E.max / 5), E.max);
      // Gauche : 2 ou 3 termes ; droite : un terme de moins, il manque le dernier.
      const decoupe = (t, n) => { const r = []; let reste = t; for (let i = 0; i < n - 1; i++) { const v = entre(1, Math.max(1, reste - (n - 1 - i))); r.push(v); reste -= v; } r.push(reste); return r.filter((v) => v > 0); };
      const g = decoupe(tot, Math.min(E.termes, 2 + hasard(E.termes - 1)));
      const d = decoupe(tot, 2).slice(0, 1);
      G = g.map((v) => ({ id: nouveauId(), t: "nb", v, fixe: true }));
      D = d.map((v) => ({ id: nouveauId(), t: "nb", v, fixe: true }));
      reserve = E.reserve.map((v) => ({ id: "r" + v, t: "nb", v, infini: true }));
    } else if (mode === "mystere") {
      const M = MYST[niv] ?? MYST.CE2;
      x = entre(...M.x); const k = entre(...M.k), a = entre(1, rang(niv) >= 3 ? 30 : 15);
      G = [...Array(k)].map(() => ({ id: nouveauId(), t: "boite" })).concat(decomposerNb(a).map((v) => ({ id: nouveauId(), t: "nb", v })));
      D = decomposerNb(k * x + a).map((v) => ({ id: nouveauId(), t: "nb", v }));
      reserve = EGAL[niv].reserve.filter((v) => v <= 100).map((v) => ({ id: "r" + v, t: "nb", v, infini: true }));
    }
  };
  // Un nombre en blocs (dizaines puis unités…), pour pouvoir en retirer une partie.
  const BLOCS = [1000, 500, 100, 50, 10, 5, 1];
  const decomposerNb = (n) => { const r = []; for (const b of BLOCS) while (n >= b) { r.push(b); n -= b; } return r; };

  // ---------- état de la balance ----------
  const angle = () => {
    if (bloquee) return 0;
    const g = poidsPlateau(G), d = poidsPlateau(D);
    if (g === d) return 0;
    const ecart = Math.abs(g - d) / Math.max(g, d, 1);
    return Math.sign(d - g) * (6 + 8 * Math.min(1, ecart * 3)); // degrés : penche du côté le plus lourd
  };
  const signe = () => { const g = poidsPlateau(G), d = poidsPlateau(D); return g === d ? "=" : g > d ? ">" : "<"; };
  const equilibre = () => !bloquee && (G.length || D.length) && poidsPlateau(G) === poidsPlateau(D);

  // ---------- rendu ----------
  const itemHTML = (it, ou) => {
    const voir = it.t === "obj" ? voirMasses && mode !== "peser" : ouvrir;
    const style = it.t === "poids" ? `--t:${taillePoids(it.m)}` : it.t === "nb" ? `--t:${tailleNb(it.v)}` : it.t === "obj" ? `--t:${(0.75 + Math.min(1, Math.log10(it.m) / 3.6) * 0.6).toFixed(3)}` : "";
    const nom = it.t === "obj" ? it.nom : it.t === "poids" ? masse(it.m) : it.t === "nb" ? String(it.v) : "boîte mystère";
    const dispo = !(ou === "r" && it.pris);
    return `<button type="button" class="bal-o bal-${it.t} ${it.t === "nb" ? "c" + Math.min(4, String(it.v).length) : ""} ${it.fixe ? "fixe" : ""} ${it.pris ? "pris" : ""}" data-k="${ou}:${it.id}" style="${style}" aria-label="${nom}" title="${nom}" ${dispo ? "" : "disabled"}>${ITEM_HTML[it.t](it, voir, x)}</button>`;
  };
  const plateauHTML = (l, ou) => l.map((it) => itemHTML(it, ou)).join("");
  const equationHTML = () => {
    const s = signe();
    const terme = (l) => {
      if (!l.length) return "0";
      if (mode === "mystere") {
        const k = l.filter((it) => it.t === "boite").length, n = l.filter((it) => it.t === "nb").reduce((a, it) => a + it.v, 0);
        const b = k ? `${k > 1 ? k + NB : ""}<span class="bal-eq-boite">${ouvrir ? x : "?"}</span>` : "";
        return [b, n ? fmt(n) : ""].filter(Boolean).join(" + ") || "0";
      }
      if (mode === "egalites") return l.map((it) => fmt(it.v)).join(" + ");
      if (mode === "peser") return l.map((it) => (it.t === "obj" ? `<span class="bal-eq-obj">${illu(it.e)}</span>` : masse(it.m))).join(" + ");
      return "";
    };
    if (mode === "comparer") {
      if (bloquee || !G.length || !D.length) return "";
      const [a, b] = [G, D].map((l) => l.map((it) => `<span class="bal-eq-obj">${illu(it.e)}</span>`).join(""));
      return `<div class="bal-eq">${a}<span class="bal-signe s${s === "=" ? "eq" : s === ">" ? "gt" : "lt"}">${s === "=" ? "=" : s}</span>${b}</div>`;
    }
    if (mode === "peser" && !voirSomme) return "";
    return `<div class="bal-eq">${terme(G)}<span class="bal-signe s${s === "=" ? "eq" : s === ">" ? "gt" : "lt"}">${bloquee ? "?" : s === "=" ? "=" : s}</span>${terme(D)}</div>`;
  };
  const messageHTML = () => {
    if (note) return `<div class="bal-note">${note}</div>`;
    if (!equilibre()) {
      if (mode === "comparer" && !bloquee && G.length && D.length) return `<div class="bal-msg">${picto("scale")} Le plateau qui descend porte ce qui est le plus lourd.</div>`;
      return "";
    }
    if (mode === "peser") return `<div class="banner ok bal-ban" data-fete>Équilibre ! ${G[0]?.nom ? `${G[0].nom[0].toUpperCase()}${G[0].nom.slice(1)}` : "L'objet"} pèse ${masse(poidsPlateau(D) - poidsPlateau(G.filter((it) => it.t !== "obj")), niv)}.</div>`;
    if (mode === "mystere") {
      const kG = G.filter((it) => it.t === "boite").length, kD = D.filter((it) => it.t === "boite").length;
      const seul = (a, b) => a.length === 1 && a[0].t === "boite" && b.length && b.every((it) => it.t === "nb");
      if (seul(G, D) || seul(D, G)) return `<div class="banner ok bal-ban" data-fete>Une boîte pèse ${x} ! ${picto("party-popper")}</div>`;
      return `<div class="bal-msg ok">${picto("equal")} Équilibre${kG + kD ? "" : ""}.</div>`;
    }
    if (mode === "egalites") return `<div class="banner ok bal-ban" data-fete>Équilibre : les deux côtés valent ${fmt(poidsPlateau(G))}.</div>`;
    return `<div class="bal-msg ok">${picto("equal")} Les deux plateaux sont aussi lourds.</div>`;
  };
  const consigne = () => ({
    comparer: bloquee ? "Pose un objet sur chaque plateau. Lequel est le plus lourd ? On prévoit, puis on lâche la balance." : "Pose, échange ou retire des objets : le plateau le plus lourd descend.",
    peser: "Pose des masses marquées sur le plateau de droite jusqu'à l'équilibre.",
    egalites: "Ajoute des nombres pour que la balance soit en équilibre.",
    mystere: garder ? "Retire la même chose des deux côtés : la balance reste en équilibre. Combien pèse une boîte ?" : "Toutes les boîtes pèsent la même chose. Combien pèse une boîte ?",
  })[mode];
  const reserveHTML = () => {
    const titre = { comparer: "Les objets", peser: "La boîte de masses", egalites: "Les nombres", mystere: "Les nombres" }[mode];
    return `<div class="bal-reserve bank"><span class="bal-rt">${titre}</span><div class="bal-r-items">${reserve.map((it) => itemHTML(it, "r")).join("")}</div></div>`;
  };
  const optionsHTML = () => {
    const o = [];
    if (mode === "comparer") o.push(`<button type="button" class="pill ${bloquee ? "on" : ""}" id="balBloq" aria-pressed="${bloquee}">${picto(bloquee ? "lock" : "lock-open")} ${bloquee ? "Lâcher la balance" : "Bloquer"}</button>`, `<button type="button" class="pill ${voirMasses ? "on" : ""}" id="balVoir" aria-pressed="${voirMasses}">${picto(voirMasses ? "eye" : "eye-off")} Masses</button>`);
    if (mode === "peser") o.push(`<button type="button" class="pill ${voirSomme ? "on" : ""}" id="balSom" aria-pressed="${voirSomme}">${picto(voirSomme ? "eye" : "eye-off")} Calcul</button>`);
    if (mode === "mystere") o.push(`<button type="button" class="pill ${garder ? "on" : ""}" id="balGarder" aria-pressed="${garder}" title="Retirer un nombre retire aussi le même nombre de l'autre côté">${picto("scale")} Des deux côtés</button>`);
    return o.length ? `<span class="colle bal-opts">${o.join("")}</span>` : "";
  };
  const actionsHTML = () => {
    const a = [];
    if (mode === "peser") a.push(`<button type="button" class="big-btn soft" id="balRev">${picto("eye")} Masse de l'objet</button>`);
    if (mode === "mystere") {
      const kG = G.filter((it) => it.t === "boite").length, kD = D.filter((it) => it.t === "boite").length;
      const [boites, autre] = kG > 1 && !kD && G.every((it) => it.t === "boite") ? [kG, D] : kD > 1 && !kG && D.every((it) => it.t === "boite") ? [kD, G] : [0, null];
      if (boites && autre.every((it) => it.t === "nb")) a.push(`<button type="button" class="big-btn soft" id="balPart" data-n="${boites}">${picto("split")} Partager en ${boites}</button>`);
      a.push(`<button type="button" class="big-btn soft" id="balOuv">${picto(ouvrir ? "eye-off" : "eye")} ${ouvrir ? "Fermer" : "Ouvrir"} les boîtes</button>`);
    }
    if (mode === "egalites" || mode === "comparer") a.push(`<button type="button" class="big-btn soft" id="balVider">${picto("eraser")} Vider</button>`);
    a.push(`<button type="button" class="big-btn" id="balNx">${mode === "comparer" ? "Autres objets" : "Suivant"} ${picto("arrow-right")}</button>`);
    return `<div class="pills colle plein-tel bal-actions">${a.join("")}</div>`;
  };
  const render = () => {
    el.innerHTML = `<div class="bal-board">
      <div class="tool-top wrap">${segNiveau(niv)}
        <div class="seg bal-modes" role="group" aria-label="Activité">${modesDispo().map(([m, i, l]) => `<button type="button" data-mode="${m}" class="${m === mode ? "on" : ""}"><span class="pc-seul">${i}</span> ${l}</button>`).join("")}</div>
      </div>
      <p class="bal-consigne">${consigne()}</p>
      <div class="bal-scene rc-board" style="--a:${angle()}deg">
        <div class="bal-dessin">
          <div class="bal-cadran"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="bal-pied"></div><div class="bal-socle"></div>
          <div class="bal-fleau">
            <div class="bal-aiguille"></div><div class="bal-pivot"></div>
            <div class="bal-cote g"><div class="bal-plat" data-cote="G">${plateauHTML(G, "G")}</div><div class="bal-assiette"></div><div class="bal-tige"></div></div>
            <div class="bal-cote d"><div class="bal-plat" data-cote="D">${plateauHTML(D, "D")}</div><div class="bal-assiette"></div><div class="bal-tige"></div></div>
          </div>
          ${bloquee ? `<div class="bal-cale g"></div><div class="bal-cale d"></div>` : ""}
        </div>
        <div class="bal-info">${equationHTML()}${messageHTML()}</div>
      </div>
      <div class="bal-bas">${optionsHTML()}${actionsHTML()}</div>
      ${reserveHTML()}
    </div>`;
  };
  // Mise à jour légère : plateaux, angle, équation, réserve. Le fléau garde son élément : la rotation s'anime.
  const maj = () => {
    const sc = el.querySelector(".bal-scene");
    if (!sc) return render();
    sc.style.setProperty("--a", `${angle()}deg`);
    sc.classList.toggle("eq", !!equilibre());
    el.querySelector('.bal-plat[data-cote="G"]').innerHTML = plateauHTML(G, "G");
    el.querySelector('.bal-plat[data-cote="D"]').innerHTML = plateauHTML(D, "D");
    el.querySelector(".bal-info").innerHTML = equationHTML() + messageHTML();
    el.querySelector(".bal-r-items").innerHTML = reserve.map((it) => itemHTML(it, "r")).join("");
    el.querySelector(".bal-bas").innerHTML = optionsHTML() + actionsHTML();
    el.querySelector(".bal-consigne").textContent = consigne();
  };

  // ---------- actions ----------
  const listeDe = (ou) => (ou === "G" ? G : ou === "D" ? D : reserve);
  const trouver = (k) => { const [ou, id] = k.split(":"); const l = listeDe(ou); const i = l.findIndex((it) => it.id === id); return { ou, l, i, it: l[i] }; };
  const autreCote = (ou) => (ou === "G" ? D : G);
  // Poser un élément de la réserve sur un plateau (droite par défaut, gauche en comparer si la gauche est vide).
  const poser = (k, cote) => {
    const { it } = trouver(k); if (!it || it.pris) return;
    if (!cote) cote = mode === "comparer" ? (!G.length ? "G" : "D") : mode === "egalites" || mode === "mystere" ? (poidsPlateau(G) <= poidsPlateau(D) ? "G" : "D") : "D";
    const copie = it.infini ? { ...it, id: nouveauId(), infini: false } : it;
    if (!it.infini) it.pris = true;
    (cote === "G" ? G : D).push(it.infini ? copie : { ...it, pris: false });
    note = "";
  };
  // Retirer un élément d'un plateau (il revient dans la réserve). En boîte mystère, « des deux côtés » retire aussi en face.
  const retirer = (k) => {
    const { ou, l, i, it } = trouver(k); if (!it || it.fixe) return; // l'objet à peser et les nombres de l'énoncé restent
    if (mode === "mystere" && garder) {
      const en_face = autreCote(ou);
      if (it.t === "boite") {
        const j = en_face.findIndex((o) => o.t === "boite");
        if (j < 0) { note = "Il n'y a pas de boîte de l'autre côté : la balance pencherait."; return; }
        en_face.splice(j, 1);
      } else {
        const dispo = en_face.filter((o) => o.t === "nb").reduce((a, o) => a + o.v, 0);
        if (dispo < it.v) { note = `Il n'y a pas ${fmt(it.v)} de l'autre côté : la balance pencherait.`; return; }
        // On retire it.v de l'autre côté en recomposant ses nombres.
        const reste = dispo - it.v, boites = en_face.filter((o) => o.t === "boite");
        en_face.length = 0; en_face.push(...boites, ...decomposerNb(reste).map((v) => ({ id: nouveauId(), t: "nb", v })));
      }
    }
    l.splice(i, 1);
    const r = reserve.find((o) => o.id === it.id); if (r) r.pris = false;
    note = "";
  };
  // Déplacer d'un plateau à l'autre (glisser).
  const deplacer = (k, cote) => {
    const { l, i, it } = trouver(k); if (!it || it.fixe) return;
    l.splice(i, 1); (cote === "G" ? G : D).push(it); note = "";
  };

  el.onclick = (e) => {
    if (surNiveau(e, (n) => { niv = n; if (!modesDispo().some(([m]) => m === mode)) mode = modesDispo().at(-1)[0]; nouveau(); render(); })) return;
    const t = e.target.closest("button"); if (!t || t.disabled) return;
    const k = t.dataset.k;
    if (k) {
      if (k.startsWith("r:")) poser(k); else retirer(k);
      return maj();
    }
    if (t.dataset.mode) { mode = t.dataset.mode; nouveau(); return render(); }
    switch (t.id) {
      case "balNx": nouveau(); return render();
      case "balBloq": bloquee = !bloquee; break;
      case "balVoir": voirMasses = !voirMasses; break;
      case "balSom": voirSomme = !voirSomme; break;
      case "balGarder": garder = !garder; break;
      case "balOuv": ouvrir = !ouvrir; break;
      case "balRev": voirMasses = true; note = `${G[0].nom[0].toUpperCase()}${G[0].nom.slice(1)} pèse ${masse(G[0].m, niv)}.`; break;
      case "balVider": G = G.filter((it) => it.fixe); D = D.filter((it) => it.fixe); reserve.forEach((it) => { it.pris = false; }); note = ""; break;
      case "balPart": {
        const n = +t.dataset.n, cote = G.every((it) => it.t === "boite") ? "G" : "D", autre = cote === "G" ? D : G;
        const tot = autre.reduce((a, it) => a + it.v, 0);
        // On garde une boîte et le n-ième de l'autre côté : « 3 boîtes = 18 » devient « 1 boîte = 6 ».
        (cote === "G" ? G : D).splice(1);
        autre.length = 0; autre.push(...decomposerNb(tot / n).map((v) => ({ id: nouveauId(), t: "nb", v })));
        note = ""; break;
      }
      default: return;
    }
    // Les boutons d'options changent l'en-tête : re-rendu complet, mais on garde l'angle actuel pour l'animation.
    const avant = el.querySelector(".bal-scene")?.style.getPropertyValue("--a");
    render();
    const sc = el.querySelector(".bal-scene");
    if (sc && avant) { sc.style.setProperty("--a", avant); sc.getBoundingClientRect(); sc.style.setProperty("--a", `${angle()}deg`); }
    sc?.classList.toggle("eq", !!equilibre());
  };
  const fin = glisser(el, {
    source: ".bal-reserve .bal-o:not(.pris), .bal-plat .bal-o:not(.fixe)",
    cible: ".bal-plat, .bal-cote, .bal-reserve",
    accepte: (src, c) => !c.classList.contains("bal-reserve") || !src.closest(".bal-reserve"),
    deposer: (k, c) => {
      const cote = c?.closest(".bal-cote") ? (c.closest(".bal-cote").classList.contains("g") ? "G" : "D") : null;
      if (k.startsWith("r:")) { if (cote) poser(k, cote); }
      else if (cote) { if (k[0] !== cote) deplacer(k, cote); }
      else retirer(k);
      maj();
    },
  });
  nouveau(); render();
  el.querySelector(".bal-scene")?.classList.toggle("eq", !!equilibre());
  if (moinsAnim()) el.classList.add("bal-sans-anim");
  return fin;
}

export const BALANCE = { id: "balance", nom: "La balance", icone: picto("scale"), couleur: "#d7ccff", desc: "Comparer, peser, égalités et boîte mystère", mount: balance };
