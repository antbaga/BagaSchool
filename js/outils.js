// Boîte à outils « En classe » : outils à projeter ou à utiliser en direct.
// Chaque outil : { id, nom, icone, couleur, desc, mount(el, ctx) -> cleanup? }
// ctx = { eleves: [{id, prenom}], esc }
import { creerEncre, barreEncre } from "./encre.js";

const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad = (n) => String(n).padStart(2, "0");
// Date du jour et horloge : partagées avec les rituels du matin.
import { dateDuJour, horloge } from "./rituels.js";
import { MOTS } from "./data/mots.js";
import { picto } from "./pictos.js";
import { illu } from "./illus.js";

let audio;
export function bip(freq = 880, dur = 0.25, when = 0) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; o.type = "sine";
    g.gain.setValueAtTime(0.0001, audio.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.3, audio.currentTime + when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + when + dur);
    o.connect(g).connect(audio.destination); o.start(audio.currentTime + when); o.stop(audio.currentTime + when + dur + 0.05);
  } catch {}
}

// ---------- Minuteur ----------
function minuteur(el, ctx) {
  let total = 300, left = 300, timer = null, end = 0;
  { const D = ctx?.depart, s = D ? Math.round((+D.minutes || 0) * 60 + (+D.secondes || 0)) : 0; if (s > 0) total = left = Math.min(7200, s); }
  el.innerHTML = `
    <div class="tool-center">
      <div class="ring-wrap"><svg viewBox="0 0 200 200" class="ring"><circle cx="100" cy="100" r="88" class="ring-bg"/><circle cx="100" cy="100" r="88" class="ring-fg" id="rf"/></svg>
        <div class="ring-time" id="rt"></div></div>
      <div class="pills colle">${[1, 2, 3, 5, 10, 15, 20].map((m) => `<button class="pill" data-m="${m}">${m} min</button>`).join("")}</div>
      <div class="pills colle"><button class="pill" data-add="-60">− 1 min</button><button class="pill" data-add="-10">− 10 s</button><button class="pill" data-add="10">+ 10 s</button><button class="pill" data-add="60">+ 1 min</button></div>
      <div class="pills colle"><button class="big-btn" id="go">${picto("play")} Démarrer</button><button class="big-btn soft" id="rs">${picto("rotate-ccw")}</button></div>
    </div>`;
  const C = 2 * Math.PI * 88, rf = el.querySelector("#rf"), rt = el.querySelector("#rt"), go = el.querySelector("#go");
  rf.style.strokeDasharray = C;
  const draw = () => {
    const s = Math.max(0, Math.ceil(left));
    rt.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`;
    rf.style.strokeDashoffset = C * (1 - (total ? left / total : 0));
    el.classList.toggle("warn", left > 0 && left <= 10);
    el.classList.toggle("done", left <= 0);
  };
  const stop = () => { clearInterval(timer); timer = null; go.innerHTML = "" + picto("play") + " Démarrer"; };
  const tick = () => {
    left = (end - Date.now()) / 1000;
    if (left <= 0) { left = 0; stop(); bip(660, .3); bip(880, .3, .35); bip(1100, .5, .7); }
    draw();
  };
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.m) { stop(); total = left = +t.dataset.m * 60; }
    if (t.dataset.add) { const d = +t.dataset.add; left = Math.max(0, left + d); total = Math.max(total, left); if (timer) end += d * 1000; }
    if (t.id === "rs") { stop(); left = total; }
    if (t.id === "go") {
      if (timer) stop();
      else if (left > 0) { bip(0, 0.01); end = Date.now() + left * 1000; timer = setInterval(tick, 200); go.innerHTML = "" + picto("pause") + " Pause"; }
    }
    draw();
  };
  draw();
  return () => clearInterval(timer);
}

// ---------- Tirage au sort ----------
function namesFrom(ctx, el) {
  if (ctx.eleves.length) return ctx.eleves.map((e) => e.prenom);
  return null;
}
function tirage(el, ctx) {
  let pool = namesFrom(ctx), drawn = [], anim;
  if (!pool) return noPupils(el);
  let reste = [...pool];
  const render = () => {
    el.innerHTML = `
      <div class="tool-center">
        <div class="draw-name" id="nm">?</div>
        <div class="pills"><button class="big-btn" id="go">${picto("dices")} Tirer au sort</button></div>
        <label class="check"><input type="checkbox" id="rem" ${ctx.depart?.sansRemise === false ? "" : "checked"}> Ne pas retirer deux fois le même élève</label>
        <p class="muted" id="info"></p>
        <div class="chips-soft" id="hist"></div>
        <button class="pill" id="rs">Recommencer</button>
      </div>`;
    upd();
  };
  const upd = () => {
    el.querySelector("#info").textContent = el.querySelector("#rem").checked ? `${reste.length} élève(s) restant(s) sur ${pool.length}` : `${pool.length} élèves`;
    el.querySelector("#hist").innerHTML = drawn.map((n) => `<span>${ctx.esc(n)}</span>`).join("");
  };
  render();
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "rs") { reste = [...pool]; drawn = []; el.querySelector("#nm").textContent = "?"; upd(); }
    if (t.id === "go") {
      const noRepeat = el.querySelector("#rem").checked;
      if (noRepeat && !reste.length) reste = [...pool];
      const src = noRepeat ? reste : pool;
      const pick = src[rnd(src.length)];
      // Le nom défile de plus en plus lentement (comme une roue qui ralentit), puis se pose.
      const nm = el.querySelector("#nm"); let k = 0; t.disabled = true; clearTimeout(anim);
      const N = 14, ecrire = (s) => { nm.innerHTML = `<span class="nm-t">${ctx.esc(s)}</span>`; };
      nm.classList.remove("pop"); nm.classList.add("roule");
      const tour = () => {
        let s; do { s = pool[rnd(pool.length)]; } while (pool.length > 1 && s === nm.textContent);
        ecrire(s); bip(400 + k * 20, .04);
        if (++k < N) { anim = setTimeout(tour, 45 + 0.9 * k * k); return; }
        anim = setTimeout(() => {
          ecrire(pick); nm.classList.remove("roule"); void nm.offsetWidth; nm.classList.add("pop"); bip(990, .3); t.disabled = false;
          if (noRepeat) reste.splice(reste.indexOf(pick), 1);
          drawn.unshift(pick); upd();
        }, 260);
      };
      tour();
    }
  };
  el.onchange = upd;
  return () => clearTimeout(anim);
}
function noPupils(el) {
  el.innerHTML = `<div class="tool-center"><div class="empty-big">${picto("users")}</div><p>Ajoute d'abord les prénoms de tes élèves dans <a href="#/classe">Mes élèves</a>.</p></div>`;
}

// ---------- Groupes ----------
// v0.253 (retours de la sœur de Kiara, 2026-12-14) : au hasard, hétérogènes ou homogènes d'après les évaluations
// (ctx.scoresEleves, score 0-100 par élève), ou par niveau de classe (CE1, CE2…) quand la classe en a plusieurs.
// Fonctions pures exportées pour les tests : el = [{ id, prenom, niveau? }], sc = { id: score }.
const scoreOu = (sc, med) => (e) => sc[e.id] ?? med;
const mediane = (sc, el) => { const v = el.map((e) => sc[e.id]).filter((x) => x != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : 50; };
// Tri par score (décroissant), à égalité au hasard.
const trier = (el, sc) => { const f = scoreOu(sc, mediane(sc, el)); return shuffle(el).sort((a, b) => f(b) - f(a)); };
export function groupesHeterogenes(el, k, sc) {
  const g = Array.from({ length: k }, () => []);
  trier(el, sc).forEach((e, i) => { const r = Math.floor(i / k), j = i % k; g[r % 2 ? k - 1 - j : j].push(e); }); // en serpentin
  return g;
}
export function groupesHomogenes(el, k, sc) {
  const t = trier(el, sc).reverse(), g = [], base = Math.floor(t.length / k), reste = t.length % k; // du plus fragile au plus solide
  let i = 0; for (let j = 0; j < k; j++) { const n = base + (j < reste ? 1 : 0); g.push(t.slice(i, i + n)); i += n; }
  return g.filter((x) => x.length);
}
export function groupesParNiveau(el) {
  const m = new Map(); for (const e of el) { const n = e.niveau || "Sans niveau"; if (!m.has(n)) m.set(n, []); m.get(n).push(e); }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b, "fr")).map(([nom, l]) => Object.assign(l, { nom }));
}
const TITRES_G = { hasard: "Groupes tirés au hasard", hetero: "Chaque groupe mélange des élèves aux résultats différents (d'après les évaluations)", homo: "Les élèves aux résultats proches ensemble (d'après les évaluations) ; le groupe 1 a les résultats les plus fragiles", niveau: "Un groupe par niveau de classe" };
const SORTES_G = [["hasard", "Au hasard", "shuffle"], ["hetero", "Hétérogènes", "users"], ["homo", "Homogènes", "layers"], ["niveau", "Par niveau", "graduation-cap"]];
function groupes(el, ctx) {
  const pool = namesFrom(ctx);
  if (!pool) return noPupils(el);
  const els = ctx.eleves;
  let mode = "nb", n = Math.min(4, Math.max(2, Math.ceil(pool.length / 4)));
  let sorte = ["hetero", "homo", "niveau"].includes(localStorage.getItem("bagaschool-groupes-sorte")) ? localStorage.getItem("bagaschool-groupes-sorte") : "hasard", mat = "";
  { const D = ctx.depart ?? {}; if (D.mode === "nb" || D.mode === "taille") mode = D.mode; if (+D.nombre >= 1) n = Math.min(pool.length, Math.round(+D.nombre)); if (SORTES_G.some(([k]) => k === D.sorte)) sorte = D.sorte; }
  const plusieursNiv = new Set(els.map((e) => e.niveau).filter(Boolean)).size > 1;
  const matieres = ctx.matieresEval?.() ?? [];
  if (sorte === "niveau" && !plusieursNiv) sorte = "hasard";
  let note = "";
  const render = (groups = []) => {
    const parRes = sorte === "hetero" || sorte === "homo";
    el.innerHTML = `
      <div class="tool-top wrap">
        <div class="seg">${SORTES_G.filter(([k]) => k !== "niveau" || plusieursNiv).map(([k, l, ic]) => `<button data-sorte="${k}" class="${sorte === k ? "on" : ""}" title="${TITRES_G[k]}">${picto(ic)} ${l}</button>`).join("")}</div>
        ${parRes ? `<select id="grMat" aria-label="Matière des évaluations"><option value="">Toutes les matières</option>${matieres.map((m) => `<option ${m === mat ? "selected" : ""}>${ctx.esc(m)}</option>`).join("")}</select>` : ""}
      </div>
      <div class="tool-top">
        ${sorte === "niveau" ? "" : `<div class="seg"><button class="${mode === "nb" ? "on" : ""}" data-mode="nb">Nombre de groupes</button><button class="${mode === "taille" ? "on" : ""}" data-mode="taille">Élèves par groupe</button></div>
        <div class="stepper"><button data-d="-1">−</button><span>${n}</span><button data-d="1">+</button></div>`}
        <button class="big-btn" id="go">${picto("shuffle")} Former les groupes</button>
      </div>
      ${note ? `<p class="notice gr-note">${note}</p>` : ""}
      <div class="groups">${groups.map((g, i) => `<div class="group g${i % 6}"><h3>${g.nom ? ctx.esc(g.nom) : `Groupe ${i + 1}`}</h3>${g.map((p) => `<div>${ctx.esc(p.prenom)}</div>`).join("")}</div>`).join("")}</div>`;
  };
  const make = () => {
    note = "";
    if (sorte === "niveau") return groupesParNiveau(els);
    const k = Math.max(1, Math.min(els.length, mode === "nb" ? n : Math.ceil(els.length / n)));
    if (sorte === "hetero" || sorte === "homo") {
      const sc = ctx.scoresEleves?.(mat) ?? {}, avec = els.filter((e) => sc[e.id] != null).length;
      if (!avec) { note = `Pas encore de résultats d'évaluation${mat ? ` en ${ctx.esc(mat)}` : ""} pour cette classe : les groupes sont faits au hasard. Les résultats se saisissent dans Mes élèves, Évaluations.`; }
      else {
        if (avec < els.length) note = `${els.length - avec} élève${els.length - avec > 1 ? "s" : ""} sans résultat : placé${els.length - avec > 1 ? "s" : ""} au milieu.`;
        return sorte === "hetero" ? groupesHeterogenes(els, k, sc) : groupesHomogenes(els, k, sc);
      }
    }
    const s = shuffle(els), g = Array.from({ length: k }, () => []);
    s.forEach((p, i) => g[i % k].push(p));
    return g;
  };
  let last = make(); render(last);
  el.onchange = (e) => { if (e.target.id === "grMat") { mat = e.target.value; last = make(); render(last); } };
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.sorte) { sorte = t.dataset.sorte; localStorage.setItem("bagaschool-groupes-sorte", sorte); }
    if (t.dataset.mode) { mode = t.dataset.mode; }
    if (t.dataset.d) n = Math.max(1, Math.min(pool.length, n + +t.dataset.d));
    if (t.id === "go" || t.dataset.mode || t.dataset.d || t.dataset.sorte) last = make();
    render(last);
  };
}

