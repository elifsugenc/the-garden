// Sahne: eli dinliyor, çamurun başına gelenleri sıraya koyuyor, sonra bahçeye bakıyor.

// ---------- 1. AYARLAR ----------
const GELIS = 4;            // tohumun gelmesi
const SABIR = 1.4;          // elini çektikten kaç saniye sonra kurumaya başlıyor
const KURUMA = 13;          // kaç saniyede kuruyup çatlıyor
const CATLAK_BASI = 0.42;   // kurumanın neresinde çatlamaya başlıyor
const DURMA = 2;          // çatlamış hali kaç saniye duruyor
const BULUT = 2.5;            // yağmurdan önce hava kararıyor
const YAGMUR = 12;          // yağmurun süresi
const BUYUME = 15;          // bitkinin büyümesi
const EN_AZ_IZ = 0.6;       // bundan az çizdiyse yazı saymıyorum
const YAZI_SINIRI = 0.68;   // yazı buradan dışarı taşmıyor, yoksa komşunun bitkisine geliyor
const FIDAN_SAYISI = 30;
const EN_COK = 220;         // aynı anda en çok bu kadar bitki çiziyorum

const sor = new URLSearchParams(location.search);
const HIZ = Number(sor.get('hiz')) || 1;     // denerken ?hiz=5 yazıp hızlandırıyorum
const DENEME = Number(sor.get('dene')) || 0; // ?dene=40 kalabalık bahçe nasıl duruyor diye. Hiçbir şey kaydetmiyor.
const MANZARA = sor.has('manzara');          // sitemdeki proje sayfasında bahçenin şu anki hali görünüyor, düğmesiz
const al = (id) => document.getElementById(id);
const yazi = (o) => o.metinEn;               // sayfa sadece İngilizce
const camurT = al('camur'), ustT = al('ust'), ipucu = al('ipucu'), yeni = al('yeni'), basla = al('basla'), sesD = al('ses'), duzey = al('duzey'), el = al('elYazisi'), nedir = al('nedir'), etiket = al('etiket');
const uc = ustT.getContext('2d');
const ZAR = Math.random;

// ---------- 2. DURUM ----------
const D = {
  evre: '', sure: 0,        // bahce, gelis, camur, dur, bulut, yagmur, filiz, kal
  kuru: 0, catlak: 0, boy: 0, yas: 0, gunes: 1, saat: 0,
  dokunma: -99, basili: false, iz: [], izBoyu: 0, kok: { x: 0, y: 0 }, fidanlar: [],
  yer: { x: 0, y: 0 }, tohum: null, komsu: null, ipucu: '', netlik: 1,
};
let G = 0, Y = 0, U = 1, DPR = 1;
const K = { x: 0, y: 0, u: 1, hx: 0, hy: 0, hu: 1 };   // kamera: baktığı yer ve büyütme, h ile başlayanlar gideceği yer
const camur = camurKur(camurT);
const ORTAK = ORTAK_ACIK && !DENEME;
let bahce = DENEME ? denemeBahcesi(DENEME) : ORTAK ? [] : bahceOku();       // ortak bahçe az sonra internetten geliyor
bahce.forEach(bitkiHazirla);
let bizim = null;                                      // şimdi çıkan bitki

function denemeBahcesi(n) {
  const z = zarAt(5), l = [];
  for (let i = 0; i < n; i++) l.push({ t: tohumDegis(i ? l[Math.max(0, i - 1 - (z() * 6 | 0))].t : ILK_TOHUM, z), gun: new Date(Date.now() - (n - i) * 864e5 * 0.7).toISOString().slice(0, 10) });
  return l;
}

const ex = (x) => G / 2 + (x - K.x) * K.u, ey = (y) => Y / 2 + (y - K.y) * K.u;     // bahçeden ekrana
const yer = (e) => ({ x: (e.clientX - G / 2) / K.u + K.x - D.yer.x, y: (e.clientY - Y / 2) / K.u + K.y - D.yer.y });

