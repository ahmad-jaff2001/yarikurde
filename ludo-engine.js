// ============================================================================
// YARI KURDI - 4K ULTRA-HD 120FPS PIXI.JS v7 LUDO ENGINE (PRODUCTION FINAL)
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
  winner: 'paused'
};

let ludoPixiApp = null;
let boardOverlayLayer = null;
let dynamicTileLayer = null;
let ringLayer = null;
let shadowLayer = null;
let tokenLayer = null;
let fxLayer = null;
let uiLayer = null;

const ludoTweens = [];
const ludoTextureCache = new Map();
let ludoTurnInterval = null;
let burnDecisionTimeout = null;
let pulseClock = 0;
let dieChoiceContainer = null;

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
  const safeDelta = Math.min(deltaMS || 16.67, 60);
  pulseClock += safeDelta * 0.007;

  for (let i = ludoTweens.length - 1; i >= 0; i--) {
    const tw = ludoTweens[i];
    tw.elapsed += safeDelta;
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
    const bob = 1 + Math.sin(pulseClock * 0.9) * 0.09;
    const lift = Math.sin(pulseClock * 0.9) * 2.2;
    for (const child of dynamicTileLayer.children) {
      child.scale.set(bob);
      if (child._baseY !== undefined) child.y = child._baseY - lift;
    }
  }
}

// ============================================================================
// ٣. دروستکردنی پوول، ساروخی 3D، زاری ٦ـی 3D و تەختەی 4K Ultra-HD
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

