const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(`${__dirname}/blob-companion.js`, "utf8");
const sectionTops = [0, 950, 2500, 3900, 5500];
const contentHeights = [500, 1050, 900, 1150, 800];

function run(reduced = false, pointAtLength = distance => ({ x: 610 + distance * 240 / 9000, y: 654 + distance * 6411 / 9000 }), random = Math.random) {
    const nodes = [];
    const frames = [];
    const windowEvents = new Map();
    const timeouts = [];
    const intervals = [];
    let now = 0;
    let resizeBody;
    let footerExtra = 0;
    let scroll = 0;
    const window = {
        Blobatar: { blobatar: () => "<svg></svg>" },
        BlobatarExpression: { wink: {} },
        matchMedia: () => ({ matches: reduced }),
        innerWidth: 1440, innerHeight: 900,
        get scrollY() { return scroll; },
        set scrollY(value) { scroll = value; windowEvents.get("scroll")?.(); },
        addEventListener: (type, handler) => windowEvents.set(type, handler),
        ResizeObserver: class { constructor(handler) { resizeBody = handler; } observe() {} },
    };
    function element() {
        const styles = new Map();
        const events = new Map();
        const classes = new Set();
        return {
            styles, events, classes,
            style: { setProperty: (key, value) => styles.set(key, value), removeProperty: key => styles.delete(key) },
            classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name), contains: (name) => classes.has(name), toggle: (name, on) => on ? classes.add(name) : classes.delete(name) },
            setAttribute(key, value) { this[key] = value; },
            addEventListener: (type, handler) => events.set(type, handler),
            append(...children) { this.children = children; },
            appendChild(child) { (this.children ||= []).push(child); },
            getTotalLength: () => 9000,
            getPointAtLength: pointAtLength,
        };
    }
    const sections = new Map(sectionTops.map((top, i) => {
        const rect = (left, width, offset = 0, height = contentHeights[i]) => ({ ...element(), getBoundingClientRect: () => ({
            top: top + 100 + offset - window.scrollY, bottom: top + 100 + offset + height - window.scrollY,
            left, right: left + width, width, height,
        }) });
        const content = i === 0 ? {
            ...element(), getBoundingClientRect: () => rect((window.innerWidth - 850) / 2, 850).getBoundingClientRect(),
        } : rect(170, i === 1 ? 570 : 1100);
        const column = i === 2 ? 170 : 930;
        const parts = {
            ".story": rect(170, 490, 190, 420),
            ".chapter": rect(column, 340, 0, 435),
            ".chap-photo": rect(column, 340, 105, 330),
            ".project-list": rect(610, 660),
            ".jobs": rect(170, 660),
            ".contact-container > div": rect(170, 660, 280, 280),
            ".drink": rect(930, 340, 60, 660),
        };
        return [["hero-section", "about", "projects", "experience", "contact"][i], {
            querySelector: selector => parts[selector] ?? content,
            getBoundingClientRect: () => ({ bottom: top + contentHeights[i] + 200 - window.scrollY }),
        }];
    }));
    const footerCopy = { getBoundingClientRect: () => ({ top: 7050 - window.scrollY, height: 30, right: window.innerWidth / 2 + 80 + footerExtra }) };
    const footerHeading = { getBoundingClientRect: () => ({ top: 7031 - window.scrollY, height: 50, left: 786 + footerExtra, width: 400 }) };
    const document = {
        documentElement: { scrollHeight: 7200 },
        getElementById: (id) => id === "hero-card" ? sections.get("hero-section").querySelector() : sections.get(id),
        querySelector: selector => selector === ".footer-copy" ? footerCopy : selector === ".footer-heading" ? footerHeading : null,
        createElement: element,
        createElementNS: element,
        body: { append: (...items) => nodes.push(...items) },
    };
    vm.runInNewContext(source, {
        Math: Object.assign(Object.create(Math), { random }),
        window, document, performance: { now: () => now }, requestAnimationFrame: (frame) => frames.push(frame),
        setTimeout: (fn, delay) => { const timer = { fn, delay, active: true }; timeouts.push(timer); return timer; },
        clearTimeout: (timer) => { timer.active = false; },
        setInterval: (fn, delay) => { const timer = { fn, delay, active: true }; intervals.push(timer); return timer; },
        clearInterval: (timer) => { if (timer) timer.active = false; },
    });
    const card = document.getElementById("hero-card");
    return {
        window, nodes, frames, windowEvents, timeouts, intervals, resizeBody, card, footerCopy,
        setFooterExtra(value) { footerExtra = value; resizeBody(); },
        stomp() { card.events.get("hero-card-stomp")(); },
        reveal() { card.events.get("hero-card-reveal")(); },
        runTimeout(delay) { const index = timeouts.findIndex((timer) => timer.delay === delay && timer.active); assert.notEqual(index, -1); const timer = timeouts.splice(index, 1)[0]; timer.active = false; timer.fn(); },
        step(ms = 50) { now += ms; frames.shift()?.(now); },
    };
}

