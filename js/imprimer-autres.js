// À imprimer, rubrique « Autres » (v0.128) : mot aux familles avec coupon-réponse, diplômes et bons points,
// calendrier du mois ou de l'année scolaire, étiquettes de cahiers.
// Même contrat que les autres générateurs (voir imprimer.js) : render(p, ctx) renvoie des pages HTML.
import { picto } from "./pictos.js";
import { illu } from "./illus.js";
import { typoCursive } from "./imprimer-mat.js";
import { ajuste } from "./imprimer-jeux.js";

const vide = (msg) => [`<div class="page"><div class="ws-empty">${msg}</div></div>`];
const lignes = (t) => String(t ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const nomsDe = (p, eleves) => (p.source === "classe" ? eleves.map((e) => e.prenom).filter(Boolean) : p.source === "liste" ? lignes(p.liste) : []);
const SOURCE = (vierge = "Prénom à écrire") => ({ key: "source", label: "Prénoms", type: "seg", options: [["vierge", vierge], ["classe", "Mes élèves"], ["liste", "Liste"]], def: "vierge" });
const LISTE = { key: "liste", label: "Liste (un prénom par ligne)", type: "textarea", def: "", si: (p) => p.source === "liste" };
const paquets = (xs, n) => { const out = []; for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n)); return out; };
const isoJ = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const COULEURS = { violet: ["#7a6cf0", "#ece9ff"], bleu: ["#3b82c4", "#e3f0fb"], vert: ["#2f9e6a", "#e1f5ea"], rose: ["#d9487a", "#fde6ee"], orange: ["#e07b28", "#fdecdc"], gris: ["#55506b", "#efedf4"] };
const OPT_COUL = [["violet", "Violet"], ["bleu", "Bleu"], ["vert", "Vert"], ["rose", "Rose"], ["orange", "Orange"], ["gris", "Gris"]];
const coul = (p) => COULEURS[p.couleur] ?? COULEURS.violet;

// Plus grande taille de texte (facteur --fs, de 1,3 à 0,55) pour que le contenu tienne dans sa boîte.
// Mesure le vrai rendu : la page est posée hors écran avec les mêmes classes.
function tailleQuiTient(pageHTML, sel) {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none";
  box.innerHTML = pageHTML;
  document.body.append(box);
  const els = [...box.querySelectorAll(sel)];
  let fs = 1.3;
  const deborde = () => els.some((el) => el.scrollHeight > el.clientHeight + 1);
  for (; fs > 0.55; fs = +(fs - 0.05).toFixed(2)) {
    box.firstElementChild.style.setProperty("--fs", fs);
    if (!deborde()) break;
  }
  box.remove();
  return fs;
}