function bake3DRocketTexture() {
  const SZ = 240;
  const canvas = document.createElement('canvas');
  canvas.width = SZ;
  canvas.height = SZ;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.translate(SZ / 2, SZ / 2);

  const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 96);
  aura.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
  aura.addColorStop(0.65, 'rgba(250, 204, 21, 0.22)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.fill();

  const outerFlame = ctx.createLinearGradient(0, 48, 0, 110);
  outerFlame.addColorStop(0, '#fef08a');
  outerFlame.addColorStop(0.45, '#f97316');
  outerFlame.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = outerFlame;
  ctx.beginPath();
  ctx.moveTo(-22, 48);
  ctx.quadraticCurveTo(0, 118, 22, 48);
  ctx.closePath();
  ctx.fill();

  const innerFlame = ctx.createLinearGradient(0, 48, 0, 88);
  innerFlame.addColorStop(0, '#ffffff');
  innerFlame.addColorStop(1, '#fde047');
  ctx.fillStyle = innerFlame;
  ctx.beginPath();
  ctx.moveTo(-11, 48);
  ctx.quadraticCurveTo(0, 92, 11, 48);
  ctx.closePath();
  ctx.fill();

  const drawFin = (dir) => {
    const fg = ctx.createLinearGradient(dir * 20, 10, dir * 64, 62);
    fg.addColorStop(0, '#ff4d4d');
    fg.addColorStop(0.6, '#dc2626');
    fg.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(dir * 26, 4);
    ctx.quadraticCurveTo(dir * 66, 26, dir * 56, 62);
    ctx.lineTo(dir * 24, 46);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#fecaca';
    ctx.stroke();
  };
  drawFin(-1);
  drawFin(1);

  const nozGrad = ctx.createLinearGradient(-22, 42, 22, 42);
  nozGrad.addColorStop(0, '#1e293b');
  nozGrad.addColorStop(0.5, '#64748b');
  nozGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = nozGrad;
  drawRoundedRectPath(ctx, -22, 38, 44, 18, 6);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  bodyGrad.addColorStop(0, '#94a3b8');
  bodyGrad.addColorStop(0.28, '#ffffff');
  bodyGrad.addColorStop(0.55, '#f1f5f9');
  bodyGrad.addColorStop(0.85, '#cbd5e1');
  bodyGrad.addColorStop(1, '#475569');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.bezierCurveTo(38, -55, 38, 10, 26, 44);
  ctx.lineTo(-26, 44);
  ctx.bezierCurveTo(-38, 10, -38, -55, 0, -96);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.bezierCurveTo(38, -55, 38, 10, 26, 44);
  ctx.lineTo(-26, 44);
  ctx.bezierCurveTo(-38, 10, -38, -55, 0, -96);
  ctx.closePath();
  ctx.clip();

  const noseGrad = ctx.createLinearGradient(-26, -96, 26, -42);
  noseGrad.addColorStop(0, '#ff6b6b');
  noseGrad.addColorStop(0.45, '#ef4444');
  noseGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = noseGrad;
  ctx.fillRect(-40, -100, 80, 56);

  ctx.fillStyle = '#fde047';
  ctx.fillRect(-40, -45, 80, 7);
  ctx.restore();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, -8, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fef08a';
  ctx.stroke();

  const glassGrad = ctx.createRadialGradient(-6, -14, 2, 0, -8, 17);
  glassGrad.addColorStop(0, '#e0f2fe');
  glassGrad.addColorStop(0.55, '#0284c7');
  glassGrad.addColorStop(1, '#082f49');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.arc(0, -8, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-6, -14, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return PIXI.Texture.from(canvas);
}

function bake3DDiceSixTexture() {
  const SZ = 220;
  const canvas = document.createElement('canvas');
  canvas.width = SZ;
  canvas.height = SZ;
  const ctx = canvas.getContext('2d');

  const glow = ctx.createRadialGradient(110, 110, 20, 110, 110, 100);
  glow.addColorStop(0, 'rgba(250, 204, 21, 0.72)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(110, 110, 100, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedRectPath(ctx, 32, 42, 156, 152, 34);
  ctx.fillStyle = '#92400e';
  ctx.fill();

  const dGrad = ctx.createLinearGradient(32, 26, 188, 182);
  dGrad.addColorStop(0, '#ffffff');
  dGrad.addColorStop(0.32, '#fef08a');
  dGrad.addColorStop(0.75, '#f59e0b');
  dGrad.addColorStop(1, '#b45309');
  drawRoundedRectPath(ctx, 32, 26, 156, 154, 34);
  ctx.fillStyle = dGrad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#fffbeb';
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  drawRoundedRectPath(ctx, 44, 34, 132, 46, 20);
  ctx.fill();

  const pips = [[76,66],[144,66],[76,103],[144,103],[76,140],[144,140]];
  pips.forEach(([px, py]) => {
    const pg = ctx.createRadialGradient(px - 3, py - 3, 2, px, py, 14);
    pg.addColorStop(0, '#ff6b6b');
    pg.addColorStop(0.6, '#dc2626');
    pg.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
  });

  return PIXI.Texture.from(canvas);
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

  ludoTextureCache.set('tile_dice_six', bake3DDiceSixTexture());
  ludoTextureCache.set('tile_rocket', bake3DRocketTexture());
}

function draw3DCurvedArrow(ctx, x1, y1, cxp, cyp, x2, y2, mainCol, lightCol, darkCol) {
  const ang = Math.atan2(y2 - cyp, x2 - cxp);
  const headLen = 46;
  const headSpread = Math.PI / 5.2;

  const shaftEndX = x2 - Math.cos(ang) * (headLen * 0.55);
  const shaftEndY = y2 - Math.sin(ang) * (headLen * 0.55);

  const drawHeadShape = (ox, oy) => {
    ctx.beginPath();
    ctx.moveTo(x2 + ox, y2 + oy);
    ctx.lineTo(x2 + ox - headLen * Math.cos(ang - headSpread), y2 + oy - headLen * Math.sin(ang - headSpread));
    ctx.lineTo(x2 + ox - (headLen * 0.62) * Math.cos(ang), y2 + oy - (headLen * 0.62) * Math.sin(ang));
    ctx.lineTo(x2 + ox - headLen * Math.cos(ang + headSpread), y2 + oy - headLen * Math.sin(ang + headSpread));
    ctx.closePath();
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // سێبەری 3D
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + 9);
  ctx.quadraticCurveTo(cxp, cyp + 9, shaftEndX, shaftEndY + 9);
  ctx.stroke();
  drawHeadShape(0, 9);
  ctx.fill();

  // قووڵایی دەرەوە
  ctx.strokeStyle = darkCol;
  ctx.fillStyle = darkCol;
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + 4);
  ctx.quadraticCurveTo(cxp, cyp + 4, shaftEndX, shaftEndY + 4);
  ctx.stroke();
  drawHeadShape(0, 4);
  ctx.fill();

  // چوارچێوەی سپی
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 21;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cxp, cyp, shaftEndX, shaftEndY);
  ctx.stroke();

  // لاشەی سەرەکیی 3D
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, lightCol);
  grad.addColorStop(0.5, mainCol);
  grad.addColorStop(1, darkCol);
  ctx.strokeStyle = grad;
  ctx.fillStyle = grad;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cxp, cyp, shaftEndX, shaftEndY);
  ctx.stroke();

  // بریقەی سەرەوە
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - 2);
  ctx.quadraticCurveTo(cxp, cyp - 2, shaftEndX, shaftEndY - 2);
  ctx.stroke();

  // خاڵی بنکی تیرەکە
  ctx.fillStyle = lightCol;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x1, y1, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // نوکی 3Dـی تیرەکە
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  drawHeadShape(0, 0);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function bakeBoardOverlayTexture() {
  const isArrowMode = (ludoState.style === 'arrow');
  const cacheKey = isArrowMode ? 'overlay_arrow_3d_v5' : 'overlay_classic_3d_v5';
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

  // نیشانەی ئەمنی ٤ خانەی دەستپێک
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

  // نیشانەی ئەستێرەی ٤ خانە ئەمنەکە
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

  // تیرە 3Dـیەکان (تەنها لە مۆدی تیر؛ مۆدی کلاسیک ١٠٠٪ پاکە!)
  if (isArrowMode) {
    const cornerArrowsDraw = [
      { r1: 9.5, c1: 6.5, cr: 8.78, cc: 6.22, r2: 8.5, c2: 5.5 },
      { r1: 6.5, c1: 5.5, cr: 6.22, cc: 6.22, r2: 5.5, c2: 6.5 },
      { r1: 5.5, c1: 8.5, cr: 6.22, cc: 8.78, r2: 6.5, c2: 9.5 },
      { r1: 8.5, c1: 9.5, cr: 8.78, cc: 8.78, r2: 9.5, c2: 8.5 }
    ];
    cornerArrowsDraw.forEach(a => {
      draw3DCurvedArrow(
        ctx,
        a.c1 * cs, a.r1 * cs,
        a.cc * cs, a.cr * cs,
        a.c2 * cs, a.r2 * cs,
        '#334155', '#facc15', '#0f172a'
      );
    });

    // ٤ تیری ڕەنگاوڕەنگی 3D (تەنها بۆ ڕەنگی خۆیان: لە step 48 بۆ step 51)
    draw3DCurvedArrow(ctx, 8.5 * cs, 13.5 * cs, 7.7 * cs, 14.65 * cs, 7.5 * cs, 13.5 * cs, '#ef4444', '#fca5a5', '#991b1b');
    draw3DCurvedArrow(ctx, 1.5 * cs, 8.5 * cs,  0.35 * cs, 7.7 * cs,  1.5 * cs, 7.5 * cs,  '#22c55e', '#86efac', '#14532d');
    draw3DCurvedArrow(ctx, 6.5 * cs, 1.5 * cs,  7.3 * cs, 0.35 * cs,  7.5 * cs, 1.5 * cs,  '#eab308', '#fef08a', '#854d0e');
    draw3DCurvedArrow(ctx, 13.5 * cs, 6.5 * cs, 14.65 * cs, 7.3 * cs, 13.5 * cs, 7.5 * cs, '#3b82f6', '#93c5fd', '#1e3a8a');
  }

  const tex = PIXI.Texture.from(canvas);
  ludoTextureCache.set(cacheKey, tex);
  return tex;
}

