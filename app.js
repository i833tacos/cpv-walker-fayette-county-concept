'use strict';
(() => {
  const views = [
    { id: '01', title: 'Open field', description: 'Open foreground with a distant tree line.', before: 'assets/open-before.png', after: 'assets/open-after.png', x: 310, y: 224, purpose: 'Compare the visible structures with the existing horizon and tree line. The final view will support review of visibility and apparent scale from the selected location. This fictional sample does not establish actual project visibility.' },
    { id: '02', title: 'Landscape edge', description: 'Foreground vegetation with a partial opening.', before: 'assets/screened-before.png', after: 'assets/screened-after.png', x: 893, y: 322, purpose: 'Compare the portions of the facility visible through the vegetation. Final review should account for photograph date and seasonal conditions. This fictional sample does not establish screening effectiveness at the actual site.' }
  ];
  const $ = id => document.getElementById(id);
  const overview = $('overview-page'), mapPage = $('site-map'), viewPage = $('view-page'), stage = $('compare-stage'), slider = $('compare-range');
  let activeIndex = 0, currentRoute = '', comparePointer = null, mapDrag = null, suppressMapClick = false;
  let fullscreenOwner = false, expandedMode = null, priorComparison = 50, fullscreenTrigger = null;
  let presentationToken = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mapSvg = $('site-map-svg');
  const mapBounds = { x: 0, y: 0, w: 1024, h: 900 };
  let mapScale = 1, selectedMarker = null;

  function announce(message) { $('live-status').textContent = message; }
  function setComparison(amount) {
    const value = Math.max(0, Math.min(100, Number(amount)));
    slider.value = String(value);
    stage.style.setProperty('--split', `${value}%`);
    slider.style.setProperty('--amount', `${value}%`);
    slider.setAttribute('aria-valuetext', `${Math.round(value)} percent before, ${Math.round(100-value)} percent illustrative after`);
    document.querySelectorAll('[data-position]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.position) === value)));
    stage.querySelector('.before-label').style.opacity = value === 0 ? '0' : '1';
    stage.querySelector('.after-label').style.opacity = value === 100 ? '0' : '1';
    stage.querySelector('.compare-divider').style.opacity = value === 0 || value === 100 ? '0' : '1';
  }
  slider.addEventListener('input', () => setComparison(slider.value));
  document.querySelectorAll('[data-position]').forEach(button => button.addEventListener('click', () => setComparison(button.dataset.position)));
  function compareAt(clientX) { const rect = stage.getBoundingClientRect(); setComparison(Math.round((clientX - rect.left) / rect.width * 100)); }
  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    comparePointer = event.pointerId;
    stage.setPointerCapture(event.pointerId);
    compareAt(event.clientX);
  });
  stage.addEventListener('pointermove', event => { if (event.pointerId === comparePointer) compareAt(event.clientX); });
  function endCompare(event) { if (event.pointerId === comparePointer) { comparePointer = null; if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId); } }
  stage.addEventListener('pointerup', endCompare); stage.addEventListener('pointercancel', endCompare);

  function fitComparison() {
    const area = $('image-area');
    if (!area.clientWidth || !area.clientHeight) return;
    const width = Math.floor(Math.min(area.clientWidth, area.clientHeight * 1672 / 941));
    stage.style.width = `${width}px`; stage.style.height = `${width * 941 / 1672}px`;
    $('comparison-controls').style.width = `${width}px`;
  }
  new ResizeObserver(fitComparison).observe($('image-area'));
  function finishPresentation() {
    presentationToken++;
    document.body.classList.remove('presenting');
    document.querySelectorAll('.site-header,.site-footer,.view-heading,.skip-link').forEach(el => el.inert = false);
    expandedMode = null; fullscreenOwner = false;
    setComparison(priorComparison);
    requestAnimationFrame(fitComparison);
    if (fullscreenTrigger && !viewPage.hidden) fullscreenTrigger.focus({ preventScroll: true });
  }
  async function exitPresentation() {
    if (document.fullscreenElement === $('comparison-shell')) {
      try { await document.exitFullscreen(); } catch (_) {
        if (document.fullscreenElement === $('comparison-shell')) {
          announce('Use Esc to leave browser fullscreen.');
          return;
        }
      }
      if (document.fullscreenElement === $('comparison-shell')) return;
    }
    if (document.body.classList.contains('presenting')) finishPresentation();
  }
  async function startPresentation(mode, trigger) {
    if (viewPage.hidden) { location.hash = '#view-01'; return; }
    const token = ++presentationToken;
    priorComparison = Number(slider.value); fullscreenTrigger = trigger;
    expandedMode = mode; fullscreenOwner = false;
    setComparison(mode === 'before' ? 100 : mode === 'after' ? 0 : 50);
    document.body.classList.add('presenting');
    document.querySelectorAll('.site-header,.site-footer,.view-heading,.skip-link').forEach(el => el.inert = true);
    $('fullscreen-status').textContent = 'Esc to exit';
    requestAnimationFrame(fitComparison);
    $('exit-presentation').focus({ preventScroll: true });
    if ($('comparison-shell').requestFullscreen) {
      try {
        await $('comparison-shell').requestFullscreen();
        if (token !== presentationToken) {
          if (document.fullscreenElement === $('comparison-shell') && !document.body.classList.contains('presenting')) {
            document.body.classList.add('presenting');
            await exitPresentation();
          }
          return;
        }
        if (document.fullscreenElement === $('comparison-shell')) fullscreenOwner = true;
        else $('fullscreen-status').textContent = 'Expanded view · Esc to exit';
      } catch (_) {
        if (token !== presentationToken) return;
        $('fullscreen-status').textContent = 'Expanded view · Esc to exit';
        announce('Expanded view is active. Browser fullscreen is unavailable in this window.');
      }
    } else $('fullscreen-status').textContent = 'Expanded view · Esc to exit';
  }
  document.querySelectorAll('[data-fullscreen]').forEach(button => button.addEventListener('click', () => startPresentation(button.dataset.fullscreen, button)));
  $('exit-presentation').addEventListener('click', exitPresentation);
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === $('comparison-shell')) {
      fullscreenOwner = true;
      if (!document.body.classList.contains('presenting')) {
        document.body.classList.add('presenting');
        exitPresentation();
      }
    }
    else if (fullscreenOwner) finishPresentation();
    requestAnimationFrame(fitComparison);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('presenting')) exitPresentation();
  });
  function goView(direction) { const next = (activeIndex + direction + views.length) % views.length; location.hash = `#view-${views[next].id}`; }
  $('previous-view').addEventListener('click', () => goView(-1)); $('next-view').addEventListener('click', () => goView(1));
  $('present-previous').addEventListener('click', () => goView(-1)); $('present-next').addEventListener('click', () => goView(1));

  function renderRoute() {
    const hash = location.hash || '#overview';
    const found = views.findIndex(view => hash === `#view-${view.id}`);
    const route = found >= 0 ? 'view' : hash === '#site-map' ? 'map' : 'overview';
    overview.hidden = route !== 'overview'; mapPage.hidden = route !== 'map'; viewPage.hidden = route !== 'view';
    document.querySelectorAll('[data-nav]').forEach(link => { if (link.dataset.nav === route) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current'); });
    if (found >= 0) {
      activeIndex = found;
      const view = views[activeIndex];
      $('view-title').textContent = view.title; $('presentation-title').textContent = view.id + ' · ' + view.title;
      $('view-eyebrow').textContent = `SAMPLE VIEW ${view.id}`;
      $('view-description').textContent = view.description; $('view-purpose').textContent = view.purpose;
      $('view-position').textContent = `${view.id} / 02`;
      $('before-image').src = view.before; $('after-image').src = view.after;
      $('before-image').alt = `${view.title}: conceptual before landscape`;
      $('after-image').alt = `${view.title}: conceptual after landscape with a fictional industrial facility`;
      $('view-dialog-title').textContent = `View ${view.id} · ${view.title}`;
      setComparison(expandedMode === 'before' ? 100 : expandedMode === 'after' ? 0 : 50);
      document.title = `${view.title} | CPV Walker Fayette County concept`;
      if (!document.body.classList.contains('presenting')) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        requestAnimationFrame(() => $('view-title').focus({ preventScroll: true }));
      }
      announce(`Sample view ${view.id}: ${view.title}. Both images are illustrative.`);
    } else {
      if (document.body.classList.contains('presenting')) exitPresentation();
      document.title = 'CPV Walker Fayette County | Interactive presentation concept';
      requestAnimationFrame(() => (route === 'map' ? $('map-title') : $('hero-title')).focus({ preventScroll: true }));
    }
    window.scrollTo({top:0,behavior:'instant'});
    requestAnimationFrame(fitComparison);
    currentRoute = hash;
  }
  window.addEventListener('hashchange', renderRoute);
  document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); $('main-content').focus({ preventScroll: true }); $('main-content').scrollIntoView({ behavior: 'instant' }); });
  document.querySelectorAll('a[href="#site-map"],a[href="#overview"]').forEach(link => link.addEventListener('click', () => { if (location.hash === link.getAttribute('href')) window.scrollTo({top:0,behavior:'instant'}); }));

  // The map is a local aerial image with a geographic data overlay; no external map service is called.
  const mapData = window.WALKER_MAP_DATA;
  if (mapData && Array.isArray(mapData.routes)) {
    for (const route of mapData.routes) {
      for (const segment of route.segments) {
        const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        polyline.setAttribute('points', segment.map(p => p.join(',')).join(' '));
        polyline.setAttribute('fill', 'none'); polyline.setAttribute('stroke', route.color);
        polyline.setAttribute('stroke-width', '3'); polyline.setAttribute('stroke-linecap', 'round');
        polyline.setAttribute('stroke-linejoin', 'round'); polyline.setAttribute('vector-effect', 'non-scaling-stroke');
        polyline.setAttribute('aria-label', `${route.id} recorded segment`);
        $('route-lines').append(polyline);
      }
    }
  }
  $('show-routes').addEventListener('change', event => {
    const enabled = event.target.checked;
    $('route-lines').toggleAttribute('hidden', !enabled);
    $('route-lines').style.display = enabled ? '' : 'none';
    $('route-legend').hidden = !enabled;
    announce(enabled ? 'Recorded GPS 005 travel route shown within this aerial extent.' : 'Recorded travel route hidden.');
  });
  function updateMap() {
    mapBounds.w = 1024 / mapScale; mapBounds.h = 900 / mapScale;
    mapBounds.x = Math.max(0, Math.min(1024 - mapBounds.w, mapBounds.x));
    mapBounds.y = Math.max(0, Math.min(900 - mapBounds.h, mapBounds.y));
    mapSvg.setAttribute('viewBox', `${mapBounds.x} ${mapBounds.y} ${mapBounds.w} ${mapBounds.h}`);
    $('zoom-label').textContent = `${Math.round(mapScale * 100)}%`;
    $('zoom-in').disabled = mapScale >= 4; $('zoom-out').disabled = mapScale <= 1;
  }
  function zoom(factor, center) {
    const cx = center ? center.x : mapBounds.x + mapBounds.w / 2;
    const cy = center ? center.y : mapBounds.y + mapBounds.h / 2;
    mapScale = Math.max(1, Math.min(4, mapScale * factor));
    mapBounds.x = cx - 1024 / mapScale / 2; mapBounds.y = cy - 900 / mapScale / 2;
    updateMap();
  }
  $('zoom-in').addEventListener('click', () => zoom(1.4)); $('zoom-out').addEventListener('click', () => zoom(1 / 1.4));
  $('reset-map').addEventListener('click', () => { mapScale = 1; mapBounds.x = 0; mapBounds.y = 0; selectedMarker = null; highlightMarker(); updateMap(); announce('Map reset to full site view.'); });
  function highlightMarker() { document.querySelectorAll('[data-marker]').forEach(el => el.classList.toggle('active', el.dataset.marker === selectedMarker)); document.querySelectorAll('[data-card]').forEach(el => el.classList.toggle('active', el.dataset.card === selectedMarker)); }
  document.querySelectorAll('[data-locate]').forEach(button => button.addEventListener('click', () => {
    const view = views.find(v => v.id === button.dataset.locate);
    selectedMarker = view.id; highlightMarker(); mapScale = 2.1; mapBounds.x = view.x - 1024 / mapScale / 2; mapBounds.y = view.y - 900 / mapScale / 2; updateMap();
    announce(`Map centered on example marker ${view.id}. This is not a selected camera position.`);
    if (window.innerWidth < 821) mapSvg.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'center' });
  }));
  mapSvg.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('.map-marker')) return;
    const rect = mapSvg.getBoundingClientRect();
    // SVG uses a centered meet transform; use the displayed scale, not the CSS box aspect ratio.
    const pxScale = Math.min(rect.width / mapBounds.w, rect.height / mapBounds.h);
    mapDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, originX: mapBounds.x, originY: mapBounds.y, pxScale, moved: false };
    mapSvg.setPointerCapture(event.pointerId); mapSvg.classList.add('dragging');
  });
  mapSvg.addEventListener('pointermove', event => {
    if (!mapDrag || event.pointerId !== mapDrag.id) return;
    const dx = event.clientX - mapDrag.x, dy = event.clientY - mapDrag.y;
    if (Math.hypot(dx, dy) > 5) mapDrag.moved = true;
    mapBounds.x = mapDrag.originX - dx / mapDrag.pxScale; mapBounds.y = mapDrag.originY - dy / mapDrag.pxScale; updateMap();
  });
  function endMapDrag(event) {
    if (!mapDrag || event.pointerId !== mapDrag.id) return;
    suppressMapClick = mapDrag.moved; mapDrag = null; mapSvg.classList.remove('dragging');
    if (mapSvg.hasPointerCapture(event.pointerId)) mapSvg.releasePointerCapture(event.pointerId);
    setTimeout(() => { suppressMapClick = false; }, 0);
  }
  mapSvg.addEventListener('pointerup', endMapDrag); mapSvg.addEventListener('pointercancel', endMapDrag);
  mapSvg.addEventListener('click', event => { if (suppressMapClick) { event.preventDefault(); event.stopPropagation(); } }, true);
  mapSvg.addEventListener('keydown', event => {
    if (event.target !== mapSvg) return;
    const step = 50 / mapScale;
    const actions = { ArrowLeft: () => mapBounds.x -= step, ArrowRight: () => mapBounds.x += step, ArrowUp: () => mapBounds.y -= step, ArrowDown: () => mapBounds.y += step };
    if (actions[event.key]) { event.preventDefault(); actions[event.key](); updateMap(); }
    if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(1.4); }
    if (event.key === '-') { event.preventDefault(); zoom(1 / 1.4); }
  });
  const dialog = $('about-dialog');
  $('view-details').addEventListener('click', () => $('view-dialog').showModal());
  $('close-view-details').addEventListener('click', () => $('view-dialog').close());
  document.querySelectorAll('[data-about]').forEach(button => button.addEventListener('click', () => dialog.showModal()));
  $('close-about').addEventListener('click', () => dialog.close()); $('about-done').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
  updateMap(); setComparison(50); renderRoute();
  // Preload only the two comparison-after assets; no network or analytics calls are made.
  views.forEach(view => { const image = new Image(); image.src = view.after; });
})();
