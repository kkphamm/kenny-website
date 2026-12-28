const { blobatar } = window.Blobatar;
const { wink } = window.BlobatarExpression;

const SECTION_IDS = ["hero-section", "about", "experience", "projects", "contact"];
const STEP_LENGTH = 180;
const SPEED = 225; // pixels of path per second
const CROSSING_SPEED = 150;
const HOP_HEIGHT = 34;
const LIGHT_STEPS = 3;
const LINES = ["Hey, I'm Blob!", "Your journey companion", "Scroll to adventure!"];
const MESSAGE = "Hey, I'm Blob, your website journey companion. Scroll to adventure with me!";
const END_MESSAGE = "we made it to the end, yay!";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sections = SECTION_IDS.map((id) => document.getElementById(id));
const footerCopy = document.querySelector(".footer-copy");

const blob = document.createElement("div");
blob.id = "blob-companion";
const blobVisual = document.createElement("div");
blobVisual.className = "blob-visual";
blobVisual.setAttribute("aria-hidden", "true");
blobVisual.innerHTML = blobatar("mansuror", { traits: { shape: 0.35 }, expression: wink });
const message = document.createElement("div");
message.className = "blob-message";
message.setAttribute("role", "status");
message.setAttribute("aria-label", MESSAGE);
message.hidden = true;
const typed = document.createElement("span");
typed.setAttribute("aria-hidden", "true");
message.appendChild(typed);
const endMessage = document.createElement("div");
endMessage.className = "blob-message blob-end-message";
endMessage.setAttribute("role", "status");
endMessage.setAttribute("aria-label", END_MESSAGE);
endMessage.hidden = true;
const endTyped = document.createElement("span");
endTyped.setAttribute("aria-hidden", "true");
endMessage.appendChild(endTyped);
blob.append(blobVisual, message, endMessage);

const shadow = document.createElement("div");
shadow.id = "blob-shadow";

const svgNS = "http://www.w3.org/2000/svg";
const track = document.createElementNS(svgNS, "svg");
track.id = "blob-track";
track.setAttribute("aria-hidden", "true");
const guide = document.createElementNS(svgNS, "path");
track.append(guide);

const lights = Array.from({ length: LIGHT_STEPS }, () => {
    const dot = document.createElement("div");
    dot.className = "blob-light";
    return dot;
});

[blob, shadow, ...lights].forEach((element) => { element.hidden = true; });
document.body.append(track, ...lights, shadow, blob);

let routeLength = 0;
let routePath = "";
let startY = 0;
let endY = 0;
let compact = false;
let skipCrossing = Math.floor(Math.random() * 3);
const heights = new Map();

function chooseRoute() {
    // Cross twice in the three section gaps. Vary which gap gets a quiet turn.
    skipCrossing = (skipCrossing + 1 + Math.floor(Math.random() * 2)) % 3;
}

function pointAt(distance) {
    return guide.getPointAtLength(Math.min(routeLength, Math.max(0, distance)));
}

function targetDistance() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (window.scrollY <= 0) return 0;
    if (window.scrollY >= maxScroll - 1) return routeLength;
    return distanceAtY(startY + (endY - startY) * window.scrollY / maxScroll);
}

function distanceAtY(y) {
    if (y <= startY) return 0;
    if (y >= endY) return routeLength;
    let low = 0;
    let high = routeLength;
    while (high - low > 0.5) {
        const mid = (low + high) / 2;
        // Consecutive scroll positions share most of this search.
        if (!heights.has(mid)) heights.set(mid, pointAt(mid).y);
        if (heights.get(mid) < y) low = mid;
        else high = mid;
    }
    return (low + high) / 2;
}