// ============================================================================
// ٤. دامەزراندنی PixiJS v7 و ڕێندەرکردنی تەختە، ساروخ و داشەکان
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
    uiLayer = new PIXI.Container();

    boardOverlayLayer.eventMode = 'static';
    boardOverlayLayer.on('pointertap', () => clearDieChoiceBubble());

    ludoPixiApp.stage.addChild(
      boardOverlayLayer,
      dynamicTileLayer,
      ringLayer,
      shadowLayer,
      tokenLayer,
      fxLayer,
      uiLayer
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

  // تەنها لە مۆدی تیر ساروخ و زاری ٦ دەردەکەون
  if (ludoState.style !== 'arrow') return;

  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);

  const drawDynamicTile = (globalIdx, texKey, sizeMul, tiltRad = 0) => {
    if (globalIdx === null || globalIdx === undefined || !LUDO_MAIN_PATH[globalIdx]) return;
    const [r, c] = LUDO_MAIN_PATH[globalIdx];
    const pt = applyPerspectivePoint((c + 0.5) * cw, (r + 0.5) * ch);

    const holder = new PIXI.Container();
    holder.position.set(pt.x, pt.y);
    holder._baseY = pt.y;

    const sh = new PIXI.Sprite(ludoTextureCache.get('token_shadow'));
    sh.anchor.set(0.5);
    sh.width = cs * 0.92;
    sh.height = cs * 0.48;
    sh.position.set(0, cs * 0.34);
    sh.alpha = 0.65;
    holder.addChild(sh);

    const sp = new PIXI.Sprite(ludoTextureCache.get(texKey));
    sp.anchor.set(0.5);
    sp.width = cs * sizeMul;
    sp.height = cs * sizeMul;
    sp.rotation = tiltRad;
    holder.addChild(sp);

    dynamicTileLayer.addChild(holder);
  };

  drawDynamicTile(ludoState.dynamicTiles.diceSixIdx, 'tile_dice_six', 0.98, 0);
  drawDynamicTile(ludoState.dynamicTiles.rocketIdx, 'tile_rocket', 1.15, Math.PI / 6);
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

function clearDieChoiceBubble() {
  if (dieChoiceContainer && !dieChoiceContainer.destroyed) {
    dieChoiceContainer.destroy({ children: true });
  }
  dieChoiceContainer = null;
}

function showTokenDieChoiceBubble(tx, ty, color, tokenIdx, uniqueDice) {
  clearDieChoiceBubble();
  if (!ludoPixiApp || !uiLayer) return;

  dieChoiceContainer = new PIXI.Container();
  const btnW = 44;
  const btnH = 32;
  const gap = 6;
  const totalW = uniqueDice.length * btnW + (uniqueDice.length - 1) * gap;
  const padX = 8;
  const boxW = totalW + padX * 2;
  const boxH = btnH + 10;

  const startX = Math.max(10, Math.min(ludoPixiApp.screen.width - boxW - 10, tx - boxW / 2));
  const posY = ty < 64 ? ty + 28 : ty - boxH - 22;

  const panel = new PIXI.Graphics();
  panel.beginFill(0x071a4a, 0.96);
  panel.lineStyle(2, 0xfacc15, 1);
  panel.drawRoundedRect(startX, posY, boxW, boxH, 12);
  panel.endFill();
  dieChoiceContainer.addChild(panel);

  uniqueDice.forEach((dVal, i) => {
    const bx = startX + padX + i * (btnW + gap);
    const by = posY + 5;

    const btn = new PIXI.Container();
    btn.position.set(bx, by);
    btn.eventMode = 'static';
    btn.cursor = 'pointer';

    const bg = new PIXI.Graphics();
    bg.beginFill(0xfacc15, 1);
    bg.lineStyle(1.5, 0xffffff, 0.95);
    bg.drawRoundedRect(0, 0, btnW, btnH, 8);
    bg.endFill();

    const lbl = new PIXI.Text(`+${dVal}`, {
      fontFamily: 'Vazirmatn, sans-serif',
      fontSize: 14,
      fontWeight: '900',
      fill: '#451a03'
    });
    lbl.anchor.set(0.5);
    lbl.position.set(btnW / 2, btnH / 2);

    btn.addChild(bg, lbl);
    btn.on('pointertap', (e) => {
      e.stopPropagation();
      clearDieChoiceBubble();
      executeLudoTokenMove(color, tokenIdx, dVal);
    });

    dieChoiceContainer.addChild(btn);
  });

  uiLayer.addChild(dieChoiceContainer);
}

function getAllMovableTokenIndicesForQueue(color) {
  const movableSet = new Set();
  ludoState.diceQueue.forEach(dVal => {
    getValidLudoTokenIndices(color, dVal).forEach(tIdx => movableSet.add(tIdx));
  });
  return [...movableSet];
}

