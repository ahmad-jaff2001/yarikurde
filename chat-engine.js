// =============================================================================
// YARI KURDI — CHAT  (chat-engine.js)
// چاتی تایبەت: شاشەی تەواو، وێنە، ئیمۆجی، کاردانەوە، "دەنووسێت..."، بینراو
// پێویستی بە social-engine.js هەیە
// =============================================================================
(function () {
    'use strict';
    const S = () => window.YariSocial;
    const DEF_AV = 'images.png/controller.png';
    const state = { uid: '', name: '', avatar: '', msgs: new Map(), refs: [], typingT: 0, lastRender: 0, onlineT: 0 };
    const EMO = ['😂', '❤️', '😍', '🔥', '👍', '😭', '😎', '🥳', '😡', '😮', '🙏', '👑', '💯', '🎮', '⚽', '♟️', '🎯', '🍀', '😅', '🤝', '👏', '💪', '🌹', '☀️', '🤣', '😘'];
    const db = () => firebase.database();

    function css() {
        if (document.getElementById('ykChatCss')) return;
        const s = document.createElement('style'); s.id = 'ykChatCss';
        s.textContent = `
#ykChatOverlay{position:fixed;inset:0;z-index:100050;display:none;direction:rtl;font-family:Vazirmatn,sans-serif;color:#fff}
#ykChatOverlay.open{display:flex;justify-content:center;animation:ykCIn .28s cubic-bezier(.2,1,.3,1)}
@keyframes ykCIn{from{opacity:0;transform:translateX(-30px)}}
.ykc{position:relative;width:100%;max-width:560px;height:100%;display:flex;flex-direction:column;background:#090518;overflow:hidden}
.ykc-bg{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 20% 10%,rgba(168,85,247,.28),transparent 45%),radial-gradient(circle at 90% 80%,rgba(255,170,0,.14),transparent 45%),radial-gradient(circle at 70% 30%,rgba(34,211,238,.12),transparent 40%),#090518}
.ykc-bg::after{content:'';position:absolute;inset:0;opacity:.07;background-image:radial-gradient(rgba(255,255,255,.9) 1px,transparent 1.5px);background-size:22px 22px}
.ykc-head{position:relative;z-index:2;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 12px;background:linear-gradient(180deg,rgba(40,26,100,.85),rgba(20,12,52,.72));-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);border-bottom:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.35)}
.ykc-ib{width:42px;height:42px;border-radius:14px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#ffd000;font-size:18px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
.ykc-ib:active{transform:scale(.92)}
.ykc-who{display:flex;align-items:center;gap:11px;flex:1;min-width:0;cursor:pointer}
.ykc-who .yk-ring{--sz:52px}
.ykc-who b{display:block;font-size:17px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ykc-who small{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#b9b2ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ykc-who small.on{color:#4ade80}
.ykc-who small .dot{width:8px;height:8px;border-radius:50%;background:#4ade80;box-shadow:0 0 10px #4ade80}
.ykc-who small.typing{color:#ffd000}
.ykc-body{position:relative;z-index:1;flex:1;overflow-y:auto;padding:14px 12px 8px;display:flex;flex-direction:column;gap:3px;scroll-behavior:smooth;-webkit-overflow-scrolling:touch}
.ykc-day{align-self:center;margin:12px 0 8px;padding:5px 14px;border-radius:999px;font-size:11.5px;font-weight:800;color:#e2dcff;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.12);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.ykc-row{display:flex;align-items:flex-end;gap:7px;max-width:100%}
.ykc-row.me{flex-direction:row;justify-content:flex-start}
.ykc-row.th{flex-direction:row-reverse;justify-content:flex-start}
.ykc-row.th .av{width:30px;height:30px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1.5px solid rgba(255,255,255,.3);visibility:hidden}
.ykc-row.th.last .av{visibility:visible}
.ykc-col{display:flex;flex-direction:column;max-width:78%;min-width:0}
.ykc-row.me .ykc-col{align-items:flex-start}
.ykc-row.th .ykc-col{align-items:flex-end}
.ykc-b{position:relative;padding:10px 14px;font-size:15px;font-weight:600;line-height:1.65;word-break:break-word;white-space:pre-wrap;border-radius:20px;box-shadow:0 4px 14px rgba(0,0,0,.25);animation:ykPop .22s cubic-bezier(.2,1.4,.4,1)}
@keyframes ykPop{from{transform:scale(.85);opacity:0}}
.ykc-row.me .ykc-b{color:#2a1500;background:linear-gradient(135deg,#ffe066,#ffb02e 60%,#ff8a00);border-bottom-left-radius:6px}
.ykc-row.th .ykc-b{color:#fff;background:linear-gradient(150deg,rgba(124,92,255,.55),rgba(64,40,150,.6));border:1px solid rgba(255,255,255,.16);border-bottom-right-radius:6px;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.ykc-row.me:not(.last) .ykc-b{border-bottom-left-radius:20px}
.ykc-row.th:not(.last) .ykc-b{border-bottom-right-radius:20px}
.ykc-b.emo{background:none!important;border:0!important;box-shadow:none!important;font-size:46px;line-height:1.2;padding:2px 4px}
.ykc-b.img{padding:4px;overflow:hidden}
.ykc-b.img img{display:block;max-width:240px;max-height:300px;border-radius:16px;cursor:zoom-in}
.ykc-b.del{opacity:.6;font-style:italic;font-weight:700}
.ykc-st{display:flex;align-items:center;gap:8px;margin-bottom:4px;padding:6px 10px;border-radius:14px;font-size:11.5px;font-weight:800;color:#e2dcff;background:rgba(255,255,255,.08);border-right:3px solid #ff4d8d}
.ykc-meta{display:flex;align-items:center;gap:5px;margin-top:3px;padding:0 6px;font-size:10.5px;font-weight:700;color:#9c95c9}
.ykc-meta .rd{color:#4ade80}
.ykc-rx{position:absolute;bottom:-12px;font-size:15px;background:#1b1442;border:1.5px solid rgba(255,255,255,.25);border-radius:999px;padding:0 5px;line-height:1.4}
.ykc-row.me .ykc-rx{left:8px}.ykc-row.th .ykc-rx{right:8px}
.ykc-row.hasrx{margin-bottom:12px}
.ykc-empty{margin:auto;text-align:center;color:#b9b2ea;font-weight:700;font-size:14px;line-height:2;padding:30px}
.ykc-empty .yk-ring{--sz:96px;margin:0 auto 12px}
.ykc-type{align-self:flex-end;display:none;gap:4px;padding:12px 16px;border-radius:20px;background:rgba(124,92,255,.35);margin:4px 37px 0 0}
.ykc-type.on{display:flex}
.ykc-type i{width:7px;height:7px;border-radius:50%;background:#fff;animation:ykDot 1.1s infinite}
.ykc-type i:nth-child(2){animation-delay:.15s}.ykc-type i:nth-child(3){animation-delay:.3s}
@keyframes ykDot{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-4px)}}
.ykc-foot{position:relative;z-index:2;padding:8px 10px calc(env(safe-area-inset-bottom,0px) + 10px);background:linear-gradient(0deg,rgba(20,12,52,.92),rgba(20,12,52,.7));-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-top:1px solid rgba(255,255,255,.12)}
.ykc-bar{display:flex;align-items:flex-end;gap:8px}
.ykc-in{flex:1;display:flex;align-items:flex-end;gap:4px;min-height:50px;padding:4px 6px;border-radius:25px;background:rgba(255,255,255,.1);border:1.5px solid rgba(255,255,255,.2);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.15)}
.ykc-in:focus-within{border-color:rgba(255,208,0,.7);box-shadow:0 0 0 4px rgba(255,208,0,.12)}
.ykc-in textarea{flex:1;min-width:0;max-height:120px;height:40px;padding:9px 6px;border:0;outline:none;resize:none;background:transparent;color:#fff;font:600 15.5px/1.45 Vazirmatn,sans-serif}
.ykc-in textarea::placeholder{color:#9c95c9}
.ykc-tool{width:40px;height:40px;border-radius:50%;border:0;background:transparent;color:#c9c2f5;font-size:20px;cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center}
.ykc-tool:active{transform:scale(.88)}
.ykc-send{width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,250,210,.9);flex-shrink:0;cursor:pointer;color:#3a1d00;font-size:19px;background:linear-gradient(180deg,#fff3b0,#ffd23a 45%,#f59e0b);box-shadow:inset 0 2px 1px rgba(255,255,255,.9),0 4px 0 #a35400,0 10px 22px rgba(245,158,11,.45);display:flex;align-items:center;justify-content:center}
.ykc-send:active{transform:translateY(3px);box-shadow:inset 0 2px 1px rgba(255,255,255,.8),0 1px 0 #a35400}
.ykc-emo{display:none;grid-template-columns:repeat(8,1fr);gap:4px;padding:6px 2px 10px}
.ykc-emo.on{display:grid}
.ykc-emo button{height:42px;border:0;border-radius:12px;background:rgba(255,255,255,.07);font-size:24px;cursor:pointer}
.ykc-emo button:active{transform:scale(.85)}
.ykc-menu{position:fixed;z-index:100060;min-width:190px;padding:6px;border-radius:18px;background:rgba(28,20,70,.97);border:1px solid rgba(255,255,255,.2);box-shadow:0 20px 50px rgba(0,0,0,.55);direction:rtl;font-family:Vazirmatn,sans-serif;animation:ykPop .18s}
.ykc-menu .rx{display:flex;gap:4px;padding:4px 4px 8px;border-bottom:1px solid rgba(255,255,255,.1);margin-bottom:4px}
.ykc-menu .rx button{flex:1;height:38px;border:0;border-radius:12px;background:rgba(255,255,255,.08);font-size:20px;cursor:pointer}
.ykc-menu .it{display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px;border:0;border-radius:12px;background:none;color:#fff;font:800 14px Vazirmatn,sans-serif;cursor:pointer;text-align:right}
.ykc-menu .it:active{background:rgba(255,255,255,.08)}
.ykc-menu .it.red{color:#fca5a5}
.ykc-b{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.ykc-b img{-webkit-touch-callout:none}
#ykcDlg{position:fixed;inset:0;z-index:100080;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,2,12,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);direction:rtl;font-family:Vazirmatn,sans-serif;color:#fff;animation:ykCIn .22s ease}
#ykcDlg .bx{width:100%;max-width:520px;padding:10px 18px calc(env(safe-area-inset-bottom,0px) + 18px);border-radius:28px 28px 0 0;background:linear-gradient(170deg,#21174f,#0d0826);border:1px solid rgba(255,255,255,.18);border-bottom:0;box-shadow:0 -20px 60px rgba(0,0,0,.5)}
#ykcDlg .gr{width:44px;height:5px;border-radius:9px;background:rgba(255,255,255,.25);margin:0 auto 14px}
#ykcDlg .hd{display:flex;align-items:center;gap:12px;margin-bottom:6px}
#ykcDlg .hd img{width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,107,129,.7)}
#ykcDlg .hd b{font-size:18px;font-weight:900}
#ykcDlg p{color:#b9b2ea;font-size:13.5px;line-height:1.8;margin:4px 0 16px}
#ykcDlg .db{display:flex;align-items:center;gap:12px;width:100%;padding:14px 16px;margin-bottom:10px;border-radius:18px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font:800 15px Vazirmatn,sans-serif;text-align:right;cursor:pointer}
#ykcDlg .db i{width:22px;text-align:center;font-size:17px;color:#fca5a5}
#ykcDlg .db small{display:block;font-weight:600;font-size:11.5px;color:#a49ec8;margin-top:2px}
#ykcDlg .db.red{background:linear-gradient(180deg,rgba(255,77,109,.3),rgba(190,18,60,.3));border-color:rgba(255,120,140,.55)}
#ykcDlg .db.red i{color:#fff}
#ykcDlg .db.ghost{justify-content:center;color:#b9b2ea;background:none}
#ykcDlg .db:active{transform:scale(.98)}
#ykcDlg .db:disabled{opacity:.5}
#ykImgView{position:fixed;inset:0;z-index:100070;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;cursor:zoom-out}
#ykImgView img{max-width:96vw;max-height:90vh;border-radius:14px}
/* ---- ڕووکاری شینی ئاسمانی ---- */
#ykChatOverlay{color:#08243D}
.ykc{background:#EAF6FD}
.ykc-bg{background:radial-gradient(90% 40% at 50% 0%,rgba(31,162,235,.18),transparent 70%),#EAF6FD}
.ykc-bg::after{opacity:.5;background-image:radial-gradient(rgba(31,162,235,.18) 1.2px,transparent 1.6px)}
.ykc-head{background:linear-gradient(180deg,#3DB4F2,#1FA2EB);-webkit-backdrop-filter:none;backdrop-filter:none;border:0;box-shadow:0 4px 0 rgba(8,36,61,.12);color:#fff}
.ykc-ib{border:0;border-radius:50%;background:#fff;color:#1FA2EB;box-shadow:0 3px 0 rgba(8,36,61,.18)}
.ykc-who .yk-ring>img{border-color:#1FA2EB}
.ykc-who b{color:#fff}
.ykc-who small,.ykc-who small.on,.ykc-who small.typing{color:rgba(255,255,255,.92)}
.ykc-who small .dot{background:#22C55E;box-shadow:none;border:2px solid #fff;width:10px;height:10px}
.ykc-day{color:#3E5468;background:#fff;border:0;box-shadow:0 2px 0 rgba(8,36,61,.08);-webkit-backdrop-filter:none;backdrop-filter:none}
.ykc-row.th .av{border-color:#fff}
.ykc-b{box-shadow:0 2px 0 rgba(8,36,61,.08)}
.ykc-row.me .ykc-b{color:#fff;background:linear-gradient(180deg,#3DB4F2,#1FA2EB)}
.ykc-row.th .ykc-b{color:#08243D;background:#fff;border:0;-webkit-backdrop-filter:none;backdrop-filter:none}
.ykc-st{color:#3E5468;background:rgba(8,36,61,.06);border-right-color:#1FA2EB}
.ykc-row.me .ykc-st{color:#fff;background:rgba(255,255,255,.2);border-right-color:#fff}
.ykc-meta{color:#7B8FA3}
.ykc-meta .rd{color:#1FA2EB}
.ykc-rx{background:#fff;border:0;box-shadow:0 2px 6px rgba(8,36,61,.15)}
.ykc-empty{color:#3E5468}
.ykc-empty b{color:#1288D4!important}
.ykc-type{background:#fff;box-shadow:0 2px 0 rgba(8,36,61,.08)}
.ykc-type i{background:#1FA2EB}
.ykc-foot{background:#fff;-webkit-backdrop-filter:none;backdrop-filter:none;border:0;box-shadow:0 -4px 16px rgba(8,36,61,.08)}
.ykc-in{background:#EEF7FD;border:2px solid transparent;box-shadow:none}
.ykc-in:focus-within{border-color:#1FA2EB;background:#fff;box-shadow:none}
.ykc-in textarea{color:#08243D}
.ykc-in textarea::placeholder{color:#93A6B8}
.ykc-tool{color:#1FA2EB}
.ykc-send{border:0;color:#fff;background:linear-gradient(180deg,#3DB4F2,#1FA2EB);box-shadow:0 4px 0 #0B6FAE,0 8px 16px rgba(18,136,212,.3)}
.ykc-send:active{box-shadow:0 1px 0 #0B6FAE}
.ykc-emo button{background:#EEF7FD}
.ykc-menu{background:#fff;border:0;box-shadow:0 16px 40px rgba(8,36,61,.28)}
.ykc-menu .rx{border-bottom-color:#EEF7FD}
.ykc-menu .rx button{background:#EEF7FD}
.ykc-menu .it{color:#08243D}
.ykc-menu .it:active{background:#EEF7FD}
.ykc-menu .it.red{color:#E11D48}
#ykcDlg{background:rgba(8,36,61,.45);color:#08243D}
#ykcDlg .bx{background:#fff;border:0;box-shadow:0 -14px 40px rgba(8,36,61,.25)}
#ykcDlg .gr{background:#DCEBF5}
#ykcDlg .hd img{border-color:#FBD3DA}
#ykcDlg p{color:#6B7C90}
#ykcDlg p b{color:#08243D!important}
#ykcDlg .db{border:0;background:#EEF7FD;color:#08243D;box-shadow:0 3px 0 #D3E6F3}
#ykcDlg .db i{color:#E11D48}
#ykcDlg .db small{color:#6B7C90}
#ykcDlg .db.red{background:linear-gradient(180deg,#FB7185,#E11D48);color:#fff;box-shadow:0 4px 0 #9F1239}
#ykcDlg .db.red i,#ykcDlg .db.red small{color:#fff}
#ykcDlg .db.ghost{background:none;box-shadow:none;color:#6B7C90}
`;
        document.head.appendChild(s);
    }

    function overlay() {
        css(); if (window.YariStory) YariStory.css();
        let o = document.getElementById('ykChatOverlay');
        if (!o) { o = document.createElement('div'); o.id = 'ykChatOverlay'; document.body.appendChild(o); }
        return o;
    }
    function detach() { state.refs.forEach(f => { try { f(); } catch (e) { } }); state.refs = []; clearInterval(state.onlineT); }

    async function openWith(uid, name, avatar) {
        const me = S() && S().myUid();
        if (!me || !uid) { S() && S().toast('بۆ نامەناردن پێویستە بچیتە ژوورەوە'); return; }
        if (uid === me) return;
        detach();
        state.uid = uid; state.name = name || 'یاریزان'; state.avatar = S().safeImg(avatar || DEF_AV); state.msgs = new Map(); state.clr = 0; state.hide = {}; state.prefReady = false;
        const o = overlay(); o.classList.add('open');
        try { if (!history.state || !history.state.ykChat) history.pushState({ ykChat: 1 }, ''); } catch (e) { }
        renderShell();
        // زانیاریی نوێ
        S().peek(uid).then(p => { if (!p || state.uid !== uid) return; state.name = p.name; state.avatar = p.avatar; state.info = p; headInfo(); });
        const cid = S().chatId(me, uid), mref = db().ref('messages/' + cid).limitToLast(80);
        const onAdd = s => { state.msgs.set(s.key, Object.assign({ id: s.key }, s.val())); schedule(); markRead(s.key, s.val()); };
        const onChg = s => { state.msgs.set(s.key, Object.assign({ id: s.key }, s.val())); schedule(); };
        const onRem = s => { state.msgs.delete(s.key); schedule(); };
        mref.on('child_added', onAdd); mref.on('child_changed', onChg); mref.on('child_removed', onRem);
        state.refs.push(() => { mref.off('child_added', onAdd); mref.off('child_changed', onChg); mref.off('child_removed', onRem); });
        // نامە سڕاوەکان بۆ من (سڕینەوەی چات یان نامە «تەنها بۆ من»)
        const pref = db().ref('inbox/' + me + '/' + uid), onPref = s => { const v = s.val() || {}; state.clr = Number(v.clr) || 0; state.hide = v.hide || {}; state.prefReady = true; schedule(); };
        pref.on('value', onPref); state.refs.push(() => pref.off('value', onPref));
        db().ref('inbox/' + me + '/' + uid + '/unread').set(0).catch(() => { });
        // ئۆنلاین و دەنووسێت
        const on = db().ref('onlinePlayers/' + uid), onOn = s => { state.online = !!s.val(); headInfo(); };
        on.on('value', onOn); state.refs.push(() => on.off('value', onOn));
        const ty = db().ref('typing/' + cid + '/' + uid), onTy = s => { const t = s.val(); state.typing = !!t && Date.now() - t < 6000; headInfo(); typingDots(); clearTimeout(state.tyClr); if (state.typing) state.tyClr = setTimeout(() => { state.typing = false; headInfo(); typingDots(); }, 6000); };
        ty.on('value', onTy); state.refs.push(() => ty.off('value', onTy));
        state.onlineT = setInterval(headInfo, 30000);
        setTimeout(schedule, 400);
    }
    function markRead(id, m) {
        const me = S().myUid();
        if (m && m.senderUid !== me && !m.read && document.getElementById('ykChatOverlay').classList.contains('open')) {
            const cid = S().chatId(me, state.uid);
            db().ref('messages/' + cid + '/' + id + '/read').set(true).catch(() => { });
            db().ref('inbox/' + me + '/' + state.uid + '/unread').set(0).catch(() => { });
        }
    }
    function renderShell() {
        const o = overlay(), esc = S().esc;
        o.innerHTML = `<div class="ykc" onclick="event.stopPropagation()">
            <div class="ykc-bg"></div>
            <div class="ykc-head">
                <button class="ykc-ib" data-back title="گەڕانەوە"><i class="fa-solid fa-arrow-right"></i></button>
                <div class="ykc-who"><div class="yk-ring seen" id="ykcRing"><img id="ykcAv" src="${esc(state.avatar)}" onerror="this.src='${DEF_AV}'"></div><div style="min-width:0"><b id="ykcName">${esc(state.name)}</b><small id="ykcSub">...</small></div></div>
                <button class="ykc-ib" data-more title="زیاتر"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                <button class="ykc-ib" data-prof title="پڕۆفایل"><i class="fa-solid fa-user"></i></button>
            </div>
            <div class="ykc-body" id="ykcBody"></div>
            <div class="ykc-foot">
                <div class="ykc-emo" id="ykcEmo">${EMO.map(e => `<button type="button">${e}</button>`).join('')}</div>
                <div class="ykc-bar">
                    <div class="ykc-in">
                        <button class="ykc-tool" data-emo title="ئیمۆجی"><i class="fa-regular fa-face-smile"></i></button>
                        <textarea id="ykChatInput" rows="1" maxlength="1000" placeholder="نامەیەک بنووسە..." enterkeyhint="send"></textarea>
                        <label class="ykc-tool" title="وێنە"><i class="fa-solid fa-image"></i><input type="file" accept="image/*" hidden id="ykcFile"></label>
                    </div>
                    <button class="ykc-send" data-send title="ناردن"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div></div>`;
        o.querySelector('[data-back]').onclick = backToInbox;
        o.querySelector('[data-prof]').onclick = () => { location.href = 'profile.html?uid=' + encodeURIComponent(state.uid); };
        o.querySelector('[data-more]').onclick = e => {
            e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect();
            popMenu(`<button class="it red" data-a="clear"><i class="fa-solid fa-trash-can"></i> سڕینەوەی چات</button>`, r.left + r.width / 2, r.bottom + 8, true, a => { if (a === 'clear') askDelete(state.uid, state.name, state.avatar); });
        };
        o.querySelector('.ykc-who').onclick = () => {
            const p = state.info; if (p && window.YariStory && YariStory.hasStory(p)) YariStory.openViewer([state.uid], 0); else location.href = 'profile.html?uid=' + encodeURIComponent(state.uid);
        };
        const ta = o.querySelector('#ykChatInput');
        ta.addEventListener('input', () => { ta.style.height = '40px'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; typingPing(); });
        ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); send(); } });
        o.querySelector('[data-send]').onclick = send;
        o.querySelector('[data-emo]').onclick = () => o.querySelector('#ykcEmo').classList.toggle('on');
        o.querySelectorAll('#ykcEmo button').forEach(b => b.onclick = () => { ta.value += b.textContent; ta.dispatchEvent(new Event('input')); });
        o.querySelector('#ykcFile').onchange = async e => {
            const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
            try { S().toast('وێنەکە دەنێردرێت...', 1200); const img = await S().compress(f, 1280, 0.85, false, 480000); await S().sendMessage(state.uid, { img }); }
            catch (er) { S().toast('ناردنی وێنەکە سەرکەوتوو نەبوو'); }
        };
        headInfo(); draw();
    }
    function headInfo() {
        const sub = document.getElementById('ykcSub'); if (!sub) return;
        const nm = document.getElementById('ykcName'), av = document.getElementById('ykcAv'), ring = document.getElementById('ykcRing');
        if (nm) nm.textContent = state.name; if (av && av.getAttribute('src') !== state.avatar) av.src = state.avatar;
        const p = state.info;
        if (ring && p && window.YariStory) ring.className = 'yk-ring ' + (YariStory.storyUnseen(p) ? 'live' : 'seen');
        sub.className = '';
        if (state.typing) { sub.className = 'typing'; sub.innerHTML = '<i class="fa-solid fa-pen"></i> دەنووسێت...'; }
        else if (state.online) { sub.className = 'on'; sub.innerHTML = '<span class="dot"></span> ئێستا ئۆنلاینە'; }
        else if (p && p.lastSeen) sub.textContent = 'دوایین جار: ' + S().timeAgo(p.lastSeen);
        else sub.textContent = p && p.username ? '@' + p.username : 'یاری کوردی';
    }
    let tyLast = 0;
    function typingPing() {
        const now = Date.now(); if (now - tyLast < 2500) return; tyLast = now;
        const me = S().myUid(), cid = S().chatId(me, state.uid), r = db().ref('typing/' + cid + '/' + me);
        r.set(now).catch(() => { }); try { r.onDisconnect().remove(); } catch (e) { }
        clearTimeout(state.typingT); state.typingT = setTimeout(() => r.remove().catch(() => { }), 5000);
    }
    function typingDots() { const t = document.getElementById('ykcType'); if (t) t.classList.toggle('on', !!state.typing); if (state.typing) scrollEnd(); }
    let sch = 0;
    function schedule() { if (sch) return; sch = requestAnimationFrame(() => { sch = 0; draw(); }); }
    const isEmojiOnly = t => { try { return /^(\p{Extended_Pictographic}|\p{Emoji_Component}|️|‍|\s){1,12}$/u.test(t) && [...t.replace(/\s/g, '')].length <= 8 && /\p{Extended_Pictographic}/u.test(t); } catch (e) { return false; } };
    function dayLabel(ts) {
        const d = new Date(ts), n = new Date(), y = new Date(Date.now() - 86400000);
        const same = (a, b) => a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
        if (same(d, n)) return 'ئەمڕۆ'; if (same(d, y)) return 'دوێنێ';
        return S().kd(d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear());
    }
    function draw() {
        const box = document.getElementById('ykcBody'); if (!box) return;
        const me = S().myUid(), esc = S().esc;
        if (!state.prefReady) { box.innerHTML = ''; return; }
        const arr = [...state.msgs.values()].filter(m => (m.ts || 0) > state.clr && !state.hide[m.id]).sort((a, b) => (a.ts || 0) - (b.ts || 0));
        const near = box.scrollHeight - box.scrollTop - box.clientHeight < 160;
        if (!arr.length) {
            box.innerHTML = `<div class="ykc-empty"><div class="yk-ring live"><img src="${esc(state.avatar)}" onerror="this.src='${DEF_AV}'"></div>یەکەم نامە بۆ <b style="color:#ffd000">${esc(state.name)}</b> بنێرە 👋<br><span style="font-size:12px;color:#8f88c0">سڵاوێک بکە یان ئیمۆجییەک بنێرە</span></div><div class="ykc-type" id="ykcType"><i></i><i></i><i></i></div>`;
            return;
        }
        let h = '', lastDay = '';
        arr.forEach((m, i) => {
            const mine = m.senderUid === me, nx = arr[i + 1], last = !nx || nx.senderUid !== m.senderUid || (nx.ts - m.ts) > 300000;
            const dl = dayLabel(m.ts || 0); if (dl !== lastDay) { h += `<div class="ykc-day">${dl}</div>`; lastDay = dl; }
            const rx = m.rx ? Object.values(m.rx).filter(Boolean) : [];
            let cls = 'ykc-b', inner;
            if (m.deleted) { cls += ' del'; inner = '<i class="fa-solid fa-ban"></i> ئەم نامەیە سڕایەوە'; }
            else if (m.img) { cls += ' img'; inner = `<img src="${esc(m.img)}" loading="lazy" data-zoom>`; }
            else { const t = String(m.text || ''); if (isEmojiOnly(t) && !m.story) cls += ' emo'; inner = esc(t); }
            const st = m.story && !m.deleted ? `<div class="ykc-st"><i class="fa-solid fa-circle-play" style="color:#ff4d8d"></i> ${mine ? 'وەڵامی ستۆریی ئەو' : 'وەڵامی ستۆرییەکەت'}</div>` : '';
            h += `<div class="ykc-row ${mine ? 'me' : 'th'}${last ? ' last' : ''}${rx.length ? ' hasrx' : ''}" data-id="${esc(m.id)}">
                ${mine ? '' : `<img class="av" src="${esc(state.avatar)}" onerror="this.src='${DEF_AV}'">`}
                <div class="ykc-col">${st}<div class="${cls}">${inner}${rx.length ? `<span class="ykc-rx">${esc([...new Set(rx)].slice(0, 3).join(''))}</span>` : ''}</div>
                ${last ? `<div class="ykc-meta">${mine ? (m.read ? '<i class="fa-solid fa-check-double rd"></i>' : '<i class="fa-solid fa-check"></i>') : ''} ${S().clock(m.ts || 0)}</div>` : ''}</div></div>`;
        });
        h += '<div class="ykc-type" id="ykcType"><i></i><i></i><i></i></div>';
        box.innerHTML = h; typingDots();
        box.querySelectorAll('[data-zoom]').forEach(im => im.onclick = e => { e.stopPropagation(); const bb = im.closest('.ykc-b'); if (bb && bb._lp && Date.now() - bb._lp < 900) return; zoom(im.src); });
        box.querySelectorAll('.ykc-row').forEach(r => bindMsg(r));
        if (near || !state.drawn) { state.drawn = true; scrollEnd(true); }
    }
    function scrollEnd(instant) { const b = document.getElementById('ykcBody'); if (!b) return; if (instant) { b.style.scrollBehavior = 'auto'; b.scrollTop = b.scrollHeight; b.style.scrollBehavior = ''; } else b.scrollTop = b.scrollHeight; }
    function bindMsg(row) {
        const id = row.dataset.id; let t = 0, lastTap = 0, sx = 0, sy = 0;
        const b = row.querySelector('.ykc-b'); if (!b) return;
        const cancel = () => { if (t) { clearTimeout(t); t = 0; } };
        b.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; cancel(); t = setTimeout(() => { t = 0; b._lp = Date.now(); try { navigator.vibrate && navigator.vibrate(12); } catch (er) { } menu(id, sx, sy); }, 450); });
        b.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel(); });
        b.addEventListener('pointerup', () => { if (t) { cancel(); const n = Date.now(); if (n - lastTap < 300) react(id, '❤️'); lastTap = n; } });
        b.addEventListener('pointerleave', cancel); b.addEventListener('pointercancel', cancel);
        b.addEventListener('contextmenu', e => { e.preventDefault(); cancel(); b._lp = Date.now(); menu(id, e.clientX, e.clientY); });
    }
    function react(id, em) {
        const me = S().myUid(), cid = S().chatId(me, state.uid), m = state.msgs.get(id); if (!m || m.deleted) return;
        const cur = m.rx && m.rx[me];
        db().ref('messages/' + cid + '/' + id + '/rx/' + me).set(cur === em ? null : em).catch(() => { });
        try { navigator.vibrate && navigator.vibrate(12); } catch (e) { }
    }
    function menu(id, x, y) {
        document.querySelectorAll('.ykc-menu').forEach(m => m.remove());
        const m = state.msgs.get(id); if (!m) return;
        const me = S().myUid(), mine = m.senderUid === me;
        const el = document.createElement('div'); el.className = 'ykc-menu';
        el.innerHTML = `${m.deleted ? '' : `<div class="rx">${['❤️', '😂', '😮', '😢', '🔥', '👍'].map(e => `<button>${e}</button>`).join('')}</div>`}
            ${m.text && !m.deleted ? '<button class="it" data-a="copy"><i class="fa-regular fa-copy"></i> کۆپیکردن</button>' : ''}
            <button class="it red" data-a="hide"><i class="fa-solid fa-eye-slash"></i> سڕینەوە تەنها بۆ من</button>
            ${mine && !m.deleted ? '<button class="it red" data-a="del"><i class="fa-solid fa-trash"></i> سڕینەوە بۆ هەردووکمان</button>' : ''}`;
        document.body.appendChild(el);
        const w = el.offsetWidth, hgt = el.offsetHeight;
        el.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px'; el.style.top = Math.max(8, Math.min(innerHeight - hgt - 8, y - hgt - 10)) + 'px';
        const close = () => { el.remove(); document.removeEventListener('pointerdown', out, true); };
        const out = e => { if (!el.contains(e.target)) close(); };
        setTimeout(() => document.addEventListener('pointerdown', out, true), 10);
        el.querySelectorAll('.rx button').forEach(b => b.onclick = () => { react(id, b.textContent); close(); });
        el.querySelectorAll('.it').forEach(b => b.onclick = async () => {
            if (b.dataset.a === 'copy') { try { await navigator.clipboard.writeText(m.text); S().toast('کۆپی کرا ✅'); } catch (e) { } }
            if (b.dataset.a === 'del') { const cid = S().chatId(me, state.uid); db().ref('messages/' + cid + '/' + id).update({ deleted: true, text: '', img: null }).catch(() => { }); }
            if (b.dataset.a === 'hide') S().hideMessage(state.uid, id).catch(() => S().toast('نەسڕدرایەوە، دووبارە هەوڵ بدەوە'));
            close();
        });
    }
    // مینیوی بچووک لە شوێنی (x,y)
    function popMenu(html, x, y, below, onPick) {
        document.querySelectorAll('.ykc-menu').forEach(m => m.remove());
        const el = document.createElement('div'); el.className = 'ykc-menu'; el.innerHTML = html; document.body.appendChild(el);
        const w = el.offsetWidth, hgt = el.offsetHeight;
        el.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px';
        el.style.top = Math.max(8, Math.min(innerHeight - hgt - 8, below ? y : y - hgt - 10)) + 'px';
        const close = () => { el.remove(); document.removeEventListener('pointerdown', out, true); };
        const out = e => { if (!el.contains(e.target)) close(); };
        setTimeout(() => document.addEventListener('pointerdown', out, true), 10);
        el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { close(); onPick(b.dataset.a); });
    }
    // پرسیاری سڕینەوەی چات (لە ناو چات یان لە لیستی نامەکان)
    function askDelete(uid, name, avatar) {
        if (!uid || !S()) return;
        css(); document.getElementById('ykcDlg')?.remove();
        const esc = S().esc, el = document.createElement('div'); el.id = 'ykcDlg';
        el.innerHTML = `<div class="bx" onclick="event.stopPropagation()"><div class="gr"></div>
            <div class="hd"><img src="${esc(S().safeImg(avatar || DEF_AV))}" onerror="this.src='${DEF_AV}'"><b>سڕینەوەی چات</b></div>
            <p>چاتەکەت لەگەڵ <b style="color:#ffd000">${esc(name || 'یاریزان')}</b> دەسڕدرێتەوە. ئەمە ناگەڕێتەوە.</p>
            <button class="db" data-me><i class="fa-solid fa-eye-slash"></i><span>سڕینەوە تەنها بۆ من<small>لای ئەو هەروەک خۆی دەمێنێت</small></span></button>
            <button class="db red" data-both><i class="fa-solid fa-trash-can"></i><span>سڕینەوە بۆ هەردووکمان<small>هەموو نامەکان بۆ هەردووکتان دەسڕدرێنەوە</small></span></button>
            <button class="db ghost" data-no>پاشگەزبوونەوە</button></div>`;
        document.body.appendChild(el);
        const close = () => el.remove();
        el.onclick = close; el.querySelector('[data-no]').onclick = close;
        const go = async (both, btn) => {
            el.querySelectorAll('.db').forEach(b => { b.disabled = true; });
            try {
                await S().deleteChat(uid, both); close(); S().toast('چاتەکە سڕدرایەوە ✅');
                const o = document.getElementById('ykChatOverlay'); if (o && o.classList.contains('open') && state.uid === uid) backToInbox();
            } catch (e) { el.querySelectorAll('.db').forEach(b => { b.disabled = false; }); S().toast('نەسڕدرایەوە، دووبارە هەوڵ بدەوە'); }
        };
        el.querySelector('[data-me]').onclick = e => go(false, e.currentTarget);
        el.querySelector('[data-both]').onclick = e => go(true, e.currentTarget);
    }
    function zoom(src) { const v = document.createElement('div'); v.id = 'ykImgView'; v.innerHTML = `<img src="${S().esc(src)}">`; v.onclick = () => v.remove(); document.body.appendChild(v); }
    async function send() {
        const ta = document.getElementById('ykChatInput'); if (!ta) return;
        const text = ta.value.replace(/\s+$/g, '').trim(); if (!text || !state.uid) return;
        ta.value = ''; ta.style.height = '40px';
        document.getElementById('ykcEmo').classList.remove('on');
        try { await S().sendMessage(state.uid, { text: text.slice(0, 1000) }); } catch (e) { S().toast('نامەکە نەنێردرا، دووبارە هەوڵ بدەوە'); ta.value = text; }
        const me = S().myUid(); db().ref('typing/' + S().chatId(me, state.uid) + '/' + me).remove().catch(() => { });
        ta.focus();
    }
    function close() {
        detach();
        const o = document.getElementById('ykChatOverlay'); if (o) o.classList.remove('open');
        state.uid = ''; state.drawn = false;
    }
    function backToInbox() {
        close();
        try { if (history.state && history.state.ykChat) history.back(); } catch (e) { }
        if (window.YariFriends && typeof YariFriends.open === 'function') YariFriends.open('messages');
    }
    window.addEventListener('popstate', () => { const o = document.getElementById('ykChatOverlay'); if (o && o.classList.contains('open')) { close(); if (window.YariFriends) YariFriends.open('messages'); } });
    function open() { if (window.YariFriends && typeof YariFriends.open === 'function') YariFriends.open('messages'); }
    window.YariChat = { open, close, backToInbox, openWith, send, askDelete };
})();