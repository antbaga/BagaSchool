// Données de l'outil « Sons et lettres » (js/sons.js). À relire par l'enseignante.
//
// Notation des mots (pour savoir s'ils sont déchiffrables et pour les afficher découpés) :
//   - syllabes écrites séparées par « - » : « la-p(in) »
//   - graphème de plusieurs lettres entre parenthèses : « (ch)a[t] »
//   - lettre muette entre crochets : « pe-ti[t] » ; le e final muet aussi : « lu-n[e] »
//   - graphème qui ne garde pas son son habituel : « {s:s_z} » (s qui chante [z]), « {c:c_s} », « {g:g_j} »
//   - une consonne doublée se coupe entre deux syllabes, comme à l'écrit : « pom-m[e] » (un seul son m) ;
//     « (mm) » dans une même syllabe compte aussi comme la consonne simple.
//   - « {e:e_è} » : e qui se prononce « è » devant deux consonnes (ser-pent).
// Sources lues (2026-11-29) : guide Eduscol « Pour enseigner la lecture et l'écriture au CP »
// (p. 24-25 : commencer par le graphème et les syllabes qu'on peut fabriquer avec les graphèmes connus,
// une seule relation à la fois, o avant au et eau) ; livret d'accompagnement CP 2025 (p. 6 : 12 à 15 CGP
// fin de période 1, 25 à 30 en milieu d'année ; p. 10 : compositions syllabiques C, V, CV, VC, CVC, CCV,
// encodage de syllabes et de mots, dictée de mots ; p. 11 : listes 100 % déchiffrables ; p. 12 : tableau
// de syllabes, mur sonore des CGP étudiées, synthèse vocale ; p. 15 : segmenter en syllabes, localiser
// un son, « J'entends / Je n'entends pas ») ; guide CE1 2019 (p. 12-16 : tableau des graphèmes
// contextuels ; p. 22 : listes analogiques pour mémoriser l'orthographe).

