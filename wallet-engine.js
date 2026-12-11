// ============================================================================
// YARI KURDI - 3D ROYAL WALLET, STORE & INSTANT EXCHANGE ENGINE
// ============================================================================
(function () {
    const DEFAULT_GOLD = 7000;
    const DEFAULT_DIAMONDS = 40;
    const EXCHANGE_RATE = 100; // هەر ١ ئەڵماس = ١٠٠ گۆڵد

    const DIAMOND_PACKAGES = [
        { id: 'd400',  type: 'diamonds', amount: 400,    label: '400',   tag: 'HOT',     usd: '$0.99',   iqd: '1,500 دینار' },
        { id: 'd1800', type: 'diamonds', amount: 1800,   label: '1,800', tag: '',        usd: '$3.99',   iqd: '6,000 دینار' },
        { id: 'd5000', type: 'diamonds', amount: 5000,   label: '5,000', tag: '',        usd: '$9.99',   iqd: '15,000 دینار' },
        { id: 'd16k',  type: 'diamonds', amount: 16000,  label: '16K',   tag: 'Popular', usd: '$29.99',  iqd: '45,000 دینار' },
        { id: 'd53k',  type: 'diamonds', amount: 53700,  label: '53.7K', tag: '',        usd: '$99.99',  iqd: '150,000 دینار' },
        { id: 'd217k', type: 'diamonds', amount: 217000, label: '217K',  tag: 'BEST',    usd: '$399.99', iqd: '600,000 دینار' }
    ];

    const GOLD_PACKAGES = [
        { id: 'g33k',  type: 'gold', amount: 33000,    label: '33K',  tag: '',        usd: '$0.99',  iqd: '1,500 دینار' },
        { id: 'g130k', type: 'gold', amount: 130000,   label: '130K', tag: '',        usd: '$2.99',  iqd: '4,500 دینار' },
        { id: 'g670k', type: 'gold', amount: 670000,   label: '670K', tag: 'Popular', usd: '$8.99',  iqd: '13,500 دینار' },
        { id: 'g2m',   type: 'gold', amount: 2700000,  label: '2.7M', tag: '',        usd: '$18.99', iqd: '28,500 دینار' },
        { id: 'g7m',   type: 'gold', amount: 7700000,  label: '7.7M', tag: '',        usd: '$39.99', iqd: '60,000 دینار' },
        { id: 'g17m',  type: 'gold', amount: 17000000, label: '17M',  tag: 'BEST',    usd: '$69.99', iqd: '105,000 دینار' }
    ];

    const EXCHANGE_OFFERS = [
        { diamonds: 10,    gold: 1000,     goldLabel: '1,000', tag: '' },
        { diamonds: 50,    gold: 5000,     goldLabel: '5,000', tag: '' },
        { diamonds: 100,   gold: 10000,    goldLabel: '10K',   tag: 'HOT' },
        { diamonds: 500,   gold: 50000,    goldLabel: '50K',   tag: '' },
        { diamonds: 2000,  gold: 200000,   goldLabel: '200K',  tag: 'Popular' },
        { diamonds: 10000, gold: 1000000,  goldLabel: '1M',    tag: 'BEST' }
    ];

    let selectedPkg = null;
    let selectedMethod = 'card';
    let boundServerUid = '';
    let syncTimerStarted = false;
    let lastLocalWriteAt = 0;
    let svgUidCounter = 0;

    // =========================================================================
    // ١. دروستکردنی ئایکۆنی 3Dـی زێڕ (Gold) و ئەڵماس (Diamond) بە کوالێتی Ultra-HD
    // =========================================================================
    function get3DGoldIconHTML(size = 24) {
        const id = ++svgUidCounter;
        return `
            <span class="yk-3d-icon-wrap" style="width:${size}px;height:${size}px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;vertical-align:middle;">
                <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.65)) drop-shadow(0 0 6px rgba(255,196,0,0.45));">
                    <defs>
                        <linearGradient id="ykGoldEdge_${id}" x1="12" y1="8" x2="52" y2="60" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#f59e0b"/>
                            <stop offset="55%" stop-color="#b45309"/>
                            <stop offset="100%" stop-color="#78350f"/>
                        </linearGradient>
                        <linearGradient id="ykGoldRim_${id}" x1="8" y1="6" x2="56" y2="54" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#fffbeb"/>
                            <stop offset="30%" stop-color="#fde047"/>
                            <stop offset="72%" stop-color="#f59e0b"/>
                            <stop offset="100%" stop-color="#b45309"/>
                        </linearGradient>
                        <radialGradient id="ykGoldFace_${id}" cx="35%" cy="28%" r="72%">
                            <stop offset="0%" stop-color="#fffbeb"/>
                            <stop offset="28%" stop-color="#facc15"/>
                            <stop offset="72%" stop-color="#ea580c"/>
                            <stop offset="100%" stop-color="#92400e"/>
                        </radialGradient>
                        <linearGradient id="ykGoldCrown_${id}" x1="20" y1="18" x2="44" y2="44" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="45%" stop-color="#fef08a"/>
                            <stop offset="100%" stop-color="#f59e0b"/>
                        </linearGradient>
                    </defs>
                    <!-- قووڵایی 3Dـی سکەکە -->
                    <circle cx="32" cy="35.5" r="25.5" fill="url(#ykGoldEdge_${id})"/>
                    <!-- لێواری بریقەدار -->
                    <circle cx="32" cy="30.5" r="25.5" fill="url(#ykGoldRim_${id})" stroke="#fffbeb" stroke-width="1.6"/>
                    <!-- ناوەڕاستی چاڵی سکەکە -->
                    <circle cx="32" cy="30.5" r="19.5" fill="url(#ykGoldFace_${id})" stroke="#fef08a" stroke-width="1.5"/>
                    <!-- تیشکی شوشەیی سەرەوە -->
                    <ellipse cx="26" cy="19" rx="11" ry="5.5" transform="rotate(-18 26 19)" fill="rgba(255,255,255,0.45)"/>
                    <!-- تاجی زێڕینی 3D لە ناوەڕاستدا -->
                    <path d="M21 37.5L19.5 25.5L26 30L32 21.5L38 30L44.5 25.5L43 37.5H21Z" fill="url(#ykGoldCrown_${id})" stroke="#78350f" stroke-width="1.6" stroke-linejoin="round"/>
                    <rect x="21" y="38.2" width="22" height="3.2" rx="1.6" fill="#fef08a" stroke="#78350f" stroke-width="1"/>
                </svg>
            </span>
        `;
    }

    function get3DDiamondIconHTML(size = 24) {
        const id = ++svgUidCounter;
        return `
            <span class="yk-3d-icon-wrap" style="width:${size}px;height:${size}px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;vertical-align:middle;">
                <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.65)) drop-shadow(0 0 7px rgba(56,189,248,0.65));">
                    <defs>
                        <linearGradient id="ykDiaMain_${id}" x1="8" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="28%" stop-color="#7dd3fc"/>
                            <stop offset="65%" stop-color="#0284c7"/>
                            <stop offset="100%" stop-color="#1e3a8a"/>
                        </linearGradient>
                        <linearGradient id="ykDiaTop_${id}" x1="16" y1="9" x2="48" y2="26" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="55%" stop-color="#bae6fd"/>
                            <stop offset="100%" stop-color="#38bdf8"/>
                        </linearGradient>
                        <linearGradient id="ykDiaCore_${id}" x1="32" y1="25" x2="32" y2="58" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#e0f2fe"/>
                            <stop offset="45%" stop-color="#38bdf8"/>
                            <stop offset="100%" stop-color="#0369a1"/>
                        </linearGradient>
                    </defs>
                    <!-- لاشەی سەرەکی ئەڵماس -->
                    <polygon points="15,10 49,10 60,25 32,58 4,25" fill="url(#ykDiaMain_${id})" stroke="#e0f2fe" stroke-width="2" stroke-linejoin="round"/>
                    <!-- تاجی بریقەداری سەرەوە -->
                    <polygon points="15,10 49,10 43,25 21,25" fill="url(#ykDiaTop_${id})"/>
                    <!-- لایە ڕووناکەکەی چەپ -->
                    <polygon points="15,10 21,25 4,25" fill="rgba(255,255,255,0.58)"/>
                    <!-- لایە شینەکەی ڕاست -->
                    <polygon points="49,10 60,25 43,25" fill="rgba(56,189,248,0.55)"/>
                    <!-- سێگۆشەی ناوەڕاستی 3D -->
                    <polygon points="21,25 43,25 32,58" fill="url(#ykDiaCore_${id})"/>
                    <!-- سێبەری لای ڕاستی خوارەوە -->
                    <polygon points="43,25 60,25 32,58" fill="rgba(15,23,42,0.28)"/>
                    <!-- بریقەی ئەستێرەیی لە سووچدا -->
                    <path d="M18 12L19.4 15.6L23 17L19.4 18.4L18 22L16.6 18.4L13 17L16.6 15.6L18 12Z" fill="#ffffff"/>
                </svg>
            </span>
        `;
    }

    function formatCompactNumber(num) {
        num = Math.floor(Number(num) || 0);
        if (num < 10000) return num.toLocaleString();
        if (num >= 1000000000) {
            return (Math.floor(num / 100000000) / 10).toString().replace(/\.0$/, '') + 'B';
        }
        if (num >= 1000000) {
            return (Math.floor(num / 100000) / 10).toString().replace(/\.0$/, '') + 'M';
        }
        return (Math.floor(num / 100) / 10).toString().replace(/\.0$/, '') + 'K';
    }

    window.formatCompactNumber = formatCompactNumber;

    function getActiveUid() {
        return localStorage.getItem('yk_player_uid') ||
            (window.firebase && firebase.auth && firebase.auth().currentUser ? firebase.auth().currentUser.uid : '');
    }

    function writeAllLocalKeys(gold, diamonds) {
        const gStr = String(gold);
        const dStr = String(diamonds);
        localStorage.setItem('yk_wallet_gold', gStr);
        localStorage.setItem('yk_gold', gStr);
        localStorage.setItem('yk_player_gold', gStr);
        localStorage.setItem('playerGold', gStr);

        localStorage.setItem('yk_wallet_diamonds', dStr);
        localStorage.setItem('yk_diamonds', dStr);
        localStorage.setItem('yk_player_diamonds', dStr);
        localStorage.setItem('playerDiamonds', dStr);
    }

    function getWallet() {
        let gold = localStorage.getItem('yk_wallet_gold');
        let diamonds = localStorage.getItem('yk_wallet_diamonds');

        if (gold === null || isNaN(parseInt(gold, 10))) {
            gold = DEFAULT_GOLD;
        }
        if (diamonds === null || isNaN(parseInt(diamonds, 10))) {
            diamonds = DEFAULT_DIAMONDS;
        }

        const gNum = Math.max(0, parseInt(gold, 10) || 0);
        const dNum = Math.max(0, parseInt(diamonds, 10) || 0);
        writeAllLocalKeys(gNum, dNum);

        return { gold: gNum, diamonds: dNum };
    }

    function saveWallet(gold, diamonds) {
        const gNum = Math.max(0, Math.floor(Number(gold) || 0));
        const dNum = Math.max(0, Math.floor(Number(diamonds) || 0));
        const now = Date.now();
        lastLocalWriteAt = now;

        writeAllLocalKeys(gNum, dNum);

        const uid = getActiveUid();
        if (window.firebase && firebase.apps && firebase.apps.length && uid) {
            firebase.database().ref(`players/${uid}`).update({
                'wallet/gold': gNum,
                'wallet/diamonds': dNum,
                'wallet/updatedAt': now,
                'gold': gNum,
                'diamonds': dNum
            }).catch(() => {});
        }

        updateWalletUI();
    }

    function addGold(amount) {
        const w = getWallet();
        saveWallet(w.gold + Number(amount || 0), w.diamonds);
        return true;
    }

    function spendGold(amount) {
        const w = getWallet();
        const cost = Number(amount || 0);
        if (w.gold < cost) return false;
        saveWallet(w.gold - cost, w.diamonds);
        return true;
    }

    function addDiamonds(amount) {
        const w = getWallet();
        saveWallet(w.gold, w.diamonds + Number(amount || 0));
        return true;
    }

    // --------------------------------------------------------------- کاس ---
    // هەر ئەڵماسێکی بەکارهێنراو بۆ ڕیزبەندیی مانگانە تۆمار دەکرێت.
    // rank/m/<YYYY-MM>/<uid> · هەر مانگێک کلیلی خۆی هەیە، بۆیە خۆکارانە سفر دەبێتەوە.
    function recordDiamondSpend(amount) {
        const d = Math.floor(Number(amount) || 0);
        if (d <= 0) return;
        const uid = getActiveUid();
        if (!uid || !window.firebase || !firebase.apps || !firebase.apps.length) return;
        try {
            const now = new Date();
            const mk = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
            const inc = firebase.database.ServerValue.increment(d);
            const info = {
                n: localStorage.getItem('yk_player_name') || 'یاریزان',
                a: localStorage.getItem('yk_player_avatar') || '',
                lv: parseInt(localStorage.getItem('yk_player_level') || '0', 10) || 0,
                t: Date.now()
            };
            firebase.database().ref('rank/m/' + mk + '/' + uid).update(Object.assign({ d: inc }, info)).catch(function () {});
            firebase.database().ref('rank/all/' + uid).update(Object.assign({ d: inc }, info)).catch(function () {});
        } catch (e) {}
    }

    function spendDiamonds(amount) {
        const w = getWallet();
        const cost = Number(amount || 0);
        if (w.diamonds < cost) return false;
        saveWallet(w.gold, w.diamonds - cost);
        recordDiamondSpend(cost);
        return true;
    }

    function exchangeDiamondsToGold(diamondAmount, customGoldOut) {
        const w = getWallet();
        const dCost = Math.floor(Number(diamondAmount) || 0);
        if (dCost <= 0 || w.diamonds < dCost) return false;
        const goldGained = customGoldOut ? Math.floor(Number(customGoldOut)) : (dCost * EXCHANGE_RATE);
        saveWallet(w.gold + goldGained, w.diamonds - dCost);
        recordDiamondSpend(dCost);
        return true;
    }

    function playCoinSfx() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            if (window.YariSound && !YariSound.sfxOn()) return;
            const ctx = (window.YariSound && YariSound.ctx()) || new AudioCtx();
            const now = ctx.currentTime;
            [784, 1046.5, 1318.5].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + i * 0.055);
                gain.gain.setValueAtTime(0.18, now + i * 0.055);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + i * 0.055);
                osc.stop(now + i * 0.055 + 0.24);
            });
        } catch (e) {}
    }

    function showWalletToast(msg, isError = false) {
        let toast = document.getElementById('yk-wallet-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'yk-wallet-toast';
            toast.style.cssText = 'position:fixed;top:24px;left:50%;transform:translateX(-50%);padding:11px 22px;border-radius:999px;font-family:Vazirmatn,sans-serif;font-size:13.5px;font-weight:900;z-index:1000020;box-shadow:0 12px 30px rgba(0,0,0,0.85);transition:opacity 0.25s,transform 0.25s;pointer-events:none;white-space:nowrap;';
            document.body.appendChild(toast);
        }
        toast.style.background = isError
            ? 'linear-gradient(135deg,#ef4444,#991b1b)'
            : 'linear-gradient(135deg,#ffe066,#f59e0b)';
        toast.style.color = isError ? '#fff' : '#1a0f00';
        toast.style.border = isError ? '2px solid #fca5a5' : '2px solid #fffbeb';
        toast.textContent = msg;
        toast.style.opacity = '1';
        clearTimeout(toast._t);
        toast._t = setTimeout(() => { toast.style.opacity = '0'; }, 2400);
    }

    // گۆڕینی خۆکارانەی هەموو ئایکۆنە کۆنەکانی گۆڵد و ئەڵماس لە پەڕەکاندا بۆ 3D (بە لودۆشەوە)
    function upgradeCurrencyIconsTo3D() {
        // ١. سکە ناشرینەکەی ناو شاشەی گرەوی لودۆ
        document.querySelectorAll('.yalla-gold-coin-icon').forEach(el => {
            if (el.dataset.yk3dDone) return;
            el.dataset.yk3dDone = '1';
            el.style.background = 'transparent';
            el.style.border = 'none';
            el.style.boxShadow = 'none';
            el.style.width = '32px';
            el.style.height = '32px';
            el.innerHTML = get3DGoldIconHTML(31);
        });

        // ٢. ئایکۆنی گۆڵد لە تەنیشت جزدانی پەڕەی سەرەکی و پڕۆفایل
        document.querySelectorAll('[data-wallet="gold"], #goldAmount, #userGold, #profileGold').forEach(el => {
            const parent = el.parentElement;
            if (!parent || parent.closest('#yk-store-overlay') || parent.dataset.yk3dGold) return;
            parent.dataset.yk3dGold = '1';

            const oldIcon = parent.querySelector('i.fa-coins, i.fa-coin');
            if (oldIcon) {
                const wrap = document.createElement('span');
                wrap.innerHTML = get3DGoldIconHTML(23);
                oldIcon.replaceWith(wrap.firstElementChild);
            }
        });

        // ٣. ئایکۆنی ئەڵماس لە تەنیشت جزدانی پەڕەی سەرەکی و پڕۆفایل
        document.querySelectorAll('[data-wallet="diamonds"], #diamondAmount, #userDiamonds, #profileDiamonds').forEach(el => {
            const parent = el.parentElement;
            if (!parent || parent.closest('#yk-store-overlay') || parent.dataset.yk3dDia) return;
            parent.dataset.yk3dDia = '1';

            const oldIcon = parent.querySelector('i.fa-gem');
            if (oldIcon) {
                const wrap = document.createElement('span');
                wrap.innerHTML = get3DDiamondIconHTML(23);
                oldIcon.replaceWith(wrap.firstElementChild);
            } else {
                const emojiSpan = Array.from(parent.children).find(
                    c => c !== el && c.tagName === 'SPAN' && c.textContent.trim() === '💎'
                );
                if (emojiSpan) {
                    const wrap = document.createElement('span');
                    wrap.innerHTML = get3DDiamondIconHTML(23);
                    emojiSpan.replaceWith(wrap.firstElementChild);
                }
            }
        });
    }

    function updateWalletUI() {
        const w = getWallet();
        const goldFormatted = formatCompactNumber(w.gold);
        const diaFormatted = formatCompactNumber(w.diamonds);

        document.querySelectorAll('[data-wallet="gold"], #goldAmount, #userGold, #profileGold, .gold-count').forEach(el => {
            if (el.innerText !== goldFormatted) el.innerText = goldFormatted;
        });
        document.querySelectorAll('[data-wallet="diamonds"], #diamondAmount, #userDiamonds, #profileDiamonds, .diamond-count').forEach(el => {
            if (el.innerText !== diaFormatted) el.innerText = diaFormatted;
        });

        const modalGold = document.getElementById('yk-modal-gold');
        const modalDia = document.getElementById('yk-modal-diamonds');
        if (modalGold && modalGold.innerText !== goldFormatted) modalGold.innerText = goldFormatted;
        if (modalDia && modalDia.innerText !== diaFormatted) modalDia.innerText = diaFormatted;

        upgradeCurrencyIconsTo3D();
    }

    function attachFirebaseWalletListener() {
        const uid = getActiveUid();
        if (!uid || boundServerUid === uid) return;
        if (!window.firebase || !firebase.apps || !firebase.apps.length) return;

        boundServerUid = uid;
        const db = firebase.database();

        db.ref(`players/${uid}/wallet`).on('value', (snap) => {
            const data = snap.val();
            if (data && (typeof data.gold === 'number' || typeof data.diamonds === 'number')) {
                if (Date.now() - lastLocalWriteAt < 900 && (data.updatedAt || 0) < lastLocalWriteAt) {
                    return;
                }
                const cur = getWallet();
                const g = typeof data.gold === 'number' ? Math.max(0, Math.floor(data.gold)) : cur.gold;
                const d = typeof data.diamonds === 'number' ? Math.max(0, Math.floor(data.diamonds)) : cur.diamonds;
                writeAllLocalKeys(g, d);
                updateWalletUI();
            } else {
                const w = getWallet();
                saveWallet(w.gold, w.diamonds);
            }
        });
    }

    function bindPlusButtons() {
        document.querySelectorAll('[data-wallet="gold"], #goldAmount, #userGold').forEach(el => {
            const btn = el.parentElement && el.parentElement.querySelector('button');
            if (btn && !btn.dataset.ykBound) {
                btn.dataset.ykBound = '1';
                btn.removeAttribute('onclick');
                btn.onclick = (e) => {
                    e.stopPropagation();
                    openStore('exchange');
                };
            }
        });
        document.querySelectorAll('[data-wallet="diamonds"], #diamondAmount, #userDiamonds').forEach(el => {
            const btn = el.parentElement && el.parentElement.querySelector('button');
            if (btn && !btn.dataset.ykBound) {
                btn.dataset.ykBound = '1';
                btn.removeAttribute('onclick');
                btn.onclick = (e) => {
                    e.stopPropagation();
                    openStore('diamonds');
                };
            }
        });
    }

    function syncFromServer() {
        attachFirebaseWalletListener();
        updateWalletUI();
        bindPlusButtons();

        if (!syncTimerStarted) {
            syncTimerStarted = true;
            setInterval(() => {
                if (document.hidden) return;
                attachFirebaseWalletListener();
                updateWalletUI();
                bindPlusButtons();
            }, 1500);
        }
    }

    function ensureStoreModal() {
        if (document.getElementById('yk-store-overlay')) return;

        const style = document.createElement('style');
        style.innerHTML = `
            #yk-store-overlay {
                position: fixed; inset: 0; background: rgba(4, 2, 16, 0.88);
                backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
                z-index: 99999; display: none; align-items: center; justify-content: center;
                padding: 14px; direction: rtl; font-family: 'Vazirmatn', sans-serif;
            }
            #yk-store-overlay.open { display: flex; }
            .yk-store-box {
                width: 100%; max-width: 450px;
                background: radial-gradient(circle at top center, #241254 0%, #100829 58%, #070316 100%);
                border: 2px solid rgba(255, 208, 0, 0.72);
                border-bottom: 5px solid #92400e;
                border-radius: 28px; padding: 18px; color: #fff;
                box-shadow: 0 24px 60px rgba(0,0,0,0.95), 0 0 36px rgba(168,85,247,0.28), inset 0 2px 8px rgba(255,255,255,0.2);
                max-height: 90dvh; overflow-y: auto;
            }
            .yk-store-head {
                display: flex; justify-content: space-between; align-items: center;
                padding-bottom: 12px; border-bottom: 1px solid rgba(255,255,255,0.1);
            }
            .yk-wallet-mini-bar {
                display: flex; align-items: center; gap: 10px; margin-top: 6px;
            }
            .yk-wallet-mini-pill {
                display: inline-flex; align-items: center; gap: 5px;
                background: rgba(8, 4, 24, 0.85); border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 900;
            }
            .yk-store-tabs {
                display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin: 14px 0;
                background: rgba(5, 2, 18, 0.72); padding: 5px; border-radius: 18px;
                border: 1px solid rgba(255,255,255,0.08);
            }
            .yk-tab-btn {
                border: 1px solid transparent; border-radius: 14px; padding: 9px 4px;
                font-weight: 900; font-size: 12px; cursor: pointer;
                background: transparent; color: #cbd5e1; font-family: inherit;
                display: flex; align-items: center; justify-content: center; gap: 5px;
                transition: all 0.2s ease;
            }
            .yk-tab-btn.active {
                background: linear-gradient(180deg, #ffe566 0%, #f59e0b 65%, #d97706 100%);
                color: #1a0f00; border-color: #fef08a; border-bottom: 3px solid #92400e;
                box-shadow: 0 6px 16px rgba(255,184,0,0.42), inset 0 2px 3px rgba(255,255,255,0.7);
            }
            .yk-pkg-grid {
                display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
            }
            .yk-pkg-card {
                background: linear-gradient(180deg, rgba(255,255,255,0.11) 0%, rgba(18,10,46,0.88) 100%);
                border: 1.5px solid rgba(255,255,255,0.16);
                border-bottom: 4px solid rgba(5, 2, 18, 0.95);
                border-radius: 18px; padding: 13px 6px 10px; text-align: center; cursor: pointer;
                transition: transform 0.16s ease, border-color 0.2s ease, box-shadow 0.2s ease;
                position: relative;
                box-shadow: 0 10px 20px rgba(0,0,0,0.55), inset 0 2px 5px rgba(255,255,255,0.18);
            }
            .yk-pkg-card:hover {
                border-color: #fde047; transform: translateY(-3px);
                box-shadow: 0 14px 26px rgba(0,0,0,0.7), 0 0 18px rgba(255,184,0,0.28);
            }
            .yk-pkg-card:active { transform: translateY(2px) scale(0.96); border-bottom-width: 2px; }
            .yk-pkg-tag {
                position: absolute; top: -8px; right: 6px; color: #fff;
                font-size: 9px; font-weight: 900; padding: 2px 7px; border-radius: 9px;
                box-shadow: 0 4px 10px rgba(0,0,0,0.5);
            }
            .tag-HOT { background: linear-gradient(135deg, #f97316, #dc2626); }
            .tag-Popular { background: linear-gradient(135deg, #a855f7, #ec4899); }
            .tag-BEST { background: linear-gradient(135deg, #ef4444, #991b1b); }
            .yk-pkg-price-btn {
                margin-top: 8px; background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%);
                border-bottom: 3px solid #14532d;
                color: #052e16; font-weight: 900; font-size: 11.5px; padding: 5px 6px;
                border-radius: 11px; display: inline-flex; align-items: center; justify-content: center;
                gap: 4px; width: 92%;
                box-shadow: 0 4px 10px rgba(22,163,74,0.38), inset 0 1.5px 2px rgba(255,255,255,0.55);
            }
            .yk-pkg-price-btn.dia-cost {
                background: linear-gradient(180deg, #7dd3fc 0%, #0284c7 100%);
                border-bottom-color: #0c4a6e; color: #ffffff;
                box-shadow: 0 4px 12px rgba(2,132,199,0.45), inset 0 1.5px 2px rgba(255,255,255,0.55);
            }
            .yk-custom-ex-box {
                margin-top: 12px; background: rgba(8, 4, 24, 0.72);
                border: 1.5px solid rgba(255, 208, 0, 0.42); border-radius: 18px;
                padding: 12px; display: flex; flex-direction: column; gap: 8px;
            }
            .yk-custom-ex-row { display: flex; gap: 8px; align-items: center; }
            .yk-pay-methods {
                display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 12px 0;
            }
            .yk-method-card {
                background: rgba(255,255,255,0.06); border: 1.5px solid rgba(255,255,255,0.14);
                border-bottom: 3px solid rgba(0,0,0,0.7);
                border-radius: 14px; padding: 10px 6px; text-align: center; font-size: 11.5px;
                font-weight: 800; cursor: pointer;
            }
            .yk-method-card.active {
                border-color: #ffd000; background: rgba(255,184,0,0.18); color: #ffd000;
            }
            .yk-input {
                width: 100%; background: rgba(0,0,0,0.52); border: 1.5px solid rgba(255,255,255,0.2);
                border-radius: 12px; padding: 10px 12px; color: #fff; font-size: 13px;
                margin-bottom: 10px; outline: none; font-family: inherit;
            }
            .yk-submit-btn {
                width: 100%; background: linear-gradient(180deg, #ffe566 0%, #f59e0b 65%, #d97706 100%);
                color: #1a0f00; border: 1.5px solid #fef08a; border-bottom: 4px solid #92400e;
                border-radius: 16px; padding: 11px; font-size: 14px; font-weight: 900;
                cursor: pointer; font-family: inherit;
                box-shadow: 0 8px 20px rgba(255,184,0,0.35), inset 0 2px 4px rgba(255,255,255,0.65);
            }
            .yk-submit-btn:active { transform: translateY(2px); border-bottom-width: 2px; }
        `;
        document.head.appendChild(style);

        const overlay = document.createElement('div');
        overlay.id = 'yk-store-overlay';
        overlay.onclick = (e) => { if (e.target === overlay) closeStore(); };
        overlay.innerHTML = `
            <div class="yk-store-box">
                <div class="yk-store-head">
                    <div>
                        <div style="font-size:16.5px; font-weight:900; color:#ffd000; display:flex; align-items:center; gap:7px;">
                            <i class="fa-solid fa-crown"></i> فرۆشگای یاری کوردی
                        </div>
                        <div class="yk-wallet-mini-bar">
                            <span class="yk-wallet-mini-pill" style="color:#ffd000; border-color:rgba(255,208,0,0.4);">
                                ${get3DGoldIconHTML(18)} <b id="yk-modal-gold">0</b>
                            </span>
                            <span class="yk-wallet-mini-pill" style="color:#38bdf8; border-color:rgba(56,189,248,0.4);">
                                ${get3DDiamondIconHTML(18)} <b id="yk-modal-diamonds">0</b>
                            </span>
                        </div>
                    </div>
                    <button onclick="YariWallet.closeStore()" style="background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.2); color:#fff; width:36px; height:36px; border-radius:50%; font-size:16px; cursor:pointer;">✕</button>
                </div>

                <div id="yk-store-step1">
                    <div class="yk-store-tabs">
                        <button id="yk-tab-exchange" class="yk-tab-btn" onclick="YariWallet.switchStoreTab('exchange')">
                            ${get3DGoldIconHTML(17)} گۆڕینەوە
                        </button>
                        <button id="yk-tab-diamonds" class="yk-tab-btn active" onclick="YariWallet.switchStoreTab('diamonds')">
                            ${get3DDiamondIconHTML(17)} ئەڵماس
                        </button>
                        <button id="yk-tab-gold" class="yk-tab-btn" onclick="YariWallet.switchStoreTab('gold')">
                            ${get3DGoldIconHTML(17)} گۆڵد
                        </button>
                    </div>
                    <div id="yk-store-content"></div>
                </div>

                <div id="yk-store-step2" style="display:none; margin-top:12px;">
                    <button onclick="YariWallet.backToPackages()" style="background:none; border:none; color:#ffd000; font-size:12.5px; font-weight:800; cursor:pointer; margin-bottom:10px;">➔ گەڕانەوە بۆ پاکێجەکان</button>
                    <div id="yk-selected-summary" style="background:rgba(255,184,0,0.12); border:1.5px solid rgba(255,184,0,0.45); border-radius:16px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;"></div>

                    <div style="font-size:12px; font-weight:800; color:#e9d5ff;">شێوازی پارەدان هەڵبژێرە:</div>
                    <div class="yk-pay-methods">
                        <div id="yk-m-card" class="yk-method-card active" onclick="YariWallet.selectPayMethod('card')">💳 کارتی بانکی</div>
                        <div id="yk-m-wallet" class="yk-method-card" onclick="YariWallet.selectPayMethod('wallet')">📲 FIB / QiCard</div>
                        <div id="yk-m-code" class="yk-method-card" onclick="YariWallet.selectPayMethod('code')">🎟️ کارتی شەحن</div>
                    </div>

                    <div id="yk-pay-form-area"></div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
    }

    function openStore(tab = 'diamonds') {
        ensureStoreModal();
        updateWalletUI();
        backToPackages();
        switchStoreTab(tab);
        document.getElementById('yk-store-overlay').classList.add('open');
    }

    function closeStore() {
        const el = document.getElementById('yk-store-overlay');
        if (el) el.classList.remove('open');
    }

    function backToPackages() {
        const s1 = document.getElementById('yk-store-step1');
        const s2 = document.getElementById('yk-store-step2');
        if (s1) s1.style.display = 'block';
        if (s2) s2.style.display = 'none';
    }

    function renderGrid(list) {
        return `
            <div class="yk-pkg-grid">
                ${list.map(p => `
                    <div class="yk-pkg-card" onclick="YariWallet.startCheckout('${p.id}')">
                        ${p.tag ? `<div class="yk-pkg-tag tag-${p.tag}">${p.tag}</div>` : ''}
                        <div style="display:flex; justify-content:center; margin-bottom:4px;">
                            ${p.type === 'diamonds' ? get3DDiamondIconHTML(38) : get3DGoldIconHTML(38)}
                        </div>
                        <div style="font-size:15.5px; font-weight:900; color:${p.type === 'diamonds' ? '#7dd3fc' : '#ffe066'}; margin-top:2px;">${p.label}</div>
                        <div style="font-size:10px; color:#cbd5e1;">${p.iqd}</div>
                        <div class="yk-pkg-price-btn">${p.usd}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    function renderExchangeTab() {
        return `
            <div style="font-size:12px; color:#e0f2fe; text-align:center; margin-bottom:10px; font-weight:700;">
                بە یەک کلیک ئەڵماسەکانت بگۆڕە بۆ گۆڵد (١ ئەڵماس = ١٠٠ گۆڵد)
            </div>
            <div class="yk-pkg-grid">
                ${EXCHANGE_OFFERS.map(o => `
                    <div class="yk-pkg-card" onclick="YariWallet.quickExchange(${o.diamonds}, ${o.gold})">
                        ${o.tag ? `<div class="yk-pkg-tag tag-${o.tag}">${o.tag}</div>` : ''}
                        <div style="display:flex; justify-content:center; margin-bottom:4px;">
                            ${get3DGoldIconHTML(38)}
                        </div>
                        <div style="font-size:15.5px; font-weight:900; color:#ffe066;">+${o.goldLabel}</div>
                        <div style="font-size:10px; color:#cbd5e1;">گۆڵد</div>
                        <div class="yk-pkg-price-btn dia-cost">
                            ${get3DDiamondIconHTML(14)} ${formatCompactNumber(o.diamonds)}
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="yk-custom-ex-box">
                <div style="font-size:12px; font-weight:800; color:#ffe066;">یان بڕی ئەڵماس خۆت بنووسە:</div>
                <div class="yk-custom-ex-row">
                    <input type="number" id="ykCustomDiaInput" class="yk-input" style="margin-bottom:0; flex:1;" min="1" placeholder="ژمارەی ئەڵماس (نموونە: 250)">
                    <button class="yk-submit-btn" style="width:auto; padding:10px 16px; white-space:nowrap;" onclick="YariWallet.customExchange()">گۆڕینەوە</button>
                </div>
            </div>
        `;
    }

    function quickExchange(diaCost, goldOut) {
        if (exchangeDiamondsToGold(diaCost, goldOut)) {
            playCoinSfx();
            showWalletToast(`+${formatCompactNumber(goldOut)} گۆڵد زیادکرا بۆ جزدانەکەت ✅`);
        } else {
            showWalletToast('ئەڵماسی پێویستت نییە بۆ ئەم گۆڕینەوەیە!', true);
        }
    }

    function customExchange() {
        const inp = document.getElementById('ykCustomDiaInput');
        const val = Math.floor(Number(inp ? inp.value : 0));
        if (!val || val <= 0) {
            showWalletToast('تکایە ژمارەیەکی دروست بنووسە!', true);
            return;
        }
        const goldOut = val * EXCHANGE_RATE;
        if (exchangeDiamondsToGold(val, goldOut)) {
            playCoinSfx();
            if (inp) inp.value = '';
            showWalletToast(`+${formatCompactNumber(goldOut)} گۆڵد زیادکرا بۆ جزدانەکەت ✅`);
        } else {
            showWalletToast('ئەڵماسی پێویستت نییە!', true);
        }
    }

    function switchStoreTab(tab) {
        const btnEx = document.getElementById('yk-tab-exchange');
        const btnDia = document.getElementById('yk-tab-diamonds');
        const btnGold = document.getElementById('yk-tab-gold');
        const content = document.getElementById('yk-store-content');
        if (!content) return;

        if (btnEx) btnEx.classList.toggle('active', tab === 'exchange');
        if (btnDia) btnDia.classList.toggle('active', tab === 'diamonds');
        if (btnGold) btnGold.classList.toggle('active', tab === 'gold');

        if (tab === 'exchange') {
            content.innerHTML = renderExchangeTab();
        } else if (tab === 'gold') {
            content.innerHTML = renderGrid(GOLD_PACKAGES);
        } else {
            content.innerHTML = renderGrid(DIAMOND_PACKAGES);
        }
    }

    function startCheckout(pkgId) {
        selectedPkg = [...DIAMOND_PACKAGES, ...GOLD_PACKAGES].find(p => p.id === pkgId);
        if (!selectedPkg) return;

        document.getElementById('yk-store-step1').style.display = 'none';
        document.getElementById('yk-store-step2').style.display = 'block';

        const iconHtml = selectedPkg.type === 'diamonds' ? get3DDiamondIconHTML(28) : get3DGoldIconHTML(28);
        const unitName = selectedPkg.type === 'diamonds' ? 'ئەڵماس' : 'گۆڵد';
        document.getElementById('yk-selected-summary').innerHTML = `
            <div style="display:flex; align-items:center; gap:10px;">
                ${iconHtml}
                <div>
                    <div style="font-size:14.5px; font-weight:900; color:${selectedPkg.type === 'diamonds' ? '#7dd3fc' : '#ffe066'};">${selectedPkg.label} ${unitName}</div>
                    <div style="font-size:11px; color:#cbd5e1;">پاکێجی هەڵبژێردراو</div>
                </div>
            </div>
            <div style="text-align:left;">
                <div style="font-size:15px; font-weight:900; color:#4ade80;">${selectedPkg.usd}</div>
                <div style="font-size:10.5px; color:#fde68a;">${selectedPkg.iqd}</div>
            </div>
        `;
        selectPayMethod('card');
    }

    function selectPayMethod(method) {
        selectedMethod = method;
        ['card', 'wallet', 'code'].forEach(m => {
            const el = document.getElementById(`yk-m-${m}`);
            if (el) el.classList.toggle('active', m === method);
        });

        const area = document.getElementById('yk-pay-form-area');
        if (method === 'card') {
            area.innerHTML = `
                <input type="text" id="yk-card-num" class="yk-input" maxlength="19" placeholder="ژمارەی کارتی بانکی (16 ژمارە) - Visa / MasterCard">
                <input type="text" id="yk-card-name" class="yk-input" placeholder="ناوی خاوەن کارت">
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                    <input type="text" id="yk-card-exp" class="yk-input" maxlength="5" placeholder="بەسەرچوون (MM/YY)">
                    <input type="password" id="yk-card-cvv" class="yk-input" maxlength="4" placeholder="CVV (٣ ژمارە)">
                </div>
                <button class="yk-submit-btn" onclick="YariWallet.submitPayment()">🔒 پارەدان (${selectedPkg.usd})</button>
            `;
        } else if (method === 'wallet') {
            area.innerHTML = `
                <div style="background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.35); border-radius:12px; padding:10px; font-size:11.5px; line-height:1.6; margin-bottom:10px;">
                    بڕی <b>${selectedPkg.iqd}</b> بنێرە بۆ هەژماری <b>FIB</b> یان <b>QiCard</b>ـی ئەپەکە و ژمارەی مۆبایلەکەت یان کۆدی حەواڵەکە لێرە بنووسە:
                </div>
                <input type="text" id="yk-wallet-phone" class="yk-input" placeholder="ژمارەی مۆبایلی نێرەر یان کۆدی حەواڵە (Transaction ID)">
                <button class="yk-submit-btn" onclick="YariWallet.submitPayment()">ناردنی داواکاریی شەحنکردن 📲</button>
            `;
        } else {
            area.innerHTML = `
                <div style="font-size:11.5px; color:#d8b4fe; margin-bottom:8px;">کۆدی کارتی شەحنی «یاری کوردی» لێرە بنووسە:</div>
                <input type="text" id="yk-redeem-code" class="yk-input" placeholder="نموونە: YARI-2026-XXXX">
                <button class="yk-submit-btn" onclick="YariWallet.submitPayment()">چالاککردنی کۆد 🎟️</button>
            `;
        }
    }

    function submitPayment() {
        if (!selectedPkg) return;
        const uid = getActiveUid() || 'guest_' + Date.now();
        const playerName = localStorage.getItem('yk_player_name') || 'یاریزان';

        if (selectedMethod === 'card') {
            const num = (document.getElementById('yk-card-num').value || '').replace(/\s+/g, '');
            const exp = (document.getElementById('yk-card-exp').value || '').trim();
            const cvv = (document.getElementById('yk-card-cvv').value || '').trim();

            if (num.length < 16 || !exp || cvv.length < 3) {
                showWalletToast('تکایە زانیارییەکانی کارتی بانکی بە تەواوی بنووسە!', true);
                return;
            }
            if (window.firebase && firebase.apps.length) {
                firebase.database().ref('topup_requests').push({
                    uid, playerName, method: 'bank_card', cardLast4: num.slice(-4),
                    itemType: selectedPkg.type, amount: selectedPkg.amount, priceUsd: selectedPkg.usd,
                    status: 'pending_gateway', createdAt: Date.now()
                });
            }
            showWalletToast('داواکاریی پارەدان بە کارتی بانکی تۆمارکرا ✅');
            closeStore();
        } else if (selectedMethod === 'wallet') {
            const ref = (document.getElementById('yk-wallet-phone').value || '').trim();
            if (ref.length < 6) {
                showWalletToast('تکایە ژمارەی مۆبایل یان کۆدی حەواڵەکە بنووسە!', true);
                return;
            }
            if (window.firebase && firebase.apps.length) {
                firebase.database().ref('topup_requests').push({
                    uid, playerName, method: 'fib_qicard', reference: ref,
                    itemType: selectedPkg.type, amount: selectedPkg.amount, priceIqd: selectedPkg.iqd,
                    status: 'pending_admin', createdAt: Date.now()
                });
            }
            showWalletToast('داواکارییەکەت بۆ ئەدمین نێردرا ✅');
            closeStore();
        } else {
            const code = (document.getElementById('yk-redeem-code').value || '').trim().toUpperCase();
            if (!code) {
                showWalletToast('تکایە کۆدی کارتی شەحنەکە بنووسە!', true);
                return;
            }
            if (window.firebase && firebase.apps.length) {
                firebase.database().ref(`recharge_codes/${code}`).once('value', (snap) => {
                    const data = snap.val();
                    if (data && !data.used && (data.diamonds > 0 || data.gold > 0)) {
                        firebase.database().ref(`recharge_codes/${code}`).update({ used: true, usedBy: uid, usedAt: Date.now() });
                        if (data.diamonds) addDiamonds(data.diamonds);
                        if (data.gold) addGold(data.gold);
                        playCoinSfx();
                        showWalletToast('پیرۆزە! کارتەکە بە سەرکەوتوویی چالاک کرا ✅');
                        closeStore();
                    } else {
                        showWalletToast('ئەم کۆدە هەڵەیە یان پێشتر بەکارهێنراوە!', true);
                    }
                });
            } else {
                showWalletToast('ئەم کۆدە هەڵەیە یان پێشتر بەکارهێنراوە!', true);
            }
        }
    }

    const api = {
        getWallet,
        getBalance: getWallet,
        addGold,
        spendGold,
        addDiamonds,
        spendDiamonds,
        exchangeDiamondsToGold,
        quickExchange,
        customExchange,
        updateWalletUI,
        syncFromServer,
        formatCompactNumber,
        get3DGoldIconHTML,
        get3DDiamondIconHTML,
        openStore,
        closeStore,
        switchStoreTab,
        backToPackages,
        startCheckout,
        selectPayMethod,
        submitPayment
    };

    Object.defineProperties(api, {
        gold: { get: () => getWallet().gold, enumerable: true },
        diamonds: { get: () => getWallet().diamonds, enumerable: true }
    });

    api.recordDiamondSpend = recordDiamondSpend;
    window.YariWallet = api;

    window.addEventListener('yk-auth-ready', syncFromServer);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncFromServer);
    } else {
        syncFromServer();
    }
})();