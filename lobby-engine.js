// ============================================================================
// YARI KURDI - 3D PRE-GAME LOADOUT LOBBY (یاریگا و پارچەکانت)
// ============================================================================

window.YariLobby = {
    bazaarItems: [],
    ownedIds: {},
    selectedItem: null,
    selectedPieceStyle: 'classic',
    activeCategory: null,
    activeUrl: null,
    _currentOptions: [],

    init() {
        this.injectCSS();
        this.syncData();
        this.overrideGlobalPlay();
    },

    injectCSS() {
        if (document.getElementById('ykLobbyEngineCSS')) return;
        const st = document.createElement('style');
        st.id = 'ykLobbyEngineCSS';
        st.textContent = `
            #ykLobbyOverlay {
                position: fixed;
                inset: 0;
                background: rgba(2, 5, 18, 0.92);
                backdrop-filter: blur(18px);
                -webkit-backdrop-filter: blur(18px);
                z-index: 9999999;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
                direction: rtl;
                font-family: 'Vazirmatn', sans-serif;
                color: #fff;
            }
            .yk-lobby-box {
                width: 100%;
                max-width: 440px;
                background:
                    radial-gradient(circle at 50% -20%, rgba(255, 184, 0, 0.25) 0%, transparent 60%),
                    linear-gradient(180deg, #101942 0%, #050817 100%);
                border: 2px solid rgba(255, 214, 92, 0.8);
                border-bottom: 5px solid #92400e;
                border-radius: 30px;
                padding: 20px 16px;
                display: flex;
                flex-direction: column;
                gap: 13px;
                box-shadow: 0 30px 70px rgba(0,0,0,0.95), 0 0 40px rgba(255, 184, 0, 0.18);
                animation: lobbyPop 0.32s cubic-bezier(0.22, 1, 0.36, 1);
            }
            @keyframes lobbyPop {
                from { opacity: 0; transform: scale(0.92) translateY(18px); }
                to { opacity: 1; transform: scale(1) translateY(0); }
            }
            .yk-lobby-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            .yk-lobby-title {
                font-size: 17px;
                font-weight: 900;
                color: #fde047;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .yk-lobby-close {
                width: 34px;
                height: 34px;
                border-radius: 50%;
                background: rgba(255,255,255,0.12);
                border: 1px solid rgba(255,255,255,0.2);
                color: #fff;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                font-weight: 900;
            }
            .yk-lobby-stage {
                position: relative;
                width: 100%;
                height: 175px;
                border-radius: 20px;
                background: radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, rgba(6, 10, 30, 0.88) 100%);
                border: 1.5px solid rgba(255, 214, 92, 0.35);
                display: flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
            }
            .yk-lobby-stage img {
                width: 82%;
                height: 82%;
                object-fit: contain;
                border-radius: 14px;
                filter: drop-shadow(0 10px 20px rgba(0,0,0,0.75));
                animation: floatStage 2s infinite alternate ease-in-out;
            }
            @keyframes floatStage {
                from { transform: translateY(-4px) scale(1); }
                to { transform: translateY(4px) scale(1.03); }
            }
            .yk-lobby-skin-name {
                text-align: center;
                font-size: 15px;
                font-weight: 900;
                color: #fff;
            }
            .yk-lobby-scroller-wrap {
                background: rgba(0,0,0,0.42);
                border: 1px solid rgba(255,255,255,0.1);
                border-radius: 16px;
                padding: 10px;
            }
            .yk-lobby-scroller-title {
                font-size: 11px;
                font-weight: 900;
                color: #fde68a;
                margin-bottom: 8px;
            }
            .yk-lobby-scroller {
                display: flex;
                align-items: center;
                gap: 9px;
                overflow-x: auto;
                padding-bottom: 3px;
            }
            .yk-lobby-scroller::-webkit-scrollbar { display: none; }
            .yk-lobby-item {
                flex-shrink: 0;
                width: 66px;
                height: 66px;
                border-radius: 14px;
                background: rgba(14, 22, 58, 0.85);
                border: 2px solid rgba(255,255,255,0.16);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                overflow: hidden;
                padding: 4px;
            }
            .yk-lobby-item img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                border-radius: 9px;
            }
            .yk-lobby-item.active {
                border-color: #ffd000;
                background: rgba(255, 184, 0, 0.18);
                box-shadow: 0 0 15px rgba(255, 184, 0, 0.5);
                transform: translateY(-2px);
            }
            .yk-piece-pills {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 6px;
            }
            .yk-piece-pill {
                padding: 7px 4px;
                border-radius: 11px;
                background: rgba(16, 26, 68, 0.9);
                border: 1.5px solid rgba(255,255,255,0.15);
                color: #e2e8f0;
                font-size: 11px;
                font-weight: 900;
                text-align: center;
                cursor: pointer;
            }
            .yk-piece-pill.active {
                background: linear-gradient(135deg, #ffd000, #ff8800);
                border-color: #fffbeb;
                color: #1c0c00;
            }
            .yk-lobby-actions {
                display: flex;
                gap: 9px;
                margin-top: 2px;
            }
            .yk-lobby-start-btn {
                flex: 2;
                background: linear-gradient(180deg, #34d399 0%, #059669 100%);
                color: #fff;
                border: 1.5px solid #6ee7b7;
                border-bottom: 4px solid #064e3b;
                border-radius: 14px;
                padding: 12px;
                font-weight: 900;
                font-size: 14px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
            }
            .yk-lobby-store-btn {
                flex: 1;
                background: linear-gradient(180deg, #fde047 0%, #d97706 100%);
                color: #1c0c00;
                border: 1.5px solid #fffbeb;
                border-bottom: 4px solid #78350f;
                border-radius: 14px;
                padding: 12px;
                font-weight: 900;
                font-size: 12.5px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
            }
        `;
        document.head.appendChild(st);
    },

    syncData() {
        try {
            this.ownedIds = JSON.parse(localStorage.getItem('yk_bazaar_owned') || '{}');
        } catch (e) {
            this.ownedIds = {};
        }

        let tries = 0;
        const waitFb = setInterval(() => {
            tries++;
            if (window.firebase && firebase.apps && firebase.apps.length) {
                clearInterval(waitFb);
                const db = firebase.database();
                db.ref('system_config/bazaar_items').on('value', snap => {
                    const val = snap.val();
                    this.bazaarItems = val ? Object.values(val) : [];
                });
                firebase.auth().onAuthStateChanged(user => {
                    if (user && !user.isAnonymous) {
                        db.ref(`players/${user.uid}/ownedItems`).on('value', s => {
                            this.ownedIds = { ...this.ownedIds, ...(s.val() || {}) };
                            try { localStorage.setItem('yk_bazaar_owned', JSON.stringify(this.ownedIds)); } catch (e) {}
                        });
                    }
                });
            } else if (tries > 30) {
                clearInterval(waitFb);
            }
        }, 250);
    },

    // جێگرەوەی ڕاستەوخۆی openGame (بێ چاوەڕێکردنی DOMContentLoaded)
    overrideGlobalPlay() {
        const attachHook = () => {
            if (typeof window.openGame === 'function' && !window.openGame._ykHooked) {
                const orig = window.openGame;
                const hooked = (fileUrl, gameName) => {
                    const rawKey = String(fileUrl || '').replace('.html', '').toLowerCase();
                    const category = rawKey === 'halo-game' ? 'halo' : rawKey;
                    const supportedGames = ['chess', 'ludo', 'billiard', 'domino', 'okay', 'halo'];

                    if (supportedGames.includes(category)) {
                        this.openLobby(category, fileUrl, gameName);
                    } else {
                        orig(fileUrl, gameName);
                    }
                };
                hooked._ykHooked = true;
                window.openGame = hooked;
            }
        };

        attachHook();
        setTimeout(attachHook, 150);
    },

    openLobby(category, url, name) {
        this.activeCategory = category;
        this.activeUrl = url;

        const mySkins = this.bazaarItems.filter(item => item.category === category && this.ownedIds[item.id]);
        const defaultImgMap = {
            chess: 'images.png/chess.png',
            ludo: 'images.png/ludo.png',
            billiard: 'images.png/Royal-Billiard.png',
            domino: 'images.png/domino.jpg',
            okay: 'images.png/okay.png',
            halo: 'images.png/hallo.png'
        };

        const defaultItem = {
            id: 'default',
            name: 'یاریگای ئاسایی (Default)',
            img: defaultImgMap[category] || 'images.png/controller.png'
        };
        const allOptions = [defaultItem, ...mySkins];
        this._currentOptions = allOptions;

        const equippedConfig = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');
        const currentlyEquipped = equippedConfig[category];

        if (currentlyEquipped && this.ownedIds[currentlyEquipped.id]) {
            this.selectedItem = mySkins.find(i => i.id === currentlyEquipped.id) || currentlyEquipped;
        } else {
            this.selectedItem = defaultItem;
        }

        const savedPieces = JSON.parse(localStorage.getItem('yk_bazaar_piece_styles') || '{}');
        this.selectedPieceStyle = savedPieces[category] || 'classic';

        let overlay = document.getElementById('ykLobbyOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'ykLobbyOverlay';
            overlay.onclick = (e) => { if (e.target === overlay) overlay.style.display = 'none'; };
            document.body.appendChild(overlay);
        }

        const scrollerHtml = allOptions.map(opt => `
            <div class="yk-lobby-item ${this.selectedItem.id === opt.id ? 'active' : ''}"
                 onclick="YariLobby.selectSkin('${opt.id}')" id="ykLobbyOpt_${opt.id}">
                <img src="${opt.img}" onerror="this.src='images.png/controller.png'" alt="">
            </div>
        `).join('');

        const pieceSelectorHtml = (category === 'chess' || category === 'ludo') ? `
            <div class="yk-lobby-scroller-wrap">
                <div class="yk-lobby-scroller-title">♟️ شێوازی داش و پارچەکانت:</div>
                <div class="yk-piece-pills">
                    <div class="yk-piece-pill ${this.selectedPieceStyle === 'classic' ? 'active' : ''}" onclick="YariLobby.selectPieceStyle('classic', this)">ئاسایی</div>
                    <div class="yk-piece-pill ${this.selectedPieceStyle === 'gold' ? 'active' : ''}" onclick="YariLobby.selectPieceStyle('gold', this)">👑 زێڕین</div>
                    <div class="yk-piece-pill ${this.selectedPieceStyle === 'neon' ? 'active' : ''}" onclick="YariLobby.selectPieceStyle('neon', this)">⚡ نیۆن</div>
                </div>
            </div>
        ` : '';

        overlay.innerHTML = `
            <div class="yk-lobby-box">
                <div class="yk-lobby-header">
                    <div class="yk-lobby-title"><span>🎮</span> ئامادەکاریی ${name}</div>
                    <div class="yk-lobby-close" onclick="document.getElementById('ykLobbyOverlay').style.display='none'">✕</div>
                </div>

                <div class="yk-lobby-stage">
                    <img id="ykLobbyStageImg" src="${this.selectedItem.img}" onerror="this.src='images.png/controller.png'">
                </div>

                <div class="yk-lobby-skin-name" id="ykLobbyStageName">${this.selectedItem.name}</div>

                <div class="yk-lobby-scroller-wrap">
                    <div class="yk-lobby-scroller-title">✨ یاریگای هەڵبژێردراوت (${mySkins.length} یاریگای کڕدراو):</div>
                    <div class="yk-lobby-scroller">
                        ${scrollerHtml}
                    </div>
                </div>

                ${pieceSelectorHtml}

                <div class="yk-lobby-actions">
                    <button class="yk-lobby-store-btn" onclick="window.location.href='bazaar.html'">
                        <i class="fa-solid fa-store"></i> مۆڵ
                    </button>
                    <button class="yk-lobby-start-btn" onclick="YariLobby.startGame()">
                        چوونە ناو یاری <i class="fa-solid fa-rocket"></i>
                    </button>
                </div>
            </div>
        `;

        overlay.style.display = 'flex';
    },

    selectSkin(id) {
        const item = this._currentOptions.find(i => i.id === id);
        if (!item) return;
        this.selectedItem = item;

        document.getElementById('ykLobbyStageImg').src = item.img || 'images.png/controller.png';
        document.getElementById('ykLobbyStageName').textContent = item.name;

        document.querySelectorAll('.yk-lobby-item').forEach(el => el.classList.remove('active'));
        document.getElementById(`ykLobbyOpt_${id}`)?.classList.add('active');
    },

    selectPieceStyle(styleKey, btnEl) {
        this.selectedPieceStyle = styleKey;
        document.querySelectorAll('.yk-piece-pill').forEach(p => p.classList.remove('active'));
        if (btnEl) btnEl.classList.add('active');
    },

    startGame() {
        const skins = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');
        const pieceStyles = JSON.parse(localStorage.getItem('yk_bazaar_piece_styles') || '{}');

        if (this.selectedItem.id === 'default') {
            delete skins[this.activeCategory];
        } else {
            skins[this.activeCategory] = {
                id: this.selectedItem.id,
                name: this.selectedItem.name,
                img: this.selectedItem.img,
                category: this.activeCategory
            };
        }

        pieceStyles[this.activeCategory] = this.selectedPieceStyle;

        try {
            localStorage.setItem('yk_bazaar_equipped_skins', JSON.stringify(skins));
            localStorage.setItem('yk_bazaar_piece_styles', JSON.stringify(pieceStyles));
        } catch (e) {}

        document.getElementById('ykLobbyOverlay').style.display = 'none';
        window.location.href = this.activeUrl;
    }
};

YariLobby.init();