// Toprağın kaç noktayla çizileceği. Çok büyük ekranda kart zorlanmasın diye bir sınırı var.
function netlikKur() { const k = Math.min(DPR, 1800 / Math.max(G, Y)) * D.netlik; camurT.width = G * k; camurT.height = Y * k; }
function boyutla() {
  const enAyni = G === innerWidth; G = innerWidth; Y = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
  U = Math.min(G * 0.5 / 0.80, Y * 0.5 / 0.92);
  ustT.width = G * DPR; ustT.height = Y * DPR;
  netlikKur();
  const ew = sikistir(U * 0.24, 70, 120), dar = G < 2.5 * U;
  Object.assign(el.style, { width: ew + 'px', left: (dar ? G - ew - 16 : G / 2 + U * 1.0) + 'px', top: (dar ? 66 : Y / 2 - ew * 0.85) + 'px' });
  if ((D.evre === 'kal' || D.gezdi) && enAyni) return;       // telefonda adres çubuğu kapanınca gezdiği yer kaybolmasın
  if (D.evre === 'kal' || D.evre === 'bahce') bahceyeBak(); else if (D.evre) yereBak();
  K.x = K.hx; K.y = K.hy; K.u = K.hu;
}
const pan = (x) => sikistir((ex(x) / G) * 2 - 1, -0.8, 0.8);     // sesin sağı solu
function yereBak() { K.hx = D.yer.x; K.hy = D.yer.y; K.hu = U; }
function bahceyeBak() {      // bahçenin tamamı ekrana sığıyor
  D.gezdi = false;
  let a = -0.9, b = 0.9, c = -0.9, d = 0.9;
  const l = [...bahce.slice(-EN_COK), D.yer]; { a = Math.min(...l.map((p) => p.x)) - 0.8; b = Math.max(...l.map((p) => p.x)) + 0.8; c = Math.min(...l.map((p) => p.y)) - 0.8; d = Math.max(...l.map((p) => p.y)) + 0.8; }
  K.hx = (a + b) / 2; K.hy = (c + d) / 2; K.hu = Math.min(U * 0.8, G / (b - a), (Y - 150) / (d - c)); K.hy += 34 / K.hu;
  if (MANZARA) { K.hu = Math.min(U * 0.62, G / (b - a), Y / (d - c)); K.hy = (c + d) / 2; }     // düğme yok, bahçe tam ortada
}

// ---------- 3. EL ----------
let son = null; const parmak = new Map();
camurT.addEventListener('pointerdown', (e) => {
  kapatNedir(); camurT.setPointerCapture(e.pointerId);
  if (gezilir()) { parmak.set(e.pointerId, { x: e.clientX, y: e.clientY }); return; }
  if (D.evre === 'gelis' && D.sure > GELIS * 0.75) gec('camur');         // tohum tam düşmeden yazmaya başlayabilir
  const p = yer(e); if (son || (D.evre !== 'camur' && D.evre !== 'dur') || Math.hypot(p.x, p.y) > CAMUR_R) return;
  son = { ...p, no: e.pointerId }; D.basili = true; dokun(p, 0, 0);
  Ses.dokun(pan(p.x + D.yer.x));
});
camurT.addEventListener('pointermove', (e) => {
  if (gezilir()) return gez(e);
  if (!son || e.pointerId !== son.no) return;
  const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const o of l.length ? l : [e]) {
    const p = yer(o), dx = p.x - son.x, dy = p.y - son.y, L = Math.hypot(dx, dy), n = Math.ceil(L / (PARMAK_R * 0.35));
    if (L < 0.004) continue;
    for (let i = 1; i <= n; i++) dokun({ x: son.x + dx * i / n, y: son.y + dy * i / n }, dx, dy);
    D.izBoyu += L; son.x = p.x; son.y = p.y; D.yol = (D.yol || 0) + L;
  }
  const z = performance.now(), gecen = (z - (son.z || z - 16)) / 1000;
  if (gecen > 0.045) { Ses.suru(sikistir(D.yol / gecen / 3), pan(son.x + D.yer.x)); D.yol = 0; son.z = z; } else if (!son.z) son.z = z;
});
const bitir = (e) => { parmak.delete(e.pointerId); if (son && e.pointerId === son.no) { son = null; D.basili = false; D.dokunma = D.saat; } };
camurT.addEventListener('pointerup', bitir); camurT.addEventListener('pointercancel', bitir);