// ---------- LES CORRESPONDANCES GRAPHÈMES-PHONÈMES (CP) ----------
// Aucun document lu ne donne d'ordre officiel : l'ordre ci-dessous est une proposition qui suit les
// principes du guide CP (relations simples d'abord, consonnes qu'on peut prolonger tôt, une graphie
// principale avant les autres). Chaque classe suit son manuel : l'enseignante coche ses sons étudiés.
// t : v = voyelle (colonne du tableau de syllabes), c = consonne (ligne), x = ni l'un ni l'autre.
// ph : famille de son (pour « J'entends ») ; rep : mot-repère ; per : période proposée.
const C = (id, g, t, ph, rep, per) => ({ id, g, t, ph, rep, per });
export const CGP = [
  C("a", "a", "v", "a", "a-mi", 1), C("i", "i", "v", "i", "li[t]", 1), C("o", "o", "v", "o", "vé-lo", 1),
  C("u", "u", "v", "u", "lu-n[e]", 1), C("é", "é", "v", "é", "bé-bé", 1), C("l", "l", "c", "l", "li-(on)", 1),
  C("r", "r", "c", "r", "ra[t]", 1), C("m", "m", "c", "m", "mo-to", 1), C("s", "s", "c", "s", "sa[c]", 1),
  C("f", "f", "c", "f", "fu-{s:s_z}é[e]", 1), C("ch", "ch", "c", "ch", "(ch)a[t]", 1), C("e", "e", "v", "e", "(ch)e-val", 1),
  C("v", "v", "c", "v", "va-(ch)[e]", 1), C("j", "j", "c", "j", "ju-p[e]", 1),
  C("ou", "ou", "v", "ou", "l(ou)[p]", 2), C("n", "n", "c", "n", "ni[d]", 2), C("p", "p", "c", "p", "pa-pa", 2),
  C("t", "t", "c", "t", "tor-tu[e]", 2), C("on", "on", "v", "on", "b(on)-b(on)", 2), C("d", "d", "c", "d", "dé", 2),
  C("è", "è", "v", "è", "mè-r[e]", 2), C("b", "b", "c", "b", "bal-l(on)", 2), C("an", "an", "v", "an", "ma-m(an)", 2),
  C("c", "c", "c", "k", "ca-nar[d]", 2), C("oi", "oi", "v", "oi", "r(oi)", 2), C("ê", "ê", "v", "è", "tê-t[e]", 2),
  C("z", "z", "c", "z", "zè-br[e]", 2), C("y", "y", "v", "i", "sty-lo", 2), C("muet", "lettres muettes", "x", "", "pe-ti[t]", 2),
  C("in", "in", "v", "in", "la-p(in)", 3), C("eu", "eu", "v", "eu", "f(eu)", 3), C("g", "g", "c", "g", "ga-r[e]", 3),
  C("au", "au", "v", "o", "(au)-to", 3), C("en", "en", "v", "an", "d(en)[t]", 3), C("qu", "qu", "c", "k", "(qu)a-tr[e]", 3),
  C("ai", "ai", "v", "è", "l(ai)[t]", 3), C("eau", "eau", "v", "o", "ba-t(eau)", 3), C("gn", "gn", "c", "gn", "li-(gn)[e]", 3),
  C("er", "er", "v", "é", "ro-(ch)(er)", 3), C("ez", "ez", "v", "é", "n(ez)", 3), C("et", "et", "v", "è", "j(ou)-(et)", 3),
  C("s_z", "s (z)", "x", "z", "ro-{s:s_z}[e]", 3), C("k", "k", "c", "k", "ko-a-la", 3), C("ei", "ei", "v", "è", "r(ei)-n[e]", 3),
  C("c_s", "c (s)", "x", "s", "{c:c_s}e-ri-{s:s_z}[e]", 4), C("ç", "ç", "c", "s", "gar-(ç)(on)", 4), C("g_j", "g (j)", "x", "j", "{g:g_j}i-ra-f[e]", 4),
  C("ge", "ge", "c", "j", "pi-(ge)(on)", 4), C("gu", "gu", "c", "g", "(gu)i-ta-r[e]", 4), C("ill", "ill", "v", "ill", "f(ill)[e]", 4),
  C("ph", "ph", "c", "f", "(ph)o-to", 4), C("h", "h", "x", "", "[h]i-b(ou)", 4), C("am", "am", "v", "an", "l(am)-p[e]", 4),
  C("em", "em", "v", "an", "t(em)-pê-t[e]", 4), C("om", "om", "v", "on", "p(om)-pi(er)", 4), C("im", "im", "v", "in", "t(im)-br[e]", 4),
  C("ain", "ain", "v", "in", "p(ain)", 4), C("ein", "ein", "v", "in", "p(ein)-tu-r[e]", 4), C("oin", "oin", "v", "oin", "p(oin)[t]", 4),
  C("e_è", "e (è)", "x", "è", "v{e:e_è}s-t[e]", 4),
];
// Sons cochés par défaut (une classe en fin de période 1 avec l'ordre proposé).
export const ETUDIES_DEFAUT = CGP.filter((c) => c.per === 1).map((c) => c.id);
// Familles de son : nom affiché aux élèves (sans alphabet phonétique) et mot-repère.
export const FAMILLES_SON = {
  a: "le son « a »", i: "le son « i »", o: "le son « o » de vélo", u: "le son « u »", "é": "le son « é »", e: "le son « e » de cheval",
  "è": "le son « è » de mère", ou: "le son « ou »", on: "le son « on »", an: "le son « an »", in: "le son « in »", oi: "le son « oi »",
  eu: "le son « eu »", l: "le son « l »", r: "le son « r »", m: "le son « m »", s: "le son « s » de sac", f: "le son « f »", ch: "le son « ch »",
  v: "le son « v »", j: "le son « j » de jupe", n: "le son « n »", p: "le son « p »", t: "le son « t »", d: "le son « d »", b: "le son « b »",
  k: "le son « k » de koala", z: "le son « z »", g: "le son « g » de gare", gn: "le son « gn »", ill: "le son « ill »", oin: "le son « oin »",
};

