(() => {
  const one = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  if ('defer' in root.dataset) {
    const photos = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('near')
        photos.unobserve(entry.target)
      }
    }, {rootMargin:'700px'})
    all('.chap-photo,.berkeley .art,.drink').forEach(el => photos.observe(el))
  }
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  const bar = one('.bar')
  const theme = one('#theme')
  function syncTheme() {
    theme.setAttribute('aria-pressed', root.dataset.theme === 'dark')
    one('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim()
  }
  syncTheme()
  theme.onclick = () => {
    const change = () => {
      const dark = root.dataset.theme !== 'dark'
      root.dataset.theme = dark ? 'dark' : 'light'
      syncTheme()
      try { sessionStorage.setItem('kenny-theme', root.dataset.theme) } catch {}
    }
    if (motion.matches && document.startViewTransition) document.startViewTransition(change)
    else change()
  }

  const menu = one('#menu')
  function showMenu(show) {
    menu.setAttribute('aria-expanded', show)
    bar.classList.toggle('open', show)
  }
  menu.onclick = () => {
    showMenu(!bar.classList.contains('open'))
    if (bar.classList.contains('open')) one('#links a').focus({preventScroll:true})
  }
  document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false) })
  document.addEventListener('focusin', e => { if (!bar.contains(e.target)) showMenu(false) })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && bar.classList.contains('open')) {
      showMenu(false)
      menu.focus()
    }
  })
  one('#copyright-year').textContent = new Date().getFullYear()

  const filters = all('.filters button')
  filters.forEach((b,i) => b.onclick = () => {
    filters.forEach(el => el.setAttribute('aria-pressed', el === b))
    all('.filters ~ p').forEach((p,j) => p.hidden = i !== 0 && i !== j + 1)
  })

  // Keep the original site’s click-to-load media behavior.
  function screenshots() {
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
  }

  function demos() {
        if (!('IntersectionObserver' in window)) return;
        document.querySelectorAll('[data-demo-toggle]').forEach(toggle => {
            const demo = document.getElementById(toggle.getAttribute('aria-controls'));
            const project = demo?.closest('details');
            const clip = project?.querySelector('template[data-demo-clip]');
            if (!demo || !clip || !project) return;

            let visible = false;
            const updateSource = () => {
                const playing = project.open && !demo.hidden && visible && !document.hidden;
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
        });
  }

  screenshots()
  demos()

  const clock = one('#clock')
  const localTime = new Intl.DateTimeFormat('en-US', {
    hour:'numeric', minute:'2-digit', timeZone:'America/Los_Angeles'
  })
  function showTime() { clock.textContent = localTime.format(new Date()) }
  showTime()
  setInterval(showTime, 30000)

  const panes = all('.pane')
  panes.forEach(pane => {
    pane.onclick = () => panes.forEach(other => other.setAttribute('aria-pressed', other === pane))
  })

  // Match Blob’s existing route to the order in the café.
  sections.sort((a,b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)
  one('#hero-card').dispatchEvent(new Event('hero-card-reveal'))
  const mascot = one('#blob-companion')
  // In reduced motion Blob waits beside the copyright instead of crossing the page.
  const placeBlob = () => (motion.matches ? document.body : footerCopy).append(mascot)
  if (!motion.matches) placeBlob()
  motion.addEventListener('change', placeBlob)
  mascot.setAttribute('role','button')
  mascot.setAttribute('aria-label','Give Blob a matcha')
  mascot.setAttribute('aria-pressed','false')
  mascot.tabIndex = 0
  mascot.onclick = () => {
    const sipping = mascot.classList.toggle('sipping')
    mascot.setAttribute('aria-pressed',sipping)
    if (motion.matches) one('.blob-visual').animate([
      {transform:'translateY(0)'},{transform:'translateY(-15px) rotate(-12deg)'},{transform:'translateY(0)'}
    ],{duration:420,easing:'ease-out'})
  }
  mascot.onkeydown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      mascot.click()
    }
  }

  const lobby = one('.lobby')
  const intro = one('#about')
  const nav = all('#links a, .actions a')
  const targets = nav.map(a => one(a.hash))
  const chapters = all('.chapter')
  const frames = all('.chap-photo, .drink, .art')
  const clamp = p => Math.max(0,Math.min(1,p))
  let active = -1
  let scheduled = false
  function draw() {
    scheduled = false
    const height = innerHeight
    const stops = targets.map(section => section.getBoundingClientRect().top)
    const photoTops = chapters.map(chapter => chapter.parentElement.getBoundingClientRect().top)
    const bounds = frames.map(frame => frame.getBoundingClientRect())
    // Let short screens scroll through the whole card before the scene changes.
    const start = Math.max(0,lobby.offsetHeight - height)
    const progress = motion.matches ? clamp((scrollY - start) / (intro.offsetTop - start)) : 0
    const current = stops.findLastIndex(y => y <= height * .38)
    if (current !== active) {
      nav[active]?.removeAttribute('aria-current')
      nav[current]?.setAttribute('aria-current','location')
      active = current
    }
    bar.classList.toggle('solid',scrollY > 24)
    if (lobby.inert !== (progress > .3)) lobby.inert = progress > .3
    lobby.style.setProperty('--roll',progress)
    lobby.style.setProperty('--exit',clamp(progress * 3.2))
    lobby.style.setProperty('--open',clamp((progress - .18) * 1.65))
    // The last frame settles when the illustrated garden reaches the bottom edge.
    frames.forEach((frame,i) => {
      const {top,height: size} = bounds[i]
      const travel = frame.classList.contains('art') ? size : height * .58
      const remaining = motion.matches ? 1 - clamp((height - top) / travel) : 0
      frame.style.setProperty('--remaining',remaining)
    })
    chapters.forEach((chapter,i) => chapter.style.setProperty('--drift',
      motion.matches ? 2 * clamp((height - photoTops[i]) / (height * 1.45)) - 1 : 0))
  }
  function queue() {
    if (!scheduled) requestAnimationFrame(draw)
    scheduled = true
  }
  addEventListener('scroll',queue,{passive:true})
  addEventListener('resize',queue)
  motion.addEventListener('change',queue)
  new ResizeObserver(queue).observe(document.body)
  draw()
})()
