// ============================================================================
// YARI KURDI - HALO-Y ZAGROS (120+ FPS WEBGL + 1V1 ONLINE ENGINE) - PART 1
// ============================================================================

let pixiApp = null;
let haloAudioCtx = null;

// چینەکانی PixiJS WebGL
let skyLayer = null;
let mountainLayer = null;
let pillarsLayer = null;
let groundLayer = null;
let itemsLayer = null;
let eagleLayer = null;
let fxLayer = null;

const texCache = new Map();

// قەبارەی لۆجیکی جێگیر بۆ یەکسانیی فیزیا لەسەر هەموو شاشەیەک
let logicalW = 420;
let logicalH = 760;

// پێستەکانی هەڵۆ (Skins)
const SKINS = [
  { id: 'golden', name: 'هەڵۆی زێڕین', price: 0, body: '#78350f', wing: '#d97706', wingLight: '#fbbf24', head: '#fef3c7', beak: '#f59e0b', trailHex: 0xfbbf24 },
  { id: 'fire', name: 'هەڵۆی ئاگرین', price: 30, body: '#7f1d1d', wing: '#dc2626', wingLight: '#f97316', head: '#fef08a', beak: '#fb923c', trailHex: 0xf97316 },
  { id: 'night', name: 'هەڵۆی شەو', price: 60, body: '#1e1b4b', wing: '#4338ca', wingLight: '#38bdf8', head: '#e0f2fe', beak: '#94a3b8', trailHex: 0x38bdf8 },
  { id: 'kurd', name: 'هەڵۆی کوردستان', price: 100, body: '#14532d', wing: '#dc2626', wingLight: '#facc15', head: '#ffffff', beak: '#f59e0b', trailHex: 0xfacc15 }
];

let totalCoins = parseInt(localStorage.getItem('halo_coins') || '0', 10);
let bestScore = parseInt(localStorage.getItem('halo_best') || '0', 10);
let unlockedSkins = JSON.parse(localStorage.getItem('halo_skins') || '["golden"]');
let selectedSkin = localStorage.getItem('halo_selected') || 'golden';

// دۆخی ئۆنڵاین و ستۆدیۆ
let haloMode = 'online';
let haloBetFee = 500;
let isHaloOnline = false;
let haloRoomRef = null;
let haloRoomListener = null;
let haloMySeat = 0;
let haloIsHost = false;
let haloOppInfo = { name: 'ڕکابەر', avatar: 'images.png/controller.png' };
let haloOppState = { score: 0, alive: true };
let haloMatchFinished = false;
let haloDeductedRoom = '';

// بارودۆخی یاری
let state = 'MENU';
let score = 0;
let runCoins = 0;
let gameTime = 0;
let pipeSpawnTimer = 0;
let pipesSpawned = 0;
let speed = 3.25;
let shakeTime = 0;
let shakeIntensity = 0;
let levelBannerTimer = 0;
let gameOverCooldown = 0;

const eagle = {
  container: null,
  backWing: null,
  frontWing: null,
  bodySprite: null,
  shieldRing: null,
  fireRing: null,
  x: 110,
  y: 300,
  vy: 0,
  gravity: 0.42,
  jump: -7.5,
  radius: 18.5,
  wingPhase: 0,
  flapBoost: 0,
  shieldTimer: 0,
  fireTimer: 0,
  trail: [],
  trailGraphics: null
};

let skyGraphics = null;
let mountainGraphics = null;
let groundGraphics = null;

let pipes = [];
let items = [];
let particles = [];
let shockwaves = [];
let floatingTexts = [];
let clouds = [];
let stars = [];
let shootingStar = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 };

