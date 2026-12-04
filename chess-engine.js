// ============================================================================
// YARI KURDI - CHESS.COM ROYAL EDITION (SVG VECTORS + 8-BALL MATCHMAKING + BAZAAR)
// ============================================================================

let setupMode = 'online'; // 'online' | 'bot'
let selectedBaseTime = 180, selectedIncrement = 0;
let selectedStakeEntry = 500, selectedArenaName = 'دیوەخانی هەولێر';
let selectedBotLevel = 2, selectedBotName = 'شێرکۆ', selectedBotElo = 1500, selectedBotIcon = '🟡';
let activeStakePot = 0;

// یاریگا ستانداردەکانی Chess.com + یاریگا کڕدراوەکانی ناو بازاڕ
const BUILTIN_BOARD_THEMES = [
  { id: 'chesscom_green', name: 'Chess.com سەوز', lightHex: '#ebecd0', darkHex: '#739552', lightNum: 0xebecd0, darkNum: 0x739552 },
  { id: 'royal_wood',     name: 'دارینی شاهانە',  lightHex: '#f0d9b5', darkHex: '#b58863', lightNum: 0xf0d9b5, darkNum: 0xb58863 },
  { id: 'icy_sea',        name: 'دەریای شین',     lightHex: '#dee3e6', darkHex: '#4b7399', lightNum: 0xdee3e6, darkNum: 0x4b7399 },
  { id: 'purple_amethyst',name: 'مۆری ئەڵماسی',   lightHex: '#f3e8ff', darkHex: '#6b21a8', lightNum: 0xf3e8ff, darkNum: 0x6b21a8 }
];

let allAvailableBoardThemes = [...BUILTIN_BOARD_THEMES];
let activeBoardTheme = BUILTIN_BOARD_THEMES[0];
let activePieceStyle = localStorage.getItem('yk_chess_piece_theme') || 'neo'; // 'neo' | 'gold' | 'neon'

let board = [], turn = 'w', myColor = 'w', isOnlineGame = false, gameActive = false;
let selectedSq = null, legalMoves = [], lastMove = null, premove = null;
let castling = { wK: true, wQ: true, bK: true, bQ: true }, epTarget = null;
let whiteTime = 180, blackTime = 180, clockInterval = null, moveList = [];
let opponentInfo = { id: null, name: 'شێرکۆ', elo: 1500, avatar: '' };
let roomStateRef = null, roomStateListener = null;
let pendingPromotionMove = null;

// PixiJS v7 Variables
let chessPixiApp = null;
let boardLayer = null, highlightLayer = null, coordLayer = null, piecesLayer = null, arrowLayer = null, fxLayer = null;
const chessTextures = new Map();
const chessTweens = [];
let chessArrows = [];
let rightClickStart = null;
let pieceSpritesMap = {};
let animHideKey = null;

let dragState = {
  active: false, fromR: -1, fromC: -1, piece: null,
  startX: 0, startY: 0, lastX: 0, vx: 0,
  isDragging: false, ghost: null, shadow: null
};

// ============================================================================
// ١. دروستکردنی داشە وێکتۆرە ڕەسەنەکانی Chess.com (Ultra-Crisp SVG 512x512)
// ============================================================================
function getChessComPieceSVG(type, fillTop, fillBot, strokeCol, accentCol, innerLineCol) {
  const defs = `
    <defs>
      <linearGradient id="pg" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${fillTop}"/>
        <stop offset="100%" stop-color="${fillBot}"/>
      </linearGradient>
      <filter id="ds" x="-15%" y="-15%" width="130%" height="135%">
        <feDropShadow dx="0" dy="2.2" stdDeviation="1.6" flood-color="#000" flood-opacity="0.48"/>
      </filter>
    </defs>
  `;

  let body = '';
  if (type === 'P') {
    body = `
      <path d="M 22.5,9 C 19.29,9 16.69,11.6 16.69,14.81 C 16.69,16.59 17.5,18.17 18.77,19.23 C 16.03,20.89 14.12,23.97 14.12,27.5 C 14.12,30.24 15.35,32.68 17.3,34.33 C 13.06,35.91 9.5,39.97 9.5,45.5 L 35.5,45.5 C 35.5,39.97 31.94,35.91 27.7,34.33 C 29.65,32.68 30.88,30.24 30.88,27.5 C 30.88,23.97 28.97,20.89 26.23,19.23 C 27.5,18.17 28.31,16.59 28.31,14.81 C 28.31,11.6 25.71,9 22.5,9 z"
            fill="url(#pg)" stroke="${strokeCol}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M 12.5,41.5 L 32.5,41.5" stroke="${innerLineCol}" stroke-width="1.8" stroke-linecap="round"/>
    `;
  } else if (type === 'R') {
    body = `
      <g fill="url(#pg)" stroke="${strokeCol}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M 9,45 L 36,45 L 36,40 L 9,40 L 9,45 z"/>
        <path d="M 12,40 L 12,35 L 33,35 L 33,40 L 12,40 z"/>
        <path d="M 14,35 L 14,19 L 31,19 L 31,35 L 14,35 z"/>
        <path d="M 14,19 L 11,16 L 34,16 L 31,19 L 14,19 z"/>
        <path d="M 11,16 L 11,10 L 15.5,10 L 15.5,13 L 20,13 L 20,10 L 25,10 L 25,13 L 29.5,13 L 29.5,10 L 34,10 L 34,16"/>
      </g>
      <path d="M 15,22 L 30,22" stroke="${innerLineCol}" stroke-width="1.6" stroke-linecap="round"/>
    `;
  } else if (type === 'N') {
    body = `
      <g fill="url(#pg)" stroke="${strokeCol}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M 9,45 L 36,45 L 36,40 L 9,40 L 9,45 z"/>
        <path d="M 22,10 C 32.5,11 38.5,18 38,40 L 15,40 C 15,31 25,33.5 23,18"/>
        <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10"/>
      </g>
      <circle cx="15.5" cy="15.5" r="1.6" fill="${accentCol}"/>
    `;
  } else if (type === 'B') {
    body = `
      <g fill="url(#pg)" stroke="${strokeCol}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M 9,42 C 12.39,40.9 19.11,42.35 22.5,40 C 25.89,42.35 32.61,40.9 36,42 C 36,42 37.65,43.47 36,45 C 35.32,45.97 34.35,45.99 33,45.5 C 29.61,44.36 25.89,45.38 22.5,45 C 19.11,45.38 15.39,44.36 12,45.5 C 10.65,45.99 9.68,45.97 9,45 C 7.35,43.47 9,42 9,42 z"/>
        <path d="M 15,37 C 17.5,39.5 27.5,39.5 30,37 C 30.5,35.5 30,35 30,35 C 30,32.5 27.5,31 27.5,31 C 33,29.5 33.5,19.5 22.5,11.5 C 11.5,19.5 12,29.5 17.5,31 C 17.5,31 15,32.5 15,35 C 15,35 14.5,35.5 15,37 z"/>
        <circle cx="22.5" cy="8.5" r="2.6"/>
      </g>
      <path d="M 17.5,26 L 27.5,26 M 15,31 L 30,31 M 22.5,16.5 L 22.5,22.5 M 19.5,19.5 L 25.5,19.5" stroke="${accentCol}" stroke-width="1.8" stroke-linecap="round"/>
    `;
  } else if (type === 'Q') {
    body = `
      <g fill="url(#pg)" stroke="${strokeCol}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 z"/>
        <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 11,36 11,36 C 9.5,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 z"/>
        <path d="M 11,44 L 34,44 L 34,40 L 11,40 L 11,44 z"/>
        <circle cx="6" cy="12" r="2.1" fill="${accentCol}"/>
        <circle cx="14" cy="9" r="2.1" fill="${accentCol}"/>
        <circle cx="22.5" cy="8" r="2.3" fill="${accentCol}"/>
        <circle cx="31" cy="9" r="2.1" fill="${accentCol}"/>
        <circle cx="39" cy="12" r="2.1" fill="${accentCol}"/>
      </g>
      <path d="M 12,34.5 C 18.5,33.5 26.5,33.5 33,34.5" stroke="${innerLineCol}" stroke-width="1.6" fill="none"/>
    `;
  } else if (type === 'K') {
    body = `
      <g fill="url(#pg)" stroke="${strokeCol}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M 22.5,11.63 L 22.5,5" stroke-width="2.6"/>
        <path d="M 19.5,8 L 25.5,8" stroke-width="2.6"/>
        <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25"/>
        <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,30 11.5,30 L 11.5,37 z"/>
        <path d="M 11,44 L 34,44 L 34,40 L 11,40 L 11,44 z"/>
      </g>
      <path d="M 12,33.5 C 17.5,31.5 26.5,31.5 32,33.5" stroke="${innerLineCol}" stroke-width="1.7" fill="none"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 48" width="512" height="512">${defs}<g filter="url(#ds)">${body}</g></svg>`;
}

function bakeRoyalChessTextures(forceRebuild = false) {
  if (chessTextures.size > 0 && !forceRebuild) return;
  chessTextures.clear();

  const pieces = ['K', 'Q', 'R', 'B', 'N', 'P'];
  const colors = ['w', 'b'];

  const themePalettes = {
    neo: {
      w: { top: '#ffffff', bot: '#e5e7eb', stroke: '#1f2937', accent: '#1f2937', line: '#9ca3af' },
      b: { top: '#4b5563', bot: '#18181b', stroke: '#09090b', accent: '#facc15', line: '#71717a' }
    },
    gold: {
      w: { top: '#fffbeb', bot: '#fde047', stroke: '#78350f', accent: '#b45309', line: '#f59e0b' },
      b: { top: '#312e81', bot: '#0f172a', stroke: '#ffd000', accent: '#ffd000', line: '#fbbf24' }
    },
    neon: {
      w: { top: '#ecfeff', bot: '#67e8f9', stroke: '#0e7490', accent: '#0284c7', line: '#06b6d4' },
      b: { top: '#4c1d95', bot: '#1e1b4b', stroke: '#00f0ff', accent: '#00f0ff', line: '#a855f7' }
    }
  };

  const pal = themePalettes[activePieceStyle] || themePalettes.neo;

  for (const col of colors) {
    const cPal = pal[col];
    for (const type of pieces) {
      const svgStr = getChessComPieceSVG(type, cPal.top, cPal.bot, cPal.stroke, cPal.accent, cPal.line);
      const dataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(svgStr);
      chessTextures.set(col + type, PIXI.Texture.from(dataUri));
      chessTextures.set('uri_' + col + type, dataUri);
    }
  }
}

// ============================================================================
// ٢. بەستنەوەی ڕاستەوخۆ و زیندوو بە بازاڕەکەت (Bazaar Board Skins Sync)
// ============================================================================
function extractColorsFromBazaarImage(imgSrc) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 64, 64);
        const d = ctx.getImageData(0, 0, 64, 64).data;

        let light = { r: 235, g: 236, b: 208, lum: -1 };
        let dark = { r: 115, g: 149, b: 82, lum: 999 };

        for (let i = 0; i < d.length; i += 16) {
          const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
          if (a < 180) continue;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > light.lum && lum < 253) light = { r, g, b, lum };
          if (lum < dark.lum && lum > 22) dark = { r, g, b, lum };
        }
        const hex = (o) => '#' + [o.r, o.g, o.b].map(v => v.toString(16).padStart(2, '0')).join('');
        const num = (o) => (o.r << 16) | (o.g << 8) | o.b;
        resolve({ lightHex: hex(light), darkHex: hex(dark), lightNum: num(light), darkNum: num(dark) });
      } catch (e) {
        resolve({ lightHex: '#ebecd0', darkHex: '#739552', lightNum: 0xebecd0, darkNum: 0x739552 });
      }
    };
    img.onerror = () => resolve({ lightHex: '#ebecd0', darkHex: '#739552', lightNum: 0xebecd0, darkNum: 0x739552 });
    img.src = imgSrc;
  });
}

