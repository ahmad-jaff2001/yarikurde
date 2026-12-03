// ============================================================================
// YARI KURDI - MASTER ADMIN CONTROL PANEL (LOCKED TO: ah753038@gmail.com)
// ============================================================================

const YK_ADMIN_EMAIL = 'ah753038@gmail.com';

window.YariAdmin = {
  _isOwner: false,
  _extraGifts: [],

  isAdmin() {
    return this._isOwner === true;
  },

  init() {
    this.syncExtraGiftsFromServer();

    if (!window.firebase || !firebase.apps || !firebase.apps.length) return;
    firebase.auth().onAuthStateChanged((user) => {
      const email = (user && user.email) ? user.email.trim().toLowerCase() : '';
      if (email === YK_ADMIN_EMAIL.toLowerCase()) {
        this._isOwner = true;
        this.mountFloatingButton();
      } else {
        this._isOwner = false;
        document.getElementById('ykAdminFab')?.remove();
        document.getElementById('ykAdminOverlay')?.remove();
      }
    });
  },

  // بارکردنی هەموو دیارییە زیادکراوەکانی ئەدمین لە Firebase بۆ هەموو یاریزانەکان
  syncExtraGiftsFromServer() {
    try {
      this._extraGifts = JSON.parse(localStorage.getItem('yk_admin_extra_gifts') || '[]');
    } catch (e) {
      this._extraGifts = [];
    }

    if (!window.firebase || !firebase.apps || !firebase.apps.length) return;
    firebase.database().ref('system_config/extra_gifts').on('value', (snap) => {
      const val = snap.val();
      const list = val ? Object.values(val) : [];
      this._extraGifts = list;
      localStorage.setItem('yk_admin_extra_gifts', JSON.stringify(list));

      if (typeof preloadGiftVideos === 'function') preloadGiftVideos();
      if (typeof renderGiftsGrid === 'function') renderGiftsGrid();
      if (this._isOwner) this.renderAdminGiftList();
    });
  },

  mountFloatingButton() {
    if (document.getElementById('ykAdminFab')) return;

    const btn = document.createElement('button');
    btn.id = 'ykAdminFab';
    btn.title = 'پانێڵی بەڕێوەبەر (Admin)';
    btn.innerHTML = '<i class="fa-solid fa-crown"></i>';
    btn.style.cssText = `
      position: fixed;
      bottom: 78px;
      left: 12px;
      z-index: 999990;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: linear-gradient(180deg, #fde047 0%, #f59e0b 60%, #b45309 100%);
      border: 2px solid #ffffff;
      color: #1c0c00;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.75), 0 0 16px rgba(250, 204, 21, 0.65);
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
        background: rgba(3, 7, 22, 0.9);
        backdrop-filter: blur(12px);
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
        direction: rtl;
        font-family: 'Vazirmatn', sans-serif;
        color: #fff;
      `;
      overlay.onclick = (e) => { if (e.target === overlay) overlay.style.display = 'none'; };
      document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
      <div style="width:100%; max-width:430px; max-height:90dvh; background:linear-gradient(180deg, #16245c 0%, #09102e 100%); border:2px solid #ffb800; border-radius:24px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,0.95);">
        <div style="display:flex; align-items:center; justify-content:space-between; padding:14px 16px; border-bottom:1px solid rgba(255,208,0,0.25);">
          <div style="font-size:16px; font-weight:900; color:#fde047;">👑 پانێڵی کۆنترۆڵی ئەدمین</div>
          <button onclick="document.getElementById('ykAdminOverlay').style.display='none'" style="width:32px; height:32px; border-radius:50%; border:none; background:rgba(255,255,255,0.14); color:#fff; cursor:pointer; font-weight:900;">✕</button>
        </div>

        <div style="padding:14px; overflow-y:auto; display:flex; flex-direction:column; gap:14px;">
          
          <!-- بەشی ١: زیادکردنی دیاریی نوێ (وێنە یان ڤیدیۆی MP4) -->
          <div style="background:rgba(8, 13, 36, 0.85); border:1.5px solid rgba(255, 208, 0, 0.4); border-radius:18px; padding:12px;">
            <div style="font-size:14px; font-weight:900; color:#ffd000; margin-bottom:8px;">🎁 زیادکردنی دیاریی نوێ (بۆ هەموو یاریزانەکان)</div>
            
            <input id="admGiftName" type="text" placeholder="ناوی دیاری (نموونە: شێری زێڕین)" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; margin-bottom:7px; outline:none;">
            
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px; margin-bottom:7px;">
              <select id="admGiftCurrency" style="background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px; color:#fff; font-size:12px; outline:none;">
                <option value="diamonds">💎 ئەڵماس (Diamonds)</option>
                <option value="gold">🪙 گۆڵد (Gold)</option>
              </select>
              <input id="admGiftPrice" type="number" placeholder="نرخ (نموونە: 500)" style="background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">
            </div>

            <input id="admGiftImg" type="text" placeholder="لینکی وێنە (نموونە: images.png/gift-lion.png یان https://...)" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; margin-bottom:7px; outline:none;">
            
            <input id="admGiftVideo" type="text" placeholder="لینکی ڤیدیۆی MP4 (ئارەزوومەندانە: https://...mp4)" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; margin-bottom:7px; outline:none;">

            <input id="admGiftDuration" type="number" step="0.5" value="5" placeholder="ماوەی پیشاندان بە چرکە (نموونە: 5)" style="width:100%; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; margin-bottom:9px; outline:none;">

            <button onclick="YariAdmin.addGlobalGift()" style="width:100%; background:linear-gradient(180deg,#fde047,#f59e0b); color:#1c0c00; border:none; border-radius:12px; padding:10px; font-weight:900; font-size:13px; cursor:pointer;">
              ➕ زیادکردنی دیاری بۆ هەموو ئەپەکە
            </button>

            <div id="admGiftsListBox" style="margin-top:10px; display:flex; flex-direction:column; gap:6px; max-height:140px; overflow-y:auto;"></div>
          </div>

          <!-- بەشی ٢: زیادکردنی گۆڵد و ئەڵماس بۆ خۆت -->
          <div style="background:rgba(8, 13, 36, 0.85); border:1.5px solid rgba(56, 189, 248, 0.4); border-radius:18px; padding:12px;">
            <div style="font-size:14px; font-weight:900; color:#38bdf8; margin-bottom:8px;">💎 زیادکردنی باڵانسی خۆت</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <button onclick="YariAdmin.giveSelfBalance('gold', 100000)" style="background:#d97706; color:#fff; border:none; border-radius:11px; padding:9px; font-weight:900; font-size:12px; cursor:pointer;">+100,000 گۆڵد</button>
              <button onclick="YariAdmin.giveSelfBalance('diamonds', 5000)" style="background:#0284c7; color:#fff; border:none; border-radius:11px; padding:9px; font-weight:900; font-size:12px; cursor:pointer;">+5,000 ئەڵماس</button>
            </div>
          </div>

          <!-- بەشی ٣: ڕاگەیاندنی گشتی لە هەموو ژوورەکان -->
          <div style="background:rgba(8, 13, 36, 0.85); border:1.5px solid rgba(236, 72, 153, 0.4); border-radius:18px; padding:12px;">
            <div style="font-size:14px; font-weight:900; color:#f472b6; margin-bottom:8px;">📢 ناردنی ڕاگەیاندنی گشتی (Global Banner)</div>
            <div style="display:flex; gap:6px;">
              <input id="admGlobalMsg" type="text" placeholder="پەیامێک بنووسە بۆ هەموو ژوورەکان..." style="flex:1; background:#040818; border:1px solid rgba(255,255,255,0.2); border-radius:11px; padding:8px 10px; color:#fff; font-size:12px; outline:none;">
              <button onclick="YariAdmin.sendGlobalAnnouncement()" style="background:#ec4899; color:#fff; border:none; border-radius:11px; padding:0 14px; font-weight:900; font-size:12px; cursor:pointer;">ناردن</button>
            </div>
          </div>

        </div>
      </div>
    `;

    overlay.style.display = 'flex';
    this.renderAdminGiftList();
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
      alert('تکایە ناوی دیارییەکە بنووسە!');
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
      alert('دیارییەکە زیاد کرا و ئێستا لای هەموو یاریزانەکان دەردەکەوێت ✅');
    }
  },

  async removeGlobalGift(giftId) {
    if (!this.isAdmin() || !confirm('ئەم دیارییە بسڕێتەوە لە هەموو ئەپەکە؟')) return;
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

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => YariAdmin.init(), 350);
});