// ============================================================================
// ١. دەنگی خێرای Web Audio
// ============================================================================
function playTone(freq, endFreq, type, duration, vol = 0.11) {
  try {
    if (!haloAudioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      haloAudioCtx = new AudioCtx();
    }
    if (haloAudioCtx.state === 'suspended') haloAudioCtx.resume();
    const now = haloAudioCtx.currentTime;
    const osc = haloAudioCtx.createOscillator();
    const gain = haloAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(haloAudioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch (e) {}
}

// ============================================================================
// ٢. دروستکردنی تێکسچەرەکانی GPU بۆ 120+ FPS
// ============================================================================
function bakeAllHaloTextures() {
  SKINS.forEach(skin => {
    // لاشە و سەری هەڵۆ
    {
      const c = document.createElement('canvas');
      c.width = 140; c.height = 100;
      const ctx = c.getContext('2d');
      ctx.translate(65, 50);

      ctx.fillStyle = skin.head;
      ctx.beginPath();
      ctx.moveTo(-14, 1); ctx.lineTo(-42, -13); ctx.lineTo(-35, 0); ctx.lineTo(-42, 13);
      ctx.closePath(); ctx.fill();

      const bodyGrad = ctx.createLinearGradient(-22, -14, 22, 16);
      bodyGrad.addColorStop(0, skin.body); bodyGrad.addColorStop(1, skin.wing);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath(); ctx.ellipse(0, 2, 26, 16.5, 0, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(4, 3, 13, -0.5, 0.9); ctx.stroke();

      ctx.fillStyle = skin.head;
      ctx.beginPath(); ctx.arc(18, -5, 13, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = skin.beak;
      ctx.beginPath(); ctx.moveTo(28, -9); ctx.quadraticCurveTo(44, -5, 38, 6); ctx.lineTo(27, 2);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(21, -6.5, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(22.2, -7.5, 1.1, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = skin.body; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(16, -11); ctx.lineTo(26, -9); ctx.stroke();

      texCache.set(`eagle_body_${skin.id}`, PIXI.Texture.from(c));
    }

    // باڵی پێشەوە
    {
      const c = document.createElement('canvas');
      c.width = 90; c.height = 90;
      const ctx = c.getContext('2d');
      ctx.translate(45, 55);

      const wingGrad = ctx.createLinearGradient(-15, -35, 15, 12);
      wingGrad.addColorStop(0, skin.wingLight); wingGrad.addColorStop(1, skin.wing);
      ctx.fillStyle = wingGrad;
      ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-24, -36, 16, -24); ctx.quadraticCurveTo(18, 6, -6, 9);
      ctx.closePath(); ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
      texCache.set(`eagle_wing_front_${skin.id}`, PIXI.Texture.from(c));
    }

    // باڵی دواوە
    {
      const c = document.createElement('canvas');
      c.width = 80; c.height = 80;
      const ctx = c.getContext('2d');
      ctx.translate(40, 50);

      ctx.fillStyle = skin.body;
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-14, -30, 14, -22); ctx.lineTo(6, 4);
      ctx.closePath(); ctx.fill();

      texCache.set(`eagle_wing_back_${skin.id}`, PIXI.Texture.from(c));
    }
  });

  // خۆری زێڕین
  {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.translate(32, 32);
    ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 12; ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
    texCache.set('item_sun', PIXI.Texture.from(c));
  }

  // قەڵغانی پارێزەر
  {
    const c = document.createElement('canvas');
    c.width = 68; c.height = 68;
    const ctx = c.getContext('2d');
    ctx.translate(34, 34);
    ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14; ctx.fillStyle = '#0284c7';
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#bae6fd'; ctx.stroke();
    ctx.shadowBlur = 0; ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🛡️', 0, 1);
    texCache.set('item_shield', PIXI.Texture.from(c));
  }

  // ئاگری نەورۆز
  {
    const c = document.createElement('canvas');
    c.width = 68; c.height = 68;
    const ctx = c.getContext('2d');
    ctx.translate(34, 34);
    ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 15; ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#fde047'; ctx.stroke();
    ctx.shadowBlur = 0; ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🔥', 0, 1);
    texCache.set('item_fire', PIXI.Texture.from(c));
  }

  // گەردیلەی ڕووناکی
  {
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 24, 24);
    texCache.set('particle_dot', PIXI.Texture.from(c));
  }
}

// ============================================================================
// ٣. گونجاندنی شاشە و دروستکردنی هەڵۆکە
// ============================================================================
function updateViewportScale() {
  const container = document.getElementById('game-container');
  if (!pixiApp || !container) return;
  const cw = Math.max(300, container.clientWidth);
  const ch = Math.max(460, container.clientHeight);
  pixiApp.renderer.resize(cw, ch);
  logicalH = 760;
  logicalW = Math.round(logicalH * (cw / ch));
  pixiApp.stage.scale.set(ch / logicalH);
}

function buildEagleSprite() {
  eagle.container = new PIXI.Container();
  eagle.trailGraphics = new PIXI.Graphics();
  eagleLayer.addChild(eagle.trailGraphics);

  eagle.fireRing = new PIXI.Graphics();
  eagle.fireRing.lineStyle(3.5, 0xfbbf24, 0.95);
  eagle.fireRing.beginFill(0xf97316, 0.16);
  eagle.fireRing.drawCircle(0, 0, 32);
  eagle.fireRing.endFill();
  eagle.fireRing.visible = false;

  eagle.shieldRing = new PIXI.Graphics();
  eagle.shieldRing.lineStyle(3, 0x38bdf8, 0.95);
  eagle.shieldRing.beginFill(0x38bdf8, 0.16);
  eagle.shieldRing.drawCircle(0, 0, 30);
  eagle.shieldRing.endFill();
  eagle.shieldRing.visible = false;

  eagle.backWing = new PIXI.Sprite(texCache.get(`eagle_wing_back_${selectedSkin}`));
  eagle.backWing.anchor.set(0.5, 0.62); eagle.backWing.position.set(2, -2);
  eagle.bodySprite = new PIXI.Sprite(texCache.get(`eagle_body_${selectedSkin}`));
  eagle.bodySprite.anchor.set(0.46, 0.5);
  eagle.frontWing = new PIXI.Sprite(texCache.get(`eagle_wing_front_${selectedSkin}`));
  eagle.frontWing.anchor.set(0.5, 0.62); eagle.frontWing.position.set(-4, 0);

  eagle.container.addChild(eagle.fireRing, eagle.shieldRing, eagle.backWing, eagle.bodySprite, eagle.frontWing);
  eagleLayer.addChild(eagle.container);
}

function applySelectedEagleSkin() {
  const validSkin = SKINS.some(s => s.id === selectedSkin) ? selectedSkin : 'golden';
  if (!eagle.backWing) return;
  eagle.backWing.texture = texCache.get(`eagle_wing_back_${validSkin}`);
  eagle.bodySprite.texture = texCache.get(`eagle_body_${validSkin}`);
  eagle.frontWing.texture = texCache.get(`eagle_wing_front_${validSkin}`);
}

// ============================================================================
// ٤. ژینگەی زاگرۆس و دروستکردنی ستوونەکان (بە بەستنەوەی ئایتم بە بۆشاییەکەوە)
// ============================================================================
function initEnvironmentGraphics() {
  skyGraphics = new PIXI.Graphics(); skyLayer.addChild(skyGraphics);
  mountainGraphics = new PIXI.Graphics(); mountainLayer.addChild(mountainGraphics);
  groundGraphics = new PIXI.Graphics(); groundLayer.addChild(groundGraphics);

  clouds = Array.from({ length: 6 }, (_, i) => ({
    x: i * 110 + Math.random() * 50,
    y: 65 + Math.random() * 200,
    scale: 0.65 + Math.random() * 0.65,
    spd: 0.25 + Math.random() * 0.35
  }));
  stars = Array.from({ length: 55 }, () => ({
    x: Math.random() * 600,
    y: Math.random() * 440,
    r: Math.random() * 1.8 + 0.6,
    a: Math.random() * Math.PI * 2
  }));
}

function renderEnvironment() {
  const w = logicalW, h = logicalH;
  const phase = Math.floor(score / 15) % 3;

  skyGraphics.clear();
  if (phase === 0) {
    skyGraphics.beginFill(0x070b1e); skyGraphics.drawRect(0, 0, w, h * 0.45);
    skyGraphics.beginFill(0x13224d); skyGraphics.drawRect(0, h * 0.45, w, h * 0.32);
    skyGraphics.beginFill(0x1d4ed8); skyGraphics.drawRect(0, h * 0.77, w, h * 0.23);
  } else if (phase === 1) {
    skyGraphics.beginFill(0x1e0b36); skyGraphics.drawRect(0, 0, w, h * 0.42);
    skyGraphics.beginFill(0x831843); skyGraphics.drawRect(0, h * 0.42, w, h * 0.30);
    skyGraphics.beginFill(0xd97706); skyGraphics.drawRect(0, h * 0.72, w, h * 0.28);
  } else {
    skyGraphics.beginFill(0x0369a1); skyGraphics.drawRect(0, 0, w, h * 0.48);
    skyGraphics.beginFill(0x0ea5e9); skyGraphics.drawRect(0, h * 0.48, w, h * 0.30);
    skyGraphics.beginFill(0x7dd3fc); skyGraphics.drawRect(0, h * 0.78, w, h * 0.22);
  }
  skyGraphics.endFill();

  if (phase !== 2) {
    for (const st of stars) {
      skyGraphics.beginFill(0xffffff, Math.max(0.1, 0.35 + Math.sin(gameTime * 0.04 + st.a) * 0.45));
      skyGraphics.drawCircle(st.x % w, st.y, st.r); skyGraphics.endFill();
    }
    if (shootingStar.active) {
      skyGraphics.lineStyle(2, 0xffffff, shootingStar.life);
      skyGraphics.moveTo(shootingStar.x, shootingStar.y);
      skyGraphics.lineTo(shootingStar.x - shootingStar.vx * 4, shootingStar.y - shootingStar.vy * 4);
      skyGraphics.lineStyle(0);
    }
  }

  const cx = w * 0.78, cy = h * 0.16;
  if (phase === 0) {
    skyGraphics.beginFill(0xfde047, 0.18); skyGraphics.drawCircle(cx, cy, 38);
    skyGraphics.beginFill(0xfef9c3, 1); skyGraphics.drawCircle(cx, cy, 24); skyGraphics.endFill();
  } else {
    skyGraphics.beginFill(0xf59e0b, 0.22); skyGraphics.drawCircle(cx, cy, 46);
    skyGraphics.beginFill(0xfde047, 1); skyGraphics.drawCircle(cx, cy, 30); skyGraphics.endFill();
  }

  skyGraphics.beginFill(0xffffff, phase === 0 ? 0.07 : 0.24);
  for (const c of clouds) {
    skyGraphics.drawCircle(c.x, c.y, 22 * c.scale);
    skyGraphics.drawCircle(c.x + 18 * c.scale, c.y - 6 * c.scale, 26 * c.scale);
    skyGraphics.drawCircle(c.x + 38 * c.scale, c.y, 20 * c.scale);
  }
  skyGraphics.endFill();

  mountainGraphics.clear();
  mountainGraphics.beginFill(phase === 2 ? 0x1e40af : (phase === 1 ? 0x3b0764 : 0x0f172a), 1);
  mountainGraphics.moveTo(0, h);
  for (let x = -60; x <= w + 140; x += 105) {
    mountainGraphics.lineTo(x - ((gameTime * 0.45) % 105), h - 185 - Math.sin((x + Math.floor((gameTime * 0.45) / 105) * 105) * 0.018) * 55);
  }
  mountainGraphics.lineTo(w, h); mountainGraphics.closePath(); mountainGraphics.endFill();

  mountainGraphics.beginFill(phase === 2 ? 0x15803d : (phase === 1 ? 0x1e1b4b : 0x090f20), 1);
  mountainGraphics.moveTo(0, h);
  for (let x = -50; x <= w + 110; x += 82) {
    mountainGraphics.lineTo(x - ((gameTime * 1.0) % 82), h - 110 - Math.cos((x + Math.floor((gameTime * 1.0) / 82) * 82) * 0.025) * 32);
  }
  mountainGraphics.lineTo(w, h); mountainGraphics.closePath(); mountainGraphics.endFill();

  groundGraphics.clear();
  groundGraphics.beginFill(0x064e3b, 1); groundGraphics.drawRect(0, h - 34, w, 34);
  groundGraphics.beginFill(0x10b981, 1); groundGraphics.drawRect(0, h - 40, w, 7);
  groundGraphics.beginFill(0x34d399, 1);
  const gOff = (gameTime * speed) % 28;
  for (let x = -28; x < w + 28; x += 28) groundGraphics.drawRect(x - gOff, h - 38, 12, 2.5);
  groundGraphics.endFill();
}

function spawnPipe() {
  pipesSpawned++;
  const gap = Math.max(146, 192 - score * 0.68);
  const minH = 85;
  const maxH = logicalH - gap - 135;
  const topH = Math.floor(Math.random() * (maxH - minH + 1)) + minH;
  const x = logicalW + 50;
  const width = 66;

  const isMoving = score >= 10;
  const moveSpeed = isMoving ? Math.min(2.15, 0.8 + (score - 10) * 0.05) * (Math.random() > 0.5 ? 1 : -1) : 0;

  const container = new PIXI.Container();
  container.position.set(x, 0);

  const topPillar = new PIXI.Graphics();
  const botPillar = new PIXI.Graphics();
  container.addChild(topPillar, botPillar);
  pillarsLayer.addChild(container);

  const pipeObj = { x, topH, gap, width, passed: false, shattered: false, vy: moveSpeed, container, topPillar, botPillar };
  redrawSinglePipe(pipeObj);
  pipes.push(pipeObj);

  // بەستنەوەی خۆر و قەڵغان بە بۆشایی نێوان ستوونەکانەوە تا لەگەڵیدا بجووڵێن و نەشاردرێنەوە
  const cy = topH + gap / 2;
  let type = 'sun';
  if (pipesSpawned >= 8 && pipesSpawned % 10 === 0) {
    type = Math.random() > 0.5 ? 'shield' : 'fire';
  }

  const sp = new PIXI.Sprite(texCache.get(`item_${type}`));
  sp.anchor.set(0.5);
  sp.position.set(x + width / 2, cy);
  itemsLayer.addChild(sp);

  items.push({
    x: x + width / 2,
    y: cy,
    type,
    collected: false,
    sprite: sp,
    pipeRef: pipeObj
  });
}

function redrawSinglePipe(p) {
  const h = logicalH, botY = p.topH + p.gap, botH = Math.max(0, h - botY - 36);

  p.topPillar.clear();
  p.topPillar.beginFill(0x1e293b); p.topPillar.drawRect(0, 0, p.width, p.topH);
  p.topPillar.beginFill(0x475569, 0.65); p.topPillar.drawRect(14, 0, 20, p.topH);
  p.topPillar.beginFill(0xd97706); p.topPillar.drawRoundedRect(-5, p.topH - 18, p.width + 10, 18, 6);
  p.topPillar.beginFill(0xfde047, 0.7); p.topPillar.drawRoundedRect(6, p.topH - 16, 22, 14, 4);

  p.botPillar.clear();
  p.botPillar.beginFill(0x1e293b); p.botPillar.drawRect(0, botY, p.width, botH);
  p.botPillar.beginFill(0x475569, 0.65); p.botPillar.drawRect(14, botY, 20, botH);
  p.botPillar.beginFill(0xd97706); p.botPillar.drawRoundedRect(-5, botY, p.width + 10, 18, 6);
  p.botPillar.beginFill(0xfde047, 0.7); p.botPillar.drawRoundedRect(6, botY + 2, 22, 14, 4);

  if (p.vy !== 0) {
    p.topPillar.beginFill(0xfbbf24, 0.45); p.topPillar.drawRect(p.width / 2 - 2, 0, 4, Math.max(0, p.topH - 18));
    p.botPillar.beginFill(0xfbbf24, 0.45); p.botPillar.drawRect(p.width / 2 - 2, botY + 18, 4, Math.max(0, botH - 18));
  }
  p.topPillar.endFill(); p.botPillar.endFill();
}
// ============================================================================
// YARI KURDI - HALO-Y ZAGROS (PART 2: PARTICLES, CONTROLS & 120FPS PHYSICS)
// ============================================================================

function triggerShake(duration, intensity) {
  shakeTime = duration;
  shakeIntensity = intensity;
}

function showBanner(text) {
  const el = document.getElementById('level-banner');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  levelBannerTimer = 150;
}

function spawnParticles(x, y, hexColor, count = 14, speedMult = 1) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = (Math.random() * 3.8 + 1.2) * speedMult;
    const sp = new PIXI.Sprite(texCache.get('particle_dot'));
    sp.anchor.set(0.5);
    sp.tint = hexColor;
    sp.scale.set(Math.random() * 0.45 + 0.25);
    sp.position.set(x, y);
    fxLayer.addChild(sp);
    particles.push({ sprite: sp, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd, life: 1, decay: 0.024 + Math.random() * 0.02 });
  }
}

function addShockwave(x, y, hexColor, maxR = 70) {
  const g = new PIXI.Graphics();
  g.position.set(x, y);
  fxLayer.addChild(g);
  shockwaves.push({ gfx: g, r: 10, maxR, color: hexColor, life: 1 });
}

function addFloatingText(x, y, text, color = '#ffffff') {
  const txt = new PIXI.Text(text, {
    fontFamily: 'Vazirmatn, sans-serif',
    fontSize: 18,
    fontWeight: '900',
    fill: color,
    stroke: '#000000',
    strokeThickness: 3.5
  });
  txt.anchor.set(0.5);
  txt.position.set(x, y);
  fxLayer.addChild(txt);
  floatingTexts.push({ sprite: txt, life: 1, vy: -1.45 });
}

function updateHUD() {
  const cEl = document.getElementById('coins-hud');
  const bEl = document.getElementById('best-hud');
  const sEl = document.getElementById('studioSunsCount');
  if (cEl) cEl.textContent = totalCoins + runCoins;
  if (bEl) bEl.textContent = bestScore;
  if (sEl) sEl.textContent = totalCoins;
}

function flap() {
  if (state !== 'PLAYING') return;
  eagle.vy = eagle.jump;
  eagle.flapBoost = 1;
  const skin = SKINS.find(s => s.id === selectedSkin) || SKINS[0];
  spawnParticles(eagle.x - 14, eagle.y + 6, skin.trailHex, 6, 0.75);
  playTone(290, 450, 'sine', 0.11, 0.09);
}

function startGame() {
  state = 'PLAYING';
  score = 0;
  runCoins = 0;
  pipeSpawnTimer = 55;
  pipesSpawned = 0;
  speed = 3.25;
  shakeTime = 0;

  eagle.x = Math.min(115, logicalW * 0.27);
  eagle.y = logicalH * 0.42;
  eagle.vy = 0;
  eagle.shieldTimer = 0;
  eagle.fireTimer = 0;
  eagle.trail = [];
  applySelectedEagleSkin();

  pillarsLayer.removeChildren().forEach(c => c.destroy({ children: true }));
  itemsLayer.removeChildren().forEach(c => c.destroy({ children: true }));
  fxLayer.removeChildren().forEach(c => c.destroy({ children: true }));
  pipes = [];
  items = [];
  particles = [];
  shockwaves = [];
  floatingTexts = [];

  updateHUD();
  document.getElementById('haloSetupStudio')?.classList.add('hidden-screen');
  document.getElementById('gameover-screen')?.classList.add('hidden');
  const earnedEl = document.getElementById('final-coins');
  if (earnedEl) earnedEl.dataset.earned = '0';

  const scEl = document.getElementById('score-display');
  if (scEl) {
    scEl.classList.remove('hidden');
    scEl.textContent = '0';
  }
  document.getElementById('level-banner')?.classList.remove('show');
}

function gameOver() {
  if (state === 'GAMEOVER') return;
  state = 'GAMEOVER';
  gameOverCooldown = 25;
  triggerShake(18, 9);
  playTone(190, 65, 'sawtooth', 0.35, 0.14);
  spawnParticles(eagle.x, eagle.y, 0xef4444, 32, 1.35);
  addShockwave(eagle.x, eagle.y, 0xef4444, 90);

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem('halo_best', String(bestScore));
  }

  // ناردنی خاڵ بۆ ڕیزبەندی جیهانی (Leaderboard)
  if (window.YariOnline && typeof YariOnline.submitScore === 'function') {
    YariOnline.submitScore('halo', score);
  }

  const earnedThisRun = runCoins;
  totalCoins += runCoins;
  runCoins = 0;
  localStorage.setItem('halo_coins', String(totalCoins));
  updateHUD();

  document.getElementById('score-display')?.classList.add('hidden');
  const sb = document.getElementById('shield-bar');
  const fb = document.getElementById('fire-bar');
  if (sb) sb.style.display = 'none';
  if (fb) fb.style.display = 'none';
  document.getElementById('level-banner')?.classList.remove('show');

  // ئەگەر یارییەکە ئۆنڵاین بێت، ئەنجامەکە دەنێرێت بۆ سێرڤەر
  if (isHaloOnline && typeof handleOnlineHaloCrash === 'function') {
    handleOnlineHaloCrash(score, earnedThisRun);
    return;
  }

  document.getElementById('goTrophyIcon').textContent = '🦅';
  document.getElementById('goTitleTxt').textContent = 'یاری کۆتایی هات!';
  document.getElementById('goSubTxt').textContent = '';
  document.getElementById('final-score').textContent = score;
  document.getElementById('final-best').textContent = bestScore;
  document.getElementById('final-coins').textContent = `+${earnedThisRun} ☀️`;

  setTimeout(() => {
    if (state === 'GAMEOVER') {
      document.getElementById('gameover-screen')?.classList.remove('hidden');
    }
  }, 300);
}