async function syncBazaarOwnedChessBoards() {
  const ownedMap = JSON.parse(localStorage.getItem('yk_bazaar_owned') || '{}');
  const equippedSkins = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');
  let cachedBazaar = [];
  try {
    cachedBazaar = JSON.parse(localStorage.getItem('yk_bazaar_items_cache') || '[]');
  } catch (e) {}

  const customBoards = [];

  if (equippedSkins.chess && equippedSkins.chess.img) {
    const cols = await extractColorsFromBazaarImage(equippedSkins.chess.img);
    customBoards.push({
      id: equippedSkins.chess.id || 'equipped_bazaar',
      name: equippedSkins.chess.name || 'یاریگای مۆڵ',
      img: equippedSkins.chess.img,
      ...cols
    });
  }

  for (const item of cachedBazaar) {
    if (item.category === 'chess' && ownedMap[item.id] && !customBoards.some(b => b.id === item.id)) {
      const cols = await extractColorsFromBazaarImage(item.img);
      customBoards.push({
        id: item.id,
        name: item.name,
        img: item.img,
        ...cols
      });
    }
  }

  allAvailableBoardThemes = [...customBoards, ...BUILTIN_BOARD_THEMES];

  const savedThemeId = localStorage.getItem('yk_chess_active_board_id');
  if (customBoards.length > 0 && (!savedThemeId || customBoards.some(b => b.id === savedThemeId))) {
    activeBoardTheme = customBoards.find(b => b.id === savedThemeId) || customBoards[0];
  } else if (savedThemeId) {
    activeBoardTheme = allAvailableBoardThemes.find(b => b.id === savedThemeId) || allAvailableBoardThemes[0];
  }

  renderSetupBoardSkinsStrip();
  if (chessPixiApp) syncBoardVisual();
}

function renderSetupBoardSkinsStrip() {
  const strip = document.getElementById('boardSkinsStrip');
  if (!strip) return;

  strip.innerHTML = allAvailableBoardThemes.map(t => `
    <div class="board-skin-chip ${activeBoardTheme.id === t.id ? 'active' : ''}" onclick="selectBoardSkinById('${t.id}')">
      ${t.img
        ? `<img src="${t.img}" style="width:48px; height:48px; border-radius:9px; object-fit:cover;">`
        : `<div class="board-mini-swatch">
             <div style="background:${t.lightHex}"></div>
             <div style="background:${t.darkHex}"></div>
             <div style="background:${t.darkHex}"></div>
             <div style="background:${t.lightHex}"></div>
           </div>`
      }
      <span style="font-size:9.5px; font-weight:900; max-width:64px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${t.name}</span>
    </div>
  `).join('');
}

function selectBoardSkinById(id) {
  const found = allAvailableBoardThemes.find(b => b.id === id);
  if (!found) return;
  activeBoardTheme = found;
  localStorage.setItem('yk_chess_active_board_id', found.id);
  renderSetupBoardSkinsStrip();
  if (chessPixiApp) syncBoardVisual();
}

function cycleBoardThemeInGame() {
  const idx = allAvailableBoardThemes.findIndex(b => b.id === activeBoardTheme.id);
  const next = allAvailableBoardThemes[(idx + 1) % allAvailableBoardThemes.length];
  selectBoardSkinById(next.id);
}

