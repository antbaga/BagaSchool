// Infobulles d'aide : un petit « ? » discret à côté d'un titre ou d'un réglage, qui ouvre une bulle d'explication.
// Remplace les longs textes gris (.hint) qui chargeaient les pages. Les avertissements utiles avant d'agir restent visibles.
// - Toucher / cliquer le « ? » : ouvre ou ferme la bulle (téléphone, tablette, TBI).
// - Souris : la bulle s'ouvre après un court survol, et reste ouverte tant que la souris est sur le « ? » ou sur la bulle.
// - Clavier : Tab jusqu'au « ? » puis Entrée ; Échap ferme.
// Usage : `${aide("Texte de la bulle, HTML permis")}` juste après un libellé. Le texte reste dans le DOM (template),
// donc la recherche de la page et les lecteurs d'écran y ont accès (aria-describedby pendant l'ouverture).
import { picto } from "./pictos.js";

export const aide = (html, titre = "Plus d'infos") =>
  `&nbsp;&#8288;<span class="aide"><button type="button" class="aide-q" aria-label="${titre}" aria-expanded="false">${picto("circle-help")}</button><template>${html}</template></span>`;

let bulle = null, bouton = null, epingle = false, tOuvre = 0, tFerme = 0;

function creerBulle() {
  bulle = document.createElement("div");
  bulle.id = "aideBulle"; bulle.className = "aide-bulle"; bulle.setAttribute("role", "tooltip"); bulle.hidden = true;
  bulle.addEventListener("pointerenter", () => clearTimeout(tFerme));
  bulle.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !epingle) fermerBientot(); });
  document.body.appendChild(bulle);
}

function placer() {
  if (!bouton || !bulle || bulle.hidden) return;
  if (!bouton.isConnected) return fermer();
  const r = bouton.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, m = 8;
  bulle.style.maxWidth = `${Math.min(360, vw - 2 * m)}px`;
  bulle.style.left = "0px"; bulle.style.top = "0px";
  const b = bulle.getBoundingClientRect();
  let x = r.left + r.width / 2 - b.width / 2;
  x = Math.max(m, Math.min(x, vw - b.width - m));
  let y = r.bottom + 8, dessous = true;
  if (y + b.height > vh - m && r.top - 8 - b.height > m) { y = r.top - 8 - b.height; dessous = false; }
  bulle.style.left = `${Math.round(x)}px`; bulle.style.top = `${Math.round(y)}px`;
  bulle.classList.toggle("dessus", !dessous);
  bulle.style.setProperty("--fl", `${Math.round(Math.max(14, Math.min(b.width - 14, r.left + r.width / 2 - x)))}px`);
}

function ouvrir(btn, pin) {
  clearTimeout(tOuvre); clearTimeout(tFerme);
  if (!bulle) creerBulle();
  if (bouton && bouton !== btn) bouton.setAttribute("aria-expanded", "false"), bouton.removeAttribute("aria-describedby");
  bouton = btn; epingle = pin;
  // la bulle vit dans le plein écran s'il est actif (sinon elle serait invisible)
  const hote = document.fullscreenElement || document.body;
  if (bulle.parentNode !== hote) hote.appendChild(bulle);
  bulle.innerHTML = btn.nextElementSibling?.innerHTML ?? "";
  bulle.hidden = false;
  btn.setAttribute("aria-expanded", "true"); btn.setAttribute("aria-describedby", "aideBulle");
  placer();
}

function fermer() {
  clearTimeout(tOuvre); clearTimeout(tFerme);
  if (bulle) bulle.hidden = true;
  if (bouton) { bouton.setAttribute("aria-expanded", "false"); bouton.removeAttribute("aria-describedby"); }
  bouton = null; epingle = false;
}
const fermerBientot = () => { clearTimeout(tFerme); tFerme = setTimeout(fermer, 250); };

// Le « ? » ne doit jamais partir seul à la ligne : on le colle au dernier mot du texte qui le précède.
function collerAuMot(a) {
  a.dataset.colle = "1";
  const t = a.previousSibling, par = a.parentElement;
  if (!t || t.nodeType !== 3 || !par) return;
  const d = getComputedStyle(par).display;
  if (d.includes("flex") || d.includes("grid")) return;
  const m = t.data.match(/(\S+)[\s\u00a0\u2060]*$/);
  if (!m) return;
  t.data = t.data.slice(0, m.index);
  const w = document.createElement("span");
  w.className = "aide-mot";
  w.textContent = m[1] + "\u00a0";
  a.before(w); w.appendChild(a);
}
const collerTout = (racine) => racine.querySelectorAll?.(".aide:not([data-colle])").forEach(collerAuMot);