// ---------- Niveaux de voix ----------
export const VOIX = [
  { n: 0, t: "Silence", e: "🤫", c: "#8fb8f2" },
  { n: 1, t: "Je chuchote", e: "🙊", c: "#9fd8a8" },
  { n: 2, t: "Je parle doucement", e: "🙂", c: "#f8d26a" },
  { n: 3, t: "Je parle à la classe", e: "🗣️", c: "#f7a96b" },
  { n: 4, t: "Je peux parler fort", e: "📣", c: "#f08585" },
];
// v0.253 (retours de la sœur de Kiara, 2026-12-14) : vue « Jauge », une aiguille qui va du bleu-vert (silence) au rouge (parler fort).
// La vue « Niveaux » d'avant reste ; le choix est gardé sur l'appareil (localStorage bagaschool-voix-vue).
const JAUGE_C = ["#1fa3a3", "#4cbf6a", "#f2c33d", "#f28c38", "#e2463f"];
const pt = (r, deg) => { const a = (deg * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(108 - r * Math.sin(a)).toFixed(2)}`; };
const arc = (r0, r1, d0, d1) => `M${pt(r1, d0)} A${r1} ${r1} 0 0 1 ${pt(r1, d1)} L${pt(r0, d1)} A${r0} ${r0} 0 0 0 ${pt(r0, d0)}Z`;
export const angleJauge = (i, n = VOIX.length) => (180 / n) * (i + 0.5); // rotation de l'aiguille (0 = pointe à gauche)
function jaugeSVG(cur) {
  const n = VOIX.length, pas = 180 / n;
  return `<svg class="jauge" viewBox="0 0 200 118" role="img" aria-label="Niveau ${VOIX[cur].n} : ${VOIX[cur].t}">
    ${VOIX.map((x, i) => `<path class="jauge-s${i === cur ? " on" : ""}" data-i="${i}" d="${arc(52, 94, 180 - pas * i - 0.6, 180 - pas * (i + 1) + 0.6)}" fill="${JAUGE_C[i]}"><title>${x.n} · ${x.t}</title></path>
      <text x="${pt(73, 180 - pas * (i + 0.5)).split(" ")[0]}" y="${+pt(73, 180 - pas * (i + 0.5)).split(" ")[1] + 6}" class="jauge-n">${x.n}</text>`).join("")}
    <g class="jauge-aig" style="transform:rotate(${angleJauge(cur)}deg)"><path d="M100 103 L46 108 L100 113 Z" fill="currentColor"/></g>
    <circle cx="100" cy="108" r="10" fill="currentColor"/></svg>`;
}
function voix(el, ctx) {
  let cur = Number.isInteger(ctx?.depart?.niveau) ? Math.max(0, Math.min(VOIX.length - 1, ctx.depart.niveau)) : 0;
  let vue = localStorage.getItem("bagaschool-voix-vue") === "jauge" ? "jauge" : "niveaux";
  const render = () => {
    const v = VOIX[cur];
    el.innerHTML = `
      <div class="tool-top"><div class="seg"><button data-vue="niveaux" class="${vue === "niveaux" ? "on" : ""}">${picto("list")} Niveaux</button><button data-vue="jauge" class="${vue === "jauge" ? "on" : ""}">${picto("gauge")} Jauge</button></div></div>
      <div class="voice-wrap">
        ${vue === "jauge" ? `<div class="voice-jauge">${jaugeSVG(cur)}<div class="voice-jt"><span class="voice-emoji">${illu(v.e)}</span><b style="--c:${JAUGE_C[cur]}">${v.n}</b> ${v.t}</div></div>`
          : `<div class="voice-big" style="background:${v.c}"><div class="voice-emoji">${illu(v.e)}</div><div class="voice-n">${v.n}</div><div class="voice-t">${v.t}</div></div>`}
        <div class="voice-list">${VOIX.map((x, i) => `<button class="voice-item ${i === cur ? "on" : ""}" data-i="${i}" style="--c:${vue === "jauge" ? JAUGE_C[i] : x.c}"><b>${x.n}</b> ${x.t}</button>`).join("")}</div>
      </div>`;
  };
  render();
  el.onclick = (e) => {
    const m = e.target.closest("[data-vue]"); if (m) { vue = m.dataset.vue; localStorage.setItem("bagaschool-voix-vue", vue); render(); return; }
    const t = e.target.closest("[data-i]"); if (!t) return;
    const avant = angleJauge(cur); cur = +t.dataset.i; render();
    const g = el.querySelector(".jauge-aig"); if (!g) return;
    g.style.transition = "none"; g.style.transform = `rotate(${avant}deg)`; g.getBoundingClientRect();
    g.style.transition = ""; g.style.transform = `rotate(${angleJauge(cur)}deg)`;
  };
}

// ---------- Feu tricolore ----------
function feu(el, ctx) {
  let cur = ["rouge", "orange", "vert"].includes(ctx?.depart?.couleur) ? ctx.depart.couleur : "vert";
  const L = { rouge: "On s'arrête et on écoute", orange: "On termine ce qu'on fait", vert: "On peut travailler" };
  const render = () => {
    el.innerHTML = `
      <div class="light-wrap">
        <div class="traffic">${Object.keys(L).map((k) => `<button class="lamp ${k} ${k === cur ? "on" : ""}" data-k="${k}" aria-label="${k}"></button>`).join("")}</div>
        <div class="light-label">${L[cur]}</div>
      </div>`;
  };
  render();
  el.onclick = (e) => { const t = e.target.closest("[data-k]"); if (t) { cur = t.dataset.k; render(); } };
}

// ---------- Dés ----------
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
export const dieHTML = (v) => `<div class="die">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[v].includes(i + 1) ? "p" : ""}"></i>`).join("")}</div>`;
function des(el, ctx) {
  let n = 2, vals = [3, 5];
  if (+ctx?.depart?.nombre >= 1) { n = Math.min(6, Math.round(+ctx.depart.nombre)); vals = Array.from({ length: n }, (_, i) => vals[i] ?? 1 + rnd(6)); }
  const render = (rolling = false) => {
    el.innerHTML = `
      <div class="tool-center">
        <div class="dice ${rolling ? "rolling" : ""}">${vals.map(dieHTML).join("")}</div>
        ${n > 1 ? `<div class="dice-total">Total : <b>${vals.reduce((a, b) => a + b, 0)}</b></div>` : ""}
        <div class="pills"><button class="big-btn" id="go">${picto("dices")} Lancer</button></div>
        <div class="stepper"><button data-d="-1">−</button><span>${n} dé${n > 1 ? "s" : ""}</span><button data-d="1">+</button></div>
      </div>`;
  };
  render();
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.d) { n = Math.max(1, Math.min(6, n + +t.dataset.d)); vals = Array.from({ length: n }, (_, i) => vals[i] ?? 1 + rnd(6)); render(); }
    if (t.id === "go") { vals = vals.map(() => 1 + rnd(6)); render(true); bip(300, .08); bip(500, .08, .1); }
  };
}

