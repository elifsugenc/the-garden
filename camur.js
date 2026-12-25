// Çamurun kendisi. Yüzeyi bir yükseklik haritası olarak tutuyorum,
// her kare elle bozuyorum, sonra ekran kartı ışığı ve gölgeyi hesaplıyor.
// Birim: çamur karesinin yarısı 1. Ortası 0,0, y aşağı doğru.
// Karenin dışı bahçenin toprağı, orası hiç bozulmuyor.

// ---------- 1. AYARLAR ----------
const CAMUR_R = 0.93;        // çamur dairesinin yarıçapı
const KAFES = matchMedia('(pointer: coarse)').matches ? 288 : 384;   // haritanın kenarı, telefonda daha küçük
const PARMAK_R = 0.03;       // parmağın kalınlığı
const PARMAK_DERIN = 0.036;  // parmak ne kadar batıyor
const BUYUK_PLAKA = 24;      // ilk açılan büyük çatlak parçaları
const KUCUK_PLAKA = 160;     // sonra açılan küçükler

// ---------- 2. YARDIMCILAR ----------
const sikistir = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const yumusak = (a, b, v) => { v = sikistir((v - a) / (b - a)); return v * v * (3 - 2 * v); };

function zarAt(tohum) {                      // hep aynı sırayı veren rastgele sayı
  let s = tohum >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Kenarları birbirini tutan bulut dokusu. Döşenince ek yeri görünmüyor.
function bulut(boy, ilk, kat, zar) {
  const cikis = new Float32Array(boy * boy);
  let guc = 1, toplam = 0;
  for (let k = 0, n = ilk; k < kat; k++, n *= 2, guc *= 0.5) {
    const nokta = Float32Array.from({ length: n * n }, zar);
    for (let y = 0; y < boy; y++) {
      const fy = y / boy * n, y0 = fy | 0, y1 = (y0 + 1) % n, ty = yumusak(0, 1, fy - y0);
      for (let x = 0; x < boy; x++) {
        const fx = x / boy * n, x0 = fx | 0, x1 = (x0 + 1) % n, tx = yumusak(0, 1, fx - x0);
        const a = nokta[y0 * n + x0], b = nokta[y0 * n + x1], c = nokta[y1 * n + x0], d = nokta[y1 * n + x1];
        cikis[y * boy + x] += guc * (a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty);
      }
    }
    toplam += guc;
  }
  for (let i = 0; i < cikis.length; i++) cikis[i] /= toplam;
  return cikis;
}

// ---------- 3. IŞIK ----------
const TEPE = `#version 300 es
in vec2 k; out vec2 p; uniform vec2 bak, yari;
void main(){ p = bak + vec2(k.x, -k.y) * yari; gl_Position = vec4(k, 0., 1.); }`;

const IS_IK = `#version 300 es
precision highp float;
in vec2 p; out vec4 renk;
uniform sampler2D T;   // yükseklik, ıslaklık, parça, dalga
uniform sampler2D C;   // büyük çatlak uzaklığı ve saati, küçük çatlak uzaklığı ve saati
uniform sampler2D G;   // bulut dokuları
uniform sampler2D S;   // saman ve tohum kırıntıları
uniform float kuru, catlak, gunes, kafes, px, saat, yas;
uniform vec3 gunesYon;
uniform vec2 merkez;     // çamurun bahçedeki yeri
const float R = ${CAMUR_R.toFixed(2)};

// Doku döşenince uzaktan hep aynı desen görünüyordu. Toprağı büyük lekelere bölüyorum,
// her leke dokunun başka bir yerini kullanıyor, lekeler birbirine karışarak geçiyor.
vec2 kayA, kayB; float gecis, yakin;
float rast(vec2 i){ vec3 a = fract(vec3(i.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
void lekeSec(vec2 w){
  vec2 c = mat2(.91, .42, -.42, .91) * w * .42 + 200., ci = floor(c), cf = smoothstep(0., 1., c - ci);
  float l = mix(mix(rast(ci), rast(ci + vec2(1., 0.)), cf.x), mix(rast(ci + vec2(0., 1.)), rast(ci + 1.), cf.x), cf.y) * 4.;
  float i = floor(l); gecis = smoothstep(0., 1., l - i);
  kayA = fract(sin(vec2(i * 12.9, i * 78.2) + 1.7) * 437.5); kayB = fract(sin(vec2((i + 1.) * 12.9, (i + 1.) * 78.2) + 1.7) * 437.5);
}
vec4 serbest(vec2 u){ return mix(texture(G, u + kayA), texture(G, u + kayB), gecis); }
// Bir de üç ayrı açıyı üst üste koyuyorum.
float toprak(vec2 w){
  return texture(G, mat2(.80, .60, -.60, .80) * w * .083).r * .42
       + serbest(mat2(.28, .96, -.96, .28) * w * .149).r * .34
       + serbest(mat2(-.56, .83, -.83, -.56) * w * .311).r * .24;
}
float alan(vec2 w){      // bulut gölgesi için, yürüdüğünden lekesiz hali yetiyor
  return texture(G, mat2(.80, .60, -.60, .80) * w * .083).r * .42
       + texture(G, mat2(.28, .96, -.96, .28) * w * .149 + .37).r * .34
       + texture(G, mat2(-.56, .83, -.83, -.56) * w * .311 + .71).r * .24;
}
// Büyütünce kare kare görünmesin diye yumuşatarak okuyorum.
vec4 oku(vec2 q){
  vec2 u = (q * .5 + .5) * kafes - .5, i = floor(u), f = u - i;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w3 = f * f * f / 6.;
  vec2 w1 = (4. - 6. * f * f + 3. * f * f * f) / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (i - .5 + w1 / g0) / kafes, b = (i + 1.5 + w3 / g1) / kafes;
  return (texture(T, a) * g0.x + texture(T, vec2(b.x, a.y)) * g1.x) * g0.y
       + (texture(T, vec2(a.x, b.y)) * g0.x + texture(T, b) * g1.x) * g1.y;
}
float catlakMi(vec2 q, float k, out float kalkik){
  vec4 c = texture(C, q * .5 + .5);
  float pt = (texture(G, (q + merkez) * 5.).g - .5) * .005;
  float w1 = .0125 * smoothstep(c.y, c.y + .3, catlak) * k, w2 = .0065 * smoothstep(c.w, c.w + .25, catlak) * k;
  float d1 = c.x + pt, d2 = c.z + pt * .8;
  kalkik = exp(-max(d1, 0.) / .022) * w1 * .55 + exp(-max(d2, 0.) / .014) * w2 * .6;
  float e = .0022 + px;
  float a = w1 < .0006 ? 0. : 1. - smoothstep(w1 - e, w1 + e * .6, d1);
  float b = w2 < .0006 ? 0. : 1. - smoothstep(w2 - e, w2 + e * .6, d2);
  return max(a, b * .85);
}
// Islak çamur bitip bahçenin toprağı başlıyor. Keskin bir sınır yok.
float icMi(vec2 q){ return 1. - smoothstep(R - .24, R - .02, length(q) + (texture(G, (q + merkez) * .45).r - .5) * .22); }
float disKuru(vec2 q){
  return clamp(.62 + (toprak(q + merkez) - .5) * .85, .3, .92) * (1. - yas * .82);
}
float yuzey(vec2 q, float m, float kd, out vec4 t, out float cr){
  vec2 w = q + merkez;
  t = m > 0. ? oku(q) : vec4(0., 0., .5, 0.);
  float k = mix(kd, kuru * (1. - t.g), m), kalkik = 0.; cr = 0.;
  if (m > 0.) { cr = catlakMi(q, kuru * (1. - t.g) * m, kalkik); t.r *= m; t.a *= m; }
  vec2 tane = texture(G, w * 2.3).ba;
  float h = t.r + (serbest(w * 1.1).r - .5) * .022 * max(yakin, m) + (serbest(mat2(.80, .60, -.60, .80) * w * .29).r - .5) * .045 * (1. - m) + (tane.x - .5) * mix(.0018, .0036, k) * max(yakin, .15);
  h += (tane.y - .5) * mix(.0002, .0026, k) * max(yakin, .15);
  h += t.a * .022 + kalkik - cr * .03;
  h += texture(S, w * .5).a * .0022;
  return h;
}
// Geçen bulutların gölgesi. Beklerken zamanın geçtiği buradan anlaşılıyor.
float bulutGolgesi(vec2 w){
  float b = alan(w * .62 + vec2(saat * .042, saat * .019));
  return 1. - .40 * smoothstep(.50, .62, b) * gunes;
}
void main(){
  vec2 w = p + merkez; float m = icMi(p); lekeSec(w);
  yakin = 1. - smoothstep(.009, .036, px);      // uzaklaştıkça küçük tanecikler siliniyor, gözün gördüğü gibi. Yoksa örgü gibi duruyor
  vec4 t, bos; float cr, b1, b2, kd = disKuru(p); float e = max(px, .0016);
  float h = yuzey(p, m, kd, t, cr), hx = yuzey(p + vec2(e, 0.), m, kd, bos, b1), hy = yuzey(p + vec2(0., e), m, kd, bos, b2);
  float k = mix(kd, kuru * (1. - t.g), m);
  vec3 n = normalize(vec3(-(hx - h) / e, -(hy - h) / e, .82));

  // kendi çıkıntılarının gölgesi
  float ust = 0.; vec2 yon = gunesYon.xy / gunesYon.z * .9; float h0 = texture(T, p * .5 + .5).r;
  if (m > 0.) for (int i = 1; i <= 9; i++) {
    float y = float(i) * .0055;
    ust = max(ust, (texture(T, (p + yon * y) * .5 + .5).r - h0 - y) / (.004 + y * .22));
  }
  float golge = 1. - clamp(ust, 0., 1.) * .8 * m;

  // çukurlara daha az ışık giriyor
  float cevre = 0.;
  if (m > 0.) for (int i = 0; i < 8; i++) { float a = float(i) * .785; cevre += texture(T, (p + vec2(cos(a), sin(a)) * .028) * .5 + .5).r; }
  float cukur = 1. - clamp((cevre / 8. - h0) * 17., 0., .55) * m;

  float desen = 0., ince = mix(.5, texture(G, w * 3.1).b, yakin);
  if (yakin > 0.) desen += yakin * mix(toprak(w * 3.1 + 5.), serbest(mat2(.6, .8, -.8, .6) * w * 1.3).r, .6);
  if (yakin < 1.) desen += (1. - yakin) * (.5 + (mix(toprak(w * .8 + 3.), toprak(mat2(.7, .7, -.7, .7) * w * 1.7), .4) - .5) * 1.25);
  vec3 yas = mix(vec3(.165, .064, .034), vec3(.270, .116, .062), desen * .75 + ince * .35);
  vec3 kup = mix(vec3(.440, .262, .168), vec3(.640, .445, .315), desen * .55 + ince * .45);
  kup *= .86 + .26 * mix(toprak(w + 9.), t.b, m);                                     // her parça biraz farklı kuruyor
  vec3 a = mix(yas, kup, smoothstep(.0, 1., k + (desen - .5) * .5 * k * (1. - k) * 4.));
  vec4 sm = texture(S, w * .5);
  a = mix(a, sm.rgb * mix(.45, 1., k), sm.a * .8 * max(yakin, .25));

  float yapi = bulutGolgesi(w);
  float dif = max(dot(n, normalize(gunesYon)), 0.) * golge * yapi;
  vec3 isik = vec3(1.34, 1.19, .98) * dif * gunes * 1.62 + mix(vec3(.62, .57, .53), vec3(.50, .51, .56), gunes) * cukur * (.72 + .42 * (1. - gunes)) * (.6 + .4 * n.z);
  vec3 c = a * isik;

  // ıslak yüzey parlıyor, kuruyunca sönüyor
  float su = 1. - smoothstep(.0, .75, k);
  vec3 yari = normalize(normalize(gunesYon) + vec3(0., 0., 1.));
  float parlak = pow(max(dot(n, yari), 0.), 70.) * 1.0 + pow(max(dot(n, yari), 0.), 14.) * .10;
  vec3 yans = reflect(vec3(0., 0., -1.), n);
  float gok = smoothstep(.15, .98, yans.z) * .5 + .5 * smoothstep(-.6, .8, dot(yans.xy, gunesYon.xy));
  c += su * (vec3(1., .93, .82) * parlak * golge * yapi * gunes * .55 + mix(vec3(.86, .80, .72), vec3(.80, .84, .93), gunes) * gok * (.045 - .012 * (1. - gunes)) * cukur);

  c = mix(c, vec3(.035, .015, .008), cr * .86);               // çatlağın içi karanlık
  c = c / (1. + c * .18);
  c = pow(c, vec3(1. / 2.2));

  renk = vec4(c, 1.);
}`;

// ---------- 4. ÇAMUR ----------
function camurKur(tuval) {
  const gl = tuval.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return null;
  const N = KAFES, B = N * N;

  const parca = (tur, yazi) => {
    const s = gl.createShader(tur); gl.shaderSource(s, yazi); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, parca(gl.VERTEX_SHADER, TEPE));
  gl.attachShader(prog, parca(gl.FRAGMENT_SHADER, IS_IK));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'k'));
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'k'), 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const ad of ['kuru', 'catlak', 'gunes', 'kafes', 'px', 'gunesYon', 'saat', 'yas', 'merkez', 'bak', 'yari']) u[ad] = gl.getUniformLocation(prog, ad);

  const doku = (sira, ad, sar) => {
    gl.activeTexture(gl.TEXTURE0 + sira); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, sar); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, sar);
    gl.uniform1i(gl.getUniformLocation(prog, ad), sira);
  };
  doku(0, 'T', gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, null);
  doku(1, 'C', gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, null);

  // bulutlar
  const zar = zarAt(301), GB = 256;
  const g = [bulut(GB, 4, 5, zar), bulut(GB, 16, 4, zar), bulut(GB, 24, 3, zar), bulut(GB, 100, 2, zar)];
  const gd = new Uint8Array(GB * GB * 4);
  for (let i = 0; i < GB * GB; i++) for (let k = 0; k < 4; k++) gd[i * 4 + k] = 255 * sikistir((g[k][i] - 0.5) * 1.5 + 0.5);
  doku(2, 'G', gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GB, GB, 0, gl.RGBA, gl.UNSIGNED_BYTE, gd); ufalt();

  // saman kırıntıları. Projede çamurun içinde kil, su ve tohum var.
  const sam = document.createElement('canvas'); sam.width = sam.height = 1024;
  const sc = sam.getContext('2d'); sc.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = zar() * 1024, y = zar() * 1024, a = zar() * 6.3, L = 5 + zar() * 17, eg = (zar() - 0.5) * 0.6;
    sc.strokeStyle = ['#c99a52', '#b58343', '#dcb878', '#7a4d2a'][zar() * 4 | 0]; sc.lineWidth = 1 + zar() * 1.4;
    sc.beginPath(); sc.moveTo(x, y); sc.quadraticCurveTo(x + Math.cos(a + eg) * L * 0.5, y + Math.sin(a + eg) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); sc.stroke();
  }
  doku(3, 'S', gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sam); ufalt();

  // Uzaklaşınca doku kaynaşmasın diye küçük kopyaları da duruyor.
  function ufalt() { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }

  // haritalar
  const taban = new Float32Array(B), h = new Float32Array(B), islak = new Float32Array(B), plaka = new Float32Array(B);
  let d0 = new Float32Array(B), d1 = new Float32Array(B);
  const T = new Float32Array(B * 4), C = new Float32Array(B * 4);
  const kaba = bulut(N, 5, 3, zar);
  for (let i = 0; i < B; i++) h[i] = taban[i] = (kaba[i] - 0.5) * 0.05;
  C.fill(9);

  const M = {
    N, h, islak, kirli: true, dalgaVar: false, catlakSira: 0, gl,

    // Parmak bastığı yeri indiriyor, çıkan çamuru önüne ve yanlarına yığıyor. Çamur yok olmuyor.
    bas(x, y, dx, dy, r = PARMAK_R, derin = PARMAK_DERIN) {
      const dis = r * 1.9, uz = Math.hypot(dx, dy) || 1; dx /= uz; dy /= uz;
      const X0 = Math.max(1, ((x - dis + 1) / 2 * N) | 0), X1 = Math.min(N - 2, Math.ceil((x + dis + 1) / 2 * N));
      const Y0 = Math.max(1, ((y - dis + 1) / 2 * N) | 0), Y1 = Math.min(N - 2, Math.ceil((y + dis + 1) / 2 * N));
      let cikan = 0, pay = 0; const yer = [];
      for (let j = Y0; j <= Y1; j++) for (let i = X0; i <= X1; i++) {
        const px = (i + 0.5) / N * 2 - 1 - x, py = (j + 0.5) / N * 2 - 1 - y, q = Math.hypot(px, py) / r, s = j * N + i;
        if (q < 1) {
          const hedef = taban[s] - derin * Math.sqrt(1 - q * q);
          if (h[s] > hedef) { const fark = (h[s] - hedef) * 0.8; h[s] -= fark; cikan += fark; }
          islak[s] = Math.max(islak[s], 1 - q * q * 0.4);
        } else if (q < 1.9) {
          const on = 0.55 + 0.75 * Math.max(0, (px * dx + py * dy) / (q * r)), g = on * Math.sin((q - 1) / 0.9 * Math.PI);
          if (Math.hypot(px + x, py + y) < CAMUR_R - 0.05) { yer.push(s, g); pay += g; }
          islak[s] = Math.max(islak[s], (1.9 - q) * 0.7);
        }
      }
      if (pay > 0) for (let i = 0; i < yer.length; i += 2) {
        const s = yer[i], bosluk = sikistir(1 - (h[s] - taban[s]) / 0.03);   // yığın sonsuza kadar yükselmiyor
        h[s] += cikan * yer[i + 1] / pay * 0.62 * bosluk;
      }
      M.kirli = true;
    },

    // Islak çamur ağır ağır yayılıyor. Sadece dik yerler akıyor, yoksa yazı kendiliğinden silinirdi.
    yayil() {
      for (let j = 1; j < N - 1; j++) for (let i = j * N + 1, s = i + N - 2; i < s; i++) {
        const l = (h[i - 1] + h[i + 1] + h[i - N] + h[i + N]) * 0.25 - h[i];
        if (l > 0.003) h[i] += (l - 0.003) * 0.12; else if (l < -0.003) h[i] += (l + 0.003) * 0.12;
      }
      M.kirli = true;
    },

    damla(x, y, r) {
      const X0 = Math.max(2, ((x - r + 1) / 2 * N) | 0), X1 = Math.min(N - 3, Math.ceil((x + r + 1) / 2 * N));
      const Y0 = Math.max(2, ((y - r + 1) / 2 * N) | 0), Y1 = Math.min(N - 3, Math.ceil((y + r + 1) / 2 * N));
      for (let j = Y0; j <= Y1; j++) for (let i = X0; i <= X1; i++) {
        const q = Math.hypot((i + 0.5) / N * 2 - 1 - x, (j + 0.5) / N * 2 - 1 - y) / r;
        if (q < 1) { const s = j * N + i; islak[s] = Math.min(1, islak[s] + (1 - q * q) * 0.8); if (q < 0.35) d0[s] -= 0.55; }
      }
      M.dalgaVar = true;
    },

    // Yağmur altında: ıslanan yer eriyip düzleşiyor, su halka halka yayılıyor.
    eri(guc) {
      for (let j = 1; j < N - 1; j++) for (let i = j * N + 1, s = i + N - 2; i < s; i++) {
        const w = islak[i] * guc;
        h[i] += ((h[i - 1] + h[i + 1] + h[i - N] + h[i + N]) * 0.25 - h[i]) * 0.55 * w + (taban[i] - h[i]) * 0.006 * w;
      }
      M.kirli = true;
    },
    dalgalan() {
      let en = 0;
      for (let j = 1; j < N - 1; j++) for (let i = j * N + 1, s = i + N - 2; i < s; i++) {
        const v = ((d0[i - 1] + d0[i + 1] + d0[i - N] + d0[i + N]) * 0.5 - d1[i]) * 0.955;
        d1[i] = v; if (v > en) en = v;
      }
      const t = d0; d0 = d1; d1 = t; M.dalgaVar = en > 0.004; M.kirli = true;
      if (!M.dalgaVar) { d0.fill(0); d1.fill(0); }
    },
    // Yeni bir yere geçince çamur da yeni.
    tazele() { h.set(taban); islak.fill(0); d0.fill(0); d1.fill(0); C.fill(9); M.catlakSira = 0; gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, C); M.kirli = true; },
    islakla(miktar) { for (let i = 0; i < B; i++) islak[i] = sikistir(islak[i] + miktar); M.kirli = true; },
    ortIslak() { let t = 0; for (let i = 0; i < B; i += 7) t += islak[i]; return t / Math.ceil(B / 7); },

    // Çatlak ağı. Önce büyük parçalar, sonra her büyük parçanın içinde küçükler.
    // Gerçek çamurda da ikinci çatlak birincide bitiyor, onu geçmiyor.
    // Bir seferde yapsam ekran takılıyor, o yüzden satır satır.
    catlakBasla(tohum) {
      const z = zarAt(tohum), sac = (n) => {
        const kenar = Math.ceil(Math.sqrt(n * 1.27)), o = [];
        for (let j = 0; j < kenar; j++) for (let i = 0; i < kenar; i++) {
          const x = ((i + 0.1 + z() * 0.8) / kenar) * 2 - 1, y = ((j + 0.1 + z() * 0.8) / kenar) * 2 - 1;
          if (Math.hypot(x, y) < 1.08) o.push({ x, y, no: o.length, renk: z() });
        }
        return o;
      };
      const A = sac(BUYUK_PLAKA), K = sac(KUCUK_PLAKA);
      const enYakin = (l, x, y) => { let e = 9, b = null; for (const s of l) { const q = (s.x - x) ** 2 + (s.y - y) ** 2; if (q < e) { e = q; b = s; } } return b; };
      for (const a of A) a.ic = [];
      for (const s of K) enYakin(A, s.x, s.y).ic.push(s);
      M.ag = { A, tohum }; M.catlakSira = 1;
    },
    catlakSurdur() {
      const { A, tohum } = M.ag, saat = (a, b) => { const v = Math.sin((Math.min(a, b) * 127.1 + Math.max(a, b) * 311.7 + tohum % 1000) * 0.731) * 43758.5; return v - Math.floor(v); };
      const G = (x, y, k) => gd[(((y * GB) & 255) * GB + ((x * GB) & 255)) * 4 + k] / 255 - 0.5;
      const uzak = (l, x, y, ben) => {       // en yakın sınıra uzaklık ve o sınırdaki komşu
        let d = 9, kom = null;
        for (const s of l) if (s !== ben) {
          const ux = s.x - ben.x, uy = s.y - ben.y, L = Math.hypot(ux, uy);
          const q = (((ben.x + s.x) / 2 - x) * ux + ((ben.y + s.y) / 2 - y) * uy) / L;
          if (q < d) { d = q; kom = s; }
        }
        return [d, kom];
      };
      const bitis = Math.min(N, M.catlakSira - 1 + 26);
      for (let j = M.catlakSira - 1; j < bitis; j++) for (let i = 0; i < N; i++) {
        const s = j * N + i, x0 = (i + 0.5) / N * 2 - 1, y0 = (j + 0.5) / N * 2 - 1;
        if (x0 * x0 + y0 * y0 > 0.98) continue;
        const x = x0 + G(x0 * 0.7 + 3, y0 * 0.7 + 3, 0) * 0.16 + G(x0 * 0.9 + 3, y0 * 0.9 + 3, 1) * 0.022;
        const y = y0 + G(x0 * 0.7 + 3.4, y0 * 0.7 + 3.7, 0) * 0.16 + G(x0 * 0.9 + 3.6, y0 * 0.9 + 3.2, 1) * 0.022;
        let a = null, e = 9; for (const q of A) { const v = (q.x - x) ** 2 + (q.y - y) ** 2; if (v < e) { e = v; a = q; } }
        const [da, ka] = uzak(A, x, y, a);
        const iz = sikistir((taban[s] - h[s]) / 0.03) * 0.28;       // bastığın yer ince kaldı, önce orası çatlıyor
        const yol = G(x0 * 0.5 + 3.2, y0 * 0.5 + 3.9, 0) * 0.3;     // çatlak bir uçtan öbürüne yürüyor
        C[s * 4] = da; C[s * 4 + 1] = Math.max(0.01, saat(a.no, ka ? ka.no : 0) * 0.42 + 0.06 + yol - iz);
        let b = null; e = 9; for (const q of a.ic) { const v = (q.x - x) ** 2 + (q.y - y) ** 2; if (v < e) { e = v; b = q; } }
        const [db, kb] = b ? uzak(a.ic, x, y, b) : [9, null];
        C[s * 4 + 2] = db; C[s * 4 + 3] = Math.max(0.2, 0.36 + saat(b ? b.no + 60 : 0, kb ? kb.no + 60 : 0) * 0.8 + yol - iz);
        plaka[s] = b ? b.renk : a.renk;
      }
      M.catlakSira = bitis >= N ? 0 : bitis + 1;
      if (!M.catlakSira) { gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, C); M.kirli = true; }
    },

    ciz(d) {
      if (M.kirli) {
        for (let i = 0, k = 0; i < B; i++, k += 4) { T[k] = h[i]; T[k + 1] = islak[i]; T[k + 2] = plaka[i]; T[k + 3] = d0[i]; }
        gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, T);
        M.kirli = false;
      }
      gl.viewport(0, 0, tuval.width, tuval.height);
      gl.uniform1f(u.kuru, d.kuru); gl.uniform1f(u.catlak, d.catlak); gl.uniform1f(u.gunes, d.gunes);
      gl.uniform1f(u.kafes, N); gl.uniform1f(u.px, d.px); gl.uniform1f(u.saat, d.saat); gl.uniform1f(u.yas, d.yas);
      gl.uniform2f(u.merkez, ...d.merkez); gl.uniform2f(u.bak, ...d.bak); gl.uniform2f(u.yari, ...d.yari); gl.uniform3f(u.gunesYon, ...d.gunesYon);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
  return M;
}
