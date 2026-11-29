// ============================================================================
// YARI KURDI - 4K ULTRA-HD 120FPS PIXI.JS v7 LUDO ENGINE (COMPLETE & VERIFIED)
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

// خانە ئەمنەکان: خانەی دەستپێکی هەر ٤ ڕەنگ + ٤ خانەی ئەستێرەکان
const LUDO_SAFE_INDICES = [0, 8, 13, 21, 26, 34, 39, 47];

// تیری کورتبڕ (بازدان + نۆرەی زیادە)
const ARROW_MODE_SHORTCUTS = {
  4:  { toGlobal: 6,  steps: 2 },
  17: { toGlobal: 19, steps: 2 },
  30: { toGlobal: 32, steps: 2 },
  43: { toGlobal: 45, steps: 2 }
};

// تیری پێچەوانە (بازدان + نۆرەی زیادە)
const ARROW_MODE_UTURNS = [
  { globalIdx: 48, owner: 'red' },
  { globalIdx: 9,  owner: 'green' },
  { globalIdx: 22, owner: 'yellow' },
  { globalIdx: 35, owner: 'blue' }
];

const RESERVED_SPECIAL_INDICES = new Set([
  ...LUDO_SAFE_INDICES,
  4, 17, 30, 43,
  9, 22, 35, 48
]);

function pickRandomDynamicTileIndex(excludeList = []) {
  const excluded = new Set([...RESERVED_SPECIAL_INDICES, ...excludeList]);
  const candidates = [];
  for (let i = 0; i < 52; i++) {
    if (!excluded.has(i)) candidates.push(i);
  }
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
  diceRolled: false,
  isAnimating: false,
  turnTimerSec: 15,

  // شوێنی جووڵاوی ساروخ و زاری شەش لەسەر تەختەکە
  dynamicTiles: {
    diceSixIdx: 6,
    rocketIdx: 14
  },

  // دڵنیاکردنی هاتنی ژمارە ٦ لە سوڕانی داهاتوودا بۆ ئەو یاریزانەی چووەتە سەر زاری شەش
  guaranteedNextSix: { red: false, green: false, yellow: false, blue: false },

  tokens: {
    red:    [-1, -1, -1, -1],
    green:  [-1, -1, -1, -1],
    yellow: [-1, -1, -1, -1],
    blue:   [-1, -1, -1, -1]
  },
  hasCaptured: { red: false, green: false, yellow: false, blue: false },
  winner: 'paused'
};

let ludoPixiApp = null;
let boardOverlayLayer = null;
let dynamicTileLayer = null;
let ringLayer = null;
let shadowLayer = null;
let tokenLayer = null;
let fxLayer = null;
const ludoTweens = [];
const ludoTextureCache = new Map();
let ludoTurnInterval = null;
let burnDecisionTimeout = null;
let pulseClock = 0;

let isLudoOnline = false;
let ludoMySeat = 0;
let ludoIsHost = false;
let ludoRoomRef = null;
let ludoRoomListener = null;
let ludoLastSeq = -1;
let ludoServerSeq = 0;
let ludoOppDisplayName = 'هاوڕێ';
let onlineMoveQueue = [];
let isProcessingOnlineQueue = false;

// ============================================================================
// ١. سیستمی دەنگی Yalla Ludo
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
    } else if (type === 'arrow' || type === 'rocket') {
      [440, 587.33, 880, 1174.66].forEach((freq, i) => {
        const osc = ludoAudioCtx.createOscillator();
        const gain = ludoAudioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.038);
        gain.gain.setValueAtTime(0.24, now + i * 0.038);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.038 + 0.15);
        osc.connect(gain); gain.connect(ludoAudioCtx.destination);
        osc.start(now + i * 0.038); osc.stop(now + i * 0.038 + 0.16);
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
// ٢. سیستمی ئەنیمەیشنی 120FPS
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

  if (dynamicTileLayer && dynamicTileLayer.children.length > 0) {
    const bob = 1 + Math.sin(pulseClock * 0.85) * 0.08;
    for (const child of dynamicTileLayer.children) {
      child.scale.set(bob);
    }
  }
}