// =====================================================================
// MOT AUX FAMILLES
// =====================================================================
const COUPONS = [["autorisation", "Autorisation"], ["presence", "Présence"], ["question", "Oui ou non"], ["lu", "Lu et pris connaissance"], ["libre", "Réponse libre"]];
const TEXTE_MOT = `Chers parents,

Nous irons visiter … le … . Le départ est prévu à … et le retour vers … .
Merci de prévoir un pique-nique, une gourde et une tenue adaptée à la météo.

Merci de rendre le coupon ci-dessous avant la date indiquée.`;
function coupon(p, nom, esc) {
  const enfant = nom ? `<b class="ox-rempli">${esc(nom)}</b>` : `<i class="ox-ligne"></i>`;
  const caseC = `<span class="ox-case"></span>`;
  const corps = {
    autorisation: `<p>Je soussigné(e) <i class="ox-ligne"></i>, responsable de l'enfant ${enfant},</p>
      <p class="ox-choix">${caseC} autorise ${caseC} n'autorise pas</p><p>mon enfant à participer${p.objet ? ` à : <b>${esc(p.objet)}</b>` : "."}</p>`,
    presence: `<p>Nom de l'enfant : ${enfant}</p>${p.objet ? `<p>Pour : <b>${esc(p.objet)}</b></p>` : ""}<p class="ox-choix">${caseC} sera présent(e) ${caseC} sera absent(e)</p>`,
    question: `<p>Nom de l'enfant : ${enfant}</p><p>${esc(p.objet || "Question : …")}</p><p class="ox-choix">${caseC} oui ${caseC} non</p>`,
    lu: `<p>Nom de l'enfant : ${enfant}</p><p class="ox-choix">${caseC} J'ai pris connaissance de cette information.</p>`,
    libre: `<p>Nom de l'enfant : ${enfant}</p>${p.objet ? `<p><b>${esc(p.objet)}</b></p>` : ""}<div class="ox-lignes"><i></i><i></i><i></i></div>`,
  }[p.coupon] ?? "";
  return `<div class="ox-coupon"><div class="ox-coupe">${picto("scissors")}<span>Coupon à rendre${p.avant ? ` avant le <b>${esc(p.avant)}</b>` : ""}</span></div>
    ${corps}<p class="ox-sign">Date : <i class="ox-ligne court"></i> Signature : <i class="ox-ligne"></i></p></div>`;
}
const GEN_MOT = {
  id: "mot-parents", cat: "autres", nom: "Mot aux familles", couleur: "#ffd6e0", desc: "Information avec coupon-réponse, 1 à 3 par page", aleatoire: false,
  motsCles: "mot parents familles coupon réponse autorisation sortie scolaire réunion information cahier de liaison",
  params: [
    { key: "titre", label: "Titre", type: "text", def: "Sortie scolaire" },
    { key: "texte", label: "Message", type: "textarea", def: TEXTE_MOT },
    { key: "signe", label: "Signature du message", type: "text", def: "L'enseignante" },
    { key: "date", label: "Date du mot (vide : rien)", type: "text", def: "" },
    { key: "avecCoupon", label: "Coupon-réponse à découper", type: "toggle", def: true },
    { key: "coupon", label: "Coupon", type: "seg", options: COUPONS, def: "autorisation", si: (p) => p.avecCoupon },
    { key: "objet", label: "Objet ou question du coupon", type: "text", def: "la sortie scolaire", si: (p) => p.avecCoupon },
    { key: "avant", label: "À rendre avant le", type: "text", def: "", si: (p) => p.avecCoupon },
    { key: "parPage", label: "Par page", type: "seg", options: [["1", "1"], ["2", "2"], ["3", "3"]], def: "2" },
    SOURCE("Sans prénom"),
    LISTE,
    { key: "pages", label: "Nombre de pages", type: "seg", options: [["1", "1"], ["2", "2"], ["5", "5"], ["10", "10"]], def: "1", si: (p) => p.source === "vierge" },
  ],
  change(p, k) { return k === "avecCoupon" || k === "source"; },
  render(p, { esc, eleves }) {
    const n = +p.parPage, noms = nomsDe(p, eleves);
    if (p.source !== "vierge" && !noms.length) return vide("Aucun prénom. Ajoute tes élèves dans « Mes élèves » ou choisis « Liste ».");
    const copies = p.source === "vierge" ? Array(n * +p.pages).fill("") : noms;
    const paras = String(p.texte ?? "").trim().split(/\n\s*\n/).map((par) => `<p>${par.split("\n").map(esc).join("<br>")}</p>`).join("");
    const mot = (nom) => `<div class="ox-mot">
      <div class="ox-mot-txt"><h2 class="ox-mot-titre">${esc(p.titre || "Information")}${p.date ? `<small>${esc(p.date)}</small>` : ""}</h2>
      ${nom && !p.avecCoupon ? `<p class="ox-pour">Pour la famille de <b>${esc(nom)}</b></p>` : ""}${paras}${p.signe ? `<p class="ox-signe">${esc(p.signe)}</p>` : ""}</div>
      ${p.avecCoupon ? coupon(p, nom, esc) : ""}</div>`;
    const pageDe = (lot) => `<div class="page ox-mots n${n}">${lot.map(mot).join("")}</div>`;
    // Même taille de texte pour toute la série : celle qui fait tenir la copie la plus chargée.
    const fs = tailleQuiTient(pageDe(copies.slice(0, n)), ".ox-mot");
    return paquets(copies, n).map((lot) => pageDe(lot).replace('class="page ox-mots', `style="--fs:${fs}" class="page ox-mots`));
  },
};

