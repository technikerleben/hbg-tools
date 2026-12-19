// Der leere Baum – ein kleines Weihnachts-Point-and-Click-Adventure
import { NAMES, LINES, VOICED, ITEMS } from './texte.js';
import { createFire } from './fire.js';
import { initAudio, setMusic, setSfx, setVoice, startMusic, fire, musicBox, sfx, duckMusic, loadVoice, playVoice, stopVoiceAudio } from './audio.js';

// ================= Einstellungen =================
const params = new URLSearchParams(location.search);
const CONFIG = {
  gruss: params.get('gruss') || 'Frohe Weihnachten 2026',
  unterzeile: params.get('von') ? `wünscht ${params.get('von')}` : 'wünscht Familie Wegemann',
};
const W = 1672, H = 941;
// Vorhandene Videos in assets/video/. Neue Datei hinzugefügt? Hier eintragen.
const VIDEOS = new Set(['video_finale_innen']);
if (params.has('debug')) document.body.classList.add('debug');

// ================= Bilder laden =================
// Jedes Bild wird als .webp, .png oder .jpg gesucht. Fehlt es, erscheint ein Platzhalter.
const EXT = ['webp', 'png', 'jpg'];
const folder = (n) => /^(bg_|closeup_|haus_)/.test(n) ? 'bg' : /^(stern_|nussknacker_|katze_)/.test(n) ? 'figuren' : 'objekte';
const imgCache = new Map();
function loadImg(name) {
  if (imgCache.has(name)) return imgCache.get(name);
  const p = new Promise((res) => {
    let i = 0; const img = new Image();
    const tryNext = () => { if (i >= EXT.length) return res(null); img.src = `assets/img/${folder(name)}/${name}.${EXT[i++]}`; };
    img.onload = () => res(img.src); img.onerror = tryNext; tryNext();
  });
  imgCache.set(name, p); return p;
}
async function loadFirst(names) {
  for (const n of [].concat(names)) { const s = await loadImg(n); if (s) return s; }
  return null;
}

const ORNAMENTS = ['glocke', 'glaskugel', 'strohstern', 'zapfen'];
const ORN_POS = {
  zapfen: { x: 548, y: 250, w: 46 },
  glocke: { x: 425, y: 330, w: 60 },
  glaskugel: { x: 538, y: 440, w: 62 },
  strohstern: { x: 405, y: 515, w: 74 },
};

// ================= Spielzustand =================
const S = {
  scene: 'titel', inv: [], sel: null, hung: [], busy: false, talking: false,
  sternFace: 'traurig', nkFace: 'neutral', pop: new Set(), newItem: null,
  hint: { glocke: 0, kugel: 0, strohstern: 0, zapfen: 0 },
  f: {}, voice: true,
};
const has = (i) => S.inv.includes(i);
if (params.has('debug')) window.__S = S;

// ================= DOM & Skalierung =================
const $ = (s) => document.querySelector(s);
const stage = $('#stage'), sceneEl = $('#scene'), layer = $('#layer');
const sayEl = $('#say'), menuEl = $('#menu'), choicesEl = $('#choices'), labelEl = $('#label');
const invItems = $('#invItems'), invActions = $('#invActions'), darkEl = $('#dark');
let scale = 1;
const flames = createFire($('#flames'), $('#fireglow'));
const flames2 = createFire($('#flames2'), $('#fireglow2'), { glowBase: 0.5 });
function fit() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fit); fit();
function toBase(ev) {
  const r = stage.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / scale, y: (ev.clientY - r.top) / scale };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a) => a[Math.floor(Math.random() * a.length)];

// ================= Sprechen =================
let skipFn = null, skipAt = 0;
const justSkipped = () => Date.now() - skipAt < 450;
let deVoice = null;
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices() || [];
  deVoice = vs.find((v) => /^de[-_]DE/i.test(v.lang)) || vs.find((v) => v.lang?.startsWith('de')) || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

function stopVoice() {
  stopVoiceAudio();
  if (window.speechSynthesis) speechSynthesis.cancel();
}
function speakTTS(text, who) {
  return new Promise((res) => {
    if (!window.speechSynthesis) return res('fail');
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE'; if (deVoice) u.voice = deVoice;
    if (who === 'funkel') { u.pitch = 1.7; u.rate = 1.08; } else { u.pitch = 0.45; u.rate = 0.88; }
    u.onend = () => res('done'); u.onerror = () => res('fail');
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    setTimeout(() => res('done'), Math.max(4000, text.length * 110)); // falls onend nie kommt
  });
}
async function voice(id, text, who, cancelled) {
  if (!S.voice || who === 'me' || !VOICED.has(id)) return 'off';
  const buf = await Promise.race([loadVoice(id), wait(8000).then(() => null)]);
  if (cancelled() || !S.voice) return 'off';
  return buf ? playVoice(buf) : speakTTS(text, who);
}
async function say(who, text, id) {
  hideMenu();
  const clean = text.replace(/\[[^\]]*\]\s*/g, '');
  // Sprechblase am Sprecher, wenn er im Bild ist
  const bubble = S.scene === 'wohnzimmer' && !document.body.classList.contains('hide-ui') && (who === 'funkel' || who === 'nk');
  sayEl.className = who + (bubble ? ' bubble ' + who + '-pos' : '');
  sayEl.querySelector('b').textContent = NAMES[who] || '';
  sayEl.querySelector('span').textContent = clean;
  sayEl.style.display = 'block';
  S.talking = true;
  if (who !== 'me') duckMusic(true);
  await new Promise((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; stopVoice(); resolve(); };
    skipFn = finish;
    const t0 = Date.now(), minT = Math.max(2000, clean.length * 65);
    voice(id, clean, who, () => done).then((r) => {
      const rest = r === 'done' && S.voice ? 350 : Math.max(0, minT - (Date.now() - t0));
      setTimeout(finish, rest);
    });
  });
  if (who !== 'me') duckMusic(false);
  sayEl.style.display = 'none'; S.talking = false; skipFn = null;
}
const me = (t) => say('me', t);
const line = (id) => say(LINES[id][0], LINES[id][1], id);
async function nk(id, face = 'neutral') { S.nkFace = face; render(); await line(id); }

// Klick überspringt laufenden Text
stage.addEventListener('pointerdown', (e) => {
  if (S.talking && skipFn && !e.target.closest('#hud')) { e.stopPropagation(); e.preventDefault(); skipAt = Date.now(); skipFn(); }
}, true);