const page = run();
const [track, first, second, third, shadow, blob] = page.nodes;
const [visual, bubble, endBubble] = blob.children;
const typed = bubble.children[0];
const endTyped = endBubble.children[0];
assert.equal(visual["aria-hidden"], "true");
assert.equal(blob.hidden, true);
assert.equal(bubble.hidden, true);
assert.equal(endBubble.hidden, true);
assert.equal(page.frames.length, 0);
page.stomp();
assert.equal(blob.hidden, false);
assert.equal(shadow.hidden, false);
assert.equal(blob.classes.has("is-stomping"), true);
assert.equal(shadow.classes.has("is-stomping"), true);
assert.equal(page.card.classes.has("is-stomping"), true);
assert.equal(first.hidden, true);
assert.equal(bubble.hidden, true);
assert.equal(page.frames.length, 0);
assert.equal(page.intervals.length, 0);
page.reveal();
assert.equal(blob.classes.has("is-stomping"), false);
assert.equal(shadow.classes.has("is-stomping"), false);
assert.equal(page.card.classes.has("is-stomping"), false);
assert.equal(blob.hidden, false);
assert.equal(bubble.hidden, false);
assert.equal(page.frames.length, 0);
assert.equal(page.intervals[0].delay, 44);
page.intervals[0].fn();
assert.equal(typed.textContent, "H");
const path = track.children[0].d;
assert.match(path, /^M610 654 C/); // land 54px below the card, left of center
assert.match(path, / 850 7065$/);
page.setFooterExtra(20);
assert.match(track.children[0].d, / 870 7065$/);
page.setFooterExtra(0);
assert.equal(track.children[0].d, path);
const variants = [0, .4, .8].map(seed => run(false, undefined, () => seed).nodes[0].children[0].d);
assert.equal(new Set(variants).size, 3);
for (const route of variants) {
    const segments = [...route.matchAll(/[MC]([^MC]+)/g)].map(match => match[1].trim().split(/\s+/).map(Number));
    const heights = segments.flatMap(values => values.filter((_, index) => index % 2 === 1));
    assert.ok(heights.every((value, index) => !index || value >= heights[index - 1]));
    const stops = segments.map(values => values.at(-2));
    assert.ok(stops[2] > 740 && stops[2] < 1440); // About's open window beside the story
    assert.ok(stops[6] > 170 && stops[6] < 510); // Projects photo and its column gap
    assert.equal(stops[7], 560);
    assert.ok(stops[11] > 930 && stops[11] < 1270); // Experience photo and its mirrored gap
    assert.equal(stops[12], 880);
    assert.ok(stops[15] > 930 && stops[15] < 1270); // Contact photo, away from the email link
}
assert.equal(first.styles.get("--lopacity"), "0"); // idle dots are hidden