function dokun(p, dx, dy) {
  const r = Math.hypot(p.x, p.y); if (r > YAZI_SINIRI) p = { x: p.x / r * YAZI_SINIRI, y: p.y / r * YAZI_SINIRI };
  D.dokunma = D.saat; camur.bas(p.x, p.y, dx, dy);
  const s = D.iz[D.iz.length - 1]; if (!s || Math.hypot(s.x - p.x, s.y - p.y) > 0.02) D.iz.push(p);
}

// Bahçede gezmek: sürükle, tekerlek ya da iki parmak. Başlamadan önce de sonda da oluyor.
const gezilir = () => D.evre === 'kal' || D.evre === 'bahce';
function sinirla() {         // boş toprakta kaybolmasın diye bahçenin dışına çıkmıyor
  D.gezdi = true; const r = Math.max(1.5, ...bahce.map((b) => Math.hypot(b.x, b.y))) + 0.8;
  K.hx = sikistir(K.hx, -r, r); K.hy = sikistir(K.hy, -r, r);
}
function gez(e) {
  const o = parmak.get(e.pointerId); if (!o) { bitkiSec(e); return; }
  etiket.hidden = true;
  if (parmak.size === 1) { K.hx -= (e.clientX - o.x) / K.u; K.hy -= (e.clientY - o.y) / K.u; sinirla(); K.x = K.hx; K.y = K.hy; }
  else {
    const b = [...parmak].find(([n]) => n !== e.pointerId)[1];
    yakinlas(Math.hypot(e.clientX - b.x, e.clientY - b.y) / (Math.hypot(o.x - b.x, o.y - b.y) || 1), b.x, b.y);
  }
  o.x = e.clientX; o.y = e.clientY;
}
function yakinlas(k, x, y) {
  const u = sikistir(K.hu * k, Math.min(40, K.hu), U * 1.2), wx = (x - G / 2) / K.hu + K.hx, wy = (y - Y / 2) / K.hu + K.hy;
  K.hu = u; K.hx = wx - (x - G / 2) / u; K.hy = wy - (y - Y / 2) / u; sinirla();
}
camurT.addEventListener('wheel', (e) => { if (gezilir()) { e.preventDefault(); etiket.hidden = true; yakinlas(Math.exp(-e.deltaY * 0.0014), e.clientX, e.clientY); } }, { passive: false });
camurT.addEventListener('pointerleave', () => { D.secili = null; etiket.hidden = true; });
camurT.addEventListener('pointerup', (e) => { if (gezilir() && e.pointerType !== 'mouse') bitkiSec(e); });
function bitkiSec(e) {      // üstüne gelinen bitkinin tohum yolu çıkıyor, benimse "sen" yazıyor
  const x = (e.clientX - G / 2) / K.u + K.x, y = (e.clientY - Y / 2) / K.u + K.y;
  const b = bahce.find((p) => Math.hypot(p.x - x, p.y - y) < 0.5);
  D.secili = b || null;
  etiket.hidden = !b || !b.sen; if (etiket.hidden) return;
  etiket.textContent = yazi(ETIKET.sen);
  Object.assign(etiket.style, { left: sikistir(ex(b.x), 90, G - 90) + 'px', top: Math.max(90, ey(b.y - 0.4)) + 'px' });
}

