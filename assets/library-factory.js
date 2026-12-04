/* CoreStall individual 3D particle-to-front materialization. No dependencies or per-scroll layout reads.
   The math is exported in Node so the row fitter and reveal pacing can be regression-tested. */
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
        if (line.full && k === line.end - 1) w = Math.max(.01, width - x - .05);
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

    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (name) {
      win.addEventListener(name, function () { restoreInitialAnchor = false; }, { passive: true, once: true });
    });

    function makeSparkSprite(r, g, b) {
      var c = doc.createElement('canvas'); c.width = c.height = 16;
      var s = c.getContext && c.getContext('2d');
      if (!s) return c;
      var grd = s.createRadialGradient(8, 8, 0, 8, 8, 8);
      grd.addColorStop(0, 'rgba(255, 252, 244, 1)');
      grd.addColorStop(0.28, 'rgba(' + r + ',' + g + ',' + b + ', 0.82)');
      grd.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ', 0)');
      s.fillStyle = grd;
      s.fillRect(0, 0, 16, 16);
      return c;
    }
    var spriteAmber = ctx ? makeSparkSprite(255, 178, 122) : null;
    var spriteEmber = ctx ? makeSparkSprite(255, 134, 62) : null;
    var spriteSage = ctx ? makeSparkSprite(143, 201, 163) : null;

    var sampleCanvas = doc.createElement('canvas');
    var sampleCtx = sampleCanvas.getContext ? sampleCanvas.getContext('2d', { willReadFrequently: true }) : null;

    function hash(seed, i, salt) {
      var h = Math.sin(seed * 19.7 + i * 12.9898 + salt * 78.233) * 43758.5453;
      return h - Math.floor(h);
    }

    // Build crisp 3D point-cloud particles per individual photo — each particle rushes straight forward from deep z-depth to its exact spot on the front.
    function buildCloud(rec, pixelData, cols, rows) {
      var pts = [], total = rec.photo ? cols * rows : 44, seed = rec.seed;
      for (var i = 0; i < total; i++) {
        var u, v, r = 255, g = 178, b = 122, lum = 0.65;
        if (rec.photo) {
          var col = i % cols, row = (i / cols) | 0;
          var jx = (hash(seed, i, 1) - .5) * .9 / cols;
          var jy = (hash(seed, i, 2) - .5) * .9 / rows;
          u = clamp((col + .5) / cols + jx, .02, .98) - .5;
          v = clamp((row + .5) / rows + jy, .02, .98) - .5;
          if (pixelData) {
            var idx = i * 4;
            r = pixelData[idx]; g = pixelData[idx + 1]; b = pixelData[idx + 2];
            lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          } else {
            var mix = hash(seed, i, 3);
            lum = .3 + .6 * (1 - Math.hypot(u, v) * 1.1);
            if (mix < .16) { r = 143; g = 201; b = 163; }
            else { r = 255; g = 162 + (mix * 45) | 0; b = 104 + (lum * 45) | 0; }
          }
        } else {
          u = (i / Math.max(1, total - 1)) - .5;
          v = (hash(seed, i, 2) - .5) * .7;
          var isSage = i % 6 === 0;
          r = isSage ? 143 : 255; g = isSage ? 201 : 178; b = isSage ? 163 : 122;
        }
        var hA = hash(seed, i, 4), hB = hash(seed, i, 5), hC = hash(seed, i, 6);
        pts.push({
          u: u, v: v,
          z0: 1500 + (1 - lum) * 900 + hA * 850,
          swayX: (hB - .5) * 44,
          swayY: (hC - .5) * 44,
          phase: hA * Math.PI * 2,
          freq: 2.2 + hB * 1.8,
          delay: hC * .16,
          size: 3.4 + hA * 3.8,
          sprite: (i % 9 === 0) ? 2 : (i % 3 === 0 ? 1 : 0),
          col: 'rgb(' + r + ',' + g + ',' + b + ')',
          lum: lum
        });
      }
      rec.cloud = pts;
      rec.cols = cols;
      rec.rows = rows;
    }

    function samplePhoto(rec) {
      if (!rec.photo || !sampleCtx || rec.sampled) return;
      var img = rec.el.querySelector('img');
      if (!img) return;
      var ratioVal = ratio(rec.el);
      var cols = clamp(Math.round(Math.sqrt(460 * ratioVal)), 14, 30);
      var rows = clamp(Math.round(460 / cols), 12, 26);
      var src = img.currentSrc || img.getAttribute('src') || '';
      if (!src) return;

      function tryDraw(imageEl) {
        try {
          sampleCanvas.width = cols; sampleCanvas.height = rows;
          sampleCtx.drawImage(imageEl, 0, 0, cols, rows);
          var data = sampleCtx.getImageData(0, 0, cols, rows).data;
          rec.sampled = true;
          buildCloud(rec, data, cols, rows);
          return true;
        } catch (e) { return false; }
      }
      if (img.complete && img.naturalWidth && tryDraw(img)) return;
      if (typeof win.Image === 'function' && !rec.probing) {
        rec.probing = true;
        var probe = new win.Image();
        probe.crossOrigin = 'anonymous';
        probe.onload = function () { tryDraw(probe); };
        probe.src = src.indexOf('data:') === 0 || src.indexOf('blob:') === 0
          ? src
          : src + (src.indexOf('?') >= 0 ? '&' : '?') + 'cors=1';
      }
    }

    win.addEventListener('corestall:diamond-feed', function () {
      if (noMotion) return;
      measure();
      records.forEach(function (rec) {
        if (!rec.done && rec.box && (rec.box.y - win.scrollY) < vh * 1.05) {
          rec.peak = Math.max(rec.peak, .18);
        }
      });
      queue();
    });

    function queue() {
      if (!raf && !doc.hidden && !tornDown) raf = win.requestAnimationFrame(frame);
    }
    function resizeCanvas() {
      vw = win.innerWidth; vh = win.innerHeight; dpr = Math.min(win.devicePixelRatio || 1, 1.25);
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
      rec.el.style.opacity = '';
      rec.el.classList.remove('factory-pending', 'is-assembling');
      rec.el.classList.add('is-assembled');
    }
    function register(el, index) {
      if (records.has(el)) return;
      var photo = el.classList.contains('product-card');
      var rec = {
        el: el, photo: photo, p: 0, peak: 0, active: false, done: false, start: 0, box: null, cover: null,
        seed: index + 1, cloud: [], cols: 24, rows: 18, sampled: false, probing: false, yaw: index % 2 ? 1 : -1
      };
      records.set(el, rec);
      if (noMotion) { finish(rec); return; }
      var cols = 24, rows = 18;
      if (photo) {
        var r = ratio(el);
        cols = clamp(Math.round(Math.sqrt(460 * r)), 14, 30);
        rows = clamp(Math.round(460 / cols), 12, 26);
      }
      buildCloud(rec, null, cols, rows);
      if (photo) samplePhoto(rec);
      var cover = doc.createElement('div'); cover.className = 'factory-cover'; cover.setAttribute('aria-hidden', 'true');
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
      media.querySelectorAll('[data-assemble="panel"]').forEach(function (el, i) { register(el, 100 + i); });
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
      last = now;
      var y = win.scrollY, inView = sectionTop < y + vh && sectionBottom > y + 80;
      doc.documentElement.classList.toggle('factory-in-view', sectionTop < y + vh * .45 && sectionBottom > y + 80);
      if (!inView || noMotion) { clear(); return; }

      var candidates = [], jobs = [];
      records.forEach(function (rec) {
        var b = rec.box;
        if (rec.done || !b || rec.el.classList.contains('hidden')) { rec.active = false; rec.el.classList.remove('is-assembling'); return; }
        var top = b.y - y;
        if (top + b.h < 86) { finish(rec); return; }
        if (top >= vh || top + b.h <= 0) { rec.active = false; rec.el.classList.remove('is-assembling'); return; }
        rec.peak = Math.max(rec.peak, scrollProgress(top, b.h, vh));
        if (rec.active) jobs.push(rec);
        else if (rec.peak > 0) candidates.push(rec);
      });
      candidates.sort(function (a, b) { return a.box.y - b.box.y || a.box.x - b.box.x; });
      // Strictly one photo at a time, ~0.5s per photo.
      var activePhotos = jobs.filter(function (rec) { return rec.photo; }).length;
      candidates.forEach(function (rec) {
        if (rec.photo) {
          if (activePhotos >= 1) return;
          activePhotos++;
        } else if (jobs.length >= 3) {
          return;
        }
        rec.active = true; rec.start = now; rec.el.classList.add('is-assembling'); jobs.push(rec);
      });
      clear();

      var working = jobs.some(function (rec) { return !rec.done; });
      if (jobs.length) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 76, vw, Math.max(0, vh - 76)); ctx.clip();
        jobs.forEach(function (rec) {
          var elapsed = now - rec.start;
          var dur = rec.photo ? 500 : 340;
          var target = ease(elapsed / dur);
          rec.p = Math.max(rec.p, target);
          if (rec.p >= .996 || elapsed >= dur) { finish(rec); return; }
          // Keep card/frame invisible until particles arrive at the front plane.
          var reveal = rec.p < .50 ? 0 : ease((rec.p - .50) / .46);
          rec.el.style.opacity = reveal.toFixed(3);
          if (rec.cover) rec.cover.style.opacity = '0';
          drawJob(rec, y);
        });
        ctx.restore(); paintDirty = true;
      }
      setStatus(working ? 'Particles forming archive' : candidates.length ? 'Scroll to summon' : 'Archive illuminated');
      if (working || candidates.some(function (rec) { return !rec.done && !rec.active; })) queue();
      else clear();
    }

    // Individual 3D depth-rush directly from deep space behind each card straight to its pixels at the front (z = 0).
    function drawJob(rec, scrollY) {
      var b = rec.box, x = b.x, y = b.y - scrollY, w = b.w, h = b.h, p = rec.p;
      var cloudAlpha = ease(p / .16) * (1 - ease((p - .76) / .24));
      if (cloudAlpha <= .01) return;

      var pts = rec.cloud;
      var vx = x + w * .5, vy = y + h * .5;
      var fl = 320;
      var colorMix = ease((p - .40) / .34);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < pts.length; i++) {
        var pt = pts[i];
        var fly = ease(clamp((p - pt.delay) / .68, 0, 1));
        var rem = 1 - fly;
        var z = pt.z0 * Math.pow(rem, 1.55);
        var persp = fl / (fl + z);

        // Centered behind each individual photo: particles travel straight toward the viewer to land on their pixel.
        var wx = pt.u * w * (1 + rem * 1.65) + Math.sin(p * pt.freq * 5 + pt.phase) * pt.swayX * rem;
        var wy = pt.v * h * (1 + rem * 1.65) + Math.cos(p * pt.freq * 4 + pt.phase) * pt.swayY * rem;

        var sx = vx + wx * persp;
        var sy = vy + wy * persp;
        if (sx < -24 || sx > vw + 24 || sy < 52 || sy > vh + 24) continue;

        var twinkle = .72 + .28 * Math.sin(p * 14 + pt.phase);
        var depthFade = .28 + .72 * clamp(persp * 1.35, 0, 1);
        var ptAlpha = cloudAlpha * twinkle * depthFade;

        var sprite = pt.sprite === 2 ? spriteSage : (pt.sprite === 1 ? spriteEmber : spriteAmber);
        var sz = clamp(pt.size * persp * 1.15, 1.4, 7.2);
        if (colorMix < .86) {
          ctx.globalAlpha = ptAlpha * (1 - colorMix * .62);
          ctx.drawImage(sprite, sx - sz * .5, sy - sz * .5, sz, sz);
        }
        if (colorMix > .08 && rec.photo) {
          ctx.globalAlpha = ptAlpha * colorMix * .85;
          ctx.fillStyle = pt.col;
          var dot = Math.max(1.4, sz * .48);
          ctx.fillRect(sx - dot * .5, sy - dot * .5, dot, dot);
        }
      }
      ctx.restore();
    }

    win.addEventListener('scroll', queue, { passive: true });
    win.addEventListener('resize', function () { resizeCanvas(); layoutDirty = true; measureDirty = true; queue(); }, { passive: true });
    win.addEventListener('load', function () { measureDirty = true; queue(); });
    grid.addEventListener('media:filter', function () { layoutDirty = true; queue(); });
    grid.addEventListener('load', function (e) {
      if (e.target.tagName !== 'IMG') return;
      var card = e.target.closest('.product-card');
      if (card) {
        card.classList.remove('image-unavailable');
        var rec = records.get(card);
        if (rec) samplePhoto(rec);
      }
      layoutDirty = true; queue();
    }, true);
    grid.addEventListener('error', function (e) {
      var card = e.target.closest && e.target.closest('.product-card');
      if (card) card.classList.add('image-unavailable');
    }, true);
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
        var width = grid.getBoundingClientRect().width;
        if (Math.abs(width - gridWidth) > .5) layoutDirty = true;
        measureDirty = true; queue();
      });
      geometryObserver.observe(media);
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
