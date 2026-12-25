// Bitkiler. Teras planımdaki yıldız yapraklı bitki, mercan güller ve köşeli yapraklı çalı.
// Hepsi üstten görünüyor, çünkü bütün sayfa plan.

const YAPRAK_CIZGI = '#6f7d3a', YAPRAK_DOLGU = '#e6ead0';
const CALI_CIZGI = '#2f8f55', CALI_DOLGU = '#dcecdc';
const GUL_CIZGI = '#e2583a', GUL_DOLGU = '#fbdccf';
const PEMBE_CIZGI = '#c2578f', PEMBE_DOLGU = '#f8dcec';
const KURU_CIZGI = '#8a6a45', KURU_DOLGU = '#dcc3a0';

// ---------- 1. TOHUM ----------
// Bitkinin nasıl çıkacağı tohumda yazıyor. Her elden geçişte biraz değişiyor.
const ILK_TOHUM = { no: 0, yaprak: 11, uzun: 0.36, en: 0.032, kivrim: 0.35, gul: 3, calki: 0.5, renk: 0, kod: 1207 };
function tohumDegis(t, zar) {
  const oyna = (v, pay, a, b) => sikistir(v + (zar() - 0.5) * pay, a, b);
  return {
    no: t.no + 1,
    yaprak: Math.round(oyna(t.yaprak, 8, 6, 19)),
    uzun: oyna(t.uzun, 0.16, 0.26, 0.46),
    en: oyna(t.en, 0.022, 0.020, 0.046),
    kivrim: oyna(t.kivrim, 1.2, -0.9, 0.9),
    gul: Math.round(oyna(t.gul, 4, 0, 7)),
    calki: oyna(t.calki, 0.4, 0.15, 1),
    renk: oyna(t.renk, 0.7, 0, 1),          // mercandan pembeye, planımdaki iki çiçek
    kod: (zar() * 1e6) | 0,
  };
}

const karis = (a, b, k) => {
  const o = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), x = o(a), y = o(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
};

// ---------- 2. ÇİZİM ----------
// c: tuval, U: 1 birim kaç piksel, boy: 0-1 büyüme, sol: 0-1 solma, g: gölgenin yönü
function yaprakYolu(c, x, y, a, L, en, kiv) {
  const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
  const ex = x + ux * L + nx * kiv * L * 0.35, ey = y + uy * L + ny * kiv * L * 0.35;
  const ox = x + ux * L * 0.5 - nx * kiv * L * 0.08, oy = y + uy * L * 0.5 - ny * kiv * L * 0.08;
  c.beginPath(); c.moveTo(x + nx * en * 0.35, y + ny * en * 0.35);
  c.quadraticCurveTo(ox + nx * en, oy + ny * en, ex, ey);
  c.quadraticCurveTo(ox - nx * en, oy - ny * en, x - nx * en * 0.35, y - ny * en * 0.35);
  c.closePath();
  return [ox, oy, ex, ey];
}

function anaBitki(c, U, x, y, t, boy, sol, g, ruzgar) {
  const zar = zarAt(t.kod), yap = [];
  for (let i = 0; i < t.yaprak; i++) {
    const kat = i % 3 === 0 ? 0.72 : 1;
    yap.push({ a: i / t.yaprak * Math.PI * 2 + (zar() - 0.5) * 0.35 + 0.4, L: t.uzun * kat * (0.8 + zar() * 0.4), kiv: t.kivrim * (0.6 + zar() * 0.8) * (zar() < 0.25 ? -1 : 1), bas: zar() * 0.4, e: zar() * 6 });
  }
  const cizgi = karis(YAPRAK_CIZGI, KURU_CIZGI, sol), dolgu = karis(YAPRAK_DOLGU, KURU_DOLGU, sol);
  const biri = (p, golge) => {
    const b = 1 - Math.pow(1 - sikistir((boy - p.bas * 0.55) / 0.6), 2.4); if (b <= 0.01) return;
    const L = p.L * b * (1 - sol * 0.45) * U, en = t.en * (0.45 + b * 0.55) * (1 - sol * 0.5) * U;
    const a = p.a + Math.sin(ruzgar + p.e) * 0.018 * (1 - sol), kx = golge ? g[0] * L * 0.13 : 0, ky = golge ? g[1] * L * 0.13 : 0;
    const [ox, oy, ex, ey] = yaprakYolu(c, x + kx * 0.4, y + ky * 0.4, a, L, en, p.kiv + sol * 0.8);
    if (golge) { c.fill(); return; }
    c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(ox, oy, x + (ex - x) * 0.86, y + (ey - y) * 0.86); c.globalAlpha *= 0.45; c.stroke(); c.globalAlpha /= 0.45;
  };
  c.lineJoin = 'round'; c.lineWidth = Math.max(0.9, U * 0.0032);
  c.fillStyle = 'rgba(38,17,8,.34)'; for (const p of yap) biri(p, true);
  c.fillStyle = dolgu; c.strokeStyle = cizgi; for (const p of yap) biri(p, false);
  // güller en son açıyor
  for (let i = 0; i < t.gul; i++) {
    const a = i / t.gul * 6.28 + zar() * 1.2, r = (t.gul === 1 ? 0 : 0.06 + zar() * 0.045) * U, b = yumusak(0.6 + i * 0.05, 0.86 + i * 0.03, boy);
    gul(c, x + Math.cos(a) * r, y + Math.sin(a) * r, (0.042 + zar() * 0.018) * U * b * (1 - sol * 0.35), zar, sol, g, t.renk);
  }
}