// نوێکردنەوەی هەموو چوارچێوەیەک بە خێرایی 120+ FPS و چاککردنی تەواوی پێکدادان و جووڵەی ئایتمەکان
function updateGameFrame(dt) {
  gameTime += dt;
  eagle.wingPhase += 0.28 * dt;
  if (eagle.flapBoost > 0) eagle.flapBoost = Math.max(0, eagle.flapBoost - 0.08 * dt);
  if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
  if (gameOverCooldown > 0) gameOverCooldown = Math.max(0, gameOverCooldown - dt);

  if (levelBannerTimer > 0) {
    levelBannerTimer -= dt;
    if (levelBannerTimer <= 0) document.getElementById('level-banner')?.classList.remove('show');
  }

  for (const c of clouds) {
    c.x -= c.spd * dt;
    if (c.x < -80) c.x = logicalW + 60;
  }

  if (!shootingStar.active && Math.random() < 0.004 * dt) {
    shootingStar = { active: true, x: Math.random() * logicalW, y: Math.random() * 140, vx: -6, vy: 3, life: 1 };
  }
  if (shootingStar.active) {
    shootingStar.x += shootingStar.vx * dt;
    shootingStar.y += shootingStar.vy * dt;
    shootingStar.life -= 0.03 * dt;
    if (shootingStar.life <= 0) shootingStar.active = false;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.sprite.x += pt.vx * dt;
    pt.sprite.y += pt.vy * dt;
    pt.life -= pt.decay * dt;
    pt.sprite.alpha = Math.max(0, pt.life);
    if (pt.life <= 0) {
      pt.sprite.destroy();
      particles.splice(i, 1);
    }
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.r += (sw.maxR - sw.r) * 0.14 * dt;
    sw.life -= 0.045 * dt;
    sw.gfx.clear();
    sw.gfx.lineStyle(3, sw.color, Math.max(0, sw.life));
    sw.gfx.drawCircle(0, 0, sw.r);
    if (sw.life <= 0) {
      sw.gfx.destroy();
      shockwaves.splice(i, 1);
    }
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.sprite.y += ft.vy * dt;
    ft.life -= 0.022 * dt;
    ft.sprite.alpha = Math.max(0, ft.life);
    if (ft.life <= 0) {
      ft.sprite.destroy();
      floatingTexts.splice(i, 1);
    }
  }

  const flapAngle = Math.sin(eagle.wingPhase) * 0.55 - eagle.flapBoost * 0.45;
  eagle.frontWing.rotation = flapAngle;
  eagle.backWing.rotation = flapAngle * 0.85 - 0.15;

  if (state === 'MENU') {
    eagle.x = logicalW * 0.5;
    eagle.y = logicalH * 0.22 + Math.sin(gameTime * 0.06) * 12;
    eagle.container.position.set(eagle.x, eagle.y);
    eagle.container.rotation = Math.sin(gameTime * 0.06) * 0.06;
    eagle.shieldRing.visible = false;
    eagle.fireRing.visible = false;
    eagle.trailGraphics.clear();
    return;
  }

  if (state !== 'PLAYING') {
    eagle.container.position.set(eagle.x, eagle.y);
    return;
  }

  eagle.vy += eagle.gravity * dt;
  eagle.y += eagle.vy * dt;
  eagle.trail.push({ x: eagle.x - 14, y: eagle.y });
  if (eagle.trail.length > 11) eagle.trail.shift();
  eagle.container.position.set(eagle.x, eagle.y);
  eagle.container.rotation = Math.max(-0.48, Math.min(0.7, eagle.vy * 0.068));

  const skin = SKINS.find(s => s.id === selectedSkin) || SKINS[0];
  eagle.trailGraphics.clear();
  const tColor = eagle.fireTimer > 0 ? 0xf97316 : skin.trailHex;
  for (let i = 0; i < eagle.trail.length; i++) {
    const t = eagle.trail[i];
    const ratio = i / eagle.trail.length;
    eagle.trailGraphics.beginFill(tColor, ratio * 0.42);
    eagle.trailGraphics.drawCircle(t.x, t.y, 3.5 + ratio * 8.5);
  }
  eagle.trailGraphics.endFill();

  if (eagle.shieldTimer > 0) {
    eagle.shieldTimer = Math.max(0, eagle.shieldTimer - dt);
    eagle.shieldRing.visible = true;
    document.getElementById('shield-bar').style.display = 'block';
    document.getElementById('shield-fill').style.width = ((eagle.shieldTimer / 600) * 100) + '%';
  } else {
    eagle.shieldRing.visible = false;
    document.getElementById('shield-bar').style.display = 'none';
  }

  if (eagle.fireTimer > 0) {
    eagle.fireTimer = Math.max(0, eagle.fireTimer - dt);
    eagle.fireRing.visible = true;
    eagle.fireRing.scale.set(1 + Math.sin(gameTime * 0.35) * 0.09);
    document.getElementById('fire-bar').style.display = 'block';
    document.getElementById('fire-fill').style.width = ((eagle.fireTimer / 300) * 100) + '%';
    if (Math.random() < 0.55) spawnParticles(eagle.x - 18, eagle.y, 0xf97316, 1, 0.65);
  } else {
    eagle.fireRing.visible = false;
    document.getElementById('fire-bar').style.display = 'none';
  }

  pipeSpawnTimer -= dt;
  if (pipeSpawnTimer <= 0) {
    spawnPipe();
    pipeSpawnTimer = Math.max(68, 94 - score * 0.55);
  }

  for (let i = pipes.length - 1; i >= 0; i--) {
    const p = pipes[i];
    p.x -= speed * dt;
    p.container.x = p.x;

    if (p.vy !== 0 && !p.shattered) {
      p.topH += p.vy * dt;
      if (p.topH < 75 || p.topH > logicalH - p.gap - 115) p.vy *= -1;
      redrawSinglePipe(p);
    }

    if (!p.passed && p.x + p.width < eagle.x) {
      p.passed = true;
      score++;
      speed = Math.min(6.0, 3.25 + score * 0.045);
      const scEl = document.getElementById('score-display');
      if (scEl) {
        scEl.textContent = score;
        scEl.classList.add('pop');
        setTimeout(() => scEl.classList.remove('pop'), 110);
      }
      if (isHaloOnline && typeof syncOnlineHaloScore === 'function') {
        syncOnlineHaloScore(score);
      }
      playTone(540, 680, 'sine', 0.08, 0.07);
      if (score === 10) showBanner('ئاستی نوێ: ستوونەکان دەجوڵێن! 🔥');
      else if (score === 25) showBanner('خێرایی زیاتر بوو! ⚡');
    }

    // پشکنینی پێکدادانی بازنەیی ورد (Circle-to-Rectangle Hitbox) — هەرگیز بە لێواری ستوونەوە نانووسێت!
    if (!p.shattered) {
      const rSafe = eagle.radius - 4.5;
      const closestX = Math.max(p.x - 3, Math.min(eagle.x, p.x + p.width + 3));
      let hitPillar = false;

      // ستوونی سەرەوە
      const closestTopY = Math.max(0, Math.min(eagle.y, p.topH));
      if (Math.hypot(eagle.x - closestX, eagle.y - closestTopY) < rSafe) {
        hitPillar = true;
      }

      // ستوونی خوارەوە
      if (!hitPillar) {
        const botStart = p.topH + p.gap;
        const closestBotY = Math.max(botStart, Math.min(eagle.y, logicalH));
        if (Math.hypot(eagle.x - closestX, eagle.y - closestBotY) < rSafe) {
          hitPillar = true;
        }
      }

      if (hitPillar) {
        if (eagle.fireTimer > 0) {
          p.shattered = true;
          p.container.visible = false;
          score += 2;
          document.getElementById('score-display').textContent = score;
          if (isHaloOnline && typeof syncOnlineHaloScore === 'function') syncOnlineHaloScore(score);
          triggerShake(12, 7);
          spawnParticles(p.x + 33, eagle.y, 0xf97316, 28, 1.4);
          addShockwave(p.x + 33, eagle.y, 0xfbbf24, 90);
          addFloatingText(p.x + 33, eagle.y - 20, '+2 🔥', '#fbbf24');
          playTone(220, 90, 'square', 0.22, 0.14);
        } else if (eagle.shieldTimer > 0) {
          p.shattered = true;
          p.container.visible = false;
          eagle.shieldTimer = 0;
          triggerShake(10, 5);
          spawnParticles(eagle.x, eagle.y, 0x38bdf8, 22, 1.2);
          addShockwave(eagle.x, eagle.y, 0x38bdf8, 75);
          addFloatingText(eagle.x, eagle.y - 25, 'پارێزرایت! 🛡️', '#38bdf8');
          playTone(340, 600, 'triangle', 0.2, 0.14);
        } else {
          document.getElementById('final-coins').dataset.earned = String(runCoins);
          gameOver();
          return;
        }
      }
    }

    if (p.x + p.width < -80) {
      p.container.destroy({ children: true });
      pipes.splice(i, 1);
    }
  }

  // جووڵاندنی خۆر و قەڵغانەکان لەگەڵ ناوەڕاستی بۆشایی ستوونەکە تا ستوونەکان دایاننەپۆشن!
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.x -= speed * dt;
    if (it.pipeRef && !it.pipeRef.shattered) {
      it.y = it.pipeRef.topH + it.pipeRef.gap / 2;
    }
    const bob = Math.sin(gameTime * 0.09) * 4;
    it.sprite.position.set(it.x, it.y + bob);

    if (!it.collected && Math.hypot(eagle.x - it.x, eagle.y - (it.y + bob)) < eagle.radius + 20) {
      it.collected = true;
      if (it.type === 'sun') {
        runCoins++;
        document.getElementById('final-coins').dataset.earned = String(runCoins);
        updateHUD();
        spawnParticles(it.x, it.y, 0xfbbf24, 12);
        addFloatingText(it.x, it.y - 12, '+1 ☀️', '#fde047');
        playTone(760, 1050, 'sine', 0.1, 0.09);
      } else if (it.type === 'shield') {
        eagle.shieldTimer = 600;
        spawnParticles(it.x, it.y, 0x38bdf8, 18);
        addShockwave(it.x, it.y, 0x38bdf8, 65);
        addFloatingText(it.x, it.y - 15, 'قەڵغان! 🛡️', '#38bdf8');
        playTone(520, 820, 'triangle', 0.18, 0.12);
      } else if (it.type === 'fire') {
        eagle.fireTimer = 300;
        spawnParticles(it.x, it.y, 0xef4444, 22);
        addShockwave(it.x, it.y, 0xf97316, 75);
        addFloatingText(it.x, it.y - 15, 'ئاگری نەورۆز! 🔥', '#fb923c');
        playTone(380, 720, 'sawtooth', 0.22, 0.11);
      }
    }

    if (it.collected || it.x < -60) {
      it.sprite.destroy();
      items.splice(i, 1);
    }
  }

  if (eagle.y + eagle.radius >= logicalH - 36) {
    document.getElementById('final-coins').dataset.earned = String(runCoins);
    gameOver();
    return;
  }
  if (eagle.y - eagle.radius < 0) {
    eagle.y = eagle.radius;
    eagle.vy = 0;
  }
}
// ============================================================================
// YARI KURDI - HALO-Y ZAGROS (PART 3: STUDIO UI, 1V1 ONLINE & 120+ FPS TICKER)
// ============================================================================