// ============================================================================
// ٣. دروستکردنی پوول، تەختە و نیشانە تایبەتەکانی 4K Ultra-HD
// ============================================================================
function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawVectorCrown(ctx, cx, cy, size, fillMain, strokeCol) {
  const w = size * 0.56;
  const h = size * 0.42;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w, cy + h * 0.65);
  ctx.lineTo(cx - w * 1.12, cy - h * 0.45);
  ctx.lineTo(cx - w * 0.48, cy + h * 0.08);
  ctx.lineTo(cx, cy - h * 0.72);
  ctx.lineTo(cx + w * 0.48, cy + h * 0.08);
  ctx.lineTo(cx + w * 1.12, cy - h * 0.45);
  ctx.lineTo(cx + w, cy + h * 0.65);
  ctx.closePath();

  const grad = ctx.createLinearGradient(cx, cy - h, cx, cy + h);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, fillMain);
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 3.5;
  ctx.strokeStyle = strokeCol;
  ctx.stroke();

  [
    [cx - w * 1.12, cy - h * 0.48],
    [cx, cy - h * 0.76],
    [cx + w * 1.12, cy - h * 0.48]
  ].forEach(([jx, jy]) => {
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(jx, jy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function bakeTokenTextures() {
  if (ludoTextureCache.has('token_red')) return;
  const SZ = 320;
  const cx = SZ / 2;
  const cy = SZ / 2;
  const r = 144;

  const schemes = {
    red:    { rim: '#fee2e2', ring: '#fca5a5', main: '#dc2626', top: '#ff5252', dark: '#7f1d1d' },
    green:  { rim: '#dcfce7', ring: '#86efac', main: '#15803d', top: '#22c55e', dark: '#052e16' },
    yellow: { rim: '#fef9c3', ring: '#fde047', main: '#d97706', top: '#facc15', dark: '#713f12' },
    blue:   { rim: '#e0f2fe', ring: '#7dd3fc', main: '#0369a1', top: '#38bdf8', dark: '#082f49' }
  };

  Object.entries(schemes).forEach(([col, sc]) => {
    const canvas = document.createElement('canvas');
    canvas.width = SZ;
    canvas.height = SZ;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = sc.dark;
    ctx.beginPath();
    ctx.arc(cx, cy + 11, r, 0, Math.PI * 2);
    ctx.fill();

    const rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rimGrad.addColorStop(0, '#ffffff');
    rimGrad.addColorStop(0.5, sc.rim);
    rimGrad.addColorStop(1, sc.ring);
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(cx - 32, cy - 36, 12, cx, cy, r * 0.86);
    bodyGrad.addColorStop(0, sc.top);
    bodyGrad.addColorStop(0.75, sc.main);
    bodyGrad.addColorStop(1, sc.dark);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx - 26, cy - 52, 58, 28, -0.25, 0, Math.PI * 2);
    ctx.fill();

    drawVectorCrown(ctx, cx, cy + 6, 118, '#fef08a', '#78350f');
    ludoTextureCache.set(`token_${col}`, PIXI.Texture.from(canvas));
  });

  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const shCtx = shCanvas.getContext('2d');
  const shGrad = shCtx.createRadialGradient(128, 128, 16, 128, 128, 112);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.beginPath();
  shCtx.arc(128, 128, 112, 0, Math.PI * 2);
  shCtx.fill();
  ludoTextureCache.set('token_shadow', PIXI.Texture.from(shCanvas));

  // تێکسچەری زاری شەشی سەر تەختە (🎲6)
  const d6Canvas = document.createElement('canvas');
  d6Canvas.width = 160;
  d6Canvas.height = 160;
  const d6Ctx = d6Canvas.getContext('2d');
  const d6Grad = d6Ctx.createLinearGradient(18, 18, 142, 142);
  d6Grad.addColorStop(0, '#fffbeb');
  d6Grad.addColorStop(0.5, '#fde047');
  d6Grad.addColorStop(1, '#d97706');
  drawRoundedRectPath(d6Ctx, 18, 18, 124, 124, 28);
  d6Ctx.fillStyle = d6Grad;
  d6Ctx.fill();
  d6Ctx.lineWidth = 7;
  d6Ctx.strokeStyle = '#92400e';
  d6Ctx.stroke();
  d6Ctx.fillStyle = '#dc2626';
  [[52,48],[108,48],[52,80],[108,80],[52,112],[108,112]].forEach(([px, py]) => {
    d6Ctx.beginPath();
    d6Ctx.arc(px, py, 11.5, 0, Math.PI * 2);
    d6Ctx.fill();
  });
  ludoTextureCache.set('tile_dice_six', PIXI.Texture.from(d6Canvas));

  // تێکسچەری ساروخی جووڵاو (🚀)
  const rkCanvas = document.createElement('canvas');
  rkCanvas.width = 160;
  rkCanvas.height = 160;
  const rkCtx = rkCanvas.getContext('2d');
  const rkBg = rkCtx.createRadialGradient(80, 80, 10, 80, 80, 72);
  rkBg.addColorStop(0, 'rgba(56, 189, 248, 0.95)');
  rkBg.addColorStop(1, 'rgba(30, 58, 138, 0.9)');
  rkCtx.fillStyle = rkBg;
  rkCtx.beginPath();
  rkCtx.arc(80, 80, 66, 0, Math.PI * 2);
  rkCtx.fill();
  rkCtx.lineWidth = 6;
  rkCtx.strokeStyle = '#fde047';
  rkCtx.stroke();
  rkCtx.font = '82px sans-serif';
  rkCtx.textAlign = 'center';
  rkCtx.textBaseline = 'middle';
  rkCtx.fillText('🚀', 80, 86);
  ludoTextureCache.set('tile_rocket', PIXI.Texture.from(rkCanvas));
}

function bakeBoardOverlayTexture() {
  const isArrowMode = (ludoState.style === 'arrow');
  const cacheKey = isArrowMode ? 'overlay_arrow_mode_v2' : 'overlay_classic_mode_v2';
  if (ludoTextureCache.has(cacheKey)) return ludoTextureCache.get(cacheKey);

  const W = 2400;
  const H = 2400;
  const cs = W / 15;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#ffffff');
  bgGrad.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const PALETTE = {
    red:    { main: '#ef4444', deep: '#b91c1c', rim: '#fca5a5' },
    green:  { main: '#22c55e', deep: '#15803d', rim: '#86efac' },
    yellow: { main: '#facc15', deep: '#ca8a04', rim: '#fde047' },
    blue:   { main: '#3b82f6', deep: '#1d4ed8', rim: '#93c5fd' }
  };

  const fillTrackTile = (r, c, colObj) => {
    const x = c * cs;
    const y = r * cs;
    const g = ctx.createLinearGradient(x, y, x + cs, y + cs);
    g.addColorStop(0, colObj.main);
    g.addColorStop(1, colObj.deep);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, cs, cs);
  };

  for (let i = 1; i <= 5; i++) {
    fillTrackTile(14 - i, 7, PALETTE.red);
    fillTrackTile(7, i, PALETTE.green);
    fillTrackTile(i, 7, PALETTE.yellow);
    fillTrackTile(7, 14 - i, PALETTE.blue);
  }

  fillTrackTile(13, 6, PALETTE.red);
  fillTrackTile(6, 1, PALETTE.green);
  fillTrackTile(1, 8, PALETTE.yellow);
  fillTrackTile(8, 13, PALETTE.blue);

  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inBase = (r < 6 && c < 6) || (r < 6 && c > 8) || (r > 8 && c < 6) || (r > 8 && c > 8);
      const inCenter = (r >= 6 && r <= 8 && c >= 6 && c <= 8);
      if (!inBase && !inCenter) {
        const x = c * cs;
        const y = r * cs;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 2, y + 2, cs - 4, cs - 4);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, cs, cs);
      }
    }
  }

  const drawRoyalBase = (startR, startC, pal, sockets) => {
    const x = startC * cs;
    const y = startR * cs;
    const size = cs * 6;

    const grad = ctx.createLinearGradient(x, y, x + size, y + size);
    grad.addColorStop(0, pal.main);
    grad.addColorStop(1, pal.deep);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, size, size);

    ctx.strokeStyle = pal.deep;
    ctx.lineWidth = 6;
    ctx.strokeRect(x + 3, y + 3, size - 6, size - 6);

    const pad = cs * 0.85;
    const innerSize = size - pad * 2;
    const rad = cs * 0.65;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    drawRoundedRectPath(ctx, x + pad, y + pad, innerSize, innerSize, rad);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 6;
    ctx.strokeStyle = pal.rim;
    drawRoundedRectPath(ctx, x + pad, y + pad, innerSize, innerSize, rad);
    ctx.stroke();

    const sockR = cs * 0.62;
    sockets.forEach(([sr, sc]) => {
      const sx = (sc + 0.5) * cs;
      const sy = (sr + 0.5) * cs;
      const sGrad = ctx.createRadialGradient(sx, sy + 8, 8, sx, sy, sockR);
      sGrad.addColorStop(0, pal.deep);
      sGrad.addColorStop(1, pal.main);
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(sx, sy, sockR, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = pal.rim;
      ctx.stroke();
    });
  };

  drawRoyalBase(0, 0, PALETTE.green, LUDO_BASE_SOCKETS.green);
  drawRoyalBase(0, 9, PALETTE.yellow, LUDO_BASE_SOCKETS.yellow);
  drawRoyalBase(9, 0, PALETTE.red, LUDO_BASE_SOCKETS.red);
  drawRoyalBase(9, 9, PALETTE.blue, LUDO_BASE_SOCKETS.blue);

  // نیشانەی ئەمنی خانەی دەستپێک
  [[13, 6], [6, 1], [1, 8], [8, 13]].forEach(([r, c]) => {
    const cx = (c + 0.5) * cs, cy = (r + 0.5) * cs, rad = cs * 0.34;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, rad * 0.48, rad, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - rad, cy); ctx.lineTo(cx + rad, cy); ctx.stroke();
    ctx.restore();
  });

  // نیشانەی ئەستێرەی خانە ئەمنەکان
  [[8, 2], [2, 6], [6, 12], [12, 8]].forEach(([r, c]) => {
    const cx = (c + 0.5) * cs, cy = (r + 0.5) * cs;
    const outerR = cs * 0.36, innerR = outerR * 0.46;
    ctx.save();
    const sGrad = ctx.createLinearGradient(cx, cy - outerR, cx, cy + outerR);
    sGrad.addColorStop(0, '#fde047');
    sGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = sGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // سێگۆشەی ماڵی ناوەڕاست
  const cx = W / 2, cy = H / 2;
  const cL = 6 * cs, cR = 9 * cs, cT = 6 * cs, cB = 9 * cs;
  const drawHomeTriangle = (x1, y1, x2, y2, pal) => {
    const g = ctx.createLinearGradient(cx, cy, (x1 + x2) / 2, (y1 + y2) / 2);
    g.addColorStop(0, pal.main);
    g.addColorStop(1, pal.deep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
  };

  drawHomeTriangle(cL, cT, cR, cT, PALETTE.yellow);
  drawHomeTriangle(cL, cB, cR, cB, PALETTE.red);
  drawHomeTriangle(cL, cT, cL, cB, PALETTE.green);
  drawHomeTriangle(cR, cT, cR, cB, PALETTE.blue);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  const medGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, cs * 0.56);
  medGrad.addColorStop(0, '#ffffff');
  medGrad.addColorStop(0.55, '#fde047');
  medGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = medGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, cs * 0.54, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();

  drawVectorCrown(ctx, cx, cy + 4, cs * 0.65, '#f59e0b', '#78350f');

  // تیرەکانی مۆدی تیر
  if (isArrowMode) {
    const drawFeatheredArrow = (x1, y1, x2, y2, color) => {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.save();
      ctx.strokeStyle = color; ctx.fillStyle = color;
      ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      const headLen = 30;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.closePath(); ctx.fill();
      [0, 20].forEach(offset => {
        const bx = x1 + offset * Math.cos(angle), by = y1 + offset * Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(bx - 18 * Math.cos(angle - Math.PI / 4), by - 18 * Math.sin(angle - Math.PI / 4));
        ctx.lineTo(bx, by);
        ctx.lineTo(bx - 18 * Math.cos(angle + Math.PI / 4), by - 18 * Math.sin(angle + Math.PI / 4));
        ctx.stroke();
      });
      ctx.restore();
    };

    [
      { r1: 9.35, c1: 6.35, r2: 8.65, c2: 5.65 },
      { r1: 6.35, c1: 5.65, r2: 5.65, c2: 6.35 },
      { r1: 5.65, c1: 8.65, r2: 6.35, c2: 9.35 },
      { r1: 8.65, c1: 9.35, r2: 9.35, c2: 8.65 }
    ].forEach(d => drawFeatheredArrow(d.c1 * cs, d.r1 * cs, d.c2 * cs, d.r2 * cs, '#1e293b'));

    const drawUTurnArrow = (r1, c1, ctrlR, ctrlC, r2, c2, col) => {
      const x1 = (c1 + 0.5) * cs, y1 = (r1 + 0.5) * cs;
      const cxp = (ctrlC + 0.5) * cs, cyp = (ctrlR + 0.5) * cs;
      const x2 = (c2 + 0.5) * cs, y2 = (r2 + 0.5) * cs;
      ctx.save();
      ctx.strokeStyle = col; ctx.fillStyle = col;
      ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cxp, cyp, x2, y2); ctx.stroke();
      const ang = Math.atan2(y2 - cyp, x2 - cxp);
      const headLen = 28;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(ang - Math.PI / 6), y2 - headLen * Math.sin(ang - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(ang + Math.PI / 6), y2 - headLen * Math.sin(ang + Math.PI / 6));
      ctx.closePath(); ctx.fill();
      ctx.restore();
    };

    drawUTurnArrow(1, 6, -0.15, 6.5, 1, 7, '#b45309');
    drawUTurnArrow(6, 13, 6.5, 15.15, 7, 13, '#0369a1');
    drawUTurnArrow(13, 8, 15.15, 7.5, 13, 7, '#b91c1c');
    drawUTurnArrow(8, 1, 7.5, -0.15, 7, 1, '#15803d');
  }

  const tex = PIXI.Texture.from(canvas);
  ludoTextureCache.set(cacheKey, tex);
  return tex;
}