page.window.scrollY = 6200;
page.window.scrollY = 6300;
assert.equal(page.frames.length, 1); // coalesce scroll events
const beforeMove = parseFloat(shadow.styles.get("--sy"));
page.step();
assert.ok(parseFloat(shadow.styles.get("--sy")) > beforeMove);
assert.equal(first.styles.get("--lopacity"), "0.55");
assert.ok(parseFloat(first.styles.get("--ly")) > parseFloat(blob.styles.get("--by")));
assert.ok(parseFloat(third.styles.get("--lopacity")) > 0);
assert.ok(Math.abs(parseFloat(second.styles.get("--ly")) - parseFloat(first.styles.get("--ly")) - 60 * 6411 / 9000) < 0.01);
assert.ok(Math.abs(parseFloat(third.styles.get("--ly")) - parseFloat(second.styles.get("--ly")) - 60 * 6411 / 9000) < 0.01);
assert.equal(bubble.hidden, true); // movement interrupts the intro
assert.equal(typed.textContent, "H");
assert.equal(page.intervals[0].active, false);
for (let i = 0; i < 20; i++) page.intervals[0].fn();
assert.equal(typed.textContent, "H"); // a queued tick cannot restart the greeting
const nearby = run();
nearby.reveal();
nearby.window.scrollY = 100;
nearby.step();
assert.equal(shadow.styles.get("--sy"), nearby.nodes[4].styles.get("--sy")); // both jumps move one step at the same speed
assert.ok(Math.abs(parseFloat(shadow.styles.get("--sy")) - beforeMove - 787.5 * .05 * 6411 / 9000) < 1e-9);
assert.ok(Number(visual.styles.get("--bscale")) > 1 && Number(visual.styles.get("--bscale")) <= 1.08);
blob.events.get("pointerenter")({ pointerType: "touch" });
assert.equal(shadow.classes.has("is-hovered"), false);
blob.events.get("pointerenter")({ pointerType: "mouse" });
assert.equal(shadow.classes.has("is-hovered"), true);
page.step();
assert.equal(first.styles.get("--lopacity"), "0");
assert.equal(bubble.hidden, true); // hovering during a journey does not restart speech
assert.equal(shadow.styles.get("--sscale"), "1");
assert.equal(shadow.styles.get("--sopacity"), "0.8");
assert.equal(visual.styles.get("--bscale"), "1");
assert.equal(parseFloat(shadow.styles.get("--sy")) - parseFloat(blob.styles.get("--by")), 24);
blob.events.get("pointerleave")();
assert.equal(shadow.classes.has("is-hovered"), false);
page.step();
assert.equal(first.styles.get("--lopacity"), "0.55");
for (let i = 0; i < 900; i++) page.step();
assert.equal(bubble.hidden, true);
assert.equal(typed.textContent, "H");
assert.equal(shadow.styles.get("--sscale"), "1");
assert.equal(shadow.styles.get("--sopacity"), "0.8");
assert.equal(parseFloat(shadow.styles.get("--sy")) - parseFloat(blob.styles.get("--by")), 24);
assert.equal(page.frames.length, 0); // idle companion sleeps
assert.equal(page.intervals.length, 1); // movement never starts a second introduction

const greeting = run();
greeting.reveal();
const introBubble = greeting.nodes[5].children[1];
const introText = introBubble.children[0];
const introTyping = greeting.intervals[0];
introTyping.fn();
introTyping.fn();
assert.equal(introText.textContent, "He");
let erased = false;
let secondLine = false;
let previousLength = introText.textContent.length;
for (let i = 0; i < 200 && introTyping.active; i++) {
    introTyping.fn();
    erased ||= introText.textContent.length < previousLength;
    secondLine ||= introText.textContent === "Your journey companion";
    previousLength = introText.textContent.length;
}
assert.equal(introTyping.active, false);
assert.equal(erased, true);
assert.equal(secondLine, true);
assert.equal(introText.textContent, "Scroll to adventure!");
assert.equal(introBubble.classes.has("is-typing"), false);
assert.equal(introBubble.hidden, false);
greeting.runTimeout(2500);
assert.equal(introBubble.hidden, true);

