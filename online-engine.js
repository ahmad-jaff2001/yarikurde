// ============================================================================
// YARI KURDI - ULTRA-STABLE 3D ONLINE ENGINE v2.0 (HEARTBEAT + AUTO-CLEANUP)
// ============================================================================

const firebaseConfig = {
    apiKey: "AIzaSyDt7to-7ofdESfV0U1NoQdOJBJ7NCMTroI",
    authDomain: "yarikurde.firebaseapp.com",
    databaseURL: "https://yarikurde-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "yarikurde",
    storageBucket: "yarikurde.firebasestorage.app",
    messagingSenderId: "990747008402",
    appId: "1:990747008402:web:433ecfb50feb8e923b354b",
    measurementId: "G-DY42TBSC0X"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const ykDB = firebase.database();
window.ykDB = ykDB;

window.YariOnline = (function () {
    let currentRoomRef = null;
    let currentGame = null;
    let currentCode = null;
    let mySeat = 0;
    let isHost = false;
    let stateListener = null;
    let roomListener = null;
    let lobbyCallbacks = null;
    let matchStarted = false;
    let reelNameTimer = null;
    let cancelSearchFlag = false;
    let heartbeatInterval = null;
    let disconnectCheckInterval = null;
    let opponentForfeitFired = false;

    const SCROLL_NAMES = [
        'کوردۆ', 'شێرکۆ', 'ئاریان', 'ژیار', 'ڕێبین', 'کاروان',
        'سۆران', 'هەڵۆ', 'دانا', 'هێمن', 'باران', 'شاد', 'زانا', 'ڕامان'
    ];

    const SCROLL_AVATARS = [
        { bg: 'linear-gradient(135deg,#f59e0b,#b45309)', icon: 'fa-crown', color: '#fffbeb' },
        { bg: 'linear-gradient(135deg,#0ea5e9,#1d4ed8)', icon: 'fa-bolt', color: '#e0f2fe' },
        { bg: 'linear-gradient(135deg,#ec4899,#9d174d)', icon: 'fa-fire', color: '#fce7f3' },
        { bg: 'linear-gradient(135deg,#10b981,#047857)', icon: 'fa-shield-halved', color: '#d1fae5' },
        { bg: 'linear-gradient(135deg,#8b5cf6,#4c1d95)', icon: 'fa-chess-knight', color: '#ede9fe' },
        { bg: 'linear-gradient(135deg,#ef4444,#991b1b)', icon: 'fa-dragon', color: '#fee2e2' }
    ];

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = String(str || '');
        return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function playMatchFoundSfx() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            if (window.YariSound && !YariSound.sfxOn()) return;
            const ctx = (window.YariSound && YariSound.ctx()) || new AudioCtx();
            const now = ctx.currentTime;
            [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + i * 0.06);
                gain.gain.setValueAtTime(0.18, now + i * 0.06);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.22);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + i * 0.06);
                osc.stop(now + i * 0.06 + 0.24);
            });
        } catch (e) {}
    }

    function getPlayer() {
        let uid = localStorage.getItem('yk_player_uid');
        if (!uid) {
            uid = 'yk_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);
            localStorage.setItem('yk_player_uid', uid);
        }
        return {
            uid: uid,
            name: localStorage.getItem('yk_player_name') || 'یاریزان',
            avatar: localStorage.getItem('yk_player_avatar') || 'images.png/controller.png'
        };
    }

    // کاتی سێرڤەر: کاتژمێری مۆبایلەکان جیاوازن، بۆیە بۆ زیندووبوونی ژوورەکان کاتی Firebase بەکاردێت
    let serverOffset = 0;
    try { ykDB.ref('.info/serverTimeOffset').on('value', (s) => { serverOffset = Number(s.val()) || 0; }); } catch (e) {}
    const serverNow = () => Date.now() + serverOffset;
    const TS = () => (firebase.database && firebase.database.ServerValue ? firebase.database.ServerValue.TIMESTAMP : Date.now());
    let lobbyBeat = null;
    let rescanTimer = null;
    let botTimer = null;
    let switching = false;

    function stopHeartbeatLoops() {
        clearInterval(heartbeatInterval);
        clearInterval(disconnectCheckInterval);
        heartbeatInterval = null;
        disconnectCheckInterval = null;
        opponentForfeitFired = false;
    }
    function stopLobbyLoops() {
        clearInterval(lobbyBeat);
        clearInterval(rescanTimer);
        clearTimeout(botTimer);
        lobbyBeat = null;
        rescanTimer = null;
        botTimer = null;
    }

    // ترپەی زیندوو (Heartbeat): هەموو ٣ چرکە جارێک نیشانەی زیندووبوون دەنێرێت و دەرچوونی ڕکابەر دەپشکنێت.
    // بەراوردی کاتژمێری دوو ئامێر ناکرێت (لەوانەیە چەند خولەک جیاواز بن)؛ تەنها سەیر دەکرێت ئایا
    // نیشانەی ڕکابەر نوێ دەبێتەوە یان نا
    function startHeartbeatMonitor(onOpponentLeft) {
        stopHeartbeatLoops();
        if (!currentRoomRef) return;
        const me = getPlayer();
        const seen = {};

        const beat = () => {
            if (!currentRoomRef) return;
            currentRoomRef.child(`players/${me.uid}`).update({ online: true, lastSeen: TS() }).catch(() => {});
        };
        beat();
        heartbeatInterval = setInterval(beat, 3000);

        disconnectCheckInterval = setInterval(async () => {
            if (!currentRoomRef || !matchStarted || opponentForfeitFired) return;
            try {
                const snap = await currentRoomRef.child('players').once('value');
                const now = Date.now();
                const opponents = Object.values(snap.val() || {}).filter((p) => p && p.uid !== me.uid);
                if (!opponents.length) return;
                const active = opponents.filter((p) => {
                    const rec = seen[p.uid] || (seen[p.uid] = { v: p.lastSeen, at: now });
                    if (rec.v !== p.lastSeen) { rec.v = p.lastSeen; rec.at = now; }
                    return p.online !== false && now - rec.at < 15000;
                });
                if (active.length === 0) {
                    opponentForfeitFired = true;
                    stopHeartbeatLoops();
                    if (typeof onOpponentLeft === 'function') onOpponentLeft(opponents[0]);
                }
            } catch (e) {}
        }, 3500);
    }

    async function leaveRoom() {
        stopHeartbeatLoops();
        // تەنها ترپەی ژوورەکە دەوەستێت؛ کاتژمێرەکانی لۆبی (گەڕانەوە و دوگمەی بۆت) هی پەنجەرەکەن
        // و تەنها بە داخستنی لۆبی یان دەستپێکردنی یاری دەوەستن (پێشتر createRoom/joinRoom دەیانکوشتن)
        clearInterval(lobbyBeat);
        lobbyBeat = null;

        if (currentRoomRef) {
            const refToClean = currentRoomRef;
            if (roomListener) refToClean.off('value', roomListener);
            if (stateListener) refToClean.child('state').off('value', stateListener);
            const me = getPlayer();
            currentRoomRef = null;
            roomListener = null;
            stateListener = null;

            try {
                const snap = await refToClean.once('value');
                if (snap.exists()) {
                    const room = snap.val();
                    const pMap = room.players || {};
                    const othersOnline = Object.values(pMap).filter(p => p && p.uid !== me.uid && p.online !== false);

                    // ئەگەر هیچ کەسێکی تر لە ژوورەکە نەمابوو، تەواوی ژوورەکە دەسڕێتەوە تا ژووری مردوو دروست نەبێت
                    // (ژووری تایبەت لە ڕێگەی lobby ـەوە دەست پێناکات، بۆیە status یش دەپشکنرێت نەک تەنها matchStarted)
                    const started = matchStarted || room.status === 'playing' || room.status === 'over';
                    if (othersOnline.length === 0 || (!started && room.hostId === me.uid)) {
                        refToClean.onDisconnect().cancel();
                        await refToClean.remove();
                    } else if (!started) {
                        // ژوورێکی چاوەڕوان کە خاوەنی کەسێکی ترە: تەنها خۆم لێی دەردەچم و کورسییەکە بەتاڵ دەبێتەوە
                        refToClean.child(`players/${me.uid}`).onDisconnect().cancel();
                        await refToClean.child(`players/${me.uid}`).remove();
                    } else {
                        await refToClean.child(`players/${me.uid}/online`).set(false);
                    }
                }
            } catch (e) {}
        }

        currentRoomRef = null;
        currentCode = null;
        roomListener = null;
        stateListener = null;
        matchStarted = false;
    }

    async function createRoom(gameType, maxPlayers = 2, initialState = {}) {
        await leaveRoom();
        const me = getPlayer();
        let code = '';
        let exists = true;

        while (exists) {
            code = Math.floor(100000 + Math.random() * 900000).toString();
            const snap = await ykDB.ref(`rooms/${gameType}/${code}`).once('value');
            exists = snap.exists();
        }

        currentGame = gameType;
        currentCode = code;
        isHost = true;
        mySeat = 0;
        matchStarted = false;
        currentRoomRef = ykDB.ref(`rooms/${gameType}/${code}`);

        const now = Date.now();
        const roomData = {
            code: code,
            game: gameType,
            status: 'waiting',
            maxPlayers: maxPlayers,
            hostId: me.uid,
            createdAt: TS(),
            bornAt: TS(),
            players: {
                [me.uid]: {
                    uid: me.uid,
                    name: me.name,
                    avatar: me.avatar,
                    seat: 0,
                    online: true,
                    joinedAt: now,
                    lastSeen: TS()
                }
            },
            state: initialState
        };

        await currentRoomRef.set(roomData);
        currentRoomRef.onDisconnect().remove();
        return { code, seat: 0, isHost: true };
    }

    async function joinRoom(gameType, code) {
        await leaveRoom();
        const cleanCode = String(code || '').trim();
        const ref = ykDB.ref(`rooms/${gameType}/${cleanCode}`);
        const me = getPlayer();
        const now = Date.now();

        let joinError = null;
        let assignedSeat = 0;
        let hostFlag = false;

        // بەکارهێنانی Transaction تا دوو یاریزان لە یەک چرکەدا نەچنە سەر هەمان کورسی.
        // تێبینی: Firebase یەکەم جار null دەنێرێت ئەگەر ژوورەکە لە بیرگەی ناوخۆدا نەبێت؛ پێشتر ئەمە
        // وەک «ژوورەکە نەدۆزرایەوە» دادەنرا و یاریزان ژووری خۆی دروست دەکرد لە جیاتی چوونە ژوورەوە
        const res = await ref.transaction((room) => {
            joinError = null;
            if (room === null || room === undefined) return null;
            if (room.status !== 'waiting') {
                joinError = 'ئەم یارییە پێشتر دەستی پێکردووە!';
                return;
            }

            if (!room.players) room.players = {};
            const playersList = Object.values(room.players);
            const takenSeats = playersList.map(p => p.seat);

            if (room.players[me.uid]) {
                assignedSeat = room.players[me.uid].seat;
            } else {
                if (playersList.length >= (room.maxPlayers || 2)) {
                    joinError = 'ئەم ژوورە پڕ بووەتەوە!';
                    return;
                }
                assignedSeat = 0;
                while (takenSeats.includes(assignedSeat)) {
                    assignedSeat++;
                }
            }

            hostFlag = (room.hostId === me.uid);
            room.players[me.uid] = {
                uid: me.uid,
                name: me.name,
                avatar: me.avatar,
                seat: assignedSeat,
                online: true,
                joinedAt: now,
                lastSeen: now
            };
            return room;
        });

        if (!res || !res.snapshot || !res.snapshot.exists()) {
            throw new Error('ژوورەکە نەدۆزرایەوە!');
        }
        if (joinError || res.committed === false) {
            throw new Error(joinError || 'چوونە ژوورەوە سەرکەوتوو نەبوو!');
        }

        currentGame = gameType;
        currentCode = cleanCode;
        isHost = hostFlag;
        mySeat = assignedSeat;
        matchStarted = false;
        currentRoomRef = ref;

        ref.child(`players/${me.uid}/lastSeen`).set(TS()).catch(() => {});
        ref.child(`players/${me.uid}/online`).onDisconnect().set(false);
        return { code: cleanCode, seat: mySeat, isHost };
    }

    // ئایا ژوورێکی چاوەڕوان هێشتا خاوەنێکی زیندووی هەیە؟ (کۆتا نیشانەی زیندووبوون بە کاتی سێرڤەر)
    function roomAge(r, now) {
        const list = Object.values(r.players || {}).filter(Boolean);
        let newest = 0;
        list.forEach((p) => { if (p.online !== false) newest = Math.max(newest, Number(p.lastSeen) || 0); });
        newest = Math.max(newest, Number(r.createdAt) || 0);
        return now - newest;
    }
    function joinable(r, me, maxPlayers, accept) {
        if (!r || !r.players || r.status !== 'waiting' || r.players[me.uid] || r.hostId === me.uid) return false;
        const max = Number(r.maxPlayers) || 2;
        if (max !== Number(maxPlayers)) return false;
        if (Object.values(r.players).filter(Boolean).length >= max) return false;
        if (accept) { try { if (!accept(r)) return false; } catch (e) { return false; } }
        return true;
    }

    async function quickMatch(gameType, maxPlayers = 2, initialState = {}, accept = null) {
        const me = getPlayer();
        const snap = await ykDB.ref(`rooms/${gameType}`).orderByChild('status').equalTo('waiting').once('value');
        const now = serverNow();
        let target = null;
        const staleDeletes = {};

        if (snap.exists()) {
            snap.forEach(child => {
                const r = child.val();
                if (!r || !r.players) {
                    staleDeletes[child.key] = null;
                    return;
                }
                const age = roomAge(r, now);
                // ژووری مردوو (هیچ نیشانەیەک بۆ ماوەی ٩٠ چرکە) دەسڕێتەوە
                if (age > 90000) {
                    staleDeletes[child.key] = null;
                    return;
                }
                // لەوانەیە خاوەنەکەی تەنها مۆبایلەکەی بۆ چەند چرکەیەک لە پشتەوە بووبێت: بەکاری ناهێنین بەڵام نایسڕینەوە
                if (age > 30000) return;
                if (!joinable(r, me, maxPlayers, accept)) return;
                // کۆنترین ژوور یەکەم جار پڕ دەکرێتەوە (ئەوەی زیاتر چاوەڕێی کردووە)
                const born = Number(r.bornAt || r.createdAt) || 0;
                if (!target || born < target.born) target = { code: child.key, born };
            });
        }

        if (Object.keys(staleDeletes).length > 0) {
            ykDB.ref(`rooms/${gameType}`).update(staleDeletes).catch(() => {});
        }

        if (target) {
            try {
                return await joinRoom(gameType, target.code);
            } catch (e) {}
        }
        return await createRoom(gameType, maxPlayers, initialState);
    }


    async function startMatch(initialState = null) {
        if (!currentRoomRef || !isHost) return;
        currentRoomRef.onDisconnect().cancel();
        const me = getPlayer();
        currentRoomRef.child(`players/${me.uid}/online`).onDisconnect().set(false);

        const updates = { status: 'playing', startedAt: Date.now() };
        if (initialState) updates.state = initialState;
        await currentRoomRef.update(updates);
    }

    async function updateState(newState) {
        if (!currentRoomRef) return;
        await currentRoomRef.child('state').update(newState);
    }

    async function setState(fullState) {
        if (!currentRoomRef) return;
        await currentRoomRef.child('state').set(fullState);
    }

    function onStateChange(callback) {
        if (!currentRoomRef) return;
        if (stateListener) currentRoomRef.child('state').off('value', stateListener);
        stateListener = currentRoomRef.child('state').on('value', snap => {
            if (snap.exists()) callback(snap.val());
        });
    }

    async function submitScore(gameType, score) {
        const me = getPlayer();
        const ref = ykDB.ref(`leaderboard/${gameType}/${me.uid}`);
        const snap = await ref.once('value');
        const oldScore = snap.exists() ? (snap.val().score || 0) : 0;
        if (score > oldScore) {
            await ref.set({
                name: me.name,
                avatar: me.avatar,
                score: score,
                updatedAt: firebase.database.ServerValue.TIMESTAMP
            });
        }
    }

    function injectLobbyStyles() {
        if (document.getElementById('yk-online-styles')) return;
        const style = document.createElement('style');
        style.id = 'yk-online-styles';
        style.textContent = `
            .yk-mm-backdrop {
                position: fixed;
                inset: 0;
                z-index: 999998;
                background:
                    radial-gradient(circle at 50% 22%, rgba(56, 189, 248, 0.28) 0%, transparent 55%),
                    radial-gradient(circle at 50% 82%, rgba(139, 92, 246, 0.24) 0%, transparent 60%),
                    linear-gradient(180deg, #0b2466 0%, #061238 55%, #030716 100%);
                backdrop-filter: blur(14px);
                -webkit-backdrop-filter: blur(14px);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 20px;
                gap: 22px;
                font-family: 'Vazirmatn', sans-serif;
                direction: rtl;
                color: #ffffff;
                animation: ykMmFadeIn 0.24s ease-out;
            }
            @keyframes ykMmFadeIn {
                from { opacity: 0; transform: scale(1.03); }
                to   { opacity: 1; transform: scale(1); }
            }
            .yk-mm-header-pill {
                background: linear-gradient(180deg, rgba(18, 28, 72, 0.94), rgba(8, 14, 42, 0.96));
                border: 2px solid #ffd000;
                border-bottom: 4px solid #b45309;
                border-radius: 999px;
                padding: 9px 24px;
                display: flex;
                align-items: center;
                gap: 9px;
                font-size: 16px;
                font-weight: 900;
                color: #ffe680;
                box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65), 0 0 22px rgba(255, 184, 0, 0.32);
            }
            .yk-mm-stage-2p {
                width: 100%;
                max-width: 400px;
                display: grid;
                grid-template-columns: 1fr auto 1fr;
                align-items: center;
                gap: 12px;
            }
            .yk-mm-stage-4p {
                width: 100%;
                max-width: 380px;
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 14px;
            }
            .yk-mm-card {
                position: relative;
                background: linear-gradient(180deg, rgba(30, 58, 138, 0.72) 0%, rgba(10, 20, 58, 0.94) 100%);
                border: 2px solid rgba(125, 211, 252, 0.5);
                border-bottom: 5px solid #040d29;
                border-radius: 26px;
                padding: 18px 10px 15px;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 10px;
                box-shadow:
                    0 18px 36px rgba(0, 0, 0, 0.72),
                    inset 0 2px 6px rgba(255, 255, 255, 0.25);
                transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.25s ease, box-shadow 0.25s ease;
            }
            .yk-mm-card.found {
                border-color: #fde047;
                border-bottom-color: #b45309;
                transform: scale(1.04);
                box-shadow:
                    0 0 32px rgba(250, 204, 21, 0.55),
                    0 18px 38px rgba(0, 0, 0, 0.78),
                    inset 0 2px 8px rgba(255, 255, 255, 0.45);
            }
            .yk-mm-av-frame {
                position: relative;
                width: 90px;
                height: 90px;
                border-radius: 50%;
                border: 3.5px solid #fde047;
                overflow: hidden;
                background: #071230;
                box-shadow: 0 0 24px rgba(250, 204, 21, 0.5), inset 0 0 14px rgba(0, 0, 0, 0.85);
            }
            .yk-mm-av-frame img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: block;
            }
            .yk-mm-reel {
                display: flex;
                flex-direction: column;
                width: 100%;
                will-change: transform;
            }
            .yk-mm-reel.spinning {
                animation: ykSlotScroll 0.46s linear infinite;
                filter: blur(0.6px);
            }
            .yk-mm-reel-cell {
                width: 90px;
                height: 90px;
                flex-shrink: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 36px;
            }
            .yk-mm-reel-cell img {
                width: 100%;
                height: 100%;
                object-fit: cover;
            }
            @keyframes ykSlotScroll {
                0%   { transform: translateY(0); }
                100% { transform: translateY(-540px); }
            }
            .yk-mm-name {
                font-size: 14px;
                font-weight: 900;
                color: #ffffff;
                max-width: 126px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                text-align: center;
                text-shadow: 0 2px 6px rgba(0, 0, 0, 0.85);
            }
            .yk-mm-tag {
                font-size: 10.5px;
                font-weight: 800;
                padding: 2px 10px;
                border-radius: 999px;
                background: rgba(16, 185, 129, 0.2);
                border: 1px solid rgba(52, 211, 153, 0.5);
                color: #6ee7b7;
            }
            .yk-mm-tag.searching {
                background: rgba(56, 189, 248, 0.16);
                border-color: rgba(125, 211, 252, 0.45);
                color: #bae6fd;
            }
            .yk-mm-vs {
                width: 58px;
                height: 58px;
                border-radius: 50%;
                background: linear-gradient(180deg, #fff37a 0%, #f59e0b 55%, #b45309 100%);
                border: 3px solid #fef9c3;
                color: #451a03;
                font-size: 21px;
                font-weight: 900;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 0 30px rgba(251, 191, 36, 0.85), 0 10px 20px rgba(0, 0, 0, 0.72);
                animation: ykVsPulse 0.9s ease-in-out infinite alternate;
            }
            @keyframes ykVsPulse {
                from { transform: scale(1); }
                to   { transform: scale(1.12); }
            }
            .yk-mm-status {
                font-size: 15.5px;
                font-weight: 900;
                color: #e0f2fe;
                text-align: center;
                text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85);
                min-height: 24px;
            }
            .yk-mm-actions {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 12px;
                flex-wrap: wrap;
            }
            .yk-mm-btn-cancel {
                background: linear-gradient(180deg, #ef4444 0%, #b91c1c 100%);
                border: 2px solid #fca5a5;
                border-bottom: 5px solid #7f1d1d;
                color: #ffffff;
                font-family: 'Vazirmatn', sans-serif;
                font-size: 15px;
                font-weight: 900;
                padding: 11px 34px;
                border-radius: 999px;
                cursor: pointer;
                box-shadow: 0 10px 24px rgba(0, 0, 0, 0.65), inset 0 2px 3px rgba(255, 255, 255, 0.35);
                transition: transform 0.14s ease;
            }
            .yk-mm-btn-cancel:active {
                transform: translateY(3px) scale(0.96);
                border-bottom-width: 2px;
            }
.yk-mm-btn-bot { background: linear-gradient(180deg, #a5b4fc 0%, #6366f1 100%) !important; border-color: #e0e7ff !important; border-bottom-color: #312e81 !important; color: #fff !important; box-shadow: 0 10px 24px rgba(99, 102, 241, 0.45) !important; }
            .yk-mm-btn-start {
                background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%);
                border: 2px solid #bbf7d0;
                border-bottom: 5px solid #14532d;
                color: #052e16;
                font-family: 'Vazirmatn', sans-serif;
                font-size: 15px;
                font-weight: 900;
                padding: 11px 28px;
                border-radius: 999px;
                cursor: pointer;
                box-shadow: 0 10px 24px rgba(22, 163, 74, 0.45), inset 0 2px 4px rgba(255, 255, 255, 0.55);
                display: none;
            }
        `;
        document.head.appendChild(style);
    }

    function buildReelMarkup() {
        const items = [...SCROLL_AVATARS, ...SCROLL_AVATARS.slice(0, 2)];
        return items.map(av => `
            <div class="yk-mm-reel-cell" style="background:${av.bg}; color:${av.color};">
                <i class="fa-solid ${av.icon}"></i>
            </div>
        `).join('');
    }

    function closeLobby() {
        clearInterval(reelNameTimer);
        clearInterval(rescanTimer);
        clearTimeout(botTimer);
        rescanTimer = null;
        botTimer = null;
        const modal = document.getElementById('ykOnlineModal');
        if (modal) modal.remove();
    }

    function setLobbyStatus(text) {
        const st = document.getElementById('ykMmStatus');
        if (st) st.textContent = text;
    }

    // گەڕان: ژوورێکی گونجاو دەدۆزێتەوە یان دروستی دەکات، پاشان چاودێری دەکات
    async function lobbySearch() {
        const cb = lobbyCallbacks;
        if (!cb) return;
        try {
            const res = await quickMatch(cb.gameType, cb.maxPlayers, cb.initialState, cb.accept);
            if (cancelSearchFlag || lobbyCallbacks !== cb) {
                await leaveRoom();
                return;
            }
            watchMatchmakingRoom(res.code, cb.maxPlayers);
        } catch (err) {
            setLobbyStatus('⚠️ کێشەیەک لە پەیوەندیی سێرڤەر ڕوویدا، دووبارە هەوڵبدەرەوە.');
            if (!cancelSearchFlag) setTimeout(() => { if (!cancelSearchFlag && lobbyCallbacks === cb && !currentRoomRef) lobbySearch(); }, 4000);
        }
    }

    // ئەگەر دوو کەس لە هەمان کاتدا گەڕان و هەریەکەیان ژووری خۆی دروست کرد، ژوورە نوێترەکە
    // دەچێتە ناو ژوورە کۆنترەکە (پێشتر هەردووکیان بۆ هەمیشە چاوەڕێی یەکتر دەمانەوە)
    async function rescanForOlderRoom() {
        const cb = lobbyCallbacks;
        if (!cb || !currentRoomRef || matchStarted || cancelSearchFlag || !isHost || switching) return;
        const me = getPlayer();
        const myCode = currentCode;
        try {
            const mineSnap = await currentRoomRef.once('value');
            const mine = mineSnap.val();
            if (!mine || mine.status !== 'waiting' || Object.keys(mine.players || {}).length > 1) return;
            const myBorn = Number(mine.bornAt || mine.createdAt) || 0;
            const snap = await ykDB.ref(`rooms/${cb.gameType}`).orderByChild('status').equalTo('waiting').once('value');
            const now = serverNow();
            let best = null;
            snap.forEach((ch) => {
                const r = ch.val();
                if (!r || ch.key === myCode) return;
                if (roomAge(r, now) > 20000 || !joinable(r, me, cb.maxPlayers, cb.accept)) return;
                const born = Number(r.bornAt || r.createdAt) || 0;
                const older = born < myBorn || (born === myBorn && ch.key < myCode);
                if (older && (!best || born < best.born)) best = { code: ch.key, born };
            });
            if (!best || matchStarted || cancelSearchFlag || lobbyCallbacks !== cb || currentCode !== myCode) return;
            switching = true;
            await leaveRoom();
            try {
                await joinRoom(cb.gameType, best.code);
                if (cancelSearchFlag || lobbyCallbacks !== cb) { await leaveRoom(); return; }
                watchMatchmakingRoom(best.code, cb.maxPlayers);
            } catch (e) {
                await lobbySearch();
            }
        } catch (e) {
        } finally {
            switching = false;
        }
    }

    async function openLobby({ gameType, gameTitle, maxPlayers = 2, initialState = {}, onGameStart, onCancel, onOpponentLeft, accept = null, botAfter = 0, botLabel = 'یاری لەگەڵ بۆت', botIcon = '🤖', onBot = null }) {
        injectLobbyStyles();
        cancelSearchFlag = false;
        stopLobbyLoops();
        lobbyCallbacks = { gameType, gameTitle, maxPlayers, initialState, onGameStart, onCancel, onOpponentLeft, accept, onBot };

        closeLobby();

        const me = getPlayer();
        const is4P = Number(maxPlayers) > 2;
        const modal = document.createElement('div');
        modal.id = 'ykOnlineModal';
        modal.className = 'yk-mm-backdrop';
        const botBtn = typeof onBot === 'function' ? `<button class="yk-mm-btn-start yk-mm-btn-bot" id="ykMmBotBtn">${escapeHtml(botIcon)} ${escapeHtml(botLabel)}</button>` : '';

        if (!is4P) {
            modal.innerHTML = `
                <div class="yk-mm-header-pill">
                    <i class="fa-solid fa-crown" style="color:#ffd000;"></i>
                    <span>${escapeHtml(gameTitle || 'یاری ئۆنڵاین')}</span>
                </div>

                <div class="yk-mm-stage-2p">
                    <div class="yk-mm-card found">
                        <div class="yk-mm-av-frame">
                            <img src="${escapeHtml(me.avatar)}" onerror="this.src='images.png/controller.png'" alt="">
                        </div>
                        <div class="yk-mm-name">${escapeHtml(me.name)}</div>
                        <span class="yk-mm-tag">ئامادەیت</span>
                    </div>

                    <div class="yk-mm-vs">VS</div>

                    <div class="yk-mm-card" id="ykMmOppCard">
                        <div class="yk-mm-av-frame">
                            <div class="yk-mm-reel spinning" id="ykMmOppReel">${buildReelMarkup()}</div>
                        </div>
                        <div class="yk-mm-name" id="ykMmOppName">دەگەڕێت...</div>
                        <span class="yk-mm-tag searching" id="ykMmOppTag">گەڕان...</span>
                    </div>
                </div>

                <div class="yk-mm-status" id="ykMmStatus">🔍 بەدوای ڕکابەرێکی ئۆنڵایندا دەگەڕێت...</div>

                <div class="yk-mm-actions">
                    ${botBtn}
                    <button class="yk-mm-btn-cancel" id="ykMmCancelBtn">هەڵوەشاندنەوە ✖</button>
                </div>
            `;
        } else {
            let slotsHtml = `
                <div class="yk-mm-card found">
                    <div class="yk-mm-av-frame">
                        <img src="${escapeHtml(me.avatar)}" onerror="this.src='images.png/controller.png'" alt="">
                    </div>
                    <div class="yk-mm-name">${escapeHtml(me.name)}</div>
                    <span class="yk-mm-tag">ئامادەیت</span>
                </div>
            `;
            for (let i = 1; i < maxPlayers; i++) {
                slotsHtml += `
                    <div class="yk-mm-card" id="ykMmSlotCard_${i}">
                        <div class="yk-mm-av-frame">
                            <div class="yk-mm-reel spinning" id="ykMmSlotReel_${i}">${buildReelMarkup()}</div>
                        </div>
                        <div class="yk-mm-name" id="ykMmSlotName_${i}">دەگەڕێت...</div>
                        <span class="yk-mm-tag searching" id="ykMmSlotTag_${i}">گەڕان...</span>
                    </div>
                `;
            }

            modal.innerHTML = `
                <div class="yk-mm-header-pill">
                    <i class="fa-solid fa-crown" style="color:#ffd000;"></i>
                    <span>${escapeHtml(gameTitle || 'یاری ئۆنڵاین')} (${maxPlayers} یاریزان)</span>
                </div>

                <div class="yk-mm-stage-4p">${slotsHtml}</div>

                <div class="yk-mm-status" id="ykMmStatus">🔍 بەدوای یاریزاناندا دەگەڕێت (1 / ${maxPlayers})...</div>

                <div class="yk-mm-actions">
                    <button class="yk-mm-btn-start" id="ykMmStartNowBtn">▶ دەستپێکردن ئێستا</button>
                    ${botBtn}
                    <button class="yk-mm-btn-cancel" id="ykMmCancelBtn">هەڵوەشاندنەوە ✖</button>
                </div>
            `;
        }

        document.body.appendChild(modal);

        let tick = 0;
        clearInterval(reelNameTimer);
        reelNameTimer = setInterval(() => {
            tick++;
            if (!is4P) {
                const nm = document.getElementById('ykMmOppName');
                const reel = document.getElementById('ykMmOppReel');
                if (nm && reel && reel.classList.contains('spinning')) {
                    nm.textContent = SCROLL_NAMES[tick % SCROLL_NAMES.length];
                }
            } else {
                for (let i = 1; i < maxPlayers; i++) {
                    const nm = document.getElementById(`ykMmSlotName_${i}`);
                    const reel = document.getElementById(`ykMmSlotReel_${i}`);
                    if (nm && reel && reel.classList.contains('spinning')) {
                        nm.textContent = SCROLL_NAMES[(tick + i * 3) % SCROLL_NAMES.length];
                    }
                }
            }
        }, 95);

        document.getElementById('ykMmCancelBtn').onclick = async () => {
            cancelSearchFlag = true;
            await leaveRoom();
            closeLobby();
            if (typeof onCancel === 'function') {
                onCancel();
            } else {
                const ludoLobby = document.getElementById('ludoVisualModeScreen');
                if (ludoLobby) ludoLobby.classList.remove('hidden-screen');
            }
        };

        const startBtn = document.getElementById('ykMmStartNowBtn');
        if (startBtn) {
            startBtn.onclick = () => startMatch();
        }

        // ئەگەر ماوەیەک کەس نەدۆزرایەوە، دەتوانێت لەگەڵ بۆت یاری بکات
        const bb = document.getElementById('ykMmBotBtn');
        if (bb) {
            bb.onclick = async () => {
                cancelSearchFlag = true;
                await leaveRoom();
                closeLobby();
                onBot();
            };
            if (botAfter > 0) {
                botTimer = setTimeout(() => {
                    if (!matchStarted && !cancelSearchFlag && document.getElementById('ykMmBotBtn')) {
                        document.getElementById('ykMmBotBtn').style.display = 'inline-block';
                        setLobbyStatus(`⏳ کەس نەدۆزرایەوە — چاوەڕێ بکە یان ${botLabel}`);
                    }
                }, botAfter * 1000);
            }
        }

        await lobbySearch();
        clearInterval(rescanTimer);
        rescanTimer = setInterval(rescanForOlderRoom, 4000);
    }

    function watchMatchmakingRoom(code, maxPlayers) {
        if (!currentRoomRef) return;
        const me = getPlayer();
        const is4P = Number(maxPlayers) > 2;
        const myRef = currentRoomRef;
        if (roomListener) myRef.off('value', roomListener);

        // ترپەی زیندوو لە کاتی چاوەڕوانیدا: پێشتر ژوورێک کە زیاتر لە ٤٥ چرکە چاوەڕێی کردبوو
        // لەلایەن گەڕانی کەسێکی ترەوە بە مردوو دادەنرا و دەسڕایەوە
        clearInterval(lobbyBeat);
        const lobbyPing = () => {
            if (currentRoomRef !== myRef || matchStarted) return;
            const up = { [`players/${me.uid}/lastSeen`]: TS(), [`players/${me.uid}/online`]: true };
            if (isHost) up.createdAt = TS();
            myRef.update(up).catch(() => {});
        };
        lobbyBeat = setInterval(lobbyPing, 5000);

        const listener = myRef.on('value', snap => {
            if (currentRoomRef !== myRef) return;
            if (!snap.exists()) {
                if (!matchStarted && !cancelSearchFlag && !switching) {
                    // ژوورەکە سڕایەوە (خاوەنەکەی ڕۆیشت یان مۆبایلەکەی لە پشتەوە بوو): دووبارە دەگەڕێین
                    myRef.off('value', listener);
                    clearInterval(lobbyBeat);
                    currentRoomRef = null;
                    roomListener = null;
                    currentCode = null;
                    setLobbyStatus('🔍 دووبارە دەگەڕێت...');
                    lobbySearch();
                }
                return;
            }

            const room = snap.val();
            const players = Object.values(room.players || {}).filter(Boolean).sort((a, b) => a.seat - b.seat);
            const opponents = players.filter(p => p.uid !== me.uid);
            const statusEl = document.getElementById('ykMmStatus');

            if (!is4P) {
                const opp = opponents[0];
                const oppCard = document.getElementById('ykMmOppCard');
                const oppReel = document.getElementById('ykMmOppReel');
                const oppName = document.getElementById('ykMmOppName');
                const oppTag = document.getElementById('ykMmOppTag');
                if (opp) {
                    if (oppCard) oppCard.classList.add('found');
                    if (oppReel && oppReel.classList.contains('spinning')) {
                        oppReel.classList.remove('spinning');
                        oppReel.innerHTML = `<div class="yk-mm-reel-cell"><img src="${escapeHtml(opp.avatar || 'images.png/controller.png')}" onerror="this.src='images.png/controller.png'" alt=""></div>`;
                    }
                    if (oppName) oppName.textContent = opp.name || 'ڕکابەر';
                    if (oppTag) {
                        oppTag.classList.remove('searching');
                        oppTag.textContent = 'دۆزرایەوە';
                    }
                } else if (oppReel && !oppReel.classList.contains('spinning')) {
                    // ڕکابەرەکە پێش دەستپێکردن ڕۆیشت
                    oppReel.classList.add('spinning');
                    oppReel.innerHTML = buildReelMarkup();
                    if (oppCard) oppCard.classList.remove('found');
                    if (oppTag) { oppTag.classList.add('searching'); oppTag.textContent = 'گەڕان...'; }
                }
            } else {
                for (let i = 1; i < maxPlayers; i++) {
                    const opp = opponents[i - 1];
                    const card = document.getElementById(`ykMmSlotCard_${i}`);
                    const reel = document.getElementById(`ykMmSlotReel_${i}`);
                    const nameEl = document.getElementById(`ykMmSlotName_${i}`);
                    const tagEl = document.getElementById(`ykMmSlotTag_${i}`);

                    if (opp) {
                        if (card) card.classList.add('found');
                        if (reel) {
                            reel.classList.remove('spinning');
                            reel.innerHTML = `<div class="yk-mm-reel-cell"><img src="${escapeHtml(opp.avatar || 'images.png/controller.png')}" onerror="this.src='images.png/controller.png'" alt=""></div>`;
                        }
                        if (nameEl) nameEl.textContent = opp.name || 'یاریزان';
                        if (tagEl) {
                            tagEl.classList.remove('searching');
                            tagEl.textContent = 'ئامادەیە';
                        }
                    }
                }

                if (statusEl && room.status === 'waiting') {
                    statusEl.textContent = `🔍 بەدوای یاریزاناندا دەگەڕێت (${players.length} / ${maxPlayers})...`;
                }

                const startBtn = document.getElementById('ykMmStartNowBtn');
                if (startBtn) {
                    startBtn.style.display = (isHost && players.length >= 2 && room.status === 'waiting') ? 'inline-block' : 'none';
                }
            }

            if (isHost && players.length >= (room.maxPlayers || maxPlayers) && room.status === 'waiting') {
                startMatch();
            }

            if (room.status === 'playing' && !matchStarted) {
                matchStarted = true;
                clearInterval(reelNameTimer);
                stopLobbyLoops();
                const startedRef = currentRoomRef;
                startedRef.onDisconnect().cancel();
                // cancel() هەموو onDisconnect ـەکانی خوارەوەشی دەسڕێتەوە، بۆیە نیشانەی ئۆفلاین دووبارە دادەنرێتەوە
                startedRef.child(`players/${me.uid}/online`).onDisconnect().set(false);
                // دوای دەستپێکردن چیتر گوێ لە هەموو ژوورەکە ناگیرێت: پێشتر هەر جووڵەیەک و هەر ترپەیەکی
                // زیندووبوون (هەر ٣ چرکە) هەموو ژوورەکەی (لەگەڵ دۆخی یاری) بۆ هەموو یاریزانێک دادەبەزاند
                startedRef.off('value', listener);
                roomListener = null;

                // چالاککردنی ترپەی زیندوو بۆ ئەوەی هەر کە ڕکابەر دەرچوو یان ئینتەرنێتی بڕا یەکسەر بزانین
                startHeartbeatMonitor(lobbyCallbacks ? lobbyCallbacks.onOpponentLeft : null);

                const cancelBtn = document.getElementById('ykMmCancelBtn');
                const startBtn = document.getElementById('ykMmStartNowBtn');
                const botBtnEl = document.getElementById('ykMmBotBtn');
                if (cancelBtn) cancelBtn.style.display = 'none';
                if (startBtn) startBtn.style.display = 'none';
                if (botBtnEl) botBtnEl.style.display = 'none';
                if (statusEl) statusEl.textContent = '🔥 ڕکابەر دۆزرایەوە! یاری دەستپێدەکات...';
                playMatchFoundSfx();

                const cb = lobbyCallbacks;
                setTimeout(() => {
                    closeLobby();
                    if (cb && cb.onGameStart) {
                        cb.onGameStart({
                            roomCode: code,
                            isHost: isHost,
                            mySeat: mySeat,
                            players: players,
                            state: room.state || {}
                        });
                    }
                }, 850);
            }
        });
        roomListener = listener;
        lobbyPing();
    }

    return {
        getPlayer,
        createRoom,
        joinRoom,
        quickMatch,
        startMatch,
        updateState,
        setState,
        onStateChange,
        leaveRoom,
        submitScore,
        openLobby,
        closeLobby,
        startHeartbeatMonitor,
        stopHeartbeatLoops,
        serverNow,
        getInfo: () => ({ currentCode, mySeat, isHost, currentGame })
    };
})();