// ================= Szenen =================
const SCENES = {
  wohnzimmer: {
    bg: 'bg_wohnzimmer',
    rects: [
      ['kamin', 0, 350, 330, 340], ['baum', 330, 100, 300, 545], ['fenster', 690, 110, 300, 320],
      ['kommode', 645, 470, 200, 165], ['sofa', 840, 435, 385, 170], ['unter_sofa', 860, 600, 340, 55],
      ['couchtisch', 720, 650, 400, 140], ['lampe', 1120, 230, 140, 440], ['schrank', 1215, 170, 220, 440],
      ['sessel', 1235, 440, 190, 320], ['naehkorb', 1355, 615, 160, 140], ['teppich', 120, 690, 570, 170],
      ['tuer_flur', 1490, 130, 182, 620],
    ],
    sprites: () => [
      { hs: 'nussknacker', img: ['nussknacker_' + S.nkFace, 'nussknacker_neutral'], x: 168, y: 344, h: 195, emoji: '💂' },
      S.f.strumpf && { hs: 'strumpf', id: 'strumpf', img: 'socke', x: 268, y: 352, h: 150, emoji: '🧦', top: true },
      { hs: 'stern', img: ['stern_' + S.sternFace, 'stern_normal'], x: 482, y: 124, w: 122, emoji: '⭐', cls: 'stern' },
      ...S.hung.map((o) => ({ hs: 'baum', id: 'orn_' + o, img: o, ...ORN_POS[o], emoji: ITEMS[o].emoji, top: true })),
      S.f.spieluhrOffen
        ? { hs: 'spieluhr', img: ['spieluhr_offen', 'spieluhr_zu'], x: 745, y: 468, w: 125, emoji: '🎶' }
        : { hs: 'spieluhr', id: 'spieluhr', img: 'spieluhr_zu', x: 745, y: 468, w: 125, emoji: '🎁' },
      S.f.spieluhrOffen && !S.f.strohstern && { hs: 'strohstern_box', id: 'strohstern_box', img: 'strohstern', x: 745, y: 440, w: 64, emoji: '✴️' },
      !S.f.fernbedienung && { hs: 'fernbedienung', img: 'fernbedienung', x: 940, y: 672, w: 100, emoji: '📺' },
      !S.f.kugel && { hs: 'kugel_oben', img: 'glaskugel', x: 1300, y: 172, w: 64, emoji: '🔴' },
      S.f.katzeRennt && { hs: 'katze', img: ['katze_rennend', 'katze_schlafend_glocke'], x: 405, y: 805, w: 240, emoji: '🐈', cls: 'run' },
      !S.f.katzeWeg && !S.f.katzeRennt && { hs: 'katze', img: 'katze_schlafend_glocke', x: 405, y: 805, w: 240, emoji: '🐈' },
      S.f.katzeWeg && { hs: 'katze2', id: 'katze2', img: ['katze_spielt', 'katze_schlafend_glocke'], x: 225, y: 812, w: 190, emoji: '🐈' },
      S.f.katzeWeg && !S.f.glocke && { hs: 'glocke_boden', id: 'glocke_boden', img: 'glocke', x: 405, y: 790, w: 64, emoji: '🔔' },
    ],
  },
  flur: {
    bg: 'bg_flur',
    rects: [
      ['tuer_wohnzimmer', 0, 40, 330, 790], ['laeufer', 230, 780, 1250, 140], ['wandlampe', 350, 100, 160, 170],
      ['bild', 525, 100, 230, 240], ['tischchen', 360, 500, 250, 250], ['vase', 405, 340, 110, 150],
      ['dose', 500, 460, 85, 60], ['garderobe', 780, 180, 420, 80], ['mantel', 730, 240, 225, 390],
      ['schal', 940, 225, 115, 340], ['kammer', 1235, 90, 300, 660], ['glaeser', 1275, 100, 250, 200],
      ['kisten', 1275, 465, 255, 95], ['kammertuer', 1530, 20, 142, 850],
    ],
    sprites: () => [
      !S.f.buegel && { hs: 'buegel', img: 'kleiderbuegel', x: 1112, y: 212, w: 125, emoji: '🪝', top: true },
      !S.f.besen && { hs: 'besen_hs', img: 'besen', x: 1305, y: 742, h: 400, emoji: '🧹' },
      !S.f.lampe && { hs: 'lampe_hs', img: 'taschenlampe', x: 1405, y: 444, w: 150, emoji: '🔦' },
    ],
  },
  sofa: {
    bg: 'closeup_sofa', bgAlt: () => S.f.socke ? 'closeup_sofa_leer' : null, back: 'wohnzimmer',
    rects: [
      ['sofaunten', 0, 0, 1672, 330], ['socke', 1160, 335, 350, 190], ['papier', 95, 490, 215, 150],
      ['knopf', 1370, 655, 100, 65], ['staub', 185, 415, 140, 75], ['staub', 1090, 390, 110, 60],
      ['staub', 1430, 505, 140, 80], ['staub', 0, 690, 170, 90], ['staub', 1460, 640, 190, 110],
    ],
    sprites: () => [!S.f.zapfen && { hs: 'zapfen_hs', img: 'zapfen', x: 830, y: 640, w: 100, emoji: '🌲' }],
  },
};

