// ============================================================================
// YARI KURDI - DOMINO ENGINE v3 (Canvas 2D، بێ Phaser)
// کلاسیک و ئەزنیف • ٢ یان ٤ یاریزان (٢ بەرامبەر ٢) • زنجیرەی مارئاسا و سپینەر
// ============================================================================
(function () {
    'use strict';

    const DUMMY = document.createElement('div');
    const byId = (id) => document.getElementById(id) || DUMMY;

    // =========================================================================
    // ١. ڕێکخستنەکان
    // =========================================================================
    const TURN_MS = 20000;                 // کاتی هەر نۆرەیەک
    const OPP_GRACE_MS = 7000;             // دوای ئەم کاتە یاری لە جیاتی یاریزانی وەستاو دەکرێت
    const BET_LEVELS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
    const TARGETS = [51, 101, 151];
    const BOT_PROFILES = [
        { name: 'کاروان', avatar: 'images.png/controller.png' },
        { name: 'شێرکۆ', avatar: 'images.png/controller.png' },
        { name: 'ئاریان', avatar: 'images.png/controller.png' },
        { name: 'هێمن', avatar: 'images.png/controller.png' },
        { name: 'ڕێبین', avatar: 'images.png/controller.png' },
        { name: 'دانا', avatar: 'images.png/controller.png' },
        { name: 'ژیار', avatar: 'images.png/controller.png' }
    ];
    const CHAT_EMOJIS = ['😂', '😎', '🔥', '👏', '😮', '😡', '🤝', '❤️'];
    const CHAT_PHRASES = ['سڵاو 👋', 'یاریەکی خۆش!', 'زۆر باشە 👌', 'خێرا بکە ⏳', 'بەختت باشە 🍀', 'جارێکی تر؟', 'ئای لەم پوولە!', 'سوپاس 🙏'];
    const BOT_REPLIES = ['😎', '👏', 'سەیرکە 😏', 'باشە 👌', '🔥', 'بەختت باشە 🍀'];

    function readCfg() {
        let c = {};
        try { c = JSON.parse(localStorage.getItem('yk_dom_cfg') || '{}') || {}; } catch (e) {}
        return {
            opponent: c.opponent === 'bot' ? 'bot' : 'online',
            style: c.style === 'aznif' ? 'aznif' : 'draw',
            players: c.players === 4 ? 4 : 2,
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
    // پوول = [a, b]
    // مێز = { c: پوولی ناوەڕاست, spin: سپینەرە؟, L/R/U/D: لقەکان }
    // هەر لقێک لیستێکە لە [ناوەوە، دەرەوە] بەرەو دەرەوە
    // تیم = کورسی % 2  (لە ٤ یاریزاندا ٠ و ٢ هاوبەشن، ١ و ٣ هاوبەشن)
    // =========================================================================
    const Rules = (() => {
        const key = (t) => (t[0] <= t[1] ? t[0] * 7 + t[1] : t[1] * 7 + t[0]);
        const same = (x, y) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);
        const isDbl = (t) => t[0] === t[1];
        const handPips = (h) => h.reduce((s, t) => s + t[0] + t[1], 0);
        const has = (t, v) => t[0] === v || t[1] === v;
        const team = (seat) => seat % 2;
        const round5 = (x) => Math.max(0, Math.round(x / 5) * 5);
        const SIDES = ['L', 'R', 'U', 'D'];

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
        const emptyBoard = () => ({ c: null, spin: false, L: [], R: [], U: [], D: [] });
        const cloneBoard = (b) => ({ c: b.c ? b.c.slice() : null, spin: b.spin, L: b.L.map((x) => x.slice()), R: b.R.map((x) => x.slice()), U: b.U.map((x) => x.slice()), D: b.D.map((x) => x.slice()) });
        const boardTiles = (b) => (b.c ? [b.c, ...b.L, ...b.R, ...b.U, ...b.D] : []);
        const boardCount = (b) => (b.c ? 1 + b.L.length + b.R.length + b.U.length + b.D.length : 0);

        // لایەکی مێز کراوەیە؟ (سەرەوە و خوارەوەی سپینەر تەنها دوای ئەوەی چەپ و ڕاستی پڕ بوون)
        function sideOpen(b, s) {
            if (!b.c) return s === 'R';
            if (s === 'L' || s === 'R') return true;
            return b.spin && b.L.length > 0 && b.R.length > 0;
        }
        function endVal(b, s) {
            const arm = b[s];
            if (arm.length) return arm[arm.length - 1][1];
            if (s === 'L') return b.c[0];
            if (s === 'R') return b.c[1];
            return b.c[0];
        }
        function openEnds(b) {
            if (!b.c) return [];
            return SIDES.filter((s) => sideOpen(b, s)).map((s) => endVal(b, s));
        }

        // کۆی سەرە کراوەکان (بۆ ئەزنیف): جووت لە کۆتایی لقێک بە دوو جار دەژمێردرێت
        function endsCount(b) {
            if (!b.c) return 0;
            const tip = (arm) => { const e = arm[arm.length - 1]; return e[0] === e[1] ? e[1] * 2 : e[1]; };
            let s = 0;
            if (b.spin) {
                if (!b.L.length || !b.R.length) s += b.c[0] * 2;
                SIDES.forEach((k) => { if (b[k].length) s += tip(b[k]); });
            } else {
                s += b.L.length ? tip(b.L) : b.c[0];
                s += b.R.length ? tip(b.R) : b.c[1];
            }
            return s;
        }

        function sidesFor(st, t) {
            const b = st.board;
            if (!b.c) {
                if (st.opening >= 0) return (t[0] === st.opening && t[1] === st.opening) ? ['R'] : [];
                return ['R'];
            }
            return SIDES.filter((s) => sideOpen(b, s) && has(t, endVal(b, s)));
        }
        function moves(st, seat) {
            const out = [];
            st.hands[seat].forEach((t, i) => sidesFor(st, t).forEach((side) => out.push({ i, t, side })));
            return out;
        }
        const canMove = (st, seat) => st.hands[seat].some((t) => sidesFor(st, t).length > 0);

        // یەکەم جووت لە ئەزنیف دەبێتە سپینەر و دەبێتە ناوەڕاستی مێز
        function reroot(b, X) {
            const A = b[X];
            const sp = A[A.length - 1];
            const Y = X === 'R' ? 'L' : 'R';
            const back = A.slice(0, -1).reverse().map((t) => [t[1], t[0]]);
            back.push(X === 'R' ? [b.c[1], b.c[0]] : [b.c[0], b.c[1]]);
            b[Y].forEach((t) => back.push(t));
            b.c = [sp[0], sp[1]];
            b.spin = true;
            b[Y] = back;
            b[X] = [];
            b.U = []; b.D = [];
        }
        function placeOn(b, style, t, side) {
            if (!b.c) {
                b.c = [t[0], t[1]];
                if (style === 'aznif' && isDbl(t)) b.spin = true;
                return;
            }
            const e = endVal(b, side);
            b[side].push([e, t[0] === e ? t[1] : t[0]]);
            if (style === 'aznif' && !b.spin && isDbl(t)) reroot(b, side);
        }

        function newMatch(opts) {
            const n = opts.n === 4 ? 4 : 2;
            return {
                v: 0, id: '', n, round: 0, scores: [0, 0],
                hands: Array.from({ length: n }, () => []), bone: [], board: emptyBoard(),
                turn: 0, lead: 0, opening: -1, passes: 0, drawn: 0,
                miss: Array.from({ length: n }, () => []),
                last: null, result: null, over: null, starter: -1,
                style: opts.style === 'aznif' ? 'aznif' : 'draw', target: opts.target || 101,
                bots: '0'.repeat(n)
            };
        }

        // دابەشکردنی دەورێکی نوێ
        function deal(st0) {
            const st = clone(st0);
            const n = st.n;
            const deck = shuffle(fullSet());
            st.hands = Array.from({ length: n }, (_, i) => deck.slice(i * 7, i * 7 + 7));
            st.bone = deck.slice(n * 7);
            st.board = emptyBoard();
            st.passes = 0; st.drawn = 0;
            st.miss = Array.from({ length: n }, () => []);
            st.result = null;
            st.round += 1;
            if (st.starter < 0) {
                // دەوری یەکەم: گەورەترین جووت دەست پێدەکات و دەبێت ئەو جووتە دابنێت
                let best = -1, seat = 0;
                st.hands.forEach((h, s) => h.forEach((t) => { if (isDbl(t) && t[0] > best) { best = t[0]; seat = s; } }));
                if (best >= 0) { st.turn = seat; st.opening = best; }
                else {
                    let w = -1;
                    st.hands.forEach((h, s) => h.forEach((t) => { const p = (t[0] + t[1]) * 10 + Math.max(t[0], t[1]); if (p > w) { w = p; seat = s; } }));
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

        function finishRound(st, winnerSeat, why) {
            const sums = st.hands.map(handPips);
            const ts = [0, 0];
            sums.forEach((s, i) => { ts[team(i)] += s; });
            let wt;
            if (why === 'domino') wt = team(winnerSeat);
            else wt = ts[0] === ts[1] ? -1 : (ts[0] < ts[1] ? 0 : 1);
            let pts = 0;
            if (wt >= 0) {
                const lose = ts[1 - wt];
                if (st.style === 'aznif') pts = why === 'domino' ? round5(lose) : round5(lose - ts[wt]);
                else pts = lose;
                st.scores[wt] += pts;
            }
            let ws = winnerSeat;
            if (why !== 'domino') {
                // کەمترین خاڵ لە تیمی براوە دەستی دەوری داهاتوو دەکات
                ws = -1;
                sums.forEach((s, i) => { if ((wt < 0 || team(i) === wt) && (ws < 0 || s < sums[ws])) ws = i; });
            }
            st.result = { w: wt, pts, why, sums, ws };
            st.starter = ws >= 0 ? ws : (st.lead + 1) % st.n;
            if (wt >= 0 && st.scores[wt] >= st.target) st.over = { w: wt, why: 'score' };
        }

        function noteMiss(st, seat) {
            openEnds(st.board).forEach((v) => { if (!st.miss[seat].includes(v)) st.miss[seat].push(v); });
        }
        const maxDraw = (st) => (st.style === 'aznif' ? 3 : 99);
        const nobodyCanMove = (st) => st.hands.every((_, s) => !canMove(st, s));

        // جێبەجێکردنی کردارێک: {t:'play', by, k:[a,b], s} | {t:'draw', by} | {t:'pass', by}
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
                placeOn(st.board, st.style, t, act.s);
                st.opening = -1;
                st.passes = 0;
                st.drawn = 0;
                st.last = { t: 'play', by, k: [t[0], t[1]], s: act.s };
                if (st.style === 'aznif') {
                    const c = endsCount(st.board);
                    if (c > 0 && c % 5 === 0) {
                        st.last.gain = c;
                        st.scores[team(by)] += c;
                        if (st.scores[team(by)] >= st.target) {
                            st.result = { w: team(by), pts: 0, why: 'target', sums: st.hands.map(handPips), ws: by };
                            st.starter = by;
                            st.over = { w: team(by), why: 'score' };
                        }
                    }
                }
                if (!st.result) {
                    if (!h.length) finishRound(st, by, 'domino');
                    else st.turn = (by + 1) % st.n;
                }
            } else if (act.t === 'draw') {
                if (!st.bone.length || canMove(st, by) || st.drawn >= maxDraw(st)) throw new Error('illegal draw');
                let n = 0;
                while (st.bone.length && !canMove(st, by) && st.drawn < maxDraw(st)) { st.hands[by].push(st.bone.pop()); n++; st.drawn++; }
                st.last = { t: 'draw', by, n };
            } else if (act.t === 'pass') {
                if (canMove(st, by)) throw new Error('illegal pass');
                if (st.bone.length && st.drawn < maxDraw(st)) throw new Error('must draw');
                noteMiss(st, by);
                st.passes += 1;
                st.drawn = 0;
                st.last = { t: 'pass', by };
                if (!st.bone.length && nobodyCanMove(st)) finishRound(st, -1, 'blocked');
                else st.turn = (by + 1) % st.n;
            } else {
                throw new Error('bad action');
            }
            st.v += 1;
            return st;
        }

        // کردارێک کە ناچارییە (ڕاکێشان یان پاس) کاتێک هیچ پوولێک ناگونجێت
        function forcedAction(st, seat) {
            if (canMove(st, seat)) return null;
            return (st.bone.length && st.drawn < maxDraw(st)) ? { t: 'draw', by: seat } : { t: 'pass', by: seat };
        }

        // زیرەکی: خاڵی ٥ەکان بگرە، خاڵی ئاسان مەدە بە ڕکابەر، قورس فڕێبدە، جووت زوو دابنێ، بژاردەی خۆت بپارێزە
        function botPick(st, seat, noise = 1) {
            const ms = moves(st, seat);
            if (!ms.length) return null;
            const hand = st.hands[seat];
            const n = st.n;
            const seen = new Set();
            hand.forEach((t) => seen.add(key(t)));
            boardTiles(st.board).forEach((t) => seen.add(key(t)));
            const unseen = fullSet().filter((t) => !seen.has(key(t)));
            const next = (seat + 1) % n;
            const others = [];
            for (let s = 0; s < n; s++) if (s !== seat) others.push(s);
            const otherN = others.reduce((a, s) => a + st.hands[s].length, 0);
            const pNext = unseen.length ? st.hands[next].length / unseen.length : 0;
            const missNext = st.miss[next] || [];
            const az = st.style === 'aznif';
            let best = null;
            const tried = new Set();
            for (const m of ms) {
                const b = cloneBoard(st.board);
                placeOn(b, st.style, m.t, m.side);
                const ends = openEnds(b);
                const sig = key(m.t) + ':' + ends.slice().sort().join('');
                if (tried.has(sig)) continue;
                tried.add(sig);
                const rest = hand.filter((_, i) => i !== m.i);
                let sc = (m.t[0] + m.t[1]) * (az ? 0.6 : 1.1);
                if (isDbl(m.t)) sc += 4.5;
                if (!rest.length) sc += 1000;
                const fits = (t) => ends.some((v) => has(t, v));
                const follow = rest.filter(fits).length;
                sc += follow * 2.2;
                if (!follow && rest.length) sc -= 4;
                // ئەگەری وەڵامدانەوەی یاریزانی داهاتوو
                const ans = unseen.filter(fits).length;
                sc -= ans * pNext * 3;
                ends.forEach((v) => { if (missNext.includes(v)) sc += 3.5; });
                if (ends.length && ends.every((v) => missNext.includes(v))) sc += 6;
                if (rest.length === 1 && fits(rest[0])) sc += 6;
                if (az) {
                    const c = endsCount(b);
                    if (c > 0 && c % 5 === 0) sc += c * 1.7;
                    // باشترین خاڵێک کە ڕکابەر دەتوانێت دوای ئەمە بیگرێت
                    let oppBest = 0;
                    if (otherN) {
                        const sides = SIDES.filter((s) => sideOpen(b, s));
                        unseen.forEach((t) => sides.forEach((s) => {
                            if (!has(t, endVal(b, s))) return;
                            const b2 = cloneBoard(b);
                            placeOn(b2, st.style, t, s);
                            const c2 = endsCount(b2);
                            if (c2 > 0 && c2 % 5 === 0 && c2 > oppBest) oppBest = c2;
                        }));
                    }
                    sc -= oppBest * Math.min(1, pNext * 2.2) * 0.8;
                }
                sc += (Math.random() - 0.5) * 3 * noise;
                if (!best || sc > best.sc) best = { i: m.i, t: m.t, side: m.side, sc };
            }
            return best;
        }

        return {
            key, same, isDbl, has, team, round5, handPips, fullSet, SIDES, emptyBoard, cloneBoard, boardTiles, boardCount,
            sideOpen, endVal, openEnds, endsCount, sidesFor, moves, canMove, placeOn, newMatch, deal, apply, forcedAction, botPick, clone
        };
    })();

    // =========================================================================
    // ٣. شێوەی پوولەکان لەسەر مێز — یەکەکان: پانی پوول = 1 ، درێژی = 2
    // بێ سپینەر: لقی چەپ بەرەو سەرەوە و لقی ڕاست بەرەو خوارەوە دەسووڕێتەوە (مارئاسا)
    // بە سپینەر: هەر لقێک چارەکێکی مێزی هەیە (وەک پەڕەی ئاش) تا پێکدا نەدەن
    // =========================================================================
    const TL = 2, TS = 1, TGAP = 0.07, INNER = 1.16;

    function rotAlong(dx, dy) { return Math.atan2(-dx, dy); }        // ناوەوەی پوول بەرەو دواوە
    function rotAcross(dx, dy) { return Math.atan2(dy, dx); }        // جووت بە پانی

    function tileBox(p) {
        const horiz = Math.abs(Math.sin(p.rot)) > 0.5;
        const hw = (horiz ? TL : TS) / 2, hh = (horiz ? TS : TL) / 2;
        return { x0: p.x - hw, y0: p.y - hh, x1: p.x + hw, y1: p.y + hh };
    }

    function layArm(arm, d0, f, outer, inner, spin, start, out) {
        let dx = d0.x, dy = d0.y;
        let px = start.x, py = start.y, prevAcross = start.across;
        for (const e of arm) {
            const dbl = e[0] === e[1];
            const len = dbl ? TS : TL;
            const fx = px + dx * (TGAP + len), fy = py + dy * (TGAP + len);
            const q = fx * d0.x + fy * d0.y;
            const outward = dx * d0.x + dy * d0.y > 0;
            const fits = outward ? q <= outer : q >= inner;
            if (!fits && (!dbl || (!outward && spin))) {
                // سووڕانەوە: پوولێک بە درێژی لە تەنیشت کۆتایی پوولی پێشوو
                const cx = px - dx * TS / 2 + f.x * (prevAcross + TGAP + TL / 2);
                const cy = py - dy * TS / 2 + f.y * (prevAcross + TGAP + TL / 2);
                out.push({ e, x: cx, y: cy, rot: rotAlong(f.x, f.y), dbl });
                const lx = cx + f.x * (TL / 2 - TS / 2), ly = cy + f.y * (TL / 2 - TS / 2);
                dx = -dx; dy = -dy;
                px = lx + dx * TS / 2; py = ly + dy * TS / 2;
                prevAcross = TS / 2;
                continue;
            }
            out.push({ e, x: px + dx * (TGAP + len / 2), y: py + dy * (TGAP + len / 2), rot: dbl ? rotAcross(dx, dy) : rotAlong(dx, dy), dbl });
            px = fx; py = fy;
            prevAcross = dbl ? TL / 2 : TS / 2;
        }
    }

    function layoutBoard(b, xLim, yLim) {
        const list = [];
        if (!b || !b.c) return { list, box: null };
        const cd = b.c[0] === b.c[1];
        list.push({ e: b.c, x: 0, y: 0, rot: cd ? 0 : -Math.PI / 2, dbl: cd });
        const hw = cd ? TS / 2 : TL / 2, hh = cd ? TL / 2 : TS / 2;
        const H = { along: hw, across: hh }, V = { along: hh, across: hw };
        const arm = (k, d0, f, outer, inner, ext) => {
            if (!b[k].length) return;
            layArm(b[k], d0, f, outer, inner, b.spin, { x: d0.x * ext.along, y: d0.y * ext.along, across: ext.across }, list);
        };
        if (b.spin) {
            arm('R', { x: 1, y: 0 }, { x: 0, y: -1 }, xLim, INNER, H);
            arm('U', { x: 0, y: -1 }, { x: -1, y: 0 }, yLim, INNER, V);
            arm('L', { x: -1, y: 0 }, { x: 0, y: 1 }, xLim, INNER, H);
            arm('D', { x: 0, y: 1 }, { x: 1, y: 0 }, yLim, INNER, V);
        } else {
            arm('R', { x: 1, y: 0 }, { x: 0, y: 1 }, xLim, -xLim, H);
            arm('L', { x: -1, y: 0 }, { x: 0, y: -1 }, xLim, -xLim, H);
        }
        const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
        list.forEach((p) => {
            p.k = Rules.key(p.e);
            const q = tileBox(p);
            box.x0 = Math.min(box.x0, q.x0); box.y0 = Math.min(box.y0, q.y0);
            box.x1 = Math.max(box.x1, q.x1); box.y1 = Math.max(box.y1, q.y1);
        });
        return { list, box };
    }

    // شوێنی پوولێکی تازە ئەگەر لەم لایە دابنرێت (بۆ نیشاندانی شوێنی دانان)
    function ghostPlacement(st, t, side, xLim, yLim) {
        const b = Rules.cloneBoard(st.board);
        Rules.placeOn(b, st.style, t, side);
        const lay = layoutBoard(b, xLim, yLim);
        const k = Rules.key(t);
        const p = lay.list.find((q) => q.k === k);
        return { p, box: lay.box, lay, board: b };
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
                case 'five':    // خاڵی ئەزنیف
                    [784, 988, 1175, 1568].forEach((f, i) => tone(ctx, 'triangle', f, f, t + i * 0.06, 0.2, 0.13));
                    noiseHit(ctx, t, 0.25, 6000, 0.8, 0.05, 'highpass');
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
        // ستوونی یاریزانی چەپ و ڕاست (٤ یاریزان)
        if (Z.side && Z.side.w && nSeats() === 4) {
            [4, W - 4 - (Z.side.w - 6)].forEach((x) => {
                rrPath(g, x, Z.table.y, Z.side.w - 6, Z.table.h, 16);
                g.fillStyle = 'rgba(6, 14, 44, 0.32)'; g.fill();
            });
        }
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
    let pendingGain = null;       // خاڵی ئەزنیف بۆ نیشاندان کاتێک پوولەکە دەگاتە مێز
    const stagger = new Map();    // دواخستنی جووڵەی پوولە ڕاکێشراوەکان
    const DEAL_STEP_MS = 85;

    let players = [];             // players[seat] = { name, avatar }
    let seatCount = 2;
    const nSeats = () => (G ? G.n : seatCount);
    const teamOf = (seat) => seat % 2;
    const isMate = (seat) => teamOf(seat) === teamOf(mySeat);

    // شوێنی هەر کورسییەک لەسەر شاشە: من هەمیشە خوارەوەم
    function posOf(seat) {
        const n = nSeats();
        const rel = (seat - mySeat + n) % n;
        if (rel === 0) return 'me';
        if (n === 2) return 'top';
        return rel === 1 ? 'right' : rel === 2 ? 'top' : 'left';
    }
    const HUD_IDS = {
        me: { card: 'dgMe', av: 'dgMeAv', img: 'dgMeAvImg', name: 'dgMeName', sub: 'dgMeSub', score: 'dgMeScore' },
        top: { card: 'dgOpp', av: 'dgOppAv', img: 'dgOppAvImg', name: 'dgOppName', sub: 'dgOppSub', score: 'dgOppScore' },
        left: { card: 'dgLeft', av: 'dgLeftAv', img: 'dgLeftAvImg', name: 'dgLeftName', sub: 'dgLeftSub', score: 'dgLeftScore' },
        right: { card: 'dgRight', av: 'dgRightAv', img: 'dgRightAvImg', name: 'dgRightName', sub: 'dgRightSub', score: 'dgRightScore' }
    };
    const hudOf = (seat) => HUD_IDS[posOf(seat)];
    const nameOf = (seat) => (players[seat] && players[seat].name) || 'یاریزان';

    // =========================================================================
    // ٧. ناوچەکانی شاشە و کامێرا
    // =========================================================================
    const Z = {
        table: { x: 0, y: 0, w: 1, h: 1 }, board: { x: 0, y: 0, w: 1, h: 1 }, hand: { x0: 0, x1: 1, cy: 0 }, tw: 44,
        top: { cx: 0, cy: 0, tw: 14 }, side: { w: 0, tw: 11, y0: 0, y1: 0, xl: 0, xr: 0 }, pile: { x: 0, y: 0 }, tray: null, land: false
    };
    let xLim = 6, yLim = 6;
    let zonesDirty = true;

    function computeZones() {
        W = Math.max(1, window.innerWidth);
        H = Math.max(1, window.innerHeight);
        DPR = Math.min(window.devicePixelRatio || 1, 3);
        canvas.width = Math.round(W * DPR);
        canvas.height = Math.round(H * DPR);
        const four = nSeats() === 4;
        byId('domGame').classList.toggle('four', four);
        const topR = byId('dgOpp').getBoundingClientRect();
        const meR = byId('dgMe').getBoundingClientRect();
        const land = W > H * 1.25 && H < 560;
        Z.land = land;
        let sideW = 0;
        if (land) {
            const tw = clamp(H / 9.2, 26, 44);
            Z.tw = tw;
            const left = meR.right > 0 ? meR.right + 12 : 12;
            Z.hand = { x0: left, x1: W - 12, cy: (meR.bottom || H - 8) - tw };
            const otw = clamp(tw * 0.42, 11, 15);
            Z.top = { cx: W / 2, cy: topR.bottom + 4 + otw, tw: otw };
            const top = Z.top.cy + otw + 6;
            const bottom = Z.hand.cy - tw - tw * 0.35 - 6;
            sideW = four ? clamp(W * 0.085, 62, 84) : 0;
            Z.table = { x: 8 + sideW, y: top, w: W - 16 - sideW * 2, h: Math.max(80, bottom - top) };
            Z.tray = { x: left - 6, y: Z.hand.cy - tw - 6, w: W - left, h: tw * 2 + 12 };
        } else {
            const tw = clamp(Math.min(W / 8.3, H / 14.5), 30, 58);
            Z.tw = tw;
            Z.hand = { x0: 10, x1: W - 10, cy: (meR.top || H - 70) - 12 - tw };
            const otw = clamp(tw * 0.36, 12, 17);
            Z.top = { cx: W / 2, cy: topR.bottom + 8 + otw, tw: otw };
            const top = Z.top.cy + otw + 10;
            const bottom = Z.hand.cy - tw - tw * 0.38 - 8;
            sideW = four ? clamp(W * 0.15, 56, 76) : 0;
            Z.table = { x: 8 + sideW, y: top, w: W - 16 - sideW * 2, h: Math.max(120, bottom - top) };
            Z.tray = { x: 6, y: Z.hand.cy - tw - 8, w: W - 12, h: tw * 2 + 16 };
        }
        Z.board = { x: Z.table.x + 8, y: Z.table.y + 8, w: Z.table.w - 16, h: Z.table.h - 16 };
        Z.pile = { x: 18 + Z.top.tw, y: Z.top.cy };
        if (four) {
            // کارتی یاریزانی چەپ و ڕاست لە سەرەوەی ستوونەکەیان، پوولەکانیان لە ژێریدا
            let cardBottom = Z.table.y + 112;
            ['dgLeft', 'dgRight'].forEach((id, i) => {
                const el = byId(id);
                el.style.top = Z.table.y + 'px';
                el.style.width = (sideW - 6) + 'px';
                el.style.left = i === 0 ? '4px' : 'auto';
                el.style.right = i === 1 ? '4px' : 'auto';
                const r = el.getBoundingClientRect();
                if (r.height) cardBottom = Math.max(Z.table.y + 40, r.bottom);
            });
            Z.side = { w: sideW, tw: clamp(sideW * 0.2, 10, 14), y0: cardBottom + 10, y1: Z.table.y + Z.table.h, xl: 4 + (sideW - 6) / 2, xr: W - 4 - (sideW - 6) / 2 };
        }
        const aspect = Z.board.w / Z.board.h;
        xLim = clamp(Math.round(aspect * 6 + 1), 6, 13);
        yLim = clamp(Math.round(6 / aspect + 1), 5, 13);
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

    let layout = { list: [], box: null };
    let layoutKey = '';
    function ensureLayout() {
        const k = G ? G.v + ':' + Rules.boardCount(G.board) + ':' + xLim + ':' + yLim : '';
        if (k === layoutKey) return;
        layoutKey = k;
        layout = G ? layoutBoard(G.board, xLim, yLim) : { list: [], box: null };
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
    function topLayout(n) {
        const tw = revealOpp ? Math.max(Z.top.tw * 1.35, 16) : Z.top.tw;
        const avail = Math.min(W - 120, 420);
        let step = tw + 3;
        if (n > 1 && n * step > avail) step = (avail - tw) / (n - 1);
        const total = step * Math.max(0, n - 1);
        return (i) => ({ x: Z.top.cx - total / 2 + i * step, y: Z.top.cy, w: tw, r: 0 });
    }
    function sideLayout(n, pos) {
        const S = Z.side;
        const tw = revealOpp ? S.tw * 1.3 : S.tw;
        const avail = Math.max(40, S.y1 - S.y0 - tw);
        let step = tw + 3;
        if (n > 1 && (n - 1) * step > avail) step = avail / (n - 1);
        const x = pos === 'left' ? S.xl : S.xr;
        return (i) => ({ x, y: S.y0 + tw / 2 + i * step, w: tw, r: Math.PI / 2 });
    }

    // ئەزنیف: باشترین خاڵ کە هەر پوولێکی دەستم دەیگرێت (بۆ نیشاندانی بچووک لەسەر پوولەکە)
    let gainCache = { key: '', map: new Map() };
    function handGains() {
        const key = G ? G.v + ':' + G.style + ':' + mySeat : '';
        if (gainCache.key === key) return gainCache.map;
        const map = new Map();
        if (G && G.style === 'aznif') {
            G.hands[mySeat].forEach((t) => {
                let best = 0;
                Rules.sidesFor(G, t).forEach((side) => {
                    const b = Rules.cloneBoard(G.board);
                    Rules.placeOn(b, G.style, t, side);
                    const c = Rules.endsCount(b);
                    if (c > 0 && c % 5 === 0 && c > best) best = c;
                });
                map.set(Rules.key(t), best);
            });
        }
        gainCache = { key, map };
        return map;
    }

    function isMyTurn() { return !!G && phase === 'play' && !G.result && G.turn === mySeat; }
    function canInput() { return isMyTurn() && performance.now() >= inputLockUntil; }

    // شوێنی پیشاندانی پوولی هەڵبژێردراو
    let ghosts = [];
    function computeGhosts() {
        ghosts = [];
        const k = drag && drag.moved ? drag.k : selectedKey;
        if (k < 0 || !isMyTurn()) return;
        const t = myHand().find((x) => Rules.key(x) === k);
        if (!t) return;
        const s = spriteOf(t);
        Rules.sidesFor(G, t).forEach((side) => {
            const gp = ghostPlacement(G, t, side, xLim, yLim);
            if (!gp.p) return;
            let rot = gp.p.rot;
            if (!gp.p.dbl && s.a !== gp.p.e[0]) rot += Math.PI;
            let gain = -1;
            if (G.style === 'aznif') { const c = Rules.endsCount(gp.board); gain = c > 0 && c % 5 === 0 ? c : 0; }
            ghosts.push({ side, t, wx: gp.p.x, wy: gp.p.y, r: rot, box: tileBox(gp.p), gain });
        });
    }

    function computeTargets(now) {
        const T = new Map();
        if (!G) return T;
        const n = G.n;
        const cx = Z.board.x + Z.board.w / 2, cy = Z.board.y + Z.board.h / 2;
        const centerT = (k, i) => ({ slot: 'C', x: cx + hashJ(k, 1) * 6, y: cy - i * 0.7 + hashJ(k, 2) * 4, r: hashJ(k, 3) * 0.35, w: Z.tw * 0.62, f: 0, z: 2 + i * 0.001 });

        if (phase === 'collect') {
            let i = 0;
            sprites.forEach((s) => T.set(s.k, Object.assign(centerT(s.k, i++), { dur: 420 })));
            return T;
        }
        const dealing = phase === 'deal';
        const dealStep = dealing ? Math.floor((now - dealStart) / dealStepMs()) : 999;
        const order = (seat, i) => i * n + ((seat - G.lead + n) % n);
        let ci = 0;

        // مێز
        layout.list.forEach((p) => {
            const s = sprites.get(p.k) || spriteOf(p.e);
            const sc = w2s(p.x, p.y);
            let rot = p.rot;
            if (!p.dbl && s.a !== p.e[0]) rot += Math.PI;
            T.set(s.k, { slot: 'B', x: sc.x, y: sc.y, r: rot, w: cam.u * TS, f: 1, z: 1 });
        });

        // دەستی من
        const hand = orderedHand();
        const hl = handLayout(hand.length);
        const myTurn = isMyTurn();
        const gains = myTurn ? handGains() : null;
        hand.forEach((t, i) => {
            const s = spriteOf(t);
            if (dealing && order(mySeat, i) >= dealStep) { T.set(s.k, centerT(s.k, ci++)); return; }
            const pos = hl(i);
            const playable = myTurn && Rules.sidesFor(G, t).length > 0;
            const sel = s.k === selectedKey && myTurn;
            const lift = sel ? Z.tw * 0.62 : playable ? Z.tw * 0.26 : 0;
            T.set(s.k, {
                slot: 'H' + i, x: pos.x, y: pos.y - lift, r: 0, w: Z.tw, f: 1, z: 3 + i * 0.01,
                glow: playable ? (sel ? 1 : 0.65) : 0, dim: myTurn && !playable ? 1 : 0,
                badge: playable && gains ? (gains.get(s.k) || 0) : 0,
                delay: stagger.get(s.k)
            });
        });

        // دەستی یاریزانەکانی تر
        for (let seat = 0; seat < n; seat++) {
            if (seat === mySeat) continue;
            const pos = posOf(seat);
            const h = G.hands[seat];
            const lay = pos === 'top' ? topLayout(h.length) : sideLayout(h.length, pos);
            h.forEach((t, i) => {
                const s = spriteOf(t);
                if (dealing && order(seat, i) >= dealStep) { T.set(s.k, centerT(s.k, ci++)); return; }
                const q = lay(i);
                T.set(s.k, { slot: pos.charAt(0).toUpperCase() + i, x: q.x, y: q.y, r: q.r, w: q.w, f: revealOpp ? 1 : 0, z: 2 + i * 0.01, delay: stagger.get(s.k) });
            });
        }

        // بازاڕ
        const dealt = !dealing || dealStep >= n * 7 + 3;
        G.bone.forEach((t, i) => {
            const s = spriteOf(t);
            if (!dealt) { T.set(s.k, centerT(s.k, ci++)); return; }
            T.set(s.k, { slot: 'P', x: Z.pile.x + (i % 2) * 1.5, y: Z.pile.y - Math.min(i, 13) * 1.1, r: 0, w: Z.top.tw, f: 0, z: 1.5 + i * 0.001 });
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
            s.badge = tg.badge || 0;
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
    // ٩. کاریگەرییەکان (بازنەی زێڕین، پریشک، خاڵ، کۆنفێتی)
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
        if (pendingGain && pendingGain.k === s.k) {
            showGain(s.x, s.y, pendingGain);
            pendingGain = null;
        }
    }
    function showGain(x, y, g) {
        const now = performance.now();
        fx.push({ type: 'pts', x, y, t0: now, dur: 1500, txt: '+' + g.gain, mine: isMate(g.by) });
        fx.push({ type: 'ring', x, y, t0: now, dur: 700, r0: 10, r1: 70, gold: true });
        sfx('five');
        haptic([12, 30, 12]);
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
                ctx.lineWidth = (e.gold ? 5 : 3) * (1 - p);
                ctx.strokeStyle = `rgba(253,224,71,${0.8 * (1 - p)})`;
                ctx.stroke();
            } else if (e.type === 'spark') {
                e.x += e.vx; e.y += e.vy; e.vx *= 0.95; e.vy *= 0.95;
                ctx.fillStyle = `rgba(255,236,150,${1 - p})`;
                ctx.fillRect(e.x - 1.5, e.y - 1.5, 3, 3);
            } else if (e.type === 'pts') {
                const s = p < 0.15 ? 0.6 + p / 0.15 * 0.6 : 1.2 - Math.min(0.2, (p - 0.15));
                ctx.save();
                ctx.translate(e.x, e.y - 18 - easeOut(p) * 46);
                ctx.scale(s, s);
                ctx.globalAlpha = p > 0.75 ? (1 - p) * 4 : 1;
                ctx.font = '900 28px Vazirmatn, sans-serif';
                ctx.direction = 'ltr';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,20,60,0.85)';
                ctx.strokeText(e.txt, 0, 0);
                ctx.fillStyle = e.mine ? '#fde047' : '#fca5a5';
                ctx.fillText(e.txt, 0, 0);
                ctx.restore();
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
            // خاڵی ئەم شوێنە (ئەزنیف)
            if (g.gain >= 0) {
                if (g.gain > 0) pill(sc.x, sc.y, '+' + g.gain, '#f59e0b', '#fff', '900 12px Vazirmatn, sans-serif');
                else pill(sc.x, sc.y, '0', 'rgba(6,16,52,0.78)', 'rgba(255,255,255,0.85)', '800 11px Vazirmatn, sans-serif');
            }
        });
    }
    // نیشانەی بچووکی خاڵ لەسەر پوولەکانی دەستم
    function drawHandBadges() {
        sprites.forEach((s) => {
            if (!s.badge || !s.slot || s.slot.charAt(0) !== 'H' || s.tw) return;
            pill(s.x, s.y - s.w - 4, '+' + s.badge, '#f59e0b', '#fff', '900 11px Vazirmatn, sans-serif');
        });
    }

    function pill(x, y, txt, bg, fg, font, dir) {
        ctx.save();
        ctx.direction = dir || 'ltr';
        ctx.font = font || '900 11px Vazirmatn, sans-serif';
        const bw = Math.max(18, ctx.measureText(txt).width + 14);
        const bh = font ? (parseInt(font.split(' ')[1], 10) > 12 ? 24 : 20) : 18;
        rrPath(ctx, x - bw / 2, y - bh / 2, bw, bh, bh / 2);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.fillStyle = fg || '#fff';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, x, y + 0.5);
        ctx.restore();
    }
    function drawPileBadge() {
        if (!G || G.n === 4 || phase === 'deal' || phase === 'collect') return;
        const n = G.bone.length;
        pill(Z.pile.x + Z.top.tw + 16, Z.pile.y, String(n), n ? '#f59e0b' : '#64748b');
    }
    // کۆی سەرە کراوەکان لە ئەزنیف
    function drawEndsSum(now) {
        if (!G || G.style !== 'aznif' || !G.board.c || phase === 'collect' || phase === 'deal') return;
        const c = Rules.endsCount(G.board);
        const five = c > 0 && c % 5 === 0;
        const x = Z.table.x + 40, y = Z.table.y + Z.table.h - 22;
        ctx.save();
        if (five) { ctx.shadowColor = 'rgba(253,224,71,0.9)'; ctx.shadowBlur = 10 + 6 * Math.sin(now / 200); }
        pill(x, y, 'کۆ ' + c, five ? '#f59e0b' : 'rgba(6,16,52,0.7)', '#fff', '900 13px Vazirmatn, sans-serif', 'rtl');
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
        drawHandBadges();
        ctx.restore();
        drawPileBadge();
        drawEndsSum(now);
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
    // ئەگەر هەموو لاکان یەک ئەنجامیان هەیە، خۆکاری دادەنرێت (کورتترین لق)
    function autoSide(t) {
        const sides = Rules.sidesFor(G, t);
        if (sides.length === 1) return sides[0];
        if (sides.length < 2) return null;
        const b = G.board;
        const vals = sides.map((s) => Rules.endVal(b, s));
        if (!vals.every((v) => v === vals[0])) return null;
        if (G.style === 'aznif') {
            const counts = sides.map((s) => { const c = Rules.cloneBoard(b); Rules.placeOn(c, G.style, t, s); return Rules.endsCount(c); });
            if (!counts.every((c) => c === counts[0])) return null;
        }
        return sides.slice().sort((x, y) => b[x].length - b[y].length)[0];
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
        if (selectedKey >= 0) toast('شوێنێک هەڵبژێرە بۆ دانانی پوولەکە');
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

    // کورسییەکی بۆت (لە یاری بۆت هەموو کورسییەکانی تر، لە ئۆنڵاین ئەوانەی بە بۆت نیشانکراون)
    function isBotSeat(seat) {
        if (seat === mySeat) return false;
        if (mode === 'bot') return true;
        return !!G && G.bots && G.bots.charAt(seat) === '1';
    }
    // لە ئۆنڵاین تەنها یەک کەس بۆتەکان دەجووڵێنێت: کەمترین کورسیی مرۆڤ
    function iControlBots() {
        if (mode === 'bot') return true;
        if (!G) return false;
        for (let s = 0; s < G.n; s++) if (G.bots.charAt(s) !== '1') return s === mySeat;
        return false;
    }
    const dealStepMs = () => (nSeats() === 4 ? 60 : DEAL_STEP_MS);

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
        pendingGain = null;
        stagger.clear();
        handOrder = G.hands[mySeat].slice().sort((a, b) => (a[0] - b[0]) || (a[1] - b[1])).map(Rules.key);
        const total = G.n * 7;
        const go = () => {
            phase = 'deal';
            dealStart = performance.now();
            for (let i = 0; i < total; i += G.n === 4 ? 2 : 1) later(() => sfx('slide', 0.45), i * dealStepMs());
            later(() => {
                if (phase !== 'deal') return;
                phase = 'play';
                if (G.result) onRoundEnd(); else scheduleTurn();
                updateHud();
            }, total * dealStepMs() + 520);
        };
        if (hadPrev) { phase = 'collect'; later(go, 520); }
        else { snapAllToCenter(); go(); }
        const sub = `<span>${G.style === 'aznif' ? 'ئەزنیف' : 'کلاسیک'}</span><span>•</span><span>${G.target}</span><span>🚩</span>`;
        showSplash(G.round <= 1 ? 'دۆمینە' : `دەوری ${G.round}`, sub, 1200);
        updateHud();
    }

    // هەموو گۆڕانکارییەکی دۆخ (لێرەوە یان لە ئۆنڵاینەوە) بەم ڕێگایەدا تێدەپەڕێت
    function commitState(ng) {
        const prev = G;
        G = ng;
        if (!prev || prev.n !== G.n) zonesDirty = true;
        const last = G.last || {};
        const newDeal = last.t === 'deal' && (!prev || prev.round !== G.round || !!prev.result);
        if (newDeal) {
            clearTimeout(flowTimer);
            startDeal(!!prev && prev.n === G.n);
            return;
        }
        if (last.t === 'play') {
            if (last.by !== mySeat) sfx('slide', 0.6);
            inputLockUntil = performance.now() + 160;
            if (last.gain) pendingGain = { k: Rules.key(last.k), gain: last.gain, by: last.by };
        } else if (last.t === 'draw') {
            const h = G.hands[last.by];
            h.slice(h.length - last.n).forEach((t, i) => stagger.set(Rules.key(t), i * 170));
            inputLockUntil = performance.now() + last.n * 170 + 420;
            toast(last.by === mySeat ? `${last.n} پوول ڕاکێشرا` : `${nameOf(last.by)} ${last.n} پوولی ڕاکێشا`);
        } else if (last.t === 'pass') {
            bubble(last.by, 'پاس ✋');
            sfx('pass');
        }
        if (G.result && (!prev || !prev.result)) {
            clearTimeout(flowTimer);
            if (phase === 'play') phase = 'round';
            later(onRoundEnd, last.t === 'play' ? (last.gain ? 1300 : 700) : 350);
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
        } else if (isBotSeat(G.turn) && iControlBots()) {
            const seat = G.turn;
            flowTimer = later(() => botTurn(seat), wait + 650 + Math.random() * 750);
        }
        updateHud();
    }

    function botTurn(seat) {
        if (!G || G.result || phase !== 'play' || G.turn !== seat) return;
        const fa = Rules.forcedAction(G, seat);
        if (fa) { submit(fa); return; }
        const pick = Rules.botPick(G, seat, 1.6);   // کەمێک هەڵەی مرۆڤانە
        if (!pick) return;
        submit({ t: 'play', by: seat, k: pick.t, s: pick.side });
        if (mode === 'bot' && Math.random() < 0.06) later(() => bubble(seat, BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)], true), 900);
    }

    // proxy = یاری لە جیاتی یاریزانێکی وەستاو (تەنها لە ئۆنڵاین و بێ گۆڕانی ناوخۆیی)
    function submit(act, proxy = false, extra) {
        if (!G || phase !== 'play' || G.result || G.turn !== act.by) return false;
        let ng;
        try { ng = Rules.apply(G, act); } catch (e) { console.warn('[domino]', e.message); return false; }
        ng.id = rid();
        ng.bet = G.bet;
        if (extra) extra(ng);
        if (mode === 'online') {
            pushState(ng, G.v);
            if (proxy) return true;
        }
        commitState(ng);
        return true;
    }

    function autoAct(seat) {
        const fa = Rules.forcedAction(G, seat);
        if (fa) return fa;
        const pick = Rules.botPick(G, seat, 0);
        return pick ? { t: 'play', by: seat, k: pick.t, s: pick.side } : null;
    }
    function onTimeout(left) {
        if (!G || G.result || phase !== 'play') return;
        if (G.turn === mySeat) {
            if (timeoutKey === turnKey) return;
            timeoutKey = turnKey;
            const act = autoAct(mySeat);
            if (act && act.t === 'play') toast('کات تەواو بوو — پوولێک بە خۆکاری دانرا');
            if (act) submit(act);
        } else if (mode === 'online' && left < -OPP_GRACE_MS) {
            if (proxyKey === turnKey) return;
            proxyKey = turnKey;
            const seat = G.turn;
            const act = autoAct(seat);
            // لە ٤ یاریزاندا کورسییەکەی دەبێت بە بۆت تا یاری نەوەستێت
            if (act) submit(act, true, G.n === 4 ? (ng) => { ng.bots = setFlag(ng.bots, seat, '1'); } : null);
        }
    }
    function setFlag(str, i, ch) { return str.substring(0, i) + ch + str.substring(i + 1); }

    function tick() {
        const all = Object.values(HUD_IDS).map((h) => byId(h.av));
        if (!G || phase !== 'play' || G.result) {
            all.forEach((a) => a.classList.remove('timer-on', 'urgent'));
            return;
        }
        const left = turnDeadline - Date.now();
        const av = byId(hudOf(G.turn).av);
        all.forEach((a) => { if (a !== av) a.classList.remove('timer-on', 'urgent'); });
        av.classList.add('timer-on');
        av.classList.toggle('urgent', left < 5000);
        av.style.setProperty('--turn', clamp(left / TURN_MS, 0, 1).toFixed(3));
        if (left <= 0) onTimeout(left);
    }
    setInterval(tick, 200);

    function teamLabel(t) {
        if (nSeats() === 4) return t === teamOf(mySeat) ? 'تیمەکەت' : 'تیمی ڕکابەر';
        return t === teamOf(mySeat) ? 'تۆ' : nameOf(1 - mySeat);
    }
    function onRoundEnd() {
        if (!G || !G.result) return;
        phase = 'round';
        revealOpp = true;
        selectedKey = -1;
        drag = null;
        const r = G.result;
        const mine = r.w === teamOf(mySeat);
        let title, sub;
        if (r.why === 'target') { title = mine ? 'گەیشتیتە ئامانج! 🏆' : 'ڕکابەر گەیشتە ئامانج'; sub = ''; }
        else if (r.w === -1) { title = 'یەکسان 🤝'; sub = '<span>هیچ خاڵێک نەدرا</span>'; }
        else if (r.why === 'domino') {
            const who = r.ws === mySeat ? '' : escapeHtml(nameOf(r.ws)) + ' ';
            title = r.ws === mySeat ? 'دۆمینە! 🏆' : (mine ? `${who}تەواوی کرد 🤝` : `${who}تەواوی کرد`);
            sub = `<span>${escapeHtml(teamLabel(r.w))} +${r.pts} خاڵ</span>`;
        } else {
            title = 'یاری داخرا 🔒';
            sub = `<span>${escapeHtml(teamLabel(r.w))} +${r.pts} خاڵ</span>`;
        }
        showSplash(title, sub, 2400);
        sfx(mine ? 'win' : r.w === -1 ? 'pass' : 'lose');
        if (mine) haptic([20, 40, 20]);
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
        else later(dealNext, iControlBots() ? 3400 : 8000 + mySeat * 1500);   // ئەوانی تر تەنها ئەگەر سەرەکی وەستا بوو
    }

    function showResult(forfeitWin) {
        if (resultShown) return;
        resultShown = true;
        phase = 'over';
        clearTimeout(flowTimer);
        const myTeam = teamOf(mySeat);
        const won = forfeitWin !== undefined ? !!forfeitWin : (G && G.over ? G.over.w === myTeam : false);
        if (won) { payPrize(); confetti(); sfx('win'); } else sfx('lose');
        recordStats(won);
        byId('dmResIcon').textContent = won ? '🏆' : '😔';
        const four = nSeats() === 4;
        byId('dmResTitle').textContent = forfeitWin ? 'ڕکابەر ڕۆیشت — بردتەوە!' : (won ? (four ? 'تیمەکەت بردییەوە!' : 'بردتەوە!') : (four ? 'تیمەکەت دۆڕا' : 'دۆڕاندت'));
        const ms = G ? G.scores[myTeam] : 0, os = G ? G.scores[1 - myTeam] : 0;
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
    const shownScore = {};
    function animateScore(el, from, to) {
        if (from === to) { el.textContent = to; return; }
        const t0 = performance.now(), dur = 900;
        el.classList.add('bump');
        const stepFn = () => {
            const p = Math.min(1, (performance.now() - t0) / dur);
            el.textContent = Math.round(lerp(from, to, easeOut(p)));
            if (p < 1) requestAnimationFrame(stepFn);
            else { el.classList.remove('bump'); el.textContent = to; }
        };
        requestAnimationFrame(stepFn);
    }
    function setImg(el, src) {
        const want = src || 'images.png/controller.png';
        if (el.getAttribute('src') !== want) el.setAttribute('src', want);
    }

    function updateHud() {
        const n = nSeats();
        byId('dgLeft').style.display = n === 4 ? '' : 'none';
        byId('dgRight').style.display = n === 4 ? '' : 'none';
        let scoredSfx = false;
        for (let seat = 0; seat < n; seat++) {
            const h = hudOf(seat);
            const p = players[seat] || { name: 'یاریزان' };
            byId(h.name).textContent = seat === mySeat ? p.name : p.name + (n === 4 && isMate(seat) ? ' 🤝' : '');
            setImg(byId(h.img), p.avatar);
            if (!G) continue;
            const sc = G.scores[teamOf(seat)];
            const pos = posOf(seat);
            if (shownScore[pos] === undefined) shownScore[pos] = 0;
            if (shownScore[pos] !== sc) {
                const f = shownScore[pos];
                shownScore[pos] = sc;
                animateScore(byId(h.score), f, sc);
                if (!scoredSfx && sc > f) { scoredSfx = true; sfx('score'); }
            }
            if (seat !== mySeat) {
                const tag = mode === 'online' ? (isBotSeat(seat) ? 'بۆت' : 'ئۆنڵاین') : 'بۆت';
                byId(h.sub).textContent = n === 4 ? `${G.hands[seat].length} پوول` : `${G.hands[seat].length} پوول • ${tag}`;
            }
        }
        if (!G) return;
        byId('dgRoundTxt').textContent = Math.max(1, G.round);
        byId('dgTargetTxt').textContent = G.target;
        byId('dgPotTxt').textContent = fmtNum((G.bet || matchBet) * 2);
        byId('dgStyleTxt').textContent = G.style === 'aznif' ? 'ئەزنیف' : 'کلاسیک';

        let hint = '';
        if (phase === 'deal' || phase === 'collect') hint = 'دابەشکردنی پوولەکان...';
        else if (phase === 'play' && !G.result) {
            if (G.turn === mySeat) {
                if (Rules.canMove(G, mySeat)) {
                    hint = (!G.board.c && G.opening >= 0) ? `بە جووتی ${G.opening}|${G.opening} دەست پێبکە` : 'نۆرەی تۆیە — پوولێک دابنێ';
                } else hint = Rules.forcedAction(G, mySeat).t === 'draw' ? 'هیچت ناگونجێت — ڕاکێشان...' : 'هیچت ناگونجێت — پاس';
            } else hint = `چاوەڕێی ${nameOf(G.turn)}...`;
        } else if (phase === 'round' || G.result) hint = `خاڵی دەستت: ${Rules.handPips(G.hands[mySeat])}`;
        byId('dgMeSub').textContent = hint;
        const playing = phase === 'play' && !G.result;
        for (let seat = 0; seat < n; seat++) byId(hudOf(seat).card).classList.toggle('turn', playing && G.turn === seat);
    }

    function bubble(seat, text, big) {
        const host = byId(hudOf(seat).card);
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
        el.style.top = Z.table.y + 'px';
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
    // ١٣ب. چاتی دەنگی (WebRTC) — پەیوەندی ڕاستەوخۆ لە نێوان یاریزانە مرۆڤەکان
    // نیشانەدان لە ڕێگەی Firebase: rooms/<game>/<code>/rtc/<a_b>/...
    // =========================================================================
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
    const voice = { peers: {}, micOn: false, micStream: null, muteOthers: false, base: null, flagsRef: null, flagsCb: null, meters: [], raf: 0, ctx: null, ses: 0 };

    function voiceCtx() {
        if (window.YariSound && YariSound.ctx) return YariSound.ctx();
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        voice.ctx = voice.ctx || new A();
        return voice.ctx;
    }
    function addMeter(stream, seat) {
        const ac = voiceCtx();
        if (!ac || !stream) return;
        try {
            const src = ac.createMediaStreamSource(stream);
            const an = ac.createAnalyser();
            an.fftSize = 512;
            src.connect(an);
            voice.meters = voice.meters.filter((m) => m.seat !== seat);
            voice.meters.push({ an, seat, buf: new Uint8Array(an.fftSize), src });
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
            const active = m.seat === mySeat ? (voice.micOn && rms > 0.04) : (!voice.muteOthers && rms > 0.03);
            if (m.seat < nSeats()) byId(hudOf(m.seat).av).classList.toggle('speaking', active);
        }
    }

    function attachRemoteAudio(seat, stream) {
        const peer = voice.peers[seat];
        if (!peer) return;
        if (!peer.audioEl) {
            const a = document.createElement('audio');
            a.autoplay = true;
            a.setAttribute('playsinline', '');
            a.style.display = 'none';
            document.body.appendChild(a);
            peer.audioEl = a;
        }
        peer.audioEl.srcObject = stream;
        peer.audioEl.muted = voice.muteOthers;
        peer.audioEl.play().catch(() => {});
        addMeter(stream, seat);
    }
    // iPhone: دەنگ تەنها دوای دەستلێدان لێدەدرێت
    ['touchstart', 'pointerdown'].forEach((ev) => document.addEventListener(ev, () => {
        Object.values(voice.peers).forEach((p) => { if (p.audioEl && p.audioEl.paused) p.audioEl.play().catch(() => {}); });
    }, { passive: true }));

    function applyMic(peer) {
        if (!peer || !peer.sender) return;
        const track = voice.micOn && voice.micStream ? voice.micStream.getAudioTracks()[0] : null;
        peer.sender.replaceTrack(track).catch(() => {});
    }

    function connectPeer(seat) {
        const a = Math.min(mySeat, seat), b = Math.max(mySeat, seat);
        const ref = voice.base.child(a + '_' + b);
        const pc = new RTCPeerConnection(RTC_CONFIG);
        const peer = { seat, pc, ref, sender: null, pending: [], audioEl: null, listeners: [] };
        voice.peers[seat] = peer;
        const listen = (r, ev, cb) => { r.on(ev, cb); peer.listeners.push([r, ev, cb]); };
        pc.onicecandidate = (e) => { if (e.candidate) ref.child('c' + mySeat).push(e.candidate.toJSON()); };
        pc.ontrack = (e) => attachRemoteAudio(seat, e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]));
        const flush = () => { peer.pending.splice(0).forEach((c) => pc.addIceCandidate(c).catch(() => {})); };
        listen(ref.child('c' + seat), 'child_added', (snap) => {
            const c = snap.val();
            if (!c || voice.peers[seat] !== peer) return;
            if (pc.remoteDescription) pc.addIceCandidate(c).catch(() => {});
            else peer.pending.push(c);
        });
        if (mySeat === a) {
            // کورسیی بچووکتر پێشنیار (offer) دەنێرێت
            const tr = pc.addTransceiver('audio', { direction: 'sendrecv' });
            peer.sender = tr.sender;
            applyMic(peer);
            pc.createOffer()
                .then((o) => pc.setLocalDescription(o))
                .then(() => ref.child('offer').set({ type: pc.localDescription.type, sdp: pc.localDescription.sdp }))
                .catch(() => {});
            listen(ref.child('answer'), 'value', (snap) => {
                const ans = snap.val();
                if (!ans || voice.peers[seat] !== peer || pc.currentRemoteDescription) return;
                pc.setRemoteDescription(ans).then(flush).catch(() => {});
            });
        } else {
            listen(ref.child('offer'), 'value', async (snap) => {
                const o = snap.val();
                if (!o || voice.peers[seat] !== peer || pc.currentRemoteDescription) return;
                try {
                    await pc.setRemoteDescription(o);
                    const tr = pc.getTransceivers()[0];
                    if (tr) { tr.direction = 'sendrecv'; peer.sender = tr.sender; }
                    applyMic(peer);
                    const ans = await pc.createAnswer();
                    await pc.setLocalDescription(ans);
                    await ref.child('answer').set({ type: ans.type, sdp: ans.sdp });
                    flush();
                } catch (e) {}
            });
        }
    }

    // دەستپێکردنی پەیوەندی دەنگی لەگەڵ هەموو یاریزانە مرۆڤەکان
    function voiceStart(humanSeats) {
        voiceStop();
        updateVoiceUI();
        if (!onl || !window.RTCPeerConnection || !window.ykDB) return;
        voice.ses = session;
        voice.base = ykDB.ref(onl.base + '/rtc');
        humanSeats.forEach((s) => { if (s !== mySeat) { try { connectPeer(s); } catch (e) {} } });
        voice.flagsRef = ykDB.ref(onl.base + '/voice');
        let first = true;
        voice.flagsCb = voice.flagsRef.on('value', (snap) => {
            const f = snap.val() || {};
            for (let s = 0; s < nSeats(); s++) {
                const on = f['s' + s] === true;
                const av = byId(hudOf(s).av);
                const was = av.classList.contains('mic-on');
                av.classList.toggle('mic-on', on);
                if (!first && on && !was && s !== mySeat) toast(`🎤 ${nameOf(s)} مایکەکەی کردەوە`);
            }
            first = false;
        });
    }

    function voiceStop() {
        if (voice.micStream) voice.micStream.getTracks().forEach((t) => t.stop());
        Object.values(voice.peers).forEach((p) => {
            p.listeners.forEach(([r, ev, cb]) => { try { r.off(ev, cb); } catch (e) {} });
            try { p.pc.close(); } catch (e) {}
            if (p.audioEl) { p.audioEl.srcObject = null; p.audioEl.remove(); }
        });
        if (voice.flagsRef && voice.flagsCb) { try { voice.flagsRef.off('value', voice.flagsCb); } catch (e) {} }
        if (voice.raf) cancelAnimationFrame(voice.raf);
        Object.assign(voice, { peers: {}, micOn: false, micStream: null, base: null, flagsRef: null, flagsCb: null, meters: [], raf: 0 });
        Object.values(HUD_IDS).forEach((h) => { const av = byId(h.av); av.classList.remove('speaking', 'mic-on'); });
        updateVoiceUI();
    }

    async function toggleMic() {
        if (mode !== 'online' || !onl) {
            toast('🎤 دەنگ تەنها لە یاری ئۆنڵایندا کار دەکات');
            return;
        }
        if (!voice.micOn) {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                toast('ئەم براوزەرە ڕێگە بە مایک نادات — Chrome یان Safari بەکاربهێنە');
                return;
            }
            try {
                voice.micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
            } catch (e) {
                toast('⚠️ ڕێگە بە مایک بدە لە ڕێکخستنی براوزەرەکەت', 2600);
                return;
            }
            if (!onl) { voice.micStream.getTracks().forEach((t) => t.stop()); voice.micStream = null; return; }
            voice.micOn = true;
            addMeter(voice.micStream, mySeat);
            toast(nSeats() === 4 ? '🎤 مایکەکەت کرایەوە — هەمووان گوێیان لێتە' : '🎤 مایکەکەت کرایەوە — ڕکابەرەکەت گوێی لێتە');
        } else {
            voice.micOn = false;
            if (voice.micStream) voice.micStream.getTracks().forEach((t) => t.stop());
            voice.micStream = null;
            voice.meters = voice.meters.filter((m) => m.seat !== mySeat);
            byId(hudOf(mySeat).av).classList.remove('speaking');
            toast('🔇 مایکەکەت داخرا');
        }
        Object.values(voice.peers).forEach(applyMic);
        if (onl) { try { ykDB.ref(onl.base + '/voice/s' + mySeat).set(voice.micOn); } catch (e) {} }
        updateVoiceUI();
    }

    function toggleSpeaker() {
        voice.muteOthers = !voice.muteOthers;
        Object.values(voice.peers).forEach((p) => { if (p.audioEl) p.audioEl.muted = voice.muteOthers; });
        updateVoiceUI();
        toast(voice.muteOthers ? '🔇 دەنگی یاریزانەکانی تر کپ کرا' : '🔊 دەنگی یاریزانەکانی تر کرایەوە');
    }

    function updateVoiceUI() {
        const online = mode === 'online' && !!onl;
        const mb = byId('dgMicBtn');
        mb.classList.toggle('on', voice.micOn);
        mb.classList.toggle('off', !online);
        mb.innerHTML = `<i class="fa-solid ${voice.micOn ? 'fa-microphone' : 'fa-microphone-slash'}"></i>`;
        const cm = byId('dmMicToggle');
        cm.classList.toggle('on', voice.micOn);
        cm.disabled = !online;
        cm.innerHTML = `<i class="fa-solid ${voice.micOn ? 'fa-microphone' : 'fa-microphone-slash'}"></i> ${voice.micOn ? 'مایک کراوەیە' : 'مایک داخراوە'}`;
        const cs = byId('dmSpeakerToggle');
        cs.classList.toggle('on', !voice.muteOthers);
        cs.disabled = !online;
        cs.innerHTML = `<i class="fa-solid ${voice.muteOthers ? 'fa-volume-xmark' : 'fa-volume-high'}"></i> دەنگی یاریزانەکان`;
        byId('dmVoiceNote').style.display = online ? 'none' : 'block';
    }

    // =========================================================================
    // ١٤. ئۆنڵاین — یەک دۆخی تەواو لە Firebase ، هەر نووسینێک بە transaction
    // =========================================================================
    let onl = null;      // { key, code, base, isHost, stateRef, chatRef, joinedAt, mon, left }
    let priv = null;     // ژووری تایبەت لە کاتی چاوەڕوانیدا

    const encT = (arr) => (arr && arr.length ? arr.map((t) => '' + t[0] + t[1]).join(',') : '-');
    const decT = (s) => (!s || s === '-' ? [] : String(s).split(',').map((x) => [+x[0], +x[1]]));
    function encodeState(g) {
        const d = {
            v: g.v, id: g.id || '', n: g.n, round: g.round, s0: g.scores[0], s1: g.scores[1],
            bone: encT(g.bone),
            bc: g.board.c ? '' + g.board.c[0] + g.board.c[1] : '-', bs: g.board.spin ? 1 : 0,
            bL: encT(g.board.L), bR: encT(g.board.R), bU: encT(g.board.U), bD: encT(g.board.D),
            turn: g.turn, lead: g.lead, opening: g.opening, passes: g.passes, drawn: g.drawn || 0,
            last: g.last ? { t: g.last.t, by: g.last.by, k: g.last.k ? '' + g.last.k[0] + g.last.k[1] : '-', s: g.last.s || '-', n: g.last.n || 0, gain: g.last.gain || 0 } : { t: '-', by: -1 },
            res: g.result ? { w: g.result.w, pts: g.result.pts, why: g.result.why, sums: g.result.sums.join(','), ws: g.result.ws } : 0,
            over: g.over ? { w: g.over.w } : 0,
            starter: g.starter, style: g.style, target: g.target, bet: g.bet || 0, bots: g.bots || '0'.repeat(g.n)
        };
        for (let i = 0; i < g.n; i++) {
            d['h' + i] = encT(g.hands[i]);
            d['m' + i] = g.miss[i].join('') || '-';
        }
        return d;
    }
    function decodeState(d) {
        const n = d.n === 4 ? 4 : 2;
        const lt = d.last || {};
        const last = lt.t && lt.t !== '-' ? { t: lt.t, by: lt.by } : null;
        if (last && lt.k && lt.k !== '-') last.k = [+lt.k[0], +lt.k[1]];
        if (last && lt.s && lt.s !== '-') last.s = lt.s;
        if (last && lt.n) last.n = lt.n;
        if (last && lt.gain) last.gain = lt.gain;
        const missOf = (m) => (!m || m === '-' ? [] : String(m).split('').map(Number));
        return {
            v: d.v, id: d.id || '', n, round: d.round || 1, scores: [d.s0 || 0, d.s1 || 0],
            hands: Array.from({ length: n }, (_, i) => decT(d['h' + i])), bone: decT(d.bone),
            board: { c: d.bc && d.bc !== '-' ? [+d.bc[0], +d.bc[1]] : null, spin: !!d.bs, L: decT(d.bL), R: decT(d.bR), U: decT(d.bU), D: decT(d.bD) },
            turn: d.turn || 0, lead: d.lead || 0, opening: d.opening === undefined ? -1 : d.opening, passes: d.passes || 0, drawn: d.drawn || 0,
            miss: Array.from({ length: n }, (_, i) => missOf(d['m' + i])), last,
            result: d.res ? { w: d.res.w, pts: d.res.pts, why: d.res.why, sums: String(d.res.sums || '').split(',').map(Number), ws: d.res.ws === undefined ? -1 : d.res.ws } : null,
            over: d.over ? { w: d.over.w } : null,
            starter: d.starter === undefined ? -1 : d.starter, style: d.style === 'aznif' ? 'aznif' : 'draw', target: d.target || 101, bet: d.bet || 0,
            bots: d.bots || '0'.repeat(n)
        };
    }

    function pushState(ng, expectV, onDone) {
        if (!onl) return;
        const data = encodeState(ng);
        onl.stateRef.transaction((cur) => {
            if (cur && cur.forfeit !== undefined && cur.forfeit !== null) return undefined;
            if (cur === null || cur === undefined) return data;
            const cv = cur.v || 0;
            if (expectV === null) return cv ? undefined : data;
            if (cv !== expectV) return undefined;
            return data;
        }).then((res) => {
            if (res && res.committed === false) resyncOnline();
            if (onDone) onDone(!res || res.committed !== false);
        }).catch(() => { resyncOnline(); if (onDone) onDone(false); });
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
    // گۆڕینی نیشانەی بۆت بۆ کورسییەک (بۆ دەرچوون یان گەڕانەوە)
    function setSeatBot(flag, onDone) {
        if (!onl || !G) { if (onDone) onDone(); return; }
        const ng = Rules.clone(G);
        ng.bots = setFlag(ng.bots || '0'.repeat(ng.n), mySeat, flag);
        ng.v += 1;
        ng.id = rid();
        ng.last = { t: 'seat', by: mySeat };
        pushState(ng, G.v, onDone);
    }

    function onRemoteState(snap) {
        if (!onl) return;
        const d = snap.val();
        if (!d) {
            if (G && G.n === 2 && (phase === 'play' || phase === 'deal' || phase === 'round' || phase === 'collect')) onOppLeft();
            return;
        }
        if (d.forfeit !== undefined && d.forfeit !== null) {
            if (d.forfeit !== mySeat && phase !== 'over') onOppLeft();
            return;
        }
        if (!d.v) return;
        if (G && (d.v < G.v || (d.v === G.v && d.id === G.id))) return;
        const ng = decodeState(d);
        commitState(ng);
        // ئەگەر بەهۆی وەستانەوە کورسییەکەم کرابووە بۆت و ئێستا لێرەم، دەیگەڕێنمەوە
        if (ng.bots.charAt(mySeat) === '1' && !onl.left && document.visibilityState === 'visible' && !G.over) {
            setSeatBot('0');
            toast('گەڕایتەوە — یارییەکە دەستی خۆتە');
        }
    }
    function onRemoteChat(snap) {
        const m = snap.val();
        if (!m || !onl || m.by === mySeat || (m.ts || 0) < onl.joinedAt - 3000) return;
        const txt = String(m.m || '').slice(0, 60);
        if (txt && m.by >= 0 && m.by < nSeats()) bubble(m.by, txt, CHAT_EMOJIS.includes(txt));
    }

    function beginOnline(info, gameKey, n) {
        cleanupOnline(false);
        session++;
        resetBoard();
        mode = 'online';
        mySeat = info.mySeat || 0;
        const meP = getMe();
        const list = info.players || [];
        players = [];
        let bots = '';
        const used = new Set();
        for (let s = 0; s < n; s++) {
            const p = list.find((q) => q && q.seat === s);
            if (s === mySeat) { players[s] = { name: meP.name, avatar: meP.avatar }; bots += '0'; }
            else if (p) { players[s] = { name: p.name || 'یاریزان', avatar: p.avatar || 'images.png/controller.png' }; bots += '0'; }
            else {
                let bp = BOT_PROFILES[(s * 3 + 1) % BOT_PROFILES.length];
                while (used.has(bp.name)) bp = BOT_PROFILES[(BOT_PROFILES.indexOf(bp) + 1) % BOT_PROFILES.length];
                used.add(bp.name);
                players[s] = { name: bp.name, avatar: bp.avatar };
                bots += '1';
            }
        }
        const base = `rooms/${gameKey}/${info.roomCode}`;
        onl = {
            key: gameKey, code: info.roomCode, base, isHost: !!info.isHost,
            stateRef: ykDB.ref(base + '/state'), chatRef: ykDB.ref(base + '/chat'), joinedAt: Date.now(), mon: null, left: false
        };
        G = null;
        showGame(n);
        const humans = [];
        for (let s = 0; s < n; s++) if (bots.charAt(s) === '0') humans.push(s);
        voiceStart(humans);
        onl.stateCb = onl.stateRef.on('value', onRemoteState);
        onl.chatCb = onl.chatRef.on('child_added', onRemoteChat);
        if (onl.isHost) {
            const g0 = Rules.deal(Rules.newMatch({ n, style: cfg.style, target: cfg.target }));
            g0.id = rid();
            g0.bet = matchBet;
            g0.bots = bots;
            pushState(g0, null);
        }
        updateHud();
    }

    // پشکنینی ئامادەبوونی ڕکابەر بۆ ژووری تایبەتی ٢ یاریزان
    function startPresenceMonitor() {
        if (!onl || nSeats() !== 2) return;
        const meP = getMe();
        const ses = session;
        const seen = {};
        onl.mon = setInterval(() => {
            if (!onl || ses !== session || phase === 'over') return;
            ykDB.ref(onl.base + '/players').once('value').then((snap) => {
                if (!onl || ses !== session) return;
                const ps = Object.values(snap.val() || {}).filter((p) => p && p.uid !== meP.uid);
                const now = Date.now();
                // کاتژمێری دوو مۆبایل بەراورد ناکرێت؛ تەنها سەیر دەکرێت ئایا نیشانەی زیندووبوونی ڕکابەر نوێ دەبێتەوە
                const gone = ps.length && ps.every((p) => {
                    const rec = seen[p.uid] || (seen[p.uid] = { v: p.lastSeen, at: now });
                    if (rec.v !== p.lastSeen) { rec.v = p.lastSeen; rec.at = now; }
                    return p.online === false || now - rec.at > 16000;
                });
                if (gone) onOppLeft();
            }).catch(() => {});
        }, 4000);
    }

    function onOppLeft() {
        if (mode !== 'online' || phase === 'over' || phase === 'idle' || resultShown) return;
        toast(nSeats() === 2 ? `${nameOf(1 - mySeat)} یارییەکەی جێهێشت` : 'هەموو یاریزانەکان ڕۆیشتن', 2200);
        showResult(true);
    }

    function cleanupOnline(leaveRoom) {
        if (onl) {
            voiceStop();
            try { onl.stateRef.off('value', onl.stateCb); } catch (e) {}
            try { onl.chatRef.off('child_added', onl.chatCb); } catch (e) {}
            clearInterval(onl.mon);
            onl = null;
            updateVoiceUI();
            if (leaveRoom && window.YariOnline) { try { YariOnline.leaveRoom(); } catch (e) {} }
        }
    }

    // پێشتر هەر ئامانج (٥١/١٠١/١٥١) و هەر گرەوێک (١٠ ئاست) ڕیزێکی جیای هەبوو، واتە ١٢٠ ڕیز:
    // دوو یاریزان بە دەگمەن هەمان هەڵبژاردنیان دەکرد و یەکتریان نەدەدۆزییەوە.
    // ئێستا تەنها جۆری یاری و ژمارەی یاریزان جیان؛ ئامانج و گرەو لە دروستکەری ژوورەوە وەردەگیرێن
    // (تەنها ژوورێک کە گرەوەکەی یەکسان یان کەمتر بێت لە گرەوی تۆ)
    const onlineKey = () => `domino_${cfg.style}_${cfg.players}p`;
    function startOnline() {
        if (!window.YariOnline || !window.ykDB) { alert('پەیوەندی ئۆنڵاین بەردەست نییە، دواتر هەوڵبدەرەوە.'); return; }
        matchBet = betOf();
        if (!chargeFee(matchBet)) return;
        let started = false;
        const key = onlineKey();
        const n = cfg.players;
        const style = cfg.style;
        const myBet = matchBet;
        YariOnline.openLobby({
            gameType: key,
            gameTitle: n === 4 ? 'دۆمینە • ٢ بەرامبەر ٢' : 'دۆمینە',
            maxPlayers: n,
            initialState: { started: false, cfg: { style, target: cfg.target, bet: myBet, n } },
            accept: (room) => {
                const c = room.state && room.state.cfg;
                return !!c && Number(c.n) === n && c.style === style && Number(c.bet) <= myBet;
            },
            botAfter: 25,
            botLabel: 'یاری لەگەڵ بۆت',
            onBot: () => { if (!started) { refundFee(); startBot(); } },
            onGameStart: (info) => {
                started = true;
                const rc = (info.state && info.state.cfg) || {};
                const roomBet = BET_LEVELS.includes(Number(rc.bet)) ? Number(rc.bet) : myBet;
                if (!info.isHost && roomBet < myBet && window.YariWallet) YariWallet.addGold(myBet - roomBet);
                matchBet = roomBet;
                beginOnline(info, key, n);
                if (!info.isHost && (roomBet !== myBet || (rc.target && rc.target !== cfg.target))) {
                    setTimeout(() => toast(`مێزی یاری: گرەو ${fmtFull(roomBet)} • ئامانج ${rc.target || cfg.target}`, 2600), 1400);
                }
            },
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
        byId('dmPrivStartBtn').style.display = 'none';
        byId('dmPrivInput').value = '';
        byId('dmPrivate').classList.add('open');
    }
    function watchPrivate(code, isHost, n) {
        const ref = ykDB.ref(`rooms/domino_private/${code}`);
        priv.ref = ref;
        priv.cb = ref.on('value', (snap) => {
            if (!priv || priv.started) return;
            const room = snap.val();
            if (!room) { privUI(true, code, 'ژوورەکە داخرا'); return; }
            const list = Object.values(room.players || {}).sort((a, b) => a.seat - b.seat);
            if (isHost && room.status === 'waiting' && list.length >= n) YariOnline.startMatch();
            byId('dmPrivStartBtn').style.display = (isHost && n === 4 && room.status === 'waiting' && list.length >= 2 && list.length < n) ? '' : 'none';
            if (room.status === 'playing') {
                priv.started = true;
                ref.off('value', priv.cb);
                byId('dmPrivate').classList.remove('open');
                const meP = getMe();
                const mine = list.find((p) => p.uid === meP.uid) || { seat: isHost ? 0 : 1 };
                YariOnline.startHeartbeatMonitor(null);
                beginOnline({ roomCode: code, isHost, mySeat: mine.seat, players: list }, 'domino_private', n);
                startPresenceMonitor();
                priv = null;
            } else {
                privUI(true, code, list.length >= n ? 'هەموو هاتن! دەست پێدەکات...' : `چاوەڕێی هاوڕێکانت... (${list.length} / ${n})`);
            }
        });
    }
    async function createPrivate() {
        if (!window.YariOnline || !window.ykDB) return;
        matchBet = betOf();
        if (!chargeFee(matchBet)) return;
        const n = cfg.players;
        priv = { charged: true, n };
        privUI(true, '······', 'دروستکردنی ژوور...');
        try {
            const res = await YariOnline.createRoom('domino_private', n, { cfg: { style: cfg.style, target: cfg.target, bet: matchBet, n } });
            if (!priv) return;
            priv.code = res.code;
            privUI(true, res.code, 'چاوەڕێی هاوڕێکەت...');
            watchPrivate(res.code, true, n);
        } catch (e) {
            refundFee();
            priv = null;
            privUI(false);
            alert('دروستکردنی ژوور سەرکەوتوو نەبوو.');
        }
    }
    function startPrivateNow() {
        if (priv && !priv.started && window.YariOnline) YariOnline.startMatch();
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
            cfg.style = rc.style === 'aznif' ? 'aznif' : 'draw';
            cfg.target = TARGETS.includes(rc.target) ? rc.target : 101;
            const n = rc.n === 4 ? 4 : 2;
            matchBet = BET_LEVELS.includes(rc.bet) ? rc.bet : betOf();
            if (!chargeFee(matchBet)) return;
            priv = { charged: true, code, n };
            await YariOnline.joinRoom('domino_private', code);
            privUI(true, code, 'چاوەڕێی دەستپێکردن...');
            watchPrivate(code, false, n);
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
        byId('dlModeAznif').classList.toggle('active', cfg.style === 'aznif');
        byId('dlPlayers2').classList.toggle('active', cfg.players === 2);
        byId('dlPlayers4').classList.toggle('active', cfg.players === 4);
        document.querySelectorAll('.dl-target[data-target]').forEach((b) => b.classList.toggle('active', Number(b.dataset.target) === cfg.target));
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
        pendingGain = null;
        layoutKey = '';
        turnKey = ''; timeoutKey = ''; proxyKey = '';
        inputLockUntil = 0;
        resultShown = false;
        Object.keys(shownScore).forEach((k) => delete shownScore[k]);
        Object.values(HUD_IDS).forEach((h) => { byId(h.score).textContent = '0'; byId(h.card).classList.remove('turn'); });
        G = null;
        phase = 'idle';
        byId('dgSplash').classList.remove('show');
        document.querySelectorAll('.dg-bubble').forEach((b) => b.remove());
    }
    function showGame(n) {
        byId('domLobby').classList.add('hidden');
        byId('domGame').classList.add('open');
        byId('domGame').classList.toggle('four', n === 4);
        byId('dgLeft').style.display = n === 4 ? '' : 'none';
        byId('dgRight').style.display = n === 4 ? '' : 'none';
        ['dmResult', 'dmLeave', 'dmChat', 'dmPrivate'].forEach((id) => byId(id).classList.remove('open'));
        seatCount = n;
        zonesDirty = true;
        computeZones();
        updateHud();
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
        updateVoiceUI();
        const n = cfg.players;
        const meP = getMe();
        const pool = BOT_PROFILES.slice().sort(() => Math.random() - 0.5);
        players = [{ name: meP.name, avatar: meP.avatar }];
        for (let s = 1; s < n; s++) players[s] = { name: pool[s - 1].name, avatar: pool[s - 1].avatar };
        showGame(n);
        const g0 = Rules.deal(Rules.newMatch({ n, style: cfg.style, target: cfg.target }));
        g0.id = rid();
        g0.bet = matchBet;
        commitState(g0);
    }

    function askLeave() {
        if (phase === 'over' || phase === 'idle' || !G) { leave(true); return; }
        byId('dmLeaveText').textContent = mode === 'online'
            ? (nSeats() === 4 ? 'ئەگەر ئێستا دەربچیت، بۆت لە جێگات یاری دەکات و گرەوەکەت لەدەست دەدەیت.' : 'ئەگەر ئێستا دەربچیت، یارییەکە دەدۆڕێنیت و گرەوەکە بۆ ڕکابەرەکەت دەچێت.')
            : 'ئەگەر ئێستا دەربچیت، یارییەکە دەدۆڕێنیت.';
        byId('dmLeave').classList.add('open');
    }
    function leave(silent) {
        byId('dmLeave').classList.remove('open');
        if (!silent && phase !== 'over' && G) recordStats(false);
        if (mode === 'online' && onl && phase !== 'over' && G) {
            onl.left = true;
            if (G.n === 2) {
                try { onl.stateRef.child('forfeit').set(mySeat); } catch (e) {}
            } else {
                // لە ٤ یاریزاندا بۆت جێگای دەگرێتەوە
                const done = () => cleanupOnline(true);
                setSeatBot('1', done);
                showLobby();
                return;
            }
        }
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
        bubble(mySeat, text, CHAT_EMOJIS.includes(text));
        if (mode === 'online' && onl) {
            try { onl.chatRef.push({ by: mySeat, m: text, ts: now }); } catch (e) {}
        } else if (mode === 'bot' && Math.random() < 0.55) {
            const seat = 1 + Math.floor(Math.random() * (nSeats() - 1));
            later(() => bubble(seat, BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)], Math.random() < 0.5), 1100 + Math.random() * 900);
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
        setStyle: (s) => { cfg.style = s === 'aznif' ? 'aznif' : 'draw'; saveCfg(); renderLobby(); sfx('tick'); },
        setPlayers: (n) => { cfg.players = n === 4 ? 4 : 2; saveCfg(); renderLobby(); sfx('tick'); },
        setTarget: (t) => { if (TARGETS.includes(t)) { cfg.target = t; saveCfg(); renderLobby(); sfx('tick'); } },
        stepBet: (d) => { cfg.betIdx = clamp(cfg.betIdx + (d > 0 ? 1 : -1), 0, BET_LEVELS.length - 1); saveCfg(); renderLobby(); sfx('tick'); },
        start: () => { if (cfg.opponent === 'bot') startBot(); else startOnline(); },
        openPrivate, createPrivate, joinPrivate, cancelPrivate, startPrivateNow,
        openRules: () => byId('dmRules').classList.add('open'),
        closeModal: (id) => byId(id).classList.remove('open'),
        askLeave, leave: () => leave(false),
        rematch: () => {
            byId('dmResult').classList.remove('open');
            if (mode === 'bot') startBot();
            else { showLobby(); startOnline(); }
        },
        toLobby: () => { cleanupOnline(true); showLobby(); },
        toggleSound, openChat, sendInput, sendChat, toggleMic, toggleSpeaker
    };
    // ناوە کۆنەکە بۆ گونجان لەگەڵ لاپەڕەکانی تر
    window.startRoyalTeahouseDomino = () => showLobby();

    // بۆ تاقیکردنەوە
    window.__DomTest = {
        Rules, layoutBoard, state: () => G, phase: () => phase, mySeat: () => mySeat, mode: () => mode,
        sprites: () => sprites, ghosts: () => ghosts, cam: () => cam, zones: () => Z, lims: () => [xLim, yLim],
        submit: (a) => submit(a), playMine, autoSide, load: (g) => commitState(g), voice: () => voice, handGains
    };

    function init() {
        if (!ctx) return;
        const s = byId('dgSoundBtn').querySelector('i');
        if (s && !soundOn) s.className = 'fa-solid fa-volume-xmark';
        renderLobby();
        updateVoiceUI();
        window.addEventListener('resize', () => { zonesDirty = true; });
        window.addEventListener('orientationchange', () => { zonesDirty = true; setTimeout(() => { zonesDirty = true; }, 350); });
        document.addEventListener('touchmove', (e) => {
            if (byId('domGame').classList.contains('open') && !e.target.closest('.dm-modal')) e.preventDefault();
        }, { passive: false });
        window.addEventListener('beforeunload', () => {
            if (mode === 'online' && onl && phase !== 'over' && G && G.n === 2) { try { onl.stateRef.child('forfeit').set(mySeat); } catch (e) {} }
        });
        requestAnimationFrame(frame);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