// ---------- Calcul mental ----------
// Calcul mental par niveau : types d'exercices choisis pour chaque classe (exemples, pas une liste officielle).
const dec = (x) => (+x.toFixed(3)).toLocaleString("fr-FR");
const CM_TYPES = {
  comp10: ["Compléments à 10", () => { const a = rnd(11); return [`${a} + ? = 10`, 10 - a]; }],
  dbl10: ["Doubles", () => { const a = 1 + rnd(10); return [`Le double de ${a}`, 2 * a]; }],
  mo20: ["Moitiés", () => { const a = 2 * (1 + rnd(10)); return [`La moitié de ${a}`, a / 2]; }],
  add20: ["Additions jusqu'à 20", () => { const a = rnd(11), b = rnd(21 - a); return [`${a} + ${b}`, a + b]; }],
  sous10: ["Soustractions", () => { const a = rnd(11), b = rnd(a + 1); return [`${a} − ${b}`, a - b]; }],
  plus10: ["Ajouter ou enlever 10", () => { const a = 10 + rnd(80); return rnd(2) ? [`${a} + 10`, a + 10] : [`${a} − 10`, a - 10]; }],
  dbl50: ["Doubles", () => { const a = 1 + rnd(50); return [`Le double de ${a}`, 2 * a]; }],
  mo100: ["Moitiés", () => { const a = 2 * (1 + rnd(50)); return [`La moitié de ${a}`, a / 2]; }],
  compDiz: ["Compléments à la dizaine", () => { const a = 11 + rnd(88); const d = Math.ceil(a / 10) * 10 === a ? a + 10 : Math.ceil(a / 10) * 10; return [`${a} + ? = ${d}`, d - a]; }],
  add2: ["Additions à deux chiffres", () => { const a = 10 + rnd(60), b = 10 + rnd(90 - a); return [`${a} + ${b}`, a + b]; }],
  add2r: ["Additions à deux chiffres (avec retenue)", () => { const a = 15 + rnd(70), b = 10 + rnd(Math.max(1, 99 - a - 10)); return [`${a} + ${b}`, a + b]; }],
  sous2: ["Soustractions à deux chiffres", () => { const a = 20 + rnd(80), b = 10 + rnd(a - 9); return [`${a} − ${b}`, a - b]; }],
  t2510: ["Tables de 2, 5 et 10", () => { const t = [2, 5, 10][rnd(3)], b = 1 + rnd(10); return [`${t} × ${b}`, t * b]; }],
  tables: ["Tables de 2 à 9", () => { const a = 2 + rnd(8), b = 2 + rnd(8); return [`${a} × ${b}`, a * b]; }],
  tinv: ["Tables à l'envers", () => { const a = 2 + rnd(8), b = 2 + rnd(8); return [`${a * b} = ${a} × ?`, b]; }],
  comp100: ["Compléments à 100", () => { const a = 5 + rnd(90); return [`${a} + ? = 100`, 100 - a]; }],
  x10: ["× 10, × 100", () => { const a = 2 + rnd(98), m = rnd(2) ? 10 : 100; return [`${a} × ${m}`, a * m]; }],
  dblmo: ["Doubles et moitiés", () => { const a = 10 + rnd(240); return rnd(2) ? [`Le double de ${a}`, 2 * a] : [`La moitié de ${2 * a}`, a]; }],
  x1000: ["× et ÷ par 10, 100, 1 000", () => { const m = [10, 100, 1000][rnd(3)]; if (rnd(2)) { const a = 1 + rnd(99); return [`${a} × ${m.toLocaleString("fr-FR")}`, a * m]; } const r = 1 + rnd(99); return [`${(r * m).toLocaleString("fr-FR")} ÷ ${m.toLocaleString("fr-FR")}`, r]; }],
  comp1000: ["Compléments à 1 000", () => { const a = 10 * (1 + rnd(99)); return [`${a} + ? = 1 000`, 1000 - a]; }],
  x5: ["Multiplier par 5, 25, 50", () => { const m = [5, 25, 50][rnd(3)], a = 2 + rnd(m === 5 ? 98 : 18); return [`${a} × ${m}`, a * m]; }],
  decAdd: ["Additions de décimaux", () => { const a = (1 + rnd(49)) / 10, b = (1 + rnd(49)) / 10; return [`${dec(a)} + ${dec(b)}`, dec(a + b)]; }],
  comp1: ["Compléments à 1", () => { const a = (1 + rnd(99)) / 100; return [`${dec(a)} + ? = 1`, dec(1 - a)]; }],
  decX: ["Décimaux × et ÷ par 10, 100", () => { const a = (1 + rnd(999)) / 100, m = rnd(2) ? 10 : 100; return rnd(2) ? [`${dec(a)} × ${m}`, dec(a * m)] : [`${dec(a)} ÷ ${m}`, dec(a / m)]; }],
  dblmoEnt: ["Doubles et moitiés des entiers", () => { const a = [12, 15, 24, 25, 35, 45, 48, 60, 75, 120, 125, 150, 250, 350, 450, 500, 750, 1200, 1500, 2500][rnd(20)] + (rnd(3) ? 0 : 1 + rnd(9)); return rnd(2) ? [`Le double de ${a.toLocaleString("fr-FR")}`, 2 * a] : [`La moitié de ${(2 * a).toLocaleString("fr-FR")}`, a]; }],
  moImp: ["Moitiés des nombres impairs", () => { const a = 2 * (5 + rnd(250)) + 1; return [`La moitié de ${a}`, dec(a / 2)]; }],
  dblmoDec: ["Doubles et moitiés (décimaux)", () => { const a = (1 + rnd(99)) / 10; return rnd(2) ? [`Le double de ${dec(a)}`, dec(2 * a)] : [`La moitié de ${dec(a)}`, dec(a / 2)]; }],
};
const CM_NIV = {
  CP: ["comp10", "dbl10", "mo20", "add20", "sous10", "plus10"],
  CE1: ["dbl50", "mo100", "compDiz", "add2", "sous2", "t2510", "plus10"],
  CE2: ["tables", "comp100", "add2r", "sous2", "x10", "dblmo"],
  CM1: ["tables", "tinv", "dblmoEnt", "x1000", "comp1000", "x5", "decAdd"],
  CM2: ["tinv", "dblmoEnt", "moImp", "x1000", "comp1", "decX", "dblmoDec", "decAdd"],
};
function calcul(el, ctx) {
  const OPS = { "+": "Additions", "−": "Soustractions", "×": "Multiplications", "÷": "Divisions" };
  let ops = new Set(["+"]), max = 20, tables = [2, 3, 4, 5], q = null, show = false;
  let mode = localStorage.getItem("bagaschool-cm-mode") || "niveau", niv = localStorage.getItem("bagaschool-rituel-niv") || "CE1", types = new Set(CM_NIV[niv] || CM_NIV.CE1);
  // Affichage : un calcul à la fois (« un »), défilement chronométré (« defile »), tableau + chrono (« tableau »)
  let aff = localStorage.getItem("bagaschool-cm-aff") || "un", nb = +(localStorage.getItem("bagaschool-cm-nb") || 20), duree = +(localStorage.getItem("bagaschool-cm-duree") || 60);
  let serie = [], pos = -1, debut = 0, pause = 0, tick = null, fini = false, voirRep = false;
  if (!CM_NIV[niv]) niv = "CE1";
  // réglages de départ (Turing) : un niveau, ou le mode libre avec ses opérations, ses tables et son maximum
  { const D = ctx?.depart ?? {};
    if (CM_NIV[D.niveau]) { mode = "niveau"; niv = D.niveau; types = new Set(CM_NIV[niv]); }
    if (D.operations?.length || D.tables?.length || +D.max > 0) { mode = "libre";
      if (D.tables?.length) { tables = D.tables; if (!D.operations?.length) ops = new Set(["×"]); }
      if (D.operations?.length) ops = new Set(D.operations);
      if (+D.max > 0) max = +D.max; } }
  const gen = () => {
    if (mode === "niveau") { const ks = [...types]; const k = ks[rnd(ks.length)]; const [txt, r] = CM_TYPES[k][1](); return { txt, r, k }; }
    const op = [...ops][rnd(ops.size)];
    let a, b, r;
    if (op === "+") { a = rnd(max + 1); b = rnd(max - a + 1); r = a + b; }
    if (op === "−") { a = rnd(max + 1); b = rnd(a + 1); r = a - b; }
    if (op === "×") { a = tables[rnd(tables.length)]; b = 1 + rnd(10); if (rnd(2)) [a, b] = [b, a]; r = a * b; }
    if (op === "÷") { b = tables[rnd(tables.length)]; r = 1 + rnd(10); a = b * r; }
    return { txt: `${a} ${op} ${b}`, r };
  };
  const fmtR = (r) => typeof r === "number" ? r.toLocaleString("fr-FR") : r;
  const ecrire = (q, show) => {
    const rep = `<span class="calc-r ${show ? "" : "hide"}">${show ? fmtR(q.r) : "?"}</span>`;
    if (q.txt.includes("?")) return q.txt.replace("?", rep);
    return q.txt.startsWith("L") ? `${q.txt} : ${rep}` : `${q.txt} = ${rep}`;
  };
  const question = () => q ? ecrire(q, show) : "Prêt ?";
  // ---- séries chronométrées ----
  const stop = () => { clearInterval(tick); tick = null; };
  const ecoule = () => (pause || performance.now()) - debut; // ms
  const lancer = () => { serie = Array.from({ length: nb }, gen); pos = 0; fini = false; voirRep = false; pause = 0; debut = performance.now(); stop(); tick = setInterval(avancer, 100); bip(660, .08); render(); };
  const finir = () => { stop(); fini = true; pos = -1; bip(523, .15); bip(392, .3, .18); render(); };
  const avancer = () => {
    if (pause) return;
    const t = ecoule(), tot = duree * 1000;
    if (t >= tot) return finir();
    if (aff === "defile") { const k = Math.floor(t / (tot / nb)); if (k !== pos) { pos = k; bip(880, .04); render(); return; } }
    const bar = el.querySelector(".cm-bar i"), txt = el.querySelector(".cm-temps");
    if (bar) bar.style.width = `${100 - (t / tot) * 100}%`;
    if (aff === "defile") { const it = el.querySelector(".cm-defile-bar i"), per = tot / nb; if (it) it.style.width = `${100 - ((t % per) / per) * 100}%`; }
    if (txt) txt.textContent = fmtT(Math.ceil((tot - t) / 1000));
  };
  const fmtT = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const reglagesSerie = () => `<label class="inline">Calculs <select id="cmNb">${[5, 10, 15, 20, 30, 40].map((n) => `<option ${n === nb ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="inline">Temps <select id="cmDuree">${[[30, "30 s"], [60, "1 min"], [90, "1 min 30"], [120, "2 min"], [180, "3 min"], [300, "5 min"], [600, "10 min"]].map(([v, l]) => `<option value="${v}" ${v === duree ? "selected" : ""}>${l}</option>`).join("")}</select></label>`;
  const centreSerie = () => {
    const tot = duree * 1000, reste = Math.max(0, Math.ceil((tot - ecoule()) / 1000));
    const corr = `<ol class="cm-liste ${voirRep ? "rep" : ""}">${serie.map((x) => `<li>${ecrire(x, voirRep)}</li>`).join("")}</ol>`;
    if (fini) return `<div class="cm-fin"><h3>${picto("alarm-clock")} Temps écoulé !</h3>${corr}<div class="pills colle"><button class="big-btn soft" id="cmRep">${voirRep ? "" + picto("eye-off") + " Cacher les réponses" : "" + picto("eye") + " Correction"}</button><button class="big-btn" id="cmGo">${picto("rotate-cw")} Nouvelle série</button></div></div>`;
    if (pos < 0) return `<div class="cm-pret"><p class="muted">${aff === "defile" ? `${nb} calculs défilent tout seuls, un toutes les ${(Math.round(duree / nb * 10) / 10).toLocaleString("fr-FR")} s. Les élèves écrivent les réponses sur leur ardoise ou leur cahier.` : `${nb} calculs affichés d'un coup, ${fmtT(duree)} pour tout faire.`}</p><button class="big-btn" id="cmGo">${picto("play")} Démarrer</button></div>`;
    const barre = `<div class="cm-chrono"><div class="cm-bar"><i style="width:${100 - (ecoule() / tot) * 100}%"></i></div><span class="cm-temps">${fmtT(reste)}</span><span class="colle"><button class="pill" id="cmPause">${pause ? "" + picto("play") + " Reprendre" : "" + picto("pause") + " Pause"}</button><button class="pill" id="cmStop">${picto("square")} Arrêter</button></span></div>`;
    if (aff === "defile") { const x = serie[pos]; return `${barre}<p class="muted">Calcul ${pos + 1} / ${nb}</p><div class="calc-q">${ecrire(x, false).replace(/<span class="calc-r hide">\?<\/span>/, "…")}</div><div class="cm-defile-bar"><i></i></div>`; }
    return `<div class="cm-tab-wrap">${barre}<ol class="cm-liste cm-grille">${serie.map((x) => `<li>${ecrire(x, false).replace(/<span class="calc-r hide">\?<\/span>/, '<span class="cm-trou"></span>')}</li>`).join("")}</ol></div>`;
  };
  const render = () => {
    el.innerHTML = `
      <div class="tool-top wrap">
        <div class="seg cm-aff">${[["un", "Un par un"], ["defile", "" + picto("timer") + " Chrono (défilent)"], ["tableau", "" + picto("clipboard-list") + " Tableau + chrono"]].map(([k, v]) => `<button data-aff="${k}" class="${aff === k ? "on" : ""}">${v}</button>`).join("")}</div>
        ${aff !== "un" ? reglagesSerie() : ""}
      </div>
      <div class="tool-top wrap">
        <div class="seg"><button data-mode="niveau" class="${mode === "niveau" ? "on" : ""}">Par niveau</button><button data-mode="libre" class="${mode === "libre" ? "on" : ""}">Libre</button></div>
        ${mode === "niveau" ? `
        <div class="seg">${Object.keys(CM_NIV).map((n) => `<button data-niv="${n}" class="${niv === n ? "on" : ""}">${n}</button>`).join("")}</div>
        <div class="tables"><span class="colle">${CM_NIV[niv].map((k) => `<button class="mini ${types.has(k) ? "on" : ""}" data-ty="${k}">${CM_TYPES[k][0]}</button>`).join("")}</span></div>` : `
        <div class="seg">${Object.entries(OPS).map(([k, v]) => `<button class="${ops.has(k) ? "on" : ""}" data-op="${k}" title="${v}">${k}</button>`).join("")}</div>
        ${ops.has("+") || ops.has("−") ? `<label class="inline">Jusqu'à <select id="mx">${[10, 20, 50, 100, 1000].map((m) => `<option ${m === max ? "selected" : ""}>${m}</option>`).join("")}</select></label>` : ""}
        ${ops.has("×") || ops.has("÷") ? `<div class="tables">Tables : <span class="colle">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => `<button class="mini ${tables.includes(t) ? "on" : ""}" data-t="${t}">${t}</button>`).join("")}</span></div>` : ""}`}
      </div>
      ${aff === "un" ? `<div class="tool-center">
        ${q && q.k ? `<p class="muted">${CM_TYPES[q.k][0]}</p>` : ""}
        <div class="calc-q">${question()}</div>
        <div class="pills colle"><button class="big-btn soft" id="sh" ${q ? "" : "disabled"}>${picto("eye")} Réponse</button><button class="big-btn" id="nx">Suivant ${picto("arrow-right")}</button></div>
      </div>` : `<div class="tool-center cm-serie cm-${aff}">${centreSerie()}</div>`}`;
  };
  render();
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.aff) { aff = t.dataset.aff; localStorage.setItem("bagaschool-cm-aff", aff); stop(); pos = -1; fini = false; return render(); }
    if (t.id === "cmGo") return lancer();
    if (t.id === "cmStop") return finir();
    if (t.id === "cmPause") { if (pause) { debut += performance.now() - pause; pause = 0; } else pause = performance.now(); return render(); }
    if (t.id === "cmRep") { voirRep = !voirRep; return render(); }
    if (tick && (t.dataset.mode || t.dataset.niv || t.dataset.ty || t.dataset.op || t.dataset.t)) { stop(); pos = -1; }
    if (t.dataset.mode) { mode = t.dataset.mode; localStorage.setItem("bagaschool-cm-mode", mode); q = null; }
    if (t.dataset.niv) { niv = t.dataset.niv; types = new Set(CM_NIV[niv]); q = null; }
    if (t.dataset.ty) { const k = t.dataset.ty; if (types.has(k)) { if (types.size > 1) types.delete(k); } else types.add(k); q = null; }
    if (t.dataset.op) { ops.has(t.dataset.op) && ops.size > 1 ? ops.delete(t.dataset.op) : ops.add(t.dataset.op); q = null; }
    if (t.dataset.t) { const v = +t.dataset.t; tables = tables.includes(v) ? (tables.length > 1 ? tables.filter((x) => x !== v) : tables) : [...tables, v]; }
    if (t.id === "sh") show = true;
    if (t.id === "nx") { q = gen(); show = false; }
    render();
  };
  el.onchange = (e) => {
    if (e.target.id === "mx") { max = +e.target.value; q = null; render(); }
    if (e.target.id === "cmNb") { nb = +e.target.value; localStorage.setItem("bagaschool-cm-nb", nb); stop(); pos = -1; fini = false; render(); }
    if (e.target.id === "cmDuree") { duree = +e.target.value; localStorage.setItem("bagaschool-cm-duree", duree); stop(); pos = -1; fini = false; render(); }
  };
  return stop;
}