function buildRoute() {
    const width = window.innerWidth;
    compact = width < 1000;
    const edge = compact ? 14 : 30;
    const clearance = compact ? 24 : 38;
    const hero = document.getElementById("hero-card").getBoundingClientRect();
    const footer = footerCopy.getBoundingClientRect();
    const endX = footer.right + (compact ? 24 : 50);
    endY = footer.top + footer.height / 2 + window.scrollY;
    startY = hero.bottom + window.scrollY + (compact ? 46 : 54);
    let x = (hero.left + hero.right) / 2 - 110;
    let y = startY;
    let path = `M${x} ${y}`;
    let left = true;
    for (const [i, section] of sections.slice(1).entries()) {
        const box = section.querySelector(".section-inner, .contact-container").getBoundingClientRect();
        const top = box.top + window.scrollY - clearance;
        const bottom = box.bottom + window.scrollY + clearance + (compact ? 22 : HOP_HEIGHT);
        if (i && i - 1 !== skipCrossing && top > y) left = !left;

        // Both control points stay in the gutter, even on a narrow phone.
        const gutter = left ? box.left : width - box.right;
        const inset = Math.max(edge, Math.min(gutter / 2, gutter - clearance));
        const lane = left ? inset : width - inset;
        const outer = left ? Math.max(edge, inset - 100) : Math.min(width - edge, lane + 100);
        const bend = y + (top - y) * (i ? .5 : .22);
        path += ` C${x} ${bend} ${lane} ${bend} ${lane} ${top}`;
        const mid = (top + bottom) / 2;
        path += ` C${lane} ${top + 65} ${outer} ${mid - 60} ${outer} ${mid}`;
        path += ` S${lane} ${bottom - 65} ${lane} ${bottom}`;
        x = lane;
        y = bottom;
    }
    // Stay left of the footer links until the campus illustration begins.
    const approach = endY - (width <= 350 ? 42 : 80);
    const rail = Math.min(x, Math.max(edge, width * .03));
    path += ` C${x} ${y + 24} ${rail} ${y + 44} ${rail} ${y + 70}`;
    path += ` L${rail} ${approach} C${rail} ${approach + 12} ${endX} ${approach + 4} ${endX} ${approach + 16} L${endX} ${endY}`;
    if (path === routePath) return false;
    routePath = path;
    heights.clear();
    guide.setAttribute("d", path);
    routeLength = guide.getTotalLength();
    return true;
}

let distance = 0;
let target = 0;
let queued = false;
let scrolled = false;
let dir = 1;
let hovering = false;
let shown = false;
let lastTime = performance.now();
let landingProgress = 1;
let introStarted = false;
let introDone = false;
let introTimer;
let introTyping;
let endState = 0;
let endTimer;
let endTyping;

function pauseIntro() {
    if (message.hidden) return;
    if (introTimer) clearTimeout(introTimer);
    introTimer = null;
    message.hidden = true;
}

function resetEnd() {
    if (!endState) return;
    clearTimeout(endTimer);
    if (endTyping) clearInterval(endTyping);
    endState = 0;
    endTyping = null;
    endMessage.hidden = true;
    endMessage.classList.remove("is-typing");
    endTyped.textContent = "";
    blobVisual.classList.remove("is-celebrating");
    shadow.classList.remove("is-celebrating");
}

function showEnd() {
    blobVisual.classList.remove("is-celebrating");
    shadow.classList.remove("is-celebrating");
    endMessage.hidden = false;
    endState = 3;
    if (reduced) { endTyped.textContent = END_MESSAGE; return; }
    endMessage.classList.add("is-typing");
    let count = 0;
    endTyping = setInterval(() => {
        endTyped.textContent = END_MESSAGE.slice(0, ++count);
        if (count === END_MESSAGE.length) {
            clearInterval(endTyping);
            endTyping = null;
            endMessage.classList.remove("is-typing");
        }
    }, 44);
}

function startEnd() {
    endState = 1;
    endTimer = setTimeout(() => {
        if (reduced) { showEnd(); return; }
        endState = 2;
        blobVisual.classList.add("is-celebrating");
        shadow.classList.add("is-celebrating");
        endTimer = setTimeout(showEnd, 550);
    }, 200);
}

