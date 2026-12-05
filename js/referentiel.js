// Moi > Compétences (v0.124) : le référentiel rangé par niveau, puis discipline, domaine et sous-domaine.
// - Chaque domaine est une carte repliable (fermée par défaut : la page reste courte). Une recherche ouvre ce qui correspond.
// - PC large : un sommaire collant à droite (comme le plan d'un document), qui suit la lecture et saute au clic.
// - Téléphone et écrans étroits : un curseur le long du bord droit. On le fait glisser, les étiquettes (niveaux,
//   disciplines) apparaissent et grossissent au passage, une bulle donne l'endroit exact.
// Les textes officiels sont affichés tels quels (aucune réécriture) ; seul l'ordre d'affichage change.
import { picto } from "./pictos.js";
import { moinsAnim } from "./anim.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s ?? "").toLowerCase();

// Domaines ouverts (gardés pendant la session, pour ne pas tout refermer à chaque frappe).
const ouverts = new Set();
let toutOuvert = false;

// Niveau → discipline → domaine → sous-domaine. Les niveaux suivent l'ordre de l'école, le reste l'ordre des programmes.
export function grouper(items, ordreNiveaux) {
  const rang = (n) => { const i = ordreNiveaux.indexOf(n); return i < 0 ? 99 : i; };
  const niveaux = new Map();
  for (const c of items) {
    const niv = c.niveau || "Autre";
    if (!niveaux.has(niv)) niveaux.set(niv, { niv, n: 0, discs: new Map() });
    const N = niveaux.get(niv); N.n++;
    const disc = c.discipline || "Autre";
    if (!N.discs.has(disc)) N.discs.set(disc, { disc, n: 0, doms: new Map() });
    const D = N.discs.get(disc); D.n++;
    const dom = c.domaine || disc;
    if (!D.doms.has(dom)) D.doms.set(dom, { dom, k: `${niv}|${disc}|${dom}`, n: 0, sous: new Map() });
    const M = D.doms.get(dom); M.n++;
    const sd = c.sousDomaine && c.sousDomaine !== dom ? c.sousDomaine : "";
    if (!M.sous.has(sd)) M.sous.set(sd, []);
    M.sous.get(sd).push(c);
  }
  return [...niveaux.values()].sort((a, b) => rang(a.niv) - rang(b.niv)).map((N) => ({
    ...N, discs: [...N.discs.values()].map((D) => ({ ...D, doms: [...D.doms.values()].map((M) => ({ ...M, sous: [...M.sous.entries()] })) })),
  }));
}

// Met en évidence la recherche dans un texte officiel (le texte lui-même n'est pas modifié).
function surligner(t, q) {
  if (!q) return esc(t);
  const l = norm(t); let i = 0, out = "", j;
  while ((j = l.indexOf(q, i)) >= 0) { out += esc(t.slice(i, j)) + `<mark class="rf-hl">${esc(t.slice(j, j + q.length))}</mark>`; i = j + q.length; }
  return out + esc(t.slice(i));
}

const lesDomaines = (G) => G.flatMap((N) => N.discs.flatMap((D) => D.doms));