// ---------- BANQUE DE MOTS (CP, et révisions CE1) ----------
// Mots réguliers choisis pour être lus et écrits ; l'outil ne propose que ceux dont tous les sons sont cochés.
export const MOTS = `
a-mi a-mi[e] la-ma ra-m[e] mur lu-n[e] li[t] li-la[s] ma-mi[e] mi-di sa-la-d[e] si-ro[p] so-fa fa-ri-n[e] fu-mé[e]
sa-la-mi ma-r[e] da-m[e] la-m[e] li-m[e] mi-m[e] sa-lir fi-nir fil ra[t] ri[z] ri-r[e] li-r[e] mu-lo[t] vé-lo va-li-{s:s_z}[e]
va-(ch)[e] (ch)a[t] (ch)e-val (ch)e-mi-{s:s_z}[e] (ch)e-mi-né[e] ju-p[e] ju-do jo-li ru[e] ra-di[s] fé[e] ri-viè-r[e]
mo-to to-ma-t[e] pa-pa pi-p[e] pi-l[e] ta-pi[s] tor-tu[e] do-mi-no dé da-t[e] ni[d] na-vi-r[e] la-va-bo pa-ta-t[e] pi-ra-t[e]
tu-li-p[e] o-li-v[e] mi-mo-{s:s_z}a do-do lu-t(in) ma-te-la[s] ve-nir dor-mir mar-di sa-me-di nu-mé-ro é-co-l[e] é-lè-v[e]
é-pé[e] fu-{s:s_z}é[e] su-cr[e] ta-bl[e] li-vr[e] ar-br[e] por-t[e] car-t[e] bé-bé ba-l(ai) bal-l(on) ba-na-n[e] ro-b[e]
bol bul-l[e] ca-fé cu-b[e] ca-nar[d] co-(ch)(on) (ch)o-co-la[t] mè-r[e] pè-r[e] frè-r[e] (ch)è-vr[e] flè-(ch)[e] zè-br[e]
tê-t[e] fê-t[e] rê-v[e] fo-rê[t] fe-nê-tr[e] pom-m[e] l(ou)[p] p(ou)-l[e] r(ou)[e] s(ou)-p[e] t(ou)r f(ou)r
(ou)r[s] b(ou)-(ch)[e] m(ou)-(ch)[e] d(ou)-(ch)[e] m(ou)s-ta-(ch)[e] f(ou)r-mi s(ou)-ri[s] j(ou)r-nal m(ou)-t(on)
b(on)-b(on) p(on)[t] me-l(on) sa-v(on) li-(on) vi-o-l(on) a-vi-(on) dra-g(on) ma-m(an) b(an)[c] p(an)-ta-l(on)
(ch)(an)-s(on) di-m(an)-(ch)[e] é-lé-(ph)(an)[t] (en)-f(an)[t] d(en)[t] v(en)[t] t(en)-t[e] s{e:e_è}r-p(en)[t] l(am)-p[e]
j(am)-b[e] t(em)-pê-t[e] la-p(in) sa-p(in) jar-d(in) m(ou)-l(in) ma-t(in) t(im)-br[e] p(ain) m(ain) tr(ain) se-m(ai)-n[e]
l(ai)-n[e] l(ai)[t] fr(ai)-{s:s_z}[e] (ch)(ai)-{s:s_z}[e] m(ai)-{s:s_z}(on) p(ein)-tu-r[e] r(oi) p(oi)s-s(on) é-t(oi)-l[e]
(oi)-{s:s_z}(eau) v(oi)-tu-r[e] n(oi)r s(oi)r m(ou)-(ch)(oi)r b(oi)[s] f(eu) j(eu) (ch)e-v(eu) fl(eu)r bl(eu) p(eu)r
b(eu)r-r[e] (au)-to j(au)-n[e] t(au)-p[e] (ch)(au)[d] s(au)-{c:c_s}[e] é-p(au)-l[e] s(au)-t(er) ba-t(eau) ca-d(eau)
(ch)a-p(eau) s(eau) ri-d(eau) mar-t(eau) m(an)-t(eau) m(oi)-n(eau) a-(gn)(eau) n(ei)-{g:g_j}[e] r(ei)-n[e] ba-l(ei)-n[e]
tr(ei)-z[e] s(ei)-z[e] p(ei)-(gn)[e] j(ou)-(et) p(ou)-l(et) car-n(et) bon-n(et) ro-bi-n(et) na-v(et) ro-(ch)(er)
pa-ni(er) f{e:e_è}r-mi(er) pom-mi(er) p(om)-pi(er) ra-m(er) j(ou)-(er) (ch)(an)-t(er) n(ez) (ch)(ez) as-s(ez) n(om)-br[e]
(om)-br[e] {c:c_s}e-ri-{s:s_z}[e] {c:c_s}i-tr(on) {c:c_s}i-né-ma {c:c_s}i-ga-l[e] gla-{c:c_s}[e] gar-(ç)(on) le-(ç)(on)
gla-(ç)(on) ma-(ç)(on) re-(ç)u {g:g_j}i-ra-f[e] {g:g_j}i-l(et) ma-{g:g_j}i[e] b(ou)-{g:g_j}i[e] pi-(ge)(on) (gu)i-ta-r[e]
(gu)ê-p[e] ba-(gu)[e] va-(gu)[e] ga-r[e] gom-m[e] lé-gu-m[e] fi-gu-r[e] ti-gr[e] go-r(ill)[e] gre-n(ou)(ill)[e]
co-(qu)(ill)[e] mas-(qu)[e] (qu)a-tr[e] ko-a-la li-(gn)[e] m(on)-ta-(gn)[e] (ch)(am)-pi-(gn)(on) a-r(ai)-(gn)é[e] f(ill)[e]
b(ill)[e] (qu)(ill)[e] pa-p(ill)(on) (ch)e-n(ill)[e] (ph)a-r[e] (ph)o-to d(au)-(ph)(in) al-(ph)a-b(et) (ph)o-(qu)[e]
[h]é-ris-s(on) [h]a-(ch)[e] [h]a-bi[t] [h]i-b(ou) p(oin)[t] lé-zar[d] ro-{s:s_z}[e] va-{s:s_z}[e] c(ou)-{s:s_z}(in)
sty-lo py-ja-ma o-r(an)-{g:g_j}[e] pe-ti[t] gr(an)[d] r(on)[d] p(in)-{c:c_s}(eau) s(au)-{c:c_s}is-s[e]
`.trim().split(/\s+/);

