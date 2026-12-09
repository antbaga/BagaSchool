// Documentation de BagaSchool : menu, sommaire, infobulles "?", captures annotées, vidéos et recherche.
// Tout se passe dans le navigateur (GitHub Pages est statique) : la recherche lit les pages de l'aide à la première frappe.
import { picto } from "../../js/pictos.js";
import "../menu.js";

// Ordre et rangement des guides : le menu, le fil d'Ariane, les pages suivante/précédente et la recherche en découlent.
export const GUIDES = [
  { groupe: "Bien démarrer", ico: "bienvenue", pages: [
    ["premiers-pas", "Premiers pas", "bienvenue", "Installer, l'exemple, se repérer"],
    ["turing", "Turing, l'assistant IA", "img/turing.svg", "Demander, vérifier, valider"],
  ] },
  { groupe: "Aujourd'hui", ico: "sec-aujourdhui", pages: [
    ["cahier-journal", "Ma journée et le cahier journal", "journal", "La journée prête, le bilan, les imprévus"],
    ["appel-devoirs", "Appel, devoirs et partage", "appel", "L'appel, la cantine, les devoirs, un lien pour le remplaçant"],
  ] },
  { groupe: "Au tableau", ico: "sec-tableau", pages: [
    ["outils", "Les outils de classe", "minuteur", "Trouver, projeter, annoter"],
    ["mon-tableau", "Mon tableau", "cahier", "L'écran découpé en zones"],
    ["telecommande", "Téléphone et télécommande", "telecommande", "Piloter le tableau depuis ton téléphone"],
  ] },
  { groupe: "Mes documents", ico: "documents", pages: [
    ["documents", "Mes documents", "documents", "Ranger, projeter, numériser, éditer"],
    ["rediger", "Écrire un document", "gen-papier", "Une page A4 à mettre en forme et imprimer"],
  ] },
  { groupe: "Préparer", ico: "sec-preparer", pages: [
    ["programmations", "Programmation et progression", "programmations", "De l'année à la semaine"],
    ["emploi-du-temps", "Emploi du temps", "edt", "La semaine type et les horaires officiels"],
    ["fiches", "Fiches de prép", "fiches", "Phases, critères, modèles, ateliers"],
    ["imprimer", "À imprimer", "imprimer", "Exercices et supports prêts à distribuer"],
  ] },
  { groupe: "Mes élèves", ico: "sec-eleves", pages: [
    ["eleves", "Élèves et classes", "groupes", "La liste, le bilan, comportement, APC"],
    ["evaluations", "Évaluations et résultats", "evaluations", "Par compétences, lecture chronométrée"],
  ] },
  { groupe: "Moi", ico: "sec-moi", pages: [
    ["calendrier", "Calendrier et remplacements", "calendrier", "Vacances, événements, écoles, compétences"],
    ["preferences", "Mes préférences", "ecriture", "Police, feuilles, façon de préparer"],
    ["synchro", "Synchro entre tes appareils", "aide", "Ordinateur et téléphone, sous cadenas"],
    ["donnees", "Tes données et la sauvegarde", "pret", "Ce qui reste sur l'appareil, exporter, importer"],
    ["reglages", "Réglages, compte et support", "reglages", "Thème, compte, écrire à l'équipe, inviter"],
  ] },
];
export const PAGES = GUIDES.flatMap((g) => g.pages.map(([f, titre, ico, desc]) => ({ f, titre, ico, desc, groupe: g.groupe, gico: g.ico })));
// Durées des vidéos (une par guide, même nom que la page), pour la liste de l'accueil.
export const VIDEOS = { "synchro": "0:44", "turing": "0:47", "documents": "0:29", "fiches": "0:34", "premiers-pas": "0:40", "calendrier": "0:31", "cahier-journal": "0:36", "imprimer": "0:31", "programmations": "0:36", "telecommande": "0:30", "mon-tableau": "0:34", "outils": "0:34", "eleves": "0:35", "evaluations": "0:38", "appel-devoirs": "0:35", "donnees": "0:33", "emploi-du-temps": "0:35" };
// Vidéo dont le fichier ne porte pas le nom du guide.
const FICHIER_VIDEO = { synchro: "synchro-chiffree" };
const ICO = (n) => (n.includes("/") ? n : `../../img/ico/${n}.webp`);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ici = document.body.dataset.page || "";
document.documentElement.classList.add("js");