// ---------- 4. SIRA ----------
function gec(evre) { D.evre = evre; D.sure = 0; Ses.evre(evre); camurT.classList.toggle('gez', gezilir()); parmak.clear(); etiket.hidden = true; }
function ipucuYaz(ad) {
  if (D.ipucu === ad) return; D.ipucu = ad;
  const y = ad ? yazi(YAZILAR[ad]) : ''; ipucu.classList.toggle('bos', !y); if (y) ipucu.textContent = y;
}

function yeniYer() {         // kenardaki ilk boş yer. Tohum en son bırakılan bitkiden geliyor, ona benziyor ama aynısı değil.
  Object.assign(D, { kuru: 0, catlak: 0, boy: 0, iz: [], izBoyu: 0, fidanlar: [], catlakHazir: false, islandi: false, yer: bahceYeri(bahce.length), kok: { x: 0, y: 0 } });
  bizim = null; camur.tazele(); el.classList.remove('acik'); yeni.hidden = true; etiket.hidden = true; parmak.clear();
  D.komsu = bahce[bahce.length - 1] || null;           // en son bırakan kişi
  D.tohum = D.komsu ? tohumDegis(D.komsu.t, ZAR) : ILK_TOHUM; D.secili = null;
}

// Tohum önceki bitkiden kalkıp rüzgarla boş yere geliyor. Kamera da onunla birlikte.
function tohumYeri() {
  const k = D.evre === 'gelis' ? yumusak(0.5, GELIS - 0.3, D.sure) : 1, b = D.komsu || { x: D.yer.x - 1.6, y: D.yer.y - 1.1 }, yuk = Math.sin(k * Math.PI);
  return { x: b.x + (D.yer.x - b.x) * k, y: b.y + (D.yer.y - b.y) * k - yuk * 0.25, k, yuk };
}
function tohumuIzle() {
  const t = tohumYeri(), b = D.komsu || D.yer, uzak = Math.hypot(b.x - D.yer.x, b.y - D.yer.y);
  const genis = Math.min(U, Math.min(G, Y) * 0.75 / Math.max(1, uzak)), yak = yumusak(0.35, 0.95, t.k);
  K.hx = (b.x + D.yer.x) / 2 * (1 - yak) + D.yer.x * yak; K.hy = (b.y + D.yer.y) / 2 * (1 - yak) + D.yer.y * yak; K.hu = genis * Math.pow(U / genis, yak);
}

function kokBul() {          // bitki, izinin ortasına en yakın bastığın yerden çıkıyor
  let x = 0, y = 0; for (const p of D.iz) { x += p.x; y += p.y; } x /= D.iz.length; y /= D.iz.length;
  D.kok = D.iz.reduce((a, b) => (b.x - x) ** 2 + (b.y - y) ** 2 < (a.x - x) ** 2 + (a.y - y) ** 2 ? b : a);
  const r = Math.hypot(D.kok.x, D.kok.y); if (r > 0.15) D.kok = { x: D.kok.x / r * 0.15, y: D.kok.y / r * 0.15 };
  for (let d = 0; d < 400 && D.fidanlar.length < FIDAN_SAYISI; d++) {
    const p = D.iz[ZAR() * D.iz.length | 0], q = { x: p.x + (ZAR() - 0.5) * 0.09, y: p.y + (ZAR() - 0.5) * 0.09 };
    if (Math.hypot(q.x - D.kok.x, q.y - D.kok.y) < 0.11 || D.fidanlar.some((f) => Math.hypot(f.x - q.x, f.y - q.y) < 0.075)) continue;
    const cali = ZAR() < D.tohum.calki * 0.45;
    D.fidanlar.push({ ...q, cali, r: cali ? 0.034 + ZAR() * 0.014 : 0.026 + ZAR() * 0.022, a: ZAR() * 6.28, bas: 0.02 + ZAR() * 0.5, kod: ZAR() * 1e6 | 0 });
  }
}
function bahceyeKat() {      // filiz bahçede çıkıyor ama daha kaydetmiyorum
  bizim = { t: D.tohum, gun: gunYaz(new Date()), sen: true, cevre: D.fidanlar.map((f) => ({ ...f, x: f.x - D.kok.x, y: f.y - D.kok.y })) };
  bahce.push(bizim); bitkiHazirla(bizim, bahce.length - 1);
  bizim.x += D.kok.x; bizim.y += D.kok.y;
}
function bahceyeKaydet() {   // bitki tamamen büyüyünce kaydediyorum. Yarıda bırakıp giden, bir şey bırakmış sayılmıyor
  if (DENEME) return;
  bahceYaz(bahce);
  if (ORTAK_ACIK) ortakYaz(bahce.length - 1, D.tohum).then(benimYaz).catch(() => { /* internet yoksa bahçe bu tarayıcıda kalıyor */ });
}

