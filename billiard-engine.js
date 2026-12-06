// =============================================================================
// YARI KURDI - 8 BALL POOL 120FPS PRO ENGINE (3D ROLLING + HAPTICS + STRIKE FX)
// =============================================================================

(function () {
    // بۆ ڕێگریکردن لە تێکچوون ئەگەر توخمێک لە billiard.html نەبێت (پێشتر یاری دژی بۆت لێرەدا دەوەستا)
    const _missingEls = {};
    function byId(id) {
        return document.getElementById(id) || (_missingEls[id] || (_missingEls[id] = document.createElement('div')));
    }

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

    const QUICK_CHATS = [
        'لێدانێکی نایاب بوو! 🔥',
        'بەختێکی باش هاوڕێ 🤝',
        'ئافەرم دەستخۆش! 👏',
        'ئاگاداربە نۆرەی منە 😎',
        'زۆر نزیک بوو! 😮',
        'یارییەکی خۆش بوو 🏆'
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

    const TABLE_W = 680;
    const TABLE_H = 380;
    const TRACK_AREA_W = 46;
    const LOGICAL_W = TABLE_W + TRACK_AREA_W;
    const LOGICAL_H = TABLE_H;

    // ===== ئەندازەی مێز بەپێی وێنەی blue-table.jpg (وێنەکە ستوونییە و بە ئاسۆیی دەکێشرێت) =====
    // پێوانەکان بە ڕێژەی وێنەکە (u = x/پانی، v = y/درێژی) و دواتر: X = v * TABLE_W ، Y = u * TABLE_H
    const IMG_NOSE = { left: 76 / 563, right: 502 / 563, top: 62 / 1000, bottom: 937 / 1000 };
    const PLAY_X0 = IMG_NOSE.top * TABLE_W;
    const PLAY_X1 = IMG_NOSE.bottom * TABLE_W;
    const PLAY_Y0 = IMG_NOSE.left * TABLE_H;
    const PLAY_Y1 = IMG_NOSE.right * TABLE_H;
    const PLAY_MID_X = (PLAY_X0 + PLAY_X1) / 2;
    const PLAY_MID_Y = (PLAY_Y0 + PLAY_Y1) / 2;
    const RAIL_X = PLAY_X0;
    const RAIL_Y = PLAY_Y0;
    const BALL_R = 9.8;
    const POCKET_R = 18.5;

    function imgPt(u, v) { return { x: v * TABLE_W, y: u * TABLE_H }; }
    const POCKETS = [
        { ...imgPt(63.6 / 563, 56.3 / 1000),  r: 18.5, side: false },
        { ...imgPt(49.5 / 563, 499.7 / 1000), r: 16.5, side: true },
        { ...imgPt(63.5 / 563, 942.9 / 1000), r: 18.5, side: false },
        { ...imgPt(509.4 / 563, 57.5 / 1000), r: 18.5, side: false },
        { ...imgPt(523.5 / 563, 499.7 / 1000), r: 16.5, side: true },
        { ...imgPt(509.5 / 563, 941.8 / 1000), r: 18.5, side: false }
    ];

    // لێوارەکان (Cushions) وەک هێڵ: تۆپ لە هەر خاڵێکی هێڵەکە یان کۆتاییەکەی (Jaw) دەدرێتەوە
    const CORNER_GAP = 26;   // دووری دەستپێکی لێوار لە گۆشەی مێز
    const SIDE_GAP = 18;     // نیوەی پانی دەمی کونی ناوەڕاست
    const JAW = 7;
    const CUSHIONS = (() => {
        const X0 = PLAY_X0, X1 = PLAY_X1, Y0 = PLAY_Y0, Y1 = PLAY_Y1, M = POCKETS[1].x;
        const s = [];
        const add = (ax, ay, bx, by) => s.push({ ax, ay, bx, by });
        // لێوارە کورتەکان (چەپ و ڕاست)
        add(X0, Y0 + CORNER_GAP, X0, Y1 - CORNER_GAP);
        add(X1, Y0 + CORNER_GAP, X1, Y1 - CORNER_GAP);
        // لێوارە درێژەکان (هەر یەکە دوو پارچە)
        add(X0 + CORNER_GAP, Y0, M - SIDE_GAP, Y0);
        add(M + SIDE_GAP, Y0, X1 - CORNER_GAP, Y0);
        add(X0 + CORNER_GAP, Y1, M - SIDE_GAP, Y1);
        add(M + SIDE_GAP, Y1, X1 - CORNER_GAP, Y1);
        // شەویلگەی کونە گۆشەییەکان
        add(X0, Y0 + CORNER_GAP, X0 - JAW, Y0 + CORNER_GAP - JAW);
        add(X0 + CORNER_GAP, Y0, X0 + CORNER_GAP - JAW, Y0 - JAW);
        add(X1, Y0 + CORNER_GAP, X1 + JAW, Y0 + CORNER_GAP - JAW);
        add(X1 - CORNER_GAP, Y0, X1 - CORNER_GAP + JAW, Y0 - JAW);
        add(X0, Y1 - CORNER_GAP, X0 - JAW, Y1 - CORNER_GAP + JAW);
        add(X0 + CORNER_GAP, Y1, X0 + CORNER_GAP - JAW, Y1 + JAW);
        add(X1, Y1 - CORNER_GAP, X1 + JAW, Y1 - CORNER_GAP + JAW);
        add(X1 - CORNER_GAP, Y1, X1 - CORNER_GAP + JAW, Y1 + JAW);
        // شەویلگەی کونەکانی ناوەڕاست
        add(M - SIDE_GAP, Y0, M - SIDE_GAP + 3, Y0 - 9);
        add(M + SIDE_GAP, Y0, M + SIDE_GAP - 3, Y0 - 9);
        add(M - SIDE_GAP, Y1, M - SIDE_GAP + 3, Y1 + 9);
        add(M + SIDE_GAP, Y1, M + SIDE_GAP - 3, Y1 + 9);
        return s;
    })();

    // ===== ئینجنی فیزیای نوێ (یەکەکان: پیکسڵ و چرکە) =====
    const PHYS_DT = 1 / 240;          // هەر هەنگاوێکی فیزیا (٢٤٠ جار لە چرکەیەکدا)
    const MAX_SHOT_SPEED = 1450;      // خێرایی تۆپی سپی بە تەواوی هێز (px/s)
    const ROLL_DECEL = 95;            // بەرگریی خلۆربوونەوە لەسەر قوماش (px/s²)
    const CLOTH_DRAG = 0.10;          // خاوبوونەوە بەپێی خێرایی (1/s)
    const STOP_SPEED = 5;             // لە خوار ئەم خێراییە تۆپ دەوەستێت
    const BALL_E = 0.95;              // لاستیکیی بەرکەوتنی تۆپ بە تۆپ
    const CUSHION_E = 0.85;           // لاستیکیی لێوار
    const cueSpin = { follow: 0, side: 0, dirX: 1, dirY: 0 };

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

            if (byId('cueModal')?.classList.contains('open')) {
                openCueModal();
            }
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

    const canvas = byId('poolCanvas');
    const ctx = canvas.getContext('2d');

    let selectedTable = TABLES_15[0];
    let ownedCueIds = JSON.parse(localStorage.getItem('yk_owned_cues') || '["bamboo","broom"]');
    let savedCueId = localStorage.getItem('yk_equipped_cue') || 'bamboo';
    let selectedCue = CUE_STICKS.find(c => c.id === savedCueId) || CUE_STICKS[0];
    let activeCueFilter = 'all';
    let soundOn = true;
    let audioCtx = null;

    const me = {
        uid: localStorage.getItem('yk_player_uid') || 'p_' + Math.floor(100000 + Math.random() * 900000),
        name: localStorage.getItem('yk_player_name') || 'Ahmad',
        avatar: localStorage.getItem('yk_player_avatar') || 'images.png/controller.png',
        level: parseInt(localStorage.getItem('yk_player_level') || '1', 10)
    };
    localStorage.setItem('yk_player_uid', me.uid);

    let balls = [];
    let tubeBalls = [];
    let particles = [];
    let aimAngle = 0;
    let pullPower = 0;

    // بینینی دارەکەی ڕکابەر + کاتژمێری نۆرە
    let oppPull = 0;               // ڕاکێشانی دارەکەی ڕکابەر (بۆ پیشاندان)
    let oppAimTarget = null;       // ئاراستەی ئامانجی ڕکابەر (ئۆنڵاین)
    let lastAimSentAt = 0;
    let lastAimSentKey = '';
    let botAimAnim = null;         // جووڵەی ئامانجگرتنی بۆت پێش لێدان
    let lastShotWasBreak = false;
    const TURN_SECONDS = 30;       // هەر نۆرەیەک ٣٠ چرکە
    let turnDeadline = 0;
    let lastTickSec = -1;
    let timerUiFrame = 0;
    let lastPowerNotch = 0;
    let spinX = 0;
    let spinY = 0;

    // بۆ ئەنیمەیشنی لێدانی دارەکە و لەرینەوەی کامێرا (Haptic Visual Shake)
    let cueStrikeAnim = null;
    let tableShake = 0;

    let gameMode = 'bot';
    let matchActive = false;
    let isMoving = false;
    let ballInHand = false;
    let breakShotPending = false;   // یەکەم لێدان: تۆپی سپی تەنها لە پشت هێڵی سەرەتا دادەنرێت
    const BREAK_BOOST = 1.3;        // لێدانی سەرەتا بەهێزترە تا تۆپەکان بە هەموو مێزەکەدا بڵاو ببنەوە
    const HEAD_X = PLAY_X0 + (PLAY_X1 - PLAY_X0) * 0.25;
    let draggingCueBall = false;
    let aimingOnCanvas = false;

    let myPlayerNum = 1;
    let currentTurn = 1;
    let groupsAssigned = false;
    let playerGroups = { 1: null, 2: null };

    let shotFirstHitBall = null;
    let shotPocketedBalls = [];
    let cueBallPocketed = false;

    let roomRef = null;
    let lastProcessedShotId = 0;
    let mmTimer = null;

    function fmtNum(n) {
        if (window.formatCompactNumber) return window.formatCompactNumber(n);
        n = Number(n) || 0;
        if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
        if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
        return String(n);
    }

    // سیستمی لەرینەوەی مۆبایل (Haptic Feedback) + Sub-bass Thump بۆ ئایفۆن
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

    function resizeCanvas() {
        const holder = byId('tableStageHolder');
        if (!holder) return;
        const maxW = holder.clientWidth - 4;
        const maxH = holder.clientHeight - 4;
        if (maxW <= 10 || maxH <= 10) return;

        const aspect = LOGICAL_W / LOGICAL_H;
        let cssW = maxW;
        let cssH = cssW / aspect;
        if (cssH > maxH) {
            cssH = maxH;
            cssW = cssH * aspect;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
        canvas.width = Math.round(LOGICAL_W * dpr);
        canvas.height = Math.round(LOGICAL_H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resizeCanvas);

    function setupHorizontalRack() {
        pocketOrder = [];
        balls = [];
        tubeBalls = [];
        particles = [];

        balls.push({
            num: 0,
            x: PLAY_X0 + (PLAY_X1 - PLAY_X0) * 0.25,
            y: PLAY_MID_Y,
            vx: 0, vy: 0,
            rollPhase: 0,
            rollAngle: 0,
            stripeAngle: 0,
            hitFlash: 0,
            pocketed: false
        });

        const apexX = PLAY_X0 + (PLAY_X1 - PLAY_X0) * 0.72;
        const apexY = PLAY_MID_Y;
        const colDx = BALL_R * Math.sqrt(3) + 0.05;
        const rowDy = BALL_R * 2 + 0.05;

        const rackOrder = [
            1,
            2, 9,
            10, 8, 3,
            4, 14, 7, 11,
            12, 6, 15, 13, 5
        ];

        let idx = 0;
        for (let col = 0; col < 5; col++) {
            const x = apexX + col * colDx;
            const startY = apexY - (col * rowDy) / 2;
            for (let row = 0; row <= col; row++) {
                const num = rackOrder[idx++];
                balls.push({
                    num,
                    x: x,
                    y: startY + row * rowDy,
                    vx: 0, vy: 0,
                    rollPhase: (num * 0.42) % (Math.PI * 2),
                    rollAngle: (num * 1.1) % (Math.PI * 2),
                    stripeAngle: (num * 0.65) % (Math.PI * 2),
                    hitFlash: 0,
                    pocketed: false
                });
            }
        }
    }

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

    function initMatch(mode, myNum, p1, p2) {
        gameMode = mode;
        myPlayerNum = myNum;
        currentTurn = 1;
        groupsAssigned = false;
        playerGroups = { 1: null, 2: null };
        ballInHand = false;
        isMoving = false;
        cueStrikeAnim = null;
        matchActive = true;
        aimAngle = 0;
        resetSpin();

        byId('p1NameTxt').innerText = p1.name;
        byId('p1AvatarImg').src = p1.avatar || 'images.png/controller.png';
        byId('p1LvlBadge').innerText = `★ ${p1.level || 1}`;

        byId('p2NameTxt').innerText = p2.name;
        byId('p2AvatarImg').src = p2.avatar || 'images.png/Royal-Billiard.png';
        byId('p2LvlBadge').innerText = `★ ${p2.level || 1}`;

        byId('potPrizeTxt').innerText = fmtNum(selectedTable.prize);

        setupHorizontalRack();
        breakShotPending = true;
        ballInHand = true;
        botAimAnim = null;
        oppAimTarget = null;
        oppPull = 0;
        updateVoiceUI();
        startTurnTimer();

        updateHudSlots();
        setTimeout(resizeCanvas, 50);
    }

    function startBotMatch() {
        if (!chargeEntryFee()) return;
        cleanupOnline();
        byId('lobbyModal').classList.remove('open');
        byId('resultModal').classList.remove('open');

        initMatch('bot', 1,
            { name: me.name, avatar: me.avatar, level: me.level },
            { name: 'Leopaul', avatar: 'images.png/Royal-Billiard.png', level: 114 }
        );
        showToast('نۆرەی تۆیە — دارەکە ئاڕاستە بکە و لێدانی سەرەتا بکە');
    }

    function cleanupOnline() {
        if (mmTimer) { clearTimeout(mmTimer); mmTimer = null; }
        onlineChildRefs.forEach(r => { try { r.off(); } catch (e) {} });
        onlineChildRefs = [];
        teardownVoice();
        if (roomRef) { roomRef.off(); roomRef = null; }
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
                if (d && d.status === 'waiting' && d.p1 && d.p1.uid !== me.uid) {
                    joinOnlineAsP2(ref, d.p1);
                } else {
                    createOnlineAsP1(ref, true);
                }
            });
            return;
        }

        byId('mmTitleTxt').innerText = `گەڕان لە ${selectedTable.name}...`;
        byId('mmSubTxt').innerText = 'بەستنەوە بە یاریزانانی ئۆنڵاین';

        const root = db.ref('billiard_live');
        root.orderByChild('waitKey').equalTo(`t_${selectedTable.id}_wait`).limitToFirst(1).once('value', snap => {
            const val = snap.val();
            if (val) {
                const key = Object.keys(val)[0];
                const rm = val[key];
                if (rm && rm.p1 && rm.p1.uid !== me.uid) {
                    joinOnlineAsP2(root.child(key), rm.p1);
                    return;
                }
            }
            createOnlineAsP1(root.push(), false);
        });
    }

    function createOnlineAsP1(ref, isPriv) {
        roomRef = ref;
        ref.set({
            status: 'waiting',
            waitKey: isPriv ? 'private' : `t_${selectedTable.id}_wait`,
            p1: { uid: me.uid, name: me.name, avatar: me.avatar, level: me.level },
            createdAt: Date.now()
        });
        ref.onDisconnect().remove();

        if (!isPriv) {
            mmTimer = setTimeout(() => {
                const b = byId('mmQuickStartBtn');
                if (b) b.style.display = 'block';
            }, 4000);
        }

        ref.on('value', snap => {
            const d = snap.val();
            if (!d) return;
            if (d.status === 'playing' && d.p2 && !matchActive) {
                if (mmTimer) clearTimeout(mmTimer);
                byId('matchmakingModal').classList.remove('open');
                initMatch('online', 1, d.p1, d.p2);
                showToast('یاری دەستی پێکرد! نۆرەی تۆیە');
                bindOnlineEvents(ref);
            }
        });
    }

    function joinOnlineAsP2(ref, p1Data) {
        roomRef = ref;
        const p2Data = { uid: me.uid, name: me.name, avatar: me.avatar, level: me.level };
        ref.update({ status: 'playing', waitKey: 'started', p2: p2Data });
        ref.onDisconnect().remove();
        byId('matchmakingModal').classList.remove('open');
        initMatch('online', 2, p1Data, p2Data);
        showToast(`بەسترایەوە لەگەڵ ${p1Data.name}! چاوەڕوانی لێدانی سەرەتا بە`);
        bindOnlineEvents(ref);
    }

    function bindOnlineEvents(ref) {
        lastProcessedShotId = 0;

        // جووڵەی دارەکەی ڕکابەر
        trackRef(ref.child('aim')).on('value', snap => {
            const m = snap.val();
            if (!m || m.by === myPlayerNum || currentTurn === myPlayerNum || isMoving || cueStrikeAnim) return;
            oppAimTarget = m.a;
            oppPull = m.p || 0;
            if (ballInHand && typeof m.x === 'number') {
                const cb = getCueBall();
                if (cb && !cb.pocketed) { cb.x = m.x; cb.y = m.y; }
            }
        });

        // نامەکانی چات
        trackRef(ref.child('chat')).on('child_added', snap => {
            const m = snap.val();
            if (!m || m.by === myPlayerNum || !m.text) return;
            showSpeechBubble('right', m.text);
        });

        // پەیوەندیی دەنگی نێوان دوو یاریزان
        setupVoiceLink(ref);

        trackRef(ref.child('lastShot')).on('value', snap => {
            const s = snap.val();
            if (!s || !s.shotId || s.shotId === lastProcessedShotId) return;
            lastProcessedShotId = s.shotId;
            if (s.byPlayer === myPlayerNum) return;

            if (s.cueBallPos) {
                const cb = getCueBall();
                if (cb) { cb.x = s.cueBallPos.x; cb.y = s.cueBallPos.y; cb.pocketed = false; }
            }
            oppAimTarget = null;
            aimAngle = s.angle;
            spinX = s.spinX || 0;
            spinY = s.spinY || 0;
            launchShot(s.power, false);
        });

        trackRef(ref.child('syncState')).on('value', snap => {
            const st = snap.val();
            if (!st || st.byPlayer === myPlayerNum || isMoving) return;
            if (Array.isArray(st.balls)) {
                st.balls.forEach(sb => {
                    const localB = balls.find(b => b.num === sb.num);
                    if (localB) {
                        localB.x = sb.x;
                        localB.y = sb.y;
                        localB.vx = 0;
                        localB.vy = 0;
                        localB.pocketed = !!sb.pocketed;
                    }
                });
            }
            if (Array.isArray(st.tubeBalls)) tubeBalls = st.tubeBalls;
            currentTurn = st.currentTurn;
            groupsAssigned = !!st.groupsAssigned;
            if (st.playerGroups) playerGroups = st.playerGroups;
            ballInHand = !!st.ballInHand;
            oppAimTarget = null;
            oppPull = 0;
            updateHudSlots();
            startTurnTimer();
        });

        trackRef(ref.child('reaction')).on('value', snap => {
            const r = snap.val();
            if (!r || !r.ts || Date.now() - r.ts > 5000) return;
            showSpeechBubble(r.byPlayer === myPlayerNum ? 'left' : 'right', r.text);
        });

        ref.on('value', snap => {
            if (!snap.exists() && matchActive) {
                finishGame(myPlayerNum, 'ڕکابەرەکەت لە یارییەکە دەرچوو!');
            }
        });
    }

    function fallbackToRival() {
        if (roomRef) roomRef.remove();
        cleanupOnline();
        byId('matchmakingModal').classList.remove('open');
        const names = ['شێرکۆ', 'کاروان', 'دیار', 'ئارام', 'سۆران'];
        const rName = names[Math.floor(Math.random() * names.length)];
        initMatch('bot', 1,
            { name: me.name, avatar: me.avatar, level: me.level },
            { name: rName, avatar: 'images.png/controller.png', level: 88 }
        );
        showToast(`بەسترایەوە لەگەڵ ${rName}! نۆرەی تۆیە`);
    }

    function cancelMatchmaking() {
        if (roomRef) roomRef.remove();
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
        if (code && code.trim()) startOnlineMatch(code.trim());
    }

    // =========================================================================
    // چات و دەنگ (Voice) لە ناو یاری + تۆپە خراوەکان لە ژێر ناوی یاریزان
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

    let pocketOrder = [];
    let onlineChildRefs = [];
    function trackRef(r) { onlineChildRefs.push(r); return r; }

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
        const p1Turn = currentTurn === myPlayerNum;
        byId('p1AvatarFrame').classList.toggle('active', p1Turn);
        byId('p2AvatarFrame').classList.toggle('active', !p1Turn);

        renderPocketedSlots('p1BallSlots', playerGroups[myPlayerNum]);
        renderPocketedSlots('p2BallSlots', playerGroups[myPlayerNum === 1 ? 2 : 1]);
    }

    // پەیامی سەر مێز دوای ٢.٥ چرکە ون دەبێت تا مێزەکە دانەپۆشێت
    let toastTimer = null;
    function showToast(msg) {
        const el = byId('gameStatusToast');
        if (!el) return;
        el.innerText = msg;
        el.style.transition = 'opacity 0.3s';
        el.style.opacity = '1';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.style.opacity = '0'; }, 2500);
    }

    function sendCheer() {
        const txt = '👍 دەستخۆش! یارییەکی ناوازەیە!';
        showSpeechBubble('left', txt);
        if (gameMode === 'online' && roomRef) {
            roomRef.child('reaction').set({ byPlayer: myPlayerNum, text: txt, ts: Date.now() });
        }
    }

    function openQuickChat() { openChat(); }
    function sendQuickChat(text) { sendChat(text); }

    function getCueBall() { return balls.find(b => b.num === 0); }
    function isMyTurn() { return matchActive && !isMoving && !cueStrikeAnim && currentTurn === myPlayerNum; }

    function executePhysicalShot(powerRatio, broadcast = true) {
        const cb = getCueBall();
        if (!cb || cb.pocketed || isMoving) return;

        const maxCueSpeed = MAX_SHOT_SPEED + (selectedCue.force || 3) * 40;
        let speed = Math.max(60, powerRatio * maxCueSpeed);
        lastShotWasBreak = breakShotPending;
        if (breakShotPending) { speed *= BREAK_BOOST; breakShotPending = false; }
        turnDeadline = 0;
        oppAimTarget = null;
        oppPull = 0;
        cb.vx = Math.cos(aimAngle) * speed;
        cb.vy = Math.sin(aimAngle) * speed;
        // سپین: سەرەوە = بەردەوامبوون، خوارەوە = گەڕانەوە، لاکان = لادان لە لێوار
        cueSpin.follow = -spinY;
        cueSpin.side = spinX;
        cueSpin.dirX = Math.cos(aimAngle);
        cueSpin.dirY = Math.sin(aimAngle);
        cb.hitFlash = 1.0;

        shotFirstHitBall = null;
        shotPocketedBalls = [];
        cueBallPocketed = false;
        ballInHand = false;
        isMoving = true;

        // دەنگ + لەرینەوەی مۆبایل (Haptic Strike) + تۆزی گەچی سەر دارەکە
        playSfx('cue', powerRatio);
        triggerHaptic('strike', powerRatio);
        spawnImpactParticles(
            cb.x - Math.cos(aimAngle) * BALL_R,
            cb.y - Math.sin(aimAngle) * BALL_R,
            '#e0f2fe',
            Math.round(8 + powerRatio * 12),
            0.8 + powerRatio * 1.2
        );

        if (broadcast && gameMode === 'online' && roomRef) {
            const shotId = Date.now();
            lastProcessedShotId = shotId;
            roomRef.child('lastShot').set({
                shotId,
                byPlayer: myPlayerNum,
                angle: aimAngle,
                power: powerRatio,
                spinX,
                spinY,
                cueBallPos: { x: cb.x, y: cb.y }
            });
        }
    }

    // دەستپێکردنی ئەنیمەیشنی هاتنەپێشەوەی دارەکە بەرەو تۆپی سپی
    function launchShot(powerRatio, broadcast = true) {
        const cb = getCueBall();
        if (!cb || cb.pocketed || isMoving || cueStrikeAnim) return;

        cueStrikeAnim = {
            startOffset: BALL_R + 6 + powerRatio * 68,
            curOffset: BALL_R + 6 + powerRatio * 68,
            powerRatio,
            broadcast,
            progress: 0
        };
    }

    function onBallsStopped() {
        isMoving = false;
        const activeP = currentTurn;
        const otherP = activeP === 1 ? 2 : 1;
        const myGrp = playerGroups[activeP];

        if (shotPocketedBalls.includes(8)) {
            if (lastShotWasBreak) {
                // تۆپی ٨ لە لێدانی سەرەتادا: دەگەڕێتەوە سەر شوێنی خۆی و یاری بەردەوام دەبێت
                respotEightBall();
                shotPocketedBalls = shotPocketedBalls.filter(n => n !== 8);
                showToast('تۆپی ٨ لە لێدانی سەرەتادا کەوت — گەڕایەوە شوێنی خۆی');
            } else {
                const ownNums = myGrp === 'solids' ? [1, 2, 3, 4, 5, 6, 7] : (myGrp === 'stripes' ? [9, 10, 11, 12, 13, 14, 15] : null);
                // تۆپەکانی خۆی کە پێش ئەم لێدانە هێشتا لەسەر مێز بوون
                const ownBefore = ownNums
                    ? ownNums.filter(n => { const bb = balls.find(x => x.num === n); return (bb && !bb.pocketed) || shotPocketedBalls.includes(n); }).length
                    : 7;
                const legalWin = !!ownNums && ownBefore === 0 && !cueBallPocketed && shotFirstHitBall === 8;
                let msg;
                if (legalWin) msg = 'تۆپی ٨ بە یاسایی خرایە ناوەوە! 🏆';
                else if (cueBallPocketed) msg = 'تۆپی ٨ و تۆپی سپی پێکەوە کەوتنە ناوەوە — یارییەکە سووتا 🔥';
                else msg = 'تۆپی ٨ پێش تەواوکردنی تۆپەکانی خۆی خرایە ناوەوە — یارییەکە سووتا 🔥';
                finishGame(legalWin ? activeP : otherP, msg);
                return;
            }
        }

        let foul = false;
        let reason = '';

        if (cueBallPocketed) {
            foul = true;
            reason = 'فاول! تۆپی سپی کەوتە ناو سەبەتە';
            const cb = getCueBall();
            if (cb) {
                cb.pocketed = false;
                cb.sinking = null;
                cb.vx = 0; cb.vy = 0;
                const spot = findFreeSpot(PLAY_X0 + (PLAY_X1 - PLAY_X0) * 0.25, PLAY_MID_Y);
                cb.x = spot.x;
                cb.y = spot.y;
            }
        } else if (!shotFirstHitBall) {
            foul = true;
            reason = 'فاول! تۆپی سپی بەر هیچ تۆپێک نەکەوت';
        } else if (groupsAssigned && myGrp) {
            // تۆپەکانی خۆی کە پێش ئەم لێدانە لەسەر مێز بوون (ئەوانەی لەم لێدانەدا خراونەتە ناوەوە هێشتا دەژمێردرێن)
            const rem = balls.filter(b => (myGrp === 'solids' ? (b.num >= 1 && b.num <= 7) : (b.num >= 9 && b.num <= 15))
                && (!b.pocketed || shotPocketedBalls.includes(b.num))).length;
            const isSolid = shotFirstHitBall >= 1 && shotFirstHitBall <= 7;
            const isStripe = shotFirstHitBall >= 9 && shotFirstHitBall <= 15;
            if (rem > 0) {
                if ((myGrp === 'solids' && !isSolid) || (myGrp === 'stripes' && !isStripe)) {
                    foul = true;
                    reason = 'فاول! سەرەتا لە تۆپی ڕکابەرت دا';
                }
            } else if (shotFirstHitBall !== 8) {
                foul = true;
                reason = 'فاول! دەبوو لە تۆپی ٨ بدەیت';
            }
        }

        let scoredOwn = false;
        if (!foul && shotPocketedBalls.length > 0) {
            if (!groupsAssigned) {
                const first = shotPocketedBalls.find(n => n !== 0 && n !== 8);
                if (first) {
                    groupsAssigned = true;
                    const solid = first >= 1 && first <= 7;
                    playerGroups[activeP] = solid ? 'solids' : 'stripes';
                    playerGroups[otherP] = solid ? 'stripes' : 'solids';
                    scoredOwn = true;
                }
            } else {
                const g = playerGroups[activeP];
                scoredOwn = shotPocketedBalls.some(n => g === 'solids' ? (n >= 1 && n <= 7) : (n >= 9 && n <= 15));
            }
        }

        if (foul) {
            currentTurn = otherP;
            ballInHand = true;
            showToast(`⚠️ ${reason} — تۆپی سپی بە دەست دابنێ`);
        } else if (scoredOwn) {
            showToast('🔥 نایابە! بەردەوام بە لە لێدان');
        } else {
            currentTurn = otherP;
            showToast(currentTurn === myPlayerNum ? '🎱 نۆرەی تۆیە!' : '⏳ نۆرەی ڕکابەرەکەتە...');
        }

        resetSpin();
        updateHudSlots();

        if (activeP === myPlayerNum) pushSyncState();
        startTurnTimer();

        if (matchActive && gameMode === 'bot' && currentTurn === 2) {
            setTimeout(runAiTurn, 850);
        }
    }

    function pushSyncState() {
        if (gameMode !== 'online' || !roomRef) return;
        roomRef.child('syncState').set({
            byPlayer: myPlayerNum,
            balls: balls.map(b => ({ num: b.num, x: b.x, y: b.y, pocketed: b.pocketed })),
            tubeBalls,
            currentTurn,
            groupsAssigned,
            playerGroups,
            ballInHand,
            ts: Date.now()
        });
    }

    // شوێنێکی بەتاڵ لە نزیک خاڵێک (بۆ دانانەوەی تۆپی سپی)
    function findFreeSpot(x0, y0) {
        const free = (x, y) => x > PLAY_X0 + BALL_R && x < PLAY_X1 - BALL_R && y > PLAY_Y0 + BALL_R && y < PLAY_Y1 - BALL_R
            && !balls.some(o => o.num !== 0 && !o.pocketed && Math.hypot(o.x - x, o.y - y) < BALL_R * 2.1);
        if (free(x0, y0)) return { x: x0, y: y0 };
        for (let r = BALL_R; r < 200; r += BALL_R * 0.8) {
            for (let k = 0; k < 16; k++) {
                const a = (k / 16) * Math.PI * 2;
                const x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r;
                if (free(x, y)) return { x, y };
            }
        }
        return { x: x0, y: y0 };
    }

    function respotEightBall() {
        const b8 = balls.find(b => b.num === 8);
        if (!b8) return;
        let x = PLAY_X0 + (PLAY_X1 - PLAY_X0) * 0.72 + 2 * (BALL_R * Math.sqrt(3));
        const y = PLAY_MID_Y;
        while (balls.some(o => o !== b8 && !o.pocketed && Math.hypot(o.x - x, o.y - y) < BALL_R * 2.05) && x < PLAY_X1 - BALL_R * 2) x += 2;
        b8.pocketed = false;
        b8.sinking = null;
        b8.x = x; b8.y = y; b8.vx = 0; b8.vy = 0;
        tubeBalls = tubeBalls.filter(tb => tb.num !== 8);
        pocketOrder = pocketOrder.filter(n => n !== 8);
    }

    // ---------- کاتژمێری نۆرە ----------
    function startTurnTimer() {
        turnDeadline = matchActive ? performance.now() + TURN_SECONDS * 1000 : 0;
        lastTickSec = -1;
    }

    function handleTurnTimeout(takeOver) {
        const timedOut = currentTurn;
        currentTurn = takeOver ? myPlayerNum : (timedOut === 1 ? 2 : 1);
        ballInHand = true;
        botAimAnim = null;
        oppAimTarget = null;
        oppPull = 0;
        if (pullingPower) { pullingPower = false; }
        setPowerVisual(0);
        showToast(timedOut === myPlayerNum
            ? '⏰ کاتەکەت تەواو بوو — نۆرە چوو بۆ ڕکابەرەکەت'
            : '⏰ کاتی ڕکابەرەکەت تەواو بوو — تۆپی سپی بە دەستی تۆیە');
        updateHudSlots();
        pushSyncState();
        startTurnTimer();
        if (matchActive && gameMode === 'bot' && currentTurn === 2) setTimeout(runAiTurn, 850);
    }

    function updateTurnTimer() {
        const elMine = byId('p1AvatarFrame');
        const elOpp = byId('p2AvatarFrame');
        if (!turnDeadline || !matchActive || isMoving || cueStrikeAnim) {
            if (++timerUiFrame % 10 === 0) { elMine.classList.remove('timer-on', 'urgent'); elOpp.classList.remove('timer-on', 'urgent'); }
            return;
        }
        const now = performance.now();
        const left = Math.max(0, turnDeadline - now) / (TURN_SECONDS * 1000);
        const mine = currentTurn === myPlayerNum;
        const el = mine ? elMine : elOpp;
        const other = mine ? elOpp : elMine;
        if (++timerUiFrame % 3 === 0) {
            other.classList.remove('timer-on', 'urgent');
            el.classList.add('timer-on');
            el.classList.toggle('urgent', left < 0.3);
            el.style.setProperty('--turn', left.toFixed(3));
        }
        const secLeft = Math.ceil((turnDeadline - now) / 1000);
        if (mine && secLeft <= 5 && secLeft > 0 && secLeft !== lastTickSec) {
            lastTickSec = secLeft;
            playSfx('tick', 0.8);
            triggerHaptic('tick', 0.6);
        }
        if (now > turnDeadline && !botAimAnim) {
            if (mine) handleTurnTimeout(false);
            else if (gameMode === 'online' && now > turnDeadline + 10000) handleTurnTimeout(true);
        }
    }

    // ---------- ناردن و وەرگرتنی ئامانجی دارەکە (ئۆنڵاین) ----------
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
        // بۆت: سووڕاندنی دارەکە بەرەو ئامانج، پاشان ڕاکێشان و لێدان
        if (botAimAnim) {
            const t = (performance.now() - botAimAnim.t0) / botAimAnim.dur;
            if (t < 1) {
                const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                aimAngle = botAimAnim.from + botAimAnim.diff * e;
                oppPull = 0;
            } else if (t < 1.9) {
                aimAngle = botAimAnim.to;
                oppPull = botAimAnim.power * Math.min(1, (t - 1) / 0.7);
            } else {
                const pw = botAimAnim.power;
                botAimAnim = null;
                oppPull = 0;
                if (matchActive && currentTurn === 2 && !isMoving) launchShot(pw, false);
            }
            return;
        }
        // ئۆنڵاین: جووڵەی نەرمی دارەکەی ڕکابەر
        if (oppAimTarget !== null && currentTurn !== myPlayerNum && !isMoving && !cueStrikeAnim) {
            let d = oppAimTarget - aimAngle;
            while (d > Math.PI) d -= Math.PI * 2;
            while (d < -Math.PI) d += Math.PI * 2;
            aimAngle += d * 0.35;
        }
    }

    // ئایا هێڵی نێوان دوو خاڵ لە تۆپەکانی تر پاکە؟
    function isPathClear(ax, ay, bx, by, ignore) {
        const ex = bx - ax, ey = by - ay;
        const len2 = ex * ex + ey * ey || 1;
        for (const o of balls) {
            if (o.pocketed || ignore.includes(o.num)) continue;
            let tt = ((o.x - ax) * ex + (o.y - ay) * ey) / len2;
            if (tt <= 0 || tt >= 1) continue;
            const qx = ax + ex * tt, qy = ay + ey * tt;
            if (Math.hypot(o.x - qx, o.y - qy) < BALL_R * 2.05) return false;
        }
        return true;
    }

    function runAiTurn() {
        if (!matchActive || isMoving || currentTurn !== 2) return;
        const cb = getCueBall();
        if (!cb) return;

        const grp = playerGroups[2];
        let targets = balls.filter(b => !b.pocketed && b.num !== 0 && b.num !== 8);
        if (groupsAssigned && grp) {
            const own = balls.filter(b => !b.pocketed && (grp === 'solids' ? (b.num >= 1 && b.num <= 7) : (b.num >= 9 && b.num <= 15)));
            targets = own.length > 0 ? own : balls.filter(b => !b.pocketed && b.num === 8);
        }
        if (!targets.length) return;

        // تۆپ لە دەست: بۆت تۆپی سپی لە پشت باشترین تۆپ دادەنێت بۆ لێدانێکی ڕاست
        if (ballInHand) {
            let place = null;
            targets.forEach(tb => POCKETS.forEach(p => {
                const d = Math.hypot(p.x - tb.x, p.y - tb.y) || 1;
                const ux = (p.x - tb.x) / d, uy = (p.y - tb.y) / d;
                const px = tb.x - ux * (BALL_R * 2 + 55), py = tb.y - uy * (BALL_R * 2 + 55);
                if (px < PLAY_X0 + BALL_R + 2 || px > (breakShotPending ? HEAD_X - BALL_R : PLAY_X1 - BALL_R - 2)) return;
                if (py < PLAY_Y0 + BALL_R + 2 || py > PLAY_Y1 - BALL_R - 2) return;
                if (balls.some(o => !o.pocketed && o.num !== 0 && Math.hypot(o.x - px, o.y - py) < BALL_R * 2.2)) return;
                if (!isPathClear(tb.x, tb.y, p.x, p.y, [0, tb.num]) || !isPathClear(px, py, tb.x, tb.y, [0, tb.num])) return;
                const val = -d;
                if (!place || val > place.val) place = { val, x: px, y: py };
            }));
            if (place) { cb.x = place.x; cb.y = place.y; }
        }

        let best = null;
        targets.forEach(tb => {
            POCKETS.forEach(p => {
                const dxP = p.x - tb.x;
                const dyP = p.y - tb.y;
                const dP = Math.hypot(dxP, dyP) || 1;
                const ux = dxP / dP;
                const uy = dyP / dP;

                // خاڵی لێدان (Ghost Ball)
                const gx = tb.x - ux * (BALL_R * 2);
                const gy = tb.y - uy * (BALL_R * 2);
                const dxC = gx - cb.x;
                const dyC = gy - cb.y;
                const dC = Math.hypot(dxC, dyC) || 1;
                const align = (dxC / dC) * ux + (dyC / dC) * uy;
                if (align < 0.2) return; // گۆشەی بڕین زۆر تیژە

                const clearToGhost = isPathClear(cb.x, cb.y, gx, gy, [0, tb.num]);
                const clearToPocket = isPathClear(tb.x, tb.y, p.x, p.y, [0, tb.num]);
                let val = align * 120 - dP * 0.09 - dC * 0.05 + (p.side ? -12 * (1 - Math.abs(ux)) : 0);
                if (!clearToGhost) val -= 160;
                if (!clearToPocket) val -= 120;

                if (!best || val > best.val) {
                    const power = Math.max(0.32, Math.min(0.95, 0.3 + (dC + dP) / 950 + (1 - align) * 0.3));
                    best = { val, ang: Math.atan2(dyC, dxC), power };
                }
            });
        });

        if (!best) {
            // هیچ لێدانێکی باش نییە: ڕاستەوخۆ لە نزیکترین تۆپی خۆی بدات
            const tb = targets.slice().sort((a, b2) => Math.hypot(a.x - cb.x, a.y - cb.y) - Math.hypot(b2.x - cb.x, b2.y - cb.y))[0];
            best = { ang: Math.atan2(tb.y - cb.y, tb.x - cb.x), power: 0.55 };
        }

        const target = best.ang + (Math.random() - 0.5) * 0.018;
        let diff = target - aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        botAimAnim = { from: aimAngle, to: target, diff, t0: performance.now(), dur: 1000 + Math.abs(diff) * 320, power: best.power };
    }

    function finishGame(winnerNum, msg) {
        matchActive = false;
        turnDeadline = 0;
        botAimAnim = null;
        teardownVoice();
        const won = winnerNum === myPlayerNum;
        if (won) rewardWinner();
        recordStats(won);

        byId('resEmojiTxt').innerText = won ? '🏆' : '💔';
        byId('resTitleTxt').innerText = won ? 'پیرۆزە بردتەوە!' : 'ئەمجارە دۆڕایت!';
        const unit = selectedTable.currency === 'diamonds' ? 'ئەڵماس 💎' : 'گۆڵد 🪙';
        byId('resDescTxt').innerText = won
            ? `${msg}\nخەڵاتی ${fmtNum(selectedTable.prize)} ${unit} خرایە سەر جزدانەکەت!`
            : `${msg}\nجارێکی تر هەوڵ بدەرەوە!`;
        byId('resultModal').classList.add('open');
    }

    // جووڵەی بینراوی (دار، لەرزین، تۆز) — ٦٠ جار لە چرکەیەکدا
    function stepVisual() {
        if (cueStrikeAnim) {
            cueStrikeAnim.progress += 0.28;
            if (cueStrikeAnim.progress >= 1) {
                const s = cueStrikeAnim;
                cueStrikeAnim = null;
                executePhysicalShot(s.powerRatio, s.broadcast);
            } else {
                const ease = Math.pow(cueStrikeAnim.progress, 1.8);
                cueStrikeAnim.curOffset = cueStrikeAnim.startOffset * (1 - ease) + (BALL_R + 1.5) * ease;
            }
        }

        tableShake = tableShake > 0.05 ? tableShake * 0.82 : 0;

        stepOpponentAim();
        broadcastAim();
        updateTurnTimer();

        for (let i = particles.length - 1; i >= 0; i--) {
            const pt = particles[i];
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.vx *= 0.92;
            pt.vy *= 0.92;
            pt.alpha -= 0.04;
            if (pt.alpha <= 0) particles.splice(i, 1);
        }

        for (const b of balls) {
            if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - 0.08);
        }
    }

    function pocketBall(b, p) {
        b.pocketed = true;
        if (b.num !== 0 && !pocketOrder.includes(b.num)) pocketOrder.push(b.num);
        b.sinking = {
            px: p.x, py: p.y, pr: p.r,
            startX: b.x, startY: b.y,
            vx: b.vx / 60 * 0.35, vy: b.vy / 60 * 0.35,
            t: 0
        };
        b.vx = 0;
        b.vy = 0;
        playSfx('pocket', 0.95);
        triggerHaptic('pocket', 1);
        if (b.num === 0) {
            cueBallPocketed = true;
        } else {
            shotPocketedBalls.push(b.num);
            tubeBalls.push({ num: b.num, progress: 0 });
        }
    }

    // یەک هەنگاوی فیزیا (dt = 1/240 چرکە)
    function physicsTick(dt) {
        for (const b of balls) {
            if (b.pocketed) continue;
            const sp = Math.hypot(b.vx, b.vy);
            if (sp === 0) continue;

            const mx = b.vx * dt, my = b.vy * dt;
            b.x += mx;
            b.y += my;

            // خولانەوەی بینراوی تۆپ
            const stepDist = sp * dt;
            const moveAng = Math.atan2(my, mx);
            b.rollAngle = moveAng;
            b.rollPhase = (b.rollPhase + (stepDist / BALL_R) * 1.15) % (Math.PI * 2);
            let diff = moveAng - (b.stripeAngle || 0);
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            b.stripeAngle = (b.stripeAngle || 0) + diff * 0.02;

            // خشان: بەرگریی خلۆربوونەوە + خاوبوونەوەی قوماش
            const ns = sp - (ROLL_DECEL + CLOTH_DRAG * sp) * dt;
            if (ns <= STOP_SPEED * 0.5) { b.vx = 0; b.vy = 0; }
            else { const k = ns / sp; b.vx *= k; b.vy *= k; }

            // لێوارەکان
            for (let ci = 0; ci < CUSHIONS.length; ci++) {
                const c = CUSHIONS[ci];
                const ex = c.bx - c.ax, ey = c.by - c.ay;
                const len2 = ex * ex + ey * ey || 1;
                let tt = ((b.x - c.ax) * ex + (b.y - c.ay) * ey) / len2;
                tt = tt < 0 ? 0 : (tt > 1 ? 1 : tt);
                const qx = c.ax + ex * tt, qy = c.ay + ey * tt;
                const ddx = b.x - qx, ddy = b.y - qy;
                const d = Math.hypot(ddx, ddy);
                if (d > 0 && d < BALL_R) {
                    const nx = ddx / d, ny = ddy / d;
                    b.x = qx + nx * BALL_R;
                    b.y = qy + ny * BALL_R;
                    const vn = b.vx * nx + b.vy * ny;
                    if (vn < 0) {
                        const tx = -ny, ty = nx;
                        let vt = (b.vx * tx + b.vy * ty) * 0.95;
                        if (b.num === 0 && cueSpin.side) {
                            vt += cueSpin.side * Math.abs(vn) * 0.45;
                            cueSpin.side *= 0.5;
                        }
                        b.vx = (-vn * CUSHION_E) * nx + vt * tx;
                        b.vy = (-vn * CUSHION_E) * ny + vt * ty;
                        const rInt = Math.min(1, Math.abs(vn) / 840);
                        if (rInt > 0.04) { playSfx('rail', rInt); triggerHaptic('rail', rInt); }
                    }
                }
            }

            // کون: تێپەڕینی هێڵی لێوار (تەنها لە دەمی کونەوە دەکرێت) یان گەیشتن بە ناوەڕاستی کون
            const beyond = Math.max(PLAY_X0 - b.x, b.x - PLAY_X1, PLAY_Y0 - b.y, b.y - PLAY_Y1);
            let nearest = POCKETS[0], nearestD = Infinity;
            for (const p of POCKETS) {
                const pd = Math.hypot(p.x - b.x, p.y - b.y);
                if (pd < nearestD) { nearestD = pd; nearest = p; }
            }
            if (beyond > 0) {
                const pull = 900 * dt;
                b.vx += ((nearest.x - b.x) / (nearestD || 1)) * pull;
                b.vy += ((nearest.y - b.y) / (nearestD || 1)) * pull;
            }
            if (nearestD < nearest.r * 0.72 || beyond > BALL_R * 0.55) pocketBall(b, nearest);
        }

        // بەرکەوتنی تۆپ بە تۆپ
        const minD = BALL_R * 2;
        for (let i = 0; i < balls.length; i++) {
            const b1 = balls[i];
            if (b1.pocketed) continue;
            for (let j = i + 1; j < balls.length; j++) {
                const b2 = balls[j];
                if (b2.pocketed) continue;
                const dx = b2.x - b1.x;
                const dy = b2.y - b1.y;
                if (dx > minD || dx < -minD || dy > minD || dy < -minD) continue;
                const dist = Math.hypot(dx, dy);
                if (dist <= 0 || dist >= minD) continue;

                const nx = dx / dist, ny = dy / dist;
                const ov = (minD - dist) * 0.5;
                b1.x -= nx * ov; b1.y -= ny * ov;
                b2.x += nx * ov; b2.y += ny * ov;

                const p = nx * (b1.vx - b2.vx) + ny * (b1.vy - b2.vy);
                if (p <= 0) continue;

                const cueB = b1.num === 0 ? b1 : (b2.num === 0 ? b2 : null);
                const firstContact = !!cueB && !shotFirstHitBall;
                const cueSpeedBefore = cueB ? Math.hypot(cueB.vx, cueB.vy) : 0;
                if (firstContact) shotFirstHitBall = b1.num === 0 ? b2.num : b1.num;

                const jImp = p * (1 + BALL_E) / 2;
                b1.vx -= jImp * nx; b1.vy -= jImp * ny;
                b2.vx += jImp * nx; b2.vy += jImp * ny;

                // سپینی سەرەوە/خوارەوە لە یەکەم بەرکەوتن: تۆپی سپی بەردەوام دەبێت یان دەگەڕێتەوە
                if (firstContact && cueSpin.follow) {
                    const add = cueSpin.follow * cueSpeedBefore * 0.55;
                    cueB.vx += cueSpin.dirX * add;
                    cueB.vy += cueSpin.dirY * add;
                    cueSpin.follow = 0;
                }

                const impactRatio = Math.min(1, p / 780);
                b1.hitFlash = Math.max(b1.hitFlash || 0, impactRatio);
                b2.hitFlash = Math.max(b2.hitFlash || 0, impactRatio);
                playSfx('hit', impactRatio);
                triggerHaptic('collide', impactRatio);
                if (impactRatio > 0.35) {
                    spawnImpactParticles((b1.x + b2.x) * 0.5, (b1.y + b2.y) * 0.5, '#ffffff', Math.round(4 + impactRatio * 6), 0.65);
                }
            }
        }

        let movingAny = false;
        for (const b of balls) {
            if (b.pocketed) continue;
            if (b.vx * b.vx + b.vy * b.vy < STOP_SPEED * STOP_SPEED) { b.vx = 0; b.vy = 0; }
            else movingAny = true;
        }
        if (!movingAny) onBallsStopped();
    }

    // بۆ گونجان لەگەڵ کۆدی کۆن: یەک چوارچێوەی ٦٠ هێرتز
    function stepPhysics() {
        stepVisual();
        for (let i = 0; i < 4 && isMoving; i++) physicsTick(PHYS_DT);
    }

    // وێنەی مێز یەکجار لەسەر canvas ێکی شاراوە دەکێشرێت و پاشان تەنها کۆپی دەکرێت (FPS بەرزتر)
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
        if (tableShake > 0.05) {
            const sx = (Math.random() - 0.5) * tableShake;
            const sy = (Math.random() - 0.5) * tableShake;
            ctx.translate(sx, sy);
        }

        drawRightBallReturnTube();

        const tableImg = getImg(selectedTable.img);
        const layer = getTableLayer(tableImg);
        if (layer) {
            ctx.drawImage(layer, 0, 0, TABLE_W, TABLE_H);
        } else if (tableImg && tableImg.complete && tableImg.naturalWidth > 0) {
            ctx.save();
            if (tableImg.naturalHeight > tableImg.naturalWidth) {
                // وێنەی ستوونی: x/y ئاڵوگۆڕ دەکرێن تا لەگەڵ ئەندازەی مێزەکە یەک بگرێتەوە
                ctx.transform(0, TABLE_H / tableImg.naturalWidth, TABLE_W / tableImg.naturalHeight, 0, 0, 0);
                ctx.drawImage(tableImg, 0, 0);
            } else {
                ctx.drawImage(tableImg, 0, 0, TABLE_W, TABLE_H);
            }
            ctx.restore();
        } else {
            ctx.fillStyle = selectedTable.wood;
            ctx.beginPath();
            ctx.roundRect(0, 0, TABLE_W, TABLE_H, 16);
            ctx.fill();
            ctx.fillStyle = selectedTable.felt1;
            ctx.fillRect(PLAY_X0, PLAY_Y0, PLAY_X1 - PLAY_X0, PLAY_Y1 - PLAY_Y0);
        }

        const headX = PLAY_X0 + (PLAY_X1 - PLAY_X0) * 0.25;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(headX, PLAY_Y0);
        ctx.lineTo(headX, PLAY_Y1);
        ctx.stroke();

        // قووڵایی تاریکی ٦ کونەکەی سەر مێزەکە لە ژێر تۆپەکانەوە
        if (!(tableImg && tableImg.complete && tableImg.naturalWidth > 0)) for (const p of POCKETS) {
            const pg = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r - 1);
            pg.addColorStop(0, '#000000');
            pg.addColorStop(0.75, 'rgba(0, 0, 0, 0.94)');
            pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r - 1, 0, Math.PI * 2);
            ctx.fill();
        }

        // سێبەری نەرمی تۆپەکان لەسەر قوماش
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        for (const b of balls) {
            if (b.pocketed) continue;
            ctx.beginPath();
            ctx.ellipse(b.x + 2.2, b.y + 2.8, BALL_R * 1.02, BALL_R * 0.92, 0, 0, Math.PI * 2);
            ctx.fill();
        }

       for (const b of balls) {
            if (b.sinking) {
                b.sinking.t += 0.028;
                const t = Math.min(1, b.sinking.t);
                const gravEase = t * t;
                const driftDecay = Math.pow(1 - t, 2);

                b.sinking.startX += (b.sinking.vx || 0) * driftDecay;
                b.sinking.startY += (b.sinking.vy || 0) * driftDecay;

                const sx = b.sinking.startX + (b.sinking.px - b.sinking.startX) * gravEase;
                const sy = b.sinking.startY + (b.sinking.py - b.sinking.startY) * gravEase;
                const sr = Math.max(1.8, BALL_R * (1 - gravEase * 0.72));
                b.rollPhase = (b.rollPhase + 0.16 * (1 - t * 0.4)) % (Math.PI * 2);

                ctx.save();
                ctx.beginPath();
                ctx.arc(b.sinking.px, b.sinking.py, (b.sinking.pr || POCKET_R) + 2, 0, Math.PI * 2);
                ctx.clip();

                draw3DBall(b.num, sx, sy, sr, b);

                ctx.beginPath();
                ctx.arc(sx, sy, sr + 1, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.95, gravEase * 1.05)})`;
                ctx.fill();
                ctx.restore();

                if (t >= 1) b.sinking = null;
            } else if (!b.pocketed) {
                draw3DBall(b.num, b.x, b.y, BALL_R, b);
            }
        }

        // کێشانی تۆزی گەچ و بریقەی بەرکەوتنی تۆپەکان
        for (const pt of particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.alpha);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        const cb = getCueBall();
        if (cb && !cb.pocketed && ballInHand && isMyTurn()) {
            if (breakShotPending) {
                // ناوچەی دانانی تۆپی سپی بۆ لێدانی سەرەتا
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

        const oppAiming = matchActive && !isMoving && currentTurn !== myPlayerNum;
        if (cb && !cb.pocketed && (isMyTurn() || cueStrikeAnim || oppAiming) && !draggingCueBall) {
            if (oppAiming && !cueStrikeAnim) {
                ctx.save();
                ctx.globalAlpha = 0.8;
                drawAimAndCueStick(cb);
                ctx.restore();
            } else {
                drawAimAndCueStick(cb);
            }
        }

        ctx.restore();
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

    function drawAimAndCueStick(cb) {
        const dx = Math.cos(aimAngle);
        const dy = Math.sin(aimAngle);

        let closest = 1000;
        let hitBall = null;
        const minX = PLAY_X0 + BALL_R, maxX = PLAY_X1 - BALL_R;
        const minY = PLAY_Y0 + BALL_R, maxY = PLAY_Y1 - BALL_R;

        let railAxis = null;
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
            const perpSq = (fx * fx + fy * fy) - proj * proj;
            const rSum = BALL_R * 2;
            if (perpSq < rSum * rSum) {
                const d = proj - Math.sqrt(rSum * rSum - perpSq);
                if (d > 0 && d < closest) { closest = d; hitBall = b; }
            }
        }

        const ex = cb.x + dx * closest;
        const ey = cb.y + dy * closest;

        let illegalTarget = false;
        if (hitBall && groupsAssigned && playerGroups[currentTurn]) {
            const g = playerGroups[currentTurn];
            const rem = balls.filter(b => !b.pocketed && (g === 'solids' ? (b.num >= 1 && b.num <= 7) : (b.num >= 9 && b.num <= 15))).length;
            if (rem > 0) {
                if (hitBall.num === 8 || (g === 'solids' && hitBall.num >= 9) || (g === 'stripes' && hitBall.num <= 7)) illegalTarget = true;
            } else if (hitBall.num !== 8) {
                illegalTarget = true;
            }
        }

        if (!cueStrikeAnim) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(cb.x, cb.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            ctx.strokeStyle = illegalTarget ? '#ef4444' : '#ffffff';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(ex, ey, BALL_R, 0, Math.PI * 2);
            ctx.stroke();

            if (!hitBall && railAxis) {
                // پیشاندانی گەڕانەوەی تۆپی سپی لە لێوار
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

            if (hitBall && !illegalTarget) {
                const tx = hitBall.x - ex, ty = hitBall.y - ey;
                const tl = Math.hypot(tx, ty) || 1;
                const nx = tx / tl, ny = ty / tl;
                const aimLen = 42 + (selectedCue.aim || 3) * 13;

                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2.1;
                ctx.beginPath();
                ctx.moveTo(hitBall.x, hitBall.y);
                ctx.lineTo(hitBall.x + nx * aimLen, hitBall.y + ny * aimLen);
                ctx.stroke();

                const dot = dx * nx + dy * ny;
                let cbx = dx - dot * nx;
                let cby = dy - dot * ny;
                const spinPower = (0.45 + (selectedCue.spin || 3) * 0.06);
                cbx += (-nx * spinY * spinPower) + (-ny * spinX * spinPower * 0.8);
                cby += (-ny * spinY * spinPower) + (nx * spinX * spinPower * 0.8);

                const cbLen = Math.hypot(cbx, cby);
                if (cbLen > 0.04) {
                    const cueLineLen = aimLen * 0.72;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                    ctx.lineWidth = 1.7;
                    ctx.setLineDash([4, 3]);
                    ctx.beginPath();
                    ctx.moveTo(ex, ey);
                    ctx.lineTo(ex + (cbx / cbLen) * cueLineLen, ey + (cby / cbLen) * cueLineLen);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            }
            ctx.restore();
        }

        ctx.save();
        ctx.translate(cb.x, cb.y);
        ctx.rotate(aimAngle + Math.PI);
        const offset = cueStrikeAnim
            ? cueStrikeAnim.curOffset
            : (BALL_R + 6 + (currentTurn === myPlayerNum ? pullPower : oppPull) * 68);

        const sprite = cueSprites[selectedCue.id];
        if (sprite && sprite.tableCanvas) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
            ctx.shadowBlur = 7;
            ctx.shadowOffsetX = 3;
            ctx.shadowOffsetY = 5;
            ctx.drawImage(sprite.tableCanvas, offset - sprite.tipX, -sprite.tableCanvas.height / 2);
        } else {
            const [cTip, cShaft, cInlay, cButt] = selectedCue.colors || ['#38bdf8', '#fde68a', '#eab308', '#1c1917'];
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
        ctx.restore();
    }

    // لە مۆبایلی ستووندا هەموو شاشەی یاری ٩٠ پلە دەسووڕێت (وەک 8 Ball Pool، مۆبایل بە لار دەگیرێت)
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

    // ئامانجگرتن: ڕاکێشانی پەنجە دارەکە بە دەوری تۆپی سپیدا دەسووڕێنێت (ورد)،
    // دەستلێدانێکی کورت ئامانج ڕاستەوخۆ دەباتە سەر ئەو خاڵە / ئەو تۆپە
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
        aimingOnCanvas = true;
        aimTouch = {
            sx: pos.x, sy: pos.y, t: performance.now(), moved: false,
            lastAng: Math.atan2(pos.y - cb.y, pos.x - cb.x)
        };
    }

    function onPointerMove(e) {
        if (!isMyTurn()) return;
        const pt = e.touches ? e.touches[0] : e;
        const pos = clientToLogical(pt.clientX, pt.clientY);
        const cb = getCueBall();
        if (!cb) return;

        if (draggingCueBall) {
            const maxX = breakShotPending ? HEAD_X - BALL_R : PLAY_X1 - BALL_R - 2;
            const nx = Math.min(maxX, Math.max(PLAY_X0 + BALL_R + 2, pos.x));
            const ny = Math.min(PLAY_Y1 - BALL_R - 2, Math.max(PLAY_Y0 + BALL_R + 2, pos.y));
            const hit = balls.some(b => !b.pocketed && b.num !== 0 && Math.hypot(b.x - nx, b.y - ny) < BALL_R * 2.1);
            if (!hit) { cb.x = nx; cb.y = ny; }
            return;
        }

        if (aimingOnCanvas && aimTouch) {
            if (Math.hypot(pos.x - aimTouch.sx, pos.y - aimTouch.sy) > 4) aimTouch.moved = true;
            if (Math.hypot(pos.x - cb.x, pos.y - cb.y) < BALL_R * 2.5) return;
            const ang = Math.atan2(pos.y - cb.y, pos.x - cb.x);
            let delta = ang - aimTouch.lastAng;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            aimTouch.lastAng = ang;
            aimAngle += delta;
        }
    }

    function onPointerUp() {
        if (aimTouch && !aimTouch.moved && performance.now() - aimTouch.t < 320 && isMyTurn()) {
            const cb = getCueBall();
            if (cb) {
                // ئەگەر نزیک تۆپێک دەستی لێدرا، ڕاستەوخۆ ئامانج دەگرێتە ناوەڕاستی ئەو تۆپە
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
        aimingOnCanvas = false;
    }

    // ڕێکخستنی ورد لە کۆمپیوتەر: تیرەکانی کیبۆرد (Shift = زۆر ورد)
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

    canvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onPointerDown(e); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); onPointerMove(e); }, { passive: false });
    canvas.addEventListener('touchend', onPointerUp);

    // ڕۆڵەری ڕێکخستنی ورد (لای ڕاست): ڕاکێشان بۆ سەرەوە/خوارەوە ئامانج بە وردی دەسووڕێنێت
    const fineRoller = document.getElementById('fineRoller');
    if (fineRoller) {
        let fineLast = null;
        let fineOffset = 0;
        const ribs = document.getElementById('fineRollerRibs');
        const fineDown = (e) => {
            if (!isMyTurn()) return;
            const pt = e.touches ? e.touches[0] : e;
            fineLast = { x: pt.clientX, y: pt.clientY };
            e.preventDefault();
        };
        const fineMove = (e) => {
            if (!fineLast) return;
            const pt = e.touches ? e.touches[0] : e;
            const delta = isStageRotated() ? -(pt.clientX - fineLast.x) : (pt.clientY - fineLast.y);
            fineLast = { x: pt.clientX, y: pt.clientY };
            if (!isMyTurn()) return;
            aimAngle += delta * 0.0011;
            fineOffset += delta;
            if (ribs) ribs.style.backgroundPositionY = fineOffset + 'px';
            if (e.cancelable) e.preventDefault();
        };
        const fineUp = () => { fineLast = null; };
        fineRoller.addEventListener('mousedown', fineDown);
        fineRoller.addEventListener('touchstart', fineDown, { passive: false });
        window.addEventListener('mousemove', fineMove);
        window.addEventListener('touchmove', fineMove, { passive: false });
        window.addEventListener('mouseup', fineUp);
        window.addEventListener('touchend', fineUp);
    }

    const pRail = byId('powerSliderRail');
    const pFill = byId('powerSliderFill');
    const pKnob = byId('powerSliderKnob');
    let pullingPower = false;

    function setPowerVisual(ratio) {
        pullPower = Math.min(1, Math.max(0, ratio));
        pFill.style.height = `${pullPower * 100}%`;
        const maxT = pRail.clientHeight - 42;
        pKnob.style.top = `${4 + pullPower * maxT}px`;

        // چرکە چرکی هەستپێکراو (Haptic Tension Ticks) لە کاتی ڕاکێشانی هێزی دارەکەدا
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
        const ratio = isStageRotated()
            ? 1 - (pt.clientX - rect.left) / rect.width
            : (pt.clientY - rect.top) / rect.height;
        setPowerVisual(ratio);
    }

    function releasePower() {
        if (!pullingPower) return;
        pullingPower = false;
        lastPowerNotch = 0;
        if (pullPower > 0.06 && isMyTurn()) {
            const p = pullPower;
            setPowerVisual(0);
            launchShot(p, true);
        } else {
            setPowerVisual(0);
        }
    }

    pRail.addEventListener('mousedown', (e) => { pullingPower = true; updatePowerFromClient(e); });
    window.addEventListener('mousemove', (e) => { if (pullingPower) updatePowerFromClient(e); });
    window.addEventListener('mouseup', releasePower);
    pRail.addEventListener('touchstart', (e) => { e.preventDefault(); pullingPower = true; updatePowerFromClient(e); }, { passive: false });
    pRail.addEventListener('touchmove', (e) => { e.preventDefault(); if (pullingPower) updatePowerFromClient(e); }, { passive: false });
    pRail.addEventListener('touchend', releasePower);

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

    function buildCueCardDiv(c) {
        const sprite = cueSprites[c.id];
        if (sprite && sprite.shopDataUrl) {
            return `
                <div class="cue-svg-box">
                    <img src="${sprite.shopDataUrl}" alt="${c.name}" style="width:100%; height:100%; object-fit:contain; transform:scale(1.18);">
                </div>
            `;
        }
        const [cTip, cShaft, cInlay, cButt] = c.colors || ['#38bdf8', '#fde68a', '#eab308', '#1c1917'];
        return `
            <div class="cue-svg-box">
                <svg viewBox="0 0 100 100" style="width:100%; height:100%;">
                    <defs>
                        <linearGradient id="g_${c.id}" x1="0%" y1="100%" x2="100%" y2="0%">
                            <stop offset="0%" stop-color="${cButt}"/>
                            <stop offset="45%" stop-color="${cInlay}"/>
                            <stop offset="92%" stop-color="${cShaft}"/>
                            <stop offset="97%" stop-color="#ffffff"/>
                            <stop offset="100%" stop-color="${cTip}"/>
                        </linearGradient>
                    </defs>
                    <line x1="12" y1="88" x2="88" y2="12" stroke="url(#g_${c.id})" stroke-width="6.5" stroke-linecap="round"/>
                </svg>
            </div>
        `;
    }

    function renderStatSegments(val) {
        let html = '';
        for (let i = 1; i <= 10; i++) {
            html += `<span class="seg-bar ${i <= val ? 'filled' : ''}"></span>`;
        }
        return html;
    }

    function filterCues(filter, btnEl) {
        activeCueFilter = filter;
        if (btnEl) {
            document.querySelectorAll('#cueFilterTabs .cue-tab-pill').forEach(b => b.classList.remove('active'));
            btnEl.classList.add('active');
        }
        openCueModal();
    }

    function openCueModal() {
        const box = byId('cueListContainer');
        if (!box) return;

        const list = CUE_STICKS.filter(c => {
            if (activeCueFilter === 'owned') return ownedCueIds.includes(c.id);
            if (activeCueFilter === 'all') return true;
            return c.tier === activeCueFilter;
        });

        box.innerHTML = list.map(c => {
            const isOwned = ownedCueIds.includes(c.id);
            const isEq = selectedCue.id === c.id;

            let btnHtml = '';
            if (isEq) {
                btnHtml = `<button class="cue-action-btn active">دیاریکراوە ✓</button>`;
            } else if (isOwned) {
                btnHtml = `<button class="cue-action-btn equip" onclick="Billiard8BP.selectCue('${c.id}')">هەڵبژاردن</button>`;
            } else {
                const icon = c.currency === 'diamonds'
                    ? '<i class="fa-solid fa-gem" style="color:#38bdf8;"></i>'
                    : '<i class="fa-solid fa-coins" style="color:#ffd000;"></i>';
                btnHtml = `<button class="cue-action-btn buy" onclick="Billiard8BP.selectCue('${c.id}')">${icon} ${fmtNum(c.price)}</button>`;
            }

            return `
                <div class="royal-cue-card ${isEq ? 'equipped' : ''}">
                    <i class="fa-solid fa-crown cue-card-watermark"></i>
                    <div class="cue-card-title">${c.name}</div>
                    <div class="cue-card-middle">
                        ${buildCueCardDiv(c)}
                        <div class="cue-stats-col">
                            <div class="cue-stat-line" title="هێز (Force)">
                                <span class="cue-stat-ico">⚡</span>
                                <div class="cue-stat-segs">${renderStatSegments(c.force)}</div>
                            </div>
                            <div class="cue-stat-line" title="نیشانە (Aim)">
                                <span class="cue-stat-ico">🎯</span>
                                <div class="cue-stat-segs">${renderStatSegments(c.aim)}</div>
                            </div>
                            <div class="cue-stat-line" title="سوڕان (Spin)">
                                <span class="cue-stat-ico">🔴</span>
                                <div class="cue-stat-segs">${renderStatSegments(c.spin)}</div>
                            </div>
                        </div>
                    </div>
                    ${btnHtml}
                </div>
            `;
        }).join('');

        byId('cueModal').classList.add('open');
    }

    function selectCue(id) {
        const cue = CUE_STICKS.find(c => c.id === id);
        if (!cue) return;

        if (!ownedCueIds.includes(cue.id)) {
            if (window.YariWallet) {
                const ok = cue.currency === 'diamonds'
                    ? YariWallet.spendDiamonds(cue.price)
                    : YariWallet.spendGold(cue.price);
                if (!ok) {
                    alert(cue.currency === 'diamonds' ? 'ئەڵماسی پێویستت نییە بۆ کڕینی ئەم دارە!' : 'گۆڵدی پێویستت نییە بۆ کڕینی ئەم دارە!');
                    YariWallet.openStore(cue.currency);
                    return;
                }
            }
            ownedCueIds.push(cue.id);
            localStorage.setItem('yk_owned_cues', JSON.stringify(ownedCueIds));
        }

        selectedCue = cue;
        localStorage.setItem('yk_equipped_cue', cue.id);
        openCueModal();
    }

    function openLobby() {
        if (matchActive && gameMode === 'online' && roomRef) { try { roomRef.remove(); } catch (e) {} }
        cleanupOnline();
        matchActive = false;
        turnDeadline = 0;
        botAimAnim = null;
        byId('resultModal').classList.remove('open');
        byId('matchmakingModal').classList.remove('open');
        renderLobbyCarousel();
        byId('lobbyModal').classList.add('open');
    }

    function rematch() {
        byId('resultModal').classList.remove('open');
        if (gameMode === 'online') startOnlineMatch();
        else startBotMatch();
    }

    function toggleSound() {
        soundOn = !soundOn;
        byId('soundToggleBtn').innerText = soundOn ? '🔊 دەنگ: کراوەیە' : '🔇 دەنگ: بێدەنگە';
    }

    // لووپی سەرەکی: فیزیا ٢٤٠ هێرتز، جووڵەی بینراو ٦٠ هێرتز، وێنەکێشان بە خێرایی شاشە (60/90/120 FPS)
    const VIS_TICK_MS = 1000 / 60;
    let physLastTs = 0;
    let physAcc = 0;
    let visAcc = 0;
    function loop120FPS(ts) {
        if (typeof ts !== 'number') ts = performance.now();
        if (!physLastTs) physLastTs = ts;
        const dtMs = Math.min(100, ts - physLastTs);
        physLastTs = ts;

        visAcc += dtMs;
        let v = 0;
        while (visAcc >= VIS_TICK_MS && v < 4) { stepVisual(); visAcc -= VIS_TICK_MS; v++; }
        if (v === 4) visAcc = 0;

        if (isMoving) {
            physAcc += dtMs / 1000;
            let n = 0;
            while (physAcc >= PHYS_DT && n < 40 && isMoving) { physicsTick(PHYS_DT); physAcc -= PHYS_DT; n++; }
            if (n === 40) physAcc = 0;
        } else {
            physAcc = 0;
        }

        drawScene();
        requestAnimationFrame(loop120FPS);
    }

    window.Billiard8BP = {
        selectTable,
        startOnlineMatch,
        startBotMatch,
        openPrivateRoom,
        fallbackToRival,
        cancelMatchmaking,
        openLobby,
        rematch,
        toggleSound,
        sendCheer,
        openQuickChat,
        sendQuickChat,
        openChat,
        closeChat,
        sendChat,
        sendChatInput,
        toggleMic,
        toggleOpponentAudio,
        filterCues,
        openCueModal,
        selectCue,
        openPauseMenu: () => byId('pauseModal').classList.add('open'),
        openSpinModal: () => byId('spinModal').classList.add('open'),
        resetSpin,
        // ناوەکانی ناو billiard.html (پێشتر بوونیان نەبوو و دوگمەکان کاریان نەدەکرد)
        startOnline: () => startOnlineMatch(),
        startPrivate: () => openPrivateRoom(),
        startBot: () => startBotMatch(),
        openSpin: () => byId('spinModal').classList.add('open'),
        openPause: () => byId('pauseModal').classList.add('open')
    };

    window.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.overscrollBehavior = 'none';
        document.body.style.overscrollBehavior = 'none';

        document.addEventListener('touchstart', (e) => {
            if (e.target.closest('button, a, input, select, .table-city-card, .royal-cue-card, .cue-tab-pill, .modal-card, #tablesCarousel, #cueListContainer')) {
                return;
            }
            const t = e.touches[0];
            if (t && (t.clientX < 35 || t.clientX > window.innerWidth - 35)) {
                e.preventDefault();
            }
        }, { passive: false });

        document.addEventListener('touchmove', (e) => {
            if (!e.target.closest('.modal-card, #tablesCarousel, #cueListContainer')) {
                e.preventDefault();
            }
        }, { passive: false });

        // کاتێک لۆبی دادەخرێت یاری دەست پێدەکات: لە مۆبایلی ستووندا شاشەی یاری ئاسۆیی دەبێت
        const stageRoot = document.querySelector('.pool-stage-root');
        const lobbyEl = byId('lobbyModal');
        const syncStageMode = () => {
            if (!stageRoot || !lobbyEl) return;
            stageRoot.classList.toggle('in-game', !lobbyEl.classList.contains('open'));
            requestAnimationFrame(resizeCanvas);
        };
        if (lobbyEl) new MutationObserver(syncStageMode).observe(lobbyEl, { attributes: true, attributeFilter: ['class'] });
        syncStageMode();

        resizeCanvas();
        setupHorizontalRack();
        renderLobbyCarousel();
        renderPocketedSlots('p1BallSlots', null);
        renderPocketedSlots('p2BallSlots', null);
        requestAnimationFrame(loop120FPS);
    });
})();s