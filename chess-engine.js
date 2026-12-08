// ============================================================================
// YARI KURDI — CHESS v4
// یاساکانی شەترەنج + مەکینەی کۆمپیوتەر + تەختەی پڕۆفیشناڵ + یاری ئۆنڵاین بە Elo
// ============================================================================

// ---------------------------------------------------------------------------
// ١. یاساکانی شەترەنج (0x88). هەمان کۆد لە ناو Worker ـی کۆمپیوتەریش بەکاردێت.
// ---------------------------------------------------------------------------
function YKChessCore() {
  'use strict';
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const WHITE = 8, BLACK = 16;
  const F_CAP = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8, F_PROMO = 16;
  const KN = [-33, -31, -18, -14, 14, 18, 31, 33];
  const DG = [-17, -15, 15, 17];
  const ST = [-16, -1, 1, 16];
  const KG = [-17, -16, -15, -1, 1, 15, 16, 17];
  const LETTER = { 1: 'p', 2: 'n', 3: 'b', 4: 'r', 5: 'q', 6: 'k' };
  const FROM_LETTER = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };

  // زۆبریست (هاشی هەر دۆخێک بۆ دووبارەبوونەوە و خشتەی گواستنەوە)
  let seed = 0x9e3779b9 | 0;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const ZP_LO = new Int32Array(12 * 128), ZP_HI = new Int32Array(12 * 128);
  for (let i = 0; i < ZP_LO.length; i++) { ZP_LO[i] = rnd(); ZP_HI[i] = rnd(); }
  const ZS_LO = rnd(), ZS_HI = rnd();
  const ZC_LO = new Int32Array(16), ZC_HI = new Int32Array(16);
  for (let i = 0; i < 16; i++) { ZC_LO[i] = rnd(); ZC_HI[i] = rnd(); }
  const ZE_LO = new Int32Array(8), ZE_HI = new Int32Array(8);
  for (let i = 0; i < 8; i++) { ZE_LO[i] = rnd(); ZE_HI[i] = rnd(); }
  const pidx = (p) => ((p & WHITE) ? 0 : 6) + (p & 7) - 1;

  // کاتێک شا یان قەڵا دەجووڵێت مافی قەڵابەندی لادەبرێت
  const CASTLE_MASK = new Int8Array(128).fill(15);
  CASTLE_MASK[0x74] = 15 & ~3; CASTLE_MASK[0x77] = 15 & ~1; CASTLE_MASK[0x70] = 15 & ~2;
  CASTLE_MASK[0x04] = 15 & ~12; CASTLE_MASK[0x07] = 15 & ~4; CASTLE_MASK[0x00] = 15 & ~8;

  const sqName = (s) => 'abcdefgh'[s & 7] + (8 - (s >> 4));
  const sqFrom = (n) => (8 - Number(n[1])) * 16 + 'abcdefgh'.indexOf(n[0]);
  const mFrom = (m) => m & 127;
  const mTo = (m) => (m >> 7) & 127;
  const mPromo = (m) => (m >> 14) & 7;
  const mFlags = (m) => (m >> 17) & 31;
  const enc = (f, t, pr, fl) => f | (t << 7) | (pr << 14) | (fl << 17);

  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  function create(fen) {
    const pos = { b: new Int8Array(128), side: WHITE, castle: 0, ep: -1, half: 0, full: 1, kw: -1, kb: -1, lo: 0, hi: 0, hist: [], keys: [] };
    load(pos, fen || START);
    return pos;
  }

  function load(pos, fen) {
    const parts = String(fen).trim().split(/\s+/);
    pos.b.fill(0);
    let r = 0, f = 0;
    for (const ch of parts[0]) {
      if (ch === '/') { r++; f = 0; continue; }
      if (/\d/.test(ch)) { f += Number(ch); continue; }
      const t = FROM_LETTER[ch.toLowerCase()];
      const c = ch === ch.toUpperCase() ? WHITE : BLACK;
      const s = r * 16 + f;
      pos.b[s] = t | c;
      if (t === K) { if (c === WHITE) pos.kw = s; else pos.kb = s; }
      f++;
    }
    pos.side = parts[1] === 'b' ? BLACK : WHITE;
    pos.castle = 0;
    const cs = parts[2] || '-';
    if (cs.includes('K')) pos.castle |= 1;
    if (cs.includes('Q')) pos.castle |= 2;
    if (cs.includes('k')) pos.castle |= 4;
    if (cs.includes('q')) pos.castle |= 8;
    pos.ep = parts[3] && parts[3] !== '-' ? sqFrom(parts[3]) : -1;
    pos.half = Number(parts[4]) || 0;
    pos.full = Number(parts[5]) || 1;
    pos.hist = [];
    rehash(pos);
    pos.keys = [pos.lo + ':' + pos.hi];
  }

  function rehash(pos) {
    let lo = 0, hi = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = pos.b[s];
      if (p) { lo ^= ZP_LO[pidx(p) * 128 + s]; hi ^= ZP_HI[pidx(p) * 128 + s]; }
    }
    if (pos.side === BLACK) { lo ^= ZS_LO; hi ^= ZS_HI; }
    lo ^= ZC_LO[pos.castle]; hi ^= ZC_HI[pos.castle];
    if (pos.ep >= 0) { lo ^= ZE_LO[pos.ep & 7]; hi ^= ZE_HI[pos.ep & 7]; }
    pos.lo = lo; pos.hi = hi;
  }

  function fen(pos) {
    let out = '';
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = pos.b[r * 16 + f];
        if (!p) { empty++; continue; }
        if (empty) { out += empty; empty = 0; }
        const l = LETTER[p & 7];
        out += (p & WHITE) ? l.toUpperCase() : l;
      }
      if (empty) out += empty;
      if (r < 7) out += '/';
    }
    let cs = '';
    if (pos.castle & 1) cs += 'K';
    if (pos.castle & 2) cs += 'Q';
    if (pos.castle & 4) cs += 'k';
    if (pos.castle & 8) cs += 'q';
    return `${out} ${pos.side === WHITE ? 'w' : 'b'} ${cs || '-'} ${pos.ep >= 0 ? sqName(pos.ep) : '-'} ${pos.half} ${pos.full}`;
  }

  // ئایا خانەی sq لەلایەن ڕەنگی by هێرشی دەکرێتە سەر؟
  function attacked(pos, sq, by) {
    const b = pos.b;
    if (by === WHITE) {
      if (!((sq + 15) & 0x88) && b[sq + 15] === (WHITE | P)) return true;
      if (!((sq + 17) & 0x88) && b[sq + 17] === (WHITE | P)) return true;
    } else {
      if (!((sq - 15) & 0x88) && b[sq - 15] === (BLACK | P)) return true;
      if (!((sq - 17) & 0x88) && b[sq - 17] === (BLACK | P)) return true;
    }
    for (let i = 0; i < 8; i++) { const t = sq + KN[i]; if (!(t & 0x88) && b[t] === (by | N)) return true; }
    for (let i = 0; i < 8; i++) { const t = sq + KG[i]; if (!(t & 0x88) && b[t] === (by | K)) return true; }
    for (let i = 0; i < 4; i++) {
      const d = DG[i];
      let t = sq + d;
      while (!(t & 0x88)) {
        const p = b[t];
        if (p) { if (p === (by | B) || p === (by | Q)) return true; break; }
        t += d;
      }
    }
    for (let i = 0; i < 4; i++) {
      const d = ST[i];
      let t = sq + d;
      while (!(t & 0x88)) {
        const p = b[t];
        if (p) { if (p === (by | R) || p === (by | Q)) return true; break; }
        t += d;
      }
    }
    return false;
  }
  const inCheck = (pos, color) => attacked(pos, color === WHITE ? pos.kw : pos.kb, color === WHITE ? BLACK : WHITE);

  // هەموو جووڵە نیمچە-یاساییەکان (شا لە کشدا نەپشکنراوە)
  function gen(pos, out, capsOnly) {
    const b = pos.b, us = pos.side, them = us ^ 24;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p || !(p & us)) continue;
      const t = p & 7;
      if (t === P) {
        const dir = us === WHITE ? -16 : 16;
        const startRow = us === WHITE ? 6 : 1;
        const lastRow = us === WHITE ? 0 : 7;
        const to = s + dir;
        if (!(to & 0x88) && !b[to]) {
          if ((to >> 4) === lastRow) { for (let pr = Q; pr >= N; pr--) out.push(enc(s, to, pr, F_PROMO)); }
          else if (!capsOnly) {
            out.push(enc(s, to, 0, 0));
            if ((s >> 4) === startRow && !b[to + dir]) out.push(enc(s, to + dir, 0, F_DOUBLE));
          }
        }
        for (const dd of [dir - 1, dir + 1]) {
          const c = s + dd;
          if (c & 0x88) continue;
          if (b[c] && (b[c] & them)) {
            if ((c >> 4) === lastRow) { for (let pr = Q; pr >= N; pr--) out.push(enc(s, c, pr, F_CAP | F_PROMO)); }
            else out.push(enc(s, c, 0, F_CAP));
          } else if (c === pos.ep) out.push(enc(s, c, 0, F_CAP | F_EP));
        }
        continue;
      }
      if (t === N || t === K) {
        const offs = t === N ? KN : KG;
        for (let i = 0; i < 8; i++) {
          const to = s + offs[i];
          if (to & 0x88) continue;
          const q = b[to];
          if (!q) { if (!capsOnly) out.push(enc(s, to, 0, 0)); }
          else if (q & them) out.push(enc(s, to, 0, F_CAP));
        }
        if (t === K && !capsOnly) {
          if (us === WHITE && s === 0x74) {
            if ((pos.castle & 1) && !b[0x75] && !b[0x76] && b[0x77] === (WHITE | R) && !attacked(pos, 0x74, BLACK) && !attacked(pos, 0x75, BLACK) && !attacked(pos, 0x76, BLACK)) out.push(enc(s, 0x76, 0, F_CASTLE));
            if ((pos.castle & 2) && !b[0x73] && !b[0x72] && !b[0x71] && b[0x70] === (WHITE | R) && !attacked(pos, 0x74, BLACK) && !attacked(pos, 0x73, BLACK) && !attacked(pos, 0x72, BLACK)) out.push(enc(s, 0x72, 0, F_CASTLE));
          } else if (us === BLACK && s === 0x04) {
            if ((pos.castle & 4) && !b[0x05] && !b[0x06] && b[0x07] === (BLACK | R) && !attacked(pos, 0x04, WHITE) && !attacked(pos, 0x05, WHITE) && !attacked(pos, 0x06, WHITE)) out.push(enc(s, 0x06, 0, F_CASTLE));
            if ((pos.castle & 8) && !b[0x03] && !b[0x02] && !b[0x01] && b[0x00] === (BLACK | R) && !attacked(pos, 0x04, WHITE) && !attacked(pos, 0x03, WHITE) && !attacked(pos, 0x02, WHITE)) out.push(enc(s, 0x02, 0, F_CASTLE));
          }
        }
        continue;
      }
      const dirs = t === B ? DG : t === R ? ST : KG;
      for (let i = 0; i < dirs.length; i++) {
        const d = dirs[i];
        let to = s + d;
        while (!(to & 0x88)) {
          const q = b[to];
          if (!q) { if (!capsOnly) out.push(enc(s, to, 0, 0)); }
          else { if (q & them) out.push(enc(s, to, 0, F_CAP)); break; }
          to += d;
        }
      }
    }
    return out;
  }

  // جووڵەکردن؛ ئەگەر شای خۆی بخاتە کشەوە دەگەڕێتەوە و false دەداتەوە
  function make(pos, m) {
    const b = pos.b, us = pos.side, them = us ^ 24;
    const from = m & 127, to = (m >> 7) & 127, pr = (m >> 14) & 7, fl = (m >> 17) & 31;
    const p = b[from];
    let cap = b[to], capSq = to;
    if (fl & F_EP) { capSq = us === WHITE ? to + 16 : to - 16; cap = b[capSq]; }
    pos.hist.push({ m, cap, capSq, castle: pos.castle, ep: pos.ep, half: pos.half, lo: pos.lo, hi: pos.hi, kw: pos.kw, kb: pos.kb });
    let lo = pos.lo, hi = pos.hi;
    // لابردنی پارچەکە لە شوێنی خۆی
    lo ^= ZP_LO[pidx(p) * 128 + from]; hi ^= ZP_HI[pidx(p) * 128 + from];
    if (cap) { lo ^= ZP_LO[pidx(cap) * 128 + capSq]; hi ^= ZP_HI[pidx(cap) * 128 + capSq]; b[capSq] = 0; }
    b[from] = 0;
    const np = pr ? (pr | us) : p;
    b[to] = np;
    lo ^= ZP_LO[pidx(np) * 128 + to]; hi ^= ZP_HI[pidx(np) * 128 + to];
    if (fl & F_CASTLE) {
      let rf, rt;
      if (to === 0x76) { rf = 0x77; rt = 0x75; } else if (to === 0x72) { rf = 0x70; rt = 0x73; }
      else if (to === 0x06) { rf = 0x07; rt = 0x05; } else { rf = 0x00; rt = 0x03; }
      const rk = b[rf];
      b[rf] = 0; b[rt] = rk;
      lo ^= ZP_LO[pidx(rk) * 128 + rf] ^ ZP_LO[pidx(rk) * 128 + rt];
      hi ^= ZP_HI[pidx(rk) * 128 + rf] ^ ZP_HI[pidx(rk) * 128 + rt];
    }
    if ((p & 7) === K) { if (us === WHITE) pos.kw = to; else pos.kb = to; }
    lo ^= ZC_LO[pos.castle]; hi ^= ZC_HI[pos.castle];
    pos.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
    lo ^= ZC_LO[pos.castle]; hi ^= ZC_HI[pos.castle];
    if (pos.ep >= 0) { lo ^= ZE_LO[pos.ep & 7]; hi ^= ZE_HI[pos.ep & 7]; }
    pos.ep = (fl & F_DOUBLE) ? (from + to) >> 1 : -1;
    if (pos.ep >= 0) { lo ^= ZE_LO[pos.ep & 7]; hi ^= ZE_HI[pos.ep & 7]; }
    pos.half = ((p & 7) === P || cap) ? 0 : pos.half + 1;
    if (us === BLACK) pos.full++;
    pos.side = them;
    lo ^= ZS_LO; hi ^= ZS_HI;
    pos.lo = lo; pos.hi = hi;
    if (attacked(pos, us === WHITE ? pos.kw : pos.kb, them)) { unmake(pos); return false; }
    return true;
  }

  function unmake(pos) {
    const h = pos.hist.pop();
    if (!h) return;
    const b = pos.b, m = h.m;
    const from = m & 127, to = (m >> 7) & 127, pr = (m >> 14) & 7, fl = (m >> 17) & 31;
    pos.side ^= 24;
    const us = pos.side;
    const p = b[to];
    b[from] = pr ? (P | us) : p;
    b[to] = 0;
    if (h.cap) b[h.capSq] = h.cap;
    if (fl & F_CASTLE) {
      let rf, rt;
      if (to === 0x76) { rf = 0x77; rt = 0x75; } else if (to === 0x72) { rf = 0x70; rt = 0x73; }
      else if (to === 0x06) { rf = 0x07; rt = 0x05; } else { rf = 0x00; rt = 0x03; }
      b[rf] = b[rt]; b[rt] = 0;
    }
    if (us === BLACK) pos.full--;
    pos.castle = h.castle; pos.ep = h.ep; pos.half = h.half; pos.lo = h.lo; pos.hi = h.hi; pos.kw = h.kw; pos.kb = h.kb;
  }

  // جووڵەی بەتاڵ (بۆ گەڕانی کۆمپیوتەر)
  function makeNull(pos) {
    pos.hist.push({ m: 0, cap: 0, capSq: 0, castle: pos.castle, ep: pos.ep, half: pos.half, lo: pos.lo, hi: pos.hi, kw: pos.kw, kb: pos.kb, nul: true });
    if (pos.ep >= 0) { pos.lo ^= ZE_LO[pos.ep & 7]; pos.hi ^= ZE_HI[pos.ep & 7]; }
    pos.ep = -1;
    pos.side ^= 24;
    pos.lo ^= ZS_LO; pos.hi ^= ZS_HI;
    pos.half++;
  }
  function unmakeNull(pos) {
    const h = pos.hist.pop();
    pos.side ^= 24;
    pos.ep = h.ep; pos.half = h.half; pos.lo = h.lo; pos.hi = h.hi;
  }

  function legal(pos) {
    const out = [];
    const all = gen(pos, []);
    for (let i = 0; i < all.length; i++) { if (make(pos, all[i])) { unmake(pos); out.push(all[i]); } }
    return out;
  }

  function perft(pos, depth) {
    if (depth === 0) return 1;
    const ms = gen(pos, []);
    let n = 0;
    for (let i = 0; i < ms.length; i++) {
      if (!make(pos, ms[i])) continue;
      n += perft(pos, depth - 1);
      unmake(pos);
    }
    return n;
  }

  // نووسینی جووڵە بە شێوازی SAN (نموونە: Nf3، exd5، O-O، e8=Q+)
  function san(pos, m, legalList) {
    const from = mFrom(m), to = mTo(m), fl = mFlags(m), pr = mPromo(m);
    const p = pos.b[from], t = p & 7;
    let s;
    if (fl & F_CASTLE) s = (to & 7) === 6 ? 'O-O' : 'O-O-O';
    else {
      s = '';
      if (t === P) {
        if (fl & F_CAP) s += 'abcdefgh'[from & 7] + 'x';
        s += sqName(to);
        if (pr) s += '=' + LETTER[pr].toUpperCase();
      } else {
        s += LETTER[t].toUpperCase();
        const L = legalList || legal(pos);
        const amb = L.filter((x) => x !== m && mTo(x) === to && (pos.b[mFrom(x)] & 7) === t && mFrom(x) !== from);
        if (amb.length) {
          const sameFile = amb.some((x) => (mFrom(x) & 7) === (from & 7));
          const sameRank = amb.some((x) => (mFrom(x) >> 4) === (from >> 4));
          if (!sameFile) s += 'abcdefgh'[from & 7];
          else if (!sameRank) s += String(8 - (from >> 4));
          else s += sqName(from);
        }
        if (fl & F_CAP) s += 'x';
        s += sqName(to);
      }
    }
    if (make(pos, m)) {
      if (inCheck(pos, pos.side)) s += legal(pos).length ? '+' : '#';
      unmake(pos);
    }
    return s;
  }

  const uci = (m) => sqName(mFrom(m)) + sqName(mTo(m)) + (mPromo(m) ? LETTER[mPromo(m)] : '');
  function fromUci(pos, u) {
    if (!u || u.length < 4) return 0;
    const f = sqFrom(u.slice(0, 2)), t = sqFrom(u.slice(2, 4));
    const pr = u[4] ? FROM_LETTER[u[4]] : 0;
    return legal(pos).find((m) => mFrom(m) === f && mTo(m) === t && (mPromo(m) || 0) === (pr || 0)) || 0;
  }

  // جووڵەکردنی یاری (لەگەڵ تۆمارکردنی دووبارەبوونەوە)
  function play(pos, m) {
    if (!make(pos, m)) return false;
    pos.keys.push(pos.lo + ':' + pos.hi);
    return true;
  }
  function takeback(pos) {
    if (!pos.hist.length) return false;
    unmake(pos);
    pos.keys.pop();
    return true;
  }

  function material(pos) {
    const c = { w: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, b: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, wbSq: [], bbSq: [] };
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = pos.b[s];
      if (!p || (p & 7) === K) continue;
      const side = (p & WHITE) ? 'w' : 'b';
      c[side][p & 7]++;
      if ((p & 7) === B) c[side + 'bSq'].push(((s >> 4) + (s & 7)) & 1);
    }
    return c;
  }
  // ئایا ئەم ڕەنگە دەتوانێت کش و مات بکات؟ (بۆ کاتی تەواوبوو)
  function canMate(pos, color) {
    const c = material(pos)[color === WHITE ? 'w' : 'b'];
    if (c[1] || c[4] || c[5]) return true;
    return c[2] + c[3] >= 2;
  }
  function insufficient(pos) {
    const m = material(pos);
    const heavy = (x) => x[1] + x[4] + x[5];
    if (heavy(m.w) || heavy(m.b)) return false;
    const wm = m.w[2] + m.w[3], bm = m.b[2] + m.b[3];
    if (wm + bm <= 1) return true;
    if (wm === 1 && bm === 1 && m.w[3] === 1 && m.b[3] === 1 && m.wbSq[0] === m.bbSq[0]) return true;
    return false;
  }

  // بارودۆخی یاری: کش و مات، پات، یەکسانبوون
  function status(pos) {
    const L = legal(pos);
    const check = inCheck(pos, pos.side);
    if (!L.length) return check ? { over: true, winner: pos.side === WHITE ? 'b' : 'w', reason: 'mate' } : { over: true, winner: '', reason: 'stalemate' };
    if (insufficient(pos)) return { over: true, winner: '', reason: 'material' };
    if (pos.half >= 100) return { over: true, winner: '', reason: 'fifty' };
    const key = pos.keys[pos.keys.length - 1];
    let reps = 0;
    for (let i = pos.keys.length - 1; i >= 0 && i >= pos.keys.length - 1 - pos.half; i--) if (pos.keys[i] === key) reps++;
    if (reps >= 3) return { over: true, winner: '', reason: 'repetition' };
    return { over: false, check, moves: L };
  }

  function pieceAt(pos, name) { return pos.b[sqFrom(name)]; }

  return {
    P, N, B, R, Q, K, WHITE, BLACK, F_CAP, F_EP, F_CASTLE, F_DOUBLE, F_PROMO, KN, DG, ST, KG, START, LETTER,
    create, load, fen, gen, make, unmake, makeNull, unmakeNull, legal, perft, san, uci, fromUci, play, takeback,
    attacked, inCheck, status, insufficient, canMate, material, sqName, sqFrom, mFrom, mTo, mPromo, mFlags, pieceAt
  };
}