// =====================================================================
// DIPLÔMES ET BONS POINTS
// =====================================================================
const IMAGES = [["⭐", "Étoile"], ["🏅", "Médaille"], ["👑", "Couronne"], ["🚀", "Fusée"], ["🌈", "Arc-en-ciel"], ["🦋", "Papillon"], ["🌸", "Fleur"], ["🎉", "Fête"], ["🎈", "Ballons"], ["🍎", "Pomme"]];
const MOTS_BP = [["Bon point", "Bon point"], ["Bravo !", "Bravo !"], ["Très bien", "Très bien"], ["Super travail", "Super travail"], ["Félicitations", "Félicitations"], ["Bel effort", "Bel effort"], ["Excellent !", "Excellent !"], ["Continue !", "Continue !"]];
const GEN_DIPLOMES = {
  id: "diplomes", cat: "autres", cursive: true, nom: "Diplômes et bons points", couleur: "#ffe7a8", desc: "Diplômes au nom des élèves, bons points à découper", aleatoire: false,
  motsCles: "diplôme récompense bons points images bravo félicitations fin d'année brevet",
  params: [
    { key: "type", label: "Modèle", type: "seg", options: [["diplome", "Diplôme"], ["bons", "Bons points"]], def: "diplome" },
    { key: "titre", label: "Titre", type: "text", def: "Diplôme", si: (p) => p.type === "diplome" },
    { key: "motif", label: "Pour (ce qui est récompensé)", type: "textarea", def: "pour ses beaux progrès en lecture", si: (p) => p.type === "diplome" },
    { key: "image", label: "Illustration", type: "select", options: IMAGES, def: "⭐", si: (p) => p.type === "diplome" },
    { key: "format", label: "Format", type: "seg", options: [["1", "1 par page (paysage)"], ["2", "2 par page"]], def: "1", si: (p) => p.type === "diplome" },
    { key: "ecriture", label: "Prénom", type: "seg", options: [["cursive", "Cursive"], ["capitales", "Capitales"], ["tel", "Script"]], def: "cursive", si: (p) => p.type === "diplome" },
    { ...SOURCE(), si: (p) => p.type === "diplome" },
    { ...LISTE, si: (p) => p.type === "diplome" && p.source === "liste" },
    { key: "signe", label: "Signé par", type: "text", def: "L'enseignante", si: (p) => p.type === "diplome" },
    { key: "date", label: "Date (vide : ligne à remplir)", type: "text", def: "", si: (p) => p.type === "diplome" },
    { key: "images", label: "Illustrations", type: "multi", options: IMAGES, def: ["⭐", "🏅", "🚀", "🌈", "🦋", "🌸"], toutRien: true, si: (p) => p.type === "bons" },
    { key: "mots", label: "Mots", type: "multi", options: MOTS_BP, def: ["Bon point", "Bravo !", "Très bien", "Super travail"], toutRien: true, si: (p) => p.type === "bons" },
    { key: "taille", label: "Taille", type: "seg", options: [["petits", "Petits (24 par page)"], ["grands", "Grands (12 par page)"]], def: "petits", si: (p) => p.type === "bons" },
    { key: "pages", label: "Nombre de pages", type: "seg", options: [["1", "1"], ["2", "2"], ["4", "4"]], def: "1", si: (p) => p.type === "bons" },
    { key: "couleur", label: "Couleur", type: "seg", options: OPT_COUL, def: "violet" },
  ],
  change(p, k) { return k === "type" || k === "source"; },
  render(p, { esc, eleves }) {
    const [c1, c2] = coul(p);
    if (p.type === "bons") {
      const imgs = p.images?.length ? p.images : ["⭐"], mots = p.mots?.length ? p.mots : ["Bon point"];
      const grand = p.taille === "grands", par = grand ? 12 : 24;
      // On fait tourner images et mots pour qu'aucune paire ne se répète côte à côte.
      const carte = (i) => `<div class="ox-bp"><span class="ox-bp-img">${illu(imgs[i % imgs.length])}</span><b>${esc(mots[(i + Math.floor(i / imgs.length)) % mots.length])}</b></div>`;
      return Array.from({ length: +p.pages }, (_, pg) => `<div class="page ox-bps ${grand ? "grands" : ""}" style="--oc:${c1};--od:${c2}">${Array.from({ length: par }, (_, i) => carte(pg * par + i)).join("")}</div>`);
    }
    const noms = nomsDe(p, eleves);
    if (p.source !== "vierge" && !noms.length) return vide("Aucun prénom. Ajoute tes élèves dans « Mes élèves » ou choisis « Liste ».");
    // Prénom à la plus grande taille qui tient sur une ligne (deux si le prénom est composé avec une espace).
    const deux = p.format === "2", cur = p.ecriture === "cursive";
    const nomHTML = (nom) => {
      if (!nom) return `<i class="ox-ligne ox-dip-ligne"></i>`;
      const t = cur ? typoCursive(nom) : p.ecriture === "capitales" ? nom.toLocaleUpperCase("fr-FR") : nom;
      const max = (cur ? 23 : 19.5) * (deux ? 0.7 : 1), lh = cur ? 1.8 : 1.15;
      const { fs, lignes } = ajuste(t, deux ? 125 : 190, Math.min(max * lh * 2, deux ? 38 : 58), max, cur ? "cursive" : "ui", lh);
      return `<span class="ox-dip-nom ${cur ? "cursive" : ""}" style="font-size:${fs.toFixed(1)}mm">${lignes.map(esc).join("<br>")}</span>`;
    };
    const im = illu(p.image);
    const motif = String(p.motif ?? "").trim().split("\n").map(esc).join("<br>");
    const dip = (nom) => `<div class="ox-dip" style="--oc:${c1};--od:${c2}"><div class="ox-dip-cadre">
      <span class="ox-dip-coin g">${im}</span><span class="ox-dip-coin d">${im}</span>
      <h1 class="ox-dip-titre">${esc(p.titre || "Diplôme")}</h1>
      <p class="ox-dip-a">est décerné à</p>${nomHTML(nom)}
      ${motif ? `<p class="ox-dip-motif">${motif}</p>` : ""}
      <div class="ox-dip-pied"><span>Le ${p.date ? `<b>${esc(p.date)}</b>` : `<i class="ox-ligne court"></i>`}</span><span>${esc(p.signe || "")}<i class="ox-ligne court"></i></span></div>
    </div></div>`;
    const copies = p.source === "vierge" ? [""] : noms;
    if (p.format === "2") return paquets(copies.length === 1 ? ["", ""].map(() => copies[0]) : copies, 2).map((lot) => `<div class="page ox-dips deux">${lot.map(dip).join("")}</div>`);
    return copies.map((nom) => `<div class="page paysage ox-dips">${dip(nom)}</div>`);
  },
};