// opts : { liste, sommaire, items, ordreNiveaux, q, extra(c) → html après le texte, vide → html }
export function afficherReferentiel(opts) {
  const { liste, sommaire, items, ordreNiveaux, extra = () => "" } = opts;
  const q = norm(opts.q).trim();
  const G = grouper(items, ordreNiveaux);
  if (!G.length) { liste.innerHTML = opts.vide ?? ""; sommaire.innerHTML = ""; majCurseur(liste); return; }
  const ouvert = (k) => !!q || toutOuvert || ouverts.has(k);
  let iN = 0, iD = 0, iM = 0;
  const S = []; // sommaire
  liste.innerHTML = G.map((N) => {
    const idN = `rf-n${iN++}`;
    S.push(`<button type="button" class="rf-som-niv" data-go="${idN}">${esc(N.niv)}<small>${N.n}</small></button>`);
    return `<section class="rf-niv"><h2 class="rf-niv-t" id="${idN}" data-lbl="${esc(N.niv)}">${esc(N.niv)} <small>${N.n} objectif${N.n > 1 ? "s" : ""}</small></h2>${N.discs.map((D) => {
      const idD = `rf-d${iD++}`;
      S.push(`<button type="button" class="rf-som-disc" data-go="${idD}">${esc(D.disc)}</button>`);
      return `<div class="rf-disc"><h3 class="rf-disc-t" id="${idD}" data-lbl="${esc(D.disc)}" data-niv="${esc(N.niv)}">${esc(D.disc)}</h3>${D.doms.map((M) => {
        const id = `rf-${iM++}`, o = ouvert(M.k);
        S.push(`<button type="button" class="rf-som-dom" data-go="${id}"><span>${esc(M.dom)}</span><small>${M.n}</small></button>`);
        const apercu = M.sous.map(([sd]) => sd).filter(Boolean).join(" · ");
        return `<div class="rf-dom${o ? " ouvert" : ""}" id="${id}" data-k="${esc(M.k)}" data-lbl="${esc(`${N.niv} · ${M.dom}`)}">
          <button type="button" class="rf-dom-t" aria-expanded="${o}">${picto("chevron-right")}<span class="rf-dom-nom">${esc(M.dom)}${apercu ? `<span class="rf-apercu">${esc(apercu)}</span>` : ""}</span><small>${M.n}</small></button>
          <div class="rf-dom-c"><div class="rf-dom-in"><div class="rf-dom-pad">${M.sous.map(([sd, L]) => `${sd ? `<h4 class="rf-sd">${surligner(sd, q)}</h4>` : ""}<ul class="rf-obj">${L.map((c) => `<li>${surligner(c.texte, q)}${extra(c)}</li>`).join("")}</ul>`).join("")}</div></div></div></div>`;
      }).join("")}</div>`;
    }).join("")}</section>`;
  }).join("");
  sommaire.innerHTML = `<div class="rf-som-in">${S.join("")}</div>`;
  brancher(liste, sommaire);
  majCurseur(liste);
}

// Bouton « Tout ouvrir / Tout replier ».
export const basculerTout = () => { toutOuvert = !toutOuvert; if (!toutOuvert) ouverts.clear(); return toutOuvert; };
export const toutEstOuvert = () => toutOuvert;

const decalage = () => {
  const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top")) || 60;
  const t = document.querySelector(".rf-niv-t");
  return top + (t ? t.offsetHeight : 0) + 8;
};
const yDoc = (el) => el.getBoundingClientRect().top + scrollY;

function aller(el) {
  if (!el) return;
  const dom = el.classList.contains("rf-dom") ? el : null;
  if (dom && !dom.classList.contains("ouvert")) ouvrir(dom, true);
  const y = el.classList.contains("rf-niv-t") ? yDoc(el.parentElement) - decalage() + el.offsetHeight : yDoc(el) - decalage();
  scrollTo({ top: Math.max(0, y), behavior: moinsAnim() ? "auto" : "smooth" });
}

// Ouverture au clic : le panneau se déplie, puis titres et lignes apparaissent en fondu, dans l'ordre.
// (Pas d'animation quand la liste est redessinée par une recherche ou un filtre.)
function ouvrir(dom, v) {
  if (v && !moinsAnim()) {
    [...dom.querySelectorAll(".rf-sd,.rf-obj li")].forEach((el, i) => el.style.setProperty("--i", Math.min(i, 14)));
    dom.classList.add("anime");
    clearTimeout(dom._a); dom._a = setTimeout(() => dom.classList.remove("anime"), 1200);
  } else dom.classList.remove("anime");
  dom.classList.toggle("ouvert", v);
  dom.querySelector(".rf-dom-t").setAttribute("aria-expanded", v);
  if (v) ouverts.add(dom.dataset.k); else ouverts.delete(dom.dataset.k);
}