// ============================================================================
// ٤. دامەزراندنی PixiJS v7 و نیشاندانی ساروخ و زاری شەشی جووڵاو
// ============================================================================
function initLudoPixi() {
  const container = document.getElementById('ludoBoard');
  if (!container) return;

  bakeTokenTextures();

  if (!ludoPixiApp) {
    container.innerHTML = '';
    const w = container.clientWidth || 360;
    const h = container.clientHeight || w;

    ludoPixiApp = new PIXI.Application({
      width: w,
      height: h,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.max(window.devicePixelRatio || 1, 2.5),
      powerPreference: 'high-performance'
    });

    container.appendChild(ludoPixiApp.view);

    boardOverlayLayer = new PIXI.Container();
    dynamicTileLayer = new PIXI.Container();
    ringLayer = new PIXI.Container();
    shadowLayer = new PIXI.Container();
    tokenLayer = new PIXI.Container();
    fxLayer = new PIXI.Container();

    ludoPixiApp.stage.addChild(
      boardOverlayLayer,
      dynamicTileLayer,
      ringLayer,
      shadowLayer,
      tokenLayer,
      fxLayer
    );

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
        renderDynamicSpecialTiles();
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
  renderDynamicSpecialTiles();
  renderLudoTokens();
}

function getPerspectiveRotationRad() {
  const me = ludoState.myColor || 'red';
  if (me === 'yellow') return Math.PI;
  if (me === 'green')  return -Math.PI / 2;
  if (me === 'blue')   return Math.PI / 2;
  return 0;
}

function refreshBoardOverlay() {
  if (!ludoPixiApp || !boardOverlayLayer) return;
  boardOverlayLayer.removeChildren();
  const tex = bakeBoardOverlayTexture();
  const sp = new PIXI.Sprite(tex);
  sp.anchor.set(0.5);
  sp.position.set(ludoPixiApp.screen.width / 2, ludoPixiApp.screen.height / 2);
  sp.width = ludoPixiApp.screen.width;
  sp.height = ludoPixiApp.screen.height;
  sp.rotation = getPerspectiveRotationRad();
  boardOverlayLayer.addChild(sp);
}

function renderDynamicSpecialTiles() {
  if (!ludoPixiApp || !dynamicTileLayer) return;
  dynamicTileLayer.removeChildren();

  const { cw, ch } = getCellMetrics();
  const iconSize = Math.min(cw, ch) * 0.88;

  const drawDynamicTile = (globalIdx, texKey) => {
    if (globalIdx === null || globalIdx === undefined || !LUDO_MAIN_PATH[globalIdx]) return;
    const [r, c] = LUDO_MAIN_PATH[globalIdx];
    const pt = applyPerspectivePoint((c + 0.5) * cw, (r + 0.5) * ch);
    const holder = new PIXI.Container();
    holder.position.set(pt.x, pt.y);

    const sp = new PIXI.Sprite(ludoTextureCache.get(texKey));
    sp.anchor.set(0.5);
    sp.width = iconSize;
    sp.height = iconSize;
    holder.addChild(sp);
    dynamicTileLayer.addChild(holder);
  };

  drawDynamicTile(ludoState.dynamicTiles.diceSixIdx, 'tile_dice_six');
  drawDynamicTile(ludoState.dynamicTiles.rocketIdx, 'tile_rocket');
}

function getCellMetrics() {
  if (!ludoPixiApp) return { cw: 24, ch: 24 };
  return {
    cw: ludoPixiApp.screen.width / 15,
    ch: ludoPixiApp.screen.height / 15
  };
}

function getGlobalTrackIndex(color, step) {
  const offset = LUDO_START_OFFSETS[color] || 0;
  return (step + offset) % 52;
}

function applyPerspectivePoint(x, y) {
  if (!ludoPixiApp) return { x, y };
  const W = ludoPixiApp.screen.width;
  const H = ludoPixiApp.screen.height;
  const me = ludoState.myColor || 'red';
  if (me === 'yellow') return { x: W - x, y: H - y };
  if (me === 'green')  return { x: (y / H) * W, y: (1 - x / W) * H };
  if (me === 'blue')   return { x: (1 - y / H) * W, y: (x / W) * H };
  return { x, y };
}

function getStepPixelCoord(color, step, tokenIndex) {
  const { cw, ch } = getCellMetrics();
  let rawX = 0;
  let rawY = 0;
  let key = '';

  if (step === -1) {
    const [sr, sc] = LUDO_BASE_SOCKETS[color][tokenIndex];
    rawX = (sc + 0.5) * cw;
    rawY = (sr + 0.5) * ch;
    key = `base_${color}_${tokenIndex}`;
  } else if (step >= 56) {
    const homeOffsets = [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]];
    const [ox, oy] = homeOffsets[tokenIndex % 4];
    const centerTargets = {
      red:    [8.15, 7.5],
      green:  [7.5,  6.85],
      yellow: [6.85, 7.5],
      blue:   [7.5,  8.15]
    };
    const [cr, cc] = centerTargets[color] || [7.5, 7.5];
    rawX = (cc + ox) * cw;
    rawY = (cr + oy) * ch;
    key = `home_${color}_${tokenIndex}`;
  } else if (step >= 51) {
    const hIdx = step - 51;
    const [hr, hc] = LUDO_HOME_PATHS[color][hIdx];
    rawX = (hc + 0.5) * cw;
    rawY = (hr + 0.5) * ch;
    key = `h_${color}_${hIdx}`;
  } else {
    const globalIdx = getGlobalTrackIndex(color, step);
    const [r, c] = LUDO_MAIN_PATH[globalIdx];
    rawX = (c + 0.5) * cw;
    rawY = (r + 0.5) * ch;
    key = `m_${globalIdx}`;
  }

  const pt = applyPerspectivePoint(rawX, rawY);
  return { x: pt.x, y: pt.y, key };
}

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
    !ludoState.winner &&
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
    const tokSize = cs * 1.04 * scale;

    // پشکنین ئایا ئەم خانەیە ٢+ داشی یەک ڕەنگە (ئەمنکراوە)
    const sameColorStack = count >= 2 && group.every(g => g.col === group[0].col) && group[0].step >= 0 && group[0].step <= 50;

    group.forEach((item, gIdx) => {
      const [ox, oy] = offs[gIdx % 4];
      const tx = item.x + ox * cw;
      const ty = item.y + oy * ch;
      const isMovable = (item.col === ludoState.myColor && validMoves.includes(item.idx));

      const inBase = (item.step === -1);
      const drawW = inBase ? cw * 1.24 : tokSize;
      const drawH = inBase ? ch * 1.24 : tokSize;

      if (isMovable) {
        const ring = new PIXI.Graphics();
        const ringR = inBase ? Math.max(cw, ch) * 0.64 : tokSize * 0.56;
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
      bg.beginFill(sameColorStack ? 0x15803d : 0x0f172a, 0.94);
      bg.lineStyle(1.5, 0xfacc15, 1);
      bg.drawRoundedRect(-14, -8, 28, 16, 8);
      bg.endFill();
      const txt = new PIXI.Text(sameColorStack ? `🛡️${count}` : `×${count}`, {
        fontFamily: 'Vazirmatn, sans-serif',
        fontSize: 9.5,
        fontWeight: '900',
        fill: '#fde047'
      });
      txt.anchor.set(0.5);
      badge.addChild(bg, txt);
      tokenLayer.addChild(badge);
    }
  });
}