function selectChessPieceTheme(styleKey, btnEl) {
  activePieceStyle = styleKey;
  localStorage.setItem('yk_chess_piece_theme', styleKey);
  document.querySelectorAll('.piece-style-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  bakeRoyalChessTextures(true);
  if (chessPixiApp) syncBoardVisual();
}

function cyclePieceStyleInGame() {
  const order = ['neo', 'gold', 'neon'];
  const next = order[(order.indexOf(activePieceStyle) + 1) % order.length];
  activePieceStyle = next;
  localStorage.setItem('yk_chess_piece_theme', next);
  bakeRoyalChessTextures(true);
  if (chessPixiApp) syncBoardVisual();
}

// ============================================================================
// ٣. کۆنترۆڵی ستۆدیۆی پێش یاری و گەڕان بەدوای یاریزان وەک 8 Ball Pool
// ============================================================================
function switchSetupMode(mode) {
  setupMode = mode;
  const isOnline = mode === 'online';
  document.getElementById('tabModeOnline').className = isOnline ? 'mode-tab-btn active-online' : 'mode-tab-btn';
  document.getElementById('tabModeBot').className = !isOnline ? 'mode-tab-btn active-bot' : 'mode-tab-btn';

  document.getElementById('onlineStakesBox').style.display = isOnline ? 'flex' : 'none';
  document.getElementById('botDifficultyBox').style.display = !isOnline ? 'flex' : 'none';
  document.getElementById('privateFriendRoomBtn').style.display = isOnline ? 'flex' : 'none';

  updateMainStartButtonText();
}

function selectChessStake(entryFee, arenaName, cardEl) {
  selectedStakeEntry = entryFee;
  selectedArenaName = arenaName;
  document.querySelectorAll('.stake-card').forEach(c => c.classList.remove('active'));
  if (cardEl) cardEl.classList.add('active');
  updateMainStartButtonText();
}

function selectBotCoach(level, name, elo, icon, cardEl) {
  selectedBotLevel = level;
  selectedBotName = name;
  selectedBotElo = elo;
  selectedBotIcon = icon;
  document.querySelectorAll('.bot-card').forEach(c => c.classList.remove('active'));
  if (cardEl) cardEl.classList.add('active');
  document.getElementById('selectedBotEloTxt').textContent = `${elo} Elo`;
  updateMainStartButtonText();
}

function selectTime(base, inc, labelText, btn) {
  selectedBaseTime = base;
  selectedIncrement = inc;
  document.querySelectorAll('.time-chip').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const tag = document.getElementById('timeModeTag');
  if (tag) tag.textContent = labelText;
}

function updateMainStartButtonText() {
  const lbl = document.getElementById('mainStartBtnLabel');
  if (!lbl) return;
  if (setupMode === 'online') {
    lbl.textContent = `گەڕان بەدوای یاریزان (🪙 ${(selectedStakeEntry * 2).toLocaleString()})`;
  } else {
    lbl.textContent = `دەستپێکردن دژی ${selectedBotName} (${selectedBotElo})`;
  }
}

function triggerMainChessStart() {
  if (setupMode === 'online') {
    startPoolStyleMatchmaking();
  } else {
    startBotGame();
  }
}

// گەڕانی ئۆتۆماتیکی بەدوای یاریزان بە دیزاینی VSـی 8 Ball Pool
let mmSlotTurnTimer = null;
let mmQueueRef = null;
let mmMatchedRoomListener = null;

function startPoolStyleMatchmaking() {
  if (window.YariWallet && typeof YariWallet.getGold === 'function') {
    if (YariWallet.getGold() < selectedStakeEntry) {
      alert(`گۆڵدی پێویستت نییە بۆ ئەم مێزە! پێویستت بە ${selectedStakeEntry.toLocaleString()} گۆڵد هەیە 🪙`);
      return;
    }
  }

  const me = window.YariOnline ? YariOnline.getPlayer() : {
    uid: localStorage.getItem('yk_player_uid') || 'p_' + Math.floor(10000 + Math.random() * 90000),
    name: localStorage.getItem('yk_player_name') || 'یاریزان',
    avatar: localStorage.getItem('yk_player_avatar') || 'images.png/controller.png'
  };

  document.getElementById('mmArenaTitle').textContent = `👑 ${selectedArenaName}`;
  document.getElementById('mmStatusSub').textContent = 'خەریکی گەڕانە بەدوای ڕکابەری هاوئاست...';
  document.getElementById('mmMyName').textContent = me.name || 'تۆ';
  document.getElementById('mmMyAvatar').src = me.avatar || 'images.png/controller.png';
  document.getElementById('mmPotTotalAmount').textContent = (selectedStakeEntry * 2).toLocaleString();
  document.getElementById('poolStyleMatchOverlay').classList.add('open');

  // ئەنیمەیشنی خولانەوەی وێنە و ناوی یاریزانەکان وەک 8 Ball Pool
  const sampleOpps = [
    { name: 'ئارام کوردی', img: 'images.png/gamer-hero.png' },
    { name: 'دیار هەولێری', img: 'images.png/chess.png' },
    { name: 'ڕێبین سلێمانی', img: 'images.png/ludo.png' },
    { name: 'ژیار دهۆکی', img: 'images.png/Royal-Billiard.png' },
    { name: 'بڕوا کەرکووکی', img: 'images.png/controller.png' }
  ];
  let idx = 0;
  clearInterval(mmSlotTurnTimer);
  mmSlotTurnTimer = setInterval(() => {
    const s = sampleOpps[idx % sampleOpps.length];
    document.getElementById('mmOppName').textContent = s.name;
    document.getElementById('mmOppAvatar').src = s.img;
    document.getElementById('mmOppTag').textContent = 'دەگەڕێت...';
    idx++;
  }, 190);

  if (!window.ykDB) {
    setTimeout(() => {
      cancelPoolStyleMatchmaking();
      openPrivateFriendRoomLobby();
    }, 2200);
    return;
  }

  const queueKey = `stake_${selectedStakeEntry}_time_${selectedBaseTime}`;
  const queueRoot = ykDB.ref(`matchmaking/chess_pool/${queueKey}`);

  queueRoot.once('value', async (snap) => {
    const waitingMap = snap.val() || {};
    const now = Date.now();
    let foundHost = null;

    for (const [hostUid, data] of Object.entries(waitingMap)) {
      if (hostUid !== me.uid && data && !data.matched && (now - (data.ts || 0) < 45000)) {
        foundHost = { uid: hostUid, ...data };
        break;
      }
    }

    if (foundHost) {
      // یاریزانێکی ئامادە دۆزرایەوە!
      const roomCode = foundHost.roomCode;
      await queueRoot.child(foundHost.uid).update({
        matched: true,
        guestUid: me.uid,
        guestName: me.name,
        guestAvatar: me.avatar || 'images.png/controller.png',
        guestElo: getMyChessElo()
      });

      finalizePoolMatchFound({
        roomCode,
        myColor: 'b',
        opp: { uid: foundHost.uid, name: foundHost.name, avatar: foundHost.avatar, elo: foundHost.elo || 1200 }
      });
    } else {
      // خۆت دەبیتە خانەخوێ و چاوەڕێی یاریزان دەکەیت
      const roomCode = 'CH' + Math.floor(10000 + Math.random() * 90000);
      mmQueueRef = queueRoot.child(me.uid);
      await mmQueueRef.set({
        uid: me.uid,
        name: me.name,
        avatar: me.avatar || 'images.png/controller.png',
        elo: getMyChessElo(),
        roomCode,
        matched: false,
        ts: Date.now()
      });
      mmQueueRef.onDisconnect().remove();

      mmMatchedRoomListener = mmQueueRef.on('value', (s) => {
        const v = s.val();
        if (v && v.matched && v.guestUid) {
          mmQueueRef.off('value', mmMatchedRoomListener);
          mmQueueRef.remove();
          finalizePoolMatchFound({
            roomCode: v.roomCode,
            myColor: 'w',
            opp: { uid: v.guestUid, name: v.guestName, avatar: v.guestAvatar, elo: v.guestElo || 1200 }
          });
        }
      });
    }
  });
}

function finalizePoolMatchFound({ roomCode, myColor: assignedColor, opp }) {
  clearInterval(mmSlotTurnTimer);
  document.getElementById('mmStatusSub').textContent = 'ڕکابەر دۆزرایەوە! یارییەکە دەست پێدەکات...';
  document.getElementById('mmOppName').textContent = opp.name || 'یاریزان';
  document.getElementById('mmOppAvatar').src = opp.avatar || 'images.png/controller.png';
  document.getElementById('mmOppTag').textContent = 'ئامادەیە ✅';
  playChessSound('move');

  if (window.YariWallet && typeof YariWallet.spendGold === 'function') {
    YariWallet.spendGold(selectedStakeEntry);
    activeStakePot = selectedStakeEntry * 2;
  }

  setTimeout(() => {
    document.getElementById('poolStyleMatchOverlay').classList.remove('open');
    startOnlineGameSession(roomCode, assignedColor, opp);
  }, 1150);
}

function cancelPoolStyleMatchmaking() {
  clearInterval(mmSlotTurnTimer);
  if (mmQueueRef) {
    if (mmMatchedRoomListener) mmQueueRef.off('value', mmMatchedRoomListener);
    mmQueueRef.remove();
    mmQueueRef = null;
  }
  document.getElementById('poolStyleMatchOverlay').classList.remove('open');
}

function openPrivateFriendRoomLobby() {
  if (!window.YariOnline) return;
  YariOnline.openLobby({
    gameType: 'chess',
    gameTitle: 'شەترەنجی شاهانە',
    maxPlayers: 2,
    initialState: {
      baseTime: selectedBaseTime,
      inc: selectedIncrement,
      lastMove: null,
      winner: null
    },
    onGameStart: ({ roomCode, mySeat, players, state }) => {
      const color = mySeat === 0 ? 'w' : 'b';
      const opp = players.find(p => p.seat !== mySeat) || { name: 'هاوڕێ', avatar: 'images.png/controller.png' };
      if (state && state.baseTime) {
        selectedBaseTime = state.baseTime;
        selectedIncrement = state.inc || 0;
      }
      activeStakePot = 0;
      startOnlineGameSession(roomCode, color, opp);
    }
  });
}

// ============================================================================
// ٤. PixiJS 120FPS Board Renderer (Chess.com Coordinates + Highlights + Eval)
// ============================================================================
function addChessTween(cfg) {
  chessTweens.push({
    target: cfg.target,
    from: { ...cfg.from },
    to: { ...cfg.to },
    duration: cfg.duration || 125,
    elapsed: 0,
    ease: cfg.ease || (t => 1 - Math.pow(1 - t, 3)),
    onComplete: cfg.onComplete || null
  });
}

function updateChessTicker(deltaMS) {
  for (let i = chessTweens.length - 1; i >= 0; i--) {
    const tw = chessTweens[i];
    tw.elapsed += deltaMS;
    const raw = Math.min(1, tw.elapsed / tw.duration);
    const p = tw.ease(raw);

    if (tw.target && !tw.target.destroyed) {
      for (const k in tw.to) {
        tw.target[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * p;
      }
    }

    if (raw >= 1) {
      chessTweens.splice(i, 1);
      if (tw.onComplete) tw.onComplete();
    }
  }

  if (dragState.active && dragState.isDragging && dragState.ghost && !dragState.ghost.destroyed) {
    dragState.vx *= 0.82;
    const targetRot = Math.max(-0.28, Math.min(0.28, dragState.vx * 0.018));
    dragState.ghost.rotation += (targetRot - dragState.ghost.rotation) * 0.35;
    if (dragState.shadow && !dragState.shadow.destroyed) {
      dragState.shadow.position.set(dragState.ghost.x + 6, dragState.ghost.y + 12);
    }
  }
}

function getSqSize() {
  return chessPixiApp ? chessPixiApp.screen.width / 8 : 50;
}

function xyToSq(x, y) {
  const sqSize = getSqSize();
  const col = Math.floor(x / sqSize);
  const row = Math.floor(y / sqSize);
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  return {
    r: myColor === 'w' ? row : 7 - row,
    c: myColor === 'w' ? col : 7 - col
  };
}

function sqToCenter(r, c) {
  const sqSize = getSqSize();
  const dispR = myColor === 'w' ? r : 7 - r;
  const dispC = myColor === 'w' ? c : 7 - c;
  return { x: dispC * sqSize + sqSize / 2, y: dispR * sqSize + sqSize / 2, sqSize };
}

function initChessPixi() {
  const container = document.getElementById('chessBoard');
  if (!container) return;

  bakeRoyalChessTextures();

  if (!chessPixiApp) {
    container.innerHTML = '';
    const wrapper = document.getElementById('boardWrapper');
    const dim = (wrapper && wrapper.clientWidth > 100) ? wrapper.clientWidth : Math.min(window.innerWidth - 46, 430);

    chessPixiApp = new PIXI.Application({
      width: dim,
      height: dim,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      powerPreference: 'high-performance'
    });

    window.app = chessPixiApp;
    container.appendChild(chessPixiApp.view);
    chessPixiApp.view.addEventListener('contextmenu', e => e.preventDefault());

    boardLayer = new PIXI.Graphics();
    highlightLayer = new PIXI.Graphics();
    coordLayer = new PIXI.Container();
    piecesLayer = new PIXI.Container();
    arrowLayer = new PIXI.Graphics();
    fxLayer = new PIXI.Container();

    chessPixiApp.stage.addChild(boardLayer, highlightLayer, coordLayer, piecesLayer, arrowLayer, fxLayer);

    setupPixiBoardEvents();

    chessPixiApp.ticker.maxFPS = 120;
    chessPixiApp.ticker.add(() => {
      updateChessTicker(chessPixiApp.ticker.deltaMS);
    });

    window.addEventListener('resize', () => {
      if (!chessPixiApp || !wrapper) return;
      const newDim = wrapper.clientWidth;
      if (newDim > 100) {
        chessPixiApp.renderer.resize(newDim, newDim);
        syncBoardVisual();
      }
    });
  }

  syncBoardVisual();
}

function setupPixiBoardEvents() {
  const stage = chessPixiApp.stage;
  stage.eventMode = 'static';
  stage.hitArea = new PIXI.Rectangle(0, 0, 2000, 2000);

  stage.on('pointerdown', (e) => {
    if (!gameActive || pendingPromotionMove) return;
    const pos = e.global;
    const sq = xyToSq(pos.x, pos.y);
    if (!sq) return;

    if (e.button === 2) {
      rightClickStart = sq;
      return;
    }

    if (chessArrows.length > 0) {
      chessArrows = [];
      drawChessArrows();
    }

    const p = board[sq.r][sq.c];

    // ئەگەر پێشتر داشێکت هەڵبژاردبوو و کلیک لە خانەیەکی یاسایی بکەیت
    if (selectedSq && (selectedSq.r !== sq.r || selectedSq.c !== sq.c)) {
      const canMoveThere = legalMoves.some(m => m.toR === sq.r && m.toC === sq.c);
      if (canMoveThere || turn !== myColor) {
        if (!p || p[0] !== myColor) {
          handleDestinationAction(selectedSq.r, selectedSq.c, sq.r, sq.c);
          return;
        }
      }
    }

    if (p && p[0] === myColor) {
      if (premove) premove = null;
      selectedSq = sq;
      legalMoves = (turn === myColor) ? getLegalMovesForPiece(sq.r, sq.c) : getPremoveHintSquares(sq.r, sq.c);

      dragState = {
        active: true,
        fromR: sq.r,
        fromC: sq.c,
        piece: p,
        startX: pos.x,
        startY: pos.y,
        lastX: pos.x,
        vx: 0,
        isDragging: false,
        ghost: null,
        shadow: null
      };

      syncBoardVisual();
      return;
    }

    if (selectedSq) {
      handleDestinationAction(selectedSq.r, selectedSq.c, sq.r, sq.c);
    }
  });

  stage.on('pointermove', (e) => {
    if (!dragState.active || !gameActive) return;
    const pos = e.global;
    const dist = Math.hypot(pos.x - dragState.startX, pos.y - dragState.startY);

    if (dist > 5 && !dragState.isDragging) {
      dragState.isDragging = true;
      const origKey = `${dragState.fromR}_${dragState.fromC}`;
      if (pieceSpritesMap[origKey]) pieceSpritesMap[origKey].alpha = 0.25;

      const sqSize = getSqSize();
      const sh = new PIXI.Graphics();
      sh.beginFill(0x000000, 0.32);
      sh.drawCircle(0, 0, sqSize * 0.36);
      sh.endFill();
      sh.position.set(pos.x + 6, pos.y + 12);
      fxLayer.addChild(sh);
      dragState.shadow = sh;

      const ghost = new PIXI.Sprite(chessTextures.get(dragState.piece));
      ghost.anchor.set(0.5);
      ghost.width = sqSize * 1.1;
      ghost.height = sqSize * 1.1;
      ghost.position.set(pos.x, pos.y - sqSize * 0.14);
      fxLayer.addChild(ghost);
      dragState.ghost = ghost;
    }

    if (dragState.isDragging && dragState.ghost) {
      const sqSize = getSqSize();
      dragState.vx = pos.x - dragState.lastX;
      dragState.lastX = pos.x;
      dragState.ghost.position.set(pos.x, pos.y - sqSize * 0.14);
    }
  });

  const endPointer = (e) => {
    if (rightClickStart) {
      const endSq = xyToSq(e.global.x, e.global.y);
      if (endSq && (endSq.r !== rightClickStart.r || endSq.c !== rightClickStart.c)) {
        chessArrows.push({ from: rightClickStart, to: endSq });
        drawChessArrows();
      }
      rightClickStart = null;
      return;
    }

    if (dragState.active) {
      const info = dragState;
      dragState = { active: false, fromR: -1, fromC: -1, piece: null, isDragging: false, ghost: null, shadow: null };

      if (info.ghost && !info.ghost.destroyed) info.ghost.destroy();
      if (info.shadow && !info.shadow.destroyed) info.shadow.destroy();

      const origKey = `${info.fromR}_${info.fromC}`;
      if (pieceSpritesMap[origKey]) pieceSpritesMap[origKey].alpha = 1;

      if (info.isDragging) {
        const dropSq = xyToSq(e.global.x, e.global.y);
        if (dropSq && (dropSq.r !== info.fromR || dropSq.c !== info.fromC)) {
          handleDestinationAction(info.fromR, info.fromC, dropSq.r, dropSq.c);
        } else {
          syncBoardVisual();
        }
      }
    }
  };

  stage.on('pointerup', endPointer);
  stage.on('pointerupoutside', endPointer);
}

function handleDestinationAction(fromR, fromC, toR, toC) {
  if (turn !== myColor) {
    if (fromR !== toR || fromC !== toC) {
      premove = { fromR, fromC, toR, toC };
      playChessSound('move');
    }
    selectedSq = null;
    legalMoves = [];
    syncBoardVisual();
    return;
  }

  const valid = getLegalMovesForPiece(fromR, fromC).some(m => m.toR === toR && m.toC === toC);
  if (valid) {
    const piece = board[fromR][fromC];
    // پشکنینی گەیشتنی سەرباز بە کۆتایی تەختە بۆ کردنەوەی پەنجەرەی Promotion وەک Chess.com
    if ((piece === 'wP' && toR === 0) || (piece === 'bP' && toR === 7)) {
      openPawnPromotionPicker(fromR, fromC, toR, toC, piece[0]);
      return;
    }
    executeMove(fromR, fromC, toR, toC, false);
  } else {
    selectedSq = null;
    legalMoves = [];
    syncBoardVisual();
  }
}

function openPawnPromotionPicker(fromR, fromC, toR, toC, col) {
  pendingPromotionMove = { fromR, fromC, toR, toC };
  const modal = document.getElementById('pawnPromoModal');
  const box = document.getElementById('pawnPromoChoices');
  if (!modal || !box) {
    executeMove(fromR, fromC, toR, toC, false, 'Q');
    return;
  }

  const types = ['Q', 'R', 'B', 'N'];
  box.innerHTML = types.map(t => {
    const uri = chessTextures.get('uri_' + col + t) || '';
    return `
      <div class="promo-choice-btn" onclick="confirmPawnPromotion('${t}')">
        <img src="${uri}" alt="${t}">
      </div>
    `;
  }).join('');
  modal.classList.add('open');
}

function confirmPawnPromotion(chosenType) {
  document.getElementById('pawnPromoModal')?.classList.remove('open');
  if (!pendingPromotionMove) return;
  const m = pendingPromotionMove;
  pendingPromotionMove = null;
  executeMove(m.fromR, m.fromC, m.toR, m.toC, false, chosenType);
}

function syncBoardVisual() {
  if (!chessPixiApp) return;
  const sqSize = getSqSize();

  const lightColor = activeBoardTheme.lightNum || 0xebecd0;
  const darkColor = activeBoardTheme.darkNum || 0x739552;

  // ١. کێشانی چوارگۆشەکانی تەختە بە ڕەنگی هەڵبژێردراوی بازاڕ یان Chess.com
  boardLayer.clear();
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const r = myColor === 'w' ? i : 7 - i;
      const c = myColor === 'w' ? j : 7 - j;
      const isLight = (r + c) % 2 === 0;
      boardLayer.beginFill(isLight ? lightColor : darkColor, 1);
      boardLayer.drawRect(j * sqSize, i * sqSize, sqSize, sqSize);
      boardLayer.endFill();
    }
  }

  // ٢. نووسینی پیت و ژمارەکانی سەر گۆشەی تەختە ڕێک وەک Chess.com (a-h, 1-8)
  coordLayer.removeChildren();
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const fontSize = Math.max(9, Math.round(sqSize * 0.19));

  for (let i = 0; i < 8; i++) {
    const r = myColor === 'w' ? i : 7 - i;
    const cLeft = myColor === 'w' ? 0 : 7;
    const isLightLeft = (r + cLeft) % 2 === 0;

    const rankTxt = new PIXI.Text(String(8 - r), {
      fontFamily: 'Vazirmatn, sans-serif',
      fontSize,
      fontWeight: '900',
      fill: isLightLeft ? darkColor : lightColor
    });
    rankTxt.position.set(3, i * sqSize + 2);
    coordLayer.addChild(rankTxt);

    const fileCol = myColor === 'w' ? i : 7 - i;
    const rBot = myColor === 'w' ? 7 : 0;
    const isLightBot = (rBot + fileCol) % 2 === 0;

    const fileTxt = new PIXI.Text(files[fileCol], {
      fontFamily: 'Vazirmatn, sans-serif',
      fontSize,
      fontWeight: '900',
      fill: isLightBot ? darkColor : lightColor
    });
    fileTxt.anchor.set(1, 1);
    fileTxt.position.set((i + 1) * sqSize - 3, 8 * sqSize - 2);
    coordLayer.addChild(fileTxt);
  }

  // ٣. ڕەنگکردنی خانەی کۆتا جووڵە، هەڵبژاردن، و Premove بە ستایلی Chess.com
  highlightLayer.clear();

  if (lastMove) {
    [{ r: lastMove.fromR, c: lastMove.fromC }, { r: lastMove.toR, c: lastMove.toC }].forEach(pos => {
      const dr = myColor === 'w' ? pos.r : 7 - pos.r;
      const dc = myColor === 'w' ? pos.c : 7 - pos.c;
      highlightLayer.beginFill(0xf5f682, 0.52);
      highlightLayer.drawRect(dc * sqSize, dr * sqSize, sqSize, sqSize);
      highlightLayer.endFill();
    });
  }

  if (selectedSq) {
    const dr = myColor === 'w' ? selectedSq.r : 7 - selectedSq.r;
    const dc = myColor === 'w' ? selectedSq.c : 7 - selectedSq.c;
    highlightLayer.beginFill(0xf5f682, 0.65);
    highlightLayer.drawRect(dc * sqSize, dr * sqSize, sqSize, sqSize);
    highlightLayer.endFill();
  }

  if (premove) {
    [{ r: premove.fromR, c: premove.fromC, a: 0.52 }, { r: premove.toR, c: premove.toC, a: 0.68 }].forEach(pos => {
      const dr = myColor === 'w' ? pos.r : 7 - pos.r;
      const dc = myColor === 'w' ? pos.c : 7 - pos.c;
      highlightLayer.beginFill(0xf43f5e, pos.a);
      highlightLayer.drawRect(dc * sqSize, dr * sqSize, sqSize, sqSize);
      highlightLayer.endFill();
    });
  }

  const kingCheck = isKingInCheck(turn) ? findKing(turn) : null;
  if (kingCheck) {
    const dr = myColor === 'w' ? kingCheck.r : 7 - kingCheck.r;
    const dc = myColor === 'w' ? kingCheck.c : 7 - kingCheck.c;
    highlightLayer.beginFill(0xef4444, 0.78);
    highlightLayer.drawRect(dc * sqSize, dr * sqSize, sqSize, sqSize);
    highlightLayer.endFill();
  }

  const isPremoveMode = (turn !== myColor);
  legalMoves.forEach(m => {
    const { x, y } = sqToCenter(m.toR, m.toC);
    if (isPremoveMode) {
      highlightLayer.beginFill(0xf43f5e, 0.45);
      highlightLayer.drawCircle(x, y, sqSize * 0.16);
      highlightLayer.endFill();
    } else if (board[m.toR][m.toC]) {
      highlightLayer.lineStyle(Math.max(4, sqSize * 0.09), 0x000000, 0.22);
      highlightLayer.drawCircle(x, y, sqSize * 0.42);
      highlightLayer.lineStyle(0);
    } else {
      highlightLayer.beginFill(0x000000, 0.2);
      highlightLayer.drawCircle(x, y, sqSize * 0.16);
      highlightLayer.endFill();
    }
  });

  // ٤. دانانی داشەکان
  piecesLayer.removeChildren();
  pieceSpritesMap = {};

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const key = `${r}_${c}`;
      if (animHideKey === key) continue;

      const { x, y } = sqToCenter(r, c);
      const sp = new PIXI.Sprite(chessTextures.get(p));
      sp.anchor.set(0.5);
      sp.width = sqSize * 0.88;
      sp.height = sqSize * 0.88;
      sp.position.set(x, y);
      piecesLayer.addChild(sp);
      pieceSpritesMap[key] = sp;
    }
  }

  // ٥. نوێکردنەوەی نووسینی نۆرە، ستوونی هەڵسەنگاندن (Eval Bar)، و داشە خوراوەکان
  updateCapturedAndEvalUI();

  const baseTurnText = turn === 'w' ? 'نۆرەی سپییە' : 'نۆرەی ڕەشە';
  const turnEl = document.getElementById('turnIndicator');
  if (turnEl) {
    if (kingCheck) {
      turnEl.textContent = `⚠️ کش! (${baseTurnText})`;
      turnEl.className = 'text-[10.5px] font-extrabold text-red-400 animate-pulse';
    } else if (premove) {
      turnEl.textContent = `⚡ Premove ئامادەیە`;
      turnEl.className = 'text-[10.5px] font-extrabold text-rose-400';
    } else if (!isOnlineGame && turn !== myColor) {
      turnEl.textContent = `🧠 ${opponentInfo.name} بیر دەکاتەوە...`;
      turnEl.className = 'text-[10.5px] font-extrabold text-sky-300 animate-pulse';
    } else {
      turnEl.textContent = baseTurnText;
      turnEl.className = 'text-[10.5px] font-extrabold text-yellow-300';
    }
  }

  drawChessArrows();
}