// ---------- « QUELLE ÉCRITURE ? » (CE1 à CM2) ----------
// Une série = un son qui s'écrit de plusieurs façons. Pour chaque écriture : la graphie, une astuce
// (règle, famille de mots, position dans le mot ou « à mémoriser ») et des mots.
// Mot : la graphie travaillée entre parenthèses ; « >indice » = mot de la même famille qui aide ;
// « |phrase » = phrase lue après le mot pour lever une ambiguïté (mère / mer / maire).
const G = (niv, id, nom, cols, regle = "") => ({ niv, id, nom, regle, cols });
const col = (g, astuce, mots) => ({ g, astuce, mots: mots.trim().split(/\s*,\s*/) });
export const GRAPHIES = [
  G("CE1-CM2", "o", "« o » de vélo", [
    col("o", "C'est l'écriture la plus fréquente, surtout au milieu et à la fin des mots courts.", "vél(o), m(o)to, r(o)bot, pian(o), domin(o), kil(o), styl(o), jud(o), lavab(o), zér(o), d(o)s>dossier, gr(o)s>grosse, m(o)t, p(o)t>potier"),
    col("au", "« au » se trouve souvent au début ou au milieu du mot : à mémoriser.", "(au)to, j(au)ne, ch(au)ssure, d(au)phin, s(au)terelle, t(au)pe, s(au)ce, ép(au)le, h(au)t>hauteur, ch(au)d>chaude, (au)truche, (au)ssi"),
    col("eau", "« eau » est souvent à la fin des noms. Si un mot de la famille fait « -elle », c'est « eau » : beau → belle.", "bat(eau), gât(eau), cad(eau), chap(eau), ois(eau), s(eau), rid(eau), mart(eau), mant(eau), cout(eau), chât(eau), moin(eau), b(eau)>belle, nouv(eau)>nouvelle, cham(eau)>chamelle, agn(eau)>agnelle"),
  ], "Le son « o » de vélo s'écrit o, au ou eau. Pour choisir : penser à la famille du mot, à sa place dans le mot, et retenir les mots fréquents."),
  G("CE1-CM2", "è", "« è » de mère", [
    col("è", "« è » s'écrit souvent quand la syllabe suivante se termine par un e muet : mè-re, flè-che.", "m(è)re, p(è)re, fr(è)re, fl(è)che, ch(è)vre, rivi(è)re, sorci(è)re, lumi(è)re, z(è)bre, cr(è)me, él(è)ve, coll(è)ge"),
    col("ê", "Le ê remplace souvent un s qui a disparu : forêt → forestier, fête → festin.", "t(ê)te, f(ê)te>festin, for(ê)t>forestier, fen(ê)tre, b(ê)te>bestiole, p(ê)che, gu(ê)pe, r(ê)ve, t(ê)tu, arr(ê)t>arrêter, h(ê)tre, ch(ê)ne"),
    col("ai", "« ai » : à mémoriser. Un mot de la famille aide parfois : lait → laitier, balai → balayer.", "l(ai)t>laitier, fr(ai)se, ch(ai)se, bal(ai)>balayer, m(ai)son, sem(ai)ne, l(ai)ne, vr(ai), m(ai)gre, r(ai)sin, (ai)mer, cl(ai)r>clairière"),
    col("ei", "« ei » : peu de mots, à retenir par cœur : neige, reine, baleine, seize, treize…", "n(ei)ge>enneigé, bal(ei)ne, r(ei)ne, s(ei)ze, tr(ei)ze, p(ei)gne>peigner, b(ei)ge, p(ei)ne, v(ei)ne, p(ei)ndre"),
    col("et", "« et » se trouve à la fin du mot. Le féminin ou un mot de la famille en « -ette » le confirme : muet → muette.", "jou(et), poul(et)>poulette, bonn(et), carn(et), robin(et), nav(et), siffl(et)>siffler, mu(et)>muette, cad(et)>cadette, bracel(et), vol(et), fil(et)"),
    col("e (deux consonnes)", "Le e se prononce « è » devant deux consonnes : te-rre, ve-ste. Pas d'accent dans ce cas.", "t(e)rre, p(e)rle, v(e)ste, m(e)rci, h(e)rbe, f(e)rme, (e)scargot, l(e)ttre, s(e)rpent, f(e)rmier, v(e)rre, p(e)rdre"),
  ], "Le son « è » a beaucoup d'écritures. On s'aide de la place dans le mot, de la lettre qui suit, de la famille du mot, et on mémorise les mots fréquents."),
  G("CE1-CM2", "an", "« an » de maman", [
    col("an", "« an » ou « en » : à mémoriser. La famille aide : chant → chanter, blanc → blanche.", "mam(an), éléph(an)t, or(an)ge, p(an)talon, dim(an)che, ch(an)son, m(an)teau, b(an)c>banquette, r(an)g>ranger, ch(an)t>chanter, bl(an)c>blanche, gr(an)d>grande"),
    col("en", "« en » ou « an » : à mémoriser. La famille aide : dent → dentiste, vent → éventail.", "d(en)t>dentiste, t(en)te, serp(en)t, v(en)t>éventail, c(en)t, v(en)tre, arg(en)t, comm(en)t, l(en)t>lentement, (en)core, m(en)ton, c(en)dre"),
    col("am", "Devant m, b, p, on écrit « am » ou « em » au lieu de « an » ou « en ».", "l(am)pe, j(am)be, ch(am)p, ch(am)bre, (am)bulance, j(am)bon, c(am)pagne, r(am)per"),
    col("em", "Devant m, b, p, on écrit « em » ou « am » au lieu de « en » ou « an ».", "t(em)pête, déc(em)bre, tr(em)bler, t(em)ps, (em)porter, r(em)plir, s(em)bler, (em)brasser"),
  ], "Devant m, b, p, le n devient m (sauf bonbon, bonbonne, néanmoins)."),
  G("CE1-CM2", "in", "« in » de lapin", [
    col("in", "« in » est l'écriture la plus fréquente. Le féminin en « -ine » le confirme : cousin → cousine.", "lap(in), sap(in), requ(in), jard(in), moul(in), mat(in), dess(in)>dessiner, v(in), lut(in), cous(in)>cousine, (in)secte, mar(in)>marine"),
    col("im", "Devant m, b, p, on écrit « im ».", "t(im)bre, s(im)ple, gr(im)per, (im)primer, (im)possible, (im)perméable, (im)portant, l(im)pide"),
    col("ain", "Si un mot de la famille s'écrit avec « a », on écrit « ain » : pain → panier, main → manuel.", "p(ain)>panier, m(ain)>manuel, b(ain)>baignoire, gr(ain)>graine, n(ain)>naine, dem(ain), cop(ain), écriv(ain), tr(ain)>traîner, s(ain)>santé, vil(ain)>vilaine, parr(ain)>parrainer"),
    col("ein", "Si un mot de la famille s'écrit avec « ei », on écrit « ein » : plein → pleine, peinture → peindre.", "p(ein)ture>peindre, c(ein)ture, fr(ein)>freiner, pl(ein)>pleine, ét(ein)dre, t(ein)ture, rep(ein)dre, ser(ein)>sereine"),
  ]),
  G("CE1-CM2", "s", "« s » de sac", [
    col("s", "« s » au début du mot ou à côté d'une consonne : sac, veste. Entre deux voyelles, un seul s chante « z ».", "(s)ac, (s)alade, (s)oleil, (s)irop, (s)ucre, ve(s)te, (s)erpent, (s)apin, pi(s)te"),
    col("ss", "Entre deux voyelles, on double le s pour entendre « s » : poisson (un seul s : poison).", "poi(ss)on, ta(ss)e, trou(ss)e, chau(ss)ette, bro(ss)e, cai(ss)e, a(ss)iette, cou(ss)in, gro(ss)e, ma(ss)e"),
    col("c (devant e, i, y)", "Le c chante « s » devant e, i, y.", "(c)itron, (c)inéma, (c)iel, pou(c)e, (c)erise, gla(c)e, (c)iseaux, poli(c)e, ra(c)ine, (c)ygne"),
    col("ç (devant a, o, u)", "Devant a, o, u, on met une cédille au c pour entendre « s ».", "gar(ç)on, le(ç)on, gla(ç)on, ma(ç)on, re(ç)u, fa(ç)ade, balan(ç)oire, il commen(ç)a"),
    col("t (dans -tion)", "Dans « -tion », le t chante « s » : attention.", "atten(t)ion, addi(t)ion, récréa(t)ion, opéra(t)ion, puni(t)ion, posi(t)ion, multiplica(t)ion, ques(t)ion"),
    col("sc", "« sc » devant e, i : quelques mots à mémoriser.", "pi(sc)ine, de(sc)endre, (sc)ie, (sc)ène, (sc)ience, di(sc)iple"),
  ]),
  G("CE1-CM2", "j", "« j » de jupe", [
    col("j", "« j » s'écrit devant toutes les voyelles, surtout devant a, o, u, ou.", "(j)ardin, (j)upe, (j)oue, bi(j)ou, (j)aune, (j)eudi, (j)ournal, dé(j)à, (j)oli, (j)ambe"),
    col("g (devant e, i, y)", "Le g chante « j » devant e, i, y.", "(g)irafe, (g)ilet, (g)enou, ma(g)ie, bou(g)ie, pa(g)e, nei(g)e, oran(g)e, (g)ymnase, ima(g)e"),
    col("ge (devant a, o, u)", "Devant a, o, u, on ajoute un e après le g pour garder le son « j » : pigeon.", "pi(ge)on, plon(ge)on, bour(ge)on, oran(ge)ade, na(ge)oire, nous man(ge)ons, il na(ge)a, ven(ge)ance"),
  ]),
  G("CE1-CM2", "k", "« k » de koala", [
    col("c", "« c » devant a, o, u ou une consonne, et à la fin de quelques mots : lac.", "(c)arotte, (c)anard, (c)a(c)tus, (c)ochon, é(c)ole, su(c)re, la(c), (c)ube, (c)rabe, (c)lown"),
    col("qu", "« qu » très souvent devant e et i : masque, moustique.", "mousti(qu)e, mas(qu)e, perro(qu)et, bou(qu)et, (qu)atre, (qu)estion, ban(qu)e, (qu)ille, (qu)i, musi(qu)e"),
    col("k", "« k » : surtout des mots venus d'autres langues.", "(k)angourou, (k)oala, (k)iwi, (k)aya(k), s(k)i, (k)imono, (k)ilo, (k)etchup"),
  ]),
  G("CE2-CM2", "g", "« g » de gare", [
    col("g", "« g » devant a, o, u ou une consonne : gare, glace.", "(g)are, (g)omme, (g)lace, (g)renouille, lé(g)ume, fi(g)ure, (g)ant, ti(g)re, (g)âteau, ma(g)asin"),
    col("gu", "Devant e, i, y, on ajoute un u après le g pour garder le son « g » : guêpe.", "(gu)itare, (gu)êpe, ba(gu)e, lan(gu)e, va(gu)e, (gu)irlande, fati(gu)e, ba(gu)ette, (gu)idon, ai(gu)ille"),
  ]),
  G("CE2-CM2", "f", "« f » de fusée", [
    col("f", "« f » : l'écriture la plus fréquente.", "(f)usée, ca(f)é, (f)ourmi, gira(f)e, (f)leur, (f)arine, neu(f), (f)enêtre, (f)ruit, (f)orêt"),
    col("ff", "Les mots qui commencent par « af », « ef », « of » doublent souvent le f : affiche, effort, offrir.", "co(ff)re, chi(ff)re, e(ff)ort, sou(ff)le, a(ff)iche, o(ff)rir, e(ff)acer, si(ff)ler, bu(ff)le, gi(ff)le"),
    col("ph", "« ph » : mots savants venus du grec, à mémoriser.", "(ph)are, (ph)oto, élé(ph)ant, dau(ph)in, al(ph)abet, (ph)oque, télé(ph)one, (ph)armacie, (ph)rase, ty(ph)on"),
  ]),
  G("CE2-CM2", "é", "« é » de bébé", [
    col("é", "« é » au début et au milieu des mots, et à la fin de beaucoup de mots courts.", "b(é)bé, (é)cole, caf(é), (é)toile, v(é)lo, (é)l(é)phant, num(é)ro, (é)t(é), t(é)l(é)phone, (é)cureuil"),
    col("er", "« er » à la fin des métiers, des arbres et des verbes à l'infinitif : boulanger, pommier, chanter.", "boulang(er), pani(er), roch(er), premi(er), pommi(er), escali(er), fermi(er), cerisi(er), chant(er), jou(er), plombi(er), dîn(er)"),
    col("ez", "« ez » : quelques mots (nez, chez, assez) et les verbes avec « vous » : vous chantez.", "n(ez), ch(ez), ass(ez), vous av(ez), vous jou(ez), vous chant(ez), r(ez)-de-chaussée"),
    col("ée", "« ée » à la fin de beaucoup de noms féminins : journée, poupée. Attention : un musée, un lycée.", "f(ée), journ(ée), poup(ée), fus(ée), ann(ée), chemin(ée), araign(ée), dict(ée), soir(ée), mus(ée), lyc(ée), ép(ée)"),
  ]),
];