function brancher(liste, sommaire) {
  liste.onclick = (e) => {
    const b = e.target.closest(".rf-dom-t");
    if (!b) return;
    const dom = b.parentElement;
    ouvrir(dom, !dom.classList.contains("ouvert"));
    majCurseur(liste);
  };
  sommaire.onclick = (e) => { const b = e.target.closest("[data-go]"); if (b) aller(document.getElementById(b.dataset.go)); };
  if (liste._spy) return;
  // Le sommaire suit la lecture. L'écouteur se retire tout seul quand la page change.
  let rq = 0;
  const spy = () => {
    if (!liste.isConnected) { removeEventListener("scroll", liste._spy); removeEventListener("resize", liste._spy); return; }
    if (rq) return;
    rq = requestAnimationFrame(() => { rq = 0; suivre(liste, sommaire); placerPoignee(liste, true); });
  };
  liste._spy = spy;
  addEventListener("scroll", spy, { passive: true });
  addEventListener("resize", spy, { passive: true });
  suivre(liste, sommaire);
}

// Repère courant : le dernier domaine (ou titre) passé sous la barre du haut.
function courant(liste) {
  const lim = decalage() + 4;
  let cur = null;
  for (const el of liste.querySelectorAll(".rf-niv-t,.rf-disc-t,.rf-dom")) { if (el.getBoundingClientRect().top <= lim) cur = el; else break; }
  return cur ?? liste.querySelector(".rf-niv-t");
}

function suivre(liste, sommaire) {
  if (!sommaire.offsetParent) return; // sommaire masqué (écran étroit)
  const cur = courant(liste);
  if (!cur) return;
  const dom = cur.classList.contains("rf-dom") ? cur : null;
  const ids = new Set([cur.id]);
  if (dom) { ids.add(dom.closest(".rf-disc").querySelector(".rf-disc-t").id); }
  const niv = cur.closest(".rf-niv")?.querySelector(".rf-niv-t"); if (niv) ids.add(niv.id);
  let actif = null;
  for (const b of sommaire.querySelectorAll("[data-go]")) {
    const on = ids.has(b.dataset.go);
    b.classList.toggle("on", on);
    if (on && b.dataset.go === cur.id) actif = b;
  }
  const box = sommaire.querySelector(".rf-som-in");
  if (actif && box) {
    const r = actif.getBoundingClientRect(), R = box.getBoundingClientRect();
    if (r.top < R.top + 30 || r.bottom > R.bottom - 30) box.scrollTop += r.top - R.top - R.height / 3;
  }
}

// ---------- curseur (téléphone, écrans étroits) ----------
function curseur(liste) {
  let c = liste.parentElement.querySelector(".rf-scrub");
  if (c) return c;
  c = document.createElement("div");
  c.className = "rf-scrub";
  c.innerHTML = `<div class="rf-scrub-marques"></div><div class="rf-scrub-poignee" role="slider" aria-label="Faire défiler le référentiel" tabindex="-1">${picto("chevrons-up-down")}</div><div class="rf-scrub-bulle"></div>`;
  liste.parentElement.appendChild(c);
  brancherCurseur(c, liste);
  return c;
}

const maxS = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
const hautPiste = (c) => c.clientHeight - 44; // 44 = hauteur de la poignée

function majCurseur(liste) {
  const c = curseur(liste);
  c.hidden = maxS() < innerHeight * 0.8 || !liste.querySelector(".rf-niv");
  placerPoignee(liste);
}

// Comme dans une galerie photo : la poignée apparaît quand on fait défiler la liste, puis s'efface.
function montrer(c) {
  clearTimeout(c._t);
  c.classList.add("vu");
  c._t = setTimeout(() => { if (!c.classList.contains("glisse")) c.classList.remove("vu"); }, 1800);
}

