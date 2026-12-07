// ============================================================================
// YariKurdi — Admin runtime v8
// Applies everything the admins set (game cards, banner, theme, buttons, gifts,
// room games, radio, announcements, maintenance) for every player, with no
// flash of the old look. The admin studio itself (admin-studio.js) is loaded
// only for the admin accounts.
//
// Media (images, videos, songs) live in  system_media/<id>  and are referenced
// from the settings as  "ykm:<id>". Each device downloads a file once and keeps
// it in IndexedDB. When an admin replaces or deletes something, the old file is
// deleted from the server automatically.
// ============================================================================
(function () {
  'use strict';
  if (window.YariAdmin && window.YariAdmin.__v >= 8) return;

  const ADMIN_EMAILS = ['ah6753038@gmail.com', 'mohamadxaki8@gmail.com'];
  const STUDIO_SRC = 'admin-studio.js?v=8';
  const LS_CFG = 'yk_admin_cfg_v2';
  const LS_BOOT = 'yk_admin_boot_v2';
  const INLINE = 'yk:inline';
  const D = document.documentElement;

  // ---------------------------------------------------------------- page ---
  const PAGE_KEY = (location.pathname.split('/').pop() || 'index.html').replace(/[^a-zA-Z0-9]/g, '_');
  const PAGE_NAME = PAGE_KEY.replace(/_html$/, '');
  const IS_HOME = PAGE_NAME === 'index';
  const IS_ROOM = PAGE_NAME === 'voice_room';
  const APP_PAGES = ['index', 'rooms', 'profile', 'bazaar'];
  const GAME_PAGES = ['chess', 'billiard', 'domino', 'ludo', 'okay', 'halo_game'];
  const PAGE_TAG = IS_HOME ? 'home' : IS_ROOM ? 'room' : GAME_PAGES.includes(PAGE_NAME) ? 'games' : PAGE_NAME;

  // پەڕەکانی ئەپ (بۆ لینکی دوگمە و کارتەکان)
  const PAGES = [
    { url: 'index.html', name: 'پەڕەی سەرەکی', tag: 'home', icon: 'fa-house' },
    { url: 'rooms.html', name: 'ژوورە دەنگییەکان', tag: 'rooms', icon: 'fa-microphone-lines' },
    { url: 'voice-room.html', name: 'ناو ژووری دەنگی', tag: 'room', icon: 'fa-headset', noLink: true },
    { url: 'bazaar.html', name: 'بازاڕ', tag: 'bazaar', icon: 'fa-store' },
    { url: 'profile.html', name: 'پرۆفایل', tag: 'profile', icon: 'fa-user' },
    { url: 'chess.html', name: 'شەترەنج', tag: 'games', icon: 'fa-chess-knight' },
    { url: 'billiard.html', name: 'بڵیارد', tag: 'games', icon: 'fa-circle' },
    { url: 'domino.html', name: 'دۆمینە', tag: 'games', icon: 'fa-dice-five' },
    { url: 'ludo.html', name: 'لودۆ', tag: 'games', icon: 'fa-dice' },
    { url: 'okay.html', name: 'ئۆکەی', tag: 'games', icon: 'fa-crown' },
    { url: 'halo-game.html', name: 'یاری هەڵۆ', tag: 'games', icon: 'fa-feather-pointed' }
  ];

  const BUILTIN_CARDS = [
    { key: 'chess', title: 'شەترەنج', desc: 'ستراتیژی و زیرەکی', img: 'images.png/chess.png', url: 'chess.html' },
    { key: 'billiard', title: 'بڵیاردی شاهانە', desc: '8 Ball Pool • ١٥ مێز و ئۆنڵاین', img: 'images.png/Royal-Billiard.png', url: 'billiard.html' },
    { key: 'domino', title: 'دۆمینە', desc: 'یارییە کلاسیکییەکە', img: 'images.png/domino.jpg', url: 'domino.html' },
    { key: 'ludo', title: 'لودۆ', desc: 'پێکەوە یاری بکەن', img: 'images.png/ludo.png', url: 'ludo.html' },
    { key: 'okay', title: 'ئۆکەی', desc: 'کۆنکانی تەختە و پوول', img: 'images.png/okay.png', url: 'okay.html' },
    { key: 'halo-game', title: 'یاری هەڵۆ', desc: 'بفڕە بەسەر چیاکاندا', img: 'images.png/hallo.png', url: 'halo-game.html' }
  ];

  const HERO_DEFAULTS = {
    titleTop: 'ژووری', titleGold: 'گفتوگۆ و دەنگ', subtitle: 'قسە بکە • یاری بکە • هاوڕێ بگرە',
    btnText: 'ئێستا بەشداربە', btnUrl: 'rooms.html', charImg: 'images.png/gamer-hero.png',
    bgImg: 'images.png/background.png', comingSoonImg: 'images.png/comengson.png',
    comingSoonMsg: 'بەم زووانە یاری نوێ زیاد دەکرێت!'
  };

  // ڕەنگەکانی دوگمە: [سەرەوە، خوارەوە، لێوار]
  const BTN_COLORS = {
    gold: ['#ffd75e', '#e07b00', '#ffe7a3'],
    blue: ['#5aaeff', '#2446c8', '#b6dcff'],
    purple: ['#b98bff', '#5b21b6', '#e0ccff'],
    green: ['#3ee0a5', '#047857', '#b3f5d9'],
    red: ['#ff6f86', '#be123c', '#ffc6cf'],
    night: ['#2a3566', '#0e1430', '#7f8fd6']
  };

  const NODES_ALL = ['theme', 'system_state', 'announcement', 'custom_buttons', 'live_edits', 'button_positions',
    'game_cards', 'extra_games', 'hero', 'layout',
    'room_minigames', 'extra_gifts', 'gift_stage', 'room_bg', 'radio_live',
    'radio_tracks', 'cdn_config'];
  const LIST_NODES = ['custom_buttons', 'extra_games', 'room_minigames', 'extra_gifts', 'radio_tracks'];

  function nodesForPage() {
    const n = ['theme', 'system_state', 'announcement', 'custom_buttons', 'live_edits', 'button_positions'];
    if (IS_HOME) n.push('game_cards', 'extra_games', 'hero', 'layout');
    if (IS_ROOM) n.push('room_minigames', 'extra_gifts', 'gift_stage', 'room_bg', 'radio_live');
    return n;
  }

  // ------------------------------------------------------------- helpers ---
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sid = (s) => String(s == null ? '' : s).replace(/[^\w-]/g, '');
  const cssStr = (u) => String(u).replace(/["\\\n\r]/g, (c) => (c === '\n' || c === '\r' ? '' : '\\' + c));
  const num = (v, d, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  function hex6(c, d) {
    let s = String(c || '').trim();
    if (/^#[0-9a-f]{3}$/i.test(s)) s = '#' + s.slice(1).split('').map((x) => x + x).join('');
    return /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : d;
  }
  const iconCls = (i, d) => (/^fa-[a-z0-9-]+$/.test(String(i || '')) ? i : d);
  function safeUrl(u) {
    u = String(u || '').trim();
    if (!u || /^(javascript|data|vbscript|blob):/i.test(u)) return '';
    return u;
  }
  const isExternal = (u) => /^https?:\/\//i.test(u) && u.indexOf(location.origin + '/') !== 0;
  function listOf(obj) {
    return Object.keys(obj || {}).map((k) => Object.assign({ id: k }, obj[k]))
      .filter((x) => x && typeof x === 'object')
      .sort((a, b) => (num(a.order, 1e9, -1e9, 1e12) - num(b.order, 1e9, -1e9, 1e12)) || String(a.id).localeCompare(String(b.id)));
  }
  function visOf(item) { return item ? (item.vis || (item.hidden ? 'off' : 'on')) : 'on'; }
  function isShown(item) {
    const v = visOf(item);
    if (v === 'off') return false;
    if (v === 'admin') return state.isOwner;
    if (item && item.audience === 'vip' && !state.isVip && !state.isOwner) return false;
    return true;
  }
  function qsa(sel) { try { return Array.from(document.querySelectorAll(sel)); } catch (e) { return []; } }
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

  // --------------------------------------------------------------- state ---
  const state = {
    isOwner: false, isVip: false, email: '', authBound: false,
    loaded: new Set(), watched: new Set(), ready: false,
    preview: {}, listeners: [], refreshTimer: 0, db: null,
    banned: false, banReason: ''
  };
  const cfg = {};
  NODES_ALL.forEach((n) => { cfg[n] = LIST_NODES.includes(n) ? {} : null; });

  // داتای پاشەکەوتکراوی ئەم ئامێرە (بۆ پیشاندانی یەکسەر)
  try {
    const cached = JSON.parse(localStorage.getItem(LS_CFG) || 'null');
    if (cached && typeof cached === 'object') NODES_ALL.forEach((n) => { if (cached[n] !== undefined) cfg[n] = cached[n]; });
  } catch (e) {}

  const get = (node) => (Object.prototype.hasOwnProperty.call(state.preview, node) ? state.preview[node] : cfg[node]);

  // ----------------------------------------------------------- firebase ---
  let dbWaiters = [];
  function whenDb() {
    if (state.db) return Promise.resolve(state.db);
    return new Promise((res) => dbWaiters.push(res));
  }
  (function waitFirebase() {
    let tries = 0;
    const t = setInterval(() => {
      tries++;
      if (window.firebase && firebase.apps && firebase.apps.length && firebase.database) {
        clearInterval(t);
        state.db = firebase.database();
        dbWaiters.splice(0).forEach((f) => f(state.db));
        onFirebase();
      } else if (tries > 150) clearInterval(t);
    }, 100);
  })();

  function watch(node) {
    if (state.watched.has(node) || !state.db) return;
    state.watched.add(node);
    state.db.ref('system_config/' + node).on('value', (snap) => {
      const v = snap.val();
      cfg[node] = LIST_NODES.includes(node) ? (v && typeof v === 'object' ? v : {}) : v;
      state.loaded.add(node);
      scheduleRefresh(node);
    }, () => { state.loaded.add(node); scheduleRefresh(node); });
  }
  function watchAll() { NODES_ALL.forEach(watch); }
  function allLoaded(nodes) { return (nodes || NODES_ALL).every((n) => state.loaded.has(n)); }
  function whenLoaded(nodes) {
    return new Promise((res) => {
      const check = () => (allLoaded(nodes) ? res() : setTimeout(check, 60));
      check();
    });
  }

  // لە ژووری دەنگیدا لیستی دیارییەکان (کە دەکرێت گەورە بێت) دوای ئامادەبوونی ژوورەکە دادەبەزێت،
  // تا ئاست و مایکەکانی ژوور چاوەڕێی ئەو نەکەن
  const LATE_NODES = IS_ROOM ? ['extra_gifts'] : [];
  function onFirebase() {
    nodesForPage().filter((n) => !LATE_NODES.includes(n)).forEach(watch);
    if (LATE_NODES.length) {
      let started = false;
      const go = () => { if (started) return; started = true; LATE_NODES.forEach(watch); };
      if (window.__ykRoomReady) setTimeout(go, 400);
      else window.addEventListener('yk-room-ready', () => setTimeout(go, 400), { once: true });
      setTimeout(go, 9000);
    }
    bindAuth();
    bindPlayerFlags();
  }

  function adminEmail() { return state.email || ''; }

  function bindAuth() {
    if (state.authBound || !firebase.auth) return;
    state.authBound = true;
    const check = (user) => {
      const email = user && user.email ? String(user.email).trim().toLowerCase() : '';
      const was = state.isOwner;
      state.isOwner = ADMIN_EMAILS.includes(email);
      state.email = state.isOwner ? email : '';
      if (state.isOwner) {
        mountFab();
        const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
        idle(() => loadStudio().catch(() => {}));
      } else {
        document.getElementById('ykAdminFab')?.remove();
        if (window.YariStudio && window.YariStudio.close) window.YariStudio.close();
      }
      if (was !== state.isOwner) scheduleRefresh('auth');
      else renderSystem();
    };
    try {
      if (firebase.auth().currentUser) check(firebase.auth().currentUser);
      firebase.auth().onAuthStateChanged(check);
    } catch (e) {}
  }

  // ئاگاداری باندکردن و VIP بۆ ئەم یاریزانە
  function bindPlayerFlags() {
    let bound = '';
    const tryBind = () => {
      const uid = localStorage.getItem('yk_player_uid');
      if (!uid || uid === bound || !state.db) return;
      bound = uid;
      const p = state.db.ref('players/' + uid);
      p.child('banned').on('value', (s) => { state.banned = s.val() === true; renderBan(); });
      p.child('banReason').on('value', (s) => { state.banReason = String(s.val() || ''); renderBan(); });
      p.child('isVip').on('value', (s) => { const v = s.val() === true; if (v !== state.isVip) { state.isVip = v; scheduleRefresh('vip'); } });
    };
    tryBind();
    setInterval(tryBind, 4000);
  }

  // ------------------------------------------------------------- media ---
  const IDB = {
    db: null, opening: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      if (this.opening) return this.opening;
      this.opening = new Promise((res) => {
        try {
          const r = indexedDB.open('YariKurdiFastMediaDB', 1);
          r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('media')) r.result.createObjectStore('media'); };
          r.onsuccess = () => { this.db = r.result; res(this.db); };
          r.onerror = () => res(null);
        } catch (e) { res(null); }
      });
      return this.opening;
    },
    get(k) {
      return this.open().then((db) => new Promise((res) => {
        if (!db) return res(null);
        try { const g = db.transaction('media', 'readonly').objectStore('media').get(k); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); } catch (e) { res(null); }
      }));
    },
    set(k, v) { return this.open().then((db) => { if (!db) return; try { db.transaction('media', 'readwrite').objectStore('media').put(v, k); } catch (e) {} }); },
    del(k) { return this.open().then((db) => { if (!db) return; try { db.transaction('media', 'readwrite').objectStore('media').delete(k); } catch (e) {} }); }
  };

  function dataToBlobUrl(d) {
    try {
      const i = d.indexOf(',');
      const mime = (d.slice(5, i).split(';')[0]) || 'application/octet-stream';
      const bin = atob(d.slice(i + 1));
      const arr = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
      return URL.createObjectURL(new Blob([arr], { type: mime }));
    } catch (e) { return d; }
  }
  const mimeOf = (d) => (String(d).slice(5, String(d).indexOf(';')) || 'application/octet-stream');

  const Media = {
    mem: new Map(), wait: new Map(),
    isRef(v) { return typeof v === 'string' && v.slice(0, 4) === 'ykm:'; },
    peek(v) { if (!v || v === INLINE) return ''; if (!this.isRef(v)) return v; return this.mem.get(v) || ''; },
    resolve(v) {
      if (!v || v === INLINE) return Promise.resolve('');
      if (!this.isRef(v)) return Promise.resolve(v);
      if (this.mem.has(v)) return Promise.resolve(this.mem.get(v));
      if (this.wait.has(v)) return this.wait.get(v);
      const mid = v.slice(4);
      const p = IDB.get(v)
        .then((rec) => (rec && rec.d ? rec : whenDb().then((db) => db.ref('system_media/' + mid).once('value')).then((s) => {
          const r = s.val();
          if (r && r.d) IDB.set(v, { d: r.d, t: r.t || mimeOf(r.d) });
          return r;
        })))
        .then((rec) => {
          let url = '';
          if (rec && rec.d) url = String(rec.t || mimeOf(rec.d)).indexOf('image/') === 0 ? rec.d : dataToBlobUrl(rec.d);
          if (url) this.mem.set(v, url);
          this.wait.delete(v);
          return url;
        })
        .catch(() => { this.wait.delete(v); return ''; });
      this.wait.set(v, p);
      return p;
    },
    // تەنها بەڕێوەبەر: پاشەکەوتکردنی فایلێکی نوێ و گەڕاندنەوەی ناسنامەکەی
    async put(dataUrl, name) {
      const db = await whenDb();
      const cdn = cfg.cdn_config || {};
      if (cdn.cloudName && cdn.uploadPreset) {
        try { const url = await uploadCloudinary(dataUrl, cdn); if (url) return url; } catch (e) {}
      }
      const mid = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const t = mimeOf(dataUrl);
      const s = Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);
      const meta = { t, s, n: String(name || '').slice(0, 80), ts: Date.now(), by: adminEmail() };
      await db.ref('system_media/' + mid).set(Object.assign({ d: dataUrl }, meta));
      await db.ref('system_media_meta/' + mid).set(meta);
      const ref = 'ykm:' + mid;
      IDB.set(ref, { d: dataUrl, t });
      this.mem.set(ref, t.indexOf('image/') === 0 ? dataUrl : dataToBlobUrl(dataUrl));
      return ref;
    },
    // سڕینەوەی فایلێک لە سێرڤەر ئەگەر هیچ شوێنێکی تر بەکاری نەهێنێت
    async release(ref) {
      if (!this.isRef(ref)) return false;
      if (!allLoaded() || refCount(ref) > 0) return false;
      const db = await whenDb();
      const mid = ref.slice(4);
      await db.ref('system_media/' + mid).remove();
      await db.ref('system_media_meta/' + mid).remove();
      IDB.del(ref);
      this.mem.delete(ref);
      return true;
    }
  };

  async function uploadCloudinary(dataUrl, cdn) {
    const fd = new FormData();
    fd.append('file', dataUrl);
    fd.append('upload_preset', String(cdn.uploadPreset).trim());
    const r = await fetch('https://api.cloudinary.com/v1_1/' + encodeURIComponent(String(cdn.cloudName).trim()) + '/auto/upload', { method: 'POST', body: fd });
    if (!r.ok) throw new Error('cdn');
    const j = await r.json();
    return j.secure_url || '';
  }

  // چەند جار ئەم فایلە لە ڕێکخستنەکاندا بەکارهاتووە
  function refCount(ref) {
    const s = JSON.stringify(cfg);
    let n = 0, i = 0;
    const needle = '"' + ref + '"';
    while ((i = s.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
    return n;
  }

  // ئامادەکردنی وێنە: بچووککردنەوە و پەستاندن بۆ WebP
  function processImage(file, maxW, quality) {
    maxW = maxW || 640; quality = quality || 0.85;
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('هیچ فایلێک هەڵنەبژێردرا'));
      if (/gif$/i.test(file.type) && file.size < 1.6 * 1024 * 1024) return readFile(file).then(resolve, reject);
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const ratio = Math.min(1, maxW / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * ratio));
          c.height = Math.max(1, Math.round(img.height * ratio));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          let out = c.toDataURL('image/webp', quality);
          if (out.indexOf('data:image/webp') !== 0) out = /png/i.test(file.type) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', quality);
          resolve(out);
        };
        img.onerror = () => reject(new Error('ئەم وێنەیە ناخوێندرێتەوە'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('ئەم فایلە ناخوێندرێتەوە'));
      reader.readAsDataURL(file);
    });
  }
  function readFile(file, maxMB) {
    return new Promise((resolve, reject) => {
      if (maxMB && file.size > maxMB * 1024 * 1024) return reject(new Error(`قەبارەی فایلەکە نابێت لە ${maxMB}MB زیاتر بێت`));
      const r = new FileReader();
      r.onload = (e) => resolve(e.target.result);
      r.onerror = () => reject(new Error('ئەم فایلە ناخوێندرێتەوە'));
      r.readAsDataURL(file);
    });
  }

  // ---------------------------------------------------------- base CSS ---
  // ئەم ستایلانە لە کاشی پێشبارکردنیشدا دەنووسرێن تا دوگمە و کارتەکان یەکسەر جوان دەربکەون
  const STATIC_CSS = `
img[data-yk-ref]{transition:opacity .28s ease}
.yk-dock{position:fixed;z-index:60;display:flex;flex-direction:column;gap:12px;bottom:calc(168px + env(safe-area-inset-bottom));pointer-events:none}
.yk-dock-l{left:max(8px,env(safe-area-inset-left))}.yk-dock-r{right:max(8px,env(safe-area-inset-right))}
.yk-qb{pointer-events:auto;position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;width:60px;padding:0;margin:0;border:0;background:none;color:#fff;cursor:pointer;font-family:'Vazirmatn',sans-serif;-webkit-tap-highlight-color:transparent}
.yk-qb-i{position:relative;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;color:#fff;background:radial-gradient(circle at 50% 28%,var(--c1) 0%,var(--c2) 78%);border:2px solid var(--ce);box-shadow:0 7px 16px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.35),inset 0 -6px 10px rgba(0,0,0,.25);transition:transform .15s ease}
.yk-qb-i i{filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}
.yk-qb-i img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}
.yk-qb-i img:not(.yk-in){opacity:0}
.yk-qb:active .yk-qb-i{transform:scale(.9)}
.yk-qb-t{max-width:64px;font-size:10px;font-weight:800;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 7px;border-radius:9px;background:rgba(6,8,24,.72);border:1px solid rgba(255,255,255,.12)}
.yk-qb-dot{position:absolute;top:1px;right:1px;width:11px;height:11px;border-radius:50%;background:#ff3b5c;border:2px solid #0b0f24;box-shadow:0 0 8px #ff3b5c}
.yk-qrow{display:flex;gap:8px;overflow-x:auto;padding:2px 4px 12px;scrollbar-width:none;justify-content:center;flex-wrap:wrap}
.yk-qrow::-webkit-scrollbar{display:none}
.yk-qrow .yk-qb{flex-direction:row;width:auto;gap:7px;padding:4px 13px 4px 5px;border-radius:999px;background:rgba(18,12,42,.85);border:1.5px solid var(--ce);box-shadow:0 4px 15px rgba(0,0,0,.5)}
.yk-qrow .yk-qb-i{width:28px;height:28px;font-size:13px;border-width:1.5px;box-shadow:none}
.yk-qrow .yk-qb-t{max-width:none;font-size:12.5px;font-weight:900;padding:0;background:none;border:0}
.yk-qrow .yk-qb-dot{top:-1px;right:-1px;width:9px;height:9px}
.yk-qb-test{outline:2px dashed rgba(255,215,94,.85);outline-offset:3px;border-radius:14px}
.yk-card-badge{position:absolute;top:12px;left:12px;z-index:3;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:900;color:#fff;background:var(--bc,#e11d48);box-shadow:0 4px 12px rgba(0,0,0,.45);pointer-events:none}
.yk-card-test{position:absolute;bottom:58px;left:12px;z-index:3;padding:2px 8px;border-radius:8px;font-size:10px;font-weight:900;color:#1c1200;background:#ffd75e;pointer-events:none}
.game-card.yk-xcard{border-color:var(--acc)!important;box-shadow:0 8px 25px rgba(0,0,0,.35)}
.yk-xcard .play-arrow{background:var(--acc);box-shadow:0 0 12px var(--acc)}
.yk-xcard .card-top-icon{color:var(--acc)}
.yk-xcard-art{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:54px;color:rgba(255,255,255,.85);background:radial-gradient(circle at 50% 35%,var(--acc) 0%,#140b2e 75%)}
`;

  // ---------------------------------------------------------- page ops ---
  // هەموو گۆڕانکارییەکانی پەڕە وەک لیستێک لە کار دروست دەکرێن؛ هەمان لیست لە
  // کاشدا هەڵدەگیرێت تا لە بارکردنی داهاتوودا پێش پیشاندانی پەڕە جێبەجێ بکرێت.
  function buildOps() {
    const g = [STATIC_CSS];
    const css = [];
    const txt = [], img = [], bg = [], html = [];

    // ڕووکار و ڕەنگ
    const t = get('theme');
    if (t && (t.primaryColor || t.bgImage || t.bgColor)) {
      const p = hex6(t.primaryColor, '#ffb800'), s = hex6(t.secondaryColor, '#ff8800'), b = hex6(t.bgColor, '#05030f');
      g.push(`:root{--bg-dark:${b}!important;--gold:${p}!important;--gold-bright:${p}!important;--gold-gradient:linear-gradient(135deg,${p} 0%,${s} 100%)!important;--gold-grad:linear-gradient(180deg,${p} 0%,${s} 100%)!important}
body{background-color:${b}!important}
.brand-logo,.join-btn,.create-btn,.yk-btn-3d-gold,.yalla-giant-start-btn{background:linear-gradient(135deg,${p} 0%,${s} 100%)!important;border-color:${p}!important}
.brand-title span,.hero-title span,.nav-item.active:not(.nav-bazaar-center) i{color:${p}!important}
.hero-banner,.game-card:not(.yk-xcard),.room-item-card,.create-room-banner{border-color:${p}99!important}
.game-card:not(.yk-xcard) .play-arrow{background:linear-gradient(135deg,${p},${s})!important;box-shadow:0 0 12px ${p}aa!important}`);
      if (t.bgImage && APP_PAGES.includes(PAGE_NAME)) {
        css.push(`body{background-image:linear-gradient(to bottom,rgba(5,3,15,.55),rgba(5,3,15,.92))!important;background-size:cover!important;background-position:center top!important;background-repeat:no-repeat!important}`);
        bg.push(['body', t.bgImage, 'linear-gradient(to bottom,rgba(5,3,15,.55),rgba(5,3,15,.92)),url("{u}")']);
      }
    }

    // دوگمە زیادکراوەکان
    const btns = listOf(get('custom_buttons')).filter((b) => b.enabled !== false && isShown(b) && btnPages(b).includes(PAGE_TAG));
    const groups = { l: [], r: [], row: [] };
    btns.forEach((b) => {
      let place = b.place || 'left';
      if (place === 'row' && !(IS_HOME && document.getElementById('homeWalletRow'))) place = 'left';
      groups[place === 'right' ? 'r' : place === 'row' ? 'row' : 'l'].push(b);
    });
    const btnHtml = (b) => {
      const id = sid(b.id);
      const col = BTN_COLORS[b.color] || BTN_COLORS.gold;
      const test = visOf(b) === 'admin';
      if (b.img) img.push([`[data-yk-btn="${id}"] .yk-qb-i img`, b.img]);
      return `<button type="button" class="yk-qb${test ? ' yk-qb-test' : ''}" data-yk-btn="${id}" data-yk-drag-id="custom_${id}" style="--c1:${col[0]};--c2:${col[1]};--ce:${col[2]}" onclick="YariAdmin.btn('${id}')" aria-label="${esc(b.title)}"><span class="yk-qb-i">${b.img ? '<img alt="">' : `<i class="fa-solid ${iconCls(b.icon, 'fa-star')}"></i>`}${b.dot ? '<span class="yk-qb-dot"></span>' : ''}</span><span class="yk-qb-t">${esc(b.title || '')}</span></button>`;
    };
    html.push(['ykDockL', groups.l.length ? `<div id="ykDockL" class="yk-dock yk-dock-l">${groups.l.map(btnHtml).join('')}</div>` : '', 'body', 'beforeend']);
    html.push(['ykDockR', groups.r.length ? `<div id="ykDockR" class="yk-dock yk-dock-r">${groups.r.map(btnHtml).join('')}</div>` : '', 'body', 'beforeend']);
    html.push(['ykQRow', groups.row.length ? `<div id="ykQRow" class="yk-qrow">${groups.row.map(btnHtml).join('')}</div>` : '', '#homeWalletRow', 'afterend']);

    // گۆڕانکارییە ڕاستەوخۆکانی سەر پەڕە (نووسین و وێنە)
    const le = (get('live_edits') || {})[PAGE_KEY] || {};
    Object.keys(le).forEach((k) => {
      const e = le[k];
      if (!e || !e.selector) return;
      if (e.type === 'text' && e.text != null) txt.push([e.selector, String(e.text), e.node != null ? Number(e.node) : null]);
      else if (e.type === 'img' && e.src) { img.push([e.selector, e.src]); css.push(`${e.selector}:not(.yk-in){opacity:0!important}`); }
    });

    if (IS_HOME) buildHomeOps(css, txt, img, bg, html);
    if (IS_ROOM) buildRoomOps(css, bg);

    // ئەو وێنانەی گۆڕدراون تا وێنە نوێیەکە ئامادە دەبێت دەشاردرێنەوە (نەک وێنە کۆنەکە دەربکەوێت)
    return { g: g.join('\n'), css: css.join('\n'), txt, img, bg, html: html.map((h) => h.concat(hash(h[1]))) };
  }

  function btnPages(b) {
    if (Array.isArray(b.pages)) return b.pages;
    if (typeof b.pages === 'string') return b.pages === 'all' ? PAGES.map((p) => p.tag) : [b.pages];
    if (b.location === 'room') return ['room'];
    if (b.location === 'home') return ['home'];
    if (b.location === 'both') return ['home', 'room'];
    return ['home'];
  }

  function buildHomeOps(css, txt, img, bg, html) {
    const cards = get('game_cards') || {};
    BUILTIN_CARDS.forEach((def, i) => {
      const c = cards[def.key] || {};
      const sel = `.game-card[data-card="${def.key}"]`;
      if (!isShown(c)) css.push(`${sel}{display:none!important}`);
      css.push(`${sel}{order:${num(c.order, (i + 1) * 10, -1e6, 1e6)}}`);
      if (c.title) txt.push([`${sel} .game-name`, c.title, null]);
      if (c.desc) txt.push([`${sel} .game-desc`, c.desc, null]);
      if (c.img) {
        img.push([`${sel} img.bg-img`, c.img]);
        css.push(`${sel} img.bg-img:not(.yk-in){opacity:0!important}`);
      }
      const extra = [];
      if (c.badge) extra.push(`<span class="yk-card-badge" style="--bc:${hex6(c.badgeColor, '#e11d48')}">${esc(c.badge)}</span>`);
      if (visOf(c) === 'admin') extra.push('<span class="yk-card-test">تاقیکردنەوە</span>');
      html.push(['ykCardX_' + def.key, extra.length ? `<span id="ykCardX_${def.key}" style="display:contents">${extra.join('')}</span>` : '', sel, 'beforeend']);
    });

    const extras = listOf(get('extra_games')).map((x, i) => Object.assign({}, x, { _o: num(x.order, 100 + i * 10, -1e6, 1e6) })).filter(isShown);
    const xh = extras.map((x) => {
      const id = sid(x.id);
      const acc = hex6(x.accent, '#f59e0b');
      const icon = iconCls(x.icon, 'fa-star');
      const order = x._o;
      if (x.img) img.push([`[data-xcard="${id}"] img.bg-img`, x.img]);
      return `<div class="game-card yk-xcard" data-xcard="${id}" style="--acc:${acc};order:${order}" onclick="YariAdmin.openX('${id}')">${x.img ? '<img class="bg-img" alt="">' : `<div class="yk-xcard-art"><i class="fa-solid ${icon}"></i></div>`}<div class="card-overlay"><div class="card-top-icon"><i class="fa-solid ${icon}"></i></div><div class="card-footer"><div><div class="game-name">${esc(x.title || 'یاری نوێ')}</div><div class="game-desc">${esc(x.desc || '')}</div></div><div class="play-arrow"><i class="fa-solid fa-chevron-left"></i></div></div></div>${x.badge ? `<span class="yk-card-badge" style="--bc:${hex6(x.badgeColor, '#e11d48')}">${esc(x.badge)}</span>` : ''}${visOf(x) === 'admin' ? '<span class="yk-card-test">تاقیکردنەوە</span>' : ''}</div>`;
    }).join('');
    html.push(['ykXCards', xh ? `<div id="ykXCards" style="display:contents">${xh}</div>` : '', '.games-grid', 'beforeend']);
    css.push('[data-xcard] img.bg-img:not(.yk-in){opacity:0}');

    const h = get('hero') || {};
    if (h.titleTop) txt.push(['.hero-title .hero-t1', h.titleTop, null]);
    if (h.titleGold) txt.push(['.hero-title .hero-t2', h.titleGold, null]);
    if (h.subtitle) txt.push(['.hero-sub', h.subtitle, null]);
    if (h.btnText) txt.push(['.join-btn span', h.btnText, null]);
    if (h.charImg) { img.push(['.hero-character', h.charImg]); css.push('.hero-character:not(.yk-in){opacity:0!important}'); }
    if (h.charHidden) css.push('.hero-character{display:none!important}');
    if (h.bgImg) {
      css.push('.hero-banner{background-image:linear-gradient(90deg,rgba(20,10,50,.4) 0%,rgba(20,10,50,.85) 100%)!important;background-size:cover!important;background-position:center!important}');
      bg.push(['.hero-banner', h.bgImg, 'linear-gradient(90deg,rgba(20,10,50,.4) 0%,rgba(20,10,50,.85) 100%),url("{u}")']);
    }
    if (h.comingSoonImg) { img.push(['.coming-soon-img-box img', h.comingSoonImg]); css.push('.coming-soon-img-box img:not(.yk-in){opacity:0!important}'); }
    if (h.comingSoonHidden) css.push('.coming-soon-img-box{display:none!important}');

    const l = get('layout') || {};
    if (Object.keys(l).length) {
      const ch = num(l.cardHeight, 190, 120, 320), r = num(l.cardRadius, 24, 0, 40);
      const fit = l.imageFit === 'contain' ? 'contain' : 'cover';
      const pos = ['center center', 'center top', 'center bottom'].includes(l.imagePosition) ? l.imagePosition : 'center center';
      const o = num(l.overlayDarkness, 0.85, 0, 1);
      css.push(`.game-card{height:${ch}px!important;border-radius:${r}px!important}.game-card img.bg-img{object-fit:${fit}!important;object-position:${pos}!important}.game-card .card-overlay{background:linear-gradient(to top,rgba(5,3,15,${o}) 10%,rgba(5,3,15,${(o * 0.2).toFixed(2)}) 58%,transparent 100%)!important}`);
    }
  }

  function buildRoomOps(css, bg) {
    const gs = get('gift_stage');
    if (gs && Object.keys(gs).length) css.push(giftStageCss(gs));
    const rb = get('room_bg');
    if (rb && rb.imageUrl) {
      const dim = num(rb.dimOpacity, 0.35, 0, 0.95);
      css.push(`.room-bg-layer{background-image:none!important;background-color:#050816!important;background-size:${rb.bgFit === 'fill' ? '100% 100%' : 'cover'}!important;background-position:center!important;background-repeat:no-repeat!important}`);
      bg.push(['.room-bg-layer', rb.imageUrl, `linear-gradient(180deg,rgba(4,8,24,${dim}) 0%,rgba(3,6,20,${Math.min(0.95, dim + 0.3)}) 100%),url("{u}")`]);
    }
  }

  function giftStageCss(gcfg) {
    const heightVh = num(gcfg.heightVh, 78, 30, 100);
    const bottomPx = num(gcfg.bottomPx, 0, -100, 300);
    const opacity = num(gcfg.opacity, 92, 10, 100) / 100;
    const feather = num(gcfg.feather, 18, 0, 50);
    const blend = ['screen', 'normal', 'lighten'].includes(gcfg.blendMode) ? gcfg.blendMode : 'screen';
    const scale = num(gcfg.scale, 100, 40, 200) / 100;
    const top = Math.max(50, 100 - feather * 2.2);
    const side = Math.min(35, feather);
    const mask = `linear-gradient(to top,transparent 0%,rgba(0,0,0,.96) ${Math.min(20, feather)}%,#000 ${top}%,transparent 100%),linear-gradient(to right,transparent 0%,#000 ${side}%,#000 ${100 - side}%,transparent 100%)`;
    return `#frameless-gift-stage{align-items:flex-end!important;justify-content:center!important;padding-bottom:${bottomPx}px!important}
.frameless-video{width:100%!important;height:${heightVh}dvh!important;object-fit:cover!important;object-position:center bottom!important;opacity:${opacity}!important;mix-blend-mode:${blend}!important;transform:scale(${scale})!important;-webkit-mask-image:${mask}!important;-webkit-mask-composite:destination-in!important;mask-image:${mask}!important;mask-composite:intersect!important}
.animated-img-gift{width:${Math.round(190 * scale)}px!important;height:${Math.round(190 * scale)}px!important;margin-bottom:${bottomPx + 70}px!important;opacity:${opacity}!important}`;
  }

  // ------------------------------------------------------- ops applier ---
  const touched = { txt: new Set(), img: new Set(), bg: new Set() };
  const injected = new Set();

  let seeded = false;
  function applyOps(ops) {
    if (!seeded) {
      // ئەو شتانەی پێشبارکردن گۆڕیونی، تا ئەگەر ڕێکخستنەکە لابرابێت بگەڕێنەوە بۆ بنەڕەت
      seeded = true;
      qsa('[data-yk-ot]').forEach((el) => touched.txt.add(el));
      qsa('img[data-yk-os]').forEach((el) => touched.img.add(el));
      qsa('[data-yk-ref]:not(img)').forEach((el) => touched.bg.add(el));
    }
    let st = document.getElementById('ykAdminCss');
    if (!st) { st = document.createElement('style'); st.id = 'ykAdminCss'; document.head.appendChild(st); }
    const cssText = ops.g + '\n' + ops.css;
    if (st.textContent !== cssText) st.textContent = cssText;
    document.getElementById('ykBootCss')?.remove();

    // HTML (دوگمە و کارتە زیادکراوەکان)
    const keep = new Set();
    ops.html.forEach(([id, h, anchor, pos, sig]) => {
      let el = document.getElementById(id);
      if (!h) { if (el) el.remove(); return; }
      keep.add(id);
      injected.add(id);
      if (el && el.getAttribute('data-sig') === sig) return;
      const host = el ? null : qsa(anchor)[0];
      if (!el && !host) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = h;
      const node = tmp.firstElementChild;
      if (!node) return;
      node.setAttribute('data-sig', sig);
      if (el) el.replaceWith(node);
      else host.insertAdjacentElement(pos === 'afterend' ? 'afterend' : 'beforeend', node);
    });
    injected.forEach((id) => { if (!keep.has(id)) { document.getElementById(id)?.remove(); injected.delete(id); } });

    // نووسین
    const tNow = new Set();
    ops.txt.forEach(([sel, text, node]) => qsa(sel).forEach((el) => {
      tNow.add(el);
      const tn = node != null ? el.childNodes[node] : null;
      if (node != null && (!tn || tn.nodeType !== 3)) return;
      if (!el.hasAttribute('data-yk-ot')) el.setAttribute('data-yk-ot', tn ? tn.nodeValue : el.textContent);
      if (tn) { if (tn.nodeValue !== text) tn.nodeValue = text; }
      else if (el.textContent !== text) el.textContent = text;
    }));
    touched.txt.forEach((el) => {
      if (tNow.has(el) || !el.isConnected) return;
      const o = el.getAttribute('data-yk-ot');
      if (o != null) {
        const tn = Array.from(el.childNodes).find((n) => n.nodeType === 3 && n.nodeValue.trim());
        if (el.children.length && tn) tn.nodeValue = o; else if (!el.children.length) el.textContent = o;
      }
      el.removeAttribute('data-yk-ot');
    });
    touched.txt = tNow;

    // وێنە
    const iNow = new Set();
    ops.img.forEach(([sel, ref]) => qsa(sel).forEach((el) => { iNow.add(el); setImg(el, ref); }));
    touched.img.forEach((el) => {
      if (iNow.has(el) || !el.isConnected) return;
      const o = el.getAttribute('data-yk-os');
      el.__ykRef = null;
      el.removeAttribute('data-yk-ref');
      if (o != null) el.setAttribute('src', o);
      el.classList.add('yk-in');
    });
    touched.img = iNow;

    // باکگراوند
    const bNow = new Set();
    ops.bg.forEach(([sel, ref, tpl]) => qsa(sel).forEach((el) => { bNow.add(el); setBg(el, ref, tpl); }));
    touched.bg.forEach((el) => {
      if (bNow.has(el) || !el.isConnected) return;
      el.__ykBg = null;
      el.removeAttribute('data-yk-ref');
      el.style.removeProperty('background-image');
    });
    touched.bg = bNow;
  }

  function setImg(el, ref) {
    if (!el.hasAttribute('data-yk-os')) el.setAttribute('data-yk-os', el.getAttribute('src') || '');
    if (el.__ykRef === ref) return;
    if (el.getAttribute('data-yk-ref') === ref && el.classList.contains('yk-in') && !el.__ykRef) { el.__ykRef = ref; return; }
    el.__ykRef = ref;
    el.setAttribute('data-yk-ref', ref);
    if (ref === INLINE) return;
    const show = () => { if (el.__ykRef === ref) el.classList.add('yk-in'); };
    Media.resolve(ref).then((url) => {
      if (el.__ykRef !== ref) return;
      if (!url) {
        // فایلەکە نەدۆزرایەوە: وێنەی بنەڕەت پیشان بدە نەک شوێنێکی بەتاڵ
        const o = el.getAttribute('data-yk-os');
        if (o) el.setAttribute('src', o);
        show();
        return;
      }
      if (el.getAttribute('src') === url && el.complete && el.naturalWidth) { show(); return; }
      el.classList.remove('yk-in');
      el.addEventListener('load', show, { once: true });
      el.addEventListener('error', show, { once: true });
      el.setAttribute('src', url);
      if (el.complete && el.naturalWidth) show();
    });
  }

  function setBg(el, ref, tpl) {
    const key = ref + '|' + tpl;
    if (el.__ykBg === key) return;
    el.__ykBg = key;
    el.setAttribute('data-yk-ref', ref);
    Media.resolve(ref).then((url) => {
      if (el.__ykBg !== key || !url) return;
      el.style.setProperty('background-image', tpl.split('{u}').join(cssStr(url)), 'important');
    });
  }

  // ------------------------------------------------------------ refresh ---
  function scheduleRefresh(reason) {
    if (state.refreshTimer) return;
    state.refreshTimer = setTimeout(() => { state.refreshTimer = 0; refresh(reason); }, 30);
  }

  // لینکی دوگمەی بانەر و بانەری «یاری زیاتر» لە پەڕەی سەرەکی
  function wireHome() {
    if (!IS_HOME) return;
    const h = get('hero') || {};
    const jb = document.querySelector('.join-btn');
    if (jb) {
      if (!jb.__ykOrig) jb.__ykOrig = jb.onclick;
      jb.onclick = h.btnUrl ? () => go(h.btnUrl) : jb.__ykOrig;
    }
    const cs = document.querySelector('.coming-soon-img-box');
    if (cs) {
      if (!cs.__ykOrig) cs.__ykOrig = cs.onclick;
      cs.onclick = (h.comingSoonUrl || h.comingSoonMsg)
        ? () => { if (h.comingSoonUrl) go(h.comingSoonUrl); else if (typeof window.showMessage === 'function') window.showMessage(h.comingSoonMsg); else toast(h.comingSoonMsg); }
        : cs.__ykOrig;
    }
  }

  function refresh() {
    const ops = buildOps();
    applyOps(ops);
    wireHome();
    applyPositions();
    renderMinigames();
    renderSystem();
    if (IS_ROOM) { syncRadio(); notifyGifts(); }
    const pageReady = allLoaded(nodesForPage().filter((n) => !LATE_NODES.includes(n)));
    if (pageReady && !state.ready) {
      state.ready = true;
      D.classList.remove('yk-cold');
    }
    if (pageReady && !Object.keys(state.preview).length) saveCaches(ops);
    state.listeners.forEach((fn) => { try { fn(); } catch (e) {} });
  }

  function stripInline(v) {
    if (typeof v === 'string') return v.length > 6000 && v.indexOf('data:') === 0 ? INLINE : v;
    if (Array.isArray(v)) return v.map(stripInline);
    if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach((k) => { o[k] = stripInline(v[k]); }); return o; }
    return v;
  }

  function saveCaches(ops) {
    try {
      const keepNodes = {};
      NODES_ALL.forEach((n) => { if (state.loaded.has(n) && n !== 'radio_tracks' && n !== 'cdn_config') keepNodes[n] = stripInline(cfg[n]); });
      let prev = {};
      try { prev = JSON.parse(localStorage.getItem(LS_CFG) || '{}') || {}; } catch (e) {}
      localStorage.setItem(LS_CFG, JSON.stringify(Object.assign(prev, keepNodes)));
    } catch (e) {}
    try {
      let boot = null;
      try { boot = JSON.parse(localStorage.getItem(LS_BOOT) || 'null'); } catch (e) {}
      if (!boot || typeof boot !== 'object') boot = { pages: {} };
      boot.v = 2;
      boot.g = ops.g;
      boot.pages = boot.pages || {};
      boot.pages[PAGE_KEY] = { css: ops.css, txt: ops.txt, img: stripInline(ops.img), bg: stripInline(ops.bg), html: ops.html };
      localStorage.setItem(LS_BOOT, JSON.stringify(boot));
    } catch (e) {}
  }

  // ----------------------------------------------------- button actions ---
  function go(url) {
    url = safeUrl(url);
    if (!url) return;
    if (isExternal(url)) window.open(url, '_blank', 'noopener');
    else location.href = url;
  }

  function actionOf(b) {
    if (b.action) return b.action;
    if (b.openMode === 'popup' && b.url) return 'popup';
    if (b.url) return isExternal(b.url) ? 'link' : 'page';
    return 'poster';
  }

  function runAction(b) {
    if (!b) return;
    const a = actionOf(b);
    if (a === 'popup' && b.url) openFrame(b.title, b.url);
    else if ((a === 'page' || a === 'link') && b.url) go(b.url);
    else openPoster({ title: b.title, img: b.posterImg || b.img, text: b.posterText, btnText: b.posterBtn, url: b.posterUrl });
  }

  function dragging() { return document.body.classList.contains('yk-dragging-mode') || document.body.classList.contains('yk-edit-mode'); }

  const RT_CSS = `
.yk-ov{position:fixed;inset:0;z-index:9999996;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(3,5,16,.78);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);font-family:'Vazirmatn',sans-serif;direction:rtl;color:#eef1fb;animation:ykFade .2s ease}
@keyframes ykFade{from{opacity:0}to{opacity:1}}
@keyframes ykRise{from{transform:translateY(24px);opacity:.4}to{transform:none;opacity:1}}
.yk-ov-card{position:relative;width:100%;max-width:380px;background:linear-gradient(180deg,#18214a,#0c1230);border:1px solid rgba(255,215,94,.45);border-radius:22px;padding:16px;text-align:center;box-shadow:0 30px 70px rgba(0,0,0,.7);animation:ykRise .28s cubic-bezier(.2,.9,.3,1)}
.yk-ov-card img{display:block;width:100%;max-height:300px;object-fit:contain;border-radius:14px;margin-bottom:12px;background:#0a0f26}
.yk-ov-card h3{margin:0 0 6px;font-size:17px;font-weight:900;color:#ffd75e}
.yk-ov-card p{margin:0 0 14px;font-size:13.5px;line-height:1.75;color:#c9d0ea;white-space:pre-wrap}
.yk-ov-x{position:absolute;top:10px;left:10px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:15px;cursor:pointer;z-index:2}
.yk-ov-go{width:100%;border:0;border-radius:14px;padding:12px;font:900 14px 'Vazirmatn',sans-serif;color:#2a1800;background:linear-gradient(180deg,#ffe38a,#f4a419);cursor:pointer;box-shadow:0 8px 18px rgba(244,164,25,.3)}
.yk-frame{align-items:flex-end;padding:0}
.yk-frame-box{width:100%;max-width:520px;height:86dvh;display:flex;flex-direction:column;background:#0a0f26;border-radius:22px 22px 0 0;border-top:2px solid #ffd75e;overflow:hidden;animation:ykRise .28s cubic-bezier(.2,.9,.3,1)}
.yk-frame-hd{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#121a3d;border-bottom:1px solid rgba(255,255,255,.08)}
.yk-frame-hd b{flex:1;font-size:14px;font-weight:900;color:#ffd75e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}
.yk-frame-hd a,.yk-frame-hd button{border:0;border-radius:999px;padding:6px 12px;font:800 12px 'Vazirmatn',sans-serif;cursor:pointer;text-decoration:none}
.yk-frame-hd a{background:rgba(255,255,255,.1);color:#dbe3ff}.yk-frame-hd button{background:#ef4565;color:#fff}
.yk-frame-box iframe{flex:1;width:100%;border:0;background:#000}
#ykAnnounce{position:fixed;top:10px;left:50%;transform:translate(-50%,-140%);z-index:999985;width:calc(100% - 20px);max-width:460px;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:rgba(14,19,46,.96);border:1px solid rgba(255,215,94,.4);box-shadow:0 14px 36px rgba(0,0,0,.6);font-family:'Vazirmatn',sans-serif;direction:rtl;color:#eef1fb;transition:transform .4s cubic-bezier(.2,.9,.3,1)}
#ykAnnounce.on{transform:translate(-50%,0)}
#ykAnnounce .yk-an-i{flex:0 0 34px;height:34px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:var(--an,#f4a419);color:#1a1000;font-size:15px}
#ykAnnounce .yk-an-t{flex:1;font-size:13px;font-weight:700;line-height:1.6;cursor:pointer}
#ykAnnounce .yk-an-x{border:0;background:none;color:#8f9bc0;font-size:16px;cursor:pointer;padding:4px}
#ykMaintLock{position:fixed;inset:0;z-index:9999990;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;background:radial-gradient(circle at 50% 30%,#1a2660,#050816);color:#fff;font-family:'Vazirmatn',sans-serif;direction:rtl}
#ykMaintLock .mi{width:76px;height:76px;border-radius:24px;display:flex;align-items:center;justify-content:center;font-size:34px;color:#1a1000;background:linear-gradient(180deg,#ffe38a,#f4a419);box-shadow:0 0 40px rgba(244,164,25,.35)}
#ykMaintLock h2{margin:6px 0 0;font-size:21px;font-weight:900;color:#ffd75e}
#ykMaintLock p{margin:0;max-width:340px;font-size:14px;line-height:1.8;color:#c9d0ea}
#ykAdminFlag{position:fixed;top:8px;right:8px;z-index:999980;padding:5px 11px;border-radius:999px;background:#ef4565;color:#fff;font:800 11px 'Vazirmatn',sans-serif;direction:rtl;box-shadow:0 6px 16px rgba(0,0,0,.5);cursor:pointer}
#ykAdminFab{position:fixed;bottom:96px;left:14px;z-index:999970;width:46px;height:46px;border-radius:50%;border:2px solid #ffd75e;background:radial-gradient(circle at 50% 30%,#26336e,#0b1029);color:#ffd75e;font-size:19px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 10px 24px rgba(0,0,0,.6),0 0 0 4px rgba(255,215,94,.12)}
#ykAdminFab.busy i{animation:ykSpin 1s linear infinite}
@keyframes ykSpin{to{transform:rotate(360deg)}}
#ykAdmToast{position:fixed;top:14px;left:50%;transform:translate(-50%,-130%);z-index:99999999;display:flex;align-items:center;gap:9px;max-width:calc(100% - 24px);padding:10px 16px;border-radius:14px;font:800 13px 'Vazirmatn',sans-serif;direction:rtl;color:#eef1fb;background:rgba(14,19,46,.97);border:1px solid rgba(255,255,255,.12);box-shadow:0 14px 36px rgba(0,0,0,.6);transition:transform .32s cubic-bezier(.2,.9,.3,1);pointer-events:none}
#ykAdmToast.on{transform:translate(-50%,0)}
#ykAdmToast i{font-size:15px}
#ykLiveRadioWidget{position:fixed;top:108px;left:12px;z-index:45;display:none;align-items:center;gap:8px;padding:4px 12px 4px 5px;border-radius:999px;background:rgba(14,19,46,.92);border:1px solid rgba(255,215,94,.55);color:#fff;font:800 10.5px 'Vazirmatn',sans-serif;direction:rtl;box-shadow:0 8px 20px rgba(0,0,0,.6);cursor:pointer}
#ykLiveRadioWidget .yk-rd{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:conic-gradient(#ffd75e,#f4a419,#ffd75e);color:#1a1000;font-size:12px;animation:ykSpin 3.2s linear infinite}
#ykLiveRadioWidget.muted .yk-rd{animation-play-state:paused;filter:grayscale(1)}
body.yk-dragging-mode [data-yk-drag-id]{outline:2px dashed #2dd4bf!important;outline-offset:3px!important;cursor:grab!important;touch-action:none!important}
`;

  function ensureRtCss() {
    if (document.getElementById('ykAdminRtCss')) return;
    const st = document.createElement('style');
    st.id = 'ykAdminRtCss';
    st.textContent = RT_CSS;
    (document.head || D).appendChild(st);
  }

  function overlay(id, cls, inner, onClose) {
    ensureRtCss();
    document.getElementById(id)?.remove();
    const ov = document.createElement('div');
    ov.id = id;
    ov.className = 'yk-ov ' + (cls || '');
    ov.innerHTML = inner;
    const close = () => { ov.remove(); if (onClose) onClose(); };
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-close]')) close(); });
    document.body.appendChild(ov);
    return ov;
  }

  function openFrame(title, url) {
    url = safeUrl(url);
    if (!url) return;
    const ov = overlay('ykFrameOv', 'yk-frame', `<div class="yk-frame-box"><div class="yk-frame-hd"><b>${esc(title || '')}</b><a href="${esc(url)}" target="_blank" rel="noopener">کردنەوە لە پەنجەرەی نوێ</a><button type="button" data-close>داخستن</button></div><iframe allow="autoplay; fullscreen; microphone" referrerpolicy="no-referrer"></iframe></div>`);
    ov.querySelector('iframe').src = url;
  }

  function openPoster(p) {
    const ov = overlay('ykPosterOv', '', `<div class="yk-ov-card"><button type="button" class="yk-ov-x" data-close aria-label="داخستن">✕</button>${p.img ? '<img alt="">' : ''}${p.title ? `<h3>${esc(p.title)}</h3>` : ''}${p.text ? `<p>${esc(p.text)}</p>` : ''}<button type="button" class="yk-ov-go">${esc(p.btnText || (p.url ? 'بینین' : 'باشە'))}</button></div>`);
    if (p.img) Media.resolve(p.img).then((u) => { const im = ov.querySelector('img'); if (im) { if (u) im.src = u; else im.remove(); } });
    ov.querySelector('.yk-ov-go').onclick = () => { ov.remove(); if (p.url) go(p.url); };
  }

  // --------------------------------------------- room games (voice room) ---
  function renderMinigames() {
    if (!IS_ROOM) return;
    const box = document.querySelector('#roomGamesModal .drawer-box');
    if (!box) return;
    let grid = box.querySelector('#ykDynamicRoomGamesGrid');
    if (!grid) {
      grid = box.querySelector('div[style*="grid-template-columns"]');
      if (!grid) return;
      grid.id = 'ykDynamicRoomGamesGrid';
    }
    const items = listOf(get('room_minigames')).filter(isShown);
    const sig = hash(JSON.stringify(items));
    if (grid.getAttribute('data-sig') === sig) return;
    grid.setAttribute('data-sig', sig);
    grid.querySelectorAll('.yk-mg-x').forEach((el) => el.remove());
    items.forEach((mg) => {
      const card = document.createElement('div');
      card.className = 'yk-mini-game-card yk-mg-x';
      card.onclick = () => openMinigame(mg.id);
      card.innerHTML = `${mg.img ? '<img alt="" style="width:42px;height:42px;border-radius:12px;object-fit:cover;border:1.5px solid rgba(255,214,92,.6)">' : `<i class="fa-solid ${iconCls(mg.icon, 'fa-gamepad')}" style="font-size:24px;color:#fde047"></i>`}<div style="font-size:11.5px;font-weight:900;text-align:center">${esc(mg.title || '')}</div>${mg.badge ? `<span style="font-size:9.5px;color:#fde047">${esc(mg.badge)}</span>` : ''}`;
      if (mg.img) Media.resolve(mg.img).then((u) => { const im = card.querySelector('img'); if (im) im.src = u || 'images.png/controller.png'; });
      grid.appendChild(card);
    });
  }

  function openMinigame(id) {
    const mg = (cfg.room_minigames || {})[id];
    if (!mg) return;
    document.getElementById('roomGamesModal')?.classList.remove('open');
    if (mg.mode === 'image_only' || !mg.url) openPoster({ title: mg.title, img: mg.img, text: mg.text });
    else if (mg.mode === 'iframe') openFrame(mg.title, mg.url);
    else go(mg.url);
  }

  // ------------------------------------------------------------- gifts ---
  let giftsSig = '';
  function getExtraGifts() {
    return listOf(get('extra_gifts')).filter(isShown).map((g) => ({
      id: g.id, name: g.name || 'دیاری', currency: g.currency === 'gold' ? 'gold' : 'diamonds',
      price: Math.max(1, Number(g.price) || 1), duration: num(g.duration, 5, 1, 30),
      img: Media.peek(g.img), video: Media.peek(g.video), imgRef: g.img || '', videoRef: g.video || ''
    }));
  }
  function notifyGifts() {
    const list = listOf(get('extra_gifts'));
    const refs = [];
    list.forEach((g) => { if (Media.isRef(g.img)) refs.push(g.img); if (Media.isRef(g.video)) refs.push(g.video); });
    Promise.all(refs.map((r) => Media.resolve(r))).then(() => {
      const sig = hash(JSON.stringify(getExtraGifts()));
      if (sig === giftsSig) return;
      giftsSig = sig;
      try { if (typeof window.renderGiftsGrid === 'function' && document.getElementById('giftDrawerOverlay')?.classList.contains('open')) window.renderGiftsGrid(); } catch (e) {}
      try { if (typeof window.preloadGiftVideos === 'function') setTimeout(window.preloadGiftVideos, 60); } catch (e) {}
    });
  }

  // ------------------------------------------------------------- radio ---
  let audio = null, radioSrc = '';
  function syncRadio() {
    const st = get('radio_live') || {};
    let w = document.getElementById('ykLiveRadioWidget');
    if (!st.playing || !st.url) {
      if (w) w.style.display = 'none';
      if (audio) { try { audio.pause(); } catch (e) {} }
      radioSrc = '';
      return;
    }
    ensureRtCss();
    if (!w) {
      w = document.createElement('div');
      w.id = 'ykLiveRadioWidget';
      w.setAttribute('data-yk-drag-id', 'ykLiveRadioWidget');
      w.onclick = () => { if (dragging() || !audio) return; audio.muted = !audio.muted; w.classList.toggle('muted', audio.muted); const h = w.querySelector('.yk-rh'); if (h) h.textContent = audio.muted ? 'بێدەنگە — دەست لێبدە' : 'دەست لێبدە بۆ بێدەنگکردن'; };
      document.body.appendChild(w);
      applyPositions();
    }
    w.style.display = 'flex';
    w.innerHTML = `<span class="yk-rd"><i class="fa-solid fa-music"></i></span><span><span style="display:block;color:#ffd75e">${esc(st.title || 'ڕادیۆی ژوور')}</span><span class="yk-rh" style="display:block;font-size:8.5px;color:#aab4d8">${audio && audio.muted ? 'بێدەنگە — دەست لێبدە' : 'دەست لێبدە بۆ بێدەنگکردن'}</span></span>`;
    if (!audio) { audio = new Audio(); audio.loop = true; }
    audio.volume = num(st.volume, 0.7, 0, 1);
    if (radioSrc === st.url) return;
    radioSrc = st.url;
    Media.resolve(st.url).then((u) => {
      if (radioSrc !== st.url || !u) return;
      audio.src = u;
      audio.play().catch(() => {
        const unlock = () => { if (radioSrc) audio.play().catch(() => {}); document.removeEventListener('pointerdown', unlock); };
        document.addEventListener('pointerdown', unlock);
      });
    });
  }

  // ---------------------------------------------------- system screens ---
  function renderSystem() {
    const sys = get('system_state') || {};
    // داخستنی ئەپ بۆ چاکسازی
    const lock = document.getElementById('ykMaintLock');
    if (sys.maintenance && !state.isOwner && document.body) {
      if (!lock) {
        ensureRtCss();
        const el = document.createElement('div');
        el.id = 'ykMaintLock';
        el.innerHTML = `<div class="mi"><i class="fa-solid fa-screwdriver-wrench"></i></div><h2>ئەپەکە نوێ دەکرێتەوە</h2><p></p>`;
        document.body.appendChild(el);
      }
      document.getElementById('ykMaintLock').querySelector('p').textContent = sys.maintenanceMsg || 'خەریکی زیادکردنی شتی نوێین، بەم زووانە دەگەڕێینەوە.';
    } else if (lock) lock.remove();
    // نیشانەیەک بۆ بەڕێوەبەر تا لەبیری نەچێت
    const flag = document.getElementById('ykAdminFlag');
    if (sys.maintenance && state.isOwner && document.body) {
      if (!flag) {
        ensureRtCss();
        const f = document.createElement('div');
        f.id = 'ykAdminFlag';
        f.textContent = 'دۆخی چاکسازی چالاکە';
        f.onclick = () => openStudio('maintenance');
        document.body.appendChild(f);
      }
    } else if (flag) flag.remove();
    renderPopup(sys);
    renderAnnouncement();
  }

  let popupShownKey = '';
  function renderPopup(sys) {
    if (!sys.popupActive || !sys.popupImg && !sys.popupTitle) return;
    const pages = sys.popupPages || 'home';
    if (pages === 'home' && !IS_HOME) return;
    if (pages === 'app' && !APP_PAGES.includes(PAGE_NAME) && !IS_ROOM) return;
    const key = 'yk_promo_' + (sys.updatedAt || '0');
    if (popupShownKey === key) return;
    const freq = sys.popupFreq || 'session';
    try {
      if (freq === 'once' && localStorage.getItem(key)) return;
      if (freq === 'session' && sessionStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
      sessionStorage.setItem(key, '1');
    } catch (e) {}
    popupShownKey = key;
    setTimeout(() => openPoster({ title: sys.popupTitle, img: sys.popupImg, text: sys.popupText, btnText: sys.popupBtn, url: sys.popupUrl }), 700);
  }

  let annShown = '';
  function renderAnnouncement() {
    const a = get('announcement');
    if (!a || !a.text || !a.id) return;
    if (a.until && Date.now() > a.until) return;
    if (annShown === a.id) return;
    const seenKey = 'yk_ann_seen_' + a.id;
    try { if (localStorage.getItem(seenKey)) return; } catch (e) {}
    if (!document.body) return;
    annShown = a.id;
    ensureRtCss();
    document.getElementById('ykAnnounce')?.remove();
    const tones = { gold: ['#f4a419', 'fa-bullhorn'], info: ['#5aaeff', 'fa-circle-info'], alert: ['#ef4565', 'fa-triangle-exclamation'], gift: ['#3ee0a5', 'fa-gift'] };
    const tone = tones[a.tone] || tones.gold;
    const el = document.createElement('div');
    el.id = 'ykAnnounce';
    el.style.setProperty('--an', tone[0]);
    el.innerHTML = `<span class="yk-an-i"><i class="fa-solid ${tone[1]}"></i></span><span class="yk-an-t"></span><button type="button" class="yk-an-x" aria-label="داخستن">✕</button>`;
    el.querySelector('.yk-an-t').textContent = a.text;
    const close = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 450); try { localStorage.setItem(seenKey, '1'); } catch (e) {} };
    el.querySelector('.yk-an-x').onclick = close;
    el.querySelector('.yk-an-t').onclick = () => { close(); if (a.link) go(a.link); };
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    setTimeout(close, 12000);
  }

  function renderBan() {
    if (!state.banned || state.isOwner || !document.body) { document.getElementById('ykBanLock')?.remove(); return; }
    ensureRtCss();
    let el = document.getElementById('ykBanLock');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ykBanLock';
      el.style.cssText = 'position:fixed;inset:0;z-index:99999995;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;background:#05030f;color:#fff;font-family:Vazirmatn,sans-serif;direction:rtl';
      el.innerHTML = '<div style="font-size:50px">🚫</div><h2 style="margin:0;color:#fb7185;font-size:20px;font-weight:900">ئەم هەژمارە ڕاگیراوە</h2><p style="margin:0;max-width:340px;color:#cbd5e1;font-size:13.5px;line-height:1.8"></p>';
      document.body.appendChild(el);
    }
    el.querySelector('p').textContent = state.banReason || 'بەهۆی سەرپێچیکردن لە یاساکانی یاری کوردی، هەژمارەکەت لەلایەن بەڕێوەبەرەوە ڕاگیراوە.';
  }

  // ------------------------------------------------- dragged positions ---
  function tagDraggable() {
    ['#ykAdminFab', '#ykLiveRadioWidget', '.notif-btn', '.profile-pic', '.brand-logo', '.join-btn', '.top-circle-btn', '.ctrl-btn', '#ykInGameSkinDock'].forEach((sel) => {
      qsa(sel).forEach((el, idx) => {
        if (!el.getAttribute('data-yk-drag-id')) el.setAttribute('data-yk-drag-id', el.id || `${sel.replace(/[^a-zA-Z0-9]/g, '')}_${idx}`);
      });
    });
  }
  const FIXED_DRAG = ['ykAdminFab', 'ykLiveRadioWidget', 'ykInGameSkinDock'];
  function applyPositions() {
    tagDraggable();
    const pos = (get('button_positions') || {})[PAGE_KEY] || {};
    Object.keys(pos).forEach((dragId) => {
      const c = pos[dragId];
      const el = document.querySelector(`[data-yk-drag-id="${sid(dragId).replace(/"/g, '')}"]`) || document.getElementById(dragId);
      if (!el || !c) return;
      if (FIXED_DRAG.includes(el.id)) {
        Object.assign(el.style, { position: 'fixed', left: num(c.leftPct, 5, 0, 96) + '%', top: num(c.topPct, 80, 0, 96) + '%', bottom: 'auto', right: 'auto', transform: 'none' });
      } else {
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        el.style.transform = `translate3d(${num(c.dx, 0, -3000, 3000)}px,${num(c.dy, 0, -3000, 3000)}px,0)`;
        el.setAttribute('data-yk-dx', num(c.dx, 0, -3000, 3000));
        el.setAttribute('data-yk-dy', num(c.dy, 0, -3000, 3000));
      }
    });
  }

  // ------------------------------------------------------------ studio ---
  let studioP = null;
  function loadStudio() {
    if (window.YariStudio) return Promise.resolve(window.YariStudio);
    if (studioP) return studioP;
    studioP = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = STUDIO_SRC;
      s.onload = () => (window.YariStudio ? res(window.YariStudio) : rej(new Error('studio')));
      s.onerror = () => { studioP = null; rej(new Error('load')); };
      document.head.appendChild(s);
    });
    return studioP;
  }

  function openStudio(view) {
    if (!state.isOwner) return;
    const fab = document.getElementById('ykAdminFab');
    if (fab) fab.classList.add('busy');
    loadStudio().then((S) => { fab && fab.classList.remove('busy'); S.open(view); })
      .catch(() => { fab && fab.classList.remove('busy'); toast('پانێڵی بەڕێوەبەر بار نەبوو — ئینتەرنێتەکەت بپشکنە', true); });
  }

  function mountFab() {
    if (document.getElementById('ykAdminFab') || !document.body) return;
    ensureRtCss();
    const b = document.createElement('button');
    b.id = 'ykAdminFab';
    b.type = 'button';
    b.title = 'پانێڵی بەڕێوەبەر';
    b.setAttribute('aria-label', 'پانێڵی بەڕێوەبەر');
    b.setAttribute('data-yk-drag-id', 'ykAdminFab');
    b.innerHTML = '<i class="fa-solid fa-sun"></i>';
    b.onclick = () => { if (!dragging()) openStudio(); };
    document.body.appendChild(b);
    applyPositions();
  }

  // ------------------------------------------------------------- toast ---
  let toastT = 0;
  function toast(msg, isError) {
    if (!document.body) return;
    ensureRtCss();
    let t = document.getElementById('ykAdmToast');
    if (!t) { t = document.createElement('div'); t.id = 'ykAdmToast'; document.body.appendChild(t); }
    t.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}" style="color:${isError ? '#ff6f86' : '#2dd4bf'}"></i><span></span>`;
    t.querySelector('span').textContent = String(msg || '');
    requestAnimationFrame(() => t.classList.add('on'));
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2800);
  }

  // ------------------------------------------------------ writes (admin) ---
  function setLocal(path, value) {
    const parts = String(path).split('/').filter(Boolean);
    if (parts[0] !== 'system_config' || parts.length < 2) return;
    const node = parts[1];
    if (!(node in cfg)) return;
    if (parts.length === 2) { cfg[node] = LIST_NODES.includes(node) ? (value || {}) : clone(value); return; }
    if (!cfg[node] || typeof cfg[node] !== 'object') cfg[node] = {};
    let o = cfg[node];
    for (let i = 2; i < parts.length - 1; i++) { if (!o[parts[i]] || typeof o[parts[i]] !== 'object') o[parts[i]] = {}; o = o[parts[i]]; }
    const last = parts[parts.length - 1];
    if (value == null) delete o[last]; else o[last] = clone(value);
  }
  async function write(path, value) {
    if (!state.isOwner) throw new Error('تەنها بەڕێوەبەر دەتوانێت');
    const db = await whenDb();
    setLocal(path, value);
    await db.ref(path).set(value == null ? null : value);
    scheduleRefresh('write');
  }
  async function patch(path, obj) {
    if (!state.isOwner) throw new Error('تەنها بەڕێوەبەر دەتوانێت');
    const db = await whenDb();
    Object.keys(obj).forEach((k) => setLocal(path + '/' + k, obj[k]));
    await db.ref(path).update(obj);
    scheduleRefresh('write');
  }
  function log(text) {
    if (!state.isOwner) return;
    whenDb().then((db) => db.ref('admin_log').push({ by: adminEmail(), a: String(text).slice(0, 200), ts: Date.now() })).catch(() => {});
  }
  function preview(node, value) {
    if (value === undefined) delete state.preview[node];
    else state.preview[node] = value;
    refresh();
  }

  // --------------------------------------------------------- public API ---
  window.YariAdmin = {
    __v: 8,
    // بۆ فایلەکانی تر
    isAdmin: () => state.isOwner === true,
    showToast: toast,
    processImageFromGallery: processImage,
    getExtraGifts,
    // کارەکانی سەر پەڕە
    btn(id) { if (dragging()) return; runAction((cfg.custom_buttons || {})[id]); },
    openX(id) { if (dragging()) return; const x = (cfg.extra_games || {})[id]; if (x && x.url) go(x.url); else if (x) openPoster({ title: x.title, img: x.img, text: x.desc }); },
    openMinigame,
    // بۆ ستۆدیۆ
    cfg, state, media: Media, PAGES, BUILTIN_CARDS, HERO_DEFAULTS, BTN_COLORS, PAGE_KEY, PAGE_TAG, IS_HOME, IS_ROOM, INLINE,
    esc, sid, hex6, listOf, visOf, safeUrl, isExternal, iconCls, btnPages, actionOf,
    whenDb, watchAll, whenLoaded, allLoaded, refresh, write, patch, log, preview, refCount, adminEmail,
    processImage, readFile, runAction, openFrame, openPoster, go, openStudio, loadStudio, applyPositions, giftStageCss,
    onChange(fn) { state.listeners.push(fn); return () => { state.listeners = state.listeners.filter((f) => f !== fn); }; }
  };

  // پیشاندانی یەکەمجار لە داتای پاشەکەوتکراو (پێش هاتنی Firebase)
  // کارتە کۆنەکان کە data-card یان نییە ناسنامەیان پێدەدرێت
  function tagCards() {
    qsa('.games-grid .game-card:not([data-card]):not(.yk-xcard)').forEach((card) => {
      const m = (card.getAttribute('onclick') || '').match(/openGame\('([^']+)'/);
      if (m) card.setAttribute('data-card', m[1].replace('.html', '').replace(/[^a-zA-Z0-9_-]/g, '_'));
    });
  }
  function firstPaint() {
    ensureRtCss();
    if (IS_HOME) tagCards();
    try { applyOps(buildOps()); } catch (e) {}
    renderMinigames();
  }
  if (document.body) firstPaint();
  document.addEventListener('DOMContentLoaded', () => { if (IS_HOME) tagCards(); scheduleRefresh('dom'); }, { once: true });
  window.addEventListener('load', () => scheduleRefresh('load'));
})();

// گۆڕینی خۆکاری ئیمۆجیی 🪙 بۆ سکەی زێڕینی FontAwesome لە هەموو پەڕەکاندا
(function autoUpgradeGoldCoinIcons() {
  const replaceCoins = (root) => {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && n.nodeValue.includes('🪙')) nodes.push(n);
    }
    nodes.forEach((textNode) => {
      const parent = textNode.parentElement;
      if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE' || parent.tagName === 'TEXTAREA' || parent.closest('#ykStudio')) return;
      const span = document.createElement('span');
      span.innerHTML = textNode.nodeValue.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(
        /🪙/g,
        '<i class="fa-solid fa-coins" style="color:#ffd000; filter:drop-shadow(0 1px 4px rgba(0,0,0,0.6));"></i>'
      );
      parent.replaceChild(span, textNode);
    });
  };
  const start = () => {
    replaceCoins(document.body);
    const obs = new MutationObserver((muts) => {
      muts.forEach((m) => m.addedNodes.forEach((node) => {
        if (node.nodeType === 1) replaceCoins(node);
      }));
    });
    obs.observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', start);
  else start();
})();