for (let i = 0; i < 360; i++) page.step();
assert.ok(Math.abs(parseFloat(blob.styles.get("--by")) - 7065) < 0.1); // footer text baseline
assert.ok(Math.abs(parseFloat(blob.styles.get("--bx")) - 850) < 1); // 50px right of footer copy
assert.equal(endBubble.hidden, true);
page.runTimeout(200);
assert.equal(visual.classes.has("is-celebrating"), true);
assert.equal(shadow.classes.has("is-celebrating"), true);
assert.equal(endBubble.hidden, true);
page.runTimeout(550);
assert.equal(visual.classes.has("is-celebrating"), false);
assert.equal(endBubble.hidden, false);
assert.equal(endBubble.classes.has("is-typing"), true);
const outroTyping = page.intervals.at(-1);
assert.equal(outroTyping.delay, 44);
outroTyping.fn();
assert.equal(endTyped.textContent, "w");
for (let i = 1; i < 27; i++) outroTyping.fn();
assert.equal(endTyped.textContent, "we made it to the end, yay!");
assert.equal(endBubble.classes.has("is-typing"), false);
assert.equal(first.styles.get("--lopacity"), "0");
const endY = blob.styles.get("--by");
blob.events.get("pointerenter")({ pointerType: "mouse" });
for (let i = 0; i < 5; i++) page.step();
assert.equal(blob.styles.get("--by"), endY); // hover never moves its hit box
assert.equal(endBubble.hidden, false);
blob.events.get("pointerleave")();
page.window.scrollY = 0;
page.step();
const returnPath = track.children[0].d;
assert.notEqual(returnPath, path); // new route when leaving the footer
assert.equal(endBubble.hidden, true);
assert.ok(parseFloat(first.styles.get("--ly")) < parseFloat(blob.styles.get("--by")));
assert.equal(first.styles.get("--lopacity"), "0.55");
for (let i = 0; i < 900; i++) page.step();
page.window.scrollY = 6300;
page.step();
assert.notEqual(track.children[0].d, returnPath); // new route when leaving the top
page.window.innerWidth = 1600;
page.windowEvents.get("resize")();
assert.match(track.children[0].d, /^M690 654 /);
page.resizeBody();

const crossing = run(false, distance => ({ x: 610 + distance, y: 654 }));
const crossingBlob = crossing.nodes[5];
crossing.reveal();
crossing.window.scrollY = 6300;
crossing.step();
assert.equal(parseFloat(crossingBlob.styles.get("--bx")) - 610, 525 * .05);

const reflow = run();
const reflowBlob = reflow.nodes[5];
const reflowShadow = reflow.nodes[4];
reflow.reveal();
reflow.window.scrollY = 6300;
reflow.step();
const beforeReflow = reflowBlob.styles.get("--by");
reflow.resizeBody();
assert.equal(reflowBlob.styles.get("--by"), beforeReflow);
const beforePathChange = parseFloat(reflowShadow.styles.get("--sy"));
reflow.setFooterExtra(60);
assert.ok(Math.abs(parseFloat(reflowShadow.styles.get("--sy")) - beforePathChange) < .5);
reflow.step();
assert.ok(parseFloat(reflowShadow.styles.get("--sy")) > beforePathChange);

const docking = run();
const dockedBlob = docking.nodes[5];
docking.reveal();
docking.window.scrollY = 500;
assert.equal(docking.frames.length, 1);
dockedBlob.parentElement = docking.footerCopy;
const beforeDocking = dockedBlob.styles.get("--by");
docking.step();
docking.window.scrollY = 1000;
assert.equal(docking.frames.length, 0);
assert.equal(dockedBlob.styles.get("--by"), beforeDocking);
dockedBlob.parentElement = null;
docking.window.scrollY = 1100;
docking.step();
assert.notEqual(dockedBlob.styles.get("--by"), beforeDocking);

