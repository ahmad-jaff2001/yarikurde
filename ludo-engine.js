// ============================================================================
// YARI KURDI - PRO 120FPS PIXI.JS v7 YALLA-LUDO ENGINE (ICE ARENA EDITION)
// Features:
// 1. Authentic Yalla Ludo 6-Stacking Dice Queue (6 -> Roll Again -> Play All)
// 2. Three Consecutive 6s Burn + 2-Diamond Reroll Rescue on Circular (2) Button
// 3. Arrow Mode (Inner Diagonal Shortcuts, Outer U-Turns, Rockets & Bonus Dice)
// 4. Quick Mode (1 Crown Win) & Master Mode (Blockade Shields + Capture Rule)
// 5. 2-Player & 4-Player Support Aligned Perfectly Over ludo-ice-board.png
// ============================================================================

// ڕێڕەوی ستانداردی ٥٢ خانەیی لودۆ (بە ئاڕاستەی میلی کاتژمێر لە زەردەوە)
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

// شوێنی دەستپێکی هەر ڕەنگێک لەسەر ڕێڕەوی ٥٢ خانەیی
const LUDO_START_OFFSETS = {
  yellow: 0,   // خوارەوە-چەپ [13,6]
  blue:   13,  // سەرەوە-چەپ [6,1]
  red:    26,  // سەرەوە-ڕاست [1,8]
  green:  39   // خوارەوە-ڕاست [8,13]
};