function placerPoignee(liste, defile = false) {
  const c = liste.parentElement?.querySelector(".rf-scrub");
  if (!c || c.hidden || c.classList.contains("glisse")) return;
  if (defile) { if (liste.getBoundingClientRect().top < innerHeight / 2) montrer(c); else c.classList.remove("vu"); }
  const m = maxS();
  c.querySelector(".rf-scrub-poignee").style.transform = `translateY(${m ? (scrollY / m) * hautPiste(c) : 0}px)`;
}

// Étiquettes le long de la piste : les niveaux d'abord, puis les disciplines, puis les domaines, sans chevauchement.
function poserMarques(c, liste) {
  const H = hautPiste(c), m = maxS() || 1, off = decalage();
  // Un titre de niveau collant donne sa position collée : on prend celle de sa section.
  const pos = (el) => Math.min(H, Math.max(0, ((yDoc(el.classList.contains("rf-niv-t") ? el.parentElement : el) - off) / m) * H));
  const prises = [], out = [];
  const essayer = (el, cls, lbl) => {
    const y = pos(el);
    if (prises.some((p) => Math.abs(p - y) < 32)) return;
    prises.push(y); out.push({ y, cls, lbl });
  };
  // Comme les années d'une galerie photo : un seul étage d'étiquettes, la bulle donne le détail.
  const niv = liste.querySelectorAll(".rf-niv-t"), disc = liste.querySelectorAll(".rf-disc-t");
  if (niv.length > 1) niv.forEach((el) => essayer(el, "niv", el.dataset.lbl));
  else if (disc.length > 1) { niv.forEach((el) => essayer(el, "niv", el.dataset.lbl)); disc.forEach((el) => essayer(el, "disc", el.dataset.lbl)); }
  else liste.querySelectorAll(".rf-dom").forEach((el) => essayer(el, "dom", el.querySelector(".rf-dom-nom").firstChild.textContent));
  c.querySelector(".rf-scrub-marques").innerHTML = out.sort((a, b) => a.y - b.y)
    .map((o) => `<span class="rf-marque ${o.cls}" style="top:${o.y + 22}px">${esc(o.lbl)}</span>`).join("");
}

function brancherCurseur(c, liste) {
  const poignee = c.querySelector(".rf-scrub-poignee"), bulle = c.querySelector(".rf-scrub-bulle");
  let glisse = false, dy = 22;
  const vers = (clientY) => {
    const R = c.getBoundingClientRect(), H = hautPiste(c);
    const y = Math.min(H, Math.max(0, clientY - R.top - dy));
    poignee.style.transform = `translateY(${y}px)`;
    scrollTo({ top: (y / H) * maxS(), behavior: "auto" });
    // Les étiquettes proches du doigt grossissent ; la plus proche passe en couleur.
    let best = null, bd = 1e9;
    for (const mk of c.querySelectorAll(".rf-marque")) {
      const d = Math.abs(parseFloat(mk.style.top) - (y + 22));
      mk.style.setProperty("--s", (1 + 0.5 * Math.max(0, 1 - d / 70)).toFixed(3));
      mk.classList.remove("proche");
      if (d < bd) { bd = d; best = mk; }
    }
    if (best && bd < 40) best.classList.add("proche");
    const cur = courant(liste);
    const lbl = cur?.classList.contains("rf-dom") ? cur.dataset.lbl
      : cur?.classList.contains("rf-disc-t") ? `${cur.dataset.niv} · ${cur.dataset.lbl}` : cur?.dataset.lbl;
    bulle.textContent = lbl ?? "";
    bulle.style.transform = `translateY(${y + 6}px)`;
  };
  poignee.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    glisse = true;
    dy = e.clientY - poignee.getBoundingClientRect().top;
    poserMarques(c, liste);
    c.classList.add("glisse");
    poignee.setPointerCapture(e.pointerId);
    vers(e.clientY);
  });
  poignee.addEventListener("pointermove", (e) => { if (glisse) vers(e.clientY); });
  const fin = () => { if (!glisse) return; glisse = false; c.classList.remove("glisse"); placerPoignee(liste); montrer(c); };
  poignee.addEventListener("pointerup", fin);
  poignee.addEventListener("pointercancel", fin);
}
