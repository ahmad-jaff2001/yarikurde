// ============================================================================
// YARI KURDI - DOMINO ENGINE v2 (Canvas 2D, بێ Phaser)
// زنجیرەی مارئاسا + کامێرای نەرم + ڕاکێشان و کلیک + بۆتی زیرەک + ئۆنڵاینی جێگیر
// ============================================================================
(function () {
    'use strict';

    const DUMMY = document.createElement('div');
    const byId = (id) => document.getElementById(id) || DUMMY;

    // =========================================================================
    // ١. ڕێکخستنەکان
    // =========================================================================
    const TURN_MS = 20000;                 // کاتی هەر نۆرەیەک
    const OPP_GRACE_MS = 7000;             // دوای ئەم کاتە یاری لە جیاتی ڕکابەری وەستاو دەکرێت
    const BET_LEVELS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
    const TARGETS = [51, 101, 151];
    const BOT_PROFILES = [
        { name: 'کاروان', avatar: 'images.png/controller.png' },
        { name: 'شێرکۆ', avatar: 'images.png/controller.png' },
        { name: 'ئاریان', avatar: 'images.png/controller.png' },
        { name: 'هێمن', avatar: 'images.png/controller.png' },
        { name: 'ڕێبین', avatar: 'images.png/controller.png' }
    ];
    const CHAT_EMOJIS = ['😂', '😎', '🔥', '👏', '😮', '😡', '🤝', '❤️'];
    const CHAT_PHRASES = ['سڵاو 👋', 'یاریەکی خۆش!', 'زۆر باشە 👌', 'خێرا بکە ⏳', 'بەختت باشە 🍀', 'جارێکی تر؟', 'ئای لەم پوولە!', 'سوپاس 🙏'];
    const BOT_REPLIES = ['😎', '👏', 'سەیرکە 😏', 'باشە 👌', '🔥', 'بەختت باشە 🍀'];

    function readCfg() {
        let c = {};
        try { c = JSON.parse(localStorage.getItem('yk_dom_cfg') || '{}') || {}; } catch (e) {}
        return {
            opponent: c.opponent === 'bot' ? 'bot' : 'online',
            style: c.style === 'block' ? 'block' : 'draw',
            target: TARGETS.includes(c.target) ? c.target : 101,
            betIdx: Number.isInteger(c.betIdx) && c.betIdx >= 0 && c.betIdx < BET_LEVELS.length ? c.betIdx : 2
        };
    }
    const cfg = readCfg();
    const saveCfg = () => { try { localStorage.setItem('yk_dom_cfg', JSON.stringify(cfg)); } catch (e) {} };
    const betOf = () => BET_LEVELS[cfg.betIdx];

    function fmtNum(n) {
        n = Number(n) || 0;
        if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
        if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
        return String(n);
    }
    const fmtFull = (n) => (Number(n) || 0).toLocaleString('en-US');
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    function wrapAng(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

    function getMe() {
        if (window.YariOnline && YariOnline.getPlayer) return YariOnline.getPlayer();
        let uid = localStorage.getItem('yk_player_uid');
        if (!uid) { uid = 'yk_' + Date.now().toString(36); localStorage.setItem('yk_player_uid', uid); }
        return { uid, name: localStorage.getItem('yk_player_name') || 'یاریزان', avatar: localStorage.getItem('yk_player_avatar') || 'images.png/controller.png' };
    }

    // =========================================================================
    // ٢. یاساکانی دۆمینە (بێ پەیوەندی بە شاشەوە)
    // پوول = [a, b] ، زنجیرە لە چەپەوە بۆ ڕاست: chain[i][1] === chain[i+1][0]
    // =========================================================================
    const Rules = (() => {
        const key = (t) => (t[0] <= t[1] ? t[0] * 7 + t[1] : t[1] * 7 + t[0]);
        const same = (x, y) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);
        const isDbl = (t) => t[0] === t[1];
        const handPips = (h) => h.reduce((s, t) => s + t[0] + t[1], 0);
        const has = (t, v) => t[0] === v || t[1] === v;

        function fullSet() {
            const d = [];
            for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) d.push([a, b]);
            return d;
        }
        function shuffle(arr) {
            const a = arr.slice();
            const rnd = (window.crypto && crypto.getRandomValues)
                ? () => { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] / 4294967296; }
                : Math.random;
            for (let i = a.length - 1; i > 0; i--) {
                const j = Math.floor(rnd() * (i + 1));
                [a[i], a[j]] = [a[j], a[i]];
            }
            return a;
        }
        const clone = (st) => JSON.parse(JSON.stringify(st));

        function ends(st) {
            const c = st.chain;
            return c.length ? [c[0][0], c[c.length - 1][1]] : null;
        }

        // کام لای زنجیرە ئەم پوولە وەردەگرێت ('L' / 'R')
        function sidesFor(st, t) {
            if (!st.chain.length) {
                if (st.opening >= 0) return (t[0] === st.opening && t[1] === st.opening) ? ['R'] : [];
                return ['R'];
            }
            const [l, r] = ends(st);
            const out = [];
            if (has(t, l)) out.push('L');
            if (has(t, r)) out.push('R');
            return out;
        }
        function moves(st, seat) {
            const out = [];
            st.hands[seat].forEach((t, i) => sidesFor(st, t).forEach((side) => out.push({ i, t, side })));
            return out;
        }
        const canMove = (st, seat) => st.hands[seat].some((t) => sidesFor(st, t).length > 0);

        function place(st, t, side) {
            const c = st.chain;
            if (!c.length) { c.push([t[0], t[1]]); st.root = 0; return; }
            if (side === 'L') {
                const l = c[0][0];
                c.unshift(t[1] === l ? [t[0], t[1]] : [t[1], t[0]]);
                st.root += 1;
            } else {
                const r = c[c.length - 1][1];
                c.push(t[0] === r ? [t[0], t[1]] : [t[1], t[0]]);
            }
        }

        function newMatch(opts) {
            return {
                v: 0, id: '', round: 0, scores: [0, 0], hands: [[], []], bone: [], chain: [], root: 0,
                turn: 0, lead: 0, opening: -1, passes: 0, miss: [[], []],
                last: null, result: null, over: null, starter: -1,
                style: opts.style === 'block' ? 'block' : 'draw', target: opts.target || 101
            };
        }

        // دابەشکردنی دەورێکی نوێ
        function deal(st0) {
            const st = clone(st0);
            const deck = shuffle(fullSet());
            st.hands = [deck.slice(0, 7), deck.slice(7, 14)];
            st.bone = deck.slice(14);
            st.chain = []; st.root = 0; st.passes = 0; st.miss = [[], []]; st.result = null;
            st.round += 1;
            if (st.starter < 0) {
                // دەوری یەکەم: گەورەترین جووت دەست پێدەکات و دەبێت هەر ئەو جووتە دابنێت
                let best = -1, seat = 0;
                [0, 1].forEach((s) => st.hands[s].forEach((t) => { if (isDbl(t) && t[0] > best) { best = t[0]; seat = s; } }));
                if (best >= 0) { st.turn = seat; st.opening = best; }
                else {
                    // هیچ جووتێک نییە: قورسترین پوول
                    let w = -1;
                    [0, 1].forEach((s) => st.hands[s].forEach((t) => { const p = (t[0] + t[1]) * 10 + Math.max(t[0], t[1]); if (p > w) { w = p; seat = s; } }));
                    st.turn = seat; st.opening = -1;
                }
            } else {
                st.turn = st.starter;
                st.opening = -1;
            }
            st.lead = st.turn;
            st.last = { t: 'deal', by: -1 };
            st.v += 1;
            return st;
        }

        function finishRound(st, winner, why) {
            const sums = [handPips(st.hands[0]), handPips(st.hands[1])];
            if (why === 'blocked') winner = sums[0] === sums[1] ? -1 : (sums[0] < sums[1] ? 0 : 1);
            const pts = winner >= 0 ? sums[1 - winner] : 0;
            if (winner >= 0) st.scores[winner] += pts;
            st.result = { w: winner, pts, why, sums };
            st.starter = winner >= 0 ? winner : 1 - st.lead;
            if (winner >= 0 && st.scores[winner] >= st.target) st.over = { w: winner, why: 'score' };
        }

        function noteMiss(st, seat) {
            const e = ends(st);
            if (!e) return;
            e.forEach((v) => { if (!st.miss[seat].includes(v)) st.miss[seat].push(v); });
        }

        // جێبەجێکردنی کردارێک: {t:'play', by, k:[a,b], s:'L'|'R'} | {t:'draw', by} | {t:'pass', by}
        function apply(st0, act) {
            if (st0.result || st0.over) throw new Error('round over');
            if (act.by !== st0.turn) throw new Error('not your turn');
            const st = clone(st0);
            const by = act.by;
            if (act.t === 'play') {
                const h = st.hands[by];
                const idx = h.findIndex((x) => same(x, act.k));
                if (idx < 0) throw new Error('tile not in hand');
                if (!sidesFor(st, h[idx]).includes(act.s)) throw new Error('illegal side');
                const t = h.splice(idx, 1)[0];
                place(st, t, act.s);
                st.opening = -1;
                st.passes = 0;
                st.last = { t: 'play', by, k: [t[0], t[1]], s: act.s };
                if (!h.length) finishRound(st, by, 'domino');
                else st.turn = 1 - by;
            } else if (act.t === 'draw') {
                if (st.style !== 'draw' || !st.bone.length || canMove(st, by)) throw new Error('illegal draw');
                let n = 0;
                while (st.bone.length && !canMove(st, by)) { st.hands[by].push(st.bone.pop()); n++; }
                st.last = { t: 'draw', by, n };
            } else if (act.t === 'pass') {
                if (canMove(st, by)) throw new Error('illegal pass');
                if (st.style === 'draw' && st.bone.length) throw new Error('must draw');
                noteMiss(st, by);
                st.passes += 1;
                st.last = { t: 'pass', by };
                if (st.passes >= 2) finishRound(st, -1, 'blocked');
                else st.turn = 1 - by;
            } else {
                throw new Error('bad action');
            }
            st.v += 1;
            return st;
        }

        // کردارێک کە ناچارییە (ڕاکێشان یان پاس) کاتێک هیچ پوولێک ناگونجێت
        function forcedAction(st, seat) {
            if (canMove(st, seat)) return null;
            return (st.style === 'draw' && st.bone.length) ? { t: 'draw', by: seat } : { t: 'pass', by: seat };
        }

        // زیرەکی: خاڵی قورس فڕێبدە، جووت زوو دابنێ، بژاردەی خۆت بپارێزە، ڕکابەر دابخە
        function botPick(st, seat, noise = 1) {
            const ms = moves(st, seat);
            if (!ms.length) return null;
            const hand = st.hands[seat];
            const opp = 1 - seat;
            const seen = new Set();
            hand.forEach((t) => seen.add(key(t)));
            st.chain.forEach((t) => seen.add(key(t)));
            const unseen = fullSet().filter((t) => !seen.has(key(t)));
            const oppN = st.hands[opp].length;
            const pOpp = unseen.length ? oppN / unseen.length : 0;
            const miss = st.miss[opp] || [];
            let best = null;
            const tried = new Set();
            for (const m of ms) {
                const sim = { chain: st.chain.map((x) => x.slice()), root: st.root };
                place(sim, m.t, m.side);
                const l = sim.chain[0][0], r = sim.chain[sim.chain.length - 1][1];
                const sig = key(m.t) + ':' + Math.min(l, r) + Math.max(l, r);
                if (tried.has(sig)) continue;
                tried.add(sig);
                const rest = hand.filter((_, i) => i !== m.i);
                let sc = (m.t[0] + m.t[1]) * 1.1;
                if (isDbl(m.t)) sc += 5;
                if (!rest.length) sc += 1000;
                const follow = rest.filter((t) => has(t, l) || has(t, r)).length;
                sc += follow * 2.4;
                if (!follow && rest.length) sc -= 4;
                const oppAns = unseen.filter((t) => has(t, l) || has(t, r)).length;
                sc -= oppAns * pOpp * 3.2;
                if (miss.includes(l)) sc += 4;
                if (miss.includes(r)) sc += 4;
                if (miss.includes(l) && miss.includes(r)) sc += 8;
                if (rest.length === 1 && (has(rest[0], l) || has(rest[0], r))) sc += 6;
                sc += (Math.random() - 0.5) * 3 * noise;
                if (!best || sc > best.sc) best = { i: m.i, t: m.t, side: m.side, sc };
            }
            return best;
        }

        return { key, same, isDbl, has, handPips, fullSet, ends, sidesFor, moves, canMove, place, newMatch, deal, apply, forcedAction, botPick, clone };
    })();

    // =========================================================================
    // ٣. شێوەی زنجیرە لەسەر مێز (مارئاسا) — یەکەکان: پانی پوول = 1 ، درێژی = 2
    // =========================================================================
    const TL = 2, TS = 1, TGAP = 0.07;

    function rotFor(dx, dy, armSign, dbl) {
        const a = Math.atan2(dy, dx);
        if (dbl) return a;                      // جووت بە پانی دادەنرێت
        return armSign > 0 ? a - Math.PI / 2 : a + Math.PI / 2;
    }

    function layArm(chain, root, sx, rhw, rhh, xLim, out) {
        let dx = sx, px = sx * rhw, py = 0, prevAcross = rhh;
        const turn = sx;                        // لای ڕاست بەرەو خوار، لای چەپ بەرەو سەرەوە دەسووڕێتەوە
        for (let k = 1; ; k++) {
            const i = root + sx * k;
            if (i < 0 || i >= chain.length) break;
            const t = chain[i];
            const dbl = t[0] === t[1];
            const len = dbl ? TS : TL;
            if (!dbl && Math.abs(px + dx * (TGAP + len)) > xLim) {
                // سووڕانەوە: پوولێکی ستوونی لە ژێر کۆتایی پوولی پێشوو
                const cx = px - dx * TS / 2;
                const top = py + turn * (prevAcross + TGAP);
                const cy = top + turn * TL / 2;
                out[i] = { x: cx, y: cy, rot: rotFor(0, turn, sx, false), dbl: false };
                py = cy + turn * (TL / 2 - TS / 2);
                dx = -dx;
                px = cx + dx * TS / 2;
                prevAcross = TS / 2;
                continue;
            }
            out[i] = { x: px + dx * (TGAP + len / 2), y: py, rot: rotFor(dx, 0, sx, dbl), dbl };
            px += dx * (TGAP + len);
            prevAcross = dbl ? TL / 2 : TS / 2;
        }
    }

    function tileBox(p) {
        const horiz = Math.abs(Math.sin(p.rot)) > 0.5;
        const hw = (horiz ? TL : TS) / 2, hh = (horiz ? TS : TL) / 2;
        return { x0: p.x - hw, y0: p.y - hh, x1: p.x + hw, y1: p.y + hh };
    }

    function layoutChain(chain, root, xLim) {
        const out = new Array(chain.length);
        if (!chain.length) return { tiles: out, box: null };
        const r = chain[root];
        const rd = r[0] === r[1];
        out[root] = { x: 0, y: 0, rot: rd ? 0 : -Math.PI / 2, dbl: rd };
        layArm(chain, root, +1, rd ? TS / 2 : TL / 2, rd ? TL / 2 : TS / 2, xLim, out);
        layArm(chain, root, -1, rd ? TS / 2 : TL / 2, rd ? TL / 2 : TS / 2, xLim, out);
        const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
        out.forEach((p) => {
            const b = tileBox(p);
            box.x0 = Math.min(box.x0, b.x0); box.y0 = Math.min(box.y0, b.y0);
            box.x1 = Math.max(box.x1, b.x1); box.y1 = Math.max(box.y1, b.y1);
        });
        return { tiles: out, box };
    }

    // شوێنی پوولێکی تازە ئەگەر لەم لایە دابنرێت (بۆ نیشاندانی شوێنی دانان)
    function ghostPlacement(st, t, side, xLim) {
        const sim = { chain: st.chain.map((x) => x.slice()), root: st.root };
        Rules.place(sim, t, side);
        const lay = layoutChain(sim.chain, sim.root, xLim);
        const idx = side === 'L' ? 0 : sim.chain.length - 1;
        return { p: lay.tiles[idx], oriented: sim.chain[idx], box: lay.box };
    }

    // =========================================================================
    // ٤. دەنگ و لەرزین
    // =========================================================================
    let soundOn = localStorage.getItem('yk_dom_sound') !== 'off';
    let noiseBuf = null;
    let lastSfx = {};
    function actx() {
        if (!soundOn) return null;
        if (window.YariSound) {
            if (!YariSound.sfxOn()) return null;
            return YariSound.ctx();
        }
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        if (!window._ykDomCtx) window._ykDomCtx = new A();
        return window._ykDomCtx;
    }
    function getNoise(ctx) {
        if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
        noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        return noiseBuf;
    }
    function tone(ctx, type, f0, f1, t0, dur, vol) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t0);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + dur + 0.02);
    }
    function noiseHit(ctx, t0, dur, freq, q, vol, type = 'bandpass') {
        const src = ctx.createBufferSource();
        src.buffer = getNoise(ctx);
        const f = ctx.createBiquadFilter();
        f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(f); f.connect(g); g.connect(ctx.destination);
        src.start(t0); src.stop(t0 + dur + 0.02);
    }
    function sfx(name, v = 1) {
        const now = performance.now();
        if (lastSfx[name] && now - lastSfx[name] < 45) return;
        lastSfx[name] = now;
        let ctx;
        try { ctx = actx(); } catch (e) { return; }
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume();
            const t = ctx.currentTime + 0.005;
            switch (name) {
                case 'clack':   // دانانی پوول لەسەر مێز
                    noiseHit(ctx, t, 0.05, 2300, 1.4, 0.55 * v);
                    noiseHit(ctx, t + 0.012, 0.035, 4200, 2, 0.18 * v);
                    tone(ctx, 'sine', 190, 80, t, 0.09, 0.35 * v);
                    break;
                case 'slide':   // ڕاکێشان / دابەشکردن
                    noiseHit(ctx, t, 0.11, 1300, 0.7, 0.12 * v, 'lowpass');
                    break;
                case 'tick':
                    tone(ctx, 'triangle', 1350, 1100, t, 0.04, 0.12 * v);
                    break;
                case 'turn':
                    tone(ctx, 'triangle', 660, 660, t, 0.12, 0.12);
                    tone(ctx, 'triangle', 990, 990, t + 0.09, 0.16, 0.12);
                    break;
                case 'pass':
                    tone(ctx, 'sine', 330, 220, t, 0.22, 0.18);
                    break;
                case 'bad':
                    tone(ctx, 'square', 180, 140, t, 0.09, 0.06);
                    break;
                case 'win':
                    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx, 'triangle', f, f, t + i * 0.09, 0.28, 0.16));
                    break;
                case 'lose':
                    [392, 329.6, 261.6].forEach((f, i) => tone(ctx, 'triangle', f, f, t + i * 0.13, 0.3, 0.13));
                    break;
                case 'score':
                    tone(ctx, 'triangle', 880, 1320, t, 0.12, 0.1);
                    break;
            }
        } catch (e) {}
    }
    function haptic(ms) {
        if (window.YariSound && YariSound.vibrate) YariSound.vibrate(ms);
        else if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
    }

    // =========================================================================
    // ٥. وێنەی پوولەکان (یەک جار دروست دەکرێن و پاشەکەوت دەکرێن)
    // =========================================================================
    const canvas = byId('domCanvas');
    const ctx = canvas.getContext ? canvas.getContext('2d') : null;
    let W = 360, H = 640, DPR = 1;

    const TEX = { hi: 140, lo: 72 };
    const texCache = {};
    function rrPath(g, x, y, w, h, r) {
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + h, r);
        g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();
    }
    const PIPS = {
        0: [],
        1: [[0.5, 0.5]],
        2: [[0.26, 0.26], [0.74, 0.74]],
        3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
        4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
        5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
        6: [[0.28, 0.23], [0.72, 0.23], [0.28, 0.5], [0.72, 0.5], [0.28, 0.77], [0.72, 0.77]]
    };
    function drawPips(g, n, oy, Wd) {
        const pr = Wd * 0.085;
        for (const [u, v] of PIPS[n]) {
            const x = u * Wd, y = oy + v * Wd;
            g.beginPath(); g.arc(x + pr * 0.1, y + pr * 0.22, pr * 1.02, 0, Math.PI * 2);
            g.fillStyle = 'rgba(255,255,255,0.95)'; g.fill();
            const pg = g.createRadialGradient(x - pr * 0.35, y - pr * 0.4, pr * 0.1, x, y, pr);
            pg.addColorStop(0, '#3d548c'); pg.addColorStop(0.6, '#16244d'); pg.addColorStop(1, '#0a1230');
            g.beginPath(); g.arc(x, y, pr, 0, Math.PI * 2);
            g.fillStyle = pg; g.fill();
        }
    }
    function makeFace(a, b, Wd) {
        const c = document.createElement('canvas');
        c.width = Wd; c.height = Wd * 2;
        const g = c.getContext('2d');
        const Hd = Wd * 2, r = Wd * 0.16;
        rrPath(g, 0, 0, Wd, Hd, r);
        const grd = g.createLinearGradient(0, 0, Wd * 0.6, Hd);
        grd.addColorStop(0, '#fffefb'); grd.addColorStop(0.5, '#f8f2e6'); grd.addColorStop(1, '#ece2cd');
        g.fillStyle = grd; g.fill();
        g.lineWidth = Wd * 0.035; g.strokeStyle = 'rgba(176,156,112,0.85)';
        rrPath(g, Wd * 0.018, Wd * 0.018, Wd - Wd * 0.036, Hd - Wd * 0.036, r * 0.92); g.stroke();
        g.lineWidth = Wd * 0.03; g.strokeStyle = 'rgba(255,255,255,0.95)';
        rrPath(g, Wd * 0.06, Wd * 0.06, Wd - Wd * 0.12, Hd - Wd * 0.12, r * 0.7); g.stroke();
        // هێڵی ناوەڕاست
        g.fillStyle = '#b5a073';
        g.fillRect(Wd * 0.13, Hd / 2 - Wd * 0.02, Wd * 0.74, Wd * 0.04);
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.fillRect(Wd * 0.13, Hd / 2 + Wd * 0.02, Wd * 0.74, Wd * 0.016);
        // بزماری زێڕین
        const pg = g.createRadialGradient(Wd / 2 - Wd * 0.02, Hd / 2 - Wd * 0.025, 0, Wd / 2, Hd / 2, Wd * 0.075);
        pg.addColorStop(0, '#fff7cf'); pg.addColorStop(0.45, '#eab73e'); pg.addColorStop(1, '#8f6110');
        g.beginPath(); g.arc(Wd / 2, Hd / 2, Wd * 0.068, 0, Math.PI * 2); g.fillStyle = pg; g.fill();
        drawPips(g, a, 0, Wd);
        drawPips(g, b, Wd, Wd);
        return c;
    }
    function drawSun(g, cx, cy, R, color, rays = 21) {
        g.save();
        g.translate(cx, cy);
        g.fillStyle = color;
        g.beginPath(); g.arc(0, 0, R * 0.42, 0, Math.PI * 2); g.fill();
        for (let i = 0; i < rays; i++) {
            const a = (i / rays) * Math.PI * 2;
            g.beginPath();
            g.moveTo(Math.cos(a - 0.09) * R * 0.5, Math.sin(a - 0.09) * R * 0.5);
            g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
            g.lineTo(Math.cos(a + 0.09) * R * 0.5, Math.sin(a + 0.09) * R * 0.5);
            g.closePath(); g.fill();
        }
        g.restore();
    }
    function makeBack(Wd) {
        const c = document.createElement('canvas');
        c.width = Wd; c.height = Wd * 2;
        const g = c.getContext('2d');
        const Hd = Wd * 2, r = Wd * 0.16;
        rrPath(g, 0, 0, Wd, Hd, r);
        const grd = g.createLinearGradient(0, 0, Wd, Hd);
        grd.addColorStop(0, '#3346b8'); grd.addColorStop(0.55, '#1e3a8a'); grd.addColorStop(1, '#0e7490');
        g.fillStyle = grd; g.fill();
        g.lineWidth = Wd * 0.05; g.strokeStyle = 'rgba(252,211,77,0.9)';
        rrPath(g, Wd * 0.1, Wd * 0.1, Wd * 0.8, Hd - Wd * 0.2, r * 0.6); g.stroke();
        g.lineWidth = Wd * 0.03; g.strokeStyle = 'rgba(255,255,255,0.25)';
        rrPath(g, Wd * 0.02, Wd * 0.02, Wd * 0.96, Hd - Wd * 0.04, r * 0.95); g.stroke();
        drawSun(g, Wd / 2, Hd / 2, Wd * 0.3, 'rgba(252,211,77,0.95)');
        return c;
    }
    function makeShadow(Wd) {
        const pad = Math.ceil(Wd * 0.35);
        const c = document.createElement('canvas');
        c.width = Wd + pad * 2; c.height = Wd * 2 + pad * 2;
        const g = c.getContext('2d');
        g.shadowColor = 'rgba(0,0,0,0.6)';
        g.shadowBlur = Wd * 0.16;
        g.shadowOffsetX = 5000;
        rrPath(g, pad - 5000, pad, Wd, Wd * 2, Wd * 0.16);
        g.fillStyle = '#000'; g.fill();
        c._pad = pad;
        return c;
    }
    function makeGlow(Wd) {
        const pad = Math.ceil(Wd * 0.4);
        const c = document.createElement('canvas');
        c.width = Wd + pad * 2; c.height = Wd * 2 + pad * 2;
        const g = c.getContext('2d');
        g.shadowColor = 'rgba(253,224,71,0.95)';
        g.shadowBlur = Wd * 0.28;
        g.shadowOffsetX = 5000;
        g.lineWidth = Wd * 0.07;
        g.strokeStyle = '#fde047';
        rrPath(g, pad - 5000, pad, Wd, Wd * 2, Wd * 0.16);
        g.stroke();
        c._pad = pad;
        return c;
    }
    function tex(kind, a, b, devW) {
        const lvl = devW > TEX.lo * 1.05 ? 'hi' : 'lo';
        const k = kind + a + '' + b + lvl;
        let c = texCache[k];
        if (!c) {
            const Wd = TEX[lvl];
            c = kind === 'f' ? makeFace(a, b, Wd) : kind === 'b' ? makeBack(Wd) : kind === 's' ? makeShadow(Wd) : makeGlow(Wd);
            texCache[k] = c;
        }
        return c;
    }

    // پاشبنەمای مێز (یەک جار لە کاتی گۆڕینی قەبارەدا دروست دەکرێت)
    let bgCanvas = null;
    function buildBackground() {
        bgCanvas = document.createElement('canvas');
        bgCanvas.width = Math.max(1, Math.round(W * DPR));
        bgCanvas.height = Math.max(1, Math.round(H * DPR));
        const g = bgCanvas.getContext('2d');
        g.scale(DPR, DPR);
        const bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#24186a'); bg.addColorStop(0.45, '#1b347f'); bg.addColorStop(1, '#0c5f7a');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        // ئەستێرەی بچووک
        g.fillStyle = 'rgba(255,255,255,0.35)';
        for (let i = 0; i < 40; i++) {
            const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * W;
            const y = (Math.sin(i * 78.233) * 12345.678 % 1 + 1) % 1 * H;
            g.fillRect(x, y, 1.2, 1.2);
        }
        // مێزی شین
        const B = Z.table;
        const r = 22;
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 26; g.shadowOffsetY = 10;
        rrPath(g, B.x, B.y, B.w, B.h, r);
        g.fillStyle = '#0d3f78'; g.fill();
        g.restore();
        g.save();
        rrPath(g, B.x, B.y, B.w, B.h, r);
        g.clip();
        const felt = g.createRadialGradient(B.x + B.w / 2, B.y + B.h * 0.45, 10, B.x + B.w / 2, B.y + B.h / 2, Math.max(B.w, B.h) * 0.75);
        felt.addColorStop(0, '#2391b8'); felt.addColorStop(0.55, '#16699a'); felt.addColorStop(1, '#0c3c78');
        g.fillStyle = felt; g.fillRect(B.x, B.y, B.w, B.h);
        // دانەی قوماش
        for (let i = 0; i < 1400; i++) {
            const x = B.x + Math.random() * B.w, y = B.y + Math.random() * B.h;
            g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
            g.fillRect(x, y, 1.4, 1.4);
        }
        drawSun(g, B.x + B.w / 2, B.y + B.h / 2, Math.min(B.w, B.h) * 0.28, 'rgba(255,255,255,0.045)');
        // سێبەری ناوەوە
        g.lineWidth = 18; g.strokeStyle = 'rgba(0,0,0,0.22)';
        rrPath(g, B.x - 6, B.y - 6, B.w + 12, B.h + 12, r + 6); g.stroke();
        g.restore();
        // چوارچێوەی زێڕین
        const gold = g.createLinearGradient(B.x, B.y, B.x + B.w, B.y + B.h);
        gold.addColorStop(0, 'rgba(253,230,138,0.95)'); gold.addColorStop(0.5, 'rgba(217,160,40,0.9)'); gold.addColorStop(1, 'rgba(253,230,138,0.95)');
        g.lineWidth = 2.5; g.strokeStyle = gold;
        rrPath(g, B.x, B.y, B.w, B.h, r); g.stroke();
        // شوێنی دەستی یاریزان
        const T = Z.tray;
        if (T) {
            rrPath(g, T.x, T.y, T.w, T.h, 18);
            g.fillStyle = 'rgba(6, 14, 44, 0.35)'; g.fill();
        }
    }

    // =========================================================================
    // ٦. دۆخی یاری (هاوبەش بۆ بۆت و ئۆنڵاین)
    // =========================================================================
    let G = null;                 // دۆخی یاساکان
    let mode = 'bot';             // 'bot' | 'online'
    let mySeat = 0;
    let phase = 'idle';           // 'idle' | 'collect' | 'deal' | 'play' | 'round' | 'over'
    let session = 0;              // هەر یارییەک ژمارەیەکی تایبەتی هەیە (کاتژمێرە کۆنەکان پووچەڵ دەبنەوە)
    let selectedKey = -1;
    let revealOpp = false;
    let dealStart = 0;
    let inputLockUntil = 0;
    let handOrder = [];           // ڕیزبەندی پوولەکانی دەستی من لەسەر شاشە
    const stagger = new Map();    // دواخستنی جووڵەی پوولە ڕاکێشراوەکان
    const DEAL_STEP_MS = 95;

    let players = {
        me: { name: 'تۆ', avatar: 'images.png/controller.png' },
        opp: { name: 'ڕکابەر', avatar: 'images.png/controller.png' }
    };

    // =========================================================================
    // ٧. ناوچەکانی شاشە و کامێرا
    // =========================================================================
    const Z = { table: { x: 0, y: 0, w: 1, h: 1 }, board: { x: 0, y: 0, w: 1, h: 1 }, hand: { x0: 0, x1: 1, cy: 0 }, tw: 44, opp: { cx: 0, cy: 0, tw: 14 }, pile: { x: 0, y: 0 }, tray: null, land: false };
    let xLim = 6;
    let zonesDirty = true;

    function computeZones() {
        W = Math.max(1, window.innerWidth);
        H = Math.max(1, window.innerHeight);
        DPR = Math.min(window.devicePixelRatio || 1, 3);
        canvas.width = Math.round(W * DPR);
        canvas.height = Math.round(H * DPR);
        const oppR = byId('dgOpp').getBoundingClientRect();
        const meR = byId('dgMe').getBoundingClientRect();
        const land = W > H * 1.25 && H < 560;
        Z.land = land;
        if (land) {
            const tw = clamp(H / 9.2, 26, 44);
            Z.tw = tw;
            const left = meR.right > 0 ? meR.right + 12 : 12;
            Z.hand = { x0: left, x1: W - 12, cy: (meR.bottom || H - 8) - tw };
            const otw = clamp(tw * 0.42, 11, 15);
            Z.opp = { cx: W / 2, cy: oppR.bottom + 4 + otw, tw: otw };
            const top = Z.opp.cy + otw + 6;
            const bottom = Z.hand.cy - tw - tw * 0.35 - 6;
            Z.table = { x: 8, y: top, w: W - 16, h: Math.max(80, bottom - top) };
            Z.tray = { x: left - 6, y: Z.hand.cy - tw - 6, w: W - left - 0, h: tw * 2 + 12 };
        } else {
            const tw = clamp(Math.min(W / 8.3, H / 14.5), 30, 58);
            Z.tw = tw;
            Z.hand = { x0: 10, x1: W - 10, cy: (meR.top || H - 70) - 12 - tw };
            const otw = clamp(tw * 0.36, 12, 17);
            Z.opp = { cx: W / 2, cy: oppR.bottom + 8 + otw, tw: otw };
            const top = Z.opp.cy + otw + 10;
            const bottom = Z.hand.cy - tw - tw * 0.38 - 8;
            Z.table = { x: 8, y: top, w: W - 16, h: Math.max(120, bottom - top) };
            Z.tray = { x: 6, y: Z.hand.cy - tw - 8, w: W - 12, h: tw * 2 + 16 };
        }
        Z.board = { x: Z.table.x + 8, y: Z.table.y + 8, w: Z.table.w - 16, h: Z.table.h - 16 };
        Z.pile = { x: 18 + Z.opp.tw, y: Z.opp.cy };
        xLim = clamp(Math.round((Z.board.w / Z.board.h) * 6 + 1), 6, 13);
        layoutKey = '';
        buildBackground();
        zonesDirty = false;
    }

    const cam = { u: 30, cx: 0, cy: 0, tu: 30, tcx: 0, tcy: 0, init: false };
    function camFit(box) {
        const B = Z.board;
        if (!box) box = { x0: -1, y0: -1, x1: 1, y1: 1 };
        const pad = 0.9;
        const bw = box.x1 - box.x0 + pad * 2, bh = box.y1 - box.y0 + pad * 2;
        const maxU = Math.min(B.w / 7.5, B.h / 4.6, Z.tw * 0.8);
        cam.tu = Math.min(maxU, B.w / bw, B.h / bh);
        cam.tcx = (box.x0 + box.x1) / 2;
        cam.tcy = (box.y0 + box.y1) / 2;
        if (!cam.init) { cam.u = cam.tu; cam.cx = cam.tcx; cam.cy = cam.tcy; cam.init = true; }
    }
    function w2s(x, y) {
        return { x: Z.board.x + Z.board.w / 2 + (x - cam.cx) * cam.u, y: Z.board.y + Z.board.h / 2 + (y - cam.cy) * cam.u };
    }

    let layout = { tiles: [], box: null };
    let layoutKey = '';
    function ensureLayout() {
        const k = G ? G.v + ':' + G.chain.length + ':' + xLim : '';
        if (k === layoutKey) return;
        layoutKey = k;
        layout = G ? layoutChain(G.chain, G.root, xLim) : { tiles: [], box: null };
    }

    // =========================================================================
    // ٨. پوولەکانی سەر شاشە (Sprite) و جووڵەی نەرم
    // =========================================================================
    const sprites = new Map();
    function spriteOf(t) {
        const k = Rules.key(t);
        let s = sprites.get(k);
        if (!s) {
            s = {
                k, a: Math.min(t[0], t[1]), b: Math.max(t[0], t[1]),
                x: W / 2, y: H / 2, r: 0, w: 18, f: 0, al: 1, z: 0,
                slot: '', tw: null, fly: 0, glow: 0, dim: 0, shake: 0, landing: false
            };
            sprites.set(k, s);
        }
        return s;
    }
    function hashJ(k, m) { return (Math.sin(k * 91.7 + m * 13.3) * 43758.5453) % 1; }

    function myHand() { return G ? G.hands[mySeat] : []; }
    function orderedHand() {
        const hand = myHand();
        const keys = new Set(hand.map(Rules.key));
        handOrder = handOrder.filter((k) => keys.has(k));
        hand.forEach((t) => { const k = Rules.key(t); if (!handOrder.includes(k)) handOrder.push(k); });
        const byKey = new Map(hand.map((t) => [Rules.key(t), t]));
        return handOrder.map((k) => byKey.get(k));
    }
    function handLayout(n) {
        const tw = Z.tw;
        const gap = tw * 0.14;
        const avail = Z.hand.x1 - Z.hand.x0;
        let step = tw + gap;
        if (n > 1 && n * step - gap > avail) step = (avail - tw) / (n - 1);
        const total = step * Math.max(0, n - 1) + tw;
        const x0 = (Z.hand.x0 + Z.hand.x1) / 2 - total / 2 + tw / 2;
        return (i) => ({ x: x0 + i * step, y: Z.hand.cy });
    }
    function oppLayout(n) {
        const tw = revealOpp ? Math.max(Z.opp.tw * 1.35, 16) : Z.opp.tw;
        const avail = Math.min(W - 120, 420);
        let step = tw + 3;
        if (n > 1 && n * step > avail) step = (avail - tw) / (n - 1);
        const total = step * Math.max(0, n - 1);
        return (i) => ({ x: Z.opp.cx - total / 2 + i * step, y: Z.opp.cy, w: tw });
    }

    function isMyTurn() { return !!G && phase === 'play' && !G.result && G.turn === mySeat; }
    function canInput() { return isMyTurn() && performance.now() >= inputLockUntil; }

    // شوێنی پیشاندانی پوولی هەڵبژێردراو (لای چەپ/ڕاست)
    let ghosts = [];
    function computeGhosts() {
        ghosts = [];
        const k = drag && drag.moved ? drag.k : selectedKey;
        if (k < 0 || !isMyTurn()) return;
        const t = myHand().find((x) => Rules.key(x) === k);
        if (!t) return;
        Rules.sidesFor(G, t).forEach((side) => {
            const gp = ghostPlacement(G, t, side, xLim);
            const s = spriteOf(t);
            let rot = gp.p.rot;
            if (!gp.p.dbl && s.a !== gp.oriented[0]) rot += Math.PI;
            ghosts.push({ side, t, wx: gp.p.x, wy: gp.p.y, r: rot, box: tileBox(gp.p) });
        });
    }

    function computeTargets(now) {
        const T = new Map();
        if (!G) return T;
        const op = 1 - mySeat;
        const cx = Z.board.x + Z.board.w / 2, cy = Z.board.y + Z.board.h / 2;
        const centerT = (k, i) => ({ slot: 'C', x: cx + hashJ(k, 1) * 6, y: cy - i * 0.7 + hashJ(k, 2) * 4, r: hashJ(k, 3) * 0.35, w: Z.tw * 0.62, f: 0, z: 2 + i * 0.001 });

        if (phase === 'collect') {
            let i = 0;
            sprites.forEach((s) => T.set(s.k, Object.assign(centerT(s.k, i++), { dur: 420 })));
            return T;
        }
        const dealing = phase === 'deal';
        const dealStep = dealing ? Math.floor((now - dealStart) / DEAL_STEP_MS) : 999;
        let ci = 0;

        // زنجیرەی سەر مێز
        G.chain.forEach((t, i) => {
            const p = layout.tiles[i];
            if (!p) return;
            const s = spriteOf(t);
            const sc = w2s(p.x, p.y);
            let rot = p.rot;
            if (!p.dbl && s.a !== t[0]) rot += Math.PI;
            T.set(s.k, { slot: 'B', x: sc.x, y: sc.y, r: rot, w: cam.u * TS, f: 1, z: 1 });
        });

        // دەستی من
        const hand = orderedHand();
        const hl = handLayout(hand.length);
        const myTurn = isMyTurn();
        const lead = G.lead === mySeat ? 0 : 1;
        hand.forEach((t, i) => {
            const s = spriteOf(t);
            if (dealing && i * 2 + lead >= dealStep) { T.set(s.k, centerT(s.k, ci++)); return; }
            const pos = hl(i);
            const playable = myTurn && Rules.sidesFor(G, t).length > 0;
            const sel = s.k === selectedKey && myTurn;
            const lift = sel ? Z.tw * 0.62 : playable ? Z.tw * 0.26 : 0;
            T.set(s.k, {
                slot: 'H' + i, x: pos.x, y: pos.y - lift, r: 0, w: Z.tw, f: 1, z: 3 + i * 0.01,
                glow: playable ? (sel ? 1 : 0.65) : 0, dim: myTurn && !playable ? 1 : 0,
                delay: stagger.get(s.k)
            });
        });

        // دەستی ڕکابەر
        const oh = G.hands[op];
        const ol = oppLayout(oh.length);
        const olead = G.lead === op ? 0 : 1;
        oh.forEach((t, i) => {
            const s = spriteOf(t);
            if (dealing && i * 2 + olead >= dealStep) { T.set(s.k, centerT(s.k, ci++)); return; }
            const pos = ol(i);
            T.set(s.k, { slot: 'O' + i, x: pos.x, y: pos.y, r: 0, w: pos.w, f: revealOpp ? 1 : 0, z: 2 + i * 0.01, delay: stagger.get(s.k) });
        });

        // بازاڕ
        const dealt = !dealing || dealStep >= 14 + 3;
        G.bone.forEach((t, i) => {
            const s = spriteOf(t);
            if (!dealt) { T.set(s.k, centerT(s.k, ci++)); return; }
            const vis = G.style === 'draw';
            T.set(s.k, {
                slot: 'P', x: Z.pile.x + (i % 2) * 1.5, y: Z.pile.y - Math.min(i, 13) * 1.1,
                r: 0, w: Z.opp.tw, f: 0, z: 1.5 + i * 0.001, al: vis ? 1 : 0
            });
        });

        // پوولی ڕاکێشراو بە پەنجە
        if (drag && drag.moved && T.has(drag.k)) {
            const tg = T.get(drag.k);
            T.set(drag.k, Object.assign({}, tg, { slot: 'D', x: drag.x, y: drag.y, w: Z.tw * 1.08, z: 9, glow: 1, dim: 0, direct: true }));
        }
        return T;
    }

    function stepSprites(T, now, dt) {
        const k = 1 - Math.exp(-dt * 15);
        T.forEach((tg, key) => {
            const s = sprites.get(key);
            if (!s) return;
            const al = tg.al === undefined ? 1 : tg.al;
            if (s.slot !== tg.slot) {
                const d = Math.hypot(tg.x - s.x, tg.y - s.y);
                const big = s.slot.charAt(0) !== tg.slot.charAt(0);
                const dur = tg.dur || (tg.direct ? 0 : big ? clamp(240 + d * 0.5, 300, 640) : 220);
                if (tg.slot === 'B' && s.slot !== 'B' && s.slot !== '') s.landing = true;
                s.tw = dur ? { x: s.x, y: s.y, r: s.r, w: s.w, f: s.f, al: s.al, t0: now + (tg.delay || 0), dur, arc: big && d > 60 } : null;
                s.slot = tg.slot;
                stagger.delete(key);
            }
            if (s.tw) {
                let p = (now - s.tw.t0) / s.tw.dur;
                if (p < 0) p = 0;
                if (p >= 1) {
                    s.tw = null;
                    s.fly = 0;
                    if (s.landing) { s.landing = false; onLand(s); }
                } else {
                    const e = s.tw.arc ? easeInOut(p) : easeOut(p);
                    s.x = lerp(s.tw.x, tg.x, e);
                    s.y = lerp(s.tw.y, tg.y, e);
                    s.r = s.tw.r + wrapAng(tg.r - s.tw.r) * e;
                    s.fly = s.tw.arc ? Math.sin(p * Math.PI) : 0;
                    s.w = lerp(s.tw.w, tg.w, e) * (1 + s.fly * 0.16);
                    s.f = lerp(s.tw.f, tg.f, e);
                    s.al = lerp(s.tw.al, al, e);
                    s.z = tg.z + (s.tw.arc ? 6 : 0);
                    s.glow += ((tg.glow || 0) - s.glow) * k;
                    s.dim += ((tg.dim || 0) - s.dim) * k;
                    return;
                }
            }
            if (tg.direct) { s.x = tg.x; s.y = tg.y; s.w += (tg.w - s.w) * k; }
            else {
                s.x += (tg.x - s.x) * k;
                s.y += (tg.y - s.y) * k;
                s.w += (tg.w - s.w) * k;
            }
            s.r += wrapAng(tg.r - s.r) * k;
            s.f += (tg.f - s.f) * k;
            s.al += (al - s.al) * k;
            s.z = tg.z;
            s.glow += ((tg.glow || 0) - s.glow) * k;
            s.dim += ((tg.dim || 0) - s.dim) * k;
        });
    }

    // =========================================================================
    // ٩. کاریگەرییەکان (بازنەی زێڕین، پریشک، کۆنفێتی)
    // =========================================================================
    const fx = [];
    let shakeAmt = 0;
    let lastLandAt = 0;
    function onLand(s) {
        const now = performance.now();
        if (now - lastLandAt > 70) {
            sfx('clack', 1);
            haptic(14);
            shakeAmt = Math.max(shakeAmt, 2.2);
        }
        lastLandAt = now;
        fx.push({ type: 'ring', x: s.x, y: s.y, t0: now, dur: 520, r0: s.w * 0.8, r1: s.w * 2.4 });
        for (let i = 0; i < 9; i++) {
            const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 1.6;
            fx.push({ type: 'spark', x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: now, dur: 420 + Math.random() * 200 });
        }
    }
    function confetti() {
        const now = performance.now();
        const cols = ['#fcd34d', '#38bdf8', '#f472b6', '#4ade80', '#ffffff', '#fb923c'];
        for (let i = 0; i < 120; i++) {
            fx.push({
                type: 'conf', x: Math.random() * W, y: -20 - Math.random() * H * 0.3,
                vx: (Math.random() - 0.5) * 1.6, vy: 1.6 + Math.random() * 2.4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
                c: cols[i % cols.length], t0: now, dur: 2600 + Math.random() * 1200
            });
        }
    }
    function drawFx(now) {
        for (let i = fx.length - 1; i >= 0; i--) {
            const e = fx[i];
            const p = (now - e.t0) / e.dur;
            if (p >= 1) { fx.splice(i, 1); continue; }
            if (e.type === 'ring') {
                ctx.beginPath();
                ctx.arc(e.x, e.y, lerp(e.r0, e.r1, easeOut(p)), 0, Math.PI * 2);
                ctx.lineWidth = 3 * (1 - p);
                ctx.strokeStyle = `rgba(253,224,71,${0.75 * (1 - p)})`;
                ctx.stroke();
            } else if (e.type === 'spark') {
                e.x += e.vx; e.y += e.vy; e.vx *= 0.95; e.vy *= 0.95;
                ctx.fillStyle = `rgba(255,236,150,${1 - p})`;
                ctx.fillRect(e.x - 1.5, e.y - 1.5, 3, 3);
            } else if (e.type === 'conf') {
                e.x += e.vx; e.y += e.vy; e.rot += e.vr;
                ctx.save();
                ctx.translate(e.x, e.y); ctx.rotate(e.rot);
                ctx.globalAlpha = p > 0.8 ? (1 - p) * 5 : 1;
                ctx.fillStyle = e.c;
                ctx.fillRect(-4, -2.5, 8, 5);
                ctx.restore();
            }
        }
    }

    // =========================================================================
    // ١٠. وێنەکێشان
    // =========================================================================
    function drawTile(s, now, alphaMul = 1) {
        const al = s.al * alphaMul;
        if (al <= 0.01) return;
        const w = s.w, h = w * 2;
        const devW = w * DPR;
        const lvlW = devW > TEX.lo * 1.05 ? TEX.hi : TEX.lo;
        const sc = w / lvlW;
        const fx_ = Math.abs(Math.cos(s.f * Math.PI));
        const faceUp = s.f >= 0.5;
        let x = s.x, y = s.y;
        if (s.shake) {
            const t = (now - s.shake) / 380;
            if (t >= 1) s.shake = 0;
            else x += Math.sin(t * 40) * 5 * (1 - t);
        }
        const lift = s.fly;
        ctx.save();
        ctx.globalAlpha = al;
        // سێبەر
        const shTex = tex('s', 0, 0, devW);
        ctx.save();
        ctx.translate(x + w * (0.05 + lift * 0.3), y + w * (0.1 + lift * 0.55));
        ctx.rotate(s.r);
        ctx.scale(Math.max(0.15, fx_), 1);
        ctx.globalAlpha = al * (0.75 - lift * 0.3);
        ctx.drawImage(shTex, -shTex.width * sc / 2, -shTex.height * sc / 2, shTex.width * sc, shTex.height * sc);
        ctx.restore();
        // ڕووناکی بۆ پوولی گونجاو
        if (s.glow > 0.02) {
            const gl = tex('g', 0, 0, devW);
            ctx.save();
            ctx.translate(x, y); ctx.rotate(s.r);
            ctx.globalAlpha = al * s.glow * (0.75 + 0.25 * Math.sin(now / 260));
            ctx.drawImage(gl, -gl.width * sc / 2, -gl.height * sc / 2, gl.width * sc, gl.height * sc);
            ctx.restore();
        }
        ctx.translate(x, y);
        // ئەستووری پوول
        ctx.save();
        ctx.translate(0, w * 0.075);
        ctx.rotate(s.r);
        ctx.scale(fx_, 1);
        rrPath(ctx, -w / 2, -h / 2, w, h, w * 0.16);
        ctx.fillStyle = faceUp ? '#b9a67e' : '#0b2667';
        ctx.fill();
        ctx.restore();
        // ڕووی پوول
        ctx.rotate(s.r);
        ctx.scale(fx_, 1);
        const img = faceUp ? tex('f', s.a, s.b, devW) : tex('b', 0, 0, devW);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        if (s.dim > 0.02) {
            rrPath(ctx, -w / 2, -h / 2, w, h, w * 0.16);
            ctx.fillStyle = `rgba(8,16,48,${0.42 * s.dim})`;
            ctx.fill();
        }
        ctx.restore();
    }

    function drawGhosts(now) {
        if (!ghosts.length) return;
        const pulse = 0.5 + 0.5 * Math.sin(now / 220);
        ghosts.forEach((g) => {
            const sc = w2s(g.wx, g.wy);
            g.sx = sc.x; g.sy = sc.y;
            const w = cam.u * TS, h = w * 2;
            const near = drag && drag.moved && drag.near === g.side;
            ctx.save();
            ctx.translate(sc.x, sc.y);
            ctx.rotate(g.r);
            if (near) ctx.scale(1.06, 1.06);
            const s = spriteOf(g.t);
            ctx.globalAlpha = near ? 0.75 : 0.38;
            ctx.drawImage(tex('f', s.a, s.b, w * DPR), -w / 2, -h / 2, w, h);
            ctx.globalAlpha = 1;
            rrPath(ctx, -w / 2 - 2, -h / 2 - 2, w + 4, h + 4, w * 0.2);
            ctx.lineWidth = near ? 3 : 2;
            ctx.setLineDash(near ? [] : [6, 4]);
            ctx.strokeStyle = near ? '#fde047' : `rgba(253,224,71,${0.55 + 0.45 * pulse})`;
            ctx.stroke();
            ctx.restore();
        });
    }

    function drawPileBadge() {
        if (!G || G.style !== 'draw' || phase === 'deal' || phase === 'collect') return;
        const n = G.bone.length;
        const x = Z.pile.x + Z.opp.tw + 16, y = Z.pile.y;
        ctx.save();
        ctx.font = '900 11px Vazirmatn, sans-serif';
        const txt = String(n);
        const bw = Math.max(18, ctx.measureText(txt).width + 10);
        rrPath(ctx, x - bw / 2, y - 9, bw, 18, 9);
        ctx.fillStyle = n ? '#f59e0b' : '#64748b';
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, x, y + 0.5);
        ctx.restore();
    }

    let lastFrame = 0;
    function frame(ts) {
        requestAnimationFrame(frame);
        if (!ctx || !byId('domGame').classList.contains('open')) { lastFrame = ts; return; }
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (ts - (lastFrame || ts)) / 1000));
        lastFrame = ts;
        if (zonesDirty) computeZones();

        ensureLayout();
        computeGhosts();
        let box = layout.box ? Object.assign({}, layout.box) : null;
        ghosts.forEach((g) => {
            if (!box) box = Object.assign({}, g.box);
            box.x0 = Math.min(box.x0, g.box.x0); box.y0 = Math.min(box.y0, g.box.y0);
            box.x1 = Math.max(box.x1, g.box.x1); box.y1 = Math.max(box.y1, g.box.y1);
        });
        camFit(box);
        const ck = 1 - Math.exp(-dt * 5);
        cam.u += (cam.tu - cam.u) * ck;
        cam.cx += (cam.tcx - cam.cx) * ck;
        cam.cy += (cam.tcy - cam.cy) * ck;

        const T = computeTargets(now);
        stepSprites(T, now, dt);

        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, W, H);
        else { ctx.fillStyle = '#0b1640'; ctx.fillRect(0, 0, W, H); }

        shakeAmt = shakeAmt > 0.05 ? shakeAmt * 0.82 : 0;
        ctx.save();
        if (shakeAmt) ctx.translate((Math.random() - 0.5) * shakeAmt, (Math.random() - 0.5) * shakeAmt);
        drawGhosts(now);
        const list = [];
        T.forEach((tg, key) => { const s = sprites.get(key); if (s) list.push(s); });
        list.sort((a, b) => a.z - b.z);
        list.forEach((s) => drawTile(s, now));
        ctx.restore();
        drawPileBadge();
        drawFx(now);
    }

    // =========================================================================
    // ١١. دەستلێدان: کلیک یان ڕاکێشانی پوول بۆ سەر مێز
    // =========================================================================
    let drag = null;
    function ptr(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function hitHand(p) {
        let best = null;
        sprites.forEach((s) => {
            if (!s.slot || s.slot.charAt(0) !== 'H') return;
            if (Math.abs(p.x - s.x) <= s.w / 2 + 3 && Math.abs(p.y - s.y) <= s.w + 3) {
                if (!best || s.z > best.z) best = s;
            }
        });
        return best;
    }
    function tileByKey(k) { return myHand().find((t) => Rules.key(t) === k); }
    function nearestGhost(x, y, maxD) {
        let best = null, bd = maxD;
        ghosts.forEach((g) => {
            if (g.sx === undefined) return;
            const d = Math.hypot(g.sx - x, g.sy - y);
            if (d < bd) { bd = d; best = g; }
        });
        return best;
    }
    // ئەگەر هەردوو سەری زنجیرە یەک ژمارەن، لایەک هەڵدەبژێرێت کە شوێنی زیاترە
    function autoSide(t) {
        const sides = Rules.sidesFor(G, t);
        if (sides.length === 1) return sides[0];
        if (sides.length === 2) {
            const e = Rules.ends(G);
            if (e && e[0] === e[1]) return G.root <= G.chain.length - 1 - G.root ? 'L' : 'R';
        }
        return null;
    }
    function playMine(t, side) {
        selectedKey = -1;
        drag = null;
        haptic(10);
        submit({ t: 'play', by: mySeat, k: t, s: side });
    }

    function onDown(e) {
        if (!G || phase !== 'play') return;
        const p = ptr(e);
        const s = hitHand(p);
        if (s) {
            if (!isMyTurn()) { sfx('tick', 0.5); return; }
            if (!canInput()) return;
            const t = tileByKey(s.k);
            if (!t) return;
            if (!Rules.sidesFor(G, t).length) {
                s.shake = performance.now();
                sfx('bad');
                toast('ئەم پوولە ناگونجێت');
                return;
            }
            drag = { k: s.k, t, sx: p.x, sy: p.y, offX: p.x - s.x, offY: p.y - s.y, x: s.x, y: s.y, moved: false, near: null, pid: e.pointerId };
            try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
            return;
        }
        if (selectedKey >= 0 && canInput()) {
            const g = nearestGhost(p.x, p.y, Math.max(44, cam.u * 2.2));
            if (g) { playMine(g.t, g.side); return; }
            selectedKey = -1;
        }
    }
    function onMove(e) {
        if (!drag || (drag.pid !== undefined && e.pointerId !== drag.pid)) return;
        const p = ptr(e);
        if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 8) {
            drag.moved = true;
            selectedKey = drag.k;
            sfx('tick', 0.6);
        }
        if (!drag.moved) return;
        drag.x = p.x - drag.offX;
        drag.y = p.y - drag.offY;
        const g = nearestGhost(drag.x, drag.y, Math.max(70, cam.u * 3.2));
        const side = g ? g.side : null;
        if (side !== drag.near) { drag.near = side; if (side) { sfx('tick', 0.8); haptic(6); } }
    }
    function onUp(e) {
        if (!drag || (drag.pid !== undefined && e.pointerId !== drag.pid)) return;
        const d = drag;
        drag = null;
        if (!canInput()) return;
        const t = tileByKey(d.k);
        if (!t) return;
        if (d.moved) {
            if (d.near) { playMine(t, d.near); return; }
            const B = Z.table;
            const inBoard = d.x > B.x && d.x < B.x + B.w && d.y > B.y && d.y < B.y + B.h;
            const side = autoSide(t);
            if (inBoard && side) { playMine(t, side); return; }
            selectedKey = Rules.sidesFor(G, t).length > 1 ? d.k : -1;
            return;
        }
        // کلیک
        const side = autoSide(t);
        if (side) { playMine(t, side); return; }
        selectedKey = selectedKey === d.k ? -1 : d.k;
        sfx('tick');
        if (selectedKey >= 0) toast('شوێنێک هەڵبژێرە: چەپ یان ڕاست');
    }
    if (canvas.addEventListener) {
        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', () => { drag = null; });
    }

    // =========================================================================
    // ١٢. ڕەوتی یاری
    // =========================================================================
    let flowTimer = null;
    let turnKey = '', turnDeadline = 0, timeoutKey = '', proxyKey = '';
    let matchBet = BET_LEVELS[2];
    let resultShown = false, paid = false;
    const rid = () => Math.random().toString(36).slice(2, 10);

    function later(fn, ms) {
        const ses = session;
        return setTimeout(() => { if (ses === session) fn(); }, ms);
    }

    function snapAllToCenter() {
        const cx = Z.board.x + Z.board.w / 2, cy = Z.board.y + Z.board.h / 2;
        Rules.fullSet().forEach((t, i) => {
            const s = spriteOf(t);
            s.x = cx; s.y = cy - i * 0.7; s.r = 0; s.w = Z.tw * 0.62; s.f = 0; s.al = 1;
            s.slot = 'C'; s.tw = null; s.landing = false;
        });
    }

    function startDeal(hadPrev) {
        revealOpp = false;
        selectedKey = -1;
        drag = null;
        stagger.clear();
        handOrder = G.hands[mySeat].slice().sort((a, b) => (a[0] - b[0]) || (a[1] - b[1])).map(Rules.key);
        const go = () => {
            phase = 'deal';
            dealStart = performance.now();
            for (let i = 0; i < 14; i++) later(() => sfx('slide', 0.45), i * DEAL_STEP_MS);
            later(() => {
                if (phase !== 'deal') return;
                phase = 'play';
                if (G.result) onRoundEnd(); else scheduleTurn();
                updateHud();
            }, 14 * DEAL_STEP_MS + 520);
        };
        if (hadPrev) { phase = 'collect'; later(go, 520); }
        else { snapAllToCenter(); go(); }
        showSplash(G.round <= 1 ? 'دۆمینە' : `دەوری ${G.round}`, `<span>${G.target}</span><span>🚩</span>`, 1100);
        updateHud();
    }

    // هەموو گۆڕانکارییەکی دۆخ (لێرەوە یان لە ئۆنڵاینەوە) بەم ڕێگایەدا تێدەپەڕێت
    function commitState(ng) {
        const prev = G;
        G = ng;
        const last = G.last || {};
        const newDeal = last.t === 'deal' && (!prev || prev.round !== G.round || !!prev.result);
        if (newDeal) {
            clearTimeout(flowTimer);
            startDeal(!!prev);
            return;
        }
        if (last.t === 'play') {
            if (last.by !== mySeat) sfx('slide', 0.6);
            inputLockUntil = performance.now() + 160;
        } else if (last.t === 'draw') {
            const h = G.hands[last.by];
            h.slice(h.length - last.n).forEach((t, i) => stagger.set(Rules.key(t), i * 170));
            inputLockUntil = performance.now() + last.n * 170 + 420;
            if (last.by !== mySeat) toast(`${players.opp.name} ${last.n} پوولی ڕاکێشا`);
            else toast(`${last.n} پوول ڕاکێشرا`);
        } else if (last.t === 'pass') {
            bubble(last.by === mySeat ? 'me' : 'opp', 'پاس ✋');
            sfx('pass');
        }
        if (G.result && (!prev || !prev.result)) {
            clearTimeout(flowTimer);
            if (phase === 'play') phase = 'round';
            later(onRoundEnd, last.t === 'play' ? 700 : 350);
        } else if (phase === 'play' || phase === 'round' || phase === 'idle') {
            phase = 'play';
            scheduleTurn();
        }
        updateHud();
    }

    function scheduleTurn() {
        clearTimeout(flowTimer);
        if (!G || G.result || phase !== 'play') return;
        const key = G.v + ':' + G.turn;
        if (key !== turnKey) {
            turnKey = key;
            turnDeadline = Date.now() + TURN_MS;
            if (G.turn === mySeat && (!G.last || G.last.t !== 'draw')) sfx('turn');
        }
        const wait = Math.max(0, inputLockUntil - performance.now());
        if (G.turn === mySeat) {
            const fa = Rules.forcedAction(G, mySeat);
            if (fa) flowTimer = later(() => submit(fa), wait + (fa.t === 'draw' ? 650 : 950));
        } else if (mode === 'bot') {
            flowTimer = later(botTurn, wait + 650 + Math.random() * 750);
        }
        updateHud();
    }

    function botTurn() {
        if (!G || G.result || phase !== 'play' || G.turn === mySeat) return;
        const seat = 1 - mySeat;
        const fa = Rules.forcedAction(G, seat);
        if (fa) { submit(fa); return; }
        const pick = Rules.botPick(G, seat, 1.6);   // کەمێک هەڵەی مرۆڤانە
        if (!pick) return;
        submit({ t: 'play', by: seat, k: pick.t, s: pick.side });
        if (Math.random() < 0.07) later(() => bubble('opp', BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)], true), 900);
    }

    // proxy = یاری لە جیاتی ڕکابەری وەستاو (تەنها لە ئۆنڵاین و بێ گۆڕانی ناوخۆیی)
    function submit(act, proxy = false) {
        if (!G || phase !== 'play' || G.result || G.turn !== act.by) return false;
        let ng;
        try { ng = Rules.apply(G, act); } catch (e) { console.warn('[domino]', e.message); return false; }
        ng.id = rid();
        ng.bet = G.bet;
        if (mode === 'online') {
            pushState(ng, G.v);
            if (proxy) return true;
        }
        commitState(ng);
        return true;
    }

    function onTimeout(left) {
        if (!G || G.result || phase !== 'play') return;
        if (G.turn === mySeat) {
            if (timeoutKey === turnKey) return;
            timeoutKey = turnKey;
            const fa = Rules.forcedAction(G, mySeat);
            if (fa) { submit(fa); return; }
            const pick = Rules.botPick(G, mySeat, 0);
            if (pick) { toast('کات تەواو بوو — پوولێک بە خۆکاری دانرا'); submit({ t: 'play', by: mySeat, k: pick.t, s: pick.side }); }
        } else if (mode === 'online' && left < -OPP_GRACE_MS) {
            if (proxyKey === turnKey) return;
            proxyKey = turnKey;
            const seat = G.turn;
            const fa = Rules.forcedAction(G, seat);
            const pick = fa ? null : Rules.botPick(G, seat, 0);
            const act = fa || (pick ? { t: 'play', by: seat, k: pick.t, s: pick.side } : null);
            if (act) submit(act, true);
        }
    }

    function tick() {
        const meAv = byId('dgMeAv'), opAv = byId('dgOppAv');
        if (!G || phase !== 'play' || G.result) {
            meAv.classList.remove('timer-on', 'urgent');
            opAv.classList.remove('timer-on', 'urgent');
            return;
        }
        const left = turnDeadline - Date.now();
        const av = G.turn === mySeat ? meAv : opAv;
        const other = av === meAv ? opAv : meAv;
        other.classList.remove('timer-on', 'urgent');
        av.classList.add('timer-on');
        av.classList.toggle('urgent', left < 5000);
        av.style.setProperty('--turn', clamp(left / TURN_MS, 0, 1).toFixed(3));
        if (left <= 0) onTimeout(left);
    }
    setInterval(tick, 200);

    function onRoundEnd() {
        if (!G || !G.result) return;
        phase = 'round';
        revealOpp = true;
        selectedKey = -1;
        drag = null;
        const r = G.result;
        const oppName = players.opp.name;
        let title, sub;
        if (r.w === -1) { title = 'یەکسان 🤝'; sub = '<span>هیچ خاڵێک نەدرا</span>'; }
        else if (r.why === 'domino') {
            title = r.w === mySeat ? 'دۆمینە! 🏆' : `${escapeHtml(oppName)} تەواوی کرد`;
            sub = `<span>+${r.pts} خاڵ</span>`;
        } else {
            title = 'یاری داخرا 🔒';
            sub = `<span>${r.w === mySeat ? 'تۆ' : escapeHtml(oppName)} +${r.pts} خاڵ</span>`;
        }
        showSplash(title, sub, 2400);
        sfx(r.w === mySeat ? 'win' : r.w === -1 ? 'pass' : 'lose');
        if (r.w === mySeat) haptic([20, 40, 20]);
        updateHud();
        if (G.over) { later(() => showResult(), 2700); return; }
        const round = G.round;
        const dealNext = () => {
            if (!G || !G.result || G.over || G.round !== round) return;
            const ng = Rules.deal(G);
            ng.id = rid();
            ng.bet = G.bet;
            if (mode === 'online') pushState(ng, G.v);
            commitState(ng);
        };
        if (mode === 'bot') later(dealNext, 3400);
        else later(dealNext, onl && onl.isHost ? 3400 : 8000);   // میوان تەنها ئەگەر خانەخوێ وەستا بوو
    }

    function showResult(forfeitWin) {
        if (resultShown) return;
        resultShown = true;
        phase = 'over';
        clearTimeout(flowTimer);
        const won = forfeitWin !== undefined ? !!forfeitWin : (G && G.over ? G.over.w === mySeat : false);
        if (won) { payPrize(); confetti(); sfx('win'); } else sfx('lose');
        recordStats(won);
        byId('dmResIcon').textContent = won ? '🏆' : '😔';
        byId('dmResTitle').textContent = forfeitWin ? 'ڕکابەر ڕۆیشت — بردتەوە!' : (won ? 'بردتەوە!' : 'دۆڕاندت');
        const ms = G ? G.scores[mySeat] : 0, os = G ? G.scores[1 - mySeat] : 0;
        const line = byId('dmResScore');
        line.innerHTML = '';
        const a = document.createElement('span'); a.textContent = ms; if (won) a.className = 'win';
        const sep = document.createElement('small'); sep.textContent = '—';
        const b = document.createElement('span'); b.textContent = os; if (!won) b.className = 'win';
        line.append(a, sep, b);
        byId('dmResPrize').classList.toggle('lost', !won);
        byId('dmResPrizeTxt').textContent = won ? '+' + fmtFull(matchBet * 2) : '−' + fmtFull(matchBet);
        byId('dmResult').classList.add('open');
        if (mode === 'online') later(() => cleanupOnline(true), 1500);
    }

    // =========================================================================
    // ١٣. شریتی زانیاری (HUD)، بڵق، پەیام
    // =========================================================================
    function escapeHtml(s) {
        const d = document.createElement('div');
        d.textContent = String(s == null ? '' : s);
        return d.innerHTML;
    }
    const shownScore = { me: 0, opp: 0 };
    function animateScore(el, from, to, who) {
        if (from === to) { el.textContent = to; return; }
        const t0 = performance.now(), dur = 900;
        el.classList.add('bump');
        sfx('score');
        const stepFn = () => {
            const p = Math.min(1, (performance.now() - t0) / dur);
            el.textContent = Math.round(lerp(from, to, easeOut(p)));
            if (p < 1) requestAnimationFrame(stepFn);
            else { el.classList.remove('bump'); el.textContent = shownScore[who]; }
        };
        requestAnimationFrame(stepFn);
    }
    function setImg(el, src) {
        const want = src || 'images.png/controller.png';
        if (el.getAttribute('src') !== want) el.setAttribute('src', want);
    }

    function updateHud() {
        byId('dgMeName').textContent = players.me.name;
        byId('dgOppName').textContent = players.opp.name;
        setImg(byId('dgMeAvImg'), players.me.avatar);
        setImg(byId('dgOppAvImg'), players.opp.avatar);
        if (!G) return;
        const op = 1 - mySeat;
        const ms = G.scores[mySeat], os = G.scores[op];
        if (ms !== shownScore.me) { const f = shownScore.me; shownScore.me = ms; animateScore(byId('dgMeScore'), f, ms, 'me'); }
        if (os !== shownScore.opp) { const f = shownScore.opp; shownScore.opp = os; animateScore(byId('dgOppScore'), f, os, 'opp'); }
        byId('dgRoundTxt').textContent = Math.max(1, G.round);
        byId('dgTargetTxt').textContent = G.target;
        byId('dgPotTxt').textContent = fmtNum((G.bet || matchBet) * 2);
        const tag = mode === 'online' ? 'ئۆنڵاین' : 'بۆت';
        byId('dgOppSub').textContent = `${G.hands[op].length} پوول • ${tag}`;

        let hint = '';
        if (phase === 'deal' || phase === 'collect') hint = 'دابەشکردنی پوولەکان...';
        else if (phase === 'play' && !G.result) {
            if (G.turn === mySeat) {
                if (Rules.canMove(G, mySeat)) {
                    hint = (!G.chain.length && G.opening >= 0) ? `بە جووتی ${G.opening}|${G.opening} دەست پێبکە` : 'نۆرەی تۆیە — پوولێک دابنێ';
                } else hint = (G.style === 'draw' && G.bone.length) ? 'هیچت ناگونجێت — ڕاکێشان...' : 'هیچت ناگونجێت — پاس';
            } else hint = `چاوەڕێی ${players.opp.name}...`;
        } else if (phase === 'round' || G.result) hint = `خاڵی دەستت: ${Rules.handPips(G.hands[mySeat])}`;
        byId('dgMeSub').textContent = hint;
        const playing = phase === 'play' && !G.result;
        byId('dgMe').classList.toggle('turn', playing && G.turn === mySeat);
        byId('dgOpp').classList.toggle('turn', playing && G.turn !== mySeat);
    }

    function bubble(who, text, big) {
        const host = byId(who === 'me' ? 'dgMe' : 'dgOpp');
        host.querySelectorAll('.dg-bubble').forEach((b) => b.remove());
        const el = document.createElement('div');
        el.className = 'dg-bubble' + (big ? ' big' : '');
        el.textContent = text;
        host.appendChild(el);
        setTimeout(() => el.classList.add('out'), 2400);
        setTimeout(() => el.remove(), 2800);
    }

    let splashTimer = null;
    function showSplash(title, subHtml, ms) {
        const el = byId('dgSplash');
        byId('dgSplashTitle').textContent = title;
        byId('dgSplashSub').innerHTML = subHtml || '';
        el.style.top = (Z.table.y - 0) + 'px';
        el.style.height = Z.table.h + 'px';
        el.style.bottom = 'auto';
        el.classList.add('show');
        clearTimeout(splashTimer);
        splashTimer = setTimeout(() => el.classList.remove('show'), ms || 1200);
    }

    let toastTimer = null;
    function toast(msg, ms = 1600) {
        const el = byId('dgToast');
        el.textContent = msg;
        el.style.top = (Z.table.y + 10) + 'px';
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), ms);
    }

    // =========================================================================
    // ١٤. ئۆنڵاین — یەک دۆخی تەواو لە Firebase ، هەر نووسینێک بە transaction
    // =========================================================================
    let onl = null;      // { key, code, base, isHost, stateRef, chatRef, joinedAt, mon }
    let priv = null;     // ژووری تایبەت لە کاتی چاوەڕوانیدا

    const encT = (arr) => (arr && arr.length ? arr.map((t) => '' + t[0] + t[1]).join(',') : '-');
    const decT = (s) => (!s || s === '-' ? [] : String(s).split(',').map((x) => [+x[0], +x[1]]));
    function encodeState(g) {
        return {
            v: g.v, id: g.id || '', round: g.round, s0: g.scores[0], s1: g.scores[1],
            h0: encT(g.hands[0]), h1: encT(g.hands[1]), bone: encT(g.bone), chain: encT(g.chain), root: g.root,
            turn: g.turn, lead: g.lead, opening: g.opening, passes: g.passes,
            m0: g.miss[0].join('') || '-', m1: g.miss[1].join('') || '-',
            last: g.last ? { t: g.last.t, by: g.last.by, k: g.last.k ? '' + g.last.k[0] + g.last.k[1] : '-', s: g.last.s || '-', n: g.last.n || 0 } : { t: '-', by: -1 },
            res: g.result ? { w: g.result.w, pts: g.result.pts, why: g.result.why, a: g.result.sums[0], b: g.result.sums[1] } : 0,
            over: g.over ? { w: g.over.w } : 0,
            starter: g.starter, style: g.style, target: g.target, bet: g.bet || 0
        };
    }
    function decodeState(d) {
        const lt = d.last || {};
        const last = lt.t && lt.t !== '-' ? { t: lt.t, by: lt.by } : null;
        if (last && lt.k && lt.k !== '-') last.k = [+lt.k[0], +lt.k[1]];
        if (last && lt.s && lt.s !== '-') last.s = lt.s;
        if (last && lt.n) last.n = lt.n;
        const missOf = (m) => (!m || m === '-' ? [] : String(m).split('').map(Number));
        return {
            v: d.v, id: d.id || '', round: d.round || 1, scores: [d.s0 || 0, d.s1 || 0],
            hands: [decT(d.h0), decT(d.h1)], bone: decT(d.bone), chain: decT(d.chain), root: d.root || 0,
            turn: d.turn || 0, lead: d.lead || 0, opening: d.opening === undefined ? -1 : d.opening, passes: d.passes || 0,
            miss: [missOf(d.m0), missOf(d.m1)], last,
            result: d.res ? { w: d.res.w, pts: d.res.pts, why: d.res.why, sums: [d.res.a, d.res.b] } : null,
            over: d.over ? { w: d.over.w } : null,
            starter: d.starter === undefined ? -1 : d.starter, style: d.style || 'draw', target: d.target || 101, bet: d.bet || 0
        };
    }

    function pushState(ng, expectV) {
        if (!onl) return;
        const data = encodeState(ng);
        const ref = onl.stateRef;
        ref.transaction((cur) => {
            if (cur && cur.forfeit !== undefined && cur.forfeit !== null) return undefined;
            if (cur === null || cur === undefined) return expectV === null ? data : data;
            const cv = cur.v || 0;
            if (expectV === null) return cv ? undefined : data;
            if (cv !== expectV) return undefined;
            return data;
        }).then((res) => {
            if (res && res.committed === false) resyncOnline();
        }).catch(() => resyncOnline());
    }
    function resyncOnline() {
        if (!onl) return;
        const ses = session;
        onl.stateRef.once('value').then((snap) => {
            if (ses !== session || !onl) return;
            const d = snap.val();
            if (d && d.v) commitState(decodeState(d));
        }).catch(() => {});
    }

    function onRemoteState(snap) {
        if (!onl) return;
        const d = snap.val();
        if (!d) {
            if (G && (phase === 'play' || phase === 'deal' || phase === 'round' || phase === 'collect')) onOppLeft();
            return;
        }
        if (d.forfeit !== undefined && d.forfeit !== null) {
            if (d.forfeit !== mySeat && phase !== 'over') onOppLeft();
            return;
        }
        if (!d.v) return;
        if (G && (d.v < G.v || (d.v === G.v && d.id === G.id))) return;
        commitState(decodeState(d));
    }
    function onRemoteChat(snap) {
        const m = snap.val();
        if (!m || !onl || m.by === mySeat || (m.ts || 0) < onl.joinedAt - 3000) return;
        const txt = String(m.m || '').slice(0, 60);
        if (txt) bubble('opp', txt, CHAT_EMOJIS.includes(txt));
    }

    function beginOnline(info, gameKey) {
        cleanupOnline(false);
        session++;
        resetBoard();
        mode = 'online';
        mySeat = info.mySeat || 0;
        const meP = getMe();
        const list = info.players || [];
        const opp = list.find((p) => p && p.uid !== meP.uid) || {};
        players = {
            me: { name: meP.name, avatar: meP.avatar },
            opp: { name: opp.name || 'ڕکابەر', avatar: opp.avatar || 'images.png/controller.png' }
        };
        const base = `rooms/${gameKey}/${info.roomCode}`;
        onl = {
            key: gameKey, code: info.roomCode, base, isHost: !!info.isHost,
            stateRef: ykDB.ref(base + '/state'), chatRef: ykDB.ref(base + '/chat'), joinedAt: Date.now(), mon: null
        };
        showGame();
        onl.stateCb = onl.stateRef.on('value', onRemoteState);
        onl.chatCb = onl.chatRef.on('child_added', onRemoteChat);
        if (onl.isHost) {
            const g0 = Rules.deal(Rules.newMatch({ style: cfg.style, target: cfg.target }));
            g0.id = rid();
            g0.bet = matchBet;
            pushState(g0, null);
        }
        updateHud();
    }

    // پشکنینی ئامادەبوونی ڕکابەر بۆ ژووری تایبەت
    function startPresenceMonitor() {
        if (!onl) return;
        const meP = getMe();
        const ses = session;
        onl.mon = setInterval(() => {
            if (!onl || ses !== session || phase === 'over') return;
            ykDB.ref(onl.base + '/players').once('value').then((snap) => {
                if (!onl || ses !== session) return;
                const ps = Object.values(snap.val() || {}).filter((p) => p && p.uid !== meP.uid);
                const now = Date.now();
                if (ps.length && ps.every((p) => p.online === false || now - (p.lastSeen || now) > 16000)) onOppLeft();
            }).catch(() => {});
        }, 4000);
    }

    function onOppLeft() {
        if (mode !== 'online' || phase === 'over' || phase === 'idle' || resultShown) return;
        toast(`${players.opp.name} یارییەکەی جێهێشت`, 2200);
        showResult(true);
    }

    function cleanupOnline(leaveRoom) {
        if (onl) {
            try { onl.stateRef.off('value', onl.stateCb); } catch (e) {}
            try { onl.chatRef.off('child_added', onl.chatCb); } catch (e) {}
            clearInterval(onl.mon);
            onl = null;
            if (leaveRoom && window.YariOnline) { try { YariOnline.leaveRoom(); } catch (e) {} }
        }
    }

    function startOnline() {
        if (!window.YariOnline || !window.ykDB) { alert('پەیوەندی ئۆنڵاین بەردەست نییە، دواتر هەوڵبدەرەوە.'); return; }
        matchBet = betOf();
        if (!chargeFee(matchBet)) return;
        let started = false;
        const key = `domino_${cfg.style}_${cfg.target}_${matchBet}`;
        YariOnline.openLobby({
            gameType: key,
            gameTitle: 'دۆمینە',
            maxPlayers: 2,
            initialState: { started: false },
            onGameStart: (info) => { started = true; beginOnline(info, key); },
            onCancel: () => { if (!started) refundFee(); },
            onOpponentLeft: () => onOppLeft()
        });
    }

    // ---------- ژووری تایبەت ----------
    function privUI(waiting, code, status) {
        byId('dmPrivMain').style.display = waiting ? 'none' : 'flex';
        byId('dmPrivWait').style.display = waiting ? 'flex' : 'none';
        if (code) byId('dmPrivCode').textContent = code;
        if (status) byId('dmPrivStatus').textContent = status;
    }
    function openPrivate() {
        priv = null;
        privUI(false);
        byId('dmPrivInput').value = '';
        byId('dmPrivate').classList.add('open');
    }
    function watchPrivate(code, isHost) {
        const ref = ykDB.ref(`rooms/domino_private/${code}`);
        priv.ref = ref;
        priv.cb = ref.on('value', (snap) => {
            if (!priv || priv.started) return;
            const room = snap.val();
            if (!room) { privUI(true, code, 'ژوورەکە داخرا'); return; }
            const list = Object.values(room.players || {}).sort((a, b) => a.seat - b.seat);
            if (isHost && room.status === 'waiting' && list.length >= 2) YariOnline.startMatch();
            if (room.status === 'playing') {
                priv.started = true;
                ref.off('value', priv.cb);
                byId('dmPrivate').classList.remove('open');
                const meP = getMe();
                const mine = list.find((p) => p.uid === meP.uid) || { seat: isHost ? 0 : 1 };
                YariOnline.startHeartbeatMonitor(null);
                beginOnline({ roomCode: code, isHost, mySeat: mine.seat, players: list }, 'domino_private');
                startPresenceMonitor();
                priv = null;
            } else {
                privUI(true, code, list.length >= 2 ? 'هاوڕێکەت هات! دەست پێدەکات...' : 'چاوەڕێی هاوڕێکەت...');
            }
        });
    }
    async function createPrivate() {
        if (!window.YariOnline || !window.ykDB) return;
        matchBet = betOf();
        if (!chargeFee(matchBet)) return;
        priv = { charged: true };
        privUI(true, '······', 'دروستکردنی ژوور...');
        try {
            const res = await YariOnline.createRoom('domino_private', 2, { cfg: { style: cfg.style, target: cfg.target, bet: matchBet } });
            if (!priv) return;
            priv.code = res.code;
            privUI(true, res.code, 'چاوەڕێی هاوڕێکەت...');
            watchPrivate(res.code, true);
        } catch (e) {
            refundFee();
            priv = null;
            privUI(false);
            alert('دروستکردنی ژوور سەرکەوتوو نەبوو.');
        }
    }
    async function joinPrivate() {
        if (!window.YariOnline || !window.ykDB) return;
        const code = String(byId('dmPrivInput').value || '').replace(/\D/g, '');
        if (code.length !== 6) { alert('کۆدەکە ٦ ژمارەیە.'); return; }
        try {
            const snap = await ykDB.ref(`rooms/domino_private/${code}`).once('value');
            const room = snap.val();
            if (!room || room.status !== 'waiting') { alert('ئەم ژوورە نەدۆزرایەوە یان یاری دەستی پێکردووە.'); return; }
            const rc = (room.state && room.state.cfg) || {};
            cfg.style = rc.style === 'block' ? 'block' : 'draw';
            cfg.target = TARGETS.includes(rc.target) ? rc.target : 101;
            matchBet = BET_LEVELS.includes(rc.bet) ? rc.bet : betOf();
            if (!chargeFee(matchBet)) return;
            priv = { charged: true, code };
            await YariOnline.joinRoom('domino_private', code);
            privUI(true, code, 'چاوەڕێی دەستپێکردن...');
            watchPrivate(code, false);
        } catch (e) {
            if (priv && priv.charged) refundFee();
            priv = null;
            alert((e && e.message) || 'چوونە ژوورەوە سەرکەوتوو نەبوو.');
        }
    }
    function cancelPrivate() {
        if (priv && !priv.started) {
            if (priv.ref && priv.cb) priv.ref.off('value', priv.cb);
            if (window.YariOnline) YariOnline.leaveRoom();
            if (priv.charged) refundFee();
        }
        priv = null;
        byId('dmPrivate').classList.remove('open');
    }

    // =========================================================================
    // ١٥. جزدان و ئامار
    // =========================================================================
    function chargeFee(bet) {
        paid = false;
        if (!window.YariWallet) return true;
        const ok = YariWallet.spendGold(bet);
        if (!ok) {
            alert('زێڕی پێویستت نییە!');
            if (YariWallet.openStore) YariWallet.openStore('gold');
            return false;
        }
        return true;
    }
    function refundFee() {
        if (window.YariWallet) YariWallet.addGold(matchBet);
    }
    function payPrize() {
        if (paid) return;
        paid = true;
        if (window.YariWallet) YariWallet.addGold(matchBet * 2);
    }
    function recordStats(won) {
        try {
            if (!window.firebase || !firebase.apps || !firebase.apps.length) return;
            const uid = getMe().uid;
            const ref = firebase.database().ref(`players/${uid}`);
            ref.child('gamesPlayed').transaction((c) => (c || 0) + 1);
            if (won) ref.child('gamesWon').transaction((c) => (c || 0) + 1);
            ref.child('xp').transaction((c) => (c || 0) + (won ? 50 : 12));
        } catch (e) {}
    }

    // =========================================================================
    // ١٦. لۆبی، چات و دەرچوون
    // =========================================================================
    function renderLobby() {
        byId('dlTabOnline').classList.toggle('active', cfg.opponent === 'online');
        byId('dlTabBot').classList.toggle('active', cfg.opponent === 'bot');
        byId('dlModeDraw').classList.toggle('active', cfg.style === 'draw');
        byId('dlModeBlock').classList.toggle('active', cfg.style === 'block');
        document.querySelectorAll('.dl-target').forEach((b) => b.classList.toggle('active', Number(b.dataset.target) === cfg.target));
        byId('dlBetVal').textContent = fmtFull(betOf());
        byId('dlBetPrize').textContent = fmtFull(betOf() * 2);
        const minus = document.querySelector('.dl-minus'), plus = document.querySelector('.dl-plus');
        if (minus) minus.disabled = cfg.betIdx <= 0;
        if (plus) plus.disabled = cfg.betIdx >= BET_LEVELS.length - 1;
        byId('dlStartLbl').textContent = cfg.opponent === 'online' ? 'دەستپێکردن' : 'دەستپێکردن دژی بۆت';
        byId('dlPrivateBtn').style.display = cfg.opponent === 'online' ? '' : 'none';
        if (window.YariWallet && YariWallet.updateWalletUI) { try { YariWallet.updateWalletUI(); } catch (e) {} }
    }

    function resetBoard() {
        clearTimeout(flowTimer);
        sprites.clear();
        fx.length = 0;
        cam.init = false;
        handOrder = [];
        stagger.clear();
        revealOpp = false;
        selectedKey = -1;
        drag = null;
        layoutKey = '';
        turnKey = ''; timeoutKey = ''; proxyKey = '';
        inputLockUntil = 0;
        resultShown = false;
        shownScore.me = 0; shownScore.opp = 0;
        byId('dgMeScore').textContent = '0';
        byId('dgOppScore').textContent = '0';
        G = null;
        phase = 'idle';
        byId('dgSplash').classList.remove('show');
        document.querySelectorAll('.dg-bubble').forEach((b) => b.remove());
    }
    function showGame() {
        byId('domLobby').classList.add('hidden');
        byId('domGame').classList.add('open');
        ['dmResult', 'dmLeave', 'dmChat', 'dmPrivate'].forEach((id) => byId(id).classList.remove('open'));
        zonesDirty = true;
        computeZones();
    }
    function showLobby() {
        session++;
        clearTimeout(flowTimer);
        phase = 'idle';
        G = null;
        byId('domGame').classList.remove('open');
        byId('domLobby').classList.remove('hidden');
        ['dmResult', 'dmLeave', 'dmChat'].forEach((id) => byId(id).classList.remove('open'));
        renderLobby();
    }

    function startBot() {
        matchBet = betOf();
        if (!chargeFee(matchBet)) return;
        cleanupOnline(true);
        session++;
        resetBoard();
        mode = 'bot';
        mySeat = 0;
        const bp = BOT_PROFILES[Math.floor(Math.random() * BOT_PROFILES.length)];
        const meP = getMe();
        players = { me: { name: meP.name, avatar: meP.avatar }, opp: { name: bp.name, avatar: bp.avatar } };
        showGame();
        const g0 = Rules.deal(Rules.newMatch({ style: cfg.style, target: cfg.target }));
        g0.id = rid();
        g0.bet = matchBet;
        commitState(g0);
    }

    function askLeave() {
        if (phase === 'over' || phase === 'idle' || !G) { leave(true); return; }
        byId('dmLeaveText').textContent = mode === 'online'
            ? 'ئەگەر ئێستا دەربچیت، یارییەکە دەدۆڕێنیت و گرەوەکە بۆ ڕکابەرەکەت دەچێت.'
            : 'ئەگەر ئێستا دەربچیت، یارییەکە دەدۆڕێنیت.';
        byId('dmLeave').classList.add('open');
    }
    function leave(silent) {
        byId('dmLeave').classList.remove('open');
        if (mode === 'online' && onl && phase !== 'over') {
            try { onl.stateRef.child('forfeit').set(mySeat); } catch (e) {}
        }
        if (!silent && phase !== 'over' && G) recordStats(false);
        cleanupOnline(true);
        showLobby();
    }

    let chatBuilt = false;
    function openChat() {
        if (!chatBuilt) {
            chatBuilt = true;
            const em = byId('dmChatEmojis'), ph = byId('dmChatPhrases');
            CHAT_EMOJIS.forEach((e) => {
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'dm-emoji'; b.textContent = e;
                b.onclick = () => sendChat(e);
                em.appendChild(b);
            });
            CHAT_PHRASES.forEach((p) => {
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'dm-chip'; b.textContent = p;
                b.onclick = () => sendChat(p);
                ph.appendChild(b);
            });
        }
        byId('dmChat').classList.add('open');
    }
    let lastChatAt = 0;
    function sendChat(text) {
        text = String(text || '').trim().slice(0, 60);
        if (!text) return;
        const now = Date.now();
        if (now - lastChatAt < 900) return;
        lastChatAt = now;
        byId('dmChat').classList.remove('open');
        bubble('me', text, CHAT_EMOJIS.includes(text));
        if (mode === 'online' && onl) {
            try { onl.chatRef.push({ by: mySeat, m: text, ts: now }); } catch (e) {}
        } else if (mode === 'bot' && Math.random() < 0.55) {
            later(() => bubble('opp', BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)], Math.random() < 0.5), 1100 + Math.random() * 900);
        }
    }
    function sendInput() {
        const inp = byId('dmChatInput');
        const v = inp.value;
        inp.value = '';
        sendChat(v);
    }

    function toggleSound() {
        soundOn = !soundOn;
        try { localStorage.setItem('yk_dom_sound', soundOn ? 'on' : 'off'); } catch (e) {}
        const i = byId('dgSoundBtn').querySelector('i');
        if (i) i.className = soundOn ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
    }

    // =========================================================================
    // ١٧. API و دەستپێکردن
    // =========================================================================
    window.Domino = {
        setOpponent: (o) => { cfg.opponent = o === 'bot' ? 'bot' : 'online'; saveCfg(); renderLobby(); sfx('tick'); },
        setStyle: (s) => { cfg.style = s === 'block' ? 'block' : 'draw'; saveCfg(); renderLobby(); sfx('tick'); },
        setTarget: (t) => { if (TARGETS.includes(t)) { cfg.target = t; saveCfg(); renderLobby(); sfx('tick'); } },
        stepBet: (d) => { cfg.betIdx = clamp(cfg.betIdx + (d > 0 ? 1 : -1), 0, BET_LEVELS.length - 1); saveCfg(); renderLobby(); sfx('tick'); },
        start: () => { if (cfg.opponent === 'bot') startBot(); else startOnline(); },
        openPrivate, createPrivate, joinPrivate, cancelPrivate,
        openRules: () => byId('dmRules').classList.add('open'),
        closeModal: (id) => byId(id).classList.remove('open'),
        askLeave, leave: () => leave(false),
        rematch: () => {
            byId('dmResult').classList.remove('open');
            if (mode === 'bot') startBot();
            else { showLobby(); startOnline(); }
        },
        toLobby: () => { cleanupOnline(true); showLobby(); },
        toggleSound, openChat, sendInput, sendChat
    };
    // ناوە کۆنەکە بۆ گونجان لەگەڵ لاپەڕەکانی تر
    window.startRoyalTeahouseDomino = () => showLobby();

    // بۆ تاقیکردنەوە
    window.__DomTest = {
        Rules, layoutChain, state: () => G, phase: () => phase, mySeat: () => mySeat, mode: () => mode,
        sprites: () => sprites, ghosts: () => ghosts, cam: () => cam, zones: () => Z, xLim: () => xLim,
        submit: (a) => submit(a), playMine, autoSide, load: (g) => commitState(g)
    };

    function init() {
        if (!ctx) return;
        const s = byId('dgSoundBtn').querySelector('i');
        if (s && !soundOn) s.className = 'fa-solid fa-volume-xmark';
        renderLobby();
        window.addEventListener('resize', () => { zonesDirty = true; });
        window.addEventListener('orientationchange', () => { zonesDirty = true; setTimeout(() => { zonesDirty = true; }, 350); });
        document.addEventListener('touchmove', (e) => {
            if (byId('domGame').classList.contains('open') && !e.target.closest('.dm-modal')) e.preventDefault();
        }, { passive: false });
        window.addEventListener('beforeunload', () => {
            if (mode === 'online' && onl && phase !== 'over') { try { onl.stateRef.child('forfeit').set(mySeat); } catch (e) {} }
        });
        requestAnimationFrame(frame);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();s