function updateCapturedAndEvalUI() {
  const startCounts = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
  const currentW = { P: 0, N: 0, B: 0, R: 0, Q: 0 };
  const currentB = { P: 0, N: 0, B: 0, R: 0, Q: 0 };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p[1] === 'K') continue;
      if (p[0] === 'w') currentW[p[1]] = (currentW[p[1]] || 0) + 1;
      else currentB[p[1]] = (currentB[p[1]] || 0) + 1;
    }
  }

  const iconsW = { Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' };
  const iconsB = { Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  const weights = { Q: 9, R: 5, B: 3, N: 3, P: 1 };

  let whiteCapturedStr = '', blackCapturedStr = '';
  let whiteMat = 0, blackMat = 0;

  ['Q', 'R', 'B', 'N', 'P'].forEach(t => {
    whiteMat += (currentW[t] || 0) * weights[t];
    blackMat += (currentB[t] || 0) * weights[t];
    const missingB = Math.max(0, startCounts[t] - (currentB[t] || 0));
    const missingW = Math.max(0, startCounts[t] - (currentW[t] || 0));
    for (let i = 0; i < missingB; i++) whiteCapturedStr += iconsB[t];
    for (let i = 0; i < missingW; i++) blackCapturedStr += iconsW[t];
  });

  const diff = whiteMat - blackMat;
  const selfCapEl = document.getElementById('selfCapturedRow');
  const oppCapEl = document.getElementById('oppCapturedRow');

  if (selfCapEl && oppCapEl) {
    if (myColor === 'w') {
      selfCapEl.innerHTML = `${whiteCapturedStr} ${diff > 0 ? `<span class="adv-badge">+${diff}</span>` : ''}`;
      oppCapEl.innerHTML = `${blackCapturedStr} ${diff < 0 ? `<span class="adv-badge">+${Math.abs(diff)}</span>` : ''}`;
    } else {
      selfCapEl.innerHTML = `${blackCapturedStr} ${diff < 0 ? `<span class="adv-badge">+${Math.abs(diff)}</span>` : ''}`;
      oppCapEl.innerHTML = `${whiteCapturedStr} ${diff > 0 ? `<span class="adv-badge">+${diff}</span>` : ''}`;
    }
  }

  // ستوونی هەڵسەنگاندنی هێز (Eval Bar) لە تەنیشت تەختەکە
  const evalFill = document.getElementById('evalBarWhiteFill');
  if (evalFill) {
    const rawEval = evaluateBoardPosition('w') / 100;
    const clamped = Math.max(-10, Math.min(10, rawEval));
    const whitePct = Math.round(50 + (clamped / 10) * 45);
    evalFill.style.height = `${whitePct}%`;
  }
}

function animateSmoothPieceGlide(fromR, fromC, toR, toC, pieceKey) {
  if (!chessPixiApp) return;
  const start = sqToCenter(fromR, fromC);
  const end = sqToCenter(toR, toC);
  const sqSize = getSqSize();

  animHideKey = `${toR}_${toC}`;
  syncBoardVisual();

  const glideSp = new PIXI.Sprite(chessTextures.get(pieceKey));
  glideSp.anchor.set(0.5);
  glideSp.width = sqSize * 0.92;
  glideSp.height = sqSize * 0.92;
  glideSp.position.set(start.x, start.y);
  fxLayer.addChild(glideSp);

  addChessTween({
    target: glideSp,
    from: { x: start.x, y: start.y },
    to: { x: end.x, y: end.y },
    duration: 120,
    onComplete: () => {
      if (!glideSp.destroyed) glideSp.destroy();
      animHideKey = null;
      syncBoardVisual();
    }
  });
}

function drawChessArrows() {
  if (!arrowLayer) return;
  arrowLayer.clear();
  arrowLayer.lineStyle(7, 0xf59e0b, 0.85);
  chessArrows.forEach(a => {
    const p1 = sqToCenter(a.from.r, a.from.c);
    const p2 = sqToCenter(a.to.r, a.to.c);
    arrowLayer.moveTo(p1.x, p1.y);
    arrowLayer.lineTo(p2.x, p2.y);
    arrowLayer.beginFill(0xf59e0b, 0.95);
    arrowLayer.drawCircle(p2.x, p2.y, 8);
    arrowLayer.endFill();
  });
}

function clearArrows() {
  chessArrows = [];
  drawChessArrows();
}

// ============================================================================
// ٥. مەکینەی STOCKFISH + ٤ ئاستی زیرەکی بۆت
// ============================================================================
let sfWorker = null;
let sfReady = false;
let sfPendingCallback = null;

function initStockfishEngine() {
  if (sfWorker) return;
  fetch('https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js')
    .then(res => res.text())
    .then(code => {
      const blob = new Blob([code], { type: 'application/javascript' });
      sfWorker = new Worker(URL.createObjectURL(blob));
      sfWorker.onmessage = (e) => {
        const line = String(e.data || '');
        if (line === 'readyok') {
          sfReady = true;
        } else if (line.startsWith('bestmove')) {
          const parts = line.split(' ');
          const moveStr = parts[1];
          if (sfPendingCallback) {
            const cb = sfPendingCallback;
            sfPendingCallback = null;
            cb(moveStr);
          }
        }
      };
      sfWorker.postMessage('uci');
      sfWorker.postMessage('setoption name Skill Level value 20');
      sfWorker.postMessage('isready');
    })
    .catch(() => {
      sfReady = false;
    });
}

function boardToFEN() {
  let fen = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) { fen += empty; empty = 0; }
        fen += p[0] === 'w' ? p[1].toUpperCase() : p[1].toLowerCase();
      }
    }
    if (empty > 0) fen += empty;
    if (r < 7) fen += '/';
  }

  fen += ` ${turn} `;
  let castleStr = '';
  if (castling.wK && board[7][4] === 'wK' && board[7][7] === 'wR') castleStr += 'K';
  if (castling.wQ && board[7][4] === 'wK' && board[7][0] === 'wR') castleStr += 'Q';
  if (castling.bK && board[0][4] === 'bK' && board[0][7] === 'bR') castleStr += 'k';
  if (castling.bQ && board[0][4] === 'bK' && board[0][0] === 'bR') castleStr += 'q';
  fen += (castleStr || '-') + ' ';

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  fen += epTarget ? `${files[epTarget.c]}${8 - epTarget.r} ` : '- ';
  fen += `0 ${Math.floor(moveList.length / 2) + 1}`;
  return fen;
}

