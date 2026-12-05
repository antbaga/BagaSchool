// Maths « Nombre cible » (CE1 à CM2) : atteindre un nombre avec des plaques tirées au hasard et les quatre opérations.
// Calcul mental et réfléchi, en recherche libre (ardoise), puis la classe construit sa solution au tableau :
// on touche une plaque, une opération, une autre plaque, et le résultat devient une nouvelle plaque.
// L'outil vérifie chaque calcul et sait montrer une solution (la plus courte), ou le plus près si la cible est impossible.
import { NIVEAUX_JEUX, niveauJeux, choisirNiveau } from "./niveau.js";
import { picto } from "./pictos.js";
import { aide } from "./aide.js";
import { FX, fete } from "./anim.js";

const CLE = "bagaschool-nombre-cible";
const NIVS = ["CE1", "CE2", "CM1", "CM2"];
const hasard = (n) => Math.floor(Math.random() * n);
const entre = (a, b) => a + hasard(b - a + 1);
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SIGNE = { "+": "+", "-": "−", "*": "×", "/": "÷" };
// Par niveau : nombre de plaques, grandes plaques possibles (et combien), opérations, fourchette de la cible.
const NIV = {
  CE1: { n: 4, grandes: [], nbG: 0, ops: ["+", "-"], cible: [11, 40] },
  CE2: { n: 5, grandes: [10, 20, 25], nbG: 1, ops: ["+", "-", "*"], cible: [30, 120] },
  CM1: { n: 6, grandes: [25, 50, 75, 100], nbG: 1, ops: ["+", "-", "*", "/"], cible: [100, 500] },
  CM2: { n: 6, grandes: [25, 50, 75, 100], nbG: 2, ops: ["+", "-", "*", "/"], cible: [101, 999] },
};
const calc = (a, op, b) => {
  if (op === "+") return a + b;
  if (op === "-") return a > b ? a - b : null;
  if (op === "*") return a * b;
  if (op === "/") return b > 1 && a % b === 0 ? a / b : null;
  return null;
};

// Recherche d'une solution : profondeur croissante (la première trouvée est la plus courte), sinon la plus proche.
export function resoudre(plaques, cible, ops, maxMs = 1500) {
  const t0 = performance.now();
  let proche = { v: null, e: Infinity, etapes: [] };
  const vus = new Set();
  const cherche = (nums, etapes, prof) => {
    for (const v of nums) { const e = Math.abs(v - cible); if (e < proche.e || (e === proche.e && etapes.length < proche.etapes.length)) proche = { v, e, etapes: [...etapes] }; }
    if (proche.e === 0 && proche.etapes.length <= etapes.length) return true;
    if (prof === 0 || nums.length < 2 || performance.now() - t0 > maxMs) return false;
    const cle = [...nums].sort((a, b) => a - b).join(",") + "/" + prof;
    if (vus.has(cle)) return false;
    vus.add(cle);
    for (let i = 0; i < nums.length; i++) for (let j = 0; j < nums.length; j++) {
      if (i === j) continue;
      const a = nums[i], b = nums[j];
      for (const op of ops) {
        if ((op === "+" || op === "*") && i > j) continue; // commutatif : une seule fois
        if (op === "*" && (a === 1 || b === 1)) continue;
        const r = calc(a, op, b);
        if (r == null) continue;
        const reste = nums.filter((_, k) => k !== i && k !== j);
        reste.push(r);
        etapes.push([a, op, b, r]);
        if (cherche(reste, etapes, prof - 1)) return true;
        etapes.pop();
      }
    }
    return false;
  };
  for (let d = 1; d < plaques.length; d++) { vus.clear(); if (cherche(plaques, [], d)) break; }
  return proche;
}

function tirage(niv) {
  const c = NIV[niv];
  for (let essai = 0; essai < 40; essai++) {
    const grandes = melange(c.grandes).slice(0, c.nbG);
    const petites = Array.from({ length: c.n - grandes.length }, () => entre(1, 10));
    const plaques = melange([...petites, ...grandes]);
    const cible = entre(c.cible[0], c.cible[1]);
    if (plaques.includes(cible)) continue;
    const s = resoudre(plaques, cible, c.ops, 400);
    // Une cible atteignable, qui demande au moins deux calculs.
    if (s.e === 0 && s.etapes.length >= 2) return { plaques, cible };
  }
  return { plaques: [2, 5, 7, 10].slice(0, c.n), cible: 24 };
}

