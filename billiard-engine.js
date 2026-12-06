// =============================================================================
// YARI KURDI — ROYAL 8 BALL ENGINE (v2, clean rewrite)
// فیزیای ٢٤٠ هێرتز • یاساکانی 8 Ball • ئۆنڵاین بە یەک بڕیاردەر • چات و دەنگ
// =============================================================================
//
// ڕێکخستنی فایلەکە:
//   ١. ڕێکخستن و داتا        ٥. ڕەوتی نۆرە و یاساکان     ٩. چات و دەنگ
//   ٢. دۆخی یاری             ٦. بۆت (AI)                 ١٠. وێنەکێشان
//   ٣. دەنگ و لەرزین         ٧. ئۆنڵاین                  ١١. کۆنترۆڵەکان
//   ٤. فیزیا                ٨. شریتی سەرەوە (HUD)       ١٢. لۆبی، لووپ و API
//
(function () {
    'use strict';

    // ئەگەر توخمێک لە billiard.html نەبێت، یاری ناوەستێت
    const _missingEls = {};
    function byId(id) {
        return document.getElementById(id) || (_missingEls[id] || (_missingEls[id] = document.createElement('div')));
    }

    // =========================================================================
    // ١. ڕێکخستن و داتا
    // =========================================================================
    const TABLES_15 = [
        { id: 1,  name: '١. دیوەخانی شاهانەی یاری کوردی', currency: 'gold', fee: 1000,     prize: 2000,      img: 'images.png/blue-table.jpg', felt1: '#c81e1e', felt2: '#7f1111', wood: '#3a1408', gold: '#eab308' },
        { id: 2,  name: '٢. کۆشکی هەولێر',                currency: 'gold', fee: 2500,     prize: 5000,      img: 'images.png/blue-table.jpg', felt1: '#15803d', felt2: '#064e3b', wood: '#451a03', gold: '#fbbf24' },
        { id: 3,  name: '٣. مێزی سلێمانی',                currency: 'gold', fee: 5000,     prize: 10000,     img: 'images.png/blue-table.jpg', felt1: '#0f766e', felt2: '#134e4a', wood: '#271206', gold: '#fde047' },
        { id: 4,  name: '٤. دەریای دهۆک',                 currency: 'gold', fee: 15000,    prize: 30000,     img: 'images.png/blue-table.jpg', felt1: '#1d4ed8', felt2: '#1e3a8a', wood: '#1e1b4b', gold: '#38bdf8' },
        { id: 5,  name: '٥. قەڵای کەلار',                 currency: 'gold', fee: 50000,    prize: 100000,    img: 'images.png/blue-table.jpg', felt1: '#b45309', felt2: '#78350f', wood: '#1c1917', gold: '#ffd000' },
        { id: 6,  name: '٦. ئاگری کەرکووک',               currency: 'gold', fee: 150000,   prize: 300000,    img: 'images.png/blue-table.jpg', felt1: '#991b1b', felt2: '#450a0a', wood: '#09090b', gold: '#f59e0b' },
        { id: 7,  name: '٧. زمروودی هەڵەبجە',             currency: 'gold', fee: 400000,   prize: 800000,    img: 'images.png/blue-table.jpg', felt1: '#047857', felt2: '#022c22', wood: '#312e81', gold: '#34d399' },
        { id: 8,  name: '٨. پردی زاخۆ',                   currency: 'gold', fee: 1000000,  prize: 2000000,   img: 'images.png/blue-table.jpg', felt1: '#6d28d9', felt2: '#3b0764', wood: '#2e1065', gold: '#e879f9' },
        { id: 9,  name: '٩. تاڤگەی سۆران',                currency: 'gold', fee: 2500000,  prize: 5000000,   img: 'images.png/blue-table.jpg', felt1: '#0369a1', felt2: '#082f49', wood: '#0f172a', gold: '#7dd3fc' },
        { id: 10, name: '١٠. دەروازەی ڕانیە',             currency: 'gold', fee: 5000000,  prize: 10000000,  img: 'images.png/blue-table.jpg', felt1: '#4338ca', felt2: '#1e1b4b', wood: '#18181b', gold: '#a5b4fc' },
        { id: 11, name: '١١. سوڵتانی ئامەد',              currency: 'gold', fee: 10000000, prize: 20000000,  img: 'images.png/blue-table.jpg', felt1: '#be123c', felt2: '#4c0519', wood: '#1c1917', gold: '#ffd000' },
        { id: 12, name: '١٢. یاقووتی مەهاباد',            currency: 'diamonds', fee: 100,  prize: 200,       img: 'images.png/blue-table.jpg', felt1: '#b91c1c', felt2: '#450a0a', wood: '#09090b', gold: '#ffd000' },
        { id: 13, name: '١٣. ئەفسانەی سنە',               currency: 'diamonds', fee: 500,  prize: 1000,      img: 'images.png/blue-table.jpg', felt1: '#5b21b6', felt2: '#2e1065', wood: '#0f0724', gold: '#38bdf8' },
        { id: 14, name: '١٤. ئیمپراتۆری کرماشان',          currency: 'diamonds', fee: 2000, prize: 4000,      img: 'images.png/blue-table.jpg', felt1: '#0f172a', felt2: '#020617', wood: '#3a1408', gold: '#f59e0b' },
        { id: 15, name: '١٥. تەختی یاری کوردی VIP',       currency: 'diamonds', fee: 10000,prize: 20000,     img: 'images.png/blue-table.jpg', felt1: '#7f1d1d', felt2: '#1e0505', wood: '#000000', gold: '#ffd000' }
    ];

    const CUE_STICKS = [
        // Pack 1: Classic & Pro
        { id: 'bamboo',       name: 'بامبۆ (Bamboo)',              tier: 'classic',   currency: 'gold',     price: 0,       force: 2, aim: 2, spin: 2, pack: 1, row: 0, col: 0, colors: ['#38bdf8','#fde047','#ca8a04','#854d0e'] },
        { id: 'broom',        name: 'گسکی جادوویی (Broom)',        tier: 'classic',   currency: 'gold',     price: 0,       force: 2, aim: 2, spin: 3, pack: 1, row: 0, col: 1, colors: ['#f8fafc','#b45309','#78350f','#451a03'] },
        { id: 'floral',       name: 'چرای زێڕین (Floral)',         tier: 'classic',   currency: 'gold',     price: 1500,    force: 3, aim: 2, spin: 2, pack: 1, row: 0, col: 2, colors: ['#fde047','#dc2626','#f59e0b','#7f1d1d'] },
        { id: 'heart',        name: 'دڵە سوورەکان (Heart)',        tier: 'classic',   currency: 'gold',     price: 2500,    force: 3, aim: 3, spin: 2, pack: 1, row: 0, col: 3, colors: ['#fb7185','#27272a','#f43f5e','#09090b'] },
        { id: 'polar',        name: 'جەمسەری (Polar)',             tier: 'classic',   currency: 'gold',     price: 5000,    force: 4, aim: 3, spin: 3, pack: 1, row: 1, col: 0, colors: ['#38bdf8','#f8fafc','#dc2626','#991b1b'] },
        { id: 'crystal',      name: 'کریستاڵی شین (Crystal)',      tier: 'pro',       currency: 'gold',     price: 15000,   force: 5, aim: 4, spin: 4, pack: 1, row: 1, col: 1, colors: ['#e0f2fe','#38bdf8','#0284c7','#0c4a6e'] },
        { id: 'royal_purp',   name: 'مۆری شاهانە (Royal)',         tier: 'pro',       currency: 'gold',     price: 50000,   force: 6, aim: 5, spin: 5, pack: 1, row: 1, col: 2, colors: ['#fde047','#9333ea','#eab308','#3b0764'] },
        { id: 'obsidian',     name: 'ئۆبسیدیان (Obsidian)',        tier: 'pro',       currency: 'gold',     price: 150000,  force: 7, aim: 6, spin: 6, pack: 1, row: 1, col: 3, colors: ['#f8fafc','#cbd5e1','#334155','#09090b'] },

        // Pack 2: Legendary VIP
        { id: 'lightning',    name: 'بروسکە (Lightning)',          tier: 'legendary', currency: 'diamonds', price: 25,      force: 8, aim: 7, spin: 7, pack: 2, row: 0, col: 0, colors: ['#38bdf8','#0284c7','#e0f2fe','#09090b'] },
        { id: 'samurai',      name: 'شمشێری سامورای (Samurai)',   tier: 'legendary', currency: 'diamonds', price: 40,      force: 8, aim: 8, spin: 7, pack: 2, row: 0, col: 1, colors: ['#f8fafc','#cbd5e1','#eab308','#991b1b'] },
        { id: 'achilles',     name: 'ئەخیلیس (Achilles)',          tier: 'legendary', currency: 'diamonds', price: 60,      force: 8, aim: 7, spin: 8, pack: 2, row: 0, col: 2, colors: ['#fde047','#fef3c7','#d97706','#78350f'] },
        { id: 'water_orb',    name: 'گۆی ئاو (Water Orb)',         tier: 'legendary', currency: 'diamonds', price: 80,      force: 7, aim: 8, spin: 8, pack: 2, row: 0, col: 3, colors: ['#bae6fd','#0ea5e9','#38bdf8','#0369a1'] },
        { id: 'pharaoh',      name: 'فیرعەون (Pharaoh)',           tier: 'legendary', currency: 'diamonds', price: 120,     force: 8, aim: 8, spin: 8, pack: 2, row: 1, col: 0, colors: ['#fde047','#eab308','#1d4ed8','#1e3a8a'] },
        { id: 'viking',       name: 'تەوری ڤایکینگ (Viking)',      tier: 'legendary', currency: 'diamonds', price: 160,     force: 8, aim: 8, spin: 8, pack: 2, row: 1, col: 1, colors: ['#f8fafc','#94a3b8','#e2e8f0','#334155'] },
        { id: 'dragon',       name: 'ئەژدیهای زێڕین (Dragon)',     tier: 'legendary', currency: 'diamonds', price: 250,     force: 8, aim: 8, spin: 8, pack: 2, row: 1, col: 2, colors: ['#fde047','#eab308','#18181b','#09090b'] },
        { id: 'crown',        name: 'تاجی زێڕین (Royal Crown)',    tier: 'legendary', currency: 'diamonds', price: 500,     force: 9, aim: 9, spin: 8, pack: 2, row: 1, col: 3, colors: ['#ffffff','#ffd000','#f59e0b','#b45309'] },

        // Pack 3: Mythical VIP
        { id: 'magma',        name: 'گڕکانی فینیکس (Magma)',       tier: 'legendary', currency: 'diamonds', price: 800,     force: 9, aim: 8, spin: 9, pack: 3, row: 0, col: 0, colors: ['#fde047','#f97316','#dc2626','#450a0a'] },
        { id: 'galaxy',       name: 'گەردوونی ئەڵماس (Galaxy)',    tier: 'legendary', currency: 'diamonds', price: 1000,    force: 8, aim: 9, spin: 9, pack: 3, row: 0, col: 1, colors: ['#e0f2fe','#818cf8','#4f46e5','#1e1b4b'] },
        { id: 'jade_viper',   name: 'ماری زمروود (Jade Viper)',    tier: 'legendary', currency: 'diamonds', price: 1200,    force: 9, aim: 9, spin: 8, pack: 3, row: 0, col: 2, colors: ['#bbf7d0','#22c55e','#eab308','#14532d'] },
        { id: 'clockwork',    name: 'کاتژمێری زێڕین (Clockwork)',  tier: 'legendary', currency: 'diamonds', price: 1500,    force: 9, aim: 9, spin: 9, pack: 3, row: 0, col: 3, colors: ['#fde68a','#d97706','#f59e0b','#78350f'] },
        { id: 'cyber',        name: 'سایبەر پلازما (Cyber)',       tier: 'legendary', currency: 'diamonds', price: 2000,    force: 10, aim: 9, spin: 9, pack: 3, row: 1, col: 0, colors: ['#a855f7','#38bdf8','#1e293b','#09090b'] },
        { id: 'angel',        name: 'باڵی فریشتە (Angel Wings)',   tier: 'legendary', currency: 'diamonds', price: 3000,    force: 9, aim: 10, spin: 9, pack: 3, row: 1, col: 1, colors: ['#ffffff','#f8fafc','#eab308','#cbd5e1'] },
        { id: 'glacial',      name: 'سەهۆڵی یاقووت (Glacial)',     tier: 'legendary', currency: 'diamonds', price: 5000,    force: 10, aim: 9, spin: 10, pack: 3, row: 1, col: 2, colors: ['#e0f2fe','#38bdf8','#0284c7','#1e3a8a'] },
        { id: 'eclipse',      name: 'خۆرگیرانی ڕەش (Eclipse)',     tier: 'legendary', currency: 'diamonds', price: 10000,   force: 10, aim: 10, spin: 10, pack: 3, row: 1, col: 3, colors: ['#f97316','#18181b','#ea580c','#000000'] }
    ];


    const BALL_COLORS = {
        1:  { base: '#eab308', light: '#fef08a', dark: '#854d0e' },
        2:  { base: '#2563eb', light: '#93c5fd', dark: '#1e3a8a' },
        3:  { base: '#dc2626', light: '#fca5a5', dark: '#7f1d1d' },
        4:  { base: '#7c3aed', light: '#c4b5fd', dark: '#4c1d95' },
        5:  { base: '#ea580c', light: '#fdba74', dark: '#7c2d12' },
        6:  { base: '#16a34a', light: '#86efac', dark: '#14532d' },
        7:  { base: '#9f1239', light: '#fda4af', dark: '#4c0519' },
        8:  { base: '#18181b', light: '#71717a', dark: '#000000' },
        9:  { base: '#eab308', light: '#fef08a', dark: '#854d0e' },
        10: { base: '#2563eb', light: '#93c5fd', dark: '#1e3a8a' },
        11: { base: '#dc2626', light: '#fca5a5', dark: '#7f1d1d' },
        12: { base: '#7c3aed', light: '#c4b5fd', dark: '#4c1d95' },
        13: { base: '#ea580c', light: '#fdba74', dark: '#7c2d12' },
        14: { base: '#16a34a', light: '#86efac', dark: '#14532d' },
        15: { base: '#9f1239', light: '#fda4af', dark: '#4c0519' }
    };


    // ---------- ئەندازەی مێز (بەپێی وێنەی blue-table.jpg) ----------
    // وێنەکە ستوونییە و بە ئاسۆیی دەکێشرێت: X = v * TABLE_W ، Y = u * TABLE_H
    const TABLE_W = 680;
    const TABLE_H = 380;
    const TRACK_AREA_W = 46;                       // بۆری تۆپە کەوتووەکان لە لای ڕاست
    const LOGICAL_W = TABLE_W + TRACK_AREA_W;
    const LOGICAL_H = TABLE_H;

    const IMG_NOSE = { left: 76 / 563, right: 502 / 563, top: 62 / 1000, bottom: 937 / 1000 };
    const PLAY_X0 = IMG_NOSE.top * TABLE_W;
    const PLAY_X1 = IMG_NOSE.bottom * TABLE_W;
    const PLAY_Y0 = IMG_NOSE.left * TABLE_H;
    const PLAY_Y1 = IMG_NOSE.right * TABLE_H;
    const PLAY_MID_Y = (PLAY_Y0 + PLAY_Y1) / 2;
    const HEAD_X = PLAY_X0 + (PLAY_X1 - PLAY_X0) * 0.25;   // هێڵی سەرەتا (دانانی تۆپی سپی)
    const APEX_X = PLAY_X0 + (PLAY_X1 - PLAY_X0) * 0.72;   // سەری سێگۆشەی تۆپەکان

    const BALL_R = 9.8;

    function imgPt(u, v) { return { x: v * TABLE_W, y: u * TABLE_H }; }
    // r = قەبارەی کون بۆ وێنەکێشان ، cap = دووری وەرگرتنی تۆپ لە ناوەڕاستی کون
    const POCKETS = [
        { ...imgPt(63.6 / 563, 56.3 / 1000),  r: 18.5, cap: 24.5, side: false },
        { ...imgPt(49.5 / 563, 499.7 / 1000), r: 16.5, cap: 21.5, side: true },
        { ...imgPt(63.5 / 563, 942.9 / 1000), r: 18.5, cap: 24.5, side: false },
        { ...imgPt(509.4 / 563, 57.5 / 1000), r: 18.5, cap: 24.5, side: false },
        { ...imgPt(523.5 / 563, 499.7 / 1000), r: 16.5, cap: 21.5, side: true },
        { ...imgPt(509.5 / 563, 941.8 / 1000), r: 18.5, cap: 24.5, side: false }
    ];

    // لێوارەکان وەک هێڵ؛ دەمی کونەکان کراوەن. jaw = شەویلگەی کون (کەمتر تۆپ دەگەڕێنێتەوە)
    const CORNER_GAP = 29;
    const SIDE_GAP = 19;
    const JAW_LEN = 7;
    const CUSHIONS = (() => {
        const X0 = PLAY_X0, X1 = PLAY_X1, Y0 = PLAY_Y0, Y1 = PLAY_Y1, M = POCKETS[1].x;
        const s = [];
        const rail = (ax, ay, bx, by) => s.push({ ax, ay, bx, by, jaw: false });
        const jaw = (ax, ay, bx, by) => s.push({ ax, ay, bx, by, jaw: true });
        rail(X0, Y0 + CORNER_GAP, X0, Y1 - CORNER_GAP);
        rail(X1, Y0 + CORNER_GAP, X1, Y1 - CORNER_GAP);
        rail(X0 + CORNER_GAP, Y0, M - SIDE_GAP, Y0);
        rail(M + SIDE_GAP, Y0, X1 - CORNER_GAP, Y0);
        rail(X0 + CORNER_GAP, Y1, M - SIDE_GAP, Y1);
        rail(M + SIDE_GAP, Y1, X1 - CORNER_GAP, Y1);
        jaw(X0, Y0 + CORNER_GAP, X0 - JAW_LEN, Y0 + CORNER_GAP - JAW_LEN);
        jaw(X0 + CORNER_GAP, Y0, X0 + CORNER_GAP - JAW_LEN, Y0 - JAW_LEN);
        jaw(X1, Y0 + CORNER_GAP, X1 + JAW_LEN, Y0 + CORNER_GAP - JAW_LEN);
        jaw(X1 - CORNER_GAP, Y0, X1 - CORNER_GAP + JAW_LEN, Y0 - JAW_LEN);
        jaw(X0, Y1 - CORNER_GAP, X0 - JAW_LEN, Y1 - CORNER_GAP + JAW_LEN);
        jaw(X0 + CORNER_GAP, Y1, X0 + CORNER_GAP - JAW_LEN, Y1 + JAW_LEN);
        jaw(X1, Y1 - CORNER_GAP, X1 + JAW_LEN, Y1 - CORNER_GAP + JAW_LEN);
        jaw(X1 - CORNER_GAP, Y1, X1 - CORNER_GAP + JAW_LEN, Y1 + JAW_LEN);
        jaw(M - SIDE_GAP, Y0, M - SIDE_GAP + 3, Y0 - 9);
        jaw(M + SIDE_GAP, Y0, M + SIDE_GAP - 3, Y0 - 9);
        jaw(M - SIDE_GAP, Y1, M - SIDE_GAP + 3, Y1 + 9);
        jaw(M + SIDE_GAP, Y1, M + SIDE_GAP - 3, Y1 + 9);
        return s;
    })();

    // خاڵی ئامانج بۆ هەر کونێک: کونی ناوەڕاست = ناوەڕاستی دەمەکەی (نەک قووڵایی کونەکە)
    POCKETS.forEach(p => {
        p.ax = p.x;
        p.ay = p.side ? (p.y < PLAY_MID_Y ? PLAY_Y0 : PLAY_Y1) : p.y;
    });

    // ---------- فیزیا (یەکەکان: پیکسڵ و چرکە) ----------
    const PHYS_DT = 1 / 240;          // ٢٤٠ هەنگاو لە چرکەیەکدا
    const MAX_SHOT_SPEED = 1450;      // خێرایی تۆپی سپی بە تەواوی هێز
    const ROLL_DECEL = 95;            // بەرگریی خلۆربوونەوە لەسەر قوماش
    const CLOTH_DRAG = 0.10;          // خاوبوونەوە بەپێی خێرایی
    const STOP_SPEED = 5;             // لە خوار ئەمە تۆپ دەوەستێت
    const BALL_E = 0.95;              // لاستیکیی تۆپ بە تۆپ
    const CUSHION_E = 0.85;           // لاستیکیی لێوار
    const JAW_E = 0.55;               // شەویلگەی کون نەرمترە
    const BREAK_BOOST = 1.3;          // لێدانی سەرەتا بەهێزترە

    // ---------- یاساکان ----------
    const TURN_SECONDS = 30;
    const SOLIDS = [1, 2, 3, 4, 5, 6, 7];
    const STRIPES = [9, 10, 11, 12, 13, 14, 15];
    const groupNums = (g) => (g === 'solids' ? SOLIDS : g === 'stripes' ? STRIPES : []);
    const ballGroup = (n) => (n >= 1 && n <= 7 ? 'solids' : n >= 9 && n <= 15 ? 'stripes' : null);

    // =========================================================================
    // ٢. دۆخی یاری
    // =========================================================================
    const canvas = byId('poolCanvas');
    const ctx = canvas.getContext('2d');

    const imageCache = {};
    function getImg(src) {
        if (!src) return null;
        if (!imageCache[src]) {
            const im = new Image();
            im.src = src;
            imageCache[src] = im;
        }
        return imageCache[src];
    }

    const me = {
        uid: localStorage.getItem('yk_player_uid') || 'p_' + Math.floor(100000 + Math.random() * 900000),
        name: localStorage.getItem('yk_player_name') || 'یاریزان',
        avatar: localStorage.getItem('yk_player_avatar') || 'images.png/controller.png',
        level: parseInt(localStorage.getItem('yk_player_level') || '1', 10)
    };
    localStorage.setItem('yk_player_uid', me.uid);

    let selectedTable = TABLES_15[0];
    let selectedCue = CUE_STICKS.find(c => c.id === localStorage.getItem('yk_equipped_cue')) || CUE_STICKS[0];
    let soundOn = true;
    let audioCtx = null;

    // تۆپەکان و جووڵەی بینراو
    let balls = [];
    let tubeBalls = [];
    let particles = [];
    let pocketOrder = [];
    let tableShake = 0;

    // ئامانجگرتن
    let aimAngle = 0;
    let pullPower = 0;
    let spinX = 0;
    let spinY = 0;
    const cueSpin = { follow: 0, side: 0, dirX: 1, dirY: 0 };

    // دۆخی یاری
    // phase: 'idle' | 'aim' | 'strike' | 'roll' | 'wait' (چاوەڕێی ئەنجامی ئۆنڵاین) | 'over'
    let phase = 'idle';
    let gameMode = 'bot';
    let matchActive = false;
    let myPlayerNum = 1;
    let currentTurn = 1;
    let players = { 1: null, 2: null };
    let playerGroups = { 1: null, 2: null };
    let groupsAssigned = false;
    let ballInHand = false;
    let breakShotPending = false;
    let turnId = 0;                   // هەر نۆرەیەک ژمارەیەکی تایبەتی هەیە (ڕێگری لە دوو جار یاریکردن)
    let turnDeadline = 0;
    let lastTickSec = -1;

    // تۆماری لێدانی ئێستا
    let shot = { shooter: 1, firstHit: null, potted: [], scratch: false, wasBreak: false };

    // ئەنیمەیشنەکان
    let cueStrikeAnim = null;
    let botAim = null;
    let oppAimTarget = null;
    let oppPull = 0;
    let draggingCueBall = false;

    // ئۆنڵاین
    let roomRef = null;
    let onlineChildRefs = [];
    let mmTimer = null;
    let lastShotId = 0;
    let pendingSync = null;
    let lastAimSentAt = 0;
    let lastAimSentKey = '';
    function trackRef(r) { onlineChildRefs.push(r); return r; }

    const isMyTurn = () => matchActive && phase === 'aim' && currentTurn === myPlayerNum;
    const otherOf = (p) => (p === 1 ? 2 : 1);
    function getCueBall() { return balls.find(b => b.num === 0); }

    function fmtNum(n) {
        if (window.formatCompactNumber) return window.formatCompactNumber(n);
        n = Number(n) || 0;
        if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
        if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
        return String(n);
    }

    // =========================================================================
    // ٣. دەنگ، لەرزین و تۆز
    // =========================================================================
    const cueSprites = {};

    function processCueCell(img, cue) {
        try {
            const cw = Math.floor(img.naturalWidth / 4);
            const ch = Math.floor(img.naturalHeight / 2);
            if (cw < 20 || ch < 20) return;

            const cellCanvas = document.createElement('canvas');
            cellCanvas.width = cw;
            cellCanvas.height = ch;
            const cctx = cellCanvas.getContext('2d');
            cctx.drawImage(img, cue.col * cw, cue.row * ch, cw, ch, 0, 0, cw, ch);

            const imgData = cctx.getImageData(0, 0, cw, ch);
            const d = imgData.data;
            const total = cw * ch;

            const samples = [
                (5 * cw + 5) * 4,
                (5 * cw + (cw - 6)) * 4,
                ((ch - 6) * cw + 5) * 4,
                ((ch - 6) * cw + (cw - 6)) * 4
            ];
            let bgR = 0, bgG = 0, bgB = 0;
            samples.forEach(p => { bgR += d[p]; bgG += d[p + 1]; bgB += d[p + 2]; });
            bgR /= 4; bgG /= 4; bgB /= 4;

            function isPurpleBg(idx) {
                const p = idx * 4;
                const dist = Math.hypot(d[p] - bgR, d[p + 1] - bgG, d[p + 2] - bgB);
                return dist < 34;
            }

            const visited = new Uint8Array(total);
            const queue = new Int32Array(total);
            let head = 0, tail = 0;

            for (let x = 0; x < cw; x++) {
                const topIdx = x;
                const botIdx = (ch - 1) * cw + x;
                if (!visited[topIdx] && isPurpleBg(topIdx)) { visited[topIdx] = 1; queue[tail++] = topIdx; }
                if (!visited[botIdx] && isPurpleBg(botIdx)) { visited[botIdx] = 1; queue[tail++] = botIdx; }
            }
            for (let y = 0; y < ch; y++) {
                const leftIdx = y * cw;
                const rightIdx = y * cw + (cw - 1);
                if (!visited[leftIdx] && isPurpleBg(leftIdx)) { visited[leftIdx] = 1; queue[tail++] = leftIdx; }
                if (!visited[rightIdx] && isPurpleBg(rightIdx)) { visited[rightIdx] = 1; queue[tail++] = rightIdx; }
            }

            while (head < tail) {
                const cur = queue[head++];
                d[cur * 4 + 3] = 0;
                const cx = cur % cw;
                const cy = (cur - cx) / cw;

                if (cx > 0) { const n = cur - 1; if (!visited[n] && isPurpleBg(n)) { visited[n] = 1; queue[tail++] = n; } }
                if (cx < cw - 1) { const n = cur + 1; if (!visited[n] && isPurpleBg(n)) { visited[n] = 1; queue[tail++] = n; } }
                if (cy > 0) { const n = cur - cw; if (!visited[n] && isPurpleBg(n)) { visited[n] = 1; queue[tail++] = n; } }
                if (cy < ch - 1) { const n = cur + cw; if (!visited[n] && isPurpleBg(n)) { visited[n] = 1; queue[tail++] = n; } }
            }

            for (let y = 1; y < ch - 1; y++) {
                for (let x = 1; x < cw - 1; x++) {
                    const idx = y * cw + x;
                    if (visited[idx]) continue;
                    if (visited[idx - 1] || visited[idx + 1] || visited[idx - cw] || visited[idx + cw]) {
                        const p = idx * 4;
                        const dist = Math.hypot(d[p] - bgR, d[p + 1] - bgG, d[p + 2] - bgB);
                        if (dist < 52) d[p + 3] = Math.round(((dist - 34) / 18) * 255);
                    }
                }
            }

            cctx.putImageData(imgData, 0, 0);

            let sumX = 0, sumY = 0, count = 0;
            for (let y = 0; y < ch; y++) {
                for (let x = 0; x < cw; x++) {
                    if (d[(y * cw + x) * 4 + 3] > 140) { sumX += x; sumY += y; count++; }
                }
            }

            let theta = -Math.PI / 4;
            let meanX = cw / 2, meanY = ch / 2;
            let uMin = -Math.hypot(cw, ch) * 0.4, uMax = Math.hypot(cw, ch) * 0.4;

            if (count > 30) {
                meanX = sumX / count;
                meanY = sumY / count;
                let cxx = 0, cyy = 0, cxy = 0;
                for (let y = 0; y < ch; y++) {
                    for (let x = 0; x < cw; x++) {
                        if (d[(y * cw + x) * 4 + 3] > 140) {
                            const dx = x - meanX, dy = y - meanY;
                            cxx += dx * dx; cyy += dy * dy; cxy += dx * dy;
                        }
                    }
                }
                let calcTheta = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
                if (Math.cos(calcTheta) - Math.sin(calcTheta) < 0) calcTheta += Math.PI;
                if (Math.abs(Math.sin(calcTheta + Math.PI / 4)) < 0.35) theta = calcTheta;

                const cosT = Math.cos(theta), sinT = Math.sin(theta);
                uMin = Infinity; uMax = -Infinity;
                for (let y = 0; y < ch; y++) {
                    for (let x = 0; x < cw; x++) {
                        if (d[(y * cw + x) * 4 + 3] > 140) {
                            const u = (x - meanX) * cosT + (y - meanY) * sinT;
                            if (u < uMin) uMin = u;
                            if (u > uMax) uMax = u;
                        }
                    }
                }
            }

            const cueLen = Math.max(40, uMax - uMin);
            const targetLen = 375;
            const scale = targetLen / cueLen;

            const tableCanvas = document.createElement('canvas');
            tableCanvas.width = 410;
            tableCanvas.height = 76;
            const tctx = tableCanvas.getContext('2d');
            tctx.imageSmoothingEnabled = true;
            tctx.imageSmoothingQuality = 'high';

            const tipXInCell = meanX + uMax * Math.cos(theta);
            const tipYInCell = meanY + uMax * Math.sin(theta);

            tctx.translate(14, tableCanvas.height / 2);
            tctx.scale(scale, scale * 0.62);
            tctx.rotate(Math.PI - theta);
            tctx.translate(-tipXInCell, -tipYInCell);
            tctx.drawImage(cellCanvas, 0, 0);

            cueSprites[cue.id] = {
                tableCanvas,
                tipX: 14,
                shopDataUrl: cellCanvas.toDataURL('image/png')
            };

        } catch (e) {}
    }

    function loadCuePack(packNum) {
        const candidates = [
            `images.png/cues-pack-${packNum}.png`,
            `images.png/cues-pack${packNum}.png`,
            `images.png/cues-pack-${packNum}.jpeg`,
            `images.png/cues-pack-${packNum}.jpg`
        ];
        let idx = 0;
        const img = new Image();
        img.onload = () => {
            CUE_STICKS.filter(c => c.pack === packNum).forEach(c => processCueCell(img, c));
        };
        img.onerror = () => {
            idx++;
            if (idx < candidates.length) img.src = candidates[idx];
        };
        img.src = candidates[0];
    }

    loadCuePack(1);
    loadCuePack(2);
    loadCuePack(3);


    function triggerHaptic(type, intensity = 1) {
        try {
            const p = Math.min(1, Math.max(0.1, intensity));
            if (navigator.vibrate && !(window.YariSound && !YariSound.vibrateOn())) {
                if (type === 'strike') {
                    const ms = Math.round(16 + p * 38);
                    navigator.vibrate([ms, 18, Math.round(ms * 0.45)]);
                } else if (type === 'collide') {
                    if (p > 0.16) navigator.vibrate(Math.round(5 + p * 16));
                } else if (type === 'pocket') {
                    navigator.vibrate([18, 28, 32]);
                } else if (type === 'tick') {
                    navigator.vibrate(4);
                } else if (type === 'rail') {
                    if (p > 0.22) navigator.vibrate(8);
                }
            }
            if (type === 'strike' && p > 0.35) {
                tableShake = Math.min(4.2, p * 3.6);
            } else if (type === 'collide' && p > 0.55) {
                tableShake = Math.max(tableShake, p * 2.1);
            }
        } catch (e) {}
    }

    function spawnImpactParticles(x, y, color, count = 10, speedMul = 1) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (0.7 + Math.random() * 2.4) * speedMul;
            particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                r: 1.3 + Math.random() * 1.8,
                alpha: 0.9,
                color
            });
        }
    }

    function playSfx(type, intensity = 1) {
        if (!soundOn || (window.YariSound && !YariSound.sfxOn())) return;
        try {
            audioCtx = (window.YariSound && YariSound.ctx()) || audioCtx || new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const now = audioCtx.currentTime;
            const vol = Math.min(1, Math.max(0.05, intensity));

            if (type === 'tick') {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(620 + vol * 400, now);
                osc.frequency.exponentialRampToValueAtTime(180, now + 0.014);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.014);
                osc.connect(gain); gain.connect(audioCtx.destination);
                osc.start(now); osc.stop(now + 0.015);

            } else if (type === 'cue') {
                // دەنگی لێدانی سەری چەرمی دارەکە + لەرینەوەی قووڵ (Haptic Sub-Bass)
                const bufSize = Math.floor(audioCtx.sampleRate * 0.036);
                const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
                const data = buf.getChannelData(0);
                for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.24));
                const noise = audioCtx.createBufferSource();
                noise.buffer = buf;

                const filter = audioCtx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(1480, now);
                filter.Q.setValueAtTime(2.4, now);

                const gain = audioCtx.createGain();
                gain.gain.setValueAtTime(vol * 0.82, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

                noise.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
                noise.start(now);

                const thud = audioCtx.createOscillator();
                const tGain = audioCtx.createGain();
                thud.type = 'sine';
                thud.frequency.setValueAtTime(260, now);
                thud.frequency.exponentialRampToValueAtTime(58, now + 0.055);
                tGain.gain.setValueAtTime(vol * 0.65, now);
                tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
                thud.connect(tGain); tGain.connect(audioCtx.destination);
                thud.start(now); thud.stop(now + 0.06);

            } else if (type === 'hit') {
                // دەنگی ڕاستەقینەی بەیەکدادانی تۆپە عاجییەکان (Phenolic Resin Clack)
                [2420, 3860, 5540].forEach((freq, idx) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now);
                    osc.frequency.exponentialRampToValueAtTime(freq * 0.84, now + 0.034);
                    gain.gain.setValueAtTime((vol * 0.38) / (idx + 1), now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.034);
                    osc.connect(gain); gain.connect(audioCtx.destination);
                    osc.start(now); osc.stop(now + 0.037);
                });

                const bodyOsc = audioCtx.createOscillator();
                const bodyGain = audioCtx.createGain();
                bodyOsc.type = 'triangle';
                bodyOsc.frequency.setValueAtTime(520, now);
                bodyOsc.frequency.exponentialRampToValueAtTime(160, now + 0.025);
                bodyGain.gain.setValueAtTime(vol * 0.35, now);
                bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
                bodyOsc.connect(bodyGain); bodyGain.connect(audioCtx.destination);
                bodyOsc.start(now); bodyOsc.stop(now + 0.028);

            } else if (type === 'rail') {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(140, now);
                osc.frequency.exponentialRampToValueAtTime(50, now + 0.075);
                gain.gain.setValueAtTime(vol * 0.45, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
                osc.connect(gain); gain.connect(audioCtx.destination);
                osc.start(now); osc.stop(now + 0.08);

            } else if (type === 'pocket') {
                [0, 0.075, 0.145].forEach((delay, idx) => {
                    const t = now + delay;
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(225 - idx * 38, t);
                    osc.frequency.exponentialRampToValueAtTime(65, t + 0.095);
                    gain.gain.setValueAtTime(0.48 / (idx + 1), t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
                    osc.connect(gain); gain.connect(audioCtx.destination);
                    osc.start(t); osc.stop(t + 0.1);
                });
            }
        } catch (e) {}
    }


    // =========================================================================
    // ٤. فیزیا
    // =========================================================================
    function makeBall(num, x, y) {
        return {
            num, x, y, vx: 0, vy: 0,
            rollPhase: (num * 0.42) % (Math.PI * 2),
            rollAngle: (num * 1.1) % (Math.PI * 2),
            stripeAngle: (num * 0.65) % (Math.PI * 2),
            hitFlash: 0, pocketed: false, sinking: null
        };
    }

    function rackBalls() {
        balls = [makeBall(0, HEAD_X - 20, PLAY_MID_Y)];
        tubeBalls = [];
        particles = [];
        pocketOrder = [];
        const colDx = BALL_R * Math.sqrt(3) + 0.05;
        const rowDy = BALL_R * 2 + 0.05;
        const order = [1, 2, 9, 10, 8, 3, 4, 14, 7, 11, 12, 6, 15, 13, 5];
        let i = 0;
        for (let col = 0; col < 5; col++) {
            const x = APEX_X + col * colDx;
            const y0 = PLAY_MID_Y - (col * rowDy) / 2;
            for (let row = 0; row <= col; row++) balls.push(makeBall(order[i++], x, y0 + row * rowDy));
        }
    }

    // شوێنێکی بەتاڵ لە نزیک خاڵێک (بۆ دانانەوەی تۆپ)
    function findFreeSpot(x0, y0, ignoreNum = 0, maxX = PLAY_X1 - BALL_R) {
        const free = (x, y) => x > PLAY_X0 + BALL_R && x < maxX && y > PLAY_Y0 + BALL_R && y < PLAY_Y1 - BALL_R
            && !balls.some(o => o.num !== ignoreNum && !o.pocketed && Math.hypot(o.x - x, o.y - y) < BALL_R * 2.1);
        if (free(x0, y0)) return { x: x0, y: y0 };
        for (let r = BALL_R; r < 220; r += BALL_R * 0.8) {
            for (let k = 0; k < 16; k++) {
                const a = (k / 16) * Math.PI * 2;
                const x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r;
                if (free(x, y)) return { x, y };
            }
        }
        return { x: x0, y: y0 };
    }

    function pocketBall(b, p) {
        b.pocketed = true;
        b.sinking = { px: p.x, py: p.y, pr: p.r, startX: b.x, startY: b.y, vx: b.vx / 60 * 0.35, vy: b.vy / 60 * 0.35, t: 0 };
        b.vx = 0;
        b.vy = 0;
        playSfx('pocket', 0.95);
        triggerHaptic('pocket', 1);
        if (b.num === 0) {
            shot.scratch = true;
        } else {
            shot.potted.push(b.num);
            if (!pocketOrder.includes(b.num)) pocketOrder.push(b.num);
            tubeBalls.push({ num: b.num, progress: 0 });
        }
    }

    function collideCushions(b) {
        for (let ci = 0; ci < CUSHIONS.length; ci++) {
            const c = CUSHIONS[ci];
            const ex = c.bx - c.ax, ey = c.by - c.ay;
            const len2 = ex * ex + ey * ey || 1;
            let t = ((b.x - c.ax) * ex + (b.y - c.ay) * ey) / len2;
            t = t < 0 ? 0 : (t > 1 ? 1 : t);
            const qx = c.ax + ex * t, qy = c.ay + ey * t;
            const dx = b.x - qx, dy = b.y - qy;
            const d = Math.hypot(dx, dy);
            if (d <= 0 || d >= BALL_R) continue;
            const nx = dx / d, ny = dy / d;
            b.x = qx + nx * BALL_R;
            b.y = qy + ny * BALL_R;
            const vn = b.vx * nx + b.vy * ny;
            if (vn >= 0) continue;
            const tx = -ny, ty = nx;
            let vt = (b.vx * tx + b.vy * ty) * 0.95;
            if (b.num === 0 && cueSpin.side && !c.jaw) {
                vt += cueSpin.side * Math.abs(vn) * 0.45;
                cueSpin.side *= 0.5;
            }
            const e = c.jaw ? JAW_E : CUSHION_E;
            b.vx = (-vn * e) * nx + vt * tx;
            b.vy = (-vn * e) * ny + vt * ty;
            const k = Math.min(1, Math.abs(vn) / 840);
            if (k > 0.04) { playSfx('rail', k); triggerHaptic('rail', k); }
        }
    }

    function checkPocket(b, dt) {
        // تۆپ تەنها لە دەمی کونەوە دەتوانێت لە هێڵی لێوار تێپەڕێت
        const beyond = Math.max(PLAY_X0 - b.x, b.x - PLAY_X1, PLAY_Y0 - b.y, b.y - PLAY_Y1);
        let p = POCKETS[0], pd = Infinity;
        for (const q of POCKETS) {
            const d = Math.hypot(q.x - b.x, q.y - b.y);
            if (d < pd) { pd = d; p = q; }
        }
        if (pd < p.cap || beyond > BALL_R * 0.35) { pocketBall(b, p); return; }
        // ڕاکێشانی نەرم بەرەو ناو کون کاتێک تۆپ لە دەمی کونەکەدایە
        if (beyond > -BALL_R * 0.2 && pd < p.cap * 1.6) {
            const pull = 1100 * dt;
            b.vx += ((p.x - b.x) / pd) * pull;
            b.vy += ((p.y - b.y) / pd) * pull;
        }
    }

    function collideBalls(dt) {
        const minD = BALL_R * 2;
        for (let i = 0; i < balls.length; i++) {
            const b1 = balls[i];
            if (b1.pocketed) continue;
            for (let j = i + 1; j < balls.length; j++) {
                const b2 = balls[j];
                if (b2.pocketed) continue;
                const dx = b2.x - b1.x, dy = b2.y - b1.y;
                if (dx > minD || dx < -minD || dy > minD || dy < -minD) continue;
                let dist = Math.hypot(dx, dy);
                if (dist <= 0 || dist >= minD) continue;

                // گەڕانەوە بۆ ساتی ڕاستەقینەی بەرکەوتن (بۆ ئەوەی ئاراستەی تۆپەکان ورد بێت)
                let back = 0;
                const rvx = b2.vx - b1.vx, rvy = b2.vy - b1.vy;
                const qa = rvx * rvx + rvy * rvy;
                const qb = dx * rvx + dy * rvy;
                if (qa > 1e-6 && qb < 0) {
                    const disc = qb * qb - qa * (dist * dist - minD * minD);
                    const tHit = (-qb - Math.sqrt(Math.max(0, disc))) / qa;
                    if (tHit < 0 && tHit > -dt * 2) back = tHit;
                }
                if (back) {
                    b1.x += b1.vx * back; b1.y += b1.vy * back;
                    b2.x += b2.vx * back; b2.y += b2.vy * back;
                }
                let ddx = b2.x - b1.x, ddy = b2.y - b1.y;
                dist = Math.hypot(ddx, ddy) || minD;
                const nx = ddx / dist, ny = ddy / dist;
                if (dist < minD) {
                    const ov = (minD - dist) * 0.5;
                    b1.x -= nx * ov; b1.y -= ny * ov;
                    b2.x += nx * ov; b2.y += ny * ov;
                }

                const rel = nx * (b1.vx - b2.vx) + ny * (b1.vy - b2.vy);
                if (rel <= 0) {
                    if (back) { b1.x -= b1.vx * back; b1.y -= b1.vy * back; b2.x -= b2.vx * back; b2.y -= b2.vy * back; }
                    continue;
                }

                const cueB = b1.num === 0 ? b1 : (b2.num === 0 ? b2 : null);
                const firstContact = !!cueB && shot.firstHit === null;
                const cueSpeed = cueB ? Math.hypot(cueB.vx, cueB.vy) : 0;
                if (firstContact) shot.firstHit = b1.num === 0 ? b2.num : b1.num;

                const imp = rel * (1 + BALL_E) / 2;
                b1.vx -= imp * nx; b1.vy -= imp * ny;
                b2.vx += imp * nx; b2.vy += imp * ny;

                // سپینی سەرەوە / خوارەوە لە یەکەم بەرکەوتن
                if (firstContact && cueSpin.follow) {
                    const add = cueSpin.follow * cueSpeed * 0.55;
                    cueB.vx += cueSpin.dirX * add;
                    cueB.vy += cueSpin.dirY * add;
                    cueSpin.follow = 0;
                }

                const k = Math.min(1, rel / 780);
                b1.hitFlash = Math.max(b1.hitFlash, k);
                b2.hitFlash = Math.max(b2.hitFlash, k);
                playSfx('hit', k);
                triggerHaptic('collide', k);
                if (k > 0.35) spawnImpactParticles((b1.x + b2.x) / 2, (b1.y + b2.y) / 2, '#ffffff', Math.round(4 + k * 6), 0.65);

                // بەشی ماوەی ئەم هەنگاوە بە خێرایی نوێ
                if (back) {
                    b1.x -= b1.vx * back; b1.y -= b1.vy * back;
                    b2.x -= b2.vx * back; b2.y -= b2.vy * back;
                }
            }
        }
    }

    // یەک هەنگاوی فیزیا
    function physicsTick(dt) {
        for (const b of balls) {
            if (b.pocketed) continue;
            const sp = Math.hypot(b.vx, b.vy);
            if (sp === 0) continue;

            const mx = b.vx * dt, my = b.vy * dt;
            b.x += mx;
            b.y += my;

            // خولانەوەی بینراوی تۆپ
            const ang = Math.atan2(my, mx);
            b.rollAngle = ang;
            b.rollPhase = (b.rollPhase + (sp * dt / BALL_R) * 1.15) % (Math.PI * 2);
            let diff = ang - b.stripeAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            b.stripeAngle += diff * 0.02;

            // خشانی قوماش
            const ns = sp - (ROLL_DECEL + CLOTH_DRAG * sp) * dt;
            if (ns <= STOP_SPEED * 0.5) { b.vx = 0; b.vy = 0; }
            else { const k = ns / sp; b.vx *= k; b.vy *= k; }

            collideCushions(b);
            checkPocket(b, dt);
        }

        collideBalls(dt);

        let moving = false;
        for (const b of balls) {
            if (b.pocketed) continue;
            if (b.vx * b.vx + b.vy * b.vy < STOP_SPEED * STOP_SPEED) { b.vx = 0; b.vy = 0; }
            else moving = true;
        }
        if (!moving) onShotFinished();
    }

    // =========================================================================
    // ٥. ڕەوتی نۆرە و یاساکان
    // =========================================================================
    let syncSeq = 0;          // ژمارەی زنجیرەیی ئەنجامەکان (ئۆنڵاین)
    let pendingShot = null;   // لێدانی ڕکابەر کە زووتر لە کاتی خۆی گەیشت

    function initMatch(mode, myNum, p1, p2) {
        gameMode = mode;
        myPlayerNum = myNum;
        players = { 1: p1, 2: p2 };
        currentTurn = 1;
        playerGroups = { 1: null, 2: null };
        groupsAssigned = false;
        matchActive = true;
        cueStrikeAnim = null;
        pendingSync = null;
        pendingShot = null;
        syncSeq = 0;
        lastShotId = 0;
        aimAngle = 0;
        rackBalls();
        resetSpin();
        breakShotPending = true;
        ballInHand = true;

        // لای چەپ هەمیشە خۆتی، لای ڕاست ڕکابەر
        const mine = players[myNum], opp = players[otherOf(myNum)];
        byId('p1NameTxt').innerText = mine.name;
        byId('p1AvatarImg').src = mine.avatar || 'images.png/controller.png';
        byId('p2NameTxt').innerText = opp.name;
        byId('p2AvatarImg').src = opp.avatar || 'images.png/Royal-Billiard.png';
        byId('potPrizeTxt').innerText = fmtNum(selectedTable.prize);

        updateVoiceUI();
        beginTurn();
        setTimeout(resizeCanvas, 50);
    }

    // دەستپێکی هەر نۆرەیەک
    function beginTurn() {
        turnId++;
        phase = 'aim';
        turnDeadline = performance.now() + TURN_SECONDS * 1000;
        lastTickSec = -1;
        botAim = null;
        oppAimTarget = null;
        oppPull = 0;
        draggingCueBall = false;
        setPowerVisual(0);
        updateHudSlots();

        if (gameMode === 'bot' && currentTurn === 2) {
            const id = turnId;
            setTimeout(() => { if (id === turnId && phase === 'aim' && matchActive) planBotShot(id); }, 700);
        }
        if (pendingShot && pendingShot.by === currentTurn) {
            const s = pendingShot;
            pendingShot = null;
            setTimeout(() => playRemoteShot(s), 60);
        }
    }

    function cueOfPlayer(p) {
        if (p === myPlayerNum) return selectedCue;
        const id = players[p] && players[p].cue;
        return CUE_STICKS.find(c => c.id === id) || CUE_STICKS[0];
    }

    // دەستپێکی ئەنیمەیشنی دارەکە
    function startStrike(power, broadcast) {
        const cb = getCueBall();
        if (!cb || cb.pocketed || phase !== 'aim') return;
        phase = 'strike';
        botAim = null;
        cueStrikeAnim = {
            startOffset: BALL_R + 6 + power * 68,
            curOffset: BALL_R + 6 + power * 68,
            power, broadcast, progress: 0
        };
    }

    // لێدانی ڕاستەقینە (کاتێک دارەکە دەگاتە تۆپەکە)
    function executeShot(power, broadcast) {
        const cb = getCueBall();
        if (!cb || cb.pocketed) { phase = 'aim'; return; }

        shot = { shooter: currentTurn, firstHit: null, potted: [], scratch: false, wasBreak: breakShotPending };
        const cue = cueOfPlayer(currentTurn);
        let speed = Math.max(60, power * (MAX_SHOT_SPEED + (cue.force || 3) * 40));
        if (shot.wasBreak) speed *= BREAK_BOOST;
        breakShotPending = false;

        cb.vx = Math.cos(aimAngle) * speed;
        cb.vy = Math.sin(aimAngle) * speed;
        cueSpin.follow = -spinY;
        cueSpin.side = spinX;
        cueSpin.dirX = Math.cos(aimAngle);
        cueSpin.dirY = Math.sin(aimAngle);
        cb.hitFlash = 1;

        ballInHand = false;
        phase = 'roll';
        turnDeadline = 0;
        oppAimTarget = null;
        oppPull = 0;

        playSfx('cue', power);
        triggerHaptic('strike', power);
        spawnImpactParticles(cb.x - Math.cos(aimAngle) * BALL_R, cb.y - Math.sin(aimAngle) * BALL_R, '#e0f2fe', Math.round(6 + power * 10), 0.8 + power * 1.2);

        if (broadcast && gameMode === 'online' && roomRef) {
            lastShotId = Date.now() + Math.floor(Math.random() * 1000);
            roomRef.child('lastShot').set({
                id: lastShotId, by: myPlayerNum, angle: aimAngle, power, spinX, spinY,
                cx: cb.x, cy: cb.y
            });
        }
    }

    // کاتێک هەموو تۆپەکان وەستان
    function onShotFinished() {
        // ئۆنڵاین: تەنها ئەو یاریزانەی لێیداوە بڕیار دەدات، ئەوی تر چاوەڕێی ئەنجامەکە دەکات
        if (gameMode === 'online' && shot.shooter !== myPlayerNum) {
            phase = 'wait';
            if (pendingSync) applySync(pendingSync);
            return;
        }
        const out = resolveShot();
        applyOutcome(out);
        if (gameMode === 'online') pushSync(out);
    }

    function ownLeftBefore(grp, potted) {
        // تۆپەکانی کۆمەڵەکەی کە پێش ئەم لێدانە لەسەر مێز بوون
        return groupNums(grp).filter(n => {
            const b = balls.find(x => x.num === n);
            return (b && !b.pocketed) || potted.includes(n);
        }).length;
    }

    function resolveShot() {
        const p = shot.shooter, o = otherOf(p);
        const grp = playerGroups[p];
        let potted = shot.potted.slice();
        const out = { shooter: p, nextTurn: o, ballInHand: false, foul: false, reason: '', keepTurn: false, assigned: null, over: null, respot8: false };
        const foul = (reason) => { out.foul = true; out.reason = reason; };

        // تۆپی ٨ لە لێدانی سەرەتادا دەگەڕێتەوە شوێنی خۆی
        if (shot.wasBreak && potted.includes(8)) {
            out.respot8 = true;
            potted = potted.filter(n => n !== 8);
        }

        // تۆپی ٨ خرایە ناوەوە
        if (potted.includes(8)) {
            const before = grp ? ownLeftBefore(grp, potted) : 7;
            const legal = !!grp && before === 0 && !shot.scratch && shot.firstHit === 8;
            out.over = legal
                ? { winner: p, msg: 'تۆپی ٨ بە یاسایی خرایە ناوەوە 🏆' }
                : { winner: o, msg: shot.scratch
                    ? 'تۆپی ٨ و تۆپی سپی پێکەوە کەوتنە ناوەوە — یارییەکە سووتا'
                    : 'تۆپی ٨ پێش تەواوکردنی تۆپەکانی خۆی خرایە ناوەوە — یارییەکە سووتا' };
            return out;
        }

        // فاوڵەکان
        if (shot.scratch) foul('تۆپی سپی کەوتە ناو کون');
        else if (shot.firstHit === null) foul('تۆپی سپی بەر هیچ تۆپێک نەکەوت');
        else if (groupsAssigned && grp) {
            const before = ownLeftBefore(grp, potted);
            if (before > 0 && ballGroup(shot.firstHit) !== grp) {
                foul(shot.firstHit === 8 ? 'سەرەتا لە تۆپی ٨ درا' : 'سەرەتا لە تۆپی ڕکابەر درا');
            } else if (before === 0 && shot.firstHit !== 8) {
                foul('دەبوو سەرەتا لە تۆپی ٨ بدرێت');
            }
        } else if (shot.firstHit === 8 && !shot.wasBreak) {
            foul('مێز کراوەیە — سەرەتا لە تۆپی ٨ مەدە');
        }

        if (out.foul) {
            out.nextTurn = o;
            out.ballInHand = true;
            return out;
        }

        const objs = potted.filter(n => n !== 0);
        if (!groupsAssigned) {
            if (objs.length && !shot.wasBreak) {
                // یەکەم تۆپ دوای لێدانی سەرەتا کۆمەڵەکان دیاری دەکات
                const g = ballGroup(objs[0]);
                out.assigned = { [p]: g, [o]: g === 'solids' ? 'stripes' : 'solids' };
                out.keepTurn = true;
            } else if (objs.length) {
                out.keepTurn = true;   // لە لێدانی سەرەتادا تۆپ خرایە ناوەوە: بەردەوام بە، مێز کراوە دەمێنێتەوە
            }
        } else {
            out.keepTurn = objs.some(n => ballGroup(n) === grp);
        }
        out.nextTurn = out.keepTurn ? p : o;
        return out;
    }

    function outcomeMessage(out) {
        const mine = out.shooter === myPlayerNum;
        if (out.timeout) {
            return mine ? '⏰ کاتەکەت تەواو بوو — نۆرە چوو بۆ ڕکابەر' : '⏰ کاتی ڕکابەر تەواو بوو — تۆپی سپی بە دەستی تۆیە';
        }
        if (out.foul) {
            return mine ? `⚠️ فاوڵ: ${out.reason}` : `⚠️ ڕکابەر فاوڵی کرد (${out.reason}) — تۆپی سپی بە دەستی تۆیە`;
        }
        let msg;
        if (out.keepTurn) msg = mine ? '🔥 نایابە! دووبارە لێبدە' : '🎯 ڕکابەر تۆپی خستە ناوەوە و بەردەوامە';
        else msg = currentTurn === myPlayerNum ? '🎱 نۆرەی تۆیە' : '⏳ نۆرەی ڕکابەرە...';
        if (out.assigned && playerGroups[myPlayerNum]) {
            msg += playerGroups[myPlayerNum] === 'solids' ? ' • تۆپەکانی تۆ: پڕەکان (١-٧)' : ' • تۆپەکانی تۆ: خەتدارەکان (٩-١٥)';
        }
        return msg;
    }

    function restoreCueBall() {
        const cb = getCueBall();
        if (!cb || !cb.pocketed) return;
        cb.pocketed = false;
        cb.sinking = null;
        cb.vx = 0; cb.vy = 0;
        const s = findFreeSpot(HEAD_X - 20, PLAY_MID_Y, 0);
        cb.x = s.x;
        cb.y = s.y;
    }

    function respotEightBall() {
        const b8 = balls.find(b => b.num === 8);
        if (!b8) return;
        const s = findFreeSpot(APEX_X + 2 * BALL_R * Math.sqrt(3), PLAY_MID_Y, 8);
        Object.assign(b8, { pocketed: false, sinking: null, x: s.x, y: s.y, vx: 0, vy: 0 });
        tubeBalls = tubeBalls.filter(t => t.num !== 8);
        pocketOrder = pocketOrder.filter(n => n !== 8);
    }

    function applyOutcome(out) {
        if (out.respot8) respotEightBall();
        restoreCueBall();
        if (out.over) {
            updateHudSlots();
            finishGame(out.over.winner, out.over.msg);
            return;
        }
        if (out.assigned) {
            playerGroups = { 1: out.assigned[1], 2: out.assigned[2] };
            groupsAssigned = true;
        }
        currentTurn = out.nextTurn;
        ballInHand = !!out.ballInHand;
        breakShotPending = !!out.keepBreak;
        showToast(outcomeMessage(out));
        resetSpin();
        beginTurn();
    }

    // کاتی نۆرە تەواو بوو
    function handleTimeout(takeOver) {
        const timedOut = currentTurn;
        const out = {
            shooter: timedOut, nextTurn: otherOf(timedOut), ballInHand: true,
            foul: true, timeout: true, reason: 'کات تەواو بوو', keepTurn: false, keepBreak: breakShotPending
        };
        if (takeOver && timedOut === myPlayerNum) return;
        applyOutcome(out);
        if (gameMode === 'online') pushSync(out);
    }

    function updateTurnTimer() {
        const elMine = byId('p1AvatarFrame');
        const elOpp = byId('p2AvatarFrame');
        if (!matchActive || phase !== 'aim' || !turnDeadline) {
            elMine.classList.remove('timer-on', 'urgent');
            elOpp.classList.remove('timer-on', 'urgent');
            return;
        }
        const now = performance.now();
        const left = Math.max(0, turnDeadline - now) / (TURN_SECONDS * 1000);
        const mine = currentTurn === myPlayerNum;
        const el = mine ? elMine : elOpp;
        (mine ? elOpp : elMine).classList.remove('timer-on', 'urgent');
        el.classList.add('timer-on');
        el.classList.toggle('urgent', left < 0.3);
        el.style.setProperty('--turn', left.toFixed(3));

        const sec = Math.ceil((turnDeadline - now) / 1000);
        if (mine && sec <= 5 && sec > 0 && sec !== lastTickSec) {
            lastTickSec = sec;
            playSfx('tick', 0.8);
            triggerHaptic('tick', 0.6);
        }
        if (now > turnDeadline && !botAim) {
            if (mine) handleTimeout(false);
            else if (gameMode === 'online' && now > turnDeadline + 10000) handleTimeout(true);   // ڕکابەر پچڕاوە
        }
    }

    function finishGame(winner, msg) {
        if (!matchActive) return;
        matchActive = false;
        phase = 'over';
        turnDeadline = 0;
        botAim = null;
        cueStrikeAnim = null;
        teardownVoice();
        const won = winner === myPlayerNum;
        if (won) rewardWinner();
        recordStats(won);
        updateHudSlots();

        byId('resEmojiTxt').innerText = won ? '🏆' : '💔';
        byId('resTitleTxt').innerText = won ? 'پیرۆزە بردتەوە!' : 'ئەمجارە دۆڕایت!';
        const unit = selectedTable.currency === 'diamonds' ? 'ئەڵماس 💎' : 'گۆڵد 🪙';
        byId('resDescTxt').innerText = won
            ? `${msg}\nخەڵاتی ${fmtNum(selectedTable.prize)} ${unit} خرایە سەر جزدانەکەت!`
            : `${msg}\nجارێکی تر هەوڵ بدەرەوە!`;
        byId('resultModal').classList.add('open');
    }

    // =========================================================================
    // ٦. بۆت (AI)
    // =========================================================================
    function isPathClear(ax, ay, bx, by, ignore) {
        const ex = bx - ax, ey = by - ay;
        const len2 = ex * ex + ey * ey || 1;
        for (const o of balls) {
            if (o.pocketed || ignore.includes(o.num)) continue;
            const t = ((o.x - ax) * ex + (o.y - ay) * ey) / len2;
            if (t <= 0 || t >= 1) continue;
            if (Math.hypot(o.x - (ax + ex * t), o.y - (ay + ey * t)) < BALL_R * 2.05) return false;
        }
        return true;
    }

    function botTargets() {
        const grp = playerGroups[2];
        const onTable = balls.filter(b => !b.pocketed && b.num !== 0);
        if (groupsAssigned && grp) {
            const own = onTable.filter(b => ballGroup(b.num) === grp);
            return own.length ? own : onTable.filter(b => b.num === 8);
        }
        return onTable.filter(b => b.num !== 8);
    }

    function planBotShot(id) {
        const cb = getCueBall();
        if (!cb) return;
        let ang, power;

        if (breakShotPending) {
            // لێدانی سەرەتا: تۆپی سپی لە پشت هێڵ، لێدانی بەهێز بە سەری سێگۆشەکە
            const s = findFreeSpot(HEAD_X - 25, PLAY_MID_Y + (Math.random() - 0.5) * 50, 0, HEAD_X - BALL_R);
            cb.x = s.x; cb.y = s.y;
            const apex = balls.find(b => b.num === 1) || { x: APEX_X, y: PLAY_MID_Y };
            ang = Math.atan2(apex.y - cb.y, apex.x - cb.x) + (Math.random() - 0.5) * 0.01;
            power = 0.95 + Math.random() * 0.05;
        } else {
            const targets = botTargets();
            if (!targets.length) return;

            // تۆپ لە دەست: تۆپی سپی لە پشت ئاسانترین تۆپ دادەنێت
            if (ballInHand) {
                let place = null;
                targets.forEach(tb => POCKETS.forEach(p => {
                    const d = Math.hypot(p.ax - tb.x, p.ay - tb.y) || 1;
                    const ux = (p.ax - tb.x) / d, uy = (p.ay - tb.y) / d;
                    const px = tb.x - ux * (BALL_R * 2 + 55), py = tb.y - uy * (BALL_R * 2 + 55);
                    if (px < PLAY_X0 + BALL_R + 2 || px > PLAY_X1 - BALL_R - 2 || py < PLAY_Y0 + BALL_R + 2 || py > PLAY_Y1 - BALL_R - 2) return;
                    if (balls.some(o => !o.pocketed && o.num !== 0 && Math.hypot(o.x - px, o.y - py) < BALL_R * 2.2)) return;
                    if (!isPathClear(tb.x, tb.y, p.ax, p.ay, [0, tb.num]) || !isPathClear(px, py, tb.x, tb.y, [0, tb.num])) return;
                    if (!place || d < place.d) place = { d, x: px, y: py };
                }));
                if (place) { cb.x = place.x; cb.y = place.y; }
            }

            let best = null;
            targets.forEach(tb => POCKETS.forEach(p => {
                const dP = Math.hypot(p.ax - tb.x, p.ay - tb.y) || 1;
                const ux = (p.ax - tb.x) / dP, uy = (p.ay - tb.y) / dP;
                const gx = tb.x - ux * BALL_R * 2, gy = tb.y - uy * BALL_R * 2;     // خاڵی لێدان (Ghost Ball)
                const dC = Math.hypot(gx - cb.x, gy - cb.y) || 1;
                const align = ((gx - cb.x) / dC) * ux + ((gy - cb.y) / dC) * uy;
                if (align < 0.2) return;
                let val = align * 120 - dP * 0.09 - dC * 0.05 + (p.side ? -12 * (1 - Math.abs(ux)) : 0);
                if (!isPathClear(cb.x, cb.y, gx, gy, [0, tb.num])) val -= 160;
                if (!isPathClear(tb.x, tb.y, p.ax, p.ay, [0, tb.num])) val -= 120;
                if (!best || val > best.val) {
                    best = { val, align, dist: dC + dP, ang: Math.atan2(gy - cb.y, gx - cb.x), power: Math.max(0.3, Math.min(0.92, 0.26 + (dC + dP) / 1000 + (1 - align) * 0.3)) };
                }
            }));
            if (!best) {
                const tb = targets.slice().sort((a, b) => Math.hypot(a.x - cb.x, a.y - cb.y) - Math.hypot(b.x - cb.x, b.y - cb.y))[0];
                best = { ang: Math.atan2(tb.y - cb.y, tb.x - cb.x), power: 0.5 };
            }
            // هەڵەی مرۆڤانە: بۆت هەمیشە ناتوانێت بیخاتە ناوەوە (لێدانی دوور و گۆشەی تیژ قورسترن)
            const difficulty = 0.6 + (best.align !== undefined ? (1 - best.align) * 1.2 : 0.5) + Math.min(1, (best.dist || 200) / 500);
            ang = best.ang + (Math.random() - 0.5) * 0.03 * difficulty;
            power = best.power;
        }

        // بۆت بە بینراوی دارەکە دەسووڕێنێت، ڕایدەکێشێت و پاشان لێدەدات
        spinX = 0; spinY = 0;
        let diff = ang - aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        botAim = { id, from: aimAngle, to: ang, diff, power, t0: performance.now(), dur: 1000 + Math.abs(diff) * 320 };
    }

    function stepBotAim() {
        if (!botAim) return;
        if (botAim.id !== turnId || phase !== 'aim') { botAim = null; oppPull = 0; return; }
        const t = (performance.now() - botAim.t0) / botAim.dur;
        if (t < 1) {
            const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            aimAngle = botAim.from + botAim.diff * e;
            oppPull = 0;
        } else if (t < 1.9) {
            aimAngle = botAim.to;
            oppPull = botAim.power * Math.min(1, (t - 1) / 0.7);
        } else {
            const pw = botAim.power;
            botAim = null;
            oppPull = 0;
            startStrike(pw, false);
        }
    }

    // =========================================================================
    // ٧. ئۆنڵاین (Firebase)
    // =========================================================================
    function playerData() {
        return { uid: me.uid, name: me.name, avatar: me.avatar, level: me.level, cue: selectedCue.id };
    }

    function cleanupOnline() {
        if (mmTimer) { clearTimeout(mmTimer); mmTimer = null; }
        onlineChildRefs.forEach(r => { try { r.off(); } catch (e) {} });
        onlineChildRefs = [];
        teardownVoice();
        if (roomRef) { try { roomRef.off(); } catch (e) {} roomRef = null; }
        pendingSync = null;
        pendingShot = null;
    }

    function startOnlineMatch(privCode = null) {
        if (!window.firebase || !firebase.apps || !firebase.apps.length) {
            startBotMatch();
            return;
        }
        if (!chargeEntryFee()) return;
        cleanupOnline();
        byId('lobbyModal').classList.remove('open');
        byId('resultModal').classList.remove('open');
        byId('matchmakingModal').classList.add('open');
        byId('mmQuickStartBtn').style.display = 'none';
        const db = firebase.database();

        if (privCode) {
            byId('mmTitleTxt').innerText = `ژووری هاوڕێیان (کۆد: ${privCode})`;
            byId('mmSubTxt').innerText = 'هەمان کۆد بدە بە هاوڕێکەت تا بێتە ناو یارییەکە';
            const ref = db.ref(`billiard_live/priv_${selectedTable.id}_${privCode}`);
            ref.once('value', snap => {
                const d = snap.val();
                if (d && d.status === 'waiting' && d.p1 && d.p1.uid !== me.uid) joinOnlineAsP2(ref, d.p1);
                else createOnlineAsP1(ref, true);
            });
            return;
        }

        byId('mmTitleTxt').innerText = `گەڕان لە ${String(selectedTable.name).replace(/^[^\s]+\.\s*/, '')}...`;
        byId('mmSubTxt').innerText = 'بەستنەوە بە یاریزانانی ئۆنڵاین';
        const root = db.ref('billiard_live');
        root.orderByChild('waitKey').equalTo(`t_${selectedTable.id}_wait`).limitToFirst(1).once('value', snap => {
            const val = snap.val();
            if (val) {
                const key = Object.keys(val)[0];
                const rm = val[key];
                if (rm && rm.p1 && rm.p1.uid !== me.uid) { joinOnlineAsP2(root.child(key), rm.p1); return; }
            }
            createOnlineAsP1(root.push(), false);
        });
    }

    function createOnlineAsP1(ref, isPriv) {
        roomRef = ref;
        ref.set({
            status: 'waiting',
            waitKey: isPriv ? 'private' : `t_${selectedTable.id}_wait`,
            p1: playerData(),
            createdAt: Date.now()
        });
        ref.onDisconnect().remove();
        if (!isPriv) {
            mmTimer = setTimeout(() => { byId('mmQuickStartBtn').style.display = 'block'; }, 4000);
        }
        // تەنها گوێ لە "status" دەگرین (نەک هەموو ژوورەکە) تا ئینتەرنێت کەمتر بەکاربێت
        let started = false;
        trackRef(ref.child('status')).on('value', snap => {
            const st = snap.val();
            if (st === null) {
                if (matchActive && gameMode === 'online') finishGame(myPlayerNum, 'ڕکابەرەکەت لە یارییەکە دەرچوو!');
                return;
            }
            if (st !== 'playing' || started) return;
            started = true;
            ref.once('value').then(s => {
                const d = s.val();
                if (!d || !d.p2 || roomRef !== ref) return;
                if (mmTimer) { clearTimeout(mmTimer); mmTimer = null; }
                byId('matchmakingModal').classList.remove('open');
                initMatch('online', 1, d.p1, d.p2);
                showToast('یاری دەستی پێکرد! نۆرەی تۆیە — تۆپی سپی دابنێ و لێبدە');
                bindOnlineEvents(ref);
            });
        });
    }

    function joinOnlineAsP2(ref, p1Data) {
        roomRef = ref;
        const p2Data = playerData();
        ref.update({ status: 'playing', waitKey: 'started', p2: p2Data });
        ref.onDisconnect().remove();
        byId('matchmakingModal').classList.remove('open');
        initMatch('online', 2, p1Data, p2Data);
        showToast(`بەسترایەوە لەگەڵ ${p1Data.name}! چاوەڕێی لێدانی سەرەتا بە`);
        trackRef(ref.child('status')).on('value', snap => {
            if (snap.val() === null && matchActive && gameMode === 'online') finishGame(myPlayerNum, 'ڕکابەرەکەت لە یارییەکە دەرچوو!');
        });
        bindOnlineEvents(ref);
    }

    function bindOnlineEvents(ref) {
        // لێدانی ڕکابەر
        trackRef(ref.child('lastShot')).on('value', snap => {
            const s = snap.val();
            if (!s || !s.id || s.id === lastShotId || s.by === myPlayerNum) return;
            lastShotId = s.id;
            if (phase === 'aim' && currentTurn === s.by) playRemoteShot(s);
            else pendingShot = s;
        });

        // ئەنجامی لێدان (تەنها لە لایەن ئەو یاریزانەی لێیداوە دەنێردرێت)
        trackRef(ref.child('syncState')).on('value', snap => {
            const st = snap.val();
            if (!st || st.by === myPlayerNum || !(st.seq > syncSeq)) return;
            if (phase === 'roll' || phase === 'strike') pendingSync = st;
            else applySync(st);
        });

        // جووڵەی دارەکەی ڕکابەر
        trackRef(ref.child('aim')).on('value', snap => {
            const m = snap.val();
            if (!m || m.by === myPlayerNum || currentTurn === myPlayerNum || phase !== 'aim') return;
            oppAimTarget = m.a;
            oppPull = m.p || 0;
            if (ballInHand && typeof m.x === 'number') {
                const cb = getCueBall();
                if (cb && !cb.pocketed) { cb.x = m.x; cb.y = m.y; }
            }
        });

        // چات
        trackRef(ref.child('chat')).on('child_added', snap => {
            const m = snap.val();
            if (m && m.by !== myPlayerNum && m.text) showSpeechBubble('right', m.text);
        });

        setupVoiceLink(ref);
    }

    function playRemoteShot(s) {
        const cb = getCueBall();
        if (cb && typeof s.cx === 'number') { cb.x = s.cx; cb.y = s.cy; cb.pocketed = false; cb.sinking = null; }
        oppAimTarget = null;
        aimAngle = s.angle;
        spinX = s.spinX || 0;
        spinY = s.spinY || 0;
        startStrike(s.power, false);
    }

    function pushSync(out) {
        if (gameMode !== 'online' || !roomRef) return;
        syncSeq += 1;
        roomRef.child('syncState').set({
            seq: syncSeq,
            by: myPlayerNum,
            balls: balls.map(b => ({ num: b.num, x: +b.x.toFixed(2), y: +b.y.toFixed(2), pocketed: b.pocketed })),
            tube: tubeBalls.map(t => t.num),
            order: pocketOrder,
            groups: { a: playerGroups[1] || '', b: playerGroups[2] || '' },
            assigned: groupsAssigned,
            turn: currentTurn,
            ballInHand,
            breakPending: breakShotPending,
            outcome: {
                shooter: out.shooter, foul: !!out.foul, reason: out.reason || '', keepTurn: !!out.keepTurn,
                assigned: !!out.assigned, timeout: !!out.timeout
            },
            over: out.over || false
        });
    }

    function applySync(st) {
        pendingSync = null;
        syncSeq = st.seq;
        (st.balls || []).forEach(sb => {
            const b = balls.find(x => x.num === sb.num);
            if (!b) return;
            b.x = sb.x; b.y = sb.y; b.vx = 0; b.vy = 0;
            if (!sb.pocketed) b.sinking = null;
            b.pocketed = !!sb.pocketed;
        });
        const nums = st.tube || [];
        tubeBalls = nums.map(n => tubeBalls.find(t => t.num === n) || { num: n, progress: 1 });
        if (Array.isArray(st.order)) pocketOrder = st.order.slice();
        const g = st.groups || {};
        playerGroups = { 1: g.a || null, 2: g.b || null };
        groupsAssigned = !!st.assigned;
        currentTurn = st.turn;
        ballInHand = !!st.ballInHand;
        breakShotPending = !!st.breakPending;
        if (st.over) {
            updateHudSlots();
            finishGame(st.over.winner, st.over.msg);
            return;
        }
        showToast(outcomeMessage(st.outcome || {}));
        resetSpin();
        beginTurn();
    }

    function broadcastAim() {
        if (gameMode !== 'online' || !roomRef || !isMyTurn()) return;
        const now = performance.now();
        if (now - lastAimSentAt < 110) return;
        const cb = getCueBall();
        if (!cb) return;
        const key = aimAngle.toFixed(3) + '|' + pullPower.toFixed(2) + '|' + Math.round(cb.x) + ',' + Math.round(cb.y);
        if (key === lastAimSentKey) return;
        lastAimSentKey = key;
        lastAimSentAt = now;
        roomRef.child('aim').set({ by: myPlayerNum, a: +aimAngle.toFixed(4), p: +pullPower.toFixed(2), x: +cb.x.toFixed(1), y: +cb.y.toFixed(1) });
    }

    function stepOpponentAim() {
        if (oppAimTarget === null || currentTurn === myPlayerNum || phase !== 'aim') return;
        let d = oppAimTarget - aimAngle;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        aimAngle += d * 0.35;
    }

    function fallbackToRival() {
        if (roomRef) { try { roomRef.remove(); } catch (e) {} }
        cleanupOnline();
        byId('matchmakingModal').classList.remove('open');
        const names = ['شێرکۆ', 'کاروان', 'دیار', 'ئارام', 'سۆران'];
        const rName = names[Math.floor(Math.random() * names.length)];
        initMatch('bot', 1, playerData(), { name: rName, avatar: 'images.png/controller.png', level: 88, cue: 'polar' });
        showToast(`بەسترایەوە لەگەڵ ${rName}! نۆرەی تۆیە`);
    }

    function cancelMatchmaking() {
        if (roomRef) { try { roomRef.remove(); } catch (e) {} }
        cleanupOnline();
        if (window.YariWallet) {
            if (selectedTable.currency === 'diamonds') YariWallet.addDiamonds(selectedTable.fee);
            else YariWallet.addGold(selectedTable.fee);
        }
        byId('matchmakingModal').classList.remove('open');
        byId('lobbyModal').classList.add('open');
    }

    function openPrivateRoom() {
        const code = prompt('کۆدێکی ٤ ژمارەیی بنووسە بۆ یاریکردن لەگەڵ هاوڕێکەت:', '8899');
        if (code && code.trim()) startOnlineMatch(code.trim().replace(/[^0-9a-zA-Z]/g, '').slice(0, 8));
    }

    function startBotMatch() {
        if (!chargeEntryFee()) return;
        cleanupOnline();
        byId('lobbyModal').classList.remove('open');
        byId('resultModal').classList.remove('open');
        initMatch('bot', 1, playerData(), { name: 'Leopaul', avatar: 'images.png/Royal-Billiard.png', level: 114, cue: 'crystal' });
        showToast('نۆرەی تۆیە — تۆپی سپی دابنێ و لێدانی سەرەتا بکە');
    }
    // =========================================================================
    // ٨. شریتی سەرەوە (HUD) و ٩. چات و دەنگ
    // =========================================================================
    const CHAT_EMOJIS = ['😂', '😎', '🔥', '👏', '😮', '😡', '🤝', '❤️'];
    const CHAT_PHRASES = [
        'سڵاو 👋', 'بەختێکی باش 🤝', 'لێدانێکی نایاب بوو! 🔥', 'دەستخۆش 👏',
        'زۆر نزیک بوو! 😮', 'خێراکە 😅', 'ئاگاداربە نۆرەی منە 😎', 'یارییەکی خۆش بوو 🏆'
    ];
    const BOT_REPLIES = ['هاهاها 😂', 'ئێستا دەبینیت 😎', 'دەستخۆش 👏', 'بەختت باش بوو 😅', 'سوپاس 🤝', '🔥🔥'];
    const RTC_CONFIG = {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun.cloudflare.com:3478' },
            { urls: 'turn:a.relay.metered.ca:80', username: 'e8dd65b92f6dde431467e46c', credential: 'uWdWNmkhvyqTEAcO' },
            { urls: 'turn:a.relay.metered.ca:443?transport=tcp', username: 'e8dd65b92f6dde431467e46c', credential: 'uWdWNmkhvyqTEAcO' }
        ],
        iceCandidatePoolSize: 4
    };


    // ---------- تۆپە خراوەکان لە ژێر ناو ----------
    function miniBallHTML(n) {
        const c = BALL_COLORS[n] || { base: '#eab308', dark: '#854d0e' };
        const stripe = n >= 9;
        return `<span class="mini-ball${stripe ? ' stripe' : ''}" style="--c:${c.base};--d:${c.dark || c.base};"><i>${n}</i></span>`;
    }

    function renderPocketedSlots(elId, group) {
        const box = byId(elId);
        if (!box) return;
        let html = '';
        let count = 0;
        if (group) {
            const nums = group === 'solids' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15];
            const gone = nums.filter(n => { const b = balls.find(x => x.num === n); return !b || b.pocketed; });
            gone.sort((a, b) => {
                const ia = pocketOrder.indexOf(a), ib = pocketOrder.indexOf(b);
                return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
            });
            gone.forEach(n => { html += miniBallHTML(n); count++; });
        }
        for (; count < 7; count++) html += '<span class="slot-empty"></span>';
        box.innerHTML = html;
    }

    // ---------- بڵقی قسە لە ژێر وێنەی یاریزان ----------
    function showSpeechBubble(side, text) {
        const parent = byId(side === 'left' ? 'leftPlayerHud' : 'rightPlayerHud');
        if (!parent || !parent.isConnected) return;
        const old = parent.querySelector('.floating-speech');
        if (old) old.remove();
        const div = document.createElement('div');
        div.className = 'floating-speech';
        div.textContent = String(text).slice(0, 80);
        parent.appendChild(div);
        setTimeout(() => div.classList.add('out'), 3200);
        setTimeout(() => div.remove(), 3600);
        playSfx('hit', 0.15);
    }

    // ---------- چات ----------
    function openChat() {
        const em = byId('chatEmojiRow');
        if (em && !em.childElementCount) {
            em.innerHTML = CHAT_EMOJIS.map(e => `<button type="button" class="chat-emoji">${e}</button>`).join('');
            em.querySelectorAll('button').forEach(b => b.onclick = () => sendChat(b.textContent));
        }
        const qg = byId('chatQuickGrid');
        if (qg && !qg.childElementCount) {
            qg.innerHTML = CHAT_PHRASES.map(p => `<button type="button" class="chat-chip"></button>`).join('');
            qg.querySelectorAll('button').forEach((b, i) => { b.textContent = CHAT_PHRASES[i]; b.onclick = () => sendChat(CHAT_PHRASES[i]); });
        }
        updateVoiceUI();
        byId('chatSheet').classList.add('open');
    }

    function closeChat() { byId('chatSheet').classList.remove('open'); }

    function sendChat(text) {
        const msg = String(text || '').trim().slice(0, 60);
        if (!msg) return;
        closeChat();
        showSpeechBubble('left', msg);
        if (gameMode === 'online' && roomRef) {
            roomRef.child('chat').push({ by: myPlayerNum, text: msg, ts: Date.now() });
        } else if (gameMode === 'bot' && Math.random() < 0.65) {
            setTimeout(() => {
                if (matchActive) showSpeechBubble('right', BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)]);
            }, 1100 + Math.random() * 900);
        }
    }

    function sendChatInput() {
        const inp = byId('chatInput');
        if (!inp) return;
        sendChat(inp.value);
        inp.value = '';
    }

    // ---------- دەنگ (WebRTC بە Firebase) ----------
    const voice = { pc: null, sender: null, micStream: null, micOn: false, muteOpp: false, audioEl: null, rtcRef: null, pendingCands: [], meters: [], raf: 0 };

    function getAudioCtx() {
        if (window.YariSound && YariSound.ctx) return YariSound.ctx();
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        voice._ctx = voice._ctx || new A();
        return voice._ctx;
    }

    function addMeter(stream, avatarId) {
        const ac = getAudioCtx();
        if (!ac || !stream) return;
        try {
            const src = ac.createMediaStreamSource(stream);
            const an = ac.createAnalyser();
            an.fftSize = 512;
            src.connect(an);
            voice.meters = voice.meters.filter(m => m.avatarId !== avatarId);
            voice.meters.push({ an, avatarId, buf: new Uint8Array(an.fftSize), src });
            if (!voice.raf) meterLoop();
        } catch (e) {}
    }

    function meterLoop() {
        voice.raf = requestAnimationFrame(meterLoop);
        for (const m of voice.meters) {
            m.an.getByteTimeDomainData(m.buf);
            let sum = 0;
            for (let i = 0; i < m.buf.length; i++) { const v = (m.buf[i] - 128) / 128; sum += v * v; }
            const rms = Math.sqrt(sum / m.buf.length);
            const el = byId(m.avatarId);
            const active = m.avatarId === 'p1AvatarFrame' ? (voice.micOn && rms > 0.04) : (!voice.muteOpp && rms > 0.03);
            if (el) el.classList.toggle('speaking', active);
        }
    }

    function attachRemoteAudio(stream) {
        if (!voice.audioEl) {
            const a = document.createElement('audio');
            a.autoplay = true;
            a.setAttribute('playsinline', '');
            a.style.display = 'none';
            document.body.appendChild(a);
            voice.audioEl = a;
        }
        voice.audioEl.srcObject = stream;
        voice.audioEl.muted = voice.muteOpp;
        voice.audioEl.play().catch(() => {});
        addMeter(stream, 'p2AvatarFrame');
    }

    // iPhone: دەنگی ڕکابەر تەنها دوای دەستلێدان لێدەدرێت
    ['touchstart', 'pointerdown'].forEach(ev => document.addEventListener(ev, () => {
        if (voice.audioEl && voice.audioEl.paused) voice.audioEl.play().catch(() => {});
    }, { passive: true }));

    function setupVoiceLink(ref) {
        teardownVoice();
        if (!window.RTCPeerConnection || !ref) return;
        const rtcRef = ref.child('rtc');
        voice.rtcRef = rtcRef;
        const myKey = 'p' + myPlayerNum;
        const oppKey = 'p' + (myPlayerNum === 1 ? 2 : 1);
        const pc = new RTCPeerConnection(RTC_CONFIG);
        voice.pc = pc;
        voice.pendingCands = [];

        pc.onicecandidate = (e) => { if (e.candidate) rtcRef.child('cand_' + myKey).push(e.candidate.toJSON()); };
        pc.ontrack = (e) => attachRemoteAudio(e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]));

        const flush = () => {
            voice.pendingCands.splice(0).forEach(c => pc.addIceCandidate(c).catch(() => {}));
        };
        rtcRef.child('cand_' + oppKey).on('child_added', snap => {
            const c = snap.val();
            if (!c || voice.pc !== pc) return;
            if (pc.remoteDescription) pc.addIceCandidate(c).catch(() => {});
            else voice.pendingCands.push(c);
        });

        if (myPlayerNum === 1) {
            const tr = pc.addTransceiver('audio', { direction: 'sendrecv' });
            voice.sender = tr.sender;
            applyMicToSender();
            pc.createOffer()
                .then(o => pc.setLocalDescription(o))
                .then(() => rtcRef.child('offer').set({ type: pc.localDescription.type, sdp: pc.localDescription.sdp }))
                .catch(() => {});
            rtcRef.child('answer').on('value', snap => {
                const a = snap.val();
                if (!a || voice.pc !== pc || pc.currentRemoteDescription) return;
                pc.setRemoteDescription(a).then(flush).catch(() => {});
            });
        } else {
            rtcRef.child('offer').on('value', async snap => {
                const o = snap.val();
                if (!o || voice.pc !== pc || pc.currentRemoteDescription) return;
                try {
                    await pc.setRemoteDescription(o);
                    const tr = pc.getTransceivers()[0];
                    if (tr) { tr.direction = 'sendrecv'; voice.sender = tr.sender; }
                    applyMicToSender();
                    const ans = await pc.createAnswer();
                    await pc.setLocalDescription(ans);
                    await rtcRef.child('answer').set({ type: ans.type, sdp: ans.sdp });
                    flush();
                } catch (e) {}
            });
        }

        trackRef(ref.child('voice/' + oppKey)).on('value', snap => {
            const on = snap.val() === true;
            const el = byId('p2AvatarFrame');
            if (el) el.classList.toggle('mic-on', on);
            if (on && matchActive) showToast('🎤 ڕکابەرەکەت مایکەکەی کردەوە');
        });
    }

    function applyMicToSender() {
        if (!voice.sender) return;
        const track = voice.micOn && voice.micStream ? voice.micStream.getAudioTracks()[0] : null;
        voice.sender.replaceTrack(track).catch(() => {});
    }

    async function toggleMic() {
        if (gameMode !== 'online' || !roomRef) {
            showToast('🎤 دەنگ تەنها لە یاریی ئۆنڵایندا کار دەکات');
            return;
        }
        if (!voice.micOn) {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                showToast('ئەم براوزەرە ڕێگە بە مایک نادات — Safari یان Chrome بەکاربهێنە');
                return;
            }
            try {
                voice.micStream = await navigator.mediaDevices.getUserMedia({
                    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
                });
            } catch (e) {
                showToast('⚠️ ڕێگە بە مایک بدە لە ڕێکخستنی براوزەرەکەت');
                return;
            }
            voice.micOn = true;
            addMeter(voice.micStream, 'p1AvatarFrame');
            showToast('🎤 مایکەکەت کرایەوە — ڕکابەرەکەت گوێی لێتە');
        } else {
            voice.micOn = false;
            if (voice.micStream) voice.micStream.getTracks().forEach(t => t.stop());
            voice.micStream = null;
            voice.meters = voice.meters.filter(m => m.avatarId !== 'p1AvatarFrame');
            byId('p1AvatarFrame').classList.remove('speaking');
            showToast('🔇 مایکەکەت داخرا');
        }
        applyMicToSender();
        if (roomRef) roomRef.child('voice/p' + myPlayerNum).set(voice.micOn);
        updateVoiceUI();
    }

    function toggleOpponentAudio() {
        voice.muteOpp = !voice.muteOpp;
        if (voice.audioEl) voice.audioEl.muted = voice.muteOpp;
        updateVoiceUI();
    }

    function updateVoiceUI() {
        const online = gameMode === 'online';
        const micBtn = byId('micBtn');
        if (micBtn) {
            micBtn.classList.toggle('on', voice.micOn);
            micBtn.classList.toggle('disabled', !online);
            micBtn.innerHTML = `<i class="fa-solid ${voice.micOn ? 'fa-microphone' : 'fa-microphone-slash'}"></i>`;
        }
        const cm = byId('chatMicToggle');
        if (cm) {
            cm.classList.toggle('on', voice.micOn);
            cm.innerHTML = `<i class="fa-solid ${voice.micOn ? 'fa-microphone' : 'fa-microphone-slash'}"></i> ${voice.micOn ? 'مایک کراوەیە' : 'مایک داخراوە'}`;
            cm.disabled = !online;
        }
        const cs = byId('chatSpeakerToggle');
        if (cs) {
            cs.classList.toggle('on', !voice.muteOpp);
            cs.innerHTML = `<i class="fa-solid ${voice.muteOpp ? 'fa-volume-xmark' : 'fa-volume-high'}"></i> دەنگی ڕکابەر`;
            cs.disabled = !online;
        }
        const note = byId('chatVoiceNote');
        if (note) note.style.display = online ? 'none' : 'block';
    }

    function teardownVoice() {
        if (voice.micStream) voice.micStream.getTracks().forEach(t => t.stop());
        if (voice.pc) { try { voice.pc.close(); } catch (e) {} }
        if (voice.rtcRef) { voice.rtcRef.child('offer').off(); voice.rtcRef.child('answer').off(); voice.rtcRef.child('cand_p1').off(); voice.rtcRef.child('cand_p2').off(); }
        if (voice.audioEl) { voice.audioEl.srcObject = null; voice.audioEl.remove(); }
        if (voice.raf) cancelAnimationFrame(voice.raf);
        Object.assign(voice, { pc: null, sender: null, micStream: null, micOn: false, audioEl: null, rtcRef: null, pendingCands: [], meters: [], raf: 0 });
        ['p1AvatarFrame', 'p2AvatarFrame'].forEach(id => { const el = byId(id); el.classList.remove('speaking'); el.classList.remove('mic-on'); });
        updateVoiceUI();
    }


    function updateHudSlots() {
        const myTurn = currentTurn === myPlayerNum;
        byId('p1AvatarFrame').classList.toggle('active', matchActive && myTurn);
        byId('p2AvatarFrame').classList.toggle('active', matchActive && !myTurn);
        renderPocketedSlots('p1BallSlots', playerGroups[myPlayerNum]);
        renderPocketedSlots('p2BallSlots', playerGroups[otherOf(myPlayerNum)]);
    }

    // پەیامی سەر مێز دوای ٢.٨ چرکە ون دەبێت تا مێزەکە دانەپۆشێت
    let toastTimer = null;
    function showToast(msg) {
        const el = byId('gameStatusToast');
        el.innerText = msg;
        el.style.transition = 'opacity 0.3s';
        el.style.opacity = '1';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.style.opacity = '0'; }, 2800);
    }

    // =========================================================================
    // ١٠. وێنەکێشان
    // =========================================================================
    function resizeCanvas() {
        const holder = byId('tableStageHolder');
        const maxW = holder.clientWidth - 4;
        const maxH = holder.clientHeight - 4;
        if (maxW <= 10 || maxH <= 10) return;
        const aspect = LOGICAL_W / LOGICAL_H;
        let cssW = maxW, cssH = cssW / aspect;
        if (cssH > maxH) { cssH = maxH; cssW = cssH * aspect; }
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
        canvas.width = Math.round(LOGICAL_W * dpr);
        canvas.height = Math.round(LOGICAL_H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resizeCanvas);

    // وێنەی مێز یەکجار ئامادە دەکرێت و پاشان تەنها کۆپی دەکرێت (FPS بەرزتر)
    let tableLayer = null;
    let tableLayerKey = '';
    function getTableLayer(img) {
        if (!img || !img.complete || !img.naturalWidth) return null;
        const dpr = canvas.width / LOGICAL_W;
        const key = img.src + '|' + canvas.width + 'x' + canvas.height;
        if (tableLayer && tableLayerKey === key) return tableLayer;
        const off = document.createElement('canvas');
        off.width = Math.max(1, Math.round(TABLE_W * dpr));
        off.height = Math.max(1, Math.round(TABLE_H * dpr));
        const c = off.getContext('2d');
        c.imageSmoothingQuality = 'high';
        c.scale(dpr, dpr);
        if (img.naturalHeight > img.naturalWidth) {
            c.transform(0, TABLE_H / img.naturalWidth, TABLE_W / img.naturalHeight, 0, 0, 0);
            c.drawImage(img, 0, 0);
        } else {
            c.drawImage(img, 0, 0, TABLE_W, TABLE_H);
        }
        tableLayer = off;
        tableLayerKey = key;
        return tableLayer;
    }

    function drawScene() {
        ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.save();
        if (tableShake > 0.05) ctx.translate((Math.random() - 0.5) * tableShake, (Math.random() - 0.5) * tableShake);

        drawRightBallReturnTube();

        const layer = getTableLayer(getImg(selectedTable.img));
        if (layer) {
            ctx.drawImage(layer, 0, 0, TABLE_W, TABLE_H);
        } else {
            ctx.fillStyle = selectedTable.wood;
            ctx.beginPath();
            ctx.roundRect(0, 0, TABLE_W, TABLE_H, 16);
            ctx.fill();
            ctx.fillStyle = '#1d4ed8';
            ctx.fillRect(PLAY_X0, PLAY_Y0, PLAY_X1 - PLAY_X0, PLAY_Y1 - PLAY_Y0);
            for (const p of POCKETS) {
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // هێڵی سەرەتا
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(HEAD_X, PLAY_Y0);
        ctx.lineTo(HEAD_X, PLAY_Y1);
        ctx.stroke();

        // تۆپەکان (ئەوانەی دەکەونە ناو کون بە ئەنیمەیشن)
        for (const b of balls) {
            if (b.sinking) {
                const t = Math.min(1, b.sinking.t);
                const g = t * t;
                const sx = b.sinking.startX + (b.sinking.px - b.sinking.startX) * g;
                const sy = b.sinking.startY + (b.sinking.py - b.sinking.startY) * g;
                const sr = Math.max(1.8, BALL_R * (1 - g * 0.72));
                ctx.save();
                ctx.beginPath();
                ctx.arc(b.sinking.px, b.sinking.py, b.sinking.pr + 2, 0, Math.PI * 2);
                ctx.clip();
                draw3DBall(b.num, sx, sy, sr, b);
                ctx.beginPath();
                ctx.arc(sx, sy, sr + 1, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.95, g * 1.05)})`;
                ctx.fill();
                ctx.restore();
            } else if (!b.pocketed) {
                draw3DBall(b.num, b.x, b.y, BALL_R, b);
            }
        }

        for (const pt of particles) {
            ctx.globalAlpha = Math.max(0, pt.alpha);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        const cb = getCueBall();
        const cueVisible = cb && !cb.pocketed && !cb.sinking;

        // تۆپ لە دەست: ناوچەی دانان + تیشکی نەرم
        if (cueVisible && ballInHand && isMyTurn()) {
            if (breakShotPending) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
                ctx.beginPath();
                ctx.roundRect(PLAY_X0 + 2, PLAY_Y0 + 2, HEAD_X - PLAY_X0 - 2, PLAY_Y1 - PLAY_Y0 - 4, 6);
                ctx.fill();
            }
            const glow = ctx.createRadialGradient(cb.x, cb.y, BALL_R, cb.x, cb.y, BALL_R * 4);
            glow.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
            glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cb.x, cb.y, BALL_R * 4, 0, Math.PI * 2);
            ctx.fill();
        }

        // دار و هێڵی ئامانج (هی خۆت یان هی ڕکابەر)
        if (cueVisible && matchActive && (phase === 'aim' || phase === 'strike') && !draggingCueBall) {
            const opp = currentTurn !== myPlayerNum && phase === 'aim';
            if (opp) { ctx.save(); ctx.globalAlpha = 0.8; }
            drawAimAndCueStick(cb);
            if (opp) ctx.restore();
        }

        ctx.restore();
    }

    function drawAimAndCueStick(cb) {
        const dx = Math.cos(aimAngle), dy = Math.sin(aimAngle);
        const cue = cueOfPlayer(currentTurn);

        // یەکەم شت کە تۆپی سپی پێی دەکەوێت (تۆپ یان لێوار)
        let closest = 1000, hitBall = null, railAxis = null;
        const minX = PLAY_X0 + BALL_R, maxX = PLAY_X1 - BALL_R;
        const minY = PLAY_Y0 + BALL_R, maxY = PLAY_Y1 - BALL_R;
        const tryRail = (d, axis) => { if (d < closest) { closest = d; railAxis = axis; } };
        if (dx > 0.0001) tryRail((maxX - cb.x) / dx, 'x');
        if (dx < -0.0001) tryRail((minX - cb.x) / dx, 'x');
        if (dy > 0.0001) tryRail((maxY - cb.y) / dy, 'y');
        if (dy < -0.0001) tryRail((minY - cb.y) / dy, 'y');
        for (const b of balls) {
            if (b.pocketed || b.num === 0) continue;
            const fx = b.x - cb.x, fy = b.y - cb.y;
            const proj = fx * dx + fy * dy;
            if (proj <= 0) continue;
            const perpSq = fx * fx + fy * fy - proj * proj;
            const rSum = BALL_R * 2;
            if (perpSq < rSum * rSum) {
                const d = proj - Math.sqrt(rSum * rSum - perpSq);
                if (d > 0 && d < closest) { closest = d; hitBall = b; railAxis = null; }
            }
        }
        const ex = cb.x + dx * closest, ey = cb.y + dy * closest;

        // ئایا لێدان لەو تۆپە یاساییە؟
        let illegal = false;
        if (hitBall) {
            const g = playerGroups[currentTurn];
            if (groupsAssigned && g) {
                const rem = balls.filter(b => !b.pocketed && ballGroup(b.num) === g).length;
                illegal = rem > 0 ? ballGroup(hitBall.num) !== g : hitBall.num !== 8;
            } else if (hitBall.num === 8 && !breakShotPending) {
                illegal = true;
            }
        }

        if (!cueStrikeAnim) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(cb.x, cb.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            ctx.strokeStyle = illegal ? '#ef4444' : '#ffffff';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(ex, ey, BALL_R, 0, Math.PI * 2);
            ctx.stroke();
            if (illegal) {
                ctx.beginPath();
                ctx.moveTo(ex - 5, ey - 5); ctx.lineTo(ex + 5, ey + 5);
                ctx.moveTo(ex + 5, ey - 5); ctx.lineTo(ex - 5, ey + 5);
                ctx.stroke();
            }

            if (!hitBall && railAxis) {
                const rx = railAxis === 'x' ? -dx : dx;
                const ry = railAxis === 'y' ? -dy : dy;
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([5, 4]);
                ctx.beginPath();
                ctx.moveTo(ex, ey);
                ctx.lineTo(ex + rx * 70, ey + ry * 70);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            if (hitBall && !illegal) {
                const tl = Math.hypot(hitBall.x - ex, hitBall.y - ey) || 1;
                const nx = (hitBall.x - ex) / tl, ny = (hitBall.y - ey) / tl;
                const aimLen = 42 + (cue.aim || 3) * 13;
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2.1;
                ctx.beginPath();
                ctx.moveTo(hitBall.x, hitBall.y);
                ctx.lineTo(hitBall.x + nx * aimLen, hitBall.y + ny * aimLen);
                ctx.stroke();

                // ئاراستەی تۆپی سپی دوای بەرکەوتن (لەگەڵ سپین)
                const dot = dx * nx + dy * ny;
                let cbx = dx - dot * nx, cby = dy - dot * ny;
                const sp = 0.45 + (cue.spin || 3) * 0.06;
                cbx += (-nx * spinY * sp) + (-ny * spinX * sp * 0.8);
                cby += (-ny * spinY * sp) + (nx * spinX * sp * 0.8);
                const cl = Math.hypot(cbx, cby);
                if (cl > 0.04) {
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                    ctx.lineWidth = 1.7;
                    ctx.setLineDash([4, 3]);
                    ctx.beginPath();
                    ctx.moveTo(ex, ey);
                    ctx.lineTo(ex + (cbx / cl) * aimLen * 0.72, ey + (cby / cl) * aimLen * 0.72);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            }
        }

        // دارەکە
        const pull = currentTurn === myPlayerNum ? pullPower : oppPull;
        const offset = cueStrikeAnim ? cueStrikeAnim.curOffset : BALL_R + 6 + pull * 68;
        ctx.save();
        ctx.translate(cb.x, cb.y);
        ctx.rotate(aimAngle + Math.PI);
        drawCueStick(offset, cue);
        ctx.restore();
    }

    function drawCueStick(offset, cue) {
        const sprite = cueSprites[cue.id];
        if (sprite && sprite.tableCanvas) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
            ctx.shadowBlur = 7;
            ctx.shadowOffsetX = 3;
            ctx.shadowOffsetY = 5;
            ctx.drawImage(sprite.tableCanvas, offset - sprite.tipX, -sprite.tableCanvas.height / 2);
        } else {
            const [cTip, cShaft, cInlay, cButt] = cue.colors || ['#38bdf8', '#fde68a', '#eab308', '#1c1917'];
            ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
            ctx.shadowBlur = 6;
            ctx.shadowOffsetY = 4;

            const grad = ctx.createLinearGradient(offset, -4, offset, 4);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.35, cShaft);
            grad.addColorStop(1, '#111827');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(offset + 6, -2.2);
            ctx.lineTo(offset + 235, -5.6);
            ctx.lineTo(offset + 235, 5.6);
            ctx.lineTo(offset + 6, 2.2);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = cButt;
            ctx.beginPath();
            ctx.moveTo(offset + 125, -3.9);
            ctx.lineTo(offset + 235, -5.6);
            ctx.lineTo(offset + 235, 5.6);
            ctx.lineTo(offset + 125, 3.9);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = cInlay;
            ctx.fillRect(offset + 123, -4.0, 5, 8.0);
            ctx.fillRect(offset + 228, -5.6, 5, 11.2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(offset + 2, -2.2, 4, 4.4);
            ctx.fillStyle = cTip;
            ctx.fillRect(offset, -2.1, 2.5, 4.2);
        }
    }

    function drawRightBallReturnTube() {
        const startX = TABLE_W - 2;
        const tubeX = TABLE_W + 22;
        const topY = 66;
        const botY = TABLE_H - 36;

        ctx.save();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 24;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, topY);
        ctx.lineTo(tubeX, topY);
        ctx.lineTo(tubeX, botY);
        ctx.stroke();

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(startX, topY);
        ctx.lineTo(tubeX, topY);
        ctx.lineTo(tubeX, botY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 2;
        for (let y = topY + 14; y < botY - 8; y += 14) {
            ctx.beginPath();
            ctx.moveTo(tubeX - 8, y);
            ctx.lineTo(tubeX + 8, y);
            ctx.stroke();
        }

        tubeBalls.forEach((tb, idx) => {
            const targetY = botY - 4 - idx * 17;
            if (tb.progress < 1) tb.progress = Math.min(1, tb.progress + 0.055);
            const curY = topY + (targetY - topY) * tb.progress;
            const fakeBall = {
                rollPhase: tb.progress * Math.PI * 6,
                rollAngle: Math.PI / 2,
                stripeAngle: 0
            };
            draw3DBall(tb.num, tubeX, curY, 8.2, fakeBall);
        });
        ctx.restore();
    }

    // وێنەکێشانی ٣ ڕەهەندیی تۆپەکان بە خولانەوەی ڕاستەقینەی ژمارە و هێڵەکانیان (3D Rolling Sphere)
    function draw3DBall(num, x, y, r, ballObj = null) {
        const phase = ballObj ? (ballObj.rollPhase || 0) : 0;
        const rAng = ballObj ? (ballObj.rollAngle || 0) : 0;
        const sAng = ballObj ? (ballObj.stripeAngle || rAng) : 0;
        const cosR = Math.cos(rAng);
        const sinR = Math.sin(rAng);

        // ١. سێبەری نەرمی ژێر تۆپەکە لەسەر قوماشی مێزەکە
        const shGrad = ctx.createRadialGradient(x + 2.2, y + 2.8, r * 0.1, x + 2.2, y + 2.8, r * 1.15);
        shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
        shGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.25)');
        shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.arc(x + 2.2, y + 2.8, r * 1.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.clip();

        if (num === 0) {
            // تۆپی سپی عاجی (3D Ivory Cue Ball)
            const cueGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
            cueGrad.addColorStop(0, '#ffffff');
            cueGrad.addColorStop(0.72, '#f1f5f9');
            cueGrad.addColorStop(1, '#94a3b8');
            ctx.fillStyle = cueGrad;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);

            // خولانەوەی خاڵە سوورەکانی سەر تۆپی سپی لە کاتی ڕۆیشتندا (Pro Measles Cue Ball)
            const spots = [0, Math.PI * 0.66, Math.PI * 1.33];
            spots.forEach((offset, idx) => {
                const p = phase + offset;
                const z = Math.cos(p);
                if (z > 0.05) {
                    const proj = Math.sin(p) * r * 0.68;
                    const sx = x + cosR * proj + (idx === 0 ? spinX * r * 0.35 : 0);
                    const sy = y + sinR * proj + (idx === 0 ? spinY * r * 0.35 : 0);

                    ctx.save();
                    ctx.translate(sx, sy);
                    ctx.rotate(rAng);
                    ctx.scale(Math.max(0.25, z), 1);
                    ctx.fillStyle = '#dc2626';
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            });
        } else {
            const pal = BALL_COLORS[num] || BALL_COLORS[1];
            const isStripe = num >= 9;

            if (isStripe) {
                // بناغەی سپی عاجی بۆ تۆپە نیوەکان (9-15)
                const ivGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
                ivGrad.addColorStop(0, '#ffffff');
                ivGrad.addColorStop(0.75, '#f1f5f9');
                ivGrad.addColorStop(1, '#94a3b8');
                ctx.fillStyle = ivGrad;
                ctx.fillRect(x - r, y - r, r * 2, r * 2);

                // هێڵە ڕەنگاوڕەنگەکەی ناوەڕاست کە لەگەڵ خولانەوەی تۆپەکە دەجوڵێت و دەسوڕێت
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(sAng);
                const bandShift = Math.sin(phase) * r * 0.36;
                const bGrad = ctx.createLinearGradient(0, -r, 0, r);
                bGrad.addColorStop(0, pal.light);
                bGrad.addColorStop(0.5, pal.base);
                bGrad.addColorStop(1, pal.dark);
                ctx.fillStyle = bGrad;
                ctx.beginPath();
                ctx.ellipse(bandShift * 0.45, 0, r * 1.15, r * 0.62, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            } else {
                // تۆپە پڕەکان (1-8) بە قووڵایی ٣ ڕەهەندی
                const bGrad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.08, x, y, r);
                bGrad.addColorStop(0, pal.light);
                bGrad.addColorStop(0.55, pal.base);
                bGrad.addColorStop(1, pal.dark);
                ctx.fillStyle = bGrad;
                ctx.fillRect(x - r, y - r, r * 2, r * 2);
            }

            // بازنەی سپی ژمارەکە کە لە دیوی پێشەوە و پشتەوەی تۆپەکە بە ٣ ڕەهەندی دەخولێتەوە
            [phase, phase + Math.PI].forEach(p => {
                const z = Math.cos(p);
                if (z > 0.08) {
                    const offset = Math.sin(p) * (r * 0.72);
                    const nx = x + cosR * offset;
                    const ny = y + sinR * offset;
                    const foreshorten = Math.max(0.22, z);

                    ctx.save();
                    ctx.translate(nx, ny);
                    ctx.rotate(rAng);
                    ctx.scale(foreshorten, 1);

                    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.rotate(-rAng);
                    ctx.fillStyle = '#09090b';
                    ctx.font = `900 ${Math.round(r * 0.66)}px Vazirmatn, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(String(num), 0, 0.5);
                    ctx.restore();
                }
            });
        }

        // سێبەری قووڵی چواردەوری گۆیەکە (3D Ambient Occlusion)
        const shade = ctx.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.15, x, y, r);
        shade.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
        shade.addColorStop(0.68, 'rgba(0, 0, 0, 0.04)');
        shade.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
        ctx.fillStyle = shade;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);

        // بریقەی سەرەکی گڵۆپی سەر مێزەکە (Glossy Specular Highlight — جێگیرە لە کاتی خولانەوەدا)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
        ctx.beginPath();
        ctx.ellipse(x - r * 0.34, y - r * 0.36, r * 0.27, r * 0.14, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();

        // بریقەی دووەمی ورد
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(x - r * 0.15, y - r * 0.52, r * 0.07, 0, Math.PI * 2);
        ctx.fill();

        // فلاشکردنی کاتی بەیەکدادانی بەهێز
        if (ballObj && ballObj.hitFlash > 0.05) {
            ctx.fillStyle = `rgba(255, 255, 255, ${ballObj.hitFlash * 0.35})`;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }

        ctx.restore();
    }


    // =========================================================================
    // ١١. کۆنترۆڵەکان
    // =========================================================================
    // لە مۆبایلی ستووندا شاشەی یاری ٩٠ پلە دەسووڕێت (مۆبایل بە لار دەگیرێت)
    function isStageRotated() {
        const root = document.querySelector('.pool-stage-root');
        return !!(root && root.classList.contains('in-game')) && window.innerHeight > window.innerWidth;
    }

    function clientToLogical(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const vx = (clientX - rect.left) / rect.width;
        const vy = (clientY - rect.top) / rect.height;
        if (isStageRotated()) return { x: vy * LOGICAL_W, y: (1 - vx) * LOGICAL_H };
        return { x: vx * LOGICAL_W, y: vy * LOGICAL_H };
    }

    // ---------- ئامانجگرتن لەسەر مێز ----------
    // ڕاکێشانی پەنجە دارەکە بە دەوری تۆپی سپیدا دەسووڕێنێت؛ دەستلێدانێکی کورت ئامانج دەباتە سەر ئەو خاڵە/تۆپە
    let aimTouch = null;

    function onPointerDown(e) {
        if (!isMyTurn()) return;
        const pt = e.touches ? e.touches[0] : e;
        const pos = clientToLogical(pt.clientX, pt.clientY);
        const cb = getCueBall();
        if (!cb) return;
        if (ballInHand && Math.hypot(pos.x - cb.x, pos.y - cb.y) < BALL_R * 4) {
            draggingCueBall = true;
            return;
        }
        aimTouch = { sx: pos.x, sy: pos.y, t: performance.now(), moved: false, lastAng: Math.atan2(pos.y - cb.y, pos.x - cb.x) };
    }

    function onPointerMove(e) {
        if (!isMyTurn() || (!draggingCueBall && !aimTouch)) return;
        const pt = e.touches ? e.touches[0] : e;
        const pos = clientToLogical(pt.clientX, pt.clientY);
        const cb = getCueBall();
        if (!cb) return;

        if (draggingCueBall) {
            const maxX = breakShotPending ? HEAD_X - BALL_R : PLAY_X1 - BALL_R - 2;
            const nx = Math.min(maxX, Math.max(PLAY_X0 + BALL_R + 2, pos.x));
            const ny = Math.min(PLAY_Y1 - BALL_R - 2, Math.max(PLAY_Y0 + BALL_R + 2, pos.y));
            if (!balls.some(b => !b.pocketed && b.num !== 0 && Math.hypot(b.x - nx, b.y - ny) < BALL_R * 2.1)) {
                cb.x = nx;
                cb.y = ny;
            }
            return;
        }

        if (Math.hypot(pos.x - aimTouch.sx, pos.y - aimTouch.sy) > 4) aimTouch.moved = true;
        if (Math.hypot(pos.x - cb.x, pos.y - cb.y) < BALL_R * 2.5) return;
        const ang = Math.atan2(pos.y - cb.y, pos.x - cb.x);
        let d = ang - aimTouch.lastAng;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        aimTouch.lastAng = ang;
        aimAngle += d;
    }

    function onPointerUp() {
        if (aimTouch && !aimTouch.moved && performance.now() - aimTouch.t < 320 && isMyTurn()) {
            const cb = getCueBall();
            if (cb) {
                let tx = aimTouch.sx, ty = aimTouch.sy;
                for (const b of balls) {
                    if (b.pocketed || b.num === 0) continue;
                    if (Math.hypot(b.x - tx, b.y - ty) < BALL_R * 1.6) { tx = b.x; ty = b.y; break; }
                }
                if (Math.hypot(tx - cb.x, ty - cb.y) > BALL_R) aimAngle = Math.atan2(ty - cb.y, tx - cb.x);
            }
        }
        aimTouch = null;
        draggingCueBall = false;
    }

    canvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onPointerDown(e); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); onPointerMove(e); }, { passive: false });
    canvas.addEventListener('touchend', onPointerUp);

    // کیبۆرد: تیرەکان بۆ ئامانجی ورد (Shift = زۆر ورد)؛ Enter لە چاتدا دەینێرێت
    window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
            if (e.key === 'Enter' && e.target.id === 'chatInput') sendChatInput();
            return;
        }
        if (!isMyTurn()) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            const step = (e.shiftKey ? 0.05 : 0.4) * Math.PI / 180;
            aimAngle += e.key === 'ArrowLeft' ? -step : step;
            e.preventDefault();
        }
    });

    // ---------- ڕۆڵەری ڕێکخستنی ورد (لای ڕاست) ----------
    (function bindFineRoller() {
        const roller = document.getElementById('fineRoller');
        if (!roller) return;
        const ribs = document.getElementById('fineRollerRibs');
        let last = null, offsetPx = 0;
        const down = (e) => {
            if (!isMyTurn()) return;
            const pt = e.touches ? e.touches[0] : e;
            last = { x: pt.clientX, y: pt.clientY };
            e.preventDefault();
        };
        const move = (e) => {
            if (!last) return;
            const pt = e.touches ? e.touches[0] : e;
            const delta = isStageRotated() ? -(pt.clientX - last.x) : (pt.clientY - last.y);
            last = { x: pt.clientX, y: pt.clientY };
            if (!isMyTurn()) return;
            aimAngle += delta * 0.0011;
            offsetPx += delta;
            if (ribs) ribs.style.backgroundPositionY = offsetPx + 'px';
            if (e.cancelable) e.preventDefault();
        };
        const up = () => { last = null; };
        roller.addEventListener('mousedown', down);
        roller.addEventListener('touchstart', down, { passive: false });
        window.addEventListener('mousemove', move);
        window.addEventListener('touchmove', move, { passive: false });
        window.addEventListener('mouseup', up);
        window.addEventListener('touchend', up);
    })();

    // ---------- شریتی هێز (لای چەپ) ----------
    const pRail = byId('powerSliderRail');
    const pFill = byId('powerSliderFill');
    const pKnob = byId('powerSliderKnob');
    let pullingPower = false;
    let lastPowerNotch = 0;

    function setPowerVisual(ratio) {
        pullPower = Math.min(1, Math.max(0, ratio));
        pFill.style.height = `${pullPower * 100}%`;
        pKnob.style.top = `${4 + pullPower * Math.max(0, pRail.clientHeight - 42)}px`;
        const notch = Math.floor(pullPower * 10);
        if (pullingPower && notch !== lastPowerNotch && notch > 0) {
            lastPowerNotch = notch;
            triggerHaptic('tick', pullPower);
            playSfx('tick', pullPower);
        }
    }

    function updatePowerFromClient(e) {
        if (!isMyTurn()) return;
        const pt = e.touches ? e.touches[0] : e;
        const rect = pRail.getBoundingClientRect();
        const ratio = isStageRotated() ? 1 - (pt.clientX - rect.left) / rect.width : (pt.clientY - rect.top) / rect.height;
        setPowerVisual(ratio);
    }

    function releasePower() {
        if (!pullingPower) return;
        pullingPower = false;
        lastPowerNotch = 0;
        const p = pullPower;
        setPowerVisual(0);
        if (p > 0.06 && isMyTurn()) startStrike(p, true);
    }

    pRail.addEventListener('mousedown', (e) => { if (!isMyTurn()) return; pullingPower = true; updatePowerFromClient(e); });
    window.addEventListener('mousemove', (e) => { if (pullingPower) updatePowerFromClient(e); });
    window.addEventListener('mouseup', releasePower);
    pRail.addEventListener('touchstart', (e) => { e.preventDefault(); if (!isMyTurn()) return; pullingPower = true; updatePowerFromClient(e); }, { passive: false });
    pRail.addEventListener('touchmove', (e) => { e.preventDefault(); if (pullingPower) updatePowerFromClient(e); }, { passive: false });
    pRail.addEventListener('touchend', releasePower);

    // ---------- سپینی تۆپی سپی ----------
    const spinOrb = byId('spinOrbArea');
    let draggingSpin = false;

    function updateSpin(e) {
        const pt = e.touches ? e.touches[0] : e;
        const rect = spinOrb.getBoundingClientRect();
        const vx = (pt.clientX - rect.left) / rect.width - 0.5;
        const vy = (pt.clientY - rect.top) / rect.height - 0.5;
        const rot = isStageRotated();
        const nx = rot ? vy * 2 : vx * 2;
        const ny = rot ? -vx * 2 : vy * 2;
        const d = Math.hypot(nx, ny);
        const clamped = d > 0.78 ? 0.78 / d : 1;

        spinX = nx * clamped;
        spinY = ny * clamped;
        syncSpinVisual();
    }

    function syncSpinVisual() {
        const orbDot = byId('spinOrbDot');
        const hudDot = byId('hudSpinDot');
        if (orbDot) { orbDot.style.left = `${50 + spinX * 42}%`; orbDot.style.top = `${50 + spinY * 42}%`; }
        if (hudDot) { hudDot.style.left = `${50 + spinX * 38}%`; hudDot.style.top = `${50 + spinY * 38}%`; }
    }

    function resetSpin() { spinX = 0; spinY = 0; syncSpinVisual(); }

    spinOrb.addEventListener('mousedown', (e) => { draggingSpin = true; updateSpin(e); });
    window.addEventListener('mousemove', (e) => { if (draggingSpin) updateSpin(e); });
    window.addEventListener('mouseup', () => { draggingSpin = false; });
    spinOrb.addEventListener('touchstart', (e) => { e.preventDefault(); draggingSpin = true; updateSpin(e); }, { passive: false });
    spinOrb.addEventListener('touchmove', (e) => { e.preventDefault(); if (draggingSpin) updateSpin(e); }, { passive: false });
    spinOrb.addEventListener('touchend', () => { draggingSpin = false; });


    function renderLobbyCarousel() {
        const box = byId('tablesCarousel');
        if (!box) return;
        const idx = TABLES_15.findIndex(x => x.id === selectedTable.id);
        const tb = TABLES_15[idx];
        const prev = TABLES_15[idx - 1];
        const next = TABLES_15[idx + 1];
        const icon = tb.currency === 'diamonds' ? '<span class="gem-simple coin-lg"></span>' : '<span class="coin-simple coin-lg"></span>';
        const smallIcon = tb.currency === 'diamonds' ? '<span class="gem-simple"></span>' : '<span class="coin-simple"></span>';
        const cleanName = String(tb.name).replace(/^[^\s]+\.\s*/, '');
        box.innerHTML = `
            <div class="bl-pick">
                <button type="button" class="bl-arrow" ${prev ? `onclick="Billiard8BP.selectTable(${prev.id})"` : 'disabled'} aria-label="مێزی پێشوو">‹</button>
                <div class="bl-card">
                    <img class="bl-thumb" src="${tb.img}" alt="" onerror="this.style.visibility='hidden'">
                    <div class="bl-name">${cleanName}</div>
                    <div class="bl-fee">${icon}<span>${fmtNum(tb.fee)}</span></div>
                    <div class="bl-prize">براوە دەباتەوە: ${smallIcon}<b>${fmtNum(tb.prize)}</b></div>
                    <div class="bl-count">${idx + 1} / ${TABLES_15.length}</div>
                </div>
                <button type="button" class="bl-arrow" ${next ? `onclick="Billiard8BP.selectTable(${next.id})"` : 'disabled'} aria-label="مێزی دواتر">›</button>
            </div>
        `;
    }

    function selectTable(id) {
        const f = TABLES_15.find(t => t.id === id);
        if (f) {
            selectedTable = f;
            getImg(f.img);
            byId('potPrizeTxt').innerText = fmtNum(selectedTable.prize);
            renderLobbyCarousel();
        }
    }

    function chargeEntryFee() {
        if (!window.YariWallet) return true;
        const ok = selectedTable.currency === 'diamonds'
            ? YariWallet.spendDiamonds(selectedTable.fee)
            : YariWallet.spendGold(selectedTable.fee);
        if (!ok) {
            alert(selectedTable.currency === 'diamonds' ? 'ئەڵماسی پێویستت نییە!' : 'گۆڵدی پێویستت نییە!');
            YariWallet.openStore(selectedTable.currency);
            return false;
        }
        return true;
    }

    function rewardWinner() {
        if (!window.YariWallet) return;
        if (selectedTable.currency === 'diamonds') YariWallet.addDiamonds(selectedTable.prize);
        else YariWallet.addGold(selectedTable.prize);
    }

    function recordStats(won) {
        if (!window.firebase || !firebase.apps || !firebase.apps.length || !me.uid) return;
        const ref = firebase.database().ref(`players/${me.uid}`);
        ref.child('gamesPlayed').transaction(c => (c || 0) + 1);
        if (won) ref.child('gamesWon').transaction(c => (c || 0) + 1);
        ref.child('xp').transaction(c => (c || 0) + (won ? 60 : 15));
    }


    // =========================================================================
    // ١٢. لۆبی، لووپ و API
    // =========================================================================
    function openLobby() {
        if (gameMode === 'online' && roomRef) { try { roomRef.remove(); } catch (e) {} }
        cleanupOnline();
        matchActive = false;
        phase = 'idle';
        turnDeadline = 0;
        botAim = null;
        cueStrikeAnim = null;
        ['resultModal', 'matchmakingModal', 'pauseModal', 'chatSheet'].forEach(id => byId(id).classList.remove('open'));
        renderLobbyCarousel();
        updateHudSlots();
        byId('lobbyModal').classList.add('open');
    }

    function rematch() {
        byId('resultModal').classList.remove('open');
        if (gameMode === 'online') {
            if (roomRef) { try { roomRef.remove(); } catch (e) {} }
            startOnlineMatch();
        } else {
            startBotMatch();
        }
    }

    function toggleSound() {
        soundOn = !soundOn;
        byId('soundToggleBtn').innerText = soundOn ? '🔊 دەنگ: کراوەیە' : '🔇 دەنگ: بێدەنگە';
    }

    // جووڵە بینراوەکان — ٦٠ جار لە چرکەیەکدا
    function stepVisual() {
        if (cueStrikeAnim) {
            cueStrikeAnim.progress += 0.28;
            if (cueStrikeAnim.progress >= 1) {
                const s = cueStrikeAnim;
                cueStrikeAnim = null;
                executeShot(s.power, s.broadcast);
            } else {
                const e = Math.pow(cueStrikeAnim.progress, 1.8);
                cueStrikeAnim.curOffset = cueStrikeAnim.startOffset * (1 - e) + (BALL_R + 1.5) * e;
            }
        }

        tableShake = tableShake > 0.05 ? tableShake * 0.82 : 0;

        for (let i = particles.length - 1; i >= 0; i--) {
            const pt = particles[i];
            pt.x += pt.vx; pt.y += pt.vy;
            pt.vx *= 0.92; pt.vy *= 0.92;
            pt.alpha -= 0.04;
            if (pt.alpha <= 0) particles.splice(i, 1);
        }

        for (const b of balls) {
            if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - 0.08);
            if (b.sinking) {
                const s = b.sinking;
                s.t += 0.028;
                const drift = Math.pow(1 - Math.min(1, s.t), 2);
                s.startX += s.vx * drift;
                s.startY += s.vy * drift;
                b.rollPhase = (b.rollPhase + 0.16) % (Math.PI * 2);
                if (s.t >= 1) b.sinking = null;
            }
        }

        stepBotAim();
        stepOpponentAim();
        broadcastAim();
        updateTurnTimer();
    }

    // لووپی سەرەکی: فیزیا ٢٤٠ هێرتز، جووڵەی بینراو ٦٠ هێرتز، وێنەکێشان بە خێرایی شاشە
    const VIS_TICK_MS = 1000 / 60;
    let lastTs = 0, physAcc = 0, visAcc = 0;
    function loop(ts) {
        if (typeof ts !== 'number') ts = performance.now();
        if (!lastTs) lastTs = ts;
        const dtMs = Math.min(100, ts - lastTs);
        lastTs = ts;

        visAcc += dtMs;
        let v = 0;
        while (visAcc >= VIS_TICK_MS && v < 4) { stepVisual(); visAcc -= VIS_TICK_MS; v++; }
        if (v === 4) visAcc = 0;

        if (phase === 'roll') {
            physAcc += dtMs / 1000;
            let n = 0;
            while (physAcc >= PHYS_DT && n < 40 && phase === 'roll') { physicsTick(PHYS_DT); physAcc -= PHYS_DT; n++; }
            if (n === 40) physAcc = 0;
        } else {
            physAcc = 0;
        }

        drawScene();
        requestAnimationFrame(loop);
    }

    window.Billiard8BP = {
        selectTable,
        openLobby,
        rematch,
        toggleSound,
        resetSpin,
        startOnline: () => startOnlineMatch(),
        startPrivate: () => openPrivateRoom(),
        startBot: () => startBotMatch(),
        fallbackToRival,
        cancelMatchmaking,
        openChat,
        closeChat,
        sendChat,
        sendChatInput,
        toggleMic,
        toggleOpponentAudio,
        openSpin: () => byId('spinModal').classList.add('open'),
        openPause: () => byId('pauseModal').classList.add('open')
    };

    function init() {
        document.documentElement.style.overscrollBehavior = 'none';
        document.body.style.overscrollBehavior = 'none';
        // ڕێگری لە جووڵانی پەڕە لە کاتی یاریدا (جگە لە پەنجەرە و لۆبی)
        document.addEventListener('touchmove', (e) => {
            if (!e.target.closest('#lobbyModal, .chat-card, .mini-dialog, input')) e.preventDefault();
        }, { passive: false });

        // لۆبی ستوونییە؛ کاتێک یاری دەست پێدەکات، لە مۆبایلی ستووندا شاشەی یاری ئاسۆیی دەبێت
        const stageRoot = document.querySelector('.pool-stage-root');
        const lobbyEl = byId('lobbyModal');
        const syncStageMode = () => {
            if (stageRoot) stageRoot.classList.toggle('in-game', !lobbyEl.classList.contains('open'));
            requestAnimationFrame(resizeCanvas);
        };
        new MutationObserver(syncStageMode).observe(lobbyEl, { attributes: true, attributeFilter: ['class'] });
        syncStageMode();

        resizeCanvas();
        rackBalls();
        renderLobbyCarousel();
        updateHudSlots();
        updateVoiceUI();
        requestAnimationFrame(loop);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();