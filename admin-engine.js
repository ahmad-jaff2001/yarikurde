// ============================================================================
// YARI KURDI - ULTRA MASTER ADMIN STUDIO v7.0 (DRAG-DROP, CDN, PLAYERS & SYSTEM)
// LOCKED EXCLUSIVELY TO: ah6753038@gmail.com & mohamadxaki8@gmail.com
// ============================================================================

const YK_ADMIN_EMAILS = ['ah6753038@gmail.com', 'mohamadxaki8@gmail.com'];

// IndexedDB بۆ کاشکردنی خێرای وێنە و ڤیدیۆ گەورەکان بە خێرایی 0 چرکە
const YariMediaCache = {
  _db: null,
  init() {
    return new Promise((resolve) => {
      if (this._db) return resolve(this._db);
      try {
        const req = indexedDB.open('YariKurdiFastMediaDB', 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('media')) {
            db.createObjectStore('media');
          }
        };
        req.onsuccess = (e) => {
          this._db = e.target.result;
          resolve(this._db);
        };
        req.onerror = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    });
  },
  async set(key, val) {
    const db = await this.init();
    if (!db) return;
    try {
      const tx = db.transaction('media', 'readwrite');
      tx.objectStore('media').put(val, key);
    } catch (e) {}
  },
  async get(key) {
    const db = await this.init();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('media', 'readonly');
        const req = tx.objectStore('media').get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }
};