function switchHaloMode(mode) {
  haloMode = (mode === 'solo') ? 'solo' : 'online';
  const isOnline = (haloMode === 'online');

  const tabOn = document.getElementById('haloTabOnline');
  const tabSolo = document.getElementById('haloTabSolo');
  if (tabOn) tabOn.className = isOnline ? 'mode-tab-btn active-online' : 'mode-tab-btn';
  if (tabSolo) tabSolo.className = !isOnline ? 'mode-tab-btn active-solo' : 'mode-tab-btn';

  const stakesSec = document.getElementById('haloStakesSection');
  const privBtn = document.getElementById('haloPrivateRoomBtn');
  if (stakesSec) stakesSec.style.display = isOnline ? 'flex' : 'none';
  if (privBtn) privBtn.style.display = isOnline ? 'flex' : 'none';

  updateHaloStudioLabels();
}

function selectHaloStake(fee, cardEl) {
  haloBetFee = Number(fee) || 500;
  document.querySelectorAll('#haloStakesSection .stake-card').forEach(c => c.classList.remove('active'));
  if (cardEl) cardEl.classList.add('active');
  updateHaloStudioLabels();
}

function updateHaloStudioLabels() {
  const lbl = document.getElementById('mainHaloStartLbl');
  if (!lbl) return;
  if (haloMode === 'online') {
    const pot = (haloBetFee * 2).toLocaleString('en-US');
    lbl.innerHTML = `گەڕان بەدوای ڕکابەر (<i class="fa-solid fa-coins" style="color:#ffe680;"></i> ${pot})`;
  } else {
    lbl.innerHTML = 'دەستپێکردنی فڕین (تاکە کەسی) ▶';
  }
}