// ---------- pictos ----------
document.querySelectorAll("[data-i]").forEach((el) => el.insertAdjacentHTML("afterbegin", picto(el.dataset.i)));
document.querySelectorAll(".astuce:not([data-i])").forEach((el) => el.insertAdjacentHTML("afterbegin", picto("lightbulb")));
document.querySelectorAll(".note:not([data-i])").forEach((el) => el.insertAdjacentHTML("afterbegin", picto("info")));
document.querySelectorAll(".attention:not([data-i])").forEach((el) => el.insertAdjacentHTML("afterbegin", picto("triangle-alert")));
// Encadrés en flex : le texte (avec ses <b> et liens) est regroupé dans un seul <span> après le picto.
document.querySelectorAll(".astuce, .note, .attention").forEach((el) => {
  const reste = [...el.childNodes].filter((n) => !(n.nodeType === 1 && n.matches("svg.pi")));
  if (reste.length === 1 && reste[0].nodeType === 1 && reste[0].tagName === "SPAN") return;
  const sp = document.createElement("span"); reste.forEach((n) => sp.append(n)); el.append(sp);
});

// ---------- barre du haut ----------
const nav = document.querySelector(".nav");
const majNav = () => nav?.classList.toggle("ombre", scrollY > 8);
addEventListener("scroll", majNav, { passive: true }); majNav();

// ---------- menu ----------
const menu = document.querySelector(".doc-menu");
if (menu) {
  menu.innerHTML = `<a class="accueil-aide" href="./" ${ici === "" ? 'aria-current="page"' : ""}>${picto("house")} Accueil de l'aide</a>` +
    GUIDES.map((g) => `<div class="groupe"><b><img src="${ICO(g.ico)}" alt="">${esc(g.groupe)}</b>${g.pages.map(([f, t, ico]) =>
      `<a href="${f}.html" ${f === ici ? 'aria-current="page"' : ""}><img src="${ICO(ico)}" alt="" loading="lazy">${esc(t)}</a>`).join("")}</div>`).join("") +
    `<div class="groupe"><b>Sur le site</b><a href="../installer.html">${picto("download")} Installer l'app</a><a href="../../">${picto("arrow-right")} Ouvrir BagaSchool</a></div>`;
  const p = PAGES.find((x) => x.f === ici);
  const barre = document.createElement("div"); barre.className = "menu-tel";
  barre.innerHTML = `<button type="button" aria-expanded="false">${picto("list")} Menu</button><span>${esc(p ? p.titre : "Accueil de l'aide")}</span>`;
  const voile = document.createElement("div"); voile.className = "voile";
  document.querySelector(".doc-contenu")?.prepend(barre); document.body.append(voile);
  const bouton = barre.querySelector("button");
  const basculer = (on) => { menu.classList.toggle("ouvert", on); voile.classList.toggle("on", on); bouton.setAttribute("aria-expanded", String(on)); };
  bouton.onclick = () => basculer(true); voile.onclick = () => basculer(false);
  addEventListener("keydown", (e) => { if (e.key === "Escape") basculer(false); });
  menu.querySelector("[aria-current]")?.scrollIntoView({ block: "center" });
}

