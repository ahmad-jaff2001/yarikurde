// =============================================================================
// YARI KURDI - ULTRA-CRISP AAA SETTINGS, SECURITY & MULTI-LANGUAGE ENGINE
// =============================================================================

(function () {
    const TRANSLATIONS = {
        sorani: {
            dir: 'rtl',
            settingsTitle: 'ڕێکخستنەکان',
            settingsSub: 'کۆنترۆڵی هەژمار، زمان و تایبەتمەندییەکان',
            secLang: 'زمان (LANGUAGE)',
            secAccount: 'هەژمار و پاراستن (SECURITY)',
            secAudio: 'دەنگ و جووڵە (AUDIO)',
            secPrivacy: 'تایبەتمەندی (PRIVACY)',
            secSupport: 'پشتگیری و سیستەم',
            sfxLabel: 'دەنگی کاریگەرییەکانی یاری',
            sfxSub: 'دەنگی جووڵەی پارچەکان و بردنەوە',
            bgmLabel: 'میوزیکی باکگراوند',
            bgmSub: 'ئاوازی ناو ژوور و یارییەکان',
            vibrateLabel: 'لەرزینی مۆبایل (Haptics)',
            vibrateSub: 'لەرزین لە کاتی نۆرە و کلیککردن',
            testSoundBtn: 'تاقیکردنەوەی دەنگ و لەرزین',
            accStatusSecure: 'هەژمارەکەت پارێزراوە',
            accStatusGuest: 'هەژماری میوان (پێویستە بیبەستیتەوە)',
            emailLabel: 'ئیمەیڵ',
            idLabel: 'ئایدی (ID)',
            copyDone: 'کۆپی کرا ✅',
            verifiedYes: 'پشتڕاستکراوە',
            verifiedNo: 'پشتڕاستنەکراوە',
            verifyEmailBtn: 'ناردنی لینکی پشتڕاستکردنەوەی ئیمەیڵ',
            changePassBtn: 'گۆڕینی وشەی نهێنی (Password)',
            linkAccBtn: 'بەستنەوەی هەژمار بە Google یان Email',
            logoutBtn: 'دەرچوون لە هەژمار (Log Out)',
            logoutConfirm: 'دڵنیایت دەتەوێت لە هەژمارەکەت دەربچیت؟',
            allowFriendsLabel: 'وەرگرتنی داواکاری هاوڕێیەتی',
            allowFriendsSub: 'ڕێگەدان بە یاریزانان داواکاریت بۆ بنێرن',
            allowInvitesLabel: 'وەرگرتنی بانگهێشتنامە',
            allowInvitesSub: 'بانگهێشتکردن بۆ یاری و ژوورە دەنگییەکان',
            stealthModeLabel: 'دۆخی شاراوە (Stealth)',
            stealthModeSub: 'شاردنەوەی ئۆنڵاینبوونت لە هاوڕێکانت',
            clearCacheBtn: 'خاوێنکردنەوەی کاش و خێراکردن',
            supportPlaceholder: 'کێشە یان پێشنیارەکەت بنووسە بۆ تیمی یاری کوردی...',
            sendSupportBtn: 'ناردن بۆ پشتگیری',
            savedToast: 'گۆڕانکارییەکە پاشەکەوت کرا ✅',
            // وەرگێڕانی ماڵپەڕی سەرەکی
            siteTitle: 'یاری کوردی',
            voiceTitle: 'ژووری گفتوگۆ',
            voiceSub: 'قسە بکە و هاوڕێی نوێ بناسە',
            joinNow: 'ئێستا بەشداربە',
            chessTitle: 'شەترەنج',
            chessSub: 'ستراتیژی و زیرەکی',
            dominoTitle: 'دۆمینە',
            dominoSub: 'یارییە کلاسیکییەکە',
            ludoTitle: 'لۆدۆ',
            ludoSub: 'پێکەوە یاری بکەن',
            okeyTitle: 'ئۆکەی',
            okeySub: 'کۆنکانی تەختە و پوول',
            flappyTitle: 'هەڵۆ',
            flappySub: 'بەرز بفڕە و خاڵ کۆبکەرەوە',
            navHome: 'سەرەکی',
            navGames: 'یارییەکان',
            navRank: 'ڕیزبەندی',
            navFriends: 'هاوڕێکان',
            navSettings: 'ڕێکخستن'
        },
        badini: {
            dir: 'rtl',
            settingsTitle: 'ڕێکخستن',
            settingsSub: 'کۆنترۆڵا هەژماری، زمان و تایبەتمەندیان',
            secLang: 'زمان (LANGUAGE)',
            secAccount: 'هەژمار و پاراستن (SECURITY)',
            secAudio: 'دەنگ و لڤین (AUDIO)',
            secPrivacy: 'تایبەتمەندی (PRIVACY)',
            secSupport: 'پشتەڤانی و سیستەم',
            sfxLabel: 'دەنگێ کارتێکرنێن یاریێ',
            sfxSub: 'دەنگێ لڤینا پارچان و برنێ',
            bgmLabel: 'مۆزیکا پاشبنەمای',
            bgmSub: 'ئاوازێ ناڤ ژوور و یاریان',
            vibrateLabel: 'لەرزینا مۆبایلێ (Haptics)',
            vibrateSub: 'لەرزین د دەمێ نۆرە و کلیککرنێ دا',
            testSoundBtn: 'تاقیکرنا دەنگ و لەرزینێ',
            accStatusSecure: 'هەژمارێ تە پاراستییە',
            accStatusGuest: 'هەژمارێ مێهڤان (پێدڤییە گرێبدەی)',
            emailLabel: 'ئیمەیڵ',
            idLabel: 'ئایدی (ID)',
            copyDone: 'هاتە کۆپیکرن ✅',
            verifiedYes: 'پشتڕاستکرییە',
            verifiedNo: 'نەهاتییە پشتڕاستکرن',
            verifyEmailBtn: 'هنارتنا لینکێ پشتڕاستکرنا ئیمەیڵی',
            changePassBtn: 'گوهۆڕینا پەیڤا نهێنی (Password)',
            linkAccBtn: 'گرێدانا هەژماری ب Google یان Email',
            logoutBtn: 'دەرکەفتن ژ هەژماری (Log Out)',
            logoutConfirm: 'تۆ پشتڕاستی دڤێت ژ هەژمارێ خۆ دەربکەڤی؟',
            allowFriendsLabel: 'وەرگرتنا داخوازێن هەڤالینیێ',
            allowFriendsSub: 'ڕێگەدان ب یاریزانان داخوازیێ بۆ تە بهنێرن',
            allowInvitesLabel: 'وەرگرتنا داخوازنامان',
            allowInvitesSub: 'داخوازکرن بۆ یاری و ژوورێن دەنگی',
            stealthModeLabel: 'ڕەوشا ڤەشارتی (Stealth)',
            stealthModeSub: 'ڤەشارتنا ئۆنڵاینبوونا تە ژ هەڤالێن تە',
            clearCacheBtn: 'پاقژکرنا کاشی و بلەزکرن',
            supportPlaceholder: 'ئاریشە یان پێشنیارا خۆ بنڤیسە بۆ تیمێ یاری کوردی...',
            sendSupportBtn: 'هنارتن بۆ پشتەڤانیێ',
            savedToast: 'گوهۆڕین هاتە پاراستن ✅',
            siteTitle: 'یاری کوردی',
            voiceTitle: 'ژوورێن دەنگی',
            voiceSub: 'بئاخڤە و هەڤالێن نوو بناسە',
            joinNow: 'نها پشکداربە',
            chessTitle: 'شەترەنج',
            chessSub: 'ستراتیژی و زیرەکی',
            dominoTitle: 'دۆمینە',
            dominoSub: 'یارییا کلاسیکی',
            ludoTitle: 'لۆدۆ',
            ludoSub: 'پێکڤە یاری بکەن',
            okeyTitle: 'ئۆکەی',
            okeySub: 'کۆنکانێ تەختە و پوولان',
            flappyTitle: 'هەڵۆ',
            flappySub: 'بلند بفڕە و خالان کۆمبکە',
            navHome: 'سەرەکی',
            navGames: 'یاری',
            navRank: 'ڕێزبەندی',
            navFriends: 'هەڤاڵ',
            navSettings: 'ڕێکخستن'
        },
        english: {
            dir: 'ltr',
            settingsTitle: 'Settings',
            settingsSub: 'Account security, language & preferences',
            secLang: 'LANGUAGE',
            secAccount: 'ACCOUNT & SECURITY',
            secAudio: 'AUDIO & HAPTICS',
            secPrivacy: 'PRIVACY & SAFETY',
            secSupport: 'SUPPORT & SYSTEM',
            sfxLabel: 'Game Sound Effects',
            sfxSub: 'Board moves, dice & victory sounds',
            bgmLabel: 'Background Music',
            bgmSub: 'Ambient music in lobby & rooms',
            vibrateLabel: 'Vibration / Haptics',
            vibrateSub: 'Tactile feedback on turns and taps',
            testSoundBtn: 'Test Audio & Vibration',
            accStatusSecure: 'Protected Official Account',
            accStatusGuest: 'Guest Account (Link to protect data)',
            emailLabel: 'Email',
            idLabel: 'Player ID',
            copyDone: 'Copied ✅',
            verifiedYes: 'Verified',
            verifiedNo: 'Unverified',
            verifyEmailBtn: 'Send Verification Email',
            changePassBtn: 'Reset / Change Password',
            linkAccBtn: 'Link Account (Google / Email)',
            logoutBtn: 'Log Out of Account',
            logoutConfirm: 'Are you sure you want to log out?',
            allowFriendsLabel: 'Friend Requests',
            allowFriendsSub: 'Allow other players to add you',
            allowInvitesLabel: 'Game & Room Invites',
            allowInvitesSub: 'Receive live match & voice invites',
            stealthModeLabel: 'Stealth Mode',
            stealthModeSub: 'Hide your online status from friends',
            clearCacheBtn: 'Clear Cache & Refresh App',
            supportPlaceholder: 'Write your issue or feedback for the Yari Kurdi team...',
            sendSupportBtn: 'Send Message',
            savedToast: 'Settings saved ✅',
            siteTitle: 'Yari Kurdi',
            voiceTitle: 'Voice Rooms',
            voiceSub: 'Talk live & meet new friends',
            joinNow: 'Join Now',
            chessTitle: 'Chess',
            chessSub: 'Strategy & intellect',
            dominoTitle: 'Dominoes',
            dominoSub: 'Classic board game',
            ludoTitle: 'Ludo',
            ludoSub: 'Play together live',
            okeyTitle: 'Okey',
            okeySub: 'Classic tile rummy',
            flappyTitle: 'Eagle',
            flappySub: 'Fly high & score points',
            navHome: 'Home',
            navGames: 'Games',
            navRank: 'Ranking',
            navFriends: 'Friends',
            navSettings: 'Settings'
        }
    };

    const state = {
        lang: localStorage.getItem('yk_lang') || 'sorani',
        sfx: localStorage.getItem('yk_sfx_enabled') !== 'false',
        bgm: localStorage.getItem('yk_bgm_enabled') !== 'false',
        vibrate: localStorage.getItem('yk_vibrate_enabled') !== 'false',
        allowFriends: true,
        allowInvites: true,
        stealthMode: false
    };

    function t(key) {
        const pack = TRANSLATIONS[state.lang] || TRANSLATIONS.sorani;
        return pack[key] || TRANSLATIONS.sorani[key] || key;
    }

    function showToast(msg) {
        let toast = document.getElementById('ykSettingsToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'ykSettingsToast';
            toast.style.cssText = `
                position:fixed; bottom:92px; left:50%; transform:translateX(-50%);
                background:#08243D; color:#fff; padding:11px 22px; border-radius:16px;
                font-weight:900; font-size:13px; z-index:1000005;
                box-shadow:0 10px 28px rgba(8,36,61,0.35); transition:opacity 0.25s; font-family:Vazirmatn,sans-serif;
            `;
            document.body.appendChild(toast);
        }
        toast.innerText = msg;
        toast.style.opacity = '1';
        clearTimeout(toast._t);
        toast._t = setTimeout(() => { toast.style.opacity = '0'; }, 2200);
    }

    // وەرگێڕانی نووسینەکانی ناو شاشە بێ تێکدانی دیزاین و وێنەکان
    function applyLanguageToPage() {
        const pack = TRANSLATIONS[state.lang] || TRANSLATIONS.sorani;
        // ئاڕاستەی لاپەڕەی سەرەکی وەک خۆی دەهێڵینەوە تا کارەکتەرەکان تێکنەچن
        document.documentElement.dir = 'rtl';

        const textDictionary = [
            { key: 'voiceTitle', variants: ['ژووری گفتوگۆ', 'ژوورێن دەنگی', 'Voice Rooms'] },
            { key: 'voiceSub', variants: ['قسە بکە و هاوڕێی نوێ بناسە', 'بئاخڤە و هەڤالێن نوو بناسە', 'Talk live & meet new friends'] },
            { key: 'joinNow', variants: ['ئێستا بەشداربە', 'نها پشکداربە', 'Join Now'] },
            { key: 'chessTitle', variants: ['شەترەنج', 'Chess'] },
            { key: 'chessSub', variants: ['ستراتیژی و زیرەکی', 'Strategy & intellect'] },
            { key: 'dominoTitle', variants: ['دۆمینە', 'Dominoes'] },
            { key: 'dominoSub', variants: ['یارییە کلاسیکییەکە', 'یارییا کلاسیکی', 'Classic board game'] },
            { key: 'ludoTitle', variants: ['لۆدۆ', 'Ludo'] },
            { key: 'ludoSub', variants: ['پێکەوە یاری بکەن', 'پێکڤە یاری بکەن', 'Play together live'] },
            { key: 'okeyTitle', variants: ['ئۆکەی', 'Okey'] },
            { key: 'okeySub', variants: ['کۆنکانی تەختە و پوول', 'کۆنکانێ تەختە و پوولان', 'Classic tile rummy'] },
            { key: 'flappyTitle', variants: ['هەڵۆ', 'Eagle'] },
            { key: 'flappySub', variants: ['بەرز بفڕە و خاڵ کۆبکەرەوە', 'بلند بفڕە و خالان کۆمبکە', 'Fly high & score points'] },
            { key: 'navHome', variants: ['سەرەکی', 'Home'] },
            { key: 'navGames', variants: ['یارییەکان', 'یاری', 'Games'] },
            { key: 'navRank', variants: ['ڕیزبەندی', 'ڕێزبەندی', 'Ranking'] },
            { key: 'navFriends', variants: ['هاوڕێکان', 'هەڤاڵ', 'Friends'] },
            { key: 'navSettings', variants: ['ڕێکخستن', 'Settings'] }
        ];

        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        let node;
        while ((node = walker.nextNode())) {
            if (node.parentElement && node.parentElement.closest('#ykSettingsOverlay')) continue;
            const raw = node.nodeValue.trim();
            if (!raw) continue;
            for (const item of textDictionary) {
                if (item.variants.includes(raw)) {
                    node.nodeValue = node.nodeValue.replace(raw, pack[item.key]);
                    break;
                }
            }
        }
    }

    function setLanguage(newLang) {
        if (!TRANSLATIONS[newLang]) return;
        state.lang = newLang;
        localStorage.setItem('yk_lang', newLang);
        applyLanguageToPage();
        renderModalContent();
        showToast(t('savedToast'));
    }

    function toggleLocalSetting(key, storageKey) {
        state[key] = !state[key];
        localStorage.setItem(storageKey, String(state[key]));
        if (key === 'vibrate' && state.vibrate && navigator.vibrate) navigator.vibrate(50);
        renderModalContent();
        showToast(t('savedToast'));
    }

    function togglePrivacySetting(key) {
        state[key] = !state[key];
        renderModalContent();
        showToast(t('savedToast'));

        const uid = localStorage.getItem('yk_player_uid');
        if (uid && window.firebase && firebase.apps && firebase.apps.length) {
            firebase.database().ref(`players/${uid}/privacy`).update({
                allowFriends: state.allowFriends,
                allowInvites: state.allowInvites,
                stealthMode: state.stealthMode
            }).catch(() => {});
        }
    }

    function copyPlayerId(idText) {
        navigator.clipboard?.writeText(idText);
        showToast(t('copyDone'));
    }

    function playTestBeep() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(660, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(990, ctx.currentTime + 0.16);
            gain.gain.setValueAtTime(0.28, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.24);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.25);
        } catch (e) {}
        if (state.vibrate && navigator.vibrate) navigator.vibrate([50, 40, 50]);
        showToast('🔊 ' + t('testSoundBtn'));
    }

    async function handleVerifyEmail() {
        if (!window.firebase || !firebase.auth().currentUser) return;
        try {
            await firebase.auth().currentUser.sendEmailVerification();
            alert(state.lang === 'english'
                ? 'Verification link sent to your email!'
                : 'لینکی پشتڕاستکردنەوە نێردرا بۆ ئیمەیڵەکەت! سەیری Inbox یان Spam بکە.');
        } catch (err) {
            alert(err.message);
        }
    }

    async function handlePasswordReset() {
        if (!window.firebase || !firebase.auth().currentUser) return;
        const user = firebase.auth().currentUser;
        if (!user.email) return;
        try {
            await firebase.auth().sendPasswordResetEmail(user.email);
            alert(state.lang === 'english'
                ? `Password reset link sent to ${user.email}`
                : `لینکی گۆڕینی وشەی نهێنی نێردرا بۆ: ${user.email}`);
        } catch (err) {
            alert(err.message);
        }
    }

    async function handleLogout() {
        if (!confirm(t('logoutConfirm'))) return;
        try {
            const uid = localStorage.getItem('yk_player_uid');
            if (uid && window.firebase && firebase.apps && firebase.apps.length) {
                await firebase.database().ref(`onlinePlayers/${uid}`).remove().catch(() => {});
            }
            if (window.firebase && firebase.auth) {
                await firebase.auth().signOut();
            }
        } catch (e) {}
        localStorage.removeItem('yk_player_uid');
        close();
        window.location.reload();
    }

    async function sendSupportTicket() {
        const inp = document.getElementById('ykSupportInput');
        if (!inp || !inp.value.trim()) return;
        const uid = localStorage.getItem('yk_player_uid') || 'guest';
        const name = localStorage.getItem('yk_player_name') || 'یاریزان';

        if (window.firebase && firebase.apps && firebase.apps.length) {
            await firebase.database().ref('supportTickets').push({
                uid, name, message: inp.value.trim(), lang: state.lang, ts: Date.now()
            }).catch(() => {});
        }
        inp.value = '';
        showToast(t('savedToast'));
    }

    function injectStyles() {
        if (document.getElementById('ykSettingsStyles')) return;
        const style = document.createElement('style');
        style.id = 'ykSettingsStyles';
        style.textContent = `
            #ykSettingsOverlay {
                --sk: #1FA2EB; --sk2: #1288D4; --ink: #08243D; --mute: #6B7C90; --field: #EEF7FD; --line: #EDF3F8;
                position: fixed; inset: 0; z-index: 999990; display: none; justify-content: center;
                background: var(--sk); font-family: 'Vazirmatn', sans-serif; color: var(--ink);
                -webkit-font-smoothing: antialiased;
            }
            #ykSettingsOverlay.open { display: flex; animation: ykSetIn .3s cubic-bezier(.2, 1, .3, 1); }
            #ykSettingsOverlay * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            @keyframes ykSetIn { from { opacity: 0; transform: translateY(26px); } to { opacity: 1; transform: none; } }

            .yk-set-sheet {
                position: relative; width: 100%; max-width: 560px; height: 100%;
                display: flex; flex-direction: column; overflow: hidden;
                background: radial-gradient(110% 40% at 50% 0%, #5CCBFA 0%, rgba(92, 203, 250, 0) 70%), var(--sk);
            }
            .yk-set-sheet::before, .yk-set-sheet::after { content: ''; position: absolute; border-radius: 999px; background: #fff; pointer-events: none; }
            .yk-set-sheet::before { width: 130px; height: 34px; top: calc(env(safe-area-inset-top, 0px) + 96px); left: -34px; opacity: .45; box-shadow: 52px -18px 0 4px #fff; }
            .yk-set-sheet::after { width: 90px; height: 26px; top: calc(env(safe-area-inset-top, 0px) + 14px); left: 6%; opacity: .3; box-shadow: 34px -12px 0 2px #fff; }

            .yk-set-header {
                position: relative; z-index: 2; flex-shrink: 0;
                display: flex; align-items: center; gap: 12px;
                padding: calc(env(safe-area-inset-top, 0px) + 12px) 16px 10px;
            }
            .yk-set-close {
                width: 44px; height: 44px; border-radius: 50%; border: 0; flex-shrink: 0;
                background: #fff; color: var(--sk); font-size: 18px; cursor: pointer;
                display: flex; align-items: center; justify-content: center;
                box-shadow: 0 4px 0 rgba(8, 36, 61, .18);
            }
            .yk-set-close:active { transform: translateY(3px); box-shadow: 0 1px 0 rgba(8, 36, 61, .18); }
            .yk-set-title { font-size: 26px; font-weight: 900; color: #fff; text-shadow: 0 3px 0 rgba(8, 36, 61, .22); line-height: 1.3; }
            .yk-set-subtitle { font-size: 12px; color: rgba(255, 255, 255, .88); font-weight: 700; }

            .yk-set-body {
                position: relative; z-index: 1; flex: 1; overflow-y: auto; overscroll-behavior: contain;
                padding: 8px 16px calc(env(safe-area-inset-bottom, 0px) + 28px);
                display: flex; flex-direction: column; gap: 18px;
                -webkit-overflow-scrolling: touch; scrollbar-width: none;
            }
            .yk-set-body::-webkit-scrollbar { display: none; }
            .yk-set-body > * { flex-shrink: 0; }

            .yk-me {
                display: flex; align-items: center; gap: 14px; padding: 16px;
                background: #fff; border-radius: 24px; box-shadow: 0 6px 0 rgba(8, 36, 61, .14);
            }
            .yk-me-av { position: relative; width: 66px; height: 66px; flex-shrink: 0; border-radius: 50%; padding: 3px; background: linear-gradient(180deg, #5CCBFA, var(--sk2)); }
            .yk-me-av img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; border: 3px solid #fff; background: var(--ink); }
            .yk-me-st { position: absolute; bottom: -2px; left: -2px; width: 24px; height: 24px; border-radius: 50%; border: 3px solid #fff; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 10px; }
            .yk-me-mid { flex: 1; min-width: 0; }
            .yk-me-nm { font-size: 18px; font-weight: 900; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .yk-me-em { font-size: 12px; font-weight: 600; color: var(--mute); direction: ltr; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
            .yk-me-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            .yk-tag { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 10px; border-radius: 13px; font-size: 11.5px; font-weight: 900; border: 0; cursor: default; font-family: inherit; }
            .yk-tag.id { background: var(--ink); color: #fff; cursor: pointer; direction: ltr; }
            .yk-tag.id i { opacity: .75; }
            .yk-tag.id:active { transform: scale(.95); }
            .yk-tag.ok { background: #E8F7EE; color: #15803D; }
            .yk-tag.warn { background: #FFF4DB; color: #B45309; }
            .yk-tag.bad { background: #FFF0F2; color: #E11D48; }

            .yk-sec-label { font-size: 13.5px; font-weight: 900; color: #fff; margin: 0 6px 8px; text-shadow: 0 2px 0 rgba(8, 36, 61, .15); }

            .yk-group-card { background: #fff; border-radius: 22px; overflow: hidden; box-shadow: 0 6px 0 rgba(8, 36, 61, .14); }

            .yk-lang-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 6px; }
            .yk-lang-pill {
                height: 62px; border-radius: 17px; border: 0; background: var(--field); color: var(--ink);
                font: 900 14px 'Vazirmatn', sans-serif; cursor: pointer; line-height: 1.35;
                transition: background .2s, color .2s;
            }
            .yk-lang-pill span { color: var(--mute); }
            .yk-lang-pill.active { background: linear-gradient(180deg, #3DB4F2, var(--sk)); color: #fff; box-shadow: 0 4px 0 #0B6FAE; }
            .yk-lang-pill.active span { color: rgba(255, 255, 255, .9); }
            .yk-lang-pill:active { transform: translateY(2px); }

            .yk-row { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 14px; min-height: 66px; }
            .yk-row + .yk-row::before, .yk-btn-row::before { content: ''; position: absolute; top: 0; left: 14px; right: 64px; height: 1.5px; background: var(--line); }
            [dir="ltr"] .yk-row + .yk-row::before, [dir="ltr"] .yk-btn-row::before { left: 64px; right: 14px; }
            .yk-row-left { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; }
            .yk-ico-badge { width: 40px; height: 40px; border-radius: 13px; display: flex; align-items: center; justify-content: center; font-size: 16px; color: #fff; flex-shrink: 0; box-shadow: inset 0 -3px 0 rgba(0, 0, 0, .14); }
            .yk-row-title { font-size: 14.5px; font-weight: 900; color: var(--ink); }
            .yk-row-sub { font-size: 12px; font-weight: 600; color: var(--mute); margin-top: 1px; line-height: 1.5; }

            .yk-switch { width: 52px; height: 30px; border-radius: 15px; background: #DCE6EE; position: relative; cursor: pointer; transition: background .25s; flex-shrink: 0; }
            .yk-switch.on { background: var(--sk); }
            .yk-switch::after { content: ''; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 2px 4px rgba(8, 36, 61, .25); transition: transform .25s cubic-bezier(.34, 1.56, .64, 1); }
            .yk-switch.on::after { transform: translateX(22px); }

            .yk-btn-row {
                position: relative; width: 100%; min-height: 58px; padding: 12px 14px; background: transparent; border: 0;
                color: var(--ink); font: 900 14px 'Vazirmatn', sans-serif;
                display: flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; text-align: inherit;
            }
            .yk-btn-row > span { display: flex; align-items: center; gap: 12px; }
            .yk-btn-row > span i { width: 40px; height: 40px; border-radius: 13px; background: var(--field); color: var(--sk); display: flex; align-items: center; justify-content: center; font-size: 15px; flex-shrink: 0; }
            .yk-btn-row > i { color: #A9BCCC; font-size: 13px; }
            .yk-btn-row:active { background: var(--field); }

            .yk-sup { padding: 12px; }
            .yk-sup textarea { width: 100%; min-height: 84px; background: var(--field); border: 2px solid transparent; border-radius: 16px; padding: 12px 14px; color: var(--ink); font: 600 14px/1.7 'Vazirmatn', sans-serif; outline: none; resize: none; margin-bottom: 10px; transition: border-color .2s, background .2s; }
            .yk-sup textarea::placeholder { color: #93A6B8; }
            .yk-sup textarea:focus { border-color: var(--sk); background: #fff; }
            .yk-sup-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .yk-sup-btns button { min-height: 48px; padding: 6px 8px; line-height: 1.4; border-radius: 15px; border: 0; font: 900 13.5px 'Vazirmatn', sans-serif; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 7px; }
            .yk-sup-btns .go { color: #fff; background: linear-gradient(180deg, #3DB4F2, var(--sk)); box-shadow: 0 4px 0 #0B6FAE; }
            .yk-sup-btns .alt { color: var(--ink); background: var(--field); box-shadow: 0 4px 0 #D3E6F3; }
            .yk-sup-btns button:active { transform: translateY(3px); box-shadow: none; }

            .yk-logout-btn {
                width: 100%; height: 56px; border-radius: 20px; border: 0; background: #fff; color: #E11D48;
                font: 900 15px 'Vazirmatn', sans-serif; cursor: pointer;
                display: flex; align-items: center; justify-content: center; gap: 9px;
                box-shadow: 0 5px 0 rgba(8, 36, 61, .14);
            }
            .yk-logout-btn:active { transform: translateY(4px); box-shadow: 0 1px 0 rgba(8, 36, 61, .14); }
            .yk-set-foot { text-align: center; font-size: 12px; font-weight: 800; color: rgba(255, 255, 255, .8); margin-top: -4px; }
            .yk-set-foot i { margin: 0 4px; }
            @media (prefers-reduced-motion: reduce) { #ykSettingsOverlay.open { animation: none; } }
        `;
        document.head.appendChild(style);
    }

    function renderModalContent() {
        const overlay = document.getElementById('ykSettingsOverlay');
        if (!overlay) return;
        const prevScroll = overlay.querySelector('.yk-set-body')?.scrollTop || 0;
        const sheetDir = t('dir');

        const user = (window.firebase && firebase.apps && firebase.apps.length) ? firebase.auth().currentUser : null;
        const uid = (user && user.uid) || localStorage.getItem('yk_player_uid') || '---';
        const shortId = uid.replace(/[^0-9]/g, '').substring(0, 10) || uid.substring(0, 10);
        const isGuest = !user || user.isAnonymous;
        const email = (user && user.email) ? user.email : '---';
        const isVerified = user && user.emailVerified;

        const L = (k) => String(t(k)).replace(/\s*\([A-Z ]+\)\s*$/, '');
        const chev = `<i class="fa-solid fa-chevron-${sheetDir === 'rtl' ? 'left' : 'right'}"></i>`;
        const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const myName = localStorage.getItem('yk_player_name') || (user && user.displayName) || 'یاریزان';
        const myAv = localStorage.getItem('yk_player_avatar') || (user && user.photoURL) || 'images.png/controller.png';
        const sw = (on, js) => `<div class="yk-switch ${on ? 'on' : ''}" role="switch" aria-checked="${on ? 'true' : 'false'}" onclick="${js}"></div>`;
        const row = (bg, ic, title, sub, right) => `
                            <div class="yk-row">
                                <div class="yk-row-left">
                                    <div class="yk-ico-badge" style="background:${bg};"><i class="fa-solid ${ic}"></i></div>
                                    <div><div class="yk-row-title">${title}</div><div class="yk-row-sub">${sub}</div></div>
                                </div>
                                ${right}
                            </div>`;

        overlay.innerHTML = `
            <div class="yk-set-sheet" dir="${sheetDir}" onclick="event.stopPropagation()">
                <div class="yk-set-header">
                    <button class="yk-set-close" aria-label="داخستن" onclick="YariSettings.close()"><i class="fa-solid fa-arrow-${sheetDir === 'rtl' ? 'right' : 'left'}"></i></button>
                    <div style="flex:1;min-width:0">
                        <div class="yk-set-title">${t('settingsTitle')}</div>
                        <div class="yk-set-subtitle">${t('settingsSub')}</div>
                    </div>
                </div>

                <div class="yk-set-body">
                    <!-- هەژمار -->
                    <div class="yk-me">
                        <div class="yk-me-av">
                            <img src="${esc(myAv)}" onerror="this.src='images.png/controller.png'" alt="">
                            <span class="yk-me-st" style="background:${isGuest ? '#F59E0B' : '#22C55E'}"><i class="fa-solid ${isGuest ? 'fa-user-clock' : 'fa-check'}"></i></span>
                        </div>
                        <div class="yk-me-mid">
                            <div class="yk-me-nm">${esc(myName)}</div>
                            <div class="yk-me-em">${esc(email)}</div>
                            <div class="yk-me-tags">
                                <button class="yk-tag id" onclick="YariSettings.copyId('${esc(shortId)}')"><i class="fa-regular fa-copy"></i> ID: ${esc(shortId)}</button>
                                ${isGuest ? `<span class="yk-tag warn"><i class="fa-solid fa-triangle-exclamation"></i> ${t('accStatusGuest')}</span>`
                                    : (user.email ? `<span class="yk-tag ${isVerified ? 'ok' : 'bad'}"><i class="fa-solid ${isVerified ? 'fa-shield-halved' : 'fa-envelope'}"></i> ${isVerified ? t('verifiedYes') : t('verifiedNo')}</span>` : `<span class="yk-tag ok"><i class="fa-solid fa-shield-halved"></i> ${t('accStatusSecure')}</span>`)}
                            </div>
                        </div>
                    </div>

                    <!-- زمان -->
                    <div>
                        <div class="yk-sec-label">${L('secLang')}</div>
                        <div class="yk-group-card">
                            <div class="yk-lang-seg">
                                <button class="yk-lang-pill ${state.lang === 'sorani' ? 'active' : ''}" onclick="YariSettings.setLang('sorani')">کوردی<br><span style="font-size:11px;">سۆرانی</span></button>
                                <button class="yk-lang-pill ${state.lang === 'badini' ? 'active' : ''}" onclick="YariSettings.setLang('badini')">کوردی<br><span style="font-size:11px;">بادینی</span></button>
                                <button class="yk-lang-pill ${state.lang === 'english' ? 'active' : ''}" onclick="YariSettings.setLang('english')">English<br><span style="font-size:11px;">Global</span></button>
                            </div>
                        </div>
                    </div>

                    <!-- هەژمار و پاراستن -->
                    <div>
                        <div class="yk-sec-label">${L('secAccount')}</div>
                        <div class="yk-group-card">
                            ${isGuest ? `
                                <button class="yk-btn-row" onclick="YariSettings.close(); if(window.YariAuth) YariAuth.openAuthModal();">
                                    <span><i class="fa-solid fa-link"></i> ${t('linkAccBtn')}</span>${chev}
                                </button>
                            ` : `
                                ${(!isVerified && user.email) ? `
                                    <button class="yk-btn-row" onclick="YariSettings.verifyEmail()">
                                        <span><i class="fa-solid fa-envelope-circle-check"></i> ${t('verifyEmailBtn')}</span>${chev}
                                    </button>
                                ` : ''}
                                <button class="yk-btn-row" onclick="YariSettings.resetPassword()">
                                    <span><i class="fa-solid fa-key"></i> ${L('changePassBtn')}</span>${chev}
                                </button>
                            `}
                        </div>
                    </div>

                    <!-- دەنگ و جووڵە -->
                    <div>
                        <div class="yk-sec-label">${L('secAudio')}</div>
                        <div class="yk-group-card">
                            ${row('#8B5CF6', 'fa-volume-high', t('sfxLabel'), t('sfxSub'), sw(state.sfx, "YariSettings.toggleLocal('sfx','yk_sfx_enabled')"))}
                            ${row('#EC4899', 'fa-music', t('bgmLabel'), t('bgmSub'), sw(state.bgm, "YariSettings.toggleLocal('bgm','yk_bgm_enabled')"))}
                            ${row('#F97316', 'fa-mobile-screen-button', t('vibrateLabel'), t('vibrateSub'), sw(state.vibrate, "YariSettings.toggleLocal('vibrate','yk_vibrate_enabled')"))}
                            <button class="yk-btn-row" onclick="YariSettings.testSound()">
                                <span><i class="fa-solid fa-bell"></i> ${t('testSoundBtn')}</span><i class="fa-solid fa-play"></i>
                            </button>
                        </div>
                    </div>

                    <!-- تایبەتمەندی -->
                    <div>
                        <div class="yk-sec-label">${L('secPrivacy')}</div>
                        <div class="yk-group-card">
                            ${row('#1FA2EB', 'fa-user-plus', t('allowFriendsLabel'), t('allowFriendsSub'), sw(state.allowFriends, "YariSettings.togglePrivacy('allowFriends')"))}
                            ${row('#14B8A6', 'fa-gamepad', t('allowInvitesLabel'), t('allowInvitesSub'), sw(state.allowInvites, "YariSettings.togglePrivacy('allowInvites')"))}
                            ${row('#08243D', 'fa-eye-slash', t('stealthModeLabel'), t('stealthModeSub'), sw(state.stealthMode, "YariSettings.togglePrivacy('stealthMode')"))}
                        </div>
                    </div>

                    <!-- پشتگیری -->
                    <div>
                        <div class="yk-sec-label">${L('secSupport')}</div>
                        <div class="yk-group-card yk-sup">
                            <textarea id="ykSupportInput" rows="3" placeholder="${t('supportPlaceholder')}"></textarea>
                            <div class="yk-sup-btns">
                                <button class="go" onclick="YariSettings.sendSupport()"><i class="fa-solid fa-paper-plane"></i> ${t('sendSupportBtn')}</button>
                                <button class="alt" onclick="window.location.reload(true)"><i class="fa-solid fa-broom"></i> ${t('clearCacheBtn')}</button>
                            </div>
                        </div>
                    </div>

                    <button class="yk-logout-btn" onclick="YariSettings.logout()">
                        <i class="fa-solid fa-right-from-bracket"></i> ${t('logoutBtn')}
                    </button>
                    <div class="yk-set-foot"><i class="fa-solid fa-crown"></i>یاری کوردی</div>
                </div>
            </div>
        `;

        const newBody = overlay.querySelector('.yk-set-body');
        if (newBody) newBody.scrollTop = prevScroll;
    }

    function open() {
        injectStyles();
        let overlay = document.getElementById('ykSettingsOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'ykSettingsOverlay';
            overlay.onclick = close;
            document.body.appendChild(overlay);
        }
        renderModalContent();
        overlay.classList.add('open');
    }

    function close() {
        const overlay = document.getElementById('ykSettingsOverlay');
        if (overlay) overlay.classList.remove('open');
    }

    function autoBindBottomSettingsButton() {
        const candidates = document.querySelectorAll('button, a, div');
        candidates.forEach(el => {
            const txt = (el.textContent || '').trim();
            const hasGear = el.querySelector('.fa-gear, .fa-cog');
            if ((txt === 'ڕێکخستن' || txt === 'Settings' || hasGear) && el.offsetHeight > 0 && el.offsetHeight < 90 && el.offsetWidth < 120) {
                el.style.cursor = 'pointer';
                el.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    open();
                });
            }
        });
    }

    window.YariSettings = {
        open,
        close,
        setLang: setLanguage,
        toggleLocal: toggleLocalSetting,
        togglePrivacy: togglePrivacySetting,
        copyId: copyPlayerId,
        testSound: playTestBeep,
        verifyEmail: handleVerifyEmail,
        resetPassword: handlePasswordReset,
        logout: handleLogout,
        sendSupport: sendSupportTicket,
        getLang: () => state.lang,
        isSfxOn: () => state.sfx,
        isVibrateOn: () => state.vibrate
    };

    window.addEventListener('DOMContentLoaded', () => {
        applyLanguageToPage();
        autoBindBottomSettingsButton();
    });
})();