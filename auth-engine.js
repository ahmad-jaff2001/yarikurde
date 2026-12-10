// auth-engine.js - سیستەمی چوونەژوورەوە بە Google و ئیمەیڵ و پاسۆرد
(function () {
    if (!window.firebase || !firebase.auth) return;
    const auth = firebase.auth();
    const db = firebase.database();

    // پاراستنی داتای یاریزان لە Firebase و مۆبایل
    async function syncUserAccount(user, customName = null) {
        if (!user) return;
        const uid = user.uid;
        const playerRef = db.ref(`players/${uid}`);
        // تەنها ئەو بەشانەی پێویستن دەخوێنرێنەوە، نەک هەموو هەژمارەکە (کە دەکرێت چەند MB بێت)
        const [nameS, avatarS, walletS] = await Promise.all(['name', 'avatar', 'wallet'].map((k) => playerRef.child(k).once('value')));
        const oldData = { name: nameS.val(), avatar: avatarS.val(), wallet: walletS.val() };
        setTimeout(() => slimReceivedGifts(playerRef, uid), 15000);

        // ناو و وێنەی هەڵگیراو لە داتابەیس لە پێشترن (تا گۆڕینی نیکنەیم و وێنە بە هەر چوونەژوورەوەیەک نەگەڕێتەوە بۆ هی Google)
        const finalName = customName || oldData.name || user.displayName || localStorage.getItem('yk_player_name') || 'یاریزان';
        const finalAvatar = oldData.avatar || user.photoURL || localStorage.getItem('yk_player_avatar') || 'images.png/controller.png';

        localStorage.setItem('yk_player_uid', uid);
        localStorage.setItem('yk_player_name', finalName);
        localStorage.setItem('yk_player_avatar', finalAvatar);
        localStorage.setItem('yk_user_email', user.email || '');

        await playerRef.update({
            uid: uid,
            name: finalName,
            email: user.email || '',
            avatar: finalAvatar,
            lastLogin: Date.now()
        });

        // هێنانەوەی باڵانسی گۆڵد و ئەڵماس ئەگەر پێشتر هەیبووبێت
        if (oldData.wallet) {
            localStorage.setItem('yk_wallet_gold', oldData.wallet.gold ?? 7000);
            localStorage.setItem('yk_wallet_diamonds', oldData.wallet.diamonds ?? 40);
            if (window.YariWallet) YariWallet.updateWalletUI();
        }
    }

    // جارێک بۆ هەمیشە: ئەو دیارییانەی خودی ڤیدیۆ یان وێنەکەیان (base64) تێدا هەڵگیرابوو سووک دەکرێنەوە.
    // ئەمانە هەژمارەکەیان کردبووە چەند MB و هەموو پەڕەکانی خاو دەکرد.
    async function slimReceivedGifts(playerRef, uid) {
        const flag = 'yk_rg_slim_v1_' + uid;
        try { if (localStorage.getItem(flag)) return; } catch (e) {}
        try {
            const snap = await playerRef.child('receivedGifts').once('value');
            const all = snap.val() || {};
            const upd = {};
            Object.keys(all).forEach((id) => {
                const g = all[id] || {};
                // ڤیدیۆ هەرگیز لێرە هەڵناگیرێت؛ وێنەی بچووک دەمێنێتەوە بۆ پیشاندان لە پرۆفایل
                const v = g.video;
                if (typeof v === 'string' && (v.indexOf('data:') === 0 || v.indexOf('blob:') === 0 || v.length > 600)) upd[`${id}/video`] = '';
                const im = g.img;
                if (typeof im === 'string' && (im.indexOf('blob:') === 0 || im.length > 150000)) upd[`${id}/img`] = 'images.png/controller.png';
            });
            if (Object.keys(upd).length) await playerRef.child('receivedGifts').update(upd);
            localStorage.setItem(flag, '1');
        } catch (e) {}
    }

    // چوونەژوورەوە بە Google
    // پەیامی هەڵەی ڕوون بە پێی جۆری هەڵەکە
    function errText(err) {
        const c = (err && err.code) || '';
        if (/user-not-found|wrong-password|invalid-credential|invalid-login/.test(c)) return 'ئیمەیڵ یان پاسۆرد هەڵەیە.';
        if (/invalid-email/.test(c)) return 'ئیمەیڵەکە دروست نییە.';
        if (/email-already-in-use/.test(c)) return 'ئەم ئیمەیڵە پێشتر تۆمار کراوە. «چوونەژوورەوە» هەڵبژێرە.';
        if (/weak-password/.test(c)) return 'پاسۆردەکە لاوازە، لانیکەم ٦ پیت بنووسە.';
        if (/network-request-failed/.test(c)) return 'پەیوەندیی ئینتەرنێت نییە، دووبارە هەوڵ بدەرەوە.';
        if (/too-many-requests/.test(c)) return 'هەوڵی زۆرت دا، کەمێک چاوەڕێ بکە.';
        if (/popup-blocked|operation-not-supported|web-storage|disallowed/.test(c)) return 'Google لێرە کار ناکات. ئەپەکە لە Safari یان Chrome بکەرەوە.';
        return 'هەڵەیەک ڕوویدا، دووبارە هەوڵ بدەرەوە.';
    }

    function busy(on) {
        const m = document.getElementById('ykAuthModal');
        if (m) m.classList.toggle('busy', !!on);
    }

    // چوونەژوورەوە بە Google
    async function loginWithGoogle() {
        showAuthErr('');
        try {
            busy(true);
            const provider = new firebase.auth.GoogleAuthProvider();
            const res = await auth.signInWithPopup(provider);
            await syncUserAccount(res.user);
            closeAuthModal();
            location.reload();
        } catch (err) {
            busy(false);
            if (err && /popup-closed|cancelled-popup/.test(err.code || '')) return;
            showAuthErr(errText(err));
        }
    }

    // دروستکردنی هەژمار یان چوونەژوورەوە بە ئیمەیڵ و پاسۆرد
    async function loginOrRegisterEmail(isRegister) {
        const email = (document.getElementById('ykAuthEmail').value || '').trim();
        const pass = (document.getElementById('ykAuthPass').value || '').trim();
        const name = (document.getElementById('ykAuthName')?.value || '').trim();

        if (!email || pass.length < 6) {
            showAuthErr('تکایە ئیمەیڵێکی دروست و پاسۆردێکی لانیکەم ٦ پیتی بنووسە!');
            return;
        }

        try {
            busy(true);
            if (isRegister) {
                const res = await auth.createUserWithEmailAndPassword(email, pass);
                if (name) await res.user.updateProfile({ displayName: name });
                await syncUserAccount(res.user, name || email.split('@')[0]);
            } else {
                const res = await auth.signInWithEmailAndPassword(email, pass);
                await syncUserAccount(res.user);
            }
            closeAuthModal();
            location.reload();
        } catch (err) {
            busy(false);
            showAuthErr(errText(err));
        }
    }

    async function logoutAccount() {
        await auth.signOut();
        localStorage.removeItem('yk_player_uid');
        localStorage.removeItem('yk_user_email');
        alert('لە هەژمارەکەت چوویتە دەرەوە.');
        location.reload();
    }

    function showAuthErr(msg) {
        const el = document.getElementById('ykAuthError');
        if (!el) return;
        el.innerText = msg || '';
        el.classList.toggle('on', !!msg);
    }

    let authMode = 'login';
    function setAuthMode(mode) {
        authMode = mode === 'register' ? 'register' : 'login';
        const m = document.getElementById('ykAuthModal');
        if (!m) return;
        const reg = authMode === 'register';
        m.classList.toggle('reg', reg);
        m.querySelectorAll('.yka-tab').forEach((t) => t.classList.toggle('on', t.dataset.mode === authMode));
        m.querySelector('.yka-h').innerText = reg ? 'هەژمارێکی نوێ دروست بکە' : 'بەخێربێیتەوە!';
        m.querySelector('.yka-sub').innerText = reg ? 'لە چەند چرکەیەکدا ئامادە دەبیت و یاری دەست پێ دەکەیت' : 'بچۆ ژوورەوە تا گۆڵد و ئەڵماس و ئاستەکەت پارێزراو بن';
        m.querySelector('.yka-go span').innerText = reg ? 'دروستکردنی هەژمار' : 'چوونەژوورەوە';
        document.getElementById('ykAuthPass').setAttribute('autocomplete', reg ? 'new-password' : 'current-password');
        showAuthErr('');
    }

    function submitAuth() {
        loginOrRegisterEmail(authMode === 'register');
    }

    function togglePass() {
        const p = document.getElementById('ykAuthPass');
        const b = document.querySelector('#ykAuthModal .yka-eye');
        const show = p.type === 'password';
        p.type = show ? 'text' : 'password';
        if (b) b.classList.toggle('on', show);
    }

    function openAuthModal() {
        ensureAuthModal();
        document.getElementById('ykAuthModal').classList.add('open');
    }

    function closeAuthModal() {
        const m = document.getElementById('ykAuthModal');
        if (m) m.classList.remove('open', 'busy');
    }

    function ensureAuthModal() {
        if (document.getElementById('ykAuthModal')) return;
        const style = document.createElement('style');
        style.innerHTML = `
            #ykAuthModal {
                --s: #1FA2EB; --s2: #1288D4; --ink: #08243D; --mute: #6B7C90; --field: #EEF7FD; --coin: #FFC83D;
                position: fixed; inset: 0; z-index: 99999; display: none; direction: rtl;
                font-family: 'Vazirmatn', 'Segoe UI', sans-serif; color: var(--ink);
                background: radial-gradient(120% 70% at 50% 0%, #4FC0F7 0%, var(--s) 45%, var(--s2) 100%);
                overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
            }
            #ykAuthModal.open { display: block; animation: ykaFade .25s ease; }
            #ykAuthModal * { box-sizing: border-box; font-family: inherit; -webkit-tap-highlight-color: transparent; }
            @keyframes ykaFade { from { opacity: 0; } to { opacity: 1; } }
            @keyframes ykaUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
            @keyframes ykaSpin { to { transform: rotate(360deg); } }
            .yka-cloud { position: fixed; border-radius: 999px; background: #fff; opacity: .9; pointer-events: none; }
            .yka-cloud::before, .yka-cloud::after { content: ''; position: absolute; border-radius: 50%; background: inherit; }
            .yka-c1 { width: 170px; height: 46px; bottom: 7%; left: -40px; }
            .yka-c1::before { width: 70px; height: 70px; top: -36px; left: 34px; }
            .yka-c1::after { width: 52px; height: 52px; top: -24px; left: 92px; }
            .yka-c2 { width: 140px; height: 40px; bottom: 2%; right: -30px; opacity: .75; }
            .yka-c2::before { width: 60px; height: 60px; top: -30px; right: 30px; }
            .yka-c2::after { width: 44px; height: 44px; top: -20px; right: 80px; }
            .yka-c3 { width: 96px; height: 28px; top: 4%; left: 14%; opacity: .45; }
            .yka-c3::before { width: 40px; height: 40px; top: -20px; left: 22px; }
            .yka-wrap { position: relative; min-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: max(28px, env(safe-area-inset-top)) 18px max(28px, env(safe-area-inset-bottom)); }
            .yka-brand { display: flex; align-items: center; gap: 9px; width: 100%; max-width: 400px; padding-right: 8px; margin-bottom: 18px; animation: ykaUp .45s ease both; }
            .yka-logo { width: 44px; height: 44px; border-radius: 14px; background: #fff; display: flex; align-items: center; justify-content: center; rotate: -8deg; box-shadow: 0 4px 0 rgba(8, 36, 61, .2); }
            .yka-logo svg { width: 24px; height: 24px; }
            .yka-name { font-size: 30px; font-weight: 900; color: #fff; letter-spacing: -.3px; text-shadow: 0 3px 0 rgba(8, 36, 61, .22); }
            .yka-name span { color: var(--ink); text-shadow: none; }
            .yka-card { position: relative; width: 100%; max-width: 400px; background: #fff; border-radius: 28px; padding: 26px 20px 20px; box-shadow: 0 8px 0 rgba(8, 36, 61, .16), 0 24px 48px rgba(8, 36, 61, .22); animation: ykaUp .5s .06s ease both; }
            .yka-hero { position: absolute; left: 10px; top: -86px; width: 104px; pointer-events: none; filter: drop-shadow(0 6px 8px rgba(8, 36, 61, .25)); }
            .yka-x { position: absolute; top: 14px; right: 14px; width: 34px; height: 34px; border: 0; border-radius: 50%; background: var(--field); color: var(--mute); display: flex; align-items: center; justify-content: center; cursor: pointer; }
            .yka-x svg { width: 15px; height: 15px; }
            .yka-h { font-size: 22px; font-weight: 900; text-align: center; margin: 4px 0 4px; padding: 0 34px; text-wrap: balance; }
            #ykAuthModal.reg .yka-h { font-size: 20px; }
            .yka-sub { font-size: 12.5px; color: var(--mute); text-align: center; line-height: 1.7; margin: 0 6px 16px; }
            .yka-tabs { position: relative; display: grid; grid-template-columns: 1fr 1fr; background: var(--field); border-radius: 16px; padding: 4px; margin-bottom: 16px; }
            .yka-tabs::before { content: ''; position: absolute; top: 4px; bottom: 4px; right: 4px; width: calc(50% - 4px); border-radius: 12px; background: var(--ink); box-shadow: 0 3px 0 rgba(8, 36, 61, .25); transition: transform .28s cubic-bezier(.3, 1.3, .5, 1); }
            #ykAuthModal.reg .yka-tabs::before { transform: translateX(-100%); }
            .yka-tab { position: relative; z-index: 1; border: 0; background: none; height: 40px; font-size: 14px; font-weight: 900; color: var(--mute); cursor: pointer; transition: color .2s; }
            .yka-tab.on { color: #fff; }
            .yka-google { width: 100%; height: 52px; border: 2px solid #DCEBF5; border-radius: 16px; background: #fff; color: var(--ink); font-size: 15px; font-weight: 900; display: flex; align-items: center; justify-content: center; gap: 10px; cursor: pointer; box-shadow: 0 4px 0 #DCEBF5; transition: translate .1s, box-shadow .1s; }
            .yka-google:active { translate: 0 3px; box-shadow: 0 1px 0 #DCEBF5; }
            .yka-google svg { width: 22px; height: 22px; }
            .yka-or { display: flex; align-items: center; gap: 12px; margin: 16px 0 14px; font-size: 12px; font-weight: 800; color: #9AAAB9; }
            .yka-or::before, .yka-or::after { content: ''; flex: 1; height: 2px; border-radius: 2px; background: var(--field); }
            .yka-f { position: relative; margin-bottom: 10px; }
            .yka-f > svg { position: absolute; right: 15px; top: 50%; translate: 0 -50%; width: 19px; height: 19px; color: #8FB3CC; pointer-events: none; transition: color .2s; }
            .yka-f input { width: 100%; height: 52px; border: 2px solid transparent; border-radius: 16px; background: var(--field); padding: 0 46px 0 14px; font-size: 16px; font-weight: 700; color: var(--ink); outline: none; transition: border-color .2s, background .2s; }
            .yka-f input::placeholder { color: #93A6B8; font-weight: 600; font-size: 14px; }
            .yka-f input:focus { border-color: var(--s); background: #fff; }
            .yka-f:focus-within > svg { color: var(--s); }
            .yka-f input[type="email"], .yka-f input#ykAuthPass { direction: ltr; text-align: right; }
            .yka-f input#ykAuthPass { padding-left: 50px; letter-spacing: .5px; }
            .yka-f input[type="email"]:not(:placeholder-shown), .yka-f input#ykAuthPass:not(:placeholder-shown) { text-align: left; }
            .yka-name-f { display: none; }
            #ykAuthModal.reg .yka-name-f { display: block; animation: ykaUp .3s ease both; }
            .yka-eye { position: absolute; left: 6px; top: 50%; translate: 0 -50%; width: 40px; height: 40px; border: 0; background: none; color: #8FB3CC; display: flex; align-items: center; justify-content: center; cursor: pointer; }
            .yka-eye svg { width: 20px; height: 20px; }
            .yka-eye .c { display: none; }
            .yka-eye.on .c { display: block; } .yka-eye.on .o { display: none; }
            #ykAuthError { display: none; margin: 4px 0 10px; padding: 10px 12px; border-radius: 12px; background: #FFF0F2; color: #E11D48; font-size: 12.5px; font-weight: 800; text-align: center; line-height: 1.6; }
            #ykAuthError.on { display: block; }
            .yka-go { position: relative; width: 100%; height: 54px; margin-top: 6px; border: 0; border-radius: 16px; background: linear-gradient(180deg, #3DB4F2, var(--s)); color: #fff; font-size: 16px; font-weight: 900; cursor: pointer; box-shadow: 0 5px 0 #0B6FAE, 0 10px 18px rgba(18, 136, 212, .35); transition: translate .1s, box-shadow .1s; overflow: hidden; }
            .yka-go::after { content: ''; position: absolute; inset: 0 0 50% 0; background: linear-gradient(180deg, rgba(255,255,255,.28), rgba(255,255,255,0)); border-radius: 16px 16px 0 0; pointer-events: none; }
            .yka-go:active { translate: 0 4px; box-shadow: 0 1px 0 #0B6FAE, 0 4px 8px rgba(18, 136, 212, .3); }
            .yka-spin { display: none; width: 22px; height: 22px; margin: 0 auto; border: 3px solid rgba(255,255,255,.35); border-top-color: #fff; border-radius: 50%; animation: ykaSpin .7s linear infinite; }
            #ykAuthModal.busy .yka-go span { display: none; }
            #ykAuthModal.busy .yka-spin { display: block; }
            #ykAuthModal.busy .yka-card button, #ykAuthModal.busy .yka-card input { pointer-events: none; }
            #ykAuthModal.busy .yka-google { opacity: .6; }
            .yka-note { display: none; margin-top: 10px; padding: 9px 12px; border-radius: 12px; background: #FFF8E1; color: #8A5A00; font-size: 12px; font-weight: 700; text-align: center; line-height: 1.6; }
            #ykAuthModal.inapp .yka-note { display: block; }
            .yka-gift { display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 16px; font-size: 12.5px; font-weight: 800; color: var(--mute); }
            .yka-gift b { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 10px; border-radius: 13px; background: var(--ink); color: #fff; font-size: 12px; }
            .yka-gift b i { width: 13px; height: 13px; border-radius: 50%; background: var(--coin); box-shadow: inset 0 -2px 0 #E0A21B; }
            @media (max-height: 640px) { .yka-hero { display: none; } .yka-brand { margin-bottom: 12px; } .yka-card { padding-top: 20px; } }
            @media (prefers-reduced-motion: reduce) { #ykAuthModal *, #ykAuthModal { animation: none !important; transition: none !important; } }
        `;
        document.head.appendChild(style);

        const ico = {
            crown: '<svg viewBox="0 0 24 24" fill="#FFC83D" stroke="#E0A21B" stroke-width="1.2" stroke-linejoin="round"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
            x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
            user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
            mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>',
            lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>',
            eye: '<svg class="c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c5 0 9 6 9 6a16 16 0 01-3 3.4M6.6 6.6C4.3 8.2 3 12 3 12s4 6 9 6a8.8 8.8 0 004.4-1.2"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/></svg><svg class="o" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="3"/></svg>',
            g: '<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>'
        };

        const div = document.createElement('div');
        div.id = 'ykAuthModal';
        if (/FBAN|FBAV|FB_IAB|Instagram|Snapchat|TikTok|musical_ly|Line\//i.test(navigator.userAgent || '')) div.classList.add('inapp');
        div.innerHTML = `
            <div class="yka-cloud yka-c1"></div><div class="yka-cloud yka-c2"></div><div class="yka-cloud yka-c3"></div>
            <div class="yka-wrap">
                <div class="yka-brand">
                    <div class="yka-logo">${ico.crown}</div>
                    <div class="yka-name">یاری <span>کوردی</span></div>
                </div>
                <div class="yka-card">
                    <img class="yka-hero" src="images.png/gamer-hero.png" alt="" onerror="this.remove()">
                    <button class="yka-x" type="button" aria-label="داخستن" onclick="YariAuth.closeAuthModal()">${ico.x}</button>
                    <div class="yka-h">بەخێربێیتەوە!</div>
                    <div class="yka-sub">بچۆ ژوورەوە تا گۆڵد و ئەڵماس و ئاستەکەت پارێزراو بن</div>

                    <div class="yka-tabs" role="tablist">
                        <button class="yka-tab on" type="button" data-mode="login" onclick="YariAuth.setAuthMode('login')">چوونەژوورەوە</button>
                        <button class="yka-tab" type="button" data-mode="register" onclick="YariAuth.setAuthMode('register')">هەژماری نوێ</button>
                    </div>

                    <button class="yka-google" type="button" onclick="YariAuth.loginWithGoogle()">${ico.g}<span>بەردەوامبوون بە Google</span></button>
                    <div class="yka-note">ئەگەر Google کاری نەکرد، لە ⋯ ـی سەرەوە «Open in browser» هەڵبژێرە.</div>

                    <div class="yka-or">یان بە ئیمەیڵ</div>

                    <form onsubmit="event.preventDefault(); YariAuth.submitAuth();" novalidate>
                        <div class="yka-f yka-name-f">${ico.user}<input type="text" id="ykAuthName" placeholder="ناوی یاریزان" maxlength="24" autocomplete="nickname"></div>
                        <div class="yka-f">${ico.mail}<input type="email" id="ykAuthEmail" placeholder="ئیمەیڵ" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"></div>
                        <div class="yka-f">${ico.lock}<input type="password" id="ykAuthPass" placeholder="پاسۆرد (لانیکەم ٦ پیت)" autocomplete="current-password">
                            <button class="yka-eye" type="button" aria-label="پیشاندانی پاسۆرد" onclick="YariAuth.togglePass()">${ico.eye}</button></div>
                        <div id="ykAuthError" role="alert"></div>
                        <button class="yka-go" type="submit"><span>چوونەژوورەوە</span><i class="yka-spin"></i></button>
                    </form>

                    <div class="yka-gift">هەژماری نوێ دیاری وەردەگرێت <b><i></i>7,000</b></div>
                </div>
            </div>
        `;
        document.body.appendChild(div);
    }

   auth.onAuthStateChanged((user) => {
        if (user) {
            syncUserAccount(user);
            closeAuthModal();
        } else {
            openAuthModal();
        }
    });

    window.YariAuth = {
        openAuthModal,
        closeAuthModal,
        loginWithGoogle,
        loginOrRegisterEmail,
        setAuthMode,
        submitAuth,
        togglePass,
        logoutAccount
    };
})();