// ---------- fil d'Ariane, suite, sommaire ----------
const page = PAGES.find((x) => x.f === ici);
const contenu = document.querySelector(".doc-contenu");
if (page && contenu) {
  const fil = contenu.querySelector(".fil");
  if (fil) fil.innerHTML = `<a href="./">Aide</a>${picto("chevron-right")}<span>${esc(page.groupe)}</span>`;
  const k = PAGES.indexOf(page), av = PAGES[k - 1], ap = PAGES[k + 1];
  const suite = document.createElement("nav"); suite.className = "suite"; suite.setAttribute("aria-label", "Pages voisines");
  suite.innerHTML = (av ? `<a class="avant" href="${av.f}.html"><small>Précédent</small>${esc(av.titre)}</a>` : "") +
    (ap ? `<a class="apres" href="${ap.f}.html"><small>Suivant</small>${esc(ap.titre)}</a>` : "");
  contenu.append(suite);
  const toc = document.querySelector(".doc-toc");
  const secs = [...contenu.querySelectorAll("section[id]>h2")];
  if (toc && secs.length) {
    toc.innerHTML = `<b>Sur cette page</b>` + secs.map((h) => `<a href="#${h.parentElement.id}">${esc(h.textContent.trim())}</a>`).join("");
    const liens = [...toc.querySelectorAll("a")];
    const obs = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) liens.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id)); });
    }, { rootMargin: "-20% 0px -70% 0px" });
    secs.forEach((h) => obs.observe(h.parentElement));
  }
}

// ---------- infobulles "?" ----------
// Dans le HTML : <i class="q">Le détail, en HTML.</i> — devient un petit "?" qui ouvre une bulle.
const bulle = document.createElement("div"); bulle.className = "bulle"; bulle.setAttribute("role", "tooltip"); bulle.id = "bulle";
document.body.append(bulle);
let ouverte = null, minuterie;
document.querySelectorAll("i.q").forEach((i) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "q"; b.setAttribute("aria-label", "En savoir plus"); b.setAttribute("aria-expanded", "false");
  b.innerHTML = picto("circle-help") + `<template>${i.innerHTML}</template>`;
  i.replaceWith(b);
});
function montrer(b) {
  if (ouverte && ouverte !== b) ouverte.setAttribute("aria-expanded", "false");
  ouverte = b; b.setAttribute("aria-expanded", "true");
  bulle.innerHTML = b.querySelector("template").innerHTML;
  const r = b.getBoundingClientRect();
  bulle.style.left = "0px"; bulle.style.top = "0px"; bulle.classList.add("on");
  const w = bulle.offsetWidth, h = bulle.offsetHeight;
  let x = Math.min(innerWidth - w - 12, Math.max(12, r.left + r.width / 2 - w / 2));
  let y = r.bottom + 8; if (y + h > innerHeight - 12) y = r.top - h - 8;
  bulle.style.left = x + "px"; bulle.style.top = y + "px";
}
function cacher() { if (ouverte) ouverte.setAttribute("aria-expanded", "false"); ouverte = null; bulle.classList.remove("on"); }
document.addEventListener("click", (e) => {
  const b = e.target.closest("button.q");
  if (b) { e.preventDefault(); e.stopPropagation(); ouverte === b ? cacher() : montrer(b); return; }
  if (!e.target.closest(".bulle")) cacher();
});
document.addEventListener("pointerover", (e) => {
  const b = e.target.closest?.("button.q"); if (!b || e.pointerType !== "mouse") return;
  clearTimeout(minuterie); minuterie = setTimeout(() => montrer(b), 300);
});
document.addEventListener("pointerout", (e) => { if (e.target.closest?.("button.q") && e.pointerType === "mouse") clearTimeout(minuterie); });
addEventListener("keydown", (e) => { if (e.key === "Escape") cacher(); });
addEventListener("scroll", cacher, { passive: true });

