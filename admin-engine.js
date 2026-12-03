// ============================================================================
// YARI KURDI - MASTER LIVE ADMIN & VISUAL LAYOUT ENGINE
// LOCKED EXCLUSIVELY TO: ah6753038@gmail.com
// ============================================================================

const YK_ADMIN_EMAIL = 'ah6753038@gmail.com';

window.YariAdmin = {
  _isOwner: false,
  _extraGifts: [],
  _themeConfig: {},
  _gameCardsConfig: {},
  _extraGames: [],
  _layoutConfig: {},
  _roomBgConfig: {},
  _authAttached: false,

  isAdmin() {
    return this._isOwner === true;
  },

  init() {
    this.applyCachedVisualsImmediately();
    this.startFirebaseSyncLoop();
  },

  applyCachedVisualsImmediately() {
    try {
      this._extraGifts = JSON.parse(localStorage.getItem('yk_admin_extra_gifts') || '[]');
      this._themeConfig = JSON.parse(localStorage.getItem('yk_admin_theme') || '{}');
      this._gameCardsConfig = JSON.parse(localStorage.getItem('yk_admin_game_cards') || '{}');
      this._extraGames = JSON.parse(localStorage.getItem('yk_admin_extra_games') || '[]');
      this._layoutConfig = JSON.parse(localStorage.getItem('yk_admin_layout') || '{}');
      this._roomBgConfig = JSON.parse(localStorage.getItem('yk_admin_room_bg') || '{}');
    } catch (e) {}

    this.applyLiveTheme(this._themeConfig);
    this.applyLiveLayout(this._layoutConfig);
    this.applyLiveGameCards(this._gameCardsConfig, this._extraGames);
    this.applyLiveRoomBackground(this._roomBgConfig);
  },

  startFirebaseSyncLoop() {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts++;
      if (window.firebase && firebase.apps && firebase.apps.length) {
        clearInterval(timer);
        this.bindRealtimeDatabase();
        this.bindOwnerAuth();
      } else if (attempts > 40) {
        clearInterval(timer);
      }
    }, 250);
  },

  bindOwnerAuth() {
    if (this._authAttached || !firebase.auth) return;
    this._authAttached = true;

    const checkUser = (user) => {
      const email = (user && user.email) ? user.email.trim().toLowerCase() : '';
      if (email === YK_ADMIN_EMAIL.toLowerCase()) {
        this._isOwner = true;
        this.mountFloatingButton();
      } else {
        this._isOwner = false;
        document.getElementById('ykAdminFab')?.remove();
        document.getElementById('ykAdminOverlay')?.remove();
      }
    };

    if (firebase.auth().currentUser) checkUser(firebase.auth().currentUser);
    firebase.auth().onAuthStateChanged(checkUser);
  },

  bindRealtimeDatabase() {
    const db = firebase.database();

    db.ref('system_config/extra_gifts').on('value', (snap) => {
      const val = snap.val();
      const list = val ? Object.values(val) : [];
      this._extraGifts = list;
      localStorage.setItem('yk_admin_extra_gifts', JSON.stringify(list));

      if (typeof preloadGiftVideos === 'function') preloadGiftVideos();
      if (typeof renderGiftsGrid === 'function') renderGiftsGrid();
      if (this._isOwner) this.renderAdminGiftList();
    });

    db.ref('system_config/theme').on('value', (snap) => {
      const cfg = snap.val() || {};
      this._themeConfig = cfg;
      localStorage.setItem('yk_admin_theme', JSON.stringify(cfg));
      this.applyLiveTheme(cfg);
      this.applyLiveRoomBackground(this._roomBgConfig);
    });

    db.ref('system_config/room_bg').on('value', (snap) => {
      const rcfg = snap.val() || {};
      this._roomBgConfig = rcfg;
      localStorage.setItem('yk_admin_room_bg', JSON.stringify(rcfg));
      this.applyLiveRoomBackground(rcfg);
    });

    db.ref('system_config/layout').on('value', (snap) => {
      const lcfg = snap.val() || {};
      this._layoutConfig = lcfg;
      localStorage.setItem('yk_admin_layout', JSON.stringify(lcfg));
      this.applyLiveLayout(lcfg);
    });

    db.ref('system_config/game_cards').on('value', (snap) => {
      const cards = snap.val() || {};
      this._gameCardsConfig = cards;
      localStorage.setItem('yk_admin_game_cards', JSON.stringify(cards));
      this.applyLiveGameCards(cards, this._extraGames);
    });

    db.ref('system_config/extra_games').on('value', (snap) => {
      const val = snap.val();
      const list = val ? Object.values(val) : [];
      this._extraGames = list;
      localStorage.setItem('yk_admin_extra_games', JSON.stringify(list));
      this.applyLiveGameCards(this._gameCardsConfig, list);
      if (this._isOwner) this.renderAdminExtraGamesList();
    });
  },

  processImageFromGallery(file, maxW = 820, quality = 0.88) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const ratio = Math.min(1, maxW / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/webp', quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  processVideoFromGallery(file) {
    return new Promise((resolve, reject) => {
      if (file.size > 4.5 * 1024 * 1024) {
        reject(new Error('قەبارەی ڤیدیۆکە نابێت لە 4.5MB زیاتر بێت'));
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  async handleGalleryPick(inputEl, targetHiddenId, previewBoxId, isVideo = false, maxW = 760) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const preview = document.getElementById(previewBoxId);
    if (preview) preview.innerHTML = '<span style="color:#fde047; font-size:11px;">⏳ خەریکی ئامادەکردنە...</span>';

    try {
      const dataUrl = isVideo
        ? await this.processVideoFromGallery(file)
        : await this.processImageFromGallery(file, maxW, 0.88);

      document.getElementById(targetHiddenId).value = dataUrl;
      if (preview) {
        preview.innerHTML = isVideo
          ? `<span style="color:#4ade80; font-size:11.5px; font-weight:800;">✅ ڤیدیۆکە ئامادەیە (${file.name})</span>`
          : `<img src="${dataUrl}" style="height:56px; width:56px; object-fit:cover; border-radius:10px; border:1.5px solid #ffd000;"> <span style="color:#4ade80; font-size:11px; font-weight:800;">✅ ئامادەیە</span>`;
      }
    } catch (err) {
      if (preview) preview.innerHTML = `<span style="color:#fb7185; font-size:11px;">❌ ${err.message || 'هەڵە ڕوویدا'}</span>`;
    }
  },

  // ==========================================================================
  // گۆڕینی باکگراوندی ناو هەموو ژوورە دەنگییەکان
  // ==========================================================================
  applyLiveRoomBackground(rcfg) {
    let styleTag = document.getElementById('ykAdminRoomBgStyle');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'ykAdminRoomBgStyle';
      document.head.appendChild(styleTag);
    }

    if (!rcfg || !rcfg.imageUrl) {
      styleTag.textContent = '';
      return;
    }

    const dim = rcfg.dimOpacity !== undefined ? Number(rcfg.dimOpacity) : 0.35;
    const fitMode = rcfg.bgFit || 'cover';

    styleTag.textContent = `
      .room-bg-layer {
        background-color: #040818 !important;
        background-image:
          linear-gradient(180deg, rgba(4, 8, 24, ${dim}) 0%, rgba(3, 6, 20, ${Math.min(0.95, dim + 0.32)}) 100%),
          url('${rcfg.imageUrl}') !important;
        background-position: center center !important;
        background-size: ${fitMode === 'fill' ? '100% 100%' : 'cover'} !important;
        background-repeat: no-repeat !important;
      }
    `;
  },

  applyLiveLayout(lcfg) {
    let styleTag = document.getElementById('ykAdminDynamicLayoutStyle');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'ykAdminDynamicLayoutStyle';
      document.head.appendChild(styleTag);
    }

    const cardH = Number(lcfg.cardHeight) || 190;
    const cardRad = lcfg.cardRadius !== undefined ? Number(lcfg.cardRadius) : 24;
    const imgFit = lcfg.imageFit || 'cover';
    const imgPos = lcfg.imagePosition || 'center center';
    const overlayOpacity = lcfg.overlayDarkness !== undefined ? Number(lcfg.overlayDarkness) : 0.85;

    styleTag.textContent = `
      .game-card {
        height: ${cardH}px !important;
        border-radius: ${cardRad}px !important;
        overflow: hidden !important;
        background: #070414 !important;
      }

      .game-card img.bg-img {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        min-width: 100% !important;
        min-height: 100% !important;
        object-fit: ${imgFit} !important;
        object-position: ${imgPos} !important;
        display: block !important;
        margin: 0 !important;
        padding: 0 !important;
      }

      .game-card .card-overlay {
        background: linear-gradient(to top, rgba(5, 3, 15, ${overlayOpacity}) 8%, rgba(5, 3, 15, 0.15) 55%, transparent 100%) !important;
      }
    `;
  },

  applyLiveTheme(cfg) {
    let styleTag = document.getElementById('ykAdminDynamicThemeStyle');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'ykAdminDynamicThemeStyle';
      document.head.appendChild(styleTag);
    }

    if (!cfg || !cfg.primaryColor) {
      styleTag.textContent = '';
      return;
    }

    const p = cfg.primaryColor || '#ffb800';
    const s = cfg.secondaryColor || '#ff2e54';
    const bgDark = cfg.bgColor || '#05030f';
    const bgImg = cfg.bgImage ? `url('${cfg.bgImage}')` : `url('images.png/background.png')`;

    styleTag.textContent = `
      :root {
        --bg-dark: ${bgDark} !important;
        --gold: ${p} !important;
        --gold-bright: ${p} !important;
        --gold-gradient: linear-gradient(135deg, ${p} 0%, ${s} 100%) !important;
        --gold-grad: linear-gradient(180deg, ${p} 0%, ${s} 100%) !important;
      }

      body {
        background-color: ${bgDark} !important;
        background-image: linear-gradient(to bottom, rgba(5, 3, 15, 0.58), rgba(5, 3, 15, 0.94)), ${bgImg} !important;
        background-size: cover !important;
        background-position: center top !important;
      }

      .brand-logo, .join-btn, .create-btn, .yk-btn-3d-gold, .yalla-giant-start-btn {
        background: linear-gradient(135deg, ${p} 0%, ${s} 100%) !important;
        border-color: ${p} !important;
      }

      .brand-title span, .hero-title span, .page-title, .nav-item.active i {
        color: ${p} !important;
      }

      .hero-banner, .game-card, .nav-wing, .nav-bazaar-center, .room-item-card, .create-room-banner {
        border-color: ${p} !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.72), 0 0 18px ${p}44 !important;
      }

      .play-arrow {
        background: linear-gradient(135deg, ${p}, ${s}) !important;
        box-shadow: 0 0 14px ${p} !important;
      }
    `;
  },

  applyLiveGameCards(cardsCfg, extraGames) {
    const grid = document.querySelector('.games-grid');
    if (!grid) return;

    const cardEls = grid.querySelectorAll('.game-card:not(.yk-admin-custom-game)');
    cardEls.forEach((card) => {
      const onclickAttr = card.getAttribute('onclick') || '';
      const match = onclickAttr.match(/openGame\('([^']+)'/);
      if (!match) return;
      const fileKey = match[1].replace('.html', '').replace(/[^a-zA-Z0-9_-]/g, '_');
      const custom = cardsCfg ? cardsCfg[fileKey] : null;

      if (custom) {
        if (custom.hidden) {
          card.style.display = 'none';
          return;
        } else {
          card.style.display = '';
        }
        const nameEl = card.querySelector('.game-name');
        const descEl = card.querySelector('.game-desc');
        const imgEl = card.querySelector('img.bg-img');
        if (nameEl && custom.title) nameEl.textContent = custom.title;
        if (descEl && custom.desc) descEl.textContent = custom.desc;
        if (imgEl && custom.img) {
          imgEl.src = custom.img;
          imgEl.style.objectFit = 'cover';
          imgEl.style.width = '100%';
          imgEl.style.height = '100%';
        }
      }
    });

    grid.querySelectorAll('.yk-admin-custom-game').forEach(el => el.remove());

    if (Array.isArray(extraGames)) {
      extraGames.forEach((g) => {
        const div = document.createElement('div');
        div.className = 'game-card card-chess yk-admin-custom-game';
        div.onclick = () => {
          if (g.url) window.location.href = g.url;
        };
        div.innerHTML = `
          <img src="${g.img || 'images.png/controller.png'}" onerror="this.src='images.png/controller.png'" alt="" class="bg-img">
          <div class="card-overlay">
            <div class="card-top-icon"><i class="fa-solid fa-star"></i></div>
            <div class="card-footer">
              <div>
                <div class="game-name">${g.title || 'یاری نوێ'}</div>
                <div class="game-desc">${g.desc || 'یاری کوردی'}</div>
              </div>
              <div class="play-arrow"><i class="fa-solid fa-chevron-left"></i></div>
            </div>
          </div>
        `;
        grid.appendChild(div);
      });
    }
  },

  mountFloatingButton() {
    if (document.getElementById('ykAdminFab')) return;

    const btn = document.createElement('button');
    btn.id = 'ykAdminFab';
    btn.title = 'کۆنترۆڵی خاوەنی ئەپ';
    btn.innerHTML = '<i class="fa-solid fa-crown"></i>';
    btn.style.cssText = `
      position: fixed;
      bottom: 96px;
      left: 14px;
      z-index: 999990;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: linear-gradient(180deg, #fde047 0%, #f59e0b 60%, #b45309 100%);
      border: 2.5px solid #ffffff;
      color: #1c0c00;
      font-size: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.8), 0 0 18px rgba(250, 204, 21, 0.75);
    `;
    btn.onclick = () => this.openPanel();
    document.body.appendChild(btn);
  },

  openPanel() {
    if (!this.isAdmin()) return;

    let overlay = document.getElementById('ykAdminOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'ykAdminOverlay';
      overlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(3, 7, 22, 0.92);
        backdrop-filter: blur(12px);
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;
        direction: rtl;
        font-family: 'Vazirmatn', sans-serif;
        color: #fff;
      `;
      overlay.onclick = (e) => { if (e.target === overlay) overlay.style.display = 'none'; };
      document.body.appendChild(overlay);
    }

    const curPrimary = this._themeConfig.primaryColor || '#ffb800';
    const curSecondary = this._themeConfig.secondaryColor || '#ff8800';
    const curBg = this._themeConfig.bgColor || '#05030f';
    const curBgImg = this._themeConfig.bgImage || '';

    const curCardH = Number(this._layoutConfig.cardHeight) || 190;
    const curCardRad = this._layoutConfig.cardRadius !== undefined ? Number(this._layoutConfig.cardRadius) : 24;
    const curImgFit = this._layoutConfig.imageFit || 'cover';
    const curImgPos = this._layoutConfig.imagePosition || 'center center';
    const curDarkness = this._layoutConfig.overlayDarkness !== undefined ? Number(this._layoutConfig.overlayDarkness) : 0.85;

    const curRoomBgImg = this._roomBgConfig.imageUrl || '';
    const curRoomDim = this._roomBgConfig.dimOpacity !== undefined ? Number(this._roomBgConfig.dimOpacity) : 0.35;
    const curRoomFit = this._roomBgConfig.bgFit || 'cover';

    overlay.innerHTML = `
      <div style="width:100%; max-width:455px; max-height:92dvh; background:linear-gradient(180deg, #16245c 0%, #09102e 100%); border:2px solid #ffb800; border-radius:24px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,0.95);">
        <div style="display:flex; align-items:center; justify-content:space-between; padding:13px 16px; border-bottom:1px solid rgba(255,208,0,0.25);">
          <div style="font-size:15.5px; font-weight:900; color:#fde047;">👑 کۆنترۆڵی گشتیی ئەپ (بێ کۆد)</div>
          <button onclick="document.getElementById('ykAdminOverlay').style.display='none'" style="width:32px; height:32px; border-radius:50%; border:none; background:rgba(255,255,255,0.14); color:#fff; cursor:pointer; font-weight:900;">✕</button>
        </div>

        <div style="display:grid; grid-template-columns:repeat(6,1fr); gap:3px; padding:8px 8px; background:rgba(0,0,0,0.3);">
          <button onclick="YariAdmin.switchTab('theme')" id="admTabBtn_theme" style="padding:7px 2px; border-radius:8px; border:none; background:#f59e0b; color:#1c0c00; font-weight:900; font-size:10.5px; cursor:pointer;">🎨 ڕەنگ</button>
          <button onclick="YariAdmin.switchTab('roombg')" id="admTabBtn_roombg" style="padding:7px 2px; border-radius:8px; border:none; background:rgba(255,255,255,0.1); color:#fff; font-weight:900; font-size:10.5px; cursor:pointer;">🖼️ ژوور</button>
          <button onclick="YariAdmin.switchTab('cards')" id="admTabBtn_cards" style="padding:7px 2px; border-radius:8px; border:none; background:rgba(255,255,255,0.1); color:#fff; font-weight:900; font-size:10.5px; cursor:pointer;">🎮 کارت</button>
          <button onclick="YariAdmin.switchTab('layout')" id="admTabBtn_layout" style="padding:7px 2px; border-radius:8px; border:none; background:rgba(255,255,255,0.1); color:#fff; font-weight:900; font-size:10.5px; cursor:pointer;">📐 قەبارە</button>
          <button onclick="YariAdmin.switchTab('gifts')" id="admTabBtn_gifts" style="padding:7px 2px; border-radius:8px; border:none; background:rgba(255,255,255,0.1); color:#fff; font-weight:900; font-size:10.5px; cursor:pointer;">🎁 دیاری</button>
          <button onclick="YariAdmin.switchTab('tools')" id="admTabBtn_tools" style="padding:7px 2px; border-radius:8px; border:none; background:rgba(255,255,255,0.1); color:#fff; font-weight:900; font-size:10.5px; cursor:pointer;">💎 جزدان</button>
        </div>

        <div style="padding:14px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:12px;">

          <!-- ١. گۆڕینی ڕەنگ و باکگراوندی سەرەکی -->
          <div id="admPane_theme" style="display:flex; flex-direction:column; gap:10px;">
            <div style="font-size:13px; font-weight:900; color:#fde047;">ڕەنگی ئامادە هەڵبژێرە:</div>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:7px;">
              <button onclick="YariAdmin.setPresetColors('#ef4444','#991b1b','#140305')" style="background:linear-gradient(135deg,#ef4444,#991b1b); color:#fff; border:1px solid #fca5a5; border-radius:11px; padding:9px; font-weight:900; font-size:11.5px; cursor:pointer;">🔴 سوور</button>
              <button onclick="YariAdmin.setPresetColors('#38bdf8','#1d4ed8','#040818')" style="background:linear-gradient(135deg,#38bdf8,#1d4ed8); color:#fff; border:1px solid #bae6fd; border-radius:11px; padding:9px; font-weight:900; font-size:11.5px; cursor:pointer;">🔵 شین</button>
              <button onclick="YariAdmin.setPresetColors('#10b981','#065f46','#02140d')" style="background:linear-gradient(135deg,#10b981,#065f46); color:#fff; border:1px solid #6ee7b7; border-radius:11px; padding:9px; font-weight:900; font-size:11.5px; cursor:pointer;">🟢 سەوز</button>
              <button onclick="YariAdmin.setPresetColors('#c084fc','#6b21a8','#0c041a')" style="background:linear-gradient(135deg,#c084fc,#6b21a8); color:#fff; border:1px solid #e9d5ff; border-radius:11px; padding:9px; font-weight:900; font-size:11.5px; cursor:pointer;">🟣 مۆر</button>
              <button onclick="YariAdmin.setPresetColors('#ff5ca8','#be185d','#18040e')" style="background:linear-gradient(135deg,#ff5ca8,#be185d); color:#fff; border:1px solid #fbcfe8; border-radius:11px; padding:9px; font-weight:900; font-size:11.5px; cursor:pointer;">🌸 پەمەیی</button>
              <button onclick="YariAdmin.setPresetColors('#ffb800','#ff8800','#05030f')" style="background:linear-gradient(135deg,#ffb800,#ff8800); color:#1c0c00; border:1px solid #fef08a; border-radius:11px; padding:9px; font-weight:900; font-size:11.5px; cursor:pointer;">🟡 زێڕین</button>
            </div>

            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; background:rgba(0,0,0,0.35); padding:10px; border-radius:14px;">
              <div style="text-align:center;">
                <div style="font-size:10.5px; margin-bottom:4px;">ڕەنگی سەرەکی</div>
                <input id="admColorPrimary" type="color" value="${curPrimary}" style="width:100%; height:36px; border:none; border-radius:8px; cursor:pointer;">
              </div>
              <div style="text-align:center;">
                <div style="font-size:10.5px; margin-bottom:4px;">ڕەنگی دووەم</div>
                <input id="admColorSecondary" type="color" value="${curSecondary}" style="width:100%; height:36px; border:none; border-radius:8px; cursor:pointer;">
              </div>
              <div style="text-align:center;">
                <div style="font-size:10.5px; margin-bottom:4px;">باکگراوند</div>
                <input id="admColorBg" type="color" value="${curBg}" style="width:100%; height:36px; border:none; border-radius:8px; cursor:pointer;">
              </div>
            </div>

            <input id="admBgImageUrl" type="hidden" value="${curBgImg}">
            <label style="display:flex; align-items:center; justify-content:center; gap:8px; background:rgba(56,189,248,0.18); border:1.5px dashed #38bdf8; border-radius:12px; padding:10px; cursor:pointer; font-size:12px; font-weight:900; color:#bae6fd;">
              <i class="fa-solid fa-image"></i> وێنەی باکگراوندی پەڕەی سەرەکی لە گەلەری
              <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admBgImageUrl', 'admBgPreviewBox', false, 900)">
            </label>
            <div id="admBgPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

            <button onclick="YariAdmin.saveGlobalTheme()" style="width:100%; background:linear-gradient(180deg,#fde047,#f59e0b); color:#1c0c00; border:none; border-radius:12px; padding:11px; font-weight:900; font-size:13px; cursor:pointer;">
              ✅ جێبەجێکردن بۆ هەموو یاریزانەکان
            </button>
            <button onclick="YariAdmin.resetGlobalTheme()" style="width:100%; background:rgba(255,255,255,0.1); color:#cbd5e1; border:none; border-radius:11px; padding:8px; font-weight:800; font-size:11.5px; cursor:pointer;">
              🔄 گەڕاندنەوە بۆ ڕەنگی سەرەتایی
            </button>
          </div>

          <!-- ٢. بەشی گۆڕینی وێنەی ناو هەموو ژوورە دەنگییەکان -->
          <div id="admPane_roombg" style="display:none; flex-direction:column; gap:10px;">
            <div style="font-size:13.5px; font-weight:900; color:#fde047;">🖼️ گۆڕینی وێنەی ناو هەموو ژوورە دەنگییەکان:</div>
            <p style="font-size:11.5px; color:#cbd5e1; line-height:1.5;">
              هەر وێنەیەک لێرە دابنێیت، ڕاستەوخۆ دەبێتە وێنەی باکگراوندی ناو <b>هەموو ژوورەکان</b> بۆ هەموو یاریزانەکان (جگە لە وێنە ئاساییەکەی خۆی).
            </p>

            <input id="admRoomBgData" type="hidden" value="${curRoomBgImg}">
            <label style="display:flex; align-items:center; justify-content:center; gap:8px; background:rgba(255,208,0,0.16); border:2px dashed #ffd000; border-radius:14px; padding:13px; cursor:pointer; font-size:12.5px; font-weight:900; color:#fde047;">
              <i class="fa-solid fa-images"></i> وێنەی ناو ڕووم لە گەلەری هەڵبژێرە
              <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admRoomBgData', 'admRoomBgPreview', false, 960)">
            </label>
            <div id="admRoomBgPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;">
              ${curRoomBgImg ? `<img src="${curRoomBgImg}" style="height:64px; border-radius:10px; border:1.5px solid #ffd000;"> <span style="color:#4ade80; font-size:11px;">وێنەی ئێستای ژوورەکان</span>` : ''}
            </div>

            <div style="background:rgba(0,0,0,0.35); padding:10px; border-radius:13px;">
              <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:5px;">
                <span>ڕووناکی / تاریکیی وێنەی ژوورەکە:</span>
                <b id="admRoomDimVal" style="color:#ffd000;">${Math.round(curRoomDim * 100)}%</b>
              </div>
              <input id="admRoomDimRange" type="range" min="0" max="80" value="${Math.round(curRoomDim * 100)}" oninput="document.getElementById('admRoomDimVal').textContent=this.value+'%'" style="width:100%;">
            </div>

            <div style="background:rgba(0,0,0,0.35); padding:10px; border-radius:13px;">
              <div style="font-size:11.5px; margin-bottom:5px;">شێوازی پڕکردنەوەی شاشەی ژوور:</div>
              <select id="admRoomBgFit" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:10px; padding:8px; color:#fff; font-size:12px;">
                <option value="cover" ${curRoomFit === 'cover' ? 'selected' : ''}>پڕکردنەوەی تەواو بێ تێکچوونی وێنە (Cover)</option>
                <option value="fill" ${curRoomFit === 'fill' ? 'selected' : ''}>کێشانی وێنەکە بە قەد هەموو شاشەکە (Full Stretch)</option>
              </select>
            </div>

            <button onclick="YariAdmin.saveGlobalRoomBg()" style="width:100%; background:linear-gradient(180deg,#fde047,#f59e0b); color:#1c0c00; border:none; border-radius:12px; padding:11px; font-weight:900; font-size:13px; cursor:pointer;">
              ✅ دانانی ئەم وێنەیە بۆ هەموو ژوورەکان
            </button>

            <button onclick="YariAdmin.resetGlobalRoomBg()" style="width:100%; background:rgba(255,255,255,0.1); color:#cbd5e1; border:none; border-radius:11px; padding:9px; font-weight:800; font-size:11.5px; cursor:pointer;">
              🔄 گەڕاندنەوە بۆ وێنە ئاساییەکەی ژوور
            </button>
          </div>

          <!-- ٣. گۆڕینی کارتی یارییەکان -->
          <div id="admPane_cards" style="display:none; flex-direction:column; gap:9px;">
            <div style="font-size:13px; font-weight:900; color:#38bdf8;">گۆڕینی کارتی یاری لە گەلەرییەوە:</div>
            <select id="admTargetCardKey" onchange="YariAdmin.loadCardFormFields()" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.25); border-radius:11px; padding:9px; color:#fff; font-size:12.5px; outline:none;">
              <option value="chess">♟️ کارتی شەترەنج</option>
              <option value="billiard">🎱 کارتی بڵیاردی شاهانە</option>
              <option value="domino">🁣 کارتی دۆمینە</option>
              <option value="ludo">🎲 کارتی لودۆ</option>
              <option value="okay">👑 کارتی ئۆکەی</option>
              <option value="halo-game">🦅 کارتی یاری هەڵۆ</option>
            </select>

            <input id="admCardTitle" type="text" placeholder="ناوی نوێی کارتەکە (ئارەزوومەندانە)..." style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">
            <input id="admCardDesc" type="text" placeholder="نووسینی ژێر ناوەکە (ئارەزوومەندانە)..." style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">

            <input id="admCardImg" type="hidden">
            <label style="display:flex; align-items:center; justify-content:center; gap:8px; background:rgba(255,208,0,0.16); border:1.5px dashed #ffd000; border-radius:12px; padding:10px; cursor:pointer; font-size:12.5px; font-weight:900; color:#fde047;">
              <i class="fa-solid fa-photo-film"></i> وێنەی نوێ لە گەلەری هەڵبژێرە
              <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admCardImg', 'admCardPreviewBox', false, 720)">
            </label>
            <div id="admCardPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

            <label style="display:flex; align-items:center; gap:7px; font-size:12px; cursor:pointer;">
              <input id="admCardHidden" type="checkbox"> شاردنەوەی ئەم کارتە
            </label>

            <button onclick="YariAdmin.saveCardChanges()" style="width:100%; background:#0284c7; color:#fff; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:13px; cursor:pointer;">
              💾 پاشەکەوتکردنی گۆڕانکاریی کارت
            </button>

            <hr style="border-color:rgba(255,255,255,0.1);">
            <div style="font-size:12.5px; font-weight:900; color:#fde047;">➕ زیادکردنی کارتی نوێ:</div>
            <input id="admNewGameTitle" type="text" placeholder="ناوی کارتی نوێ..." style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">
            <input id="admNewGameDesc" type="text" placeholder="وەسفی کورت..." style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">
            <input id="admNewGameUrl" type="text" placeholder="ناوی پەڕەکە (نموونە: rooms.html)" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">

            <input id="admNewGameImg" type="hidden">
            <label style="display:flex; align-items:center; justify-content:center; gap:8px; background:rgba(16,185,129,0.18); border:1.5px dashed #34d399; border-radius:12px; padding:9px; cursor:pointer; font-size:12px; font-weight:900; color:#6ee7b7;">
              <i class="fa-solid fa-image"></i> وێنەی کارت لە گەلەری هەڵبژێرە
              <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admNewGameImg', 'admNewCardPreviewBox', false, 720)">
            </label>
            <div id="admNewCardPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

            <button onclick="YariAdmin.addExtraGameCard()" style="width:100%; background:#10b981; color:#fff; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:12.5px; cursor:pointer;">
              ➕ زیادکردنی کارت
            </button>
            <div id="admExtraGamesList" style="display:flex; flex-direction:column; gap:5px;"></div>
          </div>

          <!-- ٤. قەبارە و پڕکردنەوەی وێنەکان -->
          <div id="admPane_layout" style="display:none; flex-direction:column; gap:10px;">
            <div style="font-size:13px; font-weight:900; color:#fde047;">ڕێکخستنی قەبارە و پڕبوونەوەی وێنە لەناو کارتەکاندا:</div>

            <div style="background:rgba(0,0,0,0.35); padding:10px; border-radius:13px;">
              <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:5px;">
                <span>بەرزیی کارتی یارییەکان:</span>
                <b id="admCardHVal" style="color:#ffd000;">${curCardH}px</b>
              </div>
              <input id="admLayoutCardH" type="range" min="140" max="260" value="${curCardH}" oninput="document.getElementById('admCardHVal').textContent=this.value+'px'; YariAdmin.previewLayoutLive()" style="width:100%;">
            </div>

            <div style="background:rgba(0,0,0,0.35); padding:10px; border-radius:13px;">
              <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:5px;">
                <span>چەمانەوەی گۆشەی کارتەکان:</span>
                <b id="admCardRadVal" style="color:#ffd000;">${curCardRad}px</b>
              </div>
              <input id="admLayoutCardRad" type="range" min="8" max="36" value="${curCardRad}" oninput="document.getElementById('admCardRadVal').textContent=this.value+'px'; YariAdmin.previewLayoutLive()" style="width:100%;">
            </div>

            <div style="background:rgba(0,0,0,0.35); padding:10px; border-radius:13px;">
              <div style="font-size:11.5px; margin-bottom:5px;">شێوازی پڕکردنەوەی وێنە لەناو چوارچێوە:</div>
              <select id="admLayoutImgFit" onchange="YariAdmin.previewLayoutLive()" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:10px; padding:8px; color:#fff; font-size:12px;">
                <option value="cover" ${curImgFit === 'cover' ? 'selected' : ''}>پڕکردنەوەی تەواوی چوارچێوە (Cover)</option>
                <option value="fill" ${curImgFit === 'fill' ? 'selected' : ''}>کێشانی تەواوی وێنە بۆ ناو کارتەکە (Fill)</option>
                <option value="contain" ${curImgFit === 'contain' ? 'selected' : ''}>پیشاندانی هەموو وێنەکە (Contain)</option>
              </select>
            </div>

            <div style="background:rgba(0,0,0,0.35); padding:10px; border-radius:13px;">
              <div style="font-size:11.5px; margin-bottom:5px;">شوێنی جێگیربوونی وێنەکە:</div>
              <select id="admLayoutImgPos" onchange="YariAdmin.previewLayoutLive()" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:10px; padding:8px; color:#fff; font-size:12px;">
                <option value="center center" ${curImgPos === 'center center' ? 'selected' : ''}>ناوەڕاست (Center)</option>
                <option value="center top" ${curImgPos === 'center top' ? 'selected' : ''}>سەرەوە (Top)</option>
                <option value="center bottom" ${curImgPos === 'center bottom' ? 'selected' : ''}>خوارەوە (Bottom)</option>
              </select>
            </div>

            <div style="background:rgba(0,0,0,0.35); padding:10px; border-radius:13px;">
              <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:5px;">
                <span>تاریکیی سێبەری ژێر نووسین:</span>
                <b id="admDarknessVal" style="color:#ffd000;">${Math.round(curDarkness * 100)}%</b>
              </div>
              <input id="admLayoutDarkness" type="range" min="0" max="100" value="${Math.round(curDarkness * 100)}" oninput="document.getElementById('admDarknessVal').textContent=this.value+'%'; YariAdmin.previewLayoutLive()" style="width:100%;">
            </div>

            <button onclick="YariAdmin.saveGlobalLayout()" style="width:100%; background:linear-gradient(180deg,#fde047,#f59e0b); color:#1c0c00; border:none; border-radius:12px; padding:11px; font-weight:900; font-size:13px; cursor:pointer;">
              ✅ پاشەکەوتکردن بۆ هەمووان
            </button>
          </div>

          <!-- ٥. دیارییەکان -->
          <div id="admPane_gifts" style="display:none; flex-direction:column; gap:8px;">
            <div style="font-size:13px; font-weight:900; color:#ffd000;">🎁 زیادکردنی دیاریی نوێ لە گەلەرییەوە:</div>
            <input id="admGiftName" type="text" placeholder="ناوی دیاری..." style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
              <select id="admGiftCurrency" style="background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px; color:#fff; font-size:12px; outline:none;">
                <option value="diamonds">💎 ئەڵماس</option>
                <option value="gold">🪙 گۆڵد</option>
              </select>
              <input id="admGiftPrice" type="number" placeholder="نرخ..." style="background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">
            </div>

            <input id="admGiftImg" type="hidden">
            <label style="display:flex; align-items:center; justify-content:center; gap:8px; background:rgba(255,208,0,0.16); border:1.5px dashed #ffd000; border-radius:12px; padding:10px; cursor:pointer; font-size:12px; font-weight:900; color:#fde047;">
              <i class="fa-solid fa-image"></i> وێنەی دیاری لە گەلەری هەڵبژێرە
              <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admGiftImg', 'admGiftImgPreview', false, 520)">
            </label>
            <div id="admGiftImgPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

            <input id="admGiftVideo" type="hidden">
            <label style="display:flex; align-items:center; justify-content:center; gap:8px; background:rgba(236,72,153,0.16); border:1.5px dashed #f472b6; border-radius:12px; padding:10px; cursor:pointer; font-size:12px; font-weight:900; color:#fbcfe8;">
              <i class="fa-solid fa-video"></i> ڤیدیۆی دیاری لە گەلەری (ئارەزوومەندانە)
              <input type="file" accept="video/mp4,video/webm" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admGiftVideo', 'admGiftVidPreview', true)">
            </label>
            <div id="admGiftVidPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

            <input id="admGiftDuration" type="number" step="0.5" value="5" placeholder="ماوە بە چرکە..." style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">

            <button onclick="YariAdmin.addGlobalGift()" style="width:100%; background:linear-gradient(180deg,#fde047,#f59e0b); color:#1c0c00; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:13px; cursor:pointer;">
              ➕ زیادکردنی دیاری بۆ هەموو ژوورەکان
            </button>
            <div id="admGiftsListBox" style="display:flex; flex-direction:column; gap:6px; max-height:130px; overflow-y:auto;"></div>
          </div>

          <!-- ٦. جزدان و ڕاگەیاندن -->
          <div id="admPane_tools" style="display:none; flex-direction:column; gap:10px;">
            <div style="font-size:13px; font-weight:900; color:#38bdf8;">💎 زیادکردنی باڵانسی خۆت:</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <button onclick="YariAdmin.giveSelfBalance('gold', 500000)" style="background:#d97706; color:#fff; border:none; border-radius:11px; padding:10px; font-weight:900; font-size:12px; cursor:pointer;">+500,000 گۆڵد</button>
              <button onclick="YariAdmin.giveSelfBalance('diamonds', 10000)" style="background:#0284c7; color:#fff; border:none; border-radius:11px; padding:10px; font-weight:900; font-size:12px; cursor:pointer;">+10,000 ئەڵماس</button>
            </div>

            <div style="font-size:13px; font-weight:900; color:#f472b6; margin-top:4px;">📢 پەیامی گشتی بۆ هەموو ژوورەکان:</div>
            <input id="admGlobalMsg" type="text" placeholder="پەیامێک بنووسە..." style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:9px 10px; color:#fff; font-size:12px; outline:none;">
            <button onclick="YariAdmin.sendGlobalAnnouncement()" style="width:100%; background:#ec4899; color:#fff; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:12.5px; cursor:pointer;">ناردنی ڕاگەیاندن</button>
          </div>

        </div>
      </div>
    `;

    overlay.style.display = 'flex';
    this.loadCardFormFields();
    this.renderAdminGiftList();
    this.renderAdminExtraGamesList();
  },

  switchTab(tabName) {
    ['theme', 'roombg', 'cards', 'layout', 'gifts', 'tools'].forEach(t => {
      const pane = document.getElementById(`admPane_${t}`);
      const btn = document.getElementById(`admTabBtn_${t}`);
      if (pane) pane.style.display = (t === tabName) ? 'flex' : 'none';
      if (btn) {
        btn.style.background = (t === tabName) ? '#f59e0b' : 'rgba(255,255,255,0.1)';
        btn.style.color = (t === tabName) ? '#1c0c00' : '#ffffff';
      }
    });
  },

  async saveGlobalRoomBg() {
    if (!this.isAdmin()) return;
    const imgUrl = document.getElementById('admRoomBgData').value.trim();
    if (!imgUrl) {
      alert('تکایە سەرەتا وێنەیەک لە گەلەری هەڵبژێرە!');
      return;
    }
    const rcfg = {
      imageUrl: imgUrl,
      dimOpacity: (Number(document.getElementById('admRoomDimRange').value) || 0) / 100,
      bgFit: document.getElementById('admRoomBgFit').value,
      updatedAt: Date.now()
    };
    this._roomBgConfig = rcfg;
    localStorage.setItem('yk_admin_room_bg', JSON.stringify(rcfg));
    this.applyLiveRoomBackground(rcfg);

    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/room_bg').set(rcfg);
      alert('وێنەکە بۆ ناو هەموو ژوورەکان دانرا ✅');
    }
  },

  async resetGlobalRoomBg() {
    if (!this.isAdmin()) return;
    localStorage.removeItem('yk_admin_room_bg');
    this._roomBgConfig = {};
    this.applyLiveRoomBackground({});
    const prev = document.getElementById('admRoomBgPreview');
    if (prev) prev.innerHTML = '';
    const hidden = document.getElementById('admRoomBgData');
    if (hidden) hidden.value = '';
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/room_bg').remove();
      alert('ژوورەکان گەڕانەوە سەر وێنە ئاساییەکەی خۆیان ✅');
    }
  },

  previewLayoutLive() {
    const lcfg = {
      cardHeight: Number(document.getElementById('admLayoutCardH').value) || 190,
      cardRadius: Number(document.getElementById('admLayoutCardRad').value),
      imageFit: document.getElementById('admLayoutImgFit').value,
      imagePosition: document.getElementById('admLayoutImgPos').value,
      overlayDarkness: (Number(document.getElementById('admLayoutDarkness').value) || 0) / 100
    };
    this.applyLiveLayout(lcfg);
    return lcfg;
  },

  async saveGlobalLayout() {
    if (!this.isAdmin()) return;
    const lcfg = this.previewLayoutLive();
    this._layoutConfig = lcfg;
    localStorage.setItem('yk_admin_layout', JSON.stringify(lcfg));
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/layout').set(lcfg);
      alert('قەبارە و شێوازە نوێیەکە پاشەکەوت کرا ✅');
    }
  },

  setPresetColors(p, s, bg) {
    document.getElementById('admColorPrimary').value = p;
    document.getElementById('admColorSecondary').value = s;
    document.getElementById('admColorBg').value = bg;
    this.saveGlobalTheme();
  },

  async saveGlobalTheme() {
    if (!this.isAdmin()) return;
    const cfg = {
      primaryColor: document.getElementById('admColorPrimary').value,
      secondaryColor: document.getElementById('admColorSecondary').value,
      bgColor: document.getElementById('admColorBg').value,
      bgImage: document.getElementById('admBgImageUrl').value.trim(),
      updatedAt: Date.now()
    };
    this.applyLiveTheme(cfg);
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/theme').set(cfg);
    }
  },

  async resetGlobalTheme() {
    if (!this.isAdmin()) return;
    localStorage.removeItem('yk_admin_theme');
    this._themeConfig = {};
    this.applyLiveTheme({});
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/theme').remove();
    }
  },

  loadCardFormFields() {
    const key = document.getElementById('admTargetCardKey')?.value;
    if (!key) return;
    const cur = this._gameCardsConfig[key] || {};
    document.getElementById('admCardTitle').value = cur.title || '';
    document.getElementById('admCardDesc').value = cur.desc || '';
    document.getElementById('admCardImg').value = cur.img || '';
    document.getElementById('admCardHidden').checked = !!cur.hidden;
    const prev = document.getElementById('admCardPreviewBox');
    if (prev) prev.innerHTML = cur.img ? `<img src="${cur.img}" style="height:48px; width:48px; object-fit:cover; border-radius:8px;">` : '';
  },

  async saveCardChanges() {
    if (!this.isAdmin()) return;
    const key = document.getElementById('admTargetCardKey').value;
    const data = {
      title: document.getElementById('admCardTitle').value.trim(),
      desc: document.getElementById('admCardDesc').value.trim(),
      img: document.getElementById('admCardImg').value.trim(),
      hidden: document.getElementById('admCardHidden').checked
    };
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/game_cards/${key}`).set(data);
      alert('گۆڕانکاریی کارتەکە پاشەکەوت کرا ✅');
    }
  },

  async addExtraGameCard() {
    if (!this.isAdmin()) return;
    const title = document.getElementById('admNewGameTitle').value.trim();
    const desc = document.getElementById('admNewGameDesc').value.trim();
    const img = document.getElementById('admNewGameImg').value.trim() || 'images.png/controller.png';
    const url = document.getElementById('admNewGameUrl').value.trim() || 'rooms.html';
    if (!title) { alert('ناوی کارتەکە بنووسە!'); return; }

    const id = 'card_' + Date.now();
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/extra_games/${id}`).set({ id, title, desc, img, url });
      document.getElementById('admNewGameTitle').value = '';
      document.getElementById('admNewGameDesc').value = '';
      document.getElementById('admNewGameImg').value = '';
      document.getElementById('admNewGameUrl').value = '';
      document.getElementById('admNewCardPreviewBox').innerHTML = '';
      alert('کارتی نوێ زیاد کرا ✅');
    }
  },

  async removeExtraGameCard(id) {
    if (!this.isAdmin()) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/extra_games/${id}`).remove();
    }
  },

  renderAdminExtraGamesList() {
    const box = document.getElementById('admExtraGamesList');
    if (!box) return;
    box.innerHTML = this._extraGames.map(g => `
      <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.06); padding:6px 10px; border-radius:10px; font-size:11.5px;">
        <span>🎮 <b>${g.title}</b></span>
        <button onclick="YariAdmin.removeExtraGameCard('${g.id}')" style="background:#dc2626; border:none; color:#fff; border-radius:7px; padding:2px 8px; font-size:10.5px; cursor:pointer;">سڕینەوە</button>
      </div>
    `).join('');
  },

  async addGlobalGift() {
    if (!this.isAdmin()) return;
    const name = document.getElementById('admGiftName').value.trim();
    const currency = document.getElementById('admGiftCurrency').value;
    const price = Math.max(1, Number(document.getElementById('admGiftPrice').value) || 100);
    const img = document.getElementById('admGiftImg').value.trim() || 'images.png/controller.png';
    const video = document.getElementById('admGiftVideo').value.trim();
    const duration = Math.max(2, Number(document.getElementById('admGiftDuration').value) || 5);

    if (!name) { alert('تکایە ناوی دیارییەکە بنووسە!'); return; }

    const id = 'adm_gift_' + Date.now();
    const newGift = { id, name, currency, price, img, video, duration };

    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/extra_gifts/${id}`).set(newGift);
      document.getElementById('admGiftName').value = '';
      document.getElementById('admGiftPrice').value = '';
      document.getElementById('admGiftImg').value = '';
      document.getElementById('admGiftVideo').value = '';
      document.getElementById('admGiftImgPreview').innerHTML = '';
      document.getElementById('admGiftVidPreview').innerHTML = '';
      alert('دیارییەکە زیاد کرا بۆ هەموو یاریزانەکان ✅');
    }
  },

  async removeGlobalGift(giftId) {
    if (!this.isAdmin() || !confirm('ئەم دیارییە بسڕێتەوە؟')) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/extra_gifts/${giftId}`).remove();
    }
  },

  renderAdminGiftList() {
    const box = document.getElementById('admGiftsListBox');
    if (!box) return;
    if (!this._extraGifts.length) {
      box.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center;">هێشتا هیچ دیارییەکی زیادەت دانەناوە.</div>';
      return;
    }
    box.innerHTML = this._extraGifts.map(g => `
      <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.06); padding:6px 10px; border-radius:10px; font-size:11.5px;">
        <span>${g.video ? '🎬' : '🖼️'} <b>${g.name}</b> (${g.price} ${g.currency === 'gold' ? '🪙' : '💎'})</span>
        <button onclick="YariAdmin.removeGlobalGift('${g.id}')" style="background:#dc2626; border:none; color:#fff; border-radius:7px; padding:2px 8px; font-size:10.5px; cursor:pointer;">سڕینەوە</button>
      </div>
    `).join('');
  },

  giveSelfBalance(type, amount) {
    if (!this.isAdmin()) return;
    if (window.YariWallet) {
      if (type === 'gold' && typeof YariWallet.addGold === 'function') YariWallet.addGold(amount);
      if (type === 'diamonds' && typeof YariWallet.addDiamonds === 'function') YariWallet.addDiamonds(amount);
      alert(`+${amount.toLocaleString()} زیاد کرا بۆ جزدانەکەت ✅`);
    }
  },

  async sendGlobalAnnouncement() {
    if (!this.isAdmin()) return;
    const txt = document.getElementById('admGlobalMsg').value.trim();
    if (!txt) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('global_room_broadcasts').push({
        type: 'gift',
        itemName: txt,
        roomId: 'room_7701',
        roomTitle: 'پەیامی بەڕێوەبەر 👑',
        senderName: 'ئەدمین',
        ts: Date.now()
      });
      document.getElementById('admGlobalMsg').value = '';
      alert('ڕاگەیاندنەکە بۆ هەموو ژوورەکان نێردرا ✅');
    }
  }
};

YariAdmin.init();