// ڕێڕەوی ناوەوە بەرەو تاج (Home Stretch) بۆ هەر ٤ ڕەنگەکە
const LUDO_HOME_PATHS = {
  yellow: [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
  blue:   [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
  red:    [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
  green:  [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]
};

const LUDO_BASE_SOCKETS = {
  yellow: [[10.62, 1.74], [10.62, 3.68], [12.62, 1.74], [12.62, 3.68]],
  blue:   [[1.65, 1.74],  [1.65, 3.68],  [3.65, 1.74],  [3.65, 3.68]],
  red:    [[1.65, 10.66], [1.65, 12.50], [3.65, 10.66], [3.65, 12.50]],
  green:  [[10.62, 10.66],[10.62, 12.50],[12.62, 10.66],[12.62, 12.50]]
};
// ٨ خانە ئارامەکان (٤ خانەی دەستپێک + ٤ خانەی ئەستێرە)
const LUDO_SAFE_INDICES = [0, 8, 13, 21, 26, 34, 39, 47];

// یاسا و شوێنی تیرەکانی مۆدی تیر (Arrow Mode) ڕێک لەناو تەختەی ١٥×١٥
const ARROW_MODE_SHORTCUTS = {
  // ٤ تیری کورتبڕی لاری ناوەڕاست (دەورووبەری چوارگۆشەی ناوەڕاست)
  4:  { toGlobal: 6,  steps: 2, type: 'diagonal', fromCell: [9,6],  toCell: [8,4]  },
  17: { toGlobal: 19, steps: 2, type: 'diagonal', fromCell: [6,5],  toCell: [4,6]  },
  30: { toGlobal: 32, steps: 2, type: 'diagonal', fromCell: [5,8],  toCell: [6,10] },
  43: { toGlobal: 45, steps: 2, type: 'diagonal', fromCell: [8,9],  toCell: [10,8] }
};

// ٤ تیری پێچەوانەی سەری باڵەکان (U-Turn Arrows) لە هەنگاوی ٤٨ی هەر یاریزانێک
const ARROW_MODE_UTURNS = [
  { globalIdx: 48, owner: 'yellow', fromCell: [13,8], apexCell: [14,7], toCell: [13,7], dir: 'bottom' },
  { globalIdx: 9,  owner: 'blue',   fromCell: [8,1],  apexCell: [7,0],  toCell: [7,1],  dir: 'left'   },
  { globalIdx: 22, owner: 'red',    fromCell: [1,6],  apexCell: [0,7],  toCell: [1,7],  dir: 'top'    },
  { globalIdx: 35, owner: 'green',  fromCell: [6,13], apexCell: [7,14], toCell: [7,13], dir: 'right'  }
];

// خانەی مووشەک (+٤ هەنگاو) و خانەی زاری زیادە لە مۆدی تیردا
const ARROW_MODE_ROCKETS = {
  14: 4, // [6,2]
  27: 4, // [2,8]
  40: 4, // [8,12]
  1:  4  // [12,6]
};
const ARROW_MODE_BONUS_DICE_CELLS = [6, 32]; // [8,4] و [6,10]

// بارودۆخی گشتی یارییەکە
const ludoState = {
  mode: 'bot',           // 'bot' | 'online'
  style: 'classic',      // 'classic' | 'arrow' | 'quick' | 'master'
  playerCount: 2,        // 2 | 4
  magicDiceEnabled: true,
  betAmount: 500,
  activeColors: ['yellow', 'red'],
  myColor: 'yellow',
  turn: 'yellow',

  // سیستمی کۆکردنەوەی زارەکانی Yalla Ludo
  phase: 'ROLLING',      // 'ROLLING' | 'MOVING' | 'BURN_DECISION' | 'ANIMATING'
  diceValue: null,       // دوایین زاری هەڵدراو
  diceQueue: [],         // لیستی زارە کۆبووەوەکان وەک [6, 6, 2]
  selectedQueueIdx: 0,   // کام زار لە لیستەکەدا دیاریکراوە بۆ جووڵە
  consecutiveSixes: 0,   // ژمارەی شەشە لەسەریەکەکان
  bonusRolls: 0,         // ژمارەی زاری زیادە (لە کاتی کوشتن یان تاج)
  diceRolled: false,
  isAnimating: false,
  turnTimerSec: 15,

  tokens: {
    yellow: [-1, -1, -1, -1],
    blue:   [-1, -1, -1, -1],
    red:    [-1, -1, -1, -1],
    green:  [-1, -1, -1, -1]
  },
  hasCaptured: {
    yellow: false,
    blue:   false,
    red:    false,
    green:  false
  },
  winner: null
};

// گۆڕاوەکانی PixiJS v7 (120FPS)
let ludoPixiApp = null;
let boardOverlayLayer = null;
let ringLayer = null;
let shadowLayer = null;
let tokenLayer = null;
let fxLayer = null;
const ludoTweens = [];
const ludoTextureCache = new Map();
let ludoTurnInterval = null;
let burnDecisionTimeout = null;
let pulseClock = 0;

// گۆڕاوەکانی ئۆنڵاین
let isLudoOnline = false;
let ludoMySeat = 0;
let ludoIsHost = false;
let ludoRoomRef = null;
let ludoRoomListener = null;
let ludoLastSeq = -1;
let ludoServerSeq = 0;
let ludoOppDisplayName = 'هاوڕێ';

// ============================================================================
// ١. سیستمی دەنگی Yalla Ludo (Zero-Latency Web Audio API)
// ============================================================================
let ludoAudioCtx = null;
function playLudoSfx(type) {
  try {
    if (!ludoAudioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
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
      [440, 587.33, 880].forEach((freq, i) => {
        const osc = ludoAudioCtx.createOscillator();
        const gain = ludoAudioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        gain.gain.setValueAtTime(0.24, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.15);
        osc.connect(gain); gain.connect(ludoAudioCtx.destination);
        osc.start(now + i * 0.04); osc.stop(now + i * 0.04 + 0.16);
      });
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
    }
  } catch (e) {}
}

// ============================================================================
// ٢. سیستمی ئەنیمەیشنی 120FPS (PixiJS Ticker)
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
  pulseClock += deltaMS * 0.007;

  for (let i = ludoTweens.length - 1; i >= 0; i--) {
    const tw = ludoTweens[i];
    tw.elapsed += deltaMS;
    const raw = Math.min(1, tw.elapsed / tw.duration);
    const p = tw.ease(raw);

    if (tw.target && !tw.target.destroyed) {
      for (const k in tw.to) {
        tw.target[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * p;
      }
      if (tw.onUpdate) tw.onUpdate(raw, p);
    }

    if (raw >= 1) {
      ludoTweens.splice(i, 1);
      if (tw.onComplete) tw.onComplete();
    }
  }

  if (ringLayer && ringLayer.children.length > 0) {
    const s = 1 + Math.sin(pulseClock) * 0.13;
    const a = 0.65 + Math.sin(pulseClock) * 0.32;
    for (const ring of ringLayer.children) {
      ring.scale.set(s);
      ring.alpha = a;
    }
  }
}

// ============================================================================
// ٣. دروستکردنی پوولە ٣ ڕەهەندییەکان و نیشانەکانی سەر تەختە سەهۆڵییەکە
// ============================================================================
function bakeTokenTextures() {
  if (ludoTextureCache.has('token_yellow')) return;
  const SZ = 160;
  const cx = SZ / 2;
  const cy = SZ / 2;
  const r = 74;

  const schemes = {
    yellow: { rim: '#fef08a', main: '#d97706', top: '#facc15', dark: '#78350f' },
    blue:   { rim: '#bae6fd', main: '#0284c7', top: '#38bdf8', dark: '#0c4a6e' },
    red:    { rim: '#fecaca', main: '#dc2626', top: '#ef4444', dark: '#7f1d1d' },
    green:  { rim: '#bbf7d0', main: '#16a34a', top: '#4ade80', dark: '#14532d' }
  };

  Object.entries(schemes).forEach(([col, sc]) => {
    const canvas = document.createElement('canvas');
    canvas.width = SZ;
    canvas.height = SZ;
    const ctx = canvas.getContext('2d');

    // قەراغی ٣ ڕەهەندی خوارەوەی داشەکە
    ctx.fillStyle = sc.dark;
    ctx.beginPath();
    ctx.arc(cx, cy + 7, r, 0, Math.PI * 2);
    ctx.fill();

    // چوارچێوەی زێڕین/سپی دەرەوە
    ctx.fillStyle = sc.rim;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // ناوەوەی گەوهەری
    const grad = ctx.createRadialGradient(cx - 14, cy - 16, 6, cx, cy, r * 0.85);
    grad.addColorStop(0, sc.top);
    grad.addColorStop(1, sc.main);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
    ctx.fill();

    // بریقەی شووشەیی سەرەوە
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx - 12, cy - 22, 26, 13, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // تاجی شاهانەی ناوەڕاست
    ctx.font = '68px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👑', cx, cy + 3);

    ludoTextureCache.set(`token_${col}`, PIXI.Texture.from(canvas));
  });

  // تێکسچەری سێبەری نەرمی ژێر داشەکە
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d');
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 54);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.beginPath();
  shCtx.arc(64, 64, 54, 0, Math.PI * 2);
  shCtx.fill();
  ludoTextureCache.set('token_shadow', PIXI.Texture.from(shCanvas));
}

// کێشانی ئەستێرەکان و تیرەکانی Arrow Mode بە شەفافی ڕاستەوخۆ لەسەر خانەکانی ludo-ice-board.png
function bakeBoardOverlayTexture() {
  const isArrowMode = (ludoState.style === 'arrow');
  const cacheKey = isArrowMode ? 'overlay_arrow_mode' : 'overlay_classic_mode';
  if (ludoTextureCache.has(cacheKey)) return ludoTextureCache.get(cacheKey);

  const W = 1200;
  const H = 1200;
  const cs = W / 15;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // کێشانی ئەستێرەی خانە ئارامەکان
  const drawStar = (r, c, fillCol, strokeCol) => {
    const cx = (c + 0.5) * cs;
    const cy = (r + 0.5) * cs;
    const outerR = cs * 0.34;
    const innerR = outerR * 0.45;
    ctx.save();
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // ٤ ئەستێرە سەرەکییەکە و ٤ خانەی دەستپێک
  [[8, 2], [2, 6], [6, 12], [12, 8]].forEach(([r, c]) => {
    drawStar(r, c, 'rgba(245, 158, 11, 0.88)', '#78350f');
  });
  [[13, 6], [6, 1], [1, 8], [8, 13]].forEach(([r, c]) => {
    drawStar(r, c, 'rgba(255, 255, 255, 0.85)', 'rgba(15, 23, 42, 0.45)');
  });

  if (isArrowMode) {
    // ١. کێشانی ٤ تیرە لارە کورتبڕەکەی ناوەڕاست (Diagonal Shortcut Arrows)
    const drawFeatheredArrow = (x1, y1, x2, y2, color) => {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';

      // هێڵی سەرەکی تیرەکە
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // سەری تیرەکە
      const headLen = 16;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();

      // پەڕەکانی دواوەی تیرەکە (>>)
      [0, 10].forEach(offset => {
        const bx = x1 + offset * Math.cos(angle);
        const by = y1 + offset * Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(bx - 9 * Math.cos(angle - Math.PI / 4), by - 9 * Math.sin(angle - Math.PI / 4));
        ctx.lineTo(bx, by);
        ctx.lineTo(bx - 9 * Math.cos(angle + Math.PI / 4), by - 9 * Math.sin(angle + Math.PI / 4));
        ctx.stroke();
      });
      ctx.restore();
    };

    // ٤ تیری لاری دەوری سێگۆشەکەی ناوەڕاست ڕێک وەک وێنە و ڤیدیۆکەت
    const diagCoords = [
      { r1: 9.35, c1: 6.35, r2: 8.65, c2: 5.65 }, // خوارەوە-چەپ
      { r1: 6.35, c1: 5.65, r2: 5.65, c2: 6.35 }, // سەرەوە-چەپ
      { r1: 5.65, c1: 8.65, r2: 6.35, c2: 9.35 }, // سەرەوە-ڕاست
      { r1: 8.65, c1: 9.35, r2: 9.35, c2: 8.65 }  // خوارەوە-ڕاست
    ];
    diagCoords.forEach(d => {
      drawFeatheredArrow(d.c1 * cs, d.r1 * cs, d.c2 * cs, d.r2 * cs, '#1e293b');
    });

    // ٢. کێشانی ٤ تیری پێچەوانەی سەری باڵەکان (Curved U-Turn Arrows)
    const drawUTurnArrow = (r1, c1, ctrlR, ctrlC, r2, c2, col) => {
      const x1 = (c1 + 0.5) * cs, y1 = (r1 + 0.5) * cs;
      const cx = (ctrlC + 0.5) * cs, cy = (ctrlR + 0.5) * cs;
      const x2 = (c2 + 0.5) * cs, y2 = (r2 + 0.5) * cs;

      ctx.save();
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      const ang = Math.atan2(y2 - cy, x2 - cx);
      const headLen = 15;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(ang - Math.PI / 6), y2 - headLen * Math.sin(ang - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(ang + Math.PI / 6), y2 - headLen * Math.sin(ang + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // سەرەوە (سوور)، ڕاست (سەوز)، خوارەوە (زەرد)، چەپ (شین)
    drawUTurnArrow(1, 6, -0.15, 6.5, 1, 7, '#b91c1c');
    drawUTurnArrow(6, 13, 6.5, 15.15, 7, 13, '#15803d');
    drawUTurnArrow(13, 8, 15.15, 7.5, 13, 7, '#b45309');
    drawUTurnArrow(8, 1, 7.5, -0.15, 7, 1, '#0369a1');

    // ٣. ئایکۆنی مووشەک و زاری زیادە لەناو خانەکاندا
    ctx.font = `${Math.round(cs * 0.52)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    Object.keys(ARROW_MODE_ROCKETS).forEach(gIdx => {
      const [r, c] = LUDO_MAIN_PATH[Number(gIdx)];
      ctx.fillText('🚀', (c + 0.5) * cs, (r + 0.5) * cs);
    });
    ARROW_MODE_BONUS_DICE_CELLS.forEach(gIdx => {
      const [r, c] = LUDO_MAIN_PATH[gIdx];
      ctx.fillText('🎲', (c + 0.5) * cs, (r + 0.5) * cs);
    });
  }

  const tex = PIXI.Texture.from(canvas);
  ludoTextureCache.set(cacheKey, tex);
  return tex;
}

// ============================================================================
// ٤. دامەزراندنی PixiJS v7 لەسەر تەختە سەهۆڵییەکە (#ludoBoard)
// ============================================================================
function initLudoPixi() {
  const container = document.getElementById('ludoBoard');
  if (!container) return;

  bakeTokenTextures();

  if (!ludoPixiApp) {
    container.innerHTML = '';
    const w = container.clientWidth || 380;
    const h = container.clientHeight || w;

    ludoPixiApp = new PIXI.Application({
      width: w,
      height: h,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      powerPreference: 'high-performance'
    });

    container.appendChild(ludoPixiApp.view);

    boardOverlayLayer = new PIXI.Container();
    ringLayer = new PIXI.Container();
    shadowLayer = new PIXI.Container();
    tokenLayer = new PIXI.Container();
    fxLayer = new PIXI.Container();

    ludoPixiApp.stage.addChild(boardOverlayLayer, ringLayer, shadowLayer, tokenLayer, fxLayer);

    ludoPixiApp.ticker.maxFPS = 120;
    ludoPixiApp.ticker.add(() => {
      updateLudo120FPSTicker(ludoPixiApp.ticker.deltaMS);
    });

    window.addEventListener('resize', () => {
      if (!ludoPixiApp || !container) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight || nw;
      if (nw > 100 && nh > 100) {
        ludoPixiApp.renderer.resize(nw, nh);
        refreshBoardOverlay();
        renderLudoTokens();
      }
    });
  } else {
    const nw = container.clientWidth;
    const nh = container.clientHeight || nw;
    if (nw > 100 && nh > 100) {
      ludoPixiApp.renderer.resize(nw, nh);
    }
  }

  refreshBoardOverlay();
  renderLudoTokens();
}

function refreshBoardOverlay() {
  if (!ludoPixiApp || !boardOverlayLayer) return;
  boardOverlayLayer.removeChildren();
  const tex = bakeBoardOverlayTexture();
  const sp = new PIXI.Sprite(tex);
  sp.width = ludoPixiApp.screen.width;
  sp.height = ludoPixiApp.screen.height;
  boardOverlayLayer.addChild(sp);
}

function getCellMetrics() {
  if (!ludoPixiApp) return { cw: 26, ch: 26 };
  return {
    cw: ludoPixiApp.screen.width / 15,
    ch: ludoPixiApp.screen.height / 15
  };
}

function getGlobalTrackIndex(color, step) {
  const offset = LUDO_START_OFFSETS[color] || 0;
  return (step + offset) % 52;
}

function getStepPixelCoord(color, step, tokenIndex) {
  const { cw, ch } = getCellMetrics();

  if (step === -1) {
    const [sr, sc] = LUDO_BASE_SOCKETS[color][tokenIndex];
    return { x: (sc + 0.5) * cw, y: (sr + 0.5) * ch, key: `base_${color}_${tokenIndex}` };
  }

  if (step >= 56) {
    const homeOffsets = [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]];
    const [ox, oy] = homeOffsets[tokenIndex % 4];
    const centerTargets = {
      yellow: [8.15, 7.5],
      blue:   [7.5,  6.85],
      red:    [6.85, 7.5],
      green:  [7.5,  8.15]
    };
    const [cr, cc] = centerTargets[color] || [7.5, 7.5];
    return { x: (cc + ox) * cw, y: (cr + oy) * ch, key: `home_${color}_${tokenIndex}` };
  }

  if (step >= 51) {
    const hIdx = step - 51;
    const [hr, hc] = LUDO_HOME_PATHS[color][hIdx];
    return { x: (hc + 0.5) * cw, y: (hr + 0.5) * ch, key: `h_${color}_${hIdx}` };
  }

  const globalIdx = getGlobalTrackIndex(color, step);
  const [r, c] = LUDO_MAIN_PATH[globalIdx];
  return { x: (c + 0.5) * cw, y: (r + 0.5) * ch, key: `m_${globalIdx}` };
}

// دیاریکردنی نرخی ئەو زارەی ئێستا لە شریتی زارەکاندا هەڵبژێردراوە
function getActiveSelectedDieValue() {
  if (ludoState.diceQueue.length === 0) return null;
  if (ludoState.selectedQueueIdx < 0 || ludoState.selectedQueueIdx >= ludoState.diceQueue.length) {
    ludoState.selectedQueueIdx = 0;
  }
  return ludoState.diceQueue[ludoState.selectedQueueIdx];
}

function renderLudoTokens(hideTokenKey = null) {
  if (!ludoPixiApp) return;
  ringLayer.removeChildren();
  shadowLayer.removeChildren();
  tokenLayer.removeChildren();

  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);

  const activeDieVal = getActiveSelectedDieValue();
  const isMyTurnToMove = (
    !ludoState.isAnimating &&
    ludoState.phase === 'MOVING' &&
    ludoState.turn === ludoState.myColor &&
    activeDieVal !== null
  );

  const validMoves = isMyTurnToMove
    ? getValidLudoTokenIndices(ludoState.myColor, activeDieVal)
    : [];

  const cellGroups = {};
  ludoState.activeColors.forEach(col => {
    ludoState.tokens[col].forEach((step, idx) => {
      if (hideTokenKey === `${col}_${idx}`) return;
      const pos = getStepPixelCoord(col, step, idx);
      if (!cellGroups[pos.key]) cellGroups[pos.key] = [];
      cellGroups[pos.key].push({ col, idx, step, x: pos.x, y: pos.y });
    });
  });

  const stackOffsets = {
    1: [[0, 0]],
    2: [[-0.17, -0.1], [0.17, 0.1]],
    3: [[-0.19, -0.14], [0.19, -0.14], [0, 0.19]],
    4: [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]
  };

  Object.values(cellGroups).forEach(group => {
    const count = group.length;
    const scale = count > 1 ? 0.82 : 1;
    const offs = stackOffsets[Math.min(count, 4)];
   const sizeMult = (group[0].step === -1) ? 1.28 : 1.08;
    const tokSize = cs * sizeMult * scale;

    group.forEach((item, gIdx) => {
      const [ox, oy] = offs[gIdx % 4];
      const tx = item.x + ox * cw;
      const ty = item.y + oy * ch;
      const isMovable = (item.col === ludoState.myColor && validMoves.includes(item.idx));

      const inBase = (item.step === -1);
      const drawW = inBase ? cw * 1.54 : tokSize;
      const drawH = inBase ? ch * 1.54 : tokSize;

      if (isMovable) {
        const ring = new PIXI.Graphics();
        const ringR = inBase ? Math.max(cw, ch) * 0.78 : tokSize * 0.56;
        ring.lineStyle(3, 0xffffff, 0.95);
        ring.drawCircle(0, 0, ringR);
        ring.lineStyle(2.5, 0xfacc15, 0.92);
        ring.drawCircle(0, 0, ringR + 4);
        ring.position.set(tx, ty);
        ringLayer.addChild(ring);
      }

      const sh = new PIXI.Sprite(ludoTextureCache.get('token_shadow'));
      sh.anchor.set(0.5);
      sh.width = drawW * 0.96;
      sh.height = drawH * 0.96;
      sh.position.set(tx + 1.5, ty + 3.5);
      shadowLayer.addChild(sh);

      const sp = new PIXI.Sprite(ludoTextureCache.get(`token_${item.col}`));
      sp.anchor.set(0.5);
      sp.width = drawW;
      sp.height = drawH;
      sp.position.set(tx, ty);

      if (isMovable) {
        sp.eventMode = 'static';
        sp.cursor = 'pointer';
        sp.hitArea = new PIXI.Circle(0, 0, 95);
        sp.on('pointertap', () => executeLudoTokenMove(item.col, item.idx));
      }

      tokenLayer.addChild(sp);
    });

    if (count > 1 && group[0].step >= 0 && group[0].step < 56) {
      const badge = new PIXI.Container();
      badge.position.set(group[0].x + cw * 0.28, group[0].y - ch * 0.28);
      const bg = new PIXI.Graphics();
      bg.beginFill(0x0f172a, 0.92);
      bg.lineStyle(1.5, 0xfacc15, 1);
      bg.drawRoundedRect(-11, -8, 22, 16, 8);
      bg.endFill();
      const txt = new PIXI.Text(`×${count}`, {
        fontFamily: 'Vazirmatn, sans-serif',
        fontSize: 10,
        fontWeight: '900',
        fill: '#fde047'
      });
      txt.anchor.set(0.5);
      badge.addChild(bg, txt);
      tokenLayer.addChild(badge);
    }
  });
}

// بازدانی ٣ ڕەهەندی هەنگاو بە هەنگاو (120FPS)
function animateTokenHopPath(color, tokenIdx, fromStep, toStep, onDone) {
  if (!ludoPixiApp) {
    if (onDone) onDone();
    return;
  }

  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);
  const baseSize = cs * 1.08;
  const hideKey = `${color}_${tokenIdx}`;
  renderLudoTokens(hideKey);

  const waypoints = [];
  if (fromStep === -1 && toStep === 0) {
    waypoints.push(getStepPixelCoord(color, 0, tokenIdx));
  } else if (toStep > fromStep) {
    for (let s = fromStep + 1; s <= toStep; s++) {
      waypoints.push(getStepPixelCoord(color, s, tokenIdx));
    }
  } else {
    waypoints.push(getStepPixelCoord(color, toStep, tokenIdx));
  }

  const startPt = getStepPixelCoord(color, fromStep, tokenIdx);

  const flyShadow = new PIXI.Sprite(ludoTextureCache.get('token_shadow'));
  flyShadow.anchor.set(0.5);
  flyShadow.width = baseSize;
  flyShadow.height = baseSize;
  flyShadow.position.set(startPt.x + 1.5, startPt.y + 3.5);
  fxLayer.addChild(flyShadow);

  const flyToken = new PIXI.Sprite(ludoTextureCache.get(`token_${color}`));
  flyToken.anchor.set(0.5);
  flyToken.width = baseSize;
  flyToken.height = baseSize;
  flyToken.position.set(startPt.x, startPt.y);
  fxLayer.addChild(flyToken);

  let curX = startPt.x;
  let curY = startPt.y;

  const hopStep = (wIdx) => {
    if (wIdx >= waypoints.length) {
      flyShadow.destroy();
      flyToken.destroy();
      if (onDone) onDone();
      return;
    }

    const nextPt = waypoints[wIdx];
    const startX = curX;
    const startY = curY;
    const jumpHeight = fromStep === -1 ? cs * 0.95 : cs * 0.62;
    const duration = fromStep === -1 ? 180 : 125;

    playLudoSfx('hop');

    const driver = { t: 0 };
    addLudoTween({
      target: driver,
      from: { t: 0 },
      to: { t: 1 },
      duration: duration,
      ease: t => t,
      onUpdate: (raw) => {
        const arc = Math.sin(raw * Math.PI);
        const groundX = startX + (nextPt.x - startX) * raw;
        const groundY = startY + (nextPt.y - startY) * raw;

        flyToken.position.set(groundX, groundY - arc * jumpHeight);
        const scalePop = 1 + arc * 0.25;
        flyToken.width = baseSize * scalePop;
        flyToken.height = baseSize * scalePop;

        flyShadow.position.set(groundX + arc * 5, groundY + 4 + arc * 5);
        const shScale = 1 - arc * 0.35;
        flyShadow.width = baseSize * shScale;
        flyShadow.height = baseSize * shScale;
        flyShadow.alpha = 1 - arc * 0.45;
      },
      onComplete: () => {
        curX = nextPt.x;
        curY = nextPt.y;
        hopStep(wIdx + 1);
      }
    });
  };

  hopStep(0);
}

function animateCapturedTokenFlight(color, tokenIdx, fromStep, onDone) {
  if (!ludoPixiApp) {
    if (onDone) onDone();
    return;
  }
  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);
  const baseSize = cs * 0.92;
  const startPt = getStepPixelCoord(color, fromStep, tokenIdx);
  const endPt = getStepPixelCoord(color, -1, tokenIdx);

  const flyToken = new PIXI.Sprite(ludoTextureCache.get(`token_${color}`));
  flyToken.anchor.set(0.5);
  flyToken.width = baseSize;
  flyToken.height = baseSize;
  flyToken.position.set(startPt.x, startPt.y);
  fxLayer.addChild(flyToken);

  const driver = { t: 0 };
  addLudoTween({
    target: driver,
    from: { t: 0 },
    to: { t: 1 },
    duration: 330,
    ease: t => 1 - Math.pow(1 - t, 2),
    onUpdate: (raw) => {
      const arc = Math.sin(raw * Math.PI);
      const gx = startPt.x + (endPt.x - startPt.x) * raw;
      const gy = startPt.y + (endPt.y - startPt.y) * raw - arc * cs * 1.6;
      flyToken.position.set(gx, gy);
      flyToken.rotation = raw * Math.PI * 4;
    },
    onComplete: () => {
      flyToken.destroy();
      if (onDone) onDone();
    }
  });
}

function spawnGoldBurst(x, y) {
  if (!ludoPixiApp || !fxLayer) return;
  for (let i = 0; i < 18; i++) {
    const p = new PIXI.Graphics();
    p.beginFill(i % 2 === 0 ? 0xfacc15 : 0x38bdf8, 1);
    p.drawCircle(0, 0, 3.5);
    p.endFill();
    p.position.set(x, y);
    fxLayer.addChild(p);

    const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
    const dist = 24 + Math.random() * 38;
    addLudoTween({
      target: p,
      from: { x: x, y: y, alpha: 1 },
      to: { x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist, alpha: 0 },
      duration: 420,
      onComplete: () => p.destroy()
    });
  }
}

// ============================================================================
// ٥. یاساکانی Yalla Ludo: کۆکردنەوەی زاری ٦ + سووتانی ٣ شەش + ٢ ئەڵماس
// ============================================================================
function startLudoTurnTimer() {
  clearInterval(ludoTurnInterval);
  ludoState.turnTimerSec = 15;
  updateTimerPills();

  ludoTurnInterval = setInterval(() => {
    if (ludoState.winner) {
      clearInterval(ludoTurnInterval);
      return;
    }
    if (ludoState.isAnimating) return;

    ludoState.turnTimerSec = Math.max(0, ludoState.turnTimerSec - 1);
    updateTimerPills();

    if (ludoState.turnTimerSec === 0 && ludoState.turn === ludoState.myColor) {
      if (ludoState.phase === 'BURN_DECISION') {
        skipBurnedThreeSixes();
      } else if (ludoState.phase === 'ROLLING') {
        rollLudoDice();
      } else if (ludoState.phase === 'MOVING') {
        autoPlayNextQueuedDie(ludoState.myColor);
      }
    }
  }, 1000);
}

function updateTimerPills() {
  const myT = document.getElementById('ludoMyTimer');
  const oppT = document.getElementById('ludoOppTimer');
  const isMyTurn = (ludoState.turn === ludoState.myColor);
  if (myT) {
    myT.textContent = isMyTurn ? `${ludoState.turnTimerSec}s` : '--';
    myT.style.opacity = isMyTurn ? '1' : '0.45';
  }
  if (oppT) {
    oppT.textContent = !isMyTurn ? `${ludoState.turnTimerSec}s` : '--';
    oppT.style.opacity = !isMyTurn ? '1' : '0.45';
  }
}

// پشکنینی ئایا ڕێڕەوەکە بە دیواری مۆدی مامۆستا داخراوە یان نا
function isPathBlockedInMasterMode(color, fromStep, toStep) {
  if (ludoState.style !== 'master' || fromStep < 0) return false;
  for (let s = fromStep + 1; s <= Math.min(toStep, 50); s++) {
    const gIdx = getGlobalTrackIndex(color, s);
    if (LUDO_SAFE_INDICES.includes(gIdx)) continue;
    for (const oppCol of ludoState.activeColors) {
      if (oppCol === color) continue;
      const countHere = ludoState.tokens[oppCol].filter(
        os => os >= 0 && os <= 50 && getGlobalTrackIndex(oppCol, os) === gIdx
      ).length;
      if (countHere >= 2) return true;
    }
  }
  return false;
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
        // لە مۆدی مامۆستادا پێش چوونە ناو ڕێڕەوی تاج دەبێت لانیکەم ١ داشت کوشتبێت
        if (ludoState.style === 'master' && nextStep >= 51 && !ludoState.hasCaptured[color]) {
          return;
        }
        if (isPathBlockedInMasterMode(color, step, nextStep)) {
          return;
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

// کاتێک یاریزان کلیک لە زارێکی ناو شریتە کۆبووەوەکە دەکات (بۆ نموونە لە نێوان 6 و 6 و 2)
function selectQueuedDieChip(qIdx) {
  if (ludoState.turn !== ludoState.myColor || ludoState.phase !== 'MOVING' || ludoState.isAnimating) return;
  if (qIdx >= 0 && qIdx < ludoState.diceQueue.length) {
    ludoState.selectedQueueIdx = qIdx;
    renderDiceQueueTrays();
    renderLudoTokens();
    const val = ludoState.diceQueue[qIdx];
    updateLudoHUD(`زاری (${val}) دیاریکرا — کلیک لە داشێک بکە`);
  }
}

function renderDiceQueueTrays() {
  const myTray = document.getElementById('ludoMyQueueTray');
  const oppTray = document.getElementById('ludoOppQueueTray');
  const isMyTurn = (ludoState.turn === ludoState.myColor);

  if (myTray) {
    if (!isMyTurn || ludoState.diceQueue.length === 0) {
      myTray.innerHTML = '';
    } else {
      myTray.innerHTML = ludoState.diceQueue.map((val, idx) => {
        const isActive = (ludoState.phase === 'MOVING' && idx === ludoState.selectedQueueIdx);
        return `<button class="queued-die-chip ${isActive ? 'active-die' : ''}" onclick="selectQueuedDieChip(${idx})">${val}</button>`;
      }).join('');
    }
  }

  if (oppTray) {
    if (isMyTurn || ludoState.diceQueue.length === 0) {
      oppTray.innerHTML = '';
    } else {
      oppTray.innerHTML = ludoState.diceQueue.map((val, idx) => {
        const isActive = (idx === ludoState.selectedQueueIdx);
        return `<span class="queued-die-chip ${isActive ? 'active-die' : ''}">${val}</span>`;
      }).join('');
    }
  }
}

function rollLudoDice() {
  if (ludoState.isAnimating || ludoState.winner) return;
  if (ludoState.turn !== ludoState.myColor) return;
  if (ludoState.phase !== 'ROLLING') return;

  performDiceRollAnimation(ludoState.myColor);
}

// زاری جادوویی (هەڵبژاردنی ژمارەی دڵخواز ١ تا ٦)
function useMagicDiceNumber(chosenNum) {
  document.getElementById('magicDicePicker')?.classList.add('hidden');
  if (ludoState.isAnimating || ludoState.winner) return;
  if (ludoState.turn !== ludoState.myColor || ludoState.phase !== 'ROLLING') return;
  const val = Math.max(1, Math.min(6, Number(chosenNum) || 6));
  performDiceRollAnimation(ludoState.myColor, val);
}

function performDiceRollAnimation(color, forcedVal = null) {
  ludoState.isAnimating = true;
  playLudoSfx('dice');

  const isMyColor = (color === ludoState.myColor);
  const diceBox = document.getElementById(isMyColor ? 'ludoDiceBox' : 'ludoOppDiceBox');
  if (diceBox) {
    diceBox.classList.add('dice-rolling');
    setTimeout(() => diceBox.classList.remove('dice-rolling'), 340);
  }

  setTimeout(() => {
    let val = forcedVal;
    if (!val) {
      const allInBase = ludoState.tokens[color].every(s => s === -1);
      val = Math.floor(Math.random() * 6) + 1;
      if (allInBase && val !== 6 && Math.random() < 0.30) val = 6;
    }

    ludoState.diceValue = val;
    ludoState.diceQueue.push(val);
    ludoState.isAnimating = false;

    // هاوکاتکردن لەگەڵ ئۆنڵاین
    if (isLudoOnline && color === ludoState.myColor && !forcedVal && ludoRoomRef) {
      ludoServerSeq++;
      ludoLastSeq = ludoServerSeq;
      ludoRoomRef.update({
        turn: ludoState.turn,
        diceValue: val,
        diceQueue: ludoState.diceQueue,
        seq: ludoServerSeq,
        lastAction: { type: 'roll', by: ludoMySeat, val: val }
      });
    }

    // =========================================================================
    // یاسای ڕەسەنی Yalla Ludo: ئەگەر ٦ هات، ڕاستەوخۆ ناجوڵێت!
    // =========================================================================
    if (val === 6) {
      playLudoSfx('six');
      ludoState.consecutiveSixes++;

      // ئەگەر ٣ جار لەسەریەک ٦ هات -> دەسووتێت تەنها ئەگەر بە ٢ ئەڵماس هەڵیبدەیتەوە!
      if (ludoState.consecutiveSixes >= 3) {
        playLudoSfx('burn');
        renderDiceQueueTrays();

        if (color === ludoState.myColor) {
          ludoState.phase = 'BURN_DECISION';
          ludoState.turnTimerSec = 12;
          document.getElementById('threeSixBurnBanner')?.classList.remove('hidden');
          document.getElementById('ludoRerollBtn')?.classList.add('burn-alert');
          updateLudoHUD('🔥 ٣ شەش هات! دوگمەی (2 💎) دابگرە بۆ هەڵدانەوە');

          clearTimeout(burnDecisionTimeout);
          burnDecisionTimeout = setTimeout(() => {
            if (ludoState.phase === 'BURN_DECISION') {
              skipBurnedThreeSixes();
            }
          }, 11500);
        } else {
          updateLudoHUD('🔥 ٣ شەشی لەسەریەک بۆ بەرامبەر! نۆرەی سووتا');
          setTimeout(passLudoTurn, 1100);
        }
        return;
      }

      // هێشتا ١ یان ٢ شەش هاتووە -> زارەکە کۆدەبێتەوە و دەبێت دووبارە زار هەڵبدەیتەوە!
      ludoState.phase = 'ROLLING';
      ludoState.diceRolled = false;
      startLudoTurnTimer();
      renderDiceQueueTrays();
      updateLudoHUD(
        color === ludoState.myColor
          ? `ژمارە ٦ هات! (${ludoState.diceQueue.join(' + ')}) — دووبارە زار هەڵبدەرەوە 🎲`
          : `بەرامبەر ٦ی هێنا — دووبارە زار هەڵدەداتەوە...`
      );
      renderLudoTokens();

      if (color !== ludoState.myColor && ludoState.mode === 'bot') {
        setTimeout(() => performDiceRollAnimation(color), 700);
      }
      return;
    }

    // =========================================================================
    // ژمارەیەکی تر هات (١ تا ٥) -> کۆتایی هەڵدانی زار و دەستپێکی جووڵە بە هەموو زارەکان!
    // =========================================================================
    ludoState.consecutiveSixes = 0;
    ludoState.phase = 'MOVING';
    ludoState.diceRolled = true;
    ludoState.selectedQueueIdx = 0;

    // هەڵبژاردنی یەکەم زار لە لیستەکەدا کە جووڵەی هەبێت
    for (let i = 0; i < ludoState.diceQueue.length; i++) {
      if (getValidLudoTokenIndices(color, ludoState.diceQueue[i]).length > 0) {
        ludoState.selectedQueueIdx = i;
        break;
      }
    }

    renderDiceQueueTrays();
    renderLudoTokens();

    if (!hasAnyValidMoveForQueue(color)) {
      updateLudoHUD(`ژمارە (${ludoState.diceQueue.join(' + ')}) هات — هیچ جووڵەیەک نییە`);
      if (!isLudoOnline || color === ludoState.myColor) {
        setTimeout(passLudoTurn, 950);
      }
      return;
    }

    const qText = ludoState.diceQueue.join(' + ');
    updateLudoHUD(
      color === ludoState.myColor
        ? `زارەکانت (${qText}) ئامادەن — داشەکەت بجووڵێنە`
        : `بەرامبەر یاری بە (${qText}) دەکات...`
    );

    if (color === ludoState.myColor) {
      checkAutoMoveForHuman(color);
    } else if (ludoState.mode === 'bot') {
      setTimeout(() => autoPlayNextQueuedDie(color), 580);
    }
  }, 340);
}

// پاشەکەوتکردن و کەمکردنەوەی ئەڵماس لە جزدان و Firebase
function deductPlayerDiamonds(amount) {
  let curDia = Number(localStorage.getItem('yk_diamonds') || localStorage.getItem('yk_player_diamonds') || 0);
  if (window.YariWallet) {
    if (typeof YariWallet.getBalance === 'function') {
      const b = YariWallet.getBalance();
      if (b && b.diamonds !== undefined) curDia = Number(b.diamonds);
    } else if (YariWallet.diamonds !== undefined) {
      curDia = Number(YariWallet.diamonds);
    }
  }

  if (curDia < amount) return false;

  const nextDia = curDia - amount;
  localStorage.setItem('yk_diamonds', String(nextDia));
  localStorage.setItem('yk_player_diamonds', String(nextDia));

  if (window.YariWallet) {
    if (typeof YariWallet.spendDiamonds === 'function') {
      YariWallet.spendDiamonds(amount);
    } else if (typeof YariWallet.addDiamonds === 'function') {
      YariWallet.addDiamonds(-amount);
    } else {
      YariWallet.diamonds = nextDia;
    }
  }

  const uid = localStorage.getItem('yk_player_uid');
  const db = window.ykDB || (window.firebase && firebase.apps && firebase.apps.length ? firebase.database() : null);
  if (db && uid) {
    db.ref(`players/${uid}/diamonds`).set(nextDia);
  }
  return true;
}

// دوگمەی بازنەیی (2 💎) لە خوارەوەی تەختە سەهۆڵییەکە بۆ هەڵدانەوەی شەشی سێیەم یان زاری کۆتایی
function useTwoDiamondsReroll() {
  if (ludoState.turn !== ludoState.myColor || ludoState.isAnimating || ludoState.winner) return;

  // ١. حاڵەتی ڕزگارکردنی ٣ شەشی سووتاو بە ٢ ئەڵماس
  if (ludoState.phase === 'BURN_DECISION') {
    if (!deductPlayerDiamonds(2)) {
      if (typeof openLudoInfoModal === 'function') {
        openLudoInfoModal('💎 ئەڵماست بەش ناکات', 'بۆ هەڵدانەوەی زاری سێیەم و نەفەوتانی شەشەکانت پێویستت بە ٢ ئەڵماس هەیە!');
      }
      return;
    }

    clearTimeout(burnDecisionTimeout);
    document.getElementById('threeSixBurnBanner')?.classList.add('hidden');
    document.getElementById('ludoRerollBtn')?.classList.remove('burn-alert');

    // سڕینەوەی شەشی سێیەم و هەڵدانەوەی زارێکی نوێی پاک (١ تا ٥) تا نەسووتێتەوە!
    ludoState.diceQueue.pop();
    ludoState.consecutiveSixes = 2;
    ludoState.phase = 'ROLLING';
    ludoState.diceRolled = false;
    renderDiceQueueTrays();
    updateLudoHUD('💎 ٢ ئەڵماس درا! زاری سێیەم هەڵدەدرێتەوە...');

    const safeVal = Math.floor(Math.random() * 5) + 1;
    performDiceRollAnimation(ludoState.myColor, safeVal);
    return;
  }

  // ٢. حاڵەتی هەڵدانەوەی دوایین زار پێش جووڵە بە ٢ ئەڵماس
  if (ludoState.phase === 'MOVING' && ludoState.diceQueue.length > 0) {
    if (!deductPlayerDiamonds(2)) {
      if (typeof openLudoInfoModal === 'function') {
        openLudoInfoModal('💎 ئەڵماست بەش ناکات', 'بۆ دووبارە هەڵدانەوەی زارەکەت پێویستت بە ٢ ئەڵماس هەیە!');
      }
      return;
    }

    ludoState.diceQueue.pop();
    ludoState.phase = 'ROLLING';
    ludoState.diceRolled = false;
    renderDiceQueueTrays();
    updateLudoHUD('💎 ٢ ئەڵماس درا! زارەکە هەڵدەدرێتەوە...');
    performDiceRollAnimation(ludoState.myColor);
  }
}

function skipBurnedThreeSixes() {
  clearTimeout(burnDecisionTimeout);
  document.getElementById('threeSixBurnBanner')?.classList.add('hidden');
  document.getElementById('ludoRerollBtn')?.classList.remove('burn-alert');
  ludoState.diceQueue = [];
  ludoState.consecutiveSixes = 0;
  renderDiceQueueTrays();
  updateLudoHUD('٣ شەشی لەسەریەک سووتا — نۆرە دەگۆڕێت');
  setTimeout(passLudoTurn, 450);
}

// ئەگەر تەنها یەک جۆر جووڵە بەردەست بوو و یەک زار مابوو، خۆکارانە دەیجووڵێنێت
function checkAutoMoveForHuman(color) {
  if (ludoState.diceQueue.length === 1) {
    const val = ludoState.diceQueue[0];
    const valid = getValidLudoTokenIndices(color, val);
    const uniqueSteps = new Set(valid.map(i => ludoState.tokens[color][i]));
    if (valid.length === 1 || (valid.length > 1 && uniqueSteps.size === 1)) {
      ludoState.selectedQueueIdx = 0;
      setTimeout(() => executeLudoTokenMove(color, valid[0]), 260);
    }
  }
}

// زیرەکی دەستکرد (Bot AI) بۆ یاریپێکردنی هەموو زارە کۆبووەوەکان یەک لەدوای یەک
function autoPlayNextQueuedDie(color) {
  if (ludoState.winner || ludoState.isAnimating) return;
  if (ludoState.diceQueue.length === 0) {
    finishOrContinueTurn(color);
    return;
  }

  let bestQueueIdx = -1;
  let bestTokenIdx = -1;
  let bestScore = -99999;

  ludoState.diceQueue.forEach((diceVal, qIdx) => {
    const validTokens = getValidLudoTokenIndices(color, diceVal);
    validTokens.forEach(tIdx => {
      const curStep = ludoState.tokens[color][tIdx];
      const nextStep = curStep === -1 ? 0 : curStep + diceVal;
      let score = nextStep * 1.3;

      if (nextStep === 56) score += 220;
      if (curStep === -1 && diceVal === 6) score += 130;

      if (nextStep >= 0 && nextStep <= 50) {
        const myGlobal = getGlobalTrackIndex(color, nextStep);
        if (LUDO_SAFE_INDICES.includes(myGlobal)) {
          score += 55;
        } else {
          ludoState.activeColors.forEach(oppCol => {
            if (oppCol === color) return;
            const oppHere = ludoState.tokens[oppCol].filter(
              os => os >= 0 && os <= 50 && getGlobalTrackIndex(oppCol, os) === myGlobal
            );
            if (oppHere.length === 1) score += 260;
          });
        }

        if (ludoState.style === 'arrow') {
          if (ARROW_MODE_SHORTCUTS[myGlobal] || ARROW_MODE_ROCKETS[myGlobal]) score += 90;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestQueueIdx = qIdx;
        bestTokenIdx = tIdx;
      }
    });
  });

  if (bestQueueIdx === -1 || bestTokenIdx === -1) {
    ludoState.diceQueue = [];
    renderDiceQueueTrays();
    finishOrContinueTurn(color);
    return;
  }

  ludoState.selectedQueueIdx = bestQueueIdx;
  renderDiceQueueTrays();
  executeLudoTokenMove(color, bestTokenIdx);
}

// جێبەجێکردنی جووڵەی داش بە زاری دیاریکراو + کارلێکی تیرەکان لە Arrow Mode
function executeLudoTokenMove(color, tokenIdx) {
  if (ludoState.isAnimating || ludoState.phase !== 'MOVING' || ludoState.winner) return;

  let diceVal = getActiveSelectedDieValue();
  let validMoves = getValidLudoTokenIndices(color, diceVal);

  // ئەگەر بە زاری دیاریکراو ئەم داشە نەجووڵا، بزانە بە زارێکی تری ناو شریتەکە دەجووڵێت
  if (!validMoves.includes(tokenIdx)) {
    const altIdx = ludoState.diceQueue.findIndex(v => getValidLudoTokenIndices(color, v).includes(tokenIdx));
    if (altIdx !== -1) {
      ludoState.selectedQueueIdx = altIdx;
      diceVal = ludoState.diceQueue[altIdx];
      validMoves = getValidLudoTokenIndices(color, diceVal);
    } else {
      return;
    }
  }

  ludoState.isAnimating = true;
  // لابردنی ئەو زارەی بەکارهێنرا لە شریتی زارە کۆبووەوەکان
  ludoState.diceQueue.splice(ludoState.selectedQueueIdx, 1);
  ludoState.selectedQueueIdx = 0;
  renderDiceQueueTrays();

  const fromStep = ludoState.tokens[color][tokenIdx];
  const primaryToStep = fromStep === -1 ? 0 : fromStep + diceVal;

  animateTokenHopPath(color, tokenIdx, fromStep, primaryToStep, () => {
    ludoState.tokens[color][tokenIdx] = primaryToStep;

    // پشکنینی تیرەکان و مووشەکەکان لە مۆدی تیردا (Arrow Mode)
    checkArrowModeSpecialTile(color, tokenIdx, primaryToStep, (finalStep) => {
      ludoState.tokens[color][tokenIdx] = finalStep;
      let capturedInfo = null;

      // ١. گەیشتن بە تاجی ناوەڕاست (Home = 56) -> زارێکی زیادە دەبەخشێت
      if (finalStep === 56) {
        playLudoSfx('home');
        ludoState.bonusRolls++;
        const pt = getStepPixelCoord(color, 56, tokenIdx);
        spawnGoldBurst(pt.x, pt.y);
      }

      // ٢. پشکنینی خواردنی داشی ڕکابەر (Capture) -> زارێکی زیادە دەبەخشێت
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
        renderLudoTokens();

        // مەرجی بردنەوە (لە مۆدی خێرادا ١ تاج، لە مۆدەکانی تردا ٤ تاج)
        const targetCrowns = ludoState.style === 'quick' ? 1 : 4;
        const homeCount = ludoState.tokens[color].filter(s => s === 56).length;

        if (homeCount >= targetCrowns) {
          ludoState.winner = color;
          clearInterval(ludoTurnInterval);
          const iWon = (color === ludoState.myColor);
          updateLudoHUD(iWon ? '🏆 پیرۆزە پاڵەوان! یارییەکەت بردەوە!' : 'کۆتایی یاری!');

          if (isLudoOnline && color === ludoState.myColor) {
            pushOnlineLudoMoveState(color, tokenIdx, fromStep, finalStep, capturedInfo);
          }
          showLudoWinModal(iWon);
          return;
        }

        if (isLudoOnline && color === ludoState.myColor) {
          pushOnlineLudoMoveState(color, tokenIdx, fromStep, finalStep, capturedInfo);
        }

        finishOrContinueTurn(color);
      };

      if (capturedInfo) {
        animateCapturedTokenFlight(capturedInfo.oppColor, capturedInfo.idx, capturedInfo.fromStep, finalizeStep);
      } else {
        finalizeStep();
      }
    });
  });
}

// کارلێکی تیرە کورتبڕەکان، تیری U-Turn، مووشەک و زاری زیادە لە Arrow Mode
function checkArrowModeSpecialTile(color, tokenIdx, currentStep, callback) {
  if (ludoState.style !== 'arrow' || currentStep < 0 || currentStep > 50) {
    callback(currentStep);
    return;
  }

  const gIdx = getGlobalTrackIndex(color, currentStep);

  // ١. خانەی زاری زیادە
  if (ARROW_MODE_BONUS_DICE_CELLS.includes(gIdx)) {
    playLudoSfx('six');
    ludoState.bonusRolls++;
  }

  // ٢. تیری U-Turn لە سەری هەر ٤ باڵەکە (هەنگاوی ٤٨ دەباتە ناو ڕێڕەوی تاج ٥١)
  const uturn = ARROW_MODE_UTURNS.find(u => u.globalIdx === gIdx);
  if (uturn) {
    const jumpSteps = (uturn.owner === color && currentStep === 48) ? 3 : 2;
    const nextStep = Math.min(56, currentStep + jumpSteps);
    if (nextStep > currentStep) {
      playLudoSfx('arrow');
      updateLudoHUD('🏹 تیری پێچەوانە! بازدانی خێرا');
      animateTokenHopPath(color, tokenIdx, currentStep, nextStep, () => callback(nextStep));
      return;
    }
  }

  // ٣. ٤ تیرە کورتبڕە لارەکەی ناوەڕاست (+٢ هەنگاو بازدان بەسەر گۆشەکەدا)
  if (ARROW_MODE_SHORTCUTS[gIdx]) {
    const bonusSteps = ARROW_MODE_SHORTCUTS[gIdx].steps;
    const nextStep = Math.min(50, currentStep + bonusSteps);
    if (nextStep > currentStep) {
      playLudoSfx('arrow');
      updateLudoHUD('🏹 تیری کورتبڕ! بازدانی خێرا');
      animateTokenHopPath(color, tokenIdx, currentStep, nextStep, () => callback(nextStep));
      return;
    }
  }

  // ٤. خانەی مووشەک (+٤ هەنگاو بۆ پێشەوە)
  if (ARROW_MODE_ROCKETS[gIdx]) {
    const boost = ARROW_MODE_ROCKETS[gIdx];
    const nextStep = Math.min(50, currentStep + boost);
    if (nextStep > currentStep) {
      playLudoSfx('arrow');
      updateLudoHUD('🚀 مووشەکی خێرا! +٤ هەنگاو');
      animateTokenHopPath(color, tokenIdx, currentStep, nextStep, () => callback(nextStep));
      return;
    }
  }

  callback(currentStep);
}

// بڕیاردان لەسەر بەردەوامبوون بە زارەکانی ناو شریتەکە یان زاری زیادە یان گۆڕینی نۆرە
function finishOrContinueTurn(color) {
  // ١. ئەگەر هێشتا زار لە شریتی زارە کۆبووەوەکاندا (Dice Queue) مابێت:
  if (ludoState.diceQueue.length > 0) {
    if (hasAnyValidMoveForQueue(color)) {
      ludoState.phase = 'MOVING';
      for (let i = 0; i < ludoState.diceQueue.length; i++) {
        if (getValidLudoTokenIndices(color, ludoState.diceQueue[i]).length > 0) {
          ludoState.selectedQueueIdx = i;
          break;
        }
      }
      renderDiceQueueTrays();
      renderLudoTokens();
      const remTxt = ludoState.diceQueue.join(' + ');
      updateLudoHUD(
        color === ludoState.myColor
          ? `زاری ماوە (${remTxt}) — داشەکەت بجووڵێنە`
          : `بەرامبەر زاری ماوەی (${remTxt}) دەجووڵێنێت...`
      );

      if (color === ludoState.myColor) {
        checkAutoMoveForHuman(color);
      } else if (ludoState.mode === 'bot') {
        setTimeout(() => autoPlayNextQueuedDie(color), 500);
      }
      return;
    } else {
      ludoState.diceQueue = [];
      renderDiceQueueTrays();
    }
  }

  // ٢. ئەگەر زاری زیادە (Bonus Roll بەهۆی کوشتن یان چوونە تاج) بەدەستهاتبێت:
  if (ludoState.bonusRolls > 0) {
    ludoState.bonusRolls--;
    ludoState.phase = 'ROLLING';
    ludoState.diceRolled = false;
    ludoState.diceValue = null;
    startLudoTurnTimer();
    renderDiceQueueTrays();
    updateLudoHUD(
      color === ludoState.myColor
        ? '🎁 زاری زیادەت وەرگرت! دووبارە زار هەڵبدە 🎲'
        : 'بەرامبەر زاری زیادەی وەرگرت...'
    );
    renderLudoTokens();

    if (color !== ludoState.myColor && ludoState.mode === 'bot') {
      setTimeout(() => performDiceRollAnimation(color), 700);
    }
    return;
  }

  // ٣. ئەگەر هیچ زارێک نەمابوو، نۆرە دەچێتە سەر یاریزانی دواتر
  passLudoTurn();
}

function passLudoTurn() {
  clearTimeout(burnDecisionTimeout);
  document.getElementById('threeSixBurnBanner')?.classList.add('hidden');
  document.getElementById('ludoRerollBtn')?.classList.remove('burn-alert');

  const curIdx = ludoState.activeColors.indexOf(ludoState.turn);
  const nextIdx = (curIdx + 1) % ludoState.activeColors.length;
  ludoState.turn = ludoState.activeColors[nextIdx];

  ludoState.phase = 'ROLLING';
  ludoState.diceValue = null;
  ludoState.diceQueue = [];
  ludoState.selectedQueueIdx = 0;
  ludoState.consecutiveSixes = 0;
  ludoState.bonusRolls = 0;
  ludoState.diceRolled = false;

  startLudoTurnTimer();
  renderDiceQueueTrays();

  updateLudoHUD(
    ludoState.turn === ludoState.myColor
      ? 'نۆرەی تۆیە — زارەکە هەڵبدە 🎲'
      : `نۆرەی ${getColorKurdishName(ludoState.turn)}ـە...`
  );
  renderLudoTokens();

  if (isLudoOnline && ludoRoomRef) {
    ludoServerSeq++;
    ludoLastSeq = ludoServerSeq;
    ludoRoomRef.set({
      turn: ludoState.turn,
      diceValue: null,
      diceQueue: [],
      diceRolled: false,
      tokens: ludoState.tokens,
      winner: ludoState.winner || null,
      seq: ludoServerSeq,
      lastAction: { type: 'pass', by: ludoMySeat }
    });
  }

  if (ludoState.mode === 'bot' && ludoState.turn !== ludoState.myColor && !ludoState.winner) {
    setTimeout(() => performDiceRollAnimation(ludoState.turn), 680);
  }
}

function getColorKurdishName(col) {
  const names = {
    yellow: 'زەرد',
    blue:   'شین',
    red:    'سوور',
    green:  'سەوز'
  };
  return names[col] || col;
}

// ============================================================================
// ٦. ڕووکاری زاری ٣ ڕەهەندی، پانێڵی یاریزانەکان، و خەڵاتی بردنەوە
// ============================================================================
function get3DDicePipHTML(val, isTurnArrow = false) {
  const pipPositions = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };
  const active = pipPositions[val] || [];
  let gridHTML = '<div style="display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:36px;height:36px;padding:3px;gap:2px;">';
  for (let i = 0; i < 9; i++) {
    if (active.includes(i)) {
      const col = (val === 1 || val === 6) ? '#dc2626' : '#0f172a';
      const sz = val === 1 ? '10px' : '7.5px';
      gridHTML += `<span style="width:${sz};height:${sz};border-radius:999px;background:${col};margin:auto;box-shadow:inset 0 1px 1px rgba(255,255,255,0.4);"></span>`;
    } else {
      gridHTML += '<span></span>';
    }
  }
  gridHTML += '</div>';

  const arrowHTML = isTurnArrow
    ? `<span style="position:absolute;top:-22px;left:50%;transform:translateX(-50%);font-size:17px;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.85));">⬇️</span>`
    : '';

  return `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:100%;">${arrowHTML}${gridHTML}</div>`;
}

function updateLudoHUD(statusMsg) {
  const isMyTurn = (ludoState.turn === ludoState.myColor);
  const myCol = ludoState.myColor;
  const oppCol = isMyTurn ? (ludoState.activeColors.find(c => c !== myCol) || 'red') : ludoState.turn;
  const targetCrowns = ludoState.style === 'quick' ? 1 : 4;

  const turnBadge = document.getElementById('ludoTurnBadge');
  if (turnBadge) {
    const colLabel = getColorKurdishName(ludoState.turn);
    turnBadge.textContent = isMyTurn
      ? `نۆرەی تۆیە (${colLabel})`
      : `نۆرەی ${isLudoOnline ? ludoOppDisplayName : 'ڕکابەر'} (${colLabel})`;
  }

  const stText = document.getElementById('ludoStatusText');
  if (stText && statusMsg) stText.textContent = statusMsg;

  const myHome = ludoState.tokens[myCol].filter(s => s === 56).length;
  const oppHome = ludoState.tokens[oppCol].filter(s => s === 56).length;
  const myCrownsEl = document.getElementById('ludoMyCrowns');
  const oppCrownsEl = document.getElementById('ludoOppCrowns');
  if (myCrownsEl) myCrownsEl.textContent = `${myHome}/${targetCrowns} 👑`;
  if (oppCrownsEl) oppCrownsEl.textContent = `تاج: ${oppHome}/${targetCrowns} 👑`;

  const panelMe = document.getElementById('ludoPanelMe');
  const panelOpp = document.getElementById('ludoPanelOpp');
  if (panelMe) panelMe.classList.toggle('panel-active-turn', isMyTurn);
  if (panelOpp) panelOpp.classList.toggle('panel-active-turn', !isMyTurn);

  const myDiceBox = document.getElementById('ludoDiceBox');
  const oppDiceBox = document.getElementById('ludoOppDiceBox');

  if (myDiceBox) {
    const canRollNow = (isMyTurn && ludoState.phase === 'ROLLING');
    const displayVal = isMyTurn && ludoState.diceValue ? ludoState.diceValue : 6;
    myDiceBox.innerHTML = get3DDicePipHTML(displayVal, canRollNow);
    myDiceBox.style.opacity = isMyTurn ? '1' : '0.5';
    myDiceBox.classList.toggle('dice-ready-glow', canRollNow);
  }

  if (oppDiceBox) {
    if (!isMyTurn && ludoState.diceValue) {
      oppDiceBox.innerHTML = get3DDicePipHTML(ludoState.diceValue, false);
    } else {
      oppDiceBox.innerHTML = '🎲';
    }
    oppDiceBox.style.opacity = !isMyTurn ? '1' : '0.55';
  }
}

function showSpeechBubble(targetId, text) {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function sendLudoQuickReaction(txt) {
  showSpeechBubble('ludoMyBubble', txt);
  playLudoSfx('hop');
  if (isLudoOnline && ludoRoomRef) {
    ludoServerSeq++;
    ludoLastSeq = ludoServerSeq;
    ludoRoomRef.update({
      seq: ludoServerSeq,
      lastAction: { type: 'reaction', by: ludoMySeat, text: txt }
    });
  }
}

function awardMatchGoldPrize(iWon) {
  const bet = Number(ludoState.betAmount) || 500;
  if (!iWon) return 0;

  const prize = bet * ludoState.activeColors.length;
  let curGold = Number(localStorage.getItem('yk_gold') || localStorage.getItem('yk_player_gold') || 0);
  if (window.YariWallet && YariWallet.gold !== undefined) {
    curGold = Number(YariWallet.gold);
  }
  const nextGold = curGold + prize;
  localStorage.setItem('yk_gold', String(nextGold));
  localStorage.setItem('yk_player_gold', String(nextGold));

  if (window.YariWallet) {
    if (typeof YariWallet.addGold === 'function') {
      YariWallet.addGold(prize);
    } else {
      YariWallet.gold = nextGold;
    }
  }

  const uid = localStorage.getItem('yk_player_uid');
  const db = window.ykDB || (window.firebase && firebase.apps && firebase.apps.length ? firebase.database() : null);
  if (db && uid) {
    db.ref(`players/${uid}/gold`).set(nextGold);
  }
  return prize;
}

function showLudoWinModal(iWon) {
  const modal = document.getElementById('ludoWinModal');
  const icon = document.getElementById('ludoWinIcon');
  const title = document.getElementById('ludoWinTitle');
  const desc = document.getElementById('ludoWinDesc');
  if (!modal) return;

  playLudoSfx('home');
  const prize = awardMatchGoldPrize(iWon);

  if (icon) icon.textContent = iWon ? '🏆' : '⚔️';
  if (title) title.textContent = iWon ? 'پیرۆزە پاڵەوان!' : 'کۆتایی یاری';
  if (desc) {
    desc.textContent = iWon
      ? `یارییەکەت بردەوە و بڕی +${prize.toLocaleString('en-US')} گۆڵدت وەرگرت! 🪙`
      : `ڕکابەر یارییەکەی بردەوە. هەوڵ بدەرەوە لە دەستی داهاتوودا!`;
  }
  modal.classList.remove('hidden');
}

function closeLudoWinModal() {
  document.getElementById('ludoWinModal')?.classList.add('hidden');
  initLudoGame();
}

function loadSavedMatchConfig() {
  try {
    const raw = localStorage.getItem('yk_ludo_config');
    if (raw) {
      const cfg = JSON.parse(raw);
      ludoState.style = cfg.style || 'classic';
      ludoState.playerCount = Number(cfg.players) === 4 ? 4 : 2;
      ludoState.magicDiceEnabled = cfg.magicDice !== false;
      ludoState.betAmount = Number(cfg.bet) || 500;
    } else if (window.ludoMatchConfig) {
      ludoState.style = window.ludoMatchConfig.style || 'classic';
      ludoState.playerCount = Number(window.ludoMatchConfig.players) === 4 ? 4 : 2;
      ludoState.magicDiceEnabled = window.ludoMatchConfig.magicDice !== false;
    }
  } catch (e) {}

  ludoState.activeColors = ludoState.playerCount === 4
    ? ['yellow', 'blue', 'red', 'green']
    : ['yellow', 'red'];
}

function createInitialTokensMap() {
  const startTokens = () => (ludoState.style === 'quick' ? [0, -1, -1, -1] : [-1, -1, -1, -1]);
  return {
    yellow: startTokens(),
    blue:   startTokens(),
    red:    startTokens(),
    green:  startTokens()
  };
}

function initLudoGame() {
  loadSavedMatchConfig();
  clearTimeout(burnDecisionTimeout);
  document.getElementById('threeSixBurnBanner')?.classList.add('hidden');
  document.getElementById('ludoRerollBtn')?.classList.remove('burn-alert');

  if (isLudoOnline) {
    if (ludoIsHost && ludoRoomRef) {
      ludoServerSeq++;
      ludoLastSeq = ludoServerSeq;
      ludoState.turn = 'yellow';
      ludoState.phase = 'ROLLING';
      ludoState.diceValue = null;
      ludoState.diceQueue = [];
      ludoState.selectedQueueIdx = 0;
      ludoState.consecutiveSixes = 0;
      ludoState.bonusRolls = 0;
      ludoState.diceRolled = false;
      ludoState.isAnimating = false;
      ludoState.tokens = createInitialTokensMap();
      ludoState.winner = null;

      ludoRoomRef.set({
        turn: 'yellow',
        diceValue: null,
        diceQueue: [],
        diceRolled: false,
        tokens: ludoState.tokens,
        winner: null,
        seq: ludoServerSeq,
        lastAction: { type: 'start', by: ludoMySeat }
      });
      startLudoTurnTimer();
      renderDiceQueueTrays();
      updateLudoHUD(ludoState.myColor === 'yellow' ? 'نۆرەی تۆیە — زارەکە هەڵبدە 🎲' : `نۆرەی ${ludoOppDisplayName}ـە...`);
      renderLudoTokens();
    } else {
      updateLudoHUD('تەنها دروستکەری ژوور دەتوانێت یارییەکە نوێ بکاتەوە');
    }
    return;
  }

  ludoState.mode = 'bot';
  ludoState.myColor = 'yellow';
  ludoState.turn = 'yellow';
  ludoState.phase = 'ROLLING';
  ludoState.diceValue = null;
  ludoState.diceQueue = [];
  ludoState.selectedQueueIdx = 0;
  ludoState.consecutiveSixes = 0;
  ludoState.bonusRolls = 0;
  ludoState.diceRolled = false;
  ludoState.isAnimating = false;
  ludoState.tokens = createInitialTokensMap();
  ludoState.hasCaptured = { yellow: false, blue: false, red: false, green: false };
  ludoState.winner = null;

  const cachedName = localStorage.getItem('yk_player_name') || 'تۆ';
  const cachedAv = localStorage.getItem('yk_player_avatar') || '';
  const myNameEl = document.getElementById('ludoMyName');
  const oppNameEl = document.getElementById('ludoOppName');
  const myPanelAv = document.getElementById('ludoPanelMe');
  const oppPanelAv = document.getElementById('ludoPanelOpp');

  const styleLabels = { classic: 'کلاسیک', arrow: 'مۆدی تیر 🏹', quick: 'خێرا ⚡', master: 'مامۆستا 🛡️' };
  if (myNameEl) myNameEl.textContent = cachedName;
  if (oppNameEl) oppNameEl.textContent = `بۆتی شاهانە (${styleLabels[ludoState.style] || 'کلاسیک'})`;
  if (myPanelAv) myPanelAv.innerHTML = cachedAv ? `<img src="${cachedAv}" alt="">` : '☀️';
  if (oppPanelAv) oppPanelAv.innerHTML = '🤖';

  startLudoTurnTimer();
  renderDiceQueueTrays();
  updateLudoHUD('زارەکە هەڵبدە 🎲');
  setTimeout(initLudoPixi, 30);
}

// ============================================================================
// ٧. سیستمی یاری ئۆنڵاین (online-engine.js)
// ============================================================================
function openLudoOnlineLobby() {
  if (!window.YariOnline) {
    if (typeof openLudoInfoModal === 'function') {
      openLudoInfoModal('🌍 یاری ئۆنڵاین', 'سێرڤەری ئۆنڵاین ئامادەیە؛ تکایە پەڕەکە نوێ بکەرەوە.');
    }
    return;
  }
  YariOnline.openLobby({
    gameType: 'ludo',
    gameTitle: 'لودۆی شاهانە',
    maxPlayers: 2,
    initialState: { started: false },
    onGameStart: ({ roomCode, isHost, mySeat, players }) => {
      startLudoOnlineSession(roomCode, isHost, mySeat, players);
    }
  });
}

function startLudoOnlineSession(roomCode, isHost, mySeat, players) {
  loadSavedMatchConfig();
  isLudoOnline = true;
  ludoIsHost = isHost;
  ludoMySeat = mySeat;
  ludoLastSeq = -1;
  ludoServerSeq = 0;

  const myCol = mySeat === 0 ? 'yellow' : 'red';
  const me = YariOnline.getPlayer();
  const opp = players.find(p => p.seat !== mySeat) || { name: 'هاوڕێ', avatar: '' };
  ludoOppDisplayName = opp.name || 'هاوڕێ';

  ludoState.mode = 'online';
  ludoState.activeColors = ['yellow', 'red'];
  ludoState.myColor = myCol;
  ludoState.turn = 'yellow';
  ludoState.phase = 'ROLLING';
  ludoState.diceValue = null;
  ludoState.diceQueue = [];
  ludoState.selectedQueueIdx = 0;
  ludoState.consecutiveSixes = 0;
  ludoState.bonusRolls = 0;
  ludoState.diceRolled = false;
  ludoState.isAnimating = false;
  ludoState.tokens = createInitialTokensMap();
  ludoState.winner = null;

  const myNameEl = document.getElementById('ludoMyName');
  const oppNameEl = document.getElementById('ludoOppName');
  const myPanelAv = document.getElementById('ludoPanelMe');
  const oppPanelAv = document.getElementById('ludoPanelOpp');

  if (myNameEl) myNameEl.textContent = `${me.name} (${getColorKurdishName(myCol)})`;
  if (oppNameEl) oppNameEl.textContent = `${ludoOppDisplayName}`;
  if (myPanelAv) myPanelAv.innerHTML = me.avatar ? `<img src="${me.avatar}" alt="">` : '☀️';
  if (oppPanelAv) oppPanelAv.innerHTML = opp.avatar ? `<img src="${opp.avatar}" alt="">` : '👑';

  initLudoPixi();
  refreshBoardOverlay();
  renderDiceQueueTrays();
  renderLudoTokens();
  startLudoTurnTimer();
  updateLudoHUD(myCol === 'yellow' ? 'نۆرەی تۆیە — زارەکە هەڵبدە 🎲' : `نۆرەی ${ludoOppDisplayName}ـە...`);

  if (ludoRoomRef && ludoRoomListener) {
    ludoRoomRef.off('value', ludoRoomListener);
  }
  ludoRoomRef = ykDB.ref(`rooms/ludo/${roomCode}/state`);

  if (isHost) {
    ludoRoomRef.set({
      turn: 'yellow',
      diceValue: null,
      diceQueue: [],
      diceRolled: false,
      tokens: ludoState.tokens,
      winner: null,
      seq: 1,
      lastAction: { type: 'start', by: -1 }
    });
  }

  ludoRoomListener = ludoRoomRef.on('value', snap => {
    const st = snap.val();
    if (!st || !st.tokens) return;
    applyOnlineLudoSnapshot(st);
  });
}

function pushOnlineLudoMoveState(color, tokenIdx, fromStep, toStep, capturedInfo) {
  if (!isLudoOnline || !ludoRoomRef) return;
  ludoServerSeq++;
  ludoLastSeq = ludoServerSeq;
  ludoRoomRef.set({
    turn: ludoState.turn,
    diceValue: ludoState.diceValue,
    diceQueue: ludoState.diceQueue,
    diceRolled: ludoState.diceRolled,
    tokens: ludoState.tokens,
    winner: ludoState.winner || null,
    seq: ludoServerSeq,
    lastAction: {
      type: 'move',
      by: ludoMySeat,
      color,
      tokenIdx,
      fromStep,
      toStep,
      captured: capturedInfo || null
    }
  });
}

function applyOnlineLudoSnapshot(st) {
  if (st.seq === ludoLastSeq) return;
  ludoLastSeq = st.seq;
  ludoServerSeq = st.seq || 0;

  const act = st.lastAction || {};
  const fromOpp = (act.by !== undefined && act.by !== -1 && act.by !== ludoMySeat);

  if (fromOpp && act.type === 'reaction') {
    showSpeechBubble('ludoOppBubble', act.text);
    playLudoSfx('hop');
    return;
  }

  if (fromOpp && act.type === 'roll') {
    const oppColor = ludoState.myColor === 'yellow' ? 'red' : 'yellow';
    performDiceRollAnimation(oppColor, act.val);
    return;
  }

  const syncBoardState = () => {
    ludoState.turn = st.turn || 'yellow';
    ludoState.diceValue = st.diceValue || null;
    ludoState.diceQueue = Array.isArray(st.diceQueue) ? st.diceQueue : [];
    ludoState.diceRolled = !!st.diceRolled;
    ludoState.phase = ludoState.diceQueue.length > 0 && ludoState.diceRolled ? 'MOVING' : 'ROLLING';
    ludoState.tokens = {
      yellow: Array.isArray(st.tokens.yellow) ? st.tokens.yellow : [-1, -1, -1, -1],
      blue:   Array.isArray(st.tokens.blue)   ? st.tokens.blue   : [-1, -1, -1, -1],
      red:    Array.isArray(st.tokens.red)    ? st.tokens.red    : [-1, -1, -1, -1],
      green:  Array.isArray(st.tokens.green)  ? st.tokens.green  : [-1, -1, -1, -1]
    };
    ludoState.winner = st.winner || null;

    startLudoTurnTimer();
    renderDiceQueueTrays();
    updateLudoHUD(
      ludoState.winner
        ? (ludoState.winner === ludoState.myColor ? '🏆 پیرۆزە! یارییەکەت بردەوە!' : `${ludoOppDisplayName} یارییەکەی بردەوە!`)
        : (ludoState.turn === ludoState.myColor ? 'نۆرەی تۆیە — زارەکە هەڵبدە 🎲' : `نۆرەی ${ludoOppDisplayName}ـە...`)
    );
    renderLudoTokens();

    if (ludoState.winner) {
      clearInterval(ludoTurnInterval);
      showLudoWinModal(ludoState.winner === ludoState.myColor);
    }
  };

  if (fromOpp && act.type === 'move') {
    ludoState.isAnimating = true;
    animateTokenHopPath(act.color, act.tokenIdx, act.fromStep, act.toStep, () => {
      if (act.toStep === 56) {
        playLudoSfx('home');
        const pt = getStepPixelCoord(act.color, 56, act.tokenIdx);
        spawnGoldBurst(pt.x, pt.y);
      }
      if (act.captured) {
        playLudoSfx('capture');
        const pt = getStepPixelCoord(act.color, act.toStep, act.tokenIdx);
        spawnGoldBurst(pt.x, pt.y);
        animateCapturedTokenFlight(act.captured.oppColor, act.captured.idx, act.captured.fromStep, () => {
          ludoState.isAnimating = false;
          syncBoardState();
        });
      } else {
        ludoState.isAnimating = false;
        syncBoardState();
      }
    });
  } else {
    syncBoardState();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(initLudoGame, 60);
});

window.addEventListener('beforeunload', () => {
  if (isLudoOnline && window.YariOnline) YariOnline.leaveRoom();
});