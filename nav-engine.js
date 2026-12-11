// =============================================================================
// YARI KURDI — شریتی خوارەوەی هاوبەش (nav-engine.js)
// لە هەر پەڕەیەک کە ئەم فایلە بانگ بکرێت، هەمان شریتی پەڕەی سەرەکی دادەنێت.
// ئەگەر پەڕەکە خۆی شریتی هەبوو (وەک index.html) هیچ ناکات.
// =============================================================================
(function () {
    'use strict';

    var ITEMS = [
        { k: 'home', ic: 'fa-house', t: 'سەرەکی' },
        { k: 'rank', ic: 'fa-trophy', t: 'ڕیزبەندی' },
        { k: 'bazaar', ic: 'fa-store', t: 'بازاڕ', center: true },
        { k: 'friends', ic: 'fa-user-group', t: 'هاوڕێکان' },
        { k: 'settings', ic: 'fa-gear', t: 'ڕێکخستن' }
    ];

    function page() {
        var f = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
        if (f === '' || f === 'index.html') return 'home';
        if (f === 'bazaar.html') return 'bazaar';
        if (f === 'rank.html') return 'rank';
        return '';
    }

    function css() {
        if (document.getElementById('ykNavCss')) return;
        var s = document.createElement('style');
        s.id = 'ykNavCss';
        s.textContent = [
            '.sk-nav{position:fixed;z-index:9000;left:50%;translate:-50% 0;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);width:min(calc(100% - 28px),520px);height:64px;padding:0 6px;border-radius:32px;background:#fff;display:flex;align-items:center;box-shadow:0 12px 30px rgba(8,36,61,.28),0 3px 0 rgba(8,36,61,.1);direction:rtl;font-family:Vazirmatn,sans-serif}',
            '.sk-nav .nav-item{flex:1;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:#6B7C90;cursor:pointer;position:relative;transition:color .15s;border:0;background:none;font-family:inherit}',
            '.sk-nav .nav-item i{font-size:19px;transition:translate .15s}',
            '.sk-nav .nav-item span{font-size:10.5px;font-weight:800}',
            '.sk-nav .nav-item.on{color:#1FA2EB}',
            '.sk-nav .nav-item.on i{translate:0 -1px}',
            '.sk-nav .nav-item:active i{scale:.88}',
            '.sk-nav .nav-bazaar-center .ctr{width:54px;height:54px;margin-top:-30px;border-radius:50%;background:#1FA2EB;color:#fff;display:flex;align-items:center;justify-content:center;font-size:21px;border:5px solid #fff;box-shadow:0 8px 16px rgba(31,162,235,.45)}',
            '.sk-nav .nav-bazaar-center span{color:#08243D}',
            '.sk-nav .nav-dot{position:absolute;top:7px;left:calc(50% - 18px);min-width:17px;height:17px;padding:0 5px;border-radius:9px;background:#FF3B5C;color:#fff;font-size:10px;font-weight:900;display:none;align-items:center;justify-content:center;border:2px solid #fff}',
            'body.yk-has-nav{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 96px)!important}',
            '@media (max-width:340px){.sk-nav .nav-item span{font-size:9.5px}}'
        ].join('\n');
        document.head.appendChild(s);
    }

    function toast(msg) {
        var t = document.getElementById('ykNavToast');
        if (!t) {
            t = document.createElement('div');
            t.id = 'ykNavToast';
            t.style.cssText = 'position:fixed;z-index:9100;left:50%;translate:-50% 0;bottom:calc(env(safe-area-inset-bottom,0px) + 92px);max-width:86vw;padding:11px 20px;border-radius:16px;background:#08243D;color:#fff;font:800 13.5px Vazirmatn,sans-serif;box-shadow:0 10px 26px rgba(8,36,61,.35);opacity:0;transition:opacity .25s;pointer-events:none;text-align:center';
            document.body.appendChild(t);
        }
        t.textContent = msg;
        t.style.opacity = '1';
        clearTimeout(t._t);
        t._t = setTimeout(function () { t.style.opacity = '0'; }, 2000);
    }

    function go(k, el) {
        if (k === 'home') { location.href = 'index.html'; return; }
        if (k === 'bazaar') { location.href = 'bazaar.html'; return; }
        if (k === 'friends') {
            if (window.YariFriends) { YariFriends.open('messages'); mark(el); return; }
            location.href = 'index.html?social=messages'; return;
        }
        if (k === 'settings') {
            if (window.YariSettings) { YariSettings.open(); mark(el); return; }
            location.href = 'index.html'; return;
        }
        if (k === 'rank') { location.href = 'rank.html'; }
    }

    function mark(el) {
        var n = document.querySelector('.sk-nav');
        if (!n || !el) return;
        n.querySelectorAll('.nav-item').forEach(function (b) { b.classList.remove('on'); });
        el.classList.add('on');
        setTimeout(function () {
            n.querySelectorAll('.nav-item').forEach(function (b) { b.classList.remove('on'); });
            var cur = n.querySelector('[data-nav="' + page() + '"]');
            if (cur) cur.classList.add('on');
        }, 1800);
    }

    function build() {
        if (document.querySelector('.sk-nav')) return;   // پەڕەکە خۆی شریتی هەیە
        css();
        var nav = document.createElement('nav');
        nav.className = 'bottom-nav sk-nav';
        var cur = page();
        nav.innerHTML = ITEMS.map(function (it) {
            var on = it.k === cur ? ' on' : '';
            var inner = it.center
                ? '<div class="ctr"><i class="fa-solid ' + it.ic + '"></i></div>'
                : '<i class="fa-solid ' + it.ic + '"></i>';
            return '<button type="button" class="nav-item' + (it.center ? ' nav-bazaar-center' : '') + on + '" data-nav="' + it.k + '">'
                + inner + '<span>' + it.t + '</span><b class="nav-dot"></b></button>';
        }).join('');
        document.body.appendChild(nav);
        document.body.classList.add('yk-has-nav');
        nav.querySelectorAll('[data-nav]').forEach(function (b) {
            b.addEventListener('click', function (e) { e.preventDefault(); go(b.dataset.nav, b); });
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();

    window.YariNav = { build: build, toast: toast };
})();