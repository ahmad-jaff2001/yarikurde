// ============================================================================
// YARI KURDI - OKEY ENGINE v2 (Canvas 2D، بێ PixiJS و بێ Tailwind)
// ١٠٦ پوول • ٤ کورسی (مرۆڤ یان بۆت) • ٣/٥/٧ دەست • ئۆنڵاین بە transaction
// مایک (WebRTC) و چات لە یاری ئۆنڵایندا
// ============================================================================
(function () {
    'use strict';

    const DUMMY = document.createElement('div');
    const byId = (id) => document.getElementById(id) || DUMMY;

    // =========================================================================
    // ١. ڕێکخستنەکان
    // =========================================================================
    const TURN_MS = 30000;            // کاتی هەر نۆرەیەک (ڕاکێشان + فڕێدان)
    const OPP_GRACE_MS = 6000;        // دوای ئەم کاتە یاری لە جیاتی یاریزانی وەستاو دەکرێت
    const NEXT_HAND_MS = 7000;        // پشوو لە نێوان دوو دەستدا
    const OFFLINE_MS = 18000;         // ئەگەر ئەوەندە نیشانەی زیندووبوونی نەبوو، بۆت جێگای دەگرێتەوە
    const ROUND_OPTIONS = [3, 5, 7];
    const RACK_COLS = 12;
    const RACK_ROWS = 2;
    const RACK_SLOTS = RACK_COLS * RACK_ROWS;
    const DEFAULT_AVATAR = 'images.png/controller.png';
    const BOT_NAMES = ['کاروان', 'شێرکۆ', 'ئاریان', 'هێمن', 'ڕێبین', 'دانا', 'ژیار', 'سۆران', 'باران', 'هەڵۆ'];
    const CHAT_EMOJIS = ['😂', '😎', '🔥', '👏', '😮', '😡', '🤝', '❤️', '🍀', '🙏'];
    const CHAT_PHRASES = ['سڵاو 👋', 'یارییەکی خۆش!', 'زۆر باشە 👌', 'خێرا بکە ⏳', 'بەختت باشە 🍀', 'ئای لەم پوولە!', 'پیرۆزە 🎉', 'جارێکی تر؟', 'سوپاس 🙏', 'دەنگت نایە'];
    const BOT_REPLIES = ['😎', '👏', 'سەیرکە 😏', 'باشە 👌', '🔥', 'بەختت باشە 🍀', '😂'];
    const COLOR_HEX = ['#dc2626', '#1e293b', '#0284c7', '#d97706'];
    const COLOR_NAMES = ['سوور', 'ڕەش', 'شین', 'زەرد'];

    const SPEED = () => (window.__okFast > 0 ? window.__okFast : 1);   // تەنها بۆ تاقیکردنەوەی خێرا
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const rid = () => Math.random().toString(36).slice(2, 10);
    const kuNum = (n) => String(n);   // ژمارەی یاری بە ژمارەی ئینگلیزی (وەک دۆمینە و لودۆ)

    function readCfg() {
        let c = {};
        try { c = JSON.parse(localStorage.getItem('yk_okey_cfg') || '{}') || {}; } catch (e) {}
        return {
            opponent: c.opponent === 'bot' ? 'bot' : 'online',
            rounds: ROUND_OPTIONS.includes(c.rounds) ? c.rounds : 5
        };
    }
    const cfg = readCfg();
    const saveCfg = () => { try { localStorage.setItem('yk_okey_cfg', JSON.stringify(cfg)); } catch (e) {} };

    function getMe() {
        if (window.YariOnline && YariOnline.getPlayer) return YariOnline.getPlayer();
        let uid = null;
        try { uid = localStorage.getItem('yk_player_uid'); } catch (e) {}
        if (!uid) {
            uid = 'yk_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
            try { localStorage.setItem('yk_player_uid', uid); } catch (e) {}
        }
        let name = 'یاریزان', avatar = DEFAULT_AVATAR;
        try { name = localStorage.getItem('yk_player_name') || name; avatar = localStorage.getItem('yk_player_avatar') || avatar; } catch (e) {}
        return { uid, name, avatar };
    }
    // تەنها وێنەی سەلامەت (ڕێگای ناوخۆیی، https یان data:image)
    function safeAvatar(src) {
        const s = String(src || '');
        if (/^(https:\/\/|data:image\/|images\.png\/|\.\/|[\w-]+\/)/i.test(s) && !/^javascript:/i.test(s)) return s;
        return DEFAULT_AVATAR;
    }

    // =========================================================================
    // ٢. یاساکانی ئۆکەی (بێ پەیوەندی بە شاشەوە)
    // پوول = ژمارەیەک ٠..١٠٥ :  id<104 → ڕەنگ = (id%52)/13 ، ژمارە = id%13+1
    //                         104 و 105 = ئۆکەی ساختە (نرخی ئۆکەی وەردەگرن)
    // ئۆکەی ڕاستەقینە (جۆکەر) = ڕەنگی پیشاندەر ، ژمارەی پیشاندەر + ١ (١٣ ← ١)
    // =========================================================================
    const Rules = (() => {
        const isFake = (id) => id >= 104;
        const colorOf = (id) => (id >= 104 ? -1 : ((id % 52) / 13) | 0);
        const numOf = (id) => (id >= 104 ? 0 : (id % 13) + 1);
        function okeyOf(ind) {
            const n = numOf(ind);
            return { c: colorOf(ind), n: n === 13 ? 1 : n + 1 };
        }
        const isWild = (id, ok) => !isFake(id) && colorOf(id) === ok.c && numOf(id) === ok.n;
        // نرخی ڕاستەقینەی پوول لە یاریدا
        function eff(id, ok) {
            if (isFake(id)) return { c: ok.c, n: ok.n, w: false };
            return { c: colorOf(id), n: numOf(id), w: isWild(id, ok) };
        }
        const cellOf = (id, ok) => { const e = eff(id, ok); return e.c * 13 + e.n - 1; };

        function rnd(n) {
            if (window.crypto && crypto.getRandomValues) {
                const a = new Uint32Array(1);
                crypto.getRandomValues(a);
                return a[0] % n;
            }
            return Math.floor(Math.random() * n);
        }
        function shuffle(a) {
            for (let i = a.length - 1; i > 0; i--) {
                const j = rnd(i + 1);
                const t = a[i]; a[i] = a[j]; a[j] = t;
            }
            return a;
        }
        function clone(g) {
            return {
                ...g,
                scores: g.scores.slice(),
                deck: g.deck.slice(),
                hands: g.hands.map((h) => h.slice()),
                disc: g.disc.map((d) => d.slice()),
                shown: (g.shown || []).slice(),
                last: g.last ? { ...g.last } : null,
                result: g.result ? { ...g.result } : null,
                over: g.over ? { ws: g.over.ws.slice() } : null
            };
        }

        function newMatch(opts) {
            return {
                v: 0, id: '', mid: opts.mid || Math.random().toString(36).slice(2, 9), round: 0, maxRounds: opts.rounds || 5,
                scores: [0, 0, 0, 0], starter: rnd(4), turn: 0, phase: 'play', tn: 0,
                deck: [], ind: 0, hands: [[], [], [], []], disc: [[], [], [], []],
                shown: [], last: null, result: null, over: null,
                bots: opts.bots || '0111'
            };
        }

        // دابەشکردنی دەستێکی نوێ: کەسی دەستپێکەر ١٥ پوول و ئەوانی تر ١٤
        function deal(m) {
            const g = clone(m);
            g.round = (m.round || 0) + 1;
            if (m.round) g.starter = (m.starter + 1) % 4;
            const deck = shuffle(Array.from({ length: 106 }, (_, i) => i));
            const ii = deck.findIndex((id) => !isFake(id));
            g.ind = deck.splice(ii, 1)[0];
            g.hands = [[], [], [], []];
            for (let k = 0; k < 4; k++) {
                const s = (g.starter + k) % 4;
                g.hands[s] = deck.splice(0, k === 0 ? 15 : 14);
            }
            g.deck = deck;
            g.disc = [[], [], [], []];
            g.turn = g.starter;
            g.phase = 'play';
            g.tn = 1;
            g.result = null;
            g.over = null;
            // گۆستەرگە: هەرکەس هاوشێوەی پیشاندەر لە دەستیدا بێت ١ خاڵ وەردەگرێت
            g.shown = [];
            for (let s = 0; s < 4; s++) {
                if (g.hands[s].some((id) => !isFake(id) && colorOf(id) === colorOf(g.ind) && numOf(id) === numOf(g.ind))) {
                    g.scores[s] += 1;
                    g.shown.push(s);
                }
            }
            g.last = { t: 'deal', by: -1 };
            g.v = (m.v || 0) + 1;
            return g;
        }

        // ---------------------------------------------------------------------
        // دۆزینەوەی باشترین دابەشکردنی دەست بۆ سێت (هەمان ژمارە، ڕەنگی جیا) و
        // زنجیرە (هەمان ڕەنگ، ژمارەی یەک لەدوای یەک، ١٢-١٣-١ ڕێگەپێدراوە)
        // cnt: ٥٢ خانە ، w: ژمارەی ئۆکەیی ڕاستەقینە (زۆرترین ٢)
        // ئەنجام: real = پوولی ئاسایی کە چوونە ناو کۆمەڵە ، wl = ئۆکەیی ماوە ،
        //         cap = جێگای زیادکردنی ئۆکەی بە کۆمەڵەکانەوە
        // ---------------------------------------------------------------------
        function better(a, b) {
            if (!b) return true;
            const sa = a.real - Math.max(0, a.wl - a.cap), sb = b.real - Math.max(0, b.wl - b.cap);
            if (sa !== sb) return sa > sb;
            if (a.cap !== b.cap) return a.cap > b.cap;
            return a.wl > b.wl;
        }
        function solve(cnt, w, memo) {
            let i = 0;
            while (i < 52 && cnt[i] === 0) i++;
            if (i === 52) return { real: 0, cap: 0, wl: w, gs: [] };
            const key = cnt.join('') + w;
            const hit = memo.get(key);
            if (hit) return hit;
            const c = (i / 13) | 0, n = (i % 13) + 1;
            let best = null;
            const take = (r, real, grp, gcap) => {
                const cand = { real: r.real + real, cap: Math.min(2, r.cap + gcap), wl: r.wl, gs: grp ? [grp].concat(r.gs) : r.gs };
                if (better(cand, best)) best = cand;
            };

            // ١) ئەم پوولە بەکارنەهێنرێت
            cnt[i]--;
            take(solve(cnt, w, memo), 0, null, 0);
            cnt[i]++;

            // ٢) سێت: هەمان ژمارە لە ڕەنگەکانی دواتر
            const partners = [];
            for (let c2 = c + 1; c2 < 4; c2++) if (cnt[c2 * 13 + n - 1] > 0) partners.push(c2);
            for (let mask = 0; mask < (1 << partners.length); mask++) {
                const cols = [c];
                partners.forEach((c2, k) => { if (mask & (1 << k)) cols.push(c2); });
                const size = cols.length;
                for (let ww = 0; ww <= Math.min(w, 4 - size); ww++) {
                    if (size + ww < 3) continue;
                    cols.forEach((cc) => cnt[cc * 13 + n - 1]--);
                    take(solve(cnt, w - ww, memo), size, { k: 's', n, cols: cols.slice(), ww }, size + ww === 3 ? 1 : 0);
                    cols.forEach((cc) => cnt[cc * 13 + n - 1]++);
                }
            }

            // ٣) زنجیرە کە ئەم پوولە تێیدا لە شوێنی n دایە
            const runCap = (a, b) => ((a > 1 || b < 14) ? (b - a + 1 <= 12 ? 2 : 1) : 0);
            for (let a = n; a >= Math.max(1, n - w); a--) {
                const pre = n - a;
                let need = pre;
                const used = [i];
                const pos = [];
                for (let p = a; p < n; p++) pos.push(0);
                pos.push(1);
                cnt[i]--;
                for (let b = n; b <= 14; b++) {
                    if (b > n) {
                        const j = b <= 13 ? c * 13 + b - 1 : c * 13;
                        if (cnt[j] > 0) { cnt[j]--; used.push(j); pos.push(1); } else { need++; pos.push(0); }
                    }
                    if (need > w) break;
                    if (b - a + 1 >= 3) take(solve(cnt, w - need, memo), used.length, { k: 'r', c, a, b, pos: pos.slice() }, runCap(a, b));
                }
                used.forEach((j) => cnt[j]++);
            }
            // ٤) ژمارە ١ وەک دوای ١٣ (... ١٢ ، ١٣ ، ١)
            if (n === 1) {
                cnt[i]--;
                let need = 0;
                const used = [i];
                const posRev = [1];
                for (let p = 13; p >= 2; p--) {
                    const j = c * 13 + p - 1;
                    if (cnt[j] > 0) { cnt[j]--; used.push(j); posRev.push(1); } else { need++; posRev.push(0); }
                    if (need > w) break;
                    if (14 - p + 1 >= 3) take(solve(cnt, w - need, memo), used.length, { k: 'r', c, a: p, b: 14, pos: posRev.slice().reverse() }, runCap(p, 14));
                }
                used.forEach((j) => cnt[j]++);
            }

            memo.set(key, best);
            return best;
        }

        function countsOf(ids, ok) {
            const cnt = new Array(52).fill(0);
            let w = 0;
            for (const id of ids) {
                if (isWild(id, ok)) w++;
                else cnt[cellOf(id, ok)]++;
            }
            return { cnt, w };
        }

        function pairsCheck(ids, ok) {
            const m = new Map();
            let w = 0;
            for (const id of ids) {
                if (isWild(id, ok)) { w++; continue; }
                const k = cellOf(id, ok);
                m.set(k, (m.get(k) || 0) + 1);
            }
            let pairs = 0, singles = 0;
            m.forEach((v) => { pairs += v >> 1; singles += v & 1; });
            return { pairs, singles, w, ok: ids.length === 14 && singles <= w };
        }

        // گۆڕینی ئەنجامی solve بۆ کۆمەڵەی پوولی ڕاستەقینە (بە ڕیز)
        function rebuild(ids, ok, res) {
            const pool = Array.from({ length: 52 }, () => []);
            const wilds = [];
            ids.forEach((id) => { if (isWild(id, ok)) wilds.push(id); else pool[cellOf(id, ok)].push(id); });
            const groups = [];
            for (const g of res.gs) {
                const out = [];
                if (g.k === 'r') {
                    for (let p = g.a; p <= g.b; p++) {
                        const isTile = g.pos[p - g.a] === 1;
                        if (isTile) out.push(pool[g.c * 13 + (p === 14 ? 1 : p) - 1].pop());
                        else out.push(wilds.pop());
                    }
                    groups.push({ k: 'r', a: g.a, b: g.b, ids: out });
                } else {
                    g.cols.forEach((cc) => out.push(pool[cc * 13 + g.n - 1].pop()));
                    for (let k = 0; k < g.ww; k++) out.push(wilds.pop());
                    groups.push({ k: 's', ids: out });
                }
            }
            // ئۆکەیی ماوە بە کۆمەڵەیەکەوە دەلکێنرێت
            while (wilds.length) {
                const wid = wilds.pop();
                const g = groups.find((x) => (x.k === 's' && x.ids.length === 3) || (x.k === 'r' && (x.b < 14 || x.a > 1) && x.ids.length < 13));
                if (!g) { wilds.push(wid); break; }
                if (g.k === 's') g.ids.push(wid);
                else if (g.b < 14) { g.ids.push(wid); g.b++; } else { g.ids.unshift(wid); g.a--; }
            }
            const rest = [];
            pool.forEach((p) => p.forEach((id) => rest.push(id)));
            wilds.forEach((id) => rest.push(id));
            return { groups: groups.map((g) => g.ids), rest };
        }

        // پشکنینی کۆمەڵەیەکی ڕیزکراو (لە چەپەوە بۆ ڕاست یان پێچەوانە)
        function isValidGroup(ids, ok) {
            if (!ids || ids.length < 3) return false;
            const e = ids.map((id) => eff(id, ok));
            const normals = e.filter((t) => !t.w);
            if (!normals.length) return true;
            if (ids.length <= 4) {
                const n0 = normals[0].n;
                if (normals.every((t) => t.n === n0) && new Set(normals.map((t) => t.c)).size === normals.length) return true;
            }
            const c0 = normals[0].c;
            if (!normals.every((t) => t.c === c0)) return false;
            const fits = (arr) => {
                for (let start = 1; start + arr.length - 1 <= 14; start++) {
                    let okRun = true;
                    for (let k = 0; k < arr.length; k++) {
                        if (arr[k].w) continue;
                        const want = start + k === 14 ? 1 : start + k;
                        if (arr[k].n !== want) { okRun = false; break; }
                    }
                    if (okRun) return true;
                }
                return false;
            };
            return fits(e) || fits(e.slice().reverse());
        }

        // ئایا ١٤ پوول دەستێکی تەواون؟
        function complete(ids, ok, memo) {
            if (ids.length !== 14) return { ok: false };
            const pc = pairsCheck(ids, ok);
            if (pc.ok) return { ok: true, type: 'pairs' };
            const { cnt, w } = countsOf(ids, ok);
            const total = 14 - w;
            const r = solve(cnt, w, memo || new Map());
            if (r.real === total && r.wl <= r.cap) {
                const rb = rebuild(ids, ok, r);
                if (!rb.rest.length && rb.groups.every((g) => isValidGroup(g, ok))) return { ok: true, type: 'melds', groups: rb.groups };
            }
            return { ok: false };
        }

        // کۆمەڵەکانی دەستی بردنەوە بۆ پیشاندان (جووتەکان یان سێت/زنجیرە)
        function winGroups(ids, ok) {
            const pc = pairsCheck(ids, ok);
            if (pc.ok) {
                const m = new Map();
                const wilds = [];
                ids.forEach((id) => { if (isWild(id, ok)) wilds.push(id); else { const k = cellOf(id, ok); if (!m.has(k)) m.set(k, []); m.get(k).push(id); } });
                const groups = [];
                m.forEach((arr) => { while (arr.length >= 2) groups.push(arr.splice(0, 2)); if (arr.length) groups.push([arr[0], wilds.pop()]); });
                while (wilds.length >= 2) groups.push(wilds.splice(0, 2));
                return groups;
            }
            const c = complete(ids, ok);
            return c.ok && c.groups ? c.groups : [ids.slice()];
        }

        // ---------------------------------------------------------------------
        // هەڵسەنگاندنی دەست بۆ بۆت (زۆرتر = باشتر)
        // ---------------------------------------------------------------------
        function evalHand(ids, ok, memo) {
            const { cnt, w } = countsOf(ids, ok);
            const r = solve(cnt, w, memo);
            const bad = Math.max(0, r.wl - r.cap);
            const covered = r.real + (w - bad);
            const left = cnt.slice();
            for (const g of r.gs) {
                if (g.k === 'r') { for (let p = g.a; p <= g.b; p++) if (g.pos[p - g.a] === 1) left[g.c * 13 + (p === 14 ? 1 : p) - 1]--; }
                else g.cols.forEach((cc) => left[cc * 13 + g.n - 1]--);
            }
            let pot = bad * 6;
            for (let j = 0; j < 52; j++) {
                if (left[j] <= 0) continue;
                const c = (j / 13) | 0, n = (j % 13) + 1;
                const at = (cc, nn) => { if (nn === 14) nn = 1; if (nn < 1 || nn > 13) return 0; return Math.max(0, left[cc * 13 + nn - 1]); };
                pot += (at(c, n + 1) ? 4 : 0) + (at(c, n - 1) ? 4 : 0) + (at(c, n + 2) ? 2 : 0) + (at(c, n - 2) ? 2 : 0);
                for (let c2 = 0; c2 < 4; c2++) if (c2 !== c && left[c2 * 13 + n - 1] > 0) pot += 3;
                if (left[j] > 1) pot += 2;
            }
            let score = covered * 100 + pot;
            const pc = pairsCheck(ids, ok);
            if (pc.pairs >= 4) score = Math.max(score, Math.round((2 * pc.pairs + 2 * Math.min(pc.w, pc.singles)) * 100 * 0.86));
            return { covered, score };
        }

        // بۆت: کام پوول فڕێ بدات (لە ١٥ پوول)
        function botDiscard(hand, ok, noise) {
            const memo = new Map();
            const seen = new Set();
            const cands = [];
            let winK = -1;
            for (const id of hand) {
                const sig = isWild(id, ok) ? 'w' : String(cellOf(id, ok));
                if (seen.has(sig)) continue;
                seen.add(sig);
                const rest = hand.filter((x) => x !== id);
                if (complete(rest, ok, memo).ok) {
                    if (winK < 0 || isWild(id, ok)) winK = id;
                    continue;
                }
                const ev = evalHand(rest, ok, memo);
                cands.push({ id, s: ev.score - (isWild(id, ok) ? 5000 : 0) - (isFake(id) ? 60 : 0) + Math.random() * 2 });
            }
            if (winK >= 0) return { k: winK, win: true };
            cands.sort((a, b) => b.s - a.s);
            let pick = cands[0];
            if (noise > 0 && cands.length > 2 && Math.random() < noise) pick = cands[1 + Math.floor(Math.random() * Math.min(2, cands.length - 1))];
            return { k: pick ? pick.id : hand[hand.length - 1], win: false };
        }

        // بۆت: لە دەستە پوول ڕابکێشێت یان پوولی فڕێدراوی لای چەپ هەڵبگرێت
        function botDrawSrc(hand, leftTop, ok, noise) {
            if (leftTop === undefined || leftTop === null) return 'deck';
            if (isWild(leftTop, ok)) return 'left';
            const memo = new Map();
            const base = evalHand(hand, ok, memo);
            const withIt = hand.concat([leftTop]);
            let bestCov = -1, bestScore = -1;
            for (const id of hand) {
                const rest = withIt.filter((x) => x !== id);
                if (complete(rest, ok, memo).ok) return 'left';
                const ev = evalHand(rest, ok, memo);
                if (ev.covered > bestCov || (ev.covered === bestCov && ev.score > bestScore)) { bestCov = ev.covered; bestScore = ev.score; }
            }
            if (noise > 0 && Math.random() < noise * 0.5) return 'deck';
            if (bestCov > base.covered) return 'left';
            if (bestCov === base.covered && bestScore > base.score + 7 && Math.random() < 0.5) return 'left';
            return 'deck';
        }

        // جووڵەی خۆکاری بۆ کاتی تەواوبوون یان بۆت
        function autoActs(g, seat, noise) {
            const ok = okeyOf(g.ind);
            const acts = [];
            let hand = g.hands[seat].slice();
            if (g.phase === 'draw') {
                const L = (seat + 3) % 4;
                const lt = g.disc[L].length ? g.disc[L][g.disc[L].length - 1] : null;
                let src = botDrawSrc(hand, lt, ok, noise);
                if (src === 'deck' && !g.deck.length) src = lt !== null ? 'left' : 'deck';
                acts.push({ t: 'draw', by: seat, src });
                hand = hand.concat([src === 'left' ? lt : g.deck[g.deck.length - 1]]);
            }
            const d = botDiscard(hand, ok, noise);
            acts.push({ t: 'disc', by: seat, k: d.k });
            return acts;
        }

        function scoreFor(type, wildFinish) {
            let pts = 2;
            if (type === 'pairs') pts *= 2;
            if (wildFinish) pts *= 2;
            return pts;
        }

        function apply(g0, act) {
            if (g0.result) throw new Error('round over');
            if (act.by !== g0.turn) throw new Error('not your turn');
            const g = clone(g0);
            const by = act.by;
            if (act.t === 'draw') {
                if (g.phase !== 'draw') throw new Error('not draw phase');
                let t;
                if (act.src === 'left') {
                    const L = (by + 3) % 4;
                    if (!g.disc[L].length) throw new Error('empty pile');
                    t = g.disc[L].pop();
                } else {
                    if (!g.deck.length) throw new Error('empty deck');
                    t = g.deck.pop();
                }
                g.hands[by].push(t);
                g.phase = 'play';
                g.last = { t: 'draw', by, src: act.src === 'left' ? 'left' : 'deck', k: t };
            } else if (act.t === 'disc') {
                if (g.phase !== 'play') throw new Error('not play phase');
                const idx = g.hands[by].indexOf(act.k);
                if (idx < 0) throw new Error('tile not in hand');
                g.hands[by].splice(idx, 1);
                g.disc[by].push(act.k);
                g.last = { t: 'disc', by, k: act.k };
                const ok = okeyOf(g.ind);
                const chk = complete(g.hands[by], ok);
                if (chk.ok) {
                    const wildFinish = isWild(act.k, ok);
                    const pts = scoreFor(chk.type, wildFinish);
                    g.scores[by] += pts;
                    g.result = { w: by, pts, why: chk.type === 'pairs' ? (wildFinish ? 'pairsokey' : 'pairs') : (wildFinish ? 'okey' : 'normal'), k: act.k };
                } else if (!g.deck.length) {
                    g.result = { w: -1, pts: 0, why: 'deck', k: act.k };
                } else {
                    g.turn = (by + 1) % 4;
                    g.phase = 'draw';
                    g.tn += 1;
                }
                if (g.result && g.round >= g.maxRounds) {
                    const top = Math.max(...g.scores);
                    g.over = { ws: [0, 1, 2, 3].filter((s) => g.scores[s] === top) };
                }
            } else {
                throw new Error('bad action');
            }
            g.v += 1;
            return g;
        }

        return {
            isFake, colorOf, numOf, okeyOf, isWild, eff, cellOf, shuffle, clone, newMatch, deal,
            solve, countsOf, pairsCheck, rebuild, isValidGroup, complete, winGroups, evalHand,
            botDiscard, botDrawSrc, autoActs, apply
        };
    })();

    // =========================================================================
    // ٣. دۆخی گشتیی لاپەڕە
    // =========================================================================
    let G = null;                 // دۆخی یاری (هەمان شت لە هەموو ئامێرەکان)
    let mode = 'idle';            // idle | bot | online
    let mySeat = 0;
    let players = [];             // [{name, avatar, uid}] بەپێی کورسی
    let phase = 'idle';           // idle | deal | play | round | over
    let session = 0;
    let rack = new Array(RACK_SLOTS).fill(-1);   // ڕیزبەندیی پوولەکانی من لە تەختەکەدا
    let rackRound = '';
    let selected = -1;            // id ی پوولی هەڵبژێردراو
    let drag = null;
    let pendingSlot = -1;         // شوێنی پوولی ڕاکێشراو (کاتێک بۆ ناو تەختە ڕادەکێشرێت)
    let inputLockUntil = 0;
    let dirty = true;
    const relOf = (seat) => (seat - mySeat + 4) % 4;
    const seatOfRel = (rel) => (mySeat + rel) % 4;
    const okeyNow = () => (G ? Rules.okeyOf(G.ind) : { c: -1, n: -1 });
    const nameOf = (s) => (players[s] && players[s].name) || 'یاریزان';
    const isMyTurn = () => !!G && !G.result && phase === 'play' && G.turn === mySeat;
    const seatIsBotNow = () => mode === 'online' && !!G && G.bots.charAt(mySeat) === '1';
    const canInput = () => isMyTurn() && performance.now() >= inputLockUntil && !seatIsBotNow();

    // =========================================================================
    // ٤. دروستکردنی وێنەی پوولەکان (یەکجار، لەسەر canvas)
    // =========================================================================
    const TEX_W = 176, TEX_H = 250;
    const tex = { normal: [], joker: new Map(), fake: null, back: null };

    function rrPath(c, x, y, w, h, r) {
        c.beginPath();
        c.moveTo(x + r, y);
        c.lineTo(x + w - r, y);
        c.quadraticCurveTo(x + w, y, x + w, y + r);
        c.lineTo(x + w, y + h - r);
        c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        c.lineTo(x + r, y + h);
        c.quadraticCurveTo(x, y + h, x, y + h - r);
        c.lineTo(x, y + r);
        c.quadraticCurveTo(x, y, x + r, y);
        c.closePath();
    }
    function starburst(c, cx, cy, R) {
        c.save();
        c.strokeStyle = 'rgba(214, 203, 181, 0.6)';
        c.lineWidth = 1.8;
        for (let i = 0; i < 16; i++) {
            const a = (i * Math.PI * 2) / 16;
            c.beginPath();
            c.moveTo(cx + Math.cos(a) * R * 0.45, cy + Math.sin(a) * R * 0.45);
            c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
            c.stroke();
        }
        c.restore();
    }
    function tileBody(jok) {
        const cv = document.createElement('canvas');
        cv.width = TEX_W; cv.height = TEX_H;
        const c = cv.getContext('2d');
        rrPath(c, 3, 10, TEX_W - 6, TEX_H - 12, 24);
        c.fillStyle = jok ? '#d97706' : '#c4b59b';
        c.fill();
        rrPath(c, 3, 3, TEX_W - 6, TEX_H - 15, 24);
        const g = c.createLinearGradient(0, 0, 0, TEX_H);
        g.addColorStop(0, jok ? '#fffbeb' : '#fffdf9');
        g.addColorStop(1, jok ? '#fde68a' : '#f3ebd9');
        c.fillStyle = g;
        c.fill();
        c.lineWidth = jok ? 6 : 3;
        c.strokeStyle = jok ? '#f59e0b' : '#dfd5c0';
        c.stroke();
        return { cv, c };
    }
    function drawFace(c, color, num) {
        starburst(c, TEX_W / 2, TEX_H * 0.72, 36);
        c.fillStyle = COLOR_HEX[color];
        c.font = '900 104px "Arial Black", Vazirmatn, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(num), TEX_W / 2, TEX_H * 0.35);
        c.beginPath();
        c.arc(TEX_W / 2, TEX_H * 0.72, 18, 0, Math.PI * 2);
        c.fillStyle = COLOR_HEX[color];
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(0,0,0,0.18)';
        c.stroke();
    }
    function bakeTextures() {
        for (let color = 0; color < 4; color++) {
            for (let num = 1; num <= 13; num++) {
                const { cv, c } = tileBody(false);
                drawFace(c, color, num);
                tex.normal[color * 13 + num - 1] = cv;
            }
        }
        // ئۆکەیی ساختە: تاج لەسەر پوولی سپی
        {
            const { cv, c } = tileBody(false);
            starburst(c, TEX_W / 2, TEX_H * 0.27, 32);
            c.beginPath(); c.arc(TEX_W / 2, TEX_H * 0.27, 14, 0, Math.PI * 2); c.fillStyle = '#eab308'; c.fill();
            c.beginPath();
            c.moveTo(22, TEX_H * 0.62); c.lineTo(TEX_W * 0.32, TEX_H * 0.40); c.lineTo(TEX_W * 0.5, TEX_H * 0.53);
            c.lineTo(TEX_W * 0.68, TEX_H * 0.40); c.lineTo(TEX_W - 22, TEX_H * 0.62); c.closePath();
            c.fillStyle = '#1d4ed8'; c.fill();
            c.beginPath(); c.arc(TEX_W / 2, TEX_H * 0.76, 16, 0, Math.PI * 2); c.fillStyle = '#1d4ed8'; c.fill();
            tex.fake = cv;
        }
        // پشتی پوول
        {
            const cv = document.createElement('canvas');
            cv.width = TEX_W; cv.height = TEX_H;
            const c = cv.getContext('2d');
            rrPath(c, 3, 10, TEX_W - 6, TEX_H - 12, 24); c.fillStyle = '#7f1d1d'; c.fill();
            rrPath(c, 3, 3, TEX_W - 6, TEX_H - 14, 24);
            const g = c.createLinearGradient(0, 0, 0, TEX_H);
            g.addColorStop(0, '#ef4444'); g.addColorStop(1, '#b91c1c');
            c.fillStyle = g; c.fill();
            c.lineWidth = 3.5; c.strokeStyle = '#fca5a5'; c.stroke();
            rrPath(c, 18, 18, TEX_W - 36, TEX_H - 44, 14); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.35)'; c.stroke();
            c.save();
            c.translate(TEX_W / 2, TEX_H * 0.5);
            c.rotate(-Math.PI / 2);
            c.fillStyle = '#ffffff';
            c.font = '900 40px "Arial Black", sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('OKEY', 0, 0);
            c.restore();
            tex.back = cv;
        }
    }
    function jokerTex(color, num) {
        const k = color * 13 + num - 1;
        if (!tex.joker.has(k)) {
            const { cv, c } = tileBody(true);
            drawFace(c, color, num);
            c.font = '34px sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('👑', TEX_W - 34, 34);
            tex.joker.set(k, cv);
        }
        return tex.joker.get(k);
    }
    function faceTex(id) {
        if (id === null || id === undefined || id < 0) return tex.back;
        if (Rules.isFake(id)) return tex.fake;
        const c = Rules.colorOf(id), n = Rules.numOf(id);
        if (G && Rules.isWild(id, okeyNow())) return jokerTex(c, n);
        return tex.normal[c * 13 + n - 1];
    }

    // =========================================================================
    // ٥. شوێنی هەموو شتێک لەسەر شاشە (پیکسڵی CSS)
    // =========================================================================
    const canvas = byId('okCanvas');
    const ctx = canvas.getContext ? canvas.getContext('2d') : null;
    let L = null;
    let layoutKey = '';
    let bgCache = null;

    function safeInsets() {
        const p = byId('okSafe');
        if (!p.getBoundingClientRect) return { l: 0, r: 0, t: 0, b: 0 };
        const r = p.getBoundingClientRect();
        return { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.max(0, window.innerWidth - r.right), b: Math.max(0, window.innerHeight - r.bottom) };
    }

    function computeLayout() {
        const W = Math.max(300, window.innerWidth), H = Math.max(260, window.innerHeight);
        const key = W + 'x' + H;
        if (L && key === layoutKey) return L;
        layoutKey = key;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        canvas.style.width = W + 'px';
        canvas.style.height = H + 'px';
        const ins = safeInsets();
        const portrait = H > W * 1.05;
        const padL = 8 + ins.l, padR = 8 + ins.r;
        const topBar = 48 + ins.t;
        let sideW, slotW;
        if (!portrait) {
            sideW = clamp(Math.round(W * 0.12), 76, 150);
            const availW = W - padL - padR - sideW * 2 - 20;
            const maxRackH = H * 0.47;
            slotW = Math.floor(Math.min(availW / RACK_COLS, ((maxRackH - 20) / 2) / 1.42 + 3, 86));
        } else {
            sideW = 0;
            slotW = Math.floor(Math.min((W - padL - padR - 14) / RACK_COLS, 64));
        }
        const tw = slotW - 3, th = Math.round(tw * 1.42);
        const rackW = RACK_COLS * slotW + 14, rackH = th * 2 + 18;
        const rackX = Math.round((W - rackW) / 2);
        const rackY = Math.round(H - rackH - 4 - ins.b);
        const slots = [];
        for (let r = 0; r < RACK_ROWS; r++) {
            for (let c = 0; c < RACK_COLS; c++) {
                slots.push({ x: rackX + 7 + slotW * (c + 0.5), y: rackY + 6 + th / 2 + r * (th + 6) });
            }
        }
        const btnRowH = portrait ? 46 : 0;
        const areaTop = topBar + 4, areaBot = rackY - btnRowH - 6;
        const areaH = areaBot - areaTop;
        let sw = portrait ? Math.round(clamp(W * 0.12, 26, 52)) : Math.round(tw * 0.8);
        sw = Math.min(sw, Math.floor((areaH - 34) / 2 / 1.42));
        sw = Math.max(26, sw);
        const sh = Math.round(sw * 1.42);
        const cardH = 46;
        const y1 = areaTop + Math.max(cardH / 2 + 2, sh / 2 + 4);
        const y2 = areaBot - sh / 2 - 4;
        const pileLx = portrait ? Math.round(W * 0.2) : rackX + slotW * 1.8;
        const pileRx = portrait ? Math.round(W * 0.8) : rackX + rackW - slotW * 1.8;
        const cy = Math.round((y1 + y2) / 2);
        const deckY = Math.round(clamp(cy + (portrait ? 20 : 6), y1 + cardH / 2 + sh / 2 + 2, y2));
        const sideY = portrait ? Math.round((y1 + cy) / 2) : cy;
        // کارتەکان: [شوێن, ڕێکخستن] — l = لێواری چەپ، r = لێواری ڕاست، c = ناوەڕاست
        const cards = [
            portrait ? { x: W / 2, y: areaBot - cardH / 2 - 2, al: 'c' } : { x: padL + 4, y: rackY - cardH / 2 - 8, al: 'l' },
            { x: W - padR - 4, y: sideY, al: 'r' },
            { x: W / 2, y: areaTop + cardH / 2 + 2, al: 'c' },
            { x: padL + 4, y: sideY, al: 'l' }
        ];
        const cardC = cards.map((c) => ({ x: c.al === 'l' ? c.x + 72 : c.al === 'r' ? c.x - 72 : c.x, y: c.y }));
        L = {
            W, H, dpr, portrait, topBar, sideW, slotW, tw, th, sw, sh,
            rack: { x: rackX, y: rackY, w: rackW, h: rackH }, slots,
            deck: { x: Math.round(W / 2 + sw * 0.72), y: deckY },
            ind: { x: Math.round(W / 2 - sw * 0.72), y: deckY },
            piles: [
                { x: pileRx, y: y2 },     // پوولە فڕێدراوەکانی من (یاریزانی ڕاست هەڵیان دەگرێت)
                { x: pileRx, y: y1 },     // یاریزانی ڕاست
                { x: pileLx, y: y1 },     // یاریزانی سەرەوە
                { x: pileLx, y: y2 }      // یاریزانی چەپ (من هەڵیان دەگرم)
            ],
            cards, cardC, cardH,
            sideL: portrait ? { x: rackX, y: rackY - btnRowH, w: rackW / 2 - 4, row: true } : { x: rackX - sideW - 8, y: rackY + 4, w: sideW, h: rackH - 8 },
            sideR: portrait ? { x: rackX + rackW / 2 + 4, y: rackY - btnRowH, w: rackW / 2 - 4, row: true } : { x: rackX + rackW + 8, y: rackY + 4, w: sideW, h: rackH - 8 }
        };
        // ئەگەر کارتی سەرەوە بەر پوولەکانی سەرەوە کەوت، پوولەکان لادەدرێن
        const topCardHalf = 80;
        if (L.piles[2].x + sw / 2 > W / 2 - topCardHalf) L.piles[2].x = W / 2 - topCardHalf - sw / 2 - 6;
        if (L.piles[1].x - sw / 2 < W / 2 + topCardHalf) L.piles[1].x = W / 2 + topCardHalf + sw / 2 + 6;
        bgCache = null;
        positionHud();
        dirty = true;
        return L;
    }

    // =========================================================================
    // ٦. سپرایتەکان: هەر پوولێک شوێنێکی ئامانجی هەیە و بە نەرمی دەچێتە ئەوێ
    // =========================================================================
    const sprites = new Map();
    function spriteOf(id) {
        let s = sprites.get(id);
        if (!s) {
            s = { id, x: L ? L.deck.x : 0, y: L ? L.deck.y : 0, w: L ? L.sw : 40, h: L ? L.sh : 56, r: 0, f: 0, a: 1, slot: '', tw: null, fx: null, z: 0, hid: false };
            sprites.set(id, s);
        }
        return s;
    }
    function hashR(id, k) { return (((Math.sin(id * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1; }

    // ئامانجی هەر پوولێک بەپێی دۆخی ئێستا
    function computeTargets() {
        const T = new Map();
        if (!G || !L) return T;
        const { sw, sh, tw, th } = L;
        const nDeck = G.deck.length;
        G.deck.forEach((id, i) => {
            const fromTop = nDeck - 1 - i;
            T.set(id, { slot: 'K', x: L.deck.x - Math.min(fromTop, 5) * 0.9, y: L.deck.y - Math.min(fromTop, 5) * 1.6 + 5, w: sw, h: sh, r: 0, f: 0, a: 1, z: 10 + (5 - Math.min(fromTop, 5)), hid: fromTop > 5 });
        });
        T.set(G.ind, { slot: 'I', x: L.ind.x, y: L.ind.y, w: sw, h: sh, r: 0, f: 1, a: 1, z: 20 });
        for (let s = 0; s < 4; s++) {
            const p = L.piles[relOf(s)];
            const pile = G.disc[s];
            pile.forEach((id, i) => {
                const fromTop = pile.length - 1 - i;
                T.set(id, { slot: 'P' + s + ':' + i, x: p.x + (fromTop ? -3 : 0), y: p.y + (fromTop ? 3 : 0), w: sw, h: sh, r: (hashR(id, 1) - 0.5) * 0.12, f: 1, a: 1, z: 30 + Math.min(i, 40), hid: fromTop > 1 });
            });
            if (s === mySeat) continue;
            const c = L.cardC[relOf(s)];
            G.hands[s].forEach((id) => T.set(id, { slot: 'H' + s, x: c.x, y: c.y, w: sw * 0.8, h: sh * 0.8, r: 0, f: 0, a: 0, z: 5, hid: true }));
        }
        rack.forEach((id, slot) => {
            if (id < 0) return;
            const sp = L.slots[slot];
            const lift = id === selected ? 14 : 0;
            T.set(id, { slot: 'R' + slot, x: sp.x, y: sp.y - lift, w: tw, h: th, r: 0, f: 1, a: 1, z: 100 + slot });
        });
        return T;
    }

    function startTween(s, tg, now, delay) {
        const dist = Math.hypot(tg.x - s.x, tg.y - s.y);
        const rackSlide = s.slot.charAt(0) === 'R' && tg.slot.charAt(0) === 'R';
        s.tw = {
            fx: s.x, fy: s.y, fw: s.w, fh: s.h, fr: s.r, ff: s.f, fa: s.a,
            t0: now + (delay || 0),
            dur: rackSlide ? 130 : clamp(dist * 0.8, 200, 460),
            arc: rackSlide ? 0 : Math.min(70, dist * 0.18)
        };
    }

    const deal = { stagger: new Map(), t0: 0 };
    function stepSprites(now) {
        const T = computeTargets();
        let moving = false;
        for (const [id, tg] of T) {
            const s = spriteOf(id);
            if (drag && drag.id === id && drag.moved) continue;
            if (s.slot !== tg.slot) {
                const fromEmpty = !s.slot;
                if (fromEmpty && tg.slot === 'K') { Object.assign(s, { x: tg.x, y: tg.y, w: tg.w, h: tg.h, r: 0, f: 0, a: 1 }); }
                else startTween(s, tg, now, deal.stagger.get(id) || 0);
                s.slot = tg.slot;
            }
            s.hid = !!tg.hid && !s.tw;
            s.z = tg.z;
            if (s.tw) {
                const tw = s.tw;
                const p = clamp((now - tw.t0) / tw.dur, 0, 1);
                if (now < tw.t0) { moving = true; continue; }
                const e = easeInOut(p);
                s.x = lerp(tw.fx, tg.x, e);
                s.y = lerp(tw.fy, tg.y, e) - Math.sin(p * Math.PI) * tw.arc;
                s.w = lerp(tw.fw, tg.w, e);
                s.h = lerp(tw.fh, tg.h, e);
                s.r = lerp(tw.fr, tg.r, e);
                s.f = lerp(tw.ff, tg.f, e);
                s.a = tg.a === 0 ? lerp(tw.fa, 0, clamp((p - 0.55) / 0.45, 0, 1)) : lerp(tw.fa === 0 ? 0.2 : tw.fa, tg.a, clamp(p * 3, 0, 1));
                if (p >= 1) { s.tw = null; s.a = tg.a; s.f = tg.f; }
                moving = true;
            } else {
                s.x = tg.x; s.y = tg.y; s.w = tg.w; s.h = tg.h; s.r = tg.r; s.f = tg.f; s.a = tg.a;
            }
            if (s.fx) moving = true;
        }
        for (const id of sprites.keys()) if (!T.has(id)) sprites.delete(id);
        return moving;
    }

    // =========================================================================
    // ٧. کێشان
    // =========================================================================
    function buildBg() {
        const { W, H, dpr } = L;
        const cv = document.createElement('canvas');
        cv.width = canvas.width; cv.height = canvas.height;
        const c = cv.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        // مێزی مەخمەڵ (سووری تۆخ و نیلی)
        const g = c.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.42, Math.max(W, H) * 0.75);
        g.addColorStop(0, '#7a1a43');
        g.addColorStop(0.5, '#2b1d5c');
        g.addColorStop(1, '#0b0f26');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        c.globalAlpha = 0.05;
        for (let i = 0; i < 220; i++) {
            c.fillStyle = i % 2 ? '#fff' : '#000';
            c.fillRect(hashR(i, 3) * W, hashR(i, 4) * H, 1.4, 1.4);
        }
        c.globalAlpha = 1;
        // لێوارە دارینەکان
        c.fillStyle = 'rgba(61, 30, 12, 0.92)';
        c.beginPath(); c.moveTo(0, 0); c.lineTo(30, 0); c.lineTo(8, H); c.lineTo(0, H); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(W, 0); c.lineTo(W - 30, 0); c.lineTo(W - 8, H); c.lineTo(W, H); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(245, 158, 11, 0.35)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(30, 0); c.lineTo(8, H); c.moveTo(W - 30, 0); c.lineTo(W - 8, H); c.stroke();
        // سینی ناوەڕاست
        const trW = L.sw * 3.6, trH = L.sh + 22;
        c.fillStyle = 'rgba(9, 6, 18, 0.55)';
        rrPath(c, W / 2 - trW / 2, L.deck.y - trH / 2 + 3, trW, trH, 16); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 1.5; c.stroke();
        // شوێنی پوولە فڕێدراوەکان
        L.piles.forEach((p, rel) => {
            c.fillStyle = rel === 3 ? 'rgba(34,197,94,0.10)' : 'rgba(0,0,0,0.28)';
            rrPath(c, p.x - L.sw / 2 - 5, p.y - L.sh / 2 - 5, L.sw + 10, L.sh + 10, 10); c.fill();
            c.strokeStyle = rel === 0 ? 'rgba(250,204,21,0.45)' : rel === 3 ? 'rgba(74,222,128,0.4)' : 'rgba(255,255,255,0.12)';
            c.setLineDash(rel === 0 || rel === 3 ? [5, 4] : []);
            c.lineWidth = 1.5; c.stroke();
            c.setLineDash([]);
        });
        // تەختەی دارین
        const R = L.rack;
        c.fillStyle = 'rgba(0,0,0,0.55)';
        rrPath(c, R.x + 3, R.y + 7, R.w, R.h, 12); c.fill();
        const wg = c.createLinearGradient(0, R.y, 0, R.y + R.h);
        wg.addColorStop(0, '#4a2412'); wg.addColorStop(0.5, '#2f140a'); wg.addColorStop(1, '#3d1c0d');
        c.fillStyle = wg;
        rrPath(c, R.x, R.y, R.w, R.h, 12); c.fill();
        c.strokeStyle = '#6b3519'; c.lineWidth = 2; c.stroke();
        for (const s of L.slots) {
            c.fillStyle = 'rgba(12, 5, 3, 0.85)';
            rrPath(c, s.x - L.tw / 2, s.y - L.th / 2, L.tw, L.th, 8); c.fill();
        }
        c.fillStyle = '#5a2a14';
        c.fillRect(R.x + 6, R.y + R.h / 2 - 2, R.w - 12, 4);
        bgCache = cv;
    }

    function drawTile(s, now) {
        if (s.a <= 0.01) return;
        let x = s.x, y = s.y, w = s.w, h = s.h, r = s.r, f = s.f;
        let scaleY = 1;
        if (s.fx) {
            const p = (now - s.fx.t0) / s.fx.dur;
            if (p >= 1) s.fx = null;
            else if (p > 0) {
                const arc = Math.sin(p * Math.PI);
                y -= arc * Math.min(110, L.th * 1.3);
                r += easeInOut(p) * Math.PI * 2;
                const flip = Math.cos(p * Math.PI * 2);
                scaleY = Math.max(0.08, Math.abs(flip));
                if (flip < 0) f = 0;
                w *= 1 + arc * 0.18; h *= 1 + arc * 0.18;
            }
        }
        if (drag && drag.id === s.id && drag.moved) {
            w = L.tw * 1.12; h = L.th * 1.12;
            r = drag.tilt;
            if (drag.back) f = 0;
        }
        const scaleX = Math.max(0.06, Math.abs(Math.cos(f * Math.PI)));
        const showFace = f >= 0.5;
        ctx.save();
        ctx.globalAlpha = s.a;
        ctx.translate(x, y);
        if (drag && drag.id === s.id && drag.moved) {
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            rrPath(ctx, -w / 2 + 9, -h / 2 + 14, w, h, w * 0.14); ctx.fill();
        }
        ctx.rotate(r);
        ctx.scale(scaleX, scaleY);
        ctx.drawImage(showFace ? faceTex(s.id) : tex.back, -w / 2, -h / 2, w, h);
        if (s.id === selected && !drag) {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
            rrPath(ctx, -w / 2, -h / 2, w, h * 0.95, w * 0.13); ctx.stroke();
        }
        ctx.restore();
    }

    // کۆمەڵە دروستەکانی ناو تەختە (بەپێی ڕیزبەندیی ئێستا)
    let rackEval = { groups: [], valid: 0, total: 0 };
    function evalRack() {
        const ok = okeyNow();
        const groups = [];
        let valid = 0, total = 0;
        for (let r = 0; r < RACK_ROWS; r++) {
            let cur = [];
            for (let c = 0; c <= RACK_COLS; c++) {
                const slot = r * RACK_COLS + c;
                const id = c < RACK_COLS ? rack[slot] : -1;
                if (id >= 0) cur.push({ id, slot });
                else if (cur.length) {
                    total += cur.length;
                    if (G && Rules.isValidGroup(cur.map((x) => x.id), ok)) { valid += cur.length; groups.push({ a: cur[0].slot, b: cur[cur.length - 1].slot }); }
                    cur = [];
                }
            }
        }
        // ٧ جووت
        if (G && total === 14 && valid < 14) {
            const runs = [];
            for (let r = 0; r < RACK_ROWS; r++) {
                let cur = [];
                for (let c = 0; c <= RACK_COLS; c++) {
                    const id = c < RACK_COLS ? rack[r * RACK_COLS + c] : -1;
                    if (id >= 0) cur.push({ id, slot: r * RACK_COLS + c }); else if (cur.length) { runs.push(cur); cur = []; }
                }
            }
            if (runs.length === 7 && runs.every((p) => p.length === 2 && Rules.pairsCheck(p.map((x) => x.id), ok).singles <= Rules.pairsCheck(p.map((x) => x.id), ok).w)) {
                groups.length = 0;
                runs.forEach((p) => groups.push({ a: p[0].slot, b: p[1].slot }));
                valid = 14;
            }
        }
        rackEval = { groups, valid, total };
        const cnt = byId('okCount');
        cnt.textContent = `${kuNum(valid)} / ${kuNum(14)}`;
        cnt.classList.toggle('full', valid >= 14 && total >= 14);
        byId('okFinish').classList.toggle('ready', valid >= 14 && total >= 14 && isMyTurn() && G.phase === 'play');
    }

    function drawGlow(x, y, w, h, color, now, k = 1) {
        const pulse = 0.55 + 0.45 * Math.sin(now / 220);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = (0.5 + pulse * 0.5) * k;
        ctx.lineWidth = 3;
        ctx.shadowColor = color;
        ctx.shadowBlur = 14 * pulse;
        rrPath(ctx, x - w / 2 - 5, y - h / 2 - 5, w + 10, h + 10, 11);
        ctx.stroke();
        ctx.restore();
    }

    function render(now) {
        if (!ctx || !L) return;
        if (!bgCache) buildBg();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(bgCache, 0, 0);
        ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
        if (!G) return;
        // ڕووناکیی ئەو شوێنانەی ئێستا دەتوانیت دەستیان لێبدەیت
        const myDraw = isMyTurn() && G.phase === 'draw';
        const myPlay = isMyTurn() && G.phase === 'play';
        if (myDraw) {
            if (G.deck.length) drawGlow(L.deck.x, L.deck.y, L.sw, L.sh, '#38bdf8', now);
            const left = (mySeat + 3) % 4;
            if (G.disc[left].length) drawGlow(L.piles[3].x, L.piles[3].y, L.sw, L.sh, '#4ade80', now);
        }
        if (myPlay) {
            // خانەی فڕێدانی من: لە کاتی هەڵبژاردن یان ڕاکێشاندا بەهێزتر
            if (drag && drag.moved || selected >= 0) drawGlow(L.piles[0].x, L.piles[0].y, L.sw, L.sh, '#facc15', now);
            else drawGlow(L.piles[0].x, L.piles[0].y, L.sw, L.sh, '#facc15', now, 0.45);
        }
        // چوارچێوەی کۆمەڵە دروستەکان
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.5;
        for (const gr of rackEval.groups) {
            const a = L.slots[gr.a], b = L.slots[gr.b];
            rrPath(ctx, a.x - L.tw / 2 - 3, a.y - L.th / 2 - 3, b.x - a.x + L.tw + 6, L.th + 6, 10);
            ctx.stroke();
        }
        ctx.restore();
        // شوێنی هەڵبژاردن لە کاتی ڕاکێشان
        if (drag && drag.moved && drag.hover >= 0) {
            const s = L.slots[drag.hover];
            ctx.save();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
            rrPath(ctx, s.x - L.tw / 2, s.y - L.th / 2, L.tw, L.th, 8); ctx.stroke();
            ctx.restore();
        }
        // پوولەکان بەپێی قووڵایی
        const list = [];
        for (const s of sprites.values()) if (!s.hid && s.a > 0.01) list.push(s);
        list.sort((a, b) => ((a.tw || a.fx ? 300 : 0) + a.z) - ((b.tw || b.fx ? 300 : 0) + b.z));
        let dragged = null;
        for (const s of list) {
            if (drag && drag.id === s.id && drag.moved) { dragged = s; continue; }
            drawTile(s, now);
        }
        // پوولێک کە لە دەستە یان فڕێدراوەکان ڕادەکێشرێت
        if (drag && drag.ghost && drag.moved) {
            ctx.save();
            ctx.translate(drag.x, drag.y);
            ctx.rotate(drag.tilt);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            rrPath(ctx, -L.tw * 0.56 + 9, -L.th * 0.56 + 14, L.tw * 1.12, L.th * 1.12, 10); ctx.fill();
            ctx.drawImage(drag.ghost === 'deck' ? tex.back : faceTex(drag.gid), -L.tw * 0.56, -L.th * 0.56, L.tw * 1.12, L.th * 1.12);
            ctx.restore();
        }
        if (dragged) drawTile(dragged, now);
        // ژمارەی پوولەکانی دەستە
        const bx = L.deck.x + L.sw * 0.42, by = L.deck.y - L.sh * 0.5;
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 11.5px Vazirmatn, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(G.deck.length), bx, by + 0.5);
        ctx.restore();
    }

    let lastFrame = 0, idleSince = 0;
    function frame(now) {
        requestAnimationFrame(frame);
        if (mode === 'idle' || !byId('okGame').classList.contains('open')) return;
        computeLayout();
        const moving = stepSprites(now);
        const glowing = isMyTurn();
        if (moving || drag || dirty || glowing) idleSince = now;
        // کاتێک هیچ ناجووڵێت، کەمتر دەکێشرێت (پاراستنی باتری)
        if (now - idleSince > 600 && now - lastFrame < 250) return;
        lastFrame = now;
        dirty = false;
        render(now);
    }

    // =========================================================================
    // ٨. تەختەی من: ڕیزبەندی، خلیسکانی ئۆتۆماتیکی و ڕیزکردنی زیرەک
    // =========================================================================
    function rackStoreKey() { return 'yk_okey_rack'; }
    function saveRack() {
        try { sessionStorage.setItem(rackStoreKey(), JSON.stringify({ k: rackRound, r: rack })); } catch (e) {}
    }
    function loadRack(k) {
        try {
            const d = JSON.parse(sessionStorage.getItem(rackStoreKey()) || 'null');
            if (d && d.k === k && Array.isArray(d.r) && d.r.length === RACK_SLOTS) return d.r;
        } catch (e) {}
        return null;
    }
    function firstEmpty() {
        for (let i = RACK_COLS; i < RACK_SLOTS; i++) if (rack[i] < 0) return i;
        for (let i = 0; i < RACK_COLS; i++) if (rack[i] < 0) return i;
        return -1;
    }

    // پوولێک دەخاتە شوێنێکەوە و پوولەکانی تەنیشتی دەخلیسکێن تا جێگای بۆ بکەنەوە
    function insertTile(fromIdx, targetIdx) {
        if (fromIdx === targetIdx || fromIdx < 0 || targetIdx < 0) return;
        const moving = rack[fromIdx];
        if (moving < 0) return;
        rack[fromIdx] = -1;
        if (rack[targetIdx] < 0) { rack[targetIdx] = moving; return; }
        const row = Math.floor(targetIdx / RACK_COLS);
        const rowStart = row * RACK_COLS, rowEnd = rowStart + RACK_COLS - 1;
        let emptyRight = -1, emptyLeft = -1;
        for (let i = targetIdx; i <= rowEnd; i++) if (rack[i] < 0) { emptyRight = i; break; }
        for (let i = targetIdx; i >= rowStart; i--) if (rack[i] < 0) { emptyLeft = i; break; }
        if (emptyRight !== -1 && (emptyLeft === -1 || emptyRight - targetIdx <= targetIdx - emptyLeft)) {
            for (let i = emptyRight; i > targetIdx; i--) rack[i] = rack[i - 1];
            rack[targetIdx] = moving;
        } else if (emptyLeft !== -1) {
            for (let i = emptyLeft; i < targetIdx; i++) rack[i] = rack[i + 1];
            rack[targetIdx] = moving;
        } else {
            rack[fromIdx] = rack[targetIdx];
            rack[targetIdx] = moving;
        }
    }
    function moveTileTo(id, slot) {
        const from = rack.indexOf(id);
        if (from < 0 || slot < 0 || from === slot) return;
        insertTile(from, slot);
        sfx('clack', 0.7);
        rackChanged();
    }
    function rackChanged() {
        saveRack();
        evalRack();
        dirty = true;
    }

    // هاوتاکردنی تەختە لەگەڵ دەستی ڕاستەقینە بەبێ تێکدانی ڕیزبەندییەکەت
    function syncRack(newDeal) {
        if (!G) return;
        const hand = G.hands[mySeat] || [];
        const key = (onl ? onl.code : 'bot') + ':' + G.round + ':' + mySeat + ':' + (G.mid || '');
        if (newDeal || key !== rackRound) {
            rackRound = key;
            rack = new Array(RACK_SLOTS).fill(-1);
            const saved = loadRack(key);
            if (saved) saved.forEach((id, i) => { if (id >= 0 && hand.includes(id) && !rack.includes(id)) rack[i] = id; });
            else hand.forEach((id, i) => { rack[i < 8 ? i + 2 : RACK_COLS + (i - 8) + 2] = id; });
        }
        const inHand = new Set(hand);
        for (let i = 0; i < RACK_SLOTS; i++) if (rack[i] >= 0 && !inHand.has(rack[i])) rack[i] = -1;
        const placed = new Set(rack.filter((x) => x >= 0));
        hand.forEach((id) => {
            if (placed.has(id)) return;
            const at = firstEmpty();
            if (at < 0) return;
            rack[at] = id;
            if (pendingSlot >= 0 && pendingSlot !== at) insertTile(at, pendingSlot);
            pendingSlot = -1;
        });
        if (selected >= 0 && !inHand.has(selected)) selected = -1;
        saveRack();
        evalRack();
    }

    // ڕیزکردنی پوولەکان: کۆمەڵە دروستەکان لە سەرەتا، پاشان ئەوانی تر
    function placeGroups(groups, rest) {
        rack = new Array(RACK_SLOTS).fill(-1);
        let row = 0, col = 0;
        const sorted = groups.slice().sort((a, b) => b.length - a.length);
        const put = (arr) => {
            if (col + arr.length > RACK_COLS && col > 0) { row++; col = 0; }
            if (row >= RACK_ROWS) return false;
            arr.forEach((id) => { rack[row * RACK_COLS + col] = id; col++; });
            col++;
            return true;
        };
        const spill = [];
        for (const g of sorted) if (!put(g)) spill.push(...g);
        // پوولە بەکارنەهاتووەکان لە چەپەوە بۆ ڕاست دوای کۆمەڵەکان
        const loose = rest.concat(spill);
        let at = row * RACK_COLS + col;
        if (loose.length > RACK_SLOTS - at) at = 0;
        for (const id of loose) {
            while (at < RACK_SLOTS && rack[at] >= 0) at++;
            if (at >= RACK_SLOTS) { const e = rack.indexOf(-1); if (e >= 0) rack[e] = id; continue; }
            rack[at++] = id;
        }
    }
    function sortKey(id) {
        const ok = okeyNow();
        if (Rules.isWild(id, ok)) return 999;
        const e = Rules.eff(id, ok);
        return e.c * 20 + e.n;
    }
    function sortRuns() {
        if (!G) return;
        const hand = rack.filter((x) => x >= 0);
        const ok = okeyNow();
        const { cnt, w } = Rules.countsOf(hand, ok);
        const res = Rules.solve(cnt, w, new Map());
        const rb = Rules.rebuild(hand, ok, res);
        const rest = rb.rest.sort((a, b) => sortKey(a) - sortKey(b));
        placeGroups(rb.groups.map((g) => g.slice()), rest);
        selected = -1;
        sfx('whoosh', 0.7);
        rackChanged();
    }
    function sortPairs() {
        if (!G) return;
        const hand = rack.filter((x) => x >= 0);
        const ok = okeyNow();
        const byCell = new Map();
        const wilds = [];
        hand.forEach((id) => { if (Rules.isWild(id, ok)) wilds.push(id); else { const k = Rules.cellOf(id, ok); if (!byCell.has(k)) byCell.set(k, []); byCell.get(k).push(id); } });
        const pairs = [], singles = [];
        byCell.forEach((arr) => { if (arr.length >= 2) pairs.push(arr.slice(0, 2)); else singles.push(arr[0]); });
        singles.sort((a, b) => sortKey(a) - sortKey(b));
        while (wilds.length && singles.length) pairs.push([singles.shift(), wilds.pop()]);
        if (wilds.length === 2) pairs.push(wilds.splice(0, 2));
        rack = new Array(RACK_SLOTS).fill(-1);
        let row = 0, col = 0;
        for (const p of pairs) {
            if (col + 2 > RACK_COLS) { row++; col = 0; }
            if (row >= RACK_ROWS) { singles.push(...p); continue; }
            rack[row * RACK_COLS + col] = p[0]; rack[row * RACK_COLS + col + 1] = p[1];
            col += 3;
        }
        let at = RACK_SLOTS - 1;
        singles.concat(wilds).reverse().forEach((id) => { while (at >= 0 && rack[at] >= 0) at--; if (at >= 0) rack[at] = id; else { const e = rack.indexOf(-1); if (e >= 0) rack[e] = id; } });
        selected = -1;
        sfx('whoosh', 0.7);
        rackChanged();
    }

    // دوگمەی تەواوکردن: ئەگەر پوولێک هەبێت کە فڕێدانی دەستەکە تەواو بکات
    function tryFinish() {
        if (!G || G.result) return;
        if (!isMyTurn()) { toast('چاوەڕێی نۆرەی خۆت بە'); return; }
        if (G.phase !== 'play') { toast('سەرەتا پوولێک ڕابکێشە'); return; }
        const hand = G.hands[mySeat];
        const ok = okeyNow();
        const memo = new Map();
        let pick = -1;
        for (const id of hand) {
            const rest = hand.filter((x) => x !== id);
            if (Rules.complete(rest, ok, memo).ok && (pick < 0 || Rules.isWild(id, ok))) pick = id;
        }
        if (pick < 0) { toast('هێشتا هەموو 14 پوولەکەت نەبوونەتە کۆمەڵە'); sfx('tick'); return; }
        const rest = hand.filter((x) => x !== pick);
        placeGroups(Rules.winGroups(rest, ok), [pick]);
        rackChanged();
        inputLockUntil = performance.now() + 500;
        later(() => submit({ t: 'disc', by: mySeat, k: pick }), 420);
    }

    // ئەگەر دەستلێدان لە ماوەی کورتی دوای جووڵەیەکدا بوو، کەمێک دوادەخرێت نەک فەرامۆش بکرێت
    function deferIfLocked(fn) {
        if (!isMyTurn() || seatIsBotNow()) return false;
        const wait = inputLockUntil - performance.now();
        if (wait <= 0 || wait > 600) return false;
        later(fn, wait + 15);
        return true;
    }
    function discardMine(id) {
        if (!canInput() && deferIfLocked(() => discardMine(id))) return true;
        if (!canInput() || G.phase !== 'play' || rack.indexOf(id) < 0) return false;
        selected = -1;
        idleTurns = 0;
        return submit({ t: 'disc', by: mySeat, k: id });
    }
    function drawMine(src, slot) {
        if (!canInput() && deferIfLocked(() => drawMine(src, slot))) return true;
        if (!canInput() || G.phase !== 'draw') return false;
        idleTurns = 0;
        pendingSlot = slot;
        const ok = submit({ t: 'draw', by: mySeat, src });
        if (!ok) pendingSlot = -1;
        return ok;
    }

    // =========================================================================
    // ٩. دەستلێدان و ڕاکێشان
    // =========================================================================
    function ptr(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    const inBox = (p, c, w, h, pad) => Math.abs(p.x - c.x) <= w / 2 + pad && Math.abs(p.y - c.y) <= h / 2 + pad;
    function hitRack(p) {
        for (let slot = RACK_SLOTS - 1; slot >= 0; slot--) {
            const id = rack[slot];
            if (id < 0) continue;
            const s = sprites.get(id);
            const c = s && !s.tw ? s : L.slots[slot];
            if (inBox(p, c, L.tw, L.th, 1)) return id;
        }
        return -1;
    }
    function nearestSlot(p, maxD) {
        let best = -1, bd = Infinity;
        L.slots.forEach((s, i) => {
            const d = Math.hypot(p.x - s.x, p.y - s.y);
            if (d < bd && d < maxD) { bd = d; best = i; }
        });
        return best;
    }
    function somersault(s) {
        if (!s) return;
        s.fx = { t0: performance.now(), dur: 560 };
        sfx('flip', 0.8);
        later(() => sfx('clack', 0.6), 540);
    }

    let lastTap = { id: -1, t: 0 };
    function onDown(e) {
        if (!G || !L || mode === 'idle' || e.button > 0) return;
        if (phase !== 'play' && phase !== 'deal') return;
        if (seatIsBotNow() && reclaimSeat()) return;
        const p = ptr(e);
        try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
        const base = { sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false, tilt: 0, vx: 0, lastX: p.x, hover: -1, back: false, rev: 0, lastSign: 0, flipAt: 0, touch: e.pointerType === 'touch' };
        const id = hitRack(p);
        if (id >= 0) {
            drag = { kind: 'tile', id, ...base };
            sfx('clack', 0.35);
            return;
        }
        if (isMyTurn() && !seatIsBotNow() && G.phase === 'draw') {
            const left = (mySeat + 3) % 4;
            if (G.deck.length && inBox(p, L.deck, L.sw, L.sh, 12)) { drag = { kind: 'pick', src: 'deck', ghost: 'deck', ...base }; return; }
            if (G.disc[left].length && inBox(p, L.piles[3], L.sw, L.sh, 12)) {
                drag = { kind: 'pick', src: 'left', ghost: 'face', gid: G.disc[left][G.disc[left].length - 1], ...base };
                return;
            }
        }
        if (selected >= 0) {
            if (isMyTurn() && G.phase === 'play' && (inBox(p, L.piles[0], L.sw, L.sh, 14) || inBox(p, L.deck, L.sw, L.sh, 10))) { discardMine(selected); return; }
            const slot = nearestSlot(p, L.slotW * 0.8);
            if (slot >= 0) moveTileTo(selected, slot);
            selected = -1;
            evalRack();
            dirty = true;
        }
    }
    function onMove(e) {
        if (!drag) return;
        const p = ptr(e);
        if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 7) {
            drag.moved = true;
            if (drag.kind === 'tile') selected = -1;
        }
        if (!drag.moved) return;
        const vx = p.x - drag.lastX;
        drag.lastX = p.x;
        drag.vx = drag.vx * 0.6 + vx * 0.4;
        drag.tilt = clamp(drag.vx * 0.035, -0.5, 0.5);
        drag.x = p.x;
        drag.y = p.y - (drag.touch ? 18 : 0);
        if (drag.kind === 'tile') {
            const s = sprites.get(drag.id);
            if (s) { s.x = drag.x; s.y = drag.y; s.tw = null; }
        }
        drag.hover = nearestSlot({ x: drag.x, y: drag.y }, L.slotW * 0.95);
        // تەکاندانی پوول لە هەوادا: وەردەگەڕێت
        if (drag.kind === 'tile' && drag.y < L.rack.y - 20 && Math.abs(vx) > 12) {
            const sign = Math.sign(vx);
            if (drag.lastSign && sign !== drag.lastSign) {
                drag.rev++;
                const now = performance.now();
                if (drag.rev >= 2 && now - drag.flipAt > 360) { drag.rev = 0; drag.flipAt = now; drag.back = !drag.back; sfx('flip', 0.6); }
            }
            drag.lastSign = sign;
        }
        dirty = true;
    }
    function onUp(e) {
        if (!drag) return;
        const d = drag;
        drag = null;
        dirty = true;
        const now = performance.now();
        if (d.kind === 'tile') {
            const s = sprites.get(d.id);
            if (!d.moved) {
                if (lastTap.id === d.id && now - lastTap.t < 320) { lastTap = { id: -1, t: 0 }; selected = -1; somersault(s); evalRack(); return; }
                lastTap = { id: d.id, t: now };
                if (selected === d.id) selected = -1;
                else if (selected >= 0) { moveTileTo(selected, rack.indexOf(d.id)); selected = -1; }
                else selected = d.id;
                evalRack();
                return;
            }
            if (s) s.slot = 'drag';
            const drop = { x: d.x, y: d.y };
            if (G && isMyTurn() && G.phase === 'play' && (inBox(drop, L.piles[0], L.sw, L.sh, 22) || inBox(drop, L.deck, L.sw, L.sh, 16))) {
                if (discardMine(d.id)) return;
            }
            if (d.hover >= 0 && rack[d.hover] !== d.id) { moveTileTo(d.id, d.hover); return; }
            if (drop.y < L.rack.y - 30 && s) { s.x = drop.x; s.y = drop.y; somersault(s); }
            sfx('clack', 0.5);
            return;
        }
        if (d.kind === 'pick') {
            if (!G || !isMyTurn() || G.phase !== 'draw') return;
            if (!d.moved) { drawMine(d.src, -1); return; }
            if (d.hover >= 0) { drawMine(d.src, d.hover); return; }
            if (d.y > L.rack.y - 20) drawMine(d.src, -1);
        }
    }
    if (canvas.addEventListener) {
        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', onUp);
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    // =========================================================================
    // ١٠. دەنگی کاریگەری (Web Audio — بێ فایل)
    // =========================================================================
    let soundOn = (() => { try { return localStorage.getItem('yk_okey_sound') !== 'off'; } catch (e) { return true; } })();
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
    function sfx(name, v = 1) {
        if (!soundOn) return;
        if (window.YariSound && YariSound.sfxOn && !YariSound.sfxOn()) return;
        const c = actx();
        if (!c) return;
        try {
            const t = c.currentTime;
            if (name === 'clack') tone(c, 'triangle', 610, 140, t, 0.045, 0.24 * v);
            else if (name === 'whoosh') tone(c, 'sine', 260, 680, t, 0.065, 0.14 * v);
            else if (name === 'flip') tone(c, 'sine', 340, 760, t, 0.055, 0.13 * v);
            else if (name === 'turn') { tone(c, 'sine', 660, 660, t, 0.09, 0.14 * v); tone(c, 'sine', 990, 990, t + 0.1, 0.12, 0.12 * v); }
            else if (name === 'tick') tone(c, 'square', 1200, 1200, t, 0.03, 0.05 * v);
            else if (name === 'msg') tone(c, 'sine', 880, 1320, t, 0.08, 0.1 * v);
            else if (name === 'win') [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, 'triangle', f, f, t + i * 0.08, 0.3, 0.2 * v));
            else if (name === 'lose') [392, 330, 262].forEach((f, i) => tone(c, 'triangle', f, f * 0.98, t + i * 0.12, 0.26, 0.14 * v));
        } catch (e) {}
    }
    function vibrate(ms) {
        if (window.YariSound && YariSound.vibrate) YariSound.vibrate(ms);
        else if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
    }

    // =========================================================================
    // ١١. ڕەوتی یاری: هەموو گۆڕانکارییەک بە submit → commitState تێدەپەڕێت
    // =========================================================================
    let flowTimer = 0, nextDealTimer = 0;
    let turnKey = '', turnDeadline = 0, timeoutKey = '', proxyKey = '', lastTickSec = -1;
    let resultShown = false;
    let idleTurns = 0, lastTimeoutTurn = '';

    function later(fn, ms) {
        const ses = session;
        return setTimeout(() => { if (ses === session) fn(); }, ms);
    }
    function setFlag(str, i, ch) { return str.substring(0, i) + ch + str.substring(i + 1); }
    function isBotSeat(seat) {
        if (seat === mySeat) return false;
        if (mode === 'bot') return true;
        return !!G && G.bots.charAt(seat) === '1';
    }
    // لە ئۆنڵایندا تەنها یەک کەس بۆتەکان دەجووڵێنێت: کەمترین کورسیی مرۆڤ
    function iControlBots() {
        if (mode === 'bot') return true;
        if (!G) return false;
        for (let s = 0; s < 4; s++) if (G.bots.charAt(s) !== '1' && !(onl && onl.gone && onl.gone[s])) return s === mySeat;
        return false;
    }

    function commitState(ng) {
        const prev = G;
        G = ng;
        const last = G.last || {};
        const newDeal = last.t === 'deal' && (!prev || prev.mid !== G.mid || prev.round !== G.round || !!prev.result);
        if (newDeal) { startDeal(); return; }
        if (!prev) {
            // گەڕانەوە بۆ یارییەکی بەردەوام (دوای نوێکردنەوەی لاپەڕە)
            sprites.clear();
            syncRack(true);
            phase = G.result ? 'round' : 'play';
            if (G.result) later(onRoundEnd, 200); else scheduleTurn();
            updateHud();
            return;
        }
        syncRack(false);
        if (last.t === 'draw') {
            sfx(last.by === mySeat ? 'clack' : 'whoosh', last.by === mySeat ? 0.8 : 0.5);
            inputLockUntil = performance.now() + 260;
        } else if (last.t === 'disc') {
            sfx('clack', last.by === mySeat ? 0.9 : 0.7);
            inputLockUntil = performance.now() + 200;
        } else if (last.t === 'seat' && last.by !== mySeat && prev.bots !== G.bots) {
            const s = last.s === undefined ? last.by : last.s;
            if (G.bots.charAt(s) === '1') toast(`${nameOf(s)} دەرچوو — بۆت جێگای گرتەوە`);
            else toast(`${nameOf(s)} گەڕایەوە`);
        }
        if (G.result && !prev.result) {
            clearTimeout(flowTimer);
            phase = 'round';
            later(onRoundEnd, 950);
        } else if (!G.result) {
            if (phase !== 'deal') phase = 'play';
            scheduleTurn();
        }
        updateHud();
        dirty = true;
    }

    function startDeal() {
        clearTimeout(flowTimer);
        clearTimeout(nextDealTimer);
        hideResult();
        resultShown = false;
        selected = -1;
        drag = null;
        pendingSlot = -1;
        sprites.clear();
        deal.stagger.clear();
        syncRack(true);
        let k = 0;
        for (let i = 0; i < 15; i++) {
            for (let s0 = 0; s0 < 4; s0++) {
                const s = (G.starter + s0) % 4;
                const id = G.hands[s][i];
                if (id !== undefined) deal.stagger.set(id, (k++) * 20);
            }
        }
        deal.stagger.set(G.ind, k * 20 + 160);
        phase = 'deal';
        sfx('whoosh');
        const ok = okeyNow();
        showSplash(`دەستی ${kuNum(G.round)} لە ${kuNum(G.maxRounds)}`, `ئۆکەی: ${kuNum(ok.n)} ${COLOR_NAMES[ok.c]}`, 1500);
        later(() => {
            deal.stagger.clear();
            if (phase !== 'deal' || !G) return;
            phase = 'play';
            G.shown.forEach((s, i) => later(() => {
                bubble(s, 'گۆستەرگە +1', false);
                if (s === mySeat) toast('پوولی پیشاندەرت هەبوو: +1 خاڵ');
            }, 300 + i * 500));
            if (G.result) onRoundEnd(); else scheduleTurn();
            updateHud();
        }, k * 20 + 760);
        updateHud();
    }

    function scheduleTurn() {
        clearTimeout(flowTimer);
        if (!G || G.result || phase !== 'play') return;
        const key = (G.mid || '') + ':' + G.round + ':' + G.tn;
        if (key !== turnKey) {
            turnKey = key;
            turnDeadline = Date.now() + TURN_MS * SPEED();
            lastTickSec = -1;
            if (G.turn === mySeat) { sfx('turn'); vibrate(25); }
        }
        const wait = Math.max(0, inputLockUntil - performance.now());
        if (G.turn !== mySeat && isBotSeat(G.turn) && iControlBots()) {
            const seat = G.turn;
            const think = G.phase === 'draw' ? 650 + Math.random() * 700 : 600 + Math.random() * 700;
            flowTimer = later(() => botTurn(seat), wait + think * SPEED());
        }
        updateHud();
    }

    function botTurn(seat) {
        if (!G || G.result || phase !== 'play' || G.turn !== seat) return;
        const acts = Rules.autoActs(G, seat, mode === 'bot' ? 0.22 : 0.12);
        submit(acts[0]);
        if (mode === 'bot' && acts[0].t === 'disc' && Math.random() < 0.04) later(() => { const r = BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)]; bubble(seat, r, isEmojiOnly(r)); }, 700);
    }

    // proxy = یاری لە جیاتی کورسییەکی وەستاو (تەنها دەنێردرێت، گۆڕانی ناوخۆیی لە ڕێگەی سێرڤەرەوە دێت)
    function submit(act, proxy, extra) { return submitMany([act], proxy, extra); }
    function submitMany(acts, proxy, extra) {
        if (!G || G.result || (phase !== 'play' && phase !== 'deal')) return false;
        if (phase === 'deal') return false;
        let ng = G;
        try {
            for (const a of acts) {
                if (ng.result) break;
                ng = Rules.apply(ng, a);
            }
        } catch (e) {
            console.warn('[okey]', e.message);
            return false;
        }
        ng.id = rid();
        if (extra) extra(ng);
        if (mode === 'online') {
            pushState(ng, G.v);
            if (proxy) return true;
        }
        commitState(ng);
        return true;
    }

    function tick() {
        if (!G || phase !== 'play' || G.result) { hudTimer(-1, 0); return; }
        const left = turnDeadline - Date.now();
        hudTimer(G.turn, left);
        if (G.turn === mySeat && left > 0 && left <= 5000) {
            const sec = Math.ceil(left / 1000);
            if (sec !== lastTickSec) { lastTickSec = sec; sfx('tick', 0.8); }
        }
        if (left <= 0) onTimeout(left);
    }
    setInterval(tick, 250);

    function onTimeout(left) {
        if (!G || G.result || phase !== 'play') return;
        const k = turnKey + ':' + G.phase;
        if (G.turn === mySeat && !seatIsBotNow()) {
            if (timeoutKey === k) return;
            timeoutKey = k;
            drag = null;
            selected = -1;
            const turnId = turnKey;
            if (lastTimeoutTurn !== turnId) { lastTimeoutTurn = turnId; idleTurns++; }
            // دوای دوو نۆرەی یەک لەدوای یەکی بێ جووڵە، بۆت جێگات دەگرێتەوە تا یاری بۆ ئەوانی تر هێواش نەبێت
            const handOver = mode === 'online' && idleTurns >= 2;
            toast(handOver ? 'بۆت جێگات گرتەوە — دەست لە شاشە بدە بۆ گەڕانەوە' : 'کاتەکەت تەواو بوو — یاری بە خۆکاری کرا', 3000);
            submitMany(Rules.autoActs(G, mySeat, 0), false, handOver ? (ng) => { ng.bots = setFlag(ng.bots, mySeat, '1'); } : null);
            if (handOver) { idleTurns = 0; if (onl) onl.awayNote = true; }
        } else if (mode === 'online' && left < -OPP_GRACE_MS * SPEED()) {
            if (proxyKey === k) return;
            proxyKey = k;
            const seat = G.turn;
            const human = G.bots.charAt(seat) === '0';
            submitMany(Rules.autoActs(G, seat, 0), true, human ? (ng) => { ng.bots = setFlag(ng.bots, seat, '1'); } : null);
        }
    }

    function onRoundEnd() {
        if (!G || !G.result || resultShown) return;
        resultShown = true;
        clearTimeout(flowTimer);
        phase = G.over ? 'over' : 'round';
        const r = G.result;
        if (r.w === mySeat) { sfx('win'); vibrate([30, 40, 60]); }
        else if (r.w >= 0) sfx('lose');
        showResult();
        if (G.over) {
            let done = '';
            try { done = localStorage.getItem('yk_okey_stats_mid') || ''; } catch (e) {}
            if (done !== G.mid) {
                try { localStorage.setItem('yk_okey_stats_mid', G.mid); } catch (e) {}
                recordStats(G.over.ws.includes(mySeat));
            }
            if (mode === 'online') { clearLive(); later(() => { if (onl) markRoomDone(); }, 4000); }
        } else {
            scheduleNextDeal();
        }
        updateHud();
    }

    function scheduleNextDeal() {
        clearTimeout(nextDealTimer);
        const until = Date.now() + NEXT_HAND_MS * SPEED();
        const cd = byId('okResCount');
        const upd = () => {
            if (!G || !G.result || G.over || !byId('okResult').classList.contains('open')) return;
            const s = Math.max(0, Math.ceil((until - Date.now()) / 1000));
            cd.textContent = `دەستی داهاتوو لە ${kuNum(s)} چرکەدا...`;
            if (s > 0) later(upd, 500);
        };
        upd();
        if (mode === 'bot') nextDealTimer = later(dealNext, NEXT_HAND_MS * SPEED());
        else nextDealTimer = later(() => { if (iControlBots()) dealNext(); else nextDealTimer = later(dealNext, 4500 * SPEED()); }, NEXT_HAND_MS * SPEED());
    }
    function dealNext() {
        if (!G || !G.result || G.over) return;
        clearTimeout(nextDealTimer);
        const ng = Rules.deal(G);
        ng.id = rid();
        if (mode === 'online') pushState(ng, G.v);   // دۆخی نوێ لە ڕێگەی سێرڤەرەوە دەگەڕێتەوە
        else commitState(ng);
    }

    // =========================================================================
    // ١٢. HUD: کارتی یاریزانەکان، پەیامەکان، کاتژمێر
    // =========================================================================
    const CARD_IDS = ['okP0', 'okP1', 'okP2', 'okP3'];
    function positionHud() {
        if (!L) return;
        CARD_IDS.forEach((id, rel) => {
            const el = byId(id), c = L.cards[rel];
            el.style.left = Math.round(c.x) + 'px';
            el.style.top = Math.round(c.y) + 'px';
            el.classList.toggle('al-l', c.al === 'l');
            el.classList.toggle('al-r', c.al === 'r');
        });
        const place = (el, b) => {
            el.style.left = Math.round(b.x) + 'px';
            el.style.top = Math.round(b.y) + 'px';
            el.style.width = Math.round(b.w) + 'px';
            el.style.height = b.row ? '40px' : Math.round(b.h) + 'px';
            el.classList.toggle('row', !!b.row);
        };
        byId('okToast').style.top = Math.round(L.rack.y - (L.portrait ? 96 : 44)) + 'px';
        place(byId('okSideL'), L.sideL);
        place(byId('okSideR'), L.sideR);
        byId('okGame').classList.toggle('portrait', L.portrait);
    }

    function updateHud() {
        const ok = okeyNow();
        CARD_IDS.forEach((cid, rel) => {
            const seat = seatOfRel(rel);
            const p = players[seat] || {};
            const el = byId(cid);
            const img = el.querySelector('img');
            const av = safeAvatar(p.avatar);
            if (img && img.dataset.src !== av) { img.dataset.src = av; img.src = av; }
            const nm = el.querySelector('.nm');
            if (nm) nm.textContent = rel === 0 ? (p.name || 'تۆ') : (p.name || '...');
            const sc = el.querySelector('.sc');
            if (sc) sc.textContent = kuNum(G ? G.scores[seat] : 0);
            const st = el.querySelector('.st');
            const myTurnHere = !!G && phase === 'play' && !G.result && G.turn === seat;
            let status = '';
            if (seat === mySeat && seatIsBotNow()) status = 'بۆت لە جێگات یاری دەکات';
            else if (myTurnHere) {
                if (seat === mySeat) status = G.phase === 'draw' ? 'پوولێک ڕابکێشە' : 'پوولێک فڕێ بدە';
                else status = 'بیر دەکاتەوە...';
            } else if (isBotSeat(seat) && mode === 'online') status = 'بۆت';
            else if (mode === 'bot' && seat !== mySeat) status = 'کۆمپیوتەر';
            else if (onl && onl.gone && onl.gone[seat]) status = 'دەرچووە';
            if (st) st.textContent = status;
            el.classList.toggle('turn', myTurnHere);
            el.classList.toggle('bot', isBotSeat(seat));
            el.classList.toggle('away', !!(onl && onl.gone && onl.gone[seat]));
            el.style.display = mode === 'idle' ? 'none' : '';
        });
        byId('okRound').textContent = G ? `دەست ${kuNum(G.round)}/${kuNum(G.maxRounds)}` : '';
        byId('okOkeyNum').textContent = G ? kuNum(ok.n) : '-';
        byId('okOkeyDot').style.background = G && ok.c >= 0 ? COLOR_HEX[ok.c] : '#94a3b8';
        evalRack();
        updateVoiceUI();
    }
    function hudTimer(seat, left) {
        CARD_IDS.forEach((cid, rel) => {
            const el = byId(cid);
            const on = seat >= 0 && seatOfRel(rel) === seat;
            el.classList.toggle('timer-on', on);
            if (on) {
                el.style.setProperty('--turn', clamp(left / (TURN_MS * SPEED()), 0, 1).toFixed(3));
                el.classList.toggle('urgent', left < 6000);
            } else el.classList.remove('urgent');
        });
    }

    let toastTimer = 0;
    function toast(msg, ms = 1900) {
        const el = byId('okToast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), ms);
    }
    let splashTimer = 0;
    function showSplash(title, sub, ms) {
        const el = byId('okSplash');
        el.querySelector('.t').textContent = title;
        el.querySelector('.s').textContent = sub || '';
        el.classList.add('show');
        clearTimeout(splashTimer);
        splashTimer = setTimeout(() => el.classList.remove('show'), ms);
    }
    const isEmojiOnly = (t) => CHAT_EMOJIS.includes(t) || (t.length <= 2 && !/[\u0600-\u06FFA-Za-z0-9]/.test(t));
    // پەیامی چات یان ئیمۆجی لە تەنیشت کارتی یاریزان
    function bubble(seat, text, big) {
        if (!L) return;
        const rel = relOf(seat);
        const c = L.cards[rel];
        const b = document.createElement('div');
        b.className = 'ok-bubble r' + rel + (L.portrait && rel === 0 ? 'c' : '') + (big ? ' big' : '');
        b.textContent = text;
        b.style.left = Math.round(c.x) + 'px';
        b.style.top = Math.round(c.y) + 'px';
        byId('okGame').appendChild(b);
        requestAnimationFrame(() => b.classList.add('show'));
        setTimeout(() => { b.classList.remove('show'); setTimeout(() => b.remove(), 300); }, big ? 2600 : 3600);
    }

    // =========================================================================
    // ١٣. ئەنجامی دەست و کۆتایی یاری
    // =========================================================================
    const WHY_TEXT = {
        normal: 'تەواوکردنی ئاسایی',
        okey: 'تەواوکردن بە فڕێدانی ئۆکەی ×2',
        pairs: 'تەواوکردن بە جووتەکان ×2',
        pairsokey: 'جووتەکان و ئۆکەی ×4',
        deck: 'پوولەکانی ناوەڕاست تەواو بوون'
    };
    function hideResult() { byId('okResult').classList.remove('open'); }
    function drawHandCanvas(cv, groups) {
        if (!cv.getContext) return;
        const box = cv.parentElement ? cv.parentElement.getBoundingClientRect() : { width: 320 };
        const maxW = Math.max(220, Math.min(600, (box.width || 320) - 8));
        const count = groups.reduce((n, g) => n + g.length, 0) + Math.max(0, groups.length - 1) * 0.45;
        const tw = Math.min(40, maxW / count);
        const th = tw * 1.42;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const W = Math.ceil(count * tw) + 4, H = Math.ceil(th + 4);
        cv.width = W * dpr; cv.height = H * dpr;
        cv.style.width = W + 'px'; cv.style.height = H + 'px';
        const c = cv.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        let x = 2;
        groups.forEach((g) => {
            g.forEach((id) => { c.drawImage(faceTex(id), x, 2, tw - 1, th); x += tw; });
            x += tw * 0.45;
        });
    }
    function showResult() {
        const r = G.result;
        const title = byId('okResTitle'), sub = byId('okResSub');
        const handLine = r.w === mySeat ? 'تۆ ئەم دەستەت برد' : r.w >= 0 ? `${nameOf(r.w)} ئەم دەستەی برد` : 'کەس ئەم دەستەی نەبرد';
        if (G.over) {
            const ws = G.over.ws;
            if (ws.includes(mySeat)) title.textContent = ws.length > 1 ? 'یەکسان لە پلەی یەکەم 🤝🏆' : 'تۆ یارییەکەت بردەوە! 🏆';
            else title.textContent = `${ws.map(nameOf).join(' و ')} یارییەکەی بردەوە`;
            sub.textContent = `کۆتا دەست: ${handLine} • ${WHY_TEXT[r.why] || ''}`;
        } else {
            if (r.w === mySeat) title.textContent = 'ئافەرین! دەستەکەت بردەوە 🎉';
            else if (r.w >= 0) title.textContent = `${nameOf(r.w)} دەستەکەی بردەوە`;
            else title.textContent = 'یەکسان 🤝';
            sub.textContent = (WHY_TEXT[r.why] || '') + (r.pts ? ` • +${kuNum(r.pts)} خاڵ` : '');
        }
        const cv = byId('okResHand');
        if (r.w >= 0) {
            cv.style.display = '';
            const ok = okeyNow();
            drawHandCanvas(cv, Rules.winGroups(G.hands[r.w], ok).concat([[r.k]]));
        } else cv.style.display = 'none';
        // خشتەی خاڵەکان
        const tb = byId('okResTable');
        tb.textContent = '';
        const order = [0, 1, 2, 3].sort((a, b) => G.scores[b] - G.scores[a]);
        order.forEach((s) => {
            const row = document.createElement('div');
            row.className = 'res-row' + (s === mySeat ? ' me' : '') + (G.over && G.over.ws.includes(s) ? ' champ' : '');
            const nm = document.createElement('span');
            nm.className = 'n';
            nm.textContent = nameOf(s) + (s === mySeat ? ' (تۆ)' : '');
            const gain = document.createElement('span');
            gain.className = 'g';
            let g = 0;
            if (r.w === s) g += r.pts;
            if (G.shown.includes(s)) g += 1;
            gain.textContent = g ? '+' + kuNum(g) : '';
            const tot = document.createElement('span');
            tot.className = 't';
            tot.textContent = kuNum(G.scores[s]);
            row.append(nm, gain, tot);
            tb.appendChild(row);
        });
        const btns = byId('okResBtns');
        btns.textContent = '';
        const cd = byId('okResCount');
        if (G.over) {
            const champs = G.over.ws.map(nameOf).join(' و ');
            const won = G.over.ws.includes(mySeat);
            cd.textContent = `🏆 براوەی یاری: ${champs} • \u2066+${won ? 50 : 12} XP\u2069`;
            btns.append(mkBtn('یاری نوێ', 'gold', () => rematch()), mkBtn('لۆبی', '', () => toLobby()));
        } else {
            cd.textContent = '';
            if (mode === 'bot') btns.append(mkBtn('دەستی داهاتوو', 'gold', () => dealNext()));
        }
        byId('okResult').classList.add('open');
    }
    function mkBtn(label, cls, fn) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ok-btn ' + cls;
        b.textContent = label;
        b.onclick = fn;
        return b;
    }

    function recordStats(won) {
        try {
            if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.database) return;
            const uid = getMe().uid;
            const ref = firebase.database().ref(`players/${uid}`);
            ref.child('gamesPlayed').transaction((c) => (c || 0) + 1);
            if (won) ref.child('gamesWon').transaction((c) => (c || 0) + 1);
            ref.child('xp').transaction((c) => (c || 0) + (won ? 50 : 12));
            ref.child('stats/okey').transaction((c) => {
                const o = c || {};
                return { played: (o.played || 0) + 1, won: (o.won || 0) + (won ? 1 : 0) };
            });
        } catch (e) {}
    }

    // =========================================================================
    // ١٤. مایک (WebRTC) — هەمان مەکینەی ژووری دەنگی، بە کورسی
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
            if (!onl || !G) return out;
            for (let s = 0; s < 4; s++) if (s !== mySeat && G.bots.charAt(s) === '0' && !(onl.gone && onl.gone[s])) out.push(String(s));
            return out;
        },

        async ensureMic() {
            if (this.hasMic()) return true;
            if (isInAppBrowser() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { openSheet('okMicHelp'); byId('okMicHelpText').textContent = 'ئەم براوزەرە ڕێگە بە مایک نادات. لە سەرەوە دوگمەی ••• دابگرە و «Open in browser» هەڵبژێرە (Chrome یان Safari).'; return false; }
            let st = null;
            try {
                try {
                    st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: { ideal: true }, noiseSuppression: { ideal: true }, autoGainControl: { ideal: true }, channelCount: { ideal: 1 } } });
                } catch (e) {
                    if (e && (e.name === 'OverconstrainedError' || e.name === 'TypeError')) st = await navigator.mediaDevices.getUserMedia({ audio: true });
                    else throw e;
                }
            } catch (e) {
                openSheet('okMicHelp');
                byId('okMicHelpText').textContent = 'ڕێگە بە مایکرۆفۆن بدە: لە تەنیشت ناونیشانی ماڵپەڕ دەست لە 🔒 بدە، Microphone بکە بە Allow، پاشان پەڕەکە نوێ بکەرەوە.';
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
            document.querySelectorAll('audio[id^="ok-audio-"]').forEach((a) => { a.srcObject = null; a.remove(); });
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
                let el = document.getElementById('ok-audio-' + from);
                if (!el) {
                    el = document.createElement('audio');
                    el.id = 'ok-audio-' + from;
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
                const el = document.getElementById('ok-audio-' + from);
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
            CARD_IDS.forEach((cid, rel) => {
                const s = String(seatOfRel(rel));
                const on = now - (this.loud[s] || 0) < 450 && !(s !== this.me() && (this.muteAll || this.muted.has(Number(s))));
                const el = byId(cid);
                if (el.classList.contains('speaking') !== on) el.classList.toggle('speaking', on);
            });
        }
    };
    setInterval(() => VX.watchdog(), 4000);
    setInterval(() => VX.levelsTick(), 150);

    function unlockAudio() {
        if (VX.ctx && VX.ctx.state === 'suspended') VX.ctx.resume().catch(() => {});
        document.querySelectorAll('audio[id^="ok-audio-"]').forEach((a) => { if (a.paused) a.play().catch(() => {}); });
    }
    document.addEventListener('touchstart', unlockAudio, { passive: true });
    document.addEventListener('click', unlockAudio);

    function setMicFlag(on) {
        if (!onl || !VX.base) return;
        VX.base.child('mic/' + mySeat).set(!!on).catch(() => {});
    }
    async function toggleMic() {
        if (mode !== 'online' || !onl) { toast('🎤 مایک تەنها لە یاری ئۆنڵایندا کار دەکات'); return; }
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
        document.querySelectorAll('audio[id^="ok-audio-"]').forEach((a) => {
            const s = Number(a.id.replace('ok-audio-', ''));
            a.muted = VX.muteAll || VX.muted.has(s);
            if (!a.muted) a.play().catch(() => {});
        });
        toast(VX.muteAll ? '🔇 دەنگی یاریزانەکان کپ کرا' : '🔊 دەنگی یاریزانەکان کرایەوە');
        updateVoiceUI();
    }
    function toggleMutePlayer(seat) {
        if (VX.muted.has(seat)) VX.muted.delete(seat); else VX.muted.add(seat);
        const a = document.getElementById('ok-audio-' + seat);
        if (a) a.muted = VX.muteAll || VX.muted.has(seat);
        toast(VX.muted.has(seat) ? `🔇 دەنگی ${nameOf(seat)} کپ کرا` : `🔊 دەنگی ${nameOf(seat)} کرایەوە`);
        updateVoiceUI();
    }
    function updateVoiceUI() {
        const online = mode === 'online' && !!onl;
        const mb = byId('okMicBtn');
        mb.classList.toggle('on', VX.micOn);
        mb.classList.toggle('na', !online);
        mb.innerHTML = `<svg><use href="#i-${VX.micOn ? 'mic' : 'mic-off'}"/></svg>`;
        const sb = byId('okSpkBtn');
        sb.classList.toggle('off', VX.muteAll);
        sb.classList.toggle('na', !online);
        sb.innerHTML = `<svg><use href="#i-${VX.muteAll ? 'vol-x' : 'vol'}"/></svg>`;
        const flags = (onl && onl.mic) || {};
        CARD_IDS.forEach((cid, rel) => {
            const s = seatOfRel(rel);
            const el = byId(cid);
            const on = online && (s === mySeat ? VX.micOn : flags[s] === true);
            el.classList.toggle('mic-on', on);
            el.classList.toggle('muted', online && s !== mySeat && VX.muted.has(s));
        });
    }

    // =========================================================================
    // ١٥. ئۆنڵاین — یەک دۆخی بچووک (~٦٠٠ بایت) لە Firebase ، هەر نووسینێک بە transaction
    // rooms/<okey_5r|okey_private>/<code>/state | chat | players | mic | rtc...
    // =========================================================================
    let onl = null;
    let priv = null;

    const encL = (arr) => (arr && arr.length ? arr.map((id) => id.toString(36).padStart(2, '0')).join('') : '-');
    function decL(s) {
        if (!s || s === '-') return [];
        const out = [];
        for (let i = 0; i + 1 < s.length; i += 2) out.push(parseInt(s.substr(i, 2), 36));
        return out;
    }
    function encodeState(g) {
        const d = {
            v: g.v, id: g.id || '', mid: g.mid || '', r: g.round, mr: g.maxRounds, sc: g.scores.join(','),
            st: g.starter, t: g.turn, ph: g.phase === 'draw' ? 'd' : 'p', tn: g.tn,
            dk: encL(g.deck), ind: g.ind, sh: g.shown.length ? g.shown.join('') : '-', bots: g.bots,
            last: g.last ? { t: g.last.t, by: g.last.by, k: g.last.k === undefined ? -1 : g.last.k, src: g.last.src || '-', s: g.last.s === undefined ? -1 : g.last.s } : { t: '-', by: -1 },
            res: g.result ? { w: g.result.w, pts: g.result.pts, why: g.result.why, k: g.result.k } : 0,
            over: g.over ? g.over.ws.join('') : '-'
        };
        for (let i = 0; i < 4; i++) { d['h' + i] = encL(g.hands[i]); d['d' + i] = encL(g.disc[i]); }
        return d;
    }
    function decodeState(d) {
        const lt = d.last || {};
        const last = lt.t && lt.t !== '-' ? { t: lt.t, by: lt.by } : null;
        if (last && lt.k !== undefined && lt.k !== -1) last.k = lt.k;
        if (last && lt.src && lt.src !== '-') last.src = lt.src;
        if (last && lt.s !== undefined && lt.s !== -1) last.s = lt.s;
        const sc = String(d.sc || '0,0,0,0').split(',').map(Number);
        return {
            v: d.v, id: d.id || '', mid: d.mid || '', round: d.r || 1, maxRounds: d.mr || 5,
            scores: [0, 1, 2, 3].map((i) => sc[i] || 0), starter: d.st || 0, turn: d.t || 0,
            phase: d.ph === 'd' ? 'draw' : 'play', tn: d.tn || 1,
            deck: decL(d.dk), ind: d.ind || 0, shown: d.sh && d.sh !== '-' ? String(d.sh).split('').map(Number) : [],
            bots: String(d.bots || '0000').padEnd(4, '0').slice(0, 4),
            hands: [0, 1, 2, 3].map((i) => decL(d['h' + i])),
            disc: [0, 1, 2, 3].map((i) => decL(d['d' + i])),
            last,
            result: d.res ? { w: d.res.w, pts: d.res.pts || 0, why: d.res.why || 'normal', k: d.res.k } : null,
            over: d.over && d.over !== '-' ? { ws: String(d.over).split('').map(Number) } : null
        };
    }

    function pushState(ng, expectV, onDone) {
        if (!onl) return;
        const data = encodeState(ng);
        const ses = session;
        onl.stateRef.transaction((cur) => {
            if (cur === null || cur === undefined) return expectV === null ? data : undefined;
            const cv = cur.v || 0;
            if (expectV === null) return cv ? undefined : data;
            if (cv !== expectV) return undefined;
            return data;
        }).then((res) => {
            if (onDone) onDone(!res || res.committed !== false);
            if (ses === session && res && res.committed === false) resyncOnline();
        }).catch(() => {
            if (onDone) onDone(false);
            if (ses === session) resyncOnline();
        });
    }
    function resyncOnline() {
        if (!onl) return;
        const ses = session;
        onl.stateRef.once('value').then((snap) => {
            if (ses !== session || !onl) return;
            const d = snap.val();
            if (!d || !d.v) return;
            if (G && (d.v < G.v || (d.v === G.v && d.id === G.id))) return;
            const ng = decodeState(d);
            if (G && ng.mid !== G.mid) G = null;
            commitState(ng);
        }).catch(() => {});
    }
    // گۆڕینی نیشانەی بۆت بۆ کورسییەک (دەرچوون، گەڕانەوە، یان وەستان)
    function setSeatBot(seat, flag, onDone) {
        if (!onl || !G || G.bots.charAt(seat) === flag) { if (onDone) onDone(true); return; }
        const ng = Rules.clone(G);
        ng.bots = setFlag(ng.bots, seat, flag);
        ng.v += 1;
        ng.id = rid();
        ng.last = { t: 'seat', by: mySeat, s: seat };
        pushState(ng, G.v, onDone);
    }

    function onRemoteState(snap) {
        if (!onl) return;
        const d = snap.val();
        if (!d) {
            if (G && phase !== 'over') { toast('ژوورەکە داخرا', 2600); later(toLobby, 1800); }
            return;
        }
        if (!d.v) return;
        if (G && (d.v < G.v || (d.v === G.v && d.id === G.id))) return;
        const ng = decodeState(d);
        if (G && ng.mid !== G.mid) G = null;
        commitState(ng);
        // ئەگەر لە کاتی نەبوونمدا کورسییەکەم کرابووە بۆت: دوای گەڕانەوە یان دەستلێدان وەریدەگرمەوە
        if (ng.bots.charAt(mySeat) === '1' && !onl.left && !ng.over) {
            if (onl.reclaim) { onl.reclaim = false; reclaimSeat(); }
            else if (!onl.awayNote) { onl.awayNote = true; toast('بۆت لە جێگات یاری دەکات — دەست لە شاشە بدە بۆ گەڕانەوە', 3600); }
        } else onl.awayNote = false;
    }
    function reclaimSeat() {
        if (!onl || !G || G.over || onl.left || G.bots.charAt(mySeat) !== '1') return false;
        setSeatBot(mySeat, '0');
        toast('گەڕایتەوە — یارییەکە دەستی خۆتە');
        return true;
    }

    // ---------- ئامادەبوون (بێ پشتبەستن بە کاتژمێری ئامێرەکانی تر) ----------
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
        saveLive();
        ykDB.ref(o.base + '/players').once('value').then((snap) => {
            if (onl !== o) return;
            const ps = snap.val() || {};
            const now = Date.now();
            const gone = {};
            let othersLive = 0, othersRecent = 0;
            Object.values(ps).forEach((p) => {
                if (!p || p.uid === me.uid || typeof p.seat !== 'number') return;
                const rec = o.seen[p.uid] || { v: undefined, at: now };
                if (rec.v !== p.lastSeen) { rec.v = p.lastSeen; rec.at = now; }
                o.seen[p.uid] = rec;
                const isGone = p.online === false || now - rec.at > OFFLINE_MS * SPEED();
                if (isGone) gone[p.seat] = true; else othersLive++;
                if (p.online !== false && now - rec.at < 60000) othersRecent++;
                if (players[p.seat] && !players[p.seat].uid) players[p.seat] = { name: p.name || 'یاریزان', avatar: p.avatar, uid: p.uid };
            });
            o.gone = gone;
            // ئەگەر تەنها من ماوم: دوای داخستنم ژوورەکە دەسڕێتەوە (ژووری مردوو نامێنێت)
            const alone = othersRecent === 0;
            if (alone !== o.alone) {
                o.alone = alone;
                const root = ykDB.ref(o.base);
                if (alone) root.onDisconnect().remove();
                else { root.onDisconnect().cancel(); ykDB.ref(o.base + '/players/' + me.uid + '/online').onDisconnect().set(false); }
            }
            // ئەو کەسەی بۆتەکان دەجووڵێنێت، کورسیی یاریزانی دەرچوو دەداتە بۆت
            if (G && !G.over && iControlBots()) {
                for (let s = 0; s < 4; s++) if (s !== mySeat && G.bots.charAt(s) === '0' && gone[s]) { setSeatBot(s, '1'); break; }
            }
            VX.sync();
            updateHud();
            if (othersLive === 0 && G && !G.over && mode === 'online' && !o.soloNote) { o.soloNote = true; toast('یاریزانەکانی تر ڕۆیشتن — بۆت جێگایان دەگرێتەوە', 2600); }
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
        const mine = onl.sent && onl.sent.has(key);
        addChatLog(s, txt, key, m.n);
        if (!mine && s !== mySeat && (m.ts || 0) >= onl.joinedAt - 4000) {
            bubble(s, txt, isEmojiOnly(txt));
            sfx('msg', 0.6);
            if (!byId('okChat').classList.contains('open')) { unread++; updateChatBadge(); }
        }
    }
    function addChatLog(seat, text, key, nm) {
        chatLog.push({ seat, text, key: key || rid(), name: nm || nameOf(seat) });
        while (chatLog.length > 40) chatLog.shift();
        if (byId('okChat').classList.contains('open')) renderChatLog();
    }
    function updateChatBadge() {
        const b = byId('okChatBadge');
        b.textContent = unread > 9 ? '9+' : String(unread);
        b.style.display = unread ? '' : 'none';
    }
    function renderChatLog() {
        const box = byId('okChatLog');
        box.textContent = '';
        if (!chatLog.length) {
            const e = document.createElement('div');
            e.className = 'cl-empty';
            e.textContent = mode === 'online' ? 'هێشتا هیچ پەیامێک نییە — یەکەم کەس بە سڵاوێک بکە 👋' : 'پەیامەکانت لێرە دەردەکەون';
            box.appendChild(e);
            return;
        }
        chatLog.forEach((c) => {
            const row = document.createElement('div');
            row.className = 'cl-row' + (c.seat === mySeat ? ' me' : '');
            const n = document.createElement('b');
            n.textContent = c.seat === mySeat ? 'تۆ' : c.name;
            const t = document.createElement('span');
            t.textContent = c.text;
            row.append(n, t);
            box.appendChild(row);
        });
        box.scrollTop = box.scrollHeight;
    }
    let lastChatAt = 0;
    function sendChat(text) {
        text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        if (!text || mode === 'idle') return;
        const now = Date.now();
        if (now - lastChatAt < 900) { toast('کەمێک هێواش 🙂'); return; }
        lastChatAt = now;
        bubble(mySeat, text, isEmojiOnly(text));
        if (mode === 'online' && onl) {
            try {
                const ref = onl.chatRef.push();
                onl.sent = onl.sent || new Set();
                onl.sent.add(ref.key);
                ref.set({ s: mySeat, m: text, ts: now, n: getMe().name.slice(0, 24) });
            } catch (e) {}
        } else {
            addChatLog(mySeat, text);
            if (mode === 'bot' && Math.random() < 0.5) {
                const seat = 1 + Math.floor(Math.random() * 3);
                later(() => { const r = BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)]; bubble(seat, r, isEmojiOnly(r)); addChatLog(seat, r); }, 1000 + Math.random() * 900);
            }
        }
        if (byId('okChat').classList.contains('open')) renderChatLog();
    }

    // ---------- دەستپێکردنی یاری ئۆنڵاین ----------
    function botNameFor(seat, code) {
        let h = 0;
        String(code || '').split('').forEach((ch) => { h = (h * 31 + ch.charCodeAt(0)) % 997; });
        return BOT_NAMES[(h + seat * 3) % BOT_NAMES.length];
    }
    function beginOnline(info, key, opts = {}) {
        cleanupOnline(false);
        session++;
        resetBoard();
        mode = 'online';
        mySeat = info.mySeat || 0;
        const me = getMe();
        players = [];
        let bots = '';
        const list = info.players || [];
        for (let s = 0; s < 4; s++) {
            const p = list.find((q) => q && q.seat === s);
            if (s === mySeat) { players[s] = { name: me.name, avatar: me.avatar, uid: me.uid }; bots += '0'; }
            else if (p) { players[s] = { name: p.name || 'یاریزان', avatar: p.avatar, uid: p.uid }; bots += '0'; }
            else { players[s] = { name: botNameFor(s, info.roomCode), avatar: DEFAULT_AVATAR }; bots += '1'; }
        }
        const base = `rooms/${key}/${info.roomCode}`;
        onl = {
            key, code: info.roomCode, base, isHost: !!info.isHost, priv: key === 'okey_private',
            stateRef: ykDB.ref(base + '/state'), joinedAt: Date.now(), gone: {}, seen: {}, left: false, mic: {}, sent: new Set()
        };
        showGame();
        if (window.YariOnline && YariOnline.stopHeartbeatLoops) YariOnline.stopHeartbeatLoops();
        presenceStart();
        chatStart();
        VX.start();
        onl.reclaim = !!opts.rejoin;
        onl.stateCb = onl.stateRef.on('value', onRemoteState);
        saveLive();
        const dealFirst = () => {
            const g0 = Rules.deal(Rules.newMatch({ rounds: opts.rounds || cfg.rounds, bots }));
            g0.id = rid();
            pushState(g0, null);
        };
        if (onl.isHost && !opts.rejoin) dealFirst();
        // ئەگەر دروستکەری ژوور پەیوەندیی پچڕا پێش دابەشکردن، یاریزانێکی تر دابەشی دەکات (transaction تەنها یەکێک قبووڵ دەکات)
        if (!opts.rejoin) later(() => { if (onl && !G) dealFirst(); }, 6000 + mySeat * 900);
        updateHud();
        if (!opts.rejoin) later(() => { if (mode === 'online' && !VX.micOn) toast('🎤 بۆ قسەکردن دوگمەی مایک لە سەرەوە دابگرە', 2600); }, 2600);
    }

    function cleanupOnline(leaveRoom) {
        if (!onl) return;
        const o = onl;
        VX.stop();
        try { o.stateRef.off('value', o.stateCb); } catch (e) {}
        try { if (o.chatQ) o.chatQ.off('child_added', o.chatCb); } catch (e) {}
        clearInterval(o.pres);
        onl = null;
        updateVoiceUI();
        if (leaveRoom) leaveRoomDb(o);
    }
    async function leaveRoomDb(o) {
        const me = getMe();
        try {
            const pref = ykDB.ref(o.base + '/players/' + me.uid);
            pref.child('online').onDisconnect().cancel();
            ykDB.ref(o.base).onDisconnect().cancel();
            await pref.update({ online: false, lastSeen: Date.now() });
            const snap = await ykDB.ref(o.base + '/players').once('value');
            const ps = snap.val() || {};
            const others = Object.values(ps).filter((p) => p && p.uid !== me.uid && p.online !== false);
            if (!others.length) await ykDB.ref(o.base).remove();
        } catch (e) {}
        if (window.YariOnline) { try { YariOnline.leaveRoom(); } catch (e) {} }
    }
    function markRoomDone() {
        if (!onl) return;
        try { ykDB.ref(onl.base).update({ status: 'over', endedAt: Date.now() }); } catch (e) {}
    }

    // ---------- گەڕانەوە بۆ یاری دوای نوێکردنەوەی لاپەڕە ----------
    function saveLive() {
        if (!onl) return;
        try { localStorage.setItem('yk_okey_live', JSON.stringify({ key: onl.key, code: onl.code, seat: mySeat, at: Date.now() })); } catch (e) {}
    }
    function clearLive() { try { localStorage.removeItem('yk_okey_live'); } catch (e) {} }
    let rejoinInfo = null;
    function checkRejoin() {
        byId('olRejoin').style.display = 'none';
        let d = null;
        try { d = JSON.parse(localStorage.getItem('yk_okey_live') || 'null'); } catch (e) {}
        if (!d || !d.key || !d.code || Date.now() - (d.at || 0) > 3 * 3600 * 1000 || !window.ykDB) return;
        ykDB.ref(`rooms/${d.key}/${d.code}`).once('value').then((snap) => {
            const room = snap.val();
            const me = getMe();
            const st = room && room.state;
            if (!room || room.status !== 'playing' || !st || !st.v || (st.over && st.over !== '-') || !room.players || !room.players[me.uid]) { clearLive(); return; }
            rejoinInfo = { key: d.key, code: d.code, seat: room.players[me.uid].seat, players: Object.values(room.players) };
            byId('olRejoinText').textContent = `دەستی ${kuNum(st.r || 1)} لە ${kuNum(st.mr || 5)} — بۆت لە جێگات یاری دەکات`;
            byId('olRejoin').style.display = '';
        }).catch(() => {});
    }
    function rejoin() {
        if (!rejoinInfo) return;
        const r = rejoinInfo;
        rejoinInfo = null;
        byId('olRejoin').style.display = 'none';
        beginOnline({ roomCode: r.code, isHost: false, mySeat: r.seat, players: r.players }, r.key, { rejoin: true });
    }
    function dropRejoin() {
        const r = rejoinInfo;
        rejoinInfo = null;
        byId('olRejoin').style.display = 'none';
        clearLive();
        if (r && window.ykDB) {
            const me = getMe();
            ykDB.ref(`rooms/${r.key}/${r.code}/players/${me.uid}`).update({ online: false }).catch(() => {});
        }
    }

    // ---------- گەڕانی خێرا ----------
    const onlineKey = () => `okey_${cfg.rounds}r`;
    function startOnline() {
        if (!window.YariOnline || !window.ykDB) { alert('پەیوەندی ئۆنڵاین بەردەست نییە، دواتر هەوڵبدەرەوە.'); return; }
        const key = onlineKey();
        let started = false;
        YariOnline.openLobby({
            gameType: key,
            gameTitle: 'ئۆکەی',
            maxPlayers: 4,
            initialState: { started: false },
            botAfter: 25,
            botLabel: 'یاری لەگەڵ بۆت',
            onBot: () => { if (!started) startBot(); },
            onGameStart: (info) => { started = true; beginOnline(info, key, { rounds: cfg.rounds }); },
            onCancel: () => { if (!started) showLobby(); },
            onOpponentLeft: () => {}
        });
    }

    // ---------- ژووری تایبەت (یاری لەگەڵ هاوڕێکان بە کۆد) ----------
    function privUI(waiting, code, status) {
        byId('okPrivMain').style.display = waiting ? 'none' : '';
        byId('okPrivWait').style.display = waiting ? '' : 'none';
        if (code) byId('okPrivCode').textContent = code;
        if (status) byId('okPrivStatus').textContent = status;
    }
    function openPrivate() {
        priv = null;
        privUI(false);
        byId('okPrivStart').style.display = 'none';
        byId('okPrivInput').value = '';
        openSheet('okPrivate');
    }
    function watchPrivate(code, isHost) {
        const ref = ykDB.ref(`rooms/okey_private/${code}`);
        priv.ref = ref;
        priv.cb = ref.on('value', (snap) => {
            if (!priv || priv.started) return;
            const room = snap.val();
            if (!room) { privUI(true, code, 'ژوورەکە داخرا'); return; }
            const list = Object.values(room.players || {}).sort((a, b) => a.seat - b.seat);
            if (isHost && room.status === 'waiting' && list.length >= 4) YariOnline.startMatch();
            byId('okPrivStart').style.display = (isHost && room.status === 'waiting' && list.length >= 2 && list.length < 4) ? '' : 'none';
            const names = byId('okPrivNames');
            names.textContent = '';
            list.forEach((p) => { const s = document.createElement('span'); s.textContent = p.name || 'یاریزان'; names.appendChild(s); });
            if (room.status === 'playing') {
                priv.started = true;
                ref.off('value', priv.cb);
                closeSheet('okPrivate');
                const me = getMe();
                const mine = list.find((p) => p.uid === me.uid) || { seat: isHost ? 0 : 1 };
                const rounds = room.state && room.state.cfg && ROUND_OPTIONS.includes(room.state.cfg.rounds) ? room.state.cfg.rounds : cfg.rounds;
                beginOnline({ roomCode: code, isHost, mySeat: mine.seat, players: list }, 'okey_private', { rounds });
                priv = null;
            } else {
                privUI(true, code, list.length >= 4 ? 'هەمووان هاتن! دەست پێدەکات...' : `چاوەڕێی هاوڕێکانت... (${kuNum(list.length)} / ${kuNum(4)})`);
            }
        });
    }
    async function createPrivate() {
        if (!window.YariOnline || !window.ykDB) return;
        priv = {};
        privUI(true, '······', 'دروستکردنی ژوور...');
        try {
            const res = await YariOnline.createRoom('okey_private', 4, { cfg: { rounds: cfg.rounds } });
            if (!priv) return;
            priv.code = res.code;
            privUI(true, res.code, 'کۆدەکە بنێرە بۆ هاوڕێکانت');
            watchPrivate(res.code, true);
        } catch (e) {
            priv = null;
            privUI(false);
            alert('دروستکردنی ژوور سەرکەوتوو نەبوو.');
        }
    }
    async function joinPrivate() {
        if (!window.YariOnline || !window.ykDB) return;
        const code = String(byId('okPrivInput').value || '').replace(/\D/g, '');
        if (code.length !== 6) { alert('کۆدەکە ٦ ژمارەیە.'); return; }
        try {
            priv = { code };
            await YariOnline.joinRoom('okey_private', code);
            privUI(true, code, 'چاوەڕێی دەستپێکردن...');
            watchPrivate(code, false);
        } catch (e) {
            priv = null;
            alert((e && e.message) || 'چوونە ژوورەوە سەرکەوتوو نەبوو.');
        }
    }
    function startPrivateNow() { if (priv && !priv.started && window.YariOnline) YariOnline.startMatch(); }
    function cancelPrivate() {
        if (priv && !priv.started) {
            if (priv.ref && priv.cb) priv.ref.off('value', priv.cb);
            if (window.YariOnline) YariOnline.leaveRoom();
        }
        priv = null;
        closeSheet('okPrivate');
    }
    function copyCode() {
        const code = byId('okPrivCode').textContent;
        if (navigator.clipboard && code && /^\d{6}$/.test(code)) navigator.clipboard.writeText(code).then(() => toast('کۆدەکە کۆپی کرا')).catch(() => {});
    }

    // =========================================================================
    // ١٦. لۆبی، پەنجەرەکان و دەرچوون
    // =========================================================================
    function openSheet(id) { byId(id).classList.add('open'); }
    function closeSheet(id) { byId(id).classList.remove('open'); }

    function renderLobby() {
        byId('olTabOnline').classList.toggle('active', cfg.opponent === 'online');
        byId('olTabBot').classList.toggle('active', cfg.opponent === 'bot');
        document.querySelectorAll('[data-rounds]').forEach((b) => b.classList.toggle('active', Number(b.dataset.rounds) === cfg.rounds));
        byId('olStartLbl').textContent = cfg.opponent === 'online' ? 'گەڕان بۆ یاریزان' : 'دەستپێکردن دژی کۆمپیوتەر';
        byId('olPrivateBtn').style.display = cfg.opponent === 'online' ? '' : 'none';
        byId('olOnlineNote').style.display = cfg.opponent === 'online' ? '' : 'none';
        const me = getMe();
        byId('olMeName').textContent = me.name;
        const img = byId('olMeAv');
        if (img.dataset.src !== safeAvatar(me.avatar)) { img.dataset.src = safeAvatar(me.avatar); img.src = safeAvatar(me.avatar); }
    }

    function resetBoard() {
        clearTimeout(flowTimer);
        clearTimeout(nextDealTimer);
        sprites.clear();
        deal.stagger.clear();
        rack = new Array(RACK_SLOTS).fill(-1);
        rackRound = '';
        selected = -1;
        drag = null;
        pendingSlot = -1;
        turnKey = ''; timeoutKey = ''; proxyKey = '';
        inputLockUntil = 0;
        resultShown = false;
        idleTurns = 0;
        G = null;
        phase = 'idle';
        hideResult();
        document.querySelectorAll('.ok-bubble').forEach((b) => b.remove());
        chatLog.length = 0;
        unread = 0;
        updateChatBadge();
        ['okLeave', 'okChat', 'okPlayer'].forEach(closeSheet);
    }
    function showGame() {
        byId('okLobby').classList.add('hidden');
        byId('okGame').classList.add('open');
        layoutKey = '';
        L = null;
        computeLayout();
        updateHud();
        dirty = true;
        if (L && L.portrait) {
            const h = byId('okRotate');
            h.classList.add('show');
            setTimeout(() => h.classList.remove('show'), 4200);
        }
    }
    function showLobby() {
        session++;
        clearTimeout(flowTimer);
        clearTimeout(nextDealTimer);
        phase = 'idle';
        G = null;
        mode = 'idle';
        byId('okGame').classList.remove('open');
        byId('okLobby').classList.remove('hidden');
        ['okResult', 'okLeave', 'okChat', 'okPlayer'].forEach(closeSheet);
        updateHud();
        renderLobby();
        checkRejoin();
    }

    function startBot() {
        cleanupOnline(true);
        clearLive();
        session++;
        resetBoard();
        mode = 'bot';
        mySeat = 0;
        const me = getMe();
        const pool = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
        players = [{ name: me.name, avatar: me.avatar, uid: me.uid }];
        for (let s = 1; s < 4; s++) players[s] = { name: pool[s - 1], avatar: DEFAULT_AVATAR };
        showGame();
        const g0 = Rules.deal(Rules.newMatch({ rounds: cfg.rounds, bots: '0111' }));
        g0.id = rid();
        commitState(g0);
    }

    function goLandscape() {
        const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (!touch || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
        document.documentElement.requestFullscreen().then(() => {
            if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        }).catch(() => {});
    }
    function start() {
        if (cfg.opponent === 'bot') { goLandscape(); startBot(); }
        else startOnline();
    }

    function askLeave() {
        if (!G || phase === 'over' || mode === 'idle') { toLobby(); return; }
        byId('okLeaveText').textContent = mode === 'online'
            ? 'ئەگەر دەربچیت، بۆت لە جێگات یاری دەکات و یارییەکە بۆ تۆ دۆڕاو دەژمێردرێت. دەتوانیت دواتر بگەڕێیتەوە.'
            : 'ئەگەر ئێستا دەربچیت، یارییەکە بۆ تۆ دۆڕاو دەژمێردرێت.';
        openSheet('okLeave');
    }
    function leave() {
        closeSheet('okLeave');
        if (G && phase !== 'over') {
            let done = '';
            try { done = localStorage.getItem('yk_okey_stats_mid') || ''; } catch (e) {}
            if (done !== G.mid) {
                try { localStorage.setItem('yk_okey_stats_mid', G.mid); } catch (e) {}
                recordStats(false);
            }
        }
        if (mode === 'online' && onl && G && phase !== 'over') {
            const o = onl;
            o.left = true;
            try { o.stateRef.off('value', o.stateCb); } catch (e) {}
            let fin = false;
            const finish = () => { if (fin) return; fin = true; if (onl === o) cleanupOnline(true); };
            setSeatBot(mySeat, '1', finish);
            setTimeout(finish, 2500);
            clearLive();
            showLobby();
            return;
        }
        toLobby();
    }
    function toLobby() {
        cleanupOnline(true);
        clearLive();
        showLobby();
    }
    function rematch() {
        hideResult();
        if (mode === 'bot') { startBot(); return; }
        const wasPriv = onl && onl.priv;
        toLobby();
        if (wasPriv) openPrivate(); else startOnline();
    }

    // کارتی یاریزان: ناو، دۆخ و کپکردنی دەنگی ئەو کەسە
    let playerSheetSeat = -1;
    function openPlayer(rel) {
        if (mode === 'idle') return;
        const seat = seatOfRel(rel);
        playerSheetSeat = seat;
        const p = players[seat] || {};
        byId('opName').textContent = p.name || 'یاریزان';
        const img = byId('opAv');
        img.src = safeAvatar(p.avatar);
        let st = 'یاریزان';
        if (seat === mySeat) st = 'تۆ';
        else if (isBotSeat(seat)) st = mode === 'bot' ? 'کۆمپیوتەر' : 'بۆت (لە جێگای یاریزان)';
        else if (onl && onl.gone && onl.gone[seat]) st = 'پەیوەندی پچڕاوە';
        else st = (onl && onl.mic && onl.mic[seat]) ? 'ئۆنڵاین • مایک کراوەیە' : 'ئۆنڵاین';
        byId('opStatus').textContent = st;
        byId('opScore').textContent = kuNum(G ? G.scores[seat] : 0);
        const mb = byId('opMute');
        const canMute = mode === 'online' && seat !== mySeat && !isBotSeat(seat);
        mb.style.display = canMute ? '' : 'none';
        mb.textContent = VX.muted.has(seat) ? '🔊 کردنەوەی دەنگی ئەم یاریزانە' : '🔇 کپکردنی دەنگی ئەم یاریزانە';
        const mm = byId('opMic');
        mm.style.display = seat === mySeat && mode === 'online' ? '' : 'none';
        mm.textContent = VX.micOn ? '🔇 داخستنی مایکەکەم' : '🎤 کردنەوەی مایکەکەم';
        openSheet('okPlayer');
    }

    let chatBuilt = false;
    function openChat() {
        if (mode === 'idle') return;
        if (!chatBuilt) {
            chatBuilt = true;
            const em = byId('okChatEmojis'), ph = byId('okChatPhrases');
            CHAT_EMOJIS.forEach((e) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ce'; b.textContent = e; b.onclick = () => { sendChat(e); closeSheet('okChat'); }; em.appendChild(b); });
            CHAT_PHRASES.forEach((p) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cp'; b.textContent = p; b.onclick = () => { sendChat(p); closeSheet('okChat'); }; ph.appendChild(b); });
        }
        unread = 0;
        updateChatBadge();
        renderChatLog();
        openSheet('okChat');
    }
    function sendInput() {
        const inp = byId('okChatInput');
        const v = inp.value;
        inp.value = '';
        sendChat(v);
    }

    function toggleSound() {
        soundOn = !soundOn;
        try { localStorage.setItem('yk_okey_sound', soundOn ? 'on' : 'off'); } catch (e) {}
        byId('okSndBtn').classList.toggle('off', !soundOn);
        byId('okSndBtn').innerHTML = `<svg><use href="#i-${soundOn ? 'bell' : 'bell-x'}"/></svg>`;
        if (soundOn) sfx('clack');
    }
    function toggleFull() {
        if (!document.fullscreenElement) {
            if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().then(() => {
                if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
            }).catch(() => {});
        } else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }

    // =========================================================================
    // ١٧. API و دەستپێکردن
    // =========================================================================
    window.Okey = {
        setOpponent: (o) => { cfg.opponent = o === 'bot' ? 'bot' : 'online'; saveCfg(); renderLobby(); sfx('clack', 0.5); },
        setRounds: (n) => { if (ROUND_OPTIONS.includes(n)) { cfg.rounds = n; saveCfg(); renderLobby(); sfx('clack', 0.5); } },
        start, openPrivate, createPrivate, joinPrivate, cancelPrivate, startPrivateNow, copyCode,
        rejoin, dropRejoin,
        open: openSheet, close: closeSheet,
        askLeave, leave, toLobby, rematch, nextHand: () => dealNext(),
        sortRuns, sortPairs, finish: tryFinish,
        openChat, sendInput, sendChat,
        toggleMic, toggleSpeaker, toggleSound, toggleFull,
        openPlayer,
        mutePlayer: () => { if (playerSheetSeat >= 0) { toggleMutePlayer(playerSheetSeat); closeSheet('okPlayer'); } },
        micFromSheet: () => { closeSheet('okPlayer'); toggleMic(); }
    };
    // بۆ تاقیکردنەوە
    window.__OkTest = {
        Rules, state: () => G, phase: () => phase, mode: () => mode, mySeat: () => mySeat, rack: () => rack.slice(),
        layout: () => L, sprites: () => sprites, submit: (a) => submit(a), discard: discardMine, draw: drawMine,
        finish: tryFinish, voice: () => VX, onl: () => onl, chat: () => chatLog.slice(), encodeState, decodeState,
        load: (g) => commitState(g), players: () => players, rackEval: () => rackEval, setTurnDeadline: (t) => { turnDeadline = t; }
    };

    function init() {
        if (!ctx) return;
        bakeTextures();
        byId('okSndBtn').classList.toggle('off', !soundOn);
        byId('okSndBtn').innerHTML = `<svg><use href="#i-${soundOn ? 'bell' : 'bell-x'}"/></svg>`;
        renderLobby();
        updateVoiceUI();
        updateChatBadge();
        checkRejoin();
        const relayout = () => { layoutKey = ''; dirty = true; };
        window.addEventListener('resize', relayout);
        window.addEventListener('orientationchange', () => { relayout(); setTimeout(relayout, 350); });
        if (window.visualViewport) window.visualViewport.addEventListener('resize', relayout);
        document.addEventListener('touchmove', (e) => {
            if (byId('okGame').classList.contains('open') && !e.target.closest('.ok-sheet')) e.preventDefault();
        }, { passive: false });
        byId('okChatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendInput(); } });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState !== 'visible' || !onl || !G) return;
            presenceTick();
            reclaimSeat();
        });
        window.addEventListener('beforeunload', () => {
            if (!onl) return;
            try { ykDB.ref(onl.base + '/players/' + getMe().uid).update({ online: false }); } catch (e) {}
        });
        requestAnimationFrame(frame);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