// ================= Hotspots =================
const DEFAULTS = {
  look: ['Nichts Besonderes.', 'Sieht ganz normal aus.'],
  take: ['Das bleibt lieber, wo es ist.', 'Das brauche ich nicht.', 'Nö.'],
  use: ['Ich wüsste nicht, wie.', 'Da passiert nichts.'],
  item: ['Das bringt nichts.', 'Das funktioniert so nicht.', 'Nein, das passt nicht zusammen.'],
};
const HS = {
  // --- Wohnzimmer ---
  kamin: { name: 'Kamin', look: () => S.f.strumpf ? 'Ein knisterndes Kaminfeuer. Am Sims hängt jetzt ein Strumpf. Wie es sich gehört.' : 'Ein knisterndes Kaminfeuer. Gemütlich. Und heiß – meine Finger bleiben bei mir. Am Sims fehlt irgendwas …', take: 'Autsch. Nein.', use: 'Mir ist schon warm genug.',
    item: (i) => i === 'socke' ? hangStocking() : i === 'wollknaeuel' ? 'Die Wolle verbrennen? Niemals! Die hat noch eine Aufgabe.' : null },
  strumpf: { name: 'Strumpf', look: 'Ein Strumpf am Kaminsims. Vielleicht ist morgen früh etwas drin.', take: 'Der bleibt hängen. Das ist Tradition.' },
  baum: { name: 'Weihnachtsbaum',
    look: () => S.hung.length ? `Schon ${S.hung.length} von 4 Schmuckstücken hängen dran. Es wird!` : 'Ein Weihnachtsbaum ganz ohne Schmuck. Wie eine Geschichte ohne Ende.',
    take: 'Den ganzen Baum? Der passt nicht in meine Tasche.', use: 'Zum Schmücken brauche ich erst mal Schmuck. Logisch.',
    item: (i) => ORNAMENTS.includes(i) ? hang(i) : 'Das ist kein Christbaumschmuck. Auch wenn es kreativ wäre.' },
  stern: { name: 'Funkel', look: 'Funkel, der Stern an der Spitze. Er ist der einzige Schmuck am Baum und sehr unglücklich darüber.',
    take: 'Funkel bleibt da oben. Da gehört er hin.', use: () => hint(), talk: () => hint(),
    item: (i) => ORNAMENTS.includes(i) ? hang(i) : 'Funkel schaut mich verwirrt an.' },
  nussknacker: { name: 'Nussknacker', look: 'Ein Nussknacker in Paradeuniform. Er schaut auf mich herab. Wörtlich.',
    take: 'Lieber nicht. Er hat sehr kräftige Zähne.', use: () => talkNK(), talk: () => talkNK(), item: (i) => i === 'socke' ? hangStocking() : nk('nk_nein', 'empoert').then(() => { S.nkFace = 'neutral'; render(); }) },
  fenster: { name: 'Fenster', look: 'Draußen schneit es dicke Flocken. Perfektes Wetter, um drinnen Rätsel zu lösen.', take: 'Das Fenster bleibt, wo es ist.', use: 'Aufmachen? Dann wird es kalt, und Funkel bekommt Schnupfen.' },
  kommode: { name: 'Kommode', look: 'Eine alte Kommode mit Messingknöpfen.', take: 'Viel zu schwer.', use: 'Ich wühle in den Schubladen. Tischdecken, Kerzenstummel und ein kaputtes Gummiband. Nichts Brauchbares.' },
  spieluhr: { name: 'Spieluhr',
    look: () => !S.f.spieluhrOffen ? 'Eine Spieluhr mit Winterbild auf dem Deckel. Seitlich ist ein Loch für eine Kurbel. Die Kurbel selbst fehlt.'
      : !S.f.strohstern ? 'Die Spieluhr ist offen. Drin liegt ein Strohstern!' : 'Eine hübsche Spieluhr. Leer, aber hübsch.',
    take: async () => {
      if (S.f.spieluhrOffen) return S.f.strohstern ? 'Die bleibt auf der Kommode.' : takeStrohstern();
      wobble('spieluhr'); sfx.click(); await wait(150); sfx.click(); await wait(150); sfx.click();
      return 'Ich schüttle sie. Klapper, klapper. Da ist etwas drin! Aber der Deckel klemmt.';
    },
    use: async () => {
      if (!S.f.spieluhrOffen) return 'Ohne Kurbel lässt sie sich nicht aufziehen. Und der Deckel geht nicht auf.';
      sfx.ratchet(); await wait(1100); await wait(musicBox() * 1000); return 'Schöne Melodie.';
    },
    item: (i) => i === 'kurbel' ? openMusicBox() : null },
  strohstern_box: { name: 'Strohstern', look: 'Ein Strohstern! Der gehört an den Baum.', take: () => takeStrohstern(), use: () => takeStrohstern() },
  sofa: { name: 'Sofa', look: 'Ein grünes Sofa. Sieht sehr bequem aus. Darunter ist es auffällig dunkel.', take: 'Das Sofa? Ich habe keinen Möbelwagen dabei.', use: 'Ich lasse mich kurz in die Polster fallen. Herrlich. Aber der Baum wartet.' },
  unter_sofa: { name: 'Unter dem Sofa',
    look: () => S.f.zapfen ? 'Da unten ist nur noch Staub.' : 'Unter dem Sofa ist es stockdunkel. Ich glaube, da hat vorhin etwas geklonkt.',
    take: () => underSofa(), use: () => underSofa(),
    item: (i) => i === 'taschenlampe_an' ? goTo('sofa') : i === 'taschenlampe' ? 'Mit einer leeren Taschenlampe sehe ich da genauso wenig.'
      : (i === 'besen' || i === 'besen_haken') ? 'Ich stochere mit dem Besen herum. Es klonkt, aber es kommt nichts raus. Ich muss sehen, was da liegt.' : null },
  couchtisch: { name: 'Couchtisch', look: 'Ein Couchtisch. Ohne Untersetzer. Wer benutzt heute noch Untersetzer?', take: 'Zu sperrig.' },
  fernbedienung: { name: 'Fernbedienung', look: 'Die Fernbedienung. Heute Abend wird nicht ferngesehen, heute wird geschmückt.', take: () => pick('fernbedienung', 'fernbedienung'), use: 'Klick. Der Fernseher ist woanders. Hier passiert nichts.' },
  lampe: { name: 'Stehlampe', look: 'Eine Stehlampe mit Fransen. Sehr stilvoll. Sehr Siebziger.', take: 'Die ist hier festgewachsen. Glaube ich.', use: async () => { sfx.click(); await wait(300); sfx.click(); return 'Klick. Klick. Ich lasse sie lieber an.'; } },
  schrank: { name: 'Schrank',
    look: () => S.f.kugel ? 'Ein hoher Kleiderschrank. Oben ist jetzt nur noch Staub.' : 'Ein hoher Kleiderschrank. Oben drauf funkelt etwas Rotes!',
    take: () => S.f.kugel ? 'Zu schwer.' : 'Ich strecke mich, so weit ich kann. Keine Chance. Viel zu hoch.',
    use: 'Ich öffne den Schrank. Mäntel, Pullover, ein Hut. Kein Schmuck. Ich mache ihn wieder zu.',
    item: (i) => schrankItem(i) },
  kugel_oben: { name: 'Glaskugel', look: 'Eine rote Glaskugel! Ganz oben auf dem Schrank. Viel zu hoch für mich.', take: 'Ich springe. Ich strecke mich. Ich springe noch mal. Nein. Zu hoch.', use: 'Da komme ich nicht ran.', item: (i) => schrankItem(i) },
  sessel: { name: 'Ohrensessel', look: 'Ein Ohrensessel. Er riecht nach Büchern und Mittagsschlaf.', take: 'Zu schwer.', use: 'Ich setze mich kurz … Nein! Keine Zeit. Der Baum!' },
  naehkorb: { name: 'Nähkorb',
    look: () => 'Ein Nähkorb voller Garn, Nadeln und Knöpfe.' + (S.f.wolle ? '' : ' Obenauf liegt ein rotes Wollknäuel.'),
    take: () => S.f.wolle ? 'Den Rest lasse ich drin. Nadeln in der Hosentasche sind keine gute Idee.' : pick('wollknaeuel', 'wolle', 'Ein Wollknäuel. Kann man immer gebrauchen.'),
    use: () => HS.naehkorb.take() },
  teppich: { name: 'Teppich', look: () => S.f.katzeWeg ? 'Ein runder Flickenteppich.' : 'Ein runder Flickenteppich. Sehr gemütlich, findet auch die Katze.', take: 'Da müsste erst mal alles runter.' },
  katze: { name: 'Katze', look: 'Eine Katze schläft auf dem Teppich. Zwischen ihren Pfoten glänzt etwas Goldenes!',
    take: async () => { sfx.hiss(); wobble('katze'); return 'Die Katze faucht. Verstanden: kein Anfassen.'; },
    use: async () => { sfx.hiss(); return 'Ich will sie sanft wegschieben. Sie faucht. Sie hat gewonnen.'; },
    talk: async () => { sfx.purr(); return 'Miez, miez? Sie schnurrt im Schlaf, bewegt sich aber keinen Millimeter.'; },
    item: (i) => i === 'wollknaeuel' ? catRun() : 'Die Katze ist nicht interessiert. Sie schläft lieber.' },
  katze2: { name: 'Katze', look: 'Die Katze hat jetzt das Wollknäuel. Wir sind beide glücklich.', take: 'Sie ist beschäftigt. Sehr beschäftigt.',
    talk: async () => { sfx.meow(); return 'Miau, sagt sie. Ich glaube, das heißt Danke.'; } },
  glocke_boden: { name: 'Glocke', look: 'Die goldene Glocke! Endlich frei.', take: () => pick('glocke', 'glocke'), use: () => pick('glocke', 'glocke') },
  tuer_flur: { name: 'Zum Flur', go: 'flur' },

  // --- Flur ---
  tuer_wohnzimmer: { name: 'Zum Wohnzimmer', go: 'wohnzimmer' },
  wandlampe: { name: 'Wandlampe', look: 'Eine Wandlampe aus Messing. Sie brummt leise. Ich brumme zurück.' },
  bild: { name: 'Gemälde', look: 'Ein gemaltes Winterdorf. Da sucht bestimmt auch gerade jemand seinen Christbaumschmuck.', take: 'Das hängt da gut.' },
  vase: { name: 'Vase', look: 'Tannenzweige in einer Messingvase. Riecht nach Wald.', take: 'Die Zweige? Der Baum hat genug eigene.' },
  dose: { name: 'Blechdose', look: 'Eine Blechdose voller Knöpfe. Wer sammelt bitte so viele Knöpfe?', take: 'Knöpfe brauche ich gerade nicht.' },
  tischchen: { name: 'Tischchen', look: 'Ein kleines Tischchen mit Spitzendeckchen. Sehr ordentlich.', use: 'Die Schublade ist leer. Fast schon verdächtig leer.' },
  garderobe: { name: 'Garderobe', look: () => S.f.buegel ? 'Die Garderobe. Ein Haken ist frei.' : 'Die Garderobe. An einem Haken hängt ein leerer Kleiderbügel.' },
  mantel: { name: 'Mantel', look: 'Ein roter Mantel mit Fellkragen. Wem der wohl gehört?', take: 'Drinnen ist es warm genug.', use: 'Ich durchsuche die Taschen. Ein Taschentuch. Benutzt. Schnell zurück damit.' },
  schal: { name: 'Schal', look: 'Ein gestreifter Schal, mindestens drei Meter lang. Da hat jemand sehr viel gestrickt.', take: 'Der Schal bleibt hier. Mir ist warm genug.' },
  buegel: { name: 'Kleiderbügel', look: 'Ein leerer Drahtbügel.', take: () => pick('kleiderbuegel', 'buegel'), use: () => pick('kleiderbuegel', 'buegel') },
  kammer: { name: 'Abstellkammer', look: 'Die Abstellkammer. Hier landet alles, was man irgendwann mal brauchen könnte.' },
  glaeser: { name: 'Regal', look: 'Alte Krüge, Kisten und Flaschen. Alles beschriftet, in einer Handschrift, die niemand lesen kann.', take: 'Da ist nichts für mich dabei.' },
  kisten: { name: 'Kisten', look: 'Kisten und Dosen. In einer liegt Geschenkpapier. Aber kein Christbaumschmuck.', use: 'Ich wühle. Geschenkpapier, Schleifen, Klebeband. Kein Schmuck.' },
  besen_hs: { name: 'Besen', look: 'Ein alter Strohbesen mit langem Stiel.', take: () => pick('besen', 'besen'), use: 'Ich fege ein bisschen. Sauberer. Aber kein Schmuck in Sicht.' },
  lampe_hs: { name: 'Taschenlampe', look: 'Eine Taschenlampe.', take: () => pick('taschenlampe', 'lampe'), use: () => pick('taschenlampe', 'lampe') },
  kammertuer: { name: 'Tür', look: 'Die Tür der Abstellkammer. Sie quietscht. Wie alle Türen in alten Häusern.' },
  laeufer: { name: 'Läufer', look: 'Ein langer Läufer. Hier wurde schon viel hin und her gelaufen. Heute auch von mir.' },

  // --- Unter dem Sofa ---
  zapfen_hs: { name: 'Zapfen', look: 'Da liegt ein gläserner Zapfen! Etwas staubig, aber heil.', take: () => pick('zapfen', 'zapfen', 'Hab ihn! Jetzt aber schnell zurück zum Baum.'), use: () => HS.zapfen_hs.take() },
  socke: { name: 'Socke',
    look: () => {
      if (S.f.socke) return 'Da lag mal ein Strumpf. Jetzt nur noch Staub.';
      S.f.sockeBlick = (S.f.sockeBlick || 0) + 1;
      if (S.f.sockeBlick === 1) return 'Eine einzelne Socke. Ihr Zwilling ist seit Jahren verschollen. Ein Rätsel für ein anderes Weihnachten.';
      S.f.sockeErkannt = true;
      return 'Moment … die ist viel zu lang für eine Socke. Das ist ein Strumpf! Ein richtiger Weihnachtsstrumpf!';
    },
    take: () => S.f.socke ? 'Da ist nichts mehr.' : S.f.sockeErkannt ? pick('socke', 'socke', 'Den Strumpf nehme ich mit. Ich weiß auch schon, wo er hingehört.') : 'Die gehört mir nicht. Hoffe ich.' },
  papier: { name: 'Zettel', look: 'Ein zerknüllter Zettel. Darauf steht: „Nicht vergessen: Batterien kaufen!“ Zu spät.', take: 'Nur Altpapier.' },
  knopf: { name: 'Knopf', look: 'Ein Knopf. Der fehlt garantiert an irgendeiner Strickjacke.', take: 'Knöpfe gibt es im Flur genug.' },
  staub: { name: 'Wollmaus', look: 'Wollmäuse. Ziemlich große Wollmäuse. Eine hat mich gerade angeguckt.', take: 'Bäh. Nein.' },
  sofaunten: { name: 'Sofa', look: 'Die Unterseite des Sofas. Fransen. Sehr viele Fransen.' },
};

