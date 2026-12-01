// ============================================================================
// YARI KURDI - 4D HOLOGRAPHIC GYRO, HAPTICS, 3D DICE & 3D CHEST ENGINE
// ============================================================================
(function () {
    if (window.Yari4D) return;

    let uiAudioCtx = null;
    let gyroReady = false;
    let gyroRequested = false;
    let targetTiltX = 0; // -1 to 1
    let targetTiltY = 0; // -1 to 1
    let currentTiltX = 0;
    let currentTiltY = 0;
    let rafActive = false;

    const HOLO_SELECTOR = [
        '.game-card',
        '.hero-banner',
        '.nav-bazaar-center',
        '.room-item-card',
        '.create-room-banner',
        '.yalla-pcount-card',
        '.yalla-giant-start-btn'
    ].join(', ');

    const TAP_SELECTOR = [
        '.game-card',
        '.nav-item',
        '.join-btn',
        '.room-item-card',
        '.create-room-banner',
        '.ctrl-circle',
        '.mini-circle-btn',
        '.r-pill',
        '.yalla-mode-pill',
        '.yalla-pcount-card',
        '.yalla-bet-btn',
        '.yalla-giant-start-btn',
        '.royal-mini-btn',
        '.arena-dock-btn'
    ].join(', ');

    // ========================================================================
    // ١. ستایلی هۆلۆگرام، لەرزینی ئایفۆن (Micro-Shake)، زاری 3D و سندوقی 3D
    // ========================================================================
    function inject4DStyles() {
        if (document.getElementById('yk-4d-styles')) return;
        const style = document.createElement('style');
        style.id = 'yk-4d-styles';
        style.textContent = `
            .yk-holo-bound {
                will-change: transform;
                transform-style: preserve-3d;
            }
            .yk-holo-clip {
                position: absolute;
                inset: 0;
                border-radius: inherit;
                overflow: hidden;
                pointer-events: none;
                z-index: 4;
            }
            .yk-holo-sheen {
                position: absolute;
                inset: -35%;
                background: radial-gradient(
                    circle at var(--yk-mx, 50%) var(--yk-my, 50%),
                    rgba(255, 245, 195, 0.34) 0%,
                    rgba(125, 211, 252, 0.14) 26%,
                    rgba(168, 85, 247, 0.08) 46%,
                    transparent 68%
                );
                mix-blend-mode: screen;
                opacity: var(--yk-sheen-op, 0.45);
                transition: opacity 0.25s ease;
                pointer-events: none;
            }

            /* لەرزینی وردی 4D (تایبەت بۆ ئایفۆن و دێسکتۆپ) */
            @keyframes ykMicroShakeSoft {
                0%, 100% { transform: translate3d(0, 0, 0); }
                25% { transform: translate3d(-1.5px, 1px, 0); }
                50% { transform: translate3d(1.5px, -1px, 0); }
                75% { transform: translate3d(-1px, -0.5px, 0); }
            }
            @keyframes ykMicroShakeHard {
                0%, 100% { transform: translate3d(0, 0, 0); }
                20% { transform: translate3d(-4px, 2px, 0); }
                40% { transform: translate3d(4px, -3px, 0); }
                60% { transform: translate3d(-3px, -2px, 0); }
                80% { transform: translate3d(2px, 2px, 0); }
            }
            .yk-shake-soft { animation: ykMicroShakeSoft 0.16s ease-out; }
            .yk-shake-hard { animation: ykMicroShakeHard 0.28s ease-out; }

            /* ===== زاری 3Dـی ڕاستەقینەی لودۆ (6-Face Cube) ===== */
            #yk3DDiceStage {
                position: fixed;
                inset: 0;
                z-index: 999990;
                pointer-events: none;
                display: flex;
                align-items: center;
                justify-content: center;
                perspective: 950px;
            }
            .yk-3d-dice-wrap {
                position: relative;
                width: 72px;
                height: 72px;
                transform-style: preserve-3d;
                transition: opacity 0.28s ease, transform 0.28s ease;
            }
            .yk-3d-dice-shadow {
                position: absolute;
                width: 82px;
                height: 26px;
                left: 50%;
                bottom: -30px;
                transform: translateX(-50%);
                background: radial-gradient(ellipse, rgba(0, 0, 0, 0.72) 0%, transparent 72%);
                filter: blur(4px);
                animation: ykDiceShadowBounce 0.58s cubic-bezier(0.22, 1, 0.36, 1) forwards;
            }
            @keyframes ykDiceShadowBounce {
                0%   { transform: translateX(-50%) scale(0.45); opacity: 0.25; }
                45%  { transform: translateX(-50%) scale(1.18); opacity: 0.82; }
                72%  { transform: translateX(-50%) scale(0.86); opacity: 0.58; }
                100% { transform: translateX(-50%) scale(1.04); opacity: 0.78; }
            }
            .yk-3d-dice-bounce {
                width: 100%;
                height: 100%;
                transform-style: preserve-3d;
                animation: ykDiceArc 0.58s cubic-bezier(0.22, 1, 0.36, 1) forwards;
            }
            @keyframes ykDiceArc {
                0%   { transform: translateY(-95px) scale(0.75); }
                48%  { transform: translateY(10px) scale(1.12); }
                72%  { transform: translateY(-22px) scale(1.02); }
                88%  { transform: translateY(4px) scale(1.04); }
                100% { transform: translateY(0) scale(1.06); }
            }
            .yk-3d-cube {
                width: 72px;
                height: 72px;
                position: relative;
                transform-style: preserve-3d;
                transition: transform 0.62s cubic-bezier(0.16, 1, 0.3, 1);
            }
            .yk-cube-face {
                position: absolute;
                width: 72px;
                height: 72px;
                border-radius: 16px;
                background: linear-gradient(145deg, #ffffff 0%, #fef9c3 48%, #f59e0b 100%);
                border: 2.5px solid #fffbeb;
                box-shadow: inset 0 4px 8px rgba(255, 255, 255, 0.9), inset 0 -5px 10px rgba(146, 64, 14, 0.45);
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                grid-template-rows: repeat(3, 1fr);
                padding: 10px;
                gap: 4px;
                backface-visibility: hidden;
            }
            .yk-cube-face.opp-die {
                background: linear-gradient(145deg, #e0f2fe 0%, #7dd3fc 52%, #0284c7 100%);
                border-color: #e0f2fe;
                box-shadow: inset 0 4px 8px rgba(255, 255, 255, 0.8), inset 0 -5px 10px rgba(8, 47, 73, 0.55);
            }
            .yk-cube-pip {
                width: 13px;
                height: 13px;
                border-radius: 50%;
                margin: auto;
                background: radial-gradient(circle at 35% 35%, #334155, #020617);
                box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.8), 0 1px 1px rgba(255, 255, 255, 0.7);
            }
            .yk-cube-pip.red-pip {
                background: radial-gradient(circle at 35% 35%, #ff6b6b, #b91c1c);
            }
            .yk-cube-pip.big-pip {
                width: 18px;
                height: 18px;
            }
            .yk-f1 { transform: rotateY(0deg) translateZ(36px); }
            .yk-f6 { transform: rotateY(180deg) translateZ(36px); }
            .yk-f2 { transform: rotateY(90deg) translateZ(36px); }
            .yk-f5 { transform: rotateY(-90deg) translateZ(36px); }
            .yk-f3 { transform: rotateX(90deg) translateZ(36px); }
            .yk-f4 { transform: rotateX(-90deg) translateZ(36px); }

            /* ===== سندوقی 3Dـی گەنجینە و بارانی کۆینی 3D ===== */
            #yk3DChestOverlay {
                position: fixed;
                inset: 0;
                z-index: 999999;
                pointer-events: none;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-direction: column;
                perspective: 900px;
                overflow: hidden;
            }
            .yk-chest-canvas {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
            }
            .yk-chest-rays {
                position: absolute;
                width: 340px;
                height: 340px;
                border-radius: 50%;
                background: repeating-conic-gradient(
                    from 0deg,
                    rgba(253, 224, 71, 0.42) 0deg 15deg,
                    transparent 15deg 30deg
                );
                mask-image: radial-gradient(circle, rgba(0,0,0,1) 18%, transparent 68%);
                -webkit-mask-image: radial-gradient(circle, rgba(0,0,0,1) 18%, transparent 68%);
                animation: ykRaySpin 5s linear infinite, ykChestPopIn 0.45s cubic-bezier(0.22, 1, 0.36, 1);
            }
            @keyframes ykRaySpin {
                to { transform: rotate(360deg); }
            }
            @keyframes ykChestPopIn {
                0%   { opacity: 0; transform: scale(0.35); }
                100% { opacity: 1; transform: scale(1); }
            }
            .yk-3d-chest-box {
                position: relative;
                width: 146px;
                height: 118px;
                transform-style: preserve-3d;
                animation: ykChestPopIn 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
                filter: drop-shadow(0 18px 34px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 28px rgba(255, 196, 0, 0.72));
            }
            .yk-chest-lid-wrap {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                transform-origin: center 54px;
                transition: transform 0.52s cubic-bezier(0.34, 1.56, 0.64, 1);
            }
            .yk-3d-chest-box.opened .yk-chest-lid-wrap {
                transform: rotateX(68deg) translateY(-14px);
            }
            .yk-chest-prize-pop {
                position: relative;
                z-index: 5;
                margin-top: 14px;
                padding: 8px 24px;
                border-radius: 999px;
                background: linear-gradient(180deg, #fff3a1 0%, #f59e0b 65%, #b45309 100%);
                border: 2.5px solid #fffbeb;
                border-bottom: 5px solid #78350f;
                color: #1c0c00;
                font-family: 'Vazirmatn', sans-serif;
                font-size: 22px;
                font-weight: 900;
                box-shadow: 0 14px 32px rgba(0, 0, 0, 0.85), 0 0 28px rgba(255, 196, 0, 0.85);
                opacity: 0;
                transform: translateY(22px) scale(0.7);
                transition: all 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
            }
            .yk-chest-prize-pop.show {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        `;
        document.head.appendChild(style);
    }

    // ========================================================================
    // ٢. دەنگی سینەمایی 4D + لەرزین (Android Vibration + iOS Micro-Shake)
    // ========================================================================
    function getAudioCtx() {
        try {
            if (!uiAudioCtx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (Ctx) uiAudioCtx = new Ctx();
            }
            if (uiAudioCtx && uiAudioCtx.state === 'suspended') {
                uiAudioCtx.resume().catch(() => {});
            }
            return uiAudioCtx;
        } catch (e) {
            return null;
        }
    }

    function playUiClick() {
        const ctx = getAudioCtx();
        if (!ctx) return;
        try {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(640, now);
            osc.frequency.exponentialRampToValueAtTime(320, now + 0.032);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.04);
        } catch (e) {}
    }

    function playChestCascadeSfx() {
        const ctx = getAudioCtx();
        if (!ctx) return;
        try {
            const now = ctx.currentTime;
            const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
            notes.forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = i < 2 ? 'triangle' : 'sine';
                const t = now + i * 0.055;
                osc.frequency.setValueAtTime(freq, t);
                gain.gain.setValueAtTime(0.18, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + 0.3);
            });
        } catch (e) {}
    }

    function microShake(hard = false) {
        const target = document.querySelector('.clean-arena-stage, .app-shell, .app-container, .container') || document.body;
        if (!target) return;
        const cls = hard ? 'yk-shake-hard' : 'yk-shake-soft';
        target.classList.remove('yk-shake-soft', 'yk-shake-hard');
        void target.offsetWidth;
        target.classList.add(cls);
        setTimeout(() => target.classList.remove(cls), hard ? 300 : 180);
    }

    function haptic(type = 'tap') {
        const patterns = {
            tap: 12,
            dice: [14, 38, 16, 35, 22],
            heavy: [28, 30, 42],
            chest: [22, 28, 22, 28, 48],
            win: [30, 40, 30, 40, 70]
        };
        let vibrated = false;
        try {
            if (navigator.vibrate) {
                vibrated = !!navigator.vibrate(patterns[type] || 12);
            }
        } catch (e) {}

        if (type === 'heavy' || type === 'chest' || type === 'win') {
            microShake(true);
        } else if (!vibrated && type === 'dice') {
            microShake(false);
        }
    }

    // ========================================================================
    // ٣. هۆلۆگرامی جووڵەی مۆبایل (Gyroscope 3D Tilt + Dynamic Specular Sheen)
    // ========================================================================
    function attachHoloToElement(el) {
        if (!el || el.dataset.ykHoloReady) return;
        el.dataset.ykHoloReady = '1';
        el.classList.add('yk-holo-bound');

        if (window.getComputedStyle(el).position === 'static') {
            el.style.position = 'relative';
        }

        const clip = document.createElement('div');
        clip.className = 'yk-holo-clip';
        const sheen = document.createElement('div');
        sheen.className = 'yk-holo-sheen';
        clip.appendChild(sheen);
        el.appendChild(clip);

        // جووڵەی 3D بە ماوس لەسەر کۆمپیوتەر
        el.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch') return;
            const rect = el.getBoundingClientRect();
            const px = (e.clientX - rect.left) / Math.max(1, rect.width);
            const py = (e.clientY - rect.top) / Math.max(1, rect.height);
            const rx = (0.5 - py) * 9;
            const ry = (px - 0.5) * 9;
            el.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
            sheen.style.setProperty('--yk-mx', `${(px * 100).toFixed(1)}%`);
            sheen.style.setProperty('--yk-my', `${(py * 100).toFixed(1)}%`);
            sheen.style.setProperty('--yk-sheen-op', '0.78');
        });

        el.addEventListener('pointerleave', () => {
            el.style.transform = '';
            sheen.style.setProperty('--yk-sheen-op', '0.42');
        });
    }

    function scanAndBindHoloCards() {
        document.querySelectorAll(HOLO_SELECTOR).forEach(attachHoloToElement);
    }

    function startGyroLoop() {
        if (rafActive) return;
        rafActive = true;

        const step = () => {
            if (!document.hidden && gyroReady) {
                currentTiltX += (targetTiltX - currentTiltX) * 0.14;
                currentTiltY += (targetTiltY - currentTiltY) * 0.14;

                const mx = 50 + currentTiltX * 42;
                const my = 50 + currentTiltY * 42;
                const rx = -currentTiltY * 5.2;
                const ry = currentTiltX * 5.2;

                document.querySelectorAll('.yk-holo-bound').forEach(el => {
                    const sheen = el.querySelector(':scope > .yk-holo-clip > .yk-holo-sheen');
                    if (sheen) {
                        sheen.style.setProperty('--yk-mx', `${mx.toFixed(1)}%`);
                        sheen.style.setProperty('--yk-my', `${my.toFixed(1)}%`);
                    }
                    if (!el.matches(':active') && !el.matches(':hover')) {
                        el.style.transform = `perspective(750px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
                    }
                });
            }
            requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    function enableGyroListener() {
        if (gyroReady) return;
        window.addEventListener('deviceorientation', (e) => {
            if (e.gamma === null || e.beta === null) return;
            gyroReady = true;
            targetTiltX = Math.max(-1, Math.min(1, e.gamma / 28));
            targetTiltY = Math.max(-1, Math.min(1, (e.beta - 42) / 28));
        }, { passive: true });
        startGyroLoop();
    }

    function requestIOSGyroPermissionOnce() {
        if (gyroRequested) return;
        gyroRequested = true;
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            DeviceOrientationEvent.requestPermission()
                .then(state => { if (state === 'granted') enableGyroListener(); })
                .catch(() => {});
        } else if (typeof DeviceOrientationEvent !== 'undefined') {
            enableGyroListener();
        }
    }

    // ========================================================================
    // ٤. زاری 3Dـی ڕاستەقینە بۆ لودۆ (6-Face Cube بە فیزیای بازدان)
    // ========================================================================
    function buildCubeFaceHTML(faceNum, isOpp) {
        const pipMap = {
            1: [4],
            2: [0, 8],
            3: [0, 4, 8],
            4: [0, 2, 6, 8],
            5: [0, 2, 4, 6, 8],
            6: [0, 2, 3, 5, 6, 8]
        };
        const active = pipMap[faceNum] || [];
        let pips = '';
        for (let i = 0; i < 9; i++) {
            if (active.includes(i)) {
                const isRed = (faceNum === 1 || faceNum === 6);
                const isBig = (faceNum === 1);
                pips += `<span class="yk-cube-pip ${isRed ? 'red-pip' : ''} ${isBig ? 'big-pip' : ''}"></span>`;
            } else {
                pips += '<span></span>';
            }
        }
        return `<div class="yk-cube-face yk-f${faceNum} ${isOpp ? 'opp-die' : ''}">${pips}</div>`;
    }

    let diceCleanupTimer = null;

    function roll3DDice(finalValue, isOpponent = false) {
        inject4DStyles();
        const val = Math.max(1, Math.min(6, Number(finalValue) || 6));

        const old = document.getElementById('yk3DDiceStage');
        if (old) old.remove();
        clearTimeout(diceCleanupTimer);

        haptic('dice');

        // گۆشەی ڕاستەقینەی هەر ٦ ڕووی زارەکە
        const targetAngles = {
            1: { x: 0,   y: 0 },
            2: { x: 0,   y: -90 },
            3: { x: -90, y: 0 },
            4: { x: 90,  y: 0 },
            5: { x: 0,   y: 90 },
            6: { x: 0,   y: 180 }
        };
        const end = targetAngles[val];

        const stage = document.createElement('div');
        stage.id = 'yk3DDiceStage';
        stage.innerHTML = `
            <div class="yk-3d-dice-wrap" id="yk3DDiceWrap">
                <div class="yk-3d-dice-shadow"></div>
                <div class="yk-3d-dice-bounce">
                    <div class="yk-3d-cube" id="yk3DCube">
                        ${buildCubeFaceHTML(1, isOpponent)}
                        ${buildCubeFaceHTML(2, isOpponent)}
                        ${buildCubeFaceHTML(3, isOpponent)}
                        ${buildCubeFaceHTML(4, isOpponent)}
                        ${buildCubeFaceHTML(5, isOpponent)}
                        ${buildCubeFaceHTML(6, isOpponent)}
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(stage);

        const cube = document.getElementById('yk3DCube');
        if (cube) {
            const startX = (Math.random() * 140 - 70).toFixed(0);
            const startY = (Math.random() * 140 - 70).toFixed(0);
            cube.style.transform = `rotateX(${startX}deg) rotateY(${startY}deg)`;

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    const spinsX = end.x + 720;
                    const spinsY = end.y + 720;
                    cube.style.transform = `rotateX(${spinsX}deg) rotateY(${spinsY}deg)`;
                });
            });
        }

        diceCleanupTimer = setTimeout(() => {
            const wrap = document.getElementById('yk3DDiceWrap');
            if (wrap) {
                wrap.style.opacity = '0';
                wrap.style.transform = 'scale(0.65)';
            }
            setTimeout(() => {
                if (stage && stage.parentNode) stage.remove();
            }, 280);
        }, 950);
    }

    // ========================================================================
    // ٥. سندوقی 3Dـی گەنجینەی ژووری دەنگ (کرانەوەی سەرقاپ + بارانی کۆینی 3D)
    // ========================================================================
    function open3DChestCelebration(prizeAmount) {
        inject4DStyles();
        const old = document.getElementById('yk3DChestOverlay');
        if (old) old.remove();

        haptic('chest');
        playChestCascadeSfx();

        const amountTxt = (Math.floor(Number(prizeAmount) || 0)).toLocaleString('en-US');
        const overlay = document.createElement('div');
        overlay.id = 'yk3DChestOverlay';
        overlay.innerHTML = `
            <canvas class="yk-chest-canvas" id="yk3DChestCanvas"></canvas>
            <div class="yk-chest-rays"></div>
            <div class="yk-3d-chest-box" id="yk3DChestBox">
                <!-- بنکی سندوقەکە -->
                <svg width="146" height="118" viewBox="0 0 146 118" fill="none" style="position:absolute; inset:0;">
                    <defs>
                        <linearGradient id="cWoodBase" x1="16" y1="50" x2="130" y2="114" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#b45309"/>
                            <stop offset="55%" stop-color="#78350f"/>
                            <stop offset="100%" stop-color="#451a03"/>
                        </linearGradient>
                        <linearGradient id="cGoldTrim" x1="12" y1="46" x2="134" y2="112" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#fffbeb"/>
                            <stop offset="40%" stop-color="#fde047"/>
                            <stop offset="100%" stop-color="#d97706"/>
                        </linearGradient>
                    </defs>
                    <rect x="14" y="48" width="118" height="62" rx="14" fill="url(#cWoodBase)" stroke="url(#cGoldTrim)" stroke-width="5"/>
                    <rect x="34" y="50" width="10" height="58" fill="url(#cGoldTrim)" opacity="0.85"/>
                    <rect x="102" y="50" width="10" height="58" fill="url(#cGoldTrim)" opacity="0.85"/>
                    <ellipse cx="73" cy="52" rx="48" ry="12" fill="#fde047" opacity="0.9"/>
                    <rect x="59" y="52" width="28" height="28" rx="7" fill="url(#cGoldTrim)" stroke="#78350f" stroke-width="3"/>
                    <circle cx="73" cy="65" r="4.5" fill="#451a03"/>
                </svg>
                <!-- سەرقاپی 3D کە هەڵدەدرێتەوە -->
                <div class="yk-chest-lid-wrap">
                    <svg width="146" height="64" viewBox="0 0 146 64" fill="none">
                        <defs>
                            <linearGradient id="cWoodLid" x1="16" y1="6" x2="130" y2="58" gradientUnits="userSpaceOnUse">
                                <stop offset="0%" stop-color="#f59e0b"/>
                                <stop offset="48%" stop-color="#b45309"/>
                                <stop offset="100%" stop-color="#78350f"/>
                            </linearGradient>
                        </defs>
                        <path d="M14 54C14 24 38 8 73 8C108 8 132 24 132 54H14Z" fill="url(#cWoodLid)" stroke="#fef08a" stroke-width="5"/>
                        <rect x="34" y="13" width="10" height="40" fill="#fde047" opacity="0.9"/>
                        <rect x="102" y="13" width="10" height="40" fill="#fde047" opacity="0.9"/>
                        <rect x="14" y="48" width="118" height="9" rx="4" fill="#fef08a"/>
                    </svg>
                </div>
            </div>
            <div class="yk-chest-prize-pop" id="yk3DChestPrize">+${amountTxt} 🪙</div>
        `;
        document.body.appendChild(overlay);

        // کردنەوەی سەرقاپی سندوقەکە و تەقاندنەوەی کۆینە 3Dـیەکان
        setTimeout(() => {
            document.getElementById('yk3DChestBox')?.classList.add('opened');
            document.getElementById('yk3DChestPrize')?.classList.add('show');
            run3DCoinsFountain(document.getElementById('yk3DChestCanvas'));
        }, 200);

        setTimeout(() => {
            overlay.style.transition = 'opacity 0.4s ease';
            overlay.style.opacity = '0';
            setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 420);
        }, 2400);
    }

    function run3DCoinsFountain(canvas) {
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        const cx = w / 2;
        const cy = h / 2 - 14;
        const coins = Array.from({ length: 44 }, () => {
            const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
            const spd = 6 + Math.random() * 11;
            return {
                x: cx + (Math.random() - 0.5) * 34,
                y: cy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 3,
                r: 9 + Math.random() * 6,
                spin: Math.random() * Math.PI * 2,
                spinSpd: 0.18 + Math.random() * 0.24,
                rot: Math.random() * Math.PI,
                alpha: 1
            };
        });

        let frames = 0;
        const loop = () => {
            frames++;
            ctx.clearRect(0, 0, w, h);
            let alive = false;

            for (const c of coins) {
                c.x += c.vx;
                c.y += c.vy;
                c.vy += 0.42; // کێشکردنی زەوی
                c.spin += c.spinSpd;
                c.rot += 0.05;
                if (frames > 70) c.alpha = Math.max(0, c.alpha - 0.028);
                if (c.alpha <= 0 || c.y > h + 40) continue;
                alive = true;

                const scaleX = Math.max(0.18, Math.abs(Math.cos(c.spin)));
                ctx.save();
                ctx.globalAlpha = c.alpha;
                ctx.translate(c.x, c.y);
                ctx.rotate(c.rot);
                ctx.scale(scaleX, 1);

                // لێواری قووڵی زێڕ
                ctx.fillStyle = '#b45309';
                ctx.beginPath();
                ctx.arc(2.5, 2, c.r, 0, Math.PI * 2);
                ctx.fill();

                // ڕووی بریقەداری سکەی 3D
                const grad = ctx.createRadialGradient(-c.r * 0.3, -c.r * 0.3, 1, 0, 0, c.r);
                grad.addColorStop(0, '#fffbeb');
                grad.addColorStop(0.45, '#fde047');
                grad.addColorStop(1, '#d97706');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, 0, c.r, 0, Math.PI * 2);
                ctx.fill();

                ctx.lineWidth = 1.6;
                ctx.strokeStyle = '#fffbeb';
                ctx.stroke();
                ctx.restore();
            }

            if (alive && frames < 130 && canvas.isConnected) {
                requestAnimationFrame(loop);
            }
        };
        requestAnimationFrame(loop);
    }

    // ========================================================================
    // ٦. کارپێکردنی خۆکار لەسەر هەموو پەڕەکان
    // ========================================================================
    function init4DEngine() {
        inject4DStyles();
        scanAndBindHoloCards();

        // چاودێریکردنی کارتە دینامیکییەکان (وەک لیستی ژوورەکان دوای باربوون لە فایربەیس)
        let obsTimer = null;
        const obs = new MutationObserver(() => {
            clearTimeout(obsTimer);
            obsTimer = setTimeout(scanAndBindHoloCards, 180);
        });
        obs.observe(document.body, { childList: true, subtree: true });

        // دەنگ و لەرزینی نەرم لە کاتی دەستلێدان + وەرگرتنی مۆڵەتی جایرۆسکۆپ لە ئایفۆن
        document.addEventListener('pointerdown', (e) => {
            requestIOSGyroPermissionOnce();
            if (e.target && e.target.closest && e.target.closest(TAP_SELECTOR)) {
                haptic('tap');
                playUiClick();
            }
        }, { passive: true });

        // کارپێکردنی ڕاستەوخۆی جایرۆسکۆپ لە ئەندرۆید
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
            enableGyroListener();
        }
    }

    window.Yari4D = {
        haptic,
        playUiClick,
        microShake,
        roll3DDice,
        open3DChestCelebration,
        refreshHolo: scanAndBindHoloCards
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init4DEngine);
    } else {
        init4DEngine();
    }
})();