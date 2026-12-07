"""Montage d'une vidéo de la documentation à partir des images du screencast (voir lib.mjs).
Applique les mouvements de caméra (zooms adoucis), ou place l'écran dans un téléphone (cadre "tel"),
puis encode en H.264 1600x900, 30 i/s, sans son. Écrit aussi une affiche WebP."""
import json
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter

job = json.load(open(sys.argv[1]))
frames, cams, vp, cadre = job["frames"], job["cams"], job["vp"], job["cadre"]
legs = job.get("leg", [])
for l in legs:
    l["img"] = Image.open(l["file"]).convert("RGBA") if l["file"] else None
W, H, FPS = 1600, 900, 30
if not frames:
    sys.exit("aucune image")
duree = frames[-1]["t"] + 0.4


def ease(k):
    return 4 * k * k * k if k < 0.5 else 1 - (-2 * k + 2) ** 3 / 2


def camera(t):
    etat = (vp["width"] / 2, vp["height"] / 2, vp["width"])
    for c in cams:
        if t < c["t"]:
            break
        k = min(1.0, (t - c["t"]) / max(c["dur"], 0.01))
        e = ease(k)
        cible = (c["cx"], c["cy"], c["w"])
        etat = tuple(a + (b - a) * e for a, b in zip(etat, cible))
    return etat


# Fond et cadre du mode téléphone, préparés une fois.
fond_tel = None
if cadre == "tel":
    fond_tel = Image.new("RGB", (W, H), (255, 247, 239))
    d = ImageDraw.Draw(fond_tel)
    halo = Image.new("L", (W, H), 0)
    ImageDraw.Draw(halo).ellipse((W / 2 - 520, H / 2 - 380, W / 2 + 520, H / 2 + 520), fill=255)
    halo = halo.filter(ImageFilter.GaussianBlur(160))
    fond_tel.paste(Image.new("RGB", (W, H), (230, 226, 255)), (0, 0), halo)
    TEL_H = 860
    ecran_h = TEL_H - 28
    ecran_w = round(ecran_h * vp["width"] / vp["height"])
    tel_w = ecran_w + 28
    tx, ty = (W - tel_w) // 2, (H - TEL_H) // 2
    ombre = Image.new("L", (W, H), 0)
    ImageDraw.Draw(ombre).rounded_rectangle((tx + 10, ty + 30, tx + tel_w - 10, ty + TEL_H + 10), 60, fill=110)
    ombre = ombre.filter(ImageFilter.GaussianBlur(28))
    fond_tel.paste(Image.new("RGB", (W, H), (59, 51, 85)), (0, 0), ombre)
    ImageDraw.Draw(fond_tel).rounded_rectangle((tx, ty, tx + tel_w, ty + TEL_H), 62, fill=(35, 29, 56))
    masque = Image.new("L", (ecran_w, ecran_h), 0)
    ImageDraw.Draw(masque).rounded_rectangle((0, 0, ecran_w, ecran_h), 50, fill=255)

proc = subprocess.Popen(
    ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
     "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", job["out"]],
    stdin=subprocess.PIPE)

n = int(duree * FPS)
j = 0
cache = {}
poster_t = job.get("poster_t", duree * 0.4)
poster = None
for i in range(n):
    t = i / FPS
    while j + 1 < len(frames) and frames[j + 1]["t"] <= t:
        j += 1
    f = frames[j]["file"]
    if f not in cache:
        cache.clear()
        cache[f] = Image.open(f).convert("RGB")
    src = cache[f]
    if cadre == "tel":
        img = fond_tel.copy()
        ecr = src.resize((ecran_w, ecran_h), Image.LANCZOS)
        img.paste(ecr, (tx + 14, ty + 14), masque)
    else:
        sx = src.width / vp["width"]
        cx, cy, w = camera(t)
        h = w * vp["height"] / vp["width"]
        x0 = min(max(cx - w / 2, 0), vp["width"] - w)
        y0 = min(max(cy - h / 2, 0), vp["height"] - h)
        box = (x0 * sx, y0 * sx, (x0 + w) * sx, (y0 + h) * sx)
        img = src.resize((W, H), Image.LANCZOS, box=box, reducing_gap=None)
    # Légendes : glissent depuis le bas, s'effacent quand la suivante arrive.
    for k, l in enumerate(legs):
        if l["img"] is None or t < l["t"]:
            continue
        fin = legs[k + 1]["t"] if k + 1 < len(legs) else 1e9
        if t > fin + 0.25:
            continue
        a = min(1.0, (t - l["t"]) / 0.3)
        a = 1 - (1 - a) ** 3
        if t > fin:
            a = min(a, 1 - (t - fin) / 0.25)
        im = l["img"]
        if a < 1:
            im = im.copy()
            im.putalpha(im.getchannel("A").point(lambda v: int(v * max(0.0, a))))
        x = (W - im.width) // 2
        y = H - im.height - 26 + int((1 - a) * 24)
        img.paste(im, (x, y), im)
    if poster is None and t >= poster_t:
        poster = img.copy()
    proc.stdin.write(img.tobytes())
proc.stdin.close()
proc.wait()
(poster or img).save(job["poster"], "WEBP", quality=80, method=6)
print(f"{job['out']} : {duree:.1f} s, {len(frames)} images source")