const still = run(true);
assert.equal(still.frames.length, 0);
assert.equal(still.nodes[0].style.display, undefined);
assert.equal(still.nodes[4].style.display, undefined);
assert.ok(Math.abs(parseFloat(still.nodes[5].styles.get("--by")) - 654) < 0.1);
still.stomp();
assert.equal(still.nodes[5].hidden, true);
assert.equal(still.nodes[4].hidden, true);
assert.equal(still.nodes[5].classes.has("is-stomping"), false);
still.reveal();
assert.equal(still.nodes[5].children[1].children[0].textContent, "Scroll to adventure!");
assert.equal(still.intervals.length, 0);
still.window.scrollY = 6300;
assert.equal(still.nodes[5].children[1].hidden, true);
assert.equal(still.timeouts.some((timer) => timer.delay === 2500 && timer.active), false);
assert.equal(still.nodes[5].children[2].hidden, true);
still.window.scrollY = 0;
assert.equal(still.timeouts.filter((timer) => timer.delay === 200 && timer.active).length, 1);
still.window.scrollY = 6300;
still.runTimeout(200); // settling at the footer never replays the hero greeting
assert.equal(still.nodes[5].children[1].hidden, true);
assert.equal(still.nodes[5].children[2].hidden, true);
still.runTimeout(200);
assert.equal(still.nodes[5].children[2].hidden, false);
assert.equal(still.nodes[5].children[2].children[0].textContent, "we made it to the end, yay!");
still.window.scrollY = 0;
assert.equal(still.nodes[5].children[2].hidden, true);

const interrupted = run();
const [, , , , interruptedShadow, interruptedBlob] = interrupted.nodes;
const interruptedBubble = interruptedBlob.children[1];
interrupted.reveal();
for (let i = 0; i < 200 && interrupted.intervals[0].active; i++) interrupted.intervals[0].fn();
assert.equal(interruptedBubble.hidden, false);
interrupted.window.scrollY = 1400;
interrupted.step();
assert.equal(interruptedBubble.hidden, true);
assert.equal(interrupted.timeouts.some((timer) => timer.delay === 2500 && timer.active), false);
assert.ok(parseFloat(interruptedShadow.styles.get("--sscale")) < 1); // still hops while travelling
for (const scrollY of [1400, 1600, 1100, 2500]) {
    interrupted.window.scrollY = scrollY;
    for (let i = 0; i < 220; i++) interrupted.step();
    assert.equal(interruptedBubble.hidden, true);
    assert.equal(interruptedShadow.styles.get("--sscale"), "1");
    assert.equal(interruptedShadow.styles.get("--sopacity"), "0.8");
    assert.equal(parseFloat(interruptedShadow.styles.get("--sy")) - parseFloat(interruptedBlob.styles.get("--by")), 24);
    assert.equal(interruptedBubble.children[0].textContent, "Scroll to adventure!");
    assert.equal(interrupted.intervals.length, 1);
    assert.equal(interrupted.intervals.filter((timer) => timer.active).length, 0);
}
assert.ok(!interrupted.timeouts.some(timer => timer.active));
interrupted.window.scrollY = 1500;
for (let i = 0; i < 150; i++) interrupted.step();
assert.equal(interruptedBubble.hidden, true); // a finished introduction does not repeat
assert.equal(interrupted.intervals.filter((timer) => timer.active).length, 0);

const earlyScroll = run();
earlyScroll.window.scrollY = 1400;
earlyScroll.stomp();
assert.equal(earlyScroll.nodes[5].hidden, true);
earlyScroll.reveal();
assert.equal(earlyScroll.nodes[5].children[1].hidden, true);
assert.equal(earlyScroll.intervals.length, 0);
for (let i = 0; i < 150; i++) earlyScroll.step();
assert.equal(earlyScroll.nodes[5].children[1].hidden, true);

const stompLayout = run();
const stompTrack = stompLayout.nodes[0];
const initialStompPath = stompTrack.children[0].d;
stompLayout.stomp();
stompLayout.window.innerWidth = 1600;
stompLayout.windowEvents.get("resize")();
stompLayout.resizeBody();
assert.equal(stompTrack.children[0].d, initialStompPath);
stompLayout.reveal();
assert.match(stompTrack.children[0].d, /^M690 654 /);
assert.notEqual(stompTrack.children[0].d, initialStompPath);
assert.equal(stompLayout.frames.length, 0);