function renderLudoTokens(hideTokenKey = null) {
  if (!ludoPixiApp) return;
  clearDieChoiceBubble();
  ringLayer.removeChildren();
  shadowLayer.removeChildren();
  tokenLayer.removeChildren();

  const skipKey = hideTokenKey || window.activeAnimatingTokenKey;
  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);

  const isMyTurnToMove = (
    !ludoState.isAnimating &&
    !isProcessingOnlineQueue &&
    !ludoState.winner &&
    ludoState.phase === 'MOVING' &&
    ludoState.turn === ludoState.myColor &&
    ludoState.diceQueue.length > 0
  );

  const validMoves = isMyTurnToMove
    ? getAllMovableTokenIndicesForQueue(ludoState.myColor)
    : [];

  const cellGroups = {};
  ludoState.activeColors.forEach(col => {
    ludoState.tokens[col].forEach((step, idx) => {
      if (skipKey === `${col}_${idx}`) return;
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
        // مەودای فراوانی دەستلێدان بۆ مۆبایل (تەواوی قەبارەی داشەکە + لێوار)
        sp.hitArea = new PIXI.Circle(0, 0, 175);
        sp.on('pointertap', (e) => {
          e.stopPropagation();
          const usableDice = ludoState.diceQueue.filter(v =>
            getValidLudoTokenIndices(item.col, v).includes(item.idx)
          );
          const uniqueDice = [...new Set(usableDice)];

          if (uniqueDice.length > 1) {
            showTokenDieChoiceBubble(tx, ty, item.col, item.idx, uniqueDice);
            updateLudoHUD(`هەڵبژێرە بە کام زار (${uniqueDice.join(' یان ')}) بجووڵێت`);
          } else if (uniqueDice.length === 1) {
            clearDieChoiceBubble();
            executeLudoTokenMove(item.col, item.idx, uniqueDice[0]);
          }
        });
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

// ============================================================================
// ٥. ئەنیمەیشنەکان: بازدان، فڕینی ساروخی 3D، خلیسکانی تیر و کوشتن
// ============================================================================
function animateTokenHopPath(color, tokenIdx, fromStep, toStep, onDone, fastMode = false) {
  if (!ludoPixiApp) {
    if (onDone) onDone();
    return;
  }

  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);
  const baseSize = cs * 1.04;
  const hideKey = `${color}_${tokenIdx}`;
  window.activeAnimatingTokenKey = hideKey;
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
      if (!flyShadow.destroyed) flyShadow.destroy();
      if (!flyToken.destroyed) flyToken.destroy();
      if (onDone) onDone();
      return;
    }

    const nextPt = waypoints[wIdx];
    const startX = curX;
    const startY = curY;
    const jumpHeight = fromStep === -1 ? cs * 0.95 : (fastMode ? cs * 0.48 : cs * 0.62);
    const duration = fromStep === -1 ? 180 : (fastMode ? 75 : 115);

    playLudoSfx('hop');

    const driver = { t: 0 };
    addLudoTween({
      target: driver,
      from: { t: 0 },
      to: { t: 1 },
      duration: duration,
      ease: t => t,
      onUpdate: (raw) => {
        if (flyToken.destroyed || flyShadow.destroyed) return;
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

function spawnExhaustSpark(x, y) {
  if (!fxLayer) return;
  const p = new PIXI.Graphics();
  const colors = [0xfef08a, 0xf97316, 0xef4444, 0x38bdf8];
  p.beginFill(colors[Math.floor(Math.random() * colors.length)], 0.95);
  p.drawCircle(0, 0, 2.5 + Math.random() * 2.5);
  p.endFill();
  p.position.set(x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 8);
  fxLayer.addChild(p);
  addLudoTween({
    target: p,
    from: { alpha: 0.95, x: p.x, y: p.y },
    to: { alpha: 0, x: p.x + (Math.random() - 0.5) * 18, y: p.y + (Math.random() - 0.5) * 18 },
    duration: 240,
    onComplete: () => { if (!p.destroyed) p.destroy(); }
  });
}

// فڕینی ساروخی 3D بە داشەکەوە لە ناویدا (هەنگاو نانێت، ڕاستەوخۆ دەفڕێت!)
function animateRocketFlight(color, tokenIdx, fromStep, toStep, onDone) {
  if (!ludoPixiApp) {
    if (onDone) onDone();
    return;
  }

  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);
  const hideKey = `${color}_${tokenIdx}`;
  window.activeAnimatingTokenKey = hideKey;
  renderLudoTokens(hideKey);

  const pathPts = [];
  for (let s = fromStep; s <= toStep; s++) {
    pathPts.push(getStepPixelCoord(color, s, tokenIdx));
  }
  if (pathPts.length < 2) {
    if (onDone) onDone();
    return;
  }

  playLudoSfx('rocket');

  const shipShadow = new PIXI.Sprite(ludoTextureCache.get('token_shadow'));
  shipShadow.anchor.set(0.5);
  shipShadow.width = cs * 1.25;
  shipShadow.height = cs * 0.7;
  shipShadow.alpha = 0.5;
  fxLayer.addChild(shipShadow);

  const ship = new PIXI.Container();
  const rocketSp = new PIXI.Sprite(ludoTextureCache.get('tile_rocket'));
  rocketSp.anchor.set(0.5);
  rocketSp.width = cs * 1.9;
  rocketSp.height = cs * 1.9;

  const riderToken = new PIXI.Sprite(ludoTextureCache.get(`token_${color}`));
  riderToken.anchor.set(0.5);
  riderToken.width = cs * 0.62;
  riderToken.height = cs * 0.62;
  riderToken.position.set(0, -cs * 0.08);

  ship.addChild(rocketSp, riderToken);
  ship.position.set(pathPts[0].x, pathPts[0].y);
  fxLayer.addChild(ship);

  const totalSegs = pathPts.length - 1;
  const totalDuration = Math.max(420, Math.min(900, totalSegs * 110));
  let sparkTick = 0;

  const driver = { t: 0 };
  addLudoTween({
    target: driver,
    from: { t: 0 },
    to: { t: 1 },
    duration: totalDuration,
    ease: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
    onUpdate: (raw, eased) => {
      if (ship.destroyed || shipShadow.destroyed) return;
      const exactIdx = eased * totalSegs;
      const segIdx = Math.min(totalSegs - 1, Math.floor(exactIdx));
      const localT = exactIdx - segIdx;

      const pA = pathPts[segIdx];
      const pB = pathPts[segIdx + 1];

      const gx = pA.x + (pB.x - pA.x) * localT;
      const gy = pA.y + (pB.y - pA.y) * localT;
      const altitude = Math.sin(raw * Math.PI) * cs * 1.35;

      ship.position.set(gx, gy - altitude);
      const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
      ship.rotation = ang + Math.PI / 2;

      const scalePop = 1 + Math.sin(raw * Math.PI) * 0.28;
      ship.scale.set(scalePop);

      shipShadow.position.set(gx + altitude * 0.25, gy + cs * 0.28);
      shipShadow.alpha = 0.55 - Math.sin(raw * Math.PI) * 0.28;

      sparkTick++;
      if (sparkTick % 2 === 0) {
        const tailX = gx - Math.cos(ang) * cs * 0.55;
        const tailY = (gy - altitude) - Math.sin(ang) * cs * 0.55;
        spawnExhaustSpark(tailX, tailY);
      }
    },
    onComplete: () => {
      const endPt = pathPts[pathPts.length - 1];
      spawnGoldBurst(endPt.x, endPt.y);
      if (!ship.destroyed) ship.destroy({ children: true });
      if (!shipShadow.destroyed) shipShadow.destroy();
      if (onDone) onDone();
    }
  });
}

// خلیسکان بەسەر تیردا تا ڕێک لە نوکی تیرەکە دەوەستێت
function animateArrowSlide(color, tokenIdx, fromStep, toStep, onDone) {
  if (!ludoPixiApp) {
    if (onDone) onDone();
    return;
  }

  const { cw, ch } = getCellMetrics();
  const cs = Math.min(cw, ch);
  const baseSize = cs * 1.04;
  const hideKey = `${color}_${tokenIdx}`;
  window.activeAnimatingTokenKey = hideKey;
  renderLudoTokens(hideKey);

  const startPt = getStepPixelCoord(color, fromStep, tokenIdx);
  const endPt = getStepPixelCoord(color, toStep, tokenIdx);

  playLudoSfx('arrow');

  const flyShadow = new PIXI.Sprite(ludoTextureCache.get('token_shadow'));
  flyShadow.anchor.set(0.5);
  flyShadow.width = baseSize;
  flyShadow.height = baseSize;
  flyShadow.position.set(startPt.x, startPt.y + 4);
  fxLayer.addChild(flyShadow);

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
    duration: 280,
    ease: t => 1 - Math.pow(1 - t, 3),
    onUpdate: (raw, eased) => {
      if (flyToken.destroyed || flyShadow.destroyed) return;
      const arc = Math.sin(raw * Math.PI) * cs * 0.55;
      const gx = startPt.x + (endPt.x - startPt.x) * eased;
      const gy = startPt.y + (endPt.y - startPt.y) * eased;
      flyToken.position.set(gx, gy - arc);
      const pop = 1 + Math.sin(raw * Math.PI) * 0.22;
      flyToken.width = baseSize * pop;
      flyToken.height = baseSize * pop;
      flyShadow.position.set(gx, gy + 4);
    },
    onComplete: () => {
      spawnGoldBurst(endPt.x, endPt.y);
      if (!flyShadow.destroyed) flyShadow.destroy();
      if (!flyToken.destroyed) flyToken.destroy();
      if (onDone) onDone();
    }
  });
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
      if (flyToken.destroyed) return;
      const arc = Math.sin(raw * Math.PI);
      const gx = startPt.x + (endPt.x - startPt.x) * raw;
      const gy = startPt.y + (endPt.y - startPt.y) * raw - arc * cs * 1.6;
      flyToken.position.set(gx, gy);
      flyToken.rotation = raw * Math.PI * 4;
    },
    onComplete: () => {
      if (!flyToken.destroyed) flyToken.destroy();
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
      onComplete: () => { if (!p.destroyed) p.destroy(); }
    });
  }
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
    } else if (isLudoOnline && ludoState.turnTimerSec <= -3) {
      // گەر ڕکابەر بۆ ٣ چرکەی زیادەش نەجووڵا، نۆرەکە بە دڵنیایی دەگوازرێتەوە
      ludoState.isAnimating = false;
      isProcessingOnlineQueue = false;
      passLudoTurn();
    }
  }, 1000);
}
function updateTimerPills() {
  const myT = document.getElementById('ludoMyTimer');
  const oppT = document.getElementById('ludoOppTimer');
  const isMyTurn = (ludoState.turn === ludoState.myColor);
  const shownSec = Math.max(0, ludoState.turnTimerSec);
  if (myT) {
    myT.textContent = isMyTurn ? `${shownSec}s` : '--';
    myT.style.opacity = isMyTurn ? '1' : '0.45';
  }
  if (oppT) {
    oppT.textContent = !isMyTurn ? `${shownSec}s` : '--';
    oppT.style.opacity = !isMyTurn ? '1' : '0.45';
  }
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

  performLocalDiceRoll(ludoState.myColor, null);
}