window.YariAdmin = {
  _isOwner: false,
  _extraGifts: [],
  _themeConfig: {},
  _gameCardsConfig: {},
  _extraGames: [],
  _layoutConfig: {},
  _roomBgConfig: {},
  _heroConfig: {},
  _giftStageConfig: {},
  _roomMiniGames: [],
  _roomCustomButtons: [],
  _buttonPositions: {},
  _radioTracks: [],
  _radioState: { playing: false, title: '', url: '', volume: 0.7 },
  _systemState: { maintenance: false, maintenanceMsg: '', popupActive: false, popupTitle: '', popupImg: '', popupUrl: '' },
  _cdnConfig: { cloudName: '', uploadPreset: '' },
  _liveEditsMap: {},
  _visualEditActive: false,
  _dragModeActive: false,
  _authAttached: false,
  _audioPlayer: null,

  isAdmin() {
    return this._isOwner === true;
  },

  safeStorageSet(key, dataObj) {
    try {
      const str = JSON.stringify(dataObj);
      if (str.length > 1400000) {
        YariMediaCache.set(key, dataObj);
        return false;
      }
      localStorage.setItem(key, str);
      return true;
    } catch (e) {
      YariMediaCache.set(key, dataObj);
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
        top: 18px;
        left: 50%;
        transform: translateX(-50%) translateY(-100px);
        z-index: 99999999;
        padding: 11px 22px;
        border-radius: 999px;
        font-family: 'Vazirmatn', sans-serif;
        font-size: 12.5px;
        font-weight: 900;
        color: #fff;
        box-shadow: 0 14px 35px rgba(0,0,0,0.9);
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
      t.style.transform = 'translateX(-50%) translateY(-100px)';
    }, 2800);
  },

  async init() {
    this.injectStudioCSS();
    await this.applyCachedConfigs();
    this.startFirebaseSyncLoop();
  },

  injectStudioCSS() {
    if (document.getElementById('ykAdmMasterCSS')) return;
    const st = document.createElement('style');
    st.id = 'ykAdmMasterCSS';
    st.textContent = `
      #ykAdminOverlay {
        position: fixed;
        inset: 0;
        background: rgba(2, 4, 15, 0.92);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        z-index: 999998;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 10px;
        direction: rtl;
        font-family: 'Vazirmatn', sans-serif;
        color: #fff;
      }
      .yk-studio-shell {
        width: 100%;
        max-width: 495px;
        max-height: 94dvh;
        background:
          radial-gradient(circle at 15% 0%, rgba(255, 184, 0, 0.24) 0%, transparent 50%),
          radial-gradient(circle at 85% 100%, rgba(56, 189, 248, 0.18) 0%, transparent 52%),
          linear-gradient(180deg, #0f173d 0%, #050816 100%);
        border: 2px solid rgba(255, 210, 75, 0.88);
        border-bottom: 5px solid #92400e;
        border-radius: 28px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 30px 80px rgba(0, 0, 0, 0.96), 0 0 42px rgba(255, 184, 0, 0.25);
      }
      .yk-studio-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 15px;
        background: linear-gradient(90deg, rgba(255, 184, 0, 0.18), rgba(37, 99, 235, 0.24));
        border-bottom: 1px solid rgba(255, 208, 0, 0.28);
      }
      .yk-studio-tabs {
        display: flex;
        gap: 6px;
        padding: 8px 11px;
        background: rgba(3, 6, 18, 0.82);
        overflow-x: auto;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .yk-studio-tabs::-webkit-scrollbar { display: none; }
      .yk-st-tab {
        flex-shrink: 0;
        padding: 7.5px 12px;
        border-radius: 13px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-bottom: 3px solid rgba(0, 0, 0, 0.65);
        background: rgba(18, 29, 74, 0.85);
        color: #cbd5e1;
        font-size: 11px;
        font-weight: 900;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: all 0.16s ease;
      }
      .yk-st-tab.active {
        background: linear-gradient(180deg, #fff08a 0%, #f59e0b 62%, #b45309 100%);
        color: #1c0c00;
        border-color: #fffbeb;
        border-bottom-color: #78350f;
        box-shadow: 0 5px 16px rgba(245, 158, 11, 0.45);
        transform: translateY(-1px);
      }
      .yk-studio-body {
        padding: 13px;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .yk-st-box {
        background: rgba(10, 16, 44, 0.88);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 18px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        box-shadow: inset 0 1px 4px rgba(255, 255, 255, 0.08);
      }
      .yk-st-inp {
        width: 100%;
        background: #040714;
        border: 1.5px solid rgba(148, 163, 184, 0.28);
        border-radius: 11px;
        padding: 8.5px 11px;
        color: #fff;
        font-size: 12px;
        font-weight: 700;
        outline: none;
      }
      .yk-st-inp:focus { border-color: #fbbf24; }
      .yk-st-upload {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        background: linear-gradient(135deg, rgba(56, 189, 248, 0.16), rgba(255, 184, 0, 0.14));
        border: 1.5px dashed #ffd000;
        border-radius: 13px;
        padding: 10px;
        cursor: pointer;
        font-size: 11.5px;
        font-weight: 900;
        color: #fde047;
      }
      .yk-st-btn-gold {
        width: 100%;
        background: linear-gradient(180deg, #fff08a 0%, #f59e0b 58%, #d97706 100%);
        color: #1c0c00;
        border: 1.5px solid #fffbeb;
        border-bottom: 4px solid #78350f;
        border-radius: 13px;
        padding: 10px;
        font-weight: 900;
        font-size: 12.5px;
        cursor: pointer;
        box-shadow: 0 8px 18px rgba(245, 158, 11, 0.35);
      }
      .yk-st-btn-gold:active { transform: translateY(2px); }

      /* دۆخی جووڵاندن و ڕاکێشانی دوگمەکان بە پەنجە */
      body.yk-dragging-mode [data-yk-drag-id],
      body.yk-dragging-mode .yk-custom-float-btn,
      body.yk-dragging-mode #ykAdminFab,
      body.yk-dragging-mode #ykLiveRadioWidget,
      body.yk-dragging-mode .notif-btn,
      body.yk-dragging-mode .profile-pic,
      body.yk-dragging-mode .top-circle-btn,
      body.yk-dragging-mode .ctrl-btn {
        outline: 2.5px dashed #00f0ff !important;
        outline-offset: 3px !important;
        cursor: grab !important;
        touch-action: none !important;
        box-shadow: 0 0 20px rgba(0, 240, 255, 0.75) !important;
      }

      /* وێستگەی ڕادیۆی لایڤ */
      #ykLiveRadioWidget {
        position: fixed;
        top: 108px;
        left: 12px;
        z-index: 45;
        display: none;
        align-items: center;
        gap: 7px;
        background: linear-gradient(135deg, rgba(16, 26, 68, 0.94), rgba(88, 28, 135, 0.94));
        backdrop-filter: blur(10px);
        border: 1.5px solid #fde047;
        border-radius: 999px;
        padding: 4px 11px 4px 6px;
        color: #fff;
        font-size: 10.5px;
        font-weight: 900;
        box-shadow: 0 8px 22px rgba(0,0,0,0.75);
        cursor: pointer;
        direction: rtl;
      }
      .yk-radio-disc {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: linear-gradient(135deg, #fde047, #ec4899);
        color: #1c0c00;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        animation: ykSpinDisc 3s linear infinite;
      }
      @keyframes ykSpinDisc { to { transform: rotate(360deg); } }

      /* دوگمە زیادکراوەکانی ئەدمین */
      #ykCustomBtnsDock {
        position: fixed;
        left: 12px;
        bottom: 152px;
        z-index: 44;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .yk-custom-float-btn {
        width: 46px;
        height: 46px;
        border-radius: 15px;
        background: linear-gradient(180deg, rgba(24, 38, 96, 0.94), rgba(9, 14, 38, 0.98));
        border: 1.5px solid #ffd000;
        border-bottom: 3.5px solid #78350f;
        color: #fff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 8px 20px rgba(0,0,0,0.78);
        overflow: hidden;
        position: relative;
      }
      .yk-custom-float-btn img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    `;
    document.head.appendChild(st);
  },

  async applyCachedConfigs() {
    try {
      const idbGifts = await YariMediaCache.get('yk_admin_extra_gifts');
      this._extraGifts = idbGifts || JSON.parse(localStorage.getItem('yk_admin_extra_gifts') || '[]');
      this._themeConfig = JSON.parse(localStorage.getItem('yk_admin_theme') || '{}');
      this._gameCardsConfig = JSON.parse(localStorage.getItem('yk_admin_game_cards') || '{}');
      this._extraGames = JSON.parse(localStorage.getItem('yk_admin_extra_games') || '[]');
      this._layoutConfig = JSON.parse(localStorage.getItem('yk_admin_layout') || '{}');
      this._roomBgConfig = (await YariMediaCache.get('yk_admin_room_bg')) || JSON.parse(localStorage.getItem('yk_admin_room_bg') || '{}');
      this._heroConfig = JSON.parse(localStorage.getItem('yk_admin_hero') || '{}');
      this._giftStageConfig = JSON.parse(localStorage.getItem('yk_admin_gift_stage') || '{}');
      this._roomMiniGames = JSON.parse(localStorage.getItem('yk_admin_room_minigames') || '[]');
      this._roomCustomButtons = JSON.parse(localStorage.getItem('yk_admin_custom_btns') || '[]');
      this._buttonPositions = JSON.parse(localStorage.getItem('yk_admin_btn_positions') || '{}');
      this._cdnConfig = JSON.parse(localStorage.getItem('yk_admin_cdn_cfg') || '{}');
      this._liveEditsMap = JSON.parse(localStorage.getItem('yk_admin_live_edits') || '{}');
    } catch (e) {}

    if (typeof window.getFullGiftList === 'function' && typeof GIFTS_CATALOG !== 'undefined') {
      window.getFullGiftList = () => [...GIFTS_CATALOG, ...(this._extraGifts || [])];
    }

    this.applyLiveTheme(this._themeConfig);
    this.applyLiveLayout(this._layoutConfig);
    this.applyLiveRoomBackground(this._roomBgConfig);
    this.applyLiveHeroBanner(this._heroConfig);
    this.applyLiveGiftStageStyle(this._giftStageConfig);
    this.applyLiveGameCards(this._gameCardsConfig, this._extraGames);
    this.renderRoomMiniGamesInModal();
    this.renderCustomFloatingButtons();
    this.applySavedButtonPositions(this._buttonPositions);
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
        this.checkCurrentPlayerBanStatus();
      } else if (attempts > 45) {
        clearInterval(timer);
      }
    }, 200);
  },

  bindOwnerAuth() {
    if (this._authAttached || !firebase.auth) return;
    this._authAttached = true;

    const checkUser = (user) => {
      const email = (user && user.email) ? user.email.trim().toLowerCase() : '';
      if (YK_ADMIN_EMAILS.includes(email)) {
        this._isOwner = true;
        this.mountFloatingButton();
        this.applySavedButtonPositions(this._buttonPositions);
      } else {
        this._isOwner = false;
        document.getElementById('ykAdminFab')?.remove();
        document.getElementById('ykAdminOverlay')?.remove();
      }
      this.enforceMaintenanceScreen();
    };

    if (firebase.auth().currentUser) checkUser(firebase.auth().currentUser);
    firebase.auth().onAuthStateChanged(checkUser);
  },

  bindRealtimeDatabase() {
    const db = firebase.database();

    // ١. دیارییەکان بە کاشکردنی IndexedDB بۆ باربوونی ٠ چرکە
    db.ref('system_config/extra_gifts').on('value', (snap) => {
      const val = snap.val();
      this._extraGifts = val ? Object.values(val) : [];
      YariMediaCache.set('yk_admin_extra_gifts', this._extraGifts);
      this.safeStorageSet('yk_admin_extra_gifts', this._extraGifts);

      if (typeof window.getFullGiftList === 'function' && typeof GIFTS_CATALOG !== 'undefined') {
        window.getFullGiftList = () => [...GIFTS_CATALOG, ...(window.YariAdmin._extraGifts || [])];
      }
      if (typeof renderGiftsGrid === 'function') renderGiftsGrid();
      if (typeof preloadGiftVideos === 'function') setTimeout(preloadGiftVideos, 40);
      if (this._isOwner) this.renderAdminGiftList();
    });

    // ٢. شێوازی شاشەی دیاری
    db.ref('system_config/gift_stage').on('value', (snap) => {
      this._giftStageConfig = snap.val() || {};
      this.safeStorageSet('yk_admin_gift_stage', this._giftStageConfig);
      this.applyLiveGiftStageStyle(this._giftStageConfig);
    });

    // ٣. شوێنی جووڵێنراوی دوگمەکانی سەر شاشە
    db.ref('system_config/button_positions').on('value', (snap) => {
      this._buttonPositions = snap.val() || {};
      this.safeStorageSet('yk_admin_btn_positions', this._buttonPositions);
      this.applySavedButtonPositions(this._buttonPositions);
    });

    // ٤. یارییە بچووکەکانی ناو دەسکی یاریی ژوورەکان
    db.ref('system_config/room_minigames').on('value', (snap) => {
      const val = snap.val();
      this._roomMiniGames = val ? Object.values(val) : [];
      this.safeStorageSet('yk_admin_room_minigames', this._roomMiniGames);
      this.renderRoomMiniGamesInModal();
      if (this._isOwner) this.renderAdminMiniGamesList();
    });

    // ٥. ڕادیۆ و میوزیک
    db.ref('system_config/radio_tracks').on('value', (snap) => {
      const val = snap.val();
      this._radioTracks = val ? Object.values(val) : [];
      if (this._isOwner) this.renderAdminRadioTracksList();
    });

    db.ref('system_config/radio_live').on('value', (snap) => {
      this._radioState = snap.val() || { playing: false };
      this.syncLiveRadioPlayback(this._radioState);
    });

    // ٦. دوگمە زیادکراوەکان
    db.ref('system_config/custom_buttons').on('value', (snap) => {
      const val = snap.val();
      this._roomCustomButtons = val ? Object.values(val) : [];
      this.safeStorageSet('yk_admin_custom_btns', this._roomCustomButtons);
      this.renderCustomFloatingButtons();
      this.applySavedButtonPositions(this._buttonPositions);
      if (this._isOwner) this.renderAdminCustomBtnsList();
    });

    // ٧. دۆخی سیستم (چاکسازی و پۆپ-ئەپی ڕیکلام)
    db.ref('system_config/system_state').on('value', (snap) => {
      this._systemState = snap.val() || {};
      this.enforceMaintenanceScreen();
      this.showGlobalPromoPopupIfActive();
    });

    // ٨. ڕێکخستنی CDN
    db.ref('system_config/cdn_config').on('value', (snap) => {
      this._cdnConfig = snap.val() || {};
      this.safeStorageSet('yk_admin_cdn_cfg', this._cdnConfig);
    });

    // ٩. ڕەنگ، ژوور، بانەر، کارتەکان
    db.ref('system_config/theme').on('value', (snap) => {
      this._themeConfig = snap.val() || {};
      this.safeStorageSet('yk_admin_theme', this._themeConfig);
      this.applyLiveTheme(this._themeConfig);
      this.applyLiveRoomBackground(this._roomBgConfig);
    });

    db.ref('system_config/room_bg').on('value', (snap) => {
      this._roomBgConfig = snap.val() || {};
      YariMediaCache.set('yk_admin_room_bg', this._roomBgConfig);
      this.safeStorageSet('yk_admin_room_bg', this._roomBgConfig);
      this.applyLiveRoomBackground(this._roomBgConfig);
    });

    db.ref('system_config/layout').on('value', (snap) => {
      this._layoutConfig = snap.val() || {};
      this.safeStorageSet('yk_admin_layout', this._layoutConfig);
      this.applyLiveLayout(this._layoutConfig);
    });

    db.ref('system_config/hero').on('value', (snap) => {
      this._heroConfig = snap.val() || {};
      this.safeStorageSet('yk_admin_hero', this._heroConfig);
      this.applyLiveHeroBanner(this._heroConfig);
    });

    db.ref('system_config/game_cards').on('value', (snap) => {
      this._gameCardsConfig = snap.val() || {};
      this.safeStorageSet('yk_admin_game_cards', this._gameCardsConfig);
      this.applyLiveGameCards(this._gameCardsConfig, this._extraGames);
    });

    db.ref('system_config/extra_games').on('value', (snap) => {
      const val = snap.val();
      this._extraGames = val ? Object.values(val) : [];
      this.safeStorageSet('yk_admin_extra_games', this._extraGames);
      this.applyLiveGameCards(this._gameCardsConfig, this._extraGames);
      if (this._isOwner) this.renderAdminExtraGamesList();
    });

    db.ref('system_config/live_edits').on('value', (snap) => {
      this._liveEditsMap = snap.val() || {};
      this.safeStorageSet('yk_admin_live_edits', this._liveEditsMap);
      this.applyPointAndClickEdits(this._liveEditsMap);
    });
  },

  // ==========================================================================
  // سیستمێکی دووانەی بارکردنی گەلەری (Cloud CDN ئەگەر هەبێت + پەستاندنی WebP)
  // ==========================================================================
  async uploadToCloudCDNIfConfigured(file) {
    const cloudName = (this._cdnConfig && this._cdnConfig.cloudName) ? this._cdnConfig.cloudName.trim() : '';
    const uploadPreset = (this._cdnConfig && this._cdnConfig.uploadPreset) ? this._cdnConfig.uploadPreset.trim() : '';
    if (!cloudName || !uploadPreset) return null;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
      method: 'POST',
      body: formData
    });
    if (!res.ok) throw new Error('CDN Upload Failed');
    const json = await res.json();
    return json.secure_url || null;
  },

  processImageFromGallery(file, maxW = 520, quality = 0.82) {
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

  processMediaFromGallery(file, maxMB = 4.5) {
    return new Promise((resolve, reject) => {
      if (file.size > maxMB * 1024 * 1024) {
        reject(new Error(`قەبارەی فایلەکە نابێت لە ${maxMB}MB زیاتر بێت`));
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  async handleGalleryPick(inputEl, targetHiddenId, previewBoxId, mediaType = 'image', maxW = 480) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const preview = document.getElementById(previewBoxId);
    if (preview) preview.innerHTML = '<span style="color:#fde047; font-size:11px;">⏳ خەریکی ئامادەکردنی خێرایە...</span>';

    try {
      let finalUrl = null;
      // ئەگەر CDN چالاک کرابێت، دەیکاتە لینکی https:// تا لە App Store بە 0 چرکە بکرێتەوە
      try {
        finalUrl = await this.uploadToCloudCDNIfConfigured(file);
      } catch (_) {
        finalUrl = null;
      }

      if (!finalUrl) {
        finalUrl = (mediaType === 'video' || mediaType === 'audio')
          ? await this.processMediaFromGallery(file, 4.5)
          : await this.processImageFromGallery(file, maxW, 0.82);
      }

      document.getElementById(targetHiddenId).value = finalUrl;
      if (preview) {
        preview.innerHTML = (mediaType === 'image')
          ? `<img src="${finalUrl}" style="height:46px; width:46px; object-fit:cover; border-radius:10px; border:1.5px solid #ffd000;"> <span style="color:#4ade80; font-size:11px; font-weight:800;">✅ ئامادەیە</span>`
          : `<span style="color:#4ade80; font-size:11.5px; font-weight:800;">✅ ئامادەیە (${file.name})</span>`;
      }
    } catch (err) {
      if (preview) preview.innerHTML = `<span style="color:#fb7185; font-size:11px;">❌ ${err.message || 'هەڵە'}</span>`;
    }
  },

  // ==========================================================================
  // ✋ مەکینەی جووڵاندن و گۆڕینی شوێنی هەموو دوگمەکان بە پەنجە (Live Drag & Drop)
  // ==========================================================================
  getPageKey() {
    return (location.pathname.split('/').pop() || 'index.html').replace(/[^a-zA-Z0-9]/g, '_');
  },

  tagDraggableButtonsOnPage() {
    const selectors = [
      '#ykAdminFab',
      '#ykLiveRadioWidget',
      '.yk-custom-float-btn',
      '.notif-btn',
      '.profile-pic',
      '.brand-logo',
      '.join-btn',
      '.top-circle-btn',
      '.ctrl-btn',
      '#ykInGameSkinDock'
    ];
    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el, idx) => {
        if (!el.getAttribute('data-yk-drag-id')) {
          const idAttr = el.id || `${sel.replace(/[^a-zA-Z0-9]/g, '')}_${idx}`;
          el.setAttribute('data-yk-drag-id', idAttr);
        }
      });
    });
  },

  applySavedButtonPositions(posMap) {
    if (!posMap) return;
    this.tagDraggableButtonsOnPage();
    const pageKey = this.getPageKey();
    const pagePos = posMap[pageKey] || {};

    Object.entries(pagePos).forEach(([dragId, coords]) => {
      const el = document.querySelector(`[data-yk-drag-id="${dragId}"]`) || document.getElementById(dragId);
      if (!el || !coords) return;
      if (el.id === 'ykAdminFab' || el.id === 'ykLiveRadioWidget' || el.id === 'ykInGameSkinDock') {
        el.style.position = 'fixed';
        el.style.left = `${coords.leftPct}%`;
        el.style.top = `${coords.topPct}%`;
        el.style.bottom = 'auto';
        el.style.right = 'auto';
        el.style.transform = 'none';
      } else {
        el.style.position = 'relative';
        el.style.transform = `translate3d(${coords.dx || 0}px, ${coords.dy || 0}px, 0)`;
        el.setAttribute('data-yk-dx', coords.dx || 0);
        el.setAttribute('data-yk-dy', coords.dy || 0);
      }
    });
  },

  toggleDragButtonsMode() {
    if (!this.isAdmin()) return;
    const overlay = document.getElementById('ykAdminOverlay');
    if (overlay) overlay.style.display = 'none';

    this._dragModeActive = !this._dragModeActive;
    this.tagDraggableButtonsOnPage();

    if (this._dragModeActive) {
      document.body.classList.add('yk-dragging-mode');
      this.showToast('✋ دۆخی جووڵاندنی دوگمەکان چالاکە: بە پەنجە هەر دوگمەیەک ڕابکێشە بۆ شوێنی نوێ!');

      let bar = document.getElementById('ykDragControlBar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'ykDragControlBar';
        bar.style.cssText = `
          position: fixed; top: 10px; left: 50%; transform: translateX(-50%); z-index: 9999996;
          background: linear-gradient(135deg, #0284c7, #1e3a8a); border: 2px solid #00f0ff; color: #fff;
          padding: 7px 14px; border-radius: 999px; font-family: 'Vazirmatn', sans-serif; font-size: 11.5px;
          font-weight: 900; display: flex; align-items: center; gap: 8px; box-shadow: 0 10px 28px rgba(0,0,0,0.9); direction: rtl;
        `;
        bar.innerHTML = `
          <span>✋ دوگمەکان بە پەنجە ڕابکێشە</span>
          <button onclick="YariAdmin.resetPageButtonPositions()" style="background:#ef4444; color:#fff; border:none; border-radius:99px; padding:3px 9px; font-weight:900; font-size:10.5px; cursor:pointer;">ڕیسێت 🔄</button>
          <button onclick="YariAdmin.toggleDragButtonsMode()" style="background:#fde047; color:#1c0c00; border:none; border-radius:99px; padding:3px 11px; font-weight:900; font-size:11px; cursor:pointer;">پاشەکەوت ✅</button>
        `;
        document.body.appendChild(bar);
      }

      this.bindPointerDragEvents();
    } else {
      document.body.classList.remove('yk-dragging-mode');
      document.getElementById('ykDragControlBar')?.remove();
      this.unbindPointerDragEvents();
      this.showToast('✅ شوێنی نوێی دوگمەکان بۆ هەمووان پاشەکەوت کرا!');
    }
  },

  bindPointerDragEvents() {
    let activeEl = null;
    let startX = 0, startY = 0;
    let initialLeft = 0, initialTop = 0;
    let initialDx = 0, initialDy = 0;
    let isFixedEl = false;

    this._onPointerDown = (e) => {
      if (!this._dragModeActive) return;
      if (e.target.closest('#ykDragControlBar') || e.target.closest('#ykAdminOverlay')) return;
      const target = e.target.closest('[data-yk-drag-id]');
      if (!target) return;

      e.preventDefault();
      e.stopPropagation();
      activeEl = target;
      startX = e.clientX;
      startY = e.clientY;

      isFixedEl = (activeEl.id === 'ykAdminFab' || activeEl.id === 'ykLiveRadioWidget' || activeEl.id === 'ykInGameSkinDock');
      if (isFixedEl) {
        const rect = activeEl.getBoundingClientRect();
        initialLeft = rect.left;
        initialTop = rect.top;
      } else {
        initialDx = Number(activeEl.getAttribute('data-yk-dx') || 0);
        initialDy = Number(activeEl.getAttribute('data-yk-dy') || 0);
      }
    };

    this._onPointerMove = (e) => {
      if (!activeEl) return;
      e.preventDefault();
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      if (isFixedEl) {
        const newLeft = Math.max(4, Math.min(window.innerWidth - 54, initialLeft + deltaX));
        const newTop = Math.max(4, Math.min(window.innerHeight - 54, initialTop + deltaY));
        activeEl.style.position = 'fixed';
        activeEl.style.left = `${(newLeft / window.innerWidth) * 100}%`;
        activeEl.style.top = `${(newTop / window.innerHeight) * 100}%`;
        activeEl.style.bottom = 'auto';
        activeEl.style.right = 'auto';
        activeEl.style.transform = 'none';
      } else {
        const nextDx = initialDx + deltaX;
        const nextDy = initialDy + deltaY;
        activeEl.style.position = 'relative';
        activeEl.style.zIndex = '999';
        activeEl.style.transform = `translate3d(${nextDx}px, ${nextDy}px, 0)`;
        activeEl.setAttribute('data-yk-dx', nextDx);
        activeEl.setAttribute('data-yk-dy', nextDy);
      }
    };

    this._onPointerUp = async () => {
      if (!activeEl) return;
      const dragId = activeEl.getAttribute('data-yk-drag-id');
      const pageKey = this.getPageKey();

      if (dragId && window.firebase && firebase.apps.length) {
        let payload = {};
        if (isFixedEl) {
          const rect = activeEl.getBoundingClientRect();
          payload = {
            leftPct: Number(((rect.left / window.innerWidth) * 100).toFixed(2)),
            topPct: Number(((rect.top / window.innerHeight) * 100).toFixed(2))
          };
        } else {
          payload = {
            dx: Math.round(Number(activeEl.getAttribute('data-yk-dx') || 0)),
            dy: Math.round(Number(activeEl.getAttribute('data-yk-dy') || 0))
          };
        }
        await firebase.database().ref(`system_config/button_positions/${pageKey}/${dragId}`).set(payload);
      }
      activeEl = null;
    };

    window.addEventListener('pointerdown', this._onPointerDown, true);
    window.addEventListener('pointermove', this._onPointerMove, true);
    window.addEventListener('pointerup', this._onPointerUp, true);
  },

  unbindPointerDragEvents() {
    if (this._onPointerDown) window.removeEventListener('pointerdown', this._onPointerDown, true);
    if (this._onPointerMove) window.removeEventListener('pointermove', this._onPointerMove, true);
    if (this._onPointerUp) window.removeEventListener('pointerup', this._onPointerUp, true);
  },

  async resetPageButtonPositions() {
    if (!this.isAdmin()) return;
    const pageKey = this.getPageKey();
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/button_positions/${pageKey}`).remove();
      location.reload();
    }
  },

  // ==========================================================================
  // 👥 بەشی بەڕێوەبردنی یاریزانان (پێدانی گۆڵد/ئەڵماس، VIP، باندکردن)
  // ==========================================================================
  async searchPlayersInAdmin() {
    const q = (document.getElementById('admPlayerSearchInp')?.value || '').trim().toLowerCase();
    const box = document.getElementById('admPlayersResultList');
    if (!box) return;
    box.innerHTML = '<div style="font-size:11px; color:#fde047; text-align:center;">⏳ خەریکی هێنانی لیستی یاریزانانە...</div>';

    try {
      const snap = await firebase.database().ref('players').limitToLast(60).once('value');
      const val = snap.val() || {};
      const entries = Object.entries(val).map(([uid, data]) => ({ uid, ...data }));

      const filtered = q
        ? entries.filter(p =>
            String(p.name || '').toLowerCase().includes(q) ||
            String(p.shortId || '').toLowerCase().includes(q) ||
            String(p.uid || '').toLowerCase().includes(q)
          )
        : entries.slice(0, 15);

      if (!filtered.length) {
        box.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center;">هیچ یاریزانێک نەدۆزرایەوە.</div>';
        return;
      }

      box.innerHTML = filtered.map(p => `
        <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); border-radius:13px; padding:8px 10px; display:flex; flex-direction:column; gap:6px;">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <div style="display:flex; align-items:center; gap:7px;">
              <img src="${p.avatar || 'images.png/controller.png'}" onerror="this.src='images.png/controller.png'" style="width:30px; height:30px; border-radius:50%; object-fit:cover;">
              <div>
                <div style="font-size:12px; font-weight:900; color:#fff;">${p.name || 'یاریزان'} ${p.isVip ? '👑' : ''} ${p.banned ? '🚫' : ''}</div>
                <div style="font-size:9.5px; color:#93c5fd;">ID: ${p.shortId || p.uid.slice(0, 7)} • 🪙 ${Number(p.gold || 0).toLocaleString()} • 💎 ${Number(p.diamonds || 0).toLocaleString()}</div>
              </div>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:5px;">
            <button onclick="YariAdmin.modifyPlayerBalance('${p.uid}', 'gold', 50000)" style="background:#d97706; color:#fff; border:none; border-radius:8px; padding:5px 2px; font-size:10px; font-weight:900; cursor:pointer;">+50K 🪙</button>
            <button onclick="YariAdmin.modifyPlayerBalance('${p.uid}', 'diamonds', 1000)" style="background:#0284c7; color:#fff; border:none; border-radius:8px; padding:5px 2px; font-size:10px; font-weight:900; cursor:pointer;">+1K 💎</button>
            <button onclick="YariAdmin.togglePlayerVip('${p.uid}', ${!p.isVip})" style="background:#7e22ce; color:#fff; border:none; border-radius:8px; padding:5px 2px; font-size:10px; font-weight:900; cursor:pointer;">${p.isVip ? 'لادانی VIP' : 'پێدانی VIP 👑'}</button>
            <button onclick="YariAdmin.togglePlayerBan('${p.uid}', ${!p.banned})" style="background:${p.banned ? '#10b981' : '#dc2626'}; color:#fff; border:none; border-radius:8px; padding:5px 2px; font-size:10px; font-weight:900; cursor:pointer;">${p.banned ? 'لادانی باند' : 'باندکردن 🚫'}</button>
          </div>
        </div>
      `).join('');
    } catch (e) {
      box.innerHTML = `<div style="font-size:11px; color:#fb7185;">هەڵە: ${e.message}</div>`;
    }
  },

  async modifyPlayerBalance(uid, field, delta) {
    if (!this.isAdmin()) return;
    const ref = firebase.database().ref(`players/${uid}/${field}`);
    await ref.transaction(cur => Math.max(0, (Number(cur) || 0) + delta));
    this.showToast(`✅ باڵانسی یاریزانەکە نوێ کرایەوە!`);
    this.searchPlayersInAdmin();
  },

  async togglePlayerVip(uid, state) {
    if (!this.isAdmin()) return;
    await firebase.database().ref(`players/${uid}/isVip`).set(state);
    this.showToast(state ? '👑 پلەی VIP درا بە یاریزانەکە!' : 'پلەی VIP لابرا');
    this.searchPlayersInAdmin();
  },

  async togglePlayerBan(uid, state) {
    if (!this.isAdmin()) return;
    await firebase.database().ref(`players/${uid}/banned`).set(state);
    this.showToast(state ? '🚫 یاریزانەکە باند کرا!' : '✅ باندی یاریزانەکە لابرا');
    this.searchPlayersInAdmin();
  },

  checkCurrentPlayerBanStatus() {
    const myUid = localStorage.getItem('yk_player_uid');
    if (!myUid || !window.firebase || !firebase.apps.length) return;
    firebase.database().ref(`players/${myUid}/banned`).on('value', (snap) => {
      if (snap.val() === true && !this.isAdmin()) {
        document.body.innerHTML = `
          <div style="min-height:100dvh; background:#05030f; color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px; text-align:center; font-family:'Vazirmatn',sans-serif; direction:rtl;">
            <div style="font-size:52px; margin-bottom:12px;">🚫</div>
            <h2 style="color:#fb7185; font-size:20px; font-weight:900; margin-bottom:8px;">ئەم هەژمارە ڕاگیراوە (Banned)</h2>
            <p style="color:#cbd5e1; font-size:13px;">بەهۆی سەرپێچیکردن لە یاساکانی یاری کوردی، هەژمارەکەت لەلایەن بەڕێوەبەرەوە ڕاگیراوە.</p>
          </div>
        `;
      }
    });
  },

  // ==========================================================================
  // 🛡️ کۆنترۆڵی دۆخی چاکسازی (Maintenance) و پۆپ-ئەپی ڕیکلام و پاککردنەوەی ژوور
  // ==========================================================================
  enforceMaintenanceScreen() {
    const existing = document.getElementById('ykMaintenanceLockOverlay');
    if (!this._systemState || !this._systemState.maintenance || this.isAdmin()) {
      existing?.remove();
      return;
    }
    if (existing) return;
    const lock = document.createElement('div');
    lock.id = 'ykMaintenanceLockOverlay';
    lock.style.cssText = `
      position: fixed; inset: 0; z-index: 9999990; background: radial-gradient(circle at 50% 30%, #16245c, #040717);
      color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 24px; text-align: center; font-family: 'Vazirmatn', sans-serif; direction: rtl;
    `;
    lock.innerHTML = `
      <div style="font-size:56px; margin-bottom:14px;">🛠️</div>
      <h2 style="font-size:21px; font-weight:900; color:#fde047; margin-bottom:10px;">ئەپەکە لەژێر نوێکردنەوەدایە</h2>
      <p style="font-size:13.5px; color:#cbd5e1; max-width:340px; line-height:1.7;">${this._systemState.maintenanceMsg || 'خەریکی زیادکردنی تایبەتمەندیی نوێین، بەم زووانە دەگەڕێینەوە!'}</p>
    `;
    document.body.appendChild(lock);
  },

  showGlobalPromoPopupIfActive() {
    if (!this._systemState || !this._systemState.popupActive || !this._systemState.popupImg) return;
    const seenKey = 'yk_promo_seen_' + (this._systemState.updatedAt || '');
    if (sessionStorage.getItem(seenKey)) return;
    sessionStorage.setItem(seenKey, '1');

    let pop = document.getElementById('ykGlobalPromoModal');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'ykGlobalPromoModal';
      pop.style.cssText = `
        position: fixed; inset: 0; z-index: 999995; background: rgba(2, 6, 20, 0.85);
        backdrop-filter: blur(10px); display: flex; align-items: center; justify-content: center;
        padding: 18px; direction: rtl; font-family: 'Vazirmatn', sans-serif;
      `;
      document.body.appendChild(pop);
    }
    pop.innerHTML = `
      <div style="width:100%; max-width:370px; background:linear-gradient(180deg,#16245c,#070c24); border:2px solid #ffd000; border-radius:26px; padding:16px; text-align:center; color:#fff; box-shadow:0 24px 60px rgba(0,0,0,0.95); position:relative;">
        <button onclick="document.getElementById('ykGlobalPromoModal').remove()" style="position:absolute; top:10px; left:10px; width:30px; height:30px; border-radius:50%; border:none; background:rgba(0,0,0,0.6); color:#fff; cursor:pointer; font-weight:900;">✕</button>
        <img src="${this._systemState.popupImg}" style="width:100%; max-height:260px; object-fit:contain; border-radius:18px; margin-bottom:10px;">
        <div style="font-size:16px; font-weight:900; color:#fde047; margin-bottom:12px;">${this._systemState.popupTitle || 'ئۆفەری تایبەت 👑'}</div>
        <button onclick="${this._systemState.popupUrl ? `window.location.href='${this._systemState.popupUrl}'` : `document.getElementById('ykGlobalPromoModal').remove()`}" class="yk-st-btn-gold">بینین ✨</button>
      </div>
    `;
  },

  async saveSystemStateFromAdmin() {
    if (!this.isAdmin()) return;
    const payload = {
      maintenance: !!document.getElementById('admSysMaintToggle')?.checked,
      maintenanceMsg: document.getElementById('admSysMaintMsg')?.value.trim() || '',
      popupActive: !!document.getElementById('admSysPopupToggle')?.checked,
      popupTitle: document.getElementById('admSysPopupTitle')?.value.trim() || '',
      popupUrl: document.getElementById('admSysPopupUrl')?.value.trim() || '',
      popupImg: document.getElementById('admSysPopupImg')?.value.trim() || '',
      updatedAt: Date.now()
    };
    await firebase.database().ref('system_config/system_state').set(payload);
    this.showToast('✅ ڕێکخستنی سیستم و پۆپ-ئەپ پاشەکەوت کرا!');
  },

  async saveCdnConfigFromAdmin() {
    if (!this.isAdmin()) return;
    const cfg = {
      cloudName: document.getElementById('admCdnCloudName')?.value.trim() || '',
      uploadPreset: document.getElementById('admCdnPreset')?.value.trim() || ''
    };
    await firebase.database().ref('system_config/cdn_config').set(cfg);
    this.showToast('⚡ سێرڤەری خێرای CDN پاشەکەوت کرا!');
  },

  async cleanEmptyVoiceRooms() {
    if (!this.isAdmin()) return;
    const snap = await firebase.database().ref('voice_rooms').once('value');
    const rooms = snap.val() || {};
    let removed = 0;
    for (const [roomId, rData] of Object.entries(rooms)) {
      const onlineCount = rData.presence ? Object.keys(rData.presence).length : 0;
      if (onlineCount === 0 && roomId !== 'room_7701') {
        await firebase.database().ref(`voice_rooms/${roomId}`).remove();
        removed++;
      }
    }
    this.showToast(`🧹 ${removed} ژووری چۆڵ پاککرانەوە!`);
  },

  // ==========================================================================
  // کۆنترۆڵی شاشەی دیاری، یاریی ناو ژوور، ڕادیۆ، و دوگمە زیادکراوەکان
  // ==========================================================================
  applyLiveGiftStageStyle(gcfg) {
    let st = document.getElementById('ykAdminGiftStageDynamicCSS');
    if (!st) {
      st = document.createElement('style');
      st.id = 'ykAdminGiftStageDynamicCSS';
      document.head.appendChild(st);
    }
    if (!gcfg || Object.keys(gcfg).length === 0) {
      st.textContent = '';
      return;
    }

    const heightVh = gcfg.heightVh !== undefined ? Number(gcfg.heightVh) : 78;
    const bottomPx = gcfg.bottomPx !== undefined ? Number(gcfg.bottomPx) : 0;
    const opacity = gcfg.opacity !== undefined ? Number(gcfg.opacity) / 100 : 0.92;
    const feather = gcfg.feather !== undefined ? Number(gcfg.feather) : 18;
    const blend = gcfg.blendMode || 'screen';
    const scale = gcfg.scale !== undefined ? Number(gcfg.scale) / 100 : 1;

    const topFadeStart = Math.max(50, 100 - feather * 2.2);
    const sideFade = Math.min(35, feather);

    st.textContent = `
      #frameless-gift-stage {
        align-items: flex-end !important;
        justify-content: center !important;
        padding-bottom: ${bottomPx}px !important;
      }
      .frameless-video {
        width: 100% !important;
        height: ${heightVh}dvh !important;
        object-fit: cover !important;
        object-position: center bottom !important;
        opacity: ${opacity} !important;
        mix-blend-mode: ${blend} !important;
        transform: scale(${scale}) !important;
        -webkit-mask-image:
          linear-gradient(to top, transparent 0%, rgba(0,0,0,0.96) ${Math.min(20, feather)}%, rgba(0,0,0,1) ${topFadeStart}%, transparent 100%),
          linear-gradient(to right, transparent 0%, black ${sideFade}%, black ${100 - sideFade}%, transparent 100%) !important;
        -webkit-mask-composite: destination-in !important;
        mask-image:
          linear-gradient(to top, transparent 0%, rgba(0,0,0,0.96) ${Math.min(20, feather)}%, rgba(0,0,0,1) ${topFadeStart}%, transparent 100%),
          linear-gradient(to right, transparent 0%, black ${sideFade}%, black ${100 - sideFade}%, transparent 100%) !important;
        mask-composite: intersect !important;
      }
      .animated-img-gift {
        width: ${Math.round(190 * scale)}px !important;
        height: ${Math.round(190 * scale)}px !important;
        margin-bottom: ${bottomPx + 70}px !important;
        opacity: ${opacity} !important;
      }
    `;
  },

  previewGiftStageFromSliders() {
    const gcfg = {
      heightVh: Number(document.getElementById('admGiftHeightVh')?.value || 100),
      bottomPx: Number(document.getElementById('admGiftBottomPx')?.value || 0),
      opacity: Number(document.getElementById('admGiftOpacity')?.value || 92),
      feather: Number(document.getElementById('admGiftFeather')?.value || 18),
      scale: Number(document.getElementById('admGiftScale')?.value || 100),
      blendMode: document.getElementById('admGiftBlend')?.value || 'screen'
    };
    this.applyLiveGiftStageStyle(gcfg);
    return gcfg;
  },

  async saveGlobalGiftStage() {
    if (!this.isAdmin()) return;
    const gcfg = this.previewGiftStageFromSliders();
    this._giftStageConfig = gcfg;
    this.safeStorageSet('yk_admin_gift_stage', gcfg);
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/gift_stage').set(gcfg);
      this.showToast('✅ شێواز و قەبارەی دیاری بۆ هەموو ژوورەکان چەسپا!');
    }
  },

  renderRoomMiniGamesInModal() {
    const modalBox = document.querySelector('#roomGamesModal .drawer-box');
    if (!modalBox) return;

    let grid = modalBox.querySelector('#ykDynamicRoomGamesGrid');
    if (!grid) {
      const existingGrid = modalBox.querySelector('div[style*="grid-template-columns"]');
      if (existingGrid) {
        existingGrid.id = 'ykDynamicRoomGamesGrid';
        grid = existingGrid;
      }
    }
    if (!grid) return;

    grid.querySelectorAll('.yk-adm-injected-minigame').forEach(el => el.remove());

    this._roomMiniGames.forEach((mg) => {
      const card = document.createElement('div');
      card.className = 'yk-mini-game-card yk-adm-injected-minigame';
      card.onclick = () => {
        document.getElementById('roomGamesModal')?.classList.remove('open');
        if (mg.mode === 'image_only' || !mg.url) {
          this.openInRoomVisualPoster(mg.title, mg.img);
        } else if (mg.mode === 'iframe') {
          this.openInRoomPlayableGame(mg.title, mg.url);
        } else {
          window.location.href = mg.url;
        }
      };
      card.innerHTML = `
        <img src="${mg.img || 'images.png/controller.png'}" onerror="this.src='images.png/controller.png'" style="width:42px; height:42px; border-radius:12px; object-fit:cover; border:1.5px solid #ffd000;">
        <div style="font-size:11.5px; font-weight:900; text-align:center;">${mg.title}</div>
        <span style="font-size:9px; color:#fde047;">${mg.badge || 'یاری بکە'}</span>
      `;
      grid.appendChild(card);
    });
  },

  openInRoomPlayableGame(title, url) {
    let pop = document.getElementById('ykInRoomGameIframeModal');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'ykInRoomGameIframeModal';
      pop.style.cssText = `
        position: fixed; inset: 0; background: rgba(2, 6, 20, 0.86); backdrop-filter: blur(10px);
        z-index: 999992; display: flex; align-items: flex-end; justify-content: center;
        direction: rtl; font-family: 'Vazirmatn', sans-serif;
      `;
      document.body.appendChild(pop);
    }
    pop.innerHTML = `
      <div style="width:100%; max-width:480px; height:78dvh; background:#070c22; border-top:2.5px solid #ffd000; border-radius:26px 26px 0 0; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 -15px 45px rgba(0,0,0,0.95);">
        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:#101a46; border-bottom:1px solid rgba(255,208,0,0.25);">
          <div style="font-size:13.5px; font-weight:900; color:#fde047;">🎮 ${title} (لەناو لایڤ)</div>
          <button onclick="document.getElementById('ykInRoomGameIframeModal').remove()" style="background:#ef4444; color:#fff; border:none; border-radius:99px; padding:3px 12px; font-size:11px; font-weight:900; cursor:pointer;">داخستن ✕</button>
        </div>
        <iframe src="${url}" style="width:100%; flex:1; border:none; background:#000;" allow="autoplay; fullscreen"></iframe>
      </div>
    `;
  },

  openInRoomVisualPoster(title, imgUrl) {
    let pop = document.getElementById('ykInRoomGameIframeModal');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'ykInRoomGameIframeModal';
      pop.style.cssText = `
        position: fixed; inset: 0; background: rgba(2, 6, 20, 0.85); backdrop-filter: blur(10px);
        z-index: 999992; display: flex; align-items: center; justify-content: center;
        padding: 18px; direction: rtl; font-family: 'Vazirmatn', sans-serif;
      `;
      pop.onclick = (e) => { if (e.target === pop) pop.remove(); };
      document.body.appendChild(pop);
    }
    pop.innerHTML = `
      <div style="width:100%; max-width:350px; background:#0d163b; border:2px solid #ffd000; border-radius:24px; padding:16px; text-align:center; color:#fff;">
        <img src="${imgUrl}" style="width:100%; max-height:240px; object-fit:contain; border-radius:16px; margin-bottom:10px;">
        <div style="font-size:16px; font-weight:900; color:#fde047; margin-bottom:10px;">${title}</div>
        <button onclick="document.getElementById('ykInRoomGameIframeModal').remove()" class="yk-st-btn-gold">باشە ✨</button>
      </div>
    `;
  },

  async addRoomMiniGame() {
    if (!this.isAdmin()) return;
    const title = document.getElementById('admMgTitle').value.trim();
    const badge = document.getElementById('admMgBadge').value.trim() || 'ئامادەیە';
    const mode = document.getElementById('admMgMode').value;
    const url = document.getElementById('admMgUrl').value.trim();
    const img = document.getElementById('admMgImg').value.trim() || 'images.png/controller.png';

    if (!title) {
      this.showToast('⚠️ ناوی یارییە بچووکەکە بنووسە!', true);
      return;
    }

    const id = 'mg_' + Date.now();
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/room_minigames/${id}`).set({ id, title, badge, mode, url, img });
      document.getElementById('admMgTitle').value = '';
      document.getElementById('admMgUrl').value = '';
      document.getElementById('admMgImg').value = '';
      document.getElementById('admMgPreview').innerHTML = '';
      this.showToast('✅ یارییە بچووکەکە چووە ناو دەسکی یاریی ژوورەکان!');
    }
  },

  async removeRoomMiniGame(id) {
    if (!this.isAdmin()) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/room_minigames/${id}`).remove();
      this.showToast('🗑️ یارییە بچووکەکە لابرا');
    }
  },

  renderAdminMiniGamesList() {
    const box = document.getElementById('admMiniGamesListBox');
    if (!box) return;
    if (!this._roomMiniGames.length) {
      box.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center;">هێشتا هیچ یارییەکی زیادەت دانەناوە.</div>';
      return;
    }
    box.innerHTML = this._roomMiniGames.map(mg => `
      <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.06); padding:6px 10px; border-radius:10px; font-size:11.5px;">
        <div style="display:flex; align-items:center; gap:7px;">
          <img src="${mg.img}" style="width:26px; height:26px; border-radius:6px; object-fit:cover;">
          <span><b>${mg.title}</b> (${mg.mode === 'image_only' ? 'تەنها وێنە' : 'یاریی زیندوو'})</span>
        </div>
        <button onclick="YariAdmin.removeRoomMiniGame('${mg.id}')" style="background:#dc2626; border:none; color:#fff; border-radius:7px; padding:2px 8px; font-size:10px; cursor:pointer;">سڕینەوە</button>
      </div>
    `).join('');
  },

  syncLiveRadioPlayback(state) {
    const isVoiceRoom = location.pathname.toLowerCase().includes('voice-room');
    let widget = document.getElementById('ykLiveRadioWidget');

    if (!widget && isVoiceRoom) {
      widget = document.createElement('div');
      widget.id = 'ykLiveRadioWidget';
      widget.setAttribute('data-yk-drag-id', 'ykLiveRadioWidget');
      widget.onclick = () => {
        if (!this._dragModeActive) this.toggleLocalRadioMute();
      };
      document.body.appendChild(widget);
      this.applySavedButtonPositions(this._buttonPositions);
    }

    if (!this._audioPlayer) {
      this._audioPlayer = new Audio();
      this._audioPlayer.loop = true;
    }

    if (!state || !state.playing || !state.url || !isVoiceRoom) {
      if (widget) widget.style.display = 'none';
      try { this._audioPlayer.pause(); } catch (e) {}
      return;
    }

    if (widget) {
      widget.style.display = 'flex';
      widget.innerHTML = `
        <div class="yk-radio-disc"><i class="fa-solid fa-music"></i></div>
        <div>
          <div style="font-size:10.5px; color:#fde047;">📻 ${state.title || 'ڕادیۆی لایڤ'}</div>
          <div style="font-size:8.5px; color:#cbd5e1;" id="ykRadioMuteHint">پەنجە بنێ بۆ بێدەنگکردن</div>
        </div>
      `;
    }

    if (this._audioPlayer.src !== state.url) {
      this._audioPlayer.src = state.url;
    }
    this._audioPlayer.volume = state.volume !== undefined ? Number(state.volume) : 0.7;
    this._audioPlayer.play().catch(() => {
      const unlock = () => {
        if (this._radioState.playing) this._audioPlayer.play().catch(() => {});
        document.removeEventListener('click', unlock);
      };
      document.addEventListener('click', unlock);
    });
  },

  toggleLocalRadioMute() {
    if (!this._audioPlayer) return;
    this._audioPlayer.muted = !this._audioPlayer.muted;
    const hint = document.getElementById('ykRadioMuteHint');
    if (hint) hint.textContent = this._audioPlayer.muted ? '🔇 بێدەنگ کراوە' : '🔊 پەخشی ڕاستەوخۆ';
  },

  async startGlobalRadioStream(title, url) {
    if (!this.isAdmin()) return;
    if (!url) {
      this.showToast('⚠️ تکایە فایلی MP3 یان لینکی ڕادیۆ هەڵبژێرە!', true);
      return;
    }
    const vol = (Number(document.getElementById('admRadioVol')?.value || 70)) / 100;
    const payload = { playing: true, title: title || 'ڕادیۆی یاری کوردی', url, volume: vol, updatedAt: Date.now() };
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/radio_live').set(payload);
      this.showToast('📻 پەخشی ڕادیۆ و میوزیک لە ژوورەکان دەستی پێکرد!');
    }
  },

  async stopGlobalRadioStream() {
    if (!this.isAdmin()) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/radio_live').set({ playing: false });
      this.showToast('🛑 پەخشی ڕادیۆ و میوزیک وەستێنرا');
    }
  },

  async saveNewRadioTrack() {
    if (!this.isAdmin()) return;
    const title = document.getElementById('admRadioTitle').value.trim() || 'میوزیکی لایڤ';
    const fileData = document.getElementById('admRadioFileData').value.trim();
    const streamUrl = document.getElementById('admRadioStreamUrl').value.trim();
    const finalUrl = fileData || streamUrl;

    if (!finalUrl) {
      this.showToast('⚠️ گۆرانییەک لە مۆبایل هەڵبژێرە یان لینک دابنێ!', true);
      return;
    }

    const id = 'trk_' + Date.now();
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/radio_tracks/${id}`).set({ id, title, url: finalUrl });
      document.getElementById('admRadioTitle').value = '';
      document.getElementById('admRadioFileData').value = '';
      document.getElementById('admRadioStreamUrl').value = '';
      document.getElementById('admRadioPreview').innerHTML = '';
      await this.startGlobalRadioStream(title, finalUrl);
    }
  },

  async removeRadioTrack(id) {
    if (!this.isAdmin()) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/radio_tracks/${id}`).remove();
    }
  },

  renderAdminRadioTracksList() {
    const box = document.getElementById('admRadioTracksListBox');
    if (!box) return;
    if (!this._radioTracks.length) {
      box.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center;">هیچ گۆرانییەک پاشەکەوت نەکراوە.</div>';
      return;
    }
    box.innerHTML = this._radioTracks.map(t => `
      <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.06); padding:6px 10px; border-radius:10px; font-size:11.5px;">
        <span>🎵 <b>${t.title}</b></span>
        <div style="display:flex; gap:5px;">
          <button onclick="YariAdmin.startGlobalRadioStream('${t.title.replace(/'/g, '')}', '${t.url}')" style="background:#10b981; border:none; color:#fff; border-radius:7px; padding:2px 9px; font-size:10.5px; font-weight:900; cursor:pointer;">▶️ لێدان</button>
          <button onclick="YariAdmin.removeRadioTrack('${t.id}')" style="background:#dc2626; border:none; color:#fff; border-radius:7px; padding:2px 8px; font-size:10px; cursor:pointer;">✕</button>
        </div>
      </div>
    `).join('');
  },

  renderCustomFloatingButtons() {
    let dock = document.getElementById('ykCustomBtnsDock');
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'ykCustomBtnsDock';
      document.body.appendChild(dock);
    }

    const isRoom = location.pathname.toLowerCase().includes('voice-room');
    const filtered = this._roomCustomButtons.filter(b => b.location === 'both' || (isRoom ? b.location === 'room' : b.location === 'home'));

    dock.innerHTML = filtered.map(b => `
      <div class="yk-custom-float-btn" data-yk-drag-id="custom_${b.id}" title="${b.title}" onclick="if(!YariAdmin._dragModeActive) YariAdmin.triggerCustomButton('${b.id}')">
        ${b.img ? `<img src="${b.img}" alt="">` : `<i class="fa-solid ${b.icon || 'fa-star'}" style="font-size:18px; color:#fde047;"></i>`}
      </div>
    `).join('');
  },

  triggerCustomButton(btnId) {
    const b = this._roomCustomButtons.find(x => x.id === btnId);
    if (!b) return;
    if (b.openMode === 'popup' && b.url) {
      this.openInRoomPlayableGame(b.title, b.url);
    } else if (b.url) {
      window.location.href = b.url;
    } else if (b.img) {
      this.openInRoomVisualPoster(b.title, b.img);
    }
  },

  async addCustomButton() {
    if (!this.isAdmin()) return;
    const title = document.getElementById('admBtnTitle').value.trim();
    const location = document.getElementById('admBtnLocation').value;
    const openMode = document.getElementById('admBtnOpenMode').value;
    const url = document.getElementById('admBtnUrl').value.trim();
    const img = document.getElementById('admBtnImg').value.trim();

    if (!title) {
      this.showToast('⚠️ ناوی دوگمەکە بنووسە!', true);
      return;
    }

    const id = 'cbtn_' + Date.now();
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/custom_buttons/${id}`).set({ id, title, location, openMode, url, img });
      document.getElementById('admBtnTitle').value = '';
      document.getElementById('admBtnUrl').value = '';
      document.getElementById('admBtnImg').value = '';
      document.getElementById('admBtnPreview').innerHTML = '';
      this.showToast('✅ دوگمە نوێیەکە زیاد کرا! دەتوانیت بە دۆخی ڕاکێشان شوێنەکەشی بگۆڕیت');
    }
  },

  async removeCustomButton(id) {
    if (!this.isAdmin()) return;
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/custom_buttons/${id}`).remove();
    }
  },

  renderAdminCustomBtnsList() {
    const box = document.getElementById('admCustomBtnsListBox');
    if (!box) return;
    box.innerHTML = this._roomCustomButtons.map(b => `
      <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.06); padding:6px 10px; border-radius:10px; font-size:11.5px;">
        <span>🔘 <b>${b.title}</b> (${b.location === 'room' ? 'ژوور' : b.location === 'home' ? 'سەرەکی' : 'هەمووی'})</span>
        <button onclick="YariAdmin.removeCustomButton('${b.id}')" style="background:#dc2626; border:none; color:#fff; border-radius:7px; padding:2px 8px; font-size:10px; cursor:pointer;">سڕینەوە</button>
      </div>
    `).join('');
  },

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

  applyLiveHeroBanner(hcfg) {
    if (!hcfg) return;
    const heroTitle = document.querySelector('.hero-title');
    const heroSub = document.querySelector('.hero-sub');
    const heroChar = document.querySelector('.hero-character');
    const heroBtnTxt = document.querySelector('.join-btn span');
    const comingSoonImg = document.querySelector('.coming-soon-img-box img');

    if (heroTitle && hcfg.titleTop) heroTitle.innerHTML = `${hcfg.titleTop} <span>${hcfg.titleGold || ''}</span>`;
    if (heroSub && hcfg.subtitle) heroSub.textContent = hcfg.subtitle;
    if (heroBtnTxt && hcfg.btnText) heroBtnTxt.textContent = hcfg.btnText;
    if (heroChar && hcfg.charImg) heroChar.src = hcfg.charImg;
    if (comingSoonImg && hcfg.comingSoonImg) comingSoonImg.src = hcfg.comingSoonImg;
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
        object-fit: ${imgFit} !important;
        object-position: ${imgPos} !important;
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
        card.style.display = custom.hidden ? 'none' : '';
        if (custom.hidden) return;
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

  applyPointAndClickEdits(map) {
    if (!map) return;
    const pageKey = this.getPageKey();
    const pageEdits = map[pageKey];
    if (!pageEdits) return;

    Object.values(pageEdits).forEach((val) => {
      try {
        const el = document.querySelector(val.selector);
        if (!el) return;
        if (val.type === 'text' && val.text !== undefined) el.textContent = val.text;
        else if (val.type === 'img' && val.src) el.src = val.src;
      } catch (e) {}
    });
  },

  buildUniqueSelector(el) {
    if (el.id) return `#${el.id}`;
    const path = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body) {
      let sel = cur.tagName.toLowerCase();
      if (cur.id) { path.unshift(`#${cur.id}`); break; }
      const parent = cur.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(c => c.tagName === cur.tagName);
        if (siblings.length > 1) sel += `:nth-of-type(${siblings.indexOf(cur) + 1})`;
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
      this.showToast('🎯 پەنجە بنێ بە هەر نووسین یان وێنەیەکی سەر شاشەکەدا بۆ گۆڕینی!');
      let exitBar = document.getElementById('ykVisualEditBar');
      if (!exitBar) {
        exitBar = document.createElement('div');
        exitBar.id = 'ykVisualEditBar';
        exitBar.style.cssText = `
          position: fixed; top: 10px; left: 50%; transform: translateX(-50%); z-index: 9999995;
          background: linear-gradient(135deg, #f59e0b, #b45309); border: 2px solid #fffbeb; color: #1c0c00;
          padding: 6px 15px; border-radius: 999px; font-family: 'Vazirmatn', sans-serif; font-size: 11.5px;
          font-weight: 900; display: flex; align-items: center; gap: 10px; box-shadow: 0 10px 25px rgba(0,0,0,0.85); direction: rtl;
        `;
        exitBar.innerHTML = `
          <span>🎯 دۆخی دەستکاریی ڕاستەوخۆ چالاکە</span>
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
        const pageKey = this.getPageKey();
        const safeKey = btoa(unescape(encodeURIComponent(selector))).replace(/[^a-zA-Z0-9]/g, '');

        if (target.tagName === 'IMG') {
          const inp = document.createElement('input');
          inp.type = 'file';
          inp.accept = 'image/*';
          inp.onchange = async () => {
            if (!inp.files || !inp.files[0]) return;
            const dataUrl = await this.processImageFromGallery(inp.files[0], 680, 0.84);
            target.src = dataUrl;
            if (window.firebase && firebase.apps.length) {
              await firebase.database().ref(`system_config/live_edits/${pageKey}/${safeKey}`).set({ selector, type: 'img', src: dataUrl });
              this.showToast('✅ وێنەکە بۆ هەموو یاریزانەکان گۆڕدرا!');
            }
          };
          inp.click();
        } else {
          const nextTxt = prompt('نووسینە نوێیەکە بنووسە:', target.textContent.trim());
          if (nextTxt !== null && nextTxt.trim() !== '') {
            target.textContent = nextTxt.trim();
            if (window.firebase && firebase.apps.length) {
              firebase.database().ref(`system_config/live_edits/${pageKey}/${safeKey}`).set({ selector, type: 'text', text: nextTxt.trim() });
              this.showToast('✅ نووسینەکە گۆڕدرا!');
            }
          }
        }
      };
      document.addEventListener('click', this._boundVisualClickHandler, true);
    } else {
      document.getElementById('ykVisualEditBar')?.remove();
      if (this._boundVisualClickHandler) document.removeEventListener('click', this._boundVisualClickHandler, true);
      this.showToast('✅ دۆخی دەستکاری داخرا');
    }
  },

  mountFloatingButton() {
    if (document.getElementById('ykAdminFab')) return;
    const btn = document.createElement('button');
    btn.id = 'ykAdminFab';
    btn.setAttribute('data-yk-drag-id', 'ykAdminFab');
    btn.title = 'ستۆدیۆی باڵای ئەدمین';
    btn.innerHTML = '<i class="fa-solid fa-crown"></i>';
    btn.style.cssText = `
      position: fixed; bottom: 96px; left: 14px; z-index: 999990; width: 50px; height: 50px;
      border-radius: 50%; background: linear-gradient(180deg, #fff08a 0%, #f59e0b 55%, #b45309 100%);
      border: 2.5px solid #ffffff; color: #1c0c00; font-size: 21px; display: flex; align-items: center;
      justify-content: center; cursor: pointer; box-shadow: 0 10px 28px rgba(0,0,0,0.85), 0 0 22px rgba(250,204,21,0.85);
    `;
    btn.onclick = () => {
      if (!this._dragModeActive) this.openPanel();
    };
    document.body.appendChild(btn);
  },

  // ==========================================================================
  // پەنجەرەی ستۆدیۆی باڵای ئەدمین (١٠ تابی تەواو پڕۆفیشناڵ)
  // ==========================================================================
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

    const curRoomBgImg = this._roomBgConfig.imageUrl || '';
    const curRoomDim = this._roomBgConfig.dimOpacity !== undefined ? Number(this._roomBgConfig.dimOpacity) : 0.35;

    const gH = this._giftStageConfig.heightVh !== undefined ? Number(this._giftStageConfig.heightVh) : 85;
    const gB = this._giftStageConfig.bottomPx !== undefined ? Number(this._giftStageConfig.bottomPx) : 0;
    const gOp = this._giftStageConfig.opacity !== undefined ? Number(this._giftStageConfig.opacity) : 92;
    const gFe = this._giftStageConfig.feather !== undefined ? Number(this._giftStageConfig.feather) : 18;
    const gSc = this._giftStageConfig.scale !== undefined ? Number(this._giftStageConfig.scale) : 100;
    const gBl = this._giftStageConfig.blendMode || 'screen';

    overlay.innerHTML = `
      <div class="yk-studio-shell">
        <div class="yk-studio-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:38px; height:38px; border-radius:12px; background:linear-gradient(135deg,#fff08a,#f59e0b); color:#1c0c00; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:900; box-shadow:0 0 15px rgba(245,158,11,0.6);">👑</div>
            <div>
              <div style="font-size:15px; font-weight:900; color:#fde047;">ستۆدیۆی ئیمپراتۆریی بەڕێوەبەر (v7.0)</div>
              <div style="font-size:10px; color:#93c5fd;">جووڵاندنی دوگمەکان، خێرایی CDN، یاریزانان، دیاری، ڕادیۆ و دیزاین</div>
            </div>
          </div>
          <button onclick="document.getElementById('ykAdminOverlay').style.display='none'" style="width:33px; height:33px; border-radius:50%; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.1); color:#fff; cursor:pointer; font-weight:900;">✕</button>
        </div>

        <!-- دوو دوگمەی ئەفسوناویی سەرەوە: دەستکاریی دەق/وێنە + ڕاکێشانی شوێنی دوگمەکان بە پەنجە -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; padding:7px 11px 4px; background:rgba(3,6,18,0.82);">
          <button onclick="YariAdmin.toggleVisualPointAndClickMode()" style="background:linear-gradient(90deg, #ec4899, #8b5cf6); color:#fff; border:1.5px solid #fde047; border-radius:12px; padding:8px 6px; font-weight:900; font-size:11px; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:5px;">
            <span>🎯</span>
            <span>گۆڕینی نووسین و وێنەی شاشە</span>
          </button>
          <button onclick="YariAdmin.toggleDragButtonsMode()" style="background:linear-gradient(90deg, #0284c7, #10b981); color:#fff; border:1.5px solid #00f0ff; border-radius:12px; padding:8px 6px; font-weight:900; font-size:11px; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:5px;">
            <span>✋</span>
            <span>جووڵاندنی شوێنی دوگمەکان</span>
          </button>
        </div>

        <div class="yk-studio-tabs">
          <button onclick="YariAdmin.switchTab('gifts')" id="admTabBtn_gifts" class="yk-st-tab active">🎁 دیاری و شاشە</button>
          <button onclick="YariAdmin.switchTab('players')" id="admTabBtn_players" class="yk-st-tab">👥 یاریزان و VIP</button>
          <button onclick="YariAdmin.switchTab('minigames')" id="admTabBtn_minigames" class="yk-st-tab">🎮 یاریی ناو ژوور</button>
          <button onclick="YariAdmin.switchTab('radio')" id="admTabBtn_radio" class="yk-st-tab">📻 ڕادیۆ و میوزیک</button>
          <button onclick="YariAdmin.switchTab('custombtns')" id="admTabBtn_custombtns" class="yk-st-tab">➕ دوگمە و بەش</button>
          <button onclick="YariAdmin.switchTab('system')" id="admTabBtn_system" class="yk-st-tab">🛡️ سیستم و CDN</button>
          <button onclick="YariAdmin.switchTab('roombg')" id="admTabBtn_roombg" class="yk-st-tab">🖼️ وێنەی ژوور</button>
          <button onclick="YariAdmin.switchTab('theme')" id="admTabBtn_theme" class="yk-st-tab">🎨 ڕەنگ و تیم</button>
          <button onclick="YariAdmin.switchTab('cards')" id="admTabBtn_cards" class="yk-st-tab">🃏 کارتی سەرەکی</button>
          <button onclick="YariAdmin.switchTab('tools')" id="admTabBtn_tools" class="yk-st-tab">💎 جزدان و پەیام</button>
        </div>

        <div class="yk-studio-body">

          <!-- ١. تابی دیاری و کۆنترۆڵی شاشە -->
          <div id="admPane_gifts" style="display:flex; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#fde047;">🎬 کۆنترۆڵی شاشەی دیاری (پڕکردنی شاشە، کاڵ و تۆخی، بەرز و نزمی):</div>

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
                <button onclick="document.getElementById('admGiftHeightVh').value=100; document.getElementById('admGiftScale').value=105; document.getElementById('admGiftBottomPx').value=0; YariAdmin.saveGlobalGiftStage();" style="background:rgba(16,185,129,0.22); border:1px solid #34d399; color:#6ee7b7; border-radius:10px; padding:7px; font-size:11px; font-weight:900; cursor:pointer;">📱 پڕاوپڕی تەواوی شاشە (100%)</button>
                <button onclick="document.getElementById('admGiftHeightVh').value=76; document.getElementById('admGiftScale').value=100; document.getElementById('admGiftBottomPx').value=45; YariAdmin.saveGlobalGiftStage();" style="background:rgba(56,189,248,0.2); border:1px solid #38bdf8; color:#bae6fd; border-radius:10px; padding:7px; font-size:11px; font-weight:900; cursor:pointer;">✨ شێوازی خوارەوە (Yalla Style)</button>
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11px;">
                  <span>پڕکردنی بەرزیی شاشە (Full Screen Height):</span>
                  <b id="lblGiftH" style="color:#ffd000;">${gH}%</b>
                </div>
                <input id="admGiftHeightVh" type="range" min="45" max="100" value="${gH}" oninput="document.getElementById('lblGiftH').textContent=this.value+'%'; YariAdmin.previewGiftStageFromSliders()" style="width:100%;">
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11px;">
                  <span>بەرزی و نزمیی شوێنی دیاری لە خوارەوە:</span>
                  <b id="lblGiftB" style="color:#ffd000;">${gB}px</b>
                </div>
                <input id="admGiftBottomPx" type="range" min="-40" max="180" value="${gB}" oninput="document.getElementById('lblGiftB').textContent=this.value+'px'; YariAdmin.previewGiftStageFromSliders()" style="width:100%;">
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11px;">
                  <span>کاڵ و تۆخیی دیارییەکە (Opacity):</span>
                  <b id="lblGiftOp" style="color:#ffd000;">${gOp}%</b>
                </div>
                <input id="admGiftOpacity" type="range" min="25" max="100" value="${gOp}" oninput="document.getElementById('lblGiftOp').textContent=this.value+'%'; YariAdmin.previewGiftStageFromSliders()" style="width:100%;">
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11px;">
                  <span>نەرمی و توانەوەی لێوارە چوارگۆشەکان (Feather Fade):</span>
                  <b id="lblGiftFe" style="color:#ffd000;">${gFe}%</b>
                </div>
                <input id="admGiftFeather" type="range" min="0" max="40" value="${gFe}" oninput="document.getElementById('lblGiftFe').textContent=this.value+'%'; YariAdmin.previewGiftStageFromSliders()" style="width:100%;">
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11px;">
                  <span>گەورە و بچووکیی قەبارەی دیاری (Scale):</span>
                  <b id="lblGiftSc" style="color:#ffd000;">${gSc}%</b>
                </div>
                <input id="admGiftScale" type="range" min="60" max="140" value="${gSc}" oninput="document.getElementById('lblGiftSc').textContent=this.value+'%'; YariAdmin.previewGiftStageFromSliders()" style="width:100%;">
              </div>

              <select id="admGiftBlend" class="yk-st-inp" onchange="YariAdmin.previewGiftStageFromSliders()">
                <option value="screen" ${gBl === 'screen' ? 'selected' : ''}>تێکەڵبوونی هۆلۆگرامی بێ باکگراوندی ڕەش (Screen)</option>
                <option value="normal" ${gBl === 'normal' ? 'selected' : ''}>پیشاندانی تەواو تۆخ و ئەسڵی (Normal Full)</option>
                <option value="lighten" ${gBl === 'lighten' ? 'selected' : ''}>درەوشاوە و ڕووناک (Lighten)</option>
              </select>

              <button class="yk-st-btn-gold" onclick="YariAdmin.saveGlobalGiftStage()">
                ✅ پاشەکەوتکردنی شێوازی دیاری بۆ هەموو ژوورەکان
              </button>
            </div>

            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#38bdf8;">➕ زیادکردنی دیاریی نوێ (بە خێرایی فائق):</div>
              <input id="admGiftName" class="yk-st-inp" type="text" placeholder="ناوی دیاری...">
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
                <select id="admGiftCurrency" class="yk-st-inp">
                  <option value="diamonds">💎 ئەڵماس</option>
                  <option value="gold">🪙 گۆڵد</option>
                </select>
                <input id="admGiftPrice" class="yk-st-inp" type="number" placeholder="نرخ...">
              </div>

              <input id="admGiftImg" type="hidden">
              <label class="yk-st-upload">
                <i class="fa-solid fa-image"></i> وێنەی دیاری لە گەلەری هەڵبژێرە
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admGiftImg', 'admGiftImgPreview', 'image', 260)">
              </label>
              <div id="admGiftImgPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <input id="admGiftVideo" type="hidden">
              <label class="yk-st-upload" style="border-color:#f472b6; color:#fbcfe8;">
                <i class="fa-solid fa-video"></i> ڤیدیۆی دیاری لە گەلەری (ئارەزوومەندانە)
                <input type="file" accept="video/mp4,video/webm" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admGiftVideo', 'admGiftVidPreview', 'video')">
              </label>
              <div id="admGiftVidPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <input id="admGiftDuration" class="yk-st-inp" type="number" step="0.5" value="5" placeholder="ماوەی پیشاندان بە چرکە...">

              <button class="yk-st-btn-gold" onclick="YariAdmin.addGlobalGift()">
                ➕ زیادکردنی دیاری بۆ هەموو ژوورەکان
              </button>
              <div id="admGiftsListBox" style="display:flex; flex-direction:column; gap:6px; max-height:130px; overflow-y:auto;"></div>
            </div>
          </div>

          <!-- ٢. تابی بەڕێوەبردنی یاریزانان و VIP و باندکردن -->
          <div id="admPane_players" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#fde047;">👥 کۆنترۆڵی یاریزانان (ناردنی گۆڵد/ئەڵماس، پێدانی VIP، باندکردن):</div>
              <div style="display:flex; gap:6px;">
                <input id="admPlayerSearchInp" class="yk-st-inp" type="text" placeholder="ناو یان ID یاریزان بنووسە..." oninput="YariAdmin.searchPlayersInAdmin()">
                <button onclick="YariAdmin.searchPlayersInAdmin()" style="background:#0284c7; color:#fff; border:none; border-radius:11px; padding:0 14px; font-weight:900; font-size:12px; cursor:pointer;">گەڕان</button>
              </div>
              <div id="admPlayersResultList" style="display:flex; flex-direction:column; gap:8px; max-height:310px; overflow-y:auto;"></div>
            </div>
          </div>

          <!-- ٣. تابی یارییە بچووکەکانی ناو ژوور -->
          <div id="admPane_minigames" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#fde047;">🎮 زیادکردنی یاریی بچووک بۆ ناو دەسکی یاریی ژوورەکان:</div>
              <input id="admMgTitle" class="yk-st-inp" type="text" placeholder="ناوی یارییەکە (نموونە: چەرخی بەخت یان بڵیارد)...">
              <input id="admMgBadge" class="yk-st-inp" type="text" value="یاری بکە" placeholder="نووسینی ژێرەوە (نموونە: ئامادەیە / نوێ)...">

              <select id="admMgMode" class="yk-st-inp">
                <option value="iframe">🕹️ کردنەوەی یارییەکە ڕاستەوخۆ لەناو شاشەی ژوورەکەدا (Live Playable)</option>
                <option value="image_only">🖼️ پیشاندانی تەنها وێنەکەی لەناو ژوور (Visual Only)</option>
                <option value="redirect">🚀 چوونە سەر پەڕەی تەواوی یارییەکە</option>
              </select>

              <input id="admMgUrl" class="yk-st-inp" type="text" placeholder="لینکی یارییەکە (نموونە: ludo.html، domino.html یان https://...)">

              <input id="admMgImg" type="hidden">
              <label class="yk-st-upload">
                <i class="fa-solid fa-gamepad"></i> هەڵبژاردنی وێنەی یارییەکە لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admMgImg', 'admMgPreview', 'image', 300)">
              </label>
              <div id="admMgPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <button class="yk-st-btn-gold" onclick="YariAdmin.addRoomMiniGame()">
                ➕ زیادکردن بۆ ناو دەسکی یاریی ژوورەکان
              </button>
              <div id="admMiniGamesListBox" style="display:flex; flex-direction:column; gap:6px; margin-top:4px;"></div>
            </div>
          </div>

          <!-- ٤. تابی ڕادیۆ و میوزیکی ڕاستەوخۆ -->
          <div id="admPane_radio" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#fde047;">📻 پەخشی ڕادیۆ و میوزیکی ڕاستەوخۆ لەناو ژوورەکان:</div>
              <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:7px;">
                <button onclick="YariAdmin.startGlobalRadioStream('ڕادیۆی میوزیکی کوردی و جیهانی', 'https://stream.zeno.fm/f3wvbbqmdg8uv')" style="background:linear-gradient(135deg,#0284c7,#1e3a8a); color:#fff; border:1px solid #7dd3fc; border-radius:11px; padding:9px; font-size:11px; font-weight:900; cursor:pointer;">📻 پەخشی ڕادیۆی لایڤ ١</button>
                <button onclick="YariAdmin.startGlobalRadioStream('میوزیکی ئارام و لۆفای', 'https://streams.ilovemusic.de/iloveradio17.mp3')" style="background:linear-gradient(135deg,#7e22ce,#3b0764); color:#fff; border:1px solid #d8b4fe; border-radius:11px; padding:9px; font-size:11px; font-weight:900; cursor:pointer;">🎧 میوزیکی لایڤ ٢</button>
              </div>

              <button onclick="YariAdmin.stopGlobalRadioStream()" style="width:100%; background:#dc2626; color:#fff; border:none; border-radius:11px; padding:9px; font-size:11.5px; font-weight:900; cursor:pointer;">
                🛑 وەستاندنی پەخشی ڕادیۆ و میوزیک
              </button>

              <hr style="border-color:rgba(255,255,255,0.1);">
              <div style="font-size:12px; font-weight:900; color:#38bdf8;">🎵 زیادکردنی گۆرانی لە مۆبایلەوە یان لینکی ڕادیۆ:</div>
              <input id="admRadioTitle" class="yk-st-inp" type="text" placeholder="ناوی گۆرانی یان ڕادیۆکە...">

              <input id="admRadioFileData" type="hidden">
              <label class="yk-st-upload">
                <i class="fa-solid fa-music"></i> هەڵبژاردنی فایلی گۆرانی (MP3) لە مۆبایلەوە
                <input type="file" accept="audio/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admRadioFileData', 'admRadioPreview', 'audio')">
              </label>
              <div id="admRadioPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <input id="admRadioStreamUrl" class="yk-st-inp" type="text" placeholder="یان لینکی ڕاستەوخۆی MP3 / Radio Stream دابنێ...">

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11px;">
                  <span>بەرزیی دەنگی میوزیک لە ژووردا:</span>
                  <b id="lblRadioVol" style="color:#ffd000;">70%</b>
                </div>
                <input id="admRadioVol" type="range" min="10" max="100" value="70" oninput="document.getElementById('lblRadioVol').textContent=this.value+'%'" style="width:100%;">
              </div>

              <button class="yk-st-btn-gold" onclick="YariAdmin.saveNewRadioTrack()">
                ▶️ پاشەکەوتکردن و پەخشکردن لە ژوورەکاندا
              </button>
              <div id="admRadioTracksListBox" style="display:flex; flex-direction:column; gap:6px; margin-top:4px;"></div>
            </div>
          </div>

          <!-- ٥. تابی زیادکردنی دوگمە و بەش و جووڵاندنیان -->
          <div id="admPane_custombtns" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#fde047;">➕ دروستکردنی دوگمە و بەشی نوێ (دەتوانیت بە پەنجە شوێنەکەی بگۆڕیت):</div>
              <input id="admBtnTitle" class="yk-st-inp" type="text" placeholder="ناوی دوگمە یان بەشەکە...">

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
                <select id="admBtnLocation" class="yk-st-inp">
                  <option value="room">🎙️ لەناو ژووری لایڤ</option>
                  <option value="home">🏠 لە پەڕەی سەرەکی</option>
                  <option value="both">✨ لە هەردووکیان</option>
                </select>
                <select id="admBtnOpenMode" class="yk-st-inp">
                  <option value="popup">پەنجەرەی ناو شاشەکە</option>
                  <option value="redirect">چوونە سەر پەڕەکە</option>
                </select>
              </div>

              <input id="admBtnUrl" class="yk-st-inp" type="text" placeholder="لینکی بەشەکە (نموونە: bazaar.html یان https://...)">

              <input id="admBtnImg" type="hidden">
              <label class="yk-st-upload">
                <i class="fa-solid fa-icons"></i> وێنە یان ئایکۆنی دوگمەکە لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admBtnImg', 'admBtnPreview', 'image', 260)">
              </label>
              <div id="admBtnPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <button class="yk-st-btn-gold" onclick="YariAdmin.addCustomButton()">
                ➕ زیادکردنی دوگمەکە بۆ سەر شاشە
              </button>
              <div id="admCustomBtnsListBox" style="display:flex; flex-direction:column; gap:6px;"></div>
            </div>
          </div>

          <!-- ٦. تابی سیستم، CDNـی خێرا، پۆپ-ئەپی ڕیکلام، و پاککردنەوەی ژوور -->
          <div id="admPane_system" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#4ade80;">⚡ سێرڤەری خێرای میدیا (Cloud CDN بۆ کرانەوەی ٠ چرکە لە App Store):</div>
              <p style="font-size:10.5px; color:#cbd5e1;">ئەگەر Cloudinary بێبەرامبەر دابنێیت، هەموو وێنە و ڤیدیۆکانی گەلەری دەبنە لینکی فەرمیی <code>https://</code> و بە ٠ چرکە دەکرێنەوە (ئارەزوومەندانە — بێ ئەمەش سیستەمی IndexedDB چالاکە):</p>
              <input id="admCdnCloudName" class="yk-st-inp" type="text" value="${this._cdnConfig.cloudName || ''}" placeholder="Cloudinary Cloud Name...">
              <input id="admCdnPreset" class="yk-st-inp" type="text" value="${this._cdnConfig.uploadPreset || ''}" placeholder="Unsigned Upload Preset...">
              <button onclick="YariAdmin.saveCdnConfigFromAdmin()" style="width:100%; background:#10b981; color:#fff; border:none; border-radius:11px; padding:9px; font-weight:900; font-size:12px; cursor:pointer;">⚡ پاشەکەوتکردنی CDN</button>
            </div>

            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#fde047;">📢 پەنجەرەی ڕیکلام و ئۆفەری سەر شاشە (Global Promo Popup):</div>
              <label style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:800; cursor:pointer;">
                <input id="admSysPopupToggle" type="checkbox" ${this._systemState.popupActive ? 'checked' : ''}> چالاککردنی پۆپ-ئەپی ڕیکلام بۆ هەموو یاریزانەکان
              </label>
              <input id="admSysPopupTitle" class="yk-st-inp" type="text" value="${this._systemState.popupTitle || ''}" placeholder="ناونیشانی ئۆفەر یان ڕاگەیاندن...">
              <input id="admSysPopupUrl" class="yk-st-inp" type="text" value="${this._systemState.popupUrl || ''}" placeholder="لینکی دوگمە (نموونە: bazaar.html)...">
              <input id="admSysPopupImg" type="hidden" value="${this._systemState.popupImg || ''}">
              <label class="yk-st-upload">
                <i class="fa-solid fa-bullhorn"></i> هەڵبژاردنی وێنەی پۆپ-ئەپ لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admSysPopupImg', 'admSysPopupPrev', 'image', 640)">
              </label>
              <div id="admSysPopupPrev" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <hr style="border-color:rgba(255,255,255,0.1);">
              <label style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:800; color:#fda4af; cursor:pointer;">
                <input id="admSysMaintToggle" type="checkbox" ${this._systemState.maintenance ? 'checked' : ''}> 🛠️ داخستنی کاتیی ئەپ بۆ چاکسازی (Maintenance Mode)
              </label>
              <input id="admSysMaintMsg" class="yk-st-inp" type="text" value="${this._systemState.maintenanceMsg || ''}" placeholder="پەیامی سەر شاشەی چاکسازی...">

              <button class="yk-st-btn-gold" onclick="YariAdmin.saveSystemStateFromAdmin()">✅ پاشەکەوتکردنی ڕێکخستنی سیستم</button>
              <button onclick="YariAdmin.cleanEmptyVoiceRooms()" style="width:100%; background:rgba(56,189,248,0.18); border:1px solid #38bdf8; color:#bae6fd; border-radius:11px; padding:8px; font-weight:900; font-size:11.5px; cursor:pointer;">🧹 پاککردنەوەی هەموو ژوورە چۆڵەکان</button>
            </div>
          </div>

          <!-- ٧. تابی وێنەی ناو هەموو ژوورەکان -->
          <div id="admPane_roombg" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#fde047;">🖼️ گۆڕینی وێنەی باکگراوندی ناو هەموو ژوورە دەنگییەکان:</div>
              <input id="admRoomBgData" type="hidden" value="${curRoomBgImg}">
              <label class="yk-st-upload">
                <i class="fa-solid fa-images"></i> هەڵبژاردنی وێنەی ناو ژوور لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admRoomBgData', 'admRoomBgPreview', 'image', 780)">
              </label>
              <div id="admRoomBgPreview" style="display:flex; align-items:center; justify-content:center; gap:8px;">
                ${curRoomBgImg ? `<img src="${curRoomBgImg}" style="height:54px; border-radius:10px; border:1.5px solid #ffd000;">` : ''}
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; font-size:11px;">
                  <span>تاریکیی سەر وێنەی ژوورەکە:</span>
                  <b id="admRoomDimVal" style="color:#ffd000;">${Math.round(curRoomDim * 100)}%</b>
                </div>
                <input id="admRoomDimRange" type="range" min="0" max="80" value="${Math.round(curRoomDim * 100)}" oninput="document.getElementById('admRoomDimVal').textContent=this.value+'%'" style="width:100%;">
              </div>

              <select id="admRoomBgFit" class="yk-st-inp">
                <option value="cover">پڕکردنەوەی تەواو (Cover)</option>
                <option value="fill">کێشانی تەواو بە قەد شاشەکە (Full Stretch)</option>
              </select>

              <button class="yk-st-btn-gold" onclick="YariAdmin.saveGlobalRoomBg()">✅ چەسپاندنی وێنەکە بۆ هەموو ژوورەکان</button>
              <button onclick="YariAdmin.resetGlobalRoomBg()" style="width:100%; background:rgba(255,255,255,0.08); color:#cbd5e1; border:none; border-radius:11px; padding:8px; font-weight:800; font-size:11px; cursor:pointer;">🔄 گەڕاندنەوە بۆ وێنەی ئاسایی ژوور</button>
            </div>
          </div>

          <!-- ٨. تابی ڕەنگ و تیم -->
          <div id="admPane_theme" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:12.5px; font-weight:900; color:#fde047;">⚡ ڕەنگی ئامادە بۆ هەموو ئەپەکە:</div>
              <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:7px;">
                <button onclick="YariAdmin.setPresetColors('#ef4444','#991b1b','#140305')" style="background:linear-gradient(135deg,#ef4444,#991b1b); color:#fff; border:1px solid #fca5a5; border-radius:11px; padding:9px; font-weight:900; font-size:11px; cursor:pointer;">🔴 سوور</button>
                <button onclick="YariAdmin.setPresetColors('#38bdf8','#1d4ed8','#040818')" style="background:linear-gradient(135deg,#38bdf8,#1d4ed8); color:#fff; border:1px solid #bae6fd; border-radius:11px; padding:9px; font-weight:900; font-size:11px; cursor:pointer;">🔵 شین</button>
                <button onclick="YariAdmin.setPresetColors('#10b981','#065f46','#02140d')" style="background:linear-gradient(135deg,#10b981,#065f46); color:#fff; border:1px solid #6ee7b7; border-radius:11px; padding:9px; font-weight:900; font-size:11px; cursor:pointer;">🟢 سەوز</button>
                <button onclick="YariAdmin.setPresetColors('#c084fc','#6b21a8','#0c041a')" style="background:linear-gradient(135deg,#c084fc,#6b21a8); color:#fff; border:1px solid #e9d5ff; border-radius:11px; padding:9px; font-weight:900; font-size:11px; cursor:pointer;">🟣 مۆر</button>
                <button onclick="YariAdmin.setPresetColors('#ff5ca8','#be185d','#18040e')" style="background:linear-gradient(135deg,#ff5ca8,#be185d); color:#fff; border:1px solid #fbcfe8; border-radius:11px; padding:9px; font-weight:900; font-size:11px; cursor:pointer;">🌸 پەمەیی</button>
                <button onclick="YariAdmin.setPresetColors('#ffb800','#ff8800','#05030f')" style="background:linear-gradient(135deg,#ffb800,#ff8800); color:#1c0c00; border:1px solid #fef08a; border-radius:11px; padding:9px; font-weight:900; font-size:11px; cursor:pointer;">🟡 زێڕین</button>
              </div>

              <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-top:4px;">
                <input id="admColorPrimary" type="color" value="${curPrimary}" oninput="YariAdmin.previewCustomColorsLive()" style="width:100%; height:36px; border:2px solid #fff; border-radius:9px;">
                <input id="admColorSecondary" type="color" value="${curSecondary}" oninput="YariAdmin.previewCustomColorsLive()" style="width:100%; height:36px; border:2px solid #fff; border-radius:9px;">
                <input id="admColorBg" type="color" value="${curBg}" oninput="YariAdmin.previewCustomColorsLive()" style="width:100%; height:36px; border:2px solid #fff; border-radius:9px;">
              </div>

              <input id="admBgImageUrl" type="hidden" value="${curBgImg}">
              <label class="yk-st-upload">
                <i class="fa-solid fa-image"></i> وێنەی باکگراوندی گشتیی ئەپ لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admBgImageUrl', 'admBgPreviewBox', 'image', 760)">
              </label>
              <div id="admBgPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <button class="yk-st-btn-gold" onclick="YariAdmin.saveGlobalTheme()">✅ جێبەجێکردن بۆ هەموو یاریزانەکان</button>
              <button onclick="YariAdmin.resetGlobalTheme()" style="width:100%; background:rgba(255,255,255,0.08); color:#cbd5e1; border:none; border-radius:11px; padding:8px; font-weight:800; font-size:11px; cursor:pointer;">🔄 گەڕاندنەوە بۆ ڕەنگی سەرەتایی</button>
            </div>
          </div>

          <!-- ٩. تابی کارتی یارییەکان -->
          <div id="admPane_cards" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#38bdf8;">🃏 گۆڕینی کارتی یارییەکانی شاشەی سەرەکی:</div>
              <select id="admTargetCardKey" class="yk-st-inp" onchange="YariAdmin.loadCardFormFields()">
                <option value="chess">♟️ کارتی شەترەنج</option>
                <option value="billiard">🎱 کارتی بڵیاردی شاهانە</option>
                <option value="domino">🁣 کارتی دۆمینە</option>
                <option value="ludo">🎲 کارتی لودۆ</option>
                <option value="okay">👑 کارتی ئۆکەی</option>
                <option value="halo-game">🦅 کارتی یاری هەڵۆ</option>
              </select>

              <input id="admCardTitle" class="yk-st-inp" type="text" placeholder="ناوی نوێی کارتەکە...">
              <input id="admCardDesc" class="yk-st-inp" type="text" placeholder="وەسفی ژێر ناوەکە...">

              <input id="admCardImg" type="hidden">
              <label class="yk-st-upload">
                <i class="fa-solid fa-photo-film"></i> وێنەی نوێی کارت لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admCardImg', 'admCardPreviewBox', 'image', 640)">
              </label>
              <div id="admCardPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <label style="display:flex; align-items:center; gap:7px; font-size:11.5px; cursor:pointer;">
                <input id="admCardHidden" type="checkbox"> شاردنەوەی ئەم کارتە
              </label>

              <button class="yk-st-btn-gold" onclick="YariAdmin.saveCardChanges()">💾 پاشەکەوتکردنی گۆڕانکاریی کارت</button>
            </div>

            <div class="yk-st-box">
              <div style="font-size:12.5px; font-weight:900; color:#4ade80;">➕ زیادکردنی کارتی بەش یان یاریی نوێ بۆ شاشەی سەرەکی:</div>
              <input id="admNewGameTitle" class="yk-st-inp" type="text" placeholder="ناوی کارتی نوێ...">
              <input id="admNewGameDesc" class="yk-st-inp" type="text" placeholder="وەسفی کورت...">
              <input id="admNewGameUrl" class="yk-st-inp" type="text" placeholder="لینکی پەڕەکە (نموونە: bazaar.html)">

              <input id="admNewGameImg" type="hidden">
              <label class="yk-st-upload">
                <i class="fa-solid fa-image"></i> وێنەی کارتی نوێ لە گەلەری
                <input type="file" accept="image/*" style="display:none;" onchange="YariAdmin.handleGalleryPick(this, 'admNewGameImg', 'admNewCardPreviewBox', 'image', 640)">
              </label>
              <div id="admNewCardPreviewBox" style="display:flex; align-items:center; justify-content:center; gap:8px;"></div>

              <button onclick="YariAdmin.addExtraGameCard()" style="width:100%; background:#10b981; color:#fff; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:12px; cursor:pointer;">➕ زیادکردنی کارت</button>
              <div id="admExtraGamesList" style="display:flex; flex-direction:column; gap:5px;"></div>
            </div>
          </div>

          <!-- ١٠. تابی جزدان و پەیامی گشتی -->
          <div id="admPane_tools" style="display:none; flex-direction:column; gap:10px;">
            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#38bdf8;">💎 زیادکردنی باڵانسی خۆت:</div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                <button onclick="YariAdmin.giveSelfBalance('gold', 500000)" style="background:#d97706; color:#fff; border:none; border-radius:11px; padding:10px; font-weight:900; font-size:12px; cursor:pointer;">+500,000 گۆڵد</button>
                <button onclick="YariAdmin.giveSelfBalance('diamonds', 10000)" style="background:#0284c7; color:#fff; border:none; border-radius:11px; padding:10px; font-weight:900; font-size:12px; cursor:pointer;">+10,000 ئەڵماس</button>
              </div>
            </div>

            <div class="yk-st-box">
              <div style="font-size:13px; font-weight:900; color:#f472b6;">📢 ناردنی ڕاگەیاندنی گشتی بۆ هەموو ژوورەکان:</div>
              <input id="admGlobalMsg" class="yk-st-inp" type="text" placeholder="پەیامێک بنووسە...">
              <button onclick="YariAdmin.sendGlobalAnnouncement()" style="width:100%; background:#ec4899; color:#fff; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:12px; cursor:pointer;">ناردنی ڕاگەیاندن</button>
            </div>

            <div class="yk-st-box">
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
    this.renderAdminMiniGamesList();
    this.renderAdminRadioTracksList();
    this.renderAdminCustomBtnsList();
    this.renderAdminExtraGamesList();
  },

  switchTab(tabName) {
    ['gifts', 'players', 'minigames', 'radio', 'custombtns', 'system', 'roombg', 'theme', 'cards', 'tools'].forEach(t => {
      const pane = document.getElementById(`admPane_${t}`);
      const btn = document.getElementById(`admTabBtn_${t}`);
      if (pane) pane.style.display = (t === tabName) ? 'flex' : 'none';
      if (btn) btn.classList.toggle('active', t === tabName);
    });
    if (tabName === 'players') this.searchPlayersInAdmin();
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
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/theme').set(cfg);
      this.showToast('✅ ڕەنگ و ڕووکاری نوێ چەسپا!');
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
    YariMediaCache.set('yk_admin_room_bg', rcfg);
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
    YariMediaCache.set('yk_admin_room_bg', {});
    this._roomBgConfig = {};
    this.applyLiveRoomBackground({});
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref('system_config/room_bg').remove();
      this.showToast('🔄 ژوورەکان گەڕانەوە سەر وێنەی ئاسایی');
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
      this.showToast('✅ گۆڕانکاریی کارتەکە پاشەکەوت کرا!');
    }
  },

  async addExtraGameCard() {
    if (!this.isAdmin()) return;
    const title = document.getElementById('admNewGameTitle').value.trim();
    const desc = document.getElementById('admNewGameDesc').value.trim();
    const img = document.getElementById('admNewGameImg').value.trim() || 'images.png/controller.png';
    const url = document.getElementById('admNewGameUrl').value.trim() || 'rooms.html';
    if (!title) { this.showToast('⚠️ ناوی کارتەکە بنووسە!', true); return; }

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
    }
  },

  renderAdminExtraGamesList() {
    const box = document.getElementById('admExtraGamesList');
    if (!box) return;
    box.innerHTML = this._extraGames.map(g => `
      <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.06); padding:6px 10px; border-radius:10px; font-size:11.5px;">
        <span>🎮 <b>${g.title}</b></span>
        <button onclick="YariAdmin.removeExtraGameCard('${g.id}')" style="background:#dc2626; border:none; color:#fff; border-radius:7px; padding:2px 8px; font-size:10px; cursor:pointer;">سڕینەوە</button>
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

    if (!name) { this.showToast('⚠️ ناوی دیارییەکە بنووسە!', true); return; }

    const id = 'adm_gift_' + Date.now();
    if (window.firebase && firebase.apps.length) {
      await firebase.database().ref(`system_config/extra_gifts/${id}`).set({ id, name, currency, price, img, video, duration });
      document.getElementById('admGiftName').value = '';
      document.getElementById('admGiftPrice').value = '';
      document.getElementById('admGiftImg').value = '';
      document.getElementById('admGiftVideo').value = '';
      document.getElementById('admGiftImgPreview').innerHTML = '';
      document.getElementById('admGiftVidPreview').innerHTML = '';
      this.showToast('✅ دیارییەکە بە خێرایی فائق زیاد کرا بۆ هەموو ژوورەکان!');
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
      box.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center;">هێشتا دیاریی زیادەت دانەناوە.</div>';
      return;
    }
    box.innerHTML = this._extraGifts.map(g => `
      <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.06); padding:6px 10px; border-radius:10px; font-size:11.5px;">
        <span>${g.video ? '🎬' : '🖼️'} <b>${g.name}</b> (${g.price} ${g.currency === 'gold' ? '🪙' : '💎'})</span>
        <button onclick="YariAdmin.removeGlobalGift('${g.id}')" style="background:#dc2626; border:none; color:#fff; border-radius:7px; padding:2px 8px; font-size:10px; cursor:pointer;">سڕینەوە</button>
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
        type: 'gift', itemName: txt, roomId: 'room_7701', roomTitle: 'پەیامی بەڕێوەبەر 👑', senderName: 'ئەدمین', ts: Date.now()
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
// گۆڕینی خۆکاری هەموو ئیمۆجییەکانی 🪙 بۆ سکەی زێڕینی FontAwesome لە هەموو پەڕەکاندا
(function autoUpgradeGoldCoinIcons() {
  const replaceCoins = (root) => {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && n.nodeValue.includes('🪙')) nodes.push(n);
    }
    nodes.forEach((textNode) => {
      const parent = textNode.parentElement;
      if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') return;
      const span = document.createElement('span');
      span.innerHTML = textNode.nodeValue.replace(
        /🪙/g,
        '<i class="fa-solid fa-coins" style="color:#ffd000; filter:drop-shadow(0 1px 4px rgba(0,0,0,0.6));"></i>'
      );
      parent.replaceChild(span, textNode);
    });
  };

  window.addEventListener('DOMContentLoaded', () => {
    replaceCoins(document.body);
    const obs = new MutationObserver((muts) => {
      muts.forEach((m) => m.addedNodes.forEach((node) => {
        if (node.nodeType === 1) replaceCoins(node);
      }));
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();