const narrow = run();
narrow.window.innerWidth = 390;
narrow.stomp();
assert.equal(narrow.nodes[5].hidden, false);
assert.match(narrow.nodes[0].children[0].d, /^M85 646 /);
assert.equal(narrow.nodes[5].classes.has("is-stomping"), true);
narrow.reveal();
assert.equal(narrow.nodes[5].hidden, false);
assert.equal(narrow.frames.length, 0);

const landscape = run();
landscape.window.innerWidth = 750;
landscape.window.innerHeight = 342;
landscape.stomp();
for (const element of [landscape.card, landscape.nodes[4], landscape.nodes[5]]) {
    assert.equal(element.styles.get("--stomp-offset"), "-328px");
}
landscape.reveal();
assert.equal(landscape.card.styles.has("--stomp-offset"), false);

const approach = run();
const approachLights = approach.nodes.slice(1, 4);
const approachBlob = approach.nodes[5];
approach.reveal();
for (const scrollY of [1400, 700, 6300, 0]) {
    approach.window.scrollY = scrollY;
    const counts = [];
    let finalDots;
    for (let i = 0; i < 900; i++) {
        approach.step();
        const visible = approachLights.filter((dot) => parseFloat(dot.styles.get("--lopacity")) > 0);
        if (counts.at(-1) !== visible.length) counts.push(visible.length);
        if (visible.length === 2 && !finalDots) {
            finalDots = approachLights.map((dot) => ({ x: dot.styles.get("--lx"), y: dot.styles.get("--ly") }));
        }
        if (finalDots) {
            for (const dot of visible) {
                const point = finalDots[approachLights.indexOf(dot)];
                assert.equal(dot.styles.get("--lx"), point.x);
                assert.equal(dot.styles.get("--ly"), point.y); // remaining dots stay still as Blob reaches them
            }
        }
        if (visible.length === 0) break;
    }
    assert.deepEqual(counts, [3, 2, 1, 0]);
    assert.ok(finalDots);
    assert.equal(approachBlob.styles.get("--bx"), finalDots[2].x);
    assert.equal(approachBlob.styles.get("--by"), finalDots[2].y); // stops at the final dot in both directions
    for (let i = 0; i < 10; i++) approach.step();
    assert.ok(approachLights.every((dot) => dot.styles.get("--lopacity") === "0"));
}
approach.window.scrollY = 700;
for (let i = 0; i < 100; i++) approach.step();
approach.window.scrollY = 710;
approach.step(1000 / 120);
assert.equal(approachLights.filter((dot) => parseFloat(dot.styles.get("--lopacity")) > 0).length, 1);
assert.ok(parseFloat(approachLights[2].styles.get("--ly")) > parseFloat(approach.nodes[4].styles.get("--sy")) - 24);
for (let i = 0; i < 10; i++) approach.step();
assert.ok(approachLights.every((dot) => dot.styles.get("--lopacity") === "0"));