function useMagicDiceNumber(chosenNum) {
  document.getElementById('magicDicePicker')?.classList.add('hidden');
  if (ludoState.isAnimating || ludoState.winner === 'paused' || isProcessingOnlineQueue) return;
  if (ludoState.turn !== ludoState.myColor || ludoState.phase !== 'ROLLING') return;

  const val = Math.max(1, Math.min(6, Number(chosenNum) || 6));
  performLocalDiceRoll(ludoState.myColor, val);
}

function playRemoteRollAnimation(oppColor, val, syncedQueue, onDone) {
  playLudoSfx('dice');
  const diceBox = document.getElementById('ludoOppDiceBox');
  if (diceBox) {
    diceBox.classList.add('dice-rolling');
    setTimeout(() => diceBox.classList.remove('dice-rolling'), 320);
  }
  setTimeout(() => {
    ludoState.diceValue = val;
    if (window.Yari4D) Yari4D.roll3DDice(val, true);
    if (Array.isArray(syncedQueue)) {
      ludoState.diceQueue = [...syncedQueue];
    }
    if (val === 6) playLudoSfx('six');
    renderDiceQueueTrays();
    updateLudoHUD(`${getDisplayNameForColor(oppColor)} زاری هەڵدا: (${val})`);
    if (onDone) onDone();
  }, 320);
}

function performLocalDiceRoll(color, forcedVal = null, diamondCost = 0) {
  clearDieChoiceBubble();
  ludoState.isAnimating = true;
  playLudoSfx('dice');

  const diceBox = document.getElementById('ludoDiceBox');
  if (diceBox) {
    diceBox.classList.add('dice-rolling');
    setTimeout(() => diceBox.classList.remove('dice-rolling'), 320);
  }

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
    if (window.Yari4D) Yari4D.roll3DDice(val, false);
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
        document.getElementById('threeSixBurnBanner')?.classList.remove('hidden');
        document.getElementById('ludoRerollBtn')?.classList.add('burn-alert');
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
        updateLudoHUD(`نۆرەی ${getDisplayNameForColor(nextTurn)}ـە...`);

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
          playerName: mySenderName
        }
      });
    }

    const qText = ludoState.diceQueue.join(' + ');
    updateLudoHUD(`زارەکانت (${qText}) ئامادەن — داشێک بجووڵێنە`);
    checkAutoMoveForHuman(color);
  }, 320);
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

