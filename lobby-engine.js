// ============================================================================
// YARI KURDI - IN-GAME BOTTOM SKIN BAR & CANVAS BOARD PAINTER
// ============================================================================

window.YariLobby = {
    bazaarItems: [],
    ownedIds: {},
    activeCategory: null,

    init() {
        const page = (location.pathname.split('/').pop() || '').toLowerCase();
        if (page.includes('chess')) this.activeCategory = 'chess';
        else if (page.includes('ludo')) this.activeCategory = 'ludo';
        else if (page.includes('billiard')) this.activeCategory = 'billiard';
        else if (page.includes('domino')) this.activeCategory = 'domino';
        else if (page.includes('okay')) this.activeCategory = 'okay';
        else if (page.includes('halo')) this.activeCategory = 'halo';
        else return; // لە پەڕەی سەرەکی هیچ پەنجەرەیەک ناکاتەوە

        this.loadLocalData();
        this.injectBottomBarUI();
        this.applySavedBoardToCanvas();
        this.syncFirebaseData();
    },

    loadLocalData() {
        try {
            this.ownedIds = JSON.parse(localStorage.getItem('yk_bazaar_owned') || '{}');
            this.bazaarItems = JSON.parse(localStorage.getItem('yk_bazaar_items_cache') || '[]');
        } catch (e) {
            this.ownedIds = {};
            this.bazaarItems = [];
        }
    },

    syncFirebaseData() {
        let tries = 0;
        const timer = setInterval(() => {
            tries++;
            if (window.firebase && firebase.apps && firebase.apps.length) {
                clearInterval(timer);
                const db = firebase.database();

                db.ref('system_config/bazaar_items').on('value', (snap) => {
                    const val = snap.val();
                    this.bazaarItems = val ? Object.values(val) : [];
                    try {
                        localStorage.setItem('yk_bazaar_items_cache', JSON.stringify(this.bazaarItems));
                    } catch (e) {}
                    this.renderBottomStrip();
                });

                firebase.auth().onAuthStateChanged((user) => {
                    if (user && !user.isAnonymous) {
                        db.ref(`players/${user.uid}/ownedItems`).on('value', (s) => {
                            this.ownedIds = { ...this.ownedIds, ...(s.val() || {}) };
                            try {
                                localStorage.setItem('yk_bazaar_owned', JSON.stringify(this.ownedIds));
                            } catch (e) {}
                            this.renderBottomStrip();
                        });
                    }
                });
            } else if (tries > 30) {
                clearInterval(timer);
            }
        }, 250);
    },

    // دروستکردنی دوگمەیەکی سادە لە خوارەوەی شاشەی یارییەکە
    injectBottomBarUI() {
        if (document.getElementById('ykInGameSkinDock')) return;

        const style = document.createElement('style');
        style.textContent = `
            #ykInGameSkinDock {
                position: fixed;
                bottom: 10px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 99999;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 7px;
                direction: rtl;
                font-family: 'Vazirmatn', sans-serif;
            }
            .yk-skin-toggle-btn {
                background: rgba(12, 18, 48, 0.92);
                backdrop-filter: blur(10px);
                border: 1.5px solid rgba(255, 208, 0, 0.65);
                border-bottom: 3px solid #92400e;
                color: #fde047;
                padding: 7px 16px;
                border-radius: 999px;
                font-size: 12px;
                font-weight: 900;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 7px;
                box-shadow: 0 6px 18px rgba(0, 0, 0, 0.75);
            }
            .yk-skin-drawer-strip {
                display: none;
                align-items: center;
                gap: 8px;
                background: rgba(8, 13, 36, 0.96);
                border: 1.5px solid #ffd000;
                border-radius: 18px;
                padding: 8px 10px;
                max-width: 92vw;
                overflow-x: auto;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.9);
            }
            .yk-skin-drawer-strip.open {
                display: flex;
            }
            .yk-mini-skin-chip {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 3px;
                min-width: 62px;
                padding: 5px;
                border-radius: 12px;
                background: rgba(255, 255, 255, 0.06);
                border: 1.5px solid transparent;
                cursor: pointer;
                color: #fff;
                font-size: 9.5px;
                font-weight: 800;
            }
            .yk-mini-skin-chip.active {
                border-color: #ffd000;
                background: rgba(255, 184, 0, 0.2);
                color: #fde047;
            }
            .yk-mini-skin-chip img {
                width: 38px;
                height: 38px;
                border-radius: 8px;
                object-fit: cover;
            }
        `;
        document.head.appendChild(style);

        const dock = document.createElement('div');
        dock.id = 'ykInGameSkinDock';
        dock.innerHTML = `
            <div class="yk-skin-drawer-strip" id="ykSkinDrawerStrip"></div>
            <button class="yk-skin-toggle-btn" onclick="document.getElementById('ykSkinDrawerStrip').classList.toggle('open')">
                <span>🎨</span>
                <span>گۆڕینی یاریگا</span>
            </button>
        `;
        document.body.appendChild(dock);
        this.renderBottomStrip();
    },

    renderBottomStrip() {
        const strip = document.getElementById('ykSkinDrawerStrip');
        if (!strip) return;

        const equipped = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');
        const currentId = equipped[this.activeCategory]?.id || 'default';

        const mySkins = this.bazaarItems.filter(
            (item) => item.category === this.activeCategory && this.ownedIds[item.id]
        );

        const defaultThumb = this.activeCategory === 'chess' ? 'images.png/chess.png' : 'images.png/ludo.png';
        const items = [
            { id: 'default', name: 'ئاسایی', img: defaultThumb },
            ...mySkins
        ];

        strip.innerHTML = items.map((it) => `
            <div class="yk-mini-skin-chip ${currentId === it.id ? 'active' : ''}" onclick="YariLobby.equipInGameSkin('${it.id}')">
                <img src="${it.img}" onerror="this.src='images.png/controller.png'" alt="">
                <span style="max-width:60px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${it.name}</span>
            </div>
        `).join('') + `
            <div class="yk-mini-skin-chip" onclick="window.location.href='bazaar.html'" style="border:1px dashed #ffd000;">
                <div style="width:38px; height:38px; display:flex; align-items:center; justify-content:center; font-size:18px; color:#ffd000;">+</div>
                <span style="color:#fde047;">مۆڵ</span>
            </div>
        `;
    },

    async equipInGameSkin(skinId) {
        const skins = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');

        if (skinId === 'default') {
            delete skins[this.activeCategory];
        } else {
            const found = this.bazaarItems.find((i) => i.id === skinId);
            if (!found) return;
            skins[this.activeCategory] = {
                id: found.id,
                name: found.name,
                img: found.img,
                category: this.activeCategory
            };
        }

        localStorage.setItem('yk_bazaar_equipped_skins', JSON.stringify(skins));
        document.getElementById('ykSkinDrawerStrip')?.classList.remove('open');
        this.renderBottomStrip();

        // نوێکردنەوەی خێرای تەختەکە
        await this.applySavedBoardToCanvas();
        if (this.activeCategory === 'chess' && skinId === 'default') {
            window.location.reload();
        }
    },

    // دەرهێنانی دوو ڕەنگی تەختەکە لە وێنەی بازاڕەوە و گۆڕینی تەختەی شەترەنجەکە (تەنانەت ئەگەر PixiJS Canvas بێت)
    extractColors(imgSrc) {
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => {
                try {
                    const c = document.createElement('canvas');
                    c.width = 64;
                    c.height = 64;
                    const ctx = c.getContext('2d');
                    ctx.drawImage(img, 0, 0, 64, 64);
                    const d = ctx.getImageData(0, 0, 64, 64).data;

                    let light = { r: 238, g: 238, b: 210, lum: -1 };
                    let dark = { r: 118, g: 150, b: 86, lum: 999 };

                    for (let i = 0; i < d.length; i += 16) {
                        const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
                        if (a < 180) continue;
                        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        if (lum > light.lum && lum < 253) light = { r, g, b, lum };
                        if (lum < dark.lum && lum > 20) dark = { r, g, b, lum };
                    }
                    const hex = (o) => '#' + [o.r, o.g, o.b].map(v => v.toString(16).padStart(2, '0')).join('');
                    const num = (o) => (o.r << 16) | (o.g << 8) | o.b;
                    resolve({ lightHex: hex(light), darkHex: hex(dark), lightNum: num(light), darkNum: num(dark) });
                } catch (e) {
                    resolve({ lightHex: '#eeeed2', darkHex: '#769656', lightNum: 0xeeeed2, darkNum: 0x769656 });
                }
            };
            img.onerror = () => resolve({ lightHex: '#eeeed2', darkHex: '#769656', lightNum: 0xeeeed2, darkNum: 0x769656 });
            img.src = imgSrc;
        });
    },

    async applySavedBoardToCanvas() {
        const skins = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');
        const activeSkin = skins[this.activeCategory];
        if (!activeSkin || !activeSkin.img) return;

        if (this.activeCategory === 'chess') {
            const colors = await this.extractColors(activeSkin.img);

            // ١. دانانی وێنەی یاریگاکە لە ژێر Canvas و گۆڕینی رنگە گشتییەکان
            let st = document.getElementById('ykChessLiveBoardStyle');
            if (!st) {
                st = document.createElement('style');
                st.id = 'ykChessLiveBoardStyle';
                document.head.appendChild(st);
            }
            st.textContent = `
                canvas {
                    border: 3px solid ${colors.darkHex} !important;
                    border-radius: 14px !important;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.85), 0 0 20px ${colors.darkHex}88 !important;
                }
            `;

            // ٢. گۆڕینی ڕەنگی چوارگۆشەکانی ناو PixiJS Canvasـی شەترەنجەکە
            const paintPixiSquares = () => {
                const appInstance = window.app || window.pixiApp || window.chessApp;
                if (appInstance && appInstance.stage && appInstance.stage.children) {
                    const recolor = (container) => {
                        if (!container.children) return;
                        container.children.forEach((child) => {
                            if (child.geometry && child.geometry.graphicsData) {
                                child.geometry.graphicsData.forEach((gData) => {
                                    if (gData.fillStyle && gData.fillStyle.visible) {
                                        const c = gData.fillStyle.color;
                                        // گۆڕینی خانە شینەکان بۆ ڕەنگی تۆخی یاریگاکە و خانە سپییەکان بۆ ڕەنگی کاڵی یاریگاکە
                                        if (c === 0x1e3a8a || c === 0x1d4ed8 || c === 0x2563eb || c === 0x1e40af || c === 0x0f172a || c === 0x172554 || c === 0x2b3a67 || c === 0x3b82f6) {
                                            gData.fillStyle.color = colors.darkNum;
                                            child.geometry.invalidate();
                                        } else if (c === 0xe2e8f0 || c === 0xf8fafc || c === 0xf1f5f9 || c === 0xffffff || c === 0xdbeafe || c === 0xcbd5e1) {
                                            gData.fillStyle.color = colors.lightNum;
                                            child.geometry.invalidate();
                                        }
                                    }
                                });
                            }
                            recolor(child);
                        });
                    };
                    recolor(appInstance.stage);
                }
            };

            paintPixiSquares();
            setTimeout(paintPixiSquares, 350);
            setTimeout(paintPixiSquares, 900);
        }
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => YariLobby.init());
} else {
    YariLobby.init();
}