function adim(dt) {
  D.saat += dt; D.sure += dt;
  const bekleyen = D.saat - D.dokunma, s = D.sure;
  let gunesHedef = 1, yasHedef = 0;

  if (D.evre === 'bahce') {
    ipucuYaz(!bahce.length ? '' : bahce.every((b) => b.sen) ? 'bahcen' : 'bahce');
  } else if (D.evre === 'gelis') {
    ipucuYaz(!D.komsu ? 'ilk' : D.komsu.sen ? 'gelisSen' : 'gelis'); tohumuIzle();
    if (s > GELIS) { camur.bas(0, 0, 0, 0, 0.022, 0.018); Ses.dusme(); gec('camur'); D.dokunma = D.saat; }
  } else if (D.evre === 'camur') {
    const yazdi = D.izBoyu > EN_AZ_IZ, kuruyor = yazdi && !D.basili && bekleyen > SABIR;
    if (D.basili) { D.kuru = Math.max(0, D.kuru - dt * 0.32); if (D.kuru < CATLAK_BASI - 0.12) D.catlakHazir = false; }
    if (kuruyor) { D.kuru = Math.min(1, D.kuru + dt / KURUMA); camur.islakla(-dt * 0.11); }
    if (D.kuru > CATLAK_BASI - 0.12 && !D.catlakHazir) { camur.catlakBasla(ZAR() * 1e6 | 0); D.catlakHazir = true; }
    D.catlak = sikistir((D.kuru - CATLAK_BASI) / (1 - CATLAK_BASI)) * 1.12;
    if (D.kuru < 0.25 && (D.basili || bekleyen < 1.5)) camur.yayil();
    if (D.basili && D.kuru > 0.12) D.islandi = true; else if (kuruyor) D.islandi = false;
    ipucuYaz(!yazdi ? 'yaz' : !kuruyor ? (D.islandi ? 'islandi' : 'cek') : D.kuru > CATLAK_BASI + 0.08 ? 'catlak' : 'bekle');
    if (kuruyor && D.kuru > CATLAK_BASI + 0.05 && ZAR() < dt * (2.2 + 5 * D.kuru)) Ses.catla(0.2 + ZAR() * ZAR() * 0.8, (ZAR() - 0.5) * 1.2);
    if (D.kuru >= 1) gec('dur');
  } else if (D.evre === 'dur') {
    if (D.basili) { gec('camur'); D.kuru = 0.97; } else if (s > DURMA) { kokBul(); gec('bulut'); }
  } else if (D.evre === 'bulut') {
    ipucuYaz(''); gunesHedef = 0.25; if (s > BULUT) gec('yagmur');
  } else if (D.evre === 'yagmur') {
    el.classList.add('acik'); gunesHedef = 0.12; yasHedef = 1;
    if (s > YAGMUR - 4) { gunesHedef = 1; Ses.gunes(); }     // yağmur dinerken güneş açıyor, müzik de o an giriyor
    const guc = yumusak(0, 3, s) * (1 - yumusak(YAGMUR - 4, YAGMUR - 0.5, s));
    D.damla = (D.damla || 0) + dt * 75 * guc;
    while (D.damla > 1) { D.damla--; const a = ZAR() * 6.28, r = Math.sqrt(ZAR()) * 0.93; camur.damla(Math.cos(a) * r, Math.sin(a) * r, 0.022 + ZAR() * 0.035); }
    halkaSac(dt, guc); Ses.yagmur(guc);
    if (s > 3) camur.islakla(dt * 0.19);
    camur.eri(yumusak(2, 8, s) * Math.min(1, dt * 60));
    if (s > YAGMUR) { D.kuru = 0; D.catlak = 0; Ses.yagmur(0); bahceyeKat(); gec('filiz'); }
  } else if (D.evre === 'filiz') {
    ipucuYaz(s < 1.5 ? '' : s < 7 ? 'filiz' : 'buyur'); if (s > 5) el.classList.remove('acik');
    D.boy = sikistir(s / BUYUME); camur.islakla(-dt * 0.12);
    D.kuru = 0.6 * yumusak(4, BUYUME, s);                // ıslak çamur ağır ağır bahçenin toprağına karışıyor
    if (s > BUYUME + 2) { bahceyeKaydet(); gec('kal'); bahceyeBak(); }
  } else if (D.evre === 'kal') {
    if (s > 2.5) { ipucuYaz('kal'); yeni.hidden = false; }
  }
  D.gunes += (gunesHedef - D.gunes) * Math.min(1, dt * 0.7);
  D.yas += (yasHedef - D.yas) * Math.min(1, dt * (yasHedef ? 0.35 : 0.08));
  if (camur.catlakSira) camur.catlakSurdur();
  if (camur.dalgaVar) camur.dalgalan();
  // Kamera hiç atlamıyor, ağır ağır kayıyor.
  const k = 1 - Math.exp(-dt * ((D.evre === 'kal' && s > 4) || D.evre === 'bahce' ? 9 : 2.4));
  K.x += (K.hx - K.x) * k; K.y += (K.hy - K.y) * k; K.u *= Math.pow(K.hu / K.u, k);
}