function animateTokenHopPath(color, tokenIdx, fromStep, toStep, onDone, fastMode = false) {
  if (!ludoPixiApp) {
    if (onDone) onDone();
    return;
  }

  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);
  const baseSize = cs * 1.04;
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
    const jumpHeight = fromStep === -1 ? cs * 0.95 : (fastMode ? cs * 0.48 : cs * 0.62);
    const duration = fromStep === -1 ? 180 : (fastMode ? 75 : 120);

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
  const baseSize = cs * 1.04;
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
// ٥. یاساکانی یاری، دیواری دوو داش، زاری ٦ـی جووڵاو، ساروخ و تیرەکان
// ============================================================================
function startLudoTurnTimer() {
  clearInterval(ludoTurnInterval);
  ludoState.turnTimerSec = 15;
  updateTimerPills();

  ludoTurnInterval = setInterval(() => {
    if (ludoState.winner && ludoState.winner !== 'paused') {
      clearInterval(ludoTurnInterval);
      return;
    }
    if (ludoState.isAnimating || isProcessingOnlineQueue) return;

    ludoState.turnTimerSec = Math.max(0, ludoState.turnTimerSec - 1);
    updateTimerPills();

    if (ludoState.turnTimerSec === 0) {
      if (ludoState.turn === ludoState.myColor) {
        if (ludoState.phase === 'BURN_DECISION') {
          skipBurnedThreeSixes();
        } else if (ludoState.phase === 'ROLLING') {
          rollLudoDice();
        } else if (ludoState.phase === 'MOVING') {
          autoPlayNextQueuedDie(ludoState.myColor);
        }
      } else if (isLudoOnline && ludoIsHost) {
        passLudoTurn();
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

// پشکنینی خانەی ئەمنکراوی ڕکابەر بە ٢ داش لەسەریەک (لە هەموو مۆدەکاندا ڕێگری دەکات لە نیشتنەوە)
function isCellProtectedByOpponentStack(color, targetGlobalIdx) {
  if (LUDO_SAFE_INDICES.includes(targetGlobalIdx)) return false;
  for (const oppCol of ludoState.activeColors) {
    if (oppCol === color) continue;
    const countHere = ludoState.tokens[oppCol].filter(
      os => os >= 0 && os <= 50 && getGlobalTrackIndex(oppCol, os) === targetGlobalIdx
    ).length;
    if (countHere >= 2) return true;
  }
  return false;
}

// لە مۆدی مامۆستا پەڕینەوە بەسەر دیواری ٢ داشدا قەدەغەیە
function isPathBlockedInMasterMode(color, fromStep, toStep) {
  if (ludoState.style !== 'master' || fromStep < 0) return false;
  for (let s = fromStep + 1; s <= Math.min(toStep, 50); s++) {
    const gIdx = getGlobalTrackIndex(color, s);
    if (isCellProtectedByOpponentStack(color, gIdx)) return true;
  }
  return false;
}

function getValidLudoTokenIndices(color, diceVal) {
  if (!diceVal) return [];
  const valid = [];
  ludoState.tokens[color].forEach((step, idx) => {
    if (step === -1) {
      // تەنها بە شەش (٦) داش لە ماڵ دەردەچێت
      if (diceVal === 6) valid.push(idx);
    } else {
      const nextStep = step + diceVal;
      if (nextStep <= 56) {
        if (ludoState.style === 'master' && nextStep >= 51 && !ludoState.hasCaptured[color]) {
          return;
        }
        // یاسای دوو داش لەسەریەک: ڕکابەر ناتوانێت بێتە سەر خانەی ٢ داشی ئەمنکراو
        if (nextStep >= 0 && nextStep <= 50) {
          const targetGlobal = getGlobalTrackIndex(color, nextStep);
          if (isCellProtectedByOpponentStack(color, targetGlobal)) {
            return;
          }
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

function selectQueuedDieChip(qIdx) {
  if (ludoState.turn !== ludoState.myColor || ludoState.phase !== 'MOVING' || ludoState.isAnimating || isProcessingOnlineQueue) return;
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
  if (ludoState.isAnimating || ludoState.winner === 'paused' || isProcessingOnlineQueue) return;
  if (ludoState.turn !== ludoState.myColor) return;
  if (ludoState.phase !== 'ROLLING') return;

  performDiceRollAnimation(ludoState.myColor);
}

function useMagicDiceNumber(chosenNum) {
  document.getElementById('magicDicePicker')?.classList.add('hidden');
  if (ludoState.isAnimating || ludoState.winner === 'paused' || isProcessingOnlineQueue) return;
  if (ludoState.turn !== ludoState.myColor || ludoState.phase !== 'ROLLING') return;

  const val = Math.max(1, Math.min(6, Number(chosenNum) || 6));

  if (isLudoOnline && ludoRoomRef) {
    ludoServerSeq++;
    ludoLastSeq = ludoServerSeq;
    ludoRoomRef.update({
      seq: ludoServerSeq,
      lastAction: { type: 'magic_roll', by: ludoMySeat, val: val }
    });
  }

  performDiceRollAnimation(ludoState.myColor, val, true);
}

function performDiceRollAnimation(color, forcedVal = null, isMagic = false) {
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

    // یاسای زاری شەشی سەر تەختە: سوڕانی داهاتوو دڵنیا دەبێتە ٦
    if (!val && ludoState.guaranteedNextSix[color]) {
      val = 6;
      ludoState.guaranteedNextSix[color] = false;
    }

    if (!val) {
      val = Math.floor(Math.random() * 6) + 1;
    }

    ludoState.diceValue = val;
    ludoState.diceQueue.push(val);
    ludoState.isAnimating = false;

    if (isLudoOnline && color === ludoState.myColor && !isMagic && ludoRoomRef) {
      ludoServerSeq++;
      ludoLastSeq = ludoServerSeq;
      ludoRoomRef.update({
        turn: ludoState.turn,
        diceValue: val,
        diceQueue: ludoState.diceQueue,
        guaranteedNextSix: ludoState.guaranteedNextSix,
        seq: ludoServerSeq,
        lastAction: { type: 'roll', by: ludoMySeat, val: val }
      });
    }

    if (val === 6) {
      playLudoSfx('six');
      ludoState.consecutiveSixes++;

      if (ludoState.consecutiveSixes >= 3) {
        playLudoSfx('burn');
        renderDiceQueueTrays();

        if (color === ludoState.myColor) {
          ludoState.phase = 'BURN_DECISION';
          ludoState.turnTimerSec = 12;
          document.getElementById('threeSixBurnBanner')?.classList.remove('hidden');
          document.getElementById('ludoRerollBtn')?.classList.add('burn-alert');
          updateLudoHUD('🔥 ٣ شەش هات! دوگمەی (2 💎) دابگرە');

          clearTimeout(burnDecisionTimeout);
          burnDecisionTimeout = setTimeout(() => {
            if (ludoState.phase === 'BURN_DECISION') {
              skipBurnedThreeSixes();
            }
          }, 11500);
        } else {
          updateLudoHUD('🔥 ٣ شەشی لەسەریەک بۆ بەرامبەر! سووتا');
          if (!isLudoOnline || ludoIsHost) {
            setTimeout(passLudoTurn, 1100);
          }
        }
        return;
      }

      ludoState.phase = 'ROLLING';
      ludoState.diceRolled = false;
      startLudoTurnTimer();
      renderDiceQueueTrays();
      updateLudoHUD(
        color === ludoState.myColor
          ? `ژمارە ٦ هات! (${ludoState.diceQueue.join(' + ')}) — دووبارە زار هەڵبدە 🎲`
          : `بەرامبەر ٦ی هێنا — دووبارە زار هەڵدەداتەوە...`
      );
      renderLudoTokens();
      return;
    }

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

    if (!hasAnyValidMoveForQueue(color)) {
      updateLudoHUD(`ژمارە (${ludoState.diceQueue.join(' + ')}) هات — هیچ جووڵەیەکی ڕێگەپێدراو نییە (زار سووتا)`);
      if (!isLudoOnline || color === ludoState.myColor || ludoIsHost) {
        setTimeout(passLudoTurn, 950);
      }
      return;
    }

    const qText = ludoState.diceQueue.join(' + ');
    updateLudoHUD(
      color === ludoState.myColor
        ? `زارەکانت (${qText}) ئامادەن — داشێک بجووڵێنە`
        : `بەرامبەر یاری بە (${qText}) دەکات...`
    );

    if (color === ludoState.myColor) {
      checkAutoMoveForHuman(color);
    }
  }, 340);
}

function deductPlayerDiamonds(amount) {
  let curDia = Number(
    localStorage.getItem('yk_wallet_diamonds') ||
    localStorage.getItem('yk_diamonds') ||
    localStorage.getItem('yk_player_diamonds') ||
    0
  );
  if (window.YariWallet) {
    if (typeof YariWallet.getBalance === 'function' && YariWallet.getBalance().diamonds !== undefined) {
      curDia = Number(YariWallet.getBalance().diamonds);
    } else if (YariWallet.diamonds !== undefined) {
      curDia = Number(YariWallet.diamonds);
    }
  }

  if (curDia < amount) return false;

  const nextDia = curDia - amount;
  localStorage.setItem('yk_wallet_diamonds', String(nextDia));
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

function useTwoDiamondsReroll() {
  if (ludoState.turn !== ludoState.myColor || ludoState.isAnimating || ludoState.winner === 'paused' || isProcessingOnlineQueue) return;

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

    ludoState.diceQueue.pop();
    ludoState.consecutiveSixes = 2;
    ludoState.phase = 'ROLLING';
    ludoState.diceRolled = false;
    renderDiceQueueTrays();
    updateLudoHUD('💎 ٢ ئەڵماس درا! زاری سێیەم هەڵدەدرێتەوە...');

    const safeVal = Math.floor(Math.random() * 5) + 1;
    if (isLudoOnline && ludoRoomRef) {
      ludoServerSeq++;
      ludoLastSeq = ludoServerSeq;
      ludoRoomRef.update({
        seq: ludoServerSeq,
        lastAction: { type: 'diamond_reroll', by: ludoMySeat, val: safeVal }
      });
    }

    performDiceRollAnimation(ludoState.myColor, safeVal, true);
    return;
  }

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

    if (isLudoOnline && ludoRoomRef) {
      ludoServerSeq++;
      ludoLastSeq = ludoServerSeq;
      ludoRoomRef.update({
        seq: ludoServerSeq,
        lastAction: { type: 'diamond_reroll_normal', by: ludoMySeat }
      });
    }

    performDiceRollAnimation(ludoState.myColor, null, true);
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

function autoPlayNextQueuedDie(color) {
  if (ludoState.winner === 'paused' || ludoState.isAnimating || isProcessingOnlineQueue) return;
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
        if (LUDO_SAFE_INDICES.includes(myGlobal)) score += 55;
        if (myGlobal === ludoState.dynamicTiles.diceSixIdx) score += 140;
        if (myGlobal === ludoState.dynamicTiles.rocketIdx) score += 110;
        if (ludoState.style === 'arrow' && ARROW_MODE_SHORTCUTS[myGlobal]) score += 120;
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

function executeLudoTokenMove(color, tokenIdx) {
  if (ludoState.isAnimating || ludoState.phase !== 'MOVING' || ludoState.winner === 'paused') return;

  let diceVal = getActiveSelectedDieValue();
  let validMoves = getValidLudoTokenIndices(color, diceVal);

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
  ludoState.diceQueue.splice(ludoState.selectedQueueIdx, 1);
  ludoState.selectedQueueIdx = 0;
  renderDiceQueueTrays();

  const fromStep = ludoState.tokens[color][tokenIdx];
  const primaryToStep = fromStep === -1 ? 0 : fromStep + diceVal;

  animateTokenHopPath(color, tokenIdx, fromStep, primaryToStep, () => {
    ludoState.tokens[color][tokenIdx] = primaryToStep;

    checkSpecialTilesAfterLanding(color, tokenIdx, primaryToStep, (finalStep) => {
      ludoState.tokens[color][tokenIdx] = finalStep;
      let capturedInfo = null;

      if (finalStep === 56) {
        playLudoSfx('home');
        ludoState.bonusRolls++;
        const pt = getStepPixelCoord(color, 56, tokenIdx);
        spawnGoldBurst(pt.x, pt.y);
      }

      // پشکنینی کوشتنی داشی ڕکابەر (تەنها گەر خانە ئەمن نەبێت و ڕکابەر تەنها ١ داشی لێبێت)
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
        renderDynamicSpecialTiles();
        renderLudoTokens();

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

// پشکنینی زاری ٦ـی جووڵاو، ساروخی ١ تا ٨ خانەی جووڵاو، و تیرەکان (کە نۆرەی زیادە دەدەن)
function checkSpecialTilesAfterLanding(color, tokenIdx, currentStep, callback) {
  if (currentStep < 0 || currentStep > 50) {
    callback(currentStep);
    return;
  }

  const gIdx = getGlobalTrackIndex(color, currentStep);

  // ١. زاری شەشی سەر تەختە: زاری داهاتوو دڵنیا دەبێتە ٦ + شوێنی نیشانەکە دەگۆڕێت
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
    updateLudoHUD('🎲 زاری شەشت گرت! زاری داهاتووت دڵنیا دەبێتە ٦!');
  }

  // ٢. ساروخی جووڵاو: بازدان بە هەڕەمەکی لە ١ تا ٨ خانە + شوێنی ساروخ دەگۆڕێت
  if (gIdx === ludoState.dynamicTiles.rocketIdx) {
    const randomBoost = Math.floor(Math.random() * 8) + 1; // ١ تا ٨ خانە
    let nextStep = Math.min(50, currentStep + randomBoost);

    // ئەگەر خانەی کۆتایی ساروخ دیواری ٢ داشی ڕکابەر بێت، ١ خانە کەم دەکاتەوە تا نەچێتە سەری
    while (nextStep > currentStep && isCellProtectedByOpponentStack(color, getGlobalTrackIndex(color, nextStep))) {
      nextStep--;
    }

    ludoState.dynamicTiles.rocketIdx = pickRandomDynamicTileIndex([
      gIdx,
      ludoState.dynamicTiles.diceSixIdx
    ]);
    renderDynamicSpecialTiles();

    if (nextStep > currentStep) {
      const movedSteps = nextStep - currentStep;
      playLudoSfx('rocket');
      const pt = getStepPixelCoord(color, currentStep, tokenIdx);
      spawnGoldBurst(pt.x, pt.y);
      updateLudoHUD(`🚀 ساروخ تەقی! +${movedSteps} خانە چوویتە پێش!`);
      animateTokenHopPath(color, tokenIdx, currentStep, nextStep, () => {
        checkSpecialTilesAfterLanding(color, tokenIdx, nextStep, callback);
      }, true);
      return;
    }
  }

  // ٣. تیرەکانی مۆدی تیر (تیر بازت دەدات و نۆرەیەکی تر بەدەست دەهێنیت!)
  if (ludoState.style === 'arrow') {
    const uturn = ARROW_MODE_UTURNS.find(u => u.globalIdx === gIdx);
    if (uturn) {
      const jumpSteps = (uturn.owner === color && currentStep === 48) ? 3 : 2;
      const nextStep = Math.min(56, currentStep + jumpSteps);
      const blocked = nextStep <= 50 && isCellProtectedByOpponentStack(color, getGlobalTrackIndex(color, nextStep));
      if (nextStep > currentStep && !blocked) {
        playLudoSfx('arrow');
        ludoState.bonusRolls++; // نۆرەی زیادە بەهۆی تیرەوە
        updateLudoHUD('🏹 تیری پێچەوانە! بازدان + نۆرەیەکی زیادە!');
        animateTokenHopPath(color, tokenIdx, currentStep, nextStep, () => {
          checkSpecialTilesAfterLanding(color, tokenIdx, nextStep, callback);
        }, true);
        return;
      }
    }

    if (ARROW_MODE_SHORTCUTS[gIdx]) {
      const bonusSteps = ARROW_MODE_SHORTCUTS[gIdx].steps;
      const nextStep = Math.min(50, currentStep + bonusSteps);
      const blocked = isCellProtectedByOpponentStack(color, getGlobalTrackIndex(color, nextStep));
      if (nextStep > currentStep && !blocked) {
        playLudoSfx('arrow');
        ludoState.bonusRolls++; // نۆرەی زیادە بەهۆی تیرەوە
        updateLudoHUD('🏹 تیری کورتبڕ! بازدان + نۆرەیەکی زیادە!');
        animateTokenHopPath(color, tokenIdx, currentStep, nextStep, () => {
          checkSpecialTilesAfterLanding(color, tokenIdx, nextStep, callback);
        }, true);
        return;
      }
    }
  }

  callback(currentStep);
}

function finishOrContinueTurn(color) {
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
      } else if (isLudoOnline && ludoState.turnTimerSec === 0 && ludoIsHost) {
        setTimeout(() => autoPlayNextQueuedDie(color), 500);
      }
      return;
    } else {
      ludoState.diceQueue = [];
      renderDiceQueueTrays();
    }
  }

  if (ludoState.bonusRolls > 0) {
    ludoState.bonusRolls--;
    ludoState.phase = 'ROLLING';
    ludoState.diceRolled = false;
    ludoState.diceValue = null;
    startLudoTurnTimer();
    renderDiceQueueTrays();
    updateLudoHUD(
      color === ludoState.myColor
        ? '🎁 نۆرەی زیادەت وەرگرت! دووبارە زار هەڵبدە 🎲'
        : 'بەرامبەر نۆرەی زیادەی وەرگرت...'
    );
    renderLudoTokens();

    if (isLudoOnline && color !== ludoState.myColor && ludoState.turnTimerSec === 0 && ludoIsHost) {
      setTimeout(() => passLudoTurn(), 1000);
    }
    return;
  }

  if (!isLudoOnline || color === ludoState.myColor || ludoIsHost) {
    passLudoTurn();
  }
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

  const nextHint = ludoState.guaranteedNextSix[ludoState.turn] ? ' (🎲 ٦ـی دڵنیا ئامادەیە!)' : '';
  updateLudoHUD(
    ludoState.turn === ludoState.myColor
      ? `نۆرەی تۆیە — زارەکە هەڵبدە 🎲${nextHint}`
      : `نۆرەی ${ludoOppDisplayName}ـە...`
  );
  renderLudoTokens();

  if (isLudoOnline && ludoRoomRef && (ludoState.turn !== ludoState.myColor || ludoIsHost)) {
    ludoServerSeq++;
    ludoLastSeq = ludoServerSeq;
    ludoRoomRef.set({
      turn: ludoState.turn,
      diceValue: null,
      diceQueue: [],
      diceRolled: false,
      tokens: ludoState.tokens,
      dynamicTiles: ludoState.dynamicTiles,
      guaranteedNextSix: ludoState.guaranteedNextSix,
      winner: ludoState.winner || null,
      seq: ludoServerSeq,
      lastAction: { type: 'pass', by: ludoMySeat }
    });
  }
}

function getColorKurdishName(col) {
  const names = { red: 'سوور', green: 'سەوز', yellow: 'زەرد', blue: 'شین' };
  return names[col] || col;
}

// ============================================================================
// ٦. ڕووکاری زاری ٣ ڕەهەندی و پانێڵی یاریزانەکان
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
  const oppCol = isMyTurn ? (ludoState.activeColors.find(c => c !== myCol) || 'yellow') : ludoState.turn;
  const targetCrowns = ludoState.style === 'quick' ? 1 : 4;

  const turnBadge = document.getElementById('ludoTurnBadge');
  if (turnBadge) {
    const colLabel = getColorKurdishName(ludoState.turn);
    turnBadge.textContent = isMyTurn
      ? `نۆرەی تۆیە (${colLabel})`
      : `نۆرەی ${ludoOppDisplayName} (${colLabel})`;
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
  let curGold = Number(
    localStorage.getItem('yk_wallet_gold') ||
    localStorage.getItem('yk_gold') ||
    localStorage.getItem('yk_player_gold') ||
    0
  );
  if (window.YariWallet && YariWallet.gold !== undefined) {
    curGold = Number(YariWallet.gold);
  }
  const nextGold = curGold + prize;
  localStorage.setItem('yk_wallet_gold', String(nextGold));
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
  if (isLudoOnline && window.YariOnline) {
    YariOnline.leaveRoom();
  }
  if (typeof backToLudoLobby === 'function') {
    backToLudoLobby();
  }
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
// ٧. سیستمی ژووری ئۆنڵاین (online-engine.js integration)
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
    maxPlayers: (window.ludoMatchConfig && window.ludoMatchConfig.players) || 2,
    initialState: { started: false },
    onGameStart: ({ roomCode, isHost, mySeat, players }) => {
      startLudoOnlineSession(roomCode, isHost, mySeat, players);
    }
  });
}

function startLudoOnlineSession(roomCode, isHost, mySeat, players) {
  loadSavedMatchConfig();

  window.isLudoOnline = true;
  isLudoOnline = true;
  ludoIsHost = isHost;
  ludoMySeat = mySeat;
  ludoLastSeq = -1;
  ludoServerSeq = 0;
  onlineMoveQueue = [];
  isProcessingOnlineQueue = false;

  const activeCnt = (window.ludoMatchConfig && window.ludoMatchConfig.players) || 2;
  if (activeCnt === 4) {
    ludoState.activeColors = ['red', 'green', 'yellow', 'blue'];
    if (mySeat === 0) ludoState.myColor = 'red';
    else if (mySeat === 1) ludoState.myColor = 'green';
    else if (mySeat === 2) ludoState.myColor = 'yellow';
    else ludoState.myColor = 'blue';
  } else {
    ludoState.activeColors = ['red', 'yellow'];
    ludoState.myColor = (mySeat === 0) ? 'red' : 'yellow';
  }

  const me = YariOnline.getPlayer();
  const opp = players.find(p => p.seat !== mySeat) || { name: 'هاوڕێ', avatar: '' };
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
  ludoState.diceRolled = false;
  ludoState.isAnimating = false;
  ludoState.dynamicTiles = { diceSixIdx: d6Start, rocketIdx: rkStart };
  ludoState.guaranteedNextSix = { red: false, green: false, yellow: false, blue: false };
  ludoState.tokens = createInitialTokensMap();
  ludoState.hasCaptured = { red: false, green: false, yellow: false, blue: false };
  ludoState.winner = null;

  document.getElementById('ludoVisualModeScreen')?.classList.add('hidden-screen');

  const myNameEl = document.getElementById('ludoMyName');
  const oppNameEl = document.getElementById('ludoOppName');
  const myPanelAv = document.getElementById('ludoPanelMe');
  const oppPanelAv = document.getElementById('ludoPanelOpp');

  if (myNameEl) myNameEl.textContent = `${me.name} (${getColorKurdishName(ludoState.myColor)})`;
  if (oppNameEl) oppNameEl.textContent = `${ludoOppDisplayName}`;
  if (myPanelAv) myPanelAv.innerHTML = me.avatar ? `<img src="${me.avatar}" alt="">` : '🔥';
  if (oppPanelAv) oppPanelAv.innerHTML = opp.avatar ? `<img src="${opp.avatar}" alt="">` : '👑';

  initLudoPixi();
  refreshBoardOverlay();
  renderDynamicSpecialTiles();
  renderDiceQueueTrays();
  renderLudoTokens();
  startLudoTurnTimer();
  updateLudoHUD(ludoState.turn === ludoState.myColor ? 'نۆرەی تۆیە — زارەکە هەڵبدە 🎲' : `نۆرەی ${ludoOppDisplayName}ـە...`);

  if (ludoRoomRef && ludoRoomListener) {
    ludoRoomRef.off('value', ludoRoomListener);
  }
  ludoRoomRef = ykDB.ref(`rooms/ludo/${roomCode}/state`);

  if (isHost) {
    ludoRoomRef.set({
      turn: 'red',
      diceValue: null,
      diceQueue: [],
      diceRolled: false,
      tokens: ludoState.tokens,
      dynamicTiles: ludoState.dynamicTiles,
      guaranteedNextSix: ludoState.guaranteedNextSix,
      winner: null,
      style: ludoState.style,
      betAmount: ludoState.betAmount,
      playerCount: ludoState.activeColors.length,
      seq: 1,
      lastAction: { type: 'start', by: -1 }
    });
  }

  ludoRoomListener = ludoRoomRef.on('value', snap => {
    const st = snap.val();
    if (!st || !st.tokens) return;

    if (!isHost && st.style && st.style !== ludoState.style) {
      ludoState.style = st.style;
      ludoState.betAmount = st.betAmount;
      refreshBoardOverlay();
    }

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
    dynamicTiles: ludoState.dynamicTiles,
    guaranteedNextSix: ludoState.guaranteedNextSix,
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

function processNextOnlineMove() {
  if (onlineMoveQueue.length === 0) {
    isProcessingOnlineQueue = false;
    return;
  }
  isProcessingOnlineQueue = true;
  const act = onlineMoveQueue.shift();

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
        renderDynamicSpecialTiles();
        renderLudoTokens();
        processNextOnlineMove();
      });
    } else {
      ludoState.isAnimating = false;
      renderDynamicSpecialTiles();
      renderLudoTokens();
      processNextOnlineMove();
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

  if (fromOpp && (act.type === 'roll' || act.type === 'magic_roll' || act.type === 'diamond_reroll')) {
    const oppColor = st.turn || ludoState.activeColors.find(c => c !== ludoState.myColor);
    performDiceRollAnimation(oppColor, act.val, true);
    return;
  }

  if (fromOpp && act.type === 'diamond_reroll_normal') {
    const oppColor = st.turn || ludoState.activeColors.find(c => c !== ludoState.myColor);
    performDiceRollAnimation(oppColor, null, true);
    return;
  }

  const syncBoardState = () => {
    ludoState.turn = st.turn || 'red';
    ludoState.diceValue = st.diceValue || null;
    ludoState.diceQueue = Array.isArray(st.diceQueue) ? st.diceQueue : [];
    ludoState.diceRolled = !!st.diceRolled;
    ludoState.phase = ludoState.diceQueue.length > 0 && ludoState.diceRolled ? 'MOVING' : 'ROLLING';

    if (st.dynamicTiles) {
      ludoState.dynamicTiles = { ...st.dynamicTiles };
    }
    if (st.guaranteedNextSix) {
      ludoState.guaranteedNextSix = { ...st.guaranteedNextSix };
    }

    if (st.tokens) {
      ['red', 'green', 'yellow', 'blue'].forEach(col => {
        if (Array.isArray(st.tokens[col])) {
          ludoState.tokens[col] = st.tokens[col];
        }
      });
    }

    ludoState.winner = st.winner || null;

    startLudoTurnTimer();
    renderDynamicSpecialTiles();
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
    onlineMoveQueue.push(act);
    syncBoardState();
    if (!isProcessingOnlineQueue) {
      processNextOnlineMove();
    }
  } else {
    syncBoardState();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.ludoMatchConfig = window.ludoMatchConfig || {
    opponent: 'online',
    players: 2,
    style: 'arrow',
    magicDice: true,
    betIndex: 2
  };
  setTimeout(() => {
    initLudoPixi();
  }, 150);
});

window.addEventListener('beforeunload', () => {
  if (isLudoOnline && window.YariOnline) YariOnline.leaveRoom();
});