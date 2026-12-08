// ============================================================================
// YARI KURDI - LUDO ENGINE v2 (Canvas 2D Full HD, بێ PixiJS)
// ============================================================================

const LUDO_MAIN_PATH = [
  [13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],[6,0],
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],[14,6]
];

const LUDO_START_OFFSETS = { red: 0, green: 13, yellow: 26, blue: 39 };

const LUDO_HOME_PATHS = {
  red:    [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
  green:  [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
  yellow: [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
  blue:   [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]
};

const LUDO_BASE_SOCKETS = {
  red:    [[10.45, 1.45], [10.45, 3.55], [12.55, 1.45], [12.55, 3.55]],
  green:  [[1.45, 1.45],  [1.45, 3.55],  [3.55, 1.45],  [3.55, 3.55]],
  yellow: [[1.45, 10.45], [1.45, 12.55], [3.55, 10.45], [3.55, 12.55]],
  blue:   [[10.45, 10.45],[10.45, 12.55],[12.55, 10.45],[12.55, 12.55]]
};

// ٨ خانە ئەمنەکە: ٤ خانەی دەستپێک + ٤ خانەی ئەستێرەکان
const LUDO_SAFE_INDICES = [0, 8, 13, 21, 26, 34, 39, 47];

// ٤ تیری ڕەش و زێڕینی گۆشەکان (کورت و ڕێک وەک Yalla Ludo: +١ خانە لە سووچی گۆشەکە)
const ARROW_MODE_CORNER_ARROWS = {
  4:  { toGlobal: 5,  steps: 1 },
  17: { toGlobal: 18, steps: 1 },
  30: { toGlobal: 31, steps: 1 },
  43: { toGlobal: 44, steps: 1 }
};

// ٤ تیری ڕەنگاوڕەنگ (تەنها تایبەتن بە هەمان ڕەنگ: لە step 48ـەوە ڕێک دەچنە نوکی تیرەکە لە step 51)
const ARROW_MODE_COLORED_ARROWS = [
  { globalIdx: 48, owner: 'red',    fromStep: 48, tipStep: 51 },
  { globalIdx: 9,  owner: 'green',  fromStep: 48, tipStep: 51 },
  { globalIdx: 22, owner: 'yellow', fromStep: 48, tipStep: 51 },
  { globalIdx: 35, owner: 'blue',   fromStep: 48, tipStep: 51 }
];

const RESERVED_SPECIAL_INDICES = new Set([
  ...LUDO_SAFE_INDICES,
  4, 5, 17, 18, 30, 31, 43, 44,
  48, 9, 22, 35
]);
function pickRandomDynamicTileIndex(excludeList = []) {
  const excluded = new Set([...RESERVED_SPECIAL_INDICES, ...excludeList]);
  const candidates = [];
  for (let i = 0; i < 52; i++) {
    if (!excluded.has(i)) candidates.push(i);
  }
  if (candidates.length === 0) return 10;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

const ludoState = {
  mode: 'online',
  style: 'arrow',
  playerCount: 2,
  magicDiceEnabled: true,
  betAmount: 500,
  activeColors: ['red', 'yellow'],
  myColor: 'red',
  turn: 'red',

  phase: 'ROLLING',
  diceValue: null,
  diceQueue: [],
  selectedQueueIdx: 0,
  consecutiveSixes: 0,
  bonusRolls: 0,
  rerollCount: 0,
  diceRolled: false,
  isAnimating: false,
  turnTimerSec: 15,

  dynamicTiles: {
    diceSixIdx: 10,
    rocketIdx: 15
  },

  guaranteedNextSix: { red: false, green: false, yellow: false, blue: false },

  tokens: {
    red:    [-1, -1, -1, -1],
    green:  [-1, -1, -1, -1],
    yellow: [-1, -1, -1, -1],
    blue:   [-1, -1, -1, -1]
  },
  hasCaptured: { red: false, green: false, yellow: false, blue: false },
  magicUsed: 0,
  arrowReroll: false,
  winner: 'paused'
};


const ludoTweens = [];
let ludoTurnInterval = null;
let burnDecisionTimeout = null;
let pulseClock = 0;

window.activeAnimatingTokenKey = null;

// گۆڕاوەکانی سیستمی ئۆنڵاین (هاوکاتکردنی بێ-هەڵە)
let isLudoOnline = false;
let ludoMySeat = 0;
let ludoIsHost = false;
let ludoRoomRef = null;
let ludoRoomListener = null;
let lastProcessedActionId = '';
let latestServerSnapshot = null;
let ludoOppDisplayName = 'هاوڕێ';
let ludoPlayersByColor = {};
let onlineEventQueue = [];
let isProcessingOnlineQueue = false;
let queueWatchdogTimer = null;
let deductedRoomCode = '';

function makeOnlineActionId() {
  return `${Date.now()}_${ludoMySeat}_${Math.random().toString(36).slice(2, 8)}`;
}

// ============================================================================
// ١. سیستمی دەنگی Yalla Ludo
// ============================================================================
let ludoAudioCtx = null;
function playLudoSfx(type) {
  try {
    if (window.YariSound && !YariSound.sfxOn()) return;
    if (window.YariSound) ludoAudioCtx = YariSound.ctx();
    if (!ludoAudioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ludoAudioCtx = new AudioCtx();
    }
    if (ludoAudioCtx.state === 'suspended') ludoAudioCtx.resume();
    const now = ludoAudioCtx.currentTime;

    if (type === 'hop') {
      const osc = ludoAudioCtx.createOscillator();
      const gain = ludoAudioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.06);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain); gain.connect(ludoAudioCtx.destination);
      osc.start(now); osc.stop(now + 0.07);
    } else if (type === 'dice') {
      [0, 0.045, 0.09].forEach((delay, idx) => {
        const osc = ludoAudioCtx.createOscillator();
        const gain = ludoAudioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600 - idx * 95, now + delay);
        osc.frequency.exponentialRampToValueAtTime(240, now + delay + 0.04);
        gain.gain.setValueAtTime(0.2, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.045);
        osc.connect(gain); gain.connect(ludoAudioCtx.destination);
        osc.start(now + delay); osc.stop(now + delay + 0.05);
      });
    } else if (type === 'six') {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ludoAudioCtx.createOscillator();
        const gain = ludoAudioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        gain.gain.setValueAtTime(0.22, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.16);
        osc.connect(gain); gain.connect(ludoAudioCtx.destination);
        osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.17);
      });
    } else if (type === 'arrow') {
      [440, 660, 990].forEach((freq, i) => {
        const osc = ludoAudioCtx.createOscillator();
        const gain = ludoAudioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        gain.gain.setValueAtTime(0.24, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.16);
        osc.connect(gain); gain.connect(ludoAudioCtx.destination);
        osc.start(now + i * 0.04); osc.stop(now + i * 0.04 + 0.17);
      });
    } else if (type === 'rocket') {
      const osc = ludoAudioCtx.createOscillator();
      const gain = ludoAudioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.48);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc.connect(gain); gain.connect(ludoAudioCtx.destination);
      osc.start(now); osc.stop(now + 0.54);
    } else if (type === 'burn') {
      [300, 220, 150].forEach((freq, i) => {
        const osc = ludoAudioCtx.createOscillator();
        const gain = ludoAudioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.25, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.15);
        osc.connect(gain); gain.connect(ludoAudioCtx.destination);
        osc.start(now + i * 0.08); osc.stop(now + i * 0.08 + 0.16);
      });
    } else if (type === 'capture') {
      const osc = ludoAudioCtx.createOscillator();
      const gain = ludoAudioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain); gain.connect(ludoAudioCtx.destination);
      osc.start(now); osc.stop(now + 0.25);
    } else if (type === 'home') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ludoAudioCtx.createOscillator();
        const gain = ludoAudioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.26, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.28);
        osc.connect(gain); gain.connect(ludoAudioCtx.destination);
        osc.start(now + i * 0.07); osc.stop(now + i * 0.07 + 0.3);
      });
      } else if (type === 'diamond') {
      [783.99, 1046.5, 1318.5, 1567.98].forEach((freq, i) => {
        const osc = ludoAudioCtx.createOscillator();
        const gain = ludoAudioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        gain.gain.setValueAtTime(0.24, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.28);
        osc.connect(gain); gain.connect(ludoAudioCtx.destination);
        osc.start(now + i * 0.05); osc.stop(now + i * 0.05 + 0.3);
      });
    }
  } catch (e) {}
}

// ============================================================================
// ٢. سیستمی ئەنیمەیشن (لە چوارچێوەی وێنەکێشانەوە بەڕێوە دەچێت)
// ============================================================================
function addLudoTween(config) {
  ludoTweens.push({
    target: config.target,
    from: { ...config.from },
    to: { ...config.to },
    duration: config.duration || 140,
    elapsed: 0,
    ease: config.ease || (t => 1 - Math.pow(1 - t, 3)),
    onUpdate: config.onUpdate || null,
    onComplete: config.onComplete || null
  });
}

function updateLudo120FPSTicker(deltaMS) {
  const safeDelta = Math.min(deltaMS || 16.67, 60);
  pulseClock += safeDelta * 0.007;
  for (let i = ludoTweens.length - 1; i >= 0; i--) {
    const tw = ludoTweens[i];
    tw.elapsed += safeDelta;
    const raw = Math.min(1, tw.elapsed / tw.duration);
    const p = tw.ease(raw);
    if (tw.target) {
      for (const k in tw.to) tw.target[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * p;
      if (tw.onUpdate) tw.onUpdate(raw, p);
    }
    if (raw >= 1) {
      ludoTweens.splice(i, 1);
      if (tw.onComplete) tw.onComplete();
    }
  }
}

// ============================================================================
// ٣. ڕێندەری نوێی تەختە: Canvas 2D بە وردیی Full HD (شوێنی PixiJS دەگرێتەوە)
//    ناوی فەنکشنەکان وەک خۆیان ماونەتەوە تا یاسا و ئۆنڵاین دەستکاری نەکرێن
// ============================================================================
const LUDO_PAL = {
  red:    { main: '#ef4444', deep: '#b91c1c', light: '#fecaca', arrow: ['#ef4444', '#fca5a5', '#991b1b'] },
  green:  { main: '#22c55e', deep: '#15803d', light: '#bbf7d0', arrow: ['#22c55e', '#86efac', '#14532d'] },
  yellow: { main: '#facc15', deep: '#ca8a04', light: '#fef08a', arrow: ['#eab308', '#fef08a', '#854d0e'] },
  blue:   { main: '#3b82f6', deep: '#1d4ed8', light: '#bfdbfe', arrow: ['#3b82f6', '#93c5fd', '#1e3a8a'] }
};
// ڕەنگەکانی داش: [ڕووناک، سەرەکی، ناوەند، تاریک، زۆر تاریک]
const LUDO_TK = {
  red:    ['#ffc2c2', '#ff4d55', '#d61f2c', '#8f0f19', '#47070c'],
  green:  ['#c2f7d4', '#2fd36d', '#169647', '#0b5a2a', '#042a13'],
  yellow: ['#fff8cc', '#ffd43f', '#e39c0b', '#9a6305', '#4d3002'],
  blue:   ['#cfe2ff', '#4f90ff', '#2358dc', '#14338c', '#081843']
};
// ناوەڕاستی ماڵی هەر ڕەنگێک لەسەر تەختەی ڕاستەوخۆ (بە یەکەی خانە)
const LUDO_BASE_CENTER = { green: [3, 3], yellow: [12, 3], red: [3, 12], blue: [12, 12] };

let ludoCv = null;
let ludoCtx = null;
let ludoS = 0;          // پانی تەختە بە پیکسڵی ئامێر
let ludoE = 0;          // بۆشایی سەرەوە بۆ سەری داشەکانی ڕیزی یەکەم
let ludoCs = 0;         // قەبارەی خانەیەک
let ludoDpr = 2;
let ludoBoardImg = null;
let ludoBoardKey = '';
let ludoPins = {};
let ludoLoopOn = false;
let ludoLastFrame = 0;
const ludoAnims = [];
let ludoFx = [];
let dieChoiceOpen = null;

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ludoStarPath(g, cx, cy, ro, ri) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? ri : ro;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i) g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.closePath();
}
function ludoCrown(g, cx, cy, w) {
  const h = w * 0.62, x = cx - w / 2, y = cy - h / 2;
  g.beginPath();
  g.moveTo(x, y + h); g.lineTo(x, y + h * 0.28); g.lineTo(x + w * 0.27, y + h * 0.58); g.lineTo(cx, y);
  g.lineTo(x + w * 0.73, y + h * 0.58); g.lineTo(x + w, y + h * 0.28); g.lineTo(x + w, y + h); g.closePath();
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.5, '#f6c343'); gr.addColorStop(1, '#b7820f');
  g.fillStyle = gr; g.fill(); g.lineWidth = w * 0.05; g.strokeStyle = '#7a4d06'; g.stroke();
  [[x, y + h * 0.28], [cx, y], [x + w, y + h * 0.28]].forEach(([px, py]) => {
    g.beginPath(); g.arc(px, py, w * 0.08, 0, Math.PI * 2); g.fillStyle = '#fff2b0'; g.fill(); g.stroke();
  });
}
function ludoGold(g, x0, x1) {
  const gg = g.createLinearGradient(x0, 0, x1, 0);
  gg.addColorStop(0, '#7a4d04'); gg.addColorStop(0.28, '#e9ad1c'); gg.addColorStop(0.45, '#fff5c4'); gg.addColorStop(0.62, '#f6c343'); gg.addColorStop(1, '#6e4403');
  return gg;
}

// تیری 3D (هەمان شێوەی پێشووی یارییەکە، پێوانەکان بۆ قەبارەی تەختە گۆڕدراون)
function draw3DCurvedArrow(g, x1, y1, cxp, cyp, x2, y2, mainCol, lightCol, darkCol) {
  const k = ludoCs / 160;
  const ang = Math.atan2(y2 - cyp, x2 - cxp);
  const headLen = 46 * k, spread = Math.PI / 5.2;
  const ex = x2 - Math.cos(ang) * headLen * 0.55, ey = y2 - Math.sin(ang) * headLen * 0.55;
  const head = (oy) => {
    g.beginPath();
    g.moveTo(x2, y2 + oy);
    g.lineTo(x2 - headLen * Math.cos(ang - spread), y2 + oy - headLen * Math.sin(ang - spread));
    g.lineTo(x2 - headLen * 0.62 * Math.cos(ang), y2 + oy - headLen * 0.62 * Math.sin(ang));
    g.lineTo(x2 - headLen * Math.cos(ang + spread), y2 + oy - headLen * Math.sin(ang + spread));
    g.closePath();
  };
  const shaft = (oy, w, col) => {
    g.strokeStyle = col; g.lineWidth = w * k;
    g.beginPath(); g.moveTo(x1, y1 + oy); g.quadraticCurveTo(cxp, cyp + oy, ex, ey + oy); g.stroke();
  };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  shaft(9 * k, 26, 'rgba(15,23,42,.45)'); head(9 * k); g.fillStyle = 'rgba(15,23,42,.45)'; g.fill();
  shaft(4 * k, 24, darkCol); head(4 * k); g.fillStyle = darkCol; g.fill();
  shaft(0, 21, '#ffffff');
  const gr = g.createLinearGradient(x1, y1, x2, y2);
  gr.addColorStop(0, lightCol); gr.addColorStop(0.5, mainCol); gr.addColorStop(1, darkCol);
  shaft(0, 15, gr); shaft(-2 * k, 5, 'rgba(255,255,255,.58)');
  g.fillStyle = lightCol; g.strokeStyle = '#ffffff'; g.lineWidth = 4 * k;
  g.beginPath(); g.arc(x1, y1, 14 * k, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = gr; g.lineWidth = 3.5 * k; head(0); g.fill(); g.stroke();
  g.restore();
}

// ---------- تەختەی Full HD ----------
function bakeBoardOverlayTexture() {
  const S = ludoS, cs = ludoCs;
  const o = document.createElement('canvas');
  o.width = o.height = S;
  const g = o.getContext('2d');
  g.save();
  drawRoundedRectPath(g, 0, 0, S, S, cs * 0.42);
  g.clip();
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, S, S);
  const lw = Math.max(1, cs * 0.045);
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inBase = (r < 6 || r > 8) && (c < 6 || c > 8);
      const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      if (inBase || inCenter) continue;
      g.fillStyle = (r + c) % 2 ? '#ffffff' : '#f7f8fc';
      g.fillRect(c * cs, r * cs, cs, cs);
      g.strokeStyle = '#d6dbe7'; g.lineWidth = lw;
      g.strokeRect(c * cs + lw / 2, r * cs + lw / 2, cs - lw, cs - lw);
    }
  }
  const fillCell = (r, c, p) => {
    const x = c * cs, y = r * cs;
    const gr = g.createLinearGradient(x, y, x + cs, y + cs);
    gr.addColorStop(0, p.main); gr.addColorStop(1, p.deep);
    g.fillStyle = gr; g.fillRect(x, y, cs, cs);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = lw;
    g.strokeRect(x + lw * 1.5, y + lw * 1.5, cs - lw * 3, cs - lw * 3);
  };
  ['red', 'green', 'yellow', 'blue'].forEach((col) => {
    for (let i = 0; i < 5; i++) fillCell(LUDO_HOME_PATHS[col][i][0], LUDO_HOME_PATHS[col][i][1], LUDO_PAL[col]);
  });
  // خانەی دەستپێک: ڕەنگی خاوەنەکەی و تیرێکی سپی بەرەو ئاراستەی ڕۆیشتن
  const starts = { red: [13, 6, 0, -1], green: [6, 1, 1, 0], yellow: [1, 8, 0, 1], blue: [8, 13, -1, 0] };
  Object.entries(starts).forEach(([col, [r, c, dx, dy]]) => {
    fillCell(r, c, LUDO_PAL[col]);
    g.save();
    g.translate((c + 0.5) * cs, (r + 0.5) * cs);
    g.rotate(Math.atan2(dy, dx));
    g.beginPath();
    g.moveTo(cs * 0.26, 0); g.lineTo(-cs * 0.12, -cs * 0.24); g.lineTo(-cs * 0.12, -cs * 0.09); g.lineTo(-cs * 0.3, -cs * 0.09);
    g.lineTo(-cs * 0.3, cs * 0.09); g.lineTo(-cs * 0.12, cs * 0.09); g.lineTo(-cs * 0.12, cs * 0.24); g.closePath();
    g.fillStyle = '#ffffff'; g.fill();
    g.restore();
  });
  // ئەستێرەی خانە ئەمنەکان
  [[8, 2], [2, 6], [6, 12], [12, 8]].forEach(([r, c]) => {
    const cx = (c + 0.5) * cs, cy = (r + 0.5) * cs;
    ludoStarPath(g, cx, cy + cs * 0.03, cs * 0.36, cs * 0.17); g.fillStyle = 'rgba(0,0,0,.12)'; g.fill();
    ludoStarPath(g, cx, cy, cs * 0.36, cs * 0.17);
    const gr = g.createLinearGradient(cx, cy - cs * 0.36, cx, cy + cs * 0.36);
    gr.addColorStop(0, '#ffe58f'); gr.addColorStop(1, '#d99a0b');
    g.fillStyle = gr; g.fill(); g.lineWidth = cs * 0.04; g.strokeStyle = '#8a5a05'; g.stroke();
  });
  // ماڵەکان: ڕەنگی خاوەن، تەختەیەکی سپی و ٤ کونی داش
  const base = (r0, c0, col) => {
    const p = LUDO_PAL[col], x = c0 * cs, y = r0 * cs, s = cs * 6;
    const gr = g.createLinearGradient(x, y, x + s, y + s);
    gr.addColorStop(0, p.main); gr.addColorStop(1, p.deep);
    g.fillStyle = gr; g.fillRect(x, y, s, s);
    g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip();
    g.globalAlpha = 0.1; g.strokeStyle = '#ffffff'; g.lineWidth = cs * 0.08;
    for (let k = -6; k < 12; k += 1.2) { g.beginPath(); g.moveTo(x + k * cs, y); g.lineTo(x + (k + 6) * cs, y + s); g.stroke(); }
    g.restore();
    const pad = cs * 0.8, inner = s - pad * 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = cs * 0.35; g.shadowOffsetY = cs * 0.1;
    drawRoundedRectPath(g, x + pad, y + pad, inner, inner, cs * 0.6); g.fillStyle = '#ffffff'; g.fill();
    g.restore();
    drawRoundedRectPath(g, x + pad, y + pad, inner, inner, cs * 0.6); g.lineWidth = cs * 0.06; g.strokeStyle = p.light; g.stroke();
    LUDO_BASE_SOCKETS[col].forEach(([sr, sc]) => {
      const sx = (sc + 0.5) * cs, sy = (sr + 0.5) * cs, R = cs * 0.62;
      const sg = g.createRadialGradient(sx, sy - R * 0.4, R * 0.1, sx, sy, R);
      sg.addColorStop(0, p.deep); sg.addColorStop(0.55, p.main); sg.addColorStop(1, p.main);
      g.beginPath(); g.arc(sx, sy, R, 0, Math.PI * 2); g.fillStyle = sg; g.fill();
      g.lineWidth = cs * 0.08; g.strokeStyle = p.light; g.stroke();
      g.beginPath(); g.ellipse(sx, sy + R * 0.42, R * 0.55, R * 0.2, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill();
    });
    if (!ludoState.activeColors.includes(col)) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x, y, s, s); }
  };
  base(0, 0, 'green'); base(0, 9, 'yellow'); base(9, 0, 'red'); base(9, 9, 'blue');
  // سێگۆشەکانی ماڵی ناوەڕاست و مەدالیای تاج
  const cx = S / 2, cy = S / 2, L = 6 * cs, R9 = 9 * cs;
  const tri = (x1, y1, x2, y2, p) => {
    const gr = g.createLinearGradient(cx, cy, (x1 + x2) / 2, (y1 + y2) / 2);
    gr.addColorStop(0, p.main); gr.addColorStop(1, p.deep);
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath();
    g.fillStyle = gr; g.fill(); g.lineWidth = lw * 1.4; g.strokeStyle = '#ffffff'; g.stroke();
  };
  tri(L, L, R9, L, LUDO_PAL.yellow); tri(L, R9, R9, R9, LUDO_PAL.red); tri(L, L, L, R9, LUDO_PAL.green); tri(R9, L, R9, R9, LUDO_PAL.blue);
  g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = cs * 0.3;
  const mg = g.createRadialGradient(cx, cy - cs * 0.15, cs * 0.05, cx, cy, cs * 0.62);
  mg.addColorStop(0, '#2c2180'); mg.addColorStop(1, '#130e42');
  g.beginPath(); g.arc(cx, cy, cs * 0.6, 0, Math.PI * 2); g.fillStyle = mg; g.fill();
  g.restore();
  g.beginPath(); g.arc(cx, cy, cs * 0.6, 0, Math.PI * 2); g.lineWidth = cs * 0.07; g.strokeStyle = '#f6c343'; g.stroke();
  ludoCrown(g, cx, cy + cs * 0.02, cs * 0.66);
  // تیرەکان (تەنها لە مۆدی تیر؛ مۆدی کلاسیک پاکە)
  if (ludoState.style === 'arrow') {
    [
      { r1: 9.5, c1: 6.5, cr: 8.78, cc: 6.22, r2: 8.5, c2: 5.5 },
      { r1: 6.5, c1: 5.5, cr: 6.22, cc: 6.22, r2: 5.5, c2: 6.5 },
      { r1: 5.5, c1: 8.5, cr: 6.22, cc: 8.78, r2: 6.5, c2: 9.5 },
      { r1: 8.5, c1: 9.5, cr: 8.78, cc: 8.78, r2: 9.5, c2: 8.5 }
    ].forEach((a) => draw3DCurvedArrow(g, a.c1 * cs, a.r1 * cs, a.cc * cs, a.cr * cs, a.c2 * cs, a.r2 * cs, '#334155', '#facc15', '#0f172a'));
    draw3DCurvedArrow(g, 8.5 * cs, 13.5 * cs, 7.7 * cs, 14.65 * cs, 7.5 * cs, 13.5 * cs, ...LUDO_PAL.red.arrow);
    draw3DCurvedArrow(g, 1.5 * cs, 8.5 * cs, 0.35 * cs, 7.7 * cs, 1.5 * cs, 7.5 * cs, ...LUDO_PAL.green.arrow);
    draw3DCurvedArrow(g, 6.5 * cs, 1.5 * cs, 7.3 * cs, 0.35 * cs, 7.5 * cs, 1.5 * cs, ...LUDO_PAL.yellow.arrow);
    draw3DCurvedArrow(g, 13.5 * cs, 6.5 * cs, 14.65 * cs, 7.3 * cs, 13.5 * cs, 7.5 * cs, ...LUDO_PAL.blue.arrow);
  }
  g.restore();
  return o;
}