// ---------- Cadre de dix ----------
function cadre(el) {
  let frames = 1, cells = Array(20).fill(0), color = 1, showCount = true;
  const render = () => {
    const count = cells.slice(0, frames * 10).filter(Boolean).length;
    el.innerHTML = `
      <div class="tool-top">
        <div class="seg"><button class="${frames === 1 ? "on" : ""}" data-f="1">1 cadre</button><button class="${frames === 2 ? "on" : ""}" data-f="2">2 cadres</button></div>
        <div class="seg"><button class="${color === 1 ? "on" : ""}" data-c="1"><span class="dot c1"></span> Rouge</button><button class="${color === 2 ? "on" : ""}" data-c="2"><span class="dot c2"></span> Bleu</button></div>
        <span class="colle"><button class="pill" id="cnt">${showCount ? "Masquer" : "Afficher"} le nombre</button><button class="pill" id="clr">Vider</button></span>
      </div>
      <div class="tool-center">
        ${Array.from({ length: frames }, (_, f) => `<div class="tenframe">${cells.slice(f * 10, f * 10 + 10).map((v, i) => `<button class="cell" data-i="${f * 10 + i}">${v ? `<span class="dot c${v}"></span>` : ""}</button>`).join("")}</div>`).join("")}
        <div class="count-big">${showCount ? count : "?"}</div>
      </div>`;
  };
  render();
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.i) { const i = +t.dataset.i; cells[i] = cells[i] === color ? 0 : color; }
    if (t.dataset.f) frames = +t.dataset.f;
    if (t.dataset.c) color = +t.dataset.c;
    if (t.id === "cnt") showCount = !showCount;
    if (t.id === "clr") cells.fill(0);
    render();
  };
}