// ================= Rendern =================
function spriteEl(sp) {
  const el = document.createElement('div');
  el.className = 'sprite' + (sp.top ? ' top' : '') + (sp.cls ? ' ' + sp.cls : '') + (sp.h ? ' fixh' : '');
  el.style.left = sp.x + 'px'; el.style.top = sp.y + 'px';
  if (sp.h) el.style.height = sp.h + 'px'; else el.style.width = sp.w + 'px';
  el.dataset.hs = sp.hs; el.dataset.id = sp.id || sp.hs;
  if (S.pop.has(sp.id)) el.classList.add('pop');
  loadFirst(sp.img).then((src) => {
    if (src) { const im = new Image(); im.src = src; im.draggable = false; el.appendChild(im); }
    else {
      el.classList.add('ph'); el.classList.remove('fixh');
      const sz = sp.w || Math.round(sp.h * 0.6);
      el.style.width = sz + 'px'; el.style.height = (sp.h || sz) + 'px';
      el.innerHTML = `<span>${sp.emoji || '❓'}</span><small>${[].concat(sp.img)[0]}</small>`;
    }
  });
  bindHs(el, sp.hs);
  return el;
}
function bindHs(el, id) {
  el.addEventListener('click', (e) => onHotspot(id, e));
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showLabel(id, e); });
  el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') showLabel(id, e); });
  el.addEventListener('pointerleave', () => { labelEl.style.display = 'none'; });
}
function render() {
  const sc = SCENES[S.scene]; if (!sc) return;
  sceneEl.innerHTML = '';
  const bg = new Image(); bg.className = 'bg'; bg.draggable = false;
  loadFirst([sc.bgAlt?.(), sc.bg].filter(Boolean)).then((s) => { if (s) bg.src = s; });
  sceneEl.appendChild(bg);
  for (const [id, x, y, w, h] of sc.rects) {
    const d = document.createElement('div');
    d.className = 'hs' + (HS[id].go ? ' exit' : '');
    Object.assign(d.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    bindHs(d, id); sceneEl.appendChild(d);
  }
  for (const sp of sc.sprites().filter(Boolean)) sceneEl.appendChild(spriteEl(sp));
  S.pop.clear();
  $('#btnBack').style.display = sc.back ? 'block' : 'none';
  const inWz = S.scene === 'wohnzimmer';
  $('#winsnow').style.display = inWz ? 'block' : 'none';
  $('#flames').style.display = $('#fireglow').style.display = inWz ? 'block' : 'none';
  inWz ? flames.resume() : flames.pause();
  const inFlur = S.scene === 'flur';
  $('#flames2').style.display = $('#fireglow2').style.display = inFlur ? 'block' : 'none';
  inFlur ? flames2.resume() : flames2.pause();
  darkEl.style.display = S.scene === 'sofa' ? 'block' : 'none';
  if (S.scene === 'sofa') drawDark();
  renderInv();
}
function renderInv() {
  invItems.innerHTML = '';
  for (const id of S.inv) {
    const it = ITEMS[id], d = document.createElement('div');
    d.className = 'item' + (S.sel === id ? ' sel' : '') + (S.newItem === id ? ' new' : '');
    d.title = it.name;
    loadImg(it.img || id).then((src) => { d.innerHTML = src ? `<img src="${src}" alt="">` : `<span class="ph">${it.emoji}</span>`; });
    d.addEventListener('click', () => onItem(id));
    d.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showLabelText(it.name, e); });
    d.addEventListener('pointerleave', () => { labelEl.style.display = 'none'; });
    invItems.appendChild(d);
  }
  S.newItem = null;
  invActions.classList.toggle('on', !!S.sel);
}
function wobble(id) {
  const el = sceneEl.querySelector(`[data-id="${id}"]`);
  if (el) { el.classList.remove('wobble'); void el.offsetWidth; el.classList.add('wobble'); }
}
function showLabel(id, e) {
  const n = HS[id].name;
  showLabelText(S.sel ? `${ITEMS[S.sel].name} → ${n}` : n, e);
}
function showLabelText(t, e) {
  const p = toBase(e);
  labelEl.textContent = t; labelEl.style.left = p.x + 'px'; labelEl.style.top = p.y + 'px'; labelEl.style.display = 'block';
}