// ---------------------------------------------------------------------------
// ٢. مەکینەی کۆمپیوتەر: گەڕانی ئەلفا-بێتا لە ناو Worker، ٦ ئاست
// ---------------------------------------------------------------------------
function YKChessAI(C) {
  'use strict';
  const { P, B, K, WHITE } = C;
  const INF = 32000, MATE = 30000;
  // بەهای پارچەکان و خشتەی شوێنەکان (PeSTO)
  const MG_V = [0, 82, 337, 365, 477, 1025, 0], EG_V = [0, 94, 281, 297, 512, 936, 0];
  const PHASE = [0, 0, 1, 1, 2, 4, 0];
  const T = {
    mp: [0,0,0,0,0,0,0,0,98,134,61,95,68,126,34,-11,-6,7,26,31,65,56,25,-20,-14,13,6,21,23,12,17,-23,-27,-2,-5,12,17,6,10,-25,-26,-4,-4,-10,3,3,33,-12,-35,-1,-20,-23,-15,24,38,-22,0,0,0,0,0,0,0,0],
    ep: [0,0,0,0,0,0,0,0,178,173,158,134,147,132,165,187,94,100,85,67,56,53,82,84,32,24,13,5,-2,4,17,17,13,9,-3,-7,-7,-8,3,-1,4,7,-6,1,0,-5,-1,-8,13,8,8,10,13,0,2,-7,0,0,0,0,0,0,0,0],
    mn: [-167,-89,-34,-49,61,-97,-15,-107,-73,-41,72,36,23,62,7,-17,-47,60,37,65,84,129,73,44,-9,17,19,53,37,69,18,22,-13,4,16,13,28,19,21,-8,-23,-9,12,10,19,17,25,-16,-29,-53,-12,-3,-1,18,-14,-19,-105,-21,-58,-33,-17,-28,-19,-23],
    en: [-58,-38,-13,-28,-31,-27,-63,-99,-25,-8,-25,-2,-9,-25,-24,-52,-24,-20,10,9,-1,-9,-19,-41,-17,3,22,22,22,11,8,-18,-18,-6,16,25,16,17,4,-18,-23,-3,-1,15,10,-3,-20,-22,-42,-20,-10,-5,-2,-20,-23,-44,-29,-51,-23,-15,-22,-18,-50,-64],
    mb: [-29,4,-82,-37,-25,-42,7,-8,-26,16,-18,-13,30,59,18,-47,-16,37,43,40,35,50,37,-2,-4,5,19,50,37,37,7,-2,-6,13,13,26,34,12,10,4,0,15,15,15,14,27,18,10,4,15,16,0,7,21,33,1,-33,-3,-14,-21,-13,-12,-39,-21],
    eb: [-14,-21,-11,-8,-7,-9,-17,-24,-8,-4,7,-12,-3,-13,-4,-14,2,-8,0,-1,-2,6,0,4,-3,9,12,9,14,10,3,2,-6,3,13,19,7,10,-3,-9,-12,-3,8,10,13,3,-7,-15,-14,-18,-7,-1,4,-9,-15,-27,-23,-9,-23,-5,-9,-16,-5,-17],
    mr: [32,42,32,51,63,9,31,43,27,32,58,62,80,67,26,44,-5,19,26,36,17,45,61,16,-24,-11,7,26,24,35,-8,-20,-36,-26,-12,-1,9,-7,6,-23,-45,-25,-16,-17,3,0,-5,-33,-44,-16,-20,-9,-1,11,-6,-71,-19,-13,1,17,16,7,-37,-26],
    er: [13,10,18,15,12,12,8,5,11,13,13,11,-3,3,8,3,7,7,7,5,4,-3,-5,-3,4,3,13,1,2,1,-1,2,3,5,8,4,-5,-6,-8,-11,-4,0,-5,-1,-7,-12,-8,-16,-6,-6,0,2,-9,-9,-11,-3,-9,2,3,-1,-5,-13,4,-20],
    mq: [-28,0,29,12,59,44,43,45,-24,-39,-5,1,-16,57,28,54,-13,-17,7,8,29,56,47,57,-27,-27,-16,-16,-1,17,-2,1,-9,-26,-9,-10,-2,-4,3,-3,-14,2,-11,-2,-5,2,14,5,-35,-8,11,2,8,15,-3,1,-1,-18,-9,10,-15,-25,-31,-50],
    eq: [-9,22,22,27,27,19,10,20,-17,20,32,41,58,25,30,0,-20,6,9,49,47,35,19,9,3,22,24,45,57,40,57,36,-18,28,19,47,31,34,39,23,-16,-27,15,6,9,17,10,5,-22,-23,-30,-16,-16,-23,-36,-32,-33,-28,-22,-43,-5,-32,-20,-41],
    mk: [-65,23,16,-15,-56,-34,2,13,29,-1,-20,-7,-8,-4,-38,-29,-9,24,2,-16,-20,6,22,-22,-17,-20,-12,-27,-30,-25,-14,-36,-49,-1,-27,-39,-46,-44,-33,-51,-14,-14,-22,-46,-44,-30,-15,-27,1,7,-8,-64,-43,-16,9,8,-15,36,12,-54,8,-28,24,14],
    ek: [-74,-35,-18,-18,-11,15,4,-17,-12,17,14,17,17,38,23,11,10,17,23,15,20,45,44,13,-8,22,24,27,26,33,26,3,-18,-4,21,24,27,23,9,-11,-19,-3,11,21,23,16,7,-9,-27,-11,4,13,14,4,-5,-17,-53,-34,-21,-11,-28,-14,-24,-43]
  };
  const MGT = [null, T.mp, T.mn, T.mb, T.mr, T.mq, T.mk], EGT = [null, T.ep, T.en, T.eb, T.er, T.eq, T.ek];
  // خشتەی کۆکراوە بۆ هەر پارچە و خانە (0x88)
  const MG = new Int16Array(32 * 128), EG = new Int16Array(32 * 128);
  for (let t = 1; t <= 6; t++) {
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      const r = s >> 4, f = s & 7;
      const wi = r * 8 + f, bi = (7 - r) * 8 + f;
      MG[(WHITE | t) * 128 + s] = MG_V[t] + MGT[t][wi];
      EG[(WHITE | t) * 128 + s] = EG_V[t] + EGT[t][wi];
      MG[(16 | t) * 128 + s] = MG_V[t] + MGT[t][bi];
      EG[(16 | t) * 128 + s] = EG_V[t] + EGT[t][bi];
    }
  }

  function evaluate(pos) {
    const b = pos.b;
    let mgW = 0, mgB = 0, egW = 0, egB = 0, phase = 0, wb = 0, bb = 0;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p) continue;
      const i = p * 128 + s;
      if (p & WHITE) { mgW += MG[i]; egW += EG[i]; if ((p & 7) === B) wb++; }
      else { mgB += MG[i]; egB += EG[i]; if ((p & 7) === B) bb++; }
      phase += PHASE[p & 7];
    }
    if (wb >= 2) { mgW += 30; egW += 45; }
    if (bb >= 2) { mgB += 30; egB += 45; }
    const ph = Math.min(24, phase);
    const score = (((mgW - mgB) * ph) + ((egW - egB) * (24 - ph))) / 24;
    return (pos.side === WHITE ? score : -score) + 10;
  }

  // خشتەی گواستنەوە
  const TT_BITS = 19, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
  const ttKey = new Int32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE), ttScore = new Int16Array(TT_SIZE), ttDepth = new Int8Array(TT_SIZE), ttFlag = new Uint8Array(TT_SIZE);
  const killers = new Int32Array(128 * 2);
  const history = new Int32Array(32 * 128);
  let nodes = 0, stopAt = 0, stopped = false;

  const VAL = [0, 100, 320, 330, 500, 900, 20000];
  function hasPieces(pos) {
    const b = pos.b, us = pos.side;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (p && (p & us) && (p & 7) !== P && (p & 7) !== K) return true;
    }
    return false;
  }
  function isRep(pos) {
    const h = pos.hist;
    const stop = Math.max(0, h.length - pos.half);
    for (let i = h.length - 2; i >= stop; i -= 2) if (h[i].lo === pos.lo && h[i].hi === pos.hi) return true;
    return false;
  }

  function orderScores(pos, moves, ttm, ply) {
    const sc = new Int32Array(moves.length);
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      if (m === ttm) { sc[i] = 1e7; continue; }
      const fl = (m >> 17) & 31;
      if (fl & C.F_CAP) {
        const victim = (fl & C.F_EP) ? P : (pos.b[(m >> 7) & 127] & 7);
        sc[i] = 1e6 + VAL[victim] * 10 - VAL[pos.b[m & 127] & 7] / 10;
      } else if (fl & C.F_PROMO) sc[i] = 9e5 + ((m >> 14) & 7);
      else if (m === killers[ply * 2]) sc[i] = 8e5;
      else if (m === killers[ply * 2 + 1]) sc[i] = 7e5;
      else sc[i] = history[pos.b[m & 127] * 128 + ((m >> 7) & 127)];
    }
    return sc;
  }
  function pick(moves, sc, i) {
    let best = i;
    for (let j = i + 1; j < moves.length; j++) if (sc[j] > sc[best]) best = j;
    if (best !== i) { const tm = moves[i]; moves[i] = moves[best]; moves[best] = tm; const ts = sc[i]; sc[i] = sc[best]; sc[best] = ts; }
    return moves[i];
  }

  function quiesce(pos, alpha, beta, ply) {
    nodes++;
    if ((nodes & 2047) === 0 && Date.now() > stopAt) stopped = true;
    if (stopped) return 0;
    const stand = evaluate(pos);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (ply > 60) return stand;
    const moves = C.gen(pos, [], true);
    const sc = orderScores(pos, moves, 0, Math.min(ply, 127));
    for (let i = 0; i < moves.length; i++) {
      const m = pick(moves, sc, i);
      const fl = (m >> 17) & 31;
      if (!(fl & C.F_PROMO)) {
        const victim = (fl & C.F_EP) ? P : (pos.b[(m >> 7) & 127] & 7);
        if (stand + VAL[victim] + 200 < alpha) continue;
      }
      if (!C.make(pos, m)) continue;
      const s = -quiesce(pos, -beta, -alpha, ply + 1);
      C.unmake(pos);
      if (stopped) return 0;
      if (s >= beta) return beta;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  function negamax(pos, depth, alpha, beta, ply, allowNull) {
    if ((nodes & 2047) === 0 && Date.now() > stopAt) stopped = true;
    if (stopped) return 0;
    const pv = beta - alpha > 1;
    if (ply > 0 && (isRep(pos) || pos.half >= 100)) return 0;
    const check = C.inCheck(pos, pos.side);
    if (check) depth++;
    if (depth <= 0) return quiesce(pos, alpha, beta, ply);
    nodes++;
    if (ply >= 100) return evaluate(pos);
    // سنووری کش و مات
    const ma = Math.max(alpha, -MATE + ply), mb = Math.min(beta, MATE - ply - 1);
    if (ma >= mb) return ma;
    const ti = pos.lo & TT_MASK;
    let ttm = 0;
    if (ttKey[ti] === pos.hi) {
      ttm = ttMove[ti];
      if (!pv && ttDepth[ti] >= depth && ply > 0) {
        let s = ttScore[ti];
        if (s > MATE - 200) s -= ply; else if (s < -MATE + 200) s += ply;
        const f = ttFlag[ti];
        if (f === 0 || (f === 1 && s >= beta) || (f === 2 && s <= alpha)) return s;
      }
    }
    // جووڵەی بەتاڵ
    if (allowNull && !pv && !check && depth >= 3 && hasPieces(pos) && evaluate(pos) >= beta) {
      C.makeNull(pos);
      const s = -negamax(pos, depth - 1 - (depth > 6 ? 3 : 2), -beta, -beta + 1, ply + 1, false);
      C.unmakeNull(pos);
      if (stopped) return 0;
      if (s >= beta) return beta;
    }
    const moves = C.gen(pos, []);
    const sc = orderScores(pos, moves, ttm, ply);
    let best = -INF, bestM = 0, legalN = 0;
    const a0 = alpha;
    for (let i = 0; i < moves.length; i++) {
      const m = pick(moves, sc, i);
      if (!C.make(pos, m)) continue;
      legalN++;
      const quiet = !(((m >> 17) & 31) & (C.F_CAP | C.F_PROMO));
      let s;
      if (legalN === 1) s = -negamax(pos, depth - 1, -beta, -alpha, ply + 1, true);
      else {
        let red = 0;
        if (depth >= 3 && legalN > 3 && quiet && !check && !C.inCheck(pos, pos.side)) red = legalN > 8 ? 2 : 1;
        s = -negamax(pos, depth - 1 - red, -alpha - 1, -alpha, ply + 1, true);
        if (s > alpha && (red || s < beta)) s = -negamax(pos, depth - 1, -beta, -alpha, ply + 1, true);
      }
      C.unmake(pos);
      if (stopped) return 0;
      if (s > best) { best = s; bestM = m; }
      if (s > alpha) {
        alpha = s;
        if (s >= beta) {
          if (quiet) {
            if (killers[ply * 2] !== m) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = m; }
            const hi = pos.b[m & 127] * 128 + ((m >> 7) & 127);
            history[hi] = Math.min(1e5, history[hi] + depth * depth);
          }
          break;
        }
      }
    }
    if (!legalN) return check ? -MATE + ply : 0;
    let st = best;
    if (st > MATE - 200) st += ply; else if (st < -MATE + 200) st -= ply;
    ttKey[ti] = pos.hi; ttMove[ti] = bestM; ttScore[ti] = Math.max(-32000, Math.min(32000, st)); ttDepth[ti] = Math.min(127, depth);
    ttFlag[ti] = best >= beta ? 1 : best <= a0 ? 2 : 0;
    return best;
  }

  // کتێبێکی بچووکی دەستپێکەکان بۆ ئەوەی هەموو یارییەک وەک یەک نەبێت
  const BOOK = [
    'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6',
    'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6',
    'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5', 'e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7',
    'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6',
    'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6', 'e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3',
    'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5',
    'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8',
    'd2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3 c7c5 c2c3 b8c6', 'd2d4 g8f6 g1f3 e7e6 c2c4 b7b6 g2g3 c8b7',
    'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5', 'c2c4 g8f6 b1c3 e7e6 e2e4 d7d5',
    'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7', 'g1f3 g8f6 c2c4 c7c5 b1c3 b8c6'
  ].map((l) => l.split(' '));
  function bookMove(played) {
    const n = played.length;
    const cands = BOOK.filter((l) => l.length > n && played.every((u, i) => l[i] === u)).map((l) => l[n]);
    return cands.length ? cands[Math.floor(Math.random() * cands.length)] : '';
  }

  // ئاستەکان: ڕێژەی هەڵە و قووڵایی بیرکردنەوە
  const LEVELS = {
    1: { depth: 1, temp: 220, blunder: 0.35, book: false },
    2: { depth: 2, temp: 110, blunder: 0.16, book: false },
    3: { depth: 3, temp: 55, blunder: 0.07, book: true },
    4: { time: 300, maxDepth: 4, temp: 0, blunder: 0.05, book: true },
    5: { time: 900, maxDepth: 64, temp: 0, blunder: 0, book: true },
    6: { time: 2000, maxDepth: 64, temp: 0, blunder: 0, book: true },
    hint: { time: 900, maxDepth: 64, temp: 0, blunder: 0, book: false }
  };

  function rootScores(pos, moves, depth) {
    stopAt = Date.now() + 4000; stopped = false;
    return moves.map((m) => {
      C.make(pos, m);
      const s = -negamax(pos, depth - 1, -INF, INF, 1, true);
      C.unmake(pos);
      return s;
    });
  }

  function iterate(pos, timeMs, maxDepth) {
    stopAt = Date.now() + timeMs;
    stopped = false;
    nodes = 0;
    killers.fill(0);
    for (let i = 0; i < history.length; i++) history[i] >>= 2;
    const legal = C.legal(pos);
    let bestM = legal[0], bestS = 0, done = 0;
    for (let d = 1; d <= maxDepth; d++) {
      let alpha = -INF, beta = INF, curBest = 0, curS = -INF;
      const ttm = (ttKey[pos.lo & TT_MASK] === pos.hi) ? ttMove[pos.lo & TT_MASK] : bestM;
      const moves = legal.slice().sort((a, b) => (b === ttm) - (a === ttm) || (b === bestM) - (a === bestM));
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        C.make(pos, m);
        let s;
        if (i === 0) s = -negamax(pos, d - 1, -beta, -alpha, 1, true);
        else {
          s = -negamax(pos, d - 1, -alpha - 1, -alpha, 1, true);
          if (s > alpha && !stopped) s = -negamax(pos, d - 1, -beta, -alpha, 1, true);
        }
        C.unmake(pos);
        if (stopped) break;
        if (s > curS) { curS = s; curBest = m; }
        if (s > alpha) alpha = s;
      }
      if (stopped && !curBest) break;
      if (curBest) { bestM = curBest; bestS = curS; done = d; }
      if (stopped) break;
      if (Math.abs(bestS) > MATE - 100) break;
      if (Date.now() > stopAt - timeMs * 0.45) break;
    }
    return { move: bestM, score: bestS, depth: done, nodes };
  }

  // فەرمانی سەرەکی: دۆخی یاری دەدرێت، باشترین جووڵە دەگەڕێتەوە
  function think(req) {
    const pos = C.create(req.fen || C.START);
    const played = [];
    for (const u of req.moves || []) { const m = C.fromUci(pos, u); if (!m) break; C.play(pos, m); played.push(u); }
    const L = C.legal(pos);
    if (!L.length) return { move: '' };
    const lv = LEVELS[req.level] || LEVELS[4];
    if (lv.book && !req.fen && played.length < 10) {
      const bm = bookMove(played);
      if (bm && C.fromUci(pos, bm)) return { move: bm, book: true, score: 0 };
    }
    if (L.length === 1) return { move: C.uci(L[0]), score: 0, depth: 0 };
    if (lv.time && lv.blunder && Math.random() < lv.blunder) {
      // جاروبار جووڵەیەکی کەمتر لە باشترین (وەک یاریزانی ئەو ئاستە)
      const sc = rootScores(pos, L, 2);
      const order = L.map((m, i) => [m, sc[i]]).sort((a, b) => b[1] - a[1]).filter((x) => x[1] > -MATE + 200);
      const pickI = Math.min(order.length - 1, 1 + Math.floor(Math.random() * 3));
      if (order[pickI]) return { move: C.uci(order[pickI][0]), score: order[pickI][1], depth: 2 };
    }
    if (lv.time) {
      const r = iterate(pos, req.timeMs || lv.time, lv.maxDepth);
      return { move: C.uci(r.move), score: r.score, depth: r.depth, nodes: r.nodes };
    }
    // ئاستە نزمەکان: هەموو جووڵەکان هەڵدەسەنگێنرێن، پاشان بە شێوەیەکی مرۆڤانە یەکێک هەڵدەبژێردرێت
    const scores = rootScores(pos, L, lv.depth);
    const top = Math.max(...scores);
    let chosen;
    if (Math.random() < lv.blunder) {
      // هەڵەی ئاسایی: یەکێک لە جووڵە خراپەکان بەڵام نەک هەمیشە خراپترینیان
      const order = L.map((m, i) => [m, scores[i]]).sort((a, b) => b[1] - a[1]);
      const from = Math.min(order.length - 1, 1 + Math.floor(Math.random() * Math.min(6, order.length - 1)));
      chosen = order[from][0];
    } else {
      const w = scores.map((s) => (s > MATE - 200 ? 1e6 : Math.exp((s - top) / lv.temp)));
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      chosen = L[0];
      for (let i = 0; i < L.length; i++) { r -= w[i]; if (r <= 0) { chosen = L[i]; break; } }
    }
    return { move: C.uci(chosen), score: top, depth: lv.depth };
  }

  return { think, evaluate, iterate, LEVELS };
}