// ---------- Droite graduée ----------
function droite(el) {
  let from = 0, to = 10, step = 1, hidden = false, revealed = new Set(), marks = new Set();
  const render = () => {
    const n = Math.round((to - from) / step);
    const ok = n > 0 && n <= 40;
    const val = (i) => +(from + i * step).toFixed(3);
    el.innerHTML = `
      <div class="tool-top wrap">
        <label class="inline">De <input type="number" id="fr" value="${from}"></label>
        <label class="inline">à <input type="number" id="to" value="${to}"></label>
        <label class="inline">pas de <input type="number" id="st" value="${step}" step="any" min="0"></label>
        <span class="colle"><button class="pill" id="hd">${hidden ? "Afficher" : "Masquer"} les nombres</button><button class="pill" id="clr">Effacer les repères</button></span>
      </div>
      <div class="tool-center">
        ${ok ? `<div class="nline" style="--n:${n}">
          <div class="nline-axis"></div>
          ${Array.from({ length: n + 1 }, (_, i) => {
            const v = val(i), show = !hidden || revealed.has(i);
            return `<button class="tick ${marks.has(i) ? "mark" : ""}" data-i="${i}" style="left:${(i / n) * 100}%"><span class="tick-line"></span><span class="tick-label">${show ? String(v).replace(".", ",") : "?"}</span></button>`;
          }).join("")}
        </div>
        <p class="muted aide-outil">${hidden ? "Touche un « ? » pour faire apparaître le nombre." : "Touche une graduation pour la marquer."}</p>` : `<p>Choisis un intervalle avec 1 à 40 graduations.</p>`}
      </div>`;
  };
  render();
  el.onchange = (e) => {
    const v = parseFloat(e.target.value);
    if (isNaN(v)) return;
    if (e.target.id === "fr") from = v; if (e.target.id === "to") to = v; if (e.target.id === "st" && v > 0) step = v;
    revealed.clear(); marks.clear(); render();
  };
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.i) { const i = +t.dataset.i; if (hidden && !revealed.has(i)) revealed.add(i); else marks.has(i) ? marks.delete(i) : marks.add(i); }
    if (t.id === "hd") { hidden = !hidden; revealed.clear(); }
    if (t.id === "clr") marks.clear();
    render();
  };
}