function renderHaloStudioSkins() {
  const strip = document.getElementById('haloSkinsStrip');
  if (!strip) return;

  // بەستنەوەی پێستە کڕدراوەکانی مۆڵیش
  const ownedBazaar = JSON.parse(localStorage.getItem('yk_bazaar_owned') || '{}');
  if (ownedBazaar && Object.keys(ownedBazaar).some(k => k.includes('halo'))) {
    SKINS.forEach(s => {
      if (!unlockedSkins.includes(s.id)) unlockedSkins.push(s.id);
    });
  }

  strip.innerHTML = SKINS.map(s => {
    const owned = unlockedSkins.includes(s.id);
    const active = selectedSkin === s.id;
    const badgeTxt = active ? 'دیاریکراوە ✓' : (owned ? 'هەڵبژاردن' : `${s.price} ☀️`);

    return `
      <div class="eagle-skin-card ${active ? 'active' : ''}" onclick="selectOrBuyHaloSkin('${s.id}')">
        <div class="eagle-swatch-orb" style="background:linear-gradient(135deg,${s.wingLight},${s.body}); border:2.5px solid ${s.head};">🦅</div>
        <div class="eagle-skin-name">${s.name}</div>
        <div class="eagle-skin-badge" style="${active ? 'background:#ffd000;color:#1a0d00;' : ''}">${badgeTxt}</div>
      </div>
    `;
  }).join('');
}

