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
    if (motion.matches && document.startViewTransition) document.startViewTransition(change).ready.catch(() => {})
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

  const heroCard = one('#hero-card')
  const mascot = one('#blob-companion')
  const mobile = matchMedia('(max-width:800px), (hover:none) and (pointer:coarse) and (max-height:500px)')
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
  const heroBlob = one('.hero-blob')
  const blobVisual = one('.blob-visual')
  const scriptUrl = new URL(document.currentScript.src)
  const blobAsset = (file, version = '?v=5') => new URL(`blob-flight/${file}${version}`, scriptUrl)
  function loadBlobImage(file, priority = 'auto') {
    const image = new Image()
    image.alt = ''
    image.fetchPriority = priority
    image.src = blobAsset(file)
    return image.decode().then(() => image)
  }
  const poster = loadBlobImage('rest-light.webp').then(image => {
    image.className = 'blob-rest'
    blobVisual.prepend(image)
    return image
  }).catch(() => null)
  const idleLoads = new Set()
  function loadBlobIdle() {
    const compact = mobile.matches
    if (!motion.matches || 'heroPending' in root.dataset || lobby.classList.contains('blob-flying') ||
        (compact ? !heroBlob.classList.contains('idle-in-view') : mascot.hidden)) return
    const file = `idle-light${compact ? '-mobile' : ''}.webp`
    if (idleLoads.has(file)) return
    idleLoads.add(file)
    loadBlobImage(file, 'low').then(idle => {
      idle.className = 'blob-idle'
      if (compact) heroBlob.append(idle)
      else blobVisual.append(idle)
    }).catch(() => idleLoads.delete(file))
  }
  motion.addEventListener('change', loadBlobIdle)
  mobile.addEventListener('change', loadBlobIdle)

  const footerFlight = one('.footer-flight')
  const footerCanvas = footerFlight.querySelector('canvas')
  let footerContext
  let footerAssets
  let footerInView = false
  let footerRequest = 0
  let footerRun = 0
  function loadFooterAssets() {
    footerAssets ??= Promise.all([
      fetch(blobAsset('footer-path.json', '?v=7')).then(response => {
        if (!response.ok) throw new Error('Footer flight path unavailable')
        return response.json()
      }),
      loadBlobImage('footer-light.webp', 'low'),
    ]).catch(error => {
      footerAssets = undefined
      throw error
    })
    return footerAssets
  }
  function syncFooterFlight() {
    const run = ++footerRun
    cancelAnimationFrame(footerRequest)
    footerFlight.hidden = true
    if (!footerInView || !motion.matches || document.hidden || 'heroPending' in root.dataset) return
    footerContext ??= footerCanvas.getContext('2d')
    if (!footerContext) return
    loadFooterAssets().catch(error => {
      if (run !== footerRun) throw error
      return loadFooterAssets()
    }).then(([paths, sheet]) => {
      if (run !== footerRun) return
      const { light: frames, arrival } = paths
      const tile = footerCanvas.width, columns = 8
      if (!Array.isArray(arrival) || arrival.length !== 30 || !Array.isArray(frames) || frames.length !== 180 || sheet.naturalWidth !== columns * tile ||
          sheet.naturalHeight !== Math.ceil(frames.length / columns) * tile) return
      footerContext.globalCompositeOperation = 'copy'
      let start, entryDuration, launchX, launchY, launchScale, handoff, shown = -1
      const paint = now => {
        if (start === undefined) {
          start = now
          const body = blobVisual.getBoundingClientRect()
          const fromX = body.left + body.width / 2, fromY = body.top + body.height / 2
          handoff = !mobile.matches && !mascot.hidden && fromX > 0 && fromX < innerWidth &&
            fromY > bar.offsetHeight && fromY < innerHeight
          footerFlight.hidden = false
          const stage = footerFlight.getBoundingClientRect()
          const unit = stage.width / 320
          const [x, y, width, height] = frames[0]
          const fallbackX = Math.max(34, stage.left + stage.width * .34)
          const fallbackY = stage.top + stage.height * .83
          launchX = ((handoff ? fromX : fallbackX) - stage.left) / unit - x - width / 2
          launchY = ((handoff ? fromY : fallbackY) - stage.top) / unit - y - height / 2
          launchScale = handoff ? Math.max(.6, Math.min(1.8, body.width * .78 / (width * unit))) : .72
          entryDuration = Math.max(970, Math.min(1700, Math.hypot(launchX, launchY) * unit * 2.45))
        }
        const elapsed = now - start
        const time = (elapsed * 30 / 1000) % frames.length
        const frame = Math.floor(time)
        const [x, y, width, height, front] = frames[frame]
        const [nextX, nextY, nextWidth, nextHeight] = frames[(frame + 1) % frames.length]
        const between = time - frame
        const driftX = (nextX - x + (nextWidth - width) / 2) * between
        const driftY = (nextY - y + (nextHeight - height) / 2) * between
        const entry = Math.min(arrival.length - 1, elapsed / entryDuration * (arrival.length - 1))
        const key = arrival[Math.floor(entry)], next = arrival[Math.ceil(entry)]
        const sample = axis => key[axis] + (next[axis] - key[axis]) * (entry % 1)
        const scale = 1 + (launchScale - 1) * sample(0)
        const tx = x + driftX + launchX * sample(0) + width * (1 - scale) / 2
        const ty = y + driftY + launchY * sample(1) + height * (1 - scale) / 2 - sample(2)
        if (!handoff) footerCanvas.style.opacity = sample(3)
        else if (shown === -1) footerCanvas.style.opacity = 1
        footerCanvas.style.transform = `translate3d(${100 * tx / tile}%, ${100 * ty / tile}%, 0) scale(${scale})`
        if (frame !== shown) {
          footerContext.drawImage(sheet, frame % columns * tile, Math.floor(frame / columns) * tile,
            width, height, 0, 0, width, height)
          footerFlight.classList.toggle('in-front', Boolean(front))
          shown = frame
        }
        footerRequest = requestAnimationFrame(paint)
      }
      footerRequest = requestAnimationFrame(paint)
    }).catch(() => { /* The original footer companion stays visible if the loop fails to load. */ })
  }
  if ('IntersectionObserver' in window) {
    const watchBlob = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting, intersectionRatio}) => {
        if (target === heroBlob) {
          heroBlob.classList.toggle('idle-in-view', isIntersecting)
          if (isIntersecting) loadBlobIdle()
        } else {
          const visible = intersectionRatio >= (footerInView ? .08 : .36)
          if (visible !== footerInView) {
            footerInView = visible
            syncFooterFlight()
          }
        }
      })
    }, {threshold:[.08, .36]})
    watchBlob.observe(heroBlob)
    watchBlob.observe(footerFlight.parentElement)
    const warmFooter = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || !motion.matches) return
      warmFooter.disconnect()
      loadFooterAssets().catch(() => {})
    }, {rootMargin:'520px'})
    warmFooter.observe(footerFlight.parentElement)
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
    const gallery = one('.panes')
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
    const tile = phone ? 144 : 176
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
      canvas.classList.remove('in-front')
      gallery.inert = false
      panes.forEach(pane => pane.style.removeProperty('--window-open'))
      lobby.classList.remove('blob-flying')
      reveal()
    }
    for (const event of ['scroll', 'pointerdown', 'keydown']) addEventListener(event, finish, {once:true, passive:true, signal:signal.signal})
    motion.addEventListener('change', finish, {once:true, signal:signal.signal})
    document.addEventListener('visibilitychange', finish, {once:true, signal:signal.signal})
    gallery.inert = true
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

    const path = fetch(blobAsset('path.json', scriptUrl.search), {signal:signal.signal}).then(response => {
      if (!response.ok) throw new Error('Blob path unavailable')
      return response.json()
    })
    const assets = Promise.all([path, loadBlobImage(`light${phone ? '-mobile' : ''}.webp`, 'high'), poster, document.fonts.ready]).catch(() => null)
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
      const [{frames, windows}, sheet, poster] = ready
      if (poster?.naturalWidth !== 80 || poster.naturalHeight !== 80 ||
          !Array.isArray(frames) || frames.length < 2 || frames.at(-1)?.[2] !== 1 ||
          !frames.every(frame => Array.isArray(frame) && frame.length === 3 && frame.every(Number.isFinite) && frame[2] >= 0 && frame[2] <= 1) ||
          !Array.isArray(windows) || windows.length < 2 ||
          !windows.every(frame => Array.isArray(frame) && frame.length === 11 && frame.every(Number.isFinite)) ||
          windows.at(-1)[3] !== 1 || !windows.at(-1).slice(5, 8).every(open => open === 1) ||
          sheet.naturalWidth !== tile * columns || sheet.naturalHeight !== tile * Math.ceil(frames.length / columns)) {
        finish()
        return
      }
      canvas.width = canvas.height = tile
      context.globalCompositeOperation = 'copy'
      const banks = [-1, .35, 1]
      let route = Math.floor(Math.random() * banks.length)
      try {
        if (sessionStorage.getItem('kenny-blob-route') === String(route)) route = (route + 1) % banks.length
        sessionStorage.setItem('kenny-blob-route', String(route))
      } catch {}
      const bank = banks[route]
      const crown = Math.max(.01, ...windows.map(frame => -(frame[2] + bank * frame[9])))
      const measure = () => {
        const stage = lobby.getBoundingClientRect()
        const title = heading.getBoundingClientRect()
        const photos = gallery.getBoundingClientRect()
        const welcomeY = welcome.offsetTop - welcome.getBoundingClientRect().top
        const startSize = Math.max(120, Math.min(210, title.width * .44))
        const windowSize = Math.max(94, Math.min(175, photos.width * .26))
        const galleryY = photos.top + welcomeY
        const gapAbove = Math.max(0, galleryY - (bar.getBoundingClientRect().bottom - stage.top) - windowSize * .25)
        const rest = mobile.matches ? heroBlob.getBoundingClientRect() : null
        const restX = (rest ? rest.left + rest.width / 2 : parseFloat(mascot.style.getPropertyValue('--bx')) - scrollX) - stage.left
        const restY = (rest ? rest.top + rest.height / 2 : parseFloat(mascot.style.getPropertyValue('--by')) - scrollY) - stage.top
        const restSize = (rest ? rest.width : parseFloat(getComputedStyle(mascot).width)) * authoredTile / poster.naturalWidth
        return {
          launchX: Math.max(startSize * .12, title.left - stage.left + frames[0][0] * title.width),
          // Use the settled layout while the welcome finishes its own entrance.
          titleY: title.top + welcomeY, titleRight: title.right - stage.left,
          titleHeight: title.height, startSize,
          galleryX: photos.left - stage.left, galleryY,
          galleryWidth: photos.width, galleryHeight: photos.height,
          crownRange: Math.min(photos.height, windowSize * 1.8, gapAbove / crown),
          windowSize, restX, restY, restSize,
          flyOut: !Number.isFinite(restX + restY + restSize) || restY > innerHeight - stage.top - 16,
        }
      }
      let layout = measure()
      addEventListener('resize', () => { layout = measure() }, {signal:signal.signal})
      let start, shown = -1
      const opening = [0, 0, 0]
      const blend = (from, to, amount) => from + (to - from) * amount
      const paint = now => {
        start ??= now
        const time = (now - start) * 30 * 1.75 / 1000
        const frame = Math.floor(time)
        if (frame >= windows.length) {
          finish()
          return
        }
        const current = windows[frame], next = windows[frame + 1] ?? current
        const sample = index => blend(current[index], next[index], time - frame)
        const pose = Math.min(frames.length - 1, time * (frames.length - 1) / (windows.length - 1))
        const sprite = Math.floor(pose)
        const [x, y] = frames[sprite]
        const [nextX, nextY] = frames[sprite + 1] ?? frames[sprite]
        const {launchX, titleY, titleRight, titleHeight, startSize, galleryX, galleryY, galleryWidth, galleryHeight,
          crownRange, windowSize, flyOut, restX, restY, restSize} = layout
        const toGallery = sample(0)
        const land = sample(3)
        const headlineProgress = (blend(x, nextX, pose - sprite) - frames[0][0]) / (1 - frames[0][0])
        const galleryDrift = sample(1) + bank * sample(8)
        const overGallery = sample(2) + bank * sample(9)
        const verticalRange = overGallery < 0 ? crownRange : galleryHeight
        let cx = blend(blend(launchX, titleRight, headlineProgress), galleryX + galleryDrift * galleryWidth, toGallery)
        let cy = blend(titleY + blend(y, nextY, pose - sprite) * titleHeight, galleryY + overGallery * verticalRange, toGallery)
        let size = blend(startSize, windowSize, toGallery) * (1 + .13 * bank * sample(10))
        if (flyOut) {
          size = blend(size, size * .72, land)
          canvas.style.opacity = 1 - land
        } else {
          cx = blend(cx, restX, land)
          cy = blend(cy, restY, land)
          size = blend(size, restSize, land)
          canvas.style.opacity = 1
        }
        canvas.style.transform = `translate3d(${cx - size / 2}px, ${cy - size / 2}px, 0) scale(${size / tile})`
        canvas.classList.toggle('in-front', Boolean(current[4]))
        panes.forEach((pane, index) => {
          const open = sample(5 + index)
          if (open === opening[index]) return
          opening[index] = open
          pane.style.setProperty('--window-open', open)
        })
        if (sprite !== shown) {
          context.drawImage(sheet, (sprite % columns) * tile, Math.floor(sprite / columns) * tile, tile, tile, 0, 0, tile, tile)
          if (shown === -1) {
            delete root.dataset.heroPending
            canvas.hidden = false
          }
          shown = sprite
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
    heroBlob.classList.toggle('scrolled-away', scrollY > 64)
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