// ================= Spielstand =================
// Handys werfen Tabs im Hintergrund oft aus dem Speicher. Der Stand wird deshalb nach jeder
// abgeschlossenen Aktion im Browser gespeichert und kann auf dem Startbild fortgesetzt werden.
const SAVE_KEY = 'der-leere-baum-spielstand-v1';
let playMs = 0, resumeAt = null;               // nur echte Spielzeit zählen
const playTime = () => playMs + (resumeAt ? Date.now() - resumeAt : 0);
function clockRun(on) {
  if (on && resumeAt === null) resumeAt = Date.now();
  if (!on && resumeAt !== null) { playMs += Date.now() - resumeAt; resumeAt = null; }
}
function saveGame() {
  if (!S.started || S.done || S.scene === 'titel') return;
  const f = { ...S.f }; delete f.katzeRennt;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      scene: S.scene, inv: S.inv, hung: S.hung, f, hint: S.hint, playMs: playTime(), savedAt: Date.now(),
    }));
  } catch {}
}
function loadGame() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (d && SCENES[d.scene] && Array.isArray(d.inv) && Array.isArray(d.hung) && d.hung.length < 4) return d;
  } catch {}
  return null;
}
function clearGame() { try { localStorage.removeItem(SAVE_KEY); } catch {} }
document.addEventListener('visibilitychange', () => {
  if (!S.started || S.done) return;
  if (document.hidden) { clockRun(false); saveGame(); } else clockRun(true);
});
addEventListener('pagehide', saveGame);

// ================= Bedienung =================
async function run(fn) {
  if (S.busy) return;
  S.busy = true;
  try { await fn(); } catch (err) { console.error(err); } finally { S.busy = false; saveGame(); }
}
async function result(r) {
  r = await r;
  if (typeof r === 'string') await me(r);
}
function onHotspot(id, e) {
  if (S.busy || S.talking || justSkipped()) return;
  e.stopPropagation();
  if (S.scene === 'sofa' && !litAt(prevLight, toBase(e))) return; // erst hinleuchten
  const h = HS[id];
  if (id === 'stern' && !S.sel && starTapped()) return;
  if (h.go) { hideMenu(); goTo(h.go); return; }
  if (S.sel) { const it = S.sel; deselect(); run(() => useItemOn(it, id)); return; }
  showMenu(id, toBase(e));
}
function showMenu(id, p) {
  const h = HS[id];
  const verbs = [['look', 'Ansehen'], ['take', 'Nehmen'], ['use', 'Benutzen']];
  if (h.talk) verbs.push(['talk', 'Reden']);
  menuEl.innerHTML = `<h4>${h.name}</h4>`;
  for (const [v, label] of verbs) {
    const b = document.createElement('button'); b.textContent = label;
    b.addEventListener('click', (e) => { e.stopPropagation(); hideMenu(); run(() => doVerb(id, v)); });
    menuEl.appendChild(b);
  }
  menuEl.style.display = 'block';
  const mw = menuEl.offsetWidth, mh = menuEl.offsetHeight;
  menuEl.style.left = Math.max(10, Math.min(W - mw - 10, p.x + 20)) + 'px';
  menuEl.style.top = Math.max(10, Math.min(H - 140 - mh, p.y - mh / 2)) + 'px';
}
function hideMenu() { menuEl.style.display = 'none'; }
async function doVerb(id, v) {
  const h = HS[id], handler = h[v];
  if (handler === undefined) return me(rnd(DEFAULTS[v] || DEFAULTS.use));
  await result(typeof handler === 'function' ? handler() : handler);
}
// Rückgabe null = passt nicht, undefined = erledigt, Text = Kommentar
async function useItemOn(item, id) {
  const h = HS[id];
  const r = h.item ? await h.item(item) : null;
  if (r === null) { sfx.wrong(); return me(rnd(DEFAULTS.item)); }
  if (typeof r === 'string') await me(r);
}
stage.addEventListener('click', (e) => { if (!e.target.closest('#menu')) hideMenu(); });

