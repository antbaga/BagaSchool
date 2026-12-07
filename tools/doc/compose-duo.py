"""Montage « ordinateur + téléphone » côte à côte (vidéo de la télécommande, voir videos/telecommande.mjs).
Entrée : un job JSON avec les images des deux screencasts (même horloge), les légendes, les cartes de titre.
Sortie : H.264 1600x900, 30 i/s, sans son, et une affiche WebP."""
import json
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter

job = json.load(open(sys.argv[1]))
W, H, FPS = 1600, 900, 30
pc, tel = job["pc"], job["tel"]
t0 = min(pc[0]["t"], tel[0]["t"])
for f in pc + tel:
    f["t"] -= t0
debut_live, fin_live = job["debut"] - t0, job["fin"] - t0
legs = job["leg"]
for l in legs:
    l["t"] -= t0
    l["img"] = Image.open(l["file"]).convert("RGBA") if l["file"] else None
titres = [Image.open(f).convert("RGB") for f in job["titres"]]  # [début, fin]
TITRE = job.get("titre_duree", 2.6)

# Décor : fond crème, un écran d'ordinateur à gauche, un téléphone à droite.
fond = Image.new("RGB", (W, H), (255, 247, 239))
halo = Image.new("L", (W, H), 0)
ImageDraw.Draw(halo).ellipse((200, -200, 1500, 900), fill=255)
fond.paste(Image.new("RGB", (W, H), (236, 233, 255)), (0, 0), halo.filter(ImageFilter.GaussianBlur(180)))
PCW = 1090
pc_ecran = (PCW, round(PCW * 9 / 16))
pcx, pcy = 50, 120
TELH = 780
tel_ecran = (round((TELH - 24) * 390 / 844), TELH - 24)
telx, tely = 1230, 50
ombre = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(ombre)
d.rounded_rectangle((pcx + 10, pcy + 30, pcx + PCW + 14, pcy + pc_ecran[1] + 34), 26, fill=110)
d.rounded_rectangle((telx + 8, tely + 26, telx + tel_ecran[0] + 16, tely + TELH + 8), 50, fill=110)
fond.paste(Image.new("RGB", (W, H), (59, 51, 85)), (0, 0), ombre.filter(ImageFilter.GaussianBlur(26)))
d = ImageDraw.Draw(fond)
d.rounded_rectangle((pcx - 12, pcy - 12, pcx + PCW + 12, pcy + pc_ecran[1] + 12), 26, fill=(35, 29, 56))
d.rounded_rectangle((pcx + PCW / 2 - 90, pcy + pc_ecran[1] + 12, pcx + PCW / 2 + 90, pcy + pc_ecran[1] + 40), 6, fill=(35, 29, 56))
d.rounded_rectangle((telx - 12, tely - 12, telx + tel_ecran[0] + 12, tely + TELH - 12), 52, fill=(35, 29, 56))
m_pc = Image.new("L", pc_ecran, 0)
ImageDraw.Draw(m_pc).rounded_rectangle((0, 0, *pc_ecran), 14, fill=255)
m_tel = Image.new("L", tel_ecran, 0)
ImageDraw.Draw(m_tel).rounded_rectangle((0, 0, *tel_ecran), 42, fill=255)

proc = subprocess.Popen(
    ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
     "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", job["out"]],
    stdin=subprocess.PIPE)


class Lecteur:
    def __init__(self, frames, taille):
        self.f, self.j, self.taille, self.cle, self.img = frames, 0, taille, None, None

    def a(self, t):
        while self.j + 1 < len(self.f) and self.f[self.j + 1]["t"] <= t:
            self.j += 1
        k = self.f[self.j]["file"]
        if k != self.cle:
            self.cle, self.img = k, Image.open(k).convert("RGB").resize(self.taille, Image.LANCZOS)
        return self.img


lp, lt = Lecteur(pc, pc_ecran), Lecteur(tel, tel_ecran)
poster, poster_t = None, job["poster_t"] - t0


def ecrire(img):
    proc.stdin.write(img.tobytes())


def carte(img, n):
    for i in range(n):
        a = min(1.0, i / 8)
        ecrire(Image.blend(fond, img, a) if a < 1 else img)


carte(titres[0], int(TITRE * FPS))
n = int((fin_live - debut_live) * FPS)
dernier = None
for i in range(n):
    t = debut_live + i / FPS
    img = fond.copy()
    img.paste(lp.a(t), (pcx, pcy), m_pc)
    img.paste(lt.a(t), (telx, tely), m_tel)
    for k, l in enumerate(legs):
        if l["img"] is None or t < l["t"]:
            continue
        fin = legs[k + 1]["t"] if k + 1 < len(legs) else 1e9
        if t > fin + 0.25:
            continue
        a = 1 - (1 - min(1.0, (t - l["t"]) / 0.3)) ** 3
        if t > fin:
            a = min(a, 1 - (t - fin) / 0.25)
        im = l["img"]
        if a < 1:
            im = im.copy()
            im.putalpha(im.getchannel("A").point(lambda v: int(v * max(0.0, a))))
        img.paste(im, ((W - im.width) // 2, H - im.height - 18 + int((1 - a) * 24)), im)
    if poster is None and poster_t is not None and t >= poster_t:
        poster = img.copy()
    ecrire(img)
    dernier = img
carte(titres[1], int(TITRE * FPS))
proc.stdin.close()
proc.wait()
(poster or dernier).save(job["poster"], "WEBP", quality=80, method=6)
print(f"{job['out']} : {TITRE * 2 + (fin_live - debut_live):.1f} s")
