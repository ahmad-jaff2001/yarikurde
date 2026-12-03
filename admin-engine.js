// ============================================================================
// YARI KURDI - ULTRA 4K ROYAL ADMIN STUDIO & LIVE VISUAL EDITOR (v5.0)
// LOCKED EXCLUSIVELY TO: ah6753038@gmail.com
// ============================================================================

const YK_ADMIN_EMAILS = ['ah6753038@gmail.com', 'mohamadxaki8@gmail.com'];

window.YariAdmin = {
  _isOwner: false,
  _extraGifts: [],
  _themeConfig: {},
  _gameCardsConfig: {},
  _extraGames: [],
  _layoutConfig: {},
  _roomBgConfig: {},
  _heroConfig: {},
  _liveEditsMap: {},
  _visualEditActive: false,
  _authAttached: false,

  isAdmin() {
    return this._isOwner === true;
  },

  // پاشەکەوتکردنی سەلامەت لە localStorage بێ ئەوەی هەرگیز QuotaExceededError بدات
  safeStorageSet(key, dataObj) {
    try {
      const str = JSON.stringify(dataObj);
      if (str.length > 1800000) {
        localStorage.removeItem(key);
        return false;
      }
      localStorage.setItem(key, str);
      return true;
    } catch (e) {
      try {
        localStorage.removeItem('yk_admin_extra_gifts');
        localStorage.removeItem('yk_admin_room_bg');
        localStorage.removeItem('yk_admin_theme');
      } catch (_) {}
      return false;
    }
  },

  showToast(msg, isError = false) {
    let t = document.getElementById('ykAdmToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'ykAdmToast';
      t.style.cssText = `
        position: fixed;
        top: 22px;
        left: 50%;
        transform: translateX(-50%) translateY(-90px);
        z-index: 9999999;
        padding: 12px 22px;
        border-radius: 999px;
        font-family: 'Vazirmatn', sans-serif;
        font-size: 13px;
        font-weight: 900;
        color: #fff;
        box-shadow: 0 14px 35px rgba(0,0,0,0.85);
        transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        pointer-events: none;
        direction: rtl;
        white-space: nowrap;
      `;
      document.body.appendChild(t);
    }
    t.style.background = isError
      ? 'linear-gradient(135deg, #e11d48, #881337)'
      : 'linear-gradient(135deg, #10b981, #047857)';
    t.style.border = isError ? '2px solid #fda4af' : '2px solid #6ee7b7';
    t.textContent = msg;
    requestAnimationFrame(() => {
      t.style.transform = 'translateX(-50%) translateY(0)';
    });
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      t.style.transform = 'translateX(-50%) translateY(-90px)';
    }, 2800);
  },

  init() {
    this.cleanOverflowStorage();
    this.injectAdminStudioCSS();
    this.applyCachedVisualsImmediately();
    this.startFirebaseSyncLoop();
  },

  cleanOverflowStorage() {
    try {
      const rawGifts = localStorage.getItem('yk_admin_extra_gifts');
      if (rawGifts && rawGifts.length > 1500000) {
        localStorage.removeItem('yk_admin_extra_gifts');
      }
    } catch (e) {}
  },

  injectAdminStudioCSS() {
    if (document.getElementById('ykAdmStudioBaseCSS')) return;
    const st = document.createElement('style');
    st.id = 'ykAdmStudioBaseCSS';
    st.textContent = `
      #ykAdminOverlay {
        position: fixed;
        inset: 0;
        background: rgba(2, 5, 18, 0.88);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        z-index: 999998;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 12px;
        direction: rtl;
        font-family: 'Vazirmatn', sans-serif;
        color: #fff;
      }
      .yk-adm-window {
        width: 100%;
        max-width: 470px;
        max-height: 92dvh;
        background:
          radial-gradient(circle at 50% 0%, rgba(255, 184, 0, 0.18) 0%, transparent 55%),
          radial-gradient(circle at 0% 100%, rgba(56, 189, 248, 0.14) 0%, transparent 50%),
          linear-gradient(180deg, #101942 0%, #070b20 100%);
        border: 2px solid rgba(255, 200, 55, 0.75);
        border-bottom: 5px solid #92400e;
        border-radius: 28px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.96), 0 0 35px rgba(255, 184, 0, 0.22);
      }
      .yk-adm-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 16px;
        background: linear-gradient(90deg, rgba(255, 184, 0, 0.14), rgba(30, 58, 138, 0.25));
        border-bottom: 1px solid rgba(255, 208, 0, 0.25);
      }
      .yk-adm-nav {
        display: flex;
        gap: 6px;
        padding: 9px 12px;
        background: rgba(3, 6, 20, 0.65);
        overflow-x: auto;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .yk-adm-nav::-webkit-scrollbar { display: none; }
      .yk-adm-tab {
        flex-shrink: 0;
        padding: 8px 13px;
        border-radius: 13px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-bottom: 3px solid rgba(0, 0, 0, 0.5);
        background: rgba(20, 32, 80, 0.7);
        color: #cbd5e1;
        font-size: 11.5px;
        font-weight: 900;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: all 0.18s ease;
      }
      .yk-adm-tab.active {
        background: linear-gradient(180deg, #ffe566 0%, #f59e0b 65%, #b45309 100%);
        color: #1c0c00;
        border-color: #fffbeb;
        border-bottom-color: #78350f;
        box-shadow: 0 4px 15px rgba(245, 158, 11, 0.45);
        transform: translateY(-1px);
      }
      .yk-adm-body {
        padding: 14px;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .yk-adm-card {
        background: rgba(9, 15, 42, 0.82);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 18px;
        padding: 13px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        box-shadow: inset 0 1px 3px rgba(255, 255, 255, 0.08);
      }
      .yk-adm-inp {
        width: 100%;
        background: #040817;
        border: 1.5px solid rgba(148, 163, 184, 0.28);
        border-radius: 12px;
        padding: 9px 12px;
        color: #fff;
        font-size: 12px;
        font-weight: 700;
        outline: none;
        transition: border-color 0.15s;
      }
      .yk-adm-inp:focus { border-color: #fbbf24; }
      .yk-adm-upload {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        background: linear-gradient(135deg, rgba(56, 189, 248, 0.15), rgba(255, 184, 0, 0.12));
        border: 1.5px dashed #ffd000;
        border-radius: 14px;
        padding: 11px;
        cursor: pointer;
        font-size: 12px;
        font-weight: 900;
        color: #fde047;
        transition: transform 0.12s, background 0.15s;
      }
      .yk-adm-upload:active { transform: scale(0.98); }
      .yk-adm-btn-gold {
        width: 100%;
        background: linear-gradient(180deg, #ffe566 0%, #f59e0b 60%, #d97706 100%);
        color: #1c0c00;
        border: 1.5px solid #fffbeb;
        border-bottom: 4px solid #78350f;
        border-radius: 14px;
        padding: 11px;
        font-weight: 900;
        font-size: 13px;
        cursor: pointer;
        box-shadow: 0 8px 20px rgba(245, 158, 11, 0.35);
        transition: transform 0.12s;
      }
      .yk-adm-btn-gold:active { transform: translateY(2px); }
      .yk-adm-preset-chip {
        border-radius: 13px;
        padding: 10px 6px;
        font-weight: 900;
        font-size: 11.5px;
        cursor: pointer;
        border: 1.5px solid rgba(255,255,255,0.4);
        border-bottom: 3.5px solid rgba(0,0,0,0.55);
        text-shadow: 0 1px 3px rgba(0,0,0,0.7);
        transition: transform 0.12s;
      }
      .yk-adm-preset-chip:active { transform: scale(0.94); }
      .yk-visual-edit-highlight:hover {
        outline: 2.5px dashed #fde047 !important;
        outline-offset: 3px !important;
        cursor: pointer !important;
      }
    `;
    document.head.appendChild(st);
  },

  applyCachedVisualsImmediately() {
    try {
      this._extraGifts = JSON.parse(localStorage.getItem('yk_admin_extra_gifts') || '[]');
      this._themeConfig = JSON.parse(localStorage.getItem('yk_admin_theme') || '{}');
      this._gameCardsConfig = JSON.parse(localStorage.getItem('yk_admin_game_cards') || '{}');
      this._extraGames = JSON.parse(localStorage.getItem('yk_admin_extra_games') || '[]');
      this._layoutConfig = JSON.parse(localStorage.getItem('yk_admin_layout') || '{}');
      this._roomBgConfig = JSON.parse(localStorage.getItem('yk_admin_room_bg') || '{}');
      this._heroConfig = JSON.parse(localStorage.getItem('yk_admin_hero') || '{}');
      this._liveEditsMap = JSON.parse(localStorage.getItem('yk_admin_live_edits') || '{}');
    } catch (e) {}

    this.applyLiveTheme(this._themeConfig);
    this.applyLiveLayout(this._layoutConfig);
    this.applyLiveRoomBackground(this._roomBgConfig);
    this.applyLiveHeroBanner(this._heroConfig);
    this.applyLiveGameCards(this._gameCardsConfig, this._extraGames);
    this.applyPointAndClickEdits(this._liveEditsMap);
  },

  startFirebaseSyncLoop() {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts++;
      if (window.firebase && firebase.apps && firebase.apps.length) {
        clearInterval(timer);
        this.bindRealtimeDatabase();
        this.bindOwnerAuth();
      } else if (attempts > 45) {
        clearInterval(timer);
      }
    }, 220);
  },

  bindOwnerAuth() {
    if (this._authAttached || !firebase.auth) return;
    this._authAttached = true;

    const checkUser = (user) => {
      const email = (user && user.email) ? user.email.trim().toLowerCase() : '';
      if (YK_ADMIN_EMAILS.includes(email)) {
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

    // گوێگرتن لە دیارییەکان بێ هەڵەی QuotaExceededError
    db.ref('system_config/extra_gifts').on('value', (snap) => {
      const val = snap.val();
      const list = val ? Object.values(val) : [];
      this._extraGifts = list;
      this.safeStorageSet('yk_admin_extra_gifts', list);

      // گونجاندن لەگەڵ voice-room.html تەنانەت کاتێک فایلەکەی گەورە بێت
      if (typeof window.getFullGiftList === 'function' && typeof GIFTS_CATALOG !== 'undefined') {
        window.getFullGiftList = () => [...GIFTS_CATALOG, ...(window.YariAdmin._extraGifts || [])];
      }
      if (typeof preloadGiftVideos === 'function') preloadGiftVideos();
      if (typeof renderGiftsGrid === 'function') renderGiftsGrid();
      if (this._isOwner) this.renderAdminGiftList();
    });

    db.ref('system_config/theme').on('value', (snap) => {
      const cfg = snap.val() || {};
      this._themeConfig = cfg;
      this.safeStorageSet('yk_admin_theme', cfg);
      this.applyLiveTheme(cfg);
      this.applyLiveRoomBackground(this._roomBgConfig);
    });

    db.ref('system_config/room_bg').on('value', (snap) => {
      const rcfg = snap.val() || {};
      this._roomBgConfig = rcfg;
      this.safeStorageSet('yk_admin_room_bg', rcfg);
      this.applyLiveRoomBackground(rcfg);
    });

    db.ref('system_config/layout').on('value', (snap) => {
      const lcfg = snap.val() || {};
      this._layoutConfig = lcfg;
      this.safeStorageSet('yk_admin_layout', lcfg);
      this.applyLiveLayout(lcfg);
    });

    db.ref('system_config/hero').on('value', (snap) => {
      const hcfg = snap.val() || {};
      this._heroConfig = hcfg;
      this.safeStorageSet('yk_admin_hero', hcfg);
      this.applyLiveHeroBanner(hcfg);
    });

    db.ref('system_config/game_cards').on('value', (snap) => {
      const cards = snap.val() || {};
      this._gameCardsConfig = cards;
      this.safeStorageSet('yk_admin_game_cards', cards);
      this.applyLiveGameCards(cards, this._extraGames);
    });

    db.ref('system_config/extra_games').on('value', (snap) => {
      const val = snap.val();
      const list = val ? Object.values(val) : [];
      this._extraGames = list;
      this.safeStorageSet('yk_admin_extra_games', list);
      this.applyLiveGameCards(this._gameCardsConfig, list);
      if (this._isOwner) this.renderAdminExtraGamesList();
    });

    db.ref('system_config/live_edits').on('value', (snap) => {
      const map = snap.val() || {};
      this._liveEditsMap = map;
      this.safeStorageSet('yk_admin_live_edits', map);
      this.applyPointAndClickEdits(map);
    });
  },

  processImageFromGallery(file, maxW = 720, quality = 0.84) {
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

  async handleGalleryPick(inputEl, targetHiddenId, previewBoxId, isVideo = false, maxW = 720) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const preview = document.getElementById(previewBoxId);
    if (preview) preview.innerHTML = '<span style="color:#fde047; font-size:11px;">⏳ خەریکی ئامادەکردنە...</span>';

    try {
      const dataUrl = isVideo
        ? await this.processVideoFromGallery(file)
        : await this.processImageFromGallery(file, maxW, 0.84);

      document.getElementById(targetHiddenId).value = dataUrl;
      if (preview) {
        preview.innerHTML = isVideo
          ? `<span style="color:#4ade80; font-size:11.5px; font-weight:800;">✅ ڤیدیۆ ئامادەیە (${file.name})</span>`
          : `<img src="${dataUrl}" style="height:52px; width:52px; object-fit:cover; border-radius:10px; border:1.5px solid #ffd000;"> <span style="color:#4ade80; font-size:11px; font-weight:800;">✅ هەڵبژێردرا</span>`;
      }
    } catch (err) {
      if (preview) preview.innerHTML = `<span style="color:#fb7185; font-size:11px;">❌ ${err.message || 'هەڵە'}</span>`;
    }
  },

  // ==========================================================================
  // ١. جێبەجێکردنی ڕەنگ و باکگراوندی گشتی
  // ==========================================================================
  applyLiveTheme(cfg) {
    let styleTag = document.getElementById('ykAdminDynamicThemeStyle');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'ykAdminDynamicThemeStyle';
      document.head.appendChild(styleTag);
    }

    if (!cfg || (!cfg.primaryColor && !cfg.bgImage)) {
      styleTag.textContent = '';
      return;
    }

    const p = cfg.primaryColor || '#ffb800';
    const s = cfg.secondaryColor || '#ff8800';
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
        background-image: linear-gradient(to bottom, rgba(5, 3, 15, 0.55), rgba(5, 3, 15, 0.92)), ${bgImg} !important;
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

  // ==========================================================================
  // ٢. جێبەجێکردنی وێنەی ناو هەموو ژوورە دەنگییەکان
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
          linear-gradient(180deg, rgba(4, 8, 24, ${dim}) 0%, rgba(3, 6, 20, ${Math.min(0.95, dim + 0.3)}) 100%),
          url('${rcfg.imageUrl}') !important;
        background-position: center center !important;
        background-size: ${fitMode === 'fill' ? '100% 100%' : 'cover'} !important;
        background-repeat: no-repeat !important;
      }
    `;
  },

  // ==========================================================================
  // ٣. جێبەجێکردنی بانەری سەرەکی و کارەکتەر و بەم زووانە
  // ==========================================================================
  applyLiveHeroBanner(hcfg) {
    if (!hcfg) return;
    const heroTitle = document.querySelector('.hero-title');
    const heroSub = document.querySelector('.hero-sub');
    const heroChar = document.querySelector('.hero-character');
    const heroBtnTxt = document.querySelector('.join-btn span');
    const comingSoonImg = document.querySelector('.coming-soon-img-box img');

    if (heroTitle && hcfg.titleTop) {
      heroTitle.innerHTML = `${hcfg.titleTop} <span>${hcfg.titleGold || ''}</span>`;
    }
    if (heroSub && hcfg.subtitle) heroSub.textContent = hcfg.subtitle;
    if (heroBtnTxt && hcfg.btnText) heroBtnTxt.textContent = hcfg.btnText;
    if (heroChar && hcfg.charImg) heroChar.src = hcfg.charImg;
    if (comingSoonImg && hcfg.comingSoonImg) comingSoonImg.src = hcfg.comingSoonImg;
  },

  // ==========================================================================
  // ٤. جێبەجێکردنی قەبارەی کارتەکان و وێنەکان
  // ==========================================================================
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
      }
      .game-card .card-overlay {
        background: linear-gradient(to top, rgba(5, 3, 15, ${overlayOpacity}) 8%, rgba(5, 3, 15, 0.15) 55%, transparent 100%) !important;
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
        if (imgEl && custom.img) imgEl.src = custom.img;
      }
    });

    grid.querySelectorAll('.yk-admin-custom-game').forEach(el => el.remove());

    if (Array.isArray(extraGames)) {
      extraGames.forEach((g) => {
        const div = document.createElement('div');
        div.className = 'game-card card-chess yk-admin-custom-game';
        div.onclick = () => { if (g.url) window.location.href = g.url; };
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

  // ==========================================================================
  // ٥. مەکینەی دەستکاریکردنی ڕاستەوخۆی سەر شاشە (Point & Click Live Editor)
  // ==========================================================================
  applyPointAndClickEdits(map) {
    if (!map) return;
    const pageKey = (location.pathname.split('/').pop() || 'index.html').replace(/[^a-zA-Z0-9]/g, '_');
    const pageEdits = map[pageKey];
    if (!pageEdits) return;

    Object.entries(pageEdits).forEach(([selector, val]) => {
      try {
        const el = document.querySelector(selector);
        if (!el) return;
        if (val.type === 'text' && val.text !== undefined) {
          el.textContent = val.text;
        } else if (val.type === 'img' && val.src) {
          el.src = val.src;
        }
      } catch (e) {}
    });
  },

  buildUniqueSelector(el) {
    if (el.id) return `#${el.id}`;
    const path = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body) {
      let sel = cur.tagName.toLowerCase();
      if (cur.id) {
        path.unshift(`#${cur.id}`);
        break;
      }
      const parent = cur.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(c => c.tagName === cur.tagName);
        if (siblings.length > 1) {
          sel += `:nth-of-type(${siblings.indexOf(cur) + 1})`;
        }
      }
      path.unshift(sel);
      cur = parent;
    }
    return path.join(' > ');
  },

  toggleVisualPointAndClickMode() {
    if (!this.isAdmin()) return;
    const overlay = document.getElementById('ykAdminOverlay');
    if (overlay) overlay.style.display = 'none';

    this._visualEditActive = !this._visualEditActive;

    if (this._visualEditActive) {
      this.showToast('🎯 دۆخی دەستکاری چالاکە: پەنجە بنێ بە هەر نووسین یان وێنەیەکدا بۆ گۆڕینی!');
      document.body.classList.add('yk-visual-editing');

      let exitBar = document.getElementById('ykVisualEditBar');
      if (!exitBar) {
        exitBar = document.createElement('div');
        exitBar.id = 'ykVisualEditBar';
        exitBar.style.cssText = `
          position: fixed;
          top: 12px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 9999995;
          background: linear-gradient(135deg, #f59e0b, #b45309);
          border: 2px solid #fffbeb;
          color: #1c0c00;
          padding: 7px 16px;
          border-radius: 999px;
          font-family: 'Vazirmatn', sans-serif;
          font-size: 12px;
          font-weight: 900;
          display: flex;
          align-items: center;
          gap: 10px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.85);
          direction: rtl;
        `;
        exitBar.innerHTML = `
          <span>🎯 پەنجە بنێ بە هەر شتێکدا بۆ گۆڕینی</span>
          <button onclick="YariAdmin.toggleVisualPointAndClickMode()" style="background:#1c0c00; color:#fde047; border:none; border-radius:99px; padding:3px 10px; font-weight:900; font-size:11px; cursor:pointer;">تەواو ✕</button>
        `;
        document.body.appendChild(exitBar);
      }

      this._boundVisualClickHandler = (e) => {
        if (!this._visualEditActive) return;
        const target = e.target;
        if (target.closest('#ykVisualEditBar') || target.closest('#ykAdminFab') || target.closest('#ykAdminOverlay')) return;

        e.preventDefault();
        e.stopPropagation();

        const selector = this.buildUniqueSelector(target);
        const pageKey = (location.pathname.split('/').pop() || 'index.html').replace(/[^a-zA-Z0-9]/g, '_');
        const safeKey = btoa(unescape(encodeURIComponent(selector))).replace(/[^a-zA-Z0-9]/g, '');

        if (target.tagName === 'IMG') {
          const inp = document.createElement('input');
          inp.type = 'file';
          inp.accept = 'image/*';
          inp.onchange = async () => {
            if (!inp.files || !inp.files[0]) return;
            this.showToast('⏳ خەریکی گۆڕینی وێنەکەیە...');
            const dataUrl = await this.processImageFromGallery(inp.files[0], 720, 0.85);
            target.src = dataUrl;
            if (window.firebase && firebase.apps.length) {
              await firebase.database().ref(`system_config/live_edits/${pageKey}/${safeKey}`).set({
                selector,
                type: 'img',
                src: dataUrl
              });
              this.showToast('✅ وێنەکە گۆڕدرا بۆ هەموو یاریزانەکان!');
            }
          };
          inp.click();
        } else {
          const curTxt = target.textContent.trim();
          const nextTxt = prompt('نووسینە نوێیەکە بنووسە:', curTxt);
          if (nextTxt !== null && nextTxt.trim() !== '') {
            target.textContent = nextTxt.trim();
            if (window.firebase && firebase.apps.length) {
              firebase.database().ref(`system_config/live_edits/${pageKey}/${safeKey}`).set({
                selector,
                type: 'text',
                text: nextTxt.trim()
              });
              this.showToast('✅ نووسینەکە گۆڕدرا بۆ هەموو یاریزانەکان!');
            }
          }
        }
      };

      document.addEventListener('click', this._boundVisualClickHandler, true);
    } else {
      document.getElementById('ykVisualEditBar')?.remove();
      if (this._boundVisualClickHandler) {
        document.removeEventListener('click', this._boundVisualClickHandler, true);
      }
      this.showToast('✅ دۆخی دەستکاریی ڕاستەوخۆ داخرا');
    }
  },

  mountFloatingButton() {
    if (document.getElementById('ykAdminFab')) return;

    const btn = document.createElement('button');
    btn.id = 'ykAdminFab';
    btn.title = 'ستۆدیۆی کۆنترۆڵی خاوەنی ئەپ';
    btn.innerHTML = '<i class="fa-solid fa-crown"></i>';
    btn.style.cssText = `
      position: fixed;
      bottom: 96px;
      left: 14px;
      z-index: 999990;
      width: 50px;
      height: 50px;
      border-radius: 50%;
      background: linear-gradient(180deg, #fff08a 0%, #f59e0b 55%, #b45309 100%);
      border: 2.5px solid #ffffff;
      color: #1c0c00;
      font-size: 21px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.85), 0 0 22px rgba(250, 204, 21, 0.85);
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

    const hTop = this._heroConfig.titleTop || 'ژووری';
    const hGold = this._heroConfig.titleGold || 'گفتوگۆ و دەنگ';
    const hSub = this._heroConfig.subtitle || 'قسە بکە • یاری بکە • هاوڕێ بگرە';
    const hBtn = this._heroConfig.btnText || 'ئێستا بەشداربە';

    overlay.innerHTML = `
      <div class="yk-adm-window">
        <div class="yk-adm-top">
          <div style="display:flex; align-items:center; gap:9px;">
            <span style="font-size:20px;">👑</span>
            <div>
              <div style="font-size:15px; font-weight:900; color:#fde047;">ستۆدیۆی باڵای بەڕێوەبەر (VIP Admin)</div>
              <div style="font-size:10px; color:#93c5fd;">کۆنترۆڵی ١٠٠٪ـی هەموو ئەپەکە بەبێ نووسینی کۆد</div>
            </div>
          </div>
          <button onclick="document.getElementById('ykAdminOverlay').style.display='none'" style="width:34px; height:34px; border-radius:50%; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.1); color:#fff; cursor:pointer; font-weight:900;">✕</button>
        </div>

        <!-- دوگمەی ئەفسوناویی دەستکاریی ڕاستەوخۆی سەر شاشە -->
        <div style="padding:8px 12px 4px; background:rgba(3,6,20,0.65);">
          <button onclick="YariAdmin.toggleVisualPointAndClickMode()" style="width:100%; background:linear-gradient(90deg, #ec4899, #8b5cf6, #2563eb); color:#fff; border:1.5px solid #fde047; border-radius:14px; padding:9px; font-weight:900; font-size:12px; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:7px; box-shadow:0 6px 18px rgba(139,92,246,0.45);">
            <span>🎯</span>
            <span>دەستکاریکردنی ڕاستەوخۆ لەسەر شاشە (پەنجە بنێ بە هەر شتێکدا بۆ گۆڕینی)</span>
          </button>
        </div>

        <div class="yk-adm-nav">
          <button onclick="YariAdmin.switchTab('theme')" id="admTabBtn_theme" class="yk-adm-tab active">🎨 ڕەنگ و تیم</button>
          <button onclick="YariAdmin.switchTab('roombg')" id="admTabBtn_roombg" class="yk-adm-tab">🖼️ وێنەی ژوور</button>
          <button onclick="YariAdmin.switchTab('hero')" id="admTabBtn_hero" class="yk-adm-tab">✨ بانەری سەرەوە</button>
          <button onclick="YariAdmin.switchTab('cards')" id="admTabBtn_cards" class="yk-adm-tab">🎮 کارتی یاری</button>
          <button onclick="YariAdmin.switchTab('layout')" id="admTabBtn_layout" class="yk-adm-tab">📐 قەبارە</button>
          <button onclick="YariAdmin.switchTab('gifts')" id="admTabBtn_gifts" class="yk-adm-tab">🎁 دیارییەکان</button>
          <button onclick="YariAdmin.switchTab('tools')" id="admTabBtn_tools" class="yk-adm-tab">💎 جزدان و پەیام</button>
        </div>

        <div class="yk-adm-body">

          <!-- ١. تابی ڕەنگ و باکگراوندی گشتی -->
          <div id="admPane_theme" style="display:flex; flex-direction:column; gap:10px;">
            <div class="yk-adm-card">
              <div style="font-size:12.5px; font-weight:900; color:#fde047;">⚡ ڕەنگی ئامادە (بە یەک کلیک دەچەسپێت):</div>
              <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px;">
                <button class="yk-adm-preset-chip" onclick="YariAdmin.setPresetColors('#ef4444','#991b1b','#140305')" style="background:linear-gradient(135deg,#ef4444,#991b1b); color:#fff;">🔴 سووری شاهانە</button>
                <button class="yk-adm-preset-chip" onclick="YariAdmin.setPresetColors('#38bdf8','#1d4ed8','#040818')" style="background:linear-gradient(135deg,#38bdf8,#1d4ed8); color:#fff;">🔵 شینی ئاسمانی</button>
                <button class="yk-adm-preset-chip" onclick="YariAdmin.setPresetColors('#10b981','#065f46','#02140d')" style="background:linear-gradient(135deg,#10b981,#065f46); color:#fff;">🟢 سەوزی زمردی</button>
                <button class="yk-adm-preset-chip" onclick="YariAdmin.setPresetColors('#c084fc','#6b21a8','#0c041a')" style="background:linear-gradient(135deg,#c084fc,#6b21a8); color:#fff;">🟣 مۆری شاهانە</button>
                <button class="yk-adm-preset-chip" onclick="YariAdmin.setPresetColors('#ff5ca8','#be185d','#18040e')" style="background:linear-gradient(135deg,#ff5ca8,#be185d); color:#fff;">🌸 پەمەیی</button>
                <button class="yk-adm-preset-chip" onclick="YariAdmin.setPresetColors('#ffb800','#ff8800','#05030f')" style="background:linear-gradient(135deg,#ffb800,#ff8800); color:#1c0c00;">🟡 زێڕینی شاهانە</button>
              </div>
            </div>

            <div class="yk-adm-card">
              <div style="font-size:12px; font-weight:900; color:#bae6fd;">🎨 یان ڕەنگی دڵخوازی خۆت دروست بکە:</div>
              <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px;">
                <div style="text-align:center;">
                  <div style="font-size:10.5px; margin-bottom:4px;">ڕەنگی سەرەکی</div>
                  <input id="admColorPrimary" type="color" value="${curPrimary}" oninput="YariAdmin.previewCustomColorsLive()" style="width:100%; height:38px; border:2px solid #fff; border-radius:10px; cursor:pointer;">
                </div>
                <div style="text-align:center;">
                  <div style="font-size:10.5px; margin-bottom:4px;">ڕەنگی دووەم</div>
                  <input id="admColorSecondary" type="color" value="${curSecondary}" oninput="YariAdmin.previewCustomColorsLive()" style="width:100%; height:38px; border:2px solid #fff; border-radius:10px; cursor:pointer;">
                </div>
                <div style="text-align:center;">
                  <div style="font-size:10.5px; margin-bottom:4px;">باکگراوند</div>
                  <input id="admColorBg" type="color" value="${curBg}" oninput="YariAdmin.previewCustomColorsLive()" style="width:100%; height:38px; border:2px solid #fff; border-radius:10px; cursor:pointer;">
                </div>
              </div>

              <input id="admBgImageUrl" type="hidden" value="${curBgImg}">
              <label class="yk-adm-upload">
                <i class="fa-solid fa-image"></i> وێنەی باکگراوندی پەڕەی سەرەکی لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admBgImageUrl', 'admBgPreviewBox', false, 780)">
              </label>
              <div id="admBgPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <button class="yk-adm-btn-gold" onclick="YariAdmin.saveGlobalTheme()">
                ✅ جێبەجێکردن بۆ هەموو یاریزانەکان
              </button>
              <button onclick="YariAdmin.resetGlobalTheme()" style="width:100%; background:rgba(255,255,255,0.08); color:#cbd5e1; border:none; border-radius:11px; padding:8px; font-weight:800; font-size:11.5px; cursor:pointer;">
                🔄 گەڕاندنەوە بۆ ڕەنگی سەرەتایی
              </button>
            </div>
          </div>

          <!-- ٢. تابی وێنەی ناو هەموو ژوورە دەنگییەکان -->
          <div id="admPane_roombg" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-adm-card">
              <div style="font-size:13px; font-weight:900; color:#fde047;">🖼️ گۆڕینی وێنەی ناو هەموو ژوورە دەنگییەکان:</div>
              <input id="admRoomBgData" type="hidden" value="${curRoomBgImg}">
              <label class="yk-adm-upload">
                <i class="fa-solid fa-images"></i> هەڵبژاردنی وێنەی ناو ژوور لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admRoomBgData', 'admRoomBgPreview', false, 800)">
              </label>
              <div id="admRoomBgPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;">
                ${curRoomBgImg ? `<img src="${curRoomBgImg}" style="height:56px; border-radius:10px; border:1.5px solid #ffd000;"> <span style="color:#4ade80; font-size:11px;">وێنەی ئێستا</span>` : ''}
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:4px;">
                  <span>تاریکیی سەر وێنەی ژوورەکە:</span>
                  <b id="admRoomDimVal" style="color:#ffd000;">${Math.round(curRoomDim * 100)}%</b>
                </div>
                <input id="admRoomDimRange" type="range" min="0" max="80" value="${Math.round(curRoomDim * 100)}" oninput="document.getElementById('admRoomDimVal').textContent=this.value+'%'" style="width:100%;">
              </div>

              <select id="admRoomBgFit" class="yk-adm-inp">
                <option value="cover" ${curRoomFit === 'cover' ? 'selected' : ''}>پڕکردنەوەی تەواو (Cover)</option>
                <option value="fill" ${curRoomFit === 'fill' ? 'selected' : ''}>کێشانی تەواو بە قەد شاشەکە (Full Stretch)</option>
              </select>

              <button class="yk-adm-btn-gold" onclick="YariAdmin.saveGlobalRoomBg()">
                ✅ دانانی ئەم وێنەیە بۆ هەموو ژوورەکان
              </button>
              <button onclick="YariAdmin.resetGlobalRoomBg()" style="width:100%; background:rgba(255,255,255,0.08); color:#cbd5e1; border:none; border-radius:11px; padding:8px; font-weight:800; font-size:11.5px; cursor:pointer;">
                🔄 گەڕاندنەوە بۆ وێنەی ئاسایی ژوور
              </button>
            </div>
          </div>

          <!-- ٣. تابی بانەری سەرەکی و کارەکتەر -->
          <div id="admPane_hero" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-adm-card">
              <div style="font-size:13px; font-weight:900; color:#fde047;">✨ دەستکاریکردنی بانەری ژووری دەنگ و بەم زووانە:</div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
                <input id="admHeroTop" class="yk-adm-inp" type="text" value="${hTop}" placeholder="وشەی سەرەوە (ژووری)">
                <input id="admHeroGold" class="yk-adm-inp" type="text" value="${hGold}" placeholder="وشە زێڕینەکە (گفتوگۆ و دەنگ)">
              </div>
              <input id="admHeroSub" class="yk-adm-inp" type="text" value="${hSub}" placeholder="ژێرنووس (قسە بکە • یاری بکە)">
              <input id="admHeroBtn" class="yk-adm-inp" type="text" value="${hBtn}" placeholder="نووسینی دوگمە (ئێستا بەشداربە)">

              <input id="admHeroCharImg" type="hidden" value="${this._heroConfig.charImg || ''}">
              <label class="yk-adm-upload">
                <i class="fa-solid fa-user-astronaut"></i> گۆڕینی وێنەی کارەکتەری بانەر لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admHeroCharImg', 'admHeroCharPrev', false, 500)">
              </label>
              <div id="admHeroCharPrev" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <input id="admComingSoonImg" type="hidden" value="${this._heroConfig.comingSoonImg || ''}">
              <label class="yk-adm-upload">
                <i class="fa-solid fa-wand-magic-sparkles"></i> گۆڕینی بانەری خوارەوە (بەم زووانە) لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admComingSoonImg', 'admComingPrev', false, 780)">
              </label>
              <div id="admComingPrev" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <button class="yk-adm-btn-gold" onclick="YariAdmin.saveGlobalHero()">
                ✅ پاشەکەوتکردنی بانەر بۆ هەموو ئەپەکە
              </button>
            </div>
          </div>

          <!-- ٤. تابی کارتی یارییەکان -->
          <div id="admPane_cards" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-adm-card">
              <div style="font-size:13px; font-weight:900; color:#38bdf8;">🎮 گۆڕینی کارتی یارییەکان لە گەلەرییەوە:</div>
              <select id="admTargetCardKey" class="yk-adm-inp" onchange="YariAdmin.loadCardFormFields()">
                <option value="chess">♟️ کارتی شەترەنج</option>
                <option value="billiard">🎱 کارتی بڵیاردی شاهانە</option>
                <option value="domino">🁣 کارتی دۆمینە</option>
                <option value="ludo">🎲 کارتی لودۆ</option>
                <option value="okay">👑 کارتی ئۆکەی</option>
                <option value="halo-game">🦅 کارتی یاری هەڵۆ</option>
              </select>

              <input id="admCardTitle" class="yk-adm-inp" type="text" placeholder="ناوی نوێی کارتەکە...">
              <input id="admCardDesc" class="yk-adm-inp" type="text" placeholder="وەسفی ژێر ناوەکە...">

              <input id="admCardImg" type="hidden">
              <label class="yk-adm-upload">
                <i class="fa-solid fa-photo-film"></i> وێنەی نوێی کارت لە گەلەری هەڵبژێرە
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admCardImg', 'admCardPreviewBox', false, 680)">
              </label>
              <div id="admCardPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <label style="display:flex; align-items:center; gap:7px; font-size:12px; cursor:pointer;">
                <input id="admCardHidden" type="checkbox"> شاردنەوەی ئەم کارتە لە شاشەی سەرەکی
              </label>

              <button class="yk-adm-btn-gold" onclick="YariAdmin.saveCardChanges()">
                💾 پاشەکەوتکردنی گۆڕانکاریی کارت
              </button>
            </div>

            <div class="yk-adm-card">
              <div style="font-size:12.5px; font-weight:900; color:#4ade80;">➕ زیادکردنی کارتی یاریی نوێ:</div>
              <input id="admNewGameTitle" class="yk-adm-inp" type="text" placeholder="ناوی کارتی نوێ...">
              <input id="admNewGameDesc" class="yk-adm-inp" type="text" placeholder="وەسفی کورت...">
              <input id="admNewGameUrl" class="yk-adm-inp" type="text" placeholder="ناوی پەڕەکە (نموونە: rooms.html)">

              <input id="admNewGameImg" type="hidden">
              <label class="yk-adm-upload">
                <i class="fa-solid fa-image"></i> وێنەی کارتی نوێ لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admNewGameImg', 'admNewCardPreviewBox', false, 680)">
              </label>
              <div id="admNewCardPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <button onclick="YariAdmin.addExtraGameCard()" style="width:100%; background:#10b981; color:#fff; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:12.5px; cursor:pointer;">
                ➕ زیادکردنی کارت بۆ شاشەی سەرەکی
              </button>
              <div id="admExtraGamesList" style="display:flex; flex-direction:column; gap:5px;"></div>
            </div>
          </div>

          <!-- ٥. تابی قەبارە و پڕبوونەوەی چوارچێوە -->
          <div id="admPane_layout" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-adm-card">
              <div style="font-size:13px; font-weight:900; color:#fde047;">📐 قەبارە و پڕکردنەوەی وێنە لەناو کارتەکاندا:</div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:4px;">
                  <span>بەرزیی کارتی یارییەکان:</span>
                  <b id="admCardHVal" style="color:#ffd000;">${curCardH}px</b>
                </div>
                <input id="admLayoutCardH" type="range" min="140" max="260" value="${curCardH}" oninput="document.getElementById('admCardHVal').textContent=this.value+'px'; YariAdmin.previewLayoutLive()" style="width:100%;">
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:4px;">
                  <span>چەمانەوەی گۆشەی کارتەکان:</span>
                  <b id="admCardRadVal" style="color:#ffd000;">${curCardRad}px</b>
                </div>
                <input id="admLayoutCardRad" type="range" min="8" max="36" value="${curCardRad}" oninput="document.getElementById('admCardRadVal').textContent=this.value+'px'; YariAdmin.previewLayoutLive()" style="width:100%;">
              </div>

              <div>
                <div style="font-size:11.5px; margin-bottom:4px;">شێوازی پڕبوونەوەی وێنە لەناو کارت:</div>
                <select id="admLayoutImgFit" class="yk-adm-inp" onchange="YariAdmin.previewLayoutLive()">
                  <option value="cover" ${curImgFit === 'cover' ? 'selected' : ''}>پڕکردنەوەی تەواوی چوارچێوە (Cover - بێ بۆشایی)</option>
                  <option value="fill" ${curImgFit === 'fill' ? 'selected' : ''}>کێشانی تەواوی وێنە بۆ ناو کارتەکە (Fill)</option>
                  <option value="contain" ${curImgFit === 'contain' ? 'selected' : ''}>پیشاندانی هەموو وێنەکە (Contain)</option>
                </select>
              </div>

              <div>
                <div style="font-size:11.5px; margin-bottom:4px;">شوێنی جێگیربوونی وێنە:</div>
                <select id="admLayoutImgPos" class="yk-adm-inp" onchange="YariAdmin.previewLayoutLive()">
                  <option value="center center" ${curImgPos === 'center center' ? 'selected' : ''}>ناوەڕاست (Center)</option>
                  <option value="center top" ${curImgPos === 'center top' ? 'selected' : ''}>سەرەوە (Top)</option>
                  <option value="center bottom" ${curImgPos === 'center bottom' ? 'selected' : ''}>خوارەوە (Bottom)</option>
                </select>
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:4px;">
                  <span>تاریکیی سێبەری ژێر نووسینی کارتەکان:</span>
                  <b id="admDarknessVal" style="color:#ffd000;">${Math.round(curDarkness * 100)}%</b>
                </div>
                <input id="admLayoutDarkness" type="range" min="0" max="100" value="${Math.round(curDarkness * 100)}" oninput="document.getElementById('admDarknessVal').textContent=this.value+'%'; YariAdmin.previewLayoutLive()" style="width:100%;">
              </div>

              <button class="yk-adm-btn-gold" onclick="YariAdmin.saveGlobalLayout()">
                ✅ پاشەکەوتکردنی قەبارە بۆ هەمووان
              </button>
            </div>
          </div>

          <!-- ٦. تابی دیارییەکان -->
          <div id="admPane_gifts" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-adm-card">
              <div style="font-size:13px; font-weight:900; color:#ffd000;">🎁 زیادکردنی دیاریی نوێ لە گەلەرییەوە:</div>
              <input id="admGiftName" class="yk-adm-inp" type="text" placeholder="ناوی دیاری...">
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
                <select id="admGiftCurrency" class="yk-adm-inp">
                  <option value="diamonds">💎 ئەڵماس</option>
                  <option value="gold">🪙 گۆڵد</option>
                </select>
                <input id="admGiftPrice" class="yk-adm-inp" type="number" placeholder="نرخ...">
              </div>

              <input id="admGiftImg" type="hidden">
              <label class="yk-adm-upload">
                <i class="fa-solid fa-image"></i> وێنەی دیاری لە گەلەری هەڵبژێرە
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admGiftImg', 'admGiftImgPreview', false, 480)">
              </label>
              <div id="admGiftImgPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <input id="admGiftVideo" type="hidden">
              <label class="yk-adm-upload" style="border-color:#f472b6; color:#fbcfe8;">
                <i class="fa-solid fa-video"></i> ڤیدیۆی دیاری لە گەلەری (ئارەزوومەندانە)
                <input type="file" accept="video/mp4,video/webm" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admGiftVideo', 'admGiftVidPreview', true)">
              </label>
              <div id="admGiftVidPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <input id="admGiftDuration" class="yk-adm-inp" type="number" step="0.5" value="5" placeholder="ماوە بە چرکە...">

              <button class="yk-adm-btn-gold" onclick="YariAdmin.addGlobalGift()">
                ➕ زیادکردنی دیاری بۆ هەموو ژوورەکان
              </button>
              <div id="admGiftsListBox" style="display:flex; flex-direction:column; gap:6px; max-height:140px; overflow-y:auto;"></div>
            </div>
          </div>

          <!-- ٧. تابی جزدان و ڕاگەیاندن -->
          <div id="admPane_tools" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-adm-card">
              <div style="font-size:13px; font-weight:900; color:#38bdf8;">💎 زیادکردنی باڵانسی خۆت:</div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                <button onclick="YariAdmin.giveSelfBalance('gold', 500000)" style="background:#d97706; color:#fff; border:none; border-radius:11px; padding:10px; font-weight:900; font-size:12px; cursor:pointer;">+500,000 گۆڵد</button>
                <button onclick="YariAdmin.giveSelfBalance('diamonds', 10000)" style="background:#0284c7; color:#fff; border:none; border-radius:11px; padding:10px; font-weight:900; font-size:12px; cursor:pointer;">+10,000 ئەڵماس</button>
              </div>
            </div>

            <div class="yk-adm-card">
              <div style="font-size:13px; font-weight:900; color:#f472b6;">📢 پەیامی گشتی بۆ هەموو ژوورەکان:</div>
              <input id="admGlobalMsg" class="yk-adm-inp" type="text" placeholder="پەیامێک بنووسە...">
              <button onclick="YariAdmin.sendGlobalAnnouncement()" style="width:100%; background:#ec4899; color:#fff; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:12.5px; cursor:pointer;">ناردنی ڕاگەیاندن</button>
            </div>

            <div class="yk-adm-card">
              <button onclick="YariAdmin.clearAllLivePointEdits()" style="width:100%; background:rgba(239,68,68,0.2); border:1px solid #ef4444; color:#fca5a5; border-radius:11px; padding:9px; font-weight:800; font-size:11.5px; cursor:pointer;">
                🗑️ سڕینەوەی گۆڕانکارییە دەستییەکانی سەر شاشە
              </button>
            </div>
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
    ['theme', 'roombg', 'hero', 'cards', 'layout', 'gifts', 'tools'].forEach(t => {
      const pane = document.getElementById(`admPane_${t}`);
      const btn = document.getElementById(`admTabBtn_${t}`);
      if (pane) pane.style.display = (t === tabName) ? 'flex' : 'none';
      if (btn) btn.classList.toggle('active', t === tabName);
    });
  },

  previewCustomColorsLive() {
    const cfg = {
      primaryColor: document.getElementById('admColorPrimary').value,
      secondaryColor: document.getElementById('admColorSecondary').value,
      bgColor: document.getElementById('admColorBg').value,
      bgImage: document.getElementById('admBgImageUrl').value.trim()
    };
    this.applyLiveTheme(cfg);
  },

  setPresetColors(p, s, bg) {
    const pEl = document.getElementById('admColorPrimary');
    const sEl = document.getElementById('admColorSecondary');
    const bEl = document.getElementById('admColorBg');
    if (pEl) pEl.value = p;
    if (sEl) sEl.value = s;
    if (bEl) bEl.value = bg;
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
    this._themeConfig = cfg;
    this.safeStorageSet('yk_admin_theme', cfg);
    this.applyLiveTheme(cfg);

    try {
      if (window.firebase && firebase.apps.length) {
        await firebase.database().ref('system_config/theme').set(cfg);
      }
      this.showToast('✅ ڕەنگ و ڕووکاری نوێ بۆ هەموو یاریزانەکان چەسپا!');
    } catch (e) {
      this.showToast('❌ کێشە لە پەیوەندیی سێرڤەر: ' + e.message, true);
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
    this.showToast('🔄 ڕەنگی ئەپ گەڕایەوە دۆخی سەرەتایی');
  },

  async saveGlobalRoomBg() {
    if (!this.isAdmin()) return;
    const imgUrl = document.getElementById('admRoomBgData').value.trim();
    if (!imgUrl) {
      this.showToast('⚠️ تکایە سەرەتا وێنەیەک لە گەلەری هەڵبژێرە!', true);
      return;
    }
    const rcfg = {
      imageUrl: imgUrl,
      dimOpacity: (Number(document.getElementById('admRoomDimRange').value) || 0) / 100,
      bgFit: document.getElementById('admRoomBgFit').value,
      updatedAt: Date.now()
    };
    this._roomBgConfig = rcfg;
    this.safeStorageSet('yk_admin_room_bg', rcfg);
    this.applyLiveRoomBackground(rcfg);

    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/room_bg').set(rcfg);
      this.showToast('✅ وێنەکە بۆ ناو هەموو ژوورەکان دانرا!');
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
      this.showToast('🔄 ژوورەکان گەڕانەوە سەر وێنە ئاساییەکەی خۆیان');
    }
  },

  async saveGlobalHero() {
    if (!this.isAdmin()) return;
    const hcfg = {
      titleTop: document.getElementById('admHeroTop').value.trim(),
      titleGold: document.getElementById('admHeroGold').value.trim(),
      subtitle: document.getElementById('admHeroSub').value.trim(),
      btnText: document.getElementById('admHeroBtn').value.trim(),
      charImg: document.getElementById('admHeroCharImg').value.trim(),
      comingSoonImg: document.getElementById('admComingSoonImg').value.trim(),
      updatedAt: Date.now()
    };
    this._heroConfig = hcfg;
    this.safeStorageSet('yk_admin_hero', hcfg);
    this.applyLiveHeroBanner(hcfg);

    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/hero').set(hcfg);
      this.showToast('✅ بانەری سەرەکی نوێ کرایەوە!');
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
    this.safeStorageSet('yk_admin_layout', lcfg);
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/layout').set(lcfg);
      this.showToast('✅ قەبارە و شێوازە نوێیەکە پاشەکەوت کرا!');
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
      this.showToast('✅ گۆڕانکاریی کارتەکە بۆ هەمووان پاشەکەوت کرا!');
    }
  },

  async addExtraGameCard() {
    if (!this.isAdmin()) return;
    const title = document.getElementById('admNewGameTitle').value.trim();
    const desc = document.getElementById('admNewGameDesc').value.trim();
    const img = document.getElementById('admNewGameImg').value.trim() || 'images.png/controller.png';
    const url = document.getElementById('admNewGameUrl').value.trim() || 'rooms.html';
    if (!title) {
      this.showToast('⚠️ ناوی کارتەکە بنووسە!', true);
      return;
    }

    const id = 'card_' + Date.now();
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/extra_games/${id}`).set({ id, title, desc, img, url });
      document.getElementById('admNewGameTitle').value = '';
      document.getElementById('admNewGameDesc').value = '';
      document.getElementById('admNewGameImg').value = '';
      document.getElementById('admNewGameUrl').value = '';
      document.getElementById('admNewCardPreviewBox').innerHTML = '';
      this.showToast('✅ کارتی نوێ زیاد کرا!');
    }
  },

  async removeExtraGameCard(id) {
    if (!this.isAdmin()) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/extra_games/${id}`).remove();
      this.showToast('🗑️ کارتەکە سڕایەوە');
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

    if (!name) {
      this.showToast('⚠️ تکایە ناوی دیارییەکە بنووسە!', true);
      return;
    }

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
      this.showToast('✅ دیارییەکە زیاد کرا بۆ هەموو یاریزانەکان!');
    }
  },

  async removeGlobalGift(giftId) {
    if (!this.isAdmin() || !confirm('ئەم دیارییە بسڕێتەوە؟')) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/extra_gifts/${giftId}`).remove();
      this.showToast('🗑️ دیارییەکە سڕایەوە');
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
      this.showToast(`✅ +${amount.toLocaleString()} زیاد کرا بۆ جزدانەکەت!`);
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
      this.showToast('✅ ڕاگەیاندنەکە بۆ هەموو ژوورەکان نێردرا!');
    }
  },

  async clearAllLivePointEdits() {
    if (!this.isAdmin() || !confirm('هەموو گۆڕانکارییە دەستییەکانی سەر شاشە بسڕێنەوە؟')) return;
    localStorage.removeItem('yk_admin_live_edits');
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/live_edits').remove();
      location.reload();
    }
  }
};

YariAdmin.init();
// ============================================================================
// UNIVERSAL BAZAAR SKIN & BOARD APPLIER (CHESS, BILLIARD, DOMINO, LUDO, ROOMS)
// ============================================================================
window.YariBazaarSkins = {
  init() {
    this.applyCurrentPageSkin();
    if (!window.firebase || !firebase.apps || !firebase.apps.length) return;
    firebase.auth().onAuthStateChanged((user) => {
      if (!user || user.isAnonymous) return;
      firebase.database().ref(`players/${user.uid}/equippedSkins`).on('value', (snap) => {
        const val = snap.val();
        if (val) {
          localStorage.setItem('yk_bazaar_equipped_skins', JSON.stringify(val));
          this.applyCurrentPageSkin();
        }
      });
    });
  },

  // دەرهێنانی خۆکاری دوو ڕەنگە سەرەکییەکەی ناو وێنەی تەختەی شەترەنج (ڕەنگی کاڵ و ڕەنگی تۆخ)
  extractChessColorsFromImage(imgSrc) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 64;
          canvas.height = 64;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, 64, 64);
          const data = ctx.getImageData(0, 0, 64, 64).data;

          let lightest = { r: 238, g: 238, b: 210, lum: -1 };
          let darkest = { r: 118, g: 150, b: 86, lum: 999 };

          for (let i = 0; i < data.length; i += 16) {
            const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
            if (a < 180) continue;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            if (lum > lightest.lum && lum < 252) lightest = { r, g, b, lum };
            if (lum < darkest.lum && lum > 25) darkest = { r, g, b, lum };
          }

          const toHex = (c) => '#' + [c.r, c.g, c.b].map(x => x.toString(16).padStart(2, '0')).join('');
          resolve({ light: toHex(lightest), dark: toHex(darkest) });
        } catch (e) {
          resolve({ light: '#eeeed2', dark: '#769656' });
        }
      };
      img.onerror = () => resolve({ light: '#eeeed2', dark: '#769656' });
      img.src = imgSrc;
    });
  },

  async applyCurrentPageSkin() {
    const skins = JSON.parse(localStorage.getItem('yk_bazaar_equipped_skins') || '{}');
    const page = (location.pathname.split('/').pop() || '').toLowerCase();

    // ١. چالاککردنی تەختەی شەترەنج لە chess.html
    if (page.includes('chess') && skins.chess && skins.chess.img) {
      const colors = await this.extractChessColorsFromImage(skins.chess.img);
      let st = document.getElementById('ykChessBazaarSkinStyle');
      if (!st) {
        st = document.createElement('style');
        st.id = 'ykChessBazaarSkinStyle';
        document.head.appendChild(st);
      }
      st.textContent = `
        :root {
          --board-light: ${colors.light} !important;
          --board-dark: ${colors.dark} !important;
          --sq-light: ${colors.light} !important;
          --sq-dark: ${colors.dark} !important;
        }
        .square.light, .sq-light, .white-sq, .cell.light, [class*="light-sq"] {
          background: ${colors.light} !important;
          background-color: ${colors.light} !important;
        }
        .square.dark, .sq-dark, .black-sq, .cell.dark, [class*="dark-sq"] {
          background: ${colors.dark} !important;
          background-color: ${colors.dark} !important;
        }
        #chessBoard, .chess-board, .board-grid, #board {
          border-color: ${colors.dark} !important;
          box-shadow: 0 12px 35px rgba(0,0,0,0.85), 0 0 22px ${colors.dark}66 !important;
        }
      `;
    }

    // ٢. چالاککردنی یاریگا و مێزی بڵیارد، دۆمینە، لودۆ، ئۆکەی، هەڵۆ
    const gameMap = [
      { key: 'billiard', match: 'billiard', selectors: '.pool-table, #billiardTable, .table-felt, #gameCanvas, .table-surface' },
      { key: 'domino',   match: 'domino',   selectors: '.domino-table, #dominoBoard, .table-area, .board-surface, .game-table' },
      { key: 'ludo',     match: 'ludo',     selectors: '.ludo-board, #ludoBoard, .board-wrap, .board-container' },
      { key: 'okay',     match: 'okay',     selectors: '.okay-table, #okayBoard, .table-surface, .game-board' },
      { key: 'halo',     match: 'halo',     selectors: '.game-stage, #haloCanvas, body' }
    ];

    gameMap.forEach((g) => {
      if (page.includes(g.match) && skins[g.key] && skins[g.key].img) {
        let st = document.getElementById(`ykSkin_${g.key}`);
        if (!st) {
          st = document.createElement('style');
          st.id = `ykSkin_${g.key}`;
          document.head.appendChild(st);
        }
        st.textContent = `
          ${g.selectors} {
            background-image: url('${skins[g.key].img}') !important;
            background-size: cover !important;
            background-position: center center !important;
          }
        `;
      }
    });

    // ٣. چالاککردنی چوارچێوەی پڕۆفایل لە ژووری دەنگ و پەڕەی سەرەکی
    if (skins.rooms && skins.rooms.img) {
      let st = document.getElementById('ykRoomFrameSkin');
      if (!st) {
        st = document.createElement('style');
        st.id = 'ykRoomFrameSkin';
        document.head.appendChild(st);
      }
      st.textContent = `
        .profile-pic, .seat-avatar-wrap {
          border-color: #ffd000 !important;
          box-shadow: 0 0 18px rgba(255, 208, 0, 0.75) !important;
        }
      `;
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => YariBazaarSkins.init(), 300);
});