function deductMatchBetGold(betAmount) {
  const amount = Number(betAmount) || 0;
  if (amount <= 0) return;
  let curGold = Number(
    localStorage.getItem('yk_wallet_gold') ||
    localStorage.getItem('yk_gold') ||
    localStorage.getItem('yk_player_gold') ||
    0
  );
  if (window.YariWallet) {
    if (typeof YariWallet.getBalance === 'function' && YariWallet.getBalance().gold !== undefined) {
      curGold = Number(YariWallet.getBalance().gold);
    } else if (YariWallet.gold !== undefined) {
      curGold = Number(YariWallet.gold);
    }
  }
  const nextGold = Math.max(0, curGold - amount);
  localStorage.setItem('yk_wallet_gold', String(nextGold));
  localStorage.setItem('yk_gold', String(nextGold));
  localStorage.setItem('yk_player_gold', String(nextGold));

  if (window.YariWallet) {
    if (typeof YariWallet.spendGold === 'function') {
      YariWallet.spendGold(amount);
    } else if (typeof YariWallet.addGold === 'function') {
      YariWallet.addGold(-amount);
    } else {
      YariWallet.gold = nextGold;
    }
  }

  const uid = localStorage.getItem('yk_player_uid');
  const db = window.ykDB || (window.firebase && firebase.apps && firebase.apps.length ? firebase.database() : null);
  if (db && uid) {
    db.ref(`players/${uid}/gold`).set(nextGold);
  }
}
function getCurrentRerollDiamondCost() {
  return 2 * Math.pow(2, ludoState.rerollCount || 0);
}

function updateRerollButtonUI() {
  const cost = getCurrentRerollDiamondCost();
  const btnSpan = document.querySelector('#ludoRerollBtn span');
  if (btnSpan) btnSpan.textContent = `🔄 ${cost}`;
  const burnSpan = document.querySelector('#threeSixBurnBanner span');
  if (burnSpan) burnSpan.textContent = `🔥 ٣ شەش هات! دوگمەی (${cost} 💎) دابگرە`;
}

function spawn3DDiamondCanvasBurst(isFromMe) {
  if (!ludoPixiApp || !fxLayer) return;
  const cx = ludoPixiApp.screen.width / 2;
  const startY = isFromMe ? ludoPixiApp.screen.height * 0.85 : ludoPixiApp.screen.height * 0.15;
  const targetY = ludoPixiApp.screen.height * 0.44;

  const gem = new PIXI.Graphics();
  gem.beginFill(0x38bdf8, 0.96);
  gem.lineStyle(3, 0xffffff, 1);
  gem.drawPolygon([0, -24, 22, -4, 0, 26, -22, -4]);
  gem.endFill();
  gem.beginFill(0xe0f2fe, 0.85);
  gem.drawPolygon([0, -24, 10, -4, 0, 4, -10, -4]);
  gem.endFill();
  gem.position.set(cx, startY);
  fxLayer.addChild(gem);

  const driver = { t: 0 };
  addLudoTween({
    target: driver,
    from: { t: 0 },
    to: { t: 1 },
    duration: 560,
    ease: t => 1 - Math.pow(1 - t, 3),
    onUpdate: (raw, eased) => {
      if (gem.destroyed) return;
      gem.position.set(cx, startY + (targetY - startY) * eased);
      gem.scale.set(Math.cos(raw * Math.PI * 3) * (1 + raw * 0.65), 1 + raw * 0.65);
    },
    onComplete: () => {
      if (!gem.destroyed) gem.destroy();
      for (let i = 0; i < 24; i++) {
        const shard = new PIXI.Graphics();
        shard.beginFill(i % 2 === 0 ? 0x38bdf8 : 0xfef08a, 1);
        shard.drawPolygon([0, -5, 4, 0, 0, 5, -4, 0]);
        shard.endFill();
        shard.position.set(cx, targetY);
        fxLayer.addChild(shard);
        const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
        const dist = 36 + Math.random() * 68;
        addLudoTween({
          target: shard,
          from: { x: cx, y: targetY, alpha: 1, rotation: 0 },
          to: { x: cx + Math.cos(ang) * dist, y: targetY + Math.sin(ang) * dist, alpha: 0, rotation: 5 },
          duration: 520,
          onComplete: () => { if (!shard.destroyed) shard.destroy(); }
        });
      }
    }
  });
}

function show3DDiamondRerollAlert(playerName, cost, isMe) {
  playLudoSfx('diamond');
  spawn3DDiamondCanvasBurst(isMe);

  const box = document.getElementById('diamond3DAlertOverlay');
  if (!box) return;

  const titleTxt = isMe ? '💎 دووبارە هەڵدانەوەی شاهانە!' : `💎 ${playerName} ئەڵماسی بەکارهێنا!`;
  const subTxt = isMe
    ? `بڕی (${cost}) ئەڵماست دا — زارەکەت هەڵدەدرێتەوە`
    : `بڕی (${cost}) ئەڵماسی دا بۆ دووبارە هەڵدانەوەی زارەکەی!`;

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
  if (color !== ludoState.myColor || ludoState.turn !== color) return;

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
          updateLudoHUD('🏆 پیرۆزە پاڵەوان! یارییەکەت بردەوە!');

          if (isLudoOnline) {
            pushOnlineLudoMoveState(color, tokenIdx, animSteps, capturedInfo);
          }
          showLudoWinModal(true);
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
        updateLudoHUD(`نۆرەی ${getDisplayNameForColor(nextTurn)}ـە...`);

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
    ludoState.bonusRolls++;
    animSteps.push({ kind: 'arrow', from: currentStep, to: coloredArrow.tipStep });
    updateLudoHUD(`🏹 تیری ${getColorKurdishName(color)}! ڕێک چوویتە نوکی تیرەکە + نۆرەی زار!`);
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
      ludoState.bonusRolls++;
      animSteps.push({ kind: 'arrow', from: currentStep, to: nextStep });
      updateLudoHUD('🏹 تیر! ڕێک چوویتە نوکی تیرەکە + نۆرەی زار!');
      animateArrowSlide(color, tokenIdx, currentStep, nextStep, () => {
        callback(nextStep);
      });
      return;
    }
  }

  callback(currentStep);
}