const PIECE_VALUES = { P: 100, N: 320, B: 335, R: 500, Q: 950, K: 20000 };
const PST_PAWN = [
  [ 0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 32, 32, 20, 10, 10],
  [ 5,  5, 10, 27, 27, 10,  5,  5],
  [ 0,  0,  0, 24, 24,  0,  0,  0],
  [ 5, -5,-10,  0,  0,-10, -5,  5],
  [ 5, 10, 10,-22,-22, 10, 10,  5],
  [ 0,  0,  0,  0,  0,  0,  0,  0]
];
const PST_KNIGHT = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 12, 16, 16, 12,  0,-30],
  [-30,  5, 16, 22, 22, 16,  5,-30],
  [-30,  0, 16, 22, 22, 16,  0,-30],
  [-30,  5, 12, 16, 16, 12,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];
const PST_BISHOP = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  8, 12, 12,  8,  0,-10],
  [-10,  5,  5, 12, 12,  5,  5,-10],
  [-10,  0, 12, 12, 12, 12,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
];
const PST_KING_MID = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [ 20, 20,  0,  0,  0,  0, 20, 20],
  [ 20, 32, 12,  0,  0, 12, 32, 20]
];

function evaluateBoardPosition(forColor) {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const col = p[0];
      const type = p[1];
      const pr = col === 'w' ? r : 7 - r;
      let val = PIECE_VALUES[type] || 0;

      if (type === 'P') val += PST_PAWN[pr][c];
      else if (type === 'N') val += PST_KNIGHT[pr][c];
      else if (type === 'B') val += PST_BISHOP[pr][c];
      else if (type === 'K') val += PST_KING_MID[pr][c];

      score += (col === forColor) ? val : -val;
    }
  }
  return score;
}