// ---------- 5. ÇİZ ----------
// Güneş ağır ağır dönüyor. Bitkilerin gölgesi sabit kalıyor, yoksa hepsini her karede baştan çizmem gerekirdi.
const gunesYonu = () => { const a = -2.25 + Math.sin(D.saat * 0.012) * 0.16; return [Math.cos(a), Math.sin(a), 0.80]; };
const halkalar = [];
function halkaSac(dt, guc) {
  for (let n = dt * 130 * guc + ZAR(); n > 1; n--) halkalar.push([ZAR() * G, ZAR() * Y, D.saat]);
}

function ustCiz() {
  const c = uc, ruz = D.saat * 0.9, dur = Math.abs(K.hu / K.u - 1) < 0.004 && Math.hypot(K.hx - K.x, K.hy - K.y) * K.u < 0.6;
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, G, Y);
  // Yakındaysa çizgi olarak, uzaktaysa ya da kamera kayıyorsa hazır resminden.
  const gor = bahce.slice(-EN_COK).filter((b) => b !== bizim || D.evre === 'kal').filter((b) => Math.abs(ex(b.x) - G / 2) < G / 2 + K.u * RESIM_R && Math.abs(ey(b.y) - Y / 2) < Y / 2 + K.u * RESIM_R);
  const canli = gor.length < 26 && (dur || K.u > RESIM * 0.8);
  for (const b of gor) { c.save(); c.translate(ex(b.x), ey(b.y)); yosun(c, K.u, 1); c.restore(); }   // önce hepsinin dibi, yoksa komşunun yaprağını örtüyor
  for (const b of gor) {
    const x = ex(b.x), y = ey(b.y);
    if (canli) { c.save(); c.translate(x, y); bitkiCiz(c, K.u, b, ruz); c.restore(); }
    else { const r = K.u * RESIM_R; c.drawImage(bitkiResmi(b), x - r, y - r, r * 2, r * 2); }
  }
  if (D.evre === 'filiz' && bizim) {
    c.save(); c.translate(ex(bizim.x), ey(bizim.y));
    yosun(c, K.u, D.boy);
    for (const f of bizim.cevre) fidan(c, K.u, f, D.boy, 0, SABIT_GOLGE, ruz);
    anaBitki(c, K.u, 0, 0, D.tohum, sikistir((D.boy - 0.12) / 0.88), 0, SABIT_GOLGE, ruz);
    c.restore();
  }

  // Üstüne gelinen bitkinin tohumu kimden geldi, kime gitti
  if (gezilir() && D.secili) {
    const i = bahce.indexOf(D.secili); c.strokeStyle = '#fbf4e8'; c.lineWidth = 1.6; c.setLineDash([7, 6]);
    for (const [a, b] of [[bahce[i - 1], bahce[i]], [bahce[i], bahce[i + 1]]]) {
      if (!a || !b) continue; c.beginPath(); c.moveTo(ex(a.x), ey(a.y)); c.lineTo(ex(b.x), ey(b.y)); c.stroke();
      tohumCiz(c, ex((a.x + b.x) / 2), ey((a.y + b.y) / 2), 6, Math.atan2(b.y - a.y, b.x - a.x), SABIT_GOLGE);
    }
    c.setLineDash([]);
  }

  // yağmurun halkaları
  c.strokeStyle = '#fbf4e8'; c.lineWidth = 1;
  for (let i = halkalar.length - 1; i >= 0; i--) {
    const [x, y, t] = halkalar[i], q = (D.saat - t) / 0.45; if (q > 1) { halkalar.splice(i, 1); continue; }
    c.globalAlpha = 0.5 * (1 - q); c.beginPath(); c.arc(x, y, 1 + q * 8, 0, 6.29); c.stroke();
  }
  c.globalAlpha = 1;

  // komşudan gelen tohum
  if (D.evre === 'gelis' || (D.evre === 'camur' && D.sure < 1.2)) {
    const { x, y, k, yuk } = tohumYeri();
    const r = Math.max(8, K.u * 0.024) * (D.evre === 'camur' ? 1 - D.sure / 1.2 : 1) * (1 + yuk * 0.4);
    if (r > 0.5) tohumCiz(c, ex(x), ey(y), r, k * 5, [SABIT_GOLGE[0] * (1 + yuk * 5), SABIT_GOLGE[1] * (1 + yuk * 5)]);
  }
}
function ciz() {
  camur.ciz({ kuru: D.kuru, catlak: D.catlak, gunes: D.gunes, gunesYon: gunesYonu(), saat: D.saat, yas: D.yas, px: G / K.u / camurT.width,
    merkez: [D.yer.x, D.yer.y], bak: [K.x - D.yer.x, K.y - D.yer.y], yari: [G / 2 / K.u, Y / 2 / K.u] });
  ustCiz();
}

