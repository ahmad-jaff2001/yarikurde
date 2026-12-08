// ============================================================================
// YARI KURDI - SHARED SOUND ENGINE
// یەک AudioContext بۆ هەموو لاپەڕەکە + بەکارهێنانی ڕێکخستنی (دەنگی کاریگەرییەکان)
// ============================================================================
(function () {
    let ctx = null;

    function sfxOn() {
        try { return localStorage.getItem('yk_sfx_enabled') !== 'false'; } catch (e) { return true; }
    }
    function vibrateOn() {
        try { return localStorage.getItem('yk_vibrate_enabled') !== 'false'; } catch (e) { return true; }
    }
    function getCtx() {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        if (!ctx || ctx.state === 'closed') ctx = new A();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return ctx;
    }
    function vibrate(pattern) {
        if (vibrateOn() && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
    }

    // وەرگرتنی ڕێگەپێدانی براوزەر لە یەکەم کلیک/دەست لێدان
    function unlock() {
        getCtx();
        if (ctx && ctx.state === 'running') {
            ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.removeEventListener(ev, unlock, true));
        }
    }
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, true));

    window.YariSound = { ctx: getCtx, sfxOn, vibrateOn, vibrate };
})();