// Inventar
function onItem(id) {
  if (S.busy || S.talking || justSkipped()) return;
  hideMenu();
  if (!S.sel) { S.sel = id; renderInv(); return; }
  if (S.sel === id) { deselect(); return; }
  const a = S.sel; deselect(); run(() => combine(a, id));
}
function deselect() { S.sel = null; renderInv(); }
invActions.addEventListener('click', (e) => {
  const a = e.target.dataset.a; if (!a || !S.sel) return;
  e.stopPropagation();
  const it = S.sel;
  if (a === 'drop') return deselect();
  deselect();
  if (a === 'look') run(() => me(ITEMS[it].look));
  if (a === 'use') run(() => useAlone(it));
});
function give(id) { S.inv.push(id); S.newItem = id; sfx.pickup(); }
function take(id) { S.inv = S.inv.filter((x) => x !== id); if (S.sel === id) S.sel = null; }
async function pick(item, flag, text) {
  S.f[flag] = true; give(item); render();
  return text || `${ITEMS[item].name} eingesteckt.`;
}

const COMBOS = {
  'besen+kleiderbuegel_haken': async () => { take('besen'); take('kleiderbuegel_haken'); sfx.combine(); give('besen_haken'); renderInv(); return 'Ich binde den Haken an den Besenstiel. Ein Hakenbesen! Patent angemeldet.'; },
  'besen+kleiderbuegel': 'Der Bügel ist noch zu krumm. Erst mal aufbiegen.',
  'batterien+taschenlampe': async () => { take('batterien'); take('taschenlampe'); sfx.click(); give('taschenlampe_an'); renderInv(); return 'Batterien rein, Klappe zu, Klick: Licht!'; },
  'fernbedienung+taschenlampe': 'Die Batterien müssen erst aus der Fernbedienung raus.',
};
async function combine(a, b) {
  const c = COMBOS[[a, b].sort().join('+')];
  if (!c) { sfx.wrong(); return me('Das passt nicht zusammen.'); }
  await result(typeof c === 'function' ? c() : c);
}
async function useAlone(it) {
  if (it === 'kleiderbuegel') { take(it); sfx.combine(); give('kleiderbuegel_haken'); renderInv(); return me('Ich biege den Bügel auf. Jetzt ist er ein langer Draht mit Haken.'); }
  if (it === 'fernbedienung') { take(it); sfx.click(); give('batterien'); renderInv(); return me('Ich öffne das Batteriefach. Zwei Batterien! Fernsehen fällt heute aus.'); }
  if (it === 'taschenlampe') { sfx.click(); return me('Klick. Nichts. Keine Batterien drin.'); }
  if (it === 'taschenlampe_an') { sfx.click(); return me(S.scene === 'wohnzimmer' && !S.f.zapfen ? 'Licht! Jetzt noch die dunkle Ecke. Unter dem Sofa vielleicht?' : 'Klick. Licht! Fehlt nur noch eine dunkle Ecke.'); }
  if (ORNAMENTS.includes(it)) return S.scene === 'wohnzimmer' ? hang(it) : me(`${ITEMS[it].name} gehört an den Baum. Der steht im Wohnzimmer.`);
  if (it === 'socke') return me('Den Strumpf muss man irgendwo aufhängen. Am besten da, wo es warm ist.');
  if (it === 'besen' || it === 'besen_haken') return me('Ich fege ein bisschen. Sauberer. Aber kein Schmuck in Sicht.');
  if (it === 'wollknaeuel') return me('Ich werfe das Knäuel hoch und fange es wieder. Spaßig. Aber wer würde dem hinterherjagen?');
  return me('Damit allein kann ich nichts anfangen.');
}

// ================= Rätsel =================
async function catRun() {
  take('wollknaeuel'); renderInv();
  sfx.whoosh(); await wait(300);
  S.f.katzeRennt = true; render(); sfx.meow();
  await wait(1350);
  S.f.katzeRennt = false; S.f.katzeWeg = true;
  S.pop.add('glocke_boden'); S.pop.add('katze2'); render(); sfx.bell();
  return 'Die Katze jagt dem Wollknäuel hinterher. Und da liegt … die Glocke!';
}
async function schrankItem(i) {
  if (S.f.kugel) return 'Da oben ist nichts mehr.';
  if (i === 'besen_haken') {
    take('besen_haken'); sfx.scrape(); await wait(700);
    S.f.kugel = true; give('glaskugel'); render();
    return 'Vorsichtig angle ich die Kugel vom Schrank. Geschafft – ohne Scherben!';
  }
  if (i === 'besen') return 'Mit dem Besen schubse ich die Kugel nur hin und her. Gleich fällt sie runter! Ich brauche etwas, das sie festhält.';
  if (i === 'kleiderbuegel' || i === 'kleiderbuegel_haken') return 'Viel zu kurz. Ich brauche etwas Längeres.';
  return null;
}
async function openMusicBox() {
  take('kurbel'); renderInv();
  sfx.ratchet(); await wait(1200);
  await wait(musicBox() * 1000 + 200);
  sfx.lid(); await wait(500);
  S.f.spieluhrOffen = true; S.pop.add('strohstern_box'); render(); sfx.sparkle();
  return 'Der Deckel springt auf! Darin liegt ein Strohstern.';
}
async function takeStrohstern() { return pick('strohstern', 'strohstern', 'Der Strohstern! Leicht wie eine Feder.'); }
async function underSofa() {
  if (S.f.zapfen) return 'Da unten gibt es nichts mehr zu holen.';
  if (has('taschenlampe_an')) return goTo('sofa');
  if (has('taschenlampe')) return 'Mit einer leeren Taschenlampe sehe ich da genauso wenig.';
  return 'Ich taste im Dunkeln herum. Staub, Staub, noch mehr Staub. Ich brauche Licht.';
}
async function hang(item) {
  if (S.scene !== 'wohnzimmer') return;
  take(item); S.hung.push(item);
  sfx.sparkle(); if (item === 'glocke') sfx.bell();
  S.pop.add('orn_' + item); S.sternFace = 'jubelnd'; render();
  await line('stern_' + item);
  const left = 4 - S.hung.length;
  if (left > 0) {
    await line(['', 'stern_noch_einer', 'stern_noch_zwei', 'stern_noch_drei'][left]);
    S.sternFace = 'normal'; render();
  } else {
    await finale();
  }
}

// Easter Egg 1: der geheime Strumpf
async function hangStocking() {
  if (S.scene !== 'wohnzimmer') return;
  take('socke'); S.f.strumpf = true; S.pop.add('strumpf'); sfx.sparkle(); render();
  await nk('nk_strumpf', 'geschmeichelt');
  S.nkFace = 'neutral'; S.sternFace = 'jubelnd'; render();
  await line('stern_strumpf');
  S.sternFace = S.hung.length ? 'normal' : 'traurig'; render();
}
// Easter Egg 3: zehnmal schnell auf Funkel tippen
let starTaps = [];
function starTapped() {
  const now = Date.now();
  starTaps = starTaps.filter((t) => now - t < 4000); starTaps.push(now);
  if (starTaps.length < 10) return false;
  starTaps = []; hideMenu();
  run(async () => {
    S.f.schwindel = (S.f.schwindel || 0) + 1;
    const el = sceneEl.querySelector('[data-id="stern"]');
    el?.classList.add('dizzy'); sfx.whoosh();
    await wait(1600);
    await line(S.f.schwindel === 1 ? 'stern_schwindel_1' : 'stern_schwindel_2');
    el?.classList.remove('dizzy');
  });
  return true;
}