// ---------- « LA LETTRE D'À CÔTÉ » (CE1-CE2) ----------
// Graphèmes contextuels (guide CE1, p. 12-16) : la lettre se choisit en regardant la lettre qui suit
// (ou, pour s / ss, en écoutant le son). « mot_avec_trou|bonne réponse|autre(s) choix ».
// Un « ! » en tête marque une exception, expliquée à la correction.
const R = (id, nom, niv, regle, items) => ({ id, nom, niv, regle, items: items.trim().split(/\s*,\s*/).map((s) => { const piege = s.startsWith("!"); const [m, rep, ...autres] = s.replace(/^!/, "").split("|"); return { m, rep, choix: [rep, ...autres], piege }; }) });
export const VOISINES = [
  R("c", "c ou ç ?", "CE1-CE2", "Devant a, o, u, le c fait « k » : pour entendre « s », on ajoute une cédille (ç). Devant e, i, y, le c fait déjà « s ».",
    "gar_on|ç|c, le_on|ç|c, gla_on|ç|c, ma_on|ç|c, re_u|ç|c, fa_ade|ç|c, balan_oire|ç|c, fran_ais|ç|c, _itron|c|ç, _inéma|c|ç, pou_e|c|ç, ra_ine|c|ç, _erise|c|ç, gla_e|c|ç, prin_esse|c|ç, _ygne|c|ç"),
  R("ge", "g ou ge ?", "CE1-CE2", "Devant e, i, y, le g fait « j ». Devant a, o, u, il fait « g » : pour entendre « j », on ajoute un e (ge).",
    "pi_on|ge|g, plon_on|ge|g, bour_on|ge|g, na_oire|ge|g, oran_ade|ge|g, nous man_ons|ge|g, _irafe|g|ge, _ilet|g|ge, pa_e|g|ge, ma_ie|g|ge, bou_ie|g|ge, _enou|g|ge, ima_e|g|ge"),
  R("gu", "g ou gu ?", "CE1-CE2", "Devant a, o, u, le g fait « g ». Devant e, i, y, il ferait « j » : pour entendre « g », on ajoute un u (gu).",
    "_itare|gu|g, _êpe|gu|g, ba_e|gu|g, lan_e|gu|g, va_e|gu|g, _irlande|gu|g, ba_ette|gu|g, _idon|gu|g, _are|g|gu, _omme|g|gu, lé_ume|g|gu, fi_ure|g|gu, _âteau|g|gu, ti_re|g|gu"),
  R("ss", "s ou ss ?", "CE1-CE2", "Entre deux voyelles, un seul s chante « z » (rose) ; pour entendre « s », on double le s (poisson). Écoute bien le mot.",
    "poi_on|ss|s, poi_on|s|ss, de_ert|ss|s, dé_ert|s|ss, cou_in|ss|s, cou_in|s|ss, ta_e|ss|s, ro_e|s|ss, cai_e|ss|s, ca_e|s|ss, chau_ette|ss|s, cha_e|ss|s, vi_age|s|ss, ma_e|ss|s"),
  R("mbp", "m ou n ?", "CE1-CE2", "Devant m, b, p, on écrit m à la place de n : jambe, lampe, timbre. Attention au piège : bonbon.",
    "ja_be|m|n, la_pe|m|n, te_pête|m|n, co_bien|m|n, to_ber|m|n, i_possible|m|n, ti_bre|m|n, cha_pion|m|n, ma_ger|n|m, pa_talon|n|m, e_fant|n|m, ve_dredi|n|m, li_ge|n|m, pi_ceau|n|m, !bo_bon|n|m"),
];
// Prononciation à donner à la synthèse vocale quand le mot avec trou est ambigu (s / ss).
export const DIRE_VOISINES = { "poi_on|ss": "poisson", "poi_on|s": "poison", "de_ert|ss": "dessert", "dé_ert|s": "désert", "cou_in|ss": "coussin", "cou_in|s": "cousin", "ca_e|s": "case", "cai_e|ss": "caisse", "cha_e|ss": "chasse" };

