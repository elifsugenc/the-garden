// Sesler. Hepsi gerçek kayıt, kaynakları README'de.
// Arkada hep hafif bir rüzgâr var. Dokununca çamur, kuruyunca çatlak, sonra yağmur.
// Müzik ancak yağmur dinerken, güneş açınca giriyor.

// ---------- 1. AYARLAR ----------
const SEVIYE = { ruzgar: 0.2, yagmur: 0.5, camur: 1, catlak: 0.6, dusme: 0.6, muzik: 0.55 };
const DONEN = ['ruzgar', 'yagmur', 'camur', 'muzik'];    // sürekli çalanlar
const EK_YERI = 2;            // sonunu başına kaç saniyede karıştırıyorum
const KAYIT = {};             // kayit/ klasöründeki dosyalar burayı dolduruyor
const KESIM = {};             // kısa seslerin dosyadaki yerleri: [başı, süresi]

const Ses = (() => {
  let ctx = null, cikis = null, istek = true, duzey = 0.7, evre = 'bahce', yagmurGuc = 0, gunesli = false, sonSuru = 0;
  const tampon = {}, donen = {}, sonCalma = {}, kayma = {};
  try { istek = localStorage.getItem('earthen-ses') !== '0'; duzey = sikistir(Number(localStorage.getItem('earthen-duzey') || 0.7)); } catch { /* gizli pencere */ }
  const an = () => ctx.currentTime, calisiyor = () => ctx && istek && ctx.state === 'running';
  const kulak = () => duzey * duzey * 1.6;       // kulak düz artışı eşit duymuyor, o yüzden karesini alıyorum
  const git = (p, v, sure) => { p.cancelScheduledValues(an()); p.setTargetAtTime(v, an(), sure / 3); };

  // ---------- 2. KAYITLARI AÇ ----------
  // Dosyalar metin olarak duruyor, çünkü çift tıklayınca açılan sayfa ses dosyası okuyamıyor.
  async function kayitAc(ad) {
    const m = atob(KAYIT[ad]), b = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) b[i] = m.charCodeAt(i);
    KAYIT[ad] = null;
    const t = await new Promise((ok, ol) => ctx.decodeAudioData(b.buffer, ok, ol));
    tampon[ad] = DONEN.includes(ad) && ad !== 'muzik' ? bagla(t) : t;      // müziğin kendi bitişi var
    if (KESIM[ad]) kayma[ad] = ilkSes(t);
    if (DONEN.includes(ad)) dondur(ad);
  }
  // Her tarayıcı kaydın başına biraz farklı boşluk koyuyor, ilk sesin yerini kendim buluyorum.
  function ilkSes(t) { const d = t.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.05) i++; return Math.max(0, i / t.sampleRate - 0.006); }
  function bagla(t) {   // sonunu başına karıştırıyorum, döndüğü yer duyulmasın
    const pay = t.sampleRate * 0.06 | 0, ek = t.sampleRate * EK_YERI | 0, n = t.length - pay * 2 - ek, y = ctx.createBuffer(t.numberOfChannels, n, t.sampleRate);
    for (let k = 0; k < t.numberOfChannels; k++) {
      const a = t.getChannelData(k).subarray(pay), o = y.getChannelData(k); o.set(a.subarray(0, n));
      for (let i = 0; i < ek; i++) { const g = i / ek * Math.PI / 2; o[i] = a[i] * Math.sin(g) + a[n + i] * Math.cos(g); }
    }
    return y;
  }
  function dondur(ad) {
    const g = ctx.createGain(), p = ctx.createStereoPanner(); g.gain.value = 0; g.connect(p); p.connect(cikis); donen[ad] = { g, p, k: null };
    if (ad !== 'muzik') { baslat(ad, Math.random() * tampon[ad].duration); }      // müzik baştan başlıyor, ötekiler rastgele yerden
    seviyeler();
  }
  function baslat(ad, nerden) {
    const s = donen[ad]; if (s.k) s.k.stop(); s.k = ctx.createBufferSource(); s.k.buffer = tampon[ad]; s.k.loop = true; s.k.connect(s.g); s.k.start(0, nerden);
  }
  function yukle() { for (const ad in KAYIT) if (KAYIT[ad]) kayitAc(ad).catch((h) => console.warn('kayıt açılmadı', ad, h)); }

  // ---------- 3. HANGİSİ NE KADAR ----------
  function seviyeler() {
    const muzikli = gunesli || evre === 'filiz' || evre === 'kal';
    if (donen.ruzgar) git(donen.ruzgar.g.gain, SEVIYE.ruzgar * (muzikli ? 0.6 : 1), 4);
    if (donen.yagmur) git(donen.yagmur.g.gain, SEVIYE.yagmur * yagmurGuc, 1.2);
    const m = donen.muzik; if (!m) return;
    if (muzikli && !m.acik) { m.acik = true; baslat('muzik', 0); git(m.g.gain, SEVIYE.muzik, 3); }
    if (!muzikli && m.acik) { m.acik = false; git(m.g.gain, 0, 2); }
  }
  // Uzun kaydın içinden rastgele bir vuruş alıyorum, hep aynı ses çıkmasın.
  function parca(ad, guc, x, enAz) {
    if (!calisiyor() || !tampon[ad]) return;
    const t = an(); if (t - (sonCalma[ad] || -9) < enAz) return; sonCalma[ad] = t;
    const l = KESIM[ad], [bas, sure] = l[Math.random() * l.length | 0], k = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
    k.buffer = tampon[ad]; k.playbackRate.value = 0.92 + Math.random() * 0.16; p.pan.value = x * 0.6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(SEVIYE[ad] * guc, t + 0.006); g.gain.setValueAtTime(SEVIYE[ad] * guc, t + sure * 0.7); g.gain.linearRampToValueAtTime(0, t + sure);
    k.connect(g); g.connect(p); p.connect(cikis); k.start(t, kayma[ad] + bas, sure * 1.1 + 0.05); k.stop(t + sure + 0.05);
  }

  // ---------- 4. AÇ KAPA ----------
  // Tarayıcı, sayfaya dokunulmadan ses çalmaya izin vermiyor. İlk dokunuşta açılıyor.
  function ac() {
    if (!istek) return;
    if (!ctx) {
      const Tur = window.AudioContext || window.webkitAudioContext; if (!Tur) return;
      ctx = new Tur(); cikis = ctx.createGain(); cikis.gain.value = 0;
      const s = ctx.createDynamicsCompressor(); s.threshold.value = -8; s.ratio.value = 8; cikis.connect(s); s.connect(ctx.destination);
    }
    yukle(); ctx.resume().then(() => git(cikis.gain, kulak(), 0.6)).catch(() => {});
  }
  addEventListener('pointerup', () => { if (!ctx || ctx.state !== 'running') ac(); });
  addEventListener('load', () => { if (ctx) yukle(); });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : istek && ctx.resume(); });

  return {
    ac, acikMi: () => istek, duzey: () => istek ? duzey : 0,
    ayarla(v) {
      if (v > 0) duzey = v; const acik = v > 0; try { localStorage.setItem('earthen-duzey', duzey); localStorage.setItem('earthen-ses', acik ? '1' : '0'); } catch { /* gizli pencere */ }
      istek = acik; if (!ctx) return; if (acik && ctx.state !== 'running') ac(); else git(cikis.gain, acik ? kulak() : 0, 0.15);
    },
    degistir() {
      istek = !istek; try { localStorage.setItem('earthen-ses', istek ? '1' : '0'); } catch { /* gizli pencere */ }
      if (istek) ac(); else if (ctx) { git(cikis.gain, 0, 0.5); setTimeout(() => { if (!istek) ctx.suspend(); }, 800); }
    },
    gunes() { if (gunesli) return; gunesli = true; if (ctx) seviyeler(); },
    evre(ad) { evre = ad; gunesli = false; if (ad !== 'yagmur') yagmurGuc = 0; if (ctx) seviyeler(); },
    yagmur(guc) { if (Math.abs(guc - yagmurGuc) < 0.03 && guc) return; yagmurGuc = guc; if (ctx) seviyeler(); },
    // Parmak yürüdükçe çamurun kaydı açılıyor, durunca kısılıyor.
    suru(hiz, x) {
      const s = donen.camur; if (!s || !calisiyor()) return;
      const t = an(); if (t - sonSuru > 0.6) baslat('camur', Math.random() * tampon.camur.duration); sonSuru = t;
      const v = SEVIYE.camur * Math.pow(hiz, 0.5); s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(v, t, 0.05); s.g.gain.setTargetAtTime(0, t + 0.12, 0.09); s.p.pan.setTargetAtTime(x * 0.5, t, 0.1);
    },
    dokun: (x) => parca('dusme', 0.35, x, 0.1),
    dusme: () => parca('dusme', 1, 0, 0.1),
    catla: (guc, x) => parca('catlak', guc, x, 0.07),
  };
})();
