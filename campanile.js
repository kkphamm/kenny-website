(() => {
    const tower = document.querySelector('#campanile-trigger');
    const stage = document.querySelector('#technique');
    const canvas = stage.querySelector('canvas');
    const caption = stage.querySelector('p');
    const paths = document.querySelectorAll('#blob-companion svg path');
    if (paths.length !== 3 || !stage.showModal || !window.Path2D) return;
    const [body, eye, wink] = Array.from(paths, path => new Path2D(path.getAttribute('d')));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const clayzoBlob = new Image();
    const blobTile = 192;
    const scriptUrl = new URL(document.currentScript.src);
    const clayzoBlobSrc = new URL(`courtyard/blob-flight/gojo.webp${scriptUrl.search}`, scriptUrl);
    const loadClayzoBlob = () => { if (!clayzoBlob.src) clayzoBlob.src = clayzoBlobSrc; };

    const blue = '#168aff', red = '#ff2149', purple = '#a152ff';
    const tau = Math.PI * 2;
    const duration = 15.4;
    // Start, fully legible, begin fade, end (seconds).
    const lines = [
        [.4, .75, 2.8, 3.12, 'Huh… what’s going on?'],
        [3.5, 3.8, 5.7, 6, '術式順転「蒼」'],
        [6.1, 6.4, 8.3, 8.6, '術式反転「赫」'],
        [9.65, 10, 12, 12.3, '虚式「茈」'],
    ];
    const step = (a, b, t) => {
        const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
        return u * u * (3 - 2 * u);
    };

    function glow(x, y, radius, color) {
        if (radius <= 0) return;
        const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
        light.addColorStop(0, color);
        light.addColorStop(1, color.slice(0, 7) + '00');
        ctx.fillStyle = light;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    function orb(x, y, size, color, t, direction) {
        if (size < 1) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        ctx.globalCompositeOperation = 'lighter';
        glow(0, 0, 3.4, color + 'a0');
        // Inbound blue sparks, outbound red sparks, then a violet shock wave.
        for (let i = 1; i <= 76; i++) {
            const a = i * 2.4 + direction * t * .25;
            const d = .9 + 3 * ((i * .43 + t * direction * .65 + 10) % 1);
            ctx.strokeStyle = i % 3 ? color : '#fcf7ff';
            ctx.globalAlpha = (4 - d) / 3.3;
            ctx.lineWidth = .009 + i % 4 * .004;
            ctx.beginPath();
            const dx = Math.cos(a), dy = Math.sin(a);
            const tip = d + .02 * (i % 12);
            ctx.moveTo(dx * d, dy * d);
            ctx.lineTo(dx * tip, dy * tip);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.ellipse(0, 0, 1.42 + i * .16, .32 + i * .17, .9 * i + direction * t * .85, t * 4 + i, t * 4 + i + 4);
            ctx.strokeStyle = i === 0 ? '#fffaff' : color;
            ctx.lineWidth = i === 0 ? .016 : .027;
            ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        const core = ctx.createRadialGradient(-.2, -.23, .08, 0, 0, 1);
        core.addColorStop(0, '#ffffff');
        core.addColorStop(.23, '#ffffffdc');
        core.addColorStop(.7, color);
        core.addColorStop(.94, color);
        core.addColorStop(1, '#fff8ff');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, tau);
        ctx.fill();
        // Fractured, rotating corona with a narrow horizontal flare.
        ctx.rotate(direction * t * 2);
        for (let j = 0; j < 3; j++) {
            ctx.strokeStyle = j ? '#ffffffe0' : color;
            ctx.lineWidth = j ? .016 : .055;
            ctx.beginPath();
            for (let i = 0; i <= 80; i++) {
                const a = tau * i / 80;
                const r = 1 + .16 * Math.sin(5 * a + t * 5 + j) + .11 * Math.cos(27 * a - t * 8 + j);
                ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.stroke();
        }
        ctx.restore();
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, .025);
        glow(0, 0, size * 6, '#ffffffcf');
        ctx.restore();
    }

    // Lift the folded ribbon to reveal Blob's own wink.
    const clayzoBody = new Path2D();
    clayzoBody.ellipse(51, 48, 40, 38, 0, 0, tau);
    const ribbon = new Path2D('M13 35 Q47 41 89 33 L89 52 Q52 59 13 54Z');
    const folds = new Path2D('M14 37 Q39 46 83 36 Q53 43 14 40 M21 52 Q45 55 87 46 Q63 54 21 52');
    const crest = new Path2D(`
        M18 34 Q18 28 22 25 L12 27 Q19 24 21 20
        Q13 17 10 10 Q19 14 29 11 L22 4 Q30 8 39 8
        Q47 8 51 11 Q49 6 42 1 Q55 3 62 12 L64 6
        Q67 19 79 18 L73 23 Q79 25 83 34
        Q76 30 71 32 Q61 32 56 24 L59 32
        Q50 31 44 23 Q41 31 28 33 L34 24 Q24 26 18 34Z`);
    const locks = new Path2D(`
        M12 12 Q22 17 37 12 Q28 20 12 12
        M17 25 Q35 20 44 13 Q37 23 17 25
        M29 8 Q48 10 54 17 Q44 11 29 8
        M44 22 Q50 29 57 30 L50 20 Q51 27 44 22
        M56 17 Q64 28 77 28 Q68 31 56 17`);
    function costume(t, clayzoReady) {
        const lift = step(3.25, 3.98, t);
        ctx.save();
        ctx.clip(clayzoReady ? clayzoBody : body);
        ctx.translate(0, -17 * lift);
        const silk = ctx.createLinearGradient(24, 38, 26, 56);
        silk.addColorStop(0, '#1c2541');
        silk.addColorStop(.48, '#060918');
        silk.addColorStop(1, '#18203b');
        ctx.fillStyle = silk;
        ctx.fill(ribbon);
        ctx.fillStyle = '#384261';
        ctx.fill(folds);
        ctx.restore();

        ctx.save();
        ctx.translate(48, 28);
        ctx.rotate(Math.sin(t * 5) * .042);
        ctx.scale(1, 1 + .045 * Math.sin(t * 7) + .06 * lift);
        ctx.translate(-48, -28);
        const silver = ctx.createLinearGradient(45, 7, 48, 34);
        silver.addColorStop(0, '#fff');
        silver.addColorStop(.42, '#eef6ff');
        silver.addColorStop(.8, '#c0cee5');
        silver.addColorStop(1, '#8c9bbc');
        ctx.fillStyle = silver;
        ctx.strokeStyle = '#ecf6ff';
        ctx.stroke(crest);
        ctx.fill(crest);
        ctx.fillStyle = '#839bc28c';
        ctx.fill(locks);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha *= lift;
        const eyeX = clayzoReady ? 40 : 37;
        const eyeY = clayzoReady ? 45 : 46;
        glow(eyeX, eyeY, 14 + 2 * Math.sin(8 * t), '#138fff');
        ctx.translate(eyeX, eyeY);
        ctx.rotate(-.1);
        ctx.fillStyle = '#9cffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.2, 5.3, 0, 0, tau);
        ctx.fill();
        ctx.fillStyle = '#0046a4';
        ctx.beginPath();
        ctx.ellipse(0, 0, 1.8, 3.6, 0, 0, tau);
        ctx.fill();
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(-1, -2, 1.3, 0, tau);
        ctx.fill();
        ctx.scale(1, .06);
        glow(0, 0, 12 + 18 * Math.sin(lift * Math.PI), '#bdffff');
        ctx.restore();
    }

    // Two soft lobes meet at the spark, then spring apart.
    function paw(x, y, side, size, pinch, flick, tint) {
        if (size < .01) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(side * size, size);
        ctx.rotate(.16 - flick * .59);
        const cream = ctx.createLinearGradient(0, -37, 0, 30);
        cream.addColorStop(0, '#fffaf0');
        cream.addColorStop(.68, '#e4d5c4');
        cream.addColorStop(1, tint);
        ctx.fillStyle = cream;
        ctx.strokeStyle = '#1b1830';
        ctx.lineWidth = 2.3;
        const curl = pinch * (1 - flick);
        ctx.beginPath();
        ctx.moveTo(-22, 16);
        ctx.bezierCurveTo(-33, -5, -29 - 10 * curl, -32, -16 - 10 * curl, -32);
        ctx.bezierCurveTo(0 - 8 * curl, -33, -3 - 12 * curl, -18, 0 - 9 * curl, -13);
        ctx.bezierCurveTo(9 - 7 * curl, -18 - 30 * curl - 18 * flick, 28, -14 - 18 * pinch, 26, 6);
        ctx.bezierCurveTo(24, 36, -14, 35, -22, 16);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function shockwave(t, spread, flick) {
        const pulse = step(9.62, 10.9, t);
        const release = step(12.06, 13.2, t);
        if (!pulse) return;
        ctx.save();
        ctx.translate(0, 64 - 54 * flick);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.sin(pulse * Math.PI) + Math.sin(release * Math.PI);
        ctx.strokeStyle = '#ac6bff';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
            const r = (release || pulse) * spread * (.35 + i * .09);
            ctx.beginPath();
            ctx.ellipse(0, 0, r, r * .32, -.24, 0, tau);
            ctx.stroke();
        }
        // Radial streaks gather behind the pinch and peel out on release.
        const charge = step(9.85, 12.1, t);
        for (let i = 0; charge > 0 && i < 112; i++) {
            ctx.rotate(2.4);
            const length = 45 + spread * (.05 + (i * .63 % 1) * .52);
            const phase = (i * .37 + t * .66) % 1;
            ctx.globalAlpha = phase * charge * .65;
            ctx.fillStyle = i % 3 ? '#8152ef' : '#faddff';
            ctx.beginPath();
            ctx.moveTo(length * (1 - phase * .5), 0);
            ctx.lineTo(length, (1 + i % 4) * (.3 + 1.7 * release));
            ctx.lineTo(length * (1.12 + release), 0);
            ctx.fill();
        }
        ctx.restore();
    }

    function showCaption(t) {
        const line = lines.find(([start,,, end]) => t >= start && t < end);
        if (!line) {
            if (caption.textContent) caption.textContent = '';
            return;
        }
        const [start, visible, fade, end, text] = line;
        if (caption.textContent !== text) {
            caption.lang = line === lines[0] ? 'en' : 'ja';
            caption.textContent = text;
        }
        caption.style.opacity = step(start, visible, t) - step(fade, end, t);
    }

    function returnToCampus(t, spread) {
        if (!stage.classList.contains('returning')) {
            stage.classList.add('returning');
            window.scrollTo({top: 0, behavior: 'instant'});
        }
        // The burst recedes to a single point before opening onto the hero.
        const contraction = 1 - step(13.18, 13.98, t);
        const opening = step(14.02, duration, t);
        stage.style.setProperty('--opening', (125 * opening - 25) + '%');
        const radius = 9 + spread * (.75 * contraction ** 2 + .8 * opening);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        glow(0, 0, radius * 1.8, '#903dffb0');
        glow(0, 0, radius * 1.05, '#ffeaff');
        for (let i = 1; i <= 3; i++) {
            ctx.strokeStyle = i === 1 ? '#ead6ff' : '#9b73ff88';
            ctx.lineWidth = 2 / i;
            ctx.beginPath();
            ctx.arc(0, 0, radius * (1 + .14 * i), 0, tau);
            ctx.stroke();
        }
        ctx.scale(1, .024);
        glow(0, 0, radius + 185, '#e3cbff');
        ctx.restore();
    }

    const stars = [];
    function paint(t) {
        const {clientWidth: w, clientHeight: h} = canvas;
        const density = Math.min(devicePixelRatio, 1.75, 2200 / Math.max(w, h));
        if (canvas.width !== Math.round(w * density) || canvas.height !== Math.round(h * density)) {
            canvas.width = Math.round(w * density);
            canvas.height = Math.round(h * density);
        }
        stage.style.opacity = step(0, .55, t);
        showCaption(t);
        ctx.resetTransform();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const scale = Math.min(w / 760, h / 620) * density;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.scale(scale, scale);
        const spread = Math.max(canvas.width, canvas.height) / scale;
        const rise = step(2.62, 3.62, t);
        const pull = step(8.45, 9.88, t);
        const fused = step(9.61, 10.04, t);
        const flick = step(12.04, 12.34, t);
        const burst = step(12.3, 13.2, t);
        const left = step(3.66, 5.22, t), right = step(6.26, 7.82, t);
        const bob = Math.sin(t * 3) * 5;
        const reach = 221 * (1 - pull);
        const sweep = Math.sin(pull * Math.PI) * 115;
        const level = -64 + pull * 131 + bob;
        const radius = (49 + 4 * Math.sin(7 * t)) * (1 - fused);

        glow(0, 0, 540, '#20397699');
        ctx.fillStyle = '#fff6d5';
        for (const {i, x, y} of stars) {
            ctx.globalAlpha = .48 + .35 * Math.sin(i + t * 3);
            ctx.fillRect(x * spread, y * spread - t * (i % 8), 1 + i % 2, 1 + i % 2);
        }
        ctx.globalAlpha = 1;
        if (t >= 13.18) {
            returnToCampus(t, spread);
            return;
        }
        // Two distant lights catch Blob's attention before the transformation.
        const look = step(.55, 1.04, t) - 2 * step(1.45, 1.95, t) + step(2.24, 2.7, t);
        if (rise < 1) {
            for (const side of [-1, 1]) {
                const light = step(side < 0 ? .33 : 1.24, side < 0 ? .86 : 1.7, t) * (1 - rise);
                const x = side * (186 - 171 * rise);
                const y = 14 - 52 * Math.sin(t * 2 + side * 1.1);
                glow(x, y, 44 * light, side < 0 ? blue : red);
                glow(x, y, 8 * light, '#ffffff');
            }
        }
        shockwave(t, spread, flick);
        ctx.save();
        ctx.translate(-18 * look, bob + 28 * (1 - rise) - 17 * pull - 26 * flick);
        ctx.rotate(-.28 * look + .1 * (right - left) + .035 * Math.sin(t * 4));
        const zoom = 1.48 + 1.56 * rise + pull * .49 - flick * .4;
        ctx.scale(zoom, zoom);
        ctx.translate(-51, -48);
        const clayzoReady = clayzoBlob.complete && clayzoBlob.naturalWidth === blobTile * 8 && clayzoBlob.naturalHeight === blobTile * 6;
        if (clayzoReady) {
            const frame = Math.floor(t * 20) % 48;
            ctx.drawImage(clayzoBlob, frame % 8 * blobTile, Math.floor(frame / 8) * blobTile,
                blobTile, blobTile, -7, -10, 116, 116);
        } else {
            const skin = ctx.createLinearGradient(17, 0, 85, 0);
            skin.addColorStop(0, '#d5e4ae');
            skin.addColorStop(.27, '#b9cd93');
            skin.addColorStop(1, '#849b65');
            ctx.fillStyle = skin;
            ctx.fill(body);
            ctx.strokeStyle = '#e6efce';
            ctx.lineWidth = .85;
            ctx.stroke(body);
            ctx.fillStyle = '#171021';
            ctx.save();
            ctx.translate(-4 * look, 0);
            ctx.fill(eye);
            ctx.fill(wink);
            ctx.restore();
        }
        if (rise) {
            ctx.globalAlpha = rise;
            costume(t, clayzoReady);
        }
        ctx.restore();

        const pinch = pull * (1 - flick);
        paw(-207 + 115 * pull, 45 + bob, -1, rise * (1 - pull), 0, 0, blue);
        paw(207 - 190 * pull, 45 + bob + 65 * pull - 21 * flick, 1, rise + .4 * pull, pull, flick, pull > .6 ? purple : red);
        orb(-reach, level - sweep, radius * left, blue, t * .66, -1);
        orb(reach, level + sweep, radius * right, red, t * .66, 1);
        if (fused) {
            const size = fused * (18 + 42 * (1 - step(10.04, 10.89, t)) + 3 * Math.sin(8 * t) + spread * burst ** 3);
            orb(7 * pinch, level - 54 * flick, size, purple, t, 1);
        }
    }

    // Schedule on the audio clock so a slow drawing frame can't delay a cue.
    function soundEffects(audio) {
        const mix = audio.createGain();
        const start = audio.currentTime;
        const volume = .35;
        mix.gain.value = volume;
        mix.connect(audio.destination);
        const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

        function sweep(at, length, from, to, peak, attack, airy = false) {
            const begin = start + at, end = begin + length;
            const envelope = audio.createGain();
            envelope.gain.setValueAtTime(0, begin);
            envelope.gain.linearRampToValueAtTime(peak, begin + attack);
            envelope.gain.exponentialRampToValueAtTime(.0001, end);
            envelope.connect(mix);
            const source = airy ? audio.createBufferSource() : audio.createOscillator();
            let frequency;
            if (airy) {
                source.buffer = noise;
                const filter = audio.createBiquadFilter();
                filter.type = 'lowpass';
                frequency = filter.frequency;
                source.connect(filter).connect(envelope);
            } else {
                frequency = source.frequency;
                source.connect(envelope);
            }
            frequency.setValueAtTime(from, begin);
            frequency.exponentialRampToValueAtTime(to, end);
            source.start(begin);
            source.stop(end);
        }
        // Inharmonic partials give the tower chime a metallic tail.
        function chime(at, hz, gain) {
            sweep(at, 2.6, hz, hz * .995, gain, .025);
            sweep(at, 1.5, hz * 2.01, hz * 2.01, gain * .35, .018);
            sweep(at, .9, hz * 3.76, hz * 3.76, gain * .12, .012);
        }
        chime(.14, 392, .16);
        chime(1.52, 587, .065);
        sweep(2.53, 1.5, 160, 2600, .28, .73, true);
        // Blue draws in. Red pushes out.
        sweep(3.55, 2.36, 115, 596, .18, 1.44);
        sweep(3.56, 1.98, 170, 1800, .34, 1.42, true);
        chime(5.09, 784, .08);
        sweep(6.12, 2.47, 320, 68, .23, 1.42);
        sweep(6.28, 1.95, 1500, 290, .47, 1.34, true);
        sweep(7.59, 1.1, 164, 54, .25, .04);
        // Converging frequencies settle into a beat of silence before release.
        sweep(8.37, 1.88, 145, 349, .14, 1.23);
        sweep(8.37, 1.88, 737, 349, .11, 1.23);
        sweep(9.65, 1.94, 178, 63, .32, .06);
        chime(9.72, 523, .12);
        sweep(12.1, .28, 1100, 245, .15, .012, true);
        sweep(12.34, 1.88, 139, 39, .37, .085);
        sweep(12.3, 1.69, 2450, 122, .54, .38, true);
        chime(13.98, 392, .14);

        const button = document.getElementById('technique-sound');
        button.hidden = false;
        let muted = false;
        button.onclick = () => {
            muted = !muted;
            mix.gain.setTargetAtTime(muted ? 0 : volume, audio.currentTime, .012);
            button.textContent = muted ? 'Unmute' : 'Mute';
        };
    }

    let audio;
    let reloading = false;
    function reload() {
        if (reloading) return;
        reloading = true;
        audio?.close();
        if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
        location.reload();
    }

    tower.hidden = false;
    tower.addEventListener('pointerenter', loadClayzoBlob, { once: true });
    tower.addEventListener('focus', loadClayzoBlob, { once: true });
    tower.addEventListener('click', () => {
        loadClayzoBlob();
        stage.style.opacity = '0';
        stage.showModal();
        for (let i = 0; i < 200; i++) {
            stars.push({i, x: Math.sin(i * 17) / 2, y: Math.cos(i * 35) / 2});
        }
        stage.querySelector('button').onclick = reload;
        stage.oncancel = event => { event.preventDefault(); reload(); };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            paint(11.4);
            setTimeout(reload, 2300);
            return;
        }
        try {
            audio = new AudioContext();
            soundEffects(audio);
        } catch { /* Audio is optional on devices that block Web Audio. */ }
        let start = performance.now();
        let paused;
        document.addEventListener('visibilitychange', () => {
            if (reloading) return;
            if (document.hidden) {
                paused = performance.now();
                audio?.suspend();
            } else if (paused !== undefined) {
                start += performance.now() - paused;
                paused = undefined;
                audio?.resume();
            }
        });
        function frame(now) {
            if (reloading) return;
            if (paused !== undefined) return requestAnimationFrame(frame);
            const t = (now - start) / 1000;
            paint(t);
            if (t < duration) requestAnimationFrame(frame);
            else reload();
        }
        requestAnimationFrame(frame);
    }, { once: true });
})();