export function installerAides() {
  collerTout(document.body);
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) collerTout(n.parentElement ?? n); })
    .observe(document.body, { childList: true, subtree: true });
  document.addEventListener("click", (e) => {
    const btn = e.target.closest?.(".aide-q, .pct-q"); // .pct-q : bulle au clic seulement (au survol, un simple title)
    if (btn) {
      e.preventDefault(); e.stopPropagation(); // ne coche pas la case du <label> qui le contient, ne déclenche pas l'action de la carte
      if (bouton === btn && epingle) fermer(); else ouvrir(btn, true);
      return;
    }
    if (bouton && !bulle?.contains(e.target)) fermer();
  }, true);
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const btn = e.target.closest?.(".aide-q");
    if (!btn) return;
    clearTimeout(tFerme);
    if (bouton === btn) return;
    if (epingle && bouton) return; // une bulle ouverte au clic reste jusqu'à un autre clic
    clearTimeout(tOuvre); tOuvre = setTimeout(() => ouvrir(btn, false), bouton ? 0 : 350);
  });
  document.addEventListener("pointerout", (e) => {
    if (e.pointerType !== "mouse" || !e.target.closest?.(".aide-q")) return;
    clearTimeout(tOuvre);
    if (bouton && !epingle) fermerBientot();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bouton && !bulle.hidden) { const b = bouton; fermer(); b.focus(); e.stopPropagation(); }
  }, true);
  document.addEventListener("focusout", (e) => {
    if (bouton && e.target === bouton && !epingle && !bulle?.contains(e.relatedTarget)) fermer();
  });
  addEventListener("resize", placer);
  addEventListener("scroll", () => { if (bouton) placer(); }, true);
  addEventListener("hashchange", fermer);
  document.addEventListener("fullscreenchange", fermer);
}

// Le paragraphe d'introduction d'une page (p.intro) passe dans un « ? » à côté du titre de la page, en haut.
// p.intro.garder reste affiché (consigne utile avant d'agir, par exemple « prénoms seulement »).
// Sur la page d'un outil, les consignes de geste (p.aide-outil, sans bouton dedans) passent dans un « ? » à côté du nom
// de l'outil : l'outil projeté reste dégagé. Mon tableau n'est pas concerné (ses zones n'ont pas de .board-head).
export function introsEnAide(app, titre) {
  if (!app || !titre) return;
  const zone = document.createElement("span");
  zone.className = "titre-aide no-print"; titre.after(zone);
  let derniere = "", derniereOutil = "";
  const visible = (x) => !x.closest(".modal, [hidden]");
  const maj = () => {
    const p = [...app.querySelectorAll("p.intro:not(.garder)")].find(visible);
    if (p && !p.classList.contains("intro-aide")) p.classList.add("intro-aide");
    const html = p ? p.innerHTML.trim() : "";
    if (html !== derniere) {
      derniere = html;
      zone.innerHTML = html ? aide(html, "À quoi sert cette page").replace(/^&nbsp;&#8288;/, "") : "";
    }
    const tete = app.querySelector("#board > .board-head");
    if (!tete) { derniereOutil = ""; return; }
    const hints = [...app.querySelectorAll("#board > #tool p.aide-outil:not(.garder)")].filter((x) => visible(x) && !x.querySelector("button, a, input, select"));
    hints.forEach((x) => x.classList.add("intro-aide"));
    const h = hints.map((x) => `<p>${x.innerHTML.trim()}</p>`).filter((t) => t !== "<p></p>").join("");
    let z = tete.querySelector(".outil-aide");
    if (h === derniereOutil && (z || !h)) return;
    derniereOutil = h;
    if (!z) { z = document.createElement("span"); z.className = "outil-aide no-print"; tete.querySelector("h2")?.after(z); }
    z.innerHTML = h ? aide(h, "Comment utiliser l'outil").replace(/^&nbsp;&#8288;/, "") : "";
  };
  new MutationObserver(maj).observe(app, { childList: true, subtree: true });
  maj();
}