function getAllLegalMovesForSide(side) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c][0] === side) {
        const list = getLegalMovesForPiece(r, c);
        for (let i = 0; i < list.length; i++) {
          const m = list[i];
          const cap = board[m.toR][m.toC];
          const orderScore = cap ? (10 * PIECE_VALUES[cap[1]] - PIECE_VALUES[board[r][c][1]]) : 0;
          moves.push({ fromR: r, fromC: c, toR: m.toR, toC: m.toC, orderScore });
        }
      }
    }
  }
  moves.sort((a, b) => b.orderScore - a.orderScore);
  return moves;
}

function simulateFastMove(m) {
  const piece = board[m.fromR][m.fromC];
  const captured = board[m.toR][m.toC];
  let rookSwap = null;
  let epCaptured = null;

  if (piece[1] === 'P' && epTarget && m.toR === epTarget.r && m.toC === epTarget.c && !captured) {
    epCaptured = { r: m.fromR, c: m.toC, p: board[m.fromR][m.toC] };
    board[m.fromR][m.toC] = null;
  }

  if (piece[1] === 'K' && Math.abs(m.toC - m.fromC) === 2) {
    if (m.toC === 6) {
      rookSwap = { fromC: 7, toC: 5, row: m.fromR };
      board[m.fromR][5] = board[m.fromR][7];
      board[m.fromR][7] = null;
    } else if (m.toC === 2) {
      rookSwap = { fromC: 0, toC: 3, row: m.fromR };
      board[m.fromR][3] = board[m.fromR][0];
      board[m.fromR][0] = null;
    }
  }

  board[m.toR][m.toC] = piece;
  board[m.fromR][m.fromC] = null;
  if (piece === 'wP' && m.toR === 0) board[m.toR][m.toC] = 'wQ';
  if (piece === 'bP' && m.toR === 7) board[m.toR][m.toC] = 'bQ';

  return { piece, captured, rookSwap, epCaptured };
}

function undoFastMove(m, snap) {
  board[m.fromR][m.fromC] = snap.piece;
  board[m.toR][m.toC] = snap.captured;
  if (snap.epCaptured) board[snap.epCaptured.r][snap.epCaptured.c] = snap.epCaptured.p;
  if (snap.rookSwap) {
    board[snap.rookSwap.row][snap.rookSwap.fromC] = board[snap.rookSwap.row][snap.rookSwap.toC];
    board[snap.rookSwap.row][snap.rookSwap.toC] = null;
  }
}

function quiescenceSearch(alpha, beta, side, qDepth = 0) {
  const standPat = evaluateBoardPosition(side);
  if (standPat >= beta) return beta;
  if (alpha < standPat) alpha = standPat;
  if (qDepth >= 3) return alpha;

  const opp = side === 'w' ? 'b' : 'w';
  const moves = getAllLegalMovesForSide(side).filter(m => board[m.toR][m.toC] !== null);

  for (const m of moves) {
    const snap = simulateFastMove(m);
    const score = -quiescenceSearch(-beta, -alpha, opp, qDepth + 1);
    undoFastMove(m, snap);
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamaxSearch(depth, alpha, beta, side) {
  if (depth === 0) return quiescenceSearch(alpha, beta, side, 0);

  const moves = getAllLegalMovesForSide(side);
  if (moves.length === 0) {
    if (isKingInCheck(side)) return -90000 - depth * 100;
    return 0;
  }

  const opp = side === 'w' ? 'b' : 'w';
  let best = -Infinity;

  for (const m of moves) {
    const snap = simulateFastMove(m);
    const val = -negamaxSearch(depth - 1, -beta, -alpha, opp);
    undoFastMove(m, snap);
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }
  return best;
}

function findBestMoveLocalAI(depth, randomness = 0) {
  const moves = getAllLegalMovesForSide(turn);
  if (moves.length === 0) return null;

  const opp = turn === 'w' ? 'b' : 'w';
  const scored = [];

  for (const m of moves) {
    const snap = simulateFastMove(m);
    let score = -negamaxSearch(depth - 1, -Infinity, Infinity, opp);
    undoFastMove(m, snap);
    if (randomness > 0) score += (Math.random() - 0.5) * randomness;
    scored.push({ move: m, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored[0].move;
}

function makeBotMove() {
  if (!gameActive || isOnlineGame || turn === myColor) return;

  if (selectedBotLevel === 1) {
    const chosen = findBestMoveLocalAI(1, 240);
    if (chosen) executeMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC, false);
    return;
  }

  if (selectedBotLevel === 2) {
    const chosen = findBestMoveLocalAI(2, 35);
    if (chosen) executeMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC, false);
    return;
  }

  if (selectedBotLevel === 3) {
    const chosen = findBestMoveLocalAI(3, 10);
    if (chosen) executeMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC, false);
    return;
  }

  if (sfWorker && sfReady) {
    let finished = false;
    const fallbackTimer = setTimeout(() => {
      if (!finished && gameActive && turn !== myColor) {
        finished = true;
        sfPendingCallback = null;
        const backup = findBestMoveLocalAI(3, 0);
        if (backup) executeMove(backup.fromR, backup.fromC, backup.toR, backup.toC, false);
      }
    }, 2200);

    sfPendingCallback = (bestMoveStr) => {
      if (finished || !gameActive || turn === myColor) return;
      finished = true;
      clearTimeout(fallbackTimer);

      if (bestMoveStr && bestMoveStr.length >= 4) {
        const fromC = bestMoveStr.charCodeAt(0) - 97;
        const fromR = 8 - parseInt(bestMoveStr[1], 10);
        const toC = bestMoveStr.charCodeAt(2) - 97;
        const toR = 8 - parseInt(bestMoveStr[3], 10);
        const promo = bestMoveStr[4] ? bestMoveStr[4].toUpperCase() : null;

        const isLegal = getLegalMovesForPiece(fromR, fromC).some(m => m.toR === toR && m.toC === toC);
        if (isLegal) {
          executeMove(fromR, fromC, toR, toC, false, promo);
          return;
        }
      }

      const backup = findBestMoveLocalAI(3, 0);
      if (backup) executeMove(backup.fromR, backup.fromC, backup.toR, backup.toC, false);
    };

    const fen = boardToFEN();
    sfWorker.postMessage(`position fen ${fen}`);
    sfWorker.postMessage('go movetime 650');
  } else {
    const chosen = findBestMoveLocalAI(3, 0);
    if (chosen) executeMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC, false);
  }
}

// ============================================================================
// ٦. یاساکانی شەترەنج، کاتژمێر و دەستپێکردنی یاری
// ============================================================================
function getPremoveHintSquares(r, c) {
  const p = board[r][c];
  if (!p) return [];
  const color = p[0], type = p[1], moves = [];
  const inBounds = (nr, nc) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1, startRow = color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c)) moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c });
    if (r === startRow && inBounds(r + dir * 2, c)) moves.push({ fromR: r, fromC: c, toR: r + dir * 2, toC: c });
    [-1, 1].forEach(dc => { if (inBounds(r + dir, c + dc)) moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c + dc }); });
  } else if (type === 'N') {
    [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => {
      if (inBounds(r + dr, c + dc)) moves.push({ fromR: r, fromC: c, toR: r + dr, toC: c + dc });
    });
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if ((dr !== 0 || dc !== 0) && inBounds(r + dr, c + dc)) moves.push({ fromR: r, fromC: c, toR: r + dr, toC: c + dc });
    }
    const row = color === 'w' ? 7 : 0;
    if (r === row && c === 4) {
      moves.push({ fromR: row, fromC: 4, toR: row, toC: 6 });
      moves.push({ fromR: row, fromC: 4, toR: row, toC: 2 });
    }
  } else {
    const dirs = [];
    if (type === 'R' || type === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
    if (type === 'B' || type === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
    dirs.forEach(([dr, dc]) => {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
        nr += dr; nc += dc;
      }
    });
  }
  return moves;
}

