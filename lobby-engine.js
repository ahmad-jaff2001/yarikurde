// ============================================================================
// YARI KURDI - 3D PRE-GAME LOADOUT LOBBY (یاریگا و پارچەکانت)
// ============================================================================

window.YariLobby = {
    bazaarItems: [],
    ownedIds: {},
    selectedItem: null,
    activeCategory: null,
    activeUrl: null,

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
                padding: 22px 18px;
                display: flex;
                flex-direction: column;
                gap: 16px;
                box-shadow: 0 30px 70px rgba(0,0,0,0.95), 0 0 40px rgba(255, 184, 0, 0.18);
                animation: lobbyPop 0.4s cubic-bezier(0.22, 1, 0.36, 1);
            }
            @keyframes lobbyPop {
                from { opacity: 0; transform: scale(0.9) translateY(20px); }
                to { opacity: 1; transform: scale(1) translateY(0); }
            }
            .yk-lobby-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            .yk-lobby-title {
                font-size: 18px;
                font-weight: 900;
                color: #fde047;
                text-shadow: 0 2px 10px rgba(255, 184, 0, 0.4);
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .yk-lobby-close {
                width: 36px;
                height: 36px;
                border-radius: 50%;
                background: rgba(255,255,255,0.1);
                border: 1px solid rgba(255,255,255,0.2);
                color: #fff;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                font-weight: 900;
            }
            
            /* ستۆدیۆی 3D ی ناوەڕاست */
            .yk-lobby-stage {
                position: relative;
                width: 100%;
                height: 190px;
                border-radius: 20px;
                background: radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, rgba(6, 10, 30, 0.85) 100%);
                border: 1.5px solid rgba(125, 211, 252, 0.3);
                display: flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
                box-shadow: inset 0 4px 20px rgba(0,0,0,0.5);
            }
            .yk-lobby-stage::after {
                content: '';
                position: absolute;
                bottom: -20px;
                width: 140px;
                height: 40px;
                background: #38bdf8;
                filter: blur(35px);
                opacity: 0.4;
                pointer-events: none;
            }
            .yk-lobby-stage img {
                width: 85%;
                height: 85%;
                object-fit: contain;
                border-radius: 12px;
                filter: drop-shadow(0 10px 20px rgba(0,0,0,0.7));
                transition: transform 0.3s ease;
                animation: floatStage 2s infinite alternate ease-in-out;
            }
            @keyframes floatStage {
                from { transform: translateY(-4px) scale(1); }
                to { transform: translateY(4px) scale(1.03); }
            }

            .yk-lobby-skin-name {
                text-align: center;
                font-size: 16px;
                font-weight: 900;
                color: #fff;
                margin-top: -6px;
            }

            /* شریتی هەڵبژاردنی یاریگاکان */
            .yk-lobby-scroller-wrap {
                background: rgba(0,0,0,0.4);
                border: 1px solid rgba(255,255,255,0.1);
                border-radius: 16px;
                padding: 10px;
            }
            .yk-lobby-scroller-title {
                font-size: 11px;
                font-weight: 900;
                color: #cbd5e1;
                margin-bottom: 8px;
            }
            .yk-lobby-scroller {
                display: flex;
                align-items: center;
                gap: 10px;
                overflow-x: auto;
                padding-bottom: 4px;
            }
            .yk-lobby-scroller::-webkit-scrollbar { display: none; }
            
            .yk-lobby-item {
                flex-shrink: 0;
                width: 68px;
                height: 68px;
                border-radius: 14px;
                background: rgba(14, 22, 58, 0.8);
                border: 2px solid rgba(255,255,255,0.15);
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: all 0.2s ease;
                overflow: hidden;
            }
            .yk-lobby-item img {
                width: 80%;
                height: 80%;
                object-fit: contain;
                border-radius: 8px;
            }
            .yk-lobby-item.active {
                border-color: #ffd000;
                background: rgba(255, 184, 0, 0.15);
                box-shadow: 0 0 15px rgba(255, 184, 0, 0.4);
                transform: translateY(-3px);
            }

            .yk-lobby-actions {
                display: flex;
                gap: 10px;
                margin-top: 5px;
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
                font-size: 14.5px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                box-shadow: 0 8px 20px rgba(5, 150, 105, 0.4);
                transition: transform 0.12s;
            }
            .yk-lobby-start-btn:active { transform: translateY(3px); }
            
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
                box-shadow: 0 8px 20px rgba(217, 119, 6, 0.3);
            }
        `;
        document.head.appendChild(st);
    },

    syncData() {
        this.ownedIds = JSON.parse(localStorage.getItem('yk_bazaar_owned') || '{}');
        
        if (window.firebase && firebase.apps && firebase.apps.length) {
            const db = firebase.database();
            // هێنانی هەموو ئەو کاڵایانەی ئەدمین لە بازاڕ زیادی کردوون
            db.ref('system_config/bazaar_items').on('value', snap => {
                const val = snap.val();
                this.bazaarItems = val ? Object.values(val) : [];
            });
            // نوێکردنەوەی کاڵا کڕدراوەکانی یاریزان
            firebase.auth().onAuthStateChanged(user => {
                if (user && !user.isAnonymous) {
                    db.ref(`players/${user.uid}/ownedItems`).on('value', s => {
                        this.ownedIds = { ...this.ownedIds, ...(s.val() || {}) };
                        localStorage.setItem('yk_bazaar_owned', JSON.stringify(this.ownedIds));
                    });
                }
            });
        }
    },

    // جێگرەوەی فەنکشنی openGame تا ڕاستەوخۆ پەنجەرەی Loadout بکاتەوە
    overrideGlobalPlay() {
        window.addEventListener('DOMContentLoaded', () => {
            if (typeof window.openGame === 'function') {
                window._originalOpenGame = window.openGame;
                window.openGame = (fileUrl, gameName) => {
                    const category = fileUrl.replace('.html', '').toLowerCase();
                    const supportedGames = ['chess', 'ludo', 'billiard', 'domino', 'okay', 'halo'];
                    
                    if (supportedGames.includes(category)) {
                        this.openLobby(category, fileUrl, gameName);
                    } else {
                        window._originalOpenGame(fileUrl, gameName);
                    }
                };
            }
        });
    },

    openLobby(category, url, name) {
        this.activeCategory = category;
        this.activeUrl = url;

        // دۆزینەوەی ئەو کاڵایانەی تایبەتن بەم یارییە و یاریزانەکە کڕیونی
        const mySkins = this.bazaarItems.filter(item => item.category === category && this.ownedIds[item.id]);
        
        // دانانی "یاریگای ئاسایی" وەک یەکەم بژاردە
        const defaultItem = { id: 'default', name: 'یاریگای ئاسایی (Default)', img: 'images.png/controller.png' };
        const allOptions = [defaultItem, ...mySkins];

        // پشکنین بزانین پێشتر کامەی چالاک کردووە
        const equippedConfig = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');
        const currentlyEquipped = equippedConfig[category];
        
        if (currentlyEquipped && this.ownedIds[currentlyEquipped.id]) {
            this.selectedItem = mySkins.find(i => i.id === currentlyEquipped.id) || defaultItem;
        } else {
            this.selectedItem = defaultItem;
        }

        let overlay = document.getElementById('ykLobbyOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'ykLobbyOverlay';
            document.body.appendChild(overlay);
        }

        // دروستکردنی شریتی خوارەوە
        const scrollerHtml = allOptions.map(opt => `
            <div class="yk-lobby-item ${this.selectedItem.id === opt.id ? 'active' : ''}" 
                 onclick="YariLobby.selectSkin('${opt.id}')" id="ykLobbyOpt_${opt.id}">
                <img src="${opt.img}" onerror="this.src='images.png/controller.png'" alt="">
            </div>
        `).join('');

        overlay.innerHTML = `
            <div class="yk-lobby-box">
                <div class="yk-lobby-header">
                    <div class="yk-lobby-title"><span>🎮</span> ئامادەکاری: ${name}</div>
                    <div class="yk-lobby-close" onclick="document.getElementById('ykLobbyOverlay').style.display='none'">✕</div>
                </div>

                <div class="yk-lobby-stage">
                    <img id="ykLobbyStageImg" src="${this.selectedItem.img}" onerror="this.src='images.png/controller.png'">
                </div>
                
                <div class="yk-lobby-skin-name" id="ykLobbyStageName">${this.selectedItem.name}</div>

                <div class="yk-lobby-scroller-wrap">
                    <div class="yk-lobby-scroller-title">✨ یاریگا و پارچەکانت هەڵبژێرە:</div>
                    <div class="yk-lobby-scroller">
                        ${scrollerHtml}
                    </div>
                </div>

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
        // زەخیرەکردنی لیستەکە بۆ کاتی کلیک کردن
        this._currentOptions = allOptions;
    },

    selectSkin(id) {
        const item = this._currentOptions.find(i => i.id === id);
        if (!item) return;
        this.selectedItem = item;

        // گۆڕینی وێنەی گەورەی ناوەڕاست
        document.getElementById('ykLobbyStageImg').src = item.img || 'images.png/controller.png';
        document.getElementById('ykLobbyStageName').textContent = item.name;

        // گۆڕینی چوارچێوەی زێڕینی خوارەوە
        document.querySelectorAll('.yk-lobby-item').forEach(el => el.classList.remove('active'));
        document.getElementById(`ykLobbyOpt_${id}`).classList.add('active');
    },

    startGame() {
        const skins = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');
        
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
        
        localStorage.setItem('yk_bazaar_equipped_skins', JSON.stringify(skins));

        if (window.firebase && firebase.apps.length && firebase.auth().currentUser) {
            const uid = firebase.auth().currentUser.uid;
            firebase.database().ref(`players/${uid}/equippedSkins/${this.activeCategory}`).set(skins[this.activeCategory] || null);
        }

        document.getElementById('ykLobbyOverlay').style.display = 'none';
        window.location.href = this.activeUrl;
    }
};

window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => YariLobby.init(), 100);
});