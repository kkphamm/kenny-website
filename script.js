const App = {
    elems: {
        logo: document.getElementById('site-logo'),
        sideNavLinks: document.querySelector('.side-nav-links'),
        thumb: document.querySelector('.side-nav-thumb'),
        hero: document.getElementById('hero-section'),
        hamburger: document.getElementById('mobile-menu-toggle'),
    },

    init() {
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        if (!location.hash) window.scrollTo(0, 0);
        const yearEl = document.getElementById('copyright-year');
        if (yearEl) yearEl.textContent = new Date().getFullYear();
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || location.hash) {
            document.getElementById('name-display').classList.add('is-collapsed');
            this.elems.logo.classList.add('is-ready');
            this.elems.sideNavLinks.classList.add('is-ready');
            this.animateHeroCard();
        } else {
            document.querySelector('.hero-card').inert = true;
            this.animateName();
        }
        this.initTheme();
        this.setupEventListeners();
        this.initScrollReveal();
        this.initActiveLinkObserver();
        this.initProjectDemo();
        this.initHeroCard();
        this.initScreenshots();
        this.initNavHighlight();
        this.initSkillsFilter();
        this.initExpCards();
    },

    initTheme() {
        const root = document.documentElement;
        const button = document.getElementById('theme-toggle');
        const meta = document.querySelector('meta[name="theme-color"]');
        meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
        button.hidden = false;
        button.setAttribute('aria-pressed', String(root.dataset.theme === 'light'));

        const switchTheme = () => {
            const light = root.dataset.theme !== 'light';
            root.dataset.theme = light ? 'light' : 'dark';
            button.setAttribute('aria-pressed', String(light));
            meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
            try { sessionStorage.setItem(themeKey, root.dataset.theme); }
            catch { /* The switch still works for this page. */ }
        };

        button.addEventListener('click', () => {
            if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
                switchTheme();
                return;
            }
            const rect = button.getBoundingClientRect();
            root.style.setProperty('--theme-origin', `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`);
            document.startViewTransition(switchTheme);
        });
    },

    animateName() {
        const container = document.getElementById('name-display');
        const text = 'Kenny Pham';

        const letters = document.createElement('span');
        letters.className = 'name-letters';
        letters.setAttribute('aria-hidden', 'true');
        [...text].forEach((char, i) => {
            const span = document.createElement('span');
            // NBSP: a plain space in an inline-block span collapses to nothing.
            span.textContent = char === ' ' ? ' ' : char;
            span.style.animation = `fallIn 0.7s cubic-bezier(0.22, 1, 0.36, 1) ${i * 0.07}s forwards`;
            letters.appendChild(span);
        });
        container.innerHTML = '';
        container.appendChild(letters);

        // Let the settled name sit for a beat before it swooshes into the
        // corner logo, then bring in the rest of the site right behind it.
        const lettersSettleAt = text.length * 70 + 700;
        const restBeat = 130;
        setTimeout(() => this.swooshNameToLogo(), lettersSettleAt + restBeat);
    },

    // FLIP: the full name shrinks/flies from the hero into the corner logo's
    // exact spot while fading out, timed against the logo fading/popping in
    // there — reads as "Kenny Pham" becoming "KP", not two separate fades.
    // The companion starts the card handoff once the name is near the logo.
    swooshNameToLogo() {
        const name = document.getElementById('name-display');
        const logo = this.elems.logo;
        const postKpBeat = 150;

        const revealRest = () => {
            this.elems.sideNavLinks.classList.add('is-ready');
            this.elems.sideNavLinks.querySelectorAll('a').forEach((a, i) => {
                setTimeout(() => a.style.animation = 'fallIn 0.4s ease-out forwards', i * 50);
            });
            this.animateHeroCard();
        };

        logo.classList.add('is-ready');

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            name.classList.add('is-collapsed');
            name.style.opacity = '0';
            setTimeout(revealRest, postKpBeat);
            return;
        }

        const from = name.getBoundingClientRect();
        const to = logo.getBoundingClientRect();
        const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
        const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
        // offsetHeight (layout-based, ignores the logo's own scale-in
        // transform which is still mid-transition here) rather than the
        // transformed getBoundingClientRect height, so the target size is
        // the logo's true settled size, not a mid-transition snapshot.
        const scale = Math.max(0.12, logo.offsetHeight / name.offsetHeight);

        const fly = name.animate([
            { transform: 'translate(0, 0) scale(1)', opacity: 1 },
            { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0, offset: 0.85 },
            { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0 },
        ], { duration: 1300, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' });

        setTimeout(revealRest, 320);

        // Collapse the layout space only after the fly finishes (name is
        // already invisible by then) — collapsing earlier would clip the
        // still-flying, still-visible text via .name-letters' overflow:hidden.
        fly.finished.then(() => {
            name.classList.add('is-collapsed');
        });
    },

    // Share one entrance beat with the companion, then release the card for tilt/flip.
    animateHeroCard() {
        const card = document.getElementById('hero-card');
        if (!card) return;
        const announce = () => {
            card.inert = false;
            card.dispatchEvent(new Event('hero-card-reveal'));
        };
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !card.animate) {
            card.style.opacity = '1';
            announce();
            return;
        }

        const companion = !location.hash && window.scrollY === 0 && document.getElementById('blob-companion');
        card.style.opacity = '1';
        let entrance;
        if (companion) {
            card.dispatchEvent(new Event('hero-card-pull'));
            // Keep the bottom edge attached to Blob through the wind-up, pull and release.
            const beats = [
                [0, -86, 76, -3, 0],
                [.18, -98, 76, -3, 0],
                [.31, -106, 60, -3, 1],
                [.7, 7, -2, .6, 1],
                [.86, -2, 1, -.2, 1],
                [1, 0, 0, 0, 1],
            ];
            const timing = { duration: 1100 };
            const pull = beats.map(([offset, y]) => ({
                offset, translate: `0 ${y}px`,
                easing: offset === .31 ? 'cubic-bezier(.22,.72,.24,1)' : 'ease-in-out',
            }));
            companion.animate(pull, timing);
            entrance = card.animate(beats.map(([, , tilt, twist, opacity], i) => ({
                ...pull[i], opacity,
                transformOrigin: 'calc(50% - 110px) bottom',
                transform: `perspective(1000px) rotateX(${tilt}deg) rotateZ(${twist}deg)`,
            })), timing);
        } else {
            entrance = card.animate([
                { opacity: 0, transform: 'translateY(24px) scale(0.94)' },
                { opacity: 1, transform: 'translateY(0) scale(1)' },
            ], { duration: 600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        }
        entrance.finished.then(announce, announce);
    },

    // Fade-in-and-rise reveal as content scrolls into view. Skips straight to
    // the final visible state under prefers-reduced-motion (this is the only
    // place that needs to check it now that the scroll-hijack is gone).
    initScrollReveal() {
        const targets = Array.from(document.querySelectorAll('.reveal'));
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reduced || !('IntersectionObserver' in window)) {
            targets.forEach(el => el.classList.add('is-visible'));
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.05 });

        targets.forEach(el => observer.observe(el));
    },

    // Highlights the nav link for whichever section currently occupies the
    // middle band of the viewport, and slides the highlight to match.
    initActiveLinkObserver() {
        const sections = document.querySelectorAll('#hero-section, #main-content section[id]');
        const navLinks = document.querySelectorAll('#side-nav a');
        if (!sections.length || !('IntersectionObserver' in window)) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    if (entry.target === this.elems.hero) this.elems.thumb.classList.remove('is-visible');
                    navLinks.forEach(a => {
                        const active = a.getAttribute('href') === `#${entry.target.id}`;
                        a.classList.toggle('active', active);
                        if (active) a.setAttribute('aria-current', 'location');
                        else a.removeAttribute('aria-current');
                        // Only reposition the shared highlight if the user isn't
                        // currently hovering the nav — a hover preview shouldn't
                        // get yanked away by scroll-driven section changes.
                        if (active && !this.elems.sideNavLinks.matches(':hover')) this.moveThumb(a);
                    });
                }
            });
        }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });

        sections.forEach(sec => observer.observe(sec));
    },

    // Motion Primitives-style "animated tabs" hover indicator: a soft-cornered
    // highlight (not a pill) that slides under whichever link is hovered, and
    // snaps back to whichever section is currently in view on mouse-leave —
    // so the nav always reflects where the user is on the page.
    initNavHighlight() {
        const nav = this.elems.sideNavLinks;
        if (!nav) return;

        nav.querySelectorAll('a').forEach(link => {
            link.addEventListener('mouseenter', () => this.moveThumb(link));
        });
        nav.addEventListener('mouseleave', () => {
            const active = nav.querySelector('a.active');
            if (active) this.moveThumb(active);
            else this.elems.thumb?.classList.remove('is-visible');
        });
    },

    moveThumb(link) {
        if (!this.elems.thumb || !link) return;
        this.elems.thumb.style.transform = `translateX(${link.offsetLeft}px)`;
        this.elems.thumb.style.width = `${link.offsetWidth}px`;
        this.elems.thumb.classList.add('is-visible');
    },

    // Hero card: pointer-tracked tilt + sheen, and a flip to the details face.
    initHeroCard() {
        const card = document.getElementById('hero-card');
        if (!card) return;

        card.querySelectorAll('.hero-card-flip').forEach(btn => {
            btn.addEventListener('click', () => {
                const flipped = card.classList.toggle('is-flipped');
                card.querySelectorAll('.hero-card-flip').forEach(b => b.setAttribute('aria-expanded', String(flipped)));
                (flipped ? card.querySelector('.hero-card-back') : card.querySelector('.hero-card-front'))
                    .querySelector('.hero-card-flip').focus();

                // A brief lift-and-settle layered on top of the rotate (see
                // .hero-card.is-flipping in styles.css) — reads like a card
                // being turned by hand instead of a flat spin in place.
                if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    card.classList.remove('is-flipping');
                    void card.offsetWidth; // restart the animation if clicked mid-flip
                    card.classList.add('is-flipping');
                    card.addEventListener('animationend', () => card.classList.remove('is-flipping'), { once: true });
                }
            });
        });

        if (window.matchMedia('(hover: none)').matches ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            card.classList.add('is-tilting');
            card.style.setProperty('--tx', `${(px - 0.5) * 14}deg`);
            card.style.setProperty('--ty', `${(0.5 - py) * 12}deg`);
            card.style.setProperty('--mx', `${px * 100}%`);
            card.style.setProperty('--my', `${py * 100}%`);
            // Cast shadow falls away from the cursor, like light staying put
            // while the card pivots toward it — reinforces the tilt as real
            // physical rotation instead of a flat image skewing.
            card.style.setProperty('--shadow-x', `${(0.5 - px) * 40}px`);
            card.style.setProperty('--shadow-y', `${(0.5 - py) * 30}px`);
        });
        card.addEventListener('pointerleave', () => {
            card.classList.remove('is-tilting');
            card.style.setProperty('--tx', '0deg');
            card.style.setProperty('--ty', '0deg');
            card.style.setProperty('--shadow-x', '0px');
            card.style.setProperty('--shadow-y', '0px');
        });
    },

    // Skills filter — the same sliding-highlight "animated tabs" interaction
    // as the top-right nav (see initNavHighlight/moveThumb), reapplied here
    // to filter skill chips by category. Unlike the nav thumb, this one is
    // visible from the start (it reflects a persistent selection — "All" —
    // not a hover preview), and it filters the .skill-chip grid on click.
    initSkillsFilter() {
        const filter = document.getElementById('skills-filter');
        if (!filter) return;
        const buttons = filter.querySelectorAll('button');
        const thumb = filter.querySelector('.skills-filter-thumb');
        const chips = document.querySelectorAll('.skill-chip');

        const moveFilterThumb = (btn) => {
            if (!thumb || !btn) return;
            thumb.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`;
            thumb.style.height = `${btn.offsetHeight}px`;
            thumb.style.width = `${btn.offsetWidth}px`;
            thumb.classList.add('is-visible');
        };

        buttons.forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.classList.contains('is-active')));
            btn.addEventListener('click', () => {
                buttons.forEach(b => {
                    b.classList.toggle('is-active', b === btn);
                    b.setAttribute('aria-pressed', String(b === btn));
                });
                moveFilterThumb(btn);
                const category = btn.dataset.filter;
                chips.forEach(chip => {
                    chip.classList.toggle('is-hidden', category !== 'all' && chip.dataset.category !== category);
                });
            });
        });

        const align = () => moveFilterThumb(filter.querySelector('button.is-active'));
        if (window.ResizeObserver) new ResizeObserver(align).observe(filter);
        document.fonts.ready.then(align);
        align();
    },

    initExpCards() {
        document.querySelectorAll('.exp-card-toggle').forEach(btn => {
            const panel = document.getElementById(btn.getAttribute('aria-controls'));
            panel.inert = btn.getAttribute('aria-expanded') !== 'true';
            btn.addEventListener('click', () => {
                const card = btn.closest('.exp-card');
                const expanded = btn.getAttribute('aria-expanded') === 'true';
                btn.setAttribute('aria-expanded', String(!expanded));
                card.classList.toggle('is-open', !expanded);
                panel.inert = expanded;
            });
        });
    },

    initScreenshots() {
        const viewer = document.getElementById('screenshot');
        if (!viewer?.showModal) return;
        const image = new Image();
        const zoom = viewer.querySelector('#screenshot-zoom');
        const error = viewer.querySelector('p');
        const fit = enlarged => {
            viewer.classList.toggle('enlarged', enlarged);
            zoom.textContent = enlarged ? 'Fit' : 'Zoom in';
        };
        zoom.addEventListener('click', () => fit(!viewer.classList.contains('enlarged')));
        image.addEventListener('error', () => {
            image.hidden = zoom.hidden = true;
            error.hidden = false;
        });
        document.querySelectorAll('.project-actions [data-preview]').forEach(link => {
            link.addEventListener('click', event => {
                event.preventDefault();
                viewer.querySelector('h2').textContent = link.closest('.project').querySelector('summary strong').textContent;
                fit(false);
                error.hidden = true;
                image.hidden = zoom.hidden = false;
                image.alt = link.dataset.preview;
                image.src = link.href;
                viewer.querySelector('div').append(image);
                viewer.showModal();
            });
        });
    },

    initProjectDemo() {
        const demo = document.getElementById('keni-demo');
        const toggle = document.getElementById('keni-demo-toggle');
        const project = demo?.closest('details');
        const clip = document.getElementById('keni-clip');
        if (!toggle || !clip || !project || !('IntersectionObserver' in window)) return;

        let visible = false;
        const updateSource = () => {
            const playing = !demo.hidden && visible && !document.hidden;
            if (playing && !demo.firstChild) demo.append(clip.content.cloneNode(true));
            if (!playing) demo.replaceChildren();
        };
        const showDemo = playing => {
            demo.hidden = !playing;
            updateSource();
            toggle.textContent = playing ? 'Stop demo' : 'Play demo';
            toggle.setAttribute('aria-expanded', String(playing));
        };
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            updateSource();
        }).observe(demo);
        document.addEventListener('visibilitychange', updateSource);
        toggle.hidden = false;
        toggle.addEventListener('click', () => {
            showDemo(demo.hidden);
            if (!demo.hidden) demo.scrollIntoView({ block: 'nearest' });
        });
        project.addEventListener('toggle', () => {
            if (!project.open) showDemo(false);
        });
        demo.addEventListener('error', () => {
            showDemo(false);
            toggle.textContent = 'Retry demo';
        }, true);
    },

    setupEventListeners() {
        document.querySelectorAll('#side-nav a').forEach(link => {
            link.addEventListener('click', () => {
                this.elems.sideNavLinks.classList.remove('active');
                this.elems.hamburger.classList.remove('active');
                this.elems.hamburger.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && this.elems.hamburger.classList.contains('active')) {
                this.elems.hamburger.click();
                this.elems.hamburger.focus();
            }
        });
        this.elems.hamburger.addEventListener('click', () => {
            const isActive = this.elems.hamburger.classList.toggle('active');
            this.elems.sideNavLinks.classList.toggle('active', isActive);
            this.elems.hamburger.setAttribute('aria-expanded', String(isActive));
        });
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