// Planımdaki güller gibi: köşeli bir daire, içi kırık çizgilerle dolu.
function gul(c, x, y, r, zar, sol, g, renk) {
  const n = 11, P = []; for (let i = 0; i < n; i++) P.push([i / n * 6.28 + (zar() - 0.5) * 0.25, 0.86 + zar() * 0.22]);
  // İçe doğru dönen kırık çizgi, taç yapraklar gibi.
  const ic = Array.from({ length: 30 }, (_, i) => [i * 0.86, (1 - i / 31) * 0.86 * (0.78 + zar() * 0.36)]);
  if (r < 0.6) return;
  const yol = (l, kx, ky) => { c.beginPath(); l.forEach(([a, q], i) => c[i ? 'lineTo' : 'moveTo'](x + kx + Math.cos(a) * r * q, y + ky + Math.sin(a) * r * q)); };
  yol(P, g[0] * r * 0.4, g[1] * r * 0.4); c.fillStyle = 'rgba(38,17,8,.3)'; c.fill();
  yol(P, 0, 0); c.closePath(); c.fillStyle = karis(GUL_DOLGU, PEMBE_DOLGU, renk); c.strokeStyle = karis(GUL_CIZGI, PEMBE_CIZGI, renk); c.fill(); c.stroke();
  yol(ic, 0, 0); c.lineWidth *= 0.8; c.stroke(); c.lineWidth /= 0.8;
}

// Bastığın çizginin üstünden çıkan küçükler. Yazıyı geri yazmıyorlar, sadece oradan çıkıyorlar.
function fidan(c, U, f, boy, sol, g, ruzgar) {
  const b = 1 - Math.pow(1 - sikistir((boy - f.bas) / 0.28), 3); if (b <= 0.02) return;
  const x = f.x * U, y = f.y * U, r = f.r * U * b * (1 - sol * 0.6), zar = zarAt(f.kod), n = f.cali ? 11 : 2 + (zar() * 3 | 0);
  c.lineWidth = Math.max(0.8, U * 0.0026); c.strokeStyle = karis(CALI_CIZGI, KURU_CIZGI, sol);
  for (const golge of [true, false]) {
    const z = zarAt(f.kod + 5); c.fillStyle = golge ? 'rgba(38,17,8,.3)' : karis(CALI_DOLGU, KURU_DOLGU, sol);
    for (let i = 0; i < n; i++) {
      const a = f.a + i / n * 6.28 + (z() - 0.5) * 0.5 + Math.sin(ruzgar + f.kod) * 0.03, q = f.cali ? Math.sqrt(z()) * r * 1.05 : 0, L = r * (f.cali ? 0.75 : 1);
      const bx = x + Math.cos(a) * q + (golge ? g[0] * r * 0.25 : 0), by = y + Math.sin(a) * q + (golge ? g[1] * r * 0.25 : 0);
      yaprakYolu(c, bx, by, a, L, L * 0.42, 0); c.fill(); if (!golge) c.stroke();
    }
  }
}

function tohumCiz(c, x, y, r, a, g) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.ellipse(g[0] * r * 0.5, g[1] * r * 0.5, r, r * 0.62, a, 0, 6.29); c.fillStyle = 'rgba(38,17,8,.4)'; c.fill();
  c.beginPath(); c.ellipse(0, 0, r, r * 0.62, a, 0, 6.29); c.fillStyle = '#f0dcb8'; c.fill(); c.lineWidth = Math.max(1, r * 0.13); c.strokeStyle = '#583f2a'; c.stroke();
  c.beginPath(); c.moveTo(-Math.cos(a) * r * 0.6, -Math.sin(a) * r * 0.6); c.lineTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75); c.stroke();
  c.restore();
}