function passLudoTurn() {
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
// ٧. ڕووکاری زاری ٣ ڕەهەندی، پانێڵەکان، ئیمۆجی و خەڵاتی گۆڵد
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
      : `نۆرەی ${getDisplayNameForColor(ludoState.turn)} (${colLabel})`;
  }

  const stText = document.getElementById('ludoStatusText');
  if (stText && statusMsg) stText.textContent = statusMsg;

  const oppNameEl = document.getElementById('ludoOppName');
  if (oppNameEl && ludoPlayersByColor[oppCol]) {
    oppNameEl.textContent = ludoPlayersByColor[oppCol].name;
  }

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
    const canRollNow = (isMyTurn && ludoState.phase === 'ROLLING' && !ludoState.isAnimating && !isProcessingOnlineQueue);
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
    const aid = makeOnlineActionId();
    lastProcessedActionId = aid;
    ludoRoomRef.update({
      lastAction: { id: aid, type: 'reaction', by: ludoMySeat, text: txt }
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

let poolMatchNameTimer = null;

function showPoolMatchmakingScreen() {
  const overlay = document.getElementById('ludoMatchmakingOverlay');
  if (!overlay) return;

  const me = (window.YariOnline && typeof YariOnline.getPlayer === 'function')
    ? YariOnline.getPlayer()
    : {
        name: localStorage.getItem('yk_player_name') || 'تۆ',
        avatar: localStorage.getItem('yk_player_avatar') || 'images.png/controller.png'
      };

  const myAv = document.getElementById('poolMyAvatar');
  const myNm = document.getElementById('poolMyName');
  const prizeEl = document.getElementById('poolMatchPrizeTxt');
  const reel = document.getElementById('poolOppReel');
  const oppNm = document.getElementById('poolOppName');
  const statusEl = document.getElementById('poolMatchStatusTxt');

  const bet = Number(ludoState.betAmount) || 500;
  const playersCount = (window.ludoMatchConfig && window.ludoMatchConfig.players) || 2;
  if (prizeEl) prizeEl.textContent = (bet * playersCount).toLocaleString('en-US');
  if (myAv) myAv.src = me.avatar || 'images.png/controller.png';
  if (myNm) myNm.textContent = me.name || 'تۆ';
  if (statusEl) statusEl.textContent = '🔍 بەدوای ڕکابەرێکدا دەگەڕێت...';

  const fakeIcons = ['👑', '🦁', '🦅', '🔥', '🎯', '👑', '🦁', '🦅'];
  const fakeNames = ['کوردۆ', 'شێرکۆ', 'ئاریان', 'ژیار', 'ڕێبین', 'کاروان', 'سۆران', 'هەڵۆ'];

  if (reel) {
    reel.classList.add('spinning');
    reel.innerHTML = fakeIcons.map(ic => `<div class="pool-opp-reel-item">${ic}</div>`).join('');
  }

  clearInterval(poolMatchNameTimer);
  let nameIdx = 0;
  poolMatchNameTimer = setInterval(() => {
    if (oppNm) oppNm.textContent = fakeNames[nameIdx % fakeNames.length];
    nameIdx++;
  }, 110);

  overlay.classList.remove('hidden');
}

function cancelPoolMatchmaking() {
  clearInterval(poolMatchNameTimer);
  document.getElementById('ludoMatchmakingOverlay')?.classList.add('hidden');

  if (window.YariOnline) {
    if (typeof YariOnline.leaveRoom === 'function') YariOnline.leaveRoom();
    if (typeof YariOnline.closeLobby === 'function') YariOnline.closeLobby();
  }

  // داخستنی هەر پەنجەرەیەکی شاراوەی لۆبی
  document.querySelectorAll('button').forEach(b => {
    if (b.textContent.trim() === '✕' || b.textContent.trim() === '×') {
      const parentTxt = b.parentElement ? b.parentElement.textContent : '';
      if (parentTxt.includes('یاری ئۆنڵاین')) b.click();
    }
  });

  document.getElementById('ludoVisualModeScreen')?.classList.remove('hidden-screen');
}

function openLudoOnlineLobby(autoQuickMatch = false) {
  if (!window.YariOnline) {
    if (typeof openLudoInfoModal === 'function') {
      openLudoInfoModal('🌍 یاری ئۆنڵاین', 'سێرڤەری ئۆنڵاین ئامادەیە؛ تکایە پەڕەکە نوێ بکەرەوە.');
    }
    return;
  }

  loadSavedMatchConfig();
  if (autoQuickMatch) {
    showPoolMatchmakingScreen();
  }

  const pCount = (window.ludoMatchConfig && window.ludoMatchConfig.players) || 2;
  const roomCategory = autoQuickMatch
    ? `ludo_${ludoState.style}_${ludoState.playerCount}p_${ludoState.betAmount}`
    : `ludo_priv_${ludoState.betAmount}`;

  YariOnline.openLobby({
    gameType: roomCategory,
    gameTitle: 'لودۆی شاهانە',
    maxPlayers: pCount,
    initialState: { started: false },
    onGameStart: ({ roomCode, isHost, mySeat, players }) => {
      clearInterval(poolMatchNameTimer);
      const overlay = document.getElementById('ludoMatchmakingOverlay');

      if (overlay && !overlay.classList.contains('hidden')) {
        const opp = (Array.isArray(players) ? players : []).find(p => p.seat !== mySeat) || { name: 'ڕکابەر', avatar: '' };
        const reel = document.getElementById('poolOppReel');
        const oppNm = document.getElementById('poolOppName');
        const statusEl = document.getElementById('poolMatchStatusTxt');

        if (reel) {
          reel.classList.remove('spinning');
          reel.innerHTML = opp.avatar
            ? `<div class="pool-opp-reel-item"><img src="${opp.avatar}" onerror="this.src='images.png/controller.png'" alt=""></div>`
            : `<div class="pool-opp-reel-item">👑</div>`;
        }
        if (oppNm) oppNm.textContent = opp.name || 'ڕکابەر';
        if (statusEl) statusEl.textContent = '🔥 ڕکابەر دۆزرایەوە! یاری دەستپێدەکات...';
        playLudoSfx('six');

        setTimeout(() => {
          overlay.classList.add('hidden');
          startLudoOnlineSession(roomCode, isHost, mySeat, players, roomCategory);
        }, 850);
      } else {
        startLudoOnlineSession(roomCode, isHost, mySeat, players, roomCategory);
      }
    },
    onOpponentLeft: (opp) => {
      if (isLudoOnline && !ludoState.winner) {
        ludoState.winner = ludoState.myColor;
        clearInterval(ludoTurnInterval);
        updateLudoHUD(`🏆 ${opp?.name || 'ڕکابەر'} لە یارییەکە دەرچوو — تۆ بردتەوە!`);
        showLudoWinModal(true);
      }
    }
  });

  if (autoQuickMatch) {
    let tries = 0;
    const autoClickQuick = () => {
      const btns = Array.from(document.querySelectorAll('button'));
      const quickBtn = btns.find(b =>
        b.offsetParent !== null &&
        (b.textContent.includes('Quick Match') || b.textContent.includes('یاری خێرا'))
      );
      if (quickBtn) {
        quickBtn.click();
      } else if (tries < 20) {
        tries++;
        setTimeout(autoClickQuick, 30);
      }
    };
    requestAnimationFrame(autoClickQuick);
  }
}
function assignSeatsAndColors(playerCount, mySeat, playersList) {
  if (playerCount === 4) {
    ludoState.activeColors = ['red', 'green', 'yellow', 'blue'];
    const seatMap = ['red', 'green', 'yellow', 'blue'];
    ludoState.myColor = seatMap[mySeat % 4];
    ludoPlayersByColor = {};
    (playersList || []).forEach(p => {
      const col = seatMap[p.seat % 4];
      ludoPlayersByColor[col] = { name: p.name || 'یاریزان', avatar: p.avatar || '', seat: p.seat };
    });
  } else {
    ludoState.activeColors = ['red', 'yellow'];
    ludoState.myColor = (mySeat === 0) ? 'red' : 'yellow';
    ludoPlayersByColor = {};
    (playersList || []).forEach(p => {
      const col = (p.seat === 0) ? 'red' : 'yellow';
      ludoPlayersByColor[col] = { name: p.name || 'هاوڕێ', avatar: p.avatar || '', seat: p.seat };
    });
  }
}

function startLudoOnlineSession(roomCode, isHost, mySeat, players) {
  loadSavedMatchConfig();

  if (deductedRoomCode !== roomCode) {
    deductMatchBetGold(ludoState.betAmount);
    deductedRoomCode = roomCode;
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

  const totalPlayers = (Array.isArray(players) && players.length > 2) ? 4 : ludoState.playerCount;
  ludoState.playerCount = totalPlayers;
  assignSeatsAndColors(totalPlayers, mySeat, Array.isArray(players) ? players : []);

  const me = YariOnline.getPlayer();
  const opp = (Array.isArray(players) ? players : []).find(p => p.seat !== mySeat) || { name: 'هاوڕێ', avatar: '' };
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
  updateRerollButtonUI();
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
  updateLudoHUD(ludoState.turn === ludoState.myColor ? 'نۆرەی تۆیە — زارەکە هەڵبدە 🎲' : `نۆرەی ${getDisplayNameForColor(ludoState.turn)}ـە...`);

  if (ludoRoomRef && ludoRoomListener) {
    ludoRoomRef.off('value', ludoRoomListener);
  }
  const db = window.ykDB || (window.firebase && firebase.apps && firebase.apps.length ? firebase.database() : null);
  if (!db) return;
  ludoRoomRef = db.ref(`rooms/ludo/${roomCode}/state`);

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

  ludoRoomListener = ludoRoomRef.on('value', snap => {
    const st = snap.val();
    if (!st || !st.tokens) return;

    if (!isHost) {
      let needBoardRedraw = false;
      if (st.style && st.style !== ludoState.style) {
        ludoState.style = st.style;
        needBoardRedraw = true;
      }
      if (st.betAmount !== undefined) {
        ludoState.betAmount = Number(st.betAmount) || 500;
      }
      if (st.playerCount && st.playerCount !== ludoState.activeColors.length) {
        ludoState.playerCount = Number(st.playerCount) === 4 ? 4 : 2;
        assignSeatsAndColors(ludoState.playerCount, ludoMySeat, Array.isArray(players) ? players : []);
        needBoardRedraw = true;
      }
      if (needBoardRedraw) {
        refreshBoardOverlay();
        renderDynamicSpecialTiles();
      }
    }

    applyOnlineLudoSnapshot(st);
  });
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
    showSpeechBubble('ludoOppBubble', act.text);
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

function flushAllPendingTweens() {
  while (ludoTweens.length > 0) {
    ludoTweens.shift();
  }
  if (fxLayer) {
    fxLayer.removeChildren().forEach(c => { if (!c.destroyed) c.destroy({ children: true }); });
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
      show3DDiamondRerollAlert(act.playerName || getDisplayNameForColor(oppColor), Number(act.diamondCost), false);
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
  setTimeout(() => {
    initLudoPixi();
  }, 150);
});

window.addEventListener('beforeunload', () => {
  if (isLudoOnline && window.YariOnline) YariOnline.leaveRoom();
});