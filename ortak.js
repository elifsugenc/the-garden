// Ortak bahçe: herkes aynı bahçeyi görüyor, senin tohumun senden önceki kişiden geliyor.
// Kaydedilen: bitkinin sırası, tohumu, zamanı. Yazdığın, ismin, yerin yok.
// Kuralları firebase-kurallari.txt içinde.

// ---------- 1. AYARLAR ----------
const ORTAK_ACIK = true;         // false yapınca bahçe yalnız bu tarayıcıda kalıyor
const ORTAK_YER = 'projects/the-garden-cefd0/databases/(default)/documents';
const ORTAK_ADRES = 'https://firestore.googleapis.com/v1/' + ORTAK_YER;
const ORTAK_BOLUM = 'earthen-bahce';
const SAYFA_BOYU = 300;
// Tohumun alanları ve izin verdiğim sınırlar. Bozuk bir kayıt bahçeyi bozmasın.
const TOHUM_SINIR = { yaprak: [6, 19, 1], uzun: [0.2, 0.5], en: [0.01, 0.06], kivrim: [-1, 1], gul: [0, 7, 1], calki: [0, 1], renk: [0, 1], kod: [0, 1000000, 1] };

// ---------- 2. ÇEVİRİ ----------
function belgeYap(n, t) {
  const f = { n: { integerValue: String(n) } };
  for (const a in TOHUM_SINIR) f[a] = TOHUM_SINIR[a][2] ? { integerValue: String(t[a]) } : { doubleValue: t[a] };
  return f;
}
function belgeOku(b) {
  const f = b.fields || {}, sayi = (a) => Number(f[a] && (f[a].integerValue !== undefined ? f[a].integerValue : f[a].doubleValue));
  const n = sayi('n'), t = { no: n }, gun = f.z && f.z.timestampValue;
  for (const a in TOHUM_SINIR) { const v = sayi(a), [en, cok, tam] = TOHUM_SINIR[a]; if (!(v >= en && v <= cok) || (tam && !Number.isInteger(v))) return null; t[a] = v; }
  if (!Number.isInteger(n) || n < 0 || !gun) return null;
  return { n, t, gun: gunYaz(new Date(gun)) };
}

// ---------- 3. OKUMA VE YAZMA ----------
async function ortakIste(yol, govde) {
  const c = await fetch(ORTAK_ADRES + yol, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  if (!c.ok) throw new Error(String(c.status));
  return c.json();
}
async function ortakOku(bas = 0) {     // bas: bu sıradan sonrakiler
  const hepsi = [];
  for (; ;) {
    const c = await ortakIste(':runQuery', { structuredQuery: { from: [{ collectionId: ORTAK_BOLUM }], where: { fieldFilter: { field: { fieldPath: 'n' }, op: 'GREATER_THAN_OR_EQUAL', value: { integerValue: String(bas) } } }, orderBy: [{ field: { fieldPath: 'n' } }], limit: SAYFA_BOYU } });
    const b = c.filter((s) => s.document); hepsi.push(...b.map((s) => belgeOku(s.document)).filter(Boolean));
    if (b.length < SAYFA_BOYU) return hepsi;
    bas = Number(b[b.length - 1].document.fields.n.integerValue) + 1;
  }
}
// Kaydın adı bitkinin sırası. Sen yazarken başkası ektiyse 409 geliyor, o zaman yeni sırayı sorup oraya yazıyorum.
// 403 çoğu zaman "az önce biri ekti, biraz bekle" demek.
async function ortakYaz(n, t) {
  for (let dene = 0; dene < 6; dene++) {
    try {
      await ortakIste(':commit', { writes: [{ update: { name: `${ORTAK_YER}/${ORTAK_BOLUM}/${n}`, fields: belgeYap(n, t) }, updateTransforms: [{ fieldPath: 'z', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] });
      return n;
    } catch (h) {
      if (h.message === '409') { const l = await ortakOku(n); n = l.length ? l[l.length - 1].n + 1 : n + 1; continue; }
      if (h.message !== '403') throw h;
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
  throw new Error('dolu');
}