// Nussknacker-Dialog
function choose(options) {
  return new Promise((res) => {
    choicesEl.innerHTML = '';
    options.forEach(([text], i) => {
      const b = document.createElement('button'); b.textContent = text;
      b.addEventListener('click', (e) => { e.stopPropagation(); choicesEl.style.display = 'none'; res(i); });
      choicesEl.appendChild(b);
    });
    choicesEl.style.display = 'block';
  });
}
async function talkNK() {
  if (S.f.nkFertig) return nk('nk_danach', 'geschmeichelt');
  if (!S.f.nkGegruesst) { S.f.nkGegruesst = true; await nk('nk_begruessung'); }
  let menu = 1;
  while (menu) {
    const opts = menu === 1 ? [
      ['Hast du vielleicht eine Kurbel?', async () => { await nk('nk_kurbel'); return 2; }],
      ['Was machst du eigentlich hier oben?', async () => { await nk('nk_wache'); return 1; }],
      ['Tschüss!', async () => { await nk('nk_tschuess'); return 0; }],
    ] : [
      ['Hübscher Hut!', async () => { await nk('nk_hut', 'empoert'); return 2; }],
      ['Du siehst aus wie ein Holzklotz mit Zähnen.', async () => { await nk('nk_holzklotz', 'empoert'); return 2; }],
      ['Du bist bestimmt der eleganteste Nussknacker im ganzen Haus.', async () => { await nk('nk_haus'); return 2; }],
      ['Dieser Schnurrbart! Wie lange pflegst du den schon?', async () => {
        await nk('nk_schnurrbart', 'geschmeichelt'); S.f.nkFertig = true; give('kurbel'); renderInv(); return 0;
      }],
      ['Ach, vergiss es.', async () => 1],
    ];
    const i = await choose(opts);
    await say('me', opts[i][0]);
    menu = await opts[i][1]();
    if (!S.f.nkFertig) { S.nkFace = 'neutral'; render(); }
  }
}

// Tipps von Funkel
async function hint() {
  hideMenu();
  if (S.inv.some((i) => ORNAMENTS.includes(i))) return line('stern_tipp_aufhaengen');
  const done = { glocke: 'glocke', kugel: 'glaskugel', strohstern: 'strohstern', zapfen: 'zapfen' };
  const open = Object.keys(done).find((k) => !S.hung.includes(done[k]));
  if (!open) return;
  S.hint[open] = Math.min(3, S.hint[open] + 1);
  return line(`stern_tipp_${open}_${S.hint[open]}`);
}

// ================= Unter dem Sofa: Taschenlampe =================
const R = 230;
let light = { x: 300, y: 560 }, prevLight = { ...light };
const litAt = (l, p) => Math.hypot(l.x - p.x, l.y - p.y) < R * 0.85;
function drawDark() {
  const c = darkEl.getContext('2d');
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  c.fillStyle = 'rgba(0,0,0,0.96)'; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'destination-out';
  const g = c.createRadialGradient(light.x, light.y, 50, light.x, light.y, R);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(light.x, light.y, R, 0, Math.PI * 2); c.fill();
}
stage.addEventListener('pointermove', (e) => {
  if (S.scene !== 'sofa' || e.pointerType !== 'mouse') return;
  light = toBase(e); prevLight = light; drawDark();
});
stage.addEventListener('pointerdown', (e) => {
  if (S.scene !== 'sofa' || e.target.closest('#hud, #inv, #btnBack, #menu, #say')) return;
  prevLight = { ...light }; light = toBase(e); drawDark();
}, true);

// ================= Szenenwechsel =================
async function goTo(scene) {
  hideMenu(); labelEl.style.display = 'none';
  sfx.steps();
  S.scene = scene;
  if (scene === 'sofa') { light = { x: 300, y: 560 }; prevLight = { ...light }; }
  fire(scene === 'wohnzimmer'); snow('win', scene === 'wohnzimmer');
  render(); saveGame();
  if (scene === 'sofa' && !S.f.sofaInfo) { S.f.sofaInfo = true; await me('Ich leuchte unter das Sofa. Mal sehen, was hier so liegt …'); }
}
$('#btnBack').addEventListener('click', (e) => { e.stopPropagation(); if (!S.busy && !S.talking) goTo(SCENES[S.scene].back); });

// ================= HUD =================
$('#btnHint').addEventListener('click', (e) => { e.stopPropagation(); if (S.scene !== 'titel' && !S.talking) run(hint); });
function toggleBtn(sel, key, setter, onIcon, offIcon) {
  const btn = $(sel);
  btn.addEventListener('click', (e) => {
    e.stopPropagation(); S[key] = !S[key]; setter(S[key]);
    if (key === 'voice' && !S.voice) stopVoice();
    btn.textContent = S[key] ? onIcon : offIcon; btn.classList.toggle('off', !S[key]); btn.setAttribute('aria-pressed', S[key]);
  });
}
S.music = true; S.sfx = true;
toggleBtn('#btnMusic', 'music', setMusic, '🎵', '🎵');
toggleBtn('#btnSound', 'sfx', setSfx, '🔊', '🔇');
toggleBtn('#btnVoice', 'voice', setVoice, '🗣️', '🗣️');

// ================= Schnee (three.js) =================
// Jede Schnee-Ebene wird einmal angelegt und danach nur pausiert oder fortgesetzt.
const snowLayers = {};
async function snow(which, on) {
  try {
    const canvas = $(which === 'full' ? '#snow' : '#winsnow');
    if (which === 'full') canvas.style.display = on ? 'block' : 'none';
    let layer = snowLayers[which];
    if (!layer && on) {
      const { createSnow } = await import('./snow.js');
      layer = snowLayers[which] = which === 'full'
        ? createSnow(canvas, { count: 650 })
        : createSnow(canvas, { count: 140, speed: 0.9, size: 1.4 });
    }
    if (layer) on ? layer.resume() : layer.pause();
  } catch (err) { console.warn('Schnee nicht verfügbar', err); }
}

// ================= Videos & Overlays =================
function overlay(html = '') {
  const d = document.createElement('div'); d.className = 'full'; d.innerHTML = html;
  layer.appendChild(d); return d;
}
function playVideo(name) {
  return new Promise((res) => {
    if (!VIDEOS.has(name)) return res(null);
    const d = overlay();
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, autoplay: true, preload: 'auto' });
    v.setAttribute('playsinline', ''); v.src = `assets/video/${name}.mp4`;
    let started = false;
    const fail = () => { if (!started) { d.remove(); res(null); } };
    v.addEventListener('playing', () => { started = true; });
    v.addEventListener('ended', () => res(d));
    v.addEventListener('error', fail);
    setTimeout(fail, 9000);
    d.appendChild(v);
    v.play().catch(() => {});
  });
}

