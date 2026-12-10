// =============================================================================
// YARI KURDI — SOCIAL HUB: FRIENDS, MESSAGES, STORIES & NOTIFICATIONS (friends-engine.js)
// پێویستی بە social-engine.js هەیە
// =============================================================================
(function () {
    'use strict';
    const S = () => window.YariSocial;
    const DEF_AV = 'images.png/controller.png';
    const state = { myUid: '', activeTab: 'messages', friendsMap: {}, inboxList: [], incoming: {}, outgoing: {}, notifs: {}, online: {}, q: '', results: [], searching: false, allPlayers: null, _bound: false };
    const db = () => firebase.database();
    const esc = s => (S() ? S().esc(s) : String(s || ''));

    function unreadMsgs() { return state.inboxList.reduce((a, c) => a + (c && c.senderUid !== state.myUid && c.unread > 0 ? Number(c.unread) : 0), 0); }

    /* ---------- نیشانەکان (بێڵ و خوارەوە) ---------- */
    function updateAllBadges() {
        const req = Object.keys(state.incoming).length;
        const unN = Object.values(state.notifs).filter(n => n && !n.read && n.type !== 'friend_request').length;
        const bell = req + unN, nav = req + unreadMsgs();
        document.querySelectorAll('.fa-bell').forEach(icon => {
            const btn = icon.closest('button, a, div') || icon.parentElement; if (!btn || btn.closest('#ykFriendsOverlay')) return;
            let b = btn.querySelector('span, .badge, .notif-badge');
            if (!b) { b = document.createElement('span'); b.style.cssText = 'position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:10px;background:#ef4444;color:#fff;font-size:10.5px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #0d091f;'; if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative'; btn.appendChild(b); }
            if (bell > 0) { b.style.display = 'flex'; b.innerText = bell > 99 ? '99+' : String(bell); } else b.style.display = 'none';
        });
        const fn = document.getElementById('ykNavFriendsTrigger');
        if (fn) {
            let d = fn.querySelector('.yk-nav-req-dot');
            if (nav > 0) {
                if (!d) { d = document.createElement('span'); d.className = 'yk-nav-req-dot'; d.style.cssText = 'position:absolute;top:2px;right:10px;min-width:18px;height:18px;padding:0 5px;border-radius:10px;background:#ef4444;color:#fff;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #0d091f;z-index:5;'; if (getComputedStyle(fn).position === 'static') fn.style.position = 'relative'; fn.appendChild(d); }
                d.innerText = nav > 99 ? '99+' : String(nav);
            } else if (d) d.remove();
        }
        if (isOpen()) render();
    }

    function bind(uid) {
        if (!uid || !window.firebase || !firebase.apps || !firebase.apps.length) return;
        if (state.myUid === uid && state._bound) return;
        state.myUid = uid; state._bound = true;
        const d = db();
        d.ref('players/' + uid + '/shortId').once('value').then(s => { if (!s.val() && S()) d.ref('players/' + uid + '/shortId').set(S().shortId(uid)).catch(() => { }); });
        d.ref('friends/' + uid).on('value', s => { state.friendsMap = s.val() || {}; updateAllBadges(); });
        d.ref('inbox/' + uid).on('value', s => { const v = s.val() || {}; state.inboxList = Object.keys(v).filter(k => v[k] && v[k].lastMessageTs).map(k => Object.assign({ partnerUid: k }, v[k])).sort((a, b) => b.lastMessageTs - a.lastMessageTs); updateAllBadges(); });
        d.ref('friendRequests/' + uid).on('value', s => { state.incoming = s.val() || {}; updateAllBadges(); });
        d.ref('sentFriendRequests/' + uid).on('value', s => { state.outgoing = s.val() || {}; if (isOpen()) render(); });
        d.ref('notifications/' + uid).limitToLast(30).on('value', s => { state.notifs = s.val() || {}; updateAllBadges(); });
        d.ref('onlinePlayers').on('value', s => { state.online = s.val() || {}; if (isOpen()) render(); });
    }

    /* ---------- ستایل ---------- */
    function css() {
        if (document.getElementById('ykHubCss')) return;
        const s = document.createElement('style'); s.id = 'ykHubCss';
        s.textContent = `
.ykh-card[data-chat]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.ykh-card.lp{transform:scale(.97);transition:transform .15s}
.ykh-hint{margin:14px 0 4px;text-align:center;font-size:12px;font-weight:700;color:#8f88c0}
.ykh-hint i{margin-left:5px}
#ykFriendsOverlay{position:fixed;inset:0;z-index:100000;display:none;justify-content:center;background:rgba(3,2,12,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);direction:rtl;font-family:Vazirmatn,sans-serif;color:#fff}
#ykFriendsOverlay.open{display:flex}
.ykh{position:relative;width:100%;max-width:560px;height:100%;display:flex;flex-direction:column;overflow:hidden;background:#0a0620;animation:ykHubUp .34s cubic-bezier(.2,1,.3,1)}
@keyframes ykHubUp{from{transform:translateY(40px);opacity:0}}
.ykh-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 15% 0%,rgba(168,85,247,.42),transparent 50%),radial-gradient(ellipse at 100% 10%,rgba(255,170,0,.22),transparent 45%),radial-gradient(ellipse at 50% 100%,rgba(34,211,238,.14),transparent 50%)}
.ykh-top{position:relative;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 6px}
.ykh-title{flex:1;font-size:26px;font-weight:900;letter-spacing:0;background:linear-gradient(90deg,#fff,#ffe58a 50%,#ffb02e);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 12px rgba(255,190,40,.3))}
.ykh-sub{font-size:12px;font-weight:700;color:#b9b2ea;margin-top:-2px}
.ykh-ib{width:44px;height:44px;border-radius:15px;border:1px solid rgba(255,255,255,.25);background:linear-gradient(150deg,rgba(255,255,255,.2),rgba(255,255,255,.05));color:#fff;font-size:18px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.4)}
.ykh-ib:active{transform:scale(.92)}
.ykh-me{width:46px;height:46px;border-radius:50%;padding:2.5px;background:conic-gradient(#ffd000,#ff4d8d,#a855f7,#ffd000);cursor:pointer;flex-shrink:0}
.ykh-me img{width:100%;height:100%;border-radius:50%;object-fit:cover;border:2.5px solid #0a0620}
.ykh-rail{position:relative}
.ykh-tabs{position:relative;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:4px 14px 10px;padding:5px;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.12)}
.ykh-tab{position:relative;z-index:1;height:46px;border:0;border-radius:15px;background:none;color:#b9b2ea;font:800 12.5px Vazirmatn,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;transition:color .2s}
.ykh-tab i{font-size:16px}
.ykh-tab.on{color:#2a1500}
.ykh-pill{position:absolute;top:5px;bottom:5px;width:calc((100% - 10px - 12px)/4);border-radius:15px;background:linear-gradient(180deg,#fff3b0,#ffd23a 45%,#f59e0b);box-shadow:inset 0 2px 1px rgba(255,255,255,.85),0 6px 18px rgba(245,158,11,.45);transition:right .32s cubic-bezier(.2,1.2,.3,1)}
.ykh-bdg{position:absolute;top:3px;left:calc(50% - 22px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#ef4444;color:#fff;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #0a0620}
.ykh-body{position:relative;flex:1;overflow-y:auto;padding:2px 14px calc(env(safe-area-inset-bottom,0px) + 24px);display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}
.ykh-sec{display:flex;align-items:center;gap:8px;margin:6px 4px 0;font-size:13px;font-weight:900;color:#ffd000}
.ykh-sec .dt{width:9px;height:9px;border-radius:50%;background:#4ade80;box-shadow:0 0 10px #4ade80}
.ykh-card{position:relative;display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:22px;cursor:pointer;background:linear-gradient(150deg,rgba(255,255,255,.12),rgba(255,255,255,.035));border:1px solid rgba(255,255,255,.13);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.12),0 8px 22px rgba(0,0,0,.25);transition:transform .15s}
.ykh-card:active{transform:scale(.98)}
.ykh-card.unread{background:linear-gradient(150deg,rgba(255,208,0,.18),rgba(255,140,0,.06));border-color:rgba(255,208,0,.45)}
.ykh-card .yk-ring{--sz:58px}
.ykh-av{position:relative;flex-shrink:0}
.ykh-av .on{position:absolute;bottom:3px;left:3px;width:15px;height:15px;border-radius:50%;background:#22c55e;border:3px solid #0a0620;box-shadow:0 0 10px #22c55e}
.ykh-mid{flex:1;min-width:0}
.ykh-nm{display:flex;align-items:center;gap:6px;font-size:15.5px;font-weight:900;white-space:nowrap;overflow:hidden}
.ykh-nm span{overflow:hidden;text-overflow:ellipsis}
.ykh-lv{flex-shrink:0;padding:1px 7px;border-radius:8px;font-size:10.5px;font-weight:900;color:#2a1500;background:linear-gradient(135deg,#ffe066,#f59e0b)}
.ykh-mt{margin-top:2px;font-size:12.5px;font-weight:700;color:#a49ec8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ykh-mt.g{color:#4ade80}.ykh-mt.u{color:#fff;font-weight:800}
.ykh-tm{position:absolute;top:12px;left:14px;font-size:11px;font-weight:700;color:#8f88c0}
.ykh-un{flex-shrink:0;min-width:24px;height:24px;padding:0 7px;border-radius:12px;background:linear-gradient(135deg,#ff4d8d,#ef4444);color:#fff;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 0 14px rgba(239,68,68,.6);margin-top:16px}
.ykh-btn{flex-shrink:0;height:40px;padding:0 14px;border-radius:14px;font:900 13px Vazirmatn,sans-serif;cursor:pointer;display:flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.4);color:#fff;background:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,.07));box-shadow:inset 0 2px 1px rgba(255,255,255,.45),0 3px 0 rgba(20,18,70,.6)}
.ykh-btn:active{transform:translateY(2px);box-shadow:inset 0 2px 1px rgba(255,255,255,.4),0 1px 0 rgba(20,18,70,.6)}
.ykh-btn.gold{color:#3a1d00;border-color:rgba(255,250,210,.95);background:linear-gradient(180deg,#fff3b0,#ffd23a 45%,#f59e0b);box-shadow:inset 0 2px 1px rgba(255,255,255,.9),0 3px 0 #a35400}
.ykh-btn.green{border-color:rgba(187,247,208,.8);background:linear-gradient(180deg,rgba(134,239,172,.7),rgba(22,163,74,.75));box-shadow:inset 0 2px 1px rgba(255,255,255,.6),0 3px 0 #14532d}
.ykh-btn.red{border-color:rgba(254,202,202,.6);background:linear-gradient(180deg,rgba(252,165,165,.45),rgba(220,38,38,.45));box-shadow:inset 0 2px 1px rgba(255,255,255,.4),0 3px 0 #7f1d1d}
.ykh-btn.round{width:44px;padding:0;justify-content:center;border-radius:50%;font-size:16px}
.ykh-empty{margin:24px auto;max-width:320px;text-align:center;color:#b9b2ea;font-weight:700;font-size:14px;line-height:2}
.ykh-empty .ic{width:92px;height:92px;margin:0 auto 12px;border-radius:30px;display:flex;align-items:center;justify-content:center;font-size:40px;color:#ffd000;background:linear-gradient(150deg,rgba(255,255,255,.16),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.2);box-shadow:inset 0 2px 1px rgba(255,255,255,.3),0 18px 40px rgba(0,0,0,.4);transform:rotate(-6deg)}
.ykh-search{display:flex;align-items:center;gap:10px;height:54px;padding:0 16px;border-radius:20px;background:rgba(255,255,255,.09);border:1.5px solid rgba(255,255,255,.2);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.12)}
.ykh-search:focus-within{border-color:rgba(255,208,0,.7);box-shadow:0 0 0 4px rgba(255,208,0,.12)}
.ykh-search i{color:#ffd000;font-size:17px}
.ykh-search input{flex:1;min-width:0;border:0;outline:none;background:none;color:#fff;font:700 15px Vazirmatn,sans-serif}
.ykh-search input::placeholder{color:#9c95c9}
.ykh-tip{font-size:12px;font-weight:700;color:#8f88c0;padding:0 6px;line-height:1.8}
.ykh-nt{display:flex;gap:12px;align-items:flex-start;padding:12px;border-radius:20px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}
.ykh-nt img{width:46px;height:46px;border-radius:50%;object-fit:cover;flex-shrink:0;border:2px solid rgba(255,208,0,.6)}
.ykh-nt b{display:block;color:#ffd000;font-size:14px;font-weight:900}
.ykh-nt p{margin:2px 0 0;color:#e2dcff;font-size:13px;font-weight:600;line-height:1.7}
.ykh-nt small{color:#8f88c0;font-size:11px;font-weight:700}
.ykh-nt.new{border-color:rgba(255,208,0,.45);background:rgba(255,208,0,.08)}
.ykh-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 4px;scrollbar-width:none}
.ykh-chips::-webkit-scrollbar{display:none}
.ykh-chip{display:flex;flex-direction:column;align-items:center;gap:6px;width:72px;flex-shrink:0;cursor:pointer}
.ykh-chip .yk-ring{--sz:62px}
.ykh-chip b{font-size:11.5px;font-weight:800;color:#e9e4ff;max-width:72px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
`;
        document.head.appendChild(s);
    }

    const isOpen = () => { const o = document.getElementById('ykFriendsOverlay'); return !!(o && o.classList.contains('open')); };
    const pinfo = (uid, fallback) => { const p = S() && S().peekSync(uid); return { name: (p && p.name) || (fallback && fallback.name) || 'یاریزان', avatar: (p && p.avatar) || S().safeImg(fallback && fallback.avatar) || DEF_AV, username: p && p.username, level: (p && p.level) || (fallback && fallback.level) || 1, story: p && window.YariStory ? (YariStory.storyUnseen(p) ? 'live' : YariStory.hasStory(p) ? 'seen' : '') : '', lastSeen: p && p.lastSeen }; };
    // وەرگرتنی زانیاریی نوێی یاریزانان و دووبارە کێشانەوە
    let warmT = 0;
    function warm(uids) {
        if (!S()) return; const need = uids.filter(u => u && !S().peekSync(u)).slice(0, 40); if (!need.length) return;
        Promise.all(need.map(u => S().peek(u))).then(() => { clearTimeout(warmT); warmT = setTimeout(() => { if (isOpen()) render(); }, 60); });
    }
    const avatarHtml = (uid, info, online, clickStory) => `<div class="ykh-av" ${clickStory && info.story ? `data-story="${esc(uid)}"` : ''}><div class="yk-ring ${info.story || ''}"><img src="${esc(info.avatar)}" onerror="this.src='${DEF_AV}'" loading="lazy"></div>${online ? '<span class="on"></span>' : ''}</div>`;

    function render() {
        const o = document.getElementById('ykFriendsOverlay'); if (!o || !S()) return;
        const prevScroll = o.querySelector('.ykh-body') ? o.querySelector('.ykh-body').scrollTop : 0;
        let tab = state.activeTab; const me = state.myUid;
        if (['messages', 'friends', 'add', 'notifications'].indexOf(tab) < 0) tab = state.activeTab = 'messages';
        const friends = Object.keys(state.friendsMap).map(u => Object.assign({ uid: u }, state.friendsMap[u])).sort((a, b) => (!!state.online[b.uid] - !!state.online[a.uid]) || String(a.name || '').localeCompare(String(b.name || '')));
        const reqs = Object.values(state.incoming).sort((a, b) => (b.ts || 0) - (a.ts || 0));
        const notifs = Object.keys(state.notifs).map(id => Object.assign({ id }, state.notifs[id])).filter(n => n && n.type !== 'friend_request').sort((a, b) => (b.ts || 0) - (a.ts || 0));
        const um = unreadMsgs(), alerts = reqs.length + notifs.filter(n => !n.read).length;
        warm(friends.map(f => f.uid).concat(state.inboxList.map(c => c.partnerUid)).concat(reqs.map(r => r.fromUid)));
        let body = '';
        if (tab === 'messages') {
            const onlineF = friends.filter(f => state.online[f.uid]);
            if (onlineF.length) body += `<div class="ykh-sec"><span class="dt"></span> هاوڕێیانی ئۆنلاین</div><div class="ykh-chips">${onlineF.map(f => { const i = pinfo(f.uid, f); return `<div class="ykh-chip" data-chat="${esc(f.uid)}"><div class="ykh-av"><div class="yk-ring ${i.story || ''}"><img src="${esc(i.avatar)}" onerror="this.src='${DEF_AV}'"></div><span class="on"></span></div><b>${esc(i.name)}</b></div>`; }).join('')}</div>`;
            if (!state.inboxList.length) body += `<div class="ykh-empty"><div class="ic"><i class="fa-solid fa-comments"></i></div>هێشتا هیچ چاتێکت نییە<br><span style="font-size:12.5px;color:#8f88c0">کلیک لە هاوڕێیەک بکە و یەکەم نامە بنێرە 💬</span></div>`;
            else body += state.inboxList.map(c => {
                const i = pinfo(c.partnerUid, { name: c.partnerName, avatar: c.partnerAvatar }), un = c.senderUid !== me && c.unread > 0, on = !!state.online[c.partnerUid];
                return `<div class="ykh-card ${un ? 'unread' : ''}" data-chat="${esc(c.partnerUid)}">${avatarHtml(c.partnerUid, i, on, true)}
                    <div class="ykh-mid"><div class="ykh-nm"><span>${esc(i.name)}</span></div><div class="ykh-mt ${un ? 'u' : ''}">${c.senderUid === me ? '<i class="fa-solid fa-reply" style="font-size:10px"></i> تۆ: ' : ''}${esc(c.lastMessage || '')}</div></div>
                    <span class="ykh-tm">${S().timeAgo(c.lastMessageTs)}</span>${un ? `<span class="ykh-un">${S().kd(c.unread > 99 ? '99+' : c.unread)}</span>` : ''}</div>`;
            }).join('');
            if (state.inboxList.length) body += `<div class="ykh-hint"><i class="fa-regular fa-hand-pointer"></i> بۆ سڕینەوەی چاتێک، پەنجەت لەسەری ڕابگرە</div>`;
        } else if (tab === 'friends') {
            if (!friends.length) body = `<div class="ykh-empty"><div class="ic"><i class="fa-solid fa-user-group"></i></div>هێشتا هیچ هاوڕێیەکت نییە<br><button class="ykh-btn gold" style="margin:12px auto 0" data-tab="add"><i class="fa-solid fa-user-plus"></i> هاوڕێ بدۆزەوە</button></div>`;
            else body = `<div class="ykh-sec"><i class="fa-solid fa-users"></i> ${S().kd(friends.length)} هاوڕێ • <span style="color:#4ade80">${S().kd(friends.filter(f => state.online[f.uid]).length)} ئۆنلاین</span></div>` + friends.map(f => {
                const i = pinfo(f.uid, f), on = !!state.online[f.uid];
                return `<div class="ykh-card" data-prof="${esc(f.uid)}">${avatarHtml(f.uid, i, on, true)}
                    <div class="ykh-mid"><div class="ykh-nm"><span>${esc(i.name)}</span><span class="ykh-lv">Lv.${i.level}</span></div><div class="ykh-mt ${on ? 'g' : ''}">${on ? '● ئێستا ئۆنلاینە' : i.username ? '<bdi dir="ltr">@' + esc(i.username) + '</bdi>' : (i.lastSeen ? 'دوایین جار ' + S().timeAgo(i.lastSeen) : 'ئۆفلاین')}</div></div>
                    <button class="ykh-btn gold round" data-chat="${esc(f.uid)}" title="نامە"><i class="fa-solid fa-paper-plane"></i></button>
                    <button class="ykh-btn red round" data-rm="${esc(f.uid)}" title="سڕینەوە"><i class="fa-solid fa-user-minus"></i></button></div>`;
            }).join('');
        } else if (tab === 'add') {
            body = `<div class="ykh-search"><i class="fa-solid fa-magnifying-glass"></i><input id="ykFriendSearchInput" value="${esc(state.q)}" placeholder="@یوزەرنەیم ، ناو یان ID بنووسە..." autocomplete="off"></div>
                <div class="ykh-tip">💡 بۆ دۆزینەوەی خێرا، یوزەرنەیمی هاوڕێکەت بنووسە، بۆ نموونە <b style="color:#ffd000" dir="ltr">@ahmad</b></div>
                <div id="ykFriendSearchResultsBox" style="display:flex;flex-direction:column;gap:10px"></div>`;
        } else {
            if (reqs.length) body += `<div class="ykh-sec"><i class="fa-solid fa-user-plus"></i> داواکاریی هاوڕێیەتی (${S().kd(reqs.length)})</div>` + reqs.map(r => {
                const i = pinfo(r.fromUid, { name: r.fromName, avatar: r.fromAvatar, level: r.fromLevel });
                return `<div class="ykh-card" data-prof="${esc(r.fromUid)}" style="border-color:rgba(255,208,0,.45)">${avatarHtml(r.fromUid, i, !!state.online[r.fromUid])}
                    <div class="ykh-mid"><div class="ykh-nm"><span>${esc(i.name)}</span><span class="ykh-lv">Lv.${i.level}</span></div><div class="ykh-mt">${S().timeAgo(r.ts)}</div></div>
                    <button class="ykh-btn green" data-acc="${esc(r.fromUid)}"><i class="fa-solid fa-check"></i> پەسەند</button><button class="ykh-btn red round" data-dec="${esc(r.fromUid)}"><i class="fa-solid fa-xmark"></i></button></div>`;
            }).join('');
            if (notifs.length) body += `<div class="ykh-sec"><i class="fa-solid fa-bell"></i> ئاگادارکردنەوەکان</div>` + notifs.map(n => `<div class="ykh-nt ${n.read ? '' : 'new'}" ${n.fromUid ? `data-prof="${esc(n.fromUid)}"` : ''}><img src="${esc(pinfo(n.fromUid, { avatar: n.fromAvatar }).avatar)}" onerror="this.src='${DEF_AV}'"><div><b>${esc(n.title || 'ئاگادارکردنەوە')}</b><p>${esc(n.text || '')}</p><small>${S().timeAgo(n.ts)}</small></div></div>`).join('');
            if (!body) body = `<div class="ykh-empty"><div class="ic"><i class="fa-solid fa-bell-slash"></i></div>هیچ ئاگادارکردنەوەیەکی نوێ نییە</div>`;
        }
        const tabs = [['messages', 'fa-comment-dots', 'چات', um], ['friends', 'fa-user-group', 'هاوڕێکان', 0], ['add', 'fa-user-plus', 'زیادکردن', 0], ['notifications', 'fa-bell', 'ئاگاداری', alerts]];
        const ti = Math.max(0, tabs.findIndex(t => t[0] === tab));
        const meInfo = pinfo(me, { name: S().myName(), avatar: S().myAvatar() });
        const shell = !o.querySelector('.ykh');
        if (shell) {
            o.innerHTML = `<div class="ykh" onclick="event.stopPropagation()"><div class="ykh-glow"></div>
                <div class="ykh-top"><button class="ykh-ib" data-close><i class="fa-solid fa-xmark"></i></button><div style="flex:1;min-width:0"><div class="ykh-title">کۆمەڵگا</div><div class="ykh-sub">هاوڕێ، چات و ستۆری</div></div><div class="ykh-me" data-prof="${esc(me)}"><img id="ykhMe" src="${esc(meInfo.avatar)}" onerror="this.src='${DEF_AV}'"></div></div>
                <div class="ykh-rail" id="ykhRail"></div>
                <div class="ykh-tabs"><div class="ykh-pill" id="ykhPill"></div>${tabs.map(t => `<button class="ykh-tab" data-tab="${t[0]}"><i class="fa-solid ${t[1]}"></i>${t[2]}<span class="ykh-bdg" style="display:none"></span></button>`).join('')}</div>
                <div class="ykh-body"></div></div>`;
            if (window.YariStory) YariStory.renderRail(o.querySelector('#ykhRail'));
            o.querySelector('[data-close]').onclick = close;
        }
        o.querySelectorAll('.ykh-tab').forEach((b, i) => { b.classList.toggle('on', i === ti); const bd = b.querySelector('.ykh-bdg'); const n = tabs[i][3]; bd.style.display = n > 0 ? 'flex' : 'none'; bd.textContent = n > 99 ? '99+' : S().kd(n); });
        o.querySelector('#ykhPill').style.right = `calc(5px + ${ti} * ((100% - 10px - 12px) / 4 + 4px))`;
        const me2 = o.querySelector('#ykhMe'); if (me2 && me2.getAttribute('src') !== meInfo.avatar) me2.src = meInfo.avatar;
        const bodyEl = o.querySelector('.ykh-body');
        const keepSearch = tab === 'add' && bodyEl.querySelector('#ykFriendSearchInput');
        if (!keepSearch) { bodyEl.innerHTML = body; bodyEl.scrollTop = state.lastTab === tab ? prevScroll : 0; }
        state.lastTab = tab;
        wire(o);
        if (tab === 'add') { const inp = o.querySelector('#ykFriendSearchInput'); if (!inp._w) { inp._w = 1; let t = 0; inp.oninput = () => { clearTimeout(t); t = setTimeout(() => search(inp.value), 280); }; } renderResults(); }
    }
    function wire(root) {
        root.querySelectorAll('[data-tab]').forEach(b => b.onclick = e => { e.stopPropagation(); setTab(b.dataset.tab); });
        root.querySelectorAll('[data-chat]').forEach(b => b.onclick = e => { e.stopPropagation(); if (b._lp && Date.now() - b._lp < 900) return; openChat(b.dataset.chat); });
        // پەنجە ڕاگرتن لەسەر چاتێک ← سڕینەوە
        root.querySelectorAll('.ykh-card[data-chat]').forEach(card => {
            let t = 0, sx = 0, sy = 0;
            const cancel = () => { if (t) { clearTimeout(t); t = 0; } card.classList.remove('lp'); };
            const ask = () => {
                const u = card.dataset.chat, c = state.inboxList.find(x => x.partnerUid === u) || {}, i = pinfo(u, { name: c.partnerName, avatar: c.partnerAvatar });
                card._lp = Date.now(); card.classList.remove('lp');
                try { navigator.vibrate && navigator.vibrate(15); } catch (er) { }
                if (window.YariChat && YariChat.askDelete) YariChat.askDelete(u, i.name, i.avatar);
            };
            card.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; cancel(); card.classList.add('lp'); t = setTimeout(() => { t = 0; ask(); }, 520); });
            card.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel(); });
            ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => card.addEventListener(ev, cancel));
            card.addEventListener('contextmenu', e => { e.preventDefault(); cancel(); ask(); });
        });
        root.querySelectorAll('[data-prof]').forEach(b => b.onclick = e => { if (e.target.closest('[data-chat],[data-rm],[data-acc],[data-dec],[data-add],[data-cancel],[data-story]')) return; location.href = 'profile.html' + (b.dataset.prof && b.dataset.prof !== state.myUid ? '?uid=' + encodeURIComponent(b.dataset.prof) : ''); });
        root.querySelectorAll('[data-story]').forEach(b => b.onclick = e => { e.stopPropagation(); if (window.YariStory) YariStory.openViewer([b.dataset.story], 0); });
        root.querySelectorAll('[data-rm]').forEach(b => b.onclick = async e => { e.stopPropagation(); const u = b.dataset.rm; await S().removeFriend(u, pinfo(u, state.friendsMap[u]).name); });
        root.querySelectorAll('[data-acc]').forEach(b => b.onclick = e => { e.stopPropagation(); b.disabled = true; S().acceptFriendRequest(b.dataset.acc); });
        root.querySelectorAll('[data-dec]').forEach(b => b.onclick = e => { e.stopPropagation(); S().declineFriendRequest(b.dataset.dec); });
        root.querySelectorAll('[data-add]').forEach(b => b.onclick = e => { e.stopPropagation(); b.disabled = true; S().sendFriendRequest(b.dataset.add); });
        root.querySelectorAll('[data-cancel]').forEach(b => b.onclick = e => { e.stopPropagation(); S().cancelFriendRequest(b.dataset.cancel); });
    }

    /* ---------- گەڕان ---------- */
    async function search(val) {
        state.q = String(val || '').trim(); state.results = [];
        if (!state.q) { renderResults(); return; }
        state.searching = true; renderResults();
        const q = state.q.replace(/^@/, '').toLowerCase(), found = new Map();
        try {
            // ١. یوزەرنەیمی تەواو (خێرا)
            if (/^[a-z][a-z0-9._]{2,19}$/.test(q)) { const u = await S().usernameOwner(q); if (u && u !== state.myUid) found.set(u, 1); }
            // ٢. ناو یان ID
            if (!state.allPlayers && q.length >= 2) { const s = await db().ref('players').limitToLast(250).once('value'); const v = s.val() || {}; state.allPlayers = {}; Object.keys(v).forEach(k => { const p = v[k] || {}; state.allPlayers[k] = { name: p.name, username: p.username, shortId: p.shortId }; }); }
            Object.keys(state.allPlayers || {}).forEach(uid => {
                if (uid === state.myUid || found.size >= 25) return; const p = state.allPlayers[uid];
                if (String(p.name || '').toLowerCase().includes(q) || String(p.username || '').startsWith(q) || String(p.shortId || S().shortId(uid)).includes(q) || uid.toLowerCase() === q) found.set(uid, 1);
            });
        } catch (e) { }
        if (state.q.replace(/^@/, '').toLowerCase() !== q) return;
        state.results = [...found.keys()];
        await Promise.all(state.results.map(u => S().peek(u)));
        state.searching = false; renderResults();
    }
    function actionBtn(uid) {
        if (state.friendsMap[uid]) return `<button class="ykh-btn gold" data-chat="${esc(uid)}"><i class="fa-solid fa-paper-plane"></i> نامە</button>`;
        if (state.incoming[uid]) return `<button class="ykh-btn green" data-acc="${esc(uid)}"><i class="fa-solid fa-check"></i> پەسەند</button>`;
        if (state.outgoing[uid]) return `<button class="ykh-btn" data-cancel="${esc(uid)}"><i class="fa-solid fa-clock"></i> نێردرا</button>`;
        return `<button class="ykh-btn gold" data-add="${esc(uid)}"><i class="fa-solid fa-user-plus"></i> زیادکردن</button>`;
    }
    function personCard(uid) { const i = pinfo(uid), on = !!state.online[uid]; return `<div class="ykh-card" data-prof="${esc(uid)}">${avatarHtml(uid, i, on, true)}<div class="ykh-mid"><div class="ykh-nm"><span>${esc(i.name)}</span><span class="ykh-lv">Lv.${i.level}</span></div><div class="ykh-mt ${on ? 'g' : ''}">${i.username ? '<bdi dir="ltr">@' + esc(i.username) + '</bdi>' : 'ID: ' + esc(S().shortId(uid))}${on ? ' • ئۆنلاین' : ''}</div></div>${actionBtn(uid)}</div>`; }
    function renderResults() {
        const box = document.getElementById('ykFriendSearchResultsBox'); if (!box) return;
        if (!state.q) {
            const ids = Object.keys(state.online).filter(u => u !== state.myUid).slice(0, 30);
            warm(ids);
            box.innerHTML = ids.length ? `<div class="ykh-sec"><span class="dt"></span> ئێستا ئۆنلاین (${S().kd(ids.length)})</div>` + ids.map(personCard).join('') : `<div class="ykh-empty"><div class="ic"><i class="fa-solid fa-magnifying-glass"></i></div>یوزەرنەیم، ناو یان ID ـی هاوڕێکەت بنووسە</div>`;
        } else if (state.searching) box.innerHTML = `<div class="ykh-empty"><i class="fa-solid fa-spinner fa-spin" style="font-size:28px;color:#ffd000"></i><br>گەڕان...</div>`;
        else if (!state.results.length) box.innerHTML = `<div class="ykh-empty"><div class="ic"><i class="fa-solid fa-user-xmark"></i></div>کەسێک بەم ناوە نەدۆزرایەوە</div>`;
        else box.innerHTML = state.results.map(personCard).join('');
        wire(box);
    }

    /* ---------- کردنەوە و داخستن ---------- */
    function open(tab) {
        css(); if (window.YariStory) YariStory.css();
        state.activeTab = tab === 'friends' || tab === 'add' || tab === 'notifications' || tab === 'messages' ? tab : 'messages';
        let o = document.getElementById('ykFriendsOverlay');
        if (!o) { o = document.createElement('div'); o.id = 'ykFriendsOverlay'; o.onclick = close; document.body.appendChild(o); }
        if (!state._bound) { const u = S() && S().myUid(); if (u) bind(u); }
        o.classList.add('open'); render();
        if (state.activeTab === 'notifications') markRead();
        try { if (!history.state || !history.state.ykHub) history.pushState({ ykHub: 1 }, ''); } catch (e) { }
    }
    function close() { const o = document.getElementById('ykFriendsOverlay'); if (o) o.classList.remove('open'); }
    window.addEventListener('popstate', () => { const c = document.getElementById('ykChatOverlay'); if (c && c.classList.contains('open')) return; if (isOpen()) close(); });
    function setTab(t) { t = ({ notifs: 'notifications', notif: 'notifications', chat: 'messages', chats: 'messages' })[t] || t; state.activeTab = t; render(); if (t === 'notifications') markRead(); }
    async function markRead() {
        if (!state.myUid) return; const up = {};
        Object.keys(state.notifs).forEach(k => { if (state.notifs[k] && !state.notifs[k].read) up['notifications/' + state.myUid + '/' + k + '/read'] = true; });
        if (Object.keys(up).length) await db().ref().update(up).catch(() => { });
    }
    function openChat(uid) {
        if (!uid) return; const f = state.friendsMap[uid] || {}, c = state.inboxList.find(x => x.partnerUid === uid) || {}, i = pinfo(uid, { name: c.partnerName || f.name, avatar: c.partnerAvatar || f.avatar });
        if (window.YariChat && YariChat.openWith) { close(); YariChat.openWith(uid, i.name, i.avatar); }
        else S().toast('بەشی نامەکان ئامادە دەکرێت...');
    }
    function autoBind() {
        document.querySelectorAll('button, a, div').forEach(el => {
            const txt = (el.textContent || '').trim();
            if ((txt === 'هاوڕێکان' || txt === 'هەڤاڵ' || txt === 'Friends') && el.offsetHeight > 0 && el.offsetHeight < 95 && el.offsetWidth < 130) {
                const t = el.closest('button, a, .nav-item') || el; if (t.dataset.ykFriendsBound) return;
                t.dataset.ykFriendsBound = '1'; t.id = 'ykNavFriendsTrigger'; t.style.cursor = 'pointer';
                t.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); open('messages'); }, true);
            }
        });
        document.querySelectorAll('.fa-bell').forEach(bell => {
            const btn = bell.closest('button, a, div') || bell.parentElement;
            if (btn && !btn.dataset.ykBellBound && btn.offsetHeight > 0 && btn.offsetHeight < 80) {
                btn.dataset.ykBellBound = '1'; btn.style.cursor = 'pointer';
                btn.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); open('notifications'); }, true);
            }
        });
        updateAllBadges();
    }
    window.YariFriends = {
        open, close, setTab, openChat, search,
        sendRequest: u => S().sendFriendRequest(u), cancel: u => S().cancelFriendRequest(u), accept: u => S().acceptFriendRequest(u), decline: u => S().declineFriendRequest(u),
        remove: u => S().removeFriend(u, pinfo(u, state.friendsMap[u]).name)
    };
    window.addEventListener('DOMContentLoaded', () => {
        autoBind();
        const u = localStorage.getItem('yk_player_uid'); if (u) bind(u);
        if (window.firebase && firebase.auth) firebase.auth().onAuthStateChanged(user => { if (user && user.uid) { localStorage.setItem('yk_player_uid', user.uid); bind(user.uid); } });
        // ئەگەر لە پەڕەیەکی ترەوە بە ?chat=uid هاتبێت
        const q = new URLSearchParams(location.search); if (q.get('chat')) setTimeout(() => openChat(q.get('chat')), 700); else if (q.get('social')) setTimeout(() => open(q.get('social')), 500);
    });
})();