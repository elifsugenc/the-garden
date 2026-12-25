// Bahçe. Her bitki birinin bıraktığı bir şeyden çıktı. Hiçbiri silinmiyor.
// Kayıtta yazı yok, sadece bitkinin tohumu ve günü var.

// ---------- 1. AYARLAR ----------
const ARALIK = 1.22;         // bitkilerin birbirine uzaklığı. Az olunca yazı yeri komşunun yaprağının altında kalıyordu
const YASLANMA = 21;         // bir bitkinin çevresi kaç günde doluyor
const KAYIT_ADI = 'earthen-bahce';
const RESIM = 420;           // uzaktan bakınca kullandığım küçük resmin boyu
const RESIM_R = 1.26;        // resmin yarısı bahçede ne kadar yer tutuyor

// Ayçiçeğinin çekirdek dizilişi: her yeni bitki kenarda boş bir yer buluyor, bahçe ortadan dışa büyüyor.
function bahceYeri(n) {
  const r = ARALIK * Math.sqrt(n + 0.5), a = n * 2.399963;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
}

// ---------- 2. KAYIT ----------
const gunYaz = (g) => [g.getFullYear(), String(g.getMonth() + 1).padStart(2, '0'), String(g.getDate()).padStart(2, '0')].join('-');
function bahceOku() { try { return JSON.parse(localStorage.getItem(KAYIT_ADI)) || []; } catch { return []; } }
function bahceYaz(l) { try { localStorage.setItem(KAYIT_ADI, JSON.stringify(l.map(({ t, gun, sen }) => ({ t, gun, sen })))); } catch { /* gizli pencerede olmuyor, sorun değil */ } }

const YAZI_PAYI = 0.86;      // boş duran yerlerin çevresinde bu kadar toprak açık kalıyor
// Çevredeki küçükler. Bitki eskidikçe çoğalıyorlar, bitkilerin arasını dolduruyorlar.
// Sıradaki yazı yerlerine girenleri çıkarıyorum.
function cevresi(b, kac) {
  const zar = zarAt(b.t.kod + 99), gun = (Date.now() - new Date(b.gun)) / 864e5, o = [];
  const sayi = 24 + Math.round(66 * sikistir(gun / YASLANMA));
  const bos = Array.from({ length: 30 }, (_, i) => bahceYeri(kac + i));
  for (let i = 0; i < sayi; i++) {
    const a = zar() * 6.28, r = 0.16 + Math.pow(zar(), 0.62) * 1.05, cali = zar() < b.t.calki * 0.6;
    const kod = zar() * 1e6 | 0, boy = zar(), yon = zar() * 6.28;
    if (bos.some((y) => Math.hypot(b.x + Math.cos(a) * r - y.x, b.y + Math.sin(a) * r - y.y) < YAZI_PAYI)) continue;
    o.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, cali, r: cali ? 0.034 + boy * 0.02 : 0.024 + boy * 0.024, a: yon, bas: 0, kod });
  }
  return o;
}
function bitkiHazirla(b, i, l) { Object.assign(b, bahceYeri(i)); b.cevre = b.cevre || cevresi(b, l ? l.length : i + 1); return b; }

// ---------- 3. ÇİZİM ----------
const SABIT_GOLGE = [0.63, 0.78];
// Bitkinin dibindeki toprak koyulaşıp yosun tutuyor. Yan yana gelince bahçe birbirine bağlanıyor.
function yosun(c, U, guc) {
  const r = 1.12 * U, g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [k, a] of [[0, 0.62], [0.35, 0.5], [0.7, 0.2], [1, 0]]) g.addColorStop(k, `rgba(62,66,28,${a * guc})`);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 6.29); c.fill();
}
function bitkiCiz(c, U, b, ruzgar) {
  for (const f of b.cevre) fidan(c, U, f, 1, 0, SABIT_GOLGE, ruzgar);
  anaBitki(c, U, 0, 0, b.t, 1, 0, SABIT_GOLGE, ruzgar);
}
function bitkiResmi(b) {
  if (b.resim) return b.resim;
  const t = document.createElement('canvas'); t.width = t.height = RESIM; const c = t.getContext('2d');
  c.translate(RESIM / 2, RESIM / 2); bitkiCiz(c, RESIM / 2 / RESIM_R, b, 0);
  return b.resim = t;
}