// ---------- Barres de fractions ----------
function fractions(el) {
  let dens = [1, 2, 3, 4, 6, 8], filled = new Set();
  const render = () => {
    el.innerHTML = `
      <div class="tool-top wrap"><div class="tables">Barres : <span class="colle">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map((d) => `<button class="mini ${dens.includes(d) ? "on" : ""}" data-d="${d}">${d === 1 ? "1" : "1/" + d}</button>`).join("")}</span></div><button class="pill" id="clr">Effacer</button></div>
      <div class="fbars">${dens.map((d) => `<div class="fbar">${Array.from({ length: d }, (_, i) => `<button class="fseg f${d % 6} ${filled.has(d + ":" + i) ? "on" : ""}" data-s="${d}:${i}">${d === 1 ? "1" : `<sup>1</sup>⁄<sub>${d}</sub>`}</button>`).join("")}</div>`).join("")}</div>
      <p class="muted aide-outil">Touche une part pour la colorier.</p>`;
  };
  render();
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.d) { const d = +t.dataset.d; dens = dens.includes(d) ? dens.filter((x) => x !== d) : [...dens, d].sort((a, b) => a - b); }
    if (t.dataset.s) filled.has(t.dataset.s) ? filled.delete(t.dataset.s) : filled.add(t.dataset.s);
    if (t.id === "clr") filled.clear();
    render();
  };
}