// ---------- 6. DÜĞMELER ----------
function kapatNedir() { nedir.hidden = true; al('nedirDugme').setAttribute('aria-expanded', 'false'); al('nedirDugme').textContent = yazi(DUGMELER.nedir); }
al('nedirDugme').addEventListener('click', () => {
  if (!nedir.hidden) return kapatNedir();
  nedir.hidden = false; al('nedirDugme').setAttribute('aria-expanded', 'true'); al('nedirDugme').textContent = yazi(DUGMELER.kapat);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') kapatNedir(); });
yeni.addEventListener('click', () => { yeniYer(); gec('gelis'); });
basla.addEventListener('click', () => { basla.hidden = true; Ses.ac(); yeniYer(); gec('gelis'); });
sesD.addEventListener('click', () => { Ses.degistir(); yazilariKoy(); });
duzey.addEventListener('input', () => { Ses.ayarla(duzey.value / 100); yazilariKoy(); });
function yazilariKoy() {
  al('nedirDugme').textContent = yazi(nedir.hidden ? DUGMELER.nedir : DUGMELER.kapat); yeni.textContent = yazi(DUGMELER.yeni); basla.textContent = yazi(DUGMELER.basla);
  sesD.textContent = yazi(Ses.acikMi() ? DUGMELER.sesAcik : DUGMELER.sesKapali); sesD.setAttribute('aria-pressed', Ses.acikMi()); duzey.value = Ses.duzey() * 100; duzey.setAttribute('aria-label', yazi(DUGMELER.sesDuzeyi)); etiket.hidden = true;
  nedir.innerHTML = `<h2>${yazi(NEDIR.ai.ad)}</h2><p>${yazi(NEDIR.ai)}</p><h2>${yazi(NEDIR.ad)}</h2>` + yazi(NEDIR).map((p) => `<p>${p}</p>`).join('') + `<p><a href="${NEDIR.bag}" target="_blank" rel="noopener">${yazi(NEDIR.bagAd)} →</a></p>`
    + `<h2>${yazi(NEDIR.ses.ad)}</h2><ul>` + NEDIR.ses.kaynak.map((k) => `<li>${yazi(k.ad)}: ${k.kim.map(([ad, yer]) => `<a href="${yer}" target="_blank" rel="noopener">${ad}</a>`).join(', ')}</li>`).join('') + '</ul>';
  const ad = D.ipucu; D.ipucu = null; ipucuYaz(ad);
}

// ---------- 7. BAŞLA ----------
// Hangi bitkiler benim, yalnız bu tarayıcı biliyor.
const BENIM = 'earthen-benim';
function benimOku() { try { return JSON.parse(localStorage.getItem(BENIM)) || []; } catch { return []; } }
function benimYaz(n) { try { localStorage.setItem(BENIM, JSON.stringify([...benimOku(), n])); } catch { /* gizli pencere */ } }
async function ortakGetir() {
  if (!ORTAK) return;
  try {
    const l = await Promise.race([ortakOku(), new Promise((_, ol) => setTimeout(ol, 7000))]), benim = benimOku(); 
    bahce = l.map((b) => ({ ...b, sen: benim.includes(b.n) })); bahce.forEach(bitkiHazirla); yeniYer(); if (!D.gezdi) bahceyeBak();
  } catch {                  // internet yoksa bu tarayıcıdaki bahçeyi gösteriyorum
    bahce = bahceOku(); bahce.forEach(bitkiHazirla); yeniYer(); bahceyeBak();
  }
}

let onceki = 0, ort = 0.016, sonAyar = 0, sonCizim = 0;
function kare(z) {
  requestAnimationFrame(kare);
  const gecen = (z - onceki) / 1000 || 0.016, dt = Math.min(0.08, gecen); onceki = z;
  // Bilgisayar yetişemiyorsa toprağı biraz daha az noktayla çiziyorum, el gecikmesin.
  // Çok uzun ara, sekme arkada demek. Onu saymıyorum.
  if (gecen < 0.12) ort += (gecen - ort) * 0.04;
  if (ort > 0.026 && D.netlik > 0.55 && z - sonAyar > 2500) { D.netlik *= 0.82; sonAyar = z; ort = 0.016; netlikKur(); }
  for (let i = 0; i < HIZ; i++) adim(dt);
  if (MANZARA && z - sonCizim < 60) return;       // proje sayfasını yavaşlatmasın diye seyrek çiziyorum
  sonCizim = z; ciz();
}
yazilariKoy(); document.body.classList.toggle('manzara', MANZARA);
if (camur) { yeniYer(); gec('bahce'); boyutla(); ortakGetir().then(() => {      // bahçe gelmeden başlatmıyorum, tohum ondan çıkacak
    if (!MANZARA) { basla.hidden = false; return; }
    K.x = K.hx; K.y = K.hy; K.u = K.hu; ciz(); parent.postMessage('bahce-hazir', '*');
  });
  addEventListener('resize', boyutla); requestAnimationFrame(kare); }
else { G = innerWidth; ipucu.classList.remove('bos'); ipucu.textContent = yazi(DESTEK_YOK); }