// ---------- captures : repères liés à la légende, apparition, loupe ----------
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vu"); io.unobserve(e.target); } }), { threshold: 0.3 });
document.querySelectorAll(".cap").forEach((c) => io.observe(c));
document.querySelectorAll(".cap").forEach((cap) => {
  let liste = cap.nextElementSibling;
  if (liste?.tagName === "FIGCAPTION") liste = liste.nextElementSibling;
  if (!liste?.classList.contains("reps")) liste = cap.closest(".figure")?.nextElementSibling;
  if (!liste?.classList.contains("reps")) liste = cap.closest(".cap-tel")?.querySelector(".reps") || cap.closest(".cap-tel")?.nextElementSibling;
  if (!liste?.classList.contains("reps")) return;
  const reps = [...cap.querySelectorAll(".rep")], lis = [...liste.children];
  const lier = (k, on) => { reps[k]?.classList.toggle("on", on); lis[k]?.classList.toggle("on", on); };
  reps.forEach((r, k) => { r.onmouseenter = () => lier(k, true); r.onmouseleave = () => lier(k, false); });
  lis.forEach((l, k) => { l.onmouseenter = () => lier(k, true); l.onmouseleave = () => lier(k, false); });
});
document.addEventListener("click", (e) => {
  const c = e.target.closest(".cap, .cap-tel .tel"); if (!c || e.target.closest("a,button")) return;
  const img = c.querySelector("img"); if (!img) return;
  const l = document.createElement("div"); l.className = "loupe";
  l.innerHTML = `<img src="${img.currentSrc || img.src}" alt="${esc(img.alt)}">`;
  document.body.append(l); requestAnimationFrame(() => l.classList.add("on"));
  const fermer = () => { l.classList.remove("on"); setTimeout(() => l.remove(), 200); removeEventListener("keydown", k); };
  const k = (ev) => { if (ev.key === "Escape") fermer(); };
  l.onclick = fermer; addEventListener("keydown", k);
});

// ---------- accueil : vidéos et guides ----------
const lv = document.getElementById("listeVideos");
if (lv) lv.innerHTML = PAGES.filter((p) => VIDEOS[p.f]).map((p) => `<a class="vcarte" href="${p.f}.html"><div class="v"><img src="videos/${FICHIER_VIDEO[p.f] ?? p.f}.webp" alt="" loading="lazy"><span>${picto("play")} ${VIDEOS[p.f]}</span></div><b>${esc(p.titre)}</b><small>${esc(p.desc)}</small></a>`).join("");
const lg = document.getElementById("listeGuides");
if (lg) lg.innerHTML = GUIDES.map((g) => `<div class="guide-g"><h3><img src="${ICO(g.ico)}" alt="">${esc(g.groupe)}</h3>${g.pages.map(([f, t, ico, d]) =>
  `<a href="${f}.html"><img src="${ICO(ico)}" alt="" loading="lazy"><span>${esc(t)}<small>${esc(d)}</small></span></a>`).join("")}</div>`).join("");

// ---------- vidéos ----------
// <figure class="video" data-v="cahier-journal" data-d="0:48"></figure>
document.querySelectorAll("figure.video[data-v]").forEach((f) => {
  const v = f.dataset.v;
  f.innerHTML = `<video src="videos/${v}.mp4" poster="videos/${v}.webp" muted playsinline preload="none" aria-label="Vidéo sans son : ${esc(f.dataset.t || "démonstration")}"></video>
    <button class="lancer" type="button"><span>${picto("play")} Voir la vidéo</span><i>${esc(f.dataset.d || "")} · sans son</i></button>`;
  const vid = f.querySelector("video"), b = f.querySelector(".lancer");
  b.onclick = () => { b.remove(); vid.controls = true; vid.currentTime = 0; vid.play(); };
});