// ---------- Pendu ----------
function pendu(el, ctx) {
  let word = "", indice = "", voirIndice = false, found = new Set(), wrong = new Set();
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
  const MAX = 8;
  // Mot au hasard : pris dans les mots du jour du niveau choisi (avec leur définition comme indice).
  const NIVS = Object.keys(MOTS);
  let niv = NIVS.includes(localStorage.getItem("bagaschool-niveau-outils")) ? localStorage.getItem("bagaschool-niveau-outils") : "CE1";
  const lancer = (w, d = "") => { word = w; indice = d; voirIndice = false; found.clear(); wrong.clear(); play(); };
  const setup = () => {
    el.innerHTML = `
      <div class="tool-center">
        <p>Tape le mot à faire deviner (les élèves ne le voient pas).</p>
        <form id="f" class="pills"><input type="password" id="w" class="word-input" autocomplete="off" placeholder="Mot secret" required><button class="big-btn">C'est parti</button></form>
        <p class="muted">ou</p>
        <div class="pills colle"><select id="pn" aria-label="Niveau">${NIVS.map((n) => `<option ${n === niv ? "selected" : ""}>${n}</option>`).join("")}</select><button type="button" class="pill" id="hasard">${picto("dices")} Mot au hasard</button></div>
      </div>`;
    el.querySelector("#f").onsubmit = (e) => { e.preventDefault(); const w = el.querySelector("#w").value.trim(); if (w) lancer(w); };
    el.querySelector("#pn").onchange = (e) => { niv = e.target.value; };
  };
  const parts = [
    '<line x1="10" y1="140" x2="110" y2="140"/>', '<line x1="30" y1="140" x2="30" y2="10"/>', '<line x1="30" y1="10" x2="90" y2="10"/>',
    '<line x1="90" y1="10" x2="90" y2="30"/>', '<circle cx="90" cy="42" r="12"/>', '<line x1="90" y1="54" x2="90" y2="95"/>',
    '<line x1="90" y1="65" x2="72" y2="82"/><line x1="90" y1="65" x2="108" y2="82"/>', '<line x1="90" y1="95" x2="75" y2="120"/><line x1="90" y1="95" x2="105" y2="120"/>',
  ];
  const play = () => {
    const W = norm(word);
    const letters = [...W].map((c, i) => /[A-Z]/.test(c) ? (found.has(c) ? word[i].toUpperCase() : "") : c);
    const win = [...W].every((c) => !/[A-Z]/.test(c) || found.has(c));
    const lose = wrong.size >= MAX;
    el.innerHTML = `
      <div class="hang">
        <svg viewBox="0 0 120 150" class="gallows">${parts.slice(0, wrong.size).join("")}</svg>
        <div class="hang-main">
          <div class="slots">${[...W].map((c, i) => /[A-Z]/.test(c) ? `<span class="slot-l ${lose && !found.has(c) ? "miss" : ""}">${lose ? word[i].toUpperCase() : letters[i]}</span>` : `<span class="slot-sp">${c === " " ? "&nbsp;" : c}</span>`).join("")}</div>
          ${win ? `<div class="banner ok">Bravo ! ${picto("party-popper")}</div>` : lose ? `<div class="banner ko">Perdu… le mot était affiché.</div>` : `<p class="muted">Erreurs : ${wrong.size} / ${MAX}</p>`}
          <div class="keys rc-keep">${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((k) => `<button class="key ${found.has(k) ? "good" : wrong.has(k) ? "bad" : ""}" data-k="${k}" ${found.has(k) || wrong.has(k) || win || lose ? "disabled" : ""}>${k}</button>`).join("")}</div>
          ${indice ? (voirIndice || win || lose ? `<p class="hang-indice">${picto("lightbulb")} ${indice.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))}</p>` : `<button class="pill" id="ind">${picto("lightbulb")} Indice</button>`) : ""}
          <div class="pills colle"><button class="pill" id="new">Nouveau mot</button>${indice ? `<button class="pill" id="hasard">${picto("dices")} Autre mot au hasard</button>` : ""}</div>
        </div>
      </div>`;
  };
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.k) { const k = t.dataset.k; norm(word).includes(k) ? found.add(k) : wrong.add(k); play(); }
    if (t.id === "new") setup();
    if (t.id === "ind") { voirIndice = true; play(); }
    if (t.id === "hasard") { const l = MOTS[niv]; const m = l[rnd(l.length)]; lancer(m.mot, m.def); }
  };
  if (ctx?.depart?.mot) lancer(ctx.depart.mot, ctx.depart.indice ?? ""); else setup();
}

