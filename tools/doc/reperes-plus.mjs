// Repères avec plus de choix que lib.mjs : coin "bas" et décalage en px CSS.
// Chaque entrée : "sélecteur" ou [sélecteur, coin, dx, dy]. coin : gauche | droite | haut | bas | centre.
export async function repsHTML2(page, sels, { clip } = {}) {
  const vp = page.viewportSize();
  const z = clip || { x: 0, y: 0, width: vp.width, height: vp.height };
  const out = [];
  for (const [k, e] of sels.entries()) {
    const [s, coin = "gauche", dx = 0, dy = 0] = Array.isArray(e) ? e : [e];
    const b = await page.locator(s).first().boundingBox({ timeout: 2000 }).catch(() => null);
    if (!b) { out.push(`<!-- introuvable : ${s} -->`); continue; }
    let x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (coin === "gauche") x = b.x - 4; if (coin === "droite") x = b.x + b.width + 4;
    if (coin === "haut") y = b.y - 4; if (coin === "bas") y = b.y + b.height + 18;
    x += dx; y += dy;
    out.push(`<b class="rep" style="--x:${((x - z.x) / z.width * 100).toFixed(1)}%;--y:${((y - z.y) / z.height * 100).toFixed(1)}%">${k + 1}</b>`);
  }
  return out.join("\n");
}