// ---------- داشی شاهانە: پلاستیکی بریقەدار، ئەڵقەی زێڕین، سەری شووشەیی (٢ ئەوەندە وردتر) ----------
function bakeTokenTextures() {
  ludoPins = {};
  ['red', 'green', 'yellow', 'blue'].forEach((col) => {
    const [hi, main, mid, deep, dark] = LUDO_TK[col];
    const SS = 2;
    const w = ludoCs * 0.94, h = ludoCs * 1.46;
    const W = Math.ceil(w * SS), H = Math.ceil(h * SS);
    const o = document.createElement('canvas');
    o.width = W; o.height = H;
    const g = o.getContext('2d'), cx = W / 2, ol = 'rgba(24,10,44,.5)', olw = W * 0.02;
    const by = H - W * 0.3, brx = W * 0.42, bry = W * 0.15, th = W * 0.1;
    // پایە
    g.beginPath(); g.moveTo(cx + brx, by); g.ellipse(cx, by, brx, bry, 0, 0, Math.PI); g.lineTo(cx - brx, by + th); g.ellipse(cx, by + th, brx, bry, 0, Math.PI, 0, true); g.closePath();
    let gr = g.createLinearGradient(cx - brx, 0, cx + brx, 0);
    [[0, dark], [0.16, deep], [0.38, main], [0.52, mid], [0.86, deep], [1, dark]].forEach(([k, c]) => gr.addColorStop(k, c));
    g.fillStyle = gr; g.fill(); g.lineWidth = olw; g.strokeStyle = ol; g.stroke();
    g.beginPath(); g.ellipse(cx, by + th * 0.45, brx * 0.995, bry, 0, 0.08, Math.PI - 0.08); g.lineWidth = W * 0.028; g.strokeStyle = ludoGold(g, cx - brx, cx + brx); g.stroke();
    g.beginPath(); g.ellipse(cx, by, brx, bry, 0, 0, Math.PI * 2);
    gr = g.createRadialGradient(cx - brx * 0.3, by - bry * 0.5, bry * 0.2, cx, by, brx);
    gr.addColorStop(0, hi); gr.addColorStop(0.45, main); gr.addColorStop(1, mid);
    g.fillStyle = gr; g.fill(); g.lineWidth = W * 0.022; g.strokeStyle = ludoGold(g, cx - brx, cx + brx); g.stroke();
    // لاشە
    const nY = H * 0.445, sk = by - bry * 0.15;
    g.beginPath(); g.moveTo(cx - W * 0.33, sk);
    g.bezierCurveTo(cx - W * 0.31, sk - H * 0.13, cx - W * 0.115, H * 0.6, cx - W * 0.105, nY);
    g.lineTo(cx + W * 0.105, nY);
    g.bezierCurveTo(cx + W * 0.115, H * 0.6, cx + W * 0.31, sk - H * 0.13, cx + W * 0.33, sk);
    g.ellipse(cx, sk, W * 0.33, bry * 0.85, 0, 0, Math.PI); g.closePath();
    gr = g.createLinearGradient(cx - W * 0.33, 0, cx + W * 0.33, 0);
    [[0, deep], [0.14, main], [0.3, hi], [0.46, main], [0.78, mid], [1, dark]].forEach(([k, c]) => gr.addColorStop(k, c));
    g.fillStyle = gr; g.fill(); g.lineWidth = olw; g.strokeStyle = ol; g.stroke();
    g.save(); g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - W * 0.21, sk - H * 0.03); g.quadraticCurveTo(cx - W * 0.12, H * 0.6, cx - W * 0.072, nY + H * 0.03);
    g.lineWidth = W * 0.045; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke();
    g.beginPath(); g.moveTo(cx + W * 0.27, sk - H * 0.035); g.quadraticCurveTo(cx + W * 0.12, H * 0.6, cx + W * 0.095, nY + H * 0.02);
    g.lineWidth = W * 0.018; g.strokeStyle = 'rgba(255,255,255,.28)'; g.stroke();
    g.restore();
    // ئەڵقەی زێڕینی مل
    g.beginPath(); g.ellipse(cx, nY + W * 0.012, W * 0.205, W * 0.075, 0, 0, Math.PI * 2); g.fillStyle = '#5c3a03'; g.fill();
    g.beginPath(); g.ellipse(cx, nY, W * 0.2, W * 0.07, 0, 0, Math.PI * 2); g.fillStyle = ludoGold(g, cx - W * 0.2, cx + W * 0.2); g.fill();
    g.beginPath(); g.ellipse(cx - W * 0.05, nY - W * 0.022, W * 0.08, W * 0.016, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
    // سەری شووشەیی
    const hy = H * 0.27, r = W * 0.285;
    gr = g.createRadialGradient(cx - r * 0.38, hy - r * 0.42, r * 0.04, cx, hy, r);
    [[0, '#ffffff'], [0.14, hi], [0.48, main], [0.82, mid], [1, deep]].forEach(([k, c]) => gr.addColorStop(k, c));
    g.beginPath(); g.arc(cx, hy, r, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
    g.save(); g.beginPath(); g.arc(cx, hy, r, 0, Math.PI * 2); g.clip();
    g.beginPath(); g.ellipse(cx + r * 0.32, hy + r * 0.72, r * 0.75, r * 0.32, -0.35, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
    g.beginPath(); g.ellipse(cx, hy + r * 1.02, r * 1.1, r * 0.4, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.18)'; g.fill();
    g.restore();
    g.beginPath(); g.arc(cx, hy, r, 0, Math.PI * 2); g.lineWidth = olw; g.strokeStyle = ol; g.stroke();
    g.save(); g.translate(cx - r * 0.3, hy - r * 0.44); g.rotate(-0.62);
    gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.42); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.scale(1, 0.52); g.beginPath(); g.arc(0, 0, r * 0.42, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
    g.restore();
    g.beginPath(); g.arc(cx - r * 0.42, hy - r * 0.5, r * 0.075, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
    ludoPins[col] = { img: o, w: W / SS, h: H / SS, foot: (by + th) / SS };
  });
}

// ---------- دامەزراندن ----------
function initLudoPixi() {
  const host = document.getElementById('ludoBoard');
  if (!host) return;
  if (!ludoCv || !host.contains(ludoCv)) {
    host.innerHTML = '';
    ludoCv = document.createElement('canvas');
    ludoCv.className = 'ludo-canvas';
    host.appendChild(ludoCv);
    ludoCtx = ludoCv.getContext('2d');
    ludoCv.addEventListener('pointerdown', onLudoBoardTap);
    if (window.ResizeObserver) new ResizeObserver(() => ludoResizeBoard()).observe(host);
    else window.addEventListener('resize', ludoResizeBoard);
  }
  ludoResizeBoard();
  if (!ludoLoopOn) {
    ludoLoopOn = true;
    requestAnimationFrame(ludoFrame);
  }
}
function ludoResizeBoard() {
  const host = document.getElementById('ludoBoard');
  if (!host || !ludoCv) return;
  const w = host.clientWidth;
  if (w < 60) return;
  // هەمیشە لانیکەم ٢ ئەوەندەی شاشە دەکێشرێت بۆ ئەوەی لەسەر هەموو ئامێرێک تیژ بێت
  const dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
  const S = Math.round(w * dpr);
  if (S === ludoS && dpr === ludoDpr && ludoBoardImg) return;
  ludoDpr = dpr;
  ludoS = S;
  ludoE = Math.round(S * 0.045);
  ludoCs = S / 15;
  ludoCv.width = S;
  ludoCv.height = S + ludoE;
  ludoBoardKey = '';
  refreshBoardOverlay();
  bakeTokenTextures();
}
function refreshBoardOverlay() {
  if (!ludoS) return;
  const key = `${ludoS}|${ludoState.style}|${ludoState.activeColors.join(',')}`;
  if (key === ludoBoardKey && ludoBoardImg) return;
  ludoBoardKey = key;
  ludoBoardImg = bakeBoardOverlayTexture();
}
// تەختە و داشەکان هەموو چوارچێوەیەک لە دۆخەکەوە دەکێشرێنەوە؛ ئەم دوو فەنکشنە بۆ گونجاندن ماونەتەوە
function renderDynamicSpecialTiles() {}
function renderLudoTokens() { clearDieChoiceBubble(); }

function getPerspectiveRotationRad() {
  const me = ludoState.myColor || 'red';
  if (me === 'yellow') return Math.PI;
  if (me === 'green') return -Math.PI / 2;
  if (me === 'blue') return Math.PI / 2;
  return 0;
}
function getCellMetrics() {
  return { cw: ludoCs || 24, ch: ludoCs || 24 };
}
function getGlobalTrackIndex(color, step) {
  const offset = LUDO_START_OFFSETS[color] || 0;
  return (step + offset) % 52;
}
function applyPerspectivePoint(x, y) {
  const W = ludoS || 360, H = ludoS || 360;
  const me = ludoState.myColor || 'red';
  if (me === 'yellow') return { x: W - x, y: H - y };
  if (me === 'green') return { x: (y / H) * W, y: (1 - x / W) * H };
  if (me === 'blue') return { x: (1 - y / H) * W, y: (x / W) * H };
  return { x, y };
}
function getStepPixelCoord(color, step, tokenIndex) {
  const { cw, ch } = getCellMetrics();
  let rawX = 0, rawY = 0, key = '';
  if (step === -1) {
    const [sr, sc] = LUDO_BASE_SOCKETS[color][tokenIndex];
    rawX = (sc + 0.5) * cw; rawY = (sr + 0.5) * ch; key = `base_${color}_${tokenIndex}`;
  } else if (step >= 56) {
    const homeOffsets = [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]];
    const [ox, oy] = homeOffsets[tokenIndex % 4];
    const centerTargets = { red: [8.15, 7.5], green: [7.5, 6.85], yellow: [6.85, 7.5], blue: [7.5, 8.15] };
    const [cr, cc] = centerTargets[color] || [7.5, 7.5];
    rawX = (cc + ox) * cw; rawY = (cr + oy) * ch; key = `home_${color}_${tokenIndex}`;
  } else if (step >= 51) {
    const hIdx = step - 51;
    const [hr, hc] = LUDO_HOME_PATHS[color][hIdx];
    rawX = (hc + 0.5) * cw; rawY = (hr + 0.5) * ch; key = `h_${color}_${hIdx}`;
  } else {
    const globalIdx = getGlobalTrackIndex(color, step);
    const [r, c] = LUDO_MAIN_PATH[globalIdx];
    rawX = (c + 0.5) * cw; rawY = (r + 0.5) * ch; key = `m_${globalIdx}`;
  }
  const pt = applyPerspectivePoint(rawX, rawY);
  return { x: pt.x, y: pt.y, key };
}
// ماڵی هەر ڕەنگێک دوای سووڕانی تەختە کەوتووەتە کام گۆشەی شاشە
function ludoBaseScreenCenter(col) {
  const [cx, cy] = LUDO_BASE_CENTER[col];
  const W = ludoS || 1500;
  return applyPerspectivePoint(cx * W / 15, cy * W / 15);
}
function ludoCornerOf(col) {
  const p = ludoBaseScreenCenter(col);
  const W = ludoS || 1500;
  return (p.y < W / 2 ? 't' : 'b') + (p.x < W / 2 ? 'l' : 'r');
}

// ---------- کێشانی داش، سێبەر، زاری ٦ و ساروخ ----------
const ludoLift = () => ludoCs * 0.26;
function ludoShadow(g, x, y, s, a) {
  g.save(); g.globalAlpha = Math.max(0, a);
  g.beginPath(); g.ellipse(x, y, ludoCs * 0.4 * s, ludoCs * 0.15 * s, 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(20,10,60,.42)'; g.fill(); g.restore();
}
function ludoDrawPin(g, col, x, footY, s, rot) {
  const p = ludoPins[col];
  if (!p) return;
  const w = p.w * s, h = p.h * s;
  if (rot) {
    g.save(); g.translate(x, footY - h * 0.45); g.rotate(rot);
    g.drawImage(p.img, -w / 2, -h * 0.55, w, h); g.restore();
    return;
  }
  g.drawImage(p.img, x - w / 2, footY - p.foot * s, w, h);
}
function ludoDrawSixTile(g, x, y, t) {
  const cs = ludoCs, s = cs * 0.62, bob = Math.sin(t / 380) * cs * 0.05;
  g.save(); g.translate(x, y - cs * 0.06 + bob); g.rotate(-0.18);
  g.shadowColor = '#f6c343'; g.shadowBlur = cs * 0.35;
  drawRoundedRectPath(g, -s / 2, -s / 2, s, s, s * 0.22); g.fillStyle = '#ffffff'; g.fill();
  g.shadowBlur = 0; g.lineWidth = cs * 0.05; g.strokeStyle = '#f6c343'; g.stroke();
  g.fillStyle = '#e11d48';
  [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]].forEach(([a, b]) => { g.beginPath(); g.arc(a * s * 0.22, b * s * 0.26, s * 0.085, 0, Math.PI * 2); g.fill(); });
  g.restore();
}
function ludoDrawRocket(g, x, y, size, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const L = size, W = size * 0.42;
  g.fillStyle = '#ef4444';
  g.beginPath(); g.moveTo(-W * 0.5, L * 0.12); g.lineTo(-W * 0.95, L * 0.42); g.lineTo(-W * 0.45, L * 0.34); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(W * 0.5, L * 0.12); g.lineTo(W * 0.95, L * 0.42); g.lineTo(W * 0.45, L * 0.34); g.closePath(); g.fill();
  const bg = g.createLinearGradient(-W / 2, 0, W / 2, 0);
  bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.6, '#e2e8f0'); bg.addColorStop(1, '#94a3b8');
  g.beginPath(); g.moveTo(0, -L * 0.5);
  g.bezierCurveTo(W * 0.62, -L * 0.3, W * 0.55, L * 0.2, W * 0.42, L * 0.36); g.lineTo(-W * 0.42, L * 0.36);
  g.bezierCurveTo(-W * 0.55, L * 0.2, -W * 0.62, -L * 0.3, 0, -L * 0.5); g.closePath();
  g.fillStyle = bg; g.fill(); g.lineWidth = size * 0.03; g.strokeStyle = '#475569'; g.stroke();
  g.beginPath(); g.moveTo(0, -L * 0.5);
  g.bezierCurveTo(W * 0.4, -L * 0.38, W * 0.45, -L * 0.28, W * 0.46, -L * 0.22); g.lineTo(-W * 0.46, -L * 0.22);
  g.bezierCurveTo(-W * 0.45, -L * 0.28, -W * 0.4, -L * 0.38, 0, -L * 0.5); g.fillStyle = '#ef4444'; g.fill();
  g.beginPath(); g.arc(0, -L * 0.04, W * 0.2, 0, Math.PI * 2); g.fillStyle = '#38bdf8'; g.fill();
  g.lineWidth = size * 0.035; g.strokeStyle = '#334155'; g.stroke();
  g.beginPath(); g.moveTo(-W * 0.26, L * 0.36); g.lineTo(0, L * 0.56); g.lineTo(W * 0.26, L * 0.36); g.fillStyle = '#f97316'; g.fill();
  g.restore();
}

// ---------- داشەکان بە شێوەی کۆمەڵە (هەمان یاسای کۆکردنەوەی پێشوو) ----------
function getAllMovableTokenIndicesForQueue(color) {
  const movableSet = new Set();
  ludoState.diceQueue.forEach((dVal) => {
    getValidLudoTokenIndices(color, dVal).forEach((tIdx) => movableSet.add(tIdx));
  });
  return [...movableSet];
}
function ludoHiddenKeys() {
  const set = new Set();
  if (window.activeAnimatingTokenKey) set.add(window.activeAnimatingTokenKey);
  ludoAnims.forEach((a) => { if (a.hide) set.add(a.hide); });
  return set;
}
function ludoIsMyTurnToMove() {
  return !ludoState.isAnimating && !isProcessingOnlineQueue && !ludoState.winner &&
    ludoState.phase === 'MOVING' && ludoState.turn === ludoState.myColor && ludoState.diceQueue.length > 0;
}
function ludoLayoutTokens() {
  const hidden = ludoHiddenKeys();
  const cs = ludoCs;
  const groups = {};
  ludoState.activeColors.forEach((col) => {
    (ludoState.tokens[col] || []).forEach((step, idx) => {
      if (hidden.has(`${col}_${idx}`)) return;
      if (typeof step !== 'number' || step < -1) return;
      const pos = getStepPixelCoord(col, step, idx);
      (groups[pos.key] = groups[pos.key] || []).push({ col, idx, step, x: pos.x, y: pos.y });
    });
  });
  const stackOffsets = {
    1: [[0, 0]],
    2: [[-0.17, -0.1], [0.17, 0.1]],
    3: [[-0.19, -0.14], [0.19, -0.14], [0, 0.19]],
    4: [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]
  };
  const out = [];
  const badges = [];
  Object.values(groups).forEach((group) => {
    const count = group.length;
    const done = group[0].step >= 56;
    const offs = stackOffsets[Math.min(count, 4)];
    const scale = done ? 0.62 : (count > 1 ? 0.82 : 1);
    group.forEach((it, gi) => {
      const [ox, oy] = done ? [0, 0] : offs[gi % 4];
      out.push({ ...it, x: it.x + ox * cs, y: it.y + oy * cs, s: it.step === -1 ? 1.08 : scale });
    });
    if (count > 1 && group[0].step >= 0 && group[0].step < 56) {
      const same = group.every((g) => g.col === group[0].col) && group[0].step <= 50;
      badges.push({ x: group[0].x + cs * 0.3, y: group[0].y - cs * 0.95, text: same ? `🛡${count}` : `×${count}`, same });
    }
  });
  out.sort((a, b) => a.y - b.y);
  return { list: out, badges };
}

// ---------- چوارچێوەی وێنەکێشان ----------
function ludoFrame(now) {
  requestAnimationFrame(ludoFrame);
  const dt = ludoLastFrame ? Math.min(60, now - ludoLastFrame) : 16.7;
  ludoLastFrame = now;
  updateLudo120FPSTicker(dt);
  if (typeof ludoHudTick === 'function') ludoHudTick(now);
  if (!ludoCtx || !ludoS) return;
  if (document.hidden) return;
  const sel = document.getElementById('ludoVisualModeScreen');
  if (sel && !sel.classList.contains('hidden-screen') && !ludoAnims.length) return;
  if (!ludoBoardImg) refreshBoardOverlay();
  if (!ludoPins.red) bakeTokenTextures();
  const g = ludoCtx, cs = ludoCs, S = ludoS;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, S, S + ludoE);
  g.setTransform(1, 0, 0, 1, 0, ludoE);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.save(); g.translate(S / 2, S / 2); g.rotate(getPerspectiveRotationRad()); g.drawImage(ludoBoardImg, -S / 2, -S / 2); g.restore();

  // ڕووناککردنەوەی ماڵی ئەو کەسەی نۆرەی ئەوە
  const pulse = (Math.sin(now / 260) + 1) / 2;
  if (!ludoState.winner && ludoState.activeColors.includes(ludoState.turn)) {
    const c = ludoBaseScreenCenter(ludoState.turn);
    g.save(); drawRoundedRectPath(g, c.x - cs * 2.88, c.y - cs * 2.88, cs * 5.76, cs * 5.76, cs * 0.5);
    g.lineWidth = cs * (0.1 + pulse * 0.06); g.strokeStyle = `rgba(255,255,255,${0.55 + pulse * 0.4})`; g.stroke(); g.restore();
  }
  // زاری ٦ و ساروخی سەر تەختە (مۆدی تیر)
  if (ludoState.style === 'arrow' && ludoState.dynamicTiles) {
    const d6 = ludoState.dynamicTiles.diceSixIdx, rk = ludoState.dynamicTiles.rocketIdx;
    if (d6 !== null && d6 !== undefined && LUDO_MAIN_PATH[d6]) {
      const [r, c] = LUDO_MAIN_PATH[d6]; const p = applyPerspectivePoint((c + 0.5) * cs, (r + 0.5) * cs);
      ludoDrawSixTile(g, p.x, p.y, now);
    }
    if (rk !== null && rk !== undefined && LUDO_MAIN_PATH[rk]) {
      const [r, c] = LUDO_MAIN_PATH[rk]; const p = applyPerspectivePoint((c + 0.5) * cs, (r + 0.5) * cs);
      ludoShadow(g, p.x, p.y + cs * 0.3, 0.9, 0.7);
      ludoDrawRocket(g, p.x, p.y + Math.sin(now / 300) * cs * 0.04, cs * 0.95, Math.PI / 6);
    }
  }
  // داشەکان
  const { list, badges } = ludoLayoutTokens();
  const movable = ludoIsMyTurnToMove() ? getAllMovableTokenIndicesForQueue(ludoState.myColor) : [];
  const lift = ludoLift();
  list.forEach((t) => ludoShadow(g, t.x + 1.5 * ludoDpr, t.y + lift + 2 * ludoDpr, t.s, 1));
  list.forEach((t) => {
    if (t.col === ludoState.myColor && movable.includes(t.idx)) {
      g.save(); g.beginPath();
      g.ellipse(t.x, t.y + lift, cs * (0.5 + pulse * 0.08) * t.s, cs * (0.21 + pulse * 0.03) * t.s, 0, 0, Math.PI * 2);
      g.lineWidth = cs * 0.08; g.strokeStyle = '#ffffff'; g.stroke();
      g.lineWidth = cs * 0.05; g.strokeStyle = '#f6c343'; g.stroke(); g.restore();
    }
  });
  list.forEach((t) => {
    const bob = (t.col === ludoState.myColor && movable.includes(t.idx)) ? -Math.abs(Math.sin(now / 220)) * cs * 0.12 : 0;
    ludoDrawPin(g, t.col, t.x, t.y + lift + bob, t.s);
  });
  badges.forEach((b) => {
    g.save(); g.font = `900 ${Math.round(cs * 0.3)}px Vazirmatn, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = Math.max(cs * 0.62, g.measureText(b.text).width + cs * 0.24), h = cs * 0.36;
    drawRoundedRectPath(g, b.x - w / 2, b.y - h / 2, w, h, h / 2);
    g.fillStyle = b.same ? '#15803d' : '#0f172a'; g.fill(); g.lineWidth = cs * 0.03; g.strokeStyle = '#facc15'; g.stroke();
    g.fillStyle = '#fde047'; g.fillText(b.text, b.x, b.y + cs * 0.01); g.restore();
  });
  // ئەنیمەیشنە چالاکەکان
  for (let i = 0; i < ludoAnims.length; i++) {
    const a = ludoAnims[i];
    a.t += dt;
    const finished = ludoStepAnim(g, a);
    if (finished) {
      ludoAnims.splice(i, 1); i--;
      if (a.done) a.done();
    }
  }
  // پریشکەکان
  ludoFx = ludoFx.filter((p) => {
    p.t += dt;
    const k = p.t / p.life;
    if (k >= 1) return false;
    g.save(); g.globalAlpha = 1 - k;
    if (p.ring) {
      g.beginPath(); g.ellipse(p.x, p.y, cs * (0.3 + k * 0.75), cs * (0.12 + k * 0.3), 0, 0, Math.PI * 2);
      g.lineWidth = cs * 0.1 * (1 - k) + 1; g.strokeStyle = p.c; g.stroke();
    } else if (p.gem) {
      g.translate(p.x + p.vx * k, p.y + p.vy * k); g.rotate(k * 5); g.fillStyle = p.c;
      g.beginPath(); g.moveTo(0, -p.r); g.lineTo(p.r * 0.8, 0); g.lineTo(0, p.r); g.lineTo(-p.r * 0.8, 0); g.closePath(); g.fill();
    } else {
      g.fillStyle = p.c; g.beginPath();
      g.arc(p.x + p.vx * k, p.y + p.vy * k + k * k * cs * 0.8 * (p.g === undefined ? 1 : p.g), p.r * (1 - k * 0.5), 0, Math.PI * 2); g.fill();
    }
    g.restore();
    return true;
  });
}

// هەنگاوێکی ئەنیمەیشن؛ true واتە تەواو بوو
function ludoStepAnim(g, a) {
  const cs = ludoCs, lift = ludoLift();
  if (a.kind === 'hop') {
    // بازدانی خانە بە خانە: ڕێک وەک پێشوو (هێڵی ڕاست لە زەویدا + کەوانەی sin، گەورەبوونی ٢٥٪، سێبەری بچووک و کاڵ)
    while (a.i < a.pts.length && a.t >= a.dur) {
      a.t -= a.dur;
      a.cx = a.pts[a.i].x; a.cy = a.pts[a.i].y; a.i++;
      if (a.exit) { a.exit = false; ludoRipple(a.cx, a.cy + lift, a.color); }
      if (a.i < a.pts.length) playLudoSfx('hop');
    }
    if (a.i >= a.pts.length) return true;
    const nx = a.pts[a.i], raw = Math.min(1, a.t / a.dur), arc = Math.sin(raw * Math.PI);
    const gx = a.cx + (nx.x - a.cx) * raw, gy = a.cy + (nx.y - a.cy) * raw;
    ludoShadow(g, gx + arc * 5 * ludoDpr, gy + lift + 4 * ludoDpr + arc * 5 * ludoDpr, 1 - arc * 0.35, 1 - arc * 0.45);
    ludoDrawPin(g, a.color, gx, gy + lift - arc * a.jump, 1 + arc * 0.25);
    return false;
  }
  if (a.kind === 'kill') {
    const raw = Math.min(1, a.t / 330), e = 1 - Math.pow(1 - raw, 2), arc = Math.sin(raw * Math.PI);
    ludoDrawPin(g, a.color, a.a.x + (a.b.x - a.a.x) * e, a.a.y + (a.b.y - a.a.y) * e - arc * cs * 1.6 + lift, 1, e * Math.PI * 4);
    return raw >= 1;
  }
  if (a.kind === 'slide') {
    const raw = Math.min(1, a.t / 280), e = 1 - Math.pow(1 - raw, 3), arc = Math.sin(raw * Math.PI);
    const gx = a.a.x + (a.b.x - a.a.x) * e, gy = a.a.y + (a.b.y - a.a.y) * e;
    ludoShadow(g, gx, gy + lift + 4 * ludoDpr, 1, 1);
    ludoDrawPin(g, a.color, gx, gy + lift - arc * cs * 0.55, 1 + arc * 0.22);
    if (raw >= 1) { spawnGoldBurst(a.b.x, a.b.y); return true; }
    return false;
  }
  if (a.kind === 'rocket') {
    const raw = Math.min(1, a.t / a.dur);
    const e = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
    const segs = a.pts.length - 1, ex = e * segs, si = Math.min(segs - 1, Math.floor(ex)), lt = ex - si;
    const A = a.pts[si], B = a.pts[si + 1];
    const gx = A.x + (B.x - A.x) * lt, gy = A.y + (B.y - A.y) * lt;
    const alt = Math.sin(raw * Math.PI) * cs * 1.35, ang = Math.atan2(B.y - A.y, B.x - A.x), pop = 1 + Math.sin(raw * Math.PI) * 0.28;
    ludoShadow(g, gx + alt * 0.25, gy + cs * 0.28, 1.1, 0.55 - Math.sin(raw * Math.PI) * 0.28);
    a.spark = (a.spark || 0) + 1;
    if (a.spark % 2 === 0) spawnExhaustSpark(gx - Math.cos(ang) * cs * 0.55, gy - alt - Math.sin(ang) * cs * 0.55);
    ludoDrawRocket(g, gx, gy - alt, cs * 1.5 * pop, ang + Math.PI / 2);
    ludoDrawPin(g, a.color, gx, gy - alt - cs * 0.05, 0.6 * pop);
    if (raw >= 1) { const end = a.pts[segs]; spawnGoldBurst(end.x, end.y); return true; }
    return false;
  }
  if (a.kind === 'gem') {
    const raw = Math.min(1, a.t / 560), e = 1 - Math.pow(1 - raw, 3);
    const y = a.y0 + (a.y1 - a.y0) * e, s = cs * 0.55 * (1 + raw * 0.65);
    g.save(); g.translate(a.x, y); g.scale(Math.cos(raw * Math.PI * 3), 1);
    g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.9, -s * 0.15); g.lineTo(0, s); g.lineTo(-s * 0.9, -s * 0.15); g.closePath();
    g.fillStyle = '#38bdf8'; g.fill(); g.lineWidth = cs * 0.06; g.strokeStyle = '#ffffff'; g.stroke();
    g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.4, -s * 0.15); g.lineTo(0, s * 0.15); g.lineTo(-s * 0.4, -s * 0.15); g.closePath();
    g.fillStyle = 'rgba(224,242,254,.85)'; g.fill(); g.restore();
    if (raw >= 1) {
      for (let i = 0; i < 24; i++) {
        const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.2, dist = cs * (0.9 + Math.random() * 1.6);
        ludoFx.push({ gem: true, x: a.x, y: a.y1, vx: Math.cos(ang) * dist, vy: Math.sin(ang) * dist, r: cs * 0.12, c: i % 2 ? '#fef08a' : '#38bdf8', t: 0, life: 520 });
      }
      return true;
    }
    return false;
  }
  return true;
}

// ---------- ئەنیمەیشنەکان (هەمان ناو و هەمان کات) ----------
function animateTokenHopPath(color, tokenIdx, fromStep, toStep, onDone, fastMode = false) {
  if (!ludoS) { if (onDone) onDone(); return; }
  const hideKey = `${color}_${tokenIdx}`;
  window.activeAnimatingTokenKey = hideKey;
  clearDieChoiceBubble();
  const waypoints = [];
  if (fromStep === -1 && toStep === 0) {
    waypoints.push(getStepPixelCoord(color, 0, tokenIdx));
  } else if (toStep > fromStep) {
    for (let s = fromStep + 1; s <= toStep; s++) waypoints.push(getStepPixelCoord(color, s, tokenIdx));
  } else {
    waypoints.push(getStepPixelCoord(color, toStep, tokenIdx));
  }
  const startPt = getStepPixelCoord(color, fromStep, tokenIdx);
  const cs = ludoCs;
  ludoAnims.push({
    kind: 'hop', color, idx: tokenIdx, hide: hideKey, pts: waypoints, i: 0, t: 0,
    cx: startPt.x, cy: startPt.y,
    jump: fromStep === -1 ? cs * 0.95 : (fastMode ? cs * 0.48 : cs * 0.62),
    dur: fromStep === -1 ? 180 : (fastMode ? 75 : 115),
    exit: fromStep === -1,
    done: onDone
  });
  playLudoSfx('hop');
}
function animateRocketFlight(color, tokenIdx, fromStep, toStep, onDone) {
  if (!ludoS) { if (onDone) onDone(); return; }
  const hideKey = `${color}_${tokenIdx}`;
  window.activeAnimatingTokenKey = hideKey;
  const pts = [];
  for (let s = fromStep; s <= toStep; s++) pts.push(getStepPixelCoord(color, s, tokenIdx));
  if (pts.length < 2) { if (onDone) onDone(); return; }
  playLudoSfx('rocket');
  ludoAnims.push({ kind: 'rocket', color, idx: tokenIdx, hide: hideKey, pts, t: 0, dur: Math.max(420, Math.min(900, (pts.length - 1) * 110)), done: onDone });
}
function animateArrowSlide(color, tokenIdx, fromStep, toStep, onDone) {
  if (!ludoS) { if (onDone) onDone(); return; }
  const hideKey = `${color}_${tokenIdx}`;
  window.activeAnimatingTokenKey = hideKey;
  playLudoSfx('arrow');
  ludoAnims.push({ kind: 'slide', color, idx: tokenIdx, hide: hideKey, a: getStepPixelCoord(color, fromStep, tokenIdx), b: getStepPixelCoord(color, toStep, tokenIdx), t: 0, done: onDone });
}
function animateCapturedTokenFlight(color, tokenIdx, fromStep, onDone) {
  if (!ludoS) { if (onDone) onDone(); return; }
  ludoAnims.push({ kind: 'kill', color, idx: tokenIdx, hide: `${color}_${tokenIdx}`, a: getStepPixelCoord(color, fromStep, tokenIdx), b: getStepPixelCoord(color, -1, tokenIdx), t: 0, done: onDone });
}
function spawnExhaustSpark(x, y) {
  const colors = ['#fef08a', '#f97316', '#ef4444', '#38bdf8'];
  ludoFx.push({ x: x + (Math.random() - 0.5) * ludoCs * 0.3, y: y + (Math.random() - 0.5) * ludoCs * 0.3, vx: (Math.random() - 0.5) * ludoCs * 0.6, vy: (Math.random() - 0.5) * ludoCs * 0.6, r: ludoCs * 0.07, c: colors[Math.floor(Math.random() * colors.length)], t: 0, life: 240, g: 0 });
}
function spawnGoldBurst(x, y) {
  for (let i = 0; i < 20; i++) {
    const ang = (Math.PI * 2 * i) / 20 + Math.random() * 0.25, v = ludoCs * (0.6 + Math.random() * 1.1);
    ludoFx.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - ludoCs * 0.5, r: ludoCs * (0.05 + Math.random() * 0.07), c: ['#facc15', '#fff2b0', '#38bdf8'][i % 3], t: 0, life: 520 + Math.random() * 260 });
  }
}
function ludoRipple(x, y, col) { // دەرچوونی داش لە ماڵ
  ludoFx.push({ ring: true, x, y, c: LUDO_PAL[col].main, t: 0, life: 560 });
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    ludoFx.push({ x, y, vx: Math.cos(a) * ludoCs * 0.9, vy: Math.sin(a) * ludoCs * 0.4 - ludoCs * 0.4, r: ludoCs * 0.05, c: k % 2 ? '#f6c343' : '#ffffff', t: 0, life: 480, g: 0.4 });
  }
}
function spawn3DDiamondCanvasBurst(isFromMe) {
  if (!ludoS) return;
  ludoAnims.push({ kind: 'gem', x: ludoS / 2, y0: isFromMe ? ludoS * 0.85 : ludoS * 0.15, y1: ludoS * 0.44, t: 0 });
}
function flushAllPendingTweens() {
  ludoTweens.length = 0;
  ludoAnims.length = 0;
  ludoFx = [];
}

// ---------- دەستلێدان و هەڵبژاردنی زار ----------
function onLudoBoardTap(e) {
  if (!ludoIsMyTurnToMove()) { clearDieChoiceBubble(); return; }
  const r = ludoCv.getBoundingClientRect();
  const k = ludoS / r.width;
  const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k - ludoE;
  const movable = getAllMovableTokenIndicesForQueue(ludoState.myColor);
  const lift = ludoLift();
  let best = null, bd = ludoCs * 0.95;
  ludoLayoutTokens().list.forEach((t) => {
    if (t.col !== ludoState.myColor || !movable.includes(t.idx)) return;
    const d = Math.hypot(x - t.x, y - (t.y + lift - ludoCs * 0.45));
    if (d < bd) { bd = d; best = t; }
  });
  if (!best) { clearDieChoiceBubble(); return; }
  const usableDice = ludoState.diceQueue.filter((v) => getValidLudoTokenIndices(best.col, v).includes(best.idx));
  const uniqueDice = [...new Set(usableDice)];
  if (uniqueDice.length > 1) {
    const sel = getActiveSelectedDieValue();
    const ordered = sel && uniqueDice.includes(sel) ? [sel, ...uniqueDice.filter((d) => d !== sel)] : uniqueDice;
    showTokenDieChoiceBubble(best.x, best.y, best.col, best.idx, ordered);
  } else if (uniqueDice.length === 1) {
    clearDieChoiceBubble();
    executeLudoTokenMove(best.col, best.idx, uniqueDice[0]);
  }
}
function getActiveSelectedDieValue() {
  if (ludoState.diceQueue.length === 0) return null;
  if (ludoState.selectedQueueIdx < 0 || ludoState.selectedQueueIdx >= ludoState.diceQueue.length) ludoState.selectedQueueIdx = 0;
  return ludoState.diceQueue[ludoState.selectedQueueIdx];
}
function clearDieChoiceBubble() {
  const box = document.getElementById('ludoChoose');
  if (box) box.classList.add('hidden');
  dieChoiceOpen = null;
}
function showTokenDieChoiceBubble(tx, ty, color, tokenIdx, uniqueDice) {
  const box = document.getElementById('ludoChoose');
  const stage = document.getElementById('ludoStage');
  if (!box || !stage || !ludoCv) return;
  const sr = stage.getBoundingClientRect(), cr = ludoCv.getBoundingClientRect();
  const k = cr.width / ludoS;
  box.innerHTML = uniqueDice.map((d) => `<button type="button" data-d="${d}">+${d}</button>`).join('');
  const x = cr.left - sr.left + tx * k;
  const y = cr.top - sr.top + (ty + ludoE) * k - ludoCs * 0.9 * k;
  box.style.left = `${Math.max(60, Math.min(sr.width - 60, x))}px`;
  box.style.top = `${Math.max(48, y)}px`;
  box.classList.remove('hidden');
  document.getElementById('ludoToast')?.classList.remove('show');
  dieChoiceOpen = { color, tokenIdx };
  box.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b || !dieChoiceOpen) return;
    const pick = dieChoiceOpen;
    clearDieChoiceBubble();
    executeLudoTokenMove(pick.color, pick.tokenIdx, Number(b.dataset.d));
  };
}

// ============================================================================
// ٦. یاساکانی یاری، نۆرە، دیواری دوو داش، زار و ئۆنڵاین
// ============================================================================
function getNextTurnColor(curColor) {
  const curIdx = ludoState.activeColors.indexOf(curColor);
  const nextIdx = (curIdx + 1) % ludoState.activeColors.length;
  return ludoState.activeColors[nextIdx];
}

function getDisplayNameForColor(col) {
  if (ludoPlayersByColor[col] && ludoPlayersByColor[col].name) {
    return ludoPlayersByColor[col].name;
  }
  return ludoOppDisplayName || 'هاوڕێ';
}

let hasReceivedInitialStart = false;
let animUnlockWatchdog = null;

function forceUnlockAnimationIfStuck() {
  clearTimeout(animUnlockWatchdog);
  animUnlockWatchdog = setTimeout(() => {
    if (ludoState.isAnimating && !isProcessingOnlineQueue) {
      ludoState.isAnimating = false;
      window.activeAnimatingTokenKey = null;
      renderLudoTokens();
      updateLudoHUD(ludoState.turn === ludoState.myColor ? 'نۆرەی تۆیە — زارەکە هەڵبدە 🎲' : `نۆرەی ${getDisplayNameForColor(ludoState.turn)}ـە...`);
    }
  }, 2500);
}

function startLudoTurnTimer() {
  clearInterval(ludoTurnInterval);
  ludoState.turnTimerSec = 15;
  updateTimerPills();

  ludoTurnInterval = setInterval(() => {
    if (ludoState.winner && ludoState.winner !== 'paused') {
      clearInterval(ludoTurnInterval);
      return;
    }

    if (ludoState.isAnimating || isProcessingOnlineQueue) {
      forceUnlockAnimationIfStuck();
      return;
    }

    ludoState.turnTimerSec = ludoState.turnTimerSec - 1;
    updateTimerPills();

    if (ludoState.turn === ludoState.myColor) {
      if (ludoState.turnTimerSec <= 0) {
        if (ludoState.phase === 'BURN_DECISION') {
          skipBurnedThreeSixes();
        } else if (ludoState.phase === 'ROLLING') {
          rollLudoDice();
        } else if (ludoState.phase === 'MOVING') {
          autoPlayNextQueuedDie(ludoState.myColor);
        }
      }
    } else if (isLudoOnline) {
      // یاریزانی ڕۆیشتوو دوای ٢ چرکە و یاریزانی وەستاو دوای ١٨ چرکە نۆرەکەی دەپەڕێنرێت؛
      // تەنها یەک کەس (بچووکترین کورسی ئامادە) ئەم کارە دەکات تا دوو جار نەپەڕێنرێت
      const gone = !!(typeof ludoGone !== 'undefined' && ludoGone[ludoState.turn]);
      if ((gone && ludoState.turnTimerSec <= 13) || ludoState.turnTimerSec <= -3) {
        if (ludoIsTurnKeeper()) {
          ludoState.isAnimating = false;
          isProcessingOnlineQueue = false;
          passLudoTurn();
        }
      }
    }
  }, 1000);
}
const ARROW_TILE_INDICES = [4, 5, 17, 18, 30, 31, 43, 44, 48, 9, 22, 35];

function isMultiTokenAllowedTile(globalIdx) {
  if (LUDO_SAFE_INDICES.includes(globalIdx)) return true;
  if (ludoState.style === 'arrow' && ARROW_TILE_INDICES.includes(globalIdx)) return true;
  return false;
}

function isCellProtectedByOpponentStack(color, targetGlobalIdx) {
  if (isMultiTokenAllowedTile(targetGlobalIdx)) return false;
  for (const oppCol of ludoState.activeColors) {
    if (oppCol === color) continue;
    const countHere = ludoState.tokens[oppCol].filter(
      os => os >= 0 && os <= 50 && getGlobalTrackIndex(oppCol, os) === targetGlobalIdx
    ).length;
    if (countHere >= 2) return true;
  }
  return false;
}

function isNormalCellFullByOwnStack(color, targetGlobalIdx) {
  if (isMultiTokenAllowedTile(targetGlobalIdx)) return false;
  const myCountHere = ludoState.tokens[color].filter(
    s => s >= 0 && s <= 50 && getGlobalTrackIndex(color, s) === targetGlobalIdx
  ).length;
  return myCountHere >= 2;
}

function getValidLudoTokenIndices(color, diceVal) {
  if (!diceVal) return [];
  const valid = [];
  ludoState.tokens[color].forEach((step, idx) => {
    if (step === -1) {
      if (diceVal === 6) valid.push(idx);
    } else {
      const nextStep = step + diceVal;
      if (nextStep <= 56) {
        if (ludoState.style === 'master' && nextStep >= 51 && !ludoState.hasCaptured[color]) {
          return;
        }
        // تەنها خانەی نیشتنەوە دەپشکنین — بازدان بەسەر ٢ داشدا هەمیشە ڕێگەپێدراوە!
        if (nextStep >= 0 && nextStep <= 50) {
          const targetGlobal = getGlobalTrackIndex(color, nextStep);
          if (isCellProtectedByOpponentStack(color, targetGlobal)) return;
          if (isNormalCellFullByOwnStack(color, targetGlobal)) return;
        }
        valid.push(idx);
      }
    }
  });
  return valid;
}

function hasAnyValidMoveForQueue(color) {
  for (let i = 0; i < ludoState.diceQueue.length; i++) {
    if (getValidLudoTokenIndices(color, ludoState.diceQueue[i]).length > 0) {
      return true;
    }
  }
  return false;
}

function rollLudoDice() {
  if (ludoState.isAnimating || ludoState.winner === 'paused' || isProcessingOnlineQueue) return;
  if (ludoState.turn !== ludoState.myColor) return;
  if (ludoState.phase !== 'ROLLING') return;

  performLocalDiceRoll(ludoState.myColor, null);
}

function playRemoteRollAnimation(oppColor, val, syncedQueue, onDone) {
  playLudoSfx('dice');
  ludoDieSpin(oppColor);
  setTimeout(() => {
    ludoState.diceValue = val;
    ludoDieSet(oppColor, val);
    if (Array.isArray(syncedQueue)) ludoState.diceQueue = [...syncedQueue];
    if (val === 6) playLudoSfx('six');
    renderDiceQueueTrays();
    updateLudoHUD(`${getDisplayNameForColor(oppColor)} زاری هەڵدا: (${val})`);
    if (onDone) onDone();
  }, 320);
}

function performLocalDiceRoll(color, forcedVal = null, diamondCost = 0, kind = '') {
  clearDieChoiceBubble();
  ludoState.isAnimating = true;
  playLudoSfx('dice');

  ludoDieSpin(color);

  setTimeout(() => {
    let val = forcedVal;

    // یاسای زاری شەشی سەر تەختە: زاری داهاتوو دڵنیا دەبێتە ٦
    if (!val && ludoState.style === 'arrow' && ludoState.guaranteedNextSix[color]) {
      val = 6;
      ludoState.guaranteedNextSix[color] = false;
    }

    if (!val) {
      val = Math.floor(Math.random() * 6) + 1;
    }

    ludoState.diceValue = val;
    ludoState.diceQueue.push(val);
    ludoDieSet(color, val, kind === 'magic');
    ludoState.isAnimating = false;

    const mySenderName = (window.YariOnline && typeof YariOnline.getPlayer === 'function')
      ? YariOnline.getPlayer().name
      : (localStorage.getItem('yk_player_name') || 'ڕکابەر');

    // ١. ئەگەر ٦ هات
    if (val === 6) {
      playLudoSfx('six');
      ludoState.consecutiveSixes++;

      if (ludoState.consecutiveSixes >= 3) {
        playLudoSfx('burn');
        updateRerollButtonUI();
        ludoState.phase = 'BURN_DECISION';
        ludoState.turnTimerSec = 12;
        updateTimerPills();
        // بۆت پارە نادات: خولەکەی بۆت زارەکانی دەسووتێنێت؛ تەنها خۆت دەتوانیت بە ئەڵماس هەڵیبدەیتەوە
        if (color === ludoState.myColor) {
          document.getElementById('threeSixBurnBanner')?.classList.remove('hidden');
          document.getElementById('ludoRerollBtn')?.classList.add('burn-alert');
        }
        renderDiceQueueTrays();
        updateLudoHUD(`🔥 ٣ شەش هات! دوگمەی (${getCurrentRerollDiamondCost()} 💎) دابگرە`);

        clearTimeout(burnDecisionTimeout);
        burnDecisionTimeout = setTimeout(() => {
          if (ludoState.phase === 'BURN_DECISION') {
            skipBurnedThreeSixes();
          }
        }, 11500);
        return;
      }

      ludoState.phase = 'ROLLING';
      ludoState.diceRolled = false;
      startLudoTurnTimer();
      renderDiceQueueTrays();
      updateLudoHUD(`ژمارە ٦ هات! (${ludoState.diceQueue.join(' + ')}) — دووبارە زار هەڵبدە 🎲`);
      renderLudoTokens();

      if (isLudoOnline && ludoRoomRef) {
        const aid = makeOnlineActionId();
        lastProcessedActionId = aid;
        ludoRoomRef.update({
          turn: ludoState.turn,
          phase: 'ROLLING',
          diceValue: val,
          diceQueue: ludoState.diceQueue,
          diceRolled: false,
          guaranteedNextSix: ludoState.guaranteedNextSix,
          lastAction: {
            id: aid,
            type: 'roll',
            by: ludoMySeat,
            color,
            val,
            queue: [...ludoState.diceQueue],
            diamondCost: diamondCost || 0,
            kind: kind || '',
            playerName: mySenderName
          }
        });
      }
      return;
    }

    // ٢. ئەگەر ١ تا ٥ هات
    ludoState.consecutiveSixes = 0;
    ludoState.phase = 'MOVING';
    ludoState.diceRolled = true;
    ludoState.selectedQueueIdx = 0;

    for (let i = 0; i < ludoState.diceQueue.length; i++) {
      if (getValidLudoTokenIndices(color, ludoState.diceQueue[i]).length > 0) {
        ludoState.selectedQueueIdx = i;
        break;
      }
    }

    renderDiceQueueTrays();
    renderLudoTokens();

    // گەر هیچ جووڵەیەکی ڕێگەپێدراو نییە -> لە یەک پاکێجدا نۆرەکە دەداتە ڕکابەر
    if (!hasAnyValidMoveForQueue(color)) {
      const burnedText = ludoState.diceQueue.join(' + ');
      updateLudoHUD(`ژمارە (${burnedText}) هات — هیچ جووڵەیەکی ڕێگەپێدراو نییە (زار سووتا)`);
      ludoState.isAnimating = true;

      setTimeout(() => {
        ludoState.isAnimating = false;
        const nextTurn = getNextTurnColor(color);
        ludoState.turn = nextTurn;
        ludoState.phase = 'ROLLING';
        ludoState.diceValue = null;
        ludoState.diceQueue = [];
        ludoState.selectedQueueIdx = 0;
        ludoState.consecutiveSixes = 0;
        ludoState.bonusRolls = 0;
  
        ludoState.diceRolled = false;

        startLudoTurnTimer();
        renderDiceQueueTrays();
        renderLudoTokens();
        updateLudoHUD(nextTurn === ludoState.myColor ? 'نۆرەی تۆیە — زارەکە هەڵبدە' : `نۆرەی ${getDisplayNameForColor(nextTurn)}ـە...`);

        if (isLudoOnline && ludoRoomRef) {
          const aid = makeOnlineActionId();
          lastProcessedActionId = aid;
          ludoRoomRef.update({
            turn: nextTurn,
            phase: 'ROLLING',
            diceValue: null,
            diceQueue: [],
            diceRolled: false,
            guaranteedNextSix: ludoState.guaranteedNextSix,
            lastAction: {
              id: aid,
              type: 'roll_no_move',
              by: ludoMySeat,
              color,
              val,
              diamondCost: diamondCost || 0,
            kind: kind || '',
              playerName: mySenderName
            }
          });
        }
      }, 750);
      return;
    }

    // جووڵە هەیە -> ناردنی دۆخی زار بۆ بەرامبەر
    if (isLudoOnline && ludoRoomRef) {
      const aid = makeOnlineActionId();
      lastProcessedActionId = aid;
      ludoRoomRef.update({
        turn: ludoState.turn,
        phase: 'MOVING',
        diceValue: val,
        diceQueue: ludoState.diceQueue,
        diceRolled: true,
        guaranteedNextSix: ludoState.guaranteedNextSix,
        lastAction: {
          id: aid,
          type: 'roll',
          by: ludoMySeat,
          color,
          val,
          queue: [...ludoState.diceQueue],
          diamondCost: diamondCost || 0,
            kind: kind || '',
          playerName: mySenderName
        }
      });
    }

    const qText = ludoState.diceQueue.join(' + ');
    updateLudoHUD(ludoState.diceQueue.length > 1 ? `زارەکانت (${qText}) ئامادەن` : '');
    if (color === ludoState.myColor) checkAutoMoveForHuman(color);
  }, 320);
}
function getCurrentRerollDiamondCost() {
  return 2 * Math.pow(2, ludoState.rerollCount || 0);
}

function show3DDiamondRerollAlert(playerName, cost, isMe, kind = '') {
  playLudoSfx('diamond');
  spawn3DDiamondCanvasBurst(isMe);

  const box = document.getElementById('diamond3DAlertOverlay');
  if (!box) return;

  const magic = kind === 'magic';
  const titleTxt = magic
    ? (isMe ? '✨ زاری جادوویی!' : `✨ ${playerName} زاری جادوویی بەکارهێنا!`)
    : (isMe ? '💎 دووبارە هەڵدانەوەی شاهانە!' : `💎 ${playerName} ئەڵماسی بەکارهێنا!`);
  const subTxt = magic
    ? (isMe ? `بڕی (${cost}) ئەڵماست دا — ژمارەکەت خۆت هەڵبژارد` : `بڕی (${cost}) ئەڵماسی دا و ژمارەی زارەکەی هەڵبژارد`)
    : (isMe ? `بڕی (${cost}) ئەڵماست دا — زارەکەت هەڵدەدرێتەوە` : `بڕی (${cost}) ئەڵماسی دا بۆ دووبارە هەڵدانەوەی زارەکەی!`);

  box.innerHTML = `
    <div class="diamond-3d-card">
      <div class="diamond-3d-gem">
        <svg width="50" height="50" viewBox="0 0 64 64" fill="none">
          <defs>
            <linearGradient id="dia3DG" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="35%" stop-color="#67e8f9"/>
              <stop offset="72%" stop-color="#0284c7"/>
              <stop offset="100%" stop-color="#1e3a8a"/>
            </linearGradient>
          </defs>
          <polygon points="16,10 48,10 60,26 32,58 4,26" fill="url(#dia3DG)" stroke="#e0f2fe" stroke-width="2.5" stroke-linejoin="round"/>
          <polygon points="16,10 32,26 4,26" fill="rgba(255,255,255,0.45)"/>
          <polygon points="48,10 60,26 32,26" fill="rgba(186,230,253,0.35)"/>
          <polygon points="22,26 42,26 32,58" fill="rgba(255,255,255,0.28)"/>
        </svg>
      </div>
      <div style="text-align:right; flex:1;">
        <div class="diamond-3d-title">${titleTxt}</div>
        <div class="diamond-3d-sub">${subTxt}</div>
      </div>
    </div>
  `;

  box.classList.remove('hidden');
  clearTimeout(box._hideTimer);
  box._hideTimer = setTimeout(() => {
    box.classList.add('hidden');
    box.innerHTML = '';
  }, 2550);
}
function useTwoDiamondsReroll() {
  if (ludoState.turn !== ludoState.myColor || ludoState.isAnimating || ludoState.winner === 'paused' || isProcessingOnlineQueue) return;

  const cost = getCurrentRerollDiamondCost();

  if (ludoState.phase === 'BURN_DECISION') {
    if (!deductPlayerDiamonds(cost)) {
      if (typeof openLudoInfoModal === 'function') {
        openLudoInfoModal('💎 ئەڵماست بەش ناکات', `بۆ هەڵدانەوەی زاری سێیەم لەم جارەدا پێویستت بە ${cost} ئەڵماس هەیە!`);
      }
      return;
    }

    clearTimeout(burnDecisionTimeout);
    document.getElementById('threeSixBurnBanner')?.classList.add('hidden');
    document.getElementById('ludoRerollBtn')?.classList.remove('burn-alert');

    ludoState.rerollCount = (ludoState.rerollCount || 0) + 1;
    updateRerollButtonUI();
    show3DDiamondRerollAlert('تۆ', cost, true);

    ludoState.diceQueue.pop();
    ludoState.consecutiveSixes = 2;
    ludoState.phase = 'ROLLING';
    ludoState.diceRolled = false;
    renderDiceQueueTrays();
    updateLudoHUD(`💎 ${cost} ئەڵماس درا! زاری سێیەم هەڵدەدرێتەوە...`);

    const safeVal = Math.floor(Math.random() * 5) + 1;
    performLocalDiceRoll(ludoState.myColor, safeVal, cost);
    return;
  }

  if (ludoState.phase === 'MOVING' && ludoState.diceQueue.length > 0) {
    if (!deductPlayerDiamonds(cost)) {
      if (typeof openLudoInfoModal === 'function') {
        openLudoInfoModal('💎 ئەڵماست بەش ناکات', `بۆ دووبارە هەڵدانەوەی زارەکەت لەم جارەدا پێویستت بە ${cost} ئەڵماس هەیە!`);
      }
      return;
    }

    ludoState.rerollCount = (ludoState.rerollCount || 0) + 1;
    updateRerollButtonUI();
    show3DDiamondRerollAlert('تۆ', cost, true);

    ludoState.diceQueue.pop();
    ludoState.phase = 'ROLLING';
    ludoState.diceRolled = false;
    renderDiceQueueTrays();
    updateLudoHUD(`💎 ${cost} ئەڵماس درا! زارەکە هەڵدەدرێتەوە...`);

    performLocalDiceRoll(ludoState.myColor, null, cost);
  }
}
function skipBurnedThreeSixes() {
  if (ludoState.phase !== 'BURN_DECISION') return;
  ludoState.phase = 'PASSING';
  clearTimeout(burnDecisionTimeout);
  document.getElementById('threeSixBurnBanner')?.classList.add('hidden');
  document.getElementById('ludoRerollBtn')?.classList.remove('burn-alert');
  ludoState.diceQueue = [];
  ludoState.consecutiveSixes = 0;
  renderDiceQueueTrays();
  updateLudoHUD('٣ شەشی لەسەریەک سووتا — نۆرە دەگۆڕێت');
  setTimeout(passLudoTurn, 400);
}

function checkAutoMoveForHuman(color) {
  if (ludoState.diceQueue.length === 1) {
    const val = ludoState.diceQueue[0];
    const valid = getValidLudoTokenIndices(color, val);
    const uniqueSteps = new Set(valid.map(i => ludoState.tokens[color][i]));
    if (valid.length === 1 || (valid.length > 1 && uniqueSteps.size === 1)) {
      setTimeout(() => {
        if (
          ludoState.turn === color &&
          ludoState.phase === 'MOVING' &&
          !ludoState.isAnimating &&
          !isProcessingOnlineQueue &&
          ludoState.diceQueue.length === 1 &&
          ludoState.diceQueue[0] === val
        ) {
          executeLudoTokenMove(color, valid[0], val);
        }
      }, 260);
    }
  }
}

// ژمارەی داشەکانی یاریزانی تر لەسەر خانەیەکی تەواو (بۆ زانینی کوشتن و مەترسی)
function countOpponentTokensOnGlobal(color, globalIdx) {
  let n = 0;
  Object.keys(ludoState.tokens).forEach(c => {
    if (c === color) return;
    ludoState.tokens[c].forEach(step => {
      if (step >= 0 && step <= 50 && getGlobalTrackIndex(c, step) === globalIdx) n++;
    });
  });
  return n;
}

// مەترسی: ئایا دوژمنێک لە ١ تا ٦ خانە پشتی ئەم خانەیەیە؟ (تەنها خانەی نەئەمن)
function isThreatenedAtGlobal(color, globalIdx) {
  if (LUDO_SAFE_INDICES.includes(globalIdx)) return false;
  let threatened = false;
  Object.keys(ludoState.tokens).forEach(c => {
    if (c === color || threatened) return;
    ludoState.tokens[c].forEach(step => {
      if (step < 0 || step > 50) return;
      const og = getGlobalTrackIndex(c, step);
      const dist = (globalIdx - og + 52) % 52;
      if (dist >= 1 && dist <= 6) threatened = true;
    });
  });
  return threatened;
}

// باشترین یاری بۆ ڕەنگێک: دەبێتە هەم بۆتی ئاسایی و هەم هەڵبژاردنی خۆکار
// دەگەڕێتەوە { dieIdx, dieVal, tokenIdx, score } یان null
function pickBestLudoMove(color) {
  let best = null;
  ludoState.diceQueue.forEach((diceVal, dieIdx) => {
    getValidLudoTokenIndices(color, diceVal).forEach(tIdx => {
      const curStep = ludoState.tokens[color][tIdx];
      const nextStep = curStep === -1 ? 0 : curStep + diceVal;
      let score = nextStep * 1.3;

      if (nextStep === 56) score += 220;
      if (curStep === -1 && diceVal === 6) score += 130;

      if (nextStep >= 0 && nextStep <= 50) {
        const myGlobal = getGlobalTrackIndex(color, nextStep);
        if (LUDO_SAFE_INDICES.includes(myGlobal)) score += 55;
        else {
          const enemies = countOpponentTokensOnGlobal(color, myGlobal);
          if (enemies > 0) score += 90 + 25 * enemies; // کوشتن
          if (isThreatenedAtGlobal(color, myGlobal)) score -= 45; // مەترسی
        }
        if (ludoState.style === 'arrow') {
          if (myGlobal === ludoState.dynamicTiles.diceSixIdx) score += 140;
          if (myGlobal === ludoState.dynamicTiles.rocketIdx) score += 115;
          if (ARROW_MODE_CORNER_ARROWS[myGlobal]) score += 120;
          if (nextStep === 48) score += 160;
        }
      }

      if (!best || score > best.score) {
        best = { dieIdx, dieVal: diceVal, tokenIdx: tIdx, score };
      }
    });
  });
  return best;
}

function autoPlayNextQueuedDie(color) {
  if (ludoState.winner === 'paused' || ludoState.isAnimating || isProcessingOnlineQueue) return;
  if (ludoState.diceQueue.length === 0) {
    passLudoTurn();
    return;
  }
  const pick = pickBestLudoMove(color);
  if (!pick) {
    passLudoTurn();
    return;
  }
  executeLudoTokenMove(color, pick.tokenIdx, pick.dieVal);
}

function executeLudoTokenMove(color, tokenIdx, forcedDieVal = null) {
  if (ludoState.isAnimating || isProcessingOnlineQueue || ludoState.phase !== 'MOVING' || ludoState.winner === 'paused') return;
  if (ludoState.turn !== color) return;
  // بۆتەکان لە یاری ڕاهێناندا هەمان یاسا بەکاردەهێنن (کوشتن، زاری زیادە، تیر، سووتان)
  if (color !== ludoState.myColor && !(ludoState.mode === 'bot' && !isLudoOnline)) return;

  clearDieChoiceBubble();

  let chosenQueueIdx = -1;
  if (forcedDieVal !== null) {
    chosenQueueIdx = ludoState.diceQueue.indexOf(forcedDieVal);
  } else {
    const activeVal = getActiveSelectedDieValue();
    if (activeVal && getValidLudoTokenIndices(color, activeVal).includes(tokenIdx)) {
      chosenQueueIdx = ludoState.selectedQueueIdx;
    } else {
      chosenQueueIdx = ludoState.diceQueue.findIndex(v => getValidLudoTokenIndices(color, v).includes(tokenIdx));
    }
  }

  if (chosenQueueIdx === -1) return;
  const diceVal = ludoState.diceQueue[chosenQueueIdx];
  if (!getValidLudoTokenIndices(color, diceVal).includes(tokenIdx)) return;

  ludoState.isAnimating = true;
  ludoState.diceQueue.splice(chosenQueueIdx, 1);
  ludoState.selectedQueueIdx = 0;
  renderDiceQueueTrays();

  const fromStep = ludoState.tokens[color][tokenIdx];
  const primaryToStep = fromStep === -1 ? 0 : fromStep + diceVal;
  const animSteps = [{ kind: 'hop', from: fromStep, to: primaryToStep }];

  animateTokenHopPath(color, tokenIdx, fromStep, primaryToStep, () => {
    ludoState.tokens[color][tokenIdx] = primaryToStep;

    checkSpecialTilesAfterLanding(color, tokenIdx, primaryToStep, animSteps, (finalStep) => {
      ludoState.tokens[color][tokenIdx] = finalStep;
      let capturedInfo = null;

      if (finalStep === 56) {
        playLudoSfx('home');
        ludoState.bonusRolls++;
        const pt = getStepPixelCoord(color, 56, tokenIdx);
        spawnGoldBurst(pt.x, pt.y);
      }

      // کوشتنی داشی ڕکابەر (تەنها گەر خانە ئەمن نەبێت و تەنها ١ داشی ڕکابەری لێ بێت)
      if (finalStep >= 0 && finalStep <= 50) {
        const myGlobal = getGlobalTrackIndex(color, finalStep);

        if (!LUDO_SAFE_INDICES.includes(myGlobal)) {
          for (const oppCol of ludoState.activeColors) {
            if (oppCol === color) continue;
            const oppIndicesHere = [];
            ludoState.tokens[oppCol].forEach((os, oIdx) => {
              if (os >= 0 && os <= 50 && getGlobalTrackIndex(oppCol, os) === myGlobal) {
                oppIndicesHere.push({ idx: oIdx, step: os });
              }
            });

            if (oppIndicesHere.length === 1) {
              const victim = oppIndicesHere[0];
              ludoState.tokens[oppCol][victim.idx] = -1;
              ludoState.hasCaptured[color] = true;
              ludoState.bonusRolls++;
              capturedInfo = { oppColor: oppCol, idx: victim.idx, fromStep: victim.step };
              playLudoSfx('capture');
              const pt = getStepPixelCoord(color, finalStep, tokenIdx);
              spawnGoldBurst(pt.x, pt.y);
              break;
            }
          }
        }
      }

      const finalizeStep = () => {
        ludoState.isAnimating = false;
        window.activeAnimatingTokenKey = null;

        const targetCrowns = ludoState.style === 'quick' ? 1 : 4;
        const homeCount = ludoState.tokens[color].filter(s => s === 56).length;

        // ١. پشکنینی بردنەوە
        if (homeCount >= targetCrowns) {
          ludoState.winner = color;
          clearInterval(ludoTurnInterval);
          renderDynamicSpecialTiles();
          renderLudoTokens();
          const iWon = color === ludoState.myColor;
          updateLudoHUD(iWon ? '🏆 پیرۆزە پاڵەوان! یارییەکەت بردەوە!' : `🏆 ${getDisplayNameForColor(color)} بردیەوە`);

          if (isLudoOnline) {
            pushOnlineLudoMoveState(color, tokenIdx, animSteps, capturedInfo);
          }
          showLudoWinModal(iWon);
          return;
        }

        // تیر وەک ٦: ڕاستەوخۆ زار هەڵدەدرێتەوە، زارە ماوەکان لە سەبەتەدا دەمێننەوە
        if (ludoState.arrowReroll) {
          ludoState.arrowReroll = false;
          ludoState.phase = 'ROLLING';
          ludoState.diceRolled = false;
          ludoState.diceValue = null;
          ludoState.selectedQueueIdx = 0;
          startLudoTurnTimer();
          renderDiceQueueTrays();
          renderLudoTokens();
          updateLudoHUD(ludoState.diceQueue.length
            ? `🏹 تیر! زار هەڵبدە (${ludoState.diceQueue.join(' + ')} ماوە)`
            : '🏹 تیر! ڕاستەوخۆ زار هەڵبدە');
          if (isLudoOnline) {
            pushOnlineLudoMoveState(color, tokenIdx, animSteps, capturedInfo);
          }
          return;
        }

        // ٢. گەر زاری تر لە سەبەتەدا ماوە و جووڵەی ڕێگەپێدراوی هەیە
        if (ludoState.diceQueue.length > 0 && hasAnyValidMoveForQueue(color)) {
          ludoState.phase = 'MOVING';
          for (let i = 0; i < ludoState.diceQueue.length; i++) {
            if (getValidLudoTokenIndices(color, ludoState.diceQueue[i]).length > 0) {
              ludoState.selectedQueueIdx = i;
              break;
            }
          }
          startLudoTurnTimer();
          renderDynamicSpecialTiles();
          renderDiceQueueTrays();
          renderLudoTokens();
          updateLudoHUD(`زاری ماوە (${ludoState.diceQueue.join(' + ')}) — داشەکەت بجووڵێنە`);

          if (isLudoOnline) {
            pushOnlineLudoMoveState(color, tokenIdx, animSteps, capturedInfo);
          }
          checkAutoMoveForHuman(color);
          return;
        }

        // ٣. گەر نۆرەی زیادەت هەیە (بەهۆی کوشتن، تاج، تیر، یان زاری شەش)
        if (ludoState.bonusRolls > 0) {
          ludoState.bonusRolls--;
          ludoState.diceQueue = [];
          ludoState.phase = 'ROLLING';
          ludoState.diceRolled = false;
          ludoState.diceValue = null;
          startLudoTurnTimer();
          renderDynamicSpecialTiles();
          renderDiceQueueTrays();
          renderLudoTokens();
          const sixHint = (ludoState.style === 'arrow' && ludoState.guaranteedNextSix[color]) ? ' (🎲 ٦ـی دڵنیا ئامادەیە!)' : '';
          updateLudoHUD(`🎁 نۆرەی زیادەت وەرگرت! دووبارە زار هەڵبدە 🎲${sixHint}`);

          if (isLudoOnline) {
            pushOnlineLudoMoveState(color, tokenIdx, animSteps, capturedInfo);
          }
          return;
        }

        // ٤. نۆرە تەواو بوو -> ڕاستەوخۆ لە هەمان پاکێجی moveـدا نۆرە دەدرێتە ڕکابەر (بێ قفڵبوون!)
        const nextTurn = getNextTurnColor(color);
        ludoState.turn = nextTurn;
        ludoState.phase = 'ROLLING';
        ludoState.diceValue = null;
        ludoState.diceQueue = [];
        ludoState.selectedQueueIdx = 0;
        ludoState.consecutiveSixes = 0;
        ludoState.bonusRolls = 0;
  
        ludoState.diceRolled = false;

        startLudoTurnTimer();
        renderDynamicSpecialTiles();
        renderDiceQueueTrays();
        renderLudoTokens();
        updateLudoHUD(nextTurn === ludoState.myColor ? 'نۆرەی تۆیە — زارەکە هەڵبدە' : `نۆرەی ${getDisplayNameForColor(nextTurn)}ـە...`);

        if (isLudoOnline) {
          pushOnlineLudoMoveState(color, tokenIdx, animSteps, capturedInfo);
        }
      };

      if (capturedInfo) {
        animateCapturedTokenFlight(capturedInfo.oppColor, capturedInfo.idx, capturedInfo.fromStep, finalizeStep);
      } else {
        finalizeStep();
      }
    });
  });
}

// پشکنینی زاری ٦، ساروخ (فڕینی 3D) و تیرە 3Dـیەکان — تەنها لە مۆدی تیر!
function checkSpecialTilesAfterLanding(color, tokenIdx, currentStep, animSteps, callback) {
  if (ludoState.style !== 'arrow' || currentStep < 0 || currentStep > 50) {
    callback(currentStep);
    return;
  }

  const gIdx = getGlobalTrackIndex(color, currentStep);

  // ١. زاری شەشی 3Dـی جووڵاو (🎲6): لە نۆرەی داهاتووتدا دوای جووڵەی بەرامبەر دڵنیا ٦ـت بۆ دێت
  if (gIdx === ludoState.dynamicTiles.diceSixIdx) {
    playLudoSfx('six');
    ludoState.guaranteedNextSix[color] = true;
    ludoState.dynamicTiles.diceSixIdx = pickRandomDynamicTileIndex([
      gIdx,
      ludoState.dynamicTiles.rocketIdx
    ]);
    const pt = getStepPixelCoord(color, currentStep, tokenIdx);
    spawnGoldBurst(pt.x, pt.y);
    renderDynamicSpecialTiles();
    updateLudoHUD('🎲 زاری شەشت گرت! لە نۆرەی داهاتووتدا دڵنیا ٦ـت بۆ دێت!');
  }

  // ٢. ساروخی 3Dـی جووڵاو (🚀): داشەکە دەچێتە ناو ساروخەکە و ١ تا ٨ خانە دەفڕێت و پاشان لە شوێنێکی تر دروست دەبێتەوە
  if (gIdx === ludoState.dynamicTiles.rocketIdx) {
    const randomBoost = Math.floor(Math.random() * 8) + 1;
    let nextStep = Math.min(50, currentStep + randomBoost);

    while (nextStep > currentStep && isCellProtectedByOpponentStack(color, getGlobalTrackIndex(color, nextStep))) {
      nextStep--;
    }

    if (nextStep > currentStep) {
      const movedSteps = nextStep - currentStep;
      const oldRocketGlobal = gIdx;

      ludoState.dynamicTiles.rocketIdx = null;
      renderDynamicSpecialTiles();

      animSteps.push({ kind: 'rocket', from: currentStep, to: nextStep });
      updateLudoHUD(`🚀 ساروخ هەڵفڕی! +${movedSteps} خانە داشەکەی بردە پێش!`);

      animateRocketFlight(color, tokenIdx, currentStep, nextStep, () => {
        ludoState.dynamicTiles.rocketIdx = pickRandomDynamicTileIndex([
          oldRocketGlobal,
          getGlobalTrackIndex(color, nextStep),
          ludoState.dynamicTiles.diceSixIdx
        ]);
        renderDynamicSpecialTiles();
        callback(nextStep);
      });
      return;
    } else {
      ludoState.dynamicTiles.rocketIdx = pickRandomDynamicTileIndex([
        gIdx,
        ludoState.dynamicTiles.diceSixIdx
      ]);
      renderDynamicSpecialTiles();
    }
  }

  // ٣. تیرە ڕەنگاوڕەنگەکان (تەنها بۆ ڕەنگی خۆیان -> ڕێک لە نوکی تیرەکە دەوەستن + نۆرەی زار)
  const coloredArrow = ARROW_MODE_COLORED_ARROWS.find(
    a => a.globalIdx === gIdx && a.owner === color && currentStep === a.fromStep
  );
  if (coloredArrow) {
    ludoState.arrowReroll = true;
    animSteps.push({ kind: 'arrow', from: currentStep, to: coloredArrow.tipStep });
    updateLudoHUD(`🏹 تیری ${getColorKurdishName(color)}! ڕاستەوخۆ زار هەڵبدە`);
    animateArrowSlide(color, tokenIdx, currentStep, coloredArrow.tipStep, () => {
      callback(coloredArrow.tipStep);
    });
    return;
  }

  // ٤. تیرە ڕەشەکانی گۆشەکان (گشتین بۆ هەموو ڕەنگەکان -> ڕێک لە نوکی تیرەکە دەوەستن + نۆرەی زار)
  if (ARROW_MODE_CORNER_ARROWS[gIdx]) {
    const tipJump = ARROW_MODE_CORNER_ARROWS[gIdx].steps;
    const nextStep = Math.min(50, currentStep + tipJump);
    const blocked = isCellProtectedByOpponentStack(color, getGlobalTrackIndex(color, nextStep));
    if (nextStep > currentStep && !blocked) {
      ludoState.arrowReroll = true;
      animSteps.push({ kind: 'arrow', from: currentStep, to: nextStep });
      updateLudoHUD('🏹 تیر! ڕاستەوخۆ زار هەڵبدە');
      animateArrowSlide(color, tokenIdx, currentStep, nextStep, () => {
        callback(nextStep);
      });
      return;
    }
  }

  callback(currentStep);
}

function passLudoTurn() {
  ludoState.arrowReroll = false;
  clearTimeout(burnDecisionTimeout);
  clearDieChoiceBubble();
  document.getElementById('threeSixBurnBanner')?.classList.add('hidden');
  document.getElementById('ludoRerollBtn')?.classList.remove('burn-alert');

  const nextTurn = getNextTurnColor(ludoState.turn);
  ludoState.turn = nextTurn;
  ludoState.phase = 'ROLLING';
  ludoState.diceValue = null;
  ludoState.diceQueue = [];
  ludoState.selectedQueueIdx = 0;
  ludoState.consecutiveSixes = 0;
  ludoState.bonusRolls = 0;
  ludoState.diceRolled = false;

  startLudoTurnTimer();
  renderDiceQueueTrays();
  renderLudoTokens();

  const nextHint = (ludoState.style === 'arrow' && ludoState.guaranteedNextSix[ludoState.turn]) ? ' (🎲 ٦ـی دڵنیا ئامادەیە!)' : '';
  updateLudoHUD(
    ludoState.turn === ludoState.myColor
      ? `نۆرەی تۆیە — زارەکە هەڵبدە 🎲${nextHint}`
      : `نۆرەی ${getDisplayNameForColor(ludoState.turn)}ـە...`
  );

  if (isLudoOnline && ludoRoomRef) {
    const aid = makeOnlineActionId();
    lastProcessedActionId = aid;
    ludoRoomRef.update({
      turn: ludoState.turn,
      phase: 'ROLLING',
      diceValue: null,
      diceQueue: [],
      diceRolled: false,
      tokens: ludoState.tokens,
      dynamicTiles: ludoState.dynamicTiles,
      guaranteedNextSix: ludoState.guaranteedNextSix,
      hasCaptured: ludoState.hasCaptured,
      winner: ludoState.winner || null,
      lastAction: { id: aid, type: 'pass', by: ludoMySeat }
    });
  }
}

function getColorKurdishName(col) {
  const names = { red: 'سوور', green: 'سەوز', yellow: 'زەرد', blue: 'شین' };
  return names[col] || col;
}

// ============================================================================
// ٧. کورسییەکانی یاریزان، زار، کاتژمێری بازنەیی، ئیمۆجی، زاری جادوویی و خەڵات
// ============================================================================
const LUDO_MAGIC_COST = 500;     // نرخی هەر جارێک زاری جادوویی
const LUDO_MAGIC_MAX = 3;        // زۆرترین جار لە هەر یارییەکدا، دواتر قوفڵ دەبێت
const LUDO_DIE_PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const ludoSeatOf = {};           // ڕەنگ ← توخمی کورسی
const ludoDieSpinTimers = {};
let ludoTimerTickAt = 0;
let ludoToastTimer = null;

function ludoEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function ludoSafeImg(url) {
  const u = String(url || '');
  return /^(https?:\/\/|images\.png\/|data:image\/)/.test(u) ? u : '';
}
// وێنەی ئامادەی یاریزان (بۆ بۆت یان کەسێک کە وێنەی نییە)
function ludoAvatarSVG(col, seed) {
  const skins = ['#e9b896', '#f3cfb3', '#d9a47e', '#c98e66'];
  const hairs = ['#2b1d14', '#5a3423', '#1a1a1a', '#3b2a1e'];
  const n = Math.abs(String(seed || col).split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 4;
  const p = LUDO_PAL[col] || LUDO_PAL.red, skin = skins[n], hair = hairs[(n + 1) % 4];
  const hairPath = [
    `<path d="M18 27c0-10 6-15 14-15s14 5 14 15c-3-5-8-7-14-7s-11 2-14 7z" fill="${hair}"/>`,
    `<path d="M15 50c-2-14 0-34 17-36 17 2 19 22 17 36-3-4-5-9-5-16-4-2-9-6-12-10-3 4-8 8-12 10 0 7-2 12-5 16z" fill="${hair}"/>`,
    `<path d="M19 26c0-9 5-14 13-14s13 5 13 14c-2-2-4-3-6-3l-2-4c-3 3-8 4-12 4-3 0-5 1-6 3z" fill="${hair}"/><path d="M24 40c2 4 5 6 8 6s6-2 8-6c-1 6-4 9-8 9s-7-3-8-9z" fill="${hair}"/>`,
    `<path d="M18 28c-1-11 5-17 14-17 10 0 15 6 14 17-1-3-3-6-6-7-5 2-11 2-16 0-3 1-5 4-6 7z" fill="${hair}"/>`
  ][n];
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${p.light}"/><path d="M0 64c2-13 15-20 32-20s30 7 32 20z" fill="${p.deep}"/><path d="M26 42h12v8a6 6 0 01-12 0z" fill="${skin}"/><ellipse cx="32" cy="30" rx="12" ry="14" fill="${skin}"/>${hairPath}<circle cx="27.5" cy="31" r="1.6" fill="#2a1b12"/><circle cx="36.5" cy="31" r="1.6" fill="#2a1b12"/><path d="M28.5 37.5q3.5 2.5 7 0" stroke="#9a4a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
}
function ludoMyProfile() {
  const p = (window.YariOnline && typeof YariOnline.getPlayer === 'function') ? YariOnline.getPlayer() : {};
  return {
    name: p.name || localStorage.getItem('yk_player_name') || 'تۆ',
    avatar: p.avatar || localStorage.getItem('yk_player_avatar') || ''
  };
}
function ludoPlayerOf(col) {
  if (col === ludoState.myColor) {
    const me = ludoMyProfile();
    return { name: me.name, avatar: me.avatar, me: true };
  }
  const p = ludoPlayersByColor[col] || {};
  return { name: p.name || getColorKurdishName(col), avatar: p.avatar || '', bot: !!p.bot };
}

// ---------- دروستکردنی کورسییەکان (هەمیشە تۆ لە خوارەوەی چەپیت) ----------
function renderLudoSeats() {
  ['tl', 'tr', 'bl', 'br'].forEach((corner) => {
    const el = document.getElementById(`ludoSeat_${corner}`);
    if (el) { el.innerHTML = ''; el.className = `lx-seat ${corner[1] === 'r' ? 'r' : ''} gone`; delete el.dataset.color; }
  });
  Object.keys(ludoSeatOf).forEach((k) => delete ludoSeatOf[k]);
  ludoState.activeColors.forEach((col) => {
    const corner = ludoCornerOf(col);
    const el = document.getElementById(`ludoSeat_${corner}`);
    if (!el) return;
    const pl = ludoPlayerOf(col);
    const mine = col === ludoState.myColor;
    const img = ludoSafeImg(pl.avatar);
    el.dataset.color = col;
    el.className = `lx-seat ${corner[1] === 'r' ? 'r' : ''} ${mine ? 'mine' : ''}`;
    el.style.setProperty('--c', LUDO_PAL[col].main);
    el.innerHTML = `
      <div class="lx-ava">
        <div class="lx-face">${img ? `<img src="${ludoEsc(img)}" alt="" loading="lazy">` : ludoAvatarSVG(col, pl.name)}</div>
        <svg class="lx-ring" viewBox="0 0 64 64" aria-hidden="true"><rect class="tr" x="2.5" y="2.5" width="59" height="59" rx="16" pathLength="100"/><rect class="tm" x="2.5" y="2.5" width="59" height="59" rx="16" pathLength="100"/></svg>
        <span class="lx-crowns">0/4 ♛</span>
        <span class="lx-away" hidden>ڕۆیشت</span>
      </div>
      <button type="button" class="lx-die" ${mine ? 'id="ludoDiceBox" onclick="rollLudoDice()" aria-label="هەڵدانی زار"' : 'tabindex="-1" aria-hidden="true"'}>${'<i></i>'.repeat(9)}</button>
      ${mine ? `<button type="button" class="lx-rr" id="ludoRerollBtn" onclick="useTwoDiamondsReroll()" hidden aria-label="هەڵدانەوە بە ئەڵماس"><svg viewBox="0 0 24 24" fill="none" stroke="#e0f2fe" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/></svg><span id="ludoRerollCost">2</span><svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#38bdf8"/></svg></button>` : ''}
      <div class="lx-nm"></div>
      <div class="lx-q" ${mine ? 'id="ludoMyQueueTray"' : ''}></div>
      <div class="lx-bubble"></div>`;
    el.querySelector('.lx-nm').textContent = mine ? 'تۆ' : pl.name;
    const im = el.querySelector('.lx-face img');
    if (im) im.onerror = () => { im.parentNode.innerHTML = ludoAvatarSVG(col, pl.name); };
    ludoSetDieFace(el.querySelector('.lx-die'), 6);
    ludoSeatOf[col] = el;
  });
  ludoUpdateWalletPills();
  ludoUpdateMagicBadge();
  updateLudoHUD();
}
function ludoSetDieFace(die, v) {
  if (!die) return;
  const val = LUDO_DIE_PIPS[v] ? v : 6;
  die.classList.toggle('one', val === 1);
  [...die.children].forEach((p, k) => p.classList.toggle('v', LUDO_DIE_PIPS[val].includes(k)));
}
function ludoDieSpin(col) {
  const el = ludoSeatOf[col];
  const die = el && el.querySelector('.lx-die');
  if (!die) return;
  die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll');
  clearInterval(ludoDieSpinTimers[col]);
  ludoDieSpinTimers[col] = setInterval(() => ludoSetDieFace(die, 1 + Math.floor(Math.random() * 6)), 70);
  if (window.Yari4D && typeof Yari4D.haptic === 'function') { try { Yari4D.haptic('dice'); } catch (e) {} }
}
function ludoDieSet(col, val, magic) {
  clearInterval(ludoDieSpinTimers[col]);
  const el = ludoSeatOf[col];
  const die = el && el.querySelector('.lx-die');
  if (!die) return;
  ludoSetDieFace(die, val);
  die.classList.toggle('magic', !!magic);
}

// ---------- پەیامی ناوەڕاستی تەختە ----------
function ludoToast(msg) {
  const t = document.getElementById('ludoToast');
  if (!t || !msg) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(ludoToastTimer);
  ludoToastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

function updateLudoHUD(statusMsg) {
  const isMyTurn = ludoState.turn === ludoState.myColor;
  const targetCrowns = ludoState.style === 'quick' ? 1 : 4;
  ludoState.activeColors.forEach((col) => {
    const el = ludoSeatOf[col];
    if (!el) return;
    const on = !ludoState.winner && ludoState.turn === col;
    el.classList.toggle('on', on);
    el.classList.toggle('idle', !on);
    el.classList.toggle('ready', on && col === ludoState.myColor && ludoState.phase === 'ROLLING' && !ludoState.isAnimating && !isProcessingOnlineQueue);
    const home = (ludoState.tokens[col] || []).filter((s) => s === 56).length;
    const cr = el.querySelector('.lx-crowns');
    if (cr) cr.textContent = `${home}/${targetCrowns} ♛`;
    const away = el.querySelector('.lx-away');
    if (away) away.hidden = !(typeof ludoGone !== 'undefined' && ludoGone[col]);
  });
  renderDiceQueueTrays();
  updateRerollButtonUI();
    if (statusMsg) {
    const short = ludoShortToast(statusMsg, isMyTurn);
    if (short) ludoToast(short);
  }
}
// تەنها ڕاگەیاندنی کورت و گرنگ بۆ خۆت؛ زاری ٦، زارە ماوەکان و نۆرەی کەسانی تر لە کورسی و زارەکان دیارن
function ludoShortToast(msg, isMyTurn) {
  if (!isMyTurn || ludoState.winner) return null;
  if (/^نۆرەی تۆیە/.test(msg)) return 'نۆرەی تۆیە';
  if (/^🏹/.test(msg)) return '🏹 تیر! دووبارە هەڵبدە';
  if (/^🎁/.test(msg)) return '🎁 نۆرەی زیادە';
  if (/^🚀/.test(msg)) { const m = msg.match(/\+(\d+)/); return m ? `🚀 ساروخ +${m[1]}` : '🚀 ساروخ'; }
  if (/^🎲 زاری شەشت گرت/.test(msg)) return '🎲 ٦ی دڵنیات گرت';
  if (/٣ شەشی لەسەریەک سووتا/.test(msg)) return '٣ شەش سووتا';
  if (/زار سووتا/.test(msg)) return 'جووڵەت نییە';
  return null;
}
function updateTimerPills() {
  ludoTimerTickAt = performance.now();
}
// کاتژمێری بازنەیی بە دەوری وێنەی ئەو کەسەی نۆرەی ئەوە
function ludoHudTick(now) {
  const col = ludoState.turn;
  const total = ludoState.phase === 'BURN_DECISION' ? 12 : 15;
  ludoState.activeColors.forEach((c) => {
    const el = ludoSeatOf[c];
    const tm = el && el.querySelector('.tm');
    if (!tm) return;
    if (c !== col || ludoState.winner) { tm.style.strokeDashoffset = '100'; return; }
    const paused = ludoState.isAnimating || isProcessingOnlineQueue;
    const frac = paused ? 0 : Math.min(1, (now - ludoTimerTickAt) / 1000);
    const left = Math.max(0, Math.min(total, ludoState.turnTimerSec - frac));
    tm.style.strokeDashoffset = (100 * (1 - left / total)).toFixed(2);
    tm.style.stroke = left > total * 0.53 ? '#4ade80' : left > total * 0.27 ? '#f6c343' : '#f43f5e';
  });
}
function renderDiceQueueTrays() {
  ludoState.activeColors.forEach((col) => {
    const el = ludoSeatOf[col];
    const q = el && el.querySelector('.lx-q');
    if (!q) return;
    const on = ludoState.turn === col && !ludoState.winner;
    if (!on || !ludoState.diceQueue.length) { q.innerHTML = ''; return; }
    const mine = col === ludoState.myColor;
    q.innerHTML = ludoState.diceQueue.map((val, idx) => {
      const sel = mine && ludoState.phase === 'MOVING' && idx === ludoState.selectedQueueIdx;
      return mine
        ? `<button type="button" class="lx-chip ${val === 6 ? 'six' : ''} ${sel ? 'sel' : ''}" onclick="selectQueuedDieChip(${idx})">${val}</button>`
        : `<span class="lx-chip ${val === 6 ? 'six' : ''}">${val}</span>`;
    }).join('');
  });
}
function selectQueuedDieChip(qIdx) {
  if (ludoState.turn !== ludoState.myColor || ludoState.phase !== 'MOVING' || ludoState.isAnimating || isProcessingOnlineQueue) return;
  if (qIdx >= 0 && qIdx < ludoState.diceQueue.length) {
    ludoState.selectedQueueIdx = qIdx;
    renderDiceQueueTrays();
    updateLudoHUD(`زاری (${ludoState.diceQueue[qIdx]}) دیاریکرا — داشێک هەڵبژێرە`);
  }
}
function updateRerollButtonUI() {
  const cost = getCurrentRerollDiamondCost();
  const c = document.getElementById('ludoRerollCost');
  if (c) c.textContent = String(cost);
  const pay = document.getElementById('ludoBurnPay');
  if (pay) pay.textContent = `هەڵدانەوە ${cost} 💎`;
  const btn = document.getElementById('ludoRerollBtn');
  if (btn) {
    const mine = ludoState.turn === ludoState.myColor && !ludoState.winner && !ludoState.isAnimating && !isProcessingOnlineQueue;
    btn.hidden = !(mine && ludoState.phase === 'MOVING' && ludoState.diceQueue.length > 0);
  }
}

// ---------- ئەڵماس و خەڵات ----------
function ludoDiamondBalance() {
  if (window.YariWallet) {
    try { return Number(YariWallet.getBalance().diamonds) || 0; } catch (e) {}
  }
  return Number(localStorage.getItem('yk_wallet_diamonds') || 0) || 0;
}
// ژمارەی گەورە بە کورتی: 99,999 ← 120K ← 3.4M ← 10B ← 2T ← 20Q
function ludoShortNum(n) {
  n = Math.floor(Number(n) || 0);
  if (Math.abs(n) < 100000) return n.toLocaleString('en-US');
  const units = [[1e15, 'Q'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  for (const [v, u] of units) {
    if (Math.abs(n) >= v) {
      const x = n / v;
      const txt = x >= 100 ? Math.floor(x).toLocaleString('en-US') : (Math.floor(x * 10) / 10).toString();
      return txt + u;
    }
  }
  return String(n);
}
function ludoUpdateWalletPills() {
  const tag = document.getElementById('ludoPotTag');
  if (tag) tag.textContent = ludoState.mode === 'bot' ? '' : 'خەڵات';
  const pot = document.getElementById('ludoPotLbl');
  if (pot) {
    pot.textContent = ludoState.mode === 'bot'
      ? 'ڕاهێنان'
      : ludoShortNum((Number(ludoState.betAmount) || 0) * ludoState.activeColors.length);
  }
  const dia = document.getElementById('ludoDiaLbl');
  if (dia) dia.textContent = ludoShortNum(ludoDiamondBalance());
}
// پێشتر ئەڵماس و زێڕ دوو جار کەم دەکرانەوە (جارێک لە localStorage و جارێکیش لە ناو YariWallet)
function deductPlayerDiamonds(amount) {
  const cost = Number(amount) || 0;
  let ok = false;
  if (window.YariWallet && typeof YariWallet.spendDiamonds === 'function') {
    ok = YariWallet.spendDiamonds(cost);
  } else {
    const cur = Number(localStorage.getItem('yk_wallet_diamonds') || 0);
    if (cur >= cost) { localStorage.setItem('yk_wallet_diamonds', String(cur - cost)); ok = true; }
  }
  ludoUpdateWalletPills();
  if (ok) ludoFloatDiamonds(cost);
  return ok;
}
function deductMatchBetGold(betAmount) {
  const amount = Number(betAmount) || 0;
  if (amount <= 0) return;
  if (window.YariWallet && typeof YariWallet.spendGold === 'function') {
    YariWallet.spendGold(amount);
  } else {
    const cur = Number(localStorage.getItem('yk_wallet_gold') || 0);
    localStorage.setItem('yk_wallet_gold', String(Math.max(0, cur - amount)));
  }
}
function awardMatchGoldPrize(iWon) {
  // یاری دژی بۆت ڕاهێنانە: پێشتر بە هەڵە ٥٠٠ زێڕی بە براوە دەدا
  if (!iWon || ludoState.mode === 'bot' || !isLudoOnline) return 0;
  const bet = Number(ludoState.betAmount) || 0;
  const prize = bet * ludoState.activeColors.length;
  if (prize <= 0) return 0;
  if (window.YariWallet && typeof YariWallet.addGold === 'function') {
    YariWallet.addGold(prize);
  } else {
    const cur = Number(localStorage.getItem('yk_wallet_gold') || 0);
    localStorage.setItem('yk_wallet_gold', String(cur + prize));
  }
  return prize;
}
function ludoFloatDiamonds(n) {
  const src = document.getElementById('ludoDiaLbl');
  if (!src || !n) return;
  const r = src.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'lx-float';
  f.textContent = `−${Number(n).toLocaleString('en-US')} 💎`;
  f.style.left = `${r.left}px`;
  f.style.top = `${r.bottom + 4}px`;
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1200);
}

// ---------- زاری جادوویی: ٥٠٠ ئەڵماس، تەنها ٣ جار لە هەر یارییەکدا ----------
function ludoMagicLeft() {
  return LUDO_MAGIC_MAX - (Number(ludoState.magicUsed) || 0);
}
function ludoUpdateMagicBadge() {
  const left = ludoMagicLeft();
  const enabled = ludoState.magicDiceEnabled !== false;
  const btn = document.getElementById('ludoMagicBtn');
  const badge = document.getElementById('ludoMagicLeft');
  if (btn) btn.classList.toggle('locked', !enabled || left <= 0);
  if (badge) {
    badge.innerHTML = enabled && left > 0
      ? String(left)
      : '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2" fill="#fff" stroke="none"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';
  }
  const cap = document.getElementById('ludoMagicCap');
  if (cap) cap.innerHTML = `ژمارەی زارەکەت هەڵبژێرە: هەر جارێک <b>${LUDO_MAGIC_COST} 💎</b>، ${Math.max(0, left)} جاری ماوە`;
}
function toggleMagicDicePickerPopup() {
  const picker = document.getElementById('magicDicePicker');
  document.getElementById('iceReactionsPopup')?.classList.add('hidden');
  if (ludoState.magicDiceEnabled === false) {
    picker?.classList.add('hidden');
    ludoToast('زاری جادوویی لەم یارییەدا چالاک نەکراوە');
    return;
  }
  if (ludoMagicLeft() <= 0) {
    picker?.classList.add('hidden');
    ludoToast('زاری جادوویی قوفڵە: ٣ جار بەکارت هێنا');
    return;
  }
  if (ludoState.turn !== ludoState.myColor || ludoState.phase !== 'ROLLING' || ludoState.isAnimating || isProcessingOnlineQueue) {
    picker?.classList.add('hidden');
    ludoToast('زاری جادوویی تەنها کاتی هەڵدانی زارەکەی خۆت');
    return;
  }
  ludoUpdateMagicBadge();
  picker?.classList.toggle('hidden');
}
function useMagicDiceNumber(chosenNum) {
  document.getElementById('magicDicePicker')?.classList.add('hidden');
  if (ludoState.isAnimating || ludoState.winner || isProcessingOnlineQueue) return;
  if (ludoState.turn !== ludoState.myColor || ludoState.phase !== 'ROLLING') return;
  if (ludoState.magicDiceEnabled === false || ludoMagicLeft() <= 0) { ludoUpdateMagicBadge(); return; }
  if (!deductPlayerDiamonds(LUDO_MAGIC_COST)) {
    if (typeof openLudoInfoModal === 'function') {
      openLudoInfoModal('💎 ئەڵماست بەش ناکات', `بۆ زاری جادوویی پێویستت بە ${LUDO_MAGIC_COST} ئەڵماس هەیە.`);
    }
    return;
  }
  ludoState.magicUsed = (Number(ludoState.magicUsed) || 0) + 1;
  ludoUpdateMagicBadge();
  if (ludoMagicLeft() <= 0) setTimeout(() => ludoToast('زاری جادوویی قوفڵ کرا'), 1900);
  const val = Math.max(1, Math.min(6, Number(chosenNum) || 6));
  performLocalDiceRoll(ludoState.myColor, val, LUDO_MAGIC_COST, 'magic');
}

// ---------- ئیمۆجی و پەیام ----------
function ludoSeatBubble(col, text) {
  const el = ludoSeatOf[col];
  const b = el && el.querySelector('.lx-bubble');
  if (!b) return;
  b.textContent = String(text || '').slice(0, 40);
  b.classList.add('show');
  clearTimeout(b._t);
  b._t = setTimeout(() => b.classList.remove('show'), 2400);
}
function showSpeechBubble(targetId, text) {
  if (targetId === 'ludoMyBubble') ludoSeatBubble(ludoState.myColor, text);
  else ludoSeatBubble(ludoState.activeColors.find((c) => c !== ludoState.myColor) || ludoState.turn, text);
}
function sendLudoQuickReaction(txt) {
  ludoSeatBubble(ludoState.myColor, txt);
  playLudoSfx('hop');
  if (isLudoOnline && ludoRoomRef) {
    const aid = makeOnlineActionId();
    lastProcessedActionId = aid;
    ludoRoomRef.update({ lastAction: { id: aid, type: 'reaction', by: ludoMySeat, text: String(txt).slice(0, 40) } });
  } else if (ludoState.mode === 'bot' && Math.random() < 0.6) {
    const bots = ludoState.activeColors.filter((c) => c !== ludoState.myColor);
    setTimeout(() => ludoSeatBubble(bots[Math.floor(Math.random() * bots.length)], ['😂', '👍', '🔥', '😎'][Math.floor(Math.random() * 4)]), 1300);
  }
}

// ---------- کۆتایی یاری ----------
function showLudoWinModal(iWon) {
  const modal = document.getElementById('ludoWinModal');
  const icon = document.getElementById('ludoWinIcon');
  const title = document.getElementById('ludoWinTitle');
  const desc = document.getElementById('ludoWinDesc');
  if (!modal || !modal.classList.contains('hidden')) return;
  playLudoSfx('home');
  const prize = awardMatchGoldPrize(iWon);
  ludoUpdateWalletPills();
  if (icon) icon.textContent = iWon ? '🏆' : '⚔️';
  if (title) title.textContent = iWon ? 'پیرۆزە پاڵەوان!' : 'کۆتایی یاری';
  if (desc) {
    const winner = ludoState.winner && ludoState.winner !== ludoState.myColor ? getDisplayNameForColor(ludoState.winner) : 'ڕکابەر';
    desc.textContent = iWon
      ? (prize > 0 ? `یارییەکەت بردەوە و +${prize.toLocaleString('en-US')} زێڕت وەرگرت!` : 'هەر چوار داشەکەت گەیشتنە ماڵەوە!')
      : `${winner} یارییەکەی بردەوە. لە دەستی داهاتوودا هەوڵ بدەرەوە!`;
  }
  modal.classList.remove('hidden');
}
function closeLudoWinModal() {
  document.getElementById('ludoWinModal')?.classList.add('hidden');
  if (isLudoOnline && window.YariOnline) YariOnline.leaveRoom();
  if (typeof backToLudoLobby === 'function') backToLudoLobby();
}

function loadSavedMatchConfig() {
  try {
    const raw = localStorage.getItem('yk_ludo_config');
    if (raw) {
      const cfg = JSON.parse(raw);
      ludoState.style = cfg.style || 'arrow';
      ludoState.playerCount = Number(cfg.players) === 4 ? 4 : 2;
      ludoState.magicDiceEnabled = cfg.magicDice !== false;
      ludoState.betAmount = Number(cfg.bet) || 500;
    } else if (window.ludoMatchConfig) {
      ludoState.style = window.ludoMatchConfig.style || 'arrow';
      ludoState.playerCount = Number(window.ludoMatchConfig.players) === 4 ? 4 : 2;
      ludoState.magicDiceEnabled = window.ludoMatchConfig.magicDice !== false;
    }
  } catch (e) {}

  ludoState.activeColors = ludoState.playerCount === 4
    ? ['red', 'green', 'yellow', 'blue']
    : ['red', 'yellow'];
}

function createInitialTokensMap() {
  const startTokens = () => (ludoState.style === 'quick' ? [0, -1, -1, -1] : [-1, -1, -1, -1]);
  return {
    red:    startTokens(),
    green:  startTokens(),
    yellow: startTokens(),
    blue:   startTokens()
  };
}

// ============================================================================
// ٨. ئۆنڵاین: گەڕانی خێرا، ژووری تایبەت بە کۆد و ئامادەبوونی یاریزانان
// ============================================================================
let ludoGone = {};       // ڕەنگی ئەو یاریزانانەی ڕۆیشتوون یان پەیوەندییان پچڕاوە
let ludoPres = null;
let ludoRoomBase = '';
let ludoPriv = null;

function ludoDb() {
  return window.ykDB || (window.firebase && firebase.apps && firebase.apps.length ? firebase.database() : null);
}
function ludoColorOfSeat(seat) {
  if (ludoState.activeColors.length === 4) return ['red', 'green', 'yellow', 'blue'][Number(seat) % 4];
  return Number(seat) === 0 ? 'red' : 'yellow';
}
function ludoBetLevels() {
  return (typeof LUDO_BET_LEVELS !== 'undefined' && Array.isArray(LUDO_BET_LEVELS)) ? LUDO_BET_LEVELS : [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
}
function ludoValidCfg(c, fallback) {
  const f = fallback || {};
  const style = c && c.style === 'classic' ? 'classic' : (c && c.style === 'arrow' ? 'arrow' : (f.style || 'arrow'));
  const n = c && Number(c.n) === 4 ? 4 : (c && Number(c.n) === 2 ? 2 : (f.n || 2));
  const bet = c && ludoBetLevels().includes(Number(c.bet)) ? Number(c.bet) : (f.bet || 500);
  return { style, n, bet };
}
function ludoQuickKey(style, n) {
  return `ludo_${style === 'classic' ? 'classic' : 'arrow'}_${n === 4 ? 4 : 2}p`;
}

// گەڕانی خێرا: هەموو ئەوانەی هەمان شێواز و ژمارەی یاریزانیان هەیە پێکەوە دەگەڕێن؛
// ئەگەر گرەوی ژوورێک لە هی تۆ کەمتر بێت دەچیتە ناوی و بە گرەوی ئەو ژوورە یاری دەکەیت
function openLudoOnlineLobby(autoQuickMatch = false) {
  if (!window.YariOnline) {
    if (typeof openLudoInfoModal === 'function') openLudoInfoModal('🌍 یاری ئۆنڵاین', 'سێرڤەری ئۆنڵاین ئامادە نییە؛ تکایە پەڕەکە نوێ بکەرەوە.');
    return;
  }
  if (!autoQuickMatch) { openLudoPrivateSheet(); return; }
  loadSavedMatchConfig();
  const n = ludoState.playerCount === 4 ? 4 : 2;
  const style = ludoState.style === 'classic' ? 'classic' : 'arrow';
  const myBet = ludoBetLevels().includes(Number(ludoState.betAmount)) ? Number(ludoState.betAmount) : 500;
  const key = ludoQuickKey(style, n);
  let started = false;
  YariOnline.openLobby({
    gameType: key,
    gameTitle: 'لودۆی شاهانە',
    maxPlayers: n,
    initialState: { started: false, cfg: { style, n, bet: myBet } },
    accept: (room) => {
      const c = room && room.state && room.state.cfg;
      return !!c && Number(c.n) === n && c.style === style && Number(c.bet) > 0 && Number(c.bet) <= myBet;
    },
    botAfter: 25,
    botLabel: 'یاری لەگەڵ بۆت',
    onBot: () => { if (!started && typeof startLudoOfflineBotSession === 'function') startLudoOfflineBotSession(); },
    onGameStart: (info) => {
      started = true;
      const cfg = ludoValidCfg(info && info.state && info.state.cfg, { style, n, bet: myBet });
      startLudoOnlineSession(info.roomCode, info.isHost, info.mySeat, info.players, key, cfg);
      if (cfg.bet !== myBet) setTimeout(() => ludoToast(`مێزی یاری: گرەو ${cfg.bet.toLocaleString('en-US')}`), 1400);
    },
    onCancel: () => {
      if (!started) document.getElementById('ludoVisualModeScreen')?.classList.remove('hidden-screen');
    },
    onOpponentLeft: () => {}
  });
}

// ---------- ژووری تایبەت بە کۆدی ٦ ژمارەیی ----------
function ludoPrivUI(mode, code, status) {
  const home = document.getElementById('ludoPrivHome');
  const wait = document.getElementById('ludoPrivWait');
  if (home) home.classList.toggle('hidden', mode !== 'home');
  if (wait) wait.classList.toggle('hidden', mode !== 'wait');
  if (code !== undefined) { const c = document.getElementById('ludoPrivCode'); if (c) c.textContent = code; }
  if (status !== undefined) { const s = document.getElementById('ludoPrivStatus'); if (s) s.textContent = status; }
}
function openLudoPrivateSheet() {
  const cfg = window.ludoMatchConfig || {};
  const info = document.getElementById('ludoPrivInfo');
  if (info) {
    const bet = cfg.betAmount || 500;
    info.textContent = `${cfg.style === 'classic' ? 'کلاسیک' : 'تیر'} • ${cfg.players === 4 ? '٤' : '٢'} یاریزان • گرەو ${Number(bet).toLocaleString('en-US')}`;
  }
  const inp = document.getElementById('ludoPrivInput');
  if (inp) inp.value = '';
  const names = document.getElementById('ludoPrivNames');
  if (names) names.textContent = '';
  ludoPrivUI('home');
  document.getElementById('ludoPrivSheet')?.classList.remove('hidden');
}
function ludoHasGold(amount) {
  let gold = 0;
  try { gold = window.YariWallet ? Number(YariWallet.getBalance().gold) : Number(localStorage.getItem('yk_wallet_gold') || 0); } catch (e) {}
  if (gold >= amount) return true;
  if (typeof openLudoInfoModal === 'function') openLudoInfoModal('زێڕت بەش ناکات', `بۆ ئەم مێزە پێویستت بە ${Number(amount).toLocaleString('en-US')} زێڕ هەیە.`);
  return false;
}
async function ludoCreatePrivate() {
  if (!window.YariOnline || !ludoDb() || ludoPriv) return;
  const mc = window.ludoMatchConfig || {};
  const cfg = ludoValidCfg({ style: mc.style, n: mc.players, bet: mc.betAmount });
  if (!ludoHasGold(cfg.bet)) return;
  ludoPriv = { cfg };
  ludoPrivUI('wait', '······', 'دروستکردنی ژوور...');
  try {
    const res = await YariOnline.createRoom('ludo_private', cfg.n, { started: false, cfg });
    if (!ludoPriv) return;
    ludoPriv.code = res.code;
    ludoPrivUI('wait', res.code, cfg.n === 4 ? 'کۆدەکە بنێرە بۆ ٣ هاوڕێکەت' : 'کۆدەکە بنێرە بۆ هاوڕێکەت');
    ludoWatchPrivate(res.code, true);
  } catch (e) {
    ludoPriv = null;
    ludoPrivUI('home');
    ludoToast('دروستکردنی ژوور سەرکەوتوو نەبوو');
  }
}
async function ludoJoinPrivate() {
  if (!window.YariOnline || !ludoDb() || ludoPriv) return;
  const code = String(document.getElementById('ludoPrivInput')?.value || '').replace(/\D/g, '');
  if (code.length !== 6) { ludoToast('کۆدەکە ٦ ژمارەیە'); return; }
  try {
    const snap = await ludoDb().ref(`rooms/ludo_private/${code}`).once('value');
    const room = snap.val();
    if (!room || room.status !== 'waiting') { ludoToast('ئەم ژوورە نەدۆزرایەوە یان دەستی پێکردووە'); return; }
    const cfg = ludoValidCfg(room.state && room.state.cfg);
    if (!ludoHasGold(cfg.bet)) return;
    ludoPriv = { code, cfg };
    await YariOnline.joinRoom('ludo_private', code);
    ludoPrivUI('wait', code, 'چاوەڕێی هاوڕێکانت...');
    ludoWatchPrivate(code, false);
  } catch (e) {
    ludoPriv = null;
    ludoToast((e && e.message) || 'چوونە ژوورەوە سەرکەوتوو نەبوو');
  }
}
function ludoWatchPrivate(code, isHost) {
  const ref = ludoDb().ref(`rooms/ludo_private/${code}`);
  const p = ludoPriv;
  p.ref = ref;
  p.cb = ref.on('value', (snap) => {
    if (ludoPriv !== p || p.started) return;
    const room = snap.val();
    if (!room) { ludoPrivUI('wait', code, 'ژوورەکە داخرا'); return; }
    const cfg = ludoValidCfg(room.state && room.state.cfg, p.cfg);
    const list = Object.values(room.players || {}).filter((x) => x && typeof x.seat === 'number').sort((a, b) => a.seat - b.seat);
    if (isHost && room.status === 'waiting' && list.length >= cfg.n) YariOnline.startMatch();
    const names = document.getElementById('ludoPrivNames');
    if (names) {
      names.textContent = '';
      list.forEach((x) => { const s = document.createElement('span'); s.textContent = x.name || 'یاریزان'; names.appendChild(s); });
    }
    if (room.status === 'playing') {
      p.started = true;
      ref.off('value', p.cb);
      document.getElementById('ludoPrivSheet')?.classList.add('hidden');
      const me = YariOnline.getPlayer();
      const mine = list.find((x) => x.uid === me.uid) || { seat: isHost ? 0 : 1 };
      ludoPriv = null;
      startLudoOnlineSession(code, isHost, mine.seat, list, 'ludo_private', cfg);
    } else {
      ludoPrivUI('wait', code, `${list.length} لە ${cfg.n} یاریزان ئامادەن`);
    }
  });
}
function ludoCancelPrivate() {
  if (ludoPriv && !ludoPriv.started) {
    if (ludoPriv.ref && ludoPriv.cb) ludoPriv.ref.off('value', ludoPriv.cb);
    if (window.YariOnline) YariOnline.leaveRoom();
  }
  ludoPriv = null;
  document.getElementById('ludoPrivSheet')?.classList.add('hidden');
}
function ludoCopyCode() {
  const code = document.getElementById('ludoPrivCode')?.textContent || '';
  if (navigator.clipboard && /^\d{6}$/.test(code)) navigator.clipboard.writeText(code).then(() => ludoToast('کۆدەکە کۆپی کرا')).catch(() => {});
}

function assignSeatsAndColors(playerCount, mySeat, playersList) {
  const four = playerCount === 4;
  ludoState.activeColors = four ? ['red', 'green', 'yellow', 'blue'] : ['red', 'yellow'];
  ludoState.myColor = ludoColorOfSeat(mySeat);
  ludoPlayersByColor = {};
  (playersList || []).forEach((p) => {
    if (!p || typeof p.seat !== 'number') return;
    ludoPlayersByColor[ludoColorOfSeat(p.seat)] = { name: p.name || 'یاریزان', avatar: p.avatar || '', seat: p.seat };
  });
}

function startLudoOnlineSession(roomCode, isHost, mySeat, players, category, cfg) {
  loadSavedMatchConfig();
  if (cfg) {
    ludoState.style = cfg.style;
    ludoState.playerCount = cfg.n;
    ludoState.betAmount = cfg.bet;
  }
  ludoRoomBase = `rooms/${category || 'ludo'}/${roomCode}`;

  if (deductedRoomCode !== ludoRoomBase) {
    deductMatchBetGold(ludoState.betAmount);
    deductedRoomCode = ludoRoomBase;
  }

  window.isLudoOnline = true;
  isLudoOnline = true;
  ludoIsHost = isHost;
  ludoMySeat = mySeat;
  hasReceivedInitialStart = false;
  lastProcessedActionId = '';
  latestServerSnapshot = null;
  onlineEventQueue = [];
  isProcessingOnlineQueue = false;
  clearTimeout(queueWatchdogTimer);
  clearTimeout(animUnlockWatchdog);
  window.activeAnimatingTokenKey = null;
  flushAllPendingTweens();

  const list = Array.isArray(players) ? players : [];
  const totalPlayers = cfg ? cfg.n : (list.length > 2 ? 4 : ludoState.playerCount);
  ludoState.playerCount = totalPlayers;
  assignSeatsAndColors(totalPlayers, mySeat, list);
  const opp = list.find((p) => p.seat !== mySeat) || { name: 'هاوڕێ' };
  ludoOppDisplayName = opp.name || 'هاوڕێ';

  const d6Start = pickRandomDynamicTileIndex();
  const rkStart = pickRandomDynamicTileIndex([d6Start]);
  ludoState.mode = 'online';
  ludoState.turn = 'red';
  ludoState.phase = 'ROLLING';
  ludoState.diceValue = null;
  ludoState.diceQueue = [];
  ludoState.selectedQueueIdx = 0;
  ludoState.consecutiveSixes = 0;
  ludoState.bonusRolls = 0;
  ludoState.rerollCount = 0;
  ludoState.magicUsed = 0;
  ludoState.arrowReroll = false;
  ludoState.diceRolled = false;
  ludoState.isAnimating = false;
  ludoState.dynamicTiles = { diceSixIdx: d6Start, rocketIdx: rkStart };
  ludoState.guaranteedNextSix = { red: false, green: false, yellow: false, blue: false };
  ludoState.tokens = createInitialTokensMap();
  ludoState.hasCaptured = { red: false, green: false, yellow: false, blue: false };
  ludoState.winner = null;
  ludoGone = {};

  document.getElementById('ludoVisualModeScreen')?.classList.add('hidden-screen');
  initLudoPixi();
  refreshBoardOverlay();
  renderLudoSeats();
  startLudoTurnTimer();
  updateLudoHUD(ludoState.turn === ludoState.myColor ? 'نۆرەی تۆیە — زارەکە هەڵبدە' : '');

  if (ludoRoomRef && ludoRoomListener) ludoRoomRef.off('value', ludoRoomListener);
  const db = ludoDb();
  if (!db) return;
  ludoRoomRef = db.ref(`${ludoRoomBase}/state`);

  if (isHost) {
    const startAid = makeOnlineActionId();
    lastProcessedActionId = startAid;
    hasReceivedInitialStart = true;
    ludoRoomRef.set({
      turn: 'red',
      phase: 'ROLLING',
      diceValue: null,
      diceQueue: [],
      diceRolled: false,
      tokens: ludoState.tokens,
      dynamicTiles: ludoState.dynamicTiles,
      guaranteedNextSix: ludoState.guaranteedNextSix,
      hasCaptured: ludoState.hasCaptured,
      winner: null,
      style: ludoState.style,
      betAmount: ludoState.betAmount,
      playerCount: ludoState.activeColors.length,
      lastAction: { id: startAid, type: 'start', by: ludoMySeat }
    });
  }

  ludoRoomListener = ludoRoomRef.on('value', (snap) => {
    const st = snap.val();
    if (!st || !st.tokens) return;
    if (!isHost) {
      let redraw = false;
      if (st.style && st.style !== ludoState.style) { ludoState.style = st.style === 'classic' ? 'classic' : 'arrow'; redraw = true; }
      if (st.betAmount !== undefined) ludoState.betAmount = Number(st.betAmount) || ludoState.betAmount;
      if (st.playerCount && Number(st.playerCount) !== ludoState.activeColors.length) {
        ludoState.playerCount = Number(st.playerCount) === 4 ? 4 : 2;
        assignSeatsAndColors(ludoState.playerCount, ludoMySeat, list);
        redraw = true;
      }
      if (redraw) { refreshBoardOverlay(); renderLudoSeats(); }
    }
    applyOnlineLudoSnapshot(st);
  });
  ludoPresenceStart();
}

// ---------- ئامادەبوون: کێ لە یارییەکەدایە و کێ ڕۆیشتووە ----------
function ludoPresenceStop() {
  if (ludoPres) clearInterval(ludoPres.timer);
  ludoPres = null;
}
function ludoPresenceStart() {
  ludoPresenceStop();
  const db = ludoDb();
  if (!db || !window.YariOnline) return;
  if (YariOnline.stopHeartbeatLoops) YariOnline.stopHeartbeatLoops();
  const me = YariOnline.getPlayer();
  const pref = db.ref(`${ludoRoomBase}/players/${me.uid}`);
  pref.update({ online: true, lastSeen: Date.now() }).catch(() => {});
  try { pref.child('online').onDisconnect().set(false); } catch (e) {}
  ludoPres = { base: ludoRoomBase, uid: me.uid, seen: {}, alone: false, timer: null };
  ludoPres.timer = setInterval(ludoPresenceTick, 4000);
  ludoPresenceTick();
}
function ludoPresenceTick() {
  const o = ludoPres;
  const db = ludoDb();
  if (!o || !db || !isLudoOnline) return;
  db.ref(`${o.base}/players/${o.uid}`).update({ online: true, lastSeen: Date.now() }).catch(() => {});
  db.ref(`${o.base}/players`).once('value').then((snap) => {
    if (ludoPres !== o || !isLudoOnline) return;
    const ps = Object.values(snap.val() || {});
    const now = Date.now();
    const gone = {};
    ps.forEach((p) => {
      if (!p || p.uid === o.uid || typeof p.seat !== 'number') return;
      const col = ludoColorOfSeat(p.seat);
      const rec = o.seen[p.uid] || (o.seen[p.uid] = { v: p.lastSeen, at: now });
      if (rec.v !== p.lastSeen) { rec.v = p.lastSeen; rec.at = now; }
      if (p.online === false || now - rec.at > 20000) gone[col] = true;
    });
    ludoState.activeColors.forEach((c) => {
      if (c !== ludoState.myColor && !ps.some((p) => p && typeof p.seat === 'number' && ludoColorOfSeat(p.seat) === c)) gone[c] = true;
    });
    const changed = JSON.stringify(gone) !== JSON.stringify(ludoGone);
    ludoGone = gone;
    const others = ludoState.activeColors.filter((c) => c !== ludoState.myColor);
    const alone = others.length > 0 && others.every((c) => gone[c]);
    if (alone !== o.alone) {
      o.alone = alone;
      const root = db.ref(o.base);
      try {
        if (alone) root.onDisconnect().remove();
        else { root.onDisconnect().cancel(); db.ref(`${o.base}/players/${o.uid}/online`).onDisconnect().set(false); }
      } catch (e) {}
    }
    if (changed) updateLudoHUD();
    if (alone && !ludoState.winner) {
      ludoState.winner = ludoState.myColor;
      clearInterval(ludoTurnInterval);
      updateLudoHUD('🏆 ڕکابەرەکان ڕۆیشتن — تۆ بردتەوە!');
      showLudoWinModal(true);
    }
  }).catch(() => {});
}
// تەنها یەک کەس نۆرەی کەسی ڕۆیشتوو یان وەستاو دەپەڕێنێت: بچووکترین کورسی لە نێوان ئامادەکاندا
function ludoIsTurnKeeper() {
  const seatOf = (c) => (c === ludoState.myColor ? ludoMySeat : (ludoPlayersByColor[c] && typeof ludoPlayersByColor[c].seat === 'number' ? ludoPlayersByColor[c].seat : 99));
  const present = ludoState.activeColors.filter((c) => c !== ludoState.turn && (c === ludoState.myColor || !ludoGone[c]));
  present.sort((a, b) => seatOf(a) - seatOf(b));
  return present[0] === ludoState.myColor;
}

function applyOnlineLudoSnapshot(st) {
  const act = st.lastAction || {};
  if (!act.id || act.id === lastProcessedActionId) return;

  // ڕێگریکردن لە گەڕانەوەی داتای کۆنی سەرەتا دوای دەستپێکردنی یارییەکە!
  if (act.type === 'start') {
    if (hasReceivedInitialStart) return;
    hasReceivedInitialStart = true;
  }

  lastProcessedActionId = act.id;
  const fromOpp = (act.by !== undefined && act.by !== -1 && act.by !== ludoMySeat);

  if (fromOpp && act.type === 'reaction') {
    ludoSeatBubble(ludoColorOfSeat(act.by), act.text);
    playLudoSfx('hop');
    return;
  }

  if (!fromOpp && act.type !== 'start') return;

  latestServerSnapshot = st;

  if (fromOpp && (act.type === 'roll' || act.type === 'roll_no_move' || act.type === 'move' || act.type === 'pass')) {
    onlineEventQueue.push({ act, snapshot: st });
    if (!isProcessingOnlineQueue) {
      processNextOnlineQueueEvent();
    }
    return;
  }

  if (!isProcessingOnlineQueue) {
    applySyncedBoardData(st);
  }
}

function pushOnlineLudoMoveState(color, tokenIdx, animSteps, capturedInfo) {
  if (!isLudoOnline || !ludoRoomRef) return;
  const aid = makeOnlineActionId();
  lastProcessedActionId = aid;

  ludoRoomRef.update({
    turn: ludoState.turn,
    phase: ludoState.phase,
    diceValue: ludoState.diceValue,
    diceQueue: ludoState.diceQueue,
    diceRolled: ludoState.diceRolled,
    tokens: ludoState.tokens,
    dynamicTiles: ludoState.dynamicTiles,
    guaranteedNextSix: ludoState.guaranteedNextSix,
    hasCaptured: ludoState.hasCaptured,
    winner: ludoState.winner || null,
    lastAction: {
      id: aid,
      type: 'move',
      by: ludoMySeat,
      color,
      tokenIdx,
      animSteps: animSteps || [],
      captured: capturedInfo || null
    }
  });
}

function playOnlineAnimStepsSequentially(color, tokenIdx, steps, idx, onAllDone) {
  if (!steps || idx >= steps.length) {
    if (onAllDone) onAllDone();
    return;
  }
  const seg = steps[idx];
  const next = () => playOnlineAnimStepsSequentially(color, tokenIdx, steps, idx + 1, onAllDone);

  if (seg.kind === 'rocket') {
    ludoState.dynamicTiles.rocketIdx = null;
    renderDynamicSpecialTiles();
    animateRocketFlight(color, tokenIdx, seg.from, seg.to, next);
  } else if (seg.kind === 'arrow') {
    animateArrowSlide(color, tokenIdx, seg.from, seg.to, next);
  } else {
    animateTokenHopPath(color, tokenIdx, seg.from, seg.to, next);
  }
}

function processNextOnlineQueueEvent() {
  clearTimeout(queueWatchdogTimer);

  if (onlineEventQueue.length === 0) {
    isProcessingOnlineQueue = false;
    ludoState.isAnimating = false;
    window.activeAnimatingTokenKey = null;
    if (latestServerSnapshot) {
      applySyncedBoardData(latestServerSnapshot);
    }
    return;
  }

  isProcessingOnlineQueue = true;
  const item = onlineEventQueue.shift();
  const act = item.act;
  const st = item.snapshot;

  queueWatchdogTimer = setTimeout(() => {
    flushAllPendingTweens();
    onlineEventQueue = [];
    isProcessingOnlineQueue = false;
    ludoState.isAnimating = false;
    window.activeAnimatingTokenKey = null;
    if (latestServerSnapshot) applySyncedBoardData(latestServerSnapshot);
  }, 3200);

  if (act.type === 'roll' || act.type === 'roll_no_move') {
    const oppColor = act.color || ludoState.activeColors.find(c => c !== ludoState.myColor);
    if (act.diamondCost && Number(act.diamondCost) > 0) {
      show3DDiamondRerollAlert(act.playerName || getDisplayNameForColor(oppColor), Number(act.diamondCost), false, act.kind || '');
    }
    const waitMs = act.type === 'roll_no_move' ? 520 : 120;
    playRemoteRollAnimation(oppColor, act.val, act.queue || st.diceQueue, () => {
      setTimeout(() => {
        if (onlineEventQueue.length === 0 && latestServerSnapshot) {
          applySyncedBoardData(latestServerSnapshot);
        }
        processNextOnlineQueueEvent();
      }, waitMs);
    });
    return;
  }

  if (act.type === 'move') {
    ludoState.isAnimating = true;
    window.activeAnimatingTokenKey = `${act.color}_${act.tokenIdx}`;

    const steps = Array.isArray(act.animSteps) && act.animSteps.length > 0
      ? act.animSteps
      : [{ kind: 'hop', from: act.fromStep, to: act.toStep }];

    const finalToStep = steps[steps.length - 1].to;

    playOnlineAnimStepsSequentially(act.color, act.tokenIdx, steps, 0, () => {
      if (finalToStep === 56) {
        playLudoSfx('home');
        const pt = getStepPixelCoord(act.color, 56, act.tokenIdx);
        spawnGoldBurst(pt.x, pt.y);
      }

      const finishMoveEvent = () => {
        ludoState.isAnimating = false;
        window.activeAnimatingTokenKey = null;

        if (st && st.tokens) {
          ['red', 'green', 'yellow', 'blue'].forEach(col => {
            if (Array.isArray(st.tokens[col])) ludoState.tokens[col] = [...st.tokens[col]];
          });
        }
        if (st && st.dynamicTiles) {
          ludoState.dynamicTiles = { ...st.dynamicTiles };
        }
        renderDynamicSpecialTiles();
        renderLudoTokens();
        processNextOnlineQueueEvent();
      };

      if (act.captured) {
        playLudoSfx('capture');
        const pt = getStepPixelCoord(act.color, finalToStep, act.tokenIdx);
        spawnGoldBurst(pt.x, pt.y);
        animateCapturedTokenFlight(act.captured.oppColor, act.captured.idx, act.captured.fromStep, finishMoveEvent);
      } else {
        finishMoveEvent();
      }
    });
    return;
  }

  applySyncedBoardData(st);
  processNextOnlineQueueEvent();
}

function applySyncedBoardData(st) {
  if (!st) return;

  ludoState.turn = st.turn || 'red';
  ludoState.diceValue = st.diceValue || null;
  ludoState.diceQueue = Array.isArray(st.diceQueue) ? [...st.diceQueue] : [];
  ludoState.diceRolled = !!st.diceRolled;
  ludoState.phase = st.phase || (ludoState.diceQueue.length > 0 && ludoState.diceRolled ? 'MOVING' : 'ROLLING');
  ludoState.selectedQueueIdx = 0;

  if (st.dynamicTiles) ludoState.dynamicTiles = { ...st.dynamicTiles };
  if (st.guaranteedNextSix) ludoState.guaranteedNextSix = { ...st.guaranteedNextSix };
  if (st.hasCaptured) ludoState.hasCaptured = { ...st.hasCaptured };

  if (st.tokens) {
    ['red', 'green', 'yellow', 'blue'].forEach(col => {
      if (Array.isArray(st.tokens[col])) ludoState.tokens[col] = [...st.tokens[col]];
    });
  }

  ludoState.winner = st.winner || null;

  startLudoTurnTimer();
  renderDynamicSpecialTiles();
  renderDiceQueueTrays();

  const sixHint = (ludoState.style === 'arrow' && ludoState.guaranteedNextSix[ludoState.turn]) ? ' (🎲 ٦ـی دڵنیا ئامادەیە!)' : '';
  updateLudoHUD(
    ludoState.winner
      ? (ludoState.winner === ludoState.myColor ? '🏆 پیرۆزە! یارییەکەت بردەوە!' : `${getDisplayNameForColor(ludoState.winner)} یارییەکەی بردەوە!`)
      : (ludoState.turn === ludoState.myColor ? `نۆرەی تۆیە — زارەکە هەڵبدە 🎲${sixHint}` : `نۆرەی ${getDisplayNameForColor(ludoState.turn)}ـە...`)
  );
  renderLudoTokens();

  if (ludoState.winner) {
    clearInterval(ludoTurnInterval);
    showLudoWinModal(ludoState.winner === ludoState.myColor);
  }
}

// چاککردنەوەی خێرای دۆخی ئۆنڵاین کاتێک یاریزان شاشەی مۆبایل دادەخات و دەیگەڕێنێتەوە
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && isLudoOnline && ludoRoomRef) {
    clearTimeout(queueWatchdogTimer);
    flushAllPendingTweens();
    ludoState.isAnimating = false;
    isProcessingOnlineQueue = false;
    onlineEventQueue = [];
    window.activeAnimatingTokenKey = null;
    ludoRoomRef.once('value', snap => {
      const st = snap.val();
      if (st && st.tokens) {
        latestServerSnapshot = st;
        applySyncedBoardData(st);
      }
    });
    if (typeof ludoPresenceTick === 'function') ludoPresenceTick();
  }
});

window.addEventListener('DOMContentLoaded', () => {
  window.ludoMatchConfig = window.ludoMatchConfig || {
    opponent: 'online',
    players: 2,
    style: 'arrow',
    magicDice: true,
    betIndex: 2
  };
  setTimeout(() => { initLudoPixi(); }, 150);
});

window.addEventListener('beforeunload', () => {
  if (isLudoOnline && window.YariOnline) YariOnline.leaveRoom();
});
// ============================================================================
// مایک و چاتی لودۆ (تەنها ئۆنلاین) — هەمان مەکینەی دەنگی هالۆ و ئۆکەی
//   • مایک: WebRTC بۆ هەر کورسییەک، Opus بە FEC، TURN کاتێک پەیوەندی لاوازە
//   • دەست لە وێنەی یاریزانێک بدە بۆ کپکردن یان کردنەوەی دەنگەکەی
//   • چات: نامە لە سەر کورسی یاریزانەکە دەردەکەوێت و لە لیستی چاتیش دەمێنێت
// Firebase: <ژوور>/mic/<کورسی> ، rtc ، rtcA ، rtcC ، rtcD ، rtcR ، chat
// ============================================================================
(function () {
  const RTC_CFG = {
    iceServers: [
      { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
      {
        urls: ['turn:a.relay.metered.ca:80', 'turn:a.relay.metered.ca:80?transport=tcp', 'turn:a.relay.metered.ca:443', 'turns:a.relay.metered.ca:443?transport=tcp'],
        username: 'e8dd65b92f6dde431467e46c',
        credential: 'uWdWNmkhvyqTEAcO'
      }
    ],
    iceCandidatePoolSize: 0,
    bundlePolicy: 'max-bundle'
  };
  function mungeOpus(sdp) {
    const m = sdp.match(/a=rtpmap:(\d+) opus\/48000(\/2)?/i);
    if (!m) return sdp;
    const pt = m[1];
    const want = { minptime: '10', useinbandfec: '1', usedtx: '0', maxaveragebitrate: '40000', maxplaybackrate: '48000' };
    const re = new RegExp(`a=fmtp:${pt} ([^\\r\\n]*)`);
    const line = (kv) => `a=fmtp:${pt} ` + Object.entries(kv).map(([k, v]) => `${k}=${v}`).join(';');
    if (re.test(sdp)) {
      return sdp.replace(re, (_, p) => {
        const kv = {};
        p.split(';').forEach((x) => { const [k, v] = x.split('='); if (k && k.trim()) kv[k.trim()] = (v || '').trim(); });
        return line(Object.assign(kv, want));
      });
    }
    return sdp.replace(m[0], m[0] + '\r\n' + line(want));
  }
  const inApp = () => /FBAN|FBAV|Instagram|Telegram|Snapchat|WhatsApp|Line\/|MicroMessenger/i.test(navigator.userAgent || '');
  const online = () => !!(isLudoOnline && ludoRoomBase && ludoDb());
  const colorOf = (s) => ludoColorOfSeat(Number(s));
  const nameOf = (s) => (ludoPlayerOf(colorOf(s)) || {}).name || 'یاریزان';
  const seatEl = (s) => ludoSeatOf[colorOf(s)];
  const MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>';
  const MIC_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 9.5V6a3 3 0 00-5.8-1M9 9v2a3 3 0 004.6 2.5M5 11a7 7 0 0011.2 5.6M19 11a7 7 0 01-.6 2.8M12 18v3M3 3l18 18"/></svg>';

  const VX = {
    raw: null, track: null, meter: null, ctx: null, micOn: false, offSince: 0,
    tx: {}, rx: {}, fails: {}, rxTs: {}, loud: {}, streams: {}, offs: [], timers: [],
    muted: new Set(), base: null, flags: {},

    audioCtx() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { this.ctx = new AC(); }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    hasMic() { return !!(this.track && this.track.readyState === 'live'); },
    me() { return String(ludoMySeat); },
    present() {
      if (!online()) return [];
      return ludoState.activeColors
        .filter((c) => c !== ludoState.myColor && !ludoGone[c] && ludoPlayersByColor[c] && typeof ludoPlayersByColor[c].seat === 'number')
        .map((c) => String(ludoPlayersByColor[c].seat));
    },

    async ensureMic() {
      if (this.hasMic()) return true;
      if (inApp() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        openLudoInfoModal('مایک', 'ئەم براوزەرە ڕێگە بە مایک نادات. لە سەرەوە دوگمەی ••• دابگرە و «Open in browser» هەڵبژێرە (Chrome یان Safari).');
        return false;
      }
      let st = null;
      try {
        try {
          st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: { ideal: true }, noiseSuppression: { ideal: true }, autoGainControl: { ideal: true }, channelCount: { ideal: 1 } } });
        } catch (e) {
          if (e && (e.name === 'OverconstrainedError' || e.name === 'TypeError')) st = await navigator.mediaDevices.getUserMedia({ audio: true });
          else throw e;
        }
      } catch (e) {
        openLudoInfoModal('مایک', 'ڕێگە بە مایکرۆفۆن بدە: لە تەنیشت ناونیشانی ماڵپەڕ دەست لە 🔒 بدە، Microphone بکە بە Allow، پاشان پەڕەکە نوێ بکەرەوە.');
        return false;
      }
      if (!online()) { st.getTracks().forEach((t) => t.stop()); return false; }
      this.raw = st;
      this.track = st.getAudioTracks()[0];
      try { this.track.contentHint = 'speech'; } catch (e) {}
      this.track.enabled = this.micOn;
      this.track.onended = () => {
        if (this.raw !== st) return;
        this.raw = null; this.track = null; this.meter = null;
        if (this.micOn) { this.micOn = false; setMicFlag(false); ludoToast('مایک ڕاگیرا'); updateVoiceUI(); }
        this.sync();
      };
      this.startMeter();
      return true;
    },
    startMeter() {
      this.meter = null;
      const c = this.audioCtx();
      if (!c || !this.raw) return;
      try {
        const src = c.createMediaStreamSource(this.raw);
        const an = c.createAnalyser();
        an.fftSize = 512;
        src.connect(an);
        const buf = new Float32Array(an.fftSize);
        this.meter = () => {
          an.getFloatTimeDomainData(buf);
          let s = 0;
          for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
          return Math.sqrt(s / buf.length);
        };
      } catch (e) { this.meter = null; }
    },
    releaseMic() {
      Object.keys(this.tx).forEach((s) => this.closeTx(s, true));
      if (this.raw) this.raw.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} });
      this.raw = null; this.track = null; this.meter = null;
    },

    start() {
      this.stop();
      if (!online() || !window.RTCPeerConnection) return;
      this.base = ludoDb().ref(ludoRoomBase);
      const me = this.me();
      ['rtc', 'rtcA', 'rtcC', 'rtcD', 'rtcR'].forEach((p) => { const r = this.base.child(`${p}/${me}`); r.remove().catch(() => {}); r.onDisconnect().remove(); });
      const inbox = this.base.child(`rtc/${me}`);
      const onOffer = (snap) => { const d = snap.val(); if (d && d.sdp && d.f !== undefined) this.answer(String(d.f), d); };
      const onGone = (snap) => this.closeRx(snap.key);
      inbox.on('child_added', onOffer);
      inbox.on('child_changed', onOffer);
      inbox.on('child_removed', onGone);
      this.offs.push(() => { inbox.off('child_added', onOffer); inbox.off('child_changed', onOffer); inbox.off('child_removed', onGone); });
      const micRef = this.base.child('mic');
      let first = true;
      const onMic = (snap) => {
        const f = snap.val() || {};
        const prev = this.flags;
        this.flags = f;
        if (!first) Object.keys(f).forEach((s) => { if (s !== me && f[s] === true && prev[s] !== true) ludoToast(`🎤 ${nameOf(s)} مایکی کردەوە`); });
        first = false;
        updateVoiceUI();
      };
      micRef.on('value', onMic);
      this.offs.push(() => micRef.off('value', onMic));
      this.base.child('mic/' + me).onDisconnect().remove();
      this.timers.push(setInterval(() => this.watchdog(), 4000), setInterval(() => this.levelsTick(), 150));
      updateVoiceUI();
    },
    stop() {
      if (this.base) { try { this.base.child('mic/' + this.me()).remove().catch(() => {}); } catch (e) {} }
      this.micOn = false;
      this.releaseMic();
      Object.keys(this.rx).forEach((s) => this.closeRx(s));
      this.offs.forEach((f) => { try { f(); } catch (e) {} });
      this.timers.forEach((t) => clearInterval(t));
      this.offs = []; this.timers = [];
      this.base = null;
      this.flags = {}; this.fails = {}; this.rxTs = {}; this.loud = {};
      this.muted.clear();
      document.querySelectorAll('audio[id^="lx-audio-"]').forEach((a) => { a.srcObject = null; a.remove(); });
      updateVoiceUI();
    },

    sync() {
      if (!this.base) return;
      const present = new Set(this.present());
      const live = this.hasMic();
      if (live) present.forEach((s) => { if (!this.tx[s]) this.call(s); });
      Object.keys(this.tx).forEach((s) => { if (!present.has(s) || !live) this.closeTx(s, true); });
      Object.keys(this.rx).forEach((s) => { if (!present.has(s)) this.closeRx(s); });
    },
    streamFor(track) {
      if (!this.streams[track.id]) this.streams[track.id] = new MediaStream([track]);
      return this.streams[track.id];
    },
    preferCodecs(tr) {
      try {
        if (!tr.setCodecPreferences) return;
        const src = (window.RTCRtpReceiver && RTCRtpReceiver.getCapabilities) ? RTCRtpReceiver : RTCRtpSender;
        const caps = src.getCapabilities('audio');
        if (!caps || !caps.codecs) return;
        const red = caps.codecs.filter((c) => /audio\/red/i.test(c.mimeType));
        const opus = caps.codecs.filter((c) => /audio\/opus/i.test(c.mimeType));
        const rest = caps.codecs.filter((c) => !/audio\/(red|opus)/i.test(c.mimeType));
        if (opus.length) tr.setCodecPreferences([...red, ...opus, ...rest]);
      } catch (e) {}
    },
    applyBitrate(t) {
      const s = t && t.sender;
      if (!s || !s.getParameters || !s.setParameters) return;
      try {
        const p = s.getParameters();
        if (!p.encodings || !p.encodings.length) return;
        p.encodings[0].maxBitrate = 40000;
        p.encodings[0].priority = 'high';
        p.encodings[0].networkPriority = 'high';
        s.setParameters(p).catch(() => {});
      } catch (e) {}
    },

    // ناردنی دەنگی من بۆ یەک کورسی
    async call(seat) {
      this.closeTx(seat, false);
      const track = this.track;
      if (!track || !this.base) return;
      const me = this.me();
      const relay = (this.fails[seat] || 0) >= 2;
      const pc = new RTCPeerConnection(relay ? { ...RTC_CFG, iceTransportPolicy: 'relay' } : RTC_CFG);
      const ts = Date.now();
      const t = { pc, ts, at: Date.now(), sender: null, offs: [] };
      this.tx[seat] = t;
      let tr;
      try { tr = pc.addTransceiver(track, { direction: 'sendonly', streams: [this.streamFor(track)] }); }
      catch (e) { pc.addTrack(track, this.streamFor(track)); tr = pc.getTransceivers()[0]; }
      t.sender = tr.sender;
      this.preferCodecs(tr);
      const offRef = this.base.child(`rtc/${seat}/${me}`);
      const iceOut = this.base.child(`rtcC/${seat}/${me}`);
      const ansRef = this.base.child(`rtcA/${me}/${seat}`);
      const iceIn = this.base.child(`rtcD/${me}/${seat}`);
      const rqRef = this.base.child(`rtcR/${me}/${seat}`);
      try { await Promise.all([ansRef.remove(), iceOut.remove(), iceIn.remove()]); } catch (e) {}
      if (this.tx[seat] !== t) { try { pc.close(); } catch (e) {} return; }
      offRef.onDisconnect().remove();
      iceOut.onDisconnect().remove();
      const q = [];
      pc.onicecandidate = (e) => { if (e.candidate && this.tx[seat] === t) iceOut.child(String(ts)).push(e.candidate.toJSON()); };
      const iceTs = iceIn.child(String(ts));
      const onIce = (s) => {
        const c = s.val();
        if (!c || this.tx[seat] !== t) return;
        if (pc.remoteDescription) pc.addIceCandidate(c).catch(() => {}); else q.push(c);
      };
      iceTs.on('child_added', onIce);
      t.offs.push(() => iceTs.off('child_added', onIce));
      const onAns = async (s) => {
        const a = s.val();
        if (!a || a.ts !== ts || pc.remoteDescription || this.tx[seat] !== t) return;
        try {
          await pc.setRemoteDescription({ type: 'answer', sdp: a.sdp });
          while (q.length) await pc.addIceCandidate(q.shift()).catch(() => {});
          this.applyBitrate(t);
        } catch (e) { this.retry(seat); }
      };
      ansRef.on('value', onAns);
      t.offs.push(() => ansRef.off('value', onAns));
      let firstRq = true;
      const onRq = (s) => { if (firstRq) { firstRq = false; return; } if (s.val() && this.tx[seat] === t) this.retry(seat); };
      rqRef.on('value', onRq);
      t.offs.push(() => rqRef.off('value', onRq));
      const watch = () => this.watch(seat, t);
      pc.onconnectionstatechange = watch;
      pc.oniceconnectionstatechange = watch;
      try {
        const offer = await pc.createOffer();
        const sdp = mungeOpus(offer.sdp);
        await pc.setLocalDescription({ type: 'offer', sdp });
        if (this.tx[seat] !== t) return;
        await offRef.set({ f: me, sdp, ts });
        this.applyBitrate(t);
      } catch (e) { this.retry(seat); }
    },
    watch(seat, t) {
      if (this.tx[seat] !== t) return;
      const st = t.pc.connectionState || t.pc.iceConnectionState;
      if (st === 'connected' || st === 'completed') { this.fails[seat] = 0; clearTimeout(t.dt); t.ok = true; return; }
      if (st === 'disconnected') {
        clearTimeout(t.dt);
        t.dt = setTimeout(() => { if (this.tx[seat] === t && t.pc.connectionState !== 'connected') this.retry(seat); }, 3500);
      } else if (st === 'failed') this.retry(seat);
    },
    retry(seat) {
      const t = this.tx[seat];
      if (t && t.retrying) return;
      if (t) t.retrying = true;
      this.fails[seat] = (this.fails[seat] || 0) + 1;
      setTimeout(() => {
        if (this.tx[seat] !== t) return;
        if (!this.hasMic() || !this.present().includes(seat)) { this.closeTx(seat, true); return; }
        this.call(seat);
      }, Math.min(8000, 400 * this.fails[seat]));
    },
    closeTx(seat, rm) {
      const t = this.tx[seat];
      if (t) {
        delete this.tx[seat];
        clearTimeout(t.dt);
        t.offs.forEach((f) => { try { f(); } catch (e) {} });
        try { t.pc.close(); } catch (e) {}
      }
      if (rm && this.base) {
        const o = this.base.child(`rtc/${seat}/${this.me()}`);
        o.onDisconnect().cancel();
        o.remove().catch(() => {});
        this.base.child(`rtcC/${seat}/${this.me()}`).remove().catch(() => {});
      }
    },

    // وەرگرتنی دەنگی کورسییەکی تر
    async answer(from, d) {
      if (this.rxTs[from] === d.ts || !this.base) return;
      this.rxTs[from] = d.ts;
      this.closeRx(from, true);
      const me = this.me();
      const pc = new RTCPeerConnection(RTC_CFG);
      const r = { pc, ts: d.ts, at: Date.now(), offs: [], receiver: null, rqAt: 0 };
      this.rx[from] = r;
      pc.ontrack = (e) => {
        r.receiver = e.receiver;
        try {
          if ('jitterBufferTarget' in e.receiver) e.receiver.jitterBufferTarget = 120;
          else if ('playoutDelayHint' in e.receiver) e.receiver.playoutDelayHint = 0.12;
        } catch (er) {}
        const stream = (e.streams && e.streams[0]) || new MediaStream([e.track]);
        let el = document.getElementById('lx-audio-' + from);
        if (!el) {
          el = document.createElement('audio');
          el.id = 'lx-audio-' + from;
          el.autoplay = true;
          el.setAttribute('playsinline', '');
          el.style.display = 'none';
          document.body.appendChild(el);
        }
        el.srcObject = stream;
        el.muted = this.muted.has(from);
        el.play().catch(() => {});
      };
      const iceOut = this.base.child(`rtcD/${from}/${me}/${d.ts}`);
      this.base.child(`rtcD/${from}/${me}`).onDisconnect().remove();
      pc.onicecandidate = (e) => { if (e.candidate && this.rx[from] === r) iceOut.push(e.candidate.toJSON()); };
      const q = [];
      const iceIn = this.base.child(`rtcC/${me}/${from}/${d.ts}`);
      const onIce = (s) => {
        const c = s.val();
        if (!c || this.rx[from] !== r) return;
        if (pc.remoteDescription) pc.addIceCandidate(c).catch(() => {}); else q.push(c);
      };
      iceIn.on('child_added', onIce);
      r.offs.push(() => iceIn.off('child_added', onIce));
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'connected') r.ok = true; };
      try {
        await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        while (q.length) await pc.addIceCandidate(q.shift()).catch(() => {});
        const ans = await pc.createAnswer();
        const sdp = mungeOpus(ans.sdp);
        await pc.setLocalDescription({ type: 'answer', sdp });
        if (this.rx[from] !== r || !this.base) return;
        await this.base.child(`rtcA/${from}/${me}`).set({ sdp, ts: d.ts });
      } catch (e) {}
    },
    closeRx(from, keepEl) {
      const r = this.rx[from];
      if (r) {
        delete this.rx[from];
        r.offs.forEach((f) => { try { f(); } catch (e) {} });
        try { r.pc.close(); } catch (e) {}
      }
      if (!keepEl) {
        const el = document.getElementById('lx-audio-' + from);
        if (el) { el.srcObject = null; el.remove(); }
        delete this.rxTs[from];
        this.loud[from] = 0;
      }
    },

    // هەر ٤ چرکە: پەیوەندیی خراپ چاک دەکرێتەوە
    watchdog() {
      if (!this.base) return;
      const now = Date.now();
      Object.keys(this.tx).forEach((s) => {
        const t = this.tx[s];
        if (!t.retrying && t.pc.connectionState !== 'connected' && now - t.at > 15000) this.retry(s);
      });
      Object.keys(this.rx).forEach((s) => {
        const r = this.rx[s];
        const st = r.pc.connectionState;
        const bad = st === 'failed' || st === 'closed' || (st !== 'connected' && now - r.at > 15000);
        if (bad && now - r.rqAt > 10000) { r.rqAt = now; r.at = now; this.base.child(`rtcR/${s}/${this.me()}`).set(now).catch(() => {}); }
      });
      // دوای ٦٠ چرکە بێدەنگی مایکەکە ئازاد دەکرێت (ئایکۆنی تۆمارکردن نامێنێت)
      if (!this.micOn && this.raw && this.offSince && now - this.offSince > 60000) this.releaseMic();
      this.sync();
    },
    levelsTick() {
      if (!this.base) return;
      const now = performance.now();
      Object.keys(this.rx).forEach((s) => {
        const rc = this.rx[s].receiver;
        if (!rc || !rc.getSynchronizationSources) return;
        let lv = 0;
        try { const src = rc.getSynchronizationSources(); if (src && src[0]) lv = src[0].audioLevel || 0; } catch (e) {}
        if (lv > 0.03) this.loud[s] = now;
      });
      if (this.micOn && this.meter && this.meter() > 0.02) this.loud[this.me()] = now;
      const seats = [this.me(), ...this.present()];
      seats.forEach((s) => {
        const el = seatEl(s);
        if (!el) return;
        const on = now - (this.loud[s] || 0) < 450 && !(s !== this.me() && this.muted.has(s));
        if (el.classList.contains('speaking') !== on) el.classList.toggle('speaking', on);
      });
    }
  };

  function unlockAudio() {
    if (VX.ctx && VX.ctx.state === 'suspended') VX.ctx.resume().catch(() => {});
    document.querySelectorAll('audio[id^="lx-audio-"]').forEach((a) => { if (a.paused) a.play().catch(() => {}); });
  }
  document.addEventListener('touchstart', unlockAudio, { passive: true });
  document.addEventListener('click', unlockAudio);

  function setMicFlag(on) {
    if (!VX.base) return;
    VX.base.child('mic/' + VX.me()).set(!!on).catch(() => {});
  }
  async function ludoToggleMic() {
    if (!online()) { ludoToast('مایک تەنها لە ئۆنلاین'); return; }
    if (!VX.base) VX.start();
    if (!VX.micOn) {
      const ok = await VX.ensureMic();
      if (!ok || !online()) return;
      VX.micOn = true;
      VX.track.enabled = true;
      VX.offSince = 0;
      VX.sync();
      setMicFlag(true);
      ludoToast('🎤 مایک کرایەوە');
    } else {
      VX.micOn = false;
      if (VX.track) VX.track.enabled = false;
      VX.offSince = Date.now();
      VX.loud[VX.me()] = 0;
      setMicFlag(false);
      ludoToast('🔇 مایک داخرا');
    }
    updateVoiceUI();
  }
  function ludoToggleMutePlayer(seat) {
    const s = String(seat);
    if (VX.muted.has(s)) VX.muted.delete(s); else VX.muted.add(s);
    const a = document.getElementById('lx-audio-' + s);
    if (a) { a.muted = VX.muted.has(s); if (!a.muted) a.play().catch(() => {}); }
    ludoToast(VX.muted.has(s) ? `🔇 ${nameOf(s)} کپ کرا` : `🔊 ${nameOf(s)} کرایەوە`);
    updateVoiceUI();
  }
  function updateVoiceUI() {
    const on = online();
    const mb = document.getElementById('ludoMicBtn');
    if (mb) {
      mb.classList.toggle('on', VX.micOn);
      mb.classList.toggle('na', !on);
      mb.innerHTML = VX.micOn ? MIC_SVG : MIC_OFF_SVG;
      mb.setAttribute('aria-label', VX.micOn ? 'داخستنی مایک' : 'کردنەوەی مایک');
    }
    document.getElementById('ludoChatBtn')?.classList.toggle('na', !on);
    Object.keys(ludoSeatOf).forEach((col) => {
      const el = ludoSeatOf[col];
      const ava = el && el.querySelector('.lx-ava');
      if (!ava) return;
      const mine = col === ludoState.myColor;
      const p = mine ? null : ludoPlayersByColor[col];
      const seat = mine ? VX.me() : (p && typeof p.seat === 'number' ? String(p.seat) : null);
      const micOn = on && seat !== null && (mine ? VX.micOn : VX.flags[seat] === true);
      const muted = on && !mine && seat !== null && VX.muted.has(seat);
      let ic = ava.querySelector('.lx-mic');
      if (!ic) { ic = document.createElement('span'); ic.className = 'lx-mic'; ava.appendChild(ic); }
      ic.hidden = !(micOn || muted);
      ic.classList.toggle('mute', muted);
      ic.innerHTML = muted ? MIC_OFF_SVG : MIC_SVG;
      el.classList.toggle('can-mute', on && !mine && seat !== null);
      if (!on) el.classList.remove('speaking');
    });
  }

  // ---------- چات ----------
  const CH = { ref: null, fn: null, unread: 0, lastAt: 0, base: '' };
  function chatStart() {
    chatStop();
    if (!online()) return;
    CH.base = ludoRoomBase;
    CH.ref = ludoDb().ref(`${ludoRoomBase}/chat`).limitToLast(30);
    const startedAt = Date.now() - 2000;
    CH.fn = (snap) => {
      const m = snap.val();
      if (!m || typeof m.t !== 'string' || CH.base !== ludoRoomBase) return;
      chatAppend(m);
      const mine = String(m.s) === VX.me();
      if (!mine && (m.at || 0) >= startedAt) {
        ludoSeatBubble(colorOf(m.s), m.t.length > 40 ? m.t.slice(0, 39) + '…' : m.t);
        if (document.getElementById('ludoChatBox')?.classList.contains('hidden')) { CH.unread++; chatBadge(); }
        if (typeof playLudoSfx === 'function') playLudoSfx('hop');
      }
    };
    CH.ref.on('child_added', CH.fn);
  }
  function chatStop() {
    if (CH.ref && CH.fn) CH.ref.off('child_added', CH.fn);
    CH.ref = null; CH.fn = null; CH.unread = 0;
    const list = document.getElementById('ludoChatList');
    if (list) list.innerHTML = '<p class="lx-chat-empty">هێشتا نامە نییە</p>';
    document.getElementById('ludoChatBox')?.classList.add('hidden');
    chatBadge();
  }
  function chatBadge() {
    const b = document.getElementById('ludoChatDot');
    if (b) { b.hidden = CH.unread <= 0; b.textContent = CH.unread > 9 ? '9+' : String(CH.unread); }
  }
  function chatAppend(m) {
    const list = document.getElementById('ludoChatList');
    if (!list) return;
    list.querySelector('.lx-chat-empty')?.remove();
    const row = document.createElement('div');
    const mine = String(m.s) === VX.me();
    row.className = 'lx-msg' + (mine ? ' me' : '');
    row.style.setProperty('--c', (LUDO_PAL[colorOf(m.s)] || LUDO_PAL.red).main);
    const n = document.createElement('b');
    n.textContent = mine ? 'تۆ' : String(m.n || nameOf(m.s)).slice(0, 20);
    const t = document.createElement('span');
    t.textContent = m.t;
    row.append(n, t);
    list.appendChild(row);
    while (list.children.length > 30) list.firstChild.remove();
    list.scrollTop = list.scrollHeight;
  }
  function ludoToggleChat() {
    if (!online()) { ludoToast('چات تەنها لە ئۆنلاین'); return; }
    if (!CH.ref) chatStart();
    document.getElementById('magicDicePicker')?.classList.add('hidden');
    document.getElementById('iceReactionsPopup')?.classList.add('hidden');
    const box = document.getElementById('ludoChatBox');
    if (!box) return;
    box.classList.toggle('hidden');
    if (!box.classList.contains('hidden')) {
      CH.unread = 0; chatBadge();
      const list = document.getElementById('ludoChatList');
      if (list) list.scrollTop = list.scrollHeight;
      setTimeout(() => document.getElementById('ludoChatInput')?.focus(), 60);
    }
  }
  function ludoSendChat() {
    const inp = document.getElementById('ludoChatInput');
    const text = String(inp?.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!text || !online()) return;
    const now = Date.now();
    if (now - CH.lastAt < 1000) return;
    CH.lastAt = now;
    inp.value = '';
    const me = ludoPlayerOf(ludoState.myColor) || {};
    ludoDb().ref(`${ludoRoomBase}/chat`).push({ s: ludoMySeat, n: String(me.name || 'یاریزان').slice(0, 20), t: text, at: now }).catch(() => ludoToast('نامەکە نەنێردرا'));
    ludoSeatBubble(ludoState.myColor, text.length > 40 ? text.slice(0, 39) + '…' : text);
  }

  // دەست لە وێنەی یاریزانێک: کپکردن یان کردنەوەی دەنگەکەی
  document.addEventListener('click', (e) => {
    const ava = e.target.closest && e.target.closest('.lx-seat.can-mute .lx-ava');
    if (!ava) return;
    const col = ava.closest('.lx-seat').dataset.color;
    const p = ludoPlayersByColor[col];
    if (p && typeof p.seat === 'number') ludoToggleMutePlayer(p.seat);
  });
  // داخستنی چات کاتێک لە دەرەوەی دەست دەدەیت
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest || e.target.closest('#ludoChatBox') || e.target.closest('#ludoChatBtn')) return;
    document.getElementById('ludoChatBox')?.classList.add('hidden');
  });

  // بەستنەوە بە دەستپێک و کۆتایی یاریی ئۆنلاین (بێ دەستکاریکردنی فەنکشنەکانی تر)
  const baseStart = window.startLudoOnlineSession;
  window.startLudoOnlineSession = function () {
    const r = baseStart.apply(this, arguments);
    VX.start();
    chatStart();
    return r;
  };
  const baseStop = window.ludoPresenceStop;
  window.ludoPresenceStop = function () {
    baseStop.apply(this, arguments);
    if (VX.base || VX.raw) VX.stop();
    if (CH.ref) chatStop();
    updateVoiceUI();
  };
  const baseSeats = window.renderLudoSeats;
  window.renderLudoSeats = function () {
    const r = baseSeats.apply(this, arguments);
    updateVoiceUI();
    return r;
  };

  window.ludoToggleMic = ludoToggleMic;
  window.ludoToggleChat = ludoToggleChat;
  window.ludoSendChat = ludoSendChat;
  window.ludoVoice = VX;
})();