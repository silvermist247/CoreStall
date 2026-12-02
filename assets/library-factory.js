/* CoreStall assembly floor. No dependencies or per-scroll layout reads.
   The math is exported in Node so the row fitter and machine motion can be regression-tested. */
(function (root, make) {
  'use strict';
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) api.mount(root);
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var ease = function (v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };

  // Fit complete rows to the container, preserving source proportions. A sparse last row is not enlarged.
  // Dynamic programming avoids the tiny orphan/giant portrait left by a greedy row break after filtering.
  function justifiedRows(ratios, width, target, gap) {
    if (!ratios.length || !(width > 0)) return { boxes: [], height: 0, rows: 0 };
    target = Math.max(1, target || 250);
    gap = Math.max(0, gap == null ? 8 : gap);
    var a = ratios.map(function (r) { return Number.isFinite(r) && r > 0 ? r : 1.5; });
    var n = a.length, cost = new Array(n + 1).fill(Infinity), next = new Array(n);
    cost[n] = 0;
    for (var i = n - 1; i >= 0; i--) {
      var sum = 0;
      for (var j = i; j < Math.min(n, i + 8); j++) {
        sum += a[j];
        var count = j - i + 1, room = width - gap * (count - 1);
        if (room <= 0) break;
        var fit = room / sum, last = j === n - 1, h = last ? Math.min(target, fit) : fit;
        // Score every photo, not just every row: otherwise packing seven images into a tiny strip can
        // look cheaper than several useful rows when a filtered set contains many panoramas.
        if (count > 1 && h < target * .45) continue;
        var penalty = Math.pow(h - target, 2) * count;
        if (h < target * .55) penalty *= 3;
        if (h > target * 1.65) penalty *= 4;
        if (last) penalty += Math.pow(1 - (h * sum + gap * (count - 1)) / width, 2) * target * target * .35;
        var total = penalty + cost[j + 1];
        if (total < cost[i]) { cost[i] = total; next[i] = { end: j + 1, h: h, full: !last || fit <= target }; }
      }
    }
    var boxes = [], y = 0, row = 0;
    for (var start = 0; start < n;) {
      var line = next[start], x = 0;
      for (var k = start; k < line.end; k++) {
        var w = a[k] * line.h;
        if (line.full && k === line.end - 1) w = Math.max(.01, width - x - .05); // subpixel flex-wrap safety
        boxes.push({ index: k, x: x, y: y, width: w, height: line.h, row: row });
        x += w + gap;
      }
      y += line.h + gap;
      row++;
      start = line.end;
    }
    return { boxes: boxes, height: y - gap, rows: row };
  }

  function scanProgress(p) { return ease((p - .12) / .74); }
  function scrollProgress(top, height, vh) {
    return clamp((vh * .94 - top) / Math.max(100, Math.min(vh * .38, height * .55 + 150)), 0, 1);
  }
  function advance(current, target, dt) {
    return clamp(current + (Math.max(current, target) - current) * (1 - Math.exp(-18 * Math.min(.05, Math.max(0, dt)))), current, 1);
  }
  // Two-link inverse kinematics: the hinge position between a carriage and its tool.
  function elbow(bx, by, tx, ty, l1, l2, bend) {
    var dx = tx - bx, dy = ty - by, d = Math.max(.001, Math.hypot(dx, dy));
    var reach = clamp(d, Math.abs(l1 - l2) + .001, l1 + l2 - .001);
    var along = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach);
    var side = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * bend;
    return { x: bx + dx / d * along - dy / d * side, y: by + dy / d * along + dx / d * side };
  }

  function mount(win) {
    var doc = win.document, media = doc.getElementById('media'), grid = doc.getElementById('mediaGrid');
    if (!media || !grid || media.dataset.factoryMounted) return;
    media.dataset.factoryMounted = 'true';
    var motion = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    var canvas = doc.createElement('canvas');
    canvas.id = 'factoryCanvas'; canvas.setAttribute('aria-hidden', 'true');
    var ctx = null;
    try { ctx = canvas.getContext('2d', { alpha: true }); } catch (e) { /* Visible gallery, even without Canvas. */ }
    if (ctx) media.appendChild(canvas);
    var noMotion = motion.matches || !ctx;
    var records = new Map(), cards = [], visibleCards = [];
    var raf = 0, last = 0, layoutDirty = true, measureDirty = true, paintDirty = false;
    var vw = win.innerWidth, vh = win.innerHeight, dpr = 1, gridWidth = 0;
    var sectionTop = Infinity, sectionBottom = -Infinity, lastStatus = '', tornDown = false;
    var status = doc.getElementById('factoryStatus'), count = doc.getElementById('factoryCount');
    var restoreInitialAnchor = win.location.hash === '#media', anchoredTop = NaN;
    // A late WebGL fallback shrinks the intro after the browser has already followed #media. Correct that
    // initial anchor when geometry changes, but never fight a visitor who has started scrolling or clicking.
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (name) {
      win.addEventListener(name, function () { restoreInitialAnchor = false; }, { passive: true, once: true });
    });

    function queue() {
      if (!raf && !doc.hidden && !tornDown) raf = win.requestAnimationFrame(frame);
    }
    function resizeCanvas() {
      vw = win.innerWidth; vh = win.innerHeight; dpr = Math.min(win.devicePixelRatio || 1, 1.5);
      if (!ctx) return;
      canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paintDirty = false;
    }
    function clear() {
      if (ctx && paintDirty) { ctx.clearRect(0, 0, vw, vh); paintDirty = false; }
    }
    function finish(rec) {
      if (rec.done) return;
      rec.p = rec.peak = 1; rec.done = true; rec.active = false;
      if (rec.cover) { rec.cover.remove(); rec.cover = null; }
      rec.el.classList.remove('factory-pending', 'is-assembling');
      rec.el.classList.add('is-assembled');
    }
    function register(el, index) {
      if (records.has(el)) return;
      var photo = el.classList.contains('product-card');
      var rec = { el: el, photo: photo, p: 0, peak: 0, active: false, done: false, start: 0, box: null, cover: null };
      records.set(el, rec);
      if (noMotion) { finish(rec); return; }
      var cover = doc.createElement('div'); cover.className = 'factory-cover'; cover.setAttribute('aria-hidden', 'true');
      if (photo) {
        var label = doc.createElement('span'); label.textContent = 'ASSEMBLY / ' + String(index + 1).padStart(2, '0'); cover.appendChild(label);
      }
      rec.cover = cover; el.appendChild(cover); el.classList.add('factory-pending');
    }
    function collect() {
      cards = Array.from(grid.querySelectorAll('.product-card'));
      cards.forEach(function (card, i) {
        card.setAttribute('data-assemble', 'photo');
        card.tabIndex = 0;
        var title = card.querySelector('.typewriter-title'), img = card.querySelector('img');
        if (title && !title.textContent.trim()) title.textContent = title.dataset.text || '';
        if (title) card.setAttribute('aria-label', title.dataset.text || title.textContent);
        if (img) {
          img.decoding = 'async';
          if (!card.querySelector('.factory-image-note')) {
            var note = doc.createElement('span'); note.className = 'factory-image-note'; note.textContent = 'Preview unavailable';
            card.querySelector('.product-image-wrap').appendChild(note);
          }
          if (img.complete && !img.naturalWidth) card.classList.add('image-unavailable');
        }
        register(card, i);
      });
      media.querySelectorAll('[data-assemble="panel"]').forEach(function (el) { register(el, 0); });
      records.forEach(function (rec, el) { if (!media.contains(el)) records.delete(el); });
      layoutDirty = true; queue();
    }
    function ratio(card) {
      var img = card.querySelector('img');
      if (!img) return 1.5;
      var w = img.naturalWidth || Number(img.getAttribute('width'));
      var h = img.naturalHeight || Number(img.getAttribute('height'));
      return w > 0 && h > 0 ? w / h : 1.5;
    }
    function layout() {
      layoutDirty = false;
      gridWidth = grid.getBoundingClientRect().width;
      if (!gridWidth) return;
      var small = vw <= 700, gap = small ? 6 : 8;
      var target = gridWidth > 1200 ? 270 : gridWidth > 850 ? 235 : gridWidth > 580 ? 215 : 180;
      visibleCards = cards.filter(function (card) { return !card.classList.contains('hidden'); });
      var rows = justifiedRows(visibleCards.map(ratio), gridWidth, target, gap);
      rows.boxes.forEach(function (box) {
        var el = visibleCards[box.index], width = box.width.toFixed(3) + 'px';
        el.style.flex = '0 0 ' + width;
        el.style.width = width;
        el.style.height = box.height.toFixed(3) + 'px';
      });
      if (count) count.textContent = visibleCards.length + (visibleCards.length === 1 ? ' asset' : ' assets');
      grid.classList.add('is-justified');
      measureDirty = true;
    }
    function measure() {
      // All geometry reads happen together, after layout's writes have had a frame to settle.
      measureDirty = false;
      var y = win.scrollY, section = media.getBoundingClientRect();
      sectionTop = section.top + y; sectionBottom = section.bottom + y;
      records.forEach(function (rec) {
        var r = rec.el.getBoundingClientRect();
        rec.box = r.width && r.height ? { x: r.left, y: r.top + y, w: r.width, h: r.height } : null;
      });
      if (restoreInitialAnchor && win.location.hash === '#media' && sectionTop !== anchoredTop) {
        anchoredTop = sectionTop;
        var inset = parseFloat(win.getComputedStyle(media).scrollMarginTop) || 96;
        win.scrollTo({ top: Math.max(0, sectionTop - inset), behavior: 'instant' });
      }
    }
    function setStatus(text) {
      if (text === lastStatus) return;
      lastStatus = text; if (status) status.textContent = text;
    }
    function frame(now) {
      raf = 0;
      if (doc.hidden) return;
      if (layoutDirty) { layout(); queue(); return; }
      if (measureDirty) measure();
      var dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
      var y = win.scrollY, inView = sectionTop < y + vh && sectionBottom > y + 80;
      doc.documentElement.classList.toggle('factory-in-view', sectionTop < y + vh * .45 && sectionBottom > y + 80);
      if (!inView || noMotion) { clear(); return; }

      var candidates = [], jobs = [];
      records.forEach(function (rec) {
        var b = rec.box;
        if (rec.done || !b || rec.el.classList.contains('hidden')) { rec.active = false; rec.el.classList.remove('is-assembling'); return; }
        var top = b.y - y;
        // A hash jump / fast flick must never leave unseen work queuing above the visitor.
        if (top + b.h < 86) { finish(rec); return; }
        if (top >= vh || top + b.h <= 0) { rec.active = false; rec.el.classList.remove('is-assembling'); return; }
        rec.peak = Math.max(rec.peak, scrollProgress(top, b.h, vh));
        if (rec.active) jobs.push(rec);
        else if (rec.peak > 0) candidates.push(rec);
      });
      candidates.sort(function (a, b) { return a.box.y - b.box.y || a.box.x - b.box.x; });
      var limit = vw < 600 ? 2 : 3;
      candidates.forEach(function (rec) {
        if (jobs.length >= limit) return;
        rec.active = true; rec.start = now; rec.el.classList.add('is-assembling'); jobs.push(rec);
      });
      clear();
      if (jobs.length) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, Math.max(80, sectionTop - y), vw, Math.max(0, Math.min(vh, sectionBottom - y) - Math.max(80, sectionTop - y))); ctx.clip();
        jobs.forEach(function (rec) {
          var elapsed = now - rec.start;
          // Scroll is the lead; a short finite settle finishes work if the user stops halfway through a photo.
          // The minimum tool pass keeps machines readable; rapid jumps finish off-screen jobs immediately.
          var automatic = ease(elapsed / (rec.photo ? 850 : 580));
          var target = Math.min(Math.max(rec.peak, automatic), ease(elapsed / 360));
          rec.p = advance(rec.p, target, dt);
          if (rec.p > .998 || elapsed > 1300) { finish(rec); return; }
          if (rec.cover) rec.cover.style.transform = 'translate3d(' + (scanProgress(rec.p) * 100).toFixed(3) + '%,0,0)';
          drawJob(rec, y);
        });
        ctx.restore(); paintDirty = true;
      }
      var working = jobs.some(function (rec) { return !rec.done; });
      setStatus(working ? 'Robotic assembly in progress' : candidates.length ? 'Scroll to assemble' : 'Assembly line ready');
      // No idle RAF: finished machines, offscreen photos and hidden tabs consume no animation frames.
      if (working || candidates.some(function (rec) { return !rec.done && !rec.active; })) queue();
      else clear();
    }

    // Machined aluminium links, graphite servo housings, copper actuators and a tiny weld tool.
    // At most six arms share this viewport-sized canvas; there are no sprites, blur passes or particle pools.
    function stroke(x1, y1, x2, y2, color, width) {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function joint(x, y, r) {
      ctx.fillStyle = '#151c22'; ctx.strokeStyle = '#a8b0b6'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff9c53'; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, Math.PI * 2); ctx.fill();
    }
    function robot(x, y, flip, deploy, work, scale) {
      ctx.save(); ctx.translate(x, y); ctx.scale(scale * (flip < 0 ? -1 : 1), scale * flip);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var bx = -30, by = 0, tx = 0, ty = 9 + deploy * 24;
      var e = elbow(bx, by, tx, ty, 31, 29, -1);
      // Rail carriage and the independent shoulder servo.
      ctx.fillStyle = '#11171d'; ctx.strokeStyle = '#8b949b'; ctx.lineWidth = 1;
      ctx.fillRect(bx - 15, by - 7, 30, 14); ctx.strokeRect(bx - 15, by - 7, 30, 14);
      ctx.fillStyle = '#4e5962'; ctx.fillRect(bx - 11, by - 4, 6, 8); ctx.fillRect(bx + 5, by - 4, 6, 8);
      // Flexible cable behind the two links.
      ctx.strokeStyle = '#0b0e12'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx - 2, by); ctx.quadraticCurveTo(e.x - 12, e.y + 12, tx - 3, ty); ctx.stroke();
      stroke(bx, by, e.x, e.y, '#080c10', 12);
      stroke(bx, by, e.x, e.y, '#b3bac0', 8);
      stroke(bx + 1, by - 2, e.x + 1, e.y - 2, '#e2e4e4', 1);
      stroke(e.x, e.y, tx, ty, '#080c10', 10);
      stroke(e.x, e.y, tx, ty, '#6b7882', 6);
      stroke(e.x + 1, e.y - 1, tx + 1, ty - 1, '#d2d7d9', 1);
      stroke(bx - 2, by + 2, e.x - 2, e.y + 2, '#ab6537', 2);
      joint(bx, by, 6); joint(e.x, e.y, 4.5);
      ctx.fillStyle = '#dce0e0'; ctx.fillRect(tx - 5, ty - 2, 10, 6);
      ctx.fillStyle = '#262f36'; ctx.fillRect(tx - 3, ty + 4, 6, 5);
      ctx.fillStyle = '#ffd5a0'; ctx.fillRect(tx - 1.3, ty + 9, 2.6, 3);
      if (work) {
        stroke(tx, ty + 12, tx, ty + 19, '#ff9b4c', 2);
        for (var s = 0; s < 4; s++) {
          var angle = work * 60 + s * 2.4, len = 3 + (s % 3) * 2;
          var sx = tx + Math.sin(angle) * 4, sy = ty + 16 + Math.cos(angle) * 3;
          stroke(sx, sy, sx + Math.sin(angle) * len, sy + Math.abs(Math.cos(angle)) * len, s % 2 ? '#ffae61' : '#ffe8b6', 1);
        }
      }
      ctx.restore();
    }
    function drawJob(rec, scrollY) {
      var b = rec.box, x = b.x, y = b.y - scrollY, w = b.w, h = b.h, p = rec.p;
      var travel = scanProgress(p), deploy = ease(p / .12) * (1 - ease((p - .89) / .11));
      var alpha = ease(p / .055) * (1 - ease((p - .91) / .09));
      if (!alpha) return;
      var photo = rec.photo, size = Math.min(1, w / 185, photo ? h / 145 : .8);
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      // Solid assembly rails and moving carriages, not a dotted lattice or background particle field.
      stroke(x + 4, y + 7, x + w - 4, y + 7, '#52585c', 2);
      stroke(x + 4, y + h - 7, x + w - 4, y + h - 7, '#52585c', 2);
      stroke(x + 4, y + 10, x + w - 4, y + 10, '#151a1f', 1);
      stroke(x + 4, y + h - 10, x + w - 4, y + h - 10, '#151a1f', 1);
      var seam = x + Math.max(2, Math.min(w - 2, travel * w));
      if (p > .12 && p < .87) {
        stroke(seam, y + 11, seam, y + h - 11, 'rgba(255,132,54,.13)', 10);
        stroke(seam, y + 11, seam, y + h - 11, '#ff9c51', 1.2);
      }
      // The frame is welded closed as the image is deposited between the two tools.
      stroke(x + 2, y + 1, x + Math.max(2, w * travel), y + 1, '#e18f52', 1);
      stroke(x + 2, y + h - 1, x + Math.max(2, w * travel), y + h - 1, '#ad6b3e', 1);
      var carriage = clamp(seam, x + 4, x + w - 4); // opposed arms meet the same seam that reveals the photograph
      robot(carriage, y + 8, 1, deploy, p > .12 && p < .86 ? p : 0, size);
      if (photo && h > 120) robot(carriage, y + h - 8, -1, deploy, p > .12 && p < .86 ? p + .3 : 0, size);
      ctx.restore();
    }

    // Native scrolling stays native here. The factory only reads scrollY and paints cached geometry.
    win.addEventListener('scroll', queue, { passive: true });
    win.addEventListener('resize', function () { resizeCanvas(); layoutDirty = true; measureDirty = true; queue(); }, { passive: true });
    win.addEventListener('load', function () { measureDirty = true; queue(); });
    grid.addEventListener('media:filter', function () { layoutDirty = true; queue(); });
    grid.addEventListener('load', function (e) {
      if (e.target.tagName !== 'IMG') return;
      var card = e.target.closest('.product-card');
      if (card) card.classList.remove('image-unavailable');
      layoutDirty = true; queue();
    }, true);
    grid.addEventListener('error', function (e) {
      var card = e.target.closest && e.target.closest('.product-card');
      if (card) card.classList.add('image-unavailable');
    }, true);
    // Keyboard focus and direct interaction reveal content immediately, without waiting for a decoration.
    function revealTarget(e) {
      var target = e.target.closest('[data-assemble]'), rec = records.get(target);
      if (rec) { finish(rec); queue(); }
    }
    media.addEventListener('focusin', revealTarget);
    media.addEventListener('pointerdown', revealTarget, { capture: true, passive: true });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { if (raf) win.cancelAnimationFrame(raf); raf = 0; clear(); }
      else { measureDirty = true; queue(); }
    });
    if (motion.addEventListener) motion.addEventListener('change', function (e) {
      noMotion = e.matches || !ctx;
      if (noMotion) { records.forEach(finish); clear(); }
      queue();
    });
    if ('ResizeObserver' in win) {
      var geometryObserver = new win.ResizeObserver(function () {
        // No resize feedback loop: only a width change refits the rows; height changes just refresh positions.
        var width = grid.getBoundingClientRect().width;
        if (Math.abs(width - gridWidth) > .5) layoutDirty = true;
        measureDirty = true; queue();
      });
      geometryObserver.observe(media);
      // The intro can switch to its non-WebGL fallback after this script starts. Observe the document as well
      // so a change ABOVE the library invalidates its cached positions (including direct navigation on phones).
      geometryObserver.observe(doc.body);
    }
    if ('MutationObserver' in win) {
      new win.MutationObserver(collect).observe(grid, { childList: true });
      var hub = doc.getElementById('wpHub');
      if (hub) new win.MutationObserver(function () { measureDirty = true; queue(); }).observe(hub, { attributes: true, attributeFilter: ['class'] });
    }
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { measureDirty = true; queue(); });
    win.addEventListener('pagehide', function () { if (raf) win.cancelAnimationFrame(raf); raf = 0; clear(); tornDown = true; });
    win.addEventListener('pageshow', function () { tornDown = false; measureDirty = true; queue(); });
    resizeCanvas(); collect();
  }
  return { justifiedRows: justifiedRows, scanProgress: scanProgress, scrollProgress: scrollProgress, advance: advance, elbow: elbow, mount: mount };
});