function selectOrBuyHaloSkin(skinId) {
  const s = SKINS.find(x => x.id === skinId);
  if (!s) return;

  if (unlockedSkins.includes(s.id)) {
    selectedSkin = s.id;
    localStorage.setItem('halo_selected', selectedSkin);
    applySelectedEagleSkin();
    playTone(520, 760, 'sine', 0.1, 0.08);
    renderHaloStudioSkins();
  } else if (totalCoins >= s.price) {
    totalCoins -= s.price;
    unlockedSkins.push(s.id);
    selectedSkin = s.id;
    localStorage.setItem('halo_coins', String(totalCoins));
    localStorage.setItem('halo_skins', JSON.stringify(unlockedSkins));
    localStorage.setItem('halo_selected', selectedSkin);
    applySelectedEagleSkin();
    updateHUD();
    renderHaloStudioSkins();
    playTone(540, 920, 'triangle', 0.22, 0.12);
  } else {
    alert(`خۆری پێویستت نییە! پێویستت بە ${s.price} خۆرە ☀️`);
  }
}

function loadHaloOnlineLeaderboard() {
  const box = document.getElementById('haloLeaderboardList');
  if (!box || !window.firebase || !firebase.apps || !firebase.apps.length) return;

  firebase.database().ref('leaderboard/halo').orderByChild('score').limitToLast(3).on('value', snap => {
    const val = snap.val();
    if (!val) {
      box.innerHTML = '<div style="text-align:center; font-size:11px; color:#94a3b8; padding:6px;">تۆ یەکەم کەس بە کە خاڵ تۆمار دەکەیت! 🏆</div>';
      return;
    }
    const list = Object.values(val).sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 3);
    const medals = ['🥇', '🥈', '🥉'];
    box.innerHTML = list.map((u, idx) => `
      <div class="lb-row">
        <div style="display:flex; align-items:center; gap:7px; min-width:0;">
          <span>${medals[idx] || '🏅'}</span>
          <img src="${u.avatar || 'images.png/controller.png'}" onerror="this.src='images.png/controller.png'" style="width:22px; height:22px; border-radius:50%; object-fit:cover;">
          <span style="color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.name || 'یاریزان'}</span>
        </div>
        <span style="color:#ffd000; font-weight:900;">${u.score || 0} خاڵ</span>
      </div>
    `).join('');
  });
}