// ---------- LETTRES MUETTES (CP à CM2) ----------
// « mot>mot qui aide » : la dernière lettre du mot est muette ; le mot qui aide la fait entendre.
const M = (niv, s) => s.trim().split(/\s*,\s*/).map((x) => { const [mot, aide] = x.split(">"); return { niv, mot, aide }; });
export const MUETTES = [
  ...M("CP-CE1", "chat>chaton, gros>grosse, petit>petite, grand>grande, lait>laitier, rond>ronde, chaud>chaude, lit>literie, gris>grise, haut>hauteur, fort>forte, plat>plate"),
  ...M("CE1-CM2", "blanc>blanche, sang>sanguin, froid>froide, bavard>bavarder, blond>blonde, long>longue, rang>ranger, drap>draper, galop>galoper, coup>couper, camp>camper, chant>chanter, lent>lente, sport>sportif, bras>brassard, mauvais>mauvaise, repos>reposer, dos>dossier, tricot>tricoter, regard>regarder, retard>retarder, bond>bondir, début>débuter, marchand>marchande, client>cliente, profond>profonde, gant>gantier"),
  ...M("CE2-CM2", "accord>accorder, bord>border, éclat>éclater, lard>larder, refus>refuser, toit>toiture, climat>climatique, respect>respecter, univers>universel, tapis>tapisser, candidat>candidate, avocat>avocate, paquet>paqueter, outil>outillage, fusil>fusiller"),
];