// =====================================================================
// CALENDRIER
// =====================================================================
// Mois de l'année scolaire en cours (septembre à août) ; en juillet-août, l'année qui vient.
function debutAnnee() { const d = new Date(); return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; }
const moisAnnee = () => Array.from({ length: 12 }, (_, i) => { const d = new Date(debutAnnee(), 8 + i, 1); return [`${d.getFullYear()}-${d.getMonth()}`, `${MOIS[d.getMonth()]} ${d.getFullYear()}`]; });
// Statut d'un jour pour le calendrier : week-end, mercredi sans classe, vacances ou férié (si la zone est réglée).
function etatJour(d, p, statutJour) {
  const st = statutJour?.(isoJ(d)), wd = (d.getDay() + 6) % 7;
  if (st && st.type !== "weekend") return { cls: st.type === "vacances" ? "vac" : "fer", nom: st.nom.replace(" (jour férié)", "") };
  if (wd >= 5) return { cls: "we" };
  if (wd === 2 && p.mercredi) return { cls: "we" };
  return null;
}
// Périodes de vacances et jours fériés d'une suite de jours, regroupés (pour la légende de l'année).
function periodes(debut, fin, statutJour) {
  const out = [];
  for (let d = new Date(debut); d < fin; d.setDate(d.getDate() + 1)) {
    const st = statutJour?.(isoJ(d));
    if (!st || st.type === "weekend") continue;
    const der = out.at(-1), hier = new Date(d); hier.setDate(hier.getDate() - 1);
    if (der && der.nom === st.nom && isoJ(der.fin) === isoJ(hier)) der.fin = new Date(d);
    else out.push({ nom: st.nom, type: st.type, debut: new Date(d), fin: new Date(d) });
  }
  return out;
}
const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const jourCourt = (d) => `${d.getDate() === 1 ? "1er" : d.getDate()} ${MOIS_COURTS[d.getMonth()]}`;
function evenements(t) {
  const ev = {};
  for (const l of lignes(t)) { const m = l.match(/^(\d{1,2})\s*[:\-–.)]?\s*(.+)$/); if (m) (ev[+m[1]] ??= []).push(m[2]); }
  return ev;
}
const GEN_CALENDRIER = {
  id: "calendrier", cat: "autres", nom: "Calendrier", couleur: "#cfe8ff", desc: "Le mois à remplir ou l'année scolaire, avec les vacances de ta zone", aleatoire: false,
  motsCles: "calendrier mois année scolaire vacances jours fériés agenda planning anniversaires",
  params: [
    { key: "vue", label: "Calendrier", type: "seg", options: [["mois", "Un mois"], ["annee", "Année scolaire"]], def: "mois" },
    { key: "mois", label: "Mois", type: "select", options: () => moisAnnee(), def: (() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth()}`; })(), si: (p) => p.vue === "mois" },
    { key: "jours", label: "Jours", type: "seg", options: [["5", "Lundi à vendredi"], ["7", "Toute la semaine"]], def: "7", si: (p) => p.vue === "mois" },
    { key: "mercredi", label: "Griser le mercredi (pas de classe)", type: "toggle", def: true },
    { key: "evts", label: "Événements (un par ligne : « 12 Piscine »)", type: "textarea", def: "", si: (p) => p.vue === "mois" },
    { key: "notes", label: "Zone de notes en bas", type: "toggle", def: false, si: (p) => p.vue === "mois" },
    { key: "couleur", label: "Couleur", type: "seg", options: OPT_COUL, def: "bleu" },
  ],
  change(p, k) { return k === "vue"; },
  render(p, { esc, statutJour }) {
    const [c1, c2] = coul(p), style = `--oc:${c1};--od:${c2}`;
    if (p.vue === "annee") {
      const y0 = debutAnnee();
      const mini = (y, m) => {
        const premier = new Date(y, m, 1, 12), dec = (premier.getDay() + 6) % 7, nb = new Date(y, m + 1, 0).getDate();
        let cells = Array(dec).fill(`<td></td>`).join("");
        for (let j = 1; j <= nb; j++) { const d = new Date(y, m, j, 12), e = etatJour(d, p, statutJour); cells += `<td class="${e?.cls ?? ""}">${j}</td>`; if ((dec + j) % 7 === 0 && j < nb) cells += "</tr><tr>"; }
        return `<div class="ox-mini"><h3>${MOIS[m]} ${y}</h3><table><tr>${JOURS.map((j) => `<th>${j[0].toUpperCase()}</th>`).join("")}</tr><tr>${cells}</tr></table></div>`;
      };
      const mois = Array.from({ length: 12 }, (_, i) => { const d = new Date(y0, 8 + i, 1); return mini(d.getFullYear(), d.getMonth()); }).join("");
      const per = periodes(new Date(y0, 8, 1, 12), new Date(y0 + 1, 6, 15, 12), statutJour).filter((x) => x.nom !== "Vacances d'été");
      const leg = per.length ? `<div class="ox-legende">${per.map((x) => `<span class="${x.type === "vacances" ? "vac" : "fer"}"><b>${esc(x.nom.replace(" (jour férié)", ""))}</b> ${isoJ(x.debut) === isoJ(x.fin) ? jourCourt(x.debut) : `${jourCourt(x.debut)} – ${jourCourt(x.fin)}`}</span>`).join("")}</div>` : "";
      return [`<div class="page paysage ox-annee" style="${style}"><h1 class="ox-cal-titre">Année scolaire ${y0}-${y0 + 1}</h1><div class="ox-minis">${mois}</div>${leg}</div>`];
    }
    const [y, m] = String(p.mois).split("-").map(Number), nbJ = +p.jours;
    const premier = new Date(y, m, 1, 12), dec = (premier.getDay() + 6) % 7, nb = new Date(y, m + 1, 0).getDate();
    const ev = evenements(p.evts);
    const semaines = [];
    let sem = Array(7).fill(null);
    for (let j = 1; j <= nb; j++) {
      const wd = (dec + j - 1) % 7;
      sem[wd] = j;
      if (wd === 6 || j === nb) { semaines.push(sem); sem = Array(7).fill(null); }
    }
    // En semaine de 5 jours, on retire les semaines qui ne contiennent qu'un samedi ou un dimanche.
    const sems = semaines.filter((s) => s.slice(0, nbJ).some((x) => x));
    const cellule = (j) => {
      if (!j) return `<td class="hors"></td>`;
      const d = new Date(y, m, j, 12), e = etatJour(d, p, statutJour);
      // Nom des vacances une fois par semaine (premier jour de la rangée ou début des vacances), pas dans chaque case.
      const veille = j > 1 ? etatJour(new Date(y, m, j - 1, 12), p, statutJour) : null;
      const nom = e?.nom && (j === 1 || (dec + j - 1) % 7 === 0 || veille?.nom !== e.nom) ? e.nom : "";
      return `<td class="${e?.cls ?? ""}"><b>${j}</b>${nom ? `<small>${esc(nom)}</small>` : ""}${(ev[j] ?? []).map((t) => `<span class="ox-evt">${esc(t)}</span>`).join("")}</td>`;
    };
    // Hauteur des semaines : la page (273 mm utiles) moins le titre, l'en-tête des jours et les notes.
    const hRang = ((273 - 17 - 8 - (p.notes ? 42 : 0)) / sems.length - 0.4).toFixed(1);
    const notes = p.notes ? `<div class="ox-notes"><b>Notes</b><i></i><i></i><i></i></div>` : "";
    return [`<div class="page ox-mois j${nbJ} r${sems.length} ${p.notes ? "avec-notes" : ""}" style="${style}">
      <h1 class="ox-cal-titre">${MOIS[m][0].toUpperCase() + MOIS[m].slice(1)} <span>${y}</span></h1>
      <table class="ox-cal"><tr>${JOURS.slice(0, nbJ).map((j) => `<th>${j}</th>`).join("")}</tr>${sems.map((s) => `<tr style="height:${hRang}mm">${s.slice(0, nbJ).map(cellule).join("")}</tr>`).join("")}</table>${notes}</div>`];
  },
};

// =====================================================================
// ÉTIQUETTES DE CAHIERS
// =====================================================================
// [libellé, picto Lucide, couleur]
const CAHIERS = [
  ["Cahier du jour", "notebook-pen", "#7a6cf0"], ["Français", "book-open", "#e0475c"], ["Mathématiques", "calculator", "#3b82c4"],
  ["Lecture", "library", "#d9487a"], ["Poésie", "sparkles", "#b05ad6"], ["Questionner le monde", "telescope", "#2f9e6a"],
  ["Sciences", "sprout", "#2f9e6a"], ["Histoire", "castle", "#c27a2c"], ["Géographie", "globe", "#1f9bb0"],
  ["Anglais", "message-circle", "#3b6fd6"], ["Arts plastiques", "palette", "#e07b28"], ["Musique", "music", "#b05ad6"],
  ["EMC", "handshake", "#55506b"], ["Cahier de liaison", "mail", "#d9487a"], ["Cahier de devoirs", "pencil", "#7a6cf0"],
  ["Cahier de brouillon", "pen-line", "#8a8499"], ["Cahier d'écrivain", "square-pen", "#e0475c"], ["Classeur", "folder-open", "#3b82c4"],
];
const GEN_CAHIERS = {
  id: "etiquettes-cahiers", cat: "autres", nom: "Étiquettes de cahiers", couleur: "#d7f0c8", desc: "Une étiquette par cahier, avec ou sans le prénom", aleatoire: false,
  motsCles: "étiquettes cahiers classeurs matières rentrée fournitures nom prénom",
  params: [
    { key: "cahiers", label: "Cahiers", type: "multi", options: CAHIERS.map(([n]) => [n, n]), def: ["Cahier du jour", "Mathématiques", "Poésie", "Questionner le monde", "Cahier de liaison", "Cahier de devoirs"], toutRien: true },
    { key: "autres", label: "Autres cahiers (un par ligne)", type: "textarea", def: "" },
    SOURCE("Ligne pour le prénom"),
    LISTE,
    { key: "classe", label: "Classe (vide : rien)", type: "text", def: "" },
    { key: "annee", label: "Année scolaire", type: "text", def: `${debutAnnee()}-${debutAnnee() + 1}` },
    { key: "style", label: "Style", type: "seg", options: [["couleur", "En couleur"], ["sobre", "Noir et blanc"]], def: "couleur" },
    { key: "format", label: "Format", type: "seg", options: [["2", "Grandes (2 par ligne)"], ["3", "Petites (3 par ligne)"]], def: "2" },
    { key: "pages", label: "Exemplaires de chaque", type: "seg", options: [["1", "1"], ["2", "2"], ["4", "4"], ["8", "8"]], def: "1", si: (p) => p.source === "vierge" },
  ],
  change(p, k) { return k === "source"; },
  render(p, { esc, eleves }) {
    const choisis = CAHIERS.filter(([n]) => (p.cahiers ?? []).includes(n));
    const perso = lignes(p.autres).map((n, i) => [n, "notebook", ["#7a6cf0", "#2f9e6a", "#e07b28", "#3b82c4", "#d9487a"][i % 5]]);
    const types = [...choisis, ...perso];
    if (!types.length) return vide("Choisis au moins un cahier.");
    const noms = nomsDe(p, eleves);
    if (p.source !== "vierge" && !noms.length) return vide("Aucun prénom. Ajoute tes élèves dans « Mes élèves » ou choisis « Liste ».");
    // Élève par élève (toutes ses étiquettes ensemble) ; sans prénom : chaque cahier en n exemplaires.
    const items = p.source === "vierge" ? types.flatMap((t) => Array(+p.pages).fill([t, ""])) : noms.flatMap((n) => types.map((t) => [t, n]));
    const cols = +p.format, par = cols === 2 ? 12 : 21, sobre = p.style === "sobre";
    const pied = [p.classe, p.annee].filter(Boolean).map(esc).join(" · ");
    // Prénom à la plus grande taille qui tient dans l'étiquette (deux lignes au plus).
    const [wN, maxN] = cols === 2 ? [80, 7] : [52, 5];
    const nomEtq = (n) => { const { fs, lignes: ls } = ajuste(n, wN, maxN * 2.3, maxN); return `<span style="font-size:${fs.toFixed(2)}mm;line-height:1.15">${ls.map(esc).join("<br>")}</span>`; };
    const etq = ([[nom, pi, c], eleve]) => `<div class="ox-etq" style="--ec:${sobre ? "#2b2b45" : c}">
      <div class="ox-etq-haut">${picto(pi)}<b>${esc(nom)}</b></div>
      <div class="ox-etq-nom">${eleve ? nomEtq(eleve) : `<i class="ox-ligne"></i>`}</div>${pied ? `<small>${pied}</small>` : ""}</div>`;
    return paquets(items, par).map((lot) => `<div class="page ox-etqs c${cols} ${sobre ? "sobre" : ""}">${lot.map(etq).join("")}</div>`);
  },
};

export const GEN_AUTRES = [GEN_MOT, GEN_DIPLOMES, GEN_CALENDRIER, GEN_CAHIERS];