for (const frameMs of [1000 / 60, 1000 / 120]) {
    const landing = run();
    const [, landingLight, , , landingShadow, landingBlob] = landing.nodes;
    const landingBubble = landingBlob.children[1];
    landing.reveal();
    landing.window.scrollY = 1400;
    let arrived = false;
    for (let i = 0; i < Math.ceil(10000 / frameMs); i++) {
        const previousY = landingShadow.styles.get("--sy");
        landing.step(frameMs);
        if (previousY === landingShadow.styles.get("--sy") && landingLight.styles.get("--lopacity") === "0") {
            arrived = true;
            break;
        }
    }
    assert.equal(arrived, true);
    const groundY = parseFloat(landingShadow.styles.get("--sy")) - 24;
    const heights = [];
    for (let i = 0; i < Math.ceil(600 / frameMs); i++) {
        const height = groundY - parseFloat(landingBlob.styles.get("--by"));
        heights.push(height);
        assert.equal(parseFloat(landingShadow.styles.get("--sy")), groundY + 24);
        assert.ok(Math.abs(parseFloat(landingShadow.styles.get("--sscale")) - (1 - height / 34 * 0.65)) < 1e-9);
        if (height > 0) assert.equal(landingBubble.hidden, true); // the greeting stays at the hero
        landing.step(frameMs);
    }
    assert.ok(Math.max(...heights) > 8 && Math.max(...heights) <= 12); // one small final bounce
    assert.ok(heights.every((height, i) => i === 0 || Math.abs(height - heights[i - 1]) < 2));
    assert.equal(heights.at(-1), 0);
    assert.equal(landingShadow.styles.get("--sscale"), "1");
    assert.equal(landingShadow.styles.get("--sopacity"), "0.8");
    assert.equal(landingBubble.hidden, true);
    landing.window.scrollY = 1420;
    for (let i = 0; i < 10; i++) landing.step(frameMs);
    assert.ok(parseFloat(landingShadow.styles.get("--sy")) - parseFloat(landingBlob.styles.get("--by")) > 24);
    landing.window.scrollY = 1600;
    landing.step(frameMs);
    assert.equal(landingBubble.hidden, true);
    assert.equal(landingLight.styles.get("--lopacity"), "0.55"); // movement interrupts the final bounce
    for (let i = 0; i < Math.ceil(1800 / frameMs); i++) landing.step(frameMs);
    assert.equal(landingShadow.styles.get("--sscale"), "1");
    assert.equal(landingBubble.hidden, true);
    assert.equal(landing.intervals.length, 1);
}

function entrance({ reduced = false, scrollY = 0, hash = "", companion = true, supported = true, launch = true } = {}) {
    const events = [];
    const animations = [];
    let finish;
    let cancel;
    const finished = { then(done, interrupted) { finish = done; cancel = interrupted; } };
    const card = {
        inert: true,
        style: {},
        dispatchEvent(event) { events.push(event.type); },
        getAnimations: () => launch ? [{ animationName: "hero-card-launch", finished }] : [],
        animate: supported ? (keyframes, options) => {
            animations.push({ keyframes, options });
            return { finished };
        } : undefined,
    };
    vm.runInNewContext(fs.readFileSync(`${__dirname}/script.js`, "utf8") + "\nApp.animateHeroCard();", {
        document: { getElementById: (id) => id === "hero-card" ? card : id === "blob-companion" && companion, querySelector: () => null, addEventListener() {} },
        window: { matchMedia: () => ({ matches: reduced }), scrollY },
        location: { hash }, Event,
    });
    return { card, events, animations, finish: () => finish(), cancel: () => cancel() };
}

for (const complete of ["finish", "cancel"]) {
    const handoff = entrance();
    assert.deepEqual(handoff.events, ["hero-card-stomp"]);
    assert.equal(handoff.animations.length, 0);
    assert.equal(handoff.card.inert, true);
    handoff[complete]();
    assert.deepEqual(handoff.events, ["hero-card-stomp", "hero-card-reveal"]);
    assert.equal(handoff.card.style.opacity, "1");
    assert.equal(handoff.card.inert, false);
}
const missingLaunch = entrance({ launch: false });
assert.equal(missingLaunch.animations.length, 1);
missingLaunch.finish();
assert.equal(missingLaunch.card.inert, false);
for (const options of [{ scrollY: 100 }, { companion: false }, { hash: "#about" }]) {
    const plain = entrance(options);
    assert.deepEqual(plain.events, []);
    assert.equal(plain.animations.length, 1);
    plain.finish();
    assert.deepEqual(plain.events, ["hero-card-reveal"]);
}
for (const options of [{ reduced: true }, { supported: false }]) {
    const instant = entrance(options);
    assert.equal(instant.card.style.opacity, "1");
    assert.equal(instant.animations.length, 0);
    assert.deepEqual(instant.events, ["hero-card-reveal"]);
}