function initBoardArray() {
  board = [
    ['bR','bN','bB','bQ','bK','bB','bN','bR'],
    ['bP','bP','bP','bP','bP','bP','bP','bP'],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    ['wP','wP','wP','wP','wP','wP','wP','wP'],
    ['wR','wN','wB','wQ','wK','wB','wN','wR']
  ];
  turn = 'w'; selectedSq = null; legalMoves = []; lastMove = null; premove = null; animHideKey = null;
  pendingPromotionMove = null;
  castling = { wK: true, wQ: true, bK: true, bQ: true }; epTarget = null; moveList = [];
  const mh = document.getElementById('moveHistoryBox');
  if (mh) mh.innerHTML = '';
  setTimeout(initChessPixi, 40);
}

function getMyChessElo() {
  return Number(localStorage.getItem('yk_chess_elo') || 1200);
}

function calculateAndSaveElo(gameKey, oppElo, score) {
  const oldElo = getMyChessElo();
  const expected = 1 / (1 + Math.pow(10, ((oppElo || 1200) - oldElo) / 400));
  const delta = Math.round(32 * (score - expected));
  const newElo = Math.max(100, oldElo + delta);
  localStorage.setItem('yk_chess_elo', String(newElo));
  if (window.YariOnline && YariOnline.submitScore) {
    YariOnline.submitScore(gameKey, newElo);
  }
  return { oldElo, newElo, delta };
}

function updateSelfPlayerUI() {
  const me = window.YariOnline ? YariOnline.getPlayer() : {
    name: localStorage.getItem('yk_player_name') || 'تۆ',
    avatar: localStorage.getItem('yk_player_avatar') || ''
  };
  const nameEl = document.getElementById('selfName');
  const avatarEl = document.getElementById('selfAvatar');
  const colorEl = document.getElementById('selfColorLabel');

  if (nameEl) nameEl.textContent = me.name || 'تۆ';
  if (avatarEl && me.avatar) {
    avatarEl.innerHTML = `<img src="${escapeHtml(me.avatar)}" class="w-full h-full object-cover" alt="">`;
  }
  if (colorEl) {
    colorEl.textContent = myColor === 'w' ? '(سپی ♔)' : '(ڕەش ♚)';
  }
}

function startOnlineGameSession(roomCode, color, opp) {
  document.getElementById('chessSetupPanel').classList.add('hidden');
  document.getElementById('activeGameArea').classList.remove('hidden');

  isOnlineGame = true;
  myColor = color;
  opponentInfo = {
    id: opp.uid || null,
    name: opp.name || 'یاریزان',
    elo: opp.elo || 1200,
    avatar: opp.avatar || 'images.png/controller.png'
  };

  whiteTime = selectedBaseTime;
  blackTime = selectedBaseTime;
  gameActive = true;

  updateSelfPlayerUI();
  document.getElementById('oppName').textContent = opponentInfo.name;
  document.getElementById('oppEloBadge').textContent = `(${opponentInfo.elo})`;
  const oppAvatarEl = document.getElementById('oppAvatar');
  if (oppAvatarEl) {
    oppAvatarEl.innerHTML = `<img src="${escapeHtml(opponentInfo.avatar)}" class="w-full h-full object-cover" alt="">`;
  }

  document.getElementById('selfClock').textContent = formatClock(myColor === 'w' ? whiteTime : blackTime);
  document.getElementById('oppClock').textContent = formatClock(myColor === 'w' ? blackTime : whiteTime);

  initBoardArray();
  startClock();

  if (roomStateRef && roomStateListener) {
    roomStateRef.off('value', roomStateListener);
  }
  roomStateRef = ykDB.ref(`rooms/chess/${roomCode}/state`);
  roomStateListener = roomStateRef.on('value', snap => {
    const data = snap.val();
    if (!data) return;

    if (data.lastMove && data.lastMove.by !== myColor) {
      const m = data.lastMove;
      if (!lastMove || lastMove.moveNum !== m.moveNum) {
        executeMove(m.fromR, m.fromC, m.toR, m.toC, true, m.promo || null);
      }
    }

    if (data.winner && gameActive) {
      if (data.winner === myColor) {
        endGame(true, 'بەرامبەر خۆی بەدەستەوە دا');
      } else if (data.winner === 'draw') {
        endGame('draw', 'یاری یەکسان بوو');
      }
    }
  });
}

function startBotGame() {
  document.getElementById('chessSetupPanel').classList.add('hidden');
  document.getElementById('activeGameArea').classList.remove('hidden');

  isOnlineGame = false;
  activeStakePot = 0;
  myColor = 'w';
  opponentInfo = { id: null, name: selectedBotName, elo: selectedBotElo, avatar: '' };
  whiteTime = selectedBaseTime;
  blackTime = selectedBaseTime;
  gameActive = true;

  updateSelfPlayerUI();
  document.getElementById('oppName').textContent = selectedBotName;
  document.getElementById('oppAvatar').textContent = selectedBotIcon;
  document.getElementById('oppEloBadge').textContent = `(${selectedBotElo})`;
  document.getElementById('selfClock').textContent = formatClock(whiteTime);
  document.getElementById('oppClock').textContent = formatClock(blackTime);

  initBoardArray();
  startClock();
}

function executeMove(fromR, fromC, toR, toC, isRemote = false, promoType = null) {
  if (!gameActive) return;
  const piece = board[fromR][fromC];
  if (!piece) return;
  const targetPiece = board[toR][toC];
  let isCapture = !!targetPiece;

  if (piece[1] === 'P' && epTarget && toR === epTarget.r && toC === epTarget.c) {
    board[fromR][toC] = null;
    isCapture = true;
  }

  if (piece[1] === 'P' && Math.abs(toR - fromR) === 2) {
    epTarget = { r: (fromR + toR) / 2, c: fromC };
  } else {
    epTarget = null;
  }

  if (piece[1] === 'K' && Math.abs(toC - fromC) === 2) {
    if (toC === 6) { board[fromR][5] = board[fromR][7]; board[fromR][7] = null; }
    if (toC === 2) { board[fromR][3] = board[fromR][0]; board[fromR][0] = null; }
  }

  if (piece === 'wK') { castling.wK = false; castling.wQ = false; }
  if (piece === 'bK') { castling.bK = false; castling.bQ = false; }
  if (fromR === 7 && fromC === 0) castling.wQ = false;
  if (fromR === 7 && fromC === 7) castling.wK = false;
  if (fromR === 0 && fromC === 0) castling.bQ = false;
  if (fromR === 0 && fromC === 7) castling.bK = false;

  let finalPiece = piece;
  if (piece === 'wP' && toR === 0) finalPiece = 'w' + (promoType || 'Q');
  if (piece === 'bP' && toR === 7) finalPiece = 'b' + (promoType || 'Q');

  board[toR][toC] = finalPiece;
  board[fromR][fromC] = null;

  if (!isRemote && turn === 'w') whiteTime += selectedIncrement;
  if (!isRemote && turn === 'b') blackTime += selectedIncrement;

  moveList.push({ fromR, fromC, toR, toC, piece: finalPiece });
  const files = ['a','b','c','d','e','f','g','h'];
  const notation = `${piece[1] === 'P' ? '' : piece[1]}${isCapture ? 'x' : ''}${files[toC]}${8 - toR}`;
  const histBox = document.getElementById('moveHistoryBox');
  if (histBox) {
    histBox.innerHTML += `<span class="inline-block bg-white/10 px-2 py-0.5 rounded-md ml-1.5 text-slate-100 font-bold">${moveList.length}. ${notation}</span>`;
    histBox.scrollLeft = histBox.scrollWidth;
  }

  const currentMoveNum = moveList.length;
  lastMove = { fromR, fromC, toR, toC, moveNum: currentMoveNum };
  selectedSq = null;
  legalMoves = [];
  clearArrows();

  turn = (turn === 'w') ? 'b' : 'w';
  updateClockVisualActiveState();

  const inCheck = isKingInCheck(turn);
  if (inCheck) playChessSound('check');
  else if (isCapture) playChessSound('capture');
  else playChessSound('move');

  animateSmoothPieceGlide(fromR, fromC, toR, toC, finalPiece);

  if (isOnlineGame && !isRemote && roomStateRef) {
    roomStateRef.child('lastMove').set({ fromR, fromC, toR, toC, by: myColor, moveNum: currentMoveNum, promo: promoType || null });
  }

  let hasAnyLegalMove = false;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c][0] === turn && getLegalMovesForPiece(r, c).length > 0) {
        hasAnyLegalMove = true;
        break;
      }
    }
    if (hasAnyLegalMove) break;
  }

  if (!hasAnyLegalMove) {
    if (inCheck) {
      const playerWon = (turn !== myColor);
      if (isOnlineGame && roomStateRef && playerWon) roomStateRef.child('winner').set(myColor);
      endGame(playerWon, playerWon ? 'کش و مات! تۆ یارییەکەت بردەوە' : 'کش و مات! بەرامبەر یارییەکەی بردەوە');
    } else {
      if (isOnlineGame && roomStateRef) roomStateRef.child('winner').set('draw');
      endGame('draw', 'یارییەکە بە یەکسانی (Stalemate) کۆتایی هات');
    }
    return;
  }

  if (turn === myColor && premove) {
    const pm = premove;
    premove = null;
    if (board[pm.fromR][pm.fromC] && board[pm.fromR][pm.fromC][0] === myColor &&
        getLegalMovesForPiece(pm.fromR, pm.fromC).some(m => m.toR === pm.toR && m.toC === pm.toC)) {
      setTimeout(() => executeMove(pm.fromR, pm.fromC, pm.toR, pm.toC, false), 55);
      return;
    } else {
      syncBoardVisual();
    }
  }

  if (!isOnlineGame && turn !== myColor && gameActive) {
    setTimeout(makeBotMove, 180);
  }
}

