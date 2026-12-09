// PDF téléchargé directement, sans passer par la fenêtre d'impression du navigateur.
// Chaque feuille A4 (.page, portrait ou paysage) est photographiée (html-to-image, chargé à la demande)
// puis rangée dans un PDF minimal : une image JPEG par page. Le texte n'est pas sélectionnable,
// mais le rendu est identique à l'aperçu, à ~250 points par pouce.

let chargement = null;
function chargerHtmlToImage() {
  if (window.htmlToImage) return Promise.resolve(window.htmlToImage);
  return (chargement ??= new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = new URL("./vendor/html-to-image.js", import.meta.url).href;
    s.onload = () => ok(window.htmlToImage);
    s.onerror = () => { chargement = null; ko(new Error("Module PDF introuvable (hors ligne ?)")); };
    document.head.append(s);
  }));
}

// Polices de l'app (css/polices.css, fichiers dans fonts/) : html-to-image ne sait pas les retrouver seul.
// On intègre en data: URL les fichiers des polices utilisées par les pages (Andika et Nunito toujours,
// celles des fiches) ; v0.196 : n'importe quelle police de l'app (documents rédigés : Atkinson, Fredoka…).
const policesCSS = {};
async function polices(familles = []) {
  const voulues = [...new Set(["Andika", "Nunito", ...familles])].sort(), cle = voulues.join("|");
  return (policesCSS[cle] ??= (async () => {
    const url = new URL("../css/polices.css", import.meta.url);
    const css = await (await fetch(url)).text();
    const blocs = (css.match(/@font-face\s*{[^}]*}/g) ?? []).filter((b) => voulues.includes((b.match(/font-family:\s*'([^']+)'/) ?? [])[1]));
    const enData = async (u) => {
      const b = await (await fetch(u)).blob();
      return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
    };
    const out = [];
    for (const b of blocs) {
      const m = b.match(/url\(([^)]+)\)/);
      out.push(m ? b.replace(m[1], await enData(new URL(m[1], url))) : b);
    }
    return out.join("\n");
  })().catch(() => { delete policesCSS[cle]; return null; }));
}

const enc = new TextEncoder();
// Assemble le fichier PDF : catalogue, pages, et pour chaque page son image et son flux de dessin.
function construirePDF(images) {
  const parts = [], offsets = [];
  let taille = 0;
  const push = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); taille += b.length; };
  const obj = (n, corps) => { offsets[n] = taille; push(`${n} 0 obj\n`); corps(); push("\nendobj\n"); };
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const n = images.length, kids = images.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  images.forEach((im, i) => {
    const p = 3 + i * 3, w = im.paysage ? 841.89 : 595.28, h = im.paysage ? 595.28 : 841.89;
    obj(p, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im${i} ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`));
    const dessin = `q ${w} 0 0 ${h} 0 0 cm /Im${i} Do Q`;
    obj(p + 1, () => push(`<< /Length ${dessin.length} >>\nstream\n${dessin}\nendstream`));
    obj(p + 2, () => { push(`<< /Type /XObject /Subtype /Image /Width ${im.l} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jpeg.length} >>\nstream\n`); push(im.jpeg); push("\nendstream"); });
  });
  const xref = taille, total = 3 + n * 3;
  push(`xref\n0 ${total}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

// pages : éléments .page (même mis à l'échelle dans un aperçu : la transformation est ignorée).
// Les dessins SVG colorés par des classes CSS (ex. lignage Seyès des frises) sortaient noirs : la copie
// d'html-to-image perd ces règles. On écrit leurs couleurs calculées directement sur les éléments.
function figerSvg(racine) {
  for (const n of racine.querySelectorAll("svg *")) {
    const s = getComputedStyle(n);
    for (const k of ["fill", "stroke", "stroke-width", "opacity", "fill-opacity", "stroke-opacity", "stroke-dasharray"]) n.style.setProperty(k, s.getPropertyValue(k));
  }
  for (const n of racine.querySelectorAll("svg")) { const s = getComputedStyle(n); if (s.backgroundColor) n.style.backgroundColor = s.backgroundColor; }
}
export async function pagesEnPDF(pages, nomFichier, progres = () => {}) {
  const lib = await chargerHtmlToImage();
  const familles = new Set();
  for (const p of pages) for (const e of [p, ...p.querySelectorAll("*")]) for (const f of getComputedStyle(e).fontFamily.split(",")) familles.add(f.trim().replace(/^["']|["']$/g, ""));
  const fontEmbedCSS = await polices([...familles]); // null : polices inaccessibles, police de secours
  const images = [];
  for (const [i, el] of [...pages].entries()) {
    progres(i, pages.length);
    figerSvg(el);
    const l = el.offsetWidth, h = el.offsetHeight;
    const canvas = await lib.toCanvas(el, {
      pixelRatio: 3300 / Math.max(l, h), // ~280 ppp sur le grand côté d'une A4
      width: l, height: h, backgroundColor: "#fff",
      ...(fontEmbedCSS == null ? { skipFonts: true } : { fontEmbedCSS }),
      style: { transform: "none", margin: "0", boxShadow: "none", borderRadius: "0" },
    });
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.9));
    images.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), l: canvas.width, h: canvas.height, paysage: l > h });
  }
  const pdf = construirePDF(images);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(pdf);
  a.download = `${nomPropre(nomFichier)}.pdf`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return pdf;
}
// Nom de fichier en ASCII : certains navigateurs remplacent un nom accentué par « download ».
export const nomPropre = (s) => (String(s || "BagaSchool").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[·•–—]/g, "-").replace(/[^\x20-\x7e]/g, "").replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 90) || "BagaSchool");