// ============================================================================
// سیستەمی پێشبڕکێی ئۆنڵاینی ١ بەرامبەر ١ (1v1 Live Match)
// ============================================================================
function launchHaloMatch() {
  if (haloMode === 'solo') {
    isHaloOnline = false;
    document.getElementById('haloOnlineVsHud')?.classList.add('hidden');
    startGame();
    return;
  }

  let curGold = Number(localStorage.getItem('yk_wallet_gold') || 5000);
  if (window.YariWallet && YariWallet.gold !== undefined) {
    curGold = Number(YariWallet.gold);
  }
  if (curGold < haloBetFee) {
    alert(`گۆڵدی پێویستت نییە! پێویستت بە ${haloBetFee.toLocaleString('en-US')} گۆڵد هەیە 🪙`);
    if (window.YariWallet) YariWallet.openStore('exchange');
    return;
  }

  if (!window.YariOnline) {
    isHaloOnline = false;
    document.getElementById('haloOnlineVsHud')?.classList.add('hidden');
    startGame();
    return;
  }

  YariOnline.openLobby({
    gameType: `halo_${haloBetFee}`,
    gameTitle: 'هەڵۆی زاگرۆس 1v1',
    maxPlayers: 2,
    initialState: { started: true },
    onGameStart: ({ roomCode, isHost, mySeat, players }) => {
      startOnlineHaloSession(roomCode, isHost, mySeat, players);
    },
    onOpponentLeft: () => {
      if (isHaloOnline && !haloMatchFinished) {
        finishOnlineHaloMatch(true, 'ڕکابەرەکەت لە یارییەکە دەرچوو!');
      }
    }
  });
}

function openHaloPrivateLobby() {
  if (!window.YariOnline) return;
  YariOnline.openLobby({
    gameType: `halo_priv_${haloBetFee}`,
    gameTitle: 'ژووری هاوڕێیان (هەڵۆ)',
    maxPlayers: 2,
    initialState: { started: true },
    onGameStart: ({ roomCode, isHost, mySeat, players }) => {
      startOnlineHaloSession(roomCode, isHost, mySeat, players);
    },
    onOpponentLeft: () => {
      if (isHaloOnline && !haloMatchFinished) {
        finishOnlineHaloMatch(true, 'ڕکابەرەکەت لە یارییەکە دەرچوو!');
      }
    }
  });
}

function startOnlineHaloSession(roomCode, isHost, mySeat, players) {
  isHaloOnline = true;
  haloIsHost = isHost;
  haloMySeat = mySeat;
  haloMatchFinished = false;
  haloOppState = { score: 0, alive: true };

  if (haloDeductedRoom !== roomCode) {
    haloDeductedRoom = roomCode;
    if (window.YariWallet) YariWallet.spendGold(haloBetFee);
  }

  const me = YariOnline.getPlayer();
  const opp = (Array.isArray(players) ? players : []).find(p => p.seat !== mySeat) || { name: 'ڕکابەر', avatar: 'images.png/controller.png' };
  haloOppInfo = opp;

  const vsHud = document.getElementById('haloOnlineVsHud');
  if (vsHud) vsHud.classList.remove('hidden');
  document.getElementById('haloMyHudAv').src = me.avatar || 'images.png/controller.png';
  document.getElementById('haloMyHudName').textContent = me.name || 'تۆ';
  document.getElementById('haloMyHudScore').textContent = '0';

  document.getElementById('haloOppHudAv').src = opp.avatar || 'images.png/controller.png';
  document.getElementById('haloOppHudName').textContent = opp.name || 'ڕکابەر';
  document.getElementById('haloOppHudScore').textContent = '0';
  document.getElementById('haloOppStatusBadge').textContent = '● دەفڕێت';
  document.getElementById('haloOppStatusBadge').style.color = '#34d399';
  document.getElementById('haloPotHudTxt').textContent = `🪙 ${(haloBetFee * 2).toLocaleString('en-US')}`;

  if (haloRoomRef && haloRoomListener) {
    haloRoomRef.off('value', haloRoomListener);
  }

  const db = window.ykDB || firebase.database();
  const activeGameKey = (window.YariOnline && YariOnline.getInfo().currentGame) || `halo_${haloBetFee}`;
haloRoomRef = db.ref(`rooms/${activeGameKey}/${roomCode}/haloLive`);

  haloRoomRef.child(String(mySeat)).set({
    score: 0,
    alive: true,
    updatedAt: Date.now()
  });

  haloRoomListener = haloRoomRef.on('value', snap => {
    const data = snap.val();
    if (!data || !isHaloOnline || haloMatchFinished) return;

    const oppSeat = String(1 - mySeat);
    const oppNode = data[oppSeat];
    if (oppNode) {
      haloOppState = oppNode;
      document.getElementById('haloOppHudScore').textContent = String(oppNode.score || 0);
      if (oppNode.alive === false) {
        document.getElementById('haloOppStatusBadge').textContent = '💥 کەوتە خوارەوە';
        document.getElementById('haloOppStatusBadge').style.color = '#fb7185';
        evaluateOnlineHaloWinner();
      }
    }
  });

  startGame();
}

function syncOnlineHaloScore(newScore) {
  document.getElementById('haloMyHudScore').textContent = String(newScore);
  if (isHaloOnline && haloRoomRef) {
    haloRoomRef.child(String(haloMySeat)).update({
      score: newScore,
      alive: true,
      updatedAt: Date.now()
    }).catch(() => {});
  }
}