function findKing(color) {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (board[r][c] === color + 'K') return { r, c };
  return null;
}

function isSquareAttacked(r, c, byColor) {
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const p = board[i][j];
      if (p && p[0] === byColor && getPseudoMoves(i, j, true).some(m => m.toR === r && m.toC === c)) return true;
    }
  return false;
}

function isKingInCheck(color) {
  const k = findKing(color);
  return k ? isSquareAttacked(k.r, k.c, color === 'w' ? 'b' : 'w') : false;
}

function getPseudoMoves(r, c, attackOnly = false) {
  const p = board[r][c];
  if (!p) return [];
  const color = p[0], type = p[1], moves = [];
  const inBounds = (nr, nc) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1, startRow = color === 'w' ? 6 : 1;
    if (!attackOnly && inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c });
      if (r === startRow && !board[r + dir * 2][c]) moves.push({ fromR: r, fromC: c, toR: r + dir * 2, toC: c });
    }
    [-1, 1].forEach(dc => {
      const nr = r + dir, nc = c + dc;
      if (inBounds(nr, nc)) {
        if (board[nr][nc] && board[nr][nc][0] !== color) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
        else if (!attackOnly && epTarget && epTarget.r === nr && epTarget.c === nc) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
      }
    });
  } else if (type === 'N') {
    [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc][0] !== color)) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
    });
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc][0] !== color)) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
    }
    if (!attackOnly && !isKingInCheck(color)) {
      const opp = color === 'w' ? 'b' : 'w';
      const row = color === 'w' ? 7 : 0;
      if (r === row && c === 4) {
        if (castling[color + 'K'] && board[row][7] === color + 'R' && !board[row][5] && !board[row][6]) {
          if (!isSquareAttacked(row, 5, opp) && !isSquareAttacked(row, 6, opp)) moves.push({ fromR: row, fromC: 4, toR: row, toC: 6 });
        }
        if (castling[color + 'Q'] && board[row][0] === color + 'R' && !board[row][1] && !board[row][2] && !board[row][3]) {
          if (!isSquareAttacked(row, 3, opp) && !isSquareAttacked(row, 2, opp)) moves.push({ fromR: row, fromC: 4, toR: row, toC: 2 });
        }
      }
    }
  } else {
    const dirs = [];
    if (type === 'R' || type === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
    if (type === 'B' || type === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
    dirs.forEach(([dr, dc]) => {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        if (!board[nr][nc]) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
        else { if (board[nr][nc][0] !== color) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc }); break; }
        nr += dr; nc += dc;
      }
    });
  }
  return moves;
}

function getLegalMovesForPiece(r, c) {
  const p = board[r][c];
  if (!p) return [];
  const color = p[0];
  return getPseudoMoves(r, c, false).filter(m => {
    const sf = board[m.fromR][m.fromC], st = board[m.toR][m.toC];
    board[m.toR][m.toC] = sf; board[m.fromR][m.fromC] = null;
    const chk = isKingInCheck(color);
    board[m.fromR][m.fromC] = sf; board[m.toR][m.toC] = st;
    return !chk;
  });
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function updateClockVisualActiveState() {
  const selfClk = document.getElementById('selfClock');
  const oppClk = document.getElementById('oppClock');
  if (!selfClk || !oppClk) return;

  const isMyTurn = (turn === myColor);
  const myTimeVal = myColor === 'w' ? whiteTime : blackTime;
  const oppTimeVal = myColor === 'w' ? blackTime : whiteTime;

  selfClk.className = 'chess-clock' + (isMyTurn ? (myTimeVal <= 20 ? ' low-time' : ' active-clock') : '');
  oppClk.className = 'chess-clock' + (!isMyTurn ? (oppTimeVal <= 20 ? ' low-time' : ' active-clock') : '');
}

function startClock() {
  clearInterval(clockInterval);
  updateClockVisualActiveState();
  clockInterval = setInterval(() => {
    if (!gameActive) return;
    if (turn === 'w') whiteTime--; else blackTime--;
    document.getElementById('selfClock').textContent = formatClock(myColor === 'w' ? whiteTime : blackTime);
    document.getElementById('oppClock').textContent = formatClock(myColor === 'w' ? blackTime : whiteTime);
    updateClockVisualActiveState();
    if (whiteTime <= 0) endGame(myColor === 'b', 'کاتی سپی تەواو بوو!');
    else if (blackTime <= 0) endGame(myColor === 'w', 'کاتی ڕەش تەواو بوو!');
  }, 1000);
}

function resignGame() {
  if (!confirm('دڵنیایت دەتەوێت واز لەم یارییە بهێنیت؟')) return;
  if (isOnlineGame && roomStateRef) {
    roomStateRef.child('winner').set(myColor === 'w' ? 'b' : 'w');
  }
  endGame(false, 'خۆت بەدەستەوە دا');
}

function endGame(result, reason) {
  gameActive = false;
  clearInterval(clockInterval);
  playChessSound('check');
  if (roomStateRef && roomStateListener) {
    roomStateRef.off('value', roomStateListener);
    roomStateListener = null;
  }

  document.getElementById('modalIcon').textContent = result === true ? '🏆' : (result === 'draw' ? '🤝' : '⚔️');
  document.getElementById('modalTitle').textContent = result === true ? 'سەرکەوتن!' : (result === 'draw' ? 'یەکسان بوون!' : 'کۆتایی یاری');
  document.getElementById('modalSubtitle').textContent = reason;

  const prizeBanner = document.getElementById('prizeWonBanner');
  if (result === true && activeStakePot > 0) {
    if (window.YariWallet && typeof YariWallet.addGold === 'function') {
      YariWallet.addGold(activeStakePot);
    }
    prizeBanner.textContent = `🪙 +${activeStakePot.toLocaleString()} گۆڵدی خەڵاتت بردەوە!`;
    prizeBanner.classList.remove('hidden');
  } else if (result === 'draw' && activeStakePot > 0) {
    const refund = Math.floor(activeStakePot / 2);
    if (window.YariWallet && typeof YariWallet.addGold === 'function') {
      YariWallet.addGold(refund);
    }
    prizeBanner.textContent = `🪙 ${refund.toLocaleString()} گۆڵدەکەت گەڕێنرایەوە`;
    prizeBanner.classList.remove('hidden');
  } else {
    prizeBanner.classList.add('hidden');
  }

  if (isOnlineGame) {
    document.getElementById('eloChangeBox').classList.remove('hidden');
    const res = calculateAndSaveElo('chess', opponentInfo.elo, result === true ? 1 : (result === 'draw' ? 0.5 : 0));
    document.getElementById('eloChangeText').textContent = `Elo: ${res.oldElo} ➔ ${res.newElo} (${res.delta >= 0 ? '+' : ''}${res.delta})`;
  } else {
    document.getElementById('eloChangeBox').classList.add('hidden');
  }

  document.getElementById('gameOverModal').classList.add('open');
}

function closeGameOverModal() {
  if (isOnlineGame && window.YariOnline) {
    YariOnline.leaveRoom();
  }
  isOnlineGame = false;
  myColor = 'w';
  document.getElementById('gameOverModal').classList.remove('open');
  document.getElementById('activeGameArea').classList.add('hidden');
  document.getElementById('chessSetupPanel').classList.remove('hidden');
}

window.addEventListener('DOMContentLoaded', () => {
  initStockfishEngine();
  syncBazaarOwnedChessBoards();

  if (window.firebase && firebase.apps && firebase.apps.length) {
    firebase.database().ref('system_config/bazaar_items').on('value', (snap) => {
      const val = snap.val();
      const list = val ? Object.values(val) : [];
      try { localStorage.setItem('yk_bazaar_items_cache', JSON.stringify(list)); } catch (e) {}
      syncBazaarOwnedChessBoards();
    });
  }
});

window.addEventListener('beforeunload', () => {
  cancelPoolStyleMatchmaking();
  if (isOnlineGame && window.YariOnline) {
    YariOnline.leaveRoom();
  }
});