// ---------- Ardoise ----------
function ardoise(el) {
  let paper = "blanc";
  el.innerHTML = `
    <div class="tool-top wrap outil-actions">
      <div id="barreEncre"></div>
      <span class="grow"></span>
      <div class="seg">${[["blanc", "Uni"], ["carreaux", "Carreaux"], ["seyes", "Seyès"]].map(([k, v]) => `<button data-pp="${k}" class="${k === paper ? "on" : ""}">${v}</button>`).join("")}</div>
    </div>
    <div class="slate paper-${paper} rc-board" id="sl"></div>`;
  const sl = el.querySelector("#sl"), encre = creerEncre(sl), barre = barreEncre(encre);
  el.querySelector("#barreEncre").replaceWith(barre);
  el.onclick = (e) => {
    const t = e.target.closest("[data-pp]"); if (!t) return;
    paper = t.dataset.pp; sl.className = `slate paper-${paper} rc-board`;
    t.parentElement.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === t));
  };
  return () => { barre.detruire(); encre.detruire(); };
}

export const OUTILS = [
  { id: "minuteur", nom: "Minuteur", icone: picto("hourglass"), couleur: "#ffe3a3", desc: "Compte à rebours visuel", mount: minuteur,
    reglages: [{ cle: "minutes", nom: "durée en minutes", min: 0, max: 120 }, { cle: "secondes", nom: "secondes en plus", min: 0, max: 59 }] },
  { id: "tirage", nom: "Tirage au sort", icone: picto("target"), couleur: "#ffd0dc", desc: "Désigne un élève au hasard", mount: tirage,
    reglages: [{ cle: "sansRemise", nom: "ne pas tirer deux fois le même élève", oui: "sans tirer deux fois le même", non: "le même élève peut sortir deux fois" }] },
  { id: "groupes", nom: "Groupes", icone: picto("puzzle"), couleur: "#d7ccff", desc: "Forme des groupes au hasard, hétérogènes ou homogènes", motsCles: "groupes hétérogènes homogènes niveau besoin évaluations équipes", mount: groupes,
    reglages: [{ cle: "sorte", nom: "façon de former les groupes", choix: [["hasard", "au hasard"], ["hetero", "hétérogènes (d'après les évaluations)"], ["homo", "homogènes (d'après les évaluations)"], ["niveau", "par niveau de classe"]] }, { cle: "mode", nom: "ce que compte « nombre »", choix: [["nb", "nombre de groupes"], ["taille", "élèves par groupe"]] }, { cle: "nombre", nom: "nombre de groupes, ou d'élèves par groupe", min: 1, max: 15 }] },
  { id: "voix", nom: "Niveaux de voix", icone: picto("volume-2"), couleur: "#c9ecd4", desc: "Affiche le niveau sonore attendu", mount: voix,
    reglages: [{ cle: "niveau", nom: "niveau de voix", choix: VOIX.map((v, i) => [i, v.t]) }] },
  { id: "feu", nom: "Feu tricolore", icone: picto("traffic-cone"), couleur: "#ffd7bf", desc: "Rouge, orange, vert", mount: feu,
    reglages: [{ cle: "couleur", nom: "couleur allumée", choix: [["rouge", "rouge"], ["orange", "orange"], ["vert", "vert"]] }] },
  { id: "date", nom: "Date du jour", icone: picto("calendar"), couleur: "#cfe6ff", desc: "En français et en anglais, à construire", mount: dateDuJour },
  { id: "des", nom: "Dés", icone: picto("dices"), couleur: "#ffe3a3", desc: "De 1 à 6 dés", mount: des,
    reglages: [{ cle: "nombre", nom: "nombre de dés", min: 1, max: 6 }] },
  { id: "calcul", nom: "Calcul mental", icone: picto("calculator"), couleur: "#cfe6ff", desc: "Par niveau, du CP au CM2", mount: calcul,
    reglages: [{ cle: "niveau", nom: "calculs du niveau", choix: Object.keys(CM_NIV).map((n) => [n, n]) }, { cle: "operations", nom: "mode libre : opérations", plusieurs: true, choix: [["+", "additions"], ["−", "soustractions"], ["×", "multiplications"], ["÷", "divisions"]] },
      { cle: "tables", nom: "mode libre : tables de multiplication", liste: true, min: 2, max: 10 }, { cle: "max", nom: "mode libre : additions et soustractions jusqu'à", choix: [10, 20, 50, 100, 1000].map((n) => [n, String(n)]) }] },
  { id: "horloge", nom: "Horloge", icone: picto("clock-3"), couleur: "#c9ecd4", desc: "Lire l'heure, placer les aiguilles, durées", mount: horloge },
  { id: "cadre", nom: "Cadre de dix", icone: picto("list-ordered"), couleur: "#ffd7bf", desc: "Jetons à placer", mount: cadre },
  { id: "droite", nom: "Droite graduée", icone: picto("ruler"), couleur: "#d7ccff", desc: "Graduations, nombres cachés", mount: droite },
  { id: "fractions", nom: "Barres de fractions", icone: picto("square-split-horizontal"), couleur: "#ffd0dc", desc: "Comparer des fractions", mount: fractions },
  { id: "pendu", nom: "Le pendu", icone: picto("type"), couleur: "#ffe3a3", desc: "Faire deviner un mot", mount: pendu,
    reglages: [{ cle: "mot", nom: "mot à faire deviner", texte: 30, secret: true }, { cle: "indice", nom: "indice", texte: 120, secret: true }] },
  { id: "ardoise", nom: "Ardoise", icone: picto("pencil"), couleur: "#c9ecd4", desc: "Dessiner, écrire sur Seyès", mount: ardoise },
];