function handleOnlineHaloCrash(finalScore, earnedSuns) {
  if (haloRoomRef) {
    haloRoomRef.child(String(haloMySeat)).update({
      score: finalScore,
      alive: false,
      updatedAt: Date.now()
    }).catch(() => {});
  }

  // ئەگەر ڕکابەر هێشتا دەفڕێت و خاڵی زیاترە، یەکسەر یارییەکە یەکلایی دەبێتەوە
  if (haloOppState.alive && (haloOppState.score || 0) > finalScore) {
    finishOnlineHaloMatch(false, `${haloOppInfo.name} خاڵی زیاتری تۆمار کرد (${haloOppState.score} خاڵ)!`, earnedSuns);
    return;
  }

  // ئەگەر هەردووکیان کەوتن یان چاوەڕێی ئەنجامی ڕکابەر دەکەین
  if (!haloOppState.alive) {
    evaluateOnlineHaloWinner(earnedSuns);
  } else {
    document.getElementById('goTrophyIcon').textContent = '⏳';
    document.getElementById('goTitleTxt').textContent = 'چاوەڕێی ڕکابەر بە...';
    document.getElementById('goSubTxt').textContent = `${haloOppInfo.name} هێشتا لە فڕیندایە (${haloOppState.score || 0} خاڵ)`;
    document.getElementById('final-score').textContent = finalScore;
    document.getElementById('final-best').textContent = bestScore;
    document.getElementById('final-coins').textContent = `+${earnedSuns} ☀️`;
    document.getElementById('gameover-screen')?.classList.remove('hidden');
  }
}

function evaluateOnlineHaloWinner(earnedSuns = 0) {
  if (haloMatchFinished) return;
  const oppScore = Number(haloOppState.score) || 0;

  if (state === 'GAMEOVER') {
    if (score > oppScore) {
      finishOnlineHaloMatch(true, `تۆ (${score} خاڵ) لە ${haloOppInfo.name} (${oppScore} خاڵ) بردتەوە!`, earnedSuns);
    } else if (oppScore > score) {
      finishOnlineHaloMatch(false, `${haloOppInfo.name} (${oppScore} خاڵ) لە تۆ (${score} خاڵ) بردیەوە!`, earnedSuns);
    } else {
      // یەکسانبوون: گەڕاندنەوەی گۆڵدەکە
      haloMatchFinished = true;
      if (window.YariWallet) YariWallet.addGold(haloBetFee);
      document.getElementById('goTrophyIcon').textContent = '🤝';
      document.getElementById('goTitleTxt').textContent = 'یەکسانبوون!';
      document.getElementById('goSubTxt').textContent = `هەردووکتان ${score} خاڵتان هێنا و گۆڵدەکەت گەڕایەوە!`;
      document.getElementById('final-coins').textContent = `+${haloBetFee.toLocaleString('en-US')} 🪙`;
      document.getElementById('gameover-screen')?.classList.remove('hidden');
    }
  } else if (state === 'PLAYING' && score > oppScore) {
    // تۆ هێشتا دەفڕیت و خاڵت لە ڕکابەر زیاترە کە کەوتووەتە خوارەوە -> بردنەوەی خێرا!
    state = 'GAMEOVER';
    finishOnlineHaloMatch(true, `${haloOppInfo.name} کەوتە خوارەوە و تۆ بە ${score} خاڵ بردتەوە!`, runCoins);
  }
}

function finishOnlineHaloMatch(iWon, reasonText, earnedSuns = 0) {
  if (haloMatchFinished) return;
  haloMatchFinished = true;
  state = 'GAMEOVER';

  const potPrize = haloBetFee * 2;
  if (iWon && window.YariWallet) {
    YariWallet.addGold(potPrize);
  }

  document.getElementById('score-display')?.classList.add('hidden');
  document.getElementById('goTrophyIcon').textContent = iWon ? '🏆' : '💔';
  document.getElementById('goTitleTxt').textContent = iWon ? 'پیرۆزە پاڵەوان! بردتەوە!' : 'ئەمجارە دۆڕایت!';
  document.getElementById('goSubTxt').textContent = reasonText;
  document.getElementById('final-score').textContent = score;
  document.getElementById('final-best').textContent = bestScore;
  document.getElementById('final-coins').textContent = iWon
    ? `+${potPrize.toLocaleString('en-US')} 🪙`
    : `+${earnedSuns} ☀️`;

  document.getElementById('gameover-screen')?.classList.remove('hidden');
}

function handlePlayAgainClick() {
  if (isHaloOnline) {
    cleanupHaloOnline();
    launchHaloMatch();
  } else {
    startGame();
  }
}

function cleanupHaloOnline() {
  if (haloRoomRef && haloRoomListener) {
    haloRoomRef.off('value', haloRoomListener);
    haloRoomListener = null;
  }
  if (isHaloOnline && window.YariOnline) {
    YariOnline.leaveRoom();
  }
  isHaloOnline = false;
  haloMatchFinished = false;
}

function returnToHaloStudio() {
  cleanupHaloOnline();
  state = 'MENU';
  document.getElementById('gameover-screen')?.classList.add('hidden');
  document.getElementById('score-display')?.classList.add('hidden');
  document.getElementById('haloOnlineVsHud')?.classList.add('hidden');
  renderHaloStudioSkins();
  updateHUD();
  document.getElementById('haloSetupStudio')?.classList.remove('hidden-screen');
}

// ============================================================================
// ١٠. دەستپێکردنی PixiJS v7 WebGL بە خێرایی کراوەی 120+ FPS
// ============================================================================
window.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('game-container');
  const stageHost = document.getElementById('haloPixiStage');

  pixiApp = new PIXI.Application({
    width: container.clientWidth,
    height: container.clientHeight,
    backgroundColor: 0x070b1e,
    antialias: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2.5),
    powerPreference: 'high-performance'
  });
  stageHost.appendChild(pixiApp.view);

  bakeAllHaloTextures();

  skyLayer = new PIXI.Container();
  mountainLayer = new PIXI.Container();
  pillarsLayer = new PIXI.Container();
  groundLayer = new PIXI.Container();
  itemsLayer = new PIXI.Container();
  eagleLayer = new PIXI.Container();
  fxLayer = new PIXI.Container();
  pixiApp.stage.addChild(skyLayer, mountainLayer, pillarsLayer, groundLayer, itemsLayer, eagleLayer, fxLayer);

  updateViewportScale();
  initEnvironmentGraphics();
  buildEagleSprite();
  updateHUD();
  renderHaloStudioSkins();
  updateHaloStudioLabels();
  loadHaloOnlineLeaderboard();

  stageHost.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state === 'PLAYING') flap();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (state === 'PLAYING') flap();
    }
  });

  window.addEventListener('resize', () => setTimeout(updateViewportScale, 40));
  window.addEventListener('orientationchange', () => setTimeout(updateViewportScale, 80));
  window.addEventListener('beforeunload', cleanupHaloOnline);

  // maxFPS = 0 واتە خێرایی تەواوی شاشەکە (120Hz / 144Hz / 240Hz) بێ سنووردارکردن
  pixiApp.ticker.maxFPS = 0;
  pixiApp.ticker.add(() => {
    const rawDt = pixiApp.ticker.deltaMS / 16.6667;
    updateGameFrame(Math.min(rawDt, 2.0));
    renderEnvironment();

    if (shakeTime > 0) {
      const s = pixiApp.stage.scale.x;
      pixiApp.stage.x = (Math.random() - 0.5) * shakeIntensity * s;
      pixiApp.stage.y = (Math.random() - 0.5) * shakeIntensity * s;
    } else {
      pixiApp.stage.x = 0;
      pixiApp.stage.y = 0;
    }
  });
});