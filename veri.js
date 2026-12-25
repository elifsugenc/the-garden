// Sayfada görünen bütün yazılar. Türkçesi metin, İngilizcesi metinEn.
const YAZILAR = {
  bahce:   { metin: 'Burada herkes bir şey bıraktı.', metinEn: 'Everyone here let something go.' },
  bahcen:  { metin: 'Buraya bıraktıkların.', metinEn: 'What you have let go here.' },
  gelis:   { metin: 'Senden önceki kişinin tohumu sana geliyor.', metinEn: 'The seed of the person before you is coming to you.' },
  gelisSen:{ metin: 'Bir önceki bitkinin tohumu geliyor.', metinEn: 'The seed of the last plant is coming.' },
  ilk:     { metin: 'Toprağa ilk tohum düştü.', metinEn: 'The first seed fell on the ground.' },
  yaz:     { metin: 'Bırakmak istediğin bir şeyi çamura yaz.', metinEn: 'Write something you want to let go of, in the mud.' },
  cek:     { metin: 'Şimdi elini çek.', metinEn: 'Now take your hand away.' },
  bekle:   { metin: 'Sen dokunmazsan kuruyor.', metinEn: 'It only dries if you leave it alone.' },
  islandi: { metin: 'Elin onu yine ıslattı.', metinEn: 'Your hand made it wet again.' },
  catlak:  { metin: 'Kurudukça küçülüyor, o yüzden çatlıyor.', metinEn: 'It shrinks as it dries, so it cracks.' },
  filiz:   { metin: 'Aynı çamurdan başka bir şey çıkıyor.', metinEn: 'Something else grows from the same mud.' },
  buyur:   { metin: 'Büyümesini bekle. Bitince bahçede kalacak.', metinEn: 'Wait until it has grown. Only then it stays in the garden.' },
  kal:     { metin: 'Bıraktığın şey burada kaldı. Tohumu bir sonraki kişiye gidecek.', metinEn: 'What you let go stays here. Its seed will go to the next person.' },
};
const DUGMELER = {
  basla:  { metin: 'başla', metinEn: 'begin' },
  sesDuzeyi: { metin: 'ses seviyesi', metinEn: 'volume' },
  sesAcik:{ metin: 'ses açık', metinEn: 'sound on' },
  sesKapali: { metin: 'ses kapalı', metinEn: 'sound off' },
  yeni:   { metin: 'bir şey daha bırak', metinEn: 'let go of something else' },
  nedir:  { metin: 'bu ne?', metinEn: 'what is this?' },
  kapat:  { metin: 'kapat', metinEn: 'close' },
};
const ETIKET = { sen: { metin: 'sen', metinEn: 'you' } };
const NEDIR = {
  ai: { ad: { metin: 'AI kullanımı', metinEn: 'AI use' },
    metin: 'Kodlamada ve kısa yazılarda AI’dan yardım aldım. Geri kalan her şey insan yapımı.',
    metinEn: 'AI was used to help with the coding and the short texts. Everything else is human-made.' },
  ad: { metin: 'Bahçe', metinEn: 'The garden' },
  metin: [
    'The Earthen projemdeki teras bahçesinden çıktı. Orada insanların çamurdan yaptığı şeyler kuruyor, çatlıyor, dağılıyor ve bitkilere toprak oluyor.',
    'Yazdığın hiçbir yere kaydedilmiyor, için rahat bırakabilirsin. Bahçede sadece bitki kalıyor.',
    'Bitkin ancak tamamen büyüyünce kaydediliyor. Ondan önce çıkarsan bahçede kalmaz.',
  ],
  metinEn: [
    'It comes from the terrace garden in my project The Earthen. There, the things people make from mud dry, crack, fall apart and become soil for plants.',
    'What you write is not saved anywhere, so you can let it go with an easy mind. Only the plant stays in the garden.',
    'Your plant is saved only when it has fully grown. If you leave before that, it does not stay.',
  ],
  // seslerin sahipleri. hepsi CC0, yani yazmak zorunda değilim ama kimin kaydettiği belli olsun
  ses: { ad: { metin: 'Sesler', metinEn: 'Sounds' }, kaynak: [
    { ad: { metin: 'rüzgar', metinEn: 'wind' }, kim: [['felix.blume', 'https://freesound.org/people/felix.blume/sounds/146436/']] },
    { ad: { metin: 'yağmur', metinEn: 'rain' }, kim: [['felix.blume', 'https://freesound.org/people/felix.blume/sounds/673958/'], ['bruno.auzet', 'https://freesound.org/people/bruno.auzet/sounds/670303/']] },
    { ad: { metin: 'çamur', metinEn: 'mud' }, kim: [['tothrec2', 'https://freesound.org/people/tothrec2/sounds/596549/'], ['HighWaistedPants', 'https://freesound.org/people/HighWaistedPants/sounds/847272/']] },
    { ad: { metin: 'çatlak', metinEn: 'cracks' }, kim: [['krissyeliot', 'https://freesound.org/people/krissyeliot/sounds/125540/']] },
    { ad: { metin: 'müzik', metinEn: 'music' }, kim: [['Komiku', 'https://opengameart.org/content/barque-sur-le-lac']] },
  ] },
  bag: 'https://elifsugenc.github.io/projects/the-earthen/', bagAd: { metin: 'projeyi gör', metinEn: 'see the project' },
};
const DESTEK_YOK = { metin: 'Bu tarayıcı çamuru çizemiyor. Güncel bir tarayıcıda açar mısın?', metinEn: 'This browser cannot draw the mud. Please try a recent one.' };
