// =============================================================================
// YARI KURDI — SOCIAL CORE + STORIES  (social-engine.js)
// بنەمای کۆمەڵایەتی: زانیاریی یاریزانان، یوزەرنەیم، نیکنەیم، وێنە، ئۆنلاین، هاوڕێیەتی، نامە، ستۆری
// پێویستە پێش friends-engine.js و chat-engine.js بار بکرێت
//
// داتابەیس:
//   players/<uid>/{name, avatar, username, unameAt, nickLog:{d,n}, storyLast, storyCount, lastSeen}
//   usernames/<username> = uid                 (هەر یوزەرنەیمێک تەنها بۆ یەک کەس)
//   stories/<uid>/<sid> = {t, ty:'img'|'txt', img, txt, bg, cap}
//   storyViews/<uid>/<sid>/<viewer> = {t, n}
//   onlinePlayers/<uid> = {n, l, t}
// =============================================================================
(function () {
    'use strict';
    if (window.YariSocial) return;
    const DEF_AV = 'images.png/controller.png';
    const DAY = 86400000, STORY_LIFE = DAY;
    const KD = '٠١٢٣٤٥٦٧٨٩';
    const kd = n => String(n).replace(/\d/g, d => KD[d]);
    const fmt = n => kd(Math.round(Number(n) || 0).toLocaleString('en-US'));

    const ok = () => !!(window.firebase && firebase.apps && firebase.apps.length);
    const db = () => firebase.database();
    const TS = () => firebase.database.ServerValue.TIMESTAMP;
    function myUid() {
        try { const u = ok() && firebase.auth().currentUser; if (u && u.uid) return u.uid; } catch (e) { }
        return localStorage.getItem('yk_player_uid') || '';
    }
    const myName = () => localStorage.getItem('yk_player_name') || 'یاریزان';
    const myAvatar = () => localStorage.getItem('yk_player_avatar') || DEF_AV;
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
    const safeImg = s => { s = String(s || ''); return /^(data:image\/|https?:\/\/|images\.png\/|blob:)/.test(s) ? s : DEF_AV; };
    function shortId(uid) { const d = String(uid || '').replace(/[^0-9]/g, ''); return d.length >= 6 ? d.substring(0, 10) : String(uid || '').substring(0, 10); }
    function levelFromXp(xp) {
        xp = Math.max(0, Number(xp) || 0);
        const f = l => 250 * (l - 1) * l;
        let l = Math.max(1, Math.min(99, Math.floor((1 + Math.sqrt(1 + (4 * xp) / 250)) / 2)));
        while (l < 99 && f(l + 1) <= xp) l++; while (l > 1 && f(l) > xp) l--;
        const cur = f(l), next = l >= 99 ? cur : f(l + 1);
        return { level: l, xp, cur, next, pct: l >= 99 ? 100 : Math.round((xp - cur) / Math.max(1, next - cur) * 100) };
    }
    function timeAgo(ts) {
        if (!ts) return '';
        const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
        if (s < 60) return 'ئێستا';
        if (s < 3600) return kd(Math.floor(s / 60)) + ' خولەک لەمەوبەر';
        if (s < DAY / 1000) return kd(Math.floor(s / 3600)) + ' کاتژمێر لەمەوبەر';
        if (s < 7 * DAY / 1000) return kd(Math.floor(s / 86400)) + ' ڕۆژ لەمەوبەر';
        const d = new Date(ts); return kd(d.getDate()) + '/' + kd(d.getMonth() + 1) + '/' + kd(d.getFullYear());
    }
    function clock(ts) { const d = new Date(ts); let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0'); const pm = h >= 12; h = h % 12 || 12; return kd(h + ':' + m) + (pm ? ' د.ن' : ' پ.ن'); }
    const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

    /* ---------- پەیامی بچووک (toast) ---------- */
    function toast(msg, ms) {
        let t = document.getElementById('ykSocToast');
        if (!t) {
            t = document.createElement('div'); t.id = 'ykSocToast';
            t.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);transform:translate(-50%,20px);z-index:2147483000;max-width:88vw;padding:12px 20px;border-radius:18px;font:800 14px Vazirmatn,sans-serif;color:#fff;text-align:center;direction:rtl;background:linear-gradient(150deg,rgba(60,44,150,.92),rgba(22,16,60,.94));border:1px solid rgba(255,255,255,.28);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 14px 34px rgba(0,0,0,.5);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);opacity:0;transition:opacity .25s,transform .3s cubic-bezier(.2,1.4,.4,1);pointer-events:none;';
            document.body.appendChild(t);
        }
        t.textContent = msg; t.style.opacity = '1'; t.style.transform = 'translate(-50%,0)';
        clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translate(-50%,20px)'; }, ms || 2400);
    }

    /* ---------- کاشی زانیاریی یاریزانان (بۆ ناو و وێنەی نوێ) ---------- */
    const cache = new Map(), inflight = new Map();
    function peek(uid, force) {
        if (!uid) return Promise.resolve(null);
        const c = cache.get(uid);
        if (c && !force && Date.now() - c._t < 90000) return Promise.resolve(c);
        if (inflight.has(uid)) return inflight.get(uid);
        if (!ok()) return Promise.resolve(c || null);
        const keys = ['name', 'avatar', 'username', 'xp', 'storyLast', 'lastSeen', 'shortId'];
        const p = Promise.all(keys.map(k => db().ref('players/' + uid + '/' + k).once('value').then(s => s.val()).catch(() => null)))
            .then(v => {
                const o = { uid, _t: Date.now() }; keys.forEach((k, i) => o[k] = v[i]);
                o.name = o.name || 'یاریزان'; o.avatar = safeImg(o.avatar); o.level = levelFromXp(o.xp).level; o.shortId = o.shortId || shortId(uid);
                cache.set(uid, o); inflight.delete(uid); return o;
            }).catch(() => { inflight.delete(uid); return c || null; });
        inflight.set(uid, p); return p;
    }
    const peekSync = uid => cache.get(uid) || null;
    function forget(uid) { cache.delete(uid); }

    /* ---------- وێنە: بچووککردنەوە و بڕین ---------- */
    function readImage(file) {
        return new Promise((res, rej) => {
            if (!file || !/^image\//.test(file.type || 'image/')) return rej(new Error('type'));
            const url = URL.createObjectURL(file), img = new Image();
            img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
            img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('load')); };
            img.src = url;
        });
    }
    // square: بڕینی چوارگۆشە (بۆ وێنەی پڕۆفایل) ، ئەگەر نا قەبارەی گشتی بە maxSide
    // بچووککردنەوەی وێنە بە کوالیتیی بەرز:
    // ١) قۆناغ بە قۆناغ نیوە دەکرێتەوە (نەک یەکجار) ← لێوارەکان تیژ و پاک دەمێننەوە
    // ٢) کوالیتی هەرگیز زۆر دانابەزێت؛ ئەگەر قەبارە زۆر بوو، وێنەکە کەمێک بچووکتر دەکرێت نەک تێکبشکێت
    const WEBP = (() => { try { return document.createElement('canvas').toDataURL('image/webp', 0.8).indexOf('data:image/webp') === 0; } catch (e) { return false; } })();
    function drawScaled(img, sx, sy, sw, sh, w, h) {
        let src = img, x = sx, y = sy, cw = sw, ch = sh;
        while (cw >= w * 2 && ch >= h * 2) {
            const nw = Math.round(cw / 2), nh = Math.round(ch / 2), t = document.createElement('canvas'); t.width = nw; t.height = nh;
            const tg = t.getContext('2d'); tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high'; tg.drawImage(src, x, y, cw, ch, 0, 0, nw, nh);
            src = t; x = 0; y = 0; cw = nw; ch = nh;
        }
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = '#111'; g.fillRect(0, 0, w, h);
        g.drawImage(src, x, y, cw, ch, 0, 0, w, h);
        return c;
    }
    async function compress(file, maxSide, quality, square, maxLen) {
        const img = await readImage(file), lim = maxLen || 190000;
        let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
        if (square) { const m = Math.min(sw, sh); sx = (sw - m) / 2; sy = (sh - m) / 2; sw = sh = m; }
        let k = Math.min(1, maxSide / Math.max(sw, sh)), out = '';
        const enc = (c, q) => WEBP ? c.toDataURL('image/webp', q) : c.toDataURL('image/jpeg', q);
        for (let pass = 0; pass < 5; pass++) {
            const w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k)), c = drawScaled(img, sx, sy, sw, sh, w, h);
            let q = quality; out = enc(c, q);
            while (out.length > lim && q > quality - 0.14) { q -= 0.05; out = enc(c, q); }
            if (out.length <= lim) return out;
            k *= 0.84;
        }
        return out;
    }

    /* ---------- یوزەرنەیم و نیکنەیم ---------- */
    const RESERVED = ['admin', 'administrator', 'yarikurdi', 'yari_kurdi', 'yari', 'support', 'help', 'official', 'moderator', 'system', 'root', 'kurdistan', 'null', 'undefined'];
    const UNAME_DAYS = 30;
    function checkUsernameFormat(u) {
        u = String(u || '').trim().toLowerCase();
        if (u.length < 3) return 'یوزەرنەیم دەبێت لانیکەم ٣ پیت بێت';
        if (u.length > 20) return 'یوزەرنەیم دەبێت زۆرترین ٢٠ پیت بێت';
        if (!/^[a-z][a-z0-9._]*$/.test(u)) return 'تەنها پیتی ئینگلیزی، ژمارە، _ و . ڕێگەپێدراوە، و دەبێت بە پیت دەست پێبکات';
        if (/\.\./.test(u) || /\.$/.test(u)) return 'دوو خاڵ لە دوای یەک یان خاڵ لە کۆتاییدا ڕێگەپێدراو نییە';
        if (RESERVED.includes(u)) return 'ئەم یوزەرنەیمە تایبەتە و بەردەست نییە';
        return '';
    }
    async function usernameOwner(u) { u = String(u || '').trim().toLowerCase(); if (!u || !ok()) return null; try { return (await db().ref('usernames/' + u).once('value')).val(); } catch (e) { return null; } }
    async function usernameInfo(uid) {
        uid = uid || myUid();
        const [u, at] = await Promise.all(['username', 'unameAt'].map(k => db().ref('players/' + uid + '/' + k).once('value').then(s => s.val())));
        const next = u && at ? at + UNAME_DAYS * DAY : 0;
        return { username: u || '', at: at || 0, canChange: !u || !at || Date.now() >= next, nextAt: next };
    }
    async function setUsername(u) {
        const uid = myUid(); if (!uid || !ok()) throw new Error('پێویستە بچیتە ژوورەوە');
        u = String(u || '').trim().toLowerCase();
        const err = checkUsernameFormat(u); if (err) throw new Error(err);
        const info = await usernameInfo(uid);
        if (info.username === u) return u;
        if (!info.canChange) throw new Error('یوزەرنەیم مانگی یەک جار دەگۆڕدرێت. ' + 'دەتوانیت ' + timeLeft(info.nextAt) + ' ی تر بیگۆڕیت');
        const tx = await db().ref('usernames/' + u).transaction(cur => (cur === null || cur === uid) ? uid : undefined);
        if (!tx.committed) throw new Error('ئەم یوزەرنەیمە پێشتر وەرگیراوە 😕');
        await db().ref('players/' + uid).update({ username: u, unameAt: Date.now() });
        if (info.username && info.username !== u) { try { const o = await usernameOwner(info.username); if (o === uid) await db().ref('usernames/' + info.username).remove(); } catch (e) { } }
        localStorage.setItem('yk_player_username', u); forget(uid);
        return u;
    }
    function timeLeft(ts) { const ms = Math.max(0, ts - Date.now()), d = ms >= DAY ? Math.ceil(ms / DAY) : 0, h = Math.ceil((ms % DAY) / 3600000); return d > 0 ? kd(d) + ' ڕۆژ' : kd(Math.max(1, h)) + ' کاتژمێر'; }
    const NICK_PER_DAY = 2;
    function cleanNick(n) {
        n = String(n || '').replace(/[​-‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
        return n;
    }
    function checkNickFormat(n) {
        n = cleanNick(n);
        const len = [...n].length;
        if (len < 2) return 'نیکنەیم دەبێت لانیکەم ٢ پیت بێت';
        if (len > 20) return 'نیکنەیم دەبێت زۆرترین ٢٠ پیت بێت';
        try { if (!/^[\p{L}\p{M}\p{N}\p{Extended_Pictographic}‌‍️ _.\-ـ]+$/u.test(n)) return 'تەنها پیتی کوردی و ئینگلیزی، ژمارە، و ئیمۆجی ڕێگەپێدراوە'; } catch (e) { }
        try { if ((n.match(/\p{Extended_Pictographic}/gu) || []).length > 3) return 'زۆرترین ٣ ئیمۆجی'; } catch (e) { }
        return '';
    }
    async function nickInfo(uid) {
        uid = uid || myUid();
        const log = (await db().ref('players/' + uid + '/nickLog').once('value')).val() || {};
        const used = log.d === today() ? (log.n || 0) : 0;
        return { used, left: Math.max(0, NICK_PER_DAY - used) };
    }
    async function setNickname(n) {
        const uid = myUid(); if (!uid || !ok()) throw new Error('پێویستە بچیتە ژوورەوە');
        n = cleanNick(n);
        const err = checkNickFormat(n); if (err) throw new Error(err);
        const cur = (await db().ref('players/' + uid + '/name').once('value')).val();
        if (cur === n) return n;
        const info = await nickInfo(uid);
        if (info.left <= 0) throw new Error('ئەمڕۆ ' + kd(NICK_PER_DAY) + ' جار نیکنەیمەکەت گۆڕیوە. سبەی دووبارە هەوڵ بدەوە');
        await db().ref('players/' + uid).update({ name: n, nickLog: { d: today(), n: info.used + 1 } });
        localStorage.setItem('yk_player_name', n); forget(uid);
        return n;
    }
    async function setBio(b) {
        const uid = myUid(); if (!uid || !ok()) throw new Error('پێویستە بچیتە ژوورەوە');
        b = String(b || '').replace(/\s+/g, ' ').trim().slice(0, 140);
        await db().ref('players/' + uid).update({ bio: b }); localStorage.setItem('yk_player_bio', b); return b;
    }
    async function setAvatar(dataUrl) {
        const uid = myUid(); if (!uid || !ok()) throw new Error('پێویستە بچیتە ژوورەوە');
        await db().ref('players/' + uid).update({ avatar: dataUrl, avatarT: Date.now() });
        localStorage.setItem('yk_player_avatar', dataUrl); forget(uid);
        return dataUrl;
    }

    /* ---------- ئۆنلاین ---------- */
    let presenceOn = false;
    function startPresence() {
        const uid = myUid(); if (!uid || !ok() || presenceOn) return; presenceOn = true;
        const lv = Number(localStorage.getItem('yk_player_level')) || 1;
        const on = db().ref('onlinePlayers/' + uid);
        const write = () => on.set({ n: myName(), l: lv, t: TS() }).catch(() => { });
        try { on.onDisconnect().remove(); db().ref('players/' + uid + '/lastSeen').onDisconnect().set(TS()); } catch (e) { }
        write(); setInterval(write, 120000);
        try { db().ref('players/' + uid + '/lastSeen').set(TS()); } catch (e) { }
    }

    /* ---------- هاوڕێیەتی ---------- */
    async function sendFriendRequest(target) {
        const me = myUid(); if (!me || !target || target === me) return;
        const d = db();
        const [isF, sent, priv] = await Promise.all([
            d.ref('friends/' + me + '/' + target).once('value').then(s => s.exists()),
            d.ref('sentFriendRequests/' + me + '/' + target).once('value').then(s => s.exists()),
            d.ref('players/' + target + '/privacy/allowFriends').once('value').then(s => s.val())
        ]);
        if (isF) return toast('ئێوە پێشتر هاوڕێن ✅');
        if (sent) return toast('داواکارییەکەت پێشتر نێردراوە ⏳');
        if (priv === false) return toast('ئەم یاریزانە وەرگرتنی داواکاری هاوڕێیەتی ڕاگرتووە 🔒');
        const t = await peek(target) || {}, now = Date.now(), lv = Number(localStorage.getItem('yk_player_level')) || 1;
        await d.ref('friendRequests/' + target + '/' + me).set({ fromUid: me, fromName: myName(), fromAvatar: myAvatar(), fromLevel: lv, ts: now });
        await d.ref('sentFriendRequests/' + me + '/' + target).set({ toUid: target, toName: t.name || 'یاریزان', toAvatar: t.avatar || DEF_AV, ts: now });
        await d.ref('notifications/' + target).push({ type: 'friend_request', title: 'داواکاری هاوڕێیەتی نوێ', text: myName() + ' داواکاری هاوڕێیەتی بۆ ناردیت.', fromUid: me, fromName: myName(), fromAvatar: myAvatar(), ts: now, read: false });
        toast('داواکاری هاوڕێیەتی نێردرا بۆ ' + (t.name || 'یاریزان') + ' ✅');
    }
    async function cancelFriendRequest(target) {
        const me = myUid(); if (!me || !target) return;
        await db().ref('friendRequests/' + target + '/' + me).remove(); await db().ref('sentFriendRequests/' + me + '/' + target).remove();
        toast('داواکارییەکە هەڵوەشێنرایەوە');
    }
    async function acceptFriendRequest(from) {
        const me = myUid(); if (!me || !from) return;
        const d = db(), req = (await d.ref('friendRequests/' + me + '/' + from).once('value')).val() || {}, f = await peek(from) || {}, now = Date.now();
        const lv = Number(localStorage.getItem('yk_player_level')) || 1;
        await d.ref('friends/' + me + '/' + from).set({ uid: from, name: f.name || req.fromName || 'یاریزان', avatar: f.avatar || req.fromAvatar || DEF_AV, level: f.level || req.fromLevel || 1, since: now });
        await d.ref('friends/' + from + '/' + me).set({ uid: me, name: myName(), avatar: myAvatar(), level: lv, since: now });
        await d.ref('friendRequests/' + me + '/' + from).remove(); await d.ref('sentFriendRequests/' + from + '/' + me).remove();
        await d.ref('notifications/' + from).push({ type: 'friend_accepted', title: 'داواکاری هاوڕێیەتی پەسەند کرا', text: myName() + ' داواکاری هاوڕێیەتییەکەتی پەسەند کرد.', fromUid: me, fromName: myName(), fromAvatar: myAvatar(), ts: now, read: false });
        toast((f.name || req.fromName || 'یاریزان') + ' بوو بە هاوڕێت 🎉');
    }
    async function declineFriendRequest(from) {
        const me = myUid(); if (!me || !from) return;
        await db().ref('friendRequests/' + me + '/' + from).remove(); await db().ref('sentFriendRequests/' + from + '/' + me).remove();
        toast('داواکارییەکە ڕەتکرایەوە');
    }
    async function removeFriend(fu, name) {
        const me = myUid(); if (!me || !fu) return false;
        if (!confirm('دڵنیایت دەتەوێت ' + (name || 'ئەم یاریزانە') + ' لە لیستی هاوڕێکانت بسڕیتەوە؟')) return false;
        await db().ref('friends/' + me + '/' + fu).remove(); await db().ref('friends/' + fu + '/' + me).remove();
        toast('لە لیستی هاوڕێکان لادرا'); return true;
    }
    async function relation(target) {
        const me = myUid(); if (!me || !target) return 'none'; if (me === target) return 'self';
        const d = db();
        const [f, inc, out] = await Promise.all([d.ref('friends/' + me + '/' + target).once('value'), d.ref('friendRequests/' + me + '/' + target).once('value'), d.ref('sentFriendRequests/' + me + '/' + target).once('value')]);
        return f.exists() ? 'friend' : inc.exists() ? 'incoming' : out.exists() ? 'outgoing' : 'none';
    }

    /* ---------- نامە ---------- */
    const chatId = (a, b) => a < b ? a + '_' + b : b + '_' + a;
    async function sendMessage(to, msg) {
        // msg: {text} یان {img} یان {story:{u,s}, text}
        const me = myUid(); if (!me || !to || !ok()) return;
        const d = db(), cid = chatId(me, to), now = Date.now();
        const data = Object.assign({ senderUid: me, ts: now, read: false, text: '' }, msg);
        await d.ref('messages/' + cid).push().set(data);
        const preview = msg.img ? '📷 وێنە' : msg.story ? '↩️ وەڵامی ستۆری: ' + (msg.text || '') : (msg.text || '');
        const p = await peek(to) || {};
        await d.ref('inbox/' + me + '/' + to).update({ lastMessage: preview.slice(0, 120), lastMessageTs: now, partnerName: p.name || 'یاریزان', partnerAvatar: p.avatar || DEF_AV, senderUid: me, unread: 0 });
        d.ref('inbox/' + to + '/' + me).transaction(c => { c = c || {}; c.lastMessage = preview.slice(0, 120); c.lastMessageTs = now; c.partnerName = myName(); c.partnerAvatar = myAvatar(); c.senderUid = me; c.unread = (c.unread || 0) + 1; return c; });
    }

    // سڕینەوەی چات: «تەنها بۆ من» ← کاتی سڕینەوە لە inbox ی خۆم پاشەکەوت دەکرێت و نامە کۆنەکان بۆ من دەشاردرێنەوە
    //                 «بۆ هەردووکمان» ← هەموو نامەکان بە یەکجاری دەسڕدرێنەوە
    async function deleteChat(to, both) {
        const me = myUid(); if (!me || !to || !ok()) throw new Error('پێویستە بچیتە ژوورەوە');
        const d = db(), cid = chatId(me, to);
        if (both) {
            try { await d.ref('messages/' + cid).remove(); }
            catch (e) {
                const v = (await d.ref('messages/' + cid).once('value')).val() || {}, up = {};
                Object.keys(v).forEach(k => { up[k] = null; });
                if (Object.keys(up).length) await d.ref('messages/' + cid).update(up);
            }
            await d.ref('inbox/' + to + '/' + me).remove().catch(() => { });
            d.ref('typing/' + cid).remove().catch(() => { });
        }
        await d.ref('inbox/' + me + '/' + to).set({ clr: Date.now() });
    }
    async function hideMessage(to, id) {
        const me = myUid(); if (!me || !to || !id || !ok()) return;
        await db().ref('inbox/' + me + '/' + to + '/hide/' + id).set(true);
    }

    /* =========================================================================
       ستۆری
       ========================================================================= */
    const SEEN_KEY = 'yk_story_seen_v1';
    let seen = {}; try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {}; } catch (e) { seen = {}; }
    const saveSeen = () => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) { } };
    const hasStory = p => p && p.storyLast && Date.now() - p.storyLast < STORY_LIFE;
    const storyUnseen = p => hasStory(p) && (seen[p.uid] || 0) < p.storyLast;
    const BGS = [
        'linear-gradient(160deg,#ff5f6d,#ffc371)', 'linear-gradient(160deg,#7f00ff,#e100ff)', 'linear-gradient(160deg,#00c6ff,#0072ff)',
        'linear-gradient(160deg,#11998e,#38ef7d)', 'linear-gradient(160deg,#f7971e,#ffd200)', 'linear-gradient(160deg,#ee0979,#ff6a00)',
        'linear-gradient(160deg,#141e30,#243b55)', 'linear-gradient(160deg,#e52d27,#b31217)'
    ];
    async function loadStories(uid) {
        if (!ok()) return [];
        const v = (await db().ref('stories/' + uid).once('value')).val() || {};
        const now = Date.now();
        return Object.keys(v).map(k => Object.assign({ id: k, uid }, v[k])).filter(s => s && s.t && now - s.t < STORY_LIFE).sort((a, b) => a.t - b.t);
    }
    async function postStory(st) {
        const uid = myUid(); if (!uid || !ok()) throw new Error('پێویستە بچیتە ژوورەوە');
        const now = Date.now(), d = db();
        const data = { t: now, ty: st.img ? 'img' : 'txt' };
        if (st.img) data.img = st.img; if (st.txt) data.txt = String(st.txt).slice(0, 220); if (st.cap) data.cap = String(st.cap).slice(0, 140); if (st.bg != null) data.bg = st.bg | 0;
        await d.ref('stories/' + uid).push().set(data);
        await d.ref('players/' + uid + '/storyLast').set(now);
        d.ref('players/' + uid + '/storyCount').transaction(c => (c || 0) + 1);
        forget(uid); seen[uid] = now; saveSeen();
        cleanupMine();
        document.dispatchEvent(new CustomEvent('yk-story-change'));
    }
    async function deleteStory(sid) {
        const uid = myUid(); if (!uid) return;
        await db().ref('stories/' + uid + '/' + sid).remove(); await db().ref('storyViews/' + uid + '/' + sid).remove();
        const left = await loadStories(uid);
        await db().ref('players/' + uid + '/storyLast').set(left.length ? left[left.length - 1].t : 0);
        forget(uid); document.dispatchEvent(new CustomEvent('yk-story-change'));
    }
    async function cleanupMine() {
        const uid = myUid(); if (!uid || !ok()) return;
        try {
            const v = (await db().ref('stories/' + uid).once('value')).val() || {}, now = Date.now(), del = {};
            Object.keys(v).forEach(k => { if (!v[k] || now - (v[k].t || 0) > STORY_LIFE) { del['stories/' + uid + '/' + k] = null; del['storyViews/' + uid + '/' + k] = null; } });
            if (Object.keys(del).length) await db().ref().update(del);
        } catch (e) { }
    }
    // لیستی هاوڕێکان (بۆ ڕیزی ستۆری)
    let friendsCache = null, friendsListeners = [];
    let friendsSub = '', friendsCb = null;
    function subFriends() {
        const uid = myUid(); if (!uid || !ok() || friendsSub === uid) return;
        if (friendsSub && friendsCb) db().ref('friends/' + friendsSub).off('value', friendsCb);
        friendsSub = uid;
        friendsCb = s => { friendsCache = s.val() || {}; friendsListeners.forEach(f => { try { f(friendsCache); } catch (e) { } }); };
        db().ref('friends/' + uid).on('value', friendsCb);
    }
    function onFriends(cb) {
        friendsListeners.push(cb); if (friendsCache) cb(friendsCache);
        subFriends();
    }

    /* ---------- ستایلی ستۆری و ڕیز ---------- */
    function css() {
        if (document.getElementById('ykSocCss')) return;
        const s = document.createElement('style'); s.id = 'ykSocCss';
        s.textContent = `
.yk-ring{--sz:64px;position:relative;width:var(--sz);height:var(--sz);border-radius:50%;padding:3px;flex-shrink:0;background:rgba(255,255,255,.14)}
.yk-ring.live{background:conic-gradient(from 0deg,#ffd000,#ff4d8d,#a855f7,#22d3ee,#ffd000);animation:ykSpin 3.2s linear infinite}
.yk-ring.seen{background:linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.12))}
.yk-ring>img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;border:3px solid #0d0824;background:#1b1442}
.yk-ring.live>img{animation:ykSpin 3.2s linear infinite reverse}
@keyframes ykSpin{to{transform:rotate(360deg)}}
.yk-srail{display:flex;gap:12px;overflow-x:auto;padding:6px 14px 10px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.yk-srail::-webkit-scrollbar{display:none}
.yk-sitem{display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;width:70px;flex-shrink:0;-webkit-tap-highlight-color:transparent}
.yk-sitem:active{transform:scale(.94)}
.yk-sitem b{font:800 11.5px Vazirmatn,sans-serif;color:#e9e4ff;max-width:70px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.yk-sitem .yk-plus{position:absolute;bottom:-1px;left:-1px;width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#ffd000,#ff8800);color:#1a0f00;display:flex;align-items:center;justify-content:center;font-size:12px;border:3px solid #0d0824;box-shadow:0 4px 10px rgba(255,170,0,.5)}
#ykStoryView{position:fixed;inset:0;z-index:2147482000;background:#000;display:flex;align-items:center;justify-content:center;direction:rtl;font-family:Vazirmatn,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
#ykStoryView .sv-stage{position:relative;width:100%;height:100%;max-width:520px;overflow:hidden;background:#05030f}
#ykStoryView .sv-media{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
#ykStoryView .sv-media img{width:100%;height:100%;object-fit:contain}
#ykStoryView .sv-blur{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(30px) brightness(.55);transform:scale(1.1)}
#ykStoryView .sv-txt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:40px 28px;text-align:center;font-weight:900;font-size:clamp(24px,7.5vw,40px);line-height:1.55;color:#fff;text-shadow:0 3px 14px rgba(0,0,0,.35);white-space:pre-wrap;word-break:break-word}
#ykStoryView .sv-cap{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 86px);padding:10px 18px;text-align:center;font-weight:800;font-size:16px;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.7)}
#ykStoryView .sv-top{position:absolute;top:0;left:0;right:0;padding:calc(env(safe-area-inset-top,0px) + 8px) 10px 30px;background:linear-gradient(rgba(0,0,0,.55),transparent);z-index:3}
#ykStoryView .sv-bars{display:flex;gap:4px;direction:ltr}
#ykStoryView .sv-bar{flex:1;height:3px;border-radius:3px;background:rgba(255,255,255,.3);overflow:hidden}
#ykStoryView .sv-bar i{display:block;height:100%;width:0;background:#fff;border-radius:3px}
#ykStoryView .sv-head{display:flex;align-items:center;gap:10px;margin-top:10px}
#ykStoryView .sv-head img{width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #ffd000}
#ykStoryView .sv-head b{display:block;color:#fff;font-size:15px;font-weight:900}
#ykStoryView .sv-head span{color:rgba(255,255,255,.75);font-size:12px;font-weight:700}
#ykStoryView .sv-x{margin-right:auto;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:18px;cursor:pointer}
#ykStoryView .sv-del{width:40px;height:40px;border-radius:50%;border:0;background:rgba(239,68,68,.25);color:#fecaca;font-size:16px;cursor:pointer}
#ykStoryView .sv-bot{position:absolute;left:0;right:0;bottom:0;padding:12px 12px calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;gap:8px;align-items:center;z-index:3;background:linear-gradient(transparent,rgba(0,0,0,.6))}
#ykStoryView .sv-bot input{flex:1;min-width:0;height:46px;border-radius:23px;border:1.5px solid rgba(255,255,255,.55);background:rgba(0,0,0,.25);color:#fff;padding:0 18px;font:700 14.5px Vazirmatn,sans-serif;outline:none}
#ykStoryView .sv-bot button{width:46px;height:46px;border-radius:50%;border:0;background:linear-gradient(135deg,#ffd000,#ff8800);color:#1a0f00;font-size:17px;cursor:pointer;flex-shrink:0}
#ykStoryView .sv-react{display:flex;gap:6px}
#ykStoryView .sv-react button{background:rgba(255,255,255,.12);font-size:22px;width:44px;height:44px}
#ykStoryView .sv-views{white-space:nowrap;flex-shrink:0;display:flex;align-items:center;gap:8px;color:#fff;font-weight:800;font-size:14px;background:rgba(255,255,255,.14);border:0;padding:0 16px;height:42px;border-radius:21px;cursor:pointer;font-family:Vazirmatn,sans-serif}
#ykStoryView .sv-vlist{position:absolute;left:0;right:0;bottom:0;max-height:55%;overflow:auto;z-index:5;background:rgba(18,12,42,.96);border-radius:24px 24px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 16px);border-top:1px solid rgba(255,255,255,.2)}
#ykStoryView .sv-vlist .vr{display:flex;align-items:center;gap:10px;padding:8px 0;color:#fff;font-weight:800;font-size:14px}
#ykStoryView .sv-vlist .vr img{width:40px;height:40px;border-radius:50%;object-fit:cover}
#ykStoryView .sv-vlist .vr span{margin-right:auto;color:#a49ec8;font-size:12px}
#ykStoryView .sv-heart{position:absolute;left:50%;top:45%;font-size:110px;transform:translate(-50%,-50%) scale(0);z-index:4;pointer-events:none}
#ykStoryView .sv-heart.go{animation:ykHeart .9s ease-out forwards}
@keyframes ykHeart{0%{transform:translate(-50%,-50%) scale(0);opacity:1}35%{transform:translate(-50%,-50%) scale(1.25)}100%{transform:translate(-50%,-90%) scale(1);opacity:0}}
#ykStoryNew{position:fixed;inset:0;z-index:2147482100;background:radial-gradient(120% 60% at 50% 0%,rgba(127,0,255,.35),transparent 60%),radial-gradient(90% 50% at 50% 100%,rgba(255,77,141,.22),transparent 60%),#05030f;display:flex;flex-direction:column;direction:rtl;font-family:Vazirmatn,sans-serif}
#ykStoryNew .sn-top{display:flex;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 10px;gap:10px}
#ykStoryNew .sn-top b{color:#fff;font-size:18px;font-weight:900}
#ykStoryNew .sn-ib{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font-size:17px;cursor:pointer}
#ykStoryNew .sn-stage{position:relative;flex:1;margin:0 12px;border-radius:26px;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:0 20px 50px rgba(0,0,0,.6)}
#ykStoryNew .sn-stage img{width:100%;height:100%;object-fit:contain;position:relative}
#ykStoryNew textarea{position:relative;width:88%;min-height:40%;background:transparent;border:0;outline:none;resize:none;text-align:center;color:#fff;font:900 clamp(24px,7.5vw,38px)/1.55 Vazirmatn,sans-serif;text-shadow:0 3px 14px rgba(0,0,0,.35)}
#ykStoryNew textarea::placeholder{color:rgba(255,255,255,.6)}
#ykStoryNew .sn-tools{display:flex;gap:10px;justify-content:center;padding:12px;flex-wrap:wrap}
#ykStoryNew .sn-sw{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.6);cursor:pointer}
#ykStoryNew .sn-sw.on{border-color:#fff;transform:scale(1.15);box-shadow:0 0 0 3px rgba(255,208,0,.6)}
#ykStoryNew .sn-cap{margin:0 12px;height:46px;border-radius:23px;border:1.5px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;padding:0 18px;font:700 14.5px Vazirmatn,sans-serif;outline:none}
#ykStoryNew .sn-bot{display:flex;gap:10px;padding:12px 12px calc(env(safe-area-inset-bottom,0px) + 14px)}
#ykStoryNew .sn-btn{flex:1;height:54px;border-radius:20px;border:1px solid rgba(255,255,255,.4);font:900 16px Vazirmatn,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;color:#fff;background:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,.08));box-shadow:inset 0 2px 1px rgba(255,255,255,.5),0 5px 0 rgba(20,18,70,.6)}
#ykStoryNew .sn-btn.gold{color:#3a1d00;background:linear-gradient(180deg,#fff3b0,#ffd23a 45%,#f59e0b);border-color:rgba(255,250,210,.95);box-shadow:inset 0 2px 1px rgba(255,255,255,.9),0 5px 0 #a35400,0 12px 26px rgba(245,158,11,.4)}
#ykStoryNew .sn-btn:disabled{opacity:.55}
#ykStoryNew .sn-pick{display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;flex:1;padding:20px}
#ykStoryNew .sn-big{width:100%;max-width:340px;height:120px;border-radius:26px;border:1px solid rgba(255,255,255,.35);color:#fff;font:900 18px Vazirmatn,sans-serif;display:flex;align-items:center;justify-content:center;gap:12px;cursor:pointer;box-shadow:inset 0 2px 1px rgba(255,255,255,.45),0 18px 40px rgba(0,0,0,.45)}
#ykStoryNew .sn-big i{font-size:30px}
`;
        document.head.appendChild(s);
    }

    /* ---------- ڕیزی ستۆری ---------- */
    function renderRail(box, opts) {
        if (!box) return; css(); opts = opts || {};
        if (box._ykRail) { box._ykRail(); return box._ykRail; }
        const draw = async () => {
            const me = myUid();
            const fr = friendsCache || {};
            const uids = Object.keys(fr);
            const infos = (await Promise.all(uids.map(u => peek(u)))).filter(Boolean);
            const mine = me ? await peek(me) : null;
            const live = infos.filter(hasStory).sort((a, b) => (storyUnseen(b) - storyUnseen(a)) || (b.storyLast - a.storyLast));
            let h = '';
            if (me) {
                const mh = hasStory(mine);
                h += `<div class="yk-sitem" data-me="1"><div class="yk-ring ${mh ? 'seen' : ''}" style="--sz:64px"><img src="${esc(safeImg(mine && mine.avatar || myAvatar()))}" onerror="this.src='${DEF_AV}'"><span class="yk-plus"><i class="fa-solid fa-plus"></i></span></div><b>${mh ? 'ستۆریی من' : 'ستۆری دابنێ'}</b></div>`;
            }
            live.forEach(p => { h += `<div class="yk-sitem" data-u="${esc(p.uid)}"><div class="yk-ring ${storyUnseen(p) ? 'live' : 'seen'}"><img src="${esc(p.avatar)}" onerror="this.src='${DEF_AV}'"></div><b>${esc(p.name)}</b></div>`; });
            if (!live.length && opts.hint !== false) h += `<div style="align-self:center;color:#a49ec8;font:700 12px Vazirmatn,sans-serif;padding:0 6px;white-space:nowrap">ستۆریی هاوڕێکانت لێرە دەردەکەوێت ✨</div>`;
            box.innerHTML = h; box.classList.add('yk-srail');
            box.querySelectorAll('.yk-sitem').forEach(el => el.onclick = () => {
                if (el.dataset.me) { if (hasStory(mine)) openViewer([me], 0, { mineMenu: true }); else openComposer(); return; }
                const list = live.map(p => p.uid), i = list.indexOf(el.dataset.u); openViewer(list, Math.max(0, i));
            });
            box.querySelectorAll('.yk-sitem[data-me] .yk-plus').forEach(p => p.onclick = e => { e.stopPropagation(); openComposer(); });
        };
        box._ykRail = draw;
        onFriends(() => draw());
        if (!friendsCache) draw();
        document.addEventListener('yk-story-change', draw);
        document.addEventListener('yk-story-seen', draw);
        return draw;
    }

    /* ---------- بینەری ستۆری ---------- */
    let viewer = null;
    async function openViewer(uids, startIdx, opt) {
        css(); opt = opt || {};
        closeViewer();
        const root = document.createElement('div'); root.id = 'ykStoryView';
        root.innerHTML = '<div class="sv-stage"><div class="sv-media"></div><div class="sv-top"><div class="sv-bars"></div><div class="sv-head"></div></div><div class="sv-cap"></div><div class="sv-bot"></div><div class="sv-heart">❤️</div></div>';
        document.body.appendChild(root);
        const V = viewer = { root, uids, ui: startIdx || 0, si: 0, stories: [], t0: 0, dur: 5200, paused: false, raf: 0, el: {} };
        V.el.media = root.querySelector('.sv-media'); V.el.bars = root.querySelector('.sv-bars'); V.el.head = root.querySelector('.sv-head'); V.el.cap = root.querySelector('.sv-cap'); V.el.bot = root.querySelector('.sv-bot');
        try { history.pushState({ ykStory: 1 }, ''); } catch (e) { }
        V.onPop = () => closeViewer(true); window.addEventListener('popstate', V.onPop);
        // دەستلێدان: چەپ = دواتر ، ڕاست = پێشوو ، ڕاگرتن = وەستان
        let downT = 0, downX = 0, downY = 0, lastTap = 0;
        const stage = root.querySelector('.sv-stage');
        stage.addEventListener('pointerdown', e => { if (e.target.closest('.sv-bot,.sv-top button,.sv-vlist')) return; downT = Date.now(); downX = e.clientX; downY = e.clientY; V.paused = true; });
        stage.addEventListener('pointerup', e => {
            if (!downT) return; const held = Date.now() - downT; downT = 0; V.paused = false;
            if (e.target.closest('.sv-bot,.sv-top button,.sv-vlist')) return;
            if (e.clientY - downY > 90) { closeViewer(); return; }
            if (held > 280) return;
            const now = Date.now();
            if (now - lastTap < 280 && !isMine()) { lastTap = 0; react('❤️'); return; }
            lastTap = now;
            const r = stage.getBoundingClientRect();
            setTimeout(() => { if (lastTap !== now) return; if (e.clientX < r.left + r.width * 0.4) next(); else prev(); }, 230);
        });
        await loadUser();
        tick();
    }
    const isMine = () => viewer && viewer.uids[viewer.ui] === myUid();
    async function loadUser() {
        const V = viewer; if (!V) return;
        const uid = V.uids[V.ui];
        V.stories = await loadStories(uid); V.info = await peek(uid);
        if (!viewer || viewer !== V) return;
        if (!V.stories.length) { if (V.ui < V.uids.length - 1) { V.ui++; return loadUser(); } closeViewer(); return; }
        // یەکەم ستۆریی نەبینراو
        const sn = seen[uid] || 0; V.si = Math.max(0, V.stories.findIndex(s => s.t > sn)); if (V.si < 0 || isMine()) V.si = 0;
        V.el.bars.innerHTML = V.stories.map(() => '<div class="sv-bar"><i></i></div>').join('');
        show();
    }
    function show() {
        const V = viewer; if (!V) return;
        const s = V.stories[V.si], p = V.info || {}, mine = isMine();
        V.el.bars.querySelectorAll('i').forEach((b, i) => b.style.width = i < V.si ? '100%' : '0%');
        V.el.head.innerHTML = `<img src="${esc(p.avatar || DEF_AV)}" onerror="this.src='${DEF_AV}'"><div><b>${esc(p.name || 'یاریزان')}</b><span>${timeAgo(s.t)}</span></div>${mine ? '<button class="sv-del" title="سڕینەوە"><i class="fa-solid fa-trash"></i></button>' : ''}<button class="sv-x"><i class="fa-solid fa-xmark"></i></button>`;
        V.el.head.querySelector('.sv-x').onclick = () => closeViewer();
        V.el.head.querySelector('img').onclick = () => { closeViewer(); location.href = 'profile.html?uid=' + encodeURIComponent(s.uid); };
        if (mine) V.el.head.querySelector('.sv-del').onclick = async () => { V.paused = true; if (confirm('ئەم ستۆرییە بسڕیتەوە؟')) { await deleteStory(s.id); toast('ستۆرییەکە سڕایەوە'); V.stories.splice(V.si, 1); if (!V.stories.length) return closeViewer(); V.si = Math.min(V.si, V.stories.length - 1); V.el.bars.innerHTML = V.stories.map(() => '<div class="sv-bar"><i></i></div>').join(''); show(); } V.paused = false; };
        if (s.ty === 'img' && s.img) {
            V.el.media.innerHTML = `<div class="sv-blur" style="background-image:url('${esc(s.img)}')"></div><img src="${esc(s.img)}" alt="">`;
            V.loaded = false; const im = V.el.media.querySelector('img'); im.onload = () => { V.loaded = true; V.t0 = performance.now(); }; if (im.complete) V.loaded = true;
        } else { V.el.media.innerHTML = `<div class="sv-txt" style="background:${BGS[(s.bg | 0) % BGS.length]}">${esc(s.txt || '')}</div>`; V.loaded = true; }
        V.el.cap.textContent = s.cap || ''; V.el.cap.style.display = s.cap ? '' : 'none';
        V.t0 = performance.now(); V.elapsed = 0;
        // بینین
        if (!mine) { if ((seen[s.uid] || 0) < s.t) { seen[s.uid] = s.t; saveSeen(); document.dispatchEvent(new CustomEvent('yk-story-seen')); } try { db().ref('storyViews/' + s.uid + '/' + s.id + '/' + myUid()).set({ t: Date.now(), n: myName() }); } catch (e) { } }
        // خوارەوە
        if (mine) {
            V.el.bot.innerHTML = '<button class="sv-views"><i class="fa-solid fa-eye"></i> <span>...</span></button><div style="flex:1"></div><button class="sn-add" style="background:linear-gradient(135deg,#ffd000,#ff8800)"><i class="fa-solid fa-plus"></i></button>';
            const vb = V.el.bot.querySelector('.sv-views');
            db().ref('storyViews/' + s.uid + '/' + s.id).once('value').then(sn => { const v = sn.val() || {}; vb.querySelector('span').textContent = kd(Object.keys(v).length) + ' بینین'; vb.onclick = () => viewsList(v); });
            V.el.bot.querySelector('.sn-add').onclick = () => { closeViewer(); openComposer(); };
        } else {
            V.el.bot.innerHTML = '<input type="text" maxlength="200" placeholder="وەڵامێک بنووسە..." enterkeyhint="send"><div class="sv-react"><button>😍</button><button>🔥</button></div><button class="sv-send"><i class="fa-solid fa-paper-plane"></i></button>';
            const inp = V.el.bot.querySelector('input');
            inp.onfocus = () => V.paused = true; inp.onblur = () => V.paused = false;
            const send = () => { const t = inp.value.trim(); if (!t) return; inp.value = ''; sendMessage(s.uid, { text: t, story: { u: s.uid, s: s.id } }).then(() => toast('وەڵامەکەت نێردرا ✅')); inp.blur(); };
            inp.onkeydown = e => { if (e.key === 'Enter') send(); };
            V.el.bot.querySelector('.sv-send').onclick = send;
            V.el.bot.querySelectorAll('.sv-react button').forEach(b => b.onclick = () => react(b.textContent));
        }
    }
    function react(em) {
        const V = viewer; if (!V || isMine()) return; const s = V.stories[V.si];
        const h = V.root.querySelector('.sv-heart'); h.textContent = em; h.classList.remove('go'); void h.offsetWidth; h.classList.add('go');
        sendMessage(s.uid, { text: em, story: { u: s.uid, s: s.id } });
    }
    function viewsList(v) {
        const V = viewer; if (!V) return; V.paused = true; V.hold = true;
        const ids = Object.keys(v).sort((a, b) => (v[b].t || 0) - (v[a].t || 0));
        const box = document.createElement('div'); box.className = 'sv-vlist';
        box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;color:#fff;font-weight:900;margin-bottom:6px"><span><i class="fa-solid fa-eye"></i> ${kd(ids.length)} بینین</span><button class="sv-x" style="margin:0">✕</button></div>` + (ids.length ? ids.map(u => `<div class="vr" data-u="${esc(u)}"><img src="${DEF_AV}"><b>${esc(v[u].n || 'یاریزان')}</b><span>${timeAgo(v[u].t)}</span></div>`).join('') : '<div style="color:#a49ec8;padding:16px;text-align:center;font-weight:700">هێشتا کەس نەیبینیوە</div>');
        V.root.querySelector('.sv-stage').appendChild(box);
        box.querySelectorAll('.vr').forEach(r => peek(r.dataset.u).then(p => { if (p) r.querySelector('img').src = p.avatar; }));
        box.querySelector('.sv-x').onclick = () => { box.remove(); V.paused = false; V.hold = false; };
    }
    function next() { const V = viewer; if (!V) return; if (V.si < V.stories.length - 1) { V.si++; show(); } else if (V.ui < V.uids.length - 1) { V.ui++; loadUser(); } else closeViewer(); }
    function prev() { const V = viewer; if (!V) return; if (V.si > 0) { V.si--; show(); } else if (V.ui > 0) { V.ui--; loadUser(); } else { V.t0 = performance.now(); V.elapsed = 0; } }
    function tick() {
        const V = viewer; if (!V) return;
        V.raf = requestAnimationFrame(tick);
        if (!V.stories.length) return;
        const now = performance.now();
        if (V.paused || V.hold || !V.loaded || document.hidden) { V.t0 = now - (V.elapsed || 0); return; }
        V.elapsed = now - V.t0;
        const k = Math.min(1, V.elapsed / V.dur), bar = V.el.bars.querySelectorAll('i')[V.si];
        if (bar) bar.style.width = (k * 100) + '%';
        if (k >= 1) next();
    }
    function closeViewer(fromPop) {
        const V = viewer; if (!V) return; viewer = null;
        cancelAnimationFrame(V.raf); window.removeEventListener('popstate', V.onPop);
        V.root.remove();
        if (!fromPop) { try { if (history.state && history.state.ykStory) history.back(); } catch (e) { } }
    }

    /* ---------- دروستکردنی ستۆری ---------- */
    function openComposer() {
        css();
        if (!myUid()) { toast('بۆ دانانی ستۆری پێویستە بچیتە ژوورەوە'); return; }
        const root = document.createElement('div'); root.id = 'ykStoryNew';
        const st = { img: null, bg: (Math.random() * BGS.length) | 0, mode: null };
        const close = () => { root.remove(); };
        const pick = () => {
            root.innerHTML = `<div class="sn-top"><button class="sn-ib" data-x><i class="fa-solid fa-xmark"></i></button><b>ستۆریی نوێ</b><span style="width:44px"></span></div>
            <div class="sn-pick">
              <label class="sn-big" style="background:linear-gradient(135deg,rgba(255,95,109,.85),rgba(255,195,113,.85))"><i class="fa-solid fa-image"></i> وێنە هەڵبژێرە<input type="file" accept="image/*" hidden></label>
              <div class="sn-big" data-txt style="background:linear-gradient(135deg,rgba(127,0,255,.85),rgba(225,0,255,.85))"><i class="fa-solid fa-font"></i> ستۆریی نووسین</div>
              <div style="color:#a49ec8;font-weight:700;font-size:12.5px;text-align:center;max-width:300px;line-height:1.8">ستۆرییەکەت ٢٤ کاتژمێر بۆ هاوڕێکانت دەردەکەوێت، و دەتوانیت ببینیت کێ بینیویەتی 👀</div>
            </div>`;
            root.querySelector('[data-x]').onclick = close;
            root.querySelector('input[type=file]').onchange = async e => {
                const f = e.target.files && e.target.files[0]; if (!f) return;
                try { toast('وێنەکە ئامادە دەکرێت...'); st.img = await compress(f, 1440, 0.86, false, 700000); st.mode = 'img'; edit(); } catch (er) { toast('ئەم وێنەیە ناخوێنرێتەوە'); }
            };
            root.querySelector('[data-txt]').onclick = () => { st.mode = 'txt'; edit(); };
        };
        const edit = () => {
            const isImg = st.mode === 'img';
            root.innerHTML = `<div class="sn-top"><button class="sn-ib" data-back><i class="fa-solid fa-arrow-right"></i></button><b>${isImg ? 'ستۆریی وێنە' : 'ستۆریی نووسین'}</b><span style="width:44px"></span></div>
            <div class="sn-stage" style="background:${isImg ? '#000' : BGS[st.bg]}">${isImg ? `<img src="${st.img}">` : '<textarea maxlength="220" placeholder="شتێک بنووسە..."></textarea>'}</div>
            ${isImg ? '<div style="height:10px"></div><input class="sn-cap" maxlength="140" placeholder="ڕوونکردنەوەیەک زیاد بکە (ئارەزوومەندانە)...">' : '<div class="sn-tools">' + BGS.map((b, i) => `<div class="sn-sw ${i === st.bg ? 'on' : ''}" data-bg="${i}" style="background:${b}"></div>`).join('') + '</div>'}
            <div class="sn-bot"><button class="sn-btn gold" data-post><i class="fa-solid fa-paper-plane"></i> بڵاوکردنەوە</button></div>`;
            root.querySelector('[data-back]').onclick = pick;
            const ta = root.querySelector('textarea'); if (ta) setTimeout(() => ta.focus(), 50);
            root.querySelectorAll('.sn-sw').forEach(sw => sw.onclick = () => { st.bg = Number(sw.dataset.bg); root.querySelector('.sn-stage').style.background = BGS[st.bg]; root.querySelectorAll('.sn-sw').forEach(x => x.classList.toggle('on', x === sw)); });
            const btn = root.querySelector('[data-post]');
            btn.onclick = async () => {
                const txt = ta ? ta.value.trim() : '', cap = isImg ? (root.querySelector('.sn-cap').value || '').trim() : '';
                if (!isImg && !txt) { toast('شتێک بنووسە'); return; }
                btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> بڵاودەکرێتەوە...';
                try { await postStory(isImg ? { img: st.img, cap } : { txt, bg: st.bg }); toast('ستۆرییەکەت بڵاوکرایەوە 🎉'); close(); }
                catch (er) { toast(er.message || 'هەڵەیەک ڕوویدا'); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> بڵاوکردنەوە'; }
            };
        };
        pick();
        document.body.appendChild(root);
    }

    window.YariSocial = {
        DEF_AV, kd, fmt, esc, safeImg, shortId, levelFromXp, timeAgo, clock, toast, myUid, myName, myAvatar,
        peek, peekSync, forget, compress,
        checkUsernameFormat, usernameOwner, usernameInfo, setUsername, UNAME_DAYS, timeLeft,
        checkNickFormat, cleanNick, nickInfo, setNickname, NICK_PER_DAY, setBio, setAvatar,
        startPresence, sendFriendRequest, cancelFriendRequest, acceptFriendRequest, declineFriendRequest, removeFriend, relation,
        chatId, sendMessage, deleteChat, hideMessage, onFriends
    };
    window.YariStory = { hasStory, storyUnseen, load: loadStories, post: postStory, remove: deleteStory, openViewer, openComposer, renderRail, cleanup: cleanupMine, css };

    // دەستپێکردن
    function boot() {
        const uid = myUid(); if (!uid || !ok()) return;
        startPresence(); subFriends(); setTimeout(cleanupMine, 4000);
    }
    window.addEventListener('DOMContentLoaded', () => {
        boot();
        try { if (ok()) firebase.auth().onAuthStateChanged(u => { if (u && u.uid) { localStorage.setItem('yk_player_uid', u.uid); boot(); } }); } catch (e) { }
    });
})();