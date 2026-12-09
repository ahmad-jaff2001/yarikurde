// ============================================================================
// YariKurdi — Admin studio v8
// The admin console. admin-engine.js loads this file only for the admin
// accounts, so regular players never download it.
// ============================================================================
(function () {
  'use strict';
  if (window.YariStudio) return;
  const A = window.YariAdmin;
  if (!A || !A.cfg) return;
  const cfg = A.cfg;
  const esc = A.esc;

  // ------------------------------------------------------------ styles ---
  const STUDIO_CSS = `
.ys-scope{--bg:#0b1024;--panel:#121935;--raise:#19223f;--field:#0a0f22;--line:rgba(150,166,224,.13);--line2:rgba(150,166,224,.24);--text:#e8ecf9;--mute:#8e99bf;--sun:#f6b73c;--sun2:#ffd978;--ink:#241500;--teal:#2dd4bf;--rose:#fb5a78;--sky:#60a5fa;font-family:'Vazirmatn',system-ui,sans-serif;direction:rtl;color:var(--text);-webkit-font-smoothing:antialiased}
.ys-scope *{box-sizing:border-box}
.ys-scope button,.ys-scope input,.ys-scope select,.ys-scope textarea{font-family:inherit}
.ys-scope :focus-visible{outline:2px solid var(--sun);outline-offset:2px}
html.ys-open,html.ys-open body{overflow:hidden!important}
#ykStudio{position:fixed;inset:0;z-index:999995;display:none;flex-direction:column;background:var(--bg);font-size:14px;line-height:1.6}
.ys-top{flex:0 0 auto;display:flex;align-items:center;gap:10px;min-height:58px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;background:#0d1329;border-bottom:1px solid var(--line)}
.ys-ib{flex:0 0 auto;width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:var(--panel);color:var(--text);display:inline-flex;align-items:center;justify-content:center;font-size:15px;cursor:pointer}
.ys-ib:hover{border-color:var(--line2)}
.ys-mark{flex:0 0 auto;display:flex;color:var(--sun)}
.ys-ttl{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35}
.ys-ttl b{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ys-ttl small{font-size:11.5px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ys-live{flex:0 0 auto;width:9px;height:9px;border-radius:50%;background:#5b6585;box-shadow:0 0 0 3px rgba(91,101,133,.22)}
.ys-live.on{background:var(--teal);box-shadow:0 0 0 3px rgba(45,212,191,.18)}
.ys-body{flex:1;min-height:0;display:flex}
.ys-side{display:none;flex:0 0 290px;overflow-y:auto;border-left:1px solid var(--line);padding:16px 12px 40px;background:#0d1329}
.ys-view{flex:1;min-width:0;overflow-y:auto;padding:16px 14px 40px;-webkit-overflow-scrolling:touch}
.ys-view>*{max-width:720px;margin-left:auto;margin-right:auto}
@media (min-width:900px){.ys-side{display:block}.ys-only-m{display:none!important}.ys-back{display:none!important}.ys-view{padding:26px 30px 40px}}
.ys-grp{margin-bottom:22px}
.ys-grp>h3{margin:0 6px 8px;font-size:12.5px;font-weight:800;color:var(--mute)}
.ys-card{background:var(--panel);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.ys-card.pad{padding:14px;display:flex;flex-direction:column;gap:16px}
.ys-help{margin:8px 6px 0;font-size:12px;color:var(--mute);line-height:1.75}
.ys-row{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:11px 14px;background:none;border:0;border-top:1px solid var(--line);color:var(--text);text-align:right;cursor:pointer;font-size:14px}
.ys-row:first-child{border-top:0}
.ys-row:hover{background:rgba(255,255,255,.025)}
.ys-row.on{background:rgba(246,183,60,.09)}
.ys-row .ic{flex:0 0 38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:15px;color:var(--tint,#cbd5e1);background:rgba(255,255,255,.06);background:color-mix(in srgb,var(--tint,#cbd5e1) 15%,transparent)}
.ys-row .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.ys-row .tx b{font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ys-row .tx small{font-size:12px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ys-row .chev{flex:0 0 auto;color:#5d6890;font-size:12px}
.ys-row .chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}
.ys-th{flex:0 0 56px;width:56px;height:56px;border-radius:12px;object-fit:cover;background:#0a0f22;border:1px solid var(--line)}
.ys-th-i{flex:0 0 56px;height:56px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;background:#0a0f22;border:1px solid var(--line);color:var(--mute)}
.ys-chip{display:inline-flex;align-items:center;gap:4px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:800;line-height:20px;background:rgba(255,255,255,.07);color:#c5cce6}
.ys-chip.gold{background:rgba(246,183,60,.14);color:var(--sun2)}
.ys-chip.sky{background:rgba(96,165,250,.14);color:#a8cbff}
.ys-chip.rose{background:rgba(251,90,120,.14);color:#ffa3b5}
.ys-chip.teal{background:rgba(45,212,191,.14);color:#8ff0e0}
.ys-mv{flex:0 0 auto;display:flex;flex-direction:column;gap:4px}
.ys-mv button{width:32px;height:26px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:#aab3d6;font-size:11px;cursor:pointer}
.ys-mv button:disabled{opacity:.3;cursor:default}
.ys-f{display:flex;flex-direction:column;gap:7px}
.ys-f>label,.ys-f>.lb{font-size:13px;font-weight:800;color:#d2d8f0}
.ys-f>.hint{font-size:11.5px;color:var(--mute);line-height:1.65}
.ys-in{width:100%;min-height:46px;padding:10px 13px;border-radius:12px;border:1px solid var(--line2);background:var(--field);color:var(--text);font-size:14px;outline:none;transition:border-color .15s,box-shadow .15s}
.ys-in::placeholder{color:#59648a}
.ys-in:focus{border-color:var(--sun);box-shadow:0 0 0 3px rgba(246,183,60,.16)}
.ys-in.err{border-color:var(--rose);box-shadow:0 0 0 3px rgba(251,90,120,.15)}
textarea.ys-in{min-height:88px;resize:vertical;line-height:1.75}
select.ys-in{appearance:none;-webkit-appearance:none;padding-left:36px;background-image:linear-gradient(45deg,transparent 50%,#8e99bf 50%),linear-gradient(135deg,#8e99bf 50%,transparent 50%);background-position:18px 20px,13px 20px;background-size:5px 5px;background-repeat:no-repeat}
.ys-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ys-seg{display:flex;flex-wrap:wrap;gap:6px}
.ys-seg button{flex:1 1 auto;min-height:42px;padding:8px 12px;border-radius:11px;border:1px solid var(--line2);background:var(--field);color:#c5cce6;font-size:13px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px}
.ys-seg button.on{background:rgba(246,183,60,.13);border-color:var(--sun);color:var(--sun2)}
.ys-seg[data-multi] button.on::before{content:'\\f00c';font:900 11px 'Font Awesome 6 Free'}
.ys-sw{display:flex;align-items:center;gap:12px;cursor:pointer;min-height:44px}
.ys-sw .tx{flex:1;min-width:0}
.ys-sw .tx b{display:block;font-size:14px;font-weight:800}
.ys-sw .tx small{display:block;font-size:12px;color:var(--mute);line-height:1.6}
.ys-sw input{flex:0 0 auto;appearance:none;-webkit-appearance:none;width:48px;height:28px;margin:0;border-radius:999px;background:#2a3355;position:relative;cursor:pointer;transition:background .2s}
.ys-sw input::after{content:'';position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.35);transition:transform .2s}
.ys-sw input:checked{background:var(--teal)}
.ys-sw input:checked::after{transform:translateX(-20px)}
.ys-rg{display:flex;flex-direction:column;gap:2px}
.ys-rg .top{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;font-weight:800;color:#d2d8f0}
.ys-rg output{color:var(--sun2);font-variant-numeric:tabular-nums;direction:ltr}
.ys-rg input{width:100%;height:30px;margin:0;accent-color:var(--sun)}
.ys-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:10px 18px;border-radius:13px;border:1px solid transparent;font-size:14px;font-weight:900;cursor:pointer;white-space:nowrap;text-decoration:none;transition:transform .1s,filter .15s}
.ys-btn:active{transform:scale(.98)}
.ys-btn.pri{background:linear-gradient(180deg,#ffdc83 0%,#f6b73c 58%,#e39a1c 100%);color:var(--ink);box-shadow:0 6px 18px rgba(246,183,60,.2)}
.ys-btn.pri:hover{filter:brightness(1.05)}
.ys-btn.sec{background:var(--raise);border-color:var(--line2);color:var(--text)}
.ys-btn.dan{background:rgba(251,90,120,.1);border-color:rgba(251,90,120,.42);color:#ffa3b5}
.ys-btn.ok{background:rgba(45,212,191,.12);border-color:rgba(45,212,191,.42);color:#8ff0e0}
.ys-btn.ghost{background:none;color:var(--mute);padding-left:10px;padding-right:10px}
.ys-btn.sm{min-height:36px;padding:6px 12px;font-size:12.5px;border-radius:10px}
.ys-btn.block{width:100%}
.ys-btn[disabled]{opacity:.55;pointer-events:none}
.ys-spin{width:16px;height:16px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:ysSpin .7s linear infinite;display:inline-block}
@keyframes ysSpin{to{transform:rotate(360deg)}}
.ys-savebar{position:sticky;bottom:0;display:flex;flex-wrap:wrap;gap:8px;padding:14px 0 calc(14px + env(safe-area-inset-bottom));margin-top:4px;background:linear-gradient(to top,var(--bg) 72%,rgba(11,16,36,0))}
.ys-savebar .ys-btn.pri{flex:1 1 180px}
.ys-sheet-wrap{position:fixed;inset:0;z-index:999996;display:flex;align-items:flex-end;justify-content:center;background:rgba(2,4,14,.64);animation:ysFade .18s ease}
.ys-sheet{width:100%;max-width:640px;max-height:94dvh;display:flex;flex-direction:column;background:var(--bg);border:1px solid var(--line2);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -20px 60px rgba(0,0,0,.6);animation:ysUp .26s cubic-bezier(.2,.9,.3,1)}
.ys-sheet-hd{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}
.ys-sheet-hd b{flex:1;font-size:16.5px;font-weight:900}
.ys-sheet-bd{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:18px}
.ys-sheet-ft{display:flex;flex-wrap:wrap;gap:8px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--panel)}
.ys-sheet-ft .grow{flex:1 1 160px}
@media (min-width:700px){.ys-sheet-wrap{align-items:center;padding:24px}.ys-sheet{border-radius:22px;border-bottom:1px solid var(--line2);max-height:90dvh}}
@keyframes ysFade{from{opacity:0}to{opacity:1}}
@keyframes ysUp{from{transform:translateY(40px);opacity:.5}to{transform:none;opacity:1}}
.ys-dlg-wrap{position:fixed;inset:0;z-index:99999998;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(2,4,14,.7);animation:ysFade .15s ease}
.ys-dlg{width:100%;max-width:390px;background:var(--panel);border:1px solid var(--line2);border-radius:20px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.6);animation:ysUp .22s cubic-bezier(.2,.9,.3,1)}
.ys-dlg h4{margin:0 0 6px;font-size:16.5px;font-weight:900}
.ys-dlg p{margin:0 0 16px;font-size:13.5px;line-height:1.8;color:#c3cae6;white-space:pre-line}
.ys-dlg .acts{display:flex;gap:8px;margin-top:14px}
.ys-dlg .acts .ys-btn{flex:1}
.ys-media{display:flex;gap:12px;align-items:center;padding:10px;border:1px dashed var(--line2);border-radius:14px;background:var(--field)}
.ys-media .pv{flex:0 0 88px;width:88px;height:88px;border-radius:12px;background:#151c3a;display:flex;align-items:center;justify-content:center;color:#59648a;font-size:24px;overflow:hidden;position:relative}
.ys-media .pv img,.ys-media .pv video{width:100%;height:100%;object-fit:cover;display:block}
.ys-media .pv audio{width:84px}
.ys-media .side{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.ys-media .note{font-size:12px;color:var(--mute);line-height:1.6}
.ys-media .note.new{color:var(--sun2)}
.ys-media .acts{display:flex;flex-wrap:wrap;gap:6px}
.ys-media input[type=file]{display:none}
.ys-icons{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:6px;max-height:200px;overflow-y:auto;padding:2px}
.ys-icons button{height:46px;border-radius:11px;border:1px solid var(--line);background:var(--field);color:#c5cce6;font-size:17px;cursor:pointer}
.ys-icons button.on{border-color:var(--sun);color:var(--sun2);background:rgba(246,183,60,.12)}
.ys-sws{display:flex;flex-wrap:wrap;gap:10px}
.ys-sws button{width:40px;height:40px;border-radius:50%;border:2px solid rgba(255,255,255,.15);cursor:pointer;padding:0}
.ys-sws button.on{border-color:#fff;box-shadow:0 0 0 3px var(--sun)}
.ys-stage{display:flex;align-items:center;justify-content:center;gap:18px;flex-wrap:wrap;padding:20px 14px;border-radius:16px;background:radial-gradient(circle at 50% 0%,rgba(124,58,237,.22),transparent 60%),#090616;border:1px solid var(--line)}
.ys-cprev{position:relative;width:196px;height:172px;border-radius:22px;overflow:hidden;border:1.5px solid var(--acc,rgba(255,184,0,.5));background:linear-gradient(160deg,#1c1446,#0d091e 70%);color:#fff}
.ys-cprev>img{width:100%;height:100%;object-fit:cover;display:block}
.ys-cprev .art{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:50px;color:rgba(255,255,255,.85);background:radial-gradient(circle at 50% 35%,var(--acc,#f59e0b),#140b2e 75%)}
.ys-cprev .ov{position:absolute;inset:0;padding:12px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(to top,rgba(5,3,15,.96) 12%,rgba(5,3,15,.2) 60%,transparent 100%)}
.ys-cprev .ti{width:30px;height:30px;border-radius:10px;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;color:var(--acc,#fbbf24);font-size:14px}
.ys-cprev .ft{display:flex;align-items:flex-end;justify-content:space-between;gap:6px}
.ys-cprev .nm{font-size:17px;font-weight:800;line-height:1.3}
.ys-cprev .ds{font-size:11.5px;color:#a49ec8;line-height:1.4}
.ys-cprev .pa{flex:0 0 32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--acc,#f59e0b);font-size:12px}
.ys-cprev .bdg{position:absolute;top:10px;left:10px;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:900;background:var(--bc,#e11d48);color:#fff}
.ys-cprev.off{opacity:.45;filter:grayscale(.6)}
.ys-alert{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;border:1px solid;margin-bottom:14px}
.ys-alert i.lead{font-size:18px}
.ys-alert .tx{flex:1;font-size:13px;line-height:1.75}
.ys-alert.rose{background:rgba(251,90,120,.09);border-color:rgba(251,90,120,.38)}
.ys-alert.rose i.lead{color:var(--rose)}
.ys-alert.sky{background:rgba(96,165,250,.09);border-color:rgba(96,165,250,.36)}
.ys-alert.sky i.lead{color:var(--sky)}
.ys-hello{display:flex;align-items:center;gap:14px;margin-bottom:20px}
.ys-hello .sun{flex:0 0 58px;height:58px;border-radius:18px;display:flex;align-items:center;justify-content:center;color:var(--sun);background:radial-gradient(circle at 50% 40%,rgba(246,183,60,.2),rgba(18,25,53,.9) 70%);border:1px solid rgba(246,183,60,.3)}
.ys-hello h2{margin:0;font-size:20px;font-weight:900}
.ys-hello p{margin:0;font-size:12.5px;color:var(--mute);direction:ltr;text-align:right}
.ys-quick{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.ys-quick button{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:14px;border-radius:16px;border:1px solid var(--line);background:var(--panel);color:var(--text);text-align:right;cursor:pointer;min-height:104px}
.ys-quick button:hover{border-color:var(--line2)}
.ys-quick button i{font-size:19px;color:var(--tint,var(--sun))}
.ys-quick button b{font-size:13.5px;font-weight:800}
.ys-quick button small{font-size:11.5px;color:var(--mute);line-height:1.55}
@media (min-width:900px){.ys-quick{grid-template-columns:repeat(4,1fr)}}
.ys-stat{display:flex;align-items:center;gap:12px;padding:12px 14px;border-top:1px solid var(--line);cursor:pointer}
.ys-stat:first-child{border-top:0}
.ys-stat .dot{flex:0 0 10px;height:10px;border-radius:50%;background:#5b6585}
.ys-stat .dot.on{background:var(--teal)}.ys-stat .dot.warn{background:var(--sun)}.ys-stat .dot.bad{background:var(--rose)}
.ys-stat .k{flex:0 0 auto;font-size:13px;color:var(--mute);min-width:92px}
.ys-stat .v{flex:1;min-width:0;font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ys-empty{padding:26px 16px;text-align:center;color:var(--mute);font-size:13px;line-height:1.8}
.ys-empty i{display:block;font-size:26px;margin-bottom:8px;color:#4b5680}
.ys-meter{height:10px;border-radius:999px;background:#0a0f22;border:1px solid var(--line);overflow:hidden}
.ys-meter>span{display:block;height:100%;background:linear-gradient(90deg,var(--teal),var(--sun));border-radius:999px}
.ys-kv{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--mute)}
.ys-kv b{color:var(--text);font-weight:800}
.ys-bal{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ys-bal div{padding:12px;border-radius:14px;background:var(--field);border:1px solid var(--line)}
.ys-bal small{display:block;font-size:11.5px;color:var(--mute)}
.ys-bal b{font-size:19px;font-weight:900;font-variant-numeric:tabular-nums}
.ys-ph{display:flex;align-items:center;gap:14px}
.ys-ph img{width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid var(--line2);background:#0a0f22}
.ys-ph b{display:block;font-size:17px;font-weight:900}
.ys-ph small{display:block;font-size:12px;color:var(--mute);direction:ltr;text-align:right}
.ys-bar{position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:9999997;display:flex;align-items:center;gap:10px;width:max-content;max-width:calc(100% - 20px);padding:8px 8px 8px 14px;border-radius:16px;background:rgba(11,16,36,.97);border:1px solid var(--sun);box-shadow:0 14px 36px rgba(0,0,0,.6);font-size:12.5px;font-weight:800}
.ys-bar .tx{flex:1;min-width:0;line-height:1.5}
.ys-hl{outline:2px solid #f6b73c!important;outline-offset:2px!important}
.ys-peek{position:fixed;bottom:calc(18px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:9999997;display:flex;gap:8px;padding:8px;border-radius:18px;background:rgba(11,16,36,.97);border:1px solid var(--line2);box-shadow:0 14px 36px rgba(0,0,0,.6)}
.ys-mock{position:relative;height:150px;border-radius:16px;overflow:hidden;background:linear-gradient(to bottom,rgba(5,3,15,.5),rgba(5,3,15,.92)),url('images.png/background.png') center/cover;border:1px solid var(--line)}
.ys-mock .yk-dock{position:absolute;top:50%;bottom:auto;transform:translateY(-50%)}
.ys-mock .yk-qrow{position:absolute;top:14px;left:0;right:0}
.ys-list-note{padding:10px 14px;font-size:12px;color:var(--mute);border-top:1px solid var(--line)}
@media (prefers-reduced-motion:reduce){.ys-sheet,.ys-sheet-wrap,.ys-dlg,.ys-dlg-wrap{animation:none}}
`;

  // ------------------------------------------------------------- utils ---
  const N = (v, d) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
  const fmt = (x) => Number(x || 0).toLocaleString('en-US');
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const byId = (id) => document.getElementById(id);
  function fmtBytes(b) { b = Number(b) || 0; return b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1) + ' MB'; }
  const sizeHtml = (b) => `<bdi dir="ltr">${fmtBytes(b)}</bdi>`;
  function ago(ts) {
    const s = Math.max(0, (Date.now() - Number(ts || 0)) / 1000);
    if (!ts) return '—';
    if (s < 60) return 'ئێستا';
    if (s < 3600) return Math.floor(s / 60) + ' خولەک لەمەوبەر';
    if (s < 86400) return Math.floor(s / 3600) + ' کاتژمێر لەمەوبەر';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' ڕۆژ لەمەوبەر';
    const d = new Date(Number(ts));
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  }
  function until(ts) {
    const s = (Number(ts || 0) - Date.now()) / 1000;
    if (s <= 0) return 'تەواو بووە';
    if (s < 3600) return Math.ceil(s / 60) + ' خولەکی ماوە';
    if (s < 86400) return Math.ceil(s / 3600) + ' کاتژمێری ماوە';
    return Math.ceil(s / 86400) + ' ڕۆژی ماوە';
  }
  function errMsg(e) {
    const m = String((e && (e.code || e.message)) || e || '');
    if (/permission|PERMISSION/.test(m)) return 'سێرڤەر ڕێگەی نەدا — ڕێساکانی Firebase بپشکنە';
    if (/network|offline|disconnect/i.test(m)) return 'پەیوەندی بە سێرڤەرەوە نییە — ئینتەرنێت بپشکنە';
    return m && m.length < 120 && /[؀-ۿ]/.test(m) ? m : 'شتێک بە هەڵە چوو، دووبارە هەوڵ بدەرەوە';
  }
  function sunSvg(size) {
    const rays = [];
    for (let i = 0; i < 21; i++) {
      const a = (i / 21) * Math.PI * 2 - Math.PI / 2;
      const p = (r, da) => (16 + r * Math.cos(a + da)).toFixed(2) + ' ' + (16 + r * Math.sin(a + da)).toFixed(2);
      rays.push(`M${p(8.6, -0.13)}L${p(15.4, 0)}L${p(8.6, 0.13)}Z`);
    }
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true"><path d="${rays.join('')}" fill="currentColor"/><circle cx="16" cy="16" r="7" fill="currentColor"/></svg>`;
  }
  function hasVal(o) { return o && Object.keys(o).some((k) => o[k] !== '' && o[k] != null); }
  function clean(o) { const r = {}; Object.keys(o).forEach((k) => { if (o[k] !== '' && o[k] != null && !(Array.isArray(o[k]) && !o[k].length)) r[k] = o[k]; }); return r; }

  // --------------------------------------------------------- components ---
  const ICONS = ['fa-star', 'fa-gift', 'fa-crown', 'fa-trophy', 'fa-ranking-star', 'fa-medal', 'fa-fire', 'fa-bolt', 'fa-gem', 'fa-coins', 'fa-sack-dollar', 'fa-money-bill-wave', 'fa-cart-shopping', 'fa-store', 'fa-ticket', 'fa-box-open', 'fa-calendar-days', 'fa-bullhorn', 'fa-bell', 'fa-heart', 'fa-hand-holding-heart', 'fa-music', 'fa-headphones', 'fa-microphone', 'fa-video', 'fa-circle-play', 'fa-gamepad', 'fa-dice', 'fa-chess-knight', 'fa-puzzle-piece', 'fa-rocket', 'fa-wand-magic-sparkles', 'fa-shield-halved', 'fa-users', 'fa-user-plus', 'fa-comments', 'fa-envelope', 'fa-newspaper', 'fa-circle-info', 'fa-globe', 'fa-link', 'fa-share-nodes', 'fa-camera', 'fa-moon', 'fa-snowflake', 'fa-cake-candles', 'fa-champagne-glasses', 'fa-house'];
  const BADGE_COLORS = ['#e11d48', '#f59e0b', '#16a34a', '#2563eb', '#7c3aed', '#0f172a'];
  const ACCENTS = ['#f59e0b', '#7c3aed', '#10b981', '#ef4444', '#0ea5e9', '#ec4899'];
  const VIS = [['on', 'بڵاوکراوە', 'fa-eye'], ['admin', 'تەنها بەڕێوەبەر', 'fa-flask'], ['off', 'شاراوە', 'fa-eye-slash']];

  function grp(title, body, opts) {
    opts = opts || {};
    return `<section class="ys-grp">${title ? `<h3>${esc(title)}</h3>` : ''}<div class="ys-card${opts.pad === false ? '' : ' pad'}">${body}</div>${opts.help ? `<p class="ys-help">${opts.help}</p>` : ''}</section>`;
  }
  function field(label, control, hint) {
    return `<div class="ys-f">${label ? `<div class="lb">${esc(label)}</div>` : ''}${control}${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
  }
  function inp(id, value, ph, type, extra) {
    return `<input class="ys-in" id="${id}" type="${type || 'text'}" value="${esc(value == null ? '' : value)}" placeholder="${esc(ph || '')}" ${extra || ''}>`;
  }
  function area(id, value, ph) { return `<textarea class="ys-in" id="${id}" placeholder="${esc(ph || '')}">${esc(value || '')}</textarea>`; }
  function seg(id, value, options, multi) {
    const vals = multi ? (Array.isArray(value) ? value : []) : [value];
    return `<div class="ys-seg" data-id="${id}" ${multi ? 'data-multi' : ''}>${options.map(([v, label, icon]) => `<button type="button" data-act="seg" data-v="${esc(v)}" class="${vals.includes(v) ? 'on' : ''}">${icon ? `<i class="fa-solid ${icon}"></i>` : ''}${esc(label)}</button>`).join('')}</div>`;
  }
  function sw(id, checked, title, sub) {
    return `<label class="ys-sw"><span class="tx"><b>${esc(title)}</b>${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" id="${id}" ${checked ? 'checked' : ''}></label>`;
  }
  function range(id, label, value, min, max, step, unit) {
    return `<div class="ys-rg"><div class="top"><span>${esc(label)}</span><output id="${id}_o">${value}${unit || ''}</output></div><input type="range" id="${id}" min="${min}" max="${max}" step="${step || 1}" value="${value}" data-unit="${unit || ''}"></div>`;
  }
  function swatches(id, value, colors) {
    return `<div class="ys-sws" data-id="${id}">${colors.map((c) => `<button type="button" data-act="swatch" data-v="${c}" class="${c === value ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>`;
  }
  function iconGrid(id, value) {
    return `<div class="ys-icons" data-id="${id}">${ICONS.map((ic) => `<button type="button" data-act="icon" data-v="${ic}" class="${ic === value ? 'on' : ''}" aria-label="${ic}"><i class="fa-solid ${ic}"></i></button>`).join('')}</div>`;
  }
  function btn(label, act, opts) {
    opts = opts || {};
    return `<button type="button" class="ys-btn ${opts.kind || 'sec'}${opts.sm ? ' sm' : ''}${opts.block ? ' block' : ''}${opts.cls ? ' ' + opts.cls : ''}" data-act="${act}" ${opts.arg != null ? `data-arg="${esc(opts.arg)}"` : ''} ${opts.attrs || ''}>${opts.icon ? `<i class="fa-solid ${opts.icon}"></i>` : ''}<span>${esc(label)}</span></button>`;
  }
  function chip(text, kind) { return `<span class="ys-chip ${kind || ''}">${esc(text)}</span>`; }
  function visChip(v) { return v === 'off' ? chip('شاراوە', '') : v === 'admin' ? chip('تەنها بەڕێوەبەر', 'sky') : ''; }
  function empty(icon, text) { return `<div class="ys-empty"><i class="fa-solid ${icon}"></i>${text}</div>`; }
  function linkField(id, label, value, opts) {
    opts = opts || {};
    const pages = A.PAGES.filter((p) => !p.noLink);
    const known = pages.find((p) => p.url === value);
    const other = !!value && !known;
    const sel = `<select class="ys-in" id="${id}_s" data-link="${id}">${opts.optional ? `<option value="" ${!value ? 'selected' : ''}>${esc(opts.optional)}</option>` : ''}${pages.map((p) => `<option value="${p.url}" ${known && known.url === p.url ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="__other" ${other ? 'selected' : ''}>لینکێکی تر...</option></select>`;
    return field(label, sel + `<input class="ys-in" id="${id}_u" dir="ltr" placeholder="https://..." value="${other ? esc(value) : ''}" style="${other ? '' : 'display:none'}">`, opts.hint);
  }

  // --------------------------------------------------------- read form ---
  const v = (id) => { const e = byId(id); return e ? String(e.value || '').trim() : ''; };
  const ck = (id) => { const e = byId(id); return !!(e && e.checked); };
  function segv(id) {
    const s = document.querySelector(`.ys-seg[data-id="${id}"]`);
    if (!s) return '';
    if (s.hasAttribute('data-multi')) return Array.from(s.querySelectorAll('button.on')).map((b) => b.dataset.v);
    const b = s.querySelector('button.on');
    return b ? b.dataset.v : '';
  }
  const pickv = (id) => { const b = document.querySelector(`[data-id="${id}"] button.on`); return b ? b.dataset.v : ''; };
  const linkv = (id) => { const s = v(id + '_s'); return s === '__other' ? v(id + '_u') : s; };
  function bad(id, msg) {
    const e = byId(id) || byId(id + '_u');
    if (e) { e.classList.add('err'); e.focus(); setTimeout(() => e.classList.remove('err'), 2500); }
    A.showToast(msg, true);
    return false;
  }
  function checkUrl(id, url, need, external) {
    if (!url) return need ? bad(id, 'لینکەکە بنووسە') : true;
    if (/^(javascript|data|vbscript):/i.test(url)) return bad(id, 'ئەم لینکە ڕێگەپێدراو نییە');
    if (external && !/^https:\/\//i.test(url)) return bad(id, 'لینکی دەرەوە دەبێت بە https:// دەست پێبکات');
    return true;
  }

  // -------------------------------------------------------- media field ---
  // فایلی نوێ تا پاشەکەوتکردن نانێردرێت بۆ سێرڤەر؛ ئەگەر پەشیمان بیتەوە هیچ فایلێکی زیادە نامێنێتەوە.
  const MF = {};
  function mediaField(key, label, ref, opts) {
    opts = opts || {};
    MF[key] = { ref: ref || '', orig: ref || '', pending: '', name: '', kind: opts.kind || 'image', def: opts.def || '', maxW: opts.maxW || 640, cleared: false };
    const accept = opts.kind === 'video' ? 'video/mp4,video/webm' : opts.kind === 'audio' ? 'audio/*' : 'image/*';
    return field(label, `<div class="ys-media" data-mf="${key}"><div class="pv" data-pv></div><div class="side"><div class="note" data-note></div><div class="acts"><label class="ys-btn sm sec"><i class="fa-solid fa-arrow-up-from-bracket"></i><span>${opts.kind === 'video' ? 'هەڵبژاردنی ڤیدیۆ' : opts.kind === 'audio' ? 'هەڵبژاردنی گۆرانی' : 'هەڵبژاردنی وێنە'}</span><input type="file" accept="${accept}" data-mfpick="${key}"></label><button type="button" class="ys-btn sm ghost" data-act="mfClear" data-arg="${key}"></button></div></div></div>`, opts.hint);
  }
  function mfShown(key) { const m = MF[key]; return m ? (m.pending || (m.cleared ? '' : m.ref)) : ''; }
  function mfUrl(key) {
    const m = MF[key];
    if (!m) return '';
    if (m.pending) return m.pending;
    if (!m.cleared && m.ref) return A.media.peek(m.ref);
    return m.def || '';
  }
  function paintMedia(key, root) {
    const m = MF[key];
    const box = (root || document).querySelector(`[data-mf="${key}"]`);
    if (!m || !box) return;
    const pv = box.querySelector('[data-pv]'), note = box.querySelector('[data-note]'), clr = box.querySelector('[data-act="mfClear"]');
    const cur = mfShown(key);
    const tag = (u) => m.kind === 'video' ? `<video src="${esc(u)}" muted loop autoplay playsinline></video>` : m.kind === 'audio' ? '<i class="fa-solid fa-music"></i>' : `<img src="${esc(u)}" alt="">`;
    const setPv = (u) => { pv.innerHTML = u ? tag(u) : `<i class="fa-solid ${m.kind === 'video' ? 'fa-film' : m.kind === 'audio' ? 'fa-music' : 'fa-image'}"></i>`; };
    note.classList.toggle('new', !!m.pending);
    if (m.pending) { setPv(m.pending); note.textContent = 'فایلی نوێ — دوای پاشەکەوتکردن دادەنرێت' + (m.name ? ' (' + m.name + ')' : ''); }
    else if (cur) { setPv(A.media.peek(cur)); A.media.resolve(cur).then((u) => { if (mfShown(key) === cur) setPv(u); }); note.textContent = m.kind === 'audio' ? 'گۆرانیی ئێستا' : m.kind === 'video' ? 'ڤیدیۆی ئێستا' : 'وێنەی ئێستا'; }
    else if (m.def) { setPv(m.def); note.textContent = 'وێنەی بنەڕەت'; }
    else { setPv(''); note.textContent = 'هیچ فایلێک دانەنراوە'; }
    const canClear = !!(m.pending || cur);
    clr.style.display = canClear ? '' : 'none';
    clr.textContent = m.pending && !m.ref ? 'هەڵوەشاندنەوە' : m.def ? 'گەڕاندنەوە بۆ بنەڕەت' : 'لابردن';
  }
  async function pickMedia(key, file, input) {
    const m = MF[key];
    if (!m || !file) return;
    const box = document.querySelector(`[data-mf="${key}"]`);
    const note = box && box.querySelector('[data-note]');
    if (note) note.innerHTML = '<span class="ys-spin"></span> ئامادە دەکرێت...';
    try {
      let data;
      if (m.kind === 'image') {
        if (!/^image\//.test(file.type)) throw new Error('تکایە وێنە هەڵبژێرە');
        data = await A.processImage(file, m.maxW, 0.85);
      } else if (m.kind === 'video') {
        if (!/^video\//.test(file.type)) throw new Error('تکایە ڤیدیۆی MP4 یان WebM هەڵبژێرە');
        data = await A.readFile(file, 4.5);
      } else {
        if (!/^audio\//.test(file.type)) throw new Error('تکایە فایلی دەنگی (MP3) هەڵبژێرە');
        data = await A.readFile(file, 4.5);
      }
      m.pending = data;
      m.name = file.name || '';
      m.cleared = false;
      markDirty(box);
    } catch (e) {
      A.showToast(errMsg(e), true);
    }
    if (input) input.value = '';
    paintMedia(key);
    liveUpdate(box);
  }
  function clearMedia(key) {
    const m = MF[key];
    if (!m) return;
    if (m.pending) m.pending = '';
    else m.cleared = true;
    const box = document.querySelector(`[data-mf="${key}"]`);
    markDirty(box);
    paintMedia(key);
    liveUpdate(box);
  }
  // ناردنی فایلی نوێ بۆ سێرڤەر و گەڕاندنەوەی ناسنامەکەی
  async function commitMedia(key, label) {
    const m = MF[key];
    if (!m) return '';
    if (m.pending) {
      const ref = await A.media.put(m.pending, label || m.name);
      m.newRef = ref;
      return ref;
    }
    m.newRef = m.cleared ? '' : m.ref;
    return m.newRef;
  }
  // دوای پاشەکەوتکردنی ڕێکخستن: فایلی کۆن لە سێرڤەر دەسڕێتەوە
  async function releaseOld(keys) {
    for (const k of keys) {
      const m = MF[k];
      if (!m) continue;
      if (m.orig && m.orig !== m.newRef) { try { await A.media.release(m.orig); } catch (e) {} }
      m.orig = m.ref = m.newRef || '';
      m.pending = '';
      m.cleared = false;
    }
  }
  // ئەگەر پاشەکەوتکردن سەرکەوتوو نەبوو، فایلە نوێیەکە دەسڕێتەوە
  async function dropNew(keys) {
    for (const k of keys) {
      const m = MF[k];
      if (m && m.pending && m.newRef && m.newRef !== m.orig) { try { await A.media.release(m.newRef); } catch (e) {} m.newRef = ''; }
    }
  }

  // ------------------------------------------------------------- state ---
  const S = { root: null, view: 'home', sheet: null, dirty: false, previews: new Set(), live: null, peek: null, renderT: 0, scroll: {} };

  function markDirty(node) {
    if (node && node.closest && node.closest('.ys-sheet')) { if (S.sheet) S.sheet.dirty = true; }
    else S.dirty = true;
  }
  function liveUpdate(node) {
    if (node && node.closest && node.closest('.ys-sheet')) { if (S.sheet && S.sheet.onLive) S.sheet.onLive(); }
    else if (VIEWS[S.view] && VIEWS[S.view].live) VIEWS[S.view].live();
  }
  function preview(node, value) { S.previews.add(node); A.preview(node, value); }
  function clearPreviews() { S.previews.forEach((n) => A.preview(n, undefined)); S.previews.clear(); }

  function setBusy(b, on) {
    if (!b) return;
    if (on) { b.__html = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="ys-spin"></span><span>تکایە چاوەڕێ بکە...</span>'; }
    else { b.disabled = false; if (b.__html != null) b.innerHTML = b.__html; }
  }
  async function busy(b, fn) {
    setBusy(b, true);
    try { await fn(); return true; } catch (e) { A.showToast(errMsg(e), true); return false; } finally { setBusy(b, false); }
  }

  // ----------------------------------------------------------- dialogs ---
  function dlg(inner) {
    const w = document.createElement('div');
    w.className = 'ys-dlg-wrap ys-scope';
    w.innerHTML = `<div class="ys-dlg" role="alertdialog" aria-modal="true">${inner}</div>`;
    document.body.appendChild(w);
    return w;
  }
  function ask(o) {
    return new Promise((res) => {
      const w = dlg(`<h4>${esc(o.title)}</h4>${o.text ? `<p>${esc(o.text)}</p>` : ''}<div class="acts"><button type="button" class="ys-btn ${o.danger ? 'dan' : 'pri'}" data-r="1">${esc(o.ok || 'باشە')}</button><button type="button" class="ys-btn sec" data-r="0">${esc(o.cancel || 'پاشگەزبوونەوە')}</button></div>`);
      const done = (r) => { w.remove(); res(r); };
      w.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); else if (e.target === w) done(false); });
      w.querySelector('[data-r="1"]').focus();
    });
  }
  function askText(o) {
    return new Promise((res) => {
      const w = dlg(`<h4>${esc(o.title)}</h4>${o.text ? `<p>${esc(o.text)}</p>` : ''}<textarea class="ys-in" rows="3">${esc(o.value || '')}</textarea><div class="acts"><button type="button" class="ys-btn pri" data-r="1">${esc(o.ok || 'پاشەکەوت')}</button><button type="button" class="ys-btn sec" data-r="0">پاشگەزبوونەوە</button></div>`);
      const ta = w.querySelector('textarea');
      const done = (r) => { w.remove(); res(r ? ta.value.trim() : null); };
      w.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); else if (e.target === w) done(false); });
      setTimeout(() => { ta.focus(); ta.select(); }, 30);
    });
  }

  // ------------------------------------------------------------ sheets ---
  function openSheet(o) {
    if (S.sheet) { S.sheet.wrap.remove(); S.sheet = null; }
    const w = document.createElement('div');
    w.className = 'ys-sheet-wrap';
    w.innerHTML = `<div class="ys-sheet" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><div class="ys-sheet-hd"><b>${esc(o.title)}</b><button type="button" class="ys-ib" data-act="sheetClose" aria-label="داخستن"><i class="fa-solid fa-xmark"></i></button></div><div class="ys-sheet-bd">${o.body}</div>${o.foot ? `<div class="ys-sheet-ft">${o.foot}</div>` : ''}</div>`;
    w.addEventListener('click', (e) => { if (e.target === w) tryCloseSheet(); });
    S.root.appendChild(w);
    S.sheet = { wrap: w, dirty: false, onLive: o.onLive || null, onClose: o.onClose || null, keys: Object.keys(MF).filter((k) => k.indexOf('s_') === 0) };
    Object.keys(MF).forEach((k) => { if (k.indexOf('s_') === 0) paintMedia(k, w); });
    applyShows(w);
    hydrate(w);
    if (o.onMount) o.onMount(w);
    if (o.onLive) o.onLive();
    const first = w.querySelector('.ys-in');
    if (first && window.matchMedia('(min-width: 700px)').matches) first.focus({ preventScroll: true });
    return w;
  }
  async function tryCloseSheet() {
    if (!S.sheet) return;
    if (S.sheet.dirty && !(await ask({ title: 'گۆڕانکارییەکان پاشەکەوت نەکراون', text: 'ئەگەر دایبخەیت، ئەو گۆڕانکارییانەی کردووتن ون دەبن.', ok: 'داخستن بێ پاشەکەوت', danger: true }))) return;
    closeSheet();
  }
  function closeSheet() {
    if (!S.sheet) return;
    const s = S.sheet;
    S.sheet = null;
    s.wrap.remove();
    Object.keys(MF).forEach((k) => { if (k.indexOf('s_') === 0) delete MF[k]; });
    if (s.onClose) s.onClose();
    scheduleRender();
  }

  // بەشەکان بەپێی هەڵبژاردن دەردەکەون/دەشاردرێنەوە: data-show="segId:a,b"
  function applyShows(root) {
    (root || S.root).querySelectorAll('[data-show]').forEach((el) => {
      const [id, vals] = el.getAttribute('data-show').split(':');
      const cur = segv(id);
      const list = vals.split(',');
      const on = Array.isArray(cur) ? cur.some((c) => list.includes(c)) : list.includes(cur);
      el.style.display = on ? '' : 'none';
    });
  }

  // وێنەی بچووکی لیستەکان
  function hydrate(root) {
    (root || S.root).querySelectorAll('img[data-ref]').forEach((im) => {
      const ref = im.getAttribute('data-ref');
      const def = im.getAttribute('data-def') || '';
      im.removeAttribute('data-ref');
      const u = A.media.peek(ref);
      if (u) { im.src = u; return; }
      if (def) im.src = def;
      A.media.resolve(ref).then((x) => { im.src = x || def || 'images.png/controller.png'; });
    });
  }
  const thumb = (ref, def, icon) => (ref || def ? `<img class="ys-th" alt="" data-ref="${esc(ref || '')}" data-def="${esc(def || '')}">` : `<span class="ys-th-i"><i class="fa-solid ${icon || 'fa-image'}"></i></span>`);

  // ============================================================= views ===
  const VIEWS = {};
  const NAV = [
    ['پەڕەی سەرەکی', ['cards', 'hero', 'buttons', 'theme']],
        ['بازاڕ', ['bazaar']],
    ['یاریزانان', ['players']],
    ['ئەپ', ['announce', 'maintenance', 'live']],
    ['داتا و پاراستن', ['storage', 'backup', 'log']]
  ];
  const ACT = {};

  // --------------------------------------------------------- dashboard ---
  VIEWS.home = {
    title: 'پانێڵی بەڕێوەبەر', sub: () => 'یاری کوردی',
    render() {
      const sys = cfg.system_state || {};
      const inline = findInline();
      const ann = cfg.announcement;
      const annOn = ann && ann.text && (!ann.until || ann.until > Date.now());
      const alerts = [];
      if (sys.maintenance) alerts.push(`<div class="ys-alert rose"><i class="fa-solid fa-lock lead"></i><div class="tx">ئەپەکە داخراوە بۆ چاکسازی. یاریزانان تەنها پەیامی چاکسازی دەبینن.</div>${btn('کردنەوەی ئەپ', 'maintOff', { kind: 'dan', sm: true })}</div>`);
      if (inline.length) alerts.push(`<div class="ys-alert sky"><i class="fa-solid fa-gauge-high lead"></i><div class="tx">${inline.length} وێنە یان ڤیدیۆ بە شێوازی کۆن هەڵگیراون و کردنەوەی پەڕەکان خاو دەکەن.</div>${btn('چاککردن', 'go', { arg: 'storage', kind: 'sec', sm: true })}</div>`);
      const stat = (dot, k, val, view) => `<div class="ys-stat" data-act="go" data-arg="${view}"><span class="dot ${dot}"></span><span class="k">${esc(k)}</span><span class="v">${esc(val)}</span><i class="fa-solid fa-chevron-left chev" style="color:#5d6890;font-size:11px"></i></div>`;
      return `
        <div class="ys-hello"><div class="sun">${sunSvg(34)}</div><div><h2>بەخێربێیت</h2><p>${esc(A.adminEmail())}</p></div></div>
        ${alerts.join('')}
        ${grp('بارودۆخی ئێستا', [
          stat(sys.maintenance ? 'bad' : 'on', 'ئەپەکە', sys.maintenance ? 'داخراوە بۆ چاکسازی' : 'کراوەیە بۆ هەمووان', 'maintenance'),
          stat(annOn ? 'warn' : '', 'ڕاگەیاندن', annOn ? ann.text : 'هیچ ڕاگەیاندنێک نییە', 'announce'),
          stat(sys.popupActive ? 'warn' : '', 'پۆپ-ئەپ', sys.popupActive ? (sys.popupTitle || 'چالاکە') : 'ناچالاکە', 'announce')
        ].join(''), { pad: false })}
        <section class="ys-grp"><h3>کاری خێرا</h3><div class="ys-quick">
          <button type="button" data-act="liveEdit" style="--tint:#22d3ee"><i class="fa-solid fa-pen-to-square"></i><b>دەستکاری لەسەر پەڕە</b><small>دەست لە نووسین یان وێنەیەک بدە و بیگۆڕە</small></button>
          <button type="button" data-act="dragMode" style="--tint:#2dd4bf"><i class="fa-solid fa-up-down-left-right"></i><b>جووڵاندنی دوگمەکان</b><small>شوێنی دوگمەکان بە پەنجە بگۆڕە</small></button>
          <button type="button" data-act="go" data-arg="announce" style="--tint:#fbbf24"><i class="fa-solid fa-bullhorn"></i><b>ناردنی ڕاگەیاندن</b><small>پەیامێک لە سەرەوەی شاشەی هەمووان</small></button>
          <button type="button" data-act="peek" style="--tint:#a78bfa"><i class="fa-regular fa-eye"></i><b>بینینی پەڕەکە</b><small>پانێڵەکە بشارەوە و پەڕەکە ببینە</small></button>
        </div></section>
        <div class="ys-only-m">${navHtml()}</div>`;
    }
  };

  function navHtml(active) {
    return NAV.map(([title, ids]) => grp(title, ids.map((id) => {
      const V = VIEWS[id];
      return `<button type="button" class="ys-row${active === id ? ' on' : ''}" data-act="go" data-arg="${id}"><span class="ic" style="--tint:${V.tint}"><i class="fa-solid ${V.icon}"></i></span><span class="tx"><b>${esc(V.title)}</b><small>${esc(V.sub ? V.sub() : '')}</small></span><i class="fa-solid fa-chevron-left chev"></i></button>`;
    }).join(''), { pad: false })).join('');
  }

  ACT.maintOff = async (b) => {
    await busy(b, async () => { await A.patch('system_config/system_state', { maintenance: false }); A.log('ئەپەکەی کردەوە (چاکسازی کۆتایی هات)'); A.showToast('ئەپەکە کرایەوە بۆ هەمووان'); });
  };

  // ------------------------------------------------------------- cards ---
  function cardList() {
    const gc = cfg.game_cards || {};
    const items = A.BUILTIN_CARDS.map((d, i) => ({ kind: 'b', key: d.key, def: d, c: gc[d.key] || {}, order: N((gc[d.key] || {}).order, (i + 1) * 10) }));
    A.listOf(cfg.extra_games).forEach((x, i) => items.push({ kind: 'x', key: x.id, c: x, order: N(x.order, 100 + i * 10) }));
    return items.sort((a, b) => a.order - b.order);
  }

  VIEWS.cards = {
    title: 'کارتی یارییەکان', icon: 'fa-table-cells-large', tint: '#f6b73c',
    sub: () => { const l = cardList(); const h = l.filter((x) => A.visOf(x.c) === 'off').length; return `${l.length} کارت` + (h ? ` • ${h} شاراوە` : ''); },
    render() {
      const L = cardList();
      const rows = L.map((it, i) => {
        const c = it.c, vis = A.visOf(c);
        const title = c.title || (it.def ? it.def.title : 'کارتی نوێ');
        const desc = c.desc || (it.def ? it.def.desc : '');
        const chips = [visChip(vis), c.badge ? chip(c.badge, 'rose') : '', it.kind === 'x' ? chip('زیادکراو', 'teal') : '', it.kind === 'b' && (c.title || c.desc || c.img) ? chip('گۆڕدراو', 'gold') : ''].join('');
        return `<div class="ys-row" data-act="editCard" data-arg="${it.kind}:${esc(it.key)}">${thumb(c.img, it.def ? it.def.img : '', A.iconCls(c.icon, 'fa-star'))}<span class="tx"><b>${esc(title)}</b><small>${esc(desc)}</small>${chips ? `<span class="chips">${chips}</span>` : ''}</span><span class="ys-mv"><button type="button" data-act="moveCard" data-arg="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="بەرزکردنەوە"><i class="fa-solid fa-chevron-up"></i></button><button type="button" data-act="moveCard" data-arg="${i}:1" ${i === L.length - 1 ? 'disabled' : ''} aria-label="نزمکردنەوە"><i class="fa-solid fa-chevron-down"></i></button></span></div>`;
      }).join('');
      return grp('بە هەمان ڕیزبەندیی پەڕەی سەرەکی', rows, { pad: false, help: 'دەست لە کارتێک بدە بۆ گۆڕینی ناو، وێنە یان شاردنەوەی. بە تیرەکان ڕیزبەندی بگۆڕە.' })
        + btn('زیادکردنی کارتی نوێ', 'editCard', { arg: 'new', kind: 'pri', icon: 'fa-plus', block: true });
    }
  };

  ACT.moveCard = async (b) => {
    const [i, d] = b.dataset.arg.split(':').map(Number);
    const L = cardList();
    const j = i + d;
    if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    const upd = {};
    L.forEach((it, idx) => { const o = (idx + 1) * 10; if (it.c.order !== o) upd[(it.kind === 'b' ? 'game_cards/' : 'extra_games/') + it.key + '/order'] = o; });
    try { await A.patch('system_config', upd); render(); } catch (e) { A.showToast(errMsg(e), true); }
  };

  ACT.editCard = (b) => {
    const arg = b.dataset.arg;
    const isNew = arg === 'new';
    const [kind, key] = isNew ? ['x', ''] : [arg.slice(0, 1), arg.slice(2)];
    const def = kind === 'b' ? A.BUILTIN_CARDS.find((d) => d.key === key) : null;
    const c = isNew ? {} : (kind === 'b' ? (cfg.game_cards || {})[key] : (cfg.extra_games || {})[key]) || {};
    const body = `
      <div class="ys-stage" id="ysCardStage"></div>
      ${field('ناوی کارت', inp('ys_c_title', c.title, def ? def.title : 'نموونە: یاریی نوێ', 'text', 'maxlength="40"'))}
      ${field('وەسفی کورت', inp('ys_c_desc', c.desc, def ? def.desc : 'نموونە: بەم زووانە', 'text', 'maxlength="60"'))}
      ${mediaField('s_img', 'وێنەی کارت', c.img, { def: def ? def.img : '', maxW: 640, hint: 'وێنەی ستوونی باشترە (نزیکەی ٣ لەسەر ٤). خۆکارانە بچووک دەکرێتەوە.' })}
      ${def ? '' : linkField('ys_c_url', 'کاتێک دەستی لێدەدرێت دەچێتە', c.url || '', { hint: 'یەکێک لە پەڕەکانی ئەپ هەڵبژێرە، یان لینکێکی تەواو بنووسە.' })}
      ${def ? '' : field('ڕەنگی کارت', swatches('ys_c_acc', A.hex6(c.accent, ACCENTS[0]), ACCENTS))}
      ${def ? '' : field('ئایکۆن', iconGrid('ys_c_icon', A.iconCls(c.icon, 'fa-star')), 'ئەگەر وێنەت دانەنا، ئەم ئایکۆنە گەورە لەسەر کارتەکە دەردەکەوێت.')}
      ${field('نیشانەی سەر کارت', inp('ys_c_badge', c.badge, 'نموونە: نوێ ، HOT ، ٢x', 'text', 'maxlength="12"') + swatches('ys_c_bc', A.hex6(c.badgeColor, BADGE_COLORS[0]), BADGE_COLORS), 'بەتاڵی بهێڵەوە ئەگەر نیشانەت ناوێت.')}
      ${field('کێ دەیبینێت', seg('ys_c_vis', A.visOf(c), VIS), '«تەنها بەڕێوەبەر» بۆ تاقیکردنەوەیە: تەنها تۆ دەیبینیت تا ئامادە دەبێت.')}`;
    const foot = (isNew ? '' : def ? (hasVal(c) ? btn('گەڕاندنەوە بۆ بنەڕەت', 'resetCard', { kind: 'dan', arg: key }) : '') : btn('سڕینەوە', 'delCard', { kind: 'dan', arg: key, icon: 'fa-trash' }))
      + btn(isNew ? 'زیادکردن' : 'پاشەکەوت', 'saveCard', { kind: 'pri', cls: 'grow', arg: `${kind}:${key}` });
    openSheet({
      title: isNew ? 'کارتی نوێ' : def ? 'کارتی ' + def.title : 'دەستکاریی کارت', body, foot,
      onLive() {
        const st = byId('ysCardStage');
        if (!st) return;
        const acc = def ? '#f59e0b' : pickv('ys_c_acc') || ACCENTS[0];
        const img = mfUrl('s_img');
        const badge = v('ys_c_badge');
        const icon = pickv('ys_c_icon') || 'fa-star';
        st.innerHTML = `<div class="ys-cprev ${segv('ys_c_vis') === 'off' ? 'off' : ''}" style="--acc:${acc}">${img ? `<img src="${esc(img)}" alt="">` : `<div class="art"><i class="fa-solid ${icon}"></i></div>`}<div class="ov"><div class="ti"><i class="fa-solid ${def ? 'fa-star' : icon}"></i></div><div class="ft"><div><div class="nm">${esc(v('ys_c_title') || (def ? def.title : 'ناوی کارت'))}</div><div class="ds">${esc(v('ys_c_desc') || (def ? def.desc : ''))}</div></div><div class="pa"><i class="fa-solid fa-chevron-left"></i></div></div></div>${badge ? `<span class="bdg" style="--bc:${pickv('ys_c_bc') || BADGE_COLORS[0]}">${esc(badge)}</span>` : ''}</div>`;
      }
    });
  };

  ACT.saveCard = async (b) => {
    const [kind, key0] = [b.dataset.arg.slice(0, 1), b.dataset.arg.slice(2)];
    const isNew = !key0;
    const def = kind === 'b' ? A.BUILTIN_CARDS.find((d) => d.key === key0) : null;
    const old = (kind === 'b' ? (cfg.game_cards || {})[key0] : (cfg.extra_games || {})[key0]) || {};
    const title = v('ys_c_title');
    if (!def && !title) return bad('ys_c_title', 'ناوی کارتەکە بنووسە');
    const url = def ? '' : linkv('ys_c_url');
    if (!def && !checkUrl('ys_c_url', url, false, false)) return;
    await busy(b, async () => {
      try {
        const img = await commitMedia('s_img', 'کارت: ' + (title || (def && def.title) || ''));
        const vis = segv('ys_c_vis');
        const data = clean({
          title, desc: v('ys_c_desc'), img, badge: v('ys_c_badge'), badgeColor: v('ys_c_badge') ? pickv('ys_c_bc') : '',
          vis: vis === 'on' ? '' : vis, order: old.order
        });
        if (def) {
          await A.write('system_config/game_cards/' + key0, Object.keys(data).length ? data : null);
        } else {
          const id = key0 || uid('card_');
          if (isNew) data.order = Math.max(100, ...cardList().map((x) => x.order)) + 10;
          Object.assign(data, clean({ url, accent: pickv('ys_c_acc'), icon: pickv('ys_c_icon') }));
          await A.write('system_config/extra_games/' + id, data);
        }
      } catch (e) { await dropNew(['s_img']); throw e; }
      await releaseOld(['s_img']);
      A.log((isNew ? 'کارتی نوێی زیاد کرد: ' : 'کارتی گۆڕی: ') + (title || (def && def.title)));
      S.sheet.dirty = false;
      closeSheet();
      A.showToast(isNew ? 'کارتەکە زیاد کرا' : 'کارتەکە پاشەکەوت کرا');
    });
  };

  ACT.resetCard = async (b) => {
    const key = b.dataset.arg;
    if (!(await ask({ title: 'گەڕاندنەوە بۆ بنەڕەت؟', text: 'ناو، وەسف و وێنەی ئەم کارتە دەگەڕێنەوە بۆ دۆخی سەرەتایی.', ok: 'گەڕاندنەوە', danger: true }))) return;
    await busy(b, async () => {
      const old = (cfg.game_cards || {})[key] || {};
      await A.write('system_config/game_cards/' + key, old.order != null ? { order: old.order } : null);
      if (old.img) await A.media.release(old.img);
      A.log('کارتی گەڕاندەوە بۆ بنەڕەت: ' + key);
      S.sheet.dirty = false; closeSheet();
      A.showToast('کارتەکە گەڕایەوە بۆ بنەڕەت');
    });
  };

  ACT.delCard = async (b) => {
    const id = b.dataset.arg;
    const x = (cfg.extra_games || {})[id] || {};
    if (!(await ask({ title: 'سڕینەوەی کارت؟', text: `کارتی «${x.title || ''}» لە پەڕەی سەرەکی لادەبرێت و وێنەکەشی لە سێرڤەر دەسڕێتەوە.`, ok: 'سڕینەوە', danger: true }))) return;
    await busy(b, async () => {
      await A.write('system_config/extra_games/' + id, null);
      if (x.img) await A.media.release(x.img);
      A.log('کارتی سڕییەوە: ' + (x.title || id));
      S.sheet.dirty = false; closeSheet();
      A.showToast('کارتەکە سڕایەوە');
    });
  };

  // -------------------------------------------------------------- hero ---
  VIEWS.hero = {
    title: 'بانەری سەرەوە', icon: 'fa-images', tint: '#a78bfa', form: true,
    sub: () => 'نووسین، دوگمە و وێنەکانی بانەر',
    render() {
      const h = cfg.hero || {}, D = A.HERO_DEFAULTS;
      return grp('نووسینەکان', `
          <div class="ys-two">${field('دێڕی یەکەم', inp('ys_h_t1', h.titleTop, D.titleTop))}${field('دێڕی زێڕین', inp('ys_h_t2', h.titleGold, D.titleGold))}</div>
          ${field('ڕستەی ژێرەوە', inp('ys_h_sub', h.subtitle, D.subtitle))}
          ${field('نووسینی دوگمە', inp('ys_h_btn', h.btnText, D.btnText))}
          ${linkField('ys_h_url', 'دوگمەکە دەچێتە', h.btnUrl || D.btnUrl)}`)
        + grp('وێنەکان', `
          ${mediaField('v_char', 'وێنەی کارەکتەر', h.charImg, { def: D.charImg, maxW: 520, hint: 'وێنەی PNG بێ باکگراوند باشترە.' })}
          ${sw('ys_h_charhide', h.charHidden, 'شاردنەوەی وێنەی کارەکتەر')}
          ${mediaField('v_bg', 'وێنەی پشتەوەی بانەر', h.bgImg, { def: D.bgImg, maxW: 900 })}`)
        + grp('بانەری «یاری زیاتر بەڕێوەیە»', `
          ${mediaField('v_cs', 'وێنە', h.comingSoonImg, { def: D.comingSoonImg, maxW: 900 })}
          ${sw('ys_h_cshide', h.comingSoonHidden, 'شاردنەوەی ئەم بانەرە')}
          ${field('پەیام کاتێک دەستی لێدەدرێت', inp('ys_h_csmsg', h.comingSoonMsg, D.comingSoonMsg))}
          ${linkField('ys_h_csurl', 'یان بچێتە', h.comingSoonUrl || '', { optional: 'هیچ — تەنها پەیامەکە پیشان بدە' })}`)
        + `<div class="ys-savebar">${btn('پاشەکەوتکردنی بانەر', 'saveHero', { kind: 'pri', icon: 'fa-check' })}${hasVal(h) ? btn('گەڕاندنەوە بۆ بنەڕەت', 'resetHero', { kind: 'dan' }) : ''}</div>`;
    }
  };

  ACT.saveHero = async (b) => {
    const D = A.HERO_DEFAULTS;
    const btnUrl = linkv('ys_h_url'), csUrl = linkv('ys_h_csurl');
    if (!checkUrl('ys_h_url', btnUrl, false, false) || !checkUrl('ys_h_csurl', csUrl, false, false)) return;
    const keys = ['v_char', 'v_bg', 'v_cs'];
    await busy(b, async () => {
      try {
        const [charImg, bgImg, comingSoonImg] = [await commitMedia('v_char', 'بانەر: کارەکتەر'), await commitMedia('v_bg', 'بانەر: پشتەوە'), await commitMedia('v_cs', 'بانەری یاری زیاتر')];
        const data = clean({
          titleTop: v('ys_h_t1'), titleGold: v('ys_h_t2'), subtitle: v('ys_h_sub'), btnText: v('ys_h_btn'),
          btnUrl: btnUrl !== D.btnUrl ? btnUrl : '', charImg, bgImg, comingSoonImg,
          charHidden: ck('ys_h_charhide') || '', comingSoonHidden: ck('ys_h_cshide') || '',
          comingSoonMsg: v('ys_h_csmsg'), comingSoonUrl: csUrl
        });
        await A.write('system_config/hero', Object.keys(data).length ? data : null);
      } catch (e) { await dropNew(keys); throw e; }
      await releaseOld(keys);
      A.log('بانەری سەرەوەی گۆڕی');
      S.dirty = false;
      A.showToast('بانەرەکە پاشەکەوت کرا');
      render();
    });
  };
  ACT.resetHero = async (b) => {
    if (!(await ask({ title: 'گەڕاندنەوەی بانەر بۆ بنەڕەت؟', text: 'هەموو نووسین و وێنەکانی بانەر دەگەڕێنەوە بۆ دۆخی سەرەتایی.', ok: 'گەڕاندنەوە', danger: true }))) return;
    await busy(b, async () => {
      const h = cfg.hero || {};
      await A.write('system_config/hero', null);
      for (const r of [h.charImg, h.bgImg, h.comingSoonImg]) if (r) await A.media.release(r);
      A.log('بانەری گەڕاندەوە بۆ بنەڕەت');
      S.dirty = false; A.showToast('بانەرەکە گەڕایەوە بۆ بنەڕەت'); render();
    });
  };

  // ----------------------------------------------------------- buttons ---
  const PAGE_TAGS = [['home', 'سەرەکی', 'fa-house'], ['bazaar', 'بازاڕ', 'fa-store'], ['profile', 'پرۆفایل', 'fa-user'], ['games', 'یارییەکان', 'fa-gamepad']];
  const ACTIONS = [['page', 'کردنەوەی پەڕە', 'fa-arrow-up-right-from-square'], ['link', 'لینکی دەرەوە', 'fa-globe'], ['popup', 'پەنجەرە لەناو ئەپ', 'fa-window-maximize'], ['poster', 'وێنە و نووسین', 'fa-image']];
  function btnSummary(b) {
    const pages = A.btnPages(b).map((t) => (PAGE_TAGS.find((p) => p[0] === t) || [0, t])[1]).join('، ');
    const act = A.actionOf(b);
    const target = act === 'poster' ? 'وێنە و نووسین' : act === 'popup' ? 'پەنجەرە: ' + (b.url || '') : ((A.PAGES.find((p) => p.url === b.url) || {}).name || b.url || '');
    return `${pages} • ${target}`;
  }
  function btnPreview(b) {
    const col = A.BTN_COLORS[b.color] || A.BTN_COLORS.gold;
    const inner = `<span class="yk-qb-i">${b.imgUrl ? `<img class="yk-in" src="${esc(b.imgUrl)}" alt="">` : `<i class="fa-solid ${A.iconCls(b.icon, 'fa-star')}"></i>`}${b.dot ? '<span class="yk-qb-dot"></span>' : ''}</span><span class="yk-qb-t">${esc(b.title || 'ناو')}</span>`;
    const one = `<span class="yk-qb" style="--c1:${col[0]};--c2:${col[1]};--ce:${col[2]}">${inner}</span>`;
    if (b.place === 'row') return `<div class="ys-mock"><div class="yk-qrow">${one}</div></div>`;
    return `<div class="ys-mock"><div class="yk-dock ${b.place === 'right' ? 'yk-dock-r' : 'yk-dock-l'}" style="position:absolute">${one}</div></div>`;
  }

  VIEWS.buttons = {
    title: 'دوگمەکان', icon: 'fa-circle-dot', tint: '#2dd4bf',
    sub: () => { const n = Object.keys(cfg.custom_buttons || {}).length; return n ? `${n} دوگمە` : 'هیچ دوگمەیەک زیاد نەکراوە'; },
    render() {
      const L = A.listOf(cfg.custom_buttons);
      const rows = L.map((b, i) => {
        const col = A.BTN_COLORS[b.color] || A.BTN_COLORS.gold;
        const ic = b.img ? `<img class="ys-th" style="border-radius:50%;width:46px;height:46px;flex-basis:46px" alt="" data-ref="${esc(b.img)}">` : `<span class="ys-th-i" style="border-radius:50%;width:46px;height:46px;flex-basis:46px;color:#fff;background:radial-gradient(circle at 50% 28%,${col[0]},${col[1]} 80%);border:2px solid ${col[2]}"><i class="fa-solid ${A.iconCls(b.icon, 'fa-star')}"></i></span>`;
        const chips = [visChip(A.visOf(b)), b.enabled === false ? chip('ناچالاک') : '', b.audience === 'vip' ? chip('تەنها VIP', 'gold') : ''].join('');
        return `<div class="ys-row" data-act="editBtn" data-arg="${esc(b.id)}">${ic}<span class="tx"><b>${esc(b.title || 'بێ ناو')}</b><small>${esc(btnSummary(b))}</small>${chips ? `<span class="chips">${chips}</span>` : ''}</span><span class="ys-mv"><button type="button" data-act="moveBtn" data-arg="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="بەرزکردنەوە"><i class="fa-solid fa-chevron-up"></i></button><button type="button" data-act="moveBtn" data-arg="${i}:1" ${i === L.length - 1 ? 'disabled' : ''} aria-label="نزمکردنەوە"><i class="fa-solid fa-chevron-down"></i></button></span></div>`;
      }).join('');
      return grp('دوگمە زیادکراوەکان', rows || empty('fa-circle-dot', 'هێشتا هیچ دوگمەیەکت زیاد نەکردووە.<br>دوگمە بۆ ڕووداو، ئۆفەر، گروپ یان هەر پەڕەیەک دروست بکە.'), { pad: false, help: 'دوگمەکان بە هەمان شێوەی دوگمە خڕەکانی ئەپ لە لای شاشە دەردەکەون. دوای زیادکردن دەتوانیت لە «جووڵاندنی دوگمەکان» شوێنەکەیان وردتر بگۆڕیت.' })
        + btn('دروستکردنی دوگمەی نوێ', 'editBtn', { arg: 'new', kind: 'pri', icon: 'fa-plus', block: true });
    }
  };

  ACT.moveBtn = async (b) => {
    const [i, d] = b.dataset.arg.split(':').map(Number);
    const L = A.listOf(cfg.custom_buttons);
    const j = i + d;
    if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    const upd = {};
    L.forEach((x, idx) => { upd[x.id + '/order'] = (idx + 1) * 10; });
    try { await A.patch('system_config/custom_buttons', upd); render(); } catch (e) { A.showToast(errMsg(e), true); }
  };

  ACT.editBtn = (el) => {
    const id = el.dataset.arg === 'new' ? '' : el.dataset.arg;
    const b = id ? (cfg.custom_buttons || {})[id] || {} : { color: 'gold', icon: 'fa-gift', place: 'left', pages: ['home'] };
    const act = id ? A.actionOf(b) : 'page';
    const body = `
      <div id="ysBtnPrev"></div>
      ${field('ناوی دوگمە', inp('ys_b_title', b.title, 'نموونە: ئۆفەری ڕۆژانە', 'text', 'maxlength="18"'), 'کورت بێت باشترە؛ لە ژێر دوگمەکە دەنووسرێت.')}
      ${field('شێوە', seg('ys_b_look', b.img ? 'img' : 'icon', [['icon', 'ئایکۆن', 'fa-icons'], ['img', 'وێنە', 'fa-image']]))}
      <div data-show="ys_b_look:icon">${field('ئایکۆن', iconGrid('ys_b_icon', A.iconCls(b.icon, 'fa-gift')))}</div>
      <div data-show="ys_b_look:img">${mediaField('s_bimg', 'وێنەی دوگمە', b.img, { maxW: 200, hint: 'وێنەیەکی چوارگۆشە، بە بازنەیی دەبڕدرێت.' })}</div>
      ${field('ڕەنگ', swatches('ys_b_color', A.BTN_COLORS[b.color] ? A.BTN_COLORS[b.color][1] : A.BTN_COLORS.gold[1], Object.values(A.BTN_COLORS).map((c) => c[1])))}
      ${sw('ys_b_dot', b.dot, 'خاڵی سووری ئاگادارکردنەوە', 'بۆ ئەوەی سەرنجی یاریزانان ڕابکێشێت')}
      ${field('لە کام پەڕانە دەربکەوێت', seg('ys_b_pages', A.btnPages(b), PAGE_TAGS, true))}
      ${field('شوێن لەسەر شاشە', seg('ys_b_place', b.place || 'left', [['left', 'لای چەپ', 'fa-arrow-left'], ['right', 'لای ڕاست', 'fa-arrow-right'], ['row', 'ڕیزی سەرەوە', 'fa-grip-lines']]), '«ڕیزی سەرەوە» تەنها لە پەڕەی سەرەکی، لە ژێر گۆڵد و ئەڵماس دەردەکەوێت.')}
      ${field('کاتێک دەستی لێدەدرێت', seg('ys_b_act', act, ACTIONS))}
      <div data-show="ys_b_act:page">${linkField('ys_b_page', 'پەڕە', act === 'page' ? b.url : 'bazaar.html')}</div>
      <div data-show="ys_b_act:link">${field('لینکی دەرەوە', inp('ys_b_link', act === 'link' ? b.url : '', 'https://instagram.com/...', 'url', 'dir="ltr"'), 'لە پەنجەرەیەکی نوێی براوزەر دەکرێتەوە (بۆ ئینستاگرام، تێلیگرام، یوتیوب...).')}</div>
      <div data-show="ys_b_act:popup">${field('لینکی پەنجەرە', inp('ys_b_popup', act === 'popup' ? b.url : '', 'ludo.html یان https://...', 'text', 'dir="ltr"'), 'بۆ پەڕەکانی یاری کوردی باشە. زۆربەی ماڵپەڕە دەرەکییەکان ڕێگە نادەن لەناو پەنجەرە بکرێنەوە — بۆ ئەوانە «لینکی دەرەوە» هەڵبژێرە.')}</div>
      <div data-show="ys_b_act:poster">
        ${mediaField('s_bposter', 'وێنەی ناو پەنجەرە', b.posterImg, { maxW: 900 })}
        ${field('نووسین', area('ys_b_ptext', b.posterText, 'نموونە: ئەمڕۆ هەموو دیارییەکان ٢ هێندە!'))}
        <div class="ys-two">${field('نووسینی دوگمە', inp('ys_b_pbtn', b.posterBtn, 'باشە'))}${linkField('ys_b_purl', 'دوگمەکە بچێتە', b.posterUrl || '', { optional: 'هیچ — تەنها دابخرێت' })}</div>
      </div>
      ${field('بۆ کێ', seg('ys_b_aud', b.audience === 'vip' ? 'vip' : 'all', [['all', 'هەموو یاریزانان', 'fa-users'], ['vip', 'تەنها VIP', 'fa-crown']]))}
      ${field('دەرکەوتن', seg('ys_b_vis', b.enabled === false ? 'off' : A.visOf(b), VIS), '«تەنها بەڕێوەبەر»: دوگمەکە تەنها بۆ تۆ دەردەکەوێت تا تاقیی بکەیتەوە، پاشان بڵاوی بکەرەوە.')}`;
    const foot = (id ? btn('سڕینەوە', 'delBtn', { kind: 'dan', arg: id, icon: 'fa-trash' }) : '') + btn('تاقیکردنەوە', 'testBtn', { kind: 'sec', icon: 'fa-play' }) + btn(id ? 'پاشەکەوت' : 'زیادکردن', 'saveBtn', { kind: 'pri', cls: 'grow', arg: id });
    openSheet({
      title: id ? 'دەستکاریی دوگمە' : 'دوگمەی نوێ', body, foot,
      onLive() {
        const p = byId('ysBtnPrev');
        if (!p) return;
        p.innerHTML = btnPreview({ title: v('ys_b_title'), icon: pickv('ys_b_icon'), imgUrl: segv('ys_b_look') === 'img' ? mfUrl('s_bimg') : '', color: colorKey(pickv('ys_b_color')), dot: ck('ys_b_dot'), place: segv('ys_b_place') });
      }
    });
  };
  function colorKey(hex) { return Object.keys(A.BTN_COLORS).find((k) => A.BTN_COLORS[k][1] === hex) || 'gold'; }
  function readBtnForm() {
    const act = segv('ys_b_act');
    const url = act === 'page' ? linkv('ys_b_page') : act === 'link' ? v('ys_b_link') : act === 'popup' ? v('ys_b_popup') : '';
    return { act, url };
  }
  ACT.testBtn = () => {
    const { act, url } = readBtnForm();
    if (act !== 'poster' && !url) return bad(act === 'page' ? 'ys_b_page' : 'ys_b_' + act, 'سەرەتا لینکەکە بنووسە');
    if (act === 'page' || act === 'link') {
      if (act === 'page' && !A.isExternal(url)) { A.showToast('ئەم دوگمەیە دەچێتە: ' + url); return; }
      window.open(url, '_blank', 'noopener');
      return;
    }
    A.runAction({ title: v('ys_b_title'), action: act, url, posterImg: mfShown('s_bposter') || mfShown('s_bimg'), posterText: v('ys_b_ptext'), posterBtn: v('ys_b_pbtn'), posterUrl: linkv('ys_b_purl') });
  };
  ACT.saveBtn = async (el) => {
    const id0 = el.dataset.arg;
    const old = id0 ? (cfg.custom_buttons || {})[id0] || {} : {};
    const title = v('ys_b_title');
    if (!title) return bad('ys_b_title', 'ناوی دوگمەکە بنووسە');
    const pages = segv('ys_b_pages');
    if (!pages.length) return A.showToast('لانیکەم یەک پەڕە هەڵبژێرە', true);
    const { act, url } = readBtnForm();
    const urlId = act === 'page' ? 'ys_b_page' : 'ys_b_' + act;
    if (act !== 'poster' && !checkUrl(urlId, url, true, act === 'link')) return;
    if (act === 'poster' && !checkUrl('ys_b_purl', linkv('ys_b_purl'), false, false)) return;
    const look = segv('ys_b_look');
    if (look === 'img' && !mfShown('s_bimg')) return A.showToast('وێنەیەک بۆ دوگمەکە هەڵبژێرە، یان «ئایکۆن» هەڵبژێرە', true);
    const keys = ['s_bimg', 's_bposter'];
    await busy(el, async () => {
      try {
        if (look !== 'img' && MF.s_bimg) { MF.s_bimg.pending = ''; MF.s_bimg.cleared = true; }
        if (act !== 'poster' && MF.s_bposter) { MF.s_bposter.pending = ''; MF.s_bposter.cleared = true; }
        const img = await commitMedia('s_bimg', 'دوگمە: ' + title);
        const posterImg = await commitMedia('s_bposter', 'دوگمە: ' + title + ' (پەنجەرە)');
        const vis = segv('ys_b_vis');
        const data = clean({
          title, icon: look === 'icon' ? pickv('ys_b_icon') : '', img: look === 'img' ? img : '',
          color: colorKey(pickv('ys_b_color')), dot: ck('ys_b_dot') || '', pages, place: segv('ys_b_place'),
          action: act, url,
          posterImg: act === 'poster' ? posterImg : '', posterText: act === 'poster' ? v('ys_b_ptext') : '',
          posterBtn: act === 'poster' ? v('ys_b_pbtn') : '', posterUrl: act === 'poster' ? linkv('ys_b_purl') : '',
          audience: segv('ys_b_aud') === 'vip' ? 'vip' : '', vis: vis === 'on' ? '' : vis,
          order: old.order != null ? old.order : (A.listOf(cfg.custom_buttons).length + 1) * 10
        });
        await A.write('system_config/custom_buttons/' + (id0 || uid('btn_')), data);
      } catch (e) { await dropNew(keys); throw e; }
      await releaseOld(keys);
      A.log((id0 ? 'دوگمەی گۆڕی: ' : 'دوگمەی نوێی دروست کرد: ') + title);
      S.sheet.dirty = false; closeSheet();
      A.showToast(id0 ? 'دوگمەکە پاشەکەوت کرا' : 'دوگمەکە زیاد کرا');
    });
  };
  ACT.delBtn = async (el) => {
    const id = el.dataset.arg;
    const b = (cfg.custom_buttons || {})[id] || {};
    if (!(await ask({ title: 'سڕینەوەی دوگمە؟', text: `دوگمەی «${b.title || ''}» لە هەموو پەڕەکان لادەبرێت.`, ok: 'سڕینەوە', danger: true }))) return;
    await busy(el, async () => {
      await A.write('system_config/custom_buttons/' + id, null);
      for (const r of [b.img, b.posterImg]) if (r) await A.media.release(r);
      const pos = cfg.button_positions || {};
      const upd = {};
      Object.keys(pos).forEach((pg) => { if (pos[pg] && pos[pg]['custom_' + id]) upd[pg + '/custom_' + id] = null; });
      if (Object.keys(upd).length) await A.patch('system_config/button_positions', upd);
      A.log('دوگمەی سڕییەوە: ' + (b.title || id));
      S.sheet.dirty = false; closeSheet();
      A.showToast('دوگمەکە سڕایەوە');
    });
  };

  // ------------------------------------------------------------- theme ---
  const PRESETS = [
    ['زێڕینی شاهانە', '#ffb800', '#ff8800', '#05030f'], ['شینی شەو', '#38bdf8', '#1d4ed8', '#040818'],
    ['سەوزی چیا', '#10b981', '#065f46', '#02140d'], ['مۆری ئەستێرە', '#c084fc', '#6b21a8', '#0c041a'],
    ['سووری گوڵ', '#ef4444', '#991b1b', '#140305'], ['پەمەیی', '#ff5ca8', '#be185d', '#18040e']
  ];
  VIEWS.theme = {
    title: 'ڕەنگ و ڕووکار', icon: 'fa-palette', tint: '#f472b6', form: true,
    sub: () => 'ڕەنگ، وێنەی پشتەوە و شێوەی کارتەکان',
    render() {
      const t = cfg.theme || {}, l = cfg.layout || {};
      const cur = [A.hex6(t.primaryColor, '#ffb800'), A.hex6(t.secondaryColor, '#ff8800'), A.hex6(t.bgColor, '#05030f')];
      const colorIn = (id, label, val) => field(label, `<div style="display:flex;gap:8px;align-items:center"><input type="color" id="${id}" value="${val}" style="flex:0 0 52px;width:52px;height:46px;border:1px solid var(--line2);border-radius:12px;background:var(--field);padding:4px;cursor:pointer"><input class="ys-in" id="${id}_t" value="${val}" dir="ltr" maxlength="7"></div>`);
      return grp('ڕەنگە ئامادەکان', `<div class="ys-seg">${PRESETS.map(([n, p, s, bg]) => `<button type="button" data-act="preset" data-arg="${p}|${s}|${bg}"><span style="display:inline-flex;width:34px;height:16px;border-radius:6px;overflow:hidden"><span style="flex:1;background:${p}"></span><span style="flex:1;background:${s}"></span><span style="flex:1;background:${bg}"></span></span>${esc(n)}</button>`).join('')}</div>`)
        + grp('ڕەنگی تایبەت', `<div class="ys-two">${colorIn('ys_t_p', 'ڕەنگی سەرەکی', cur[0])}${colorIn('ys_t_s', 'ڕەنگی دووەم', cur[1])}</div>${colorIn('ys_t_bg', 'ڕەنگی پشتەوە', cur[2])}`)
        + grp('وێنەی پشتەوەی ئەپ', mediaField('v_tbg', '', t.bgImage, { def: 'images.png/background.png', maxW: 1100 }), { help: 'لە پەڕەی سەرەکی، لیستی ژوورەکان، پرۆفایل و بازاڕ دەردەکەوێت.' })
        + grp('شێوەی کارتی یارییەکان', `
            ${range('ys_l_h', 'بەرزیی کارت', N(l.cardHeight, 190), 150, 260, 2, 'px')}
            ${range('ys_l_r', 'خڕیی گۆشەکان', N(l.cardRadius, 24), 6, 36, 1, 'px')}
            ${range('ys_l_o', 'تاریکیی خوارەوەی کارت', Math.round(N(l.overlayDarkness, 0.85) * 100), 0, 100, 1, '%')}
            ${field('وێنەکە', seg('ys_l_fit', l.imageFit === 'contain' ? 'contain' : 'cover', [['cover', 'کارتەکە پڕ بکاتەوە'], ['contain', 'هەمووی دیار بێت']]))}
            ${field('بەشی دیاری وێنە', seg('ys_l_pos', l.imagePosition || 'center center', [['center top', 'سەرەوە'], ['center center', 'ناوەڕاست'], ['center bottom', 'خوارەوە']]))}`)
        + `<div class="ys-savebar">${btn('پاشەکەوت بۆ هەمووان', 'saveTheme', { kind: 'pri', icon: 'fa-check' })}${btn('بینین لەسەر پەڕە', 'peek', { kind: 'sec', icon: 'fa-eye' })}${hasVal(t) || hasVal(l) ? btn('گەڕاندنەوە بۆ بنەڕەت', 'resetTheme', { kind: 'dan' }) : ''}</div>`;
    },
    live() {
      ['ys_t_p', 'ys_t_s', 'ys_t_bg'].forEach((id) => { const t = byId(id + '_t'); if (t && document.activeElement !== t) t.value = v(id); });
      preview('theme', themeForm());
      preview('layout', layoutForm());
    }
  };
  function themeForm() { return { primaryColor: v('ys_t_p'), secondaryColor: v('ys_t_s'), bgColor: v('ys_t_bg'), bgImage: mfShown('v_tbg') }; }
  function layoutForm() { return { cardHeight: Number(v('ys_l_h')), cardRadius: Number(v('ys_l_r')), overlayDarkness: Number(v('ys_l_o')) / 100, imageFit: segv('ys_l_fit'), imagePosition: segv('ys_l_pos') }; }
  ACT.preset = (b) => {
    const [p, s, bg] = b.dataset.arg.split('|');
    [['ys_t_p', p], ['ys_t_s', s], ['ys_t_bg', bg]].forEach(([id, val]) => { byId(id).value = val; byId(id + '_t').value = val; });
    S.dirty = true;
    VIEWS.theme.live();
  };
  ACT.saveTheme = async (b) => {
    await busy(b, async () => {
      try {
        const bgImage = await commitMedia('v_tbg', 'وێنەی پشتەوەی ئەپ');
        const t = themeForm(); t.bgImage = bgImage; t.updatedAt = Date.now();
        const isDefault = t.primaryColor === '#ffb800' && t.secondaryColor === '#ff8800' && t.bgColor === '#05030f' && !bgImage;
        await A.write('system_config/theme', isDefault ? null : clean(t));
        const l = layoutForm();
        const lDefault = l.cardHeight === 190 && l.cardRadius === 24 && Math.abs(l.overlayDarkness - 0.85) < 0.005 && l.imageFit === 'cover' && l.imagePosition === 'center center';
        await A.write('system_config/layout', lDefault ? null : l);
      } catch (e) { await dropNew(['v_tbg']); throw e; }
      await releaseOld(['v_tbg']);
      clearPreviews();
      A.log('ڕەنگ و ڕووکاری ئەپی گۆڕی');
      S.dirty = false; A.showToast('ڕووکارە نوێیەکە بۆ هەمووان دانرا'); render();
    });
  };
  ACT.resetTheme = async (b) => {
    if (!(await ask({ title: 'گەڕاندنەوەی ڕووکار؟', text: 'ڕەنگ، وێنەی پشتەوە و شێوەی کارتەکان دەگەڕێنەوە بۆ دۆخی سەرەتایی.', ok: 'گەڕاندنەوە', danger: true }))) return;
    await busy(b, async () => {
      const old = (cfg.theme || {}).bgImage;
      await A.write('system_config/theme', null);
      await A.write('system_config/layout', null);
      if (old) await A.media.release(old);
      clearPreviews();
      A.log('ڕووکاری گەڕاندەوە بۆ بنەڕەت');
      S.dirty = false; A.showToast('ڕووکار گەڕایەوە بۆ بنەڕەت'); render();
    });
  };

  // ------------------------------------------------------------- gifts ---
  VIEWS.gifts = {
    title: 'دیارییەکان', icon: 'fa-gift', tint: '#fb7185', form: true,
    sub: () => { const n = Object.keys(cfg.extra_gifts || {}).length; return n ? `${n} دیاریی زیادکراو` : 'شاشەی دیاری و دیاریی نوێ'; },
    render() {
      const g = cfg.gift_stage || {};
      const L = A.listOf(cfg.extra_gifts);
      const rows = L.map((x, i) => `<div class="ys-row" data-act="editGift" data-arg="${esc(x.id)}">${thumb(x.img, 'images.png/controller.png')}<span class="tx"><b>${esc(x.name || 'دیاری')}</b><small><i class="fa-solid ${x.currency === 'gold' ? 'fa-coins' : 'fa-gem'}" style="color:${x.currency === 'gold' ? '#ffd000' : '#38bdf8'}"></i> ${fmt(x.price)} • ${N(x.duration, 5)} چرکە</small><span class="chips">${x.video ? chip('ڤیدیۆ', 'teal') : ''}${visChip(A.visOf(x))}</span></span><span class="ys-mv"><button type="button" data-act="moveGift" data-arg="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="بەرزکردنەوە"><i class="fa-solid fa-chevron-up"></i></button><button type="button" data-act="moveGift" data-arg="${i}:1" ${i === L.length - 1 ? 'disabled' : ''} aria-label="نزمکردنەوە"><i class="fa-solid fa-chevron-down"></i></button></span></div>`).join('');
      return grp('دیارییە زیادکراوەکان', rows || empty('fa-gift', 'هێشتا هیچ دیارییەکت زیاد نەکردووە.'), { pad: false, help: 'دیارییە سەرەکییەکانی ئەپ (چای، گوڵ، شێر...) لێرە نین و هەمیشە دەمێننەوە.' })
        + btn('زیادکردنی دیاری', 'editGift', { arg: 'new', kind: 'pri', icon: 'fa-plus', block: true })
        + '<div style="height:22px"></div>'
        + grp('شاشەی دیاری — ڤیدیۆکان چۆن دەردەکەون', `
            <div class="ys-seg">${btn('پڕاوپڕی شاشە', 'gsPreset', { arg: 'full', icon: 'fa-expand' })}${btn('لە خوارەوە', 'gsPreset', { arg: 'low', icon: 'fa-arrow-down' })}</div>
            ${range('ys_g_h', 'بەرزی', N(g.heightVh, 78), 45, 100, 1, '%')}
            ${range('ys_g_b', 'دووری لە خوارەوە', N(g.bottomPx, 0), -40, 180, 2, 'px')}
            ${range('ys_g_op', 'ڕوونی', N(g.opacity, 92), 25, 100, 1, '%')}
            ${range('ys_g_f', 'نەرمیی لێوارەکان', N(g.feather, 18), 0, 40, 1, '%')}
            ${range('ys_g_sc', 'قەبارە', N(g.scale, 100), 60, 140, 1, '%')}
            ${field('تێکەڵبوون لەگەڵ ژوور', seg('ys_g_bl', g.blendMode || 'screen', [['screen', 'بێ باکگراوندی ڕەش'], ['normal', 'ئاسایی'], ['lighten', 'ڕووناک']]))}`, { help: A.IS_ROOM ? 'گۆڕانکارییەکان یەکسەر لەم ژوورەدا دەبینیت؛ «تاقیکردنەوە» دیارییەک لێدەدات.' : 'بۆ بینینی ڕاستەوخۆ، ئەم پانێڵە لە ناو ژوورێکی دەنگی بکەرەوە.' })
        + `<div class="ys-savebar">${btn('پاشەکەوتکردنی شاشەی دیاری', 'saveStage', { kind: 'pri', icon: 'fa-check' })}${A.IS_ROOM ? btn('تاقیکردنەوە', 'testGift', { kind: 'sec', icon: 'fa-play' }) : ''}</div>`;
    },
    live() { preview('gift_stage', stageForm()); }
  };
  function stageForm() { return { heightVh: Number(v('ys_g_h')), bottomPx: Number(v('ys_g_b')), opacity: Number(v('ys_g_op')), feather: Number(v('ys_g_f')), scale: Number(v('ys_g_sc')), blendMode: segv('ys_g_bl') }; }
  ACT.gsPreset = (b) => {
    const p = b.dataset.arg === 'full' ? { ys_g_h: 100, ys_g_sc: 105, ys_g_b: 0 } : { ys_g_h: 76, ys_g_sc: 100, ys_g_b: 46 };
    Object.keys(p).forEach((id) => { byId(id).value = p[id]; byId(id + '_o').textContent = p[id] + byId(id).dataset.unit; });
    S.dirty = true; VIEWS.gifts.live();
  };
  ACT.saveStage = async (b) => {
    await busy(b, async () => {
      await A.write('system_config/gift_stage', stageForm());
      clearPreviews();
      A.log('شاشەی دیاریی گۆڕی');
      S.dirty = false; A.showToast('شاشەی دیاری پاشەکەوت کرا');
    });
  };
  ACT.testGift = () => {
    const list = typeof window.getFullGiftList === 'function' ? window.getFullGiftList() : [];
    const g = list.find((x) => x.video) || list[0];
    if (!g || typeof window.playSoftHologramGift !== 'function') return A.showToast('تاقیکردنەوە تەنها لە ناو ژوور کار دەکات', true);
    peek();
    window.playSoftHologramGift(g, 'تاقیکردنەوە', 1, 'بەڕێوەبەر');
  };
  ACT.moveGift = async (b) => {
    const [i, d] = b.dataset.arg.split(':').map(Number);
    const L = A.listOf(cfg.extra_gifts);
    const j = i + d;
    if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    const upd = {};
    L.forEach((x, idx) => { upd[x.id + '/order'] = (idx + 1) * 10; });
    try { await A.patch('system_config/extra_gifts', upd); render(); } catch (e) { A.showToast(errMsg(e), true); }
  };
  ACT.editGift = (el) => {
    const id = el.dataset.arg === 'new' ? '' : el.dataset.arg;
    const g = id ? (cfg.extra_gifts || {})[id] || {} : { currency: 'diamonds', duration: 5 };
    const body = `
      ${field('ناوی دیاری', inp('ys_gf_name', g.name, 'نموونە: تاجی زێڕین', 'text', 'maxlength="24"'))}
      <div class="ys-two">${field('نرخ', inp('ys_gf_price', g.price, '100', 'number', 'min="1" inputmode="numeric"'))}${field('بە', seg('ys_gf_cur', g.currency === 'gold' ? 'gold' : 'diamonds', [['diamonds', 'ئەڵماس', 'fa-gem'], ['gold', 'گۆڵد', 'fa-coins']]))}</div>
      ${mediaField('s_gimg', 'وێنەی دیاری', g.img, { maxW: 320, hint: 'لە لیستی دیارییەکاندا دەردەکەوێت. GIF ی جووڵاویش دەبێت.' })}
      ${mediaField('s_gvid', 'ڤیدیۆی دیاری (ئارەزوومەندانە)', g.video, { kind: 'video', hint: 'MP4 یان WebM، لە 4.5MB کەمتر. ڤیدیۆی باکگراوند ڕەش بۆ «بێ باکگراوندی ڕەش» باشترە.' })}
      ${range('ys_gf_dur', 'ماوەی پیشاندان', N(g.duration, 5), 2, 15, 0.5, ' چرکە')}
      ${field('دەرکەوتن', seg('ys_gf_vis', A.visOf(g), VIS))}`;
    const foot = (id ? btn('سڕینەوە', 'delGift', { kind: 'dan', arg: id, icon: 'fa-trash' }) : '') + btn(id ? 'پاشەکەوت' : 'زیادکردن', 'saveGift', { kind: 'pri', cls: 'grow', arg: id });
    openSheet({ title: id ? 'دەستکاریی دیاری' : 'دیاریی نوێ', body, foot });
  };
  ACT.saveGift = async (el) => {
    const id0 = el.dataset.arg;
    const old = id0 ? (cfg.extra_gifts || {})[id0] || {} : {};
    const name = v('ys_gf_name');
    if (!name) return bad('ys_gf_name', 'ناوی دیارییەکە بنووسە');
    const price = Math.floor(Number(v('ys_gf_price')));
    if (!(price >= 1)) return bad('ys_gf_price', 'نرخێکی دروست بنووسە (لانیکەم ١)');
    if (!mfShown('s_gimg') && !mfShown('s_gvid')) return A.showToast('وێنە یان ڤیدیۆیەک بۆ دیارییەکە هەڵبژێرە', true);
    const keys = ['s_gimg', 's_gvid'];
    await busy(el, async () => {
      try {
        const img = await commitMedia('s_gimg', 'دیاری: ' + name);
        const video = await commitMedia('s_gvid', 'دیاری: ' + name + ' (ڤیدیۆ)');
        const vis = segv('ys_gf_vis');
        await A.write('system_config/extra_gifts/' + (id0 || uid('gift_')), clean({
          name, price, currency: segv('ys_gf_cur'), img, video, duration: Number(v('ys_gf_dur')) || 5,
          vis: vis === 'on' ? '' : vis, order: old.order != null ? old.order : (A.listOf(cfg.extra_gifts).length + 1) * 10
        }));
      } catch (e) { await dropNew(keys); throw e; }
      await releaseOld(keys);
      A.log((id0 ? 'دیاریی گۆڕی: ' : 'دیاریی نوێی زیاد کرد: ') + name);
      S.sheet.dirty = false; closeSheet();
      A.showToast(id0 ? 'دیارییەکە پاشەکەوت کرا' : 'دیارییەکە زیاد کرا بۆ هەموو ژوورەکان');
    });
  };
  ACT.delGift = async (el) => {
    const id = el.dataset.arg;
    const g = (cfg.extra_gifts || {})[id] || {};
    if (!(await ask({ title: 'سڕینەوەی دیاری؟', text: `«${g.name || ''}» لە لیستی دیارییەکانی هەموو ژوورەکان لادەبرێت.`, ok: 'سڕینەوە', danger: true }))) return;
    await busy(el, async () => {
      await A.write('system_config/extra_gifts/' + id, null);
      for (const r of [g.img, g.video]) if (r) await A.media.release(r);
      A.log('دیاریی سڕییەوە: ' + (g.name || id));
      S.sheet.dirty = false; closeSheet(); A.showToast('دیارییەکە سڕایەوە');
    });
  };
  // ------------------------------------------------------------ bazaar ---
  VIEWS.bazaar = {
    title: 'بازاڕ و نرخەکان', icon: 'fa-store', tint: '#ffc542',
    sub: () => 'نرخ، وێنە و کاڵای نوێی بازاڕ',
    render() {
      return grp('بەڕێوەبردنی بازاڕ', '<p style="margin:0;font-size:13px;line-height:1.8;color:var(--mute)">نرخ، دراو، وێنە و دەرکەوتنی هەموو کاڵاکان (لەوانە کەڤەری شارەکان) لەسەر پەڕەی بازاڕ دەگۆڕدرێن. دەست لە هەر کاڵایەک بدە، بیگۆڕە و پاشەکەوتی بکە؛ یەکسەر بۆ هەموو یاریزانان دەگۆڕێت.</p>')
        + btn('کردنەوەی بازاڕ بۆ دەستکاری', 'openBazaar', { kind: 'pri', icon: 'fa-sliders', block: true });
    }
  };
  ACT.openBazaar = () => { window.location.href = 'bazaar.html?manage=1'; };
  // --------------------------------------------------------- minigames ---
  const MG_MODES = [['iframe', 'لە ناو ژوور', 'fa-window-maximize'], ['redirect', 'چوونە پەڕەکە', 'fa-arrow-up-right-from-square'], ['image_only', 'وێنە و نووسین', 'fa-image']];
  VIEWS.minigames = {
    title: 'یارییەکانی ناو ژوور', icon: 'fa-gamepad', tint: '#60a5fa',
    sub: () => { const n = Object.keys(cfg.room_minigames || {}).length; return n ? `${n} یاری لە دەسکی ژوور` : 'دەسکی یارییەکانی ناو ژوور'; },
    render() {
      const L = A.listOf(cfg.room_minigames);
      const rows = L.map((m, i) => `<div class="ys-row" data-act="editMg" data-arg="${esc(m.id)}">${thumb(m.img, '', A.iconCls(m.icon, 'fa-gamepad'))}<span class="tx"><b>${esc(m.title || 'یاری')}</b><small>${esc((MG_MODES.find((x) => x[0] === m.mode) || MG_MODES[0])[1])}${m.url ? ' • ' + esc(m.url) : ''}</small>${visChip(A.visOf(m)) ? `<span class="chips">${visChip(A.visOf(m))}</span>` : ''}</span><span class="ys-mv"><button type="button" data-act="moveMg" data-arg="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="بەرزکردنەوە"><i class="fa-solid fa-chevron-up"></i></button><button type="button" data-act="moveMg" data-arg="${i}:1" ${i === L.length - 1 ? 'disabled' : ''} aria-label="نزمکردنەوە"><i class="fa-solid fa-chevron-down"></i></button></span></div>`).join('');
      return grp('لە دوگمەی 🎮ی ناو ژوور دەردەکەون', rows || empty('fa-gamepad', 'هێشتا هیچ یارییەکت زیاد نەکردووە.'), { pad: false, help: 'لودۆ، زاری بەخت و دۆمینە هەمیشە لەوێن؛ ئەمانە دوای ئەوان دێن.' })
        + btn('زیادکردنی یاری', 'editMg', { arg: 'new', kind: 'pri', icon: 'fa-plus', block: true });
    }
  };
  ACT.moveMg = async (b) => {
    const [i, d] = b.dataset.arg.split(':').map(Number);
    const L = A.listOf(cfg.room_minigames);
    const j = i + d;
    if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    const upd = {};
    L.forEach((x, idx) => { upd[x.id + '/order'] = (idx + 1) * 10; });
    try { await A.patch('system_config/room_minigames', upd); render(); } catch (e) { A.showToast(errMsg(e), true); }
  };
  ACT.editMg = (el) => {
    const id = el.dataset.arg === 'new' ? '' : el.dataset.arg;
    const m = id ? (cfg.room_minigames || {})[id] || {} : { mode: 'iframe' };
    const body = `
      ${field('ناوی یاری', inp('ys_m_title', m.title, 'نموونە: چەرخی بەخت', 'text', 'maxlength="20"'))}
      ${field('نووسینی بچووکی ژێرەوە', inp('ys_m_badge', m.badge, 'نموونە: نوێ', 'text', 'maxlength="14"'))}
      ${mediaField('s_mimg', 'وێنە', m.img, { maxW: 300, hint: 'ئەگەر وێنەت دانەنا، ئایکۆنی خوارەوە بەکاردێت.' })}
      ${field('ئایکۆن', iconGrid('ys_m_icon', A.iconCls(m.icon, 'fa-gamepad')))}
      ${field('کاتێک دەستی لێدەدرێت', seg('ys_m_mode', m.mode || 'iframe', MG_MODES))}
      <div data-show="ys_m_mode:iframe,redirect">${field('لینکی یاری', inp('ys_m_url', m.url, 'ludo.html یان https://...', 'text', 'dir="ltr"'), '«لە ناو ژوور» یارییەکە لە پەنجەرەیەک لەسەر ژوورەکە دەکاتەوە و یاریزان لە ژوورەکە دەرناچێت.')}</div>
      <div data-show="ys_m_mode:image_only">${field('نووسین', area('ys_m_text', m.text, 'زانیاری دەربارەی یارییەکە...'))}</div>
      ${field('دەرکەوتن', seg('ys_m_vis', A.visOf(m), VIS))}`;
    const foot = (id ? btn('سڕینەوە', 'delMg', { kind: 'dan', arg: id, icon: 'fa-trash' }) : '') + btn(id ? 'پاشەکەوت' : 'زیادکردن', 'saveMg', { kind: 'pri', cls: 'grow', arg: id });
    openSheet({ title: id ? 'دەستکاریی یاری' : 'یاریی نوێی ناو ژوور', body, foot });
  };
  ACT.saveMg = async (el) => {
    const id0 = el.dataset.arg;
    const old = id0 ? (cfg.room_minigames || {})[id0] || {} : {};
    const title = v('ys_m_title');
    if (!title) return bad('ys_m_title', 'ناوی یارییەکە بنووسە');
    const mode = segv('ys_m_mode');
    const url = mode === 'image_only' ? '' : v('ys_m_url');
    if (mode !== 'image_only' && !checkUrl('ys_m_url', url, true, false)) return;
    await busy(el, async () => {
      try {
        const img = await commitMedia('s_mimg', 'یاریی ژوور: ' + title);
        const vis = segv('ys_m_vis');
        await A.write('system_config/room_minigames/' + (id0 || uid('mg_')), clean({
          title, badge: v('ys_m_badge'), img, icon: pickv('ys_m_icon'), mode, url, text: mode === 'image_only' ? v('ys_m_text') : '',
          vis: vis === 'on' ? '' : vis, order: old.order != null ? old.order : (A.listOf(cfg.room_minigames).length + 1) * 10
        }));
      } catch (e) { await dropNew(['s_mimg']); throw e; }
      await releaseOld(['s_mimg']);
      A.log((id0 ? 'یاریی ناو ژووری گۆڕی: ' : 'یاریی نوێی ناو ژووری زیاد کرد: ') + title);
      S.sheet.dirty = false; closeSheet(); A.showToast(id0 ? 'پاشەکەوت کرا' : 'یارییەکە زیاد کرا');
    });
  };
  ACT.delMg = async (el) => {
    const id = el.dataset.arg;
    const m = (cfg.room_minigames || {})[id] || {};
    if (!(await ask({ title: 'سڕینەوەی یاری؟', text: `«${m.title || ''}» لە دەسکی یارییەکانی ژوور لادەبرێت.`, ok: 'سڕینەوە', danger: true }))) return;
    await busy(el, async () => {
      await A.write('system_config/room_minigames/' + id, null);
      if (m.img) await A.media.release(m.img);
      A.log('یاریی ناو ژووری سڕییەوە: ' + (m.title || id));
      S.sheet.dirty = false; closeSheet(); A.showToast('یارییەکە سڕایەوە');
    });
  };

  // ------------------------------------------------------------- radio ---
  const STATIONS = [['ڕادیۆی میوزیکی کوردی و جیهانی', 'https://stream.zeno.fm/f3wvbbqmdg8uv'], ['میوزیکی ئارام و لۆفای', 'https://streams.ilovemusic.de/iloveradio17.mp3']];
  VIEWS.radio = {
    title: 'ڕادیۆی ژوورەکان', icon: 'fa-radio', tint: '#c084fc',
    sub: () => { const r = cfg.radio_live || {}; return r.playing ? 'لێدەدرێت: ' + (r.title || '') : 'وەستاوە'; },
    render() {
      const r = cfg.radio_live || {};
      const tracks = A.listOf(cfg.radio_tracks);
      const now = r.playing
        ? `<div class="ys-stat" style="cursor:default"><span class="dot on"></span><span class="v">${esc(r.title || 'ڕادیۆ')}</span>${btn('وەستاندن', 'radioStop', { kind: 'dan', sm: true, icon: 'fa-stop' })}</div><div style="padding:4px 14px 14px">${range('ys_r_vol', 'بەرزیی دەنگ لە ژوورەکان', Math.round(N(r.volume, 0.7) * 100), 10, 100, 5, '%')}</div>`
        : `<div class="ys-stat" style="cursor:default"><span class="dot"></span><span class="v" style="color:var(--mute)">هیچ شتێک لێنادرێت</span></div>`;
      const row = (title, url, extra) => `<div class="ys-row" style="cursor:default"><span class="ic" style="--tint:#c084fc"><i class="fa-solid fa-music"></i></span><span class="tx"><b>${esc(title)}</b>${r.playing && r.url === url ? '<small style="color:var(--teal)">ئێستا لێدەدرێت</small>' : ''}</span>${btn('لێدان', 'radioPlay', { kind: 'ok', sm: true, icon: 'fa-play', attrs: `data-title="${esc(title)}" data-url="${esc(url)}"` })}${extra || ''}</div>`;
      return grp('ئێستا لە ژوورەکان', now, { pad: false })
        + grp('ڕادیۆی ئامادە', STATIONS.map(([t, u]) => row(t, u)).join(''), { pad: false })
        + grp('گۆرانییە پاشەکەوتکراوەکان', tracks.length ? tracks.map((t) => row(t.title || 'گۆرانی', t.url, btn('', 'radioDel', { kind: 'ghost', sm: true, icon: 'fa-trash', arg: t.id, attrs: 'aria-label="سڕینەوە"' }))).join('') : empty('fa-music', 'هیچ گۆرانییەک پاشەکەوت نەکراوە.'), { pad: false })
        + grp('زیادکردنی گۆرانی یان ڕادیۆ', `
            ${field('ناو', inp('ys_r_title', '', 'نموونە: گۆرانیی شاد'))}
            ${mediaField('v_audio', 'فایلی گۆرانی لە مۆبایلەکەت', '', { kind: 'audio', hint: 'MP3، لە 4.5MB کەمتر.' })}
            ${field('یان لینکی ڕادیۆ / MP3', inp('ys_r_url', '', 'https://...', 'url', 'dir="ltr"'))}
            ${btn('پاشەکەوت و لێدان لە ژوورەکان', 'radioAdd', { kind: 'pri', icon: 'fa-play', block: true })}`);
    },
    live() {
      const vol = byId('ys_r_vol');
      if (!vol || Math.abs(Number(vol.value) / 100 - N((cfg.radio_live || {}).volume, 0.7)) < 0.001) return;
      clearTimeout(S.volT);
      S.volT = setTimeout(() => { A.patch('system_config/radio_live', { volume: Number(vol.value) / 100 }).catch(() => {}); S.dirty = false; }, 350);
    }
  };
  ACT.radioPlay = async (b) => {
    await busy(b, async () => {
      await A.write('system_config/radio_live', { playing: true, title: b.dataset.title, url: b.dataset.url, volume: N((cfg.radio_live || {}).volume, 0.7), updatedAt: Date.now() });
      A.log('ڕادیۆی لێدا: ' + b.dataset.title);
      A.showToast('لە هەموو ژوورەکان لێدەدرێت');
      render();
    });
  };
  ACT.radioStop = async (b) => {
    await busy(b, async () => { await A.write('system_config/radio_live', { playing: false }); A.log('ڕادیۆی وەستاند'); A.showToast('ڕادیۆ وەستا'); render(); });
  };
  ACT.radioDel = async (b) => {
    const t = (cfg.radio_tracks || {})[b.dataset.arg] || {};
    if (!(await ask({ title: 'سڕینەوەی گۆرانی؟', text: `«${t.title || ''}» دەسڕێتەوە.`, ok: 'سڕینەوە', danger: true }))) return;
    await busy(b, async () => {
      if ((cfg.radio_live || {}).url === t.url) await A.write('system_config/radio_live', { playing: false });
      await A.write('system_config/radio_tracks/' + b.dataset.arg, null);
      if (t.url) await A.media.release(t.url);
      A.log('گۆرانیی سڕییەوە: ' + (t.title || ''));
      render();
    });
  };
  ACT.radioAdd = async (b) => {
    const title = v('ys_r_title') || 'گۆرانی';
    const url0 = v('ys_r_url');
    if (!mfShown('v_audio') && !url0) return A.showToast('گۆرانییەک هەڵبژێرە یان لینکێک بنووسە', true);
    if (url0 && !checkUrl('ys_r_url', url0, false, false)) return;
    await busy(b, async () => {
      let url;
      try {
        url = mfShown('v_audio') ? await commitMedia('v_audio', 'گۆرانی: ' + title) : url0;
        await A.write('system_config/radio_tracks/' + uid('trk_'), { title, url });
        await A.write('system_config/radio_live', { playing: true, title, url, volume: N((cfg.radio_live || {}).volume, 0.7), updatedAt: Date.now() });
      } catch (e) { await dropNew(['v_audio']); throw e; }
      if (MF.v_audio) { MF.v_audio.pending = ''; }
      A.log('گۆرانیی نوێی زیاد کرد: ' + title);
      S.dirty = false; A.showToast('گۆرانییەکە لە ژوورەکان لێدەدرێت'); render();
    });
  };

  // -------------------------------------------------------------- room ---
  VIEWS.room = {
    title: 'ناو ژوورەکان', icon: 'fa-image', tint: '#38bdf8', form: true,
    sub: () => 'وێنەی پشتەوە و پاککردنەوەی ژوورە چۆڵەکان',
    render() {
      const r = cfg.room_bg || {};
      return grp('وێنەی پشتەوەی هەموو ژوورە دەنگییەکان', `
          ${mediaField('v_rbg', '', r.imageUrl, { def: 'images.png/background.png', maxW: 1100 })}
          ${range('ys_rb_dim', 'تاریکیی سەر وێنە', Math.round(N(r.dimOpacity, 0.35) * 100), 0, 80, 1, '%')}
          ${field('شێوەی دانان', seg('ys_rb_fit', r.bgFit === 'fill' ? 'fill' : 'cover', [['cover', 'پڕکردنەوە بە دروستی'], ['fill', 'کێشان بە قەد شاشە']]))}`, { help: A.IS_ROOM ? 'گۆڕانکارییەکان یەکسەر لەم ژوورەدا دەبینیت.' : '' })
        + `<div class="ys-savebar">${btn('پاشەکەوت بۆ هەموو ژوورەکان', 'saveRoomBg', { kind: 'pri', icon: 'fa-check' })}${r.imageUrl ? btn('گەڕاندنەوە بۆ وێنەی ئاسایی', 'resetRoomBg', { kind: 'dan' }) : ''}</div>`
        + grp('پاککردنەوە', `<div style="font-size:13px;color:#c3cae6;line-height:1.8">ئەو ژوورانەی هیچ کەسیان تێدا نییە لە لیستەکە لادەبات (ژووری سەرەکی دەمێنێتەوە).</div>${btn('پاککردنەوەی ژوورە چۆڵەکان', 'cleanRooms', { kind: 'sec', icon: 'fa-broom', block: true })}`);
    },
    live() {
      const img = mfShown('v_rbg');
      if (img) preview('room_bg', { imageUrl: img, dimOpacity: Number(v('ys_rb_dim')) / 100, bgFit: segv('ys_rb_fit') });
    }
  };
  ACT.saveRoomBg = async (b) => {
    if (!mfShown('v_rbg')) return A.showToast('سەرەتا وێنەیەک هەڵبژێرە', true);
    await busy(b, async () => {
      try {
        const imageUrl = await commitMedia('v_rbg', 'وێنەی ناو ژوور');
        await A.write('system_config/room_bg', { imageUrl, dimOpacity: Number(v('ys_rb_dim')) / 100, bgFit: segv('ys_rb_fit'), updatedAt: Date.now() });
      } catch (e) { await dropNew(['v_rbg']); throw e; }
      await releaseOld(['v_rbg']);
      clearPreviews();
      A.log('وێنەی ناو ژوورەکانی گۆڕی');
      S.dirty = false; A.showToast('وێنەکە بۆ هەموو ژوورەکان دانرا'); render();
    });
  };
  ACT.resetRoomBg = async (b) => {
    if (!(await ask({ title: 'گەڕاندنەوەی وێنەی ژوور؟', text: 'ژوورەکان دەگەڕێنەوە سەر وێنەی ئاسایی.', ok: 'گەڕاندنەوە', danger: true }))) return;
    await busy(b, async () => {
      const old = (cfg.room_bg || {}).imageUrl;
      await A.write('system_config/room_bg', null);
      if (old) await A.media.release(old);
      clearPreviews();
      A.log('وێنەی ژوورەکانی گەڕاندەوە بۆ ئاسایی');
      S.dirty = false; A.showToast('گەڕایەوە بۆ وێنەی ئاسایی'); render();
    });
  };
  ACT.cleanRooms = async (b) => {
    if (!(await ask({ title: 'پاککردنەوەی ژوورە چۆڵەکان؟', text: 'هەموو ئەو ژوورانەی ئێستا کەسیان تێدا نییە دەسڕێنەوە. ئەمە ناگەڕێتەوە.', ok: 'پاککردنەوە', danger: true }))) return;
    await busy(b, async () => {
      const db = await A.whenDb();
      const snap = await db.ref('voice_rooms').once('value');
      const rooms = snap.val() || {};
      let n = 0;
      for (const [id, r] of Object.entries(rooms)) {
        const online = r && r.presence ? Object.keys(r.presence).length : 0;
        if (!online && id !== 'room_7701') { await db.ref('voice_rooms/' + id).remove(); n++; }
      }
      A.log(n + ' ژووری چۆڵی پاککردەوە');
      A.showToast(n ? `${n} ژووری چۆڵ پاککرانەوە` : 'هیچ ژوورێکی چۆڵ نەبوو');
    });
  };

  // ----------------------------------------------------------- players ---
  VIEWS.players = {
    title: 'یاریزانان', icon: 'fa-users', tint: '#34d399',
    sub: () => 'گەڕان، باڵانس، VIP و ڕاگرتنی هەژمار',
    render() {
      return grp('گەڕان بەدوای یاریزان', `
          <div style="display:flex;gap:8px">${inp('ys_p_q', S.pq || '', 'ناو، ID یان UID', 'search', 'enterkeyhint="search"')}${btn('', 'playerSearch', { kind: 'pri', icon: 'fa-magnifying-glass', attrs: 'aria-label="گەڕان" style="flex:0 0 52px;padding:0"' })}</div>`, { help: 'ناوی تەواو یان سەرەتای ناو، یان ژمارەی ID (لە پرۆفایلی یاریزان) بنووسە.' })
        + `<section class="ys-grp"><div class="ys-card" id="ysPlayerRes">${S.pres || empty('fa-magnifying-glass', 'ئەنجامی گەڕان لێرە دەردەکەوێت.')}</div></section>`
        + grp('باڵانسی خۆم — بۆ تاقیکردنەوە', `<div class="ys-two">${btn('+500,000 گۆڵد', 'selfGold', { kind: 'sec', icon: 'fa-coins' })}${btn('+10,000 ئەڵماس', 'selfDia', { kind: 'sec', icon: 'fa-gem' })}</div>`);
    }
  };
  async function findPlayers(q) {
    const db = await A.whenDb();
    const out = new Map();
    const add = (k, val) => { if (val && typeof val === 'object') out.set(k, val); };
    if (/^[A-Za-z0-9_-]{6,}$/.test(q)) { try { add(q, (await db.ref('players/' + q).once('value')).val()); } catch (e) {} }
    if (/^\d{3,}$/.test(q)) { try { (await db.ref('players').orderByChild('shortId').equalTo(q).limitToFirst(10).once('value')).forEach((c) => add(c.key, c.val())); } catch (e) {} }
    try {
      const s = await db.ref('players').orderByChild('name').startAt(q).endAt(q + '').limitToFirst(25).once('value');
      s.forEach((c) => add(c.key, c.val()));
    } catch (e) {}
    return Array.from(out.entries()).map(([k, p]) => Object.assign({ uid: k }, p));
  }
  function walletOf(p) { const w = p.wallet || {}; return { gold: N(w.gold, N(p.gold, 0)), diamonds: N(w.diamonds, N(p.diamonds, 0)) }; }
  ACT.playerSearch = async (b) => {
    const q = v('ys_p_q');
    S.pq = q;
    if (q.length < 2) return bad('ys_p_q', 'لانیکەم دوو پیت بنووسە');
    await busy(b, async () => {
      const list = await findPlayers(q);
      S.players = {};
      list.forEach((p) => { S.players[p.uid] = p; });
      S.pres = list.length ? list.map((p) => {
        const w = walletOf(p);
        return `<div class="ys-row" data-act="openPlayer" data-arg="${esc(p.uid)}"><img class="ys-th" style="border-radius:50%;width:46px;height:46px;flex-basis:46px" src="${esc(p.avatar || 'images.png/controller.png')}" onerror="this.src='images.png/controller.png'" alt=""><span class="tx"><b>${esc(p.name || 'یاریزان')}</b><small>ID: ${esc(p.shortId || p.uid.slice(0, 8))} • <i class="fa-solid fa-coins" style="color:#ffd000"></i> ${fmt(w.gold)} • <i class="fa-solid fa-gem" style="color:#38bdf8"></i> ${fmt(w.diamonds)}</small>${p.isVip || p.banned ? `<span class="chips">${p.isVip ? chip('VIP', 'gold') : ''}${p.banned ? chip('ڕاگیراوە', 'rose') : ''}</span>` : ''}</span><i class="fa-solid fa-chevron-left chev"></i></div>`;
      }).join('') : empty('fa-user-slash', 'هیچ یاریزانێک بەم ناو یان ID یە نەدۆزرایەوە.');
      const box = byId('ysPlayerRes');
      if (box) box.innerHTML = S.pres;
    });
  };
  ACT.openPlayer = (el) => {
    const id = el.dataset.arg;
    const p = (S.players || {})[id] || { uid: id };
    const body = `
      <div class="ys-ph"><img src="${esc(p.avatar || 'images.png/controller.png')}" onerror="this.src='images.png/controller.png'" alt=""><div style="min-width:0;flex:1"><b>${esc(p.name || 'یاریزان')}</b><small>ID: ${esc(p.shortId || '—')}</small><small>${esc(p.email || '')}</small><small style="direction:rtl">دوایین چوونەژوورەوە: ${esc(ago(p.lastLogin))}</small></div>${btn('', 'copyUid', { kind: 'sec', sm: true, icon: 'fa-copy', arg: id, attrs: 'aria-label="کۆپیکردنی UID"' })}</div>
      <div class="ys-bal"><div><small>گۆڵد</small><b id="ysPG">…</b></div><div><small>ئەڵماس</small><b id="ysPD">…</b></div></div>
      ${grp('گۆڕینی باڵانس', `
          ${field('جۆر', seg('ys_pl_cur', 'gold', [['gold', 'گۆڵد', 'fa-coins'], ['diamonds', 'ئەڵماس', 'fa-gem']]))}
          ${field('بڕ', inp('ys_pl_amt', '', '1000', 'number', 'min="1" inputmode="numeric"'))}
          <div class="ys-two">${btn('زیادکردن', 'plBal', { kind: 'ok', icon: 'fa-plus', arg: id + '|1' })}${btn('کەمکردنەوە', 'plBal', { kind: 'dan', icon: 'fa-minus', arg: id + '|-1' })}</div>`)}
      ${grp('بارودۆخی هەژمار', `
          ${sw('ys_pl_vip', p.isVip, 'نیشانەی VIP', 'ئەو دوگمانەی بۆ «تەنها VIP» دانراون بۆ ئەم یاریزانە دەردەکەون.')}
          ${sw('ys_pl_ban', p.banned, 'ڕاگرتنی هەژمار', 'یاریزانەکە ناتوانێت ئەپەکە بەکاربهێنێت.')}
          ${field('هۆکاری ڕاگرتن (بۆ یاریزان دەردەکەوێت)', inp('ys_pl_reason', p.banReason, 'نموونە: قسەی نەشیاو لە ژوور'))}
          ${btn('پاشەکەوتکردنی بارودۆخ', 'plFlags', { kind: 'pri', arg: id, block: true })}`)}`;
    let ref = null, cb = null;
    openSheet({
      title: 'یاریزان', body,
      onMount() {
        A.whenDb().then((db) => {
          ref = db.ref('players/' + id + '/wallet');
          cb = ref.on('value', (s) => { const w = s.val() || {}; const g = byId('ysPG'), d = byId('ysPD'); if (g) g.textContent = fmt(N(w.gold, N(p.gold, 0))); if (d) d.textContent = fmt(N(w.diamonds, N(p.diamonds, 0))); });
        });
      },
      onClose() { if (ref && cb) ref.off('value', cb); }
    });
  };
  ACT.copyUid = (b) => { try { navigator.clipboard.writeText(b.dataset.arg); A.showToast('UID کۆپی کرا'); } catch (e) { A.showToast(b.dataset.arg); } };
  ACT.plBal = async (b) => {
    const [id, sign] = b.dataset.arg.split('|');
    const amt = Math.floor(Number(v('ys_pl_amt')));
    if (!(amt > 0)) return bad('ys_pl_amt', 'بڕێکی دروست بنووسە');
    const cur = segv('ys_pl_cur');
    const delta = amt * Number(sign);
    const p = (S.players || {})[id] || {};
    const name = cur === 'gold' ? 'گۆڵد' : 'ئەڵماس';
    if (delta < 0 && !(await ask({ title: 'کەمکردنەوەی باڵانس؟', text: `${fmt(amt)} ${name} لە «${p.name || id}» کەم دەکرێتەوە.`, ok: 'کەمکردنەوە', danger: true }))) return;
    await busy(b, async () => {
      const db = await A.whenDb();
      let after = 0;
      await db.ref('players/' + id + '/wallet').transaction((w) => {
        w = w || {};
        const fb = walletOf(p);
        const base = N(w[cur], fb[cur]);
        after = Math.max(0, base + delta);
        w[cur] = after;
        if (w.gold == null) w.gold = fb.gold;
        if (w.diamonds == null) w.diamonds = fb.diamonds;
        w.updatedAt = Date.now();
        return w;
      });
      await db.ref('players/' + id + '/' + cur).set(after);
      A.log(`${delta > 0 ? 'زیادی کرد' : 'کەمی کردەوە'} ${fmt(amt)} ${name} بۆ ${p.name || id}`);
      A.showToast(`باڵانسی ${name}: ${fmt(after)}`);
      byId('ys_pl_amt').value = '';
    });
  };
  ACT.plFlags = async (b) => {
    const id = b.dataset.arg;
    const p = (S.players || {})[id] || {};
    const ban = ck('ys_pl_ban');
    if (ban && !p.banned && !(await ask({ title: 'ڕاگرتنی هەژمار؟', text: `«${p.name || id}» ناتوانێت ئەپەکە بەکاربهێنێت تا ڕاگرتنەکە لادەبەیت.`, ok: 'ڕاگرتن', danger: true }))) return;
    await busy(b, async () => {
      const db = await A.whenDb();
      await db.ref('players/' + id).update({ isVip: ck('ys_pl_vip'), banned: ban, banReason: ban ? v('ys_pl_reason') : null });
      Object.assign(p, { isVip: ck('ys_pl_vip'), banned: ban });
      A.log(`بارودۆخی ${p.name || id}: ${ban ? 'ڕاگیرا' : 'کراوە'}${ck('ys_pl_vip') ? '، VIP' : ''}`);
      if (S.sheet) S.sheet.dirty = false;
      A.showToast('بارودۆخی یاریزانەکە پاشەکەوت کرا');
    });
  };
  ACT.selfGold = () => { if (window.YariWallet && YariWallet.addGold) { YariWallet.addGold(500000); A.showToast('+500,000 گۆڵد زیاد کرا'); } };
  ACT.selfDia = () => { if (window.YariWallet && YariWallet.addDiamonds) { YariWallet.addDiamonds(10000); A.showToast('+10,000 ئەڵماس زیاد کرا'); } };

  // ---------------------------------------------------------- announce ---
  const DURS = [['3600000', '١ کاتژمێر'], ['86400000', '١ ڕۆژ'], ['259200000', '٣ ڕۆژ'], ['604800000', '٧ ڕۆژ']];
  const TONES = [['gold', 'ڕاگەیاندن', 'fa-bullhorn'], ['info', 'زانیاری', 'fa-circle-info'], ['gift', 'دیاری', 'fa-gift'], ['alert', 'گرنگ', 'fa-triangle-exclamation']];
  VIEWS.announce = {
    title: 'ڕاگەیاندن و پۆپ-ئەپ', icon: 'fa-bullhorn', tint: '#fbbf24', form: true,
    sub: () => { const a = cfg.announcement; return a && a.text && (!a.until || a.until > Date.now()) ? 'ڕاگەیاندنێک چالاکە' : 'پەیام بۆ هەموو یاریزانان'; },
    render() {
      const a = cfg.announcement;
      const on = a && a.text && (!a.until || a.until > Date.now());
      const s = cfg.system_state || {};
      return grp('ڕاگەیاندنی سەرەوەی شاشە', `
          ${on ? `<div class="ys-alert sky" style="margin:0"><i class="fa-solid fa-bullhorn lead"></i><div class="tx"><b>${esc(a.text)}</b><br><small style="color:var(--mute)">${esc(until(a.until))}</small></div>${btn('لابردن', 'annOff', { kind: 'dan', sm: true })}</div>` : ''}
          ${field('پەیام', area('ys_a_text', '', 'نموونە: ئەمشەو کاتژمێر ٩ پاڵەوانێتیی لودۆ دەست پێدەکات!'))}
          ${linkField('ys_a_link', 'کاتێک دەستی لێدەدرێت بچێتە', '', { optional: 'هیچ شوێنێک' })}
          ${field('شێوە', seg('ys_a_tone', 'gold', TONES))}
          ${field('ماوە', seg('ys_a_dur', '86400000', DURS))}
          ${btn(on ? 'ناردنی ڕاگەیاندنی نوێ (جێگەی ئەوەی ئێستا دەگرێتەوە)' : 'ناردن بۆ هەموو یاریزانان', 'annSend', { kind: 'pri', icon: 'fa-paper-plane', block: true })}`, { help: 'هەر یاریزانێک یەکجار دەیبینێت، لە سەرەوەی هەموو پەڕەکان.' })
        + grp('پەنجەرەی ڕیکلام (پۆپ-ئەپ)', `
          ${sw('ys_pp_on', s.popupActive, 'چالاکە', 'لە کاتی کردنەوەی ئەپ پیشان دەدرێت')}
          ${field('ناونیشان', inp('ys_pp_title', s.popupTitle, 'نموونە: ئۆفەری هەفتە'))}
          ${mediaField('v_pp', 'وێنە', s.popupImg, { maxW: 900 })}
          ${field('نووسین', area('ys_pp_text', s.popupText, 'ئارەزوومەندانە'))}
          <div class="ys-two">${field('نووسینی دوگمە', inp('ys_pp_btn', s.popupBtn, 'بینین'))}${linkField('ys_pp_url', 'دوگمەکە بچێتە', s.popupUrl || '', { optional: 'هیچ — تەنها دابخرێت' })}</div>
          ${field('لە کوێ', seg('ys_pp_pages', s.popupPages || 'home', [['home', 'تەنها پەڕەی سەرەکی'], ['app', 'پەڕەکانی ئەپ'], ['all', 'هەموو شوێنێک']]))}
          ${field('چەند جار', seg('ys_pp_freq', s.popupFreq || 'session', [['session', 'هەر جارێک ئەپ دەکرێتەوە'], ['once', 'تەنها یەکجار'], ['always', 'هەموو جارێک']]))}`)
        + `<div class="ys-savebar">${btn('پاشەکەوتکردنی پۆپ-ئەپ', 'savePopup', { kind: 'pri', icon: 'fa-check' })}${btn('بینینی نموونە', 'previewPopup', { kind: 'sec', icon: 'fa-eye' })}</div>`;
    }
  };
  ACT.annSend = async (b) => {
    const text = v('ys_a_text');
    if (!text) return bad('ys_a_text', 'پەیامەکە بنووسە');
    const link = linkv('ys_a_link');
    if (!checkUrl('ys_a_link', link, false, false)) return;
    await busy(b, async () => {
      const now = Date.now();
      await A.write('system_config/announcement', clean({ id: 'a' + now.toString(36), text, link, tone: segv('ys_a_tone'), until: now + Number(segv('ys_a_dur')), ts: now, by: A.adminEmail() }));
      A.log('ڕاگەیاندنی نارد: ' + text.slice(0, 60));
      S.dirty = false; A.showToast('ڕاگەیاندنەکە نێردرا بۆ هەمووان'); render();
    });
  };
  ACT.annOff = async (b) => { await busy(b, async () => { await A.write('system_config/announcement', null); A.log('ڕاگەیاندنی لابرد'); A.showToast('ڕاگەیاندنەکە لابرا'); render(); }); };
  function popupForm() {
    return { popupActive: ck('ys_pp_on'), popupTitle: v('ys_pp_title'), popupText: v('ys_pp_text'), popupBtn: v('ys_pp_btn'), popupUrl: linkv('ys_pp_url'), popupPages: segv('ys_pp_pages'), popupFreq: segv('ys_pp_freq') };
  }
  ACT.previewPopup = () => { const f = popupForm(); A.openPoster({ title: f.popupTitle, img: mfShown('v_pp'), text: f.popupText, btnText: f.popupBtn }); };
  ACT.savePopup = async (b) => {
    const f = popupForm();
    if (f.popupActive && !f.popupTitle && !mfShown('v_pp')) return A.showToast('ناونیشان یان وێنەیەک بۆ پۆپ-ئەپەکە دابنێ', true);
    if (!checkUrl('ys_pp_url', f.popupUrl, false, false)) return;
    await busy(b, async () => {
      try {
        const popupImg = await commitMedia('v_pp', 'پۆپ-ئەپ');
        const data = Object.assign(f, { popupImg, updatedAt: Date.now() });
        Object.keys(data).forEach((k) => { if (data[k] === '') data[k] = null; });
        await A.patch('system_config/system_state', data);
      } catch (e) { await dropNew(['v_pp']); throw e; }
      await releaseOld(['v_pp']);
      A.log('پۆپ-ئەپی ' + (f.popupActive ? 'چالاک کرد' : 'ناچالاک کرد'));
      S.dirty = false; A.showToast('پۆپ-ئەپ پاشەکەوت کرا'); render();
    });
  };

  // ------------------------------------------------------- maintenance ---
  VIEWS.maintenance = {
    title: 'دۆخی چاکسازی', icon: 'fa-screwdriver-wrench', tint: '#f87171', form: true,
    sub: () => ((cfg.system_state || {}).maintenance ? 'ئەپەکە داخراوە' : 'ئەپەکە کراوەیە'),
    render() {
      const s = cfg.system_state || {};
      return `<div class="ys-alert ${s.maintenance ? 'rose' : 'sky'}"><i class="fa-solid ${s.maintenance ? 'fa-lock' : 'fa-lock-open'} lead"></i><div class="tx"><b>${s.maintenance ? 'ئەپەکە ئێستا داخراوە' : 'ئەپەکە ئێستا کراوەیە بۆ هەمووان'}</b><br><small style="color:var(--mute)">تۆ و بەڕێوەبەرەکەی تر هەمیشە دەتوانن ئەپەکە ببینن و تاقیی بکەنەوە.</small></div></div>`
        + grp('داخستنی کاتی بۆ نوێکردنەوە', `
          ${sw('ys_mt_on', s.maintenance, 'داخستنی ئەپ', 'یاریزانان تەنها پەیامی خوارەوە دەبینن')}
          ${field('پەیام بۆ یاریزانان', area('ys_mt_msg', s.maintenanceMsg, 'خەریکی زیادکردنی شتی نوێین، بەم زووانە دەگەڕێینەوە.'))}`)
        + `<div class="ys-savebar">${btn('پاشەکەوت', 'saveMaint', { kind: 'pri', icon: 'fa-check' })}</div>`;
    }
  };
  ACT.saveMaint = async (b) => {
    const on = ck('ys_mt_on');
    const was = !!(cfg.system_state || {}).maintenance;
    if (on && !was && !(await ask({ title: 'داخستنی ئەپ؟', text: 'هەموو یاریزانان لە یارییەکان و ژوورەکان دەردەکرێن و پەیامی چاکسازی دەبینن.', ok: 'داخستن', danger: true }))) return;
    await busy(b, async () => {
      await A.patch('system_config/system_state', { maintenance: on, maintenanceMsg: v('ys_mt_msg') || null });
      A.log(on ? 'ئەپەکەی داخست بۆ چاکسازی' : 'ئەپەکەی کردەوە');
      S.dirty = false; A.showToast(on ? 'ئەپەکە داخرا بۆ چاکسازی' : 'ئەپەکە کراوەیە'); render();
    });
  };

  // -------------------------------------------------------------- live ---
  function pageName(key) { const p = A.PAGES.find((x) => x.url.replace(/[^a-zA-Z0-9]/g, '_') === key); return p ? p.name : key; }
  VIEWS.live = {
    title: 'دەستکاری لەسەر پەڕە', icon: 'fa-pen-to-square', tint: '#22d3ee',
    sub: () => { let n = 0; Object.values(cfg.live_edits || {}).forEach((p) => { n += Object.keys(p || {}).length; }); return n ? `${n} گۆڕانکاری` : 'گۆڕینی نووسین و وێنە ڕاستەوخۆ'; },
    render() {
      const le = cfg.live_edits || {}, pos = cfg.button_positions || {};
      const edits = [];
      Object.keys(le).forEach((pg) => Object.keys(le[pg] || {}).forEach((k) => edits.push([pg, k, le[pg][k]])));
      const rows = edits.map(([pg, k, e]) => `<div class="ys-row" style="cursor:default">${e.type === 'img' ? thumb(e.src, '') : '<span class="ys-th-i"><i class="fa-solid fa-font"></i></span>'}<span class="tx"><b>${esc(e.type === 'img' ? 'وێنە' : (e.text || ''))}</b><small>${esc(pageName(pg))}</small></span>${btn('', 'delEdit', { kind: 'ghost', sm: true, icon: 'fa-trash', arg: pg + '|' + k, attrs: 'aria-label="سڕینەوە"' })}</div>`).join('');
      const posRows = Object.keys(pos).filter((pg) => pos[pg] && Object.keys(pos[pg]).length).map((pg) => `<div class="ys-row" style="cursor:default"><span class="ic" style="--tint:#2dd4bf"><i class="fa-solid fa-up-down-left-right"></i></span><span class="tx"><b>${esc(pageName(pg))}</b><small>${Object.keys(pos[pg]).length} دوگمە جووڵێنراون</small></span>${btn('ڕیسێت', 'resetPos', { kind: 'dan', sm: true, arg: pg })}</div>`).join('');
      return `<section class="ys-grp"><div class="ys-quick" style="grid-template-columns:1fr 1fr">
          <button type="button" data-act="liveEdit" style="--tint:#22d3ee"><i class="fa-solid fa-pen-to-square"></i><b>گۆڕینی نووسین و وێنە</b><small>دەست لە هەر نووسین یان وێنەیەکی ئەم پەڕەیە بدە</small></button>
          <button type="button" data-act="dragMode" style="--tint:#2dd4bf"><i class="fa-solid fa-up-down-left-right"></i><b>جووڵاندنی دوگمەکان</b><small>شوێنی دوگمەکانی ئەم پەڕەیە بگۆڕە</small></button>
        </div><p class="ys-help">ئەم دوو کارە لەسەر ئەو پەڕەیە دەکرێن کە ئێستا لێیت (${esc(pageName(A.PAGE_KEY))}).</p></section>`
        + grp('گۆڕانکارییەکان', rows || empty('fa-pen', 'هیچ گۆڕانکارییەکی ڕاستەوخۆ نییە.'), { pad: false, help: edits.length ? 'ئەگەر شتێک بە هەڵە گۆڕدرا، لێرە بیسڕەوە تا بگەڕێتەوە بۆ دۆخی پێشوو.' : '' })
        + grp('شوێنی دوگمە جووڵێنراوەکان', posRows || empty('fa-up-down-left-right', 'هیچ دوگمەیەک نەجووڵێنراوە.'), { pad: false })
        + (edits.length ? btn('سڕینەوەی هەموو گۆڕانکارییە ڕاستەوخۆکان', 'delAllEdits', { kind: 'dan', block: true, icon: 'fa-trash' }) : '');
    }
  };
  ACT.delEdit = async (b) => {
    const [pg, k] = b.dataset.arg.split('|');
    const e = ((cfg.live_edits || {})[pg] || {})[k] || {};
    await busy(b, async () => {
      await A.write(`system_config/live_edits/${pg}/${k}`, null);
      if (e.src) await A.media.release(e.src);
      A.log('گۆڕانکارییەکی ڕاستەوخۆی سڕییەوە لە ' + pageName(pg));
      A.showToast('سڕایەوە — دەگەڕێتەوە بۆ دۆخی پێشوو'); render();
    });
  };
  ACT.delAllEdits = async (b) => {
    if (!(await ask({ title: 'سڕینەوەی هەموو گۆڕانکارییەکان؟', text: 'هەموو ئەو نووسین و وێنانەی ڕاستەوخۆ گۆڕدراون دەگەڕێنەوە بۆ دۆخی سەرەتایی.', ok: 'سڕینەوەی هەموو', danger: true }))) return;
    await busy(b, async () => {
      const le = cfg.live_edits || {};
      const refs = [];
      Object.values(le).forEach((p) => Object.values(p || {}).forEach((e) => { if (e && e.src) refs.push(e.src); }));
      await A.write('system_config/live_edits', null);
      for (const r of refs) await A.media.release(r);
      A.log('هەموو گۆڕانکارییە ڕاستەوخۆکانی سڕییەوە');
      A.showToast('هەموو گۆڕانکارییەکان سڕانەوە'); render();
    });
  };
  ACT.resetPos = async (b) => {
    await busy(b, async () => {
      await A.write('system_config/button_positions/' + b.dataset.arg, null);
      A.log('شوێنی دوگمەکانی ڕیسێت کرد لە ' + pageName(b.dataset.arg));
      A.showToast('دوگمەکان گەڕانەوە شوێنی خۆیان');
      if (b.dataset.arg === A.PAGE_KEY) setTimeout(() => location.reload(), 600); else render();
    });
  };

  // ----------------------------------------------------------- storage ---
  const NODE_NAMES = { game_cards: 'کارتی یاری', extra_games: 'کارتی زیادکراو', hero: 'بانەر', theme: 'وێنەی پشتەوەی ئەپ', custom_buttons: 'دوگمە', room_minigames: 'یاریی ژوور', extra_gifts: 'دیاری', room_bg: 'وێنەی ناو ژوور', radio_tracks: 'گۆرانی', radio_live: 'ڕادیۆ', system_state: 'پۆپ-ئەپ', live_edits: 'دەستکاریی پەڕە' };
  function findInline() {
    const out = [];
    const walk = (o, path) => {
      if (typeof o === 'string') { if (o.length > 2000 && o.indexOf('data:') === 0) out.push({ path, size: Math.round(o.length * 0.75), data: o }); return; }
      if (o && typeof o === 'object') Object.keys(o).forEach((k) => walk(o[k], path ? path + '/' + k : k));
    };
    ['game_cards', 'extra_games', 'hero', 'theme', 'custom_buttons', 'room_minigames', 'extra_gifts', 'room_bg', 'radio_tracks', 'radio_live', 'system_state', 'live_edits'].forEach((n) => walk(cfg[n], n));
    return out;
  }
  VIEWS.storage = {
    title: 'فایلەکانی سێرڤەر', icon: 'fa-database', tint: '#94a3b8',
    sub: () => 'وێنە و ڤیدیۆکان، پاککردنەوە و خێرایی',
    render() {
      const inline = findInline();
      const c = cfg.cdn_config || {};
      setTimeout(loadMediaStats, 0);
      return grp('بەکارهێنان', `<div id="ysMediaStats">${empty('fa-spinner fa-spin', 'دەژمێردرێت...')}</div>`, { help: 'هەر وێنە یان ڤیدیۆیەک یەکجار دەگاتە مۆبایلی هەر یاریزانێک و لەوێ هەڵدەگیرێت، بۆیە پەڕەکان خێرا دەکرێنەوە. کاتێک وێنەیەک دەگۆڕیت یان دەیسڕیتەوە، فایلە کۆنەکە خۆکارانە لە سێرڤەر دەسڕێتەوە.' })
        + (inline.length ? grp('فایلی شێوازی کۆن', `<div style="font-size:13px;line-height:1.8;color:#c3cae6">${inline.length} فایل (${sizeHtml(inline.reduce((s, x) => s + x.size, 0))}) لە ناو ڕێکخستنەکان هەڵگیراون. ئەمانە لە هەر کردنەوەیەکی پەڕەدا دووبارە دادەبەزن و ئەپەکە خاو دەکەن.</div>${btn('گواستنەوەیان بۆ شێوازی نوێ', 'migrateInline', { kind: 'pri', icon: 'fa-bolt', block: true })}`) : '')
        + grp('خێرایی زیاتر بە CDN (پێشکەوتوو)', `
            ${field('Cloudinary Cloud Name', inp('ys_cdn_name', c.cloudName, 'my-cloud', 'text', 'dir="ltr"'))}
            ${field('Unsigned Upload Preset', inp('ys_cdn_preset', c.uploadPreset, 'yarikurdi_unsigned', 'text', 'dir="ltr"'))}
            ${btn('پاشەکەوت', 'saveCdn', { kind: 'sec', block: true })}`, { help: 'پێویست نییە. ئەگەر دایبنێیت، فایلە نوێکان دەچنە Cloudinary. تێبینی: فایلە کۆنەکانی Cloudinary خۆکارانە ناسڕێنەوە.' });
    }
  };
  async function loadMediaStats() {
    const box = byId('ysMediaStats');
    if (!box) return;
    try {
      await A.whenLoaded();
      const db = await A.whenDb();
      const meta = (await db.ref('system_media_meta').once('value')).val() || {};
      const ids = Object.keys(meta);
      const total = ids.reduce((s, k) => s + N(meta[k].s, 0), 0);
      const unused = ids.filter((k) => A.refCount('ykm:' + k) === 0);
      const unusedSize = unused.reduce((s, k) => s + N(meta[k].s, 0), 0);
      S.unused = unused;
      const pct = Math.min(100, (total / (1024 * 1048576)) * 100);
      const list = ids.sort((a, b) => N(meta[b].ts, 0) - N(meta[a].ts, 0)).slice(0, 40).map((k) => {
        const m = meta[k], used = !unused.includes(k);
        const icon = /^video/.test(m.t) ? 'fa-film' : /^audio/.test(m.t) ? 'fa-music' : '';
        return `<div class="ys-row" style="cursor:default">${icon ? `<span class="ys-th-i"><i class="fa-solid ${icon}"></i></span>` : thumb('ykm:' + k, '')}<span class="tx"><b>${esc(m.n || 'فایل')}</b><small>${sizeHtml(m.s)} • ${esc(ago(m.ts))}</small></span>${used ? chip('بەکاردێت', 'teal') : chip('بەکارنایەت', '')}</div>`;
      }).join('');
      box.innerHTML = `<div style="padding:14px;display:flex;flex-direction:column;gap:10px"><div class="ys-kv"><span>${ids.length} فایل</span><b>${sizeHtml(total)} لە <bdi dir="ltr">1 GB</bdi></b></div><div class="ys-meter"><span style="width:${Math.max(1, pct).toFixed(1)}%"></span></div>${unused.length ? `<div class="ys-kv"><span>${unused.length} فایلی بەکارنەهاتوو</span><b>${sizeHtml(unusedSize)}</b></div>${btn('سڕینەوەی فایلە بەکارنەهاتووەکان', 'cleanMedia', { kind: 'dan', icon: 'fa-broom', block: true })}` : ''}</div>${list}`;
      hydrate(box);
    } catch (e) { box.innerHTML = empty('fa-triangle-exclamation', errMsg(e)); }
  }
  ACT.cleanMedia = async (b) => {
    const ids = (S.unused || []).slice();
    if (!ids.length) return;
    if (!(await ask({ title: 'سڕینەوەی فایلە بەکارنەهاتووەکان؟', text: `${ids.length} فایل کە لە هیچ شوێنێکی ئەپ بەکارنایەن بۆ هەمیشە دەسڕێنەوە.`, ok: 'سڕینەوە', danger: true }))) return;
    await busy(b, async () => {
      let n = 0;
      for (const id of ids) if (await A.media.release('ykm:' + id)) n++;
      A.log(n + ' فایلی بەکارنەهاتووی سڕییەوە');
      A.showToast(n + ' فایل سڕانەوە'); render();
    });
  };
  ACT.migrateInline = async (b) => {
    const list = findInline();
    if (!list.length) return;
    await busy(b, async () => {
      let n = 0;
      for (const it of list) {
        b.querySelector('span:last-child').textContent = `${n + 1} لە ${list.length}...`;
        const ref = await A.media.put(it.data, (NODE_NAMES[it.path.split('/')[0]] || 'فایل') + (it.path.split('/')[1] && it.path.split('/')[0] !== 'hero' && it.path.split('/')[0] !== 'theme' ? ': ' + it.path.split('/')[1] : ''));
        await A.write('system_config/' + it.path, ref);
        n++;
      }
      A.log(n + ' فایلی گواستەوە بۆ شێوازی نوێ');
      A.showToast(`${n} فایل گوازرانەوە — پەڕەکان ئێستا خێراترن`); render();
    });
  };
  ACT.saveCdn = async (b) => {
    await busy(b, async () => {
      const c = clean({ cloudName: v('ys_cdn_name'), uploadPreset: v('ys_cdn_preset') });
      await A.write('system_config/cdn_config', Object.keys(c).length ? c : null);
      A.log('ڕێکخستنی CDNـی گۆڕی');
      A.showToast('پاشەکەوت کرا');
    });
  };

  // ------------------------------------------------------------ backup ---
  const BACKUP_NODES = ['game_cards', 'extra_games', 'hero', 'theme', 'layout', 'custom_buttons', 'room_minigames', 'extra_gifts', 'gift_stage', 'room_bg', 'radio_tracks', 'system_state', 'announcement', 'live_edits', 'button_positions', 'cdn_config'];
  VIEWS.backup = {
    title: 'پاشەکەوت و گەڕاندنەوە', icon: 'fa-box-archive', tint: '#a3e635',
    sub: () => 'کۆپییەک لە هەموو ڕێکخستنەکان',
    render() {
      return grp('داگرتنی کۆپی', `<div style="font-size:13px;line-height:1.8;color:#c3cae6">کۆپییەک لە هەموو کارت، دوگمە، دیاری، ڕەنگ و ڕێکخستنەکان وەک فایلێک دادەگریت. پێش گۆڕانکاریی گەورە، کۆپییەک بگرە.</div>${sw('ys_bk_media', false, 'لەگەڵ وێنە و ڤیدیۆکان', 'فایلەکە گەورەتر دەبێت بەڵام بە تەواوی دەگەڕێتەوە')}${btn('داگرتنی کۆپی', 'exportCfg', { kind: 'pri', icon: 'fa-download', block: true })}`)
        + grp('گەڕاندنەوە لە کۆپی', `<div style="font-size:13px;line-height:1.8;color:#c3cae6">ڕێکخستنەکانی ئێستا دەبنە ئەوەی ناو فایلەکە. یاریزانان و باڵانسەکانیان دەستکاری ناکرێن.</div><label class="ys-btn sec block"><i class="fa-solid fa-upload"></i><span>هەڵبژاردنی فایلی کۆپی</span><input type="file" accept="application/json,.json" id="ys_bk_file" style="display:none"></label>`);
    }
  };
  ACT.exportCfg = async (b) => {
    await busy(b, async () => {
      await A.whenLoaded();
      const data = { app: 'yarikurdi-admin', v: 2, at: Date.now(), by: A.adminEmail(), config: {} };
      BACKUP_NODES.forEach((n) => { if (cfg[n] != null) data.config[n] = cfg[n]; });
      if (ck('ys_bk_media')) {
        const db = await A.whenDb();
        data.media = (await db.ref('system_media').once('value')).val() || {};
      }
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const a = document.createElement('a');
      const d = new Date();
      a.href = URL.createObjectURL(blob);
      a.download = `yarikurdi-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      A.log('کۆپیی ڕێکخستنەکانی داگرت');
      A.showToast('کۆپییەکە داگیرا');
    });
  };
  async function importCfg(file) {
    let data;
    try { data = JSON.parse(await file.text()); } catch (e) { return A.showToast('ئەم فایلە کۆپیی یاری کوردی نییە', true); }
    if (!data || data.app !== 'yarikurdi-admin' || !data.config) return A.showToast('ئەم فایلە کۆپیی یاری کوردی نییە', true);
    const when = new Date(data.at || 0);
    if (!(await ask({ title: 'گەڕاندنەوە لەم کۆپییە؟', text: `کۆپیی ${when.getFullYear()}/${when.getMonth() + 1}/${when.getDate()}${data.by ? ' (' + data.by + ')' : ''}.\nڕێکخستنەکانی ئێستا جێگەیان دەگیرێتەوە.`, ok: 'گەڕاندنەوە', danger: true }))) return;
    try {
      const db = await A.whenDb();
      if (data.media && typeof data.media === 'object') {
        for (const [mid, rec] of Object.entries(data.media)) {
          if (!rec || !rec.d || !/^[\w-]+$/.test(mid)) continue;
          await db.ref('system_media/' + mid).set(rec);
          await db.ref('system_media_meta/' + mid).set({ t: rec.t || '', s: rec.s || 0, n: rec.n || '', ts: rec.ts || Date.now() });
        }
      }
      for (const n of BACKUP_NODES) await A.write('system_config/' + n, data.config[n] != null ? data.config[n] : null);
      A.log('ڕێکخستنەکانی گەڕاندەوە لە کۆپی');
      A.showToast('ڕێکخستنەکان گەڕانەوە');
      render();
    } catch (e) { A.showToast(errMsg(e), true); }
  }

  // --------------------------------------------------------------- log ---
  VIEWS.log = {
    title: 'تۆماری گۆڕانکارییەکان', icon: 'fa-clock-rotate-left', tint: '#cbd5e1',
    sub: () => 'کێ چی گۆڕی و کەی',
    render() {
      setTimeout(async () => {
        const box = byId('ysLog');
        if (!box) return;
        try {
          const db = await A.whenDb();
          const s = await db.ref('admin_log').limitToLast(80).once('value');
          const items = [];
          s.forEach((c) => { items.push(c.val()); });
          items.reverse();
          box.innerHTML = items.length ? items.map((x) => `<div class="ys-row" style="cursor:default"><span class="ic" style="--tint:#cbd5e1"><i class="fa-solid fa-user-shield"></i></span><span class="tx"><b style="white-space:normal">${esc(x.a || '')}</b><small>${esc(String(x.by || '').split('@')[0])} • ${esc(ago(x.ts))}</small></span></div>`).join('') : empty('fa-clock-rotate-left', 'هێشتا هیچ شتێک تۆمار نەکراوە.');
        } catch (e) { box.innerHTML = empty('fa-triangle-exclamation', errMsg(e)); }
      }, 0);
      return grp('دوایین ٨٠ گۆڕانکاری', `<div id="ysLog">${empty('fa-spinner fa-spin', 'بار دەکرێت...')}</div>`, { pad: false });
    }
  };

  // ============================================================ render ===
  function ensureRoot() {
    if (S.root) return;
    if (!document.getElementById('ysCss')) {
      const st = document.createElement('style');
      st.id = 'ysCss';
      st.textContent = STUDIO_CSS;
      document.head.appendChild(st);
    }
    const r = document.createElement('div');
    r.id = 'ykStudio';
    r.className = 'ys-scope';
    r.setAttribute('role', 'dialog');
    r.setAttribute('aria-label', 'پانێڵی بەڕێوەبەر');
    r.innerHTML = `
      <header class="ys-top">
        <button type="button" class="ys-ib ys-back" data-act="back" aria-label="گەڕانەوە"><i class="fa-solid fa-arrow-right"></i></button>
        <span class="ys-mark">${sunSvg(30)}</span>
        <div class="ys-ttl"><b id="ysTitle"></b><small id="ysSub"></small></div>
        <span class="ys-live" id="ysLive" title="پەیوەندی بە سێرڤەرەوە"></span>
        <button type="button" class="ys-ib" data-act="peek" aria-label="بینینی پەڕەکە" title="بینینی پەڕەکە"><i class="fa-regular fa-eye"></i></button>
        <button type="button" class="ys-ib" data-act="close" aria-label="داخستن" title="داخستن"><i class="fa-solid fa-xmark"></i></button>
      </header>
      <div class="ys-body"><nav class="ys-side" id="ysSide" aria-label="بەشەکان"></nav><main class="ys-view" id="ysView"></main></div>`;
    document.body.appendChild(r);
    S.root = r;
    r.addEventListener('click', onClick);
    r.addEventListener('input', onInput);
    r.addEventListener('change', onChange);
    r.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'ys_p_q') { e.preventDefault(); const b = r.querySelector('[data-act="playerSearch"]'); if (b) b.click(); } });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !S.root || S.root.style.display === 'none' || document.querySelector('.ys-dlg-wrap')) return;
      if (S.sheet) tryCloseSheet(); else close();
    });
    A.whenDb().then((db) => db.ref('.info/connected').on('value', (s) => { const d = byId('ysLive'); if (d) { d.classList.toggle('on', s.val() === true); d.title = s.val() ? 'پەیوەستە بە سێرڤەر' : 'پەیوەندی نییە'; } })).catch(() => {});
    A.onChange(() => scheduleRender());
  }

  function scheduleRender() {
    clearTimeout(S.renderT);
    S.renderT = setTimeout(() => {
      if (!S.root || S.root.style.display === 'none') return;
      renderSide();
      // فۆڕمێک کە دەستکاری دەکرێت هەرگیز لە ناکاو نوێ ناکرێتەوە
      if (!S.sheet && !S.dirty) render(true);
    }, 90);
  }

  function renderSide() {
    const side = byId('ysSide');
    if (side) side.innerHTML = `<button type="button" class="ys-row${S.view === 'home' ? ' on' : ''}" data-act="go" data-arg="home" style="border:1px solid var(--line);border-radius:14px;margin-bottom:16px;background:var(--panel)"><span class="ic" style="--tint:#f6b73c">${sunSvg(20)}</span><span class="tx"><b>سەرەتا</b><small>بارودۆخ و کاری خێرا</small></span></button>` + navHtml(S.view);
  }

  function render(keepScroll) {
    const V = VIEWS[S.view] || VIEWS.home;
    const view = byId('ysView');
    const top = keepScroll ? view.scrollTop : 0;
    Object.keys(MF).forEach((k) => { if (k.indexOf('v_') === 0) delete MF[k]; });
    byId('ysTitle').textContent = V.title;
    byId('ysSub').textContent = S.view === 'home' ? 'یاری کوردی' : (V.sub ? V.sub() : '');
    S.root.querySelector('.ys-back').style.display = S.view === 'home' ? 'none' : '';
    view.innerHTML = V.render();
    Object.keys(MF).forEach((k) => { if (k.indexOf('v_') === 0) paintMedia(k, view); });
    applyShows(view);
    hydrate(view);
    view.scrollTop = top;
    renderSide();
  }

  async function go(view) {
    if (!VIEWS[view]) view = 'home';
    if (S.dirty && view !== S.view && !(await ask({ title: 'گۆڕانکارییەکان پاشەکەوت نەکراون', text: 'ئەگەر بڕۆیت، ئەو گۆڕانکارییانەی کردووتن ون دەبن.', ok: 'ڕۆیشتن بێ پاشەکەوت', danger: true }))) return;
    S.dirty = false;
    clearPreviews();
    S.view = view;
    render();
  }

  // ============================================================ events ===
  async function onClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el || !S.root.contains(el)) return;
    const act = el.dataset.act;
    if (act === 'seg') {
      const segEl = el.closest('.ys-seg');
      if (segEl.hasAttribute('data-multi')) el.classList.toggle('on');
      else { segEl.querySelectorAll('button').forEach((b) => b.classList.remove('on')); el.classList.add('on'); }
      applyShows(el.closest('.ys-sheet') || byId('ysView'));
      markDirty(el); liveUpdate(el);
      return;
    }
    if (act === 'swatch' || act === 'icon') {
      el.parentElement.querySelectorAll('button').forEach((b) => b.classList.remove('on'));
      el.classList.add('on');
      markDirty(el); liveUpdate(el);
      return;
    }
    if (act === 'go') return go(el.dataset.arg);
    if (act === 'back') return go('home');
    if (act === 'close') return close();
    if (act === 'peek') return peek();
    if (act === 'sheetClose') return tryCloseSheet();
    if (act === 'mfClear') return clearMedia(el.dataset.arg);
    if (act === 'liveEdit') return startLiveEdit();
    if (act === 'dragMode') return startDrag();
    if (ACT[act]) {
      try { await ACT[act](el, e); } catch (err) { A.showToast(errMsg(err), true); }
    }
  }
  function onInput(e) {
    const t = e.target;
    if (t.type === 'range') { const o = byId(t.id + '_o'); if (o) o.textContent = t.value + (t.dataset.unit || ''); }
    if (t.type === 'color') { const tt = byId(t.id + '_t'); if (tt) tt.value = t.value; }
    if (/_t$/.test(t.id) && byId(t.id.slice(0, -2)) && byId(t.id.slice(0, -2)).type === 'color' && /^#[0-9a-f]{6}$/i.test(t.value)) byId(t.id.slice(0, -2)).value = t.value;
    if (t.id === 'ys_p_q' || t.id === 'ys_bk_file') return;
    markDirty(t); liveUpdate(t);
  }
  function onChange(e) {
    const t = e.target;
    if (t.hasAttribute('data-mfpick')) return pickMedia(t.getAttribute('data-mfpick'), t.files && t.files[0], t);
    if (t.id === 'ys_bk_file') { const f = t.files && t.files[0]; t.value = ''; if (f) importCfg(f); return; }
    if (t.hasAttribute('data-link')) {
      const u = byId(t.getAttribute('data-link') + '_u');
      if (u) { u.style.display = t.value === '__other' ? '' : 'none'; if (t.value === '__other') u.focus(); }
    }
    if (t.type === 'checkbox' || t.tagName === 'SELECT') { markDirty(t); liveUpdate(t); }
  }

  // ========================================================= peek mode ===
  function peek() {
    if (!S.root) return;
    S.root.style.display = 'none';
    document.documentElement.classList.remove('ys-open');
    S.peek && S.peek.remove();
    const p = document.createElement('div');
    p.className = 'ys-peek ys-scope';
    p.innerHTML = `<button type="button" class="ys-btn pri sm"><span style="display:flex">${sunSvg(18)}</span><span>گەڕانەوە بۆ پانێڵ</span></button>`;
    p.querySelector('button').onclick = () => { p.remove(); S.peek = null; S.root.style.display = 'flex'; document.documentElement.classList.add('ys-open'); };
    document.body.appendChild(p);
    S.peek = p;
  }

  // ==================================================== live text edit ===
  // دەست لە هەر نووسین یان وێنەیەکی پەڕە بدە و بیگۆڕە
  function selectorOf(el) {
    if (el.id && !/^yk|^ys/.test(el.id)) return '#' + CSS.escape(el.id);
    const path = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body) {
      if (cur.id && !/^yk|^ys/.test(cur.id)) { path.unshift('#' + CSS.escape(cur.id)); break; }
      for (const a of ['data-card', 'data-xcard', 'data-yk-btn']) {
        if (cur.hasAttribute(a)) { path.unshift(`[${a}="${cur.getAttribute(a)}"]`); cur = null; break; }
      }
      if (!cur) break;
      let s = cur.tagName.toLowerCase();
      const par = cur.parentElement;
      if (par) {
        const same = Array.from(par.children).filter((c) => c.tagName === cur.tagName);
        if (same.length > 1) s += `:nth-of-type(${same.indexOf(cur) + 1})`;
      }
      path.unshift(s);
      cur = par;
    }
    return path.join(' > ');
  }
  function editKey(sel, node) { let h = 5381; const s = sel + '|' + (node == null ? '' : node); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'e' + (h >>> 0).toString(36); }
  const OWN = '#ykStudio, .ys-bar, .ys-dlg-wrap, .ys-peek, #ykAdminFab, #ykAdmToast, .yk-ov';

  function startLiveEdit() {
    if (S.live) return;
    S.root.style.display = 'none';
    document.documentElement.classList.remove('ys-open');
    document.body.classList.add('yk-edit-mode');
    const bar = document.createElement('div');
    bar.className = 'ys-bar ys-scope';
    bar.innerHTML = `<i class="fa-solid fa-pen-to-square" style="color:var(--sun)"></i><span class="tx">دەست لە نووسین یان وێنەیەک بدە بۆ گۆڕینی</span><button type="button" class="ys-btn pri sm">تەواو</button>`;
    document.body.appendChild(bar);
    let hl = null;
    const over = (e) => {
      const t = e.target;
      if (!t || t.closest(OWN)) return;
      if (hl) hl.classList.remove('ys-hl');
      hl = t.closest('img') || t;
      hl.classList.add('ys-hl');
    };
    const click = async (e) => {
      const t = e.target;
      if (!t || t.closest(OWN)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      const img = t.closest('img');
      if (img) return editImage(img);
      // تەنها ئەو بەشانەی نووسینی ڕاستەوخۆیان تێدایە
      let el = t, node = null;
      const texts = Array.from(el.childNodes).map((n, i) => [n, i]).filter(([n]) => n.nodeType === 3 && n.nodeValue.trim());
      if (el.children.length) {
        if (texts.length !== 1) return A.showToast('ئەم بەشە نووسینی تێدا نییە — ڕاستەوخۆ دەست لە نووسینەکە بدە', true);
        node = texts[0][1];
      } else if (!el.textContent.trim()) return A.showToast('ئەم بەشە نووسینی تێدا نییە', true);
      const curText = node != null ? el.childNodes[node].nodeValue.trim() : el.textContent.trim();
      const next = await askText({ title: 'گۆڕینی نووسین', text: 'ئەم گۆڕانکارییە بۆ هەموو یاریزانان دەردەکەوێت.', value: curText });
      if (next == null || next === curText) return;
      if (!next) return A.showToast('نووسینەکە بەتاڵ نابێت', true);
      const sel = selectorOf(el);
      try {
        await A.write(`system_config/live_edits/${A.PAGE_KEY}/${editKey(sel, node)}`, clean({ selector: sel, type: 'text', text: next, node }));
        A.log('نووسینی گۆڕی لە ' + pageName(A.PAGE_KEY) + ': ' + next.slice(0, 40));
        A.showToast('نووسینەکە گۆڕدرا');
      } catch (err) { A.showToast(errMsg(err), true); }
    };
    const editImage = (img) => {
      const fi = document.createElement('input');
      fi.type = 'file';
      fi.accept = 'image/*';
      fi.onchange = async () => {
        const f = fi.files && fi.files[0];
        if (!f) return;
        const sel = selectorOf(img);
        const key = editKey(sel, null);
        const old = (((cfg.live_edits || {})[A.PAGE_KEY] || {})[key] || {}).src;
        A.showToast('وێنەکە ئامادە دەکرێت...');
        let ref = '';
        try {
          const data = await A.processImage(f, 900, 0.85);
          ref = await A.media.put(data, 'دەستکاریی ' + pageName(A.PAGE_KEY));
          await A.write(`system_config/live_edits/${A.PAGE_KEY}/${key}`, { selector: sel, type: 'img', src: ref });
          if (old && old !== ref) await A.media.release(old);
          A.log('وێنەی گۆڕی لە ' + pageName(A.PAGE_KEY));
          A.showToast('وێنەکە بۆ هەمووان گۆڕدرا');
        } catch (err) { if (ref) A.media.release(ref); A.showToast(errMsg(err), true); }
      };
      fi.click();
    };
    const stop = () => {
      document.removeEventListener('pointerover', over, true);
      document.removeEventListener('click', click, true);
      if (hl) hl.classList.remove('ys-hl');
      document.body.classList.remove('yk-edit-mode');
      bar.remove();
      S.live = null;
      S.root.style.display = 'flex';
      document.documentElement.classList.add('ys-open');
      if (S.view === 'live') render(true);
    };
    bar.querySelector('button').onclick = stop;
    document.addEventListener('pointerover', over, true);
    document.addEventListener('click', click, true);
    S.live = { stop };
    A.showToast('دەست لە نووسین یان وێنەیەک بدە');
  }

  // ======================================================= drag buttons ===
  function startDrag() {
    if (S.live) return;
    S.root.style.display = 'none';
    document.documentElement.classList.remove('ys-open');
    A.applyPositions();
    document.body.classList.add('yk-dragging-mode');
    const bar = document.createElement('div');
    bar.className = 'ys-bar ys-scope';
    bar.innerHTML = `<i class="fa-solid fa-up-down-left-right" style="color:var(--teal)"></i><span class="tx">دوگمەکان بە پەنجە ڕابکێشە</span><button type="button" class="ys-btn dan sm" data-r="reset">ڕیسێت</button><button type="button" class="ys-btn pri sm" data-r="done">تەواو</button>`;
    document.body.appendChild(bar);
    const FIXED = ['ykAdminFab', 'ykLiveRadioWidget', 'ykInGameSkinDock'];
    let act = null, sx = 0, sy = 0, il = 0, it = 0, idx = 0, idy = 0, fixed = false, moved = false;
    const down = (e) => {
      if (e.target.closest('.ys-bar')) return;
      const t = e.target.closest('[data-yk-drag-id]');
      if (!t) return;
      e.preventDefault(); e.stopPropagation();
      act = t; sx = e.clientX; sy = e.clientY; moved = false;
      fixed = FIXED.includes(t.id);
      if (fixed) { const r = t.getBoundingClientRect(); il = r.left; it = r.top; }
      else { idx = Number(t.getAttribute('data-yk-dx') || 0); idy = Number(t.getAttribute('data-yk-dy') || 0); }
    };
    const move = (e) => {
      if (!act) return;
      e.preventDefault();
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      if (fixed) {
        const l = Math.max(4, Math.min(innerWidth - 54, il + dx)), tp = Math.max(4, Math.min(innerHeight - 54, it + dy));
        Object.assign(act.style, { position: 'fixed', left: (l / innerWidth * 100) + '%', top: (tp / innerHeight * 100) + '%', bottom: 'auto', right: 'auto', transform: 'none' });
      } else {
        if (getComputedStyle(act).position === 'static') act.style.position = 'relative';
        act.style.transform = `translate3d(${idx + dx}px,${idy + dy}px,0)`;
        act.setAttribute('data-yk-dx', idx + dx);
        act.setAttribute('data-yk-dy', idy + dy);
      }
    };
    const up = async () => {
      if (!act) return;
      const el = act; act = null;
      if (!moved) return;
      const id = el.getAttribute('data-yk-drag-id');
      const r = el.getBoundingClientRect();
      const payload = fixed ? { leftPct: +((r.left / innerWidth) * 100).toFixed(2), topPct: +((r.top / innerHeight) * 100).toFixed(2) } : { dx: Math.round(Number(el.getAttribute('data-yk-dx') || 0)), dy: Math.round(Number(el.getAttribute('data-yk-dy') || 0)) };
      try { await A.write(`system_config/button_positions/${A.PAGE_KEY}/${id}`, payload); } catch (err) { A.showToast(errMsg(err), true); }
    };
    const block = (e) => { if (!e.target.closest('.ys-bar') && e.target.closest('[data-yk-drag-id]')) { e.preventDefault(); e.stopPropagation(); } };
    const stop = () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('click', block, true);
      document.body.classList.remove('yk-dragging-mode');
      bar.remove();
      S.live = null;
      S.root.style.display = 'flex';
      document.documentElement.classList.add('ys-open');
      A.log('شوێنی دوگمەکانی گۆڕی لە ' + pageName(A.PAGE_KEY));
      A.showToast('شوێنی دوگمەکان بۆ هەمووان پاشەکەوت کرا');
      if (S.view === 'live') render(true);
    };
    bar.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      if (b.dataset.r === 'done') return stop();
      if (!(await ask({ title: 'ڕیسێتی شوێنی دوگمەکان؟', text: 'هەموو دوگمەکانی ئەم پەڕەیە دەگەڕێنەوە شوێنی سەرەتایی خۆیان.', ok: 'ڕیسێت', danger: true }))) return;
      try { await A.write('system_config/button_positions/' + A.PAGE_KEY, null); location.reload(); } catch (err) { A.showToast(errMsg(err), true); }
    });
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointermove', move, { capture: true, passive: false });
    window.addEventListener('pointerup', up, true);
    window.addEventListener('click', block, true);
    S.live = { stop };
  }

  // ======================================================== open/close ===
  function open(view) {
    if (!A.isAdmin()) return;
    ensureRoot();
    A.watchAll();
    if (S.peek) { S.peek.remove(); S.peek = null; }
    S.root.style.display = 'flex';
    document.documentElement.classList.add('ys-open');
    if (view && VIEWS[view]) S.view = view;
    render();
  }
  async function close() {
    if (!S.root) return;
    if (S.sheet && S.sheet.dirty && !(await ask({ title: 'گۆڕانکارییەکان پاشەکەوت نەکراون', text: 'ئەگەر پانێڵەکە دابخەیت، ئەو گۆڕانکارییانە ون دەبن.', ok: 'داخستن', danger: true }))) return;
    if (!S.sheet && S.dirty && !(await ask({ title: 'گۆڕانکارییەکان پاشەکەوت نەکراون', text: 'ئەگەر پانێڵەکە دابخەیت، ئەو گۆڕانکارییانە ون دەبن.', ok: 'داخستن', danger: true }))) return;
    if (S.sheet) closeSheet();
    S.dirty = false;
    clearPreviews();
    if (S.live) S.live.stop();
    if (S.peek) { S.peek.remove(); S.peek = null; }
    S.root.style.display = 'none';
    document.documentElement.classList.remove('ys-open');
  }

  // پیشاندانی پانێڵ کاتێک ئەدمین لە ڕێکخستنەکانی هەڵبژاردنی پەڕەوە دێتەوە
  window.YariStudio = { open, close: () => { if (S.root) { S.dirty = false; if (S.sheet) { S.sheet.dirty = false; closeSheet(); } close(); } }, go, _S: S, _MF: MF };
})();