function render(moving = false) {
    const { x, y } = pointAt(distance);
    const remaining = Math.abs(target - distance);
    const phase = (distance % STEP_LENGTH) / STEP_LENGTH;
    const settling = !reduced && !moving && !hovering && landingProgress < 1;
    // Flatten the arc while catching up after a fast scroll or navigation jump.
    let hop = reduced || !moving ? 0 : Math.sin(phase * Math.PI) * Math.min(1, remaining / STEP_LENGTH, 360 / remaining);
    if (settling) hop = Math.sin(landingProgress * Math.PI) ** 2 * 0.35;

    blob.style.setProperty("--bx", `${x}px`);
    blob.style.setProperty("--by", `${y - hop * (compact ? 22 : HOP_HEIGHT)}px`);
    shadow.style.setProperty("--sx", `${x}px`);
    shadow.style.setProperty("--sy", `${y + (compact ? 15 : 24)}px`);
    shadow.style.setProperty("--sscale", String(Math.max(0.2, 1 - hop * 0.65)));
    shadow.style.setProperty("--sopacity", String(0.8 - hop * 0.65));

    const showTrail = moving && !hovering && !reduced;
    const lightEnd = remaining <= STEP_LENGTH ? target : distance + dir * STEP_LENGTH;
    for (let k = 0; k < LIGHT_STEPS; k++) {
        const next = lightEnd - dir * (LIGHT_STEPS - k - 1) * STEP_LENGTH / LIGHT_STEPS;
        const dot = lights[k];
        if (!showTrail || next < 0 || next > routeLength || dir * (next - distance) <= 0) {
            dot.style.setProperty("--lopacity", "0");
            continue;
        }
        const p = pointAt(next);
        dot.style.setProperty("--lx", `${p.x}px`);
        dot.style.setProperty("--ly", `${p.y}px`);
        dot.style.setProperty("--lopacity", String(0.55 - k * 0.16));
    }
    if (shown && !introDone) {
        if (window.scrollY > 0) {
            pauseIntro();
            clearInterval(introTyping);
            introDone = true;
        } else if (moving || settling || remaining > 0) pauseIntro();
        else if (message.hidden) showIntro();
    }
    const atEnd = shown && !moving && !settling && target === routeLength && distance >= routeLength - 1 && message.hidden;
    if (moving || !atEnd) resetEnd();
    if (atEnd && !endState) startEnd();
}

function rebuild() {
    if (blob.classList.contains("is-stomping")) return;
    const follows = shown && !reduced && blob.parentElement !== footerCopy;
    const previousY = follows ? pointAt(distance).y : 0;
    const changed = buildRoute();
    target = targetDistance();
    if (!follows) {
        distance = target;
        render();
        return;
    }
    if (changed) {
        distance = distanceAtY(previousY);
        render(!hovering && distance !== target && landingProgress === 0);
    }
    if (!hovering && distance !== target) wake();
}

function wake() {
    if (queued || !shown || blob.parentElement === footerCopy) return;
    queued = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
}

function frame(now) {
    queued = false;
    if (blob.parentElement === footerCopy) return;
    const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;
    if (scrolled) {
        scrolled = false;
        const atEnd = distance >= routeLength - 1 && dir > 0;
        const atStart = distance <= 1 && dir < 0;
        if ((atEnd && window.scrollY < document.documentElement.scrollHeight - window.innerHeight - 1) ||
            (atStart && window.scrollY > 0)) {
            chooseRoute();
            buildRoute();
            distance = atEnd ? routeLength : 0;
        }
        target = targetDistance();
    }
    const previous = distance;
    if (!hovering && distance !== target) {
        const delta = target - distance;
        dir = delta > 0 ? 1 : -1;
        const from = pointAt(distance);
        const ahead = pointAt(distance + dir * 12);
        const horizontal = Math.abs(ahead.x - from.x);
        const vertical = Math.abs(ahead.y - from.y);
        const crossing = Math.max(0, Math.min(1, (2 * horizontal - vertical) / Math.max(.01, vertical)));
        const step = (SPEED - (SPEED - CROSSING_SPEED) * crossing) * dt;
        distance += Math.max(-step, Math.min(step, delta));
    }
    const moving = distance !== previous;
    if (moving) landingProgress = 0;
    else if (hovering) landingProgress = 1;
    else landingProgress = Math.min(1, landingProgress + dt / 0.4);
    render(moving);
    if (!hovering && (distance !== target || landingProgress < 1)) {
        queued = true;
        requestAnimationFrame(frame);
    }
}

function showIntro() {
    message.hidden = false;
    const finish = () => { introDone = true; message.hidden = true; render(); };
    if (introStarted) {
        if (!introTyping) introTimer = setTimeout(finish, 2500);
        return;
    }
    introStarted = true;
    if (reduced) {
        typed.textContent = LINES.at(-1);
        introTimer = setTimeout(finish, 2500);
        return;
    }
    message.classList.add("is-typing");
    let line = 0;
    let count = 0;
    let deleting = false;
    let pause = 0;
    introTyping = setInterval(() => {
        if (message.hidden) return;
        if (pause > 0) { pause--; return; }
        count += deleting ? -1 : 1;
        typed.textContent = LINES[line].slice(0, count);
        if (count === LINES[line].length) {
            if (line < LINES.length - 1) {
                deleting = true;
                pause = 12;
                return;
            }
            clearInterval(introTyping);
            introTyping = null;
            message.classList.remove("is-typing");
            introTimer = setTimeout(finish, 2500);
        } else if (count === 0) {
            deleting = false;
            line++;
            pause = 4;
        }
    }, 44);
}

function showCompanion() {
    shown = true;
    [blob, shadow, ...lights].forEach((element) => { element.hidden = false; });
    render();
}

if (!footerCopy || sections.some((section, i) => !section || !(i ? section.querySelector(".section-inner, .contact-container") : document.getElementById("hero-card")))) {
    [track, ...lights, shadow, blob].forEach((element) => { element.hidden = true; });
} else {
    rebuild();
    const card = document.getElementById("hero-card");
    const entrance = [blob, shadow, card];
    card.addEventListener("hero-card-stomp", () => {
        if (reduced || window.scrollY > 0) return;
        // Measure the resting card before its launch changes the bounding box.
        rebuild();
        blob.hidden = shadow.hidden = false;
        // Keep the landing in view even when the greeting sits below the fold.
        const offset = Math.min(0, window.innerHeight - startY - (compact ? 24 : 38));
        entrance.forEach((element) => {
            element.style.setProperty("--stomp-offset", `${offset}px`);
            element.classList.add("is-stomping");
        });
    }, { once: true });
    card.addEventListener("hero-card-reveal", () => {
        entrance.forEach((element) => {
            element.classList.remove("is-stomping");
            element.style.removeProperty("--stomp-offset");
        });
        rebuild();
        showCompanion();
    }, { once: true });
    window.addEventListener("resize", rebuild);
    if (window.ResizeObserver) {
        const observer = new window.ResizeObserver(rebuild);
        observer.observe(document.body);
        observer.observe(footerCopy);
    }
    if (reduced) {
        lights.forEach((light) => { light.style.display = "none"; });
        let settleTimer;
        window.addEventListener("scroll", () => {
            if (blob.parentElement === footerCopy) return;
            distance = target = targetDistance();
            render(true);
            if (settleTimer) clearTimeout(settleTimer);
            settleTimer = setTimeout(() => render(), 200);
        });
    } else {
        window.addEventListener("scroll", () => {
            scrolled = true;
            wake();
        }, { passive: true });
        blob.addEventListener("pointerenter", event => { if (event.pointerType === "touch") return; hovering = true; blobVisual.classList.add("is-hovered"); shadow.classList.add("is-hovered"); });
        blob.addEventListener("pointerleave", () => { hovering = false; blobVisual.classList.remove("is-hovered"); shadow.classList.remove("is-hovered"); wake(); });
    }
}