function nombreCible(el) {
  let niv = NIVS.includes(niveauJeux()) ? niveauJeux() : (niveauJeux() === "CP" ? "CE1" : "CM2");
  let T = null; // { plaques, cible }
  let tuiles = [], etapes = [], sel = null, op = null, sol = null, msg = "", gagne = false;
  let reste = 0, total = 0, tic = null;
  const sv = (() => { try { return JSON.parse(localStorage.getItem(CLE) || "null"); } catch { return null; } })();
  let duree = sv?.duree ?? 120;

  const nouveau = () => {
    T = tirage(niv);
    tuiles = T.plaques.map((v, i) => ({ v, id: "p" + i, pris: false, base: true }));
    etapes = []; sel = null; op = null; sol = null; msg = ""; gagne = false; arreter(); total = 0;
  };
  const arreter = () => { clearInterval(tic); tic = null; };
  const minut = () => (total ? `<div class="nc-minut${!reste ? " zero" : ""}" style="--p:${reste / total}"><span class="pdj-barre"><i></i></span><b>${!reste ? "Temps écoulé" : reste >= 60 ? `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, "0")}` : `${reste} s`}</b></div>` : "");
  const majMinut = () => { const z = el.querySelector(".nc-minut-z"); if (z) z.innerHTML = minut(); };

  const plusPres = () => {
    const vals = tuiles.filter((t) => !t.pris).map((t) => t.v);
    let best = null;
    for (const v of vals) if (best == null || Math.abs(v - T.cible) < Math.abs(best - T.cible)) best = v;
    return best;
  };
  const render = () => {
    const c = NIV[niv];
    const pp = plusPres();
    el.innerHTML = `<div class="nc">
      <div class="tool-top wrap">
        <div class="seg niv-seg" role="group" aria-label="Niveau">${NIVS.map((n) => `<button type="button" data-niv="${n}" class="${n === niv ? "on" : ""}">${n}</button>`).join("")}</div>
        <span class="colle">${[[60, "1 min"], [120, "2 min"], [180, "3 min"]].map(([s, l]) => `<button type="button" class="pill${duree === s ? " on" : ""}" data-duree="${s}">${picto("timer")} ${l}</button>`).join("")}</span>
        <button type="button" class="pill" data-a="nouveau">${picto("dices")} Nouveau tirage</button>
        ${aide(`Avec les plaques, atteindre le nombre cible. Chaque plaque sert une fois au plus. Opérations : ${c.ops.map((o) => SIGNE[o]).join(" ")}${c.ops.includes("/") ? " (divisions exactes)" : ""}, résultats entiers et positifs. Les élèves cherchent sur l'ardoise, puis la classe construit sa solution au tableau.`, "La règle")}
      </div>
      <div class="nc-scene">
        <div class="nc-cible"><small>Cible</small><b>${T.cible}</b></div>
        <div class="nc-minut-z">${minut()}</div>
        <div class="nc-tuiles">${tuiles.map((t) => `<button type="button" class="nc-t${t.base ? "" : " nouv"}${t.pris ? " pris" : ""}${sel === t.id ? " sel" : ""}${!t.pris && t.v === T.cible ? " but" : ""}" data-t="${t.id}" ${t.pris ? "disabled" : ""}>${t.v}</button>`).join("")}</div>
        <div class="nc-ops">${c.ops.map((o) => `<button type="button" class="nc-op${op === o ? " on" : ""}" data-op="${o}" aria-label="${{ "+": "plus", "-": "moins", "*": "fois", "/": "divisé par" }[o]}">${SIGNE[o]}</button>`).join("")}</div>
        <div class="nc-etapes">${etapes.map(([a, o, b, r]) => `<span>${a} ${SIGNE[o]} ${b} = <b>${r}</b></span>`).join("")}${sel && !gagne ? `<span class="enc">${tuiles.find((t) => t.id === sel).v} ${op ? SIGNE[op] : ""} …</span>` : ""}</div>
        <p class="nc-msg${gagne ? " gagne" : ""}" aria-live="polite">${gagne ? `${picto("trophy")} Bravo, la cible est atteinte en ${etapes.length} calcul${etapes.length > 1 ? "s" : ""} !` : msg ? esc(msg) : etapes.length && pp != null ? `Le plus près : <b>${pp}</b> (écart ${Math.abs(pp - T.cible)})` : "&nbsp;"}</p>
        ${sol ? `<div class="nc-sol">${sol.e === 0 ? `<b>${picto("lightbulb")} Une solution :</b>` : `<b>${picto("lightbulb")} Cible impossible. Au plus près : ${sol.v} (écart ${sol.e})</b>`}${sol.etapes.map(([a, o, b, r]) => `<span>${a} ${SIGNE[o]} ${b} = ${r}</span>`).join("")}</div>` : ""}
      </div>
      <div class="nc-actions"><span class="colle"><button type="button" class="pill" data-a="annuler" ${etapes.length ? "" : "disabled"}>${picto("undo-2")} Annuler</button><button type="button" class="pill" data-a="effacer" ${etapes.length ? "" : "disabled"}>${picto("eraser")} Effacer</button></span>
        ${total && tic ? "" : `<button type="button" class="pill" data-a="chercher">${picto("timer")} Chercher</button>`}
        <button type="button" class="big-btn soft" data-a="solution">${picto(sol ? "eye-off" : "eye")} ${sol ? "Cacher la solution" : "Solution"}</button></div>
    </div>`;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const toucherTuile = (id) => {
    if (gagne) return;
    const t = tuiles.find((x) => x.id === id);
    if (!sel || !op) { sel = sel === id ? null : id; op = sel ? op : null; msg = ""; return render(); }
    if (id === sel) { sel = null; op = null; return render(); }
    const a = tuiles.find((x) => x.id === sel);
    let r = calc(a.v, op, t.v);
    if (r == null && (op === "-" || op === "/")) {
      // Les élèves écrivent souvent le plus grand en premier : on accepte b − a si a − b est impossible.
      const r2 = calc(t.v, op, a.v);
      if (r2 != null) { etape(t, a, r2); return; }
    }
    if (r == null) {
      msg = op === "-" ? "Le résultat doit être positif." : op === "/" ? "La division doit tomber juste." : "Calcul impossible.";
      render(); FX.faux(el.querySelector(`[data-t="${id}"]`)); return;
    }
    etape(a, t, r);
  };
  const etape = (a, b, r) => {
    a.pris = true; b.pris = true;
    const nt = { v: r, id: "n" + etapes.length + "-" + Date.now(), pris: false, base: false };
    tuiles.push(nt); etapes.push([a.v, op, b.v, r, a.id, b.id, nt.id]);
    sel = null; op = null; msg = "";
    gagne = r === T.cible;
    render();
    const n = el.querySelector(`[data-t="${nt.id}"]`); if (n) FX.bravo(n);
    if (gagne) { arreter(); fete(); }
  };
  const annuler = () => {
    const e = etapes.pop(); if (!e) return;
    const [, , , , ida, idb, idn] = e;
    tuiles = tuiles.filter((t) => t.id !== idn);
    for (const t of tuiles) if (t.id === ida || t.id === idb) t.pris = false;
    gagne = false; sel = null; op = null; msg = "";
  };

  el.onclick = (e) => {
    const nv = e.target.closest("[data-niv]");
    if (nv) { niv = nv.dataset.niv; choisirNiveau(niv); nouveau(); return render(); }
    const du = e.target.closest("[data-duree]");
    if (du) { duree = +du.dataset.duree; try { localStorage.setItem(CLE, JSON.stringify({ duree })); } catch { /* */ } return render(); }
    const t = e.target.closest("[data-t]"); if (t) return toucherTuile(t.dataset.t);
    const o = e.target.closest("[data-op]");
    if (o) { if (!sel) { msg = "Touche d'abord une plaque."; render(); FX.faux(el.querySelector(".nc-tuiles")); return; } op = op === o.dataset.op ? null : o.dataset.op; return render(); }
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "nouveau") { nouveau(); render(); el.querySelectorAll(".nc-t, .nc-cible").forEach((n, i) => FX.entre(n, i)); return; }
    if (a === "annuler") { annuler(); return render(); }
    if (a === "effacer") { while (etapes.length) annuler(); return render(); }
    if (a === "solution") { sol = sol ? null : resoudre(T.plaques, T.cible, NIV[niv].ops, 2500); return render(); }
    if (a === "chercher") {
      arreter(); total = duree; reste = duree; render();
      tic = setInterval(() => { reste = Math.max(0, reste - 1); majMinut(); if (!reste) { arreter(); render(); } }, 1000);
    }
  };
  nouveau(); render();
  return () => arreter();
}

export const NOMBRE_CIBLE = { id: "nombre-cible", nom: "Nombre cible", couleur: "#cfe6ff", niveaux: NIVS, desc: "Atteindre un nombre avec des plaques et les quatre opérations", motsCles: "calcul mental nombre cible plaques opérations jeu de calcul chercher atteindre", mount: nombreCible };
