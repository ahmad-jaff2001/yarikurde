// ============================================================================
// YARI KURDI - HELO (هەڵۆ) v2 — Canvas 2D، بێ PixiJS
// فڕین بە نێوان ستوونەکاندا • خۆر، 2× و ئاگر • پێشبڕکێی ئۆنڵاینی ٢ تا ٤ یاریزان
// هەمان ڕێڕەو بۆ هەمووان (seed) • باڵندەی یاریزانانی تر بە زیندوویی • مایک و چات
// ============================================================================
(function () {
    'use strict';

    const DUMMY = document.createElement('div');
    const byId = (id) => document.getElementById(id) || DUMMY;
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const fmt = (n) => (Number(n) || 0).toLocaleString('en-US');
    const SPEED = () => (window.__hlFast > 0 ? window.__hlFast : 1);   // تەنها بۆ تاقیکردنەوە

    // =========================================================================
    // ١. ڕێکخستنەکانی یاری (یەکەی جیهان: بەرزیی شاشە = ٧٦٠)
    // =========================================================================
    const H = 760;
    const GROUND_H = 64;
    const GROUND_Y = H - GROUND_H;
    const PW = 62;                 // پانیی ستوون
    const CAP_H = 16;              // بەرزیی پشتێنەی سوور
    const CAP_EXT = 5;
    const SPACING = 228;           // دووری نێوان دوو ستوون
    const GAP_START = 214;         // بۆشایی نێوان ستوونی سەرەوە و خوارەوە (پێشتر ١٩٢ بوو)
    const GAP_MIN = 180;           // کەمترین بۆشایی (پێشتر ١٤٦ بوو)
    const GAP_SHRINK = 0.5;        // بۆ هەر ستوونێک
    const GRAVITY = 1380;
    const FLAP_V = -415;
    const MAX_FALL = 580;
    const BIRD_R = 14;             // بازنەی پێکدادان (بچووکتر لە وێنەکە بۆ ئاسانی)
    const SPEED0 = 150, SPEED_MAX = 205;
    const FIRE_TIME = 3.2;
    const SUNS_PER_FIRE = 15;
    const MULT_PILLARS = 6;
    const STEP = 1 / 120;
    const DEFAULT_AVATAR = 'images.png/controller.png';
    const STAKES = [0, 500, 2500, 10000];
    const CHAT_EMOJIS = ['😂', '😎', '🔥', '👏', '😮', '😡', '🤝', '❤️', '🦅', '👑'];
    const CHAT_PHRASES = ['سڵاو 👋', 'ئامادەم!', 'جارێکی تر؟', 'دەتبەمەوە 😏', 'پیرۆزە 🎉', 'بەختت باشە 🍀', 'زۆر خێرا بوو!', 'سوپاس 🙏'];
    const PRAISE = { 5: 'باشە!', 10: 'سەرکەوتن!', 15: 'بەهێزی!', 20: 'نایاب!', 30: 'شاهانە!', 40: 'هەڵۆی زاگرۆس!', 50: 'ئەفسانەیی!' };

    const SKINS = [
        { id: 'golden', name: 'هەڵۆی زاگرۆس', price: 0, body: '#8a5a2b', dark: '#5e3a17', belly: '#d4a15f', wing: '#6b4220', tail: '#1fa34a', tail2: '#5fd17e', scarf: '#d62828', beak: '#f5b301' },
        { id: 'fire', name: 'هەڵۆی ئاگرین', price: 30, body: '#b4361b', dark: '#7a1f0e', belly: '#f6b26b', wing: '#8f2a12', tail: '#f59e0b', tail2: '#fde047', scarf: '#fde047', beak: '#fbbf24' },
        { id: 'night', name: 'هەڵۆی شەو', price: 60, body: '#2b3a78', dark: '#18214a', belly: '#9fb4ff', wing: '#1e2a5c', tail: '#38bdf8', tail2: '#a5f3fc', scarf: '#e0f2fe', beak: '#cbd5e1' },
        { id: 'kurd', name: 'هەڵۆی کوردستان', price: 100, body: '#f8fafc', dark: '#cbd5e1', belly: '#ffffff', wing: '#dc2626', tail: '#16a34a', tail2: '#4ade80', scarf: '#facc15', beak: '#f59e0b' }
    ];

    // =========================================================================
    // ٢. پاشەکەوتی ناوخۆیی
    // =========================================================================
    const LS = {
        get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
        set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
    };
    const store = {
        coins: parseInt(LS.get('halo_coins', '0'), 10) || 0,
        best: parseInt(LS.get('halo_best', '0'), 10) || 0,
        games: parseInt(LS.get('halo_games', '0'), 10) || 0,
        skins: (() => { try { const a = JSON.parse(LS.get('halo_skins', '["golden"]')); return Array.isArray(a) ? a : ['golden']; } catch (e) { return ['golden']; } })(),
        skin: LS.get('halo_selected', 'golden'),
        sound: LS.get('halo_sound', 'on') !== 'off',
        streak: (() => { try { return JSON.parse(LS.get('halo_streak', 'null')) || { day: '', n: 0 }; } catch (e) { return { day: '', n: 0 }; } })(),
        gift: LS.get('halo_gift_day', '')
    };
    if (!SKINS.some((s) => s.id === store.skin)) store.skin = 'golden';
    function saveStore() {
        LS.set('halo_coins', store.coins);
        LS.set('halo_best', store.best);
        LS.set('halo_games', store.games);
        LS.set('halo_skins', JSON.stringify(store.skins));
        LS.set('halo_selected', store.skin);
        LS.set('halo_sound', store.sound ? 'on' : 'off');
        LS.set('halo_streak', JSON.stringify(store.streak));
        LS.set('halo_gift_day', store.gift);
    }
    const dayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    function touchStreak() {
        const today = dayKey();
        if (store.streak.day === today) return;
        const y = new Date(); y.setDate(y.getDate() - 1);
        store.streak = { day: today, n: store.streak.day === dayKey(y) ? store.streak.n + 1 : 1 };
    }
    function currentStreak() {
        const y = new Date(); y.setDate(y.getDate() - 1);
        return store.streak.day === dayKey() || store.streak.day === dayKey(y) ? store.streak.n : 0;
    }

    function getMe() {
        if (window.YariOnline && YariOnline.getPlayer) return YariOnline.getPlayer();
        let uid = LS.get('yk_player_uid', '');
        if (!uid) { uid = 'yk_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); LS.set('yk_player_uid', uid); }
        return { uid, name: LS.get('yk_player_name', 'یاریزان'), avatar: LS.get('yk_player_avatar', DEFAULT_AVATAR) };
    }
    function safeAvatar(src) {
        const s = String(src || '');
        if (/^(https:\/\/|data:image\/|images\.png\/|\.\/|[\w-]+\/)/i.test(s) && !/^javascript:/i.test(s)) return s;
        return DEFAULT_AVATAR;
    }

    // =========================================================================
    // ٣. ڕێڕەوی یاری (بەپێی seed هەمان شت بۆ هەموو یاریزانێک)
    // =========================================================================
    function mulberry32(a) {
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    const gapFor = (i) => Math.max(GAP_MIN, GAP_START - i * GAP_SHRINK);
    // خێرایی بەپێی دووری (نەک خاڵ) تا هەموو یاریزانێک لە هەمان کاتدا لە هەمان شوێن بن
    const speedAt = (d) => Math.min(SPEED_MAX, SPEED0 + (Math.max(0, d) / SPACING) * 1.15);

    function makeCourse(seed, startX) {
        const rnd = mulberry32(seed >>> 0);
        const pillars = [];
        function gen(i) {
            const gap = gapFor(i);
            const minC = 88 + gap / 2, maxC = GROUND_Y - 74 - gap / 2;
            const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd(), r6 = rnd(), r7 = rnd();
            const prev = i ? pillars[i - 1].c : (minC + maxC) / 2;
            let c = minC + r1 * (maxC - minC);
            c = clamp(c, prev - 205, prev + 205);
            // لە سەرەتادا گۆڕانکاری کەمترە
            if (i < 4) c = lerp(prev, c, 0.55);
            const moving = i >= 28 && r2 < 0.3;
            return {
                i, x: startX + i * SPACING, c, gap,
                amp: moving ? 18 + r3 * 18 : 0, ph: r4 * Math.PI * 2, f: 0.45 + r5 * 0.35,
                sun: r6 < 0.82, mid: r7 < 0.34, star: i % 14 === 9, broken: false, passed: false
            };
        }
        return {
            seed,
            at(i) { while (pillars.length <= i) pillars.push(gen(pillars.length)); return pillars[i]; },
            list: pillars
        };
    }
    function pillarC(p, t) { return p.amp ? p.c + Math.sin(p.ph + t * p.f * Math.PI * 2) * p.amp : p.c; }

    // =========================================================================
    // ٤. وێنەکان: هەموو شتێک یەکجار لەسەر canvas ی شاراوە دەکێشرێت (خێرا)
    // =========================================================================
    const cv = byId('hlCanvas');
    const ctx = cv.getContext ? cv.getContext('2d') : null;
    let K = 1;          // پیکسڵ بۆ هەر یەکەیەک
    let VW = 400;       // پانیی جیهان بە یەکە
    let BX = 100;       // شوێنی هەڵۆ لەسەر شاشە
    let dpr = 1;
    const art = { sky: null, clouds: [], far: null, near: null, ground: null, body: null, cap: null, sun: null, star: null, birds: {} };
    const FAR_W = 1000, NEAR_W = 760, GROUND_TW = 240;

    function mk(wu, hu) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.ceil(wu * K));
        c.height = Math.max(1, Math.ceil(hu * K));
        const g = c.getContext('2d');
        g.scale(K, K);
        return { c, g };
    }
    function hash(i, k) { return (((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1; }

    function buildSky() {
        const { c, g } = mk(VW, H);
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, '#1b2250');
        gr.addColorStop(0.45, '#26346d');
        gr.addColorStop(0.8, '#34478a');
        gr.addColorStop(1, '#3a4f93');
        g.fillStyle = gr;
        g.fillRect(0, 0, VW, H);
        // ڕووناکیی نەرمی ناوەڕاست
        const v = g.createRadialGradient(VW * 0.45, H * 0.55, 30, VW * 0.45, H * 0.55, H * 0.7);
        v.addColorStop(0, 'rgba(120,140,220,0.10)');
        v.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = v;
        g.fillRect(0, 0, VW, H);
        for (let i = 0; i < 70; i++) {
            g.fillStyle = `rgba(255,255,255,${0.08 + hash(i, 1) * 0.25})`;
            g.beginPath(); g.arc(hash(i, 2) * VW, hash(i, 3) * H * 0.6, 0.6 + hash(i, 4) * 0.9, 0, Math.PI * 2); g.fill();
        }
        // مانگ
        const mx = VW * 0.74, my = H * 0.105;
        const glow = g.createRadialGradient(mx, my, 10, mx, my, 95);
        glow.addColorStop(0, 'rgba(255,226,140,0.22)');
        glow.addColorStop(1, 'rgba(255,226,140,0)');
        g.fillStyle = glow;
        g.fillRect(mx - 100, my - 100, 200, 200);
        g.fillStyle = '#c9b45e';
        g.beginPath(); g.ellipse(mx, my, 21, 26, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.10)';
        g.beginPath(); g.ellipse(mx - 6, my - 7, 8, 10, 0, 0, Math.PI * 2); g.fill();
        art.sky = c;
    }

    function buildClouds() {
        art.clouds = [0, 1, 2].map((v) => {
            const w = 170 + v * 30, h = 56;
            const { c, g } = mk(w, h);
            const blobs = [[0.18, 0.6, 0.18, 0.32], [0.38, 0.45, 0.24, 0.42], [0.6, 0.55, 0.22, 0.36], [0.8, 0.62, 0.16, 0.28]];
            blobs.forEach(([x, y, rx, ry], k) => {
                g.fillStyle = k % 2 ? 'rgba(120,126,150,0.55)' : 'rgba(104,110,136,0.6)';
                g.beginPath(); g.ellipse(x * w, y * h, rx * w, ry * h, 0, 0, Math.PI * 2); g.fill();
            });
            g.fillStyle = 'rgba(170,176,200,0.18)';
            g.beginPath(); g.ellipse(w * 0.42, h * 0.35, w * 0.2, h * 0.16, 0, 0, Math.PI * 2); g.fill();
            return c;
        });
    }

    function buildMountains(tw, hgt, color, snow, seed, count) {
        const { c, g } = mk(tw, hgt);
        const peaks = [];
        for (let i = 0; i < count; i++) {
            const x = (i + hash(i, seed) * 0.6) * (tw / count);
            const h = hgt * (0.45 + hash(i, seed + 1) * 0.55);
            const w = 80 + hash(i, seed + 2) * 70;
            peaks.push({ x, h, w });
        }
        const draw = (ox) => peaks.forEach((p) => {
            const x = p.x + ox;
            g.fillStyle = color;
            g.beginPath();
            g.moveTo(x - p.w, hgt);
            g.quadraticCurveTo(x - p.w * 0.35, hgt - p.h * 0.55, x, hgt - p.h);
            g.quadraticCurveTo(x + p.w * 0.35, hgt - p.h * 0.55, x + p.w, hgt);
            g.closePath();
            g.fill();
            // بەفری لووتکە
            g.fillStyle = snow;
            g.beginPath();
            g.moveTo(x, hgt - p.h);
            g.lineTo(x - p.w * 0.13, hgt - p.h + p.h * 0.12);
            g.lineTo(x - p.w * 0.04, hgt - p.h + p.h * 0.09);
            g.lineTo(x + p.w * 0.03, hgt - p.h + p.h * 0.13);
            g.lineTo(x + p.w * 0.12, hgt - p.h + p.h * 0.1);
            g.closePath();
            g.fill();
        });
        draw(-tw); draw(0); draw(tw);
        return c;
    }

    function buildGround() {
        const { c, g } = mk(GROUND_TW, GROUND_H);
        const gr = g.createLinearGradient(0, 0, 0, GROUND_H);
        gr.addColorStop(0, '#173d1f');
        gr.addColorStop(1, '#0a1f0f');
        g.fillStyle = gr;
        g.fillRect(0, 0, GROUND_TW, GROUND_H);
        g.fillStyle = '#2f8f40';
        g.fillRect(0, 0, GROUND_TW, 3);
        g.fillStyle = 'rgba(47,143,64,0.35)';
        g.fillRect(0, 3, GROUND_TW, 2);
        const cols = ['#e36b5b', '#f2c14e', '#9b7be0', '#f08a4b', '#e86fa0'];
        for (let i = 0; i < 16; i++) {
            const x = (i + 0.5) * (GROUND_TW / 16) + (hash(i, 7) - 0.5) * 8;
            const y = 13 + hash(i, 8) * 30;
            const col = cols[Math.floor(hash(i, 9) * cols.length)];
            const r = 2.6 + hash(i, 10) * 1.2;
            g.fillStyle = col;
            for (let k = 0; k < 5; k++) {
                const a = (k / 5) * Math.PI * 2;
                g.beginPath(); g.arc(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r * 0.62, 0, Math.PI * 2); g.fill();
            }
            g.fillStyle = '#fff3b0';
            g.beginPath(); g.arc(x, y, r * 0.42, 0, Math.PI * 2); g.fill();
        }
        return c;
    }

    function buildPillar() {
        {
            const { c, g } = mk(PW, H);
            const gr = g.createLinearGradient(0, 0, PW, 0);
            gr.addColorStop(0, '#4a2a10');
            gr.addColorStop(0.18, '#8a5427');
            gr.addColorStop(0.42, '#c98e4f');
            gr.addColorStop(0.58, '#b47a3e');
            gr.addColorStop(0.85, '#7a4720');
            gr.addColorStop(1, '#3e220c');
            g.fillStyle = gr;
            g.fillRect(0, 0, PW, H);
            // ڕیشاڵی دار
            for (let i = 0; i < 9; i++) {
                const x = 6 + hash(i, 21) * (PW - 12);
                g.strokeStyle = `rgba(60,30,10,${0.12 + hash(i, 22) * 0.12})`;
                g.lineWidth = 0.8 + hash(i, 23);
                g.beginPath();
                g.moveTo(x, 0);
                for (let y = 0; y <= H; y += 40) g.lineTo(x + Math.sin(y * 0.02 + i) * 1.6, y);
                g.stroke();
            }
            art.body = c;
        }
        {
            const w = PW + CAP_EXT * 2;
            const { c, g } = mk(w, CAP_H);
            g.fillStyle = '#c8102e';
            g.fillRect(0, 0, w, CAP_H);
            g.fillStyle = '#f2c12e';
            g.fillRect(0, 0, w, 3);
            g.fillRect(0, CAP_H - 3, w, 3);
            g.fillStyle = 'rgba(0,0,0,0.18)';
            g.fillRect(0, CAP_H - 1, w, 1);
            // خۆری کوردستان لە ناوەڕاست
            const cx = w / 2, cy = CAP_H / 2;
            g.fillStyle = '#f7c531';
            for (let k = 0; k < 12; k++) {
                const a = (k / 12) * Math.PI * 2;
                g.beginPath();
                g.moveTo(cx + Math.cos(a) * 2.2, cy + Math.sin(a) * 2.2);
                g.lineTo(cx + Math.cos(a + 0.13) * 5.2, cy + Math.sin(a + 0.13) * 5.2);
                g.lineTo(cx + Math.cos(a - 0.13) * 5.2, cy + Math.sin(a - 0.13) * 5.2);
                g.closePath(); g.fill();
            }
            g.beginPath(); g.arc(cx, cy, 2.6, 0, Math.PI * 2); g.fill();
            art.cap = c;
        }
    }

    function buildItems() {
        {
            const { c, g } = mk(40, 40);
            const gl = g.createRadialGradient(20, 20, 2, 20, 20, 19);
            gl.addColorStop(0, 'rgba(255,214,80,0.55)');
            gl.addColorStop(1, 'rgba(255,214,80,0)');
            g.fillStyle = gl;
            g.fillRect(0, 0, 40, 40);
            const core = g.createRadialGradient(18, 17, 1, 20, 20, 8.5);
            core.addColorStop(0, '#fff6c2');
            core.addColorStop(1, '#f2b705');
            g.fillStyle = core;
            g.beginPath(); g.arc(20, 20, 8, 0, Math.PI * 2); g.fill();
            art.sun = c;
        }
        {
            const { c, g } = mk(48, 48);
            const gl = g.createRadialGradient(24, 24, 3, 24, 24, 23);
            gl.addColorStop(0, 'rgba(192,132,252,0.6)');
            gl.addColorStop(1, 'rgba(192,132,252,0)');
            g.fillStyle = gl;
            g.fillRect(0, 0, 48, 48);
            g.fillStyle = '#a855f7';
            g.strokeStyle = '#fde68a';
            g.lineWidth = 2;
            g.beginPath();
            for (let k = 0; k < 10; k++) {
                const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
                const r = k % 2 ? 7 : 15;
                g.lineTo(24 + Math.cos(a) * r, 24 + Math.sin(a) * r);
            }
            g.closePath(); g.fill(); g.stroke();
            g.fillStyle = '#fff';
            g.font = '900 10px Vazirmatn, Arial, sans-serif';
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText('2×', 24, 25);
            art.star = c;
        }
    }

    // هەڵۆ: ٣ وێنەی باڵ (سەرەوە، ناوەڕاست، خوارەوە)
    const BIRD_W = 70, BIRD_H = 58, BIRD_AX = 36, BIRD_AY = 30;
    function drawWing(g, sk, ang, back) {
        g.save();
        g.translate(-3, -1);
        g.rotate(ang);
        g.fillStyle = back ? sk.dark : sk.wing;
        g.beginPath();
        g.moveTo(4, 0);
        g.quadraticCurveTo(-6, -12, -24, -9);
        g.lineTo(-19, -4);
        g.lineTo(-26, -2);
        g.lineTo(-19, 2);
        g.lineTo(-23, 6);
        g.quadraticCurveTo(-8, 9, 4, 4);
        g.closePath();
        g.fill();
        if (!back) {
            g.strokeStyle = 'rgba(255,255,255,0.18)';
            g.lineWidth = 1.2;
            g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(-10, -5, -20, -5); g.stroke();
        }
        g.restore();
    }
    function drawBird(g, sk, frame) {
        const angs = [-0.95, -0.2, 0.6];
        const a = angs[frame];
        // کلک
        g.fillStyle = sk.tail;
        g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(-26, -10, -34, -9); g.quadraticCurveTo(-27, -2, -14, 4); g.fill();
        g.beginPath(); g.moveTo(-13, 3); g.quadraticCurveTo(-28, 1, -36, 4); g.quadraticCurveTo(-26, 8, -13, 7); g.fill();
        g.fillStyle = sk.tail2;
        g.beginPath(); g.moveTo(-13, 6); g.quadraticCurveTo(-25, 11, -32, 15); g.quadraticCurveTo(-22, 14, -12, 9); g.fill();
        drawWing(g, sk, a * 0.8 - 0.15, true);
        // لاشە
        const bg = g.createRadialGradient(-2, -6, 3, 0, 2, 22);
        bg.addColorStop(0, sk.body);
        bg.addColorStop(1, sk.dark);
        g.fillStyle = bg;
        g.beginPath(); g.ellipse(0, 2, 19, 16.5, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = sk.belly;
        g.globalAlpha = 0.85;
        g.beginPath(); g.ellipse(5, 9, 10, 7.5, -0.2, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
        // سنگی سوور
        g.fillStyle = sk.scarf;
        g.beginPath(); g.ellipse(7, 5, 4.5, 7, 0.35, 0, Math.PI * 2); g.fill();
        // چاو
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(9, -6, 6.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#111827';
        g.beginPath(); g.arc(10.6, -5.8, 3.4, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(11.6, -7.2, 1.2, 0, Math.PI * 2); g.fill();
        g.strokeStyle = sk.dark;
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(4, -12.5); g.lineTo(14, -11); g.stroke();
        // دەندووک
        g.fillStyle = sk.beak;
        g.beginPath(); g.moveTo(14, -6); g.quadraticCurveTo(25, -7, 28, -1); g.quadraticCurveTo(26, 5, 22, 4); g.quadraticCurveTo(20, 1, 15, 2); g.closePath(); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.beginPath(); g.moveTo(15, 1); g.quadraticCurveTo(21, 1, 23, 4); g.lineTo(16, 3); g.closePath(); g.fill();
        // قاچ
        g.strokeStyle = '#f5b301';
        g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(1, 17); g.lineTo(0, 22); g.moveTo(5, 17); g.lineTo(5, 22); g.stroke();
        drawWing(g, sk, a, false);
    }
    function buildBirds() {
        art.birds = {};
        SKINS.forEach((sk) => {
            art.birds[sk.id] = [0, 1, 2].map((f) => {
                const { c, g } = mk(BIRD_W, BIRD_H);
                g.translate(BIRD_AX, BIRD_AY);
                drawBird(g, sk, f);
                return c;
            });
        });
    }

    function buildArt() {
        buildSky();
        buildClouds();
        art.far = buildMountains(FAR_W, 300, '#2b2a5c', 'rgba(150,156,190,0.75)', 31, 7);
        art.near = buildMountains(NEAR_W, 210, '#221d46', 'rgba(120,122,160,0.6)', 57, 6);
        art.ground = buildGround();
        buildPillar();
        buildItems();
        buildBirds();
    }

    function resize() {
        const host = byId('hlGame');
        const w = Math.max(280, host.clientWidth || window.innerWidth);
        const h = Math.max(400, host.clientHeight || window.innerHeight);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
        cv.style.width = w + 'px';
        cv.style.height = h + 'px';
        K = cv.height / H;
        VW = cv.width / K;
        BX = Math.round(clamp(VW * 0.27, 88, 170));
        buildArt();
    }

    // =========================================================================
    // ٥. دەنگ
    // =========================================================================
    let sfxCtx = null;
    function actx() {
        try {
            if (window.YariSound && YariSound.ctx) return YariSound.ctx();
            const A = window.AudioContext || window.webkitAudioContext;
            if (!A) return null;
            if (!sfxCtx) sfxCtx = new A();
            if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
            return sfxCtx;
        } catch (e) { return null; }
    }
    function tone(c, type, f0, f1, t0, dur, vol) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t0);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
        g.gain.setValueAtTime(vol, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t0); o.stop(t0 + dur + 0.02);
    }
    function sfx(name) {
        if (!store.sound) return;
        if (window.YariSound && YariSound.sfxOn && !YariSound.sfxOn()) return;
        const c = actx();
        if (!c) return;
        try {
            const t = c.currentTime;
            if (name === 'flap') tone(c, 'sine', 300, 520, t, 0.09, 0.07);
            else if (name === 'sun') { tone(c, 'sine', 880, 1320, t, 0.08, 0.08); tone(c, 'sine', 1320, 1760, t + 0.05, 0.08, 0.05); }
            else if (name === 'score') tone(c, 'triangle', 620, 760, t, 0.07, 0.05);
            else if (name === 'star') [660, 880, 1100, 1320].forEach((f, i) => tone(c, 'triangle', f, f, t + i * 0.05, 0.14, 0.07));
            else if (name === 'fire') tone(c, 'sawtooth', 180, 620, t, 0.3, 0.09);
            else if (name === 'smash') tone(c, 'square', 220, 70, t, 0.22, 0.1);
            else if (name === 'hit') { tone(c, 'square', 200, 60, t, 0.25, 0.13); tone(c, 'sine', 120, 40, t, 0.4, 0.12); }
            else if (name === 'count') tone(c, 'sine', 560, 560, t, 0.12, 0.08);
            else if (name === 'go') tone(c, 'sine', 840, 840, t, 0.2, 0.09);
            else if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(c, 'triangle', f, f, t + i * 0.09, 0.3, 0.12));
            else if (name === 'msg') tone(c, 'sine', 880, 1320, t, 0.08, 0.07);
        } catch (e) {}
    }
    function vibrate(ms) {
        if (window.YariSound && YariSound.vibrate) YariSound.vibrate(ms);
        else if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
    }

    // =========================================================================
    // ٦. دۆخی یاری و فیزیا (هەنگاوی جێگیر ١/١٢٠ چرکە بۆ هەموو شاشەیەک)
    // =========================================================================
    let mode = 'idle';            // idle | solo | online
    let phase = 'menu';           // menu | count | play | dead | spect | over | pause
    let course = null;
    let T = 0, D = 0, countT = 0;
    let score = 0, runSuns = 0, multLeft = 0, fireCharge = 0, fireProg = 0;
    let shake = 0, overAt = 0;
    const bird = { y: 300, vy: 0, alive: true, rot: 0, flapT: 1, wing: 0, fireT: 0, skin: 'golden' };
    let items = [], fx = [], texts = [];
    let nextItemPillar = 0;
    let ghosts = {};              // کورسی ← باڵندەی یاریزانێکی تر

    function resetWorld(seed) {
        course = makeCourse(seed, BX + 300);
        T = 0; D = 0;
        score = 0; runSuns = 0; multLeft = 0; fireCharge = 0; fireProg = 0;
        bird.y = H * 0.42; bird.vy = 0; bird.alive = true; bird.rot = 0; bird.flapT = 1; bird.fireT = 0;
        bird.skin = store.skin;
        items = []; fx = []; texts = [];
        nextItemPillar = 0;
        shake = 0;
        updateHud();
    }

    function spawnItemsFor(p) {
        if (p.sun && !p.star) items.push({ kind: 'sun', pillar: p, x: p.x + PW / 2, dy: 0, got: false });
        const next = course.at(p.i + 1);
        const midX = p.x + PW + (SPACING - PW) / 2;
        if (p.star) items.push({ kind: 'star', between: [p, next], x: midX, t: 0.5, got: false });
        else if (p.mid) {
            for (let k = 0; k < 3; k++) {
                const t = 0.28 + k * 0.22;
                items.push({ kind: 'sun', between: [p, next], x: p.x + PW + (SPACING - PW) * t, t, arc: -Math.sin(t * Math.PI) * 26, got: false });
            }
        }
    }
    function itemY(it) {
        if (it.pillar) return pillarC(it.pillar, T) + it.dy;
        const [a, b] = it.between;
        return lerp(pillarC(a, T), pillarC(b, T), it.t) + (it.arc || 0);
    }

    function flap() {
        if (phase !== 'play' || !bird.alive) return;
        bird.vy = FLAP_V;
        bird.flapT = 0;
        sfx('flap');
    }
    function useFire() {
        if (phase !== 'play' || !bird.alive || bird.fireT > 0 || fireCharge <= 0) return;
        fireCharge--;
        bird.fireT = FIRE_TIME;
        addText(BX + 10, bird.y - 46, 'ئاگری نەورۆز! 🔥', '#fb923c', 22);
        sfx('fire');
        vibrate(30);
        updateHud();
    }

    function addText(x, y, text, col, size, sticky) {
        texts.push({ x, y, text, col, size: size || 15, life: 1, vy: sticky ? -8 : -34, sticky: !!sticky });
    }
    function burst(x, y, col, n, spd, kind) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2;
            const v = (0.4 + Math.random()) * (spd || 120);
            fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 1, decay: 1.2 + Math.random(), col, r: kind === 'feather' ? 4 + Math.random() * 3 : 1.6 + Math.random() * 2.4, kind: kind || 'dot', rot: Math.random() * 6 });
        }
    }

    function die() {
        if (!bird.alive) return;
        bird.alive = false;
        bird.vy = -160;
        shake = 0.35;
        burst(BX, bird.y, SKINS.find((s) => s.id === bird.skin).body, 12, 150, 'feather');
        burst(BX, bird.y, '#ffffff', 10, 180);
        sfx('hit');
        vibrate([40, 30, 60]);
        setTimeout(updateHud, 0);
        if (mode === 'online') { phase = 'spect'; onlineDied(); }
        else { phase = 'dead'; overAt = performance.now() + 950; }
    }

    function circleRect(cx, cy, r, x0, y0, x1, y1) {
        const nx = clamp(cx, x0, x1), ny = clamp(cy, y0, y1);
        const dx = cx - nx, dy = cy - ny;
        return dx * dx + dy * dy < r * r;
    }

    function step(dt) {
        if (phase === 'count') {
            countT -= dt;
            bird.y = H * 0.42 + Math.sin(performance.now() / 260) * 9;
            bird.flapT += dt;
            const n = Math.ceil(countT);
            const el = byId('hlCount');
            if (countT > 0 && el.dataset.n !== String(n)) { el.dataset.n = String(n); el.textContent = String(n); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); sfx('count'); }
            if (countT <= 0) { el.classList.remove('pop'); el.dataset.n = ''; el.textContent = ''; phase = 'play'; bird.vy = FLAP_V * 0.6; sfx('go'); }
            stepFx(dt);
            return;
        }
        if (phase === 'wait') { bird.y = H * 0.42 + Math.sin(performance.now() / 260) * 9; bird.flapT += dt; stepFx(dt); return; }
        const moving = phase === 'play' || phase === 'spect';
        if (moving) {
            T += dt;
            D += speedAt(D) * dt;
        }
        if (phase !== 'play' && phase !== 'dead' && phase !== 'spect') { stepFx(dt); return; }
        // هەڵۆ
        bird.flapT += dt;
        bird.vy = Math.min(MAX_FALL, bird.vy + GRAVITY * dt);
        bird.y += bird.vy * dt;
        const targetRot = bird.alive ? clamp(bird.vy / 520, -0.42, 1.0) : 1.45;
        bird.rot += (targetRot - bird.rot) * Math.min(1, dt * (bird.alive ? 12 : 6));
        if (bird.y < 14) { bird.y = 14; if (bird.vy < 0) bird.vy = 0; }
        if (bird.y + BIRD_R >= GROUND_Y) {
            bird.y = GROUND_Y - BIRD_R;
            if (bird.alive) die();
            bird.vy = 0;
        }
        if (bird.fireT > 0) {
            bird.fireT = Math.max(0, bird.fireT - dt);
            if (Math.random() < 0.6) fx.push({ x: BX - 18, y: bird.y + (Math.random() - 0.5) * 12, vx: -60 - Math.random() * 60, vy: (Math.random() - 0.5) * 30, life: 1, decay: 2.4, col: Math.random() < 0.5 ? '#fb923c' : '#fde047', r: 3 + Math.random() * 3, kind: 'dot' });
        }
        // ستوونەکان
        while (course.at(nextItemPillar).x < D + VW + 160) { spawnItemsFor(course.at(nextItemPillar)); nextItemPillar++; }
        const first = Math.max(0, Math.floor((D + BX - course.at(0).x - SPACING) / SPACING));
        for (let i = first; i < first + 3; i++) {
            const p = course.at(i);
            const sx = p.x - D;
            if (sx > BX + 60) break;
            const c = pillarC(p, T);
            const top = c - p.gap / 2, bot = c + p.gap / 2;
            if (bird.alive && !p.broken) {
                const r = BIRD_R;
                const hit = circleRect(BX, bird.y, r, sx, -1000, sx + PW, top) || circleRect(BX, bird.y, r, sx - CAP_EXT, top - CAP_H, sx + PW + CAP_EXT, top) ||
                    circleRect(BX, bird.y, r, sx, bot, sx + PW, GROUND_Y) || circleRect(BX, bird.y, r, sx - CAP_EXT, bot, sx + PW + CAP_EXT, bot + CAP_H);
                if (hit) {
                    if (bird.fireT > 0) {
                        p.broken = true;
                        score += 1;
                        shake = 0.18;
                        burst(sx + PW / 2, bird.y, '#c98e4f', 18, 200);
                        burst(sx + PW / 2, bird.y, '#fb923c', 14, 160);
                        addText(sx + PW / 2, bird.y - 30, '+1 🔥', '#fde047', 17);
                        sfx('smash');
                        vibrate(20);
                    } else {
                        die();
                    }
                }
            }
            if (!p.passed && sx + PW < BX - 6) {
                p.passed = true;
                if (bird.alive) {
                    const gain = multLeft > 0 ? 2 : 1;
                    if (multLeft > 0) multLeft--;
                    const before = score;
                    score += gain;
                    sfx('score');
                    const el = byId('hlScore');
                    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
                    for (const m of Object.keys(PRAISE)) if (before < +m && score >= +m) addText(VW / 2, H * 0.47, PRAISE[m], '#fcd34d', 26, true);
                    if (score >= 75 && Math.floor(before / 25) < Math.floor(score / 25)) addText(VW / 2, H * 0.47, 'ئەفسانەیی!', '#fcd34d', 26, true);
                    if (mode === 'online') sendLive(true);
                    updateHud();
                }
            }
        }
        // خۆر و ئەستێرە
        for (let k = items.length - 1; k >= 0; k--) {
            const it = items[k];
            const sx = it.x - D;
            if (sx < -60) { items.splice(k, 1); continue; }
            if (it.got || !bird.alive) continue;
            const y = itemY(it);
            if (Math.abs(sx - BX) < 26 && Math.abs(y - bird.y) < 28) {
                it.got = true;
                items.splice(k, 1);
                if (it.kind === 'sun') {
                    runSuns++;
                    if (fireCharge < 3) {
                        fireProg += 1 / SUNS_PER_FIRE;
                        if (fireProg >= 1) { fireProg -= 1; fireCharge++; addText(BX, bird.y - 40, 'ئاگر ئامادەیە 🔥', '#fb923c', 15); }
                    }
                    addText(sx, y - 16, '+1 ☀', '#fde047', 14);
                    burst(sx, y, '#fde047', 7, 90);
                    sfx('sun');
                } else {
                    multLeft = MULT_PILLARS;
                    addText(VW / 2, H * 0.33, '2× خاڵ!', '#fde047', 24, true);
                    burst(sx, y, '#c084fc', 16, 150);
                    sfx('star');
                }
                updateHud();
            }
        }
        if (mode === 'online') liveTick();
        stepFx(dt);
    }

    function stepFx(dt) {
        if (shake > 0) shake = Math.max(0, shake - dt);
        for (let k = fx.length - 1; k >= 0; k--) {
            const p = fx[k];
            p.x += p.vx * dt; p.y += p.vy * dt;
            p.vy += (p.kind === 'feather' ? 120 : 260) * dt;
            if (p.kind === 'feather') { p.vx *= 0.97; p.rot += dt * 4; }
            p.life -= p.decay * dt;
            if (p.life <= 0) fx.splice(k, 1);
        }
        for (let k = texts.length - 1; k >= 0; k--) {
            const t = texts[k];
            t.y += t.vy * dt;
            t.life -= dt * (t.sticky ? 0.75 : 1.4);
            if (t.life <= 0) texts.splice(k, 1);
        }
        for (const s in ghosts) {
            const g = ghosts[s];
            g.y += (g.ty - g.y) * Math.min(1, dt * 10);
        }
    }

    // =========================================================================
    // ٧. کێشانی هەموو چوارچێوەیەک
    // =========================================================================
    const CLOUDS = [
        { x: 0.05, y: 0.03, v: 0, s: 1, sp: 6 }, { x: 0.45, y: 0.06, v: 1, s: 1.1, sp: 4 }, { x: 0.75, y: 0.12, v: 2, s: 0.9, sp: 7 },
        { x: 0.25, y: 0.15, v: 1, s: 0.8, sp: 5 }, { x: 0.9, y: 0.02, v: 0, s: 1.2, sp: 3 }
    ];
    const FLOCK = [{ x: 0.3, y: 0.12 }, { x: 0.82, y: 0.24 }, { x: 0.45, y: 0.29 }];
    let clock = 0;

    function drawTiled(img, wUnits, offset, y, hUnits) {
        let x = -(offset % wUnits);
        if (x > 0) x -= wUnits;
        for (; x < VW; x += wUnits) ctx.drawImage(img, x, y, wUnits + 0.6, hUnits);   // ٠٫٦ بۆ ئەوەی هێڵی جیاکەرەوە دەرنەکەوێت
    }
    function drawBirdAt(skin, x, y, rot, frame, alpha, scale) {
        const imgs = art.birds[skin] || art.birds.golden;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(rot);
        const s = scale || 1;
        ctx.drawImage(imgs[frame], -BIRD_AX * s, -BIRD_AY * s, BIRD_W * s, BIRD_H * s);
        ctx.restore();
    }
    function wingFrame(flapT, t) {
        if (flapT < 0.05) return 2;
        if (flapT < 0.1) return 1;
        if (flapT < 0.16) return 0;
        const ph = (t * 7) % 3;
        return ph < 1 ? 0 : ph < 2 ? 1 : 2;
    }

    function render(now) {
        if (!ctx || !art.sky) return;
        clock = now / 1000;
        const sh = shake > 0 ? shake * 14 : 0;
        const ox = sh ? (Math.random() - 0.5) * sh : 0, oy = sh ? (Math.random() - 0.5) * sh : 0;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(art.sky, 0, 0);
        ctx.setTransform(K, 0, 0, K, ox * K, oy * K);
        // هەور و باڵندەی دوور
        CLOUDS.forEach((c) => {
            const w = 170 * c.s * 1.2;
            let x = ((c.x * (VW + 260) - clock * c.sp - D * 0.02) % (VW + 260));
            if (x < 0) x += VW + 260;
            ctx.drawImage(art.clouds[c.v], x - 220, c.y * H, w, 56 * c.s);
        });
        ctx.strokeStyle = 'rgba(20,26,60,0.85)';
        ctx.lineWidth = 1.6;
        FLOCK.forEach((b, i) => {
            let x = (b.x * (VW + 80) - clock * (8 + i * 3)) % (VW + 80);
            if (x < 0) x += VW + 80;
            const y = b.y * H + Math.sin(clock * 1.3 + i) * 4;
            const f = Math.sin(clock * 6 + i * 2) * 2.5;
            ctx.beginPath(); ctx.moveTo(x - 7, y - 2 - f); ctx.quadraticCurveTo(x - 3, y - 3, x, y); ctx.quadraticCurveTo(x + 3, y - 3, x + 7, y - 2 - f); ctx.stroke();
        });
        // چیاکان
        drawTiled(art.far, FAR_W, D * 0.1, GROUND_Y - 300 + 6, 300);
        drawTiled(art.near, NEAR_W, D * 0.25, GROUND_Y - 210 + 4, 210);
        // ستوونەکان
        if (course) {
            const first = Math.max(0, Math.floor((D - course.at(0).x - PW - CAP_EXT) / SPACING));
            for (let i = first; ; i++) {
                const p = course.at(i);
                const sx = p.x - D;
                if (sx > VW + 10) break;
                if (sx + PW + CAP_EXT < -10 || p.broken) continue;
                const c = pillarC(p, T);
                const top = c - p.gap / 2, bot = c + p.gap / 2;
                const tb = Math.max(0, top - CAP_H);
                if (tb > 0) ctx.drawImage(art.body, 0, 0, art.body.width, Math.min(art.body.height, tb * K), sx, 0, PW, tb);
                ctx.drawImage(art.cap, sx - CAP_EXT, top - CAP_H, PW + CAP_EXT * 2, CAP_H);
                const bb = GROUND_Y - (bot + CAP_H);
                if (bb > 0) ctx.drawImage(art.body, 0, 0, art.body.width, Math.min(art.body.height, bb * K), sx, bot + CAP_H, PW, bb);
                ctx.drawImage(art.cap, sx - CAP_EXT, bot, PW + CAP_EXT * 2, CAP_H);
            }
        }
        // خۆر و ئەستێرە
        for (const it of items) {
            const sx = it.x - D;
            if (sx < -30 || sx > VW + 30) continue;
            const y = itemY(it) + Math.sin(clock * 3 + it.x * 0.01) * 3;
            if (it.kind === 'sun') ctx.drawImage(art.sun, sx - 20, y - 20, 40, 40);
            else {
                ctx.save(); ctx.translate(sx, y); ctx.rotate(Math.sin(clock * 2) * 0.25);
                const s = 1 + Math.sin(clock * 5) * 0.06;
                ctx.drawImage(art.star, -24 * s, -24 * s, 48 * s, 48 * s);
                ctx.restore();
            }
        }
        // زەوی
        drawTiled(art.ground, GROUND_TW, D, GROUND_Y, GROUND_H);
        // باڵندەی یاریزانەکانی تر
        let gi = 0;
        for (const s in ghosts) {
            const g = ghosts[s];
            if (!g.on) continue;
            gi++;
            const gx = BX - 10 - gi * 8 + (g.a ? 0 : -((D - g.deadD) || 0));
            const tagY = gi % 2 ? g.y - 42 : g.y + 26;
            if (gx < -40) continue;
            const fr = g.a ? Math.floor((clock * 7 + gi) % 3) : 1;
            if (g.talk) { ctx.strokeStyle = 'rgba(56,189,248,0.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(gx, g.y, 24 + Math.sin(clock * 14) * 2, 0, Math.PI * 2); ctx.stroke(); }
            drawBirdAt(g.skin, gx, g.y, g.a ? clamp(g.vy / 520, -0.4, 1) : 1.4, fr, g.a ? 0.5 : 0.3, 0.92);
            ctx.save();
            ctx.font = '800 11px Vazirmatn, sans-serif';
            ctx.textAlign = 'center';
            const tw = Math.min(90, ctx.measureText(g.name).width + 12);
            ctx.globalAlpha = g.a ? 0.85 : 0.45;
            ctx.fillStyle = 'rgba(8,12,34,0.7)';
            ctx.beginPath(); ctx.roundRect ? ctx.roundRect(gx - tw / 2, tagY, tw, 16, 8) : ctx.rect(gx - tw / 2, tagY, tw, 16); ctx.fill();
            ctx.fillStyle = '#e0e7ff';
            ctx.direction = 'rtl';
            ctx.fillText(g.name.length > 12 ? g.name.slice(0, 11) + '…' : g.name, gx, tagY + 12);
            ctx.restore();
            if (g.bubble && g.bubble.until > now) drawBubble(gx, g.y - 54, g.bubble.text);
        }
        // هەڵۆی من
        if (phase !== 'menu' || mode !== 'idle') {
            if (bird.fireT > 0) {
                const r = 30 + Math.sin(clock * 20) * 3;
                const gl = ctx.createRadialGradient(BX, bird.y, 6, BX, bird.y, r);
                gl.addColorStop(0, 'rgba(253,224,71,0.45)');
                gl.addColorStop(1, 'rgba(249,115,22,0)');
                ctx.fillStyle = gl;
                ctx.beginPath(); ctx.arc(BX, bird.y, r, 0, Math.PI * 2); ctx.fill();
            }
            const bx = mode === 'online' && !bird.alive && onl ? BX - (D - (onl.myDeadD || D)) : BX;
            const showMe = !(mode === 'online' && onl && onl.race && !onl.race.seats.includes(mySeat));
            if (showMe && bx > -40) drawBirdAt(bird.skin, bx, bird.y, bird.rot, bird.alive ? wingFrame(bird.flapT, clock) : 1, 1, 1);
            if (myBubble && myBubble.until > now) drawBubble(bx, bird.y - 40, myBubble.text);
        }
        // گەردیلەکان
        for (const p of fx) {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.col;
            if (p.kind === 'feather') {
                ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
        // نووسینەکان
        for (const t of texts) {
            ctx.save();
            ctx.globalAlpha = clamp(t.life * 1.6, 0, 1);
            ctx.font = `900 ${t.size}px Vazirmatn, sans-serif`;
            ctx.textAlign = 'center';
            ctx.direction = /[\u0600-\u06FF]/.test(t.text) ? 'rtl' : 'ltr';
            ctx.lineWidth = t.sticky ? 5 : 3.5;
            ctx.strokeStyle = 'rgba(20,10,40,0.85)';
            ctx.strokeText(t.text, t.x, t.y);
            ctx.fillStyle = t.col;
            ctx.fillText(t.text, t.x, t.y);
            ctx.restore();
        }
    }
    function drawBubble(x, y, text) {
        ctx.save();
        const big = isEmojiOnly(text);
        ctx.font = big ? '26px sans-serif' : '800 12px Vazirmatn, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';
        if (!big) {
            const w = Math.min(150, ctx.measureText(text).width + 16);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 11, w, 22, 11) : ctx.rect(x - w / 2, y - 11, w, 22); ctx.fill();
            ctx.fillStyle = '#0f172a';
        }
        ctx.fillText(text, x, y + 1);
        ctx.restore();
    }

    let last = 0, acc = 0, running = false;
    function loop(now) {
        requestAnimationFrame(loop);
        if (!running) { last = now; return; }
        const dt = Math.min(0.1, (now - last) / 1000 || 0);
        last = now;
        if (phase !== 'pause') {
            acc += dt;
            let n = 0;
            while (acc >= STEP && n < 16) { step(STEP); acc -= STEP; n++; }
            if (n >= 16) acc = 0;
        }
        if (phase === 'dead' && overAt && now > overAt) { overAt = 0; showSoloResult(); }
        render(now);
    }

    // =========================================================================
    // ٨. HUD و لۆبی و پەنجەرەکان
    // =========================================================================
    function openSheet(id) { byId(id).classList.add('open'); }
    function closeSheet(id) { byId(id).classList.remove('open'); }
    let toastTimer = 0;
    function toast(msg, ms = 2000) {
        const el = byId(byId('hlGame').classList.contains('open') ? 'hlToast' : 'lbToast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), ms);
    }

    function updateHud() {
        byId('hlCoins').textContent = fmt(store.coins + runSuns);
        byId('hlBest').textContent = fmt(Math.max(store.best, mode === 'solo' ? score : 0));
        byId('hlScore').textContent = String(score);
        byId('hlMult').style.display = multLeft > 0 ? '' : 'none';
        const fb = byId('hlFireBtn');
        fb.style.setProperty('--p', (fireCharge >= 3 ? 1 : fireProg).toFixed(3));
        fb.classList.toggle('ready', fireCharge > 0 && bird.fireT <= 0);
        fb.classList.toggle('burning', bird.fireT > 0);
        fb.style.visibility = bird.alive && (phase === 'play' || phase === 'count' || phase === 'pause' || phase === 'menu') ? '' : 'hidden';
        byId('hlFireN').textContent = String(fireCharge);
        const g = byId('hlGame');
        g.classList.toggle('online', mode === 'online');
        byId('hlPause').innerHTML = mode === 'online' ? '<svg><use href="#i-exit"/></svg>' : '<svg><use href="#i-pause"/></svg>';
    }

    function renderLobby() {
        byId('lbBest').textContent = fmt(store.best);
        byId('lbGames').textContent = fmt(store.games);
        byId('lbStreak').textContent = String(currentStreak());
        byId('lbSuns').textContent = fmt(store.coins);
        byId('lbGiftDot').style.display = store.gift === dayKey() ? 'none' : '';
        byId('lbSound').classList.toggle('off', !store.sound);
        loadRank();
    }

    // ڕیزبەندی جیهانی (١٠٠ باشترین)
    let boardCache = null;
    function loadRank(cb) {
        if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.database) { byId('lbRank').textContent = '—'; return; }
        try {
            firebase.database().ref('leaderboard/halo').orderByChild('score').limitToLast(100).once('value').then((snap) => {
                const v = snap.val() || {};
                const me = getMe();
                const list = Object.keys(v).map((k) => ({ uid: k, ...v[k] })).filter((u) => u && typeof u.score === 'number').sort((a, b) => b.score - a.score);
                boardCache = list;
                const idx = list.findIndex((u) => u.uid === me.uid);
                byId('lbRank').textContent = idx >= 0 ? '#' + (idx + 1) : (store.best > 0 ? '#100+' : '—');
                byId('lbRankSub').textContent = idx >= 0 ? `لە نێو ${fmt(list.length)} باشترین یاریزان` : 'بۆ چوونە ناو ١٠٠ باشترینەکە بفڕە!';
                if (cb) cb(list);
            }).catch(() => {});
        } catch (e) {}
    }
    function openBoard() {
        const box = byId('hlBoardList');
        box.textContent = '';
        const fill = (list) => {
            box.textContent = '';
            if (!list || !list.length) { const e = document.createElement('div'); e.className = 'hl-empty'; e.textContent = 'هێشتا کەس تۆمار نەکراوە — یەکەم کەس بە!'; box.appendChild(e); return; }
            const me = getMe();
            list.slice(0, 30).forEach((u, i) => {
                const row = document.createElement('div');
                row.className = 'hl-brow' + (u.uid === me.uid ? ' me' : '');
                const r = document.createElement('b'); r.textContent = i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1);
                const img = document.createElement('img'); img.src = safeAvatar(u.avatar); img.alt = '';
                img.onerror = () => { img.src = DEFAULT_AVATAR; };
                const n = document.createElement('span'); n.textContent = String(u.name || 'یاریزان').slice(0, 24);
                const s = document.createElement('em'); s.textContent = fmt(u.score);
                row.append(r, img, n, s);
                box.appendChild(row);
            });
        };
        if (boardCache) fill(boardCache);
        else { const e = document.createElement('div'); e.className = 'hl-empty'; e.textContent = 'بارکردن...'; box.appendChild(e); }
        loadRank(fill);
        openSheet('hlBoard');
    }

    function openShop() {
        const box = byId('hlShopGrid');
        box.textContent = '';
        byId('hlShopSuns').textContent = fmt(store.coins);
        let owned = {};
        try { owned = JSON.parse(LS.get('yk_bazaar_owned', '{}')) || {}; } catch (e) {}
        if (Object.keys(owned).some((k) => k.includes('halo'))) SKINS.forEach((s) => { if (!store.skins.includes(s.id)) store.skins.push(s.id); });
        SKINS.forEach((s) => {
            const card = document.createElement('button');
            card.type = 'button';
            const have = store.skins.includes(s.id);
            card.className = 'hl-skin' + (store.skin === s.id ? ' active' : '');
            const img = document.createElement('img');
            img.alt = '';
            try { img.src = art.birds[s.id][1].toDataURL(); } catch (e) {}
            const nm = document.createElement('b'); nm.textContent = s.name;
            const tag = document.createElement('span');
            tag.textContent = store.skin === s.id ? 'هەڵبژێردراوە ✓' : have ? 'هەڵبژاردن' : `${s.price} ☀`;
            card.append(img, nm, tag);
            card.onclick = () => {
                if (store.skins.includes(s.id)) store.skin = s.id;
                else if (store.coins >= s.price) { store.coins -= s.price; store.skins.push(s.id); store.skin = s.id; sfx('star'); }
                else { toast(`پێویستت بە ${s.price} خۆرە ☀ — بفڕە و کۆیان بکەرەوە`); return; }
                bird.skin = store.skin;
                saveStore();
                openShop();
                renderLobby();
            };
            box.appendChild(card);
        });
        openSheet('hlShop');
    }

    function claimGift() {
        if (store.gift === dayKey()) { toast('دیاریی ئەمڕۆت وەرگرتووە — سبەی وەرە 🎁'); return; }
        const amount = 20 + Math.min(30, currentStreak() * 5);
        store.gift = dayKey();
        store.coins += amount;
        saveStore();
        renderLobby();
        sfx('star');
        toast(`🎁 دیاریی ڕۆژانە: +${amount} ☀`);
    }
    function toggleSound() {
        store.sound = !store.sound;
        saveStore();
        renderLobby();
        if (store.sound) sfx('sun');
    }

    // =========================================================================
    // ٩. یاری تاکەکەسی
    // =========================================================================
    function showGame() {
        byId('hlLobby').classList.add('hidden');
        byId('hlGame').classList.add('open');
        resize();
        running = true;
        ['hlOver', 'hlPauseSheet'].forEach(closeSheet);
    }
    function startSolo() {
        if (mode === 'online') cleanupOnline(true);
        mode = 'solo';
        showGame();
        resetWorld((Math.random() * 2 ** 31) >>> 0);
        startCountdown(3);
    }
    function startCountdown(sec) {
        phase = 'count';
        countT = sec;
        const el = byId('hlCount');
        el.dataset.n = '';
        updateHud();
    }
    function showSoloResult() {
        phase = 'over';
        store.coins += runSuns;
        store.games++;
        touchStreak();
        const newBest = score > store.best;
        if (newBest) store.best = score;
        saveStore();
        const earned = runSuns;
        runSuns = 0;
        updateHud();
        if (score > 0 && window.YariOnline && YariOnline.submitScore) { try { YariOnline.submitScore('halo', score); } catch (e) {} }
        recordStats(false, score);
        byId('hlOverTitle').textContent = newBest ? 'ڕیکۆردی نوێ! 🏆' : 'یاری کۆتایی هات';
        byId('hlOverScore').textContent = String(score);
        byId('hlOverBest').textContent = fmt(store.best);
        byId('hlOverSuns').textContent = '+' + fmt(earned);
        byId('hlOverBox').classList.toggle('record', newBest);
        byId('hlOverBtns').style.display = 'flex';
        byId('hlOverOnline').style.display = 'none';
        if (newBest) sfx('win');
        openSheet('hlOver');
    }
    let pausedFrom = '';
    function pauseOrLeave() {
        if (mode === 'online') { openSheet('hlLeave'); return; }
        if (phase !== 'play' && phase !== 'count') return;
        pausedFrom = phase;
        phase = 'pause';
        openSheet('hlPauseSheet');
    }
    function resume() {
        closeSheet('hlPauseSheet');
        if (phase !== 'pause') return;
        if (pausedFrom === 'play') { startCountdown(2); } else { phase = pausedFrom || 'count'; }
    }
    function toLobby() {
        if (mode === 'online') cleanupOnline(true);
        mode = 'idle';
        phase = 'menu';
        running = false;
        ghosts = {};
        ['hlOver', 'hlPauseSheet', 'hlLeave', 'hlChat'].forEach(closeSheet);
        byId('hlGame').classList.remove('open');
        byId('hlLobby').classList.remove('hidden');
        renderLobby();
    }

    function recordStats(won, sc) {
        try {
            if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.database) return;
            const uid = getMe().uid;
            const ref = firebase.database().ref(`players/${uid}`);
            ref.child('gamesPlayed').transaction((c) => (c || 0) + 1);
            if (won) ref.child('gamesWon').transaction((c) => (c || 0) + 1);
            ref.child('xp').transaction((c) => (c || 0) + (won ? 50 : Math.min(30, 5 + Math.floor((sc || 0) / 5))));
            ref.child('stats/halo').transaction((c) => {
                const o = c || {};
                return { played: (o.played || 0) + 1, won: (o.won || 0) + (won ? 1 : 0), best: Math.max(o.best || 0, sc || 0) };
            });
        } catch (e) {}
    }

    // =========================================================================
    // ١٠. مایک (WebRTC) — هەمان مەکینەی ژووری دەنگی و ئۆکەی، بە کورسی
    //   • بێدەنگکردن یەکسەرە (track.enabled) و پەیوەندی نابڕێت
    //   • Opus بە FEC و RED، بافەری لەرزین ١٢٠ms
    //   • پەیوەندیی لاواز خۆکارانە دووبارە دەبێتەوە، دوای دوو هەوڵ لە ڕێگەی TURN
    //   • دوای ٦٠ چرکە بێدەنگی، مایکەکە بە تەواوی ئازاد دەکرێت
    // نیشانەدان: <ژوور>/rtc/<بۆ>/<لە> ، rtcC ، rtcA ، rtcD ، rtcR ، mic/<کورسی>
    // =========================================================================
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
    const isInAppBrowser = () => /FBAN|FBAV|Instagram|Telegram|Snapchat|WhatsApp|Line\/|MicroMessenger/i.test(navigator.userAgent || '');

    const VX = {
        raw: null, track: null, meter: null, ctx: null, micOn: false, offSince: 0,
        tx: {}, rx: {}, fails: {}, rxTs: {}, loud: {}, streams: {}, offs: [],
        muteAll: false, muted: new Set(), base: null,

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
        me() { return String(mySeat); },
        // ئەو کورسییانەی دەبێت دەنگیان بۆ بنێرین: مرۆڤ، ئامادە، جگە لە من
        present() {
            const out = [];
            if (!onl) return out;
            Object.keys(onl.people).forEach((s) => { if (Number(s) !== mySeat && !onl.gone[s]) out.push(String(s)); });
            return out;
        },

        async ensureMic() {
            if (this.hasMic()) return true;
            if (isInAppBrowser() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { openSheet('hlMicHelp'); byId('hlMicHelpText').textContent = 'ئەم براوزەرە ڕێگە بە مایک نادات. لە سەرەوە دوگمەی ••• دابگرە و «Open in browser» هەڵبژێرە (Chrome یان Safari).'; return false; }
            let st = null;
            try {
                try {
                    st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: { ideal: true }, noiseSuppression: { ideal: true }, autoGainControl: { ideal: true }, channelCount: { ideal: 1 } } });
                } catch (e) {
                    if (e && (e.name === 'OverconstrainedError' || e.name === 'TypeError')) st = await navigator.mediaDevices.getUserMedia({ audio: true });
                    else throw e;
                }
            } catch (e) {
                openSheet('hlMicHelp');
                byId('hlMicHelpText').textContent = 'ڕێگە بە مایکرۆفۆن بدە: لە تەنیشت ناونیشانی ماڵپەڕ دەست لە 🔒 بدە، Microphone بکە بە Allow، پاشان پەڕەکە نوێ بکەرەوە.';
                return false;
            }
            if (!onl) { st.getTracks().forEach((t) => t.stop()); return false; }
            this.raw = st;
            this.track = st.getAudioTracks()[0];
            try { this.track.contentHint = 'speech'; } catch (e) {}
            this.track.enabled = this.micOn;
            this.track.onended = () => {
                if (this.raw !== st) return;
                this.raw = null; this.track = null; this.meter = null;
                if (this.micOn) { this.micOn = false; setMicFlag(false); toast('مایکرۆفۆن ڕاگیرا — دووبارە دەستی لێبدە'); updateVoiceUI(); }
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
            if (!onl || !window.RTCPeerConnection) return;
            this.base = ykDB.ref(onl.base);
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
                const prev = onl ? onl.mic || {} : {};
                if (onl) onl.mic = f;
                if (!first) for (let s = 0; s < 4; s++) if (s !== mySeat && f[s] === true && prev[s] !== true) toast(`🎤 ${nameOf(s)} مایکەکەی کردەوە`, 1500);
                first = false;
                updateVoiceUI();
            };
            micRef.on('value', onMic);
            this.offs.push(() => micRef.off('value', onMic));
            this.base.child('mic/' + me).onDisconnect().remove();
        },
        stop() {
            this.micOn = false;
            this.releaseMic();
            Object.keys(this.rx).forEach((s) => this.closeRx(s));
            this.offs.forEach((f) => { try { f(); } catch (e) {} });
            this.offs = [];
            this.base = null;
            this.fails = {}; this.rxTs = {}; this.loud = {};
            document.querySelectorAll('audio[id^="hl-audio-"]').forEach((a) => { a.srcObject = null; a.remove(); });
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
                let el = document.getElementById('hl-audio-' + from);
                if (!el) {
                    el = document.createElement('audio');
                    el.id = 'hl-audio-' + from;
                    el.autoplay = true;
                    el.setAttribute('playsinline', '');
                    el.style.display = 'none';
                    document.body.appendChild(el);
                }
                el.srcObject = stream;
                el.muted = this.muteAll || this.muted.has(Number(from));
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
                const el = document.getElementById('hl-audio-' + from);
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
            if (!onl) return;
            Object.keys(onl.people).forEach((s) => {
                const on = now - (this.loud[s] || 0) < 450 && !(s !== this.me() && (this.muteAll || this.muted.has(Number(s))));
                document.querySelectorAll(`[data-seat="${s}"]`).forEach((el) => { if (el.classList.contains('speaking') !== on) el.classList.toggle('speaking', on); });
                if (ghosts[s]) ghosts[s].talk = on;
            });
        }
    };
    setInterval(() => VX.watchdog(), 4000);
    setInterval(() => VX.levelsTick(), 150);

    function unlockAudio() {
        if (VX.ctx && VX.ctx.state === 'suspended') VX.ctx.resume().catch(() => {});
        document.querySelectorAll('audio[id^="hl-audio-"]').forEach((a) => { if (a.paused) a.play().catch(() => {}); });
    }
    document.addEventListener('touchstart', unlockAudio, { passive: true });
    document.addEventListener('click', unlockAudio);

    function setMicFlag(on) {
        if (!onl || !VX.base) return;
        VX.base.child('mic/' + mySeat).set(!!on).catch(() => {});
    }
    async function toggleMic() {
        if (mode !== 'online' || !onl) { toast('🎤 مایک تەنها لە پێشبڕکێی ئۆنڵایندا کار دەکات'); return; }
        if (!VX.micOn) {
            const okMic = await VX.ensureMic();
            if (!okMic || !onl) return;
            VX.micOn = true;
            VX.track.enabled = true;
            VX.offSince = 0;
            VX.sync();
            setMicFlag(true);
            toast('🎤 مایکەکەت کرایەوە');
        } else {
            VX.micOn = false;
            if (VX.track) VX.track.enabled = false;
            VX.offSince = Date.now();
            VX.loud[VX.me()] = 0;
            setMicFlag(false);
            toast('🔇 مایکەکەت داخرا');
        }
        updateVoiceUI();
    }
    function toggleSpeaker() {
        VX.muteAll = !VX.muteAll;
        document.querySelectorAll('audio[id^="hl-audio-"]').forEach((a) => {
            const s = Number(a.id.replace('hl-audio-', ''));
            a.muted = VX.muteAll || VX.muted.has(s);
            if (!a.muted) a.play().catch(() => {});
        });
        toast(VX.muteAll ? '🔇 دەنگی یاریزانەکان کپ کرا' : '🔊 دەنگی یاریزانەکان کرایەوە');
        updateVoiceUI();
    }
    function toggleMutePlayer(seat) {
        if (VX.muted.has(seat)) VX.muted.delete(seat); else VX.muted.add(seat);
        const a = document.getElementById('hl-audio-' + seat);
        if (a) a.muted = VX.muteAll || VX.muted.has(seat);
        toast(VX.muted.has(seat) ? `🔇 دەنگی ${nameOf(seat)} کپ کرا` : `🔊 دەنگی ${nameOf(seat)} کرایەوە`);
        updateVoiceUI();
    }
    function updateVoiceUI() {
        const online = mode === 'online' && !!onl;
        document.querySelectorAll('.hl-mic-btn').forEach((mb) => {
            mb.classList.toggle('on', VX.micOn);
            mb.classList.toggle('na', !online);
            mb.innerHTML = `<svg><use href="#i-${VX.micOn ? 'mic' : 'mic-off'}"/></svg>`;
        });
        document.querySelectorAll('.hl-spk-btn').forEach((sb) => {
            sb.classList.toggle('off', VX.muteAll);
            sb.innerHTML = `<svg><use href="#i-${VX.muteAll ? 'vol-x' : 'vol'}"/></svg>`;
        });
        const flags = (onl && onl.mic) || {};
        document.querySelectorAll('[data-seat]').forEach((el) => {
            const s = Number(el.dataset.seat);
            el.classList.toggle('mic-on', online && (s === mySeat ? VX.micOn : flags[s] === true));
            el.classList.toggle('muted', online && s !== mySeat && VX.muted.has(s));
        });
    }

    // =========================================================================
    // ١١. پێشبڕکێی ئۆنڵاین (٢ تا ٤ یاریزان، هەمان ڕێڕەو، باڵندەی زیندوو)
    // rooms/<halo1v1_<گرەو>|halo1v1_private>/<code>/
    //    race: {n, seed, fee, seats, at}      live/<کورسی>: {n, y, v, a, s, d, k, p}
    //    ready/<کورسی>: n     chat     mic     rtc...     players/<uid>
    // =========================================================================
    let onl = null;
    let mySeat = 0;
    // پێشبڕکێی ئۆنڵاین تەنها ١ بەرامبەر ١
    const QUICK_KEY = (fee) => 'halo1v1_' + fee;
    const PRIV_KEY = 'halo1v1_private';
    let myBubble = null;
    let priv = null;
    let session = 0;
    let lastLiveAt = 0;
    const nameOf = (s) => (onl && onl.people[s] && onl.people[s].name) || 'یاریزان';
    function isEmojiOnly(t) { t = String(t || ''); return CHAT_EMOJIS.includes(t) || (t.length <= 2 && !/[؀-ۿA-Za-z0-9]/.test(t)); }
    function later(fn, ms) { const ses = session; return setTimeout(() => { if (ses === session) fn(); }, ms); }

    function beginOnline(info, key, opts = {}) {
        cleanupOnline(false);
        session++;
        mode = 'online';
        mySeat = info.mySeat || 0;
        const me = getMe();
        const people = {};
        (info.players || []).forEach((p) => { if (p && typeof p.seat === 'number') people[p.seat] = { name: p.name || 'یاریزان', avatar: p.avatar, uid: p.uid }; });
        people[mySeat] = { name: me.name, avatar: me.avatar, uid: me.uid };
        const base = `rooms/${key}/${info.roomCode}`;
        onl = {
            key, code: info.roomCode, base, isHost: !!info.isHost, priv: key === PRIV_KEY, fee: opts.fee || 0,
            people, gone: {}, seen: {}, mic: {}, sent: new Set(), joinedAt: Date.now(),
            race: null, ready: {}, paid: false, paidRace: 0, finished: false, left: false, lastCheck: 0, myDeadD: 0
        };
        ghosts = {};
        chatLog.length = 0;
        unread = 0;
        updateChatBadge();
        showGame();
        resetWorld(1);
        phase = 'wait';
        if (window.YariOnline && YariOnline.stopHeartbeatLoops) YariOnline.stopHeartbeatLoops();
        presenceStart();
        chatStart();
        VX.start();
        onl.raceRef = ykDB.ref(base + '/race');
        onl.raceCb = onl.raceRef.on('value', onRace);
        onl.liveRef = ykDB.ref(base + '/live');
        onl.liveCb = (snap) => onLive(snap.key, snap.val());
        onl.liveRef.on('child_added', onl.liveCb);
        onl.liveRef.on('child_changed', onl.liveCb);
        onl.readyRef = ykDB.ref(base + '/ready');
        onl.readyCb = onl.readyRef.on('value', (snap) => { if (onl) { onl.ready = snap.val() || {}; onReadyChange(); } });
        renderChips();
        updateVoiceUI();
        updateHud();
        toast('🎤 بۆ قسەکردن لەگەڵ یاریزانەکان دوگمەی مایک دابگرە', 2600);
        if (onl.isHost) later(() => startRace(1), 1200);
        // ئەگەر دروستکەری ژوور دەستی پێنەکرد، کەسێکی تر دەستی پێدەکات (transaction تەنها یەکێک قبووڵ دەکات)
        later(() => { if (onl && !onl.race) startRace(1); }, 5500 + mySeat * 800);
    }

    function presentSeats() {
        if (!onl) return [];
        return Object.keys(onl.people).map(Number).filter((s) => s === mySeat || !onl.gone[s]).sort((a, b) => a - b);
    }
    function startRace(n) {
        if (!onl) return;
        const seats = presentSeats();
        if (seats.length < 2) { showOnlineResult(true); return; }
        const data = { n, seed: (Math.random() * 2 ** 31) >>> 0, fee: onl.fee, seats: seats.join(''), at: Date.now(), by: mySeat };
        onl.raceRef.transaction((cur) => (cur && cur.n >= n ? undefined : data)).catch(() => {});
    }

    function onRace(snap) {
        const r = snap.val();
        if (!onl || !r || !r.n) return;
        if (onl.race && r.n <= onl.race.n) return;
        onl.race = { n: r.n, seed: r.seed >>> 0, fee: r.fee || 0, seats: String(r.seats || '').split('').map(Number) };
        onl.finished = false;
        onl.myDeadD = 0;
        closeSheet('hlOver');
        const iPlay = onl.race.seats.includes(mySeat);
        onl.paid = false;
        if (iPlay && onl.race.fee > 0 && onl.paidRace !== r.n) {
            onl.paidRace = r.n;
            onl.paid = !!(window.YariWallet && YariWallet.spendGold(onl.race.fee));
            if (!onl.paid) toast('زێڕی پێویستت نییە — ئەم جارە بێ گرەو دەفڕیت');
        }
        ghosts = {};
        onl.race.seats.forEach((s) => {
            if (s === mySeat) return;
            ghosts[s] = { on: true, y: H * 0.42, ty: H * 0.42, vy: 0, a: true, s: 0, d: 0, name: nameOf(s), skin: 'golden', deadD: 0, last: Date.now(), paid: 0 };
        });
        resetWorld(onl.race.seed);
        if (iPlay) startCountdown(3);
        else phase = 'spect';
        lastLiveAt = 0;
        sendLive(true);
        renderChips();
        updateHud();
    }

    function sendLive(force) {
        if (!onl || !onl.race || !window.ykDB) return;
        const now = performance.now();
        if (!force && now - lastLiveAt < 125) return;
        lastLiveAt = now;
        const alive = bird.alive && (phase === 'play' || phase === 'count');
        ykDB.ref(`${onl.base}/live/${mySeat}`).set({
            n: onl.race.n, y: Math.round(bird.y), v: Math.round(bird.vy), a: alive ? 1 : 0,
            s: score, d: Math.round(alive ? D : (onl.myDeadD || D)), k: store.skin, p: onl.paid ? 1 : 0
        }).catch(() => {});
    }
    function liveTick() { sendLive(false); checkRaceEnd(); }

    function onLive(key, v) {
        if (!onl || !v || !onl.race) return;
        const seat = Number(key);
        if (seat === mySeat || v.n !== onl.race.n) return;
        let g = ghosts[seat];
        if (!g) {
            if (!onl.race.seats.includes(seat)) return;
            g = ghosts[seat] = { on: true, y: v.y, ty: v.y, vy: 0, a: true, s: 0, d: 0, name: nameOf(seat), skin: 'golden', deadD: 0, last: Date.now(), paid: 0 };
        }
        g.ty = v.y;
        g.vy = v.v || 0;
        g.s = v.s || 0;
        g.skin = SKINS.some((s) => s.id === v.k) ? v.k : 'golden';
        g.paid = v.p ? 1 : 0;
        g.last = Date.now();
        if (g.a && !v.a && phase !== 'count') {
            g.a = false;
            g.deadD = D;
            g.finalD = v.d || 0;
            if (phase === 'play' || phase === 'spect') toast(`💥 ${g.name} کەوت (${g.s} خاڵ)`, 1600);
        }
        renderChipsSoon();
        checkRaceEnd(true);
    }

    function onlineDied() {
        onl.myDeadD = D;
        sendLive(true);
        byId('hlSpect').classList.add('show');
        byId('hlSpectTxt').textContent = `تۆ ${score} خاڵت هێنا — سەیری ئەوانی تر بکە...`;
        checkRaceEnd(true);
    }

    function standings() {
        const rows = [];
        const now = Date.now();
        for (const s of onl.race.seats) {
            if (s === mySeat) {
                rows.push({ seat: s, s: score, d: bird.alive ? D : (onl.myDeadD || D), alive: bird.alive && phase === 'play', paid: onl.paid ? 1 : 0 });
                continue;
            }
            const g = ghosts[s];
            const stale = !g || now - g.last > 7000 || onl.gone[s];
            rows.push({ seat: s, s: g ? g.s : 0, d: g ? (g.a && !stale ? D : (g.finalD || g.deadD)) : 0, alive: !!(g && g.a && !stale), paid: g ? g.paid : 0 });
        }
        return rows;
    }
    function checkRaceEnd(force) {
        if (!onl || !onl.race || onl.finished || phase === 'count') return;
        const now = Date.now();
        if (!force && now - onl.lastCheck < 250) return;
        onl.lastCheck = now;
        const rows = standings();
        const alive = rows.filter((r) => r.alive);
        const deadBest = Math.max(-1, ...rows.filter((r) => !r.alive).map((r) => r.s));
        // کۆتایی: هەمووان کەوتن، یان تەنها یەک کەس ماوە و خاڵی لە هەمووان زیاترە
        if (alive.length === 0 || (alive.length === 1 && rows.length > 1 && alive[0].s > deadBest)) finishRace(rows);
    }

    function finishRace(rows) {
        if (onl.finished) return;
        onl.finished = true;
        byId('hlSpect').classList.remove('show');
        if (bird.alive && phase === 'play') { onl.myDeadD = D; addText(VW / 2, H * 0.4, 'بردتەوە! 🏆', '#fde047', 30, true); }
        phase = 'over';
        sendLive(true);
        rows.sort((a, b) => (b.s - a.s) || (b.d - a.d));
        const top = rows[0];
        const winners = rows.filter((r) => r.s === top.s && Math.abs(r.d - top.d) < 2);
        const iWon = winners.some((w) => w.seat === mySeat);
        const fee = onl.race.fee;
        const pot = fee * rows.filter((r) => r.paid).length;
        let prize = 0;
        if (iWon && fee > 0 && onl.paid && pot > 0) {
            prize = Math.floor(pot / winners.length);
            if (window.YariWallet) YariWallet.addGold(prize);
        }
        store.coins += runSuns;
        store.games++;
        touchStreak();
        const earned = runSuns;
        runSuns = 0;
        if (score > store.best) store.best = score;
        saveStore();
        if (score > 0 && window.YariOnline && YariOnline.submitScore) { try { YariOnline.submitScore('halo', score); } catch (e) {} }
        recordStats(iWon && rows.length > 1, score);
        onl.result = { rows, winners: winners.map((w) => w.seat), iWon, prize, earned, pot };
        if (iWon) { sfx('win'); vibrate([30, 40, 60]); }
        updateHud();
        later(() => showOnlineResult(false), 900);
    }

    function showOnlineResult(alone) {
        if (!onl) return;
        const r = onl.result;
        byId('hlOverBtns').style.display = 'none';
        byId('hlOverOnline').style.display = 'flex';
        byId('hlOverBox').classList.toggle('record', !!(r && r.iWon));
        const list = byId('hlRaceList');
        list.textContent = '';
        if (alone || !r) {
            byId('hlOverTitle').textContent = 'ڕکابەرەکەت ڕۆیشت';
            byId('hlOverScore').textContent = String(score);
            byId('hlOverBest').textContent = fmt(store.best);
            byId('hlOverSuns').textContent = '+0';
            byId('hlRaceNote').textContent = 'دەتوانیت بەدوای ڕکابەری نوێدا بگەڕێیت.';
            byId('hlReadyBtn').style.display = 'none';
            byId('hlNewMatchBtn').style.display = '';
            openSheet('hlOver');
            return;
        }
        byId('hlOverTitle').textContent = r.iWon ? (r.winners.length > 1 ? 'یەکسان لە پلەی یەکەم 🤝' : 'تۆ بردتەوە! 🏆') : `${nameOf(r.winners[0])} بردییەوە`;
        byId('hlOverScore').textContent = String(score);
        byId('hlOverBest').textContent = fmt(store.best);
        byId('hlOverSuns').textContent = '+' + fmt(r.earned);
        r.rows.forEach((row, i) => {
            const el = document.createElement('div');
            el.className = 'hl-rrow' + (row.seat === mySeat ? ' me' : '') + (r.winners.includes(row.seat) ? ' win' : '');
            el.dataset.seat = String(row.seat);
            const rank = document.createElement('b'); rank.textContent = r.winners.includes(row.seat) ? '👑' : String(i + 1);
            const img = document.createElement('img'); img.alt = ''; img.src = safeAvatar(onl.people[row.seat] && onl.people[row.seat].avatar);
            img.onerror = () => { img.src = DEFAULT_AVATAR; };
            const nm = document.createElement('span'); nm.textContent = row.seat === mySeat ? 'تۆ' : nameOf(row.seat);
            const rd = document.createElement('i'); rd.className = 'rdy'; rd.textContent = '';
            const sc = document.createElement('em'); sc.textContent = String(row.s);
            el.append(rank, img, nm, rd, sc);
            list.appendChild(el);
        });
        byId('hlRaceNote').textContent = r.prize > 0 ? `+${fmt(r.prize)} زێڕ بۆ تۆ 🪙` : (r.pot > 0 && !r.iWon ? `براوە ${fmt(Math.floor(r.pot / r.winners.length))} زێڕی برد` : 'بۆ پێشبڕکێی داهاتوو «دووبارە» دابگرە');
        byId('hlReadyBtn').style.display = '';
        byId('hlReadyBtn').disabled = false;
        byId('hlReadyBtn').textContent = 'دووبارە ↻';
        byId('hlNewMatchBtn').style.display = 'none';
        onReadyChange();
        openSheet('hlOver');
    }

    function setReady() {
        if (!onl || !onl.race) return;
        if (onl.fee > 0 && window.YariWallet && YariWallet.gold < onl.fee) {
            toast(`زێڕی پێویستت نییە (${fmt(onl.fee)})`);
            if (YariWallet.openStore) YariWallet.openStore('gold');
            return;
        }
        ykDB.ref(`${onl.base}/ready/${mySeat}`).set(onl.race.n + 1).catch(() => {});
        byId('hlReadyBtn').disabled = true;
        byId('hlReadyBtn').textContent = 'چاوەڕێی ئەوانی تر...';
    }
    function onReadyChange() {
        if (!onl || !onl.race) return;
        const want = onl.race.n + 1;
        document.querySelectorAll('#hlRaceList .hl-rrow').forEach((el) => {
            const s = el.dataset.seat;
            const rd = el.querySelector('.rdy');
            if (rd) rd.textContent = onl.ready[s] === want ? '✓ ئامادەیە' : (onl.gone[s] ? 'ڕۆیشت' : '');
        });
        renderChipsSoon();
        if (phase !== 'over') return;
        const seats = presentSeats();
        if (seats.length < 2) { if (onl.result) { byId('hlRaceNote').textContent = 'ڕکابەرەکەت ڕۆیشت'; byId('hlReadyBtn').style.display = 'none'; byId('hlNewMatchBtn').style.display = ''; } return; }
        if (seats.every((s) => onl.ready[s] === want) && seats[0] === mySeat) startRace(want);
    }

    // ---------- کارتی یاریزانەکان لە سەرەوەی یاری ----------
    let chipsTimer = 0;
    function renderChipsSoon() { if (!chipsTimer) chipsTimer = setTimeout(() => { chipsTimer = 0; renderChips(); }, 200); }
    function renderChips() {
        const box = byId('hlPlayers');
        if (!onl) { box.textContent = ''; return; }
        const seats = Object.keys(onl.people).map(Number).sort((a, b) => a - b);
        const sig = seats.join(',');
        if (box.dataset.sig !== sig) {
            box.dataset.sig = sig;
            box.textContent = '';
            seats.forEach((s) => {
                const c = document.createElement('button');
                c.type = 'button';
                c.className = 'hl-chip';
                c.dataset.seat = String(s);
                c.onclick = (e) => { e.stopPropagation(); if (s !== mySeat) toggleMutePlayer(s); else toggleMic(); };
                const av = document.createElement('span'); av.className = 'av';
                const img = document.createElement('img'); img.alt = ''; img.src = safeAvatar(onl.people[s].avatar); img.onerror = () => { img.src = DEFAULT_AVATAR; };
                const mic = document.createElement('i'); mic.className = 'micb'; mic.innerHTML = '<svg><use href="#i-mic"/></svg>';
                av.append(img, mic);
                const nm = document.createElement('span'); nm.className = 'nm';
                const sc = document.createElement('b'); sc.className = 'sc';
                c.append(av, nm, sc);
                box.appendChild(c);
            });
        }
        box.querySelectorAll('.hl-chip').forEach((c) => {
            const s = Number(c.dataset.seat);
            const g = ghosts[s];
            c.querySelector('.nm').textContent = s === mySeat ? 'تۆ' : nameOf(s);
            c.querySelector('.sc').textContent = s === mySeat ? String(score) : String(g ? g.s : 0);
            c.classList.toggle('dead', s === mySeat ? !bird.alive : !!(g && !g.a));
            c.classList.toggle('away', !!onl.gone[s]);
        });
        updateVoiceUI();
    }

    // ---------- ئامادەبوون ----------
    function presenceStart() {
        const me = getMe();
        const pref = ykDB.ref(onl.base + '/players/' + me.uid);
        pref.update({ uid: me.uid, name: me.name, avatar: me.avatar, seat: mySeat, online: true, lastSeen: Date.now() }).catch(() => {});
        pref.child('online').onDisconnect().set(false);
        onl.alone = false;
        onl.pres = setInterval(presenceTick, 5000 * Math.min(1, SPEED() * 2));
        presenceTick();
    }
    function presenceTick() {
        if (!onl) return;
        const o = onl;
        const me = getMe();
        ykDB.ref(o.base + '/players/' + me.uid).update({ online: true, lastSeen: Date.now() }).catch(() => {});
        ykDB.ref(o.base + '/players').once('value').then((snap) => {
            if (onl !== o) return;
            const ps = snap.val() || {};
            const now = Date.now();
            const gone = {};
            let others = 0;
            Object.values(ps).forEach((p) => {
                if (!p || p.uid === me.uid || typeof p.seat !== 'number') return;
                const rec = o.seen[p.uid] || { v: undefined, at: now };
                if (rec.v !== p.lastSeen) { rec.v = p.lastSeen; rec.at = now; }
                o.seen[p.uid] = rec;
                if (!o.people[p.seat]) o.people[p.seat] = { name: p.name || 'یاریزان', avatar: p.avatar, uid: p.uid };
                if (p.online === false || now - rec.at > 18000 * SPEED()) gone[p.seat] = true; else others++;
            });
            const changed = JSON.stringify(gone) !== JSON.stringify(o.gone);
            o.gone = gone;
            const alone = others === 0;
            if (alone !== o.alone) {
                o.alone = alone;
                const root = ykDB.ref(o.base);
                if (alone) root.onDisconnect().remove();
                else { root.onDisconnect().cancel(); ykDB.ref(o.base + '/players/' + me.uid + '/online').onDisconnect().set(false); }
            }
            VX.sync();
            if (changed) { renderChips(); onReadyChange(); checkRaceEnd(true); }
        }).catch(() => {});
    }

    // ---------- چات ----------
    const chatLog = [];
    let unread = 0;
    function chatStart() {
        onl.chatRef = ykDB.ref(onl.base + '/chat');
        onl.chatQ = onl.chatRef.limitToLast(30);
        onl.chatCb = onl.chatQ.on('child_added', (snap) => onRemoteChat(snap.key, snap.val()));
    }
    function onRemoteChat(key, m) {
        if (!m || !onl) return;
        const s = Number(m.s);
        const txt = String(m.m || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        if (!txt || !(s >= 0 && s < 4)) return;
        if (chatLog.some((c) => c.key === key)) return;
        const mine = onl.sent.has(key);
        chatLog.push({ seat: s, text: txt, key, name: m.n || nameOf(s) });
        while (chatLog.length > 40) chatLog.shift();
        if (byId('hlChat').classList.contains('open')) renderChatLog();
        if (!mine && s !== mySeat && (m.ts || 0) >= onl.joinedAt - 4000) {
            if (ghosts[s]) ghosts[s].bubble = { text: txt, until: performance.now() + 3200 };
            toast(`${m.n || nameOf(s)}: ${txt}`, 2200);
            sfx('msg');
            if (!byId('hlChat').classList.contains('open')) { unread++; updateChatBadge(); }
        }
    }
    function updateChatBadge() {
        document.querySelectorAll('.hl-chat-badge').forEach((b) => { b.textContent = unread > 9 ? '9+' : String(unread); b.style.display = unread ? '' : 'none'; });
    }
    function renderChatLog() {
        const box = byId('hlChatLog');
        box.textContent = '';
        if (!chatLog.length) { const e = document.createElement('div'); e.className = 'hl-empty'; e.textContent = 'هێشتا پەیام نییە — سڵاوێک بکە 👋'; box.appendChild(e); return; }
        chatLog.forEach((c) => {
            const row = document.createElement('div');
            row.className = 'cl-row' + (c.seat === mySeat ? ' me' : '');
            const n = document.createElement('b'); n.textContent = c.seat === mySeat ? 'تۆ' : c.name;
            const t = document.createElement('span'); t.textContent = c.text;
            row.append(n, t);
            box.appendChild(row);
        });
        box.scrollTop = box.scrollHeight;
    }
    let lastChatAt = 0;
    function sendChat(text) {
        text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        if (!text || !onl) return;
        const now = Date.now();
        if (now - lastChatAt < 900) return;
        lastChatAt = now;
        myBubble = { text, until: performance.now() + 3000 };
        try {
            const ref = onl.chatRef.push();
            onl.sent.add(ref.key);
            ref.set({ s: mySeat, m: text, ts: now, n: getMe().name.slice(0, 24) });
        } catch (e) {}
        byId('hlEmojiTray').classList.remove('open');
    }
    let chatBuilt = false;
    function openChat() {
        if (!onl) return;
        if (!chatBuilt) {
            chatBuilt = true;
            const em = byId('hlChatEmojis'), ph = byId('hlChatPhrases');
            CHAT_EMOJIS.forEach((e) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ce'; b.textContent = e; b.onclick = () => { sendChat(e); closeSheet('hlChat'); }; em.appendChild(b); });
            CHAT_PHRASES.forEach((p) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cp'; b.textContent = p; b.onclick = () => { sendChat(p); closeSheet('hlChat'); }; ph.appendChild(b); });
        }
        unread = 0;
        updateChatBadge();
        renderChatLog();
        openSheet('hlChat');
    }
    function sendInput() {
        const inp = byId('hlChatInput');
        const v = inp.value;
        inp.value = '';
        sendChat(v);
        renderChatLog();
    }
    function toggleTray(e) {
        if (e) e.stopPropagation();
        const t = byId('hlEmojiTray');
        if (!t.dataset.built) {
            t.dataset.built = '1';
            CHAT_EMOJIS.slice(0, 8).forEach((em) => {
                const b = document.createElement('button');
                b.type = 'button'; b.textContent = em;
                b.onpointerdown = (ev) => ev.stopPropagation();
                b.onclick = (ev) => { ev.stopPropagation(); sendChat(em); };
                t.appendChild(b);
            });
        }
        t.classList.toggle('open');
    }

    // ---------- دەرچوون ----------
    function cleanupOnline(leaveRoom) {
        if (!onl) return;
        const o = onl;
        session++;
        VX.stop();
        try { o.raceRef.off('value', o.raceCb); } catch (e) {}
        try { o.liveRef.off('child_added', o.liveCb); o.liveRef.off('child_changed', o.liveCb); } catch (e) {}
        try { o.readyRef.off('value', o.readyCb); } catch (e) {}
        try { if (o.chatQ) o.chatQ.off('child_added', o.chatCb); } catch (e) {}
        clearInterval(o.pres);
        onl = null;
        ghosts = {};
        byId('hlPlayers').textContent = '';
        byId('hlPlayers').dataset.sig = '';
        byId('hlSpect').classList.remove('show');
        byId('hlEmojiTray').classList.remove('open');
        if (leaveRoom) leaveRoomDb(o);
    }
    async function leaveRoomDb(o) {
        const me = getMe();
        try {
            const pref = ykDB.ref(o.base + '/players/' + me.uid);
            pref.child('online').onDisconnect().cancel();
            ykDB.ref(o.base).onDisconnect().cancel();
            await pref.update({ online: false, lastSeen: Date.now() });
            if (o.race) await ykDB.ref(`${o.base}/live/${mySeat}`).update({ a: 0 });
            const snap = await ykDB.ref(o.base + '/players').once('value');
            const ps = snap.val() || {};
            const others = Object.values(ps).filter((p) => p && p.uid !== me.uid && p.online !== false);
            if (!others.length) await ykDB.ref(o.base).remove();
        } catch (e) {}
        if (window.YariOnline) { try { YariOnline.leaveRoom(); } catch (e) {} }
    }
    function leaveOnline() {
        closeSheet('hlLeave');
        toLobby();
    }

    // ---------- دەستپێکردنی ئۆنڵاین ----------
    let stake = Number(LS.get('halo_stake', '0'));
    if (!STAKES.includes(stake)) stake = 0;
    function renderOnlineSheet() {
        document.querySelectorAll('[data-stake]').forEach((b) => b.classList.toggle('active', Number(b.dataset.stake) === stake));
        byId('hlPot').textContent = stake ? `هەریەکەتان ${fmt(stake)} زێڕ دادەنێن، براوە ${fmt(stake * 2)} دەبات` : 'بێ گرەو — تەنها بۆ خۆشی و ڕیکۆرد';
    }
    function setStake(v) { if (STAKES.includes(v)) { stake = v; LS.set('halo_stake', v); renderOnlineSheet(); } }
    function openOnline() { renderOnlineSheet(); openSheet('hlOnline'); }
    function hasGold(fee) {
        if (!fee || !window.YariWallet) return true;
        if (YariWallet.gold >= fee) return true;
        toast(`زێڕی پێویستت نییە (${fmt(fee)})`);
        if (YariWallet.openStore) YariWallet.openStore('gold');
        return false;
    }
    function quickOnline() {
        if (!window.YariOnline || !window.ykDB) { toast('پەیوەندی ئۆنڵاین بەردەست نییە'); return; }
        if (!hasGold(stake)) return;
        closeSheet('hlOnline');
        const key = QUICK_KEY(stake);
        const fee = stake;
        YariOnline.openLobby({
            gameType: key,
            gameTitle: 'هەڵۆ — ١ بەرامبەر ١',
            maxPlayers: 2,
            initialState: { started: false, cfg: { fee } },
            botAfter: 25,
            botLabel: 'فڕینی تاکەکەسی',
            botIcon: '🦅',
            onBot: () => startSolo(),
            onGameStart: (info) => beginOnline(info, key, { fee }),
            onCancel: () => {},
            onOpponentLeft: () => {}
        });
    }

    // ---------- ژووری تایبەت ----------
    function privUI(waiting, code, status) {
        byId('hlPrivMain').style.display = waiting ? 'none' : '';
        byId('hlPrivWait').style.display = waiting ? '' : 'none';
        if (code) byId('hlPrivCode').textContent = code;
        if (status) byId('hlPrivStatus').textContent = status;
    }
    function openPrivate() {
        closeSheet('hlOnline');
        priv = null;
        privUI(false);
        byId('hlPrivStart').style.display = 'none';
        byId('hlPrivInput').value = '';
        openSheet('hlPrivate');
    }
    function watchPrivate(code, isHost) {
        const ref = ykDB.ref(`rooms/${PRIV_KEY}/${code}`);
        priv.ref = ref;
        priv.cb = ref.on('value', (snap) => {
            if (!priv || priv.started) return;
            const room = snap.val();
            if (!room) { privUI(true, code, 'ژوورەکە داخرا'); return; }
            const list = Object.values(room.players || {}).sort((a, b) => a.seat - b.seat);
            if (isHost && room.status === 'waiting' && list.length >= 2) YariOnline.startMatch();
            byId('hlPrivStart').style.display = 'none';
            const names = byId('hlPrivNames');
            names.textContent = '';
            list.forEach((p) => { const s = document.createElement('span'); s.textContent = p.name || 'یاریزان'; names.appendChild(s); });
            if (room.status === 'playing') {
                priv.started = true;
                ref.off('value', priv.cb);
                closeSheet('hlPrivate');
                const me = getMe();
                const mine = list.find((p) => p.uid === me.uid) || { seat: isHost ? 0 : 1 };
                const fee = room.state && room.state.cfg && STAKES.includes(room.state.cfg.fee) ? room.state.cfg.fee : 0;
                beginOnline({ roomCode: code, isHost, mySeat: mine.seat, players: list }, PRIV_KEY, { fee });
                priv = null;
            } else {
                privUI(true, code, list.length >= 2 ? 'هاوڕێکەت هات! دەست پێدەکات...' : 'کۆدەکە بنێرە بۆ هاوڕێکەت');
            }
        });
    }
    async function createPrivate() {
        if (!window.YariOnline || !window.ykDB) return;
        if (!hasGold(stake)) return;
        priv = {};
        privUI(true, '······', 'دروستکردنی ژوور...');
        try {
            const res = await YariOnline.createRoom(PRIV_KEY, 2, { cfg: { fee: stake } });
            if (!priv) return;
            priv.code = res.code;
            privUI(true, res.code, 'کۆدەکە بنێرە بۆ هاوڕێکەت');
            watchPrivate(res.code, true);
        } catch (e) {
            priv = null;
            privUI(false);
            toast('دروستکردنی ژوور سەرکەوتوو نەبوو');
        }
    }
    async function joinPrivate() {
        if (!window.YariOnline || !window.ykDB) return;
        const code = String(byId('hlPrivInput').value || '').replace(/\D/g, '');
        if (code.length !== 6) { toast('کۆدەکە ٦ ژمارەیە'); return; }
        try {
            const snap = await ykDB.ref(`rooms/${PRIV_KEY}/${code}`).once('value');
            const room = snap.val();
            if (!room || room.status !== 'waiting') { toast('ئەم ژوورە نەدۆزرایەوە یان دەستی پێکردووە'); return; }
            const fee = room.state && room.state.cfg && STAKES.includes(room.state.cfg.fee) ? room.state.cfg.fee : 0;
            if (!hasGold(fee)) return;
            priv = { code };
            await YariOnline.joinRoom(PRIV_KEY, code);
            privUI(true, code, 'چاوەڕێی دەستپێکردن...');
            watchPrivate(code, false);
        } catch (e) {
            priv = null;
            toast((e && e.message) || 'چوونە ژوورەوە سەرکەوتوو نەبوو');
        }
    }
    function startPrivateNow() { if (priv && !priv.started && window.YariOnline) YariOnline.startMatch(); }
    function cancelPrivate() {
        if (priv && !priv.started) {
            if (priv.ref && priv.cb) priv.ref.off('value', priv.cb);
            if (window.YariOnline) YariOnline.leaveRoom();
        }
        priv = null;
        closeSheet('hlPrivate');
    }
    function copyCode() {
        const code = byId('hlPrivCode').textContent;
        if (navigator.clipboard && /^\d{6}$/.test(code)) navigator.clipboard.writeText(code).then(() => toast('کۆدەکە کۆپی کرا')).catch(() => {});
    }
    function newMatch() {
        const wasPriv = onl && onl.priv;
        toLobby();
        if (wasPriv) openPrivate(); else openOnline();
    }

    // =========================================================================
    // ١٢. API و دەستپێکردن
    // =========================================================================
    function streakInfo() {
        const n = currentStreak();
        toast(n ? `🔥 ${n} ڕۆژ لە دوای یەک یاریت کردووە — سبەیش وەرە!` : '🔥 هەموو ڕۆژێک یاری بکە تا ئاگرەکەت گەورەتر بێت', 2600);
    }
    window.Helo = {
        play: startSolo, restart: startSolo, toLobby,
        openOnline, setStake, quickOnline, openPrivate, createPrivate, joinPrivate, startPrivateNow, cancelPrivate, copyCode,
        openShop, openBoard, claimGift, toggleSound, streakInfo,
        open: openSheet, close: closeSheet,
        pause: pauseOrLeave, resume, fire: useFire,
        toggleMic, toggleSpeaker, openChat, sendInput, toggleTray,
        ready: setReady, newMatch, leave: leaveOnline
    };
    // بۆ تاقیکردنەوە
    window.__HlTest = {
        get: () => ({ mode, phase, score, D, T, runSuns, fireCharge, fireProg, multLeft, alive: bird.alive, y: bird.y, vy: bird.vy, BX, VW, K, seat: mySeat, race: onl && onl.race, ghosts, onl }),
        course: () => course, flap, step, gapFor, speedAt, makeCourse, items: () => items, VX: () => VX, chat: () => chatLog.slice()
    };

    function init() {
        if (!ctx) return;
        resize();
        renderLobby();
        updateHud();
        updateVoiceUI();
        updateChatBadge();
        const game = byId('hlGame');
        const onPress = (e) => {
            if (e.target.closest && e.target.closest('button, .hl-sheet, .hl-tray, a, input')) return;
            if (e.cancelable) e.preventDefault();
            byId('hlEmojiTray').classList.remove('open');
            flap();
        };
        game.addEventListener('pointerdown', onPress);
        window.addEventListener('keydown', (e) => {
            if (!game.classList.contains('open') || (e.target && e.target.tagName === 'INPUT')) return;
            if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); flap(); }
            else if (e.code === 'KeyF') useFire();
            else if (e.code === 'Escape' || e.code === 'KeyP') pauseOrLeave();
        });
        let rz = 0;
        const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { resize(); }, 120); };
        window.addEventListener('resize', onResize);
        window.addEventListener('orientationchange', onResize);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden' && mode === 'solo' && (phase === 'play' || phase === 'count')) pauseOrLeave();
            if (document.visibilityState === 'visible' && onl) presenceTick();
        });
        document.addEventListener('touchmove', (e) => {
            if (game.classList.contains('open') && !e.target.closest('.hl-sheet')) e.preventDefault();
        }, { passive: false });
        byId('hlChatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendInput(); } });
        window.addEventListener('beforeunload', () => {
            if (!onl) return;
            try { ykDB.ref(onl.base + '/players/' + getMe().uid).update({ online: false }); } catch (e) {}
        });
        requestAnimationFrame(loop);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
