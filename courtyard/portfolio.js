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
      loadBlobIdle()
      syncFooterFlight()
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
  const heroCard = one('#hero-card')
  const mascot = one('#blob-companion')
  const mobile = matchMedia('(max-width:800px)')
  // On mobile and in reduced motion Blob waits beside the copyright.
  const placeBlob = () => {
    const parent = mobile.matches || !motion.matches ? footerCopy : document.body
    if (mascot.parentElement !== parent) parent.append(mascot)
  }
  placeBlob()
  motion.addEventListener('change', placeBlob)
  mobile.addEventListener('change', placeBlob)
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
  const scriptUrl = new URL(document.currentScript.src)
  const blobAsset = file => new URL(`blob-flight/${file}${scriptUrl.search}`, scriptUrl)
  function loadBlobImage(file, priority = 'auto') {
    const image = new Image()
    image.alt = ''
    image.fetchPriority = priority
    image.src = blobAsset(file)
    return image.decode().then(() => image)
  }
  const posters = Object.fromEntries(['light', 'dark'].map(theme => [theme, loadBlobImage(`rest-${theme}.webp`).then(image => {
    image.className = 'blob-rest'
    image.dataset.theme = theme
    one('.blob-visual').append(image)
    return image
  }).catch(() => null)]))
  const idleLoads = new Set()
  function loadBlobIdle() {
    const theme = root.dataset.theme
    if (mascot.hidden || mobile.matches || !motion.matches || idleLoads.has(theme)) return
    idleLoads.add(theme)
    posters[theme].then(async poster => {
      if (!poster) return
      const idle = await loadBlobImage(`idle-${theme}.webp`, 'low')
      idle.className = 'blob-idle'
      idle.dataset.theme = theme
      poster.after(idle)
    }).catch(() => idleLoads.delete(theme))
  }
  motion.addEventListener('change', loadBlobIdle)
  mobile.addEventListener('change', loadBlobIdle)

  const footerFlight = one('.footer-flight')
  const footerCanvas = footerFlight.querySelector('canvas')
  let footerContext
  let footerPath
  let footerSheet
  let footerTheme
  let footerInView = false
  let footerRequest = 0
  let footerRun = 0
  function syncFooterFlight() {
    const run = ++footerRun
    cancelAnimationFrame(footerRequest)
    footerFlight.hidden = true
    if (!footerInView || !motion.matches || document.hidden || 'heroPending' in root.dataset) return
    footerContext ??= footerCanvas.getContext('2d')
    if (!footerContext) return
    const theme = root.dataset.theme
    footerPath ??= fetch(blobAsset('footer-path.json')).then(response => {
      if (!response.ok) throw new Error('Footer flight path unavailable')
      return response.json()
    })
    if (footerTheme !== theme) {
      footerTheme = theme
      footerSheet = loadBlobImage(`footer-${theme}.webp`, 'low')
    }
    Promise.all([footerPath, footerSheet]).then(([paths, sheet]) => {
      if (run !== footerRun) return
      const frames = paths[theme]
      const tile = footerCanvas.width, columns = 8
      if (!Array.isArray(frames) || frames.length !== 112 || sheet.naturalWidth !== columns * tile ||
          sheet.naturalHeight !== Math.ceil(frames.length / columns) * tile) return
      footerContext.globalCompositeOperation = 'copy'
      let start, shown = -1
      const paint = now => {
        start ??= now
        const frame = Math.floor((now - start + 1) / 50) % frames.length
        if (frame !== shown) {
          const [x, y, width, height, front] = frames[frame]
          footerContext.drawImage(sheet, frame % columns * tile, Math.floor(frame / columns) * tile,
            width, height, 0, 0, width, height)
          footerCanvas.style.transform = `translate3d(${100 * x / tile}%, ${100 * y / tile}%, 0)`
          footerFlight.classList.toggle('in-front', Boolean(front))
          footerFlight.hidden = false
          shown = frame
        }
        footerRequest = requestAnimationFrame(paint)
      }
      footerRequest = requestAnimationFrame(paint)
    }).catch(() => { /* The original footer companion stays visible if the loop fails to load. */ })
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      footerInView = entry.isIntersecting
      syncFooterFlight()
    }, {threshold:.15}).observe(footerFlight.parentElement)
  }
  motion.addEventListener('change', syncFooterFlight)
  document.addEventListener('visibilitychange', syncFooterFlight)

  function flyBlob() {
    const canvas = one('.blob-flight')
    const context = canvas?.getContext('2d')
    const loader = one('.matcha-loader')
    const progress = loader.querySelector('progress')
    const heading = one('.greeting h1')
    const welcome = one('.welcome')
    const theme = root.dataset.theme
    const reveal = () => {
      delete root.dataset.heroPending
      heroCard.dispatchEvent(new Event('hero-card-reveal'))
      loadBlobIdle()
      syncFooterFlight()
    }
    clearTimeout(heroBootTimeout)
    heroBootTimeout = undefined
    if (!('heroPending' in root.dataset) || !context || !motion.matches || scrollY || document.hidden) {
      reveal()
      return
    }

    const authoredTile = 192
    const phone = innerWidth <= 540
    const tile = phone ? 160 : authoredTile
    const columns = 8
    const signal = new AbortController()
    let request = 0
    let loadLimit
    let exit
    const finish = () => {
      signal.abort()
      clearTimeout(loadLimit)
      cancelAnimationFrame(request)
      exit?.cancel()
      canvas.hidden = true
      lobby.classList.remove('blob-flying')
      reveal()
    }
    for (const event of ['scroll', 'pointerdown', 'keydown']) addEventListener(event, finish, {once:true, passive:true, signal:signal.signal})
    motion.addEventListener('change', finish, {once:true, signal:signal.signal})
    document.addEventListener('visibilitychange', finish, {once:true, signal:signal.signal})
    lobby.classList.add('blob-flying')
    const prelude = new Promise(resolve => {
      const started = performance.now()
      const tick = now => {
        const played = Math.min(1, (now - started) / 1200)
        progress.value = played * .96
        if (played < 1) request = requestAnimationFrame(tick)
        else resolve()
      }
      request = requestAnimationFrame(tick)
    })

    const path = fetch(blobAsset('path.json'), {signal:signal.signal}).then(response => {
      if (!response.ok) throw new Error('Blob path unavailable')
      return response.json()
    })
    const assets = Promise.all([path, loadBlobImage(`${theme}${phone ? '-mobile' : ''}.webp`), posters[theme], document.fonts.ready]).catch(() => null)
    const deadline = new Promise(resolve => { loadLimit = setTimeout(() => resolve(null), 2000) })
    Promise.all([Promise.race([assets, deadline]), prelude]).then(async ([ready]) => {
      if (signal.signal.aborted) return
      clearTimeout(loadLimit)
      progress.value = 1
      exit = loader.animate?.([
        {opacity:1, offset:0},
        {opacity:1, offset:.25, easing:'cubic-bezier(.4,0,.6,1)'},
        {opacity:0, offset:1},
      ], {duration:360, fill:'forwards'})
      await exit?.finished
      if (signal.signal.aborted) return
      if (!ready) {
        finish()
        return
      }
      const [{frames}, sheet, poster] = ready
      if (poster?.naturalWidth !== 80 || poster.naturalHeight !== 80 ||
          !Array.isArray(frames) || frames.length < 2 || frames.at(-1)?.[2] !== 1 ||
          !frames.every(frame => Array.isArray(frame) && frame.length === 3 && frame.every(Number.isFinite) && frame[2] >= 0 && frame[2] <= 1) ||
          sheet.naturalWidth !== tile * columns || sheet.naturalHeight !== tile * Math.ceil(frames.length / columns)) {
        finish()
        return
      }
      canvas.width = canvas.height = tile
      context.globalCompositeOperation = 'copy'
      const measure = () => {
        const stage = lobby.getBoundingClientRect()
        const title = heading.getBoundingClientRect()
        return {
          titleX: title.left - stage.left,
          // Use the settled headline position while the welcome finishes its own entrance.
          titleY: title.top - welcome.getBoundingClientRect().top + welcome.offsetTop,
          width: title.width, height: title.height,
          startSize: Math.max(120, Math.min(210, title.width * .44)),
          restX: parseFloat(mascot.style.getPropertyValue('--bx')) - stage.left - scrollX,
          restY: parseFloat(mascot.style.getPropertyValue('--by')) - stage.top - scrollY,
          restSize: parseFloat(getComputedStyle(mascot).width) * authoredTile / poster.naturalWidth,
          bottom: innerHeight - stage.top - 16,
        }
      }
      let layout = measure()
      addEventListener('resize', () => { layout = measure() }, {signal:signal.signal})
      let start, shown = -1
      const paint = now => {
        start ??= now
        // Tolerate sub-millisecond display-clock drift around 30 fps boundaries.
        const frame = Math.floor((now - start + 1) * 30 / 1000)
        if (frame >= frames.length || theme !== root.dataset.theme) {
          finish()
          return
        }
        if (frame !== shown) {
          const {titleX, titleY, width, height, startSize, restX, restY, restSize, bottom} = layout
          const [x, y, land] = frames[frame]
          if (!Number.isFinite(restX + restY + restSize) || restY > bottom) {
            finish()
            return
          }
          const blend = (from, to) => from + land * (to - from)
          const cx = blend(titleX + x * width, restX)
          const cy = blend(titleY + y * height, restY)
          const size = blend(startSize, restSize)
          context.drawImage(sheet, (frame % columns) * tile, Math.floor(frame / columns) * tile, tile, tile, 0, 0, tile, tile)
          canvas.style.transform = `translate3d(${cx - size / 2}px, ${cy - size / 2}px, 0) scale(${size / tile})`
          if (shown === -1) {
            delete root.dataset.heroPending
            canvas.hidden = false
          }
          shown = frame
        }
        request = requestAnimationFrame(paint)
      }
      request = requestAnimationFrame(paint)
    }).catch(() => { if (!signal.signal.aborted) finish() })
  }

  flyBlob()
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