// ---------- recherche ----------
const sansAccent = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’']/g, " ");
const VIDES = new Set("le la les un une des de du d l a au aux et ou en est on je tu il comment faire quoi que qui pour par sur dans mon ma mes ton ta tes son sa ses ce cette ces y se ne pas plus peut peux veux faut il".split(" "));
const mots = (q) => sansAccent(q).split(/[^a-z0-9]+/).filter((m) => m.length > 1 && !VIDES.has(m));
let index = null;
async function chargerIndex() {
  if (index) return index;
  index = (async () => {
    const out = [];
    const lire = async (f) => {
      try {
        const r = await fetch(f + (f.endsWith("/") ? "" : ""), { cache: "no-cache" }); if (!r.ok) return null;
        // espaces aux frontières des blocs et des infobulles, pour que les mots ne se collent pas dans l'index
        const h = (await r.text()).replace(/<(\/(p|li|h\d|div|summary|figcaption|td|th)|br|i class="q")\b/g, " $&");
        return new DOMParser().parseFromString(h, "text/html");
      } catch { return null; }
    };
    await Promise.all([...PAGES.map((p) => lire(p.f + ".html").then((d) => {
      if (!d) return;
      const chapo = d.querySelector(".doc-tete p")?.textContent.trim() || p.desc;
      out.push({ url: p.f + ".html", page: p.titre, ico: p.ico, titre: p.titre, mots: (d.body.dataset.mots || "") + " " + p.desc, texte: chapo, poids: 1.3 });
      d.querySelectorAll("section[id]").forEach((s) => {
        const h = s.querySelector("h2")?.textContent.trim() || "";
        out.push({ url: `${p.f}.html#${s.id}`, page: p.titre, ico: p.ico, titre: h, mots: s.dataset.mots || "", texte: s.textContent.replace(/\s+/g, " ").replace(h, "").trim() });
        s.querySelectorAll("details").forEach((dt) => {
          const q = dt.querySelector("summary")?.textContent.trim(); if (!q) return;
          out.push({ url: `${p.f}.html#${s.id}`, page: p.titre, ico: p.ico, titre: q, mots: dt.dataset.mots || "", texte: dt.textContent.replace(q, "").replace(/\s+/g, " ").trim(), poids: 1.1 });
        });
      });
    })), lire("index.html").then((d) => {
      d?.querySelectorAll("#questions details").forEach((dt) => {
        const q = dt.querySelector("summary")?.textContent.trim();
        const lien = dt.querySelector("a[href]")?.getAttribute("href") || "./";
        out.push({ url: lien, page: "Question courante", ico: "aide", titre: q, mots: dt.dataset.mots || "", texte: dt.textContent.replace(q, "").replace(/\s+/g, " ").trim(), poids: 1.2 });
      });
    })]);
    for (const e of out) { e._t = sansAccent(e.titre); e._m = sansAccent(e.mots); e._x = sansAccent(e.texte); }
    return out;
  })();
  return index;
}
function noter(e, ms) {
  let s = 0, toutes = true;
  for (const m of ms) {
    let n = 0;
    const re = new RegExp("\\b" + m);
    if (re.test(e._t)) n += 10; else if (e._t.includes(m)) n += 6;
    if (re.test(e._m)) n += 6;
    if (re.test(e._x)) n += 2 + Math.min(3, (e._x.split(m).length - 2) * 0.5);
    if (!n) toutes = false;
    s += n;
  }
  return { s: s * (e.poids || 1), toutes };
}
function extrait(e, ms) {
  const x = e.texte, nx = sansAccent(x);
  let k = -1; for (const m of ms) { k = nx.indexOf(m); if (k >= 0) break; }
  let debut = Math.max(0, k - 60), fin = Math.min(x.length, (k < 0 ? 0 : k) + 110);
  let bout = (debut > 0 ? "…" : "") + x.slice(debut, fin) + (fin < x.length ? "…" : "");
  return surligner(bout, ms);
}
function surligner(t, ms) {
  let h = esc(t);
  const nh = sansAccent(h);
  const zones = [];
  for (const m of ms) { let k = 0; while ((k = nh.indexOf(m, k)) >= 0) { zones.push([k, k + m.length]); k += m.length; } }
  zones.sort((a, b) => b[0] - a[0]);
  let last = Infinity;
  for (const [a, b] of zones) { if (b > last) continue; h = h.slice(0, a) + "<mark>" + h.slice(a, b) + "</mark>" + h.slice(b); last = a; }
  return h;
}
async function chercher(q) {
  const ms = mots(q); if (!ms.length) return [];
  const idx = await chargerIndex();
  let r = idx.map((e) => ({ e, ...noter(e, ms) })).filter((x) => x.s > 0);
  const strict = r.filter((x) => x.toutes);
  if (strict.length) r = strict;
  r.sort((a, b) => b.s - a.s);
  const vus = new Set();
  return r.filter(({ e }) => (vus.has(e.url + e.titre) ? false : vus.add(e.url + e.titre))).slice(0, 8).map(({ e }) => ({ ...e, html: extrait(e, ms), titreH: surligner(e.titre, ms) }));
}
function brancher(boite) {
  const input = boite.querySelector("input"), liste = boite.querySelector(".rech-res");
  let sel = -1, n = 0;
  const peindre = (res, q) => {
    sel = -1;
    liste.innerHTML = !q.trim() ? "" : res.length ? res.map((r, k) => `<li><a href="${r.url}" id="rr${k}" role="option"><span class="ou"><img src="${ICO(r.ico)}" alt="">${esc(r.page)}</span><b>${r.titreH}</b><span class="ext">${r.html}</span></a></li>`).join("")
      : `<li class="rien">Rien trouvé pour « ${esc(q)} ». Essaie un autre mot, ou regarde les questions courantes.</li>`;
  };
  input.addEventListener("focus", chargerIndex, { once: true });
  input.addEventListener("input", async () => { const q = input.value, k = ++n; const res = await chercher(q); if (k === n) peindre(res, q); });
  input.addEventListener("keydown", (e) => {
    const as = [...liste.querySelectorAll("a")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!as.length) return;
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + as.length) % as.length;
      as.forEach((a, k) => a.setAttribute("aria-selected", String(k === sel))); as[sel].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { const a = as[Math.max(0, sel)]; if (a) { e.preventDefault(); location.href = a.href; } }
  });
  liste.addEventListener("click", (e) => { if (e.target.closest("a")) document.querySelector(".rech-modale")?.classList.remove("on"); });
  return { input, chercherTexte: (t) => { input.value = t; input.dispatchEvent(new Event("input")); input.focus(); } };
}
// Recherche de la page d'accueil, dans la page.
const boiteAccueil = document.querySelector(".aide-hero .rech-boite");
if (boiteAccueil) {
  const b = brancher(boiteAccueil);
  document.querySelectorAll(".suggest button").forEach((s) => s.onclick = () => b.chercherTexte(s.textContent));
}
// Recherche dans une fenêtre, depuis la barre du haut (et les touches / ou Ctrl+K).
const modale = document.createElement("div"); modale.className = "rech-modale";
modale.innerHTML = `<div class="rech-boite" role="search"><label class="rech-champ">${picto("search")}<input type="search" placeholder="Chercher dans l'aide…" aria-label="Chercher dans l'aide" autocomplete="off"><kbd>Échap</kbd></label><ul class="rech-res" role="listbox"></ul></div>`;
document.body.append(modale);
const bm = brancher(modale);
const ouvrirRech = () => { if (boiteAccueil) { boiteAccueil.querySelector("input").focus(); boiteAccueil.scrollIntoView({ block: "center", behavior: calme ? "auto" : "smooth" }); return; } modale.classList.add("on"); bm.input.focus(); bm.input.select(); };
modale.addEventListener("click", (e) => { if (e.target === modale) modale.classList.remove("on"); });
document.querySelectorAll(".recherche-btn").forEach((b) => b.onclick = ouvrirRech);
addEventListener("keydown", (e) => {
  const tape = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if ((e.key === "/" && !tape) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); ouvrirRech(); }
  if (e.key === "Escape") modale.classList.remove("on");
});
// Arrivée sur une section depuis la recherche : elle s'éclaire un instant.
if (location.hash) {
  const cible = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (cible && !calme) cible.animate([{ background: "#ece9ff" }, { background: "transparent" }], { duration: 1600, easing: "ease-out" });
}