// ---------------------------------------------------------------------------
// ٣. پارچەکانی شەترەنج (دیزاینی تایبەتی یاری کوردی، SVG)
// ---------------------------------------------------------------------------
const YKPieces = (function () {
  const BASE = 'M17 92 L83 92 C85.5 92 86.5 89.5 85.2 87.5 L82 82.5 C81 80.8 79.4 80 77.4 80 L22.6 80 C20.6 80 19 80.8 18 82.5 L14.8 87.5 C13.5 89.5 14.5 92 17 92 Z';
  const SHAPES = {
    p: {
      body: [
        'M21 92 L79 92 C81.6 92 82.6 89.4 81.4 87.2 C78.6 81.6 72.6 77.8 64.5 77 L35.5 77 C27.4 77.8 21.4 81.6 18.6 87.2 C17.4 89.4 18.4 92 21 92 Z',
        'M36 78 C38.2 70 41.2 63.6 43.4 59.5 L56.6 59.5 C58.8 63.6 61.8 70 64 78 Z',
        'M36.5 59.5 C36.5 56.2 41.6 54 50 54 C58.4 54 63.5 56.2 63.5 59.5 C63.5 62.6 58.4 64 50 64 C41.6 64 36.5 62.6 36.5 59.5 Z',
        'M50 26.5 C58.3 26.5 64.5 33 64.5 41 C64.5 48.4 58.6 54.5 50 54.5 C41.4 54.5 35.5 48.4 35.5 41 C35.5 33 41.7 26.5 50 26.5 Z'
      ],
      lines: []
    },
    r: {
      body: [BASE,
        'M25.5 80 L74.5 80 L71.5 71.5 L28.5 71.5 Z',
        'M33 71.5 L67 71.5 L64.2 41 L35.8 41 Z',
        'M29.5 41 L70.5 41 L72.5 33.5 L27.5 33.5 Z',
        'M27.5 33.5 L27.5 19.5 L37.5 19.5 L37.5 26 L45 26 L45 19.5 L55 19.5 L55 26 L62.5 26 L62.5 19.5 L72.5 19.5 L72.5 33.5 Z'],
      lines: ['M36 66 L64 66']
    },
    n: {
      body: [BASE,
        'M32 80.5 C29.6 70.5 33.6 63 42 57 C37.6 55.2 32.4 56 28.2 58.2 C23.6 60.6 19.4 58.4 17.6 54.2 C15.9 50.1 16.9 45.4 20.8 42.2 C26.8 36.3 33.2 29.6 38.8 23.4 C41 20.6 43 17.6 44.6 14.8 L47.2 6.8 L53.2 13.6 C64.6 15 75.4 25.4 77.4 42 C79.2 57 75.6 70 72.2 80.5 Z'],
      lines: ['M53.5 15.5 C64 21.5 70.6 33.5 71.4 47.5 C72 59.5 69.8 70.5 67.6 79.5', 'M18.6 50.8 L25.2 49.8'],
      dots: [[41.8, 30.2, 3], [22.6, 45.6, 1.7]]
    },
    b: {
      body: [BASE,
        'M35.5 80 C38.8 74 40.8 69 40.8 64 L59.2 64 C59.2 69 61.2 74 64.5 80 Z',
        'M33.5 64.5 L66.5 64.5 C68 64.5 69 62.8 68.2 61.2 L66 57 L34 57 L31.8 61.2 C31 62.8 32 64.5 33.5 64.5 Z',
        'M38 57.5 C29 49.2 31 37 40.2 30 C44.2 27 47.4 24.2 50 21 C52.6 24.2 55.8 27 59.8 30 C69 37 71 49.2 62 57.5 Z',
        'M50 10.6 C53.2 10.6 55.6 13 55.6 16 C55.6 19 53.2 21.4 50 21.4 C46.8 21.4 44.4 19 44.4 16 C44.4 13 46.8 10.6 50 10.6 Z'],
      lines: ['M57.5 33 L46.5 45.5']
    },
    q: {
      body: [BASE,
        'M34 80 C37.4 73 39.4 67 39.4 61.5 L60.6 61.5 C60.6 67 62.6 73 66 80 Z',
        'M35 62 L65 62 L64.2 55.5 L35.8 55.5 Z',
        'M36 56 L21.5 32 L35.2 42.2 L37 24 L45.2 39.4 L50 19.6 L54.8 39.4 L63 24 L64.8 42.2 L78.5 32 L64 56 Z',
        'M21.5 25.6 a4.6 4.6 0 1 0 0.01 0 Z', 'M37 17.8 a4.6 4.6 0 1 0 0.01 0 Z', 'M50 12.6 a5 5 0 1 0 0.01 0 Z', 'M63 17.8 a4.6 4.6 0 1 0 0.01 0 Z', 'M78.5 25.6 a4.6 4.6 0 1 0 0.01 0 Z'],
      lines: ['M37 50.5 C45 48 55 48 63 50.5']
    },
    k: {
      body: [BASE,
        'M34 80 C37.4 73 39.4 67 39.4 61.5 L60.6 61.5 C60.6 67 62.6 73 66 80 Z',
        'M35 62 L65 62 L64.2 55.5 L35.8 55.5 Z',
        'M45.8 38 L45.8 26.4 L39.6 26.4 L39.6 20 L45.8 20 L45.8 13 L54.2 13 L54.2 20 L60.4 20 L60.4 26.4 L54.2 26.4 L54.2 38 Z',
        'M36 56 C26.6 49 25.8 37 34 33 C40.2 30 46.2 33.2 50 38.4 C53.8 33.2 59.8 30 66 33 C74.2 37 73.4 49 64 56 Z'],
      lines: ['M37.5 50.2 C45 47.6 55 47.6 62.5 50.2', 'M50 38.6 L50 49']
    }
  };

  // ڕەنگەکان: [سەرەوە، خوارەوە، لێوار، هێڵی ناوەوە]
  const SETS = {
    classic: { name: 'کلاسیک', w: ['#ffffff', '#d8d2c8', '#2a251f', '#2a251f'], b: ['#5f5b56', '#262421', '#121110', '#b9b2a8'] },
    royal: { name: 'شاهانە', w: ['#fff7e0', '#e7c97c', '#5a3d10', '#5a3d10'], b: ['#5a4a8a', '#211640', '#0d081c', '#d9c26b'] },
    marble: { name: 'مەڕمەڕ', w: ['#ffffff', '#cfd8e2', '#26303b', '#26303b'], b: ['#3d4b5c', '#141b24', '#05080c', '#9fb2c6'] },
    flat: { name: 'سادە', w: ['#f7f7f7', '#f7f7f7', '#3a3a3a', '#3a3a3a'], b: ['#3a3a3a', '#3a3a3a', '#111111', '#d0d0d0'] }
  };

  function svg(letter, color, setKey) {
    const S = SHAPES[letter];
    const pal = (SETS[setKey] || SETS.classic)[color];
    const id = 'g' + letter + color;
    const paths = S.body.map((d) => `<path d="${d}" fill="url(#${id})" stroke="${pal[2]}" stroke-width="3.2" stroke-linejoin="round"/>`).join('');
    const lines = (S.lines || []).map((d) => `<path d="${d}" fill="none" stroke="${pal[3]}" stroke-width="2.8" stroke-linecap="round"/>`).join('');
    const dots = (S.dots || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${pal[3]}"/>`).join('');
    const shine = color === 'w' ? '' : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="${id}" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient></defs>${paths}${lines}${dots}${shine}</svg>`;
  }
  const cache = {};
  function url(letter, color, setKey) {
    const k = letter + color + setKey;
    if (!cache[k]) cache[k] = 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(letter, color, setKey)) + '")';
    return cache[k];
  }
  return { svg, url, SETS };
})();

// ---------------------------------------------------------------------------
// ٤. بەرنامەی سەرەکی: ڕێکخستن، دەنگ، تەختە، یاری، ئۆنڵاین
// ---------------------------------------------------------------------------
(function () {
  'use strict';
  const C = YKChessCore();
  const { WHITE, BLACK } = C;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ------------------------------------------------------------ ڕێکخستن ---
  const THEMES = {
    green: ['#ebecd0', '#779556', 'سەوز'], brown: ['#f0d9b5', '#b58863', 'قاوەیی'], blue: ['#dee3e6', '#8ca2ad', 'شین'],
    purple: ['#e8e0f2', '#8e72b8', 'مۆر'], night: ['#cbc8c1', '#56544f', 'شەو']
  };
  const SET = Object.assign({ theme: 'green', pieces: 'classic', sound: true, coords: true, dots: true, lastHl: true, autoQueen: false, premove: true, confirmResign: true }, (() => { try { return JSON.parse(localStorage.getItem('yk_chess_set') || '{}'); } catch (e) { return {}; } })());
  if (!THEMES[SET.theme] && String(SET.theme).indexOf('bz_') !== 0) SET.theme = 'green';
  if (!YKPieces.SETS[SET.pieces]) SET.pieces = 'classic';
  function saveSet() { try { localStorage.setItem('yk_chess_set', JSON.stringify(SET)); } catch (e) {} }
  function applyTheme() {
    const t = THEMES[SET.theme] || THEMES.green;
    document.documentElement.style.setProperty('--sq-l', t[0]);
    document.documentElement.style.setProperty('--sq-d', t[1]);
  }
  applyTheme();
  const pieceUrl = (letter, color) => YKPieces.url(letter, color, SET.pieces);

  // ------------------------------------------------------------- دەنگ ---
  const Snd = (function () {
    let own = null, nb = null;
    function ac() {
      try {
        if (window.YariSound && YariSound.ctx) return YariSound.ctx();
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        own = own || new A();
        if (own.state === 'suspended') own.resume().catch(() => {});
        return own;
      } catch (e) { return null; }
    }
    const on = () => SET.sound && !(window.YariSound && YariSound.sfxOn && !YariSound.sfxOn());
    function noise(a) {
      if (nb && nb.sampleRate === a.sampleRate) return nb;
      nb = a.createBuffer(1, Math.floor(a.sampleRate * 0.2), a.sampleRate);
      const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5);
      return nb;
    }
    function tok(a, t, f, g, len) {
      const src = a.createBufferSource(); src.buffer = noise(a);
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.4;
      const gn = a.createGain(); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + len);
      src.connect(bp); bp.connect(gn); gn.connect(a.destination); src.start(t); src.stop(t + len + 0.02);
      const o = a.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f / 7, t); o.frequency.exponentialRampToValueAtTime(f / 14, t + len);
      const og = a.createGain(); og.gain.setValueAtTime(g * 0.7, t); og.gain.exponentialRampToValueAtTime(0.0008, t + len * 0.9);
      o.connect(og); og.connect(a.destination); o.start(t); o.stop(t + len);
    }
    function tone(a, t, f, g, len, type) {
      const o = a.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      const gn = a.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g, t + 0.012); gn.gain.exponentialRampToValueAtTime(0.0008, t + len);
      o.connect(gn); gn.connect(a.destination); o.start(t); o.stop(t + len + 0.02);
    }
    function play(name) {
      if (!on()) return;
      const a = ac();
      if (!a) return;
      const t = a.currentTime + 0.005;
      switch (name) {
        case 'move': tok(a, t, 1500, 0.55, 0.085); break;
        case 'capture': tok(a, t, 2300, 0.75, 0.07); tok(a, t + 0.014, 950, 0.6, 0.11); break;
        case 'castle': tok(a, t, 1450, 0.5, 0.08); tok(a, t + 0.1, 1300, 0.5, 0.08); break;
        case 'check': tone(a, t, 880, 0.16, 0.14); tone(a, t + 0.09, 1175, 0.14, 0.2); tok(a, t, 1500, 0.4, 0.08); break;
        case 'promote': tone(a, t, 660, 0.12, 0.12); tone(a, t + 0.08, 880, 0.12, 0.12); tone(a, t + 0.16, 1320, 0.12, 0.22); break;
        case 'start': tone(a, t, 523, 0.13, 0.2); tone(a, t + 0.13, 784, 0.13, 0.32); break;
        case 'win': tone(a, t, 523, 0.13, 0.25); tone(a, t + 0.12, 659, 0.13, 0.25); tone(a, t + 0.24, 784, 0.15, 0.45); break;
        case 'lose': tone(a, t, 440, 0.12, 0.25); tone(a, t + 0.16, 349, 0.13, 0.45); break;
        case 'draw': tone(a, t, 523, 0.11, 0.22); tone(a, t + 0.16, 523, 0.11, 0.3); break;
        case 'low': tone(a, t, 1046, 0.07, 0.06); break;
        case 'illegal': tone(a, t, 150, 0.12, 0.14, 'square'); break;
        case 'premove': tok(a, t, 1800, 0.25, 0.05); break;
        case 'notify': tone(a, t, 988, 0.1, 0.12); tone(a, t + 0.1, 1318, 0.1, 0.18); break;
        default: break;
      }
    }
    return { play };
  })();

  function toast(msg, ms) {
    const t = $('chToast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('on'), ms || 2400);
  }

  // ------------------------------------------------------------ تەختە ---
  // تەختەکە تەنها پیشاندان و دەستلێدان دەکات؛ یاساکان لە بەشی یاری دان
  const V = {
    el: null, flipped: false, pcs: new Map(), b: null, sel: -1, targets: [], last: null, check: -1, pre: null,
    marks: new Set(), arrows: [], hint: null, hover: -1, drag: null, ctrl: null, promo: null, review: false
  };
  const sqColor = (s) => (((s >> 4) + (s & 7)) & 1) ? 'd' : 'l';
  function dpos(s) { const r = s >> 4, f = s & 7; return V.flipped ? [7 - r, 7 - f] : [r, f]; }
  function sqAt(clientX, clientY) {
    const rc = V.el.getBoundingClientRect();
    const x = (clientX - rc.left) / rc.width, y = (clientY - rc.top) / rc.height;
    if (x < 0 || y < 0 || x >= 1 || y >= 1) return -1;
    let dc = Math.floor(x * 8), dr = Math.floor(y * 8);
    if (V.flipped) { dc = 7 - dc; dr = 7 - dr; }
    return dr * 16 + dc;
  }
  const tf = (s) => { const [r, f] = dpos(s); return `translate(${f * 100}%, ${r * 100}%)`; };
  const codeOf = (p) => ((p & WHITE) ? 'w' : 'b') + C.LETTER[p & 7];

  function boardInit(el, ctrl) {
    V.el = el;
    V.ctrl = ctrl;
    el.innerHTML = '<div class="coords"></div><div class="hls"></div><div class="pcs"></div><svg class="arrows" viewBox="0 0 800 800"><defs><marker id="ahO" markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 Z" fill="rgba(255,170,0,0.85)"/></marker><marker id="ahG" markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 Z" fill="rgba(21,120,27,0.8)"/></marker></defs><g></g></svg>';
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    drawCoords();
  }

  function drawCoords() {
    const box = V.el.querySelector('.coords');
    if (!SET.coords) { box.innerHTML = ''; return; }
    let h = '';
    for (let i = 0; i < 8; i++) {
      const file = V.flipped ? 'hgfedcba'[i] : 'abcdefgh'[i];
      const rank = V.flipped ? i + 1 : 8 - i;
      // پیتی ستوونەکان لە ڕیزی خوارەوە، ژمارەی ڕیزەکان لە ستوونی چەپ
      const fileSq = V.flipped ? (0 * 16 + (7 - i)) : (7 * 16 + i);
      const rankSq = V.flipped ? ((7 - i) * 16 + 7) : (i * 16);
      const cf = sqColor(fileSq) === 'l' ? 'var(--sq-d)' : 'var(--sq-l)';
      const cr = sqColor(rankSq) === 'l' ? 'var(--sq-d)' : 'var(--sq-l)';
      h += `<span class="co f" style="left:calc(${(i + 1) * 12.5}% - 9px);color:${cf}">${file}</span>`;
      h += `<span class="co r" style="top:calc(${i * 12.5}% + 3px);left:3px;color:${cr}">${rank}</span>`;
    }
    box.innerHTML = h;
  }

  function setFlip(f) {
    if (V.flipped === f) return;
    V.flipped = f;
    V.pcs.forEach((o, s) => { o.el.classList.add('instant'); o.el.style.transform = tf(s); });
    requestAnimationFrame(() => V.pcs.forEach((o) => o.el.classList.remove('instant')));
    drawCoords();
    renderMarks();
    renderArrows();
  }

  // پیشاندانی پارچەکان: تەنها ئەو پارچانەی گۆڕاون دەجووڵێن
  function renderPieces(b, hint, instant) {
    V.b = b;
    const layer = V.el.querySelector('.pcs');
    const want = [];
    for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } if (b[s]) want.push([s, codeOf(b[s])]); }
    const old = new Map(V.pcs);
    const next = new Map();
    const pending = [];
    want.forEach(([s, code]) => {
      const o = old.get(s);
      if (o && o.code === code) { next.set(s, o); old.delete(s); } else pending.push([s, code]);
    });
    const leftover = [];
    pending.forEach(([s, code]) => {
      let fromSq = -1;
      if (hint && hint.to === s && old.has(hint.from) && old.get(hint.from).code === code) fromSq = hint.from;
      if (fromSq < 0) {
        let best = 99;
        old.forEach((o, os) => {
          if (o.code !== code) return;
          const d = Math.abs((os >> 4) - (s >> 4)) + Math.abs((os & 7) - (s & 7));
          if (d < best) { best = d; fromSq = os; }
        });
      }
      if (fromSq >= 0) {
        const o = old.get(fromSq);
        old.delete(fromSq);
        if (instant) o.el.classList.add('instant');
        o.el.style.transform = tf(s);
        o.el.style.zIndex = 3;
        setTimeout(() => { o.el.style.zIndex = ''; o.el.classList.remove('instant'); }, 200);
        next.set(s, o);
      } else leftover.push([s, code]);
    });
    leftover.forEach(([s, code]) => {
      const el = document.createElement('div');
      el.className = 'pc' + (instant ? '' : ' fade');
      el.style.backgroundImage = pieceUrl(code[1], code[0]);
      el.style.transform = tf(s);
      layer.appendChild(el);
      if (!instant) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('fade')));
      next.set(s, { el, code });
    });
    old.forEach((o) => {
      if (instant) o.el.remove();
      else { o.el.classList.add('fade'); setTimeout(() => o.el.remove(), 180); }
    });
    V.pcs = next;
  }
  function refreshPieceImages() {
    V.pcs.forEach((o) => { o.el.style.backgroundImage = pieceUrl(o.code[1], o.code[0]); });
  }

  function renderMarks() {
    const box = V.el.querySelector('.hls');
    const parts = [];
    const add = (s, cls) => { const [r, f] = dpos(s); parts.push(`<div class="h ${cls}" style="left:${f * 12.5}%;top:${r * 12.5}%"></div>`); };
    if (V.last && SET.lastHl) { add(V.last[0], 'last'); add(V.last[1], 'last'); }
    V.marks.forEach((s) => add(s, 'mark'));
    if (V.pre) { add(V.pre.from, 'pre'); add(V.pre.to, 'pre'); }
    if (V.check >= 0) add(V.check, 'chk');
    if (V.sel >= 0) add(V.sel, 'sel');
    if (SET.dots) V.targets.forEach((t) => add(t.to, t.cap ? 'ring' : 'dot'));
    if (V.hover >= 0 && V.drag && V.drag.active) add(V.hover, 'hov');
    box.innerHTML = parts.join('');
  }

  function arrowPath(a) {
    const c = (s) => { const [r, f] = dpos(s); return [f * 100 + 50, r * 100 + 50]; };
    const [x1, y1] = c(a.from), [x2, y2] = c(a.to);
    const dx = Math.abs((a.to & 7) - (a.from & 7)), dy = Math.abs((a.to >> 4) - (a.from >> 4));
    const shorten = (xa, ya, xb, yb, k) => { const L = Math.hypot(xb - xa, yb - ya) || 1; return [xb - (xb - xa) / L * k, yb - (yb - ya) / L * k]; };
    if ((dx === 1 && dy === 2) || (dx === 2 && dy === 1)) {
      // تیری ئەسپ بە شێوەی L
      const mx = dy === 2 ? x1 : x2, my = dy === 2 ? y2 : y1;
      const [ex, ey] = shorten(mx, my, x2, y2, 34);
      return `M${x1} ${y1} L${mx} ${my} L${ex} ${ey}`;
    }
    const [sx, sy] = shorten(x2, y2, x1, y1, -22);
    const [ex, ey] = shorten(x1, y1, x2, y2, 34);
    return `M${sx} ${sy} L${ex} ${ey}`;
  }
  function renderArrows() {
    const g = V.el.querySelector('svg.arrows g');
    const list = V.arrows.slice();
    if (V.hint) list.push(Object.assign({ green: true }, V.hint));
    g.innerHTML = list.map((a) => `<path d="${arrowPath(a)}" fill="none" stroke="${a.green ? 'rgba(21,120,27,0.8)' : 'rgba(255,170,0,0.85)'}" stroke-width="18" stroke-linejoin="round" marker-end="url(#${a.green ? 'ahG' : 'ahO'})"/>`).join('');
  }
  function clearUserMarks() {
    if (!V.marks.size && !V.arrows.length) return;
    V.marks.clear(); V.arrows = [];
    renderMarks(); renderArrows();
  }

  function select(s) {
    V.sel = s;
    V.targets = s >= 0 ? V.ctrl.targets(s) : [];
    renderMarks();
  }

  // ------------------------------------------------------------ دەستلێدان ---
  function onDown(e) {
    if (V.promo) return;
    const s = sqAt(e.clientX, e.clientY);
    if (s < 0) return;
    if (e.button === 2) { V.rdown = s; return; }
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    clearUserMarks();
    e.preventDefault();
    if (V.sel >= 0 && V.targets.some((t) => t.to === s)) {
      const from = V.sel;
      select(-1);
      V.ctrl.move(from, s, false);
      return;
    }
    if (V.b && V.b[s] && V.ctrl.movable(s)) {
      const was = V.sel === s;
      select(s);
      const o = V.pcs.get(s);
      V.drag = { s, el: o && o.el, x0: e.clientX, y0: e.clientY, active: false, was, touch: e.pointerType === 'touch', id: e.pointerId };
      return;
    }
    if (V.sel >= 0) { select(-1); V.ctrl.cancelPremove && V.ctrl.cancelPremove(); }
    else if (V.pre) V.ctrl.cancelPremove && V.ctrl.cancelPremove();
  }
  function onMove(e) {
    const d = V.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
      d.active = true;
      if (d.el) d.el.classList.add('drag');
    }
    e.preventDefault();
    const rc = V.el.getBoundingClientRect();
    const sq = rc.width / 8;
    const lift = d.touch ? sq * 0.45 : 0;
    if (d.el) d.el.style.transform = `translate(${e.clientX - rc.left - sq / 2}px, ${e.clientY - rc.top - sq / 2 - lift}px) scale(${d.touch ? 1.35 : 1.06})`;
    const hv = sqAt(e.clientX, e.clientY - lift);
    if (hv !== V.hover) { V.hover = hv; renderMarks(); }
  }
  function onUp(e) {
    if (e.button === 2 && V.rdown != null) {
      const s = sqAt(e.clientX, e.clientY);
      const from = V.rdown;
      V.rdown = null;
      if (s < 0) return;
      if (s === from) { if (V.marks.has(s)) V.marks.delete(s); else V.marks.add(s); renderMarks(); }
      else {
        const i = V.arrows.findIndex((a) => a.from === from && a.to === s);
        if (i >= 0) V.arrows.splice(i, 1); else V.arrows.push({ from, to: s });
        renderArrows();
      }
      return;
    }
    const d = V.drag;
    if (!d || (e.pointerId !== d.id && e.type !== 'pointercancel')) return;
    V.drag = null;
    V.hover = -1;
    if (d.active) {
      if (d.el) d.el.classList.remove('drag');
      const rc = V.el.getBoundingClientRect();
      const lift = d.touch ? rc.width / 8 * 0.45 : 0;
      const s = sqAt(e.clientX, e.clientY - lift);
      if (s >= 0 && s !== d.s && V.targets.some((t) => t.to === s)) {
        if (d.el) { d.el.classList.add('instant'); d.el.style.transform = tf(s); }
        select(-1);
        V.ctrl.move(d.s, s, true);
        return;
      }
      if (d.el) d.el.style.transform = tf(d.s);
      renderMarks();
      return;
    }
    if (d.was) select(-1);
  }

  // پەنجەرەی هەڵبژاردنی پارچە بۆ سەربازی گەیشتوو
  function askPromotion(to, color) {
    return new Promise((res) => {
      const [r, f] = dpos(to);
      const down = r === 0;
      const box = document.createElement('div');
      box.className = 'promo';
      box.style.left = (f * 12.5) + '%';
      if (down) box.style.top = '0'; else box.style.bottom = '0';
      // لە لای لێوارەوە: شاژن نزیکترین دوگمەیە
      const items = ['q', 'n', 'r', 'b'].map((l) => `<button type="button" data-l="${l}" aria-label="${l}"></button>`);
      items.push('<button type="button" class="x" data-l="">✕</button>');
      box.innerHTML = (down ? items : items.reverse()).join('');
      box.querySelectorAll('button[data-l]').forEach((b) => { if (b.dataset.l) b.style.backgroundImage = pieceUrl(b.dataset.l, color); });
      const bg = document.createElement('div');
      bg.className = 'promo-bg';
      V.el.appendChild(bg);
      V.el.appendChild(box);
      V.promo = true;
      const done = (l) => { box.remove(); bg.remove(); V.promo = null; res(l || null); };
      box.addEventListener('pointerdown', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (b) done(b.dataset.l); });
      bg.addEventListener('pointerdown', (e) => { e.stopPropagation(); done(null); });
    });
  }

  // ------------------------------------------------------------ داتا ---
  const TCS = [['bullet', 60, 0], ['bullet', 60, 1], ['bullet', 120, 1], ['blitz', 180, 0], ['blitz', 180, 2], ['blitz', 300, 0], ['rapid', 600, 0], ['rapid', 600, 5], ['rapid', 900, 10]];
  const CATS = { bullet: ['گوللە', 'fa-bolt', 'Bullet'], blitz: ['بلیتز', 'fa-fire', 'Blitz'], rapid: ['ڕاپید', 'fa-stopwatch', 'Rapid'] };
  const tcLabel = (tc) => `${tc[1] / 60} | ${tc[2]}`;
  const tcId = (tc) => `${tc[1]}_${tc[2]}`;
  const BOTS = [
    { lv: 1, name: 'ئارام', r: 400, color: '#7cb342', icon: 'fa-seedling', bio: 'تازە فێری شەترەنج بووە و زۆر جار پارچە بە خۆڕایی دەدات.' },
    { lv: 2, name: 'شیلان', r: 800, color: '#26a69a', icon: 'fa-chess-pawn', bio: 'یاساکان باش دەزانێت، بەڵام هێشتا هەڵەی گەورە دەکات.' },
    { lv: 3, name: 'کاروان', r: 1200, color: '#3f8ed8', icon: 'fa-chess-knight', bio: 'یاریزانێکی ناوەندە و تەڵە ئاسانەکان دەبینێت.' },
    { lv: 4, name: 'ڕێزان', r: 1600, color: '#7e57c2', icon: 'fa-chess-bishop', bio: 'بە وردی بیر دەکاتەوە و کەم هەڵە دەکات.' },
    { lv: 5, name: 'دڵشاد', r: 2000, color: '#e07a1f', icon: 'fa-chess-rook', bio: 'یاریزانێکی بەهێزە؛ هەر هەڵەیەکت سزا دەدات.' },
    { lv: 6, name: 'شاسوار', r: 2200, color: '#c62828', icon: 'fa-chess-king', bio: 'بەهێزترین کۆمپیوتەری یاری کوردییە. ئامادەیت؟' }
  ];
  const REASONS = {
    mate: 'بە کش و مات', resign: 'بە خۆبەدەستەوەدان', timeout: 'کاتەکەی تەواو بوو', abandon: 'ڕکابەر یارییەکەی جێهێشت',
    stalemate: 'پات — هیچ جووڵەیەکی یاسایی نەما', repetition: 'دووبارەبوونەوەی هەمان دۆخ سێ جار', fifty: 'یاسای ٥٠ جووڵە',
    material: 'پارچەی پێویست بۆ کش و مات نەماوە', agreement: 'بە ڕێککەوتن', tmaterial: 'کات تەواو بوو، بەڵام ڕکابەر پارچەی کش و ماتی نییە',
    aborted: 'یارییەکە هەڵوەشایەوە پێش دەستپێکردن'
  };
  const PV = { p: 1, n: 3, b: 3, r: 5, q: 9 };

  function me() {
    return {
      uid: localStorage.getItem('yk_player_uid') || '',
      name: localStorage.getItem('yk_player_name') || 'یاریزان',
      avatar: localStorage.getItem('yk_player_avatar') || 'images.png/controller.png'
    };
  }

  // ------------------------------------------------------------ یاری ---
  const G = {
    mode: '', pos: C.create(), moves: [], sans: [], my: 'w', view: -1, over: null, players: { w: {}, b: {} },
    timed: false, tc: null, rated: false, bot: null, botBusy: false, botReq: 0, premove: null, hintBusy: false, started: 0
  };
  const turn = () => (G.pos.side === WHITE ? 'w' : 'b');
  const isLive = () => G.view === -1 || G.view === G.moves.length;
  const myTurn = () => !G.over && turn() === G.my && (G.mode !== 'online' || ON.canMove());

  function posAt(ply) {
    const p = C.create();
    for (let i = 0; i < ply; i++) C.play(p, C.fromUci(p, G.moves[i]));
    return p;
  }
  function viewPos() { return isLive() ? G.pos : posAt(G.view); }

  // دەستلێدانی یاریزان (بۆ تەختە)
  const ctrl = {
    movable(s) {
      if (!isLive() || G.over || !G.mode) return false;
      const p = G.pos.b[s];
      if (!p) return false;
      const col = (p & WHITE) ? 'w' : 'b';
      if (col !== G.my) return false;
      return myTurn() || (SET.premove && G.mode !== 'review');
    },
    targets(s) {
      if (myTurn()) {
        const seen = new Set();
        return C.legal(G.pos).filter((m) => C.mFrom(m) === s).map((m) => ({ to: C.mTo(m), cap: !!(C.mFlags(m) & C.F_CAP) })).filter((t) => (seen.has(t.to) ? false : seen.add(t.to)));
      }
      // Premove: هەموو ئەو خانانەی پارچەکە دەتوانێت بیگاتێ
      const p = C.create(C.fen(G.pos));
      C.makeNull(p);
      const seen = new Set();
      return C.gen(p, []).filter((m) => C.mFrom(m) === s).map((m) => ({ to: C.mTo(m), cap: false })).filter((t) => (seen.has(t.to) ? false : seen.add(t.to)));
    },
    async move(from, to, dragged) {
      if (!myTurn()) {
        G.premove = { from, to };
        V.pre = G.premove;
        Snd.play('premove');
        renderBoard(null, true);
        return;
      }
      const cands = C.legal(G.pos).filter((m) => C.mFrom(m) === from && C.mTo(m) === to);
      if (!cands.length) { Snd.play('illegal'); renderBoard(null, true); return; }
      let m = cands[0];
      if (cands.length > 1) {
        const l = SET.autoQueen ? 'q' : await askPromotion(to, G.my);
        if (!l) { renderBoard(null, true); return; }
        m = cands.find((x) => C.LETTER[C.mPromo(x)] === l) || cands[0];
      }
      playMove(m, { by: 'me', instant: dragged });
    },
    cancelPremove() { if (G.premove) { G.premove = null; V.pre = null; renderMarks(); } }
  };

  function playMove(m, opts) {
    opts = opts || {};
    const L = C.legal(G.pos);
    const san = C.san(G.pos, m, L);
    const fl = C.mFlags(m);
    C.play(G.pos, m);
    G.moves.push(C.uci(m));
    G.sans.push(san);
    G.view = -1;
    V.last = [C.mFrom(m), C.mTo(m)];
    V.hint = null;
    const st = C.status(G.pos);
    if (/#|\+/.test(san)) Snd.play('check');
    else if (fl & C.F_PROMO) Snd.play('promote');
    else if (fl & C.F_CASTLE) Snd.play('castle');
    else if (fl & C.F_CAP) Snd.play('capture');
    else Snd.play('move');
    renderBoard({ from: C.mFrom(m), to: C.mTo(m) }, !!opts.instant);
    renderMoves();
    renderStrips();
    renderActs();
    if (G.mode === 'bot') saveBot();
    if (opts.by === 'me' && (G.mode === 'online' || G.mode === 'friend')) ON.send(C.uci(m), st);
    if (st.over && G.mode === 'bot') return finish({ winner: st.winner, reason: st.reason });
    if (st.over) return;
    if (G.mode === 'bot' && turn() !== G.my) botThink();
    if (opts.by !== 'me') tryPremove();
  }

  function tryPremove() {
    const pm = G.premove;
    if (!pm) return;
    G.premove = null; V.pre = null;
    if (!myTurn()) { renderMarks(); return; }
    const cands = C.legal(G.pos).filter((m) => C.mFrom(m) === pm.from && C.mTo(m) === pm.to);
    if (!cands.length) { renderMarks(); return; }
    const m = cands.find((x) => C.mPromo(x) === C.Q) || cands[0];
    setTimeout(() => { if (myTurn() && G.pos.b[pm.from]) playMove(m, { by: 'me' }); }, 30);
  }

  // ------------------------------------------------------------ پیشاندان ---
  function renderBoard(hint, instant) {
    const p = viewPos();
    renderPieces(p.b, hint, instant);
    const chk = C.inCheck(p, p.side);
    V.check = chk ? (p.side === WHITE ? p.kw : p.kb) : -1;
    if (!isLive()) {
      const u = G.moves[G.view - 1];
      V.last = u ? [C.sqFrom(u.slice(0, 2)), C.sqFrom(u.slice(2, 4))] : null;
    } else {
      const u = G.moves[G.moves.length - 1];
      V.last = u ? [C.sqFrom(u.slice(0, 2)), C.sqFrom(u.slice(2, 4))] : null;
    }
    V.el.classList.toggle('review', !isLive());
    if (V.sel >= 0 && !ctrl.movable(V.sel)) { V.sel = -1; V.targets = []; }
    renderMarks();
    renderArrows();
  }

  function figCss() {
    let st = $('chFigCss');
    if (!st) { st = document.createElement('style'); st.id = 'chFigCss'; document.head.appendChild(st); }
    let css = '';
    ['w', 'b'].forEach((c) => ['k', 'q', 'r', 'b', 'n', 'p'].forEach((l) => { css += `.f-${c}${l}{background-image:${pieceUrl(l, c)}}`; }));
    st.textContent = css;
  }

  function renderMoves() {
    const box = $('moveList');
    let h = '';
    const cur = isLive() ? G.sans.length : G.view;
    G.sans.forEach((san, i) => {
      if (i % 2 === 0) h += `<span class="mn">${i / 2 + 1}.</span>`;
      const c = i % 2 === 0 ? 'w' : 'b';
      const fig = san.match(/^[KQRBN]/);
      const body = fig ? `<i class="fig f-${c}${fig[0].toLowerCase()}"></i>${esc(san.slice(1))}` : esc(san);
      h += `<button class="mv${i + 1 === cur ? ' cur' : ''}" data-ply="${i + 1}">${body}</button>`;
    });
    if (G.over && G.over.reason !== 'aborted') h += `<span class="res">${G.over.winner === 'w' ? '1-0' : G.over.winner === 'b' ? '0-1' : '½-½'}</span>`;
    box.innerHTML = h;
    const c = box.querySelector('.mv.cur');
    if (c) c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    else box.scrollLeft = box.scrollWidth;
  }

  function capturedFor(p) {
    const count = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const x = p.b[s];
      if (!x || (x & 7) === C.K) continue;
      count[(x & WHITE) ? 'w' : 'b'][C.LETTER[x & 7]]++;
    }
    const init = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    const out = {};
    let mat = { w: 0, b: 0 };
    ['w', 'b'].forEach((c) => { Object.keys(PV).forEach((l) => { mat[c] += count[c][l] * PV[l]; }); });
    ['w', 'b'].forEach((c) => {
      const opp = c === 'w' ? 'b' : 'w';
      let h = '';
      ['p', 'n', 'b', 'r', 'q'].forEach((l, gi) => {
        const n = Math.max(0, init[l] - count[opp][l]);
        for (let i = 0; i < n; i++) h += `<i class="f-${opp}${l}${i === 0 && gi > 0 && h ? ' gap' : ''}"></i>`;
      });
      const adv = mat[c] - mat[opp];
      out[c] = h + (adv > 0 ? `<em>+${adv}</em>` : '');
    });
    return out;
  }

  function avatarHtml(pl) {
    if (pl.bot) return { style: `background:${pl.color}`, html: `<i class="fa-solid ${pl.icon}"></i>` };
    const src = pl.avatar || 'images.png/controller.png';
    return { style: `background-image:url("${String(src).replace(/"/g, '%22')}")`, html: '' };
  }
  function renderStrips() {
    const bottom = V.flipped ? 'b' : 'w', top = bottom === 'w' ? 'b' : 'w';
    const cap = capturedFor(viewPos());
    [['Top', top], ['Bot', bottom]].forEach(([k, c]) => {
      const pl = G.players[c] || {};
      const av = $('av' + k);
      const a = avatarHtml(pl);
      av.setAttribute('style', a.style);
      av.innerHTML = a.html;
      $('nm' + k).textContent = pl.name || (c === 'w' ? 'سپی' : 'ڕەش');
      $('rt' + k).textContent = pl.r ? `(${pl.r})` : '';
      $('cap' + k).innerHTML = cap[c];
    });
    const th = $('thTop');
    if (th) th.classList.toggle('on', G.mode === 'bot' && G.botBusy && G.players[top].bot);
    renderClocks();
  }

  function fmtClock(ms) {
    ms = Math.max(0, ms);
    if (ms < 10000) { const s = Math.floor(ms / 1000), d = Math.floor((ms % 1000) / 100); return `0:0${s}.${d}`; }
    const t = Math.ceil(ms / 1000);
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  }
  let lowBeep = { w: 0, b: 0 };
  function renderClocks() {
    const bottom = V.flipped ? 'b' : 'w', top = bottom === 'w' ? 'b' : 'w';
    [['clTop', top], ['clBot', bottom]].forEach(([id, c]) => {
      const el = $(id);
      if (!G.timed) { el.classList.add('hidden'); return; }
      el.classList.remove('hidden');
      const ms = ON.remaining(c);
      const active = !G.over && turn() === c && ON.clockRunning();
      el.innerHTML = (active ? '<i class="fa-regular fa-clock"></i>' : '') + fmtClock(ms);
      el.classList.toggle('on', active);
      const low = ms < Math.min(20000, (G.tc ? G.tc[1] * 1000 : 60000) * 0.1 + 1);
      el.classList.toggle('low', low);
      if (active && c === G.my && ms < 10000 && ms > 0) {
        const sec = Math.ceil(ms / 1000);
        if (sec !== lowBeep[c]) { lowBeep[c] = sec; Snd.play('low'); }
      }
    });
  }
  setInterval(() => { if (G.mode && G.timed && $('scGame').classList.contains('on')) { renderClocks(); ON.tick(); } }, 100);

  function actBtn(icon, label, act, opts) {
    opts = opts || {};
    return `<button type="button" onclick="YKChess.${act}" ${opts.dis ? 'disabled' : ''} class="${opts.hot ? 'hot' : ''}" aria-label="${esc(label)}" title="${esc(label)}"><i class="fa-solid ${icon}"></i>${opts.text ? `<small>${esc(label)}</small>` : ''}</button>`;
  }
  function renderActs() {
    const nav = actBtn('fa-chevron-left', 'جووڵەی پێشوو', 'step(-1)', { dis: !G.moves.length || G.view === 0 }) + actBtn('fa-chevron-right', 'جووڵەی دواتر', 'step(1)', { dis: isLive() });
    let h = '';
    if (G.over) {
      h = actBtn('fa-plus', 'یاریی نوێ', 'again()', { text: true, hot: true }) + (G.mode === 'online' ? actBtn('fa-rotate', 'دووبارە', 'rematch()', { text: true }) : '');
    } else if (G.mode === 'bot') {
      h = actBtn('fa-flag', 'وازهێنان', 'resign()') + actBtn('fa-lightbulb', 'یارمەتی', 'hint()', { dis: !myTurn() || G.hintBusy }) + actBtn('fa-rotate-left', 'گەڕانەوەی جووڵە', 'takeback()', { dis: G.moves.length < (G.my === 'w' ? 1 : 2) });
    } else {
      const early = ON.canAbort();
      h = (early ? actBtn('fa-xmark', 'هەڵوەشاندنەوە', 'abort()', { text: true }) : actBtn('fa-flag', 'خۆبەدەستەوەدان', 'resign()', { text: true })) + actBtn('fa-handshake', 'داوای یەکسانبوون', 'offerDraw()', { dis: early });
    }
    $('gActs').innerHTML = h + `<span style="display:flex;gap:6px;flex:2;direction:ltr">${nav}</span>`;
  }

  function renderAll(hint, instant) {
    renderBoard(hint, instant);
    renderMoves();
    renderStrips();
    renderActs();
  }

  function step(d) {
    if (!G.moves.length) return;
    let v = isLive() ? G.moves.length : G.view;
    v = Math.max(0, Math.min(G.moves.length, v + d));
    G.view = v === G.moves.length ? -1 : v;
    V.sel = -1; V.targets = [];
    renderBoard(null, false);
    renderMoves();
    renderStrips();
    renderActs();
    if (d > 0 && v > 0) {
      const san = G.sans[v - 1] || '';
      Snd.play(/[+#]/.test(san) ? 'check' : san.includes('x') ? 'capture' : 'move');
    }
  }

  // ------------------------------------------------------------ کۆمپیوتەر ---
  let worker = null;
  const waiters = {};
  let localAI = null, aiSeq = 0;
  function aiThink(req) {
    return new Promise((res) => {
      const id = ++aiSeq;
      req.id = id;
      if (!worker && !localAI) {
        try {
          const src = `${YKChessCore.toString()}\n${YKChessAI.toString()}\nconst __C = YKChessCore(); const __AI = YKChessAI(__C);\nself.onmessage = function (e) { var r = __AI.think(e.data); r.id = e.data.id; self.postMessage(r); };`;
          worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'application/javascript' })));
          worker.onmessage = (e) => { const w = waiters[e.data.id]; delete waiters[e.data.id]; if (w) w(e.data); };
          worker.onerror = () => { worker = null; localAI = YKChessAI(C); };
        } catch (e) { worker = null; localAI = YKChessAI(C); }
      }
      if (worker) { waiters[id] = res; worker.postMessage(req); }
      else setTimeout(() => { const r = localAI.think(req); r.id = id; res(r); }, 20);
    });
  }

  async function botThink() {
    if (G.over || G.mode !== 'bot') return;
    G.botBusy = true;
    renderStrips();
    const t0 = Date.now();
    const gen = ++G.botReq;
    const r = await aiThink({ moves: G.moves.slice(), level: G.bot.lv });
    if (gen !== G.botReq || G.over || G.mode !== 'bot' || turn() === G.my) return;
    // کۆمپیوتەری لاواز وەک مرۆڤ کەمێک بیر دەکاتەوە
    const minDelay = G.bot.lv <= 3 ? 500 + Math.random() * 900 : 250;
    const wait = Math.max(0, minDelay - (Date.now() - t0));
    setTimeout(() => {
      if (gen !== G.botReq || G.over || G.mode !== 'bot' || turn() === G.my) return;
      G.botBusy = false;
      const m = C.fromUci(G.pos, r.move);
      if (m) playMove(m, { by: 'bot' }); else renderStrips();
    }, wait);
  }

  function saveBot() {
    try {
      if (G.over) localStorage.removeItem('yk_chess_bot');
      else localStorage.setItem('yk_chess_bot', JSON.stringify({ lv: G.bot.lv, my: G.my, moves: G.moves, ts: Date.now() }));
    } catch (e) {}
  }

  function startBotGame(lv, color, moves) {
    const bot = BOTS.find((b) => b.lv === lv) || BOTS[2];
    const my = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    const mine = me();
    newGame({
      mode: 'bot', my, timed: false, rated: false,
      players: { [my]: { name: mine.name, avatar: mine.avatar }, [my === 'w' ? 'b' : 'w']: { name: bot.name, r: bot.r, bot: true, color: bot.color, icon: bot.icon } },
      title: `${bot.name} <small class="num">(${bot.r})</small>`
    });
    G.bot = bot;
    if (moves && moves.length) {
      moves.forEach((u) => { const m = C.fromUci(G.pos, u); if (m) { G.sans.push(C.san(G.pos, m)); C.play(G.pos, m); G.moves.push(u); } });
      renderAll(null, true);
    }
    saveBot();
    if (turn() !== G.my) botThink();
  }

  async function hint() {
    if (G.mode !== 'bot' || !myTurn() || G.hintBusy) return;
    G.hintBusy = true;
    renderActs();
    const r = await aiThink({ moves: G.moves.slice(), level: 'hint' });
    G.hintBusy = false;
    if (r && r.move && myTurn()) {
      V.hint = { from: C.sqFrom(r.move.slice(0, 2)), to: C.sqFrom(r.move.slice(2, 4)) };
      renderArrows();
    }
    renderActs();
  }

  function takeback() {
    if (G.mode !== 'bot' || G.over) return;
    G.botReq++;
    G.botBusy = false;
    let n = turn() === G.my ? 2 : 1;
    if (G.moves.length < n) n = G.moves.length;
    if (turn() === G.my && G.moves.length - n === 0 && G.my === 'b') n = Math.max(0, n - 1);
    for (let i = 0; i < n; i++) { C.takeback(G.pos); G.moves.pop(); G.sans.pop(); }
    G.view = -1;
    V.hint = null;
    saveBot();
    renderAll(null, false);
    if (turn() !== G.my) botThink();
  }

  // ------------------------------------------------------------ دەستپێک و کۆتایی ---
  function newGame(o) {
    G.mode = o.mode;
    G.pos = C.create();
    G.moves = []; G.sans = []; G.view = -1; G.over = null; G.premove = null; G.botBusy = false; G.botReq++; G.hintBusy = false;
    G.my = o.my; G.players = o.players; G.timed = !!o.timed; G.tc = o.tc || null; G.rated = !!o.rated; G.started = Date.now();
    V.pre = null; V.hint = null; V.sel = -1; V.targets = []; V.marks.clear(); V.arrows = [];
    $('gTitle').innerHTML = o.title || 'شەترەنج';
    show('scGame');
    if (!V.el) boardInit($('cbBoard'), ctrl);
    setFlip(G.my === 'b');
    figCss();
    renderAll(null, true);
    Snd.play('start');
  }

  function finish(res) {
    if (G.over) return;
    G.over = res;
    G.premove = null; V.pre = null; V.sel = -1; V.targets = [];
    G.botBusy = false;
    if (G.mode === 'bot') saveBot();
    const mine = res.winner === G.my, draw = !res.winner;
    Snd.play(res.reason === 'aborted' ? 'notify' : draw ? 'draw' : mine ? 'win' : 'lose');
    renderAll(null, false);
    setTimeout(() => showResult(), res.reason === 'mate' ? 900 : 500);
  }

  function showResult() {
    const res = G.over;
    if (!res) return;
    const mine = res.winner === G.my, draw = !res.winner;
    $('resTitle').textContent = res.reason === 'aborted' ? 'هەڵوەشایەوە' : draw ? 'یەکسان' : mine ? 'بردتەوە!' : 'دۆڕاندت';
    $('resTitle').style.color = res.reason === 'aborted' || draw ? 'var(--text)' : mine ? 'var(--green)' : 'var(--text)';
    $('resSub').textContent = REASONS[res.reason] || '';
    const pl = (c) => {
      const p = G.players[c] || {};
      const a = avatarHtml(p);
      const d = res.deltas && res.deltas[c] != null ? res.deltas[c] : null;
      return `<div class="pl ${res.winner === c ? 'win' : ''}"><div class="av" style="${esc(a.style)}">${a.html}</div><b>${esc(p.name || '')}</b><small class="num">${p.r ? (res.newR && res.newR[c] ? res.newR[c] : p.r) : ''} ${d != null ? `<span class="delta ${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : ''}${d}</span>` : ''}</small></div>`;
    };
    const first = G.my === 'b' ? 'b' : 'w', second = first === 'w' ? 'b' : 'w';
    $('resVs').innerHTML = pl(first) + '<span class="x">VS</span>' + pl(second);
    let btns = '';
    if (G.mode === 'bot') btns = `<button class="btn g" onclick="YKChess.again()"><i class="fa-solid fa-rotate"></i> یاریی نوێ</button><button class="btn s" onclick="YKChess.closeResult();YKChess.show('scBots')">گۆڕینی ئاست</button>`;
    else if (G.mode === 'online') btns = `<button class="btn g" onclick="YKChess.again()"><i class="fa-solid fa-plus"></i> یاریی نوێ</button><button class="btn s" onclick="YKChess.rematch()"><i class="fa-solid fa-rotate"></i> دووبارە</button>`;
    else btns = `<button class="btn g" onclick="YKChess.rematch()"><i class="fa-solid fa-rotate"></i> دووبارە</button><button class="btn s" onclick="YKChess.toLobby()">سەرەتا</button>`;
    $('resBtns').innerHTML = btns;
    $('chResult').classList.add('on');
  }

  function confirmDlg(title, text, ok) {
    return new Promise((res) => {
      $('cfTitle').textContent = title;
      $('cfText').textContent = text;
      $('cfOk').textContent = ok;
      const ov = $('chConfirm');
      ov.classList.add('on');
      const done = (v) => { ov.classList.remove('on'); $('cfOk').onclick = null; $('cfNo').onclick = null; res(v); };
      $('cfOk').onclick = () => done(true);
      $('cfNo').onclick = () => done(false);
    });
  }

  function show(id) {
    document.querySelectorAll('.sc').forEach((s) => s.classList.toggle('on', s.id === id));
    window.scrollTo(0, 0);
    if (id === 'scLobby') renderLobby();
    if (id === 'scBots') renderBots();
    if (id === 'scFriend') renderFriend();
  }

  // ------------------------------------------------------------ Elo ---
  const RT = { data: null, loaded: false };
  try { RT.data = JSON.parse(localStorage.getItem('yk_chess_r') || 'null'); } catch (e) {}
  const db = () => window.ykDB || (window.firebase && firebase.apps && firebase.apps.length ? firebase.database() : null);
  function myRating(cat) { return RT.data && RT.data[cat] ? RT.data[cat] : null; }
  function saveRatingsLocal() { try { localStorage.setItem('yk_chess_r', JSON.stringify(RT.data)); } catch (e) {} }
  function loadRatings() {
    const uid = me().uid, d = db();
    if (!uid || !d) return;
    d.ref('players/' + uid + '/chess').once('value').then((s) => {
      const v = s.val();
      if (v && typeof v === 'object') { RT.data = Object.assign({}, RT.data || {}, v); saveRatingsLocal(); }
      RT.loaded = true;
      if ($('scLobby').classList.contains('on')) renderLobby();
    }).catch(() => {});
  }
  // داواکردنی ئاست لە یەکەمجاردا
  let levelCb = null;
  function needLevel(cb) {
    if (RT.data && RT.data.blitz) return cb();
    levelCb = cb;
    $('chLevel').classList.add('on');
  }
  function setLevel(r) {
    $('chLevel').classList.remove('on');
    RT.data = RT.data || {};
    ['bullet', 'blitz', 'rapid'].forEach((c) => { if (!RT.data[c]) RT.data[c] = { r, g: 0, w: 0, l: 0, d: 0, peak: r }; });
    saveRatingsLocal();
    const uid = me().uid, d = db();
    if (uid && d) {
      d.ref('players/' + uid + '/chess').update(RT.data).catch(() => {});
      ['bullet', 'blitz', 'rapid'].forEach((c) => publishRating(c));
    }
    renderLobby();
    const cb = levelCb; levelCb = null;
    if (cb) cb();
  }
  function publishRating(cat) {
    const m = me(), d = db(), r = myRating(cat);
    if (!m.uid || !d || !r) return;
    const av = String(m.avatar || '');
    d.ref(`chess_ratings/${cat}/${m.uid}`).set({ r: r.r, n: m.name.slice(0, 30), a: av.length < 300 ? av : '', g: r.g || 0, ts: Date.now() }).catch(() => {});
  }
  function eloDelta(my, opp, score, games) {
    const E = 1 / (1 + Math.pow(10, (opp - my) / 400));
    const K = games < 30 ? 40 : my < 2400 ? 20 : 10;
    return Math.round(K * (score - E));
  }
  function applyRating(cat, oppR, score) {
    const cur = Object.assign({ r: 1200, g: 0, w: 0, l: 0, d: 0, peak: 1200 }, myRating(cat) || {});
    const delta = eloDelta(cur.r, oppR, score, cur.g);
    cur.r = Math.max(100, cur.r + delta);
    cur.g++;
    if (score === 1) cur.w++; else if (score === 0) cur.l++; else cur.d++;
    cur.peak = Math.max(cur.peak || 0, cur.r);
    RT.data = RT.data || {};
    RT.data[cat] = cur;
    saveRatingsLocal();
    const uid = me().uid, d = db();
    if (uid && d) { d.ref(`players/${uid}/chess/${cat}`).set(cur).catch(() => {}); publishRating(cat); }
    return { delta, r: cur.r };
  }

  // ------------------------------------------------------------ ئۆنڵاین ---
  const ON = {
    s: null, off: 0, ref: null, stCb: null, roomCb: null, presence: {}, oppOffSince: 0, claiming: false, lastOfferPly: -10, searchT: 0, searchStart: 0, beatT: 0,
    canMove() { const st = ON.s && ON.s.st; return !!st && !st.result; },
    now() { return Date.now() + ON.off; },
    // کاتی سێرڤەر بۆ lastSeen/createdAt: کاتژمێری ئامێرەکان دەکرێت چەند خولەک جیاواز بن
    ts() { return window.firebase && firebase.database && firebase.database.ServerValue ? firebase.database.ServerValue.TIMESTAMP : Date.now() + ON.off; },
    remaining(c) {
      const st = ON.s && ON.s.st;
      if (!st || !st.clock) return G.tc ? G.tc[1] * 1000 : 0;
      let t = Number(st.clock[c]) || 0;
      const n = movesOf(st).length;
      if (!st.result && n >= 2 && (n % 2 === 0 ? 'w' : 'b') === c) t -= ON.now() - st.clock.ts;
      return Math.max(0, t);
    },
    clockRunning() { const st = ON.s && ON.s.st; return !!st && !st.result && movesOf(st).length >= 2; },
    canAbort() { const st = ON.s && ON.s.st; return !!st && !st.result && movesOf(st).length < 2; }
  };
  const movesOf = (st) => (st && st.moves ? String(st.moves).split(' ').filter(Boolean) : []);
  (function serverOffset() {
    const t = setInterval(() => { const d = db(); if (!d) return; clearInterval(t); d.ref('.info/serverTimeOffset').on('value', (s) => { ON.off = Number(s.val()) || 0; }); }, 300);
  })();

  function roomPath() { return ON.s ? `rooms/${ON.s.g}/${ON.s.code}` : ''; }

  // گەڕان بەدوای ڕکابەر
  async function playOnline() {
    const tc = currentTc();
    needLevel(async () => {
      if (!window.YariOnline || !db()) { toast('پەیوەندی بە سێرڤەرەوە نییە — ئینتەرنێتەکەت بپشکنە'); return; }
      const cat = tc[0];
      $('searchSub').innerHTML = `${CATS[cat][0]} · <span class="num">${tcLabel(tc)}</span> · ${myRating(cat).r}`;
      $('chSearch').classList.add('on');
      ON.searchStart = Date.now();
      clearInterval(ON.searchT);
      ON.searchT = setInterval(() => { const s = Math.floor((Date.now() - ON.searchStart) / 1000); $('searchTime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 250);
      ON.cancelled = false;
      await findRoom(tc);
    });
  }
  async function findRoom(tc) {
    const g = 'chess_' + tcId(tc);
    try {
      const res = await YariOnline.quickMatch(g, 2, {});
      if (ON.cancelled) { YariOnline.leaveRoom(); return; }
      ON.s = { g, code: res.code, host: res.isHost, tc, rated: true, cat: tc[0], st: null, id: '' };
      await db().ref(`${roomPath()}/players/${me().uid}`).update({ cr: myRating(tc[0]).r });
      watchRoom();
    } catch (e) {
      if (!ON.cancelled) { toast('کێشەیەک لە پەیوەندی ڕوویدا، دووبارە هەوڵ بدەرەوە'); cancelSearch(); }
    }
  }
  function cancelSearch() {
    ON.cancelled = true;
    clearInterval(ON.searchT);
    $('chSearch').classList.remove('on');
    stopRoom();
    if (window.YariOnline) YariOnline.leaveRoom();
    ON.s = null;
  }

  // چاودێریی ژوور تا یاری دەست پێدەکات
  function watchRoom() {
    const ref = db().ref(roomPath());
    ON.ref = ref;
    let waitT = 0;
    ON.beatT = setInterval(() => {
      if (!ON.s) return;
      const up = { [`players/${me().uid}/lastSeen`]: ON.ts(), [`players/${me().uid}/online`]: true };
      if (!ON.s.st && ON.s.host) up.createdAt = ON.ts();
      ref.update(up).catch(() => {});
    }, 8000);
    ON.roomCb = ref.on('value', (snap) => {
      const room = snap.val();
      if (!ON.s) return;
      if (!room) {
        // ژوورەکە سڕایەوە پێش دەستپێکردن: دووبارە بگەڕێ
        if (!ON.s.st && !ON.cancelled && ON.s.g.indexOf('chess_friend') !== 0) { stopRoom(); findRoom(ON.s.tc); }
        return;
      }
      ON.presence = room.players || {};
      const list = Object.values(room.players || {}).filter(Boolean);
      if (room.status === 'waiting' && ON.s.host && list.length >= 2 && !waitT) {
        const ready = () => {
          if (!ON.s || ON.s.st) return;
          createGameState(room).then((st) => YariOnline.startMatch(st)).catch(() => {});
        };
        if (list.every((p) => p.cr)) ready(); else waitT = setTimeout(ready, 2500);
      }
      if (room.status === 'playing' && room.state && room.state.id && (!ON.s.st || ON.s.st.id !== room.state.id || !ON.stCb)) {
        if (!ON.stCb) startStateListener();
      }
      if (G.mode === 'online' || G.mode === 'friend') renderPresence();
    });
  }
  function stopRoom() {
    clearInterval(ON.beatT);
    if (ON.ref && ON.roomCb) ON.ref.off('value', ON.roomCb);
    if (ON.ref && ON.stCb) ON.ref.child('state').off('value', ON.stCb);
    ON.roomCb = null; ON.stCb = null; ON.ref = null;
  }

  async function createGameState(room) {
    const list = Object.values(room.players).filter(Boolean).slice(0, 2);
    if (Math.random() < 0.5) list.reverse();
    const mk = (p) => ({ uid: p.uid, name: String(p.name || 'یاریزان').slice(0, 30), r: Number(p.cr) || 1200 });
    const tc = ON.s.tc;
    const now = ON.now();
    return {
      id: 'g' + now.toString(36) + Math.random().toString(36).slice(2, 6), moves: '', v: 0,
      w: mk(list[0]), b: mk(list[1]), tc: [tc[1], tc[2]], cat: tc[0], rated: ON.s.rated,
      clock: { w: tc[1] * 1000, b: tc[1] * 1000, ts: now }, result: null, draw: '', started: now
    };
  }

  function startStateListener() {
    ON.stCb = ON.ref.child('state').on('value', (s) => onState(s.val()));
  }

  function onState(st) {
    if (!st || !st.id || !ON.s) return;
    const uid = me().uid;
    const my = st.w && st.w.uid === uid ? 'w' : st.b && st.b.uid === uid ? 'b' : '';
    if (!my) return;
    const fresh = ON.s.id !== st.id;
    ON.s.st = st;
    if (fresh) {
      ON.s.id = st.id;
      ON.oppOffSince = 0; ON.claiming = false; ON.lastOfferPly = -10;
      clearInterval(ON.searchT);
      $('chSearch').classList.remove('on');
      $('chResult').classList.remove('on');
      const room = ON.presence || {};
      const av = (u) => ((room[u] || {}).avatar) || 'images.png/controller.png';
      const tc = [st.cat, st.tc[0], st.tc[1]];
      newGame({
        mode: ON.s.g.indexOf('chess_friend') === 0 ? 'friend' : 'online', my, timed: true, tc, rated: !!st.rated,
        players: { w: { name: st.w.name, r: st.w.r, avatar: av(st.w.uid), uid: st.w.uid }, b: { name: st.b.name, r: st.b.r, avatar: av(st.b.uid), uid: st.b.uid } },
        title: `${CATS[st.cat] ? CATS[st.cat][0] : ''} <small class="num">${tcLabel(tc)}</small>${st.rated ? '' : ' <small>· بێ Elo</small>'}`
      });
      try { localStorage.setItem('yk_chess_live', JSON.stringify({ g: ON.s.g, code: ON.s.code, id: st.id, ts: Date.now() })); } catch (e) {}
    }
    // جووڵە نوێیەکان
    const list = movesOf(st);
    let same = list.length >= G.moves.length;
    for (let i = 0; same && i < G.moves.length; i++) if (list[i] !== G.moves[i]) same = false;
    if (!same) rebuildFrom(list);
    else {
      for (let i = G.moves.length; i < list.length; i++) {
        const m = C.fromUci(G.pos, list[i]);
        if (!m) { rebuildFrom(list); break; }
        playMove(m, { by: 'remote' });
      }
    }
    renderDrawBanner();
    renderActs();
    renderClocks();
    if (st.result && !G.over) {
      const res = { winner: st.result.winner || '', reason: st.result.reason };
      if (st.rated && res.reason !== 'aborted') {
        const key = 'yk_chess_done_' + st.id;
        let done = null;
        try { done = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
        if (!done) {
          const opp = st[my === 'w' ? 'b' : 'w'];
          const score = res.winner === my ? 1 : res.winner ? 0 : 0.5;
          done = applyRating(st.cat, opp.r, score);
          try { localStorage.setItem(key, JSON.stringify(done)); } catch (e) {}
          ON.ref.child(`state/post/${my}`).set(done).catch(() => {});
          const pr = $('scLobby');
          if (pr) pr.dataset.dirty = '1';
        }
        res.deltas = { [my]: done.delta };
        res.newR = { [my]: done.r };
        const op = my === 'w' ? 'b' : 'w';
        if (st.post && st.post[op]) { res.deltas[op] = st.post[op].delta; res.newR[op] = st.post[op].r; }
      }
      try { localStorage.removeItem('yk_chess_live'); } catch (e) {}
      finish(res);
    } else if (st.result && G.over && st.post) {
      // نوێکردنەوەی Elo ی ڕکابەر کاتێک دەگات
      const op = G.my === 'w' ? 'b' : 'w';
      if (st.post[op] && G.over.deltas && G.over.deltas[op] == null) {
        G.over.deltas[op] = st.post[op].delta; G.over.newR = G.over.newR || {}; G.over.newR[op] = st.post[op].r;
        if ($('chResult').classList.contains('on')) showResult();
      }
    }
    if (st.result && st.rematch) renderRematch(st);
  }

  function rebuildFrom(list) {
    G.pos = C.create(); G.moves = []; G.sans = [];
    list.forEach((u) => { const m = C.fromUci(G.pos, u); if (m) { G.sans.push(C.san(G.pos, m)); C.play(G.pos, m); G.moves.push(u); } });
    renderAll(null, true);
  }

  // ناردنی جووڵە
  ON.send = function (uci, status) {
    if (!ON.ref || !ON.s || !ON.s.st) return;
    const id = ON.s.id, my = G.my, opp = my === 'w' ? 'b' : 'w';
    const expect = G.moves.length - 1;
    ON.ref.child('state').transaction((st) => {
      if (!st || st.id !== id || st.result) return;
      const list = movesOf(st);
      if (list.length !== expect) return;
      if ((list.length % 2 === 0 ? 'w' : 'b') !== my) return;
      const now = ON.now();
      st.clock = st.clock || { w: 0, b: 0, ts: now };
      if (list.length >= 2) st.clock[my] = Math.round(st.clock[my] - (now - st.clock.ts) + (st.tc[1] || 0) * 1000);
      st.clock.ts = now;
      list.push(uci);
      st.moves = list.join(' ');
      st.v = list.length;
      st.draw = '';
      if (st.clock[my] <= 0) {
        const p = C.create(); list.slice(0, -1).forEach((u) => C.play(p, C.fromUci(p, u)));
        st.moves = list.slice(0, -1).join(' '); st.v = list.length - 1; st.clock[my] = 0;
        st.result = { winner: C.canMate(p, opp === 'w' ? WHITE : BLACK) ? opp : '', reason: C.canMate(p, opp === 'w' ? WHITE : BLACK) ? 'timeout' : 'tmaterial', ts: now };
      } else if (status && status.over) st.result = { winner: status.winner || '', reason: status.reason, ts: now };
      return st;
    }).then((r) => { if (r && !r.committed) resync(); }).catch(() => resync());
  };
  function resync() { if (ON.ref) ON.ref.child('state').once('value').then((s) => onState(s.val())).catch(() => {}); }

  function setResult(build) {
    if (!ON.ref || !ON.s) return Promise.resolve();
    const id = ON.s.id;
    return ON.ref.child('state').transaction((st) => {
      if (!st || st.id !== id || st.result) return;
      const r = build(st);
      if (!r) return;
      st.result = Object.assign({ ts: ON.now() }, r);
      return st;
    }).catch(() => {});
  }

  ON.resign = () => setResult(() => ({ winner: G.my === 'w' ? 'b' : 'w', reason: 'resign' }));
  ON.abort = () => setResult((st) => (movesOf(st).length < 2 ? { winner: '', reason: 'aborted' } : null));
  ON.offerDraw = () => {
    if (!ON.ref || G.over) return;
    if (G.moves.length - ON.lastOfferPly < 2) { toast('پێشتر داوای یەکسانبوونت کردووە'); return; }
    ON.lastOfferPly = G.moves.length;
    const id = ON.s.id, my = G.my;
    ON.ref.child('state').transaction((st) => {
      if (!st || st.id !== id || st.result) return;
      if (st.draw && st.draw !== my) { st.result = { winner: '', reason: 'agreement', ts: ON.now() }; return st; }
      st.draw = my;
      return st;
    }).then(() => toast('داوای یەکسانبوون نێردرا')).catch(() => {});
  };
  ON.answerDraw = (yes) => {
    if (!ON.ref) return;
    const id = ON.s.id, opp = G.my === 'w' ? 'b' : 'w';
    ON.ref.child('state').transaction((st) => {
      if (!st || st.id !== id || st.result || st.draw !== opp) return;
      if (yes) st.result = { winner: '', reason: 'agreement', ts: ON.now() };
      else st.draw = '';
      return st;
    }).catch(() => {});
  };

  function renderDrawBanner() {
    const b = $('gBanner');
    const st = ON.s && ON.s.st;
    if (!st || st.result || G.mode === 'bot') { if (!b.dataset.kind || b.dataset.kind === 'draw') { b.classList.remove('on'); b.dataset.kind = ''; } return; }
    const opp = G.my === 'w' ? 'b' : 'w';
    if (st.draw === opp) {
      if (b.dataset.kind !== 'draw') Snd.play('notify');
      b.dataset.kind = 'draw';
      b.innerHTML = `<i class="fa-solid fa-handshake" style="color:var(--gold)"></i><span class="t">ڕکابەرەکەت داوای یەکسانبوون دەکات</span><button class="btn g" onclick="YKChess.answerDraw(true)">قبوڵ</button><button class="btn s" onclick="YKChess.answerDraw(false)">نەخێر</button>`;
      b.classList.add('on');
    } else if (b.dataset.kind === 'draw') { b.classList.remove('on'); b.dataset.kind = ''; }
  }

  // ئامادەبوونی ڕکابەر و جێهێشتنی یاری
  function oppUid() { const st = ON.s && ON.s.st; return st ? st[G.my === 'w' ? 'b' : 'w'].uid : ''; }
  function renderPresence() {
    const p = ON.presence[oppUid()];
    const away = !p || p.online === false || (p.lastSeen && ON.now() - p.lastSeen > 30000);
    if (away && !ON.oppOffSince) ON.oppOffSince = Date.now();
    if (!away) ON.oppOffSince = 0;
  }
  ON.tick = function () {
    const st = ON.s && ON.s.st;
    if (!st || st.result || !(G.mode === 'online' || G.mode === 'friend')) return;
    const n = movesOf(st).length;
    const b = $('gBanner');
    const side = n % 2 === 0 ? 'w' : 'b';
    // کاتی یەکەم جووڵە: ٣٠ چرکە، دەنا یارییەکە هەڵدەوەشێتەوە
    if (n < 2) {
      const left = 30000 - (ON.now() - st.clock.ts);
      if (left <= 0) { if (!ON.claiming) { ON.claiming = true; ON.abort().then(() => { ON.claiming = false; }); } return; }
      if (side === G.my) { b.dataset.kind = 'first'; b.innerHTML = `<i class="fa-regular fa-clock" style="color:var(--gold)"></i><span class="t">${Math.ceil(left / 1000)} چرکەت ماوە بۆ یەکەم جووڵە</span>`; b.classList.add('on'); }
      else if (b.dataset.kind === 'first') { b.classList.remove('on'); b.dataset.kind = ''; }
    } else if (b.dataset.kind === 'first') { b.classList.remove('on'); b.dataset.kind = ''; }
    // کات تەواو بوو
    if (n >= 2 && ON.remaining(side) <= 0 && !ON.claiming) {
      ON.claiming = true;
      const p = G.pos;
      const other = side === 'w' ? 'b' : 'w';
      const can = C.canMate(p, other === 'w' ? WHITE : BLACK);
      setResult((s2) => {
        const l2 = movesOf(s2).length;
        if (l2 !== n) return null;
        let t = Number(s2.clock[side]) - (ON.now() - s2.clock.ts);
        if (t > 0) return null;
        return { winner: can ? other : '', reason: can ? 'timeout' : 'tmaterial' };
      }).then(() => { setTimeout(() => { ON.claiming = false; }, 1500); });
    }
    // ڕکابەر دەرچوو
    renderPresence();
    if (ON.oppOffSince && b.dataset.kind !== 'draw' && b.dataset.kind !== 'first') {
      const left = 45000 - (Date.now() - ON.oppOffSince);
      if (left <= 0) {
        if (!ON.claiming) { ON.claiming = true; setResult(() => (n < 2 ? { winner: '', reason: 'aborted' } : { winner: G.my, reason: 'abandon' })).then(() => { ON.claiming = false; }); }
      } else { b.dataset.kind = 'away'; b.innerHTML = `<i class="fa-solid fa-wifi" style="color:var(--red)"></i><span class="t">ڕکابەرەکەت پەیوەندیی پچڕا — ئەگەر لە ${Math.ceil(left / 1000)} چرکەدا نەگەڕایەوە دەیبەیتەوە</span>`; b.classList.add('on'); }
    } else if (!ON.oppOffSince && b.dataset.kind === 'away') { b.classList.remove('on'); b.dataset.kind = ''; }
  };

  // دووبارە (Rematch)
  ON.rematch = () => {
    const st = ON.s && ON.s.st;
    if (!st || !st.result || !ON.ref) { again(); return; }
    const id = st.id, my = G.my;
    ON.ref.child('state').transaction((s) => {
      if (!s || s.id !== id || !s.result) return;
      s.rematch = s.rematch || {};
      s.rematch[my] = true;
      if (s.rematch.w && s.rematch.b) {
        // یاریی نوێ: ڕەنگەکان دەگۆڕدرێن
        const now = ON.now();
        const post = s.post || {};
        const nw = Object.assign({}, s.b, post.b ? { r: post.b.r } : {}), nb = Object.assign({}, s.w, post.w ? { r: post.w.r } : {});
        return { id: 'g' + now.toString(36) + Math.random().toString(36).slice(2, 6), moves: '', v: 0, w: nw, b: nb, tc: s.tc, cat: s.cat, rated: s.rated, clock: { w: s.tc[0] * 1000, b: s.tc[0] * 1000, ts: now }, result: null, draw: '', started: now };
      }
      return s;
    }).then(() => toast('داوای دووبارە نێردرا — چاوەڕێی ڕکابەرەکەت بە')).catch(() => {});
  };
  function renderRematch(st) {
    const opp = G.my === 'w' ? 'b' : 'w';
    const b = $('gBanner');
    if (st.rematch[opp] && !st.rematch[G.my]) {
      if (b.dataset.kind !== 'rematch') Snd.play('notify');
      b.dataset.kind = 'rematch';
      b.innerHTML = `<i class="fa-solid fa-rotate" style="color:var(--green)"></i><span class="t">ڕکابەرەکەت دەیەوێت دووبارە یاری بکات</span><button class="btn g" onclick="YKChess.rematch()">قبوڵ</button>`;
      b.classList.add('on');
    }
  }

  function leaveOnline() {
    stopRoom();
    if (window.YariOnline) YariOnline.leaveRoom();
    ON.s = null;
    try { localStorage.removeItem('yk_chess_live'); } catch (e) {}
  }

  // گەڕانەوە بۆ یارییەک دوای داخستنی پەڕە
  async function checkResume() {
    let live = null;
    try { live = JSON.parse(localStorage.getItem('yk_chess_live') || 'null'); } catch (e) {}
    const box = $('resumeBox');
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('yk_chess_bot') || 'null'); } catch (e) {}
    let h = '';
    if (saved && saved.moves && saved.moves.length) {
      const bot = BOTS.find((x) => x.lv === saved.lv);
      if (bot) h += `<div class="resume"><span class="ric" style="width:40px;height:40px;border-radius:10px;background:${bot.color};display:flex;align-items:center;justify-content:center;color:#fff"><i class="fa-solid ${bot.icon}"></i></span><span class="rtx"><b>یارییەکەت لەگەڵ ${esc(bot.name)} تەواو نەبووە</b><small>${saved.moves.length} جووڵە</small></span><button class="btn g" onclick="YKChess.resumeBot()">بەردەوامبە</button></div>`;
    }
    if (live && live.code && db() && Date.now() - live.ts < 3 * 3600 * 1000) {
      try {
        const s = await db().ref(`rooms/${live.g}/${live.code}/state`).once('value');
        const st = s.val();
        if (st && st.id === live.id && !st.result) h = `<div class="resume"><span class="ric" style="width:40px;height:40px;border-radius:10px;background:var(--green);display:flex;align-items:center;justify-content:center;color:#fff"><i class="fa-solid fa-chess-knight"></i></span><span class="rtx"><b>یارییەکی ئۆنڵاینت چالاکە</b><small>کاتەکەت دەڕوات — زوو بگەڕێوە</small></span><button class="btn g" onclick="YKChess.rejoin()">گەڕانەوە</button></div>` + h;
        else localStorage.removeItem('yk_chess_live');
      } catch (e) {}
    }
    box.innerHTML = h;
  }
  async function rejoin() {
    let live = null;
    try { live = JSON.parse(localStorage.getItem('yk_chess_live') || 'null'); } catch (e) {}
    if (!live) return;
    const d = db();
    ON.s = { g: live.g, code: live.code, host: false, tc: null, rated: true, cat: '', st: null, id: '' };
    const pref = d.ref(`rooms/${live.g}/${live.code}/players/${me().uid}`);
    pref.update({ online: true, lastSeen: ON.ts() }).catch(() => {});
    pref.child('online').onDisconnect().set(false);
    watchRoom();
    startStateListener();
  }

  // یاری لەگەڵ هاوڕێ
  async function createFriend() {
    if (!window.YariOnline || !db()) { toast('پەیوەندی بە سێرڤەرەوە نییە'); return; }
    const tc = currentTc();
    try {
      const res = await YariOnline.createRoom('chess_friend', 2, {});
      ON.s = { g: 'chess_friend', code: res.code, host: true, tc, rated: false, cat: tc[0], st: null, id: '' };
      await db().ref(`${roomPath()}/players/${me().uid}`).update({ cr: (myRating(tc[0]) || { r: 1200 }).r });
      $('friendMain').style.display = 'none';
      $('friendWait').style.display = '';
      $('friendCodeShow').textContent = res.code;
      watchRoom();
    } catch (e) { toast('دروستکردنی ژوور سەرکەوتوو نەبوو'); }
  }
  async function joinFriend() {
    const code = String($('friendCode').value || '').replace(/\D/g, '');
    if (code.length !== 6) { toast('کۆدەکە ٦ ژمارەیە'); return; }
    try {
      const res = await YariOnline.joinRoom('chess_friend', code);
      ON.s = { g: 'chess_friend', code: res.code, host: res.isHost, tc: currentTc(), rated: false, cat: 'blitz', st: null, id: '' };
      await db().ref(`${roomPath()}/players/${me().uid}`).update({ cr: (myRating('blitz') || { r: 1200 }).r });
      $('friendStatus').textContent = 'چوویتە ژوورەکە، یارییەکە دەست پێدەکات...';
      watchRoom();
    } catch (e) { toast(e && e.message ? e.message : 'ژوورەکە نەدۆزرایەوە'); }
  }
  function cancelFriend() {
    if (ON.s && !ON.s.st) leaveOnline();
    $('friendMain').style.display = '';
    $('friendWait').style.display = 'none';
    show('scLobby');
  }

  // ------------------------------------------------------------ سەرەتا ---
  const savedTc = localStorage.getItem('yk_chess_tc');
  let tcIndex = savedTc == null ? 4 : Number(savedTc);
  if (!(tcIndex >= 0 && tcIndex < TCS.length)) tcIndex = 4;
  const currentTc = () => TCS[tcIndex];
  let botLv = Number(localStorage.getItem('yk_chess_botlv')) || 3;
  let botColor = localStorage.getItem('yk_chess_botcol') || 'random';

  function renderLobby() {
    const tc = currentTc();
    $('myRatings').innerHTML = ['bullet', 'blitz', 'rapid'].map((c) => {
      const r = myRating(c);
      return `<div class="rchip ${tc[0] === c ? 'on' : ''}"><i class="fa-solid ${CATS[c][1]} cat-${c}"></i><b class="num">${r ? r.r : '—'}</b><small>${CATS[c][0]}</small></div>`;
    }).join('');
    const groups = ['bullet', 'blitz', 'rapid'];
    $('tcGrid').innerHTML = groups.map((g) => `<div class="tcrow"><span><i class="fa-solid ${CATS[g][1]} cat-${g}"></i> ${CATS[g][0]} <small style="color:var(--dim);font-weight:700">${CATS[g][2]}</small></span><div class="tcbtns">${TCS.map((t, i) => (t[0] === g ? `<button class="tc num ${i === tcIndex ? 'on' : ''}" onclick="YKChess.pickTc(${i})">${tcLabel(t)}</button>` : '')).join('')}</div></div>`).join('');
    $('playTc').textContent = tcLabel(tc);
    checkResume();
  }
  function pickTc(i) {
    tcIndex = i;
    try { localStorage.setItem('yk_chess_tc', String(i)); } catch (e) {}
    renderLobby();
  }

  function renderBots() {
    const b = BOTS.find((x) => x.lv === botLv) || BOTS[2];
    $('botInfo').innerHTML = `<span class="bav" style="background:${b.color}"><i class="fa-solid ${b.icon}"></i></span><p><b style="font-size:15px">${esc(b.name)} <span class="num" style="color:var(--mute)">(${b.r})</span></b><br>${esc(b.bio)}</p>`;
    $('botGrid').innerHTML = BOTS.map((x) => `<button class="bot ${x.lv === botLv ? 'on' : ''}" onclick="YKChess.pickBot(${x.lv})"><span class="bav" style="background:${x.color}"><i class="fa-solid ${x.icon}"></i></span><b>${esc(x.name)}</b><small class="num">${x.r}</small></button>`).join('');
    $('colorPick').innerHTML = [['w', 'سپی'], ['random', 'هەڕەمەکی'], ['b', 'ڕەش']].map(([c, n]) => `<button class="colbtn ${botColor === c ? 'on' : ''}" onclick="YKChess.pickColor('${c}')" aria-label="${n}" title="${n}">${c === 'random' ? '<span style="display:flex;width:auto;gap:2px"><i style="width:22px;height:22px;background-size:100%" class="f-wk"></i><i style="width:22px;height:22px;background-size:100%" class="f-bk"></i></span>' : `<span class="f-${c}k"></span>`}</button>`).join('');
  }
  function renderFriend() {
    $('friendTc').textContent = tcLabel(currentTc());
  }

  // پیشەنگەکان
  let lbCat = 'blitz';
  async function openLeaders(cat) {
    if (cat) lbCat = cat;
    show('scLeaders');
    $('lbTabs').innerHTML = ['bullet', 'blitz', 'rapid'].map((c) => `<button class="${c === lbCat ? 'on' : ''}" onclick="YKChess.openLeaders('${c}')"><i class="fa-solid ${CATS[c][1]} cat-${c}"></i> ${CATS[c][0]}</button>`).join('');
    const box = $('lbList');
    box.innerHTML = '<div class="empty"><i class="fa-solid fa-spinner fa-spin"></i></div>';
    const d = db();
    if (!d) { box.innerHTML = '<div class="empty">پەیوەندی بە سێرڤەرەوە نییە</div>'; return; }
    try {
      const s = await d.ref('chess_ratings/' + lbCat).orderByChild('r').limitToLast(50).once('value');
      const list = [];
      s.forEach((c) => { list.push(Object.assign({ uid: c.key }, c.val())); });
      list.sort((a, b) => b.r - a.r);
      const uid = me().uid;
      box.innerHTML = list.length ? list.map((p, i) => `<div class="row ${p.uid === uid ? 'me' : ''}"><span class="rank num">${i + 1}</span><img src="${esc(p.a || 'images.png/controller.png')}" onerror="this.src='images.png/controller.png'" alt=""><span class="rtx"><b>${esc(p.n || 'یاریزان')}</b><small class="num">${p.g || 0} یاری</small></span><span class="rr num">${p.r}</span></div>`).join('') : '<div class="empty">هێشتا کەس یاریی Elo ی نەکردووە.<br>یەکەم کەس بە!</div>';
    } catch (e) { box.innerHTML = '<div class="empty">بارکردن سەرکەوتوو نەبوو</div>'; }
  }

  // ڕێکخستن
  function openSettings() {
    $('setThemes').innerHTML = Object.keys(THEMES).map((k) => `<button class="${SET.theme === k ? 'on' : ''}" onclick="YKChess.setTheme('${esc(k)}')" title="${esc(THEMES[k][2])}" style="background:conic-gradient(${THEMES[k][1]} 0 25%, ${THEMES[k][0]} 0 50%, ${THEMES[k][1]} 0 75%, ${THEMES[k][0]} 0) 0 0/50% 50%"></button>`).join('');
    $('setPieces').innerHTML = Object.keys(YKPieces.SETS).map((k) => `<button class="${SET.pieces === k ? 'on' : ''}" onclick="YKChess.setPieces('${k}')"><span><i data-p="nw${k}"></i><i data-p="nb${k}"></i></span>${esc(YKPieces.SETS[k].name)}</button>`).join('');
    $('setPieces').querySelectorAll('[data-p]').forEach((el) => { const v = el.dataset.p; el.style.backgroundImage = YKPieces.url(v[0], v[1], v.slice(2)); });
    const tg = (k, t) => `<label class="tg"><span>${t}</span><input type="checkbox" ${SET[k] ? 'checked' : ''} onchange="YKChess.setOpt('${k}', this.checked)"></label>`;
    $('setToggles').innerHTML = tg('sound', 'دەنگەکان') + tg('coords', 'پیت و ژمارەی سەر تەختە') + tg('dots', 'پیشاندانی جووڵە یاساییەکان') + tg('lastHl', 'ڕەنگکردنی دوایین جووڵە') + tg('premove', 'جووڵەی پێشوەختە (Premove)') + tg('autoQueen', 'سەرباز خۆکارانە دەبێتە شاژن') + tg('confirmResign', 'پرسیار پێش خۆبەدەستەوەدان');
    $('chSettings').classList.add('on');
  }
  function closeSettings() { $('chSettings').classList.remove('on'); }
  function setTheme(k) { SET.theme = k; SET.userTheme = true; saveSet(); applyTheme(); openSettings(); }
  function setPieces(k) { SET.pieces = k; saveSet(); figCss(); refreshPieceImages(); openSettings(); if (G.mode) renderAll(null, true); }
  function setOpt(k, v) { SET[k] = !!v; saveSet(); if (V.el) { drawCoords(); renderMarks(); } }

  // ------------------------------------------------------------ کردارەکان ---
  async function resign() {
    if (G.over || !G.mode) return;
    if (SET.confirmResign && !(await confirmDlg('خۆبەدەستەوەدان؟', 'یارییەکە بە دۆڕاوی تۆ کۆتایی دێت.', 'بەڵێ، خۆبەدەستەوە دەدەم'))) return;
    if (G.mode === 'bot') finish({ winner: G.my === 'w' ? 'b' : 'w', reason: 'resign' });
    else ON.resign();
  }
  async function leaveGame() {
    if (G.mode && !G.over && (G.mode === 'online' || G.mode === 'friend')) {
      const early = ON.canAbort();
      if (!(await confirmDlg(early ? 'هەڵوەشاندنەوەی یاری؟' : 'جێهێشتنی یاری؟', early ? 'یارییەکە هەڵدەوەشێتەوە و کاریگەری لەسەر Elo نییە.' : 'ئەگەر بڕۆیت، یارییەکە بە دۆڕاوی تۆ هەژمار دەکرێت.', early ? 'هەڵوەشاندنەوە' : 'بەڵێ، دەڕۆم'))) return;
      await (early ? ON.abort() : ON.resign());
    }
    if (G.mode === 'online' || G.mode === 'friend') leaveOnline();
    G.botReq++;
    G.mode = '';
    $('chResult').classList.remove('on');
    show('scLobby');
  }
  function again() {
    $('chResult').classList.remove('on');
    if (G.mode === 'bot') { startBotGame(G.bot.lv, G.my === 'w' ? 'b' : 'w'); return; }
    if (G.mode === 'online') { leaveOnline(); G.mode = ''; show('scLobby'); playOnline(); return; }
    toLobby();
  }
  function toLobby() {
    $('chResult').classList.remove('on');
    if (G.mode === 'online' || G.mode === 'friend') leaveOnline();
    G.mode = '';
    show('scLobby');
  }

  document.addEventListener('keydown', (e) => {
    if (!$('scGame').classList.contains('on') || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'f') window.YKChess.flip();
  });
  $('moveList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ply]');
    if (!b) return;
    const ply = Number(b.dataset.ply);
    G.view = ply === G.moves.length ? -1 : ply;
    renderBoard(null, false); renderMoves(); renderStrips(); renderActs();
  });

  window.YKChess = {
    show, pickTc, pickBot(lv) { botLv = lv; try { localStorage.setItem('yk_chess_botlv', String(lv)); } catch (e) {} renderBots(); },
    pickColor(c) { botColor = c; try { localStorage.setItem('yk_chess_botcol', c); } catch (e) {} renderBots(); },
    playBot() { try { localStorage.removeItem('yk_chess_bot'); } catch (e) {} startBotGame(botLv, botColor); },
    resumeBot() { let s = null; try { s = JSON.parse(localStorage.getItem('yk_chess_bot') || 'null'); } catch (e) {} if (s) startBotGame(s.lv, s.my, s.moves); },
    playOnline, cancelSearch, setLevel, openLeaders, openSettings, closeSettings, setTheme, setPieces, setOpt,
    createFriend, joinFriend, cancelFriend, rejoin,
    copyCode() { const c = $('friendCodeShow').textContent; try { navigator.clipboard.writeText(c); toast('کۆدەکە کۆپی کرا'); } catch (e) { toast(c); } },
    step, hint, takeback, resign, leaveGame, again, toLobby,
    abort() { ON.abort(); }, offerDraw() { ON.offerDraw(); }, answerDraw(y) { ON.answerDraw(y); }, rematch() { $('chResult').classList.remove('on'); ON.rematch(); },
    flip() { if (!V.el) return; setFlip(!V.flipped); renderStrips(); },
    review() { $('chResult').classList.remove('on'); },
    closeResult() { $('chResult').classList.remove('on'); }
  };
  // بۆ تاقیکردنەوە
  window.__CT = { C, G, V, ON, SET, TCS, playMove, ctrl, aiThink, myRating, eloDelta, renderAll };

  // تەختە کڕدراوەکانی بازاڕ وەک ڕەنگی تەختە زیاد دەکرێن
  function boardColors(src) {
    return new Promise((res) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = 48; c.height = 48;
          const x = c.getContext('2d'); x.drawImage(img, 0, 0, 48, 48);
          const d = x.getImageData(0, 0, 48, 48).data;
          const px = [];
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2], 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]]);
          px.sort((a, b) => a[3] - b[3]);
          const avg = (arr) => { const n = arr.length || 1; return '#' + [0, 1, 2].map((k) => Math.round(arr.reduce((s2, q) => s2 + q[k], 0) / n).toString(16).padStart(2, '0')).join(''); };
          const n = px.length;
          res(n ? [avg(px.slice(Math.floor(n * 0.6), Math.floor(n * 0.95))), avg(px.slice(Math.floor(n * 0.05), Math.floor(n * 0.4)))] : null);
        } catch (e) { res(null); }
      };
      img.onerror = () => res(null);
      img.src = src;
    });
  }
  async function loadBazaarThemes() {
    let owned = {}, items = [], eq = {};
    try { owned = JSON.parse(localStorage.getItem('yk_bazaar_owned') || '{}'); items = JSON.parse(localStorage.getItem('yk_bazaar_items_cache') || '[]'); eq = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}'); } catch (e) {}
    const list = items.filter((it) => it && it.category === 'chess' && owned[it.id] && it.img);
    if (eq.chess && eq.chess.img && !list.some((it) => it.id === eq.chess.id)) list.unshift(eq.chess);
    for (const it of list) {
      const cols = await boardColors(it.img);
      if (!cols) continue;
      THEMES['bz_' + it.id] = [cols[0], cols[1], it.name || 'تەختەی بازاڕ', it.img];
    }
    if (eq.chess && THEMES['bz_' + eq.chess.id] && !SET.userTheme) { SET.theme = 'bz_' + eq.chess.id; applyTheme(); }
  }
  loadBazaarThemes();

  figCss();
  renderLobby();
  const boot = setInterval(() => { if (db()) { clearInterval(boot); loadRatings(); checkResume(); } }, 300);
  setTimeout(() => clearInterval(boot), 20000);
})();
