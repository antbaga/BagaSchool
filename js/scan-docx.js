// Numériser un document (v0.78) : export Word (.docx) du document modifiable, fabriqué sur l'appareil.
// Un .docx est un zip de fichiers XML : on l'écrit à la main (zip sans compression), sans bibliothèque.
// Pris en charge : titres 1 à 3, paragraphes (alignement), gras / italique / souligné, listes à puces et numérotées
// (un niveau d'imbrication), tableaux (cellules fusionnées en largeur), colonnes (tableau sans bordure),
// lignes d'écriture, « Prénom … Date … » (tabulation à droite), images, sauts de page.

// ---------- zip (méthode « stockée ») ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zip(fichiers) { // [{ nom, data: Uint8Array | string }]
  const enc = new TextEncoder(), parts = [], central = [];
  let off = 0;
  for (const f of fichiers) {
    const nom = enc.encode(f.nom), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
    h.setUint16(26, nom.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nom, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, nom.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nom);
    off += 30 + nom.length + data.length;
  }
  const taille = central.reduce((s, p) => s + p.length, 0), fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, fichiers.length, true); fin.setUint16(10, fichiers.length, true); fin.setUint32(12, taille, true); fin.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(fin.buffer)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}

// ---------- document ----------
// Couleur d'un élément (style="color:…" ou <font color>) en hexadécimal Word, ou null.
function couleurDe(el) {
  const v = el.style?.color || el.getAttribute?.("color") || "";
  if (!v) return null;
  let m = v.match(/^#([0-9a-f]{6})$/i); if (m) return m[1].toUpperCase();
  m = v.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i); if (m) return (m[1] + m[1] + m[2] + m[2] + m[3] + m[3]).toUpperCase();
  m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); if (m) return [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, "0")).join("").toUpperCase();
  return null;
}
// Couleur CSS (#rrggbb ou rgb(...)) → RRGGBB pour Word.
const hexDe = (c) => {
  if (!c) return null;
  const h = c.match(/#([0-9a-f]{6})/i); if (h) return h[1].toUpperCase();
  const r = c.match(/rgb\((\d+),\s*(\d+),\s*(\d+)/); return r ? [r[1], r[2], r[3]].map((v) => (+v).toString(16).padStart(2, "0")).join("").toUpperCase() : null;
};
const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const LARGEUR_TEXTE = 9638; // twips : A4 moins 2 cm de marge de chaque côté
const EMU_TEXTE = 6120000;
export const POLICES_WORD = { classique: "Arial", ecole: "Andika", cursive: "Marelle", baton: "Marelle Baton", lisible: "Atkinson Hyperlegible", lexend: "Lexend", dys: "OpenDyslexic", arrondie: "Fredoka", nunito: "Nunito", quicksand: "Quicksand", grandstander: "Grandstander", comic: "Comic Neue", playpen: "Playpen Sans", patrick: "Patrick Hand", delius: "Delius", shortstack: "Short Stack", lato: "Lato", livre: "Georgia" };

async function tailleImage(src) {
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => ok({ w: 1, h: 1 }); i.src = src; });
}
// data: décodé à la main (la politique de sécurité de l'app interdit fetch sur data:).
const versOctets = async (src) => {
  if (src.startsWith("data:")) { const b = atob(src.slice(src.indexOf(",") + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  return new Uint8Array(await (await fetch(src)).arrayBuffer());
};

// racine : élément contenant le document (on le parcourt, on ne le modifie pas). opts : { titre, police, taille (pt) }.
export async function versDocx(racine, { titre = "Document", police = "classique", taille = 12 } = {}) {
  const images = [], numeros = []; // numeros : { abs, start }
  let idDessin = 1;
  const imgIndex = async (img, pct) => {
    const src = img.getAttribute("src") || "";
    if (!/^(data:|blob:)/.test(src)) return null;
    const { w, h } = await tailleImage(src), data = await versOctets(src);
    const png = /^data:image\/png/.test(src) || (data[0] === 0x89 && data[1] === 0x50);
    const n = images.length + 1;
    images.push({ nom: `image${n}.${png ? "png" : "jpeg"}`, data, rid: `rIdImg${n}` });
    const cx = Math.round(EMU_TEXTE * Math.min(1, pct / 100)), cy = Math.round(cx * (h / Math.max(1, w)));
    return { rid: `rIdImg${n}`, cx, cy };
  };
  const dessin = ({ rid, cx, cy }) => {
    const id = idDessin++;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Image ${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="image${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  };

  // Texte en ligne → runs.
  const runs = async (noeud, st = {}) => {
    let out = "";
    for (const n of noeud.childNodes) {
      if (n.nodeType === 3) {
        const t = n.nodeValue.replace(/\s+/g, " ");
        if (!t) continue;
        const rpr = `${st.b ? "<w:b/>" : ""}${st.i ? "<w:i/>" : ""}${st.c ? `<w:color w:val="${st.c}"/>` : ""}${st.u ? '<w:u w:val="single"/>' : ""}${st.sup ? '<w:vertAlign w:val="superscript"/>' : ""}`;
        out += `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ""}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
      } else if (n.nodeType === 1) {
        const tag = n.tagName.toLowerCase();
        if (tag === "br") out += "<w:r><w:br/></w:r>";
        else if (tag === "img") { const im = await imgIndex(n, 30); if (im) out += dessin(im); }
        else if (/^(ul|ol|table|figure|p|h[1-6]|div|hr)$/.test(tag)) continue; // blocs traités ailleurs
        else out += await runs(n, { b: st.b || tag === "b" || tag === "strong" || /font-weight:\s*(bold|[6-9]00)/.test(n.getAttribute("style") || ""), i: st.i || tag === "i" || tag === "em", u: st.u || tag === "u", c: couleurDe(n) || st.c, sup: st.sup || tag === "sup" });
      }
    }
    return out;
  };
  const jc = (el) => { const a = el.style?.textAlign; return a === "center" ? "center" : a === "right" ? "right" : a === "justify" ? "both" : ""; };
  const para = (contenu, { style = "", align = "", extra = "" } = {}) => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${extra}${align ? `<w:jc w:val="${align}"/>` : ""}</w:pPr>${contenu}</w:p>`;

  const blocs = async (noeud, ctx = {}) => {
    let out = "", enLigne = [];
    const viderLigne = async () => {
      if (!enLigne.length) return;
      const tmp = document.createElement("div"); enLigne.forEach((n) => tmp.append(n.cloneNode(true)));
      const r = await runs(tmp, ctx.gras ? { b: true } : {});
      if (r.replace(/<[^>]+>/g, "").trim() || /w:drawing/.test(r)) out += para(r);
      enLigne = [];
    };
    for (const n of noeud.childNodes) {
      if (n.nodeType === 3 || (n.nodeType === 1 && !/^(UL|OL|TABLE|FIGURE|P|H1|H2|H3|H4|DIV|HR|LI)$/.test(n.tagName))) { enLigne.push(n); continue; }
      // (une couleur posée sur un bloc s'applique à son texte)
      if (n.nodeType !== 1) continue;
      await viderLigne();
      const tag = n.tagName.toLowerCase();
      // Bandeau (texte clair sur fond de couleur) : paragraphe ombré, texte blanc.
      const fond = n.classList?.contains("sc-bandeau") ? hexDe(n.style.background || n.style.backgroundColor) : null;
      const ombre = fond ? `<w:shd w:val="clear" w:color="auto" w:fill="${fond}"/>` : "";
      if (/^h[1-4]$/.test(tag)) out += para(await runs(n, { c: fond ? "FFFFFF" : couleurDe(n) }), { style: `Titre${Math.min(3, +tag[1])}`, align: jc(n), extra: ombre });
      else if (tag === "div" && n.classList.contains("sc-encadre")) {
        // Encadré : tableau d'une case avec bordure.
        // Largeur de la colonne qui le contient ; pointillés ; hauteur minimale gardée (place pour calculer).
        const lw = ctx.largeur || LARGEUR_TEXTE, trait = n.classList.contains("sc-pointille") ? "dashed" : "single";
        const em = parseFloat(n.style.minHeight) || 0, haut = em ? `<w:trPr><w:trHeight w:val="${Math.round(em * taille * 20)}" w:hRule="atLeast"/></w:trPr>` : "";
        out += `<w:tbl><w:tblPr><w:tblW w:w="${lw}" w:type="dxa"/><w:tblBorders>${["top", "left", "bottom", "right"].map((b) => `<w:${b} w:val="${trait}" w:sz="10" w:space="0" w:color="333333"/>`).join("")}</w:tblBorders><w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${lw}"/></w:tblGrid><w:tr>${haut}<w:tc><w:tcPr><w:tcW w:w="${lw}" w:type="dxa"/></w:tcPr>${(await blocs(n, { largeur: lw - 280 })) || "<w:p/>"}</w:tc></w:tr></w:tbl><w:p/>`;
      }
      else if (tag === "p") {
        if (n.classList.contains("sc-ligne")) {
          const r = await runs(n);
          out += para(r, { extra: `<w:pBdr><w:bottom w:val="${n.classList.contains("sc-pointille") ? "dotted" : "single"}" w:sz="6" w:space="1" w:color="555555"/></w:pBdr><w:spacing w:before="200" w:after="0" w:line="360" w:lineRule="auto"/>` });
        } else if (n.classList.contains("sc-deux") && n.children.length >= 2) {
          const [g, ...d] = [...n.children];
          let r = await runs(g); r += "<w:r><w:tab/></w:r>"; for (const s of d) r += await runs(s);
          out += para(r, { extra: `<w:tabs><w:tab w:val="right" w:pos="${LARGEUR_TEXTE}"/></w:tabs>` });
        } else out += para(await runs(n, { b: !!ctx.gras, c: fond ? "FFFFFF" : couleurDe(n) }), { align: jc(n), extra: ombre });
      } else if (tag === "ul" || tag === "ol") out += await liste(n, 0);
      else if (tag === "table") out += await tableau(n);
      else if (tag === "figure") {
        const img = n.querySelector("img"), pct = parseFloat(n.style.width) || 50;
        const im = img && (await imgIndex(img, pct));
        if (im) out += para(dessin(im), { align: n.classList.contains("sc-droite") ? "right" : n.classList.contains("sc-gauche") ? "left" : "center" });
      } else if (tag === "hr") out += `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
      else if (tag === "div" && n.classList.contains("sc-cols")) {
        const cols = [...n.children].filter((c) => c.classList.contains("sc-col")), lw = Math.floor(LARGEUR_TEXTE / Math.max(1, cols.length));
        let cells = "";
        for (const c of cols) cells += `<w:tc><w:tcPr><w:tcW w:w="${lw}" w:type="dxa"/></w:tcPr>${(await blocs(c, { largeur: lw - 280 })) || "<w:p/>"}</w:tc>`;
        out += `<w:tbl><w:tblPr><w:tblW w:w="${LARGEUR_TEXTE}" w:type="dxa"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="280" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(() => `<w:gridCol w:w="${lw}"/>`).join("")}</w:tblGrid><w:tr>${cells}</w:tr></w:tbl><w:p/>`;
      } else out += await blocs(n, ctx); // div ou autre conteneur
    }
    await viderLigne();
    return out;
  };
  const liste = async (el, niveau) => {
    const ol = el.tagName === "OL", type = (el.getAttribute("type") || "1");
    const abs = !ol ? 0 : type === "a" ? 2 : type === "A" ? 3 : type === "I" ? 4 : 1;
    numeros.push({ abs, start: parseInt(el.getAttribute("start") || "1", 10) || 1 });
    const num = numeros.length;
    let out = "";
    for (const li of el.children) {
      if (li.tagName !== "LI") continue;
      const sous = [...li.children].filter((c) => c.tagName === "UL" || c.tagName === "OL");
      const tmp = li.cloneNode(true); tmp.querySelectorAll("ul,ol").forEach((s) => s.remove());
      out += para(await runs(tmp), { extra: `<w:numPr><w:ilvl w:val="${Math.min(niveau, 1)}"/><w:numId w:val="${num}"/></w:numPr>`, align: jc(li) });
      for (const s of sous) out += await liste(s, niveau + 1);
    }
    return out;
  };
  const tableau = async (el) => {
    const lignes = [...el.querySelectorAll(":scope > tbody > tr, :scope > thead > tr, :scope > tr")];
    const nc = Math.max(1, ...lignes.map((tr) => [...tr.children].reduce((s, c) => s + (parseInt(c.getAttribute("colspan") || "1", 10) || 1), 0)));
    const lw = Math.floor(LARGEUR_TEXTE / nc);
    const sansBord = el.classList.contains("sc-grille"); // ligne de formulaire : tableau sans bordure
    let out = `<w:tbl><w:tblPr><w:tblStyle w:val="Grille"/><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((b) => sansBord ? `<w:${b} w:val="nil"/>` : `<w:${b} w:val="single" w:sz="6" w:space="0" w:color="333333"/>`).join("")}</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${Array.from({ length: nc }, () => `<w:gridCol w:w="${lw}"/>`).join("")}</w:tblGrid>`;
    for (const tr of lignes) {
      out += "<w:tr>";
      for (const c of tr.children) {
        const span = parseInt(c.getAttribute("colspan") || "1", 10) || 1;
        const contenu = await blocs(c, { gras: c.tagName === "TH" });
        out += `<w:tc><w:tcPr><w:tcW w:w="${lw * span}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ""}</w:tcPr>${contenu || "<w:p/>"}</w:tc>`;
      }
      out += "</w:tr>";
    }
    return out + "</w:tbl><w:p/>";
  };

  const corps = await blocs(racine);
  const fonte = POLICES_WORD[police] || "Arial", demi = Math.round(taille * 2);
  const NS = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"`;
  const document_ = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${corps}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const titreStyle = (n, k, sz) => `<w:style w:type="paragraph" w:styleId="Titre${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${k}" w:after="120"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/></w:rPr></w:style>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${fonte}" w:hAnsi="${fonte}" w:cs="${fonte}" w:eastAsia="${fonte}"/><w:sz w:val="${demi}"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${titreStyle(1, 240, Math.round(demi * 1.75))}${titreStyle(2, 240, Math.round(demi * 1.35))}${titreStyle(3, 200, Math.round(demi * 1.12))}<w:style w:type="table" w:styleId="Grille"><w:name w:val="Table Grid"/><w:pPr><w:spacing w:after="0"/></w:pPr></w:style></w:styles>`;
  const lvl = (i, fmt, txt, ind) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${txt}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${ind}" w:hanging="360"/></w:pPr>${fmt === "bullet" ? '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/></w:rPr>' : ""}</w:lvl>`;
  const absNums = [["bullet", "•"], ["decimal", "%1."], ["lowerLetter", "%1)"], ["upperLetter", "%1."], ["upperRoman", "%1."]]
    .map(([fmt, txt], k) => `<w:abstractNum w:abstractNumId="${k}"><w:multiLevelType w:val="hybridMultilevel"/>${lvl(0, fmt, txt, 720)}${lvl(1, fmt === "bullet" ? "bullet" : "lowerLetter", fmt === "bullet" ? "◦" : "%2)", 1440)}</w:abstractNum>`).join("");
  const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${absNums}${numeros.map((n, i) => `<w:num w:numId="${i + 1}"><w:abstractNumId w:val="${n.abs}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${n.start}"/></w:lvlOverride></w:num>`).join("")}</w:numbering>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>${images.map((im) => `<Relationship Id="${im.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${im.nom}"/>`).join("")}</Relationships>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const racineRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(titre)}</dc:title><dc:creator>BagaSchool</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`;
  return zip([
    { nom: "[Content_Types].xml", data: types }, { nom: "_rels/.rels", data: racineRels }, { nom: "docProps/core.xml", data: core },
    { nom: "word/document.xml", data: document_ }, { nom: "word/styles.xml", data: styles }, { nom: "word/numbering.xml", data: numbering },
    { nom: "word/_rels/document.xml.rels", data: rels }, ...images.map((im) => ({ nom: `word/media/${im.nom}`, data: im.data })),
  ]);
}