// ================= Intro =================
async function titleScreen() {
  document.body.classList.add('hide-ui');
  const saved = loadGame();
  const src = await loadFirst(['haus_aussen_dunkel']);
  const t = overlay(`${src ? `<img src="${src}" alt="">` : ''}
    <div class="title">Der leere Baum</div>
    <div class="subtitle">Ein kleines Weihnachtsabenteuer</div>
    <div class="tonhinweis"><span>♪</span>Am schönsten mit Ton<span>♪</span></div>
    <button class="startbtn">${saved ? 'Weiterspielen' : 'Spielen'}</button>
    ${saved ? '<button class="newbtn">Neu beginnen</button>' : ''}
    <div class="loading">Tippe auf Dinge, um sie anzusehen, zu nehmen oder zu benutzen.</div>`);
  snow('full', true);
  preload();
  t.querySelector('.startbtn').addEventListener('click', (e) => { e.stopPropagation(); startGame(t, saved); }, { once: true });
  t.querySelector('.newbtn')?.addEventListener('click', (e) => { e.stopPropagation(); clearGame(); startGame(t, null); }, { once: true });
}
function preload() {
  ['bg_wohnzimmer', 'bg_flur', 'closeup_sofa', 'haus_aussen_hell', 'bg_wohnzimmer_finale',
    'stern_normal', 'stern_traurig', 'stern_jubelnd', 'nussknacker_neutral', 'nussknacker_empoert', 'nussknacker_geschmeichelt',
    'katze_schlafend_glocke', 'katze_rennend', 'katze_spielt', 'spieluhr_zu', 'spieluhr_offen',
    ...Object.entries(ITEMS).map(([id, it]) => it.img || id)].forEach((n) => loadImg(n));
}
async function startGame(t, saved) {
  initAudio(); startMusic();
  VOICED.forEach((id) => { if (!id.startsWith('stern_tipp')) loadVoice(id); }); // Tipps erst bei Bedarf laden
  setTimeout(() => fetch('assets/video/video_finale_innen.mp4').catch(() => {}), 8000); // Video vorab laden
  if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
  try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch {}
  try { await screen.orientation?.lock?.('landscape'); } catch {}
  fit();
  t.querySelector('.startbtn').remove(); t.querySelector('.newbtn')?.remove(); t.querySelector('.loading')?.remove();
  if (saved) return continueGame(t, saved);
  t.querySelectorAll('.title, .subtitle, .tonhinweis').forEach((el) => { el.style.transition = 'opacity 1s'; el.style.opacity = 0; });
  S.busy = true;
  const vid = await playVideo('video_intro');
  if (!vid) { t.querySelector('img')?.classList.add('kb-in'); await wait(4200); }
  S.scene = 'wohnzimmer'; render(); fire(true); snow('win', true);
  t.style.transition = 'opacity 1.2s'; t.style.opacity = 0; if (vid) { vid.style.transition = 'opacity 1.2s'; vid.style.opacity = 0; }
  snow('full', false);
  await wait(1200); t.remove(); vid?.remove();
  document.body.classList.remove('hide-ui');
  await line('stern_intro');
  S.busy = false; S.started = true; clockRun(true); saveGame();
  idleHint();
}
// Gespeicherten Stand fortsetzen: ohne Intro direkt in den Raum
async function continueGame(t, d) {
  S.busy = true;
  Object.assign(S, { scene: d.scene, inv: d.inv, hung: d.hung, f: d.f || {}, hint: { ...S.hint, ...d.hint } });
  S.sternFace = S.hung.length ? 'normal' : 'traurig';
  playMs = d.playMs || 0;
  if (S.scene === 'sofa') { light = { x: 300, y: 560 }; prevLight = { ...light }; }
  render(); fire(S.scene === 'wohnzimmer'); snow('win', S.scene === 'wohnzimmer');
  t.querySelectorAll('.title, .subtitle, .tonhinweis').forEach((el) => { el.style.transition = 'opacity .6s'; el.style.opacity = 0; });
  t.style.transition = 'opacity 1s'; t.style.opacity = 0;
  snow('full', false);
  await wait(1000); t.remove();
  document.body.classList.remove('hide-ui');
  S.started = true; clockRun(true);
  await line('stern_zurueck');
  S.busy = false;
  idleHint();
}
// Nach 75 Sekunden ohne Fortschritt meldet sich Funkel leise (einmal je Flaute)
function idleHint() {
  let last = Date.now(), lastState = '', said = false;
  setInterval(() => {
    const state = JSON.stringify([S.inv, S.hung, S.f]);
    if (state !== lastState) { lastState = state; last = Date.now(); said = false; }
    if (!said && !S.busy && !S.talking && S.hung.length < 4 && Date.now() - last > 75000) {
      said = true; run(() => line('stern_leerlauf'));
    }
  }, 5000);
}

// ================= Finale =================
async function finale() {
  clockRun(false); S.done = true; clearGame();
  S.sternFace = 'jubelnd'; render();
  await line('stern_finale');
  sfx.lightsOn();
  const fin = await loadFirst(['bg_wohnzimmer_finale']);
  if (fin) {
    const d = overlay(`<img src="${fin}" alt="">`); d.classList.add('fade');
  } else {
    const glow = document.createElement('div'); glow.className = 'treeglow'; sceneEl.appendChild(glow);
    const cols = ['#ffd56b', '#ff6b6b', '#7bd3ff', '#9dff8a', '#ffb3f0'];
    for (let i = 0; i < 48; i++) {
      const ty = 150 + Math.random() * 450, half = 25 + (ty - 120) * 0.27;
      const b = document.createElement('div'); b.className = 'bulb';
      const c = cols[i % cols.length];
      Object.assign(b.style, { left: 482 + (Math.random() * 2 - 1) * half + 'px', top: ty + 'px', background: c, boxShadow: `0 0 18px 6px ${c}`, animationDelay: Math.random() * 1.6 + 's' });
      sceneEl.appendChild(b);
    }
  }
  await wait(2500);
  document.body.classList.add('hide-ui'); fire(false); flames.pause(); flames2.pause();
  const v1 = await playVideo('video_finale_innen');
  // Außenansicht mit Gruß
  const v2 = await playVideo('video_finale_aussen');
  let out = v2;
  if (!out) {
    const outSrc = await loadFirst(['haus_aussen_hell', 'haus_aussen_dunkel']);
    out = overlay(outSrc ? `<img src="${outSrc}" alt="" class="kb-out">` : '');
    out.classList.add('fade');
    snow('full', true);
    await wait(1300); v1?.remove();
    await wait(5500);
  } else { v1?.remove(); snow('full', true); }
  const card = document.createElement('div'); card.className = 'endcard';
  card.innerHTML = '<h1></h1><p></p><p class="extra"></p>';
  const sec = Math.round(playTime() / 1000);
  const extra = [`Deine Zeit: ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`];
  if (sec < 180) extra.push('🏅 Meisterdetektiv!');
  if (S.f.strumpf) extra.push('★ Geheimer Strumpf gefunden');
  card.querySelector('.extra').textContent = extra.join('   ·   ');
  card.querySelector('h1').textContent = CONFIG.gruss;
  card.querySelector('p').textContent = CONFIG.unterzeile;
  out.appendChild(card); void card.offsetWidth;
  card.classList.add('on');
  await wait(1500);
  await line('stern_abschied');
  const again = document.createElement('button'); again.className = 'startbtn'; again.textContent = 'Nochmal spielen';
  again.addEventListener('click', () => location.reload());
  out.appendChild(again);
}

titleScreen();
