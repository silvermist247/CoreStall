// node --test tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createScrollHarness } = require('./helpers/scroll-harness.cjs');
const near = (a, b, tolerance = .01) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≈ ${b}`);

for (const y of [0, 2600, 6000]) {
  test(`small inputs stay proportional with 2.2x travel at page position ${y}`, () => {
    const h = createScrollHarness({ y });
    for (let n = 0; n < 4; n++) assert.ok(h.wheel(40).defaultPrevented);
    const duration = h.settle();
    near(h.win.scrollY - y, 352);
    assert.ok(duration < 1.2, 'small steps settle promptly rather than drifting for seconds');
    assert.equal(h.pendingFrames, 0);
    const ys = h.writes.map(x => x.y);
    assert.ok(ys.every((v, i) => !i || v >= ys[i - 1]));
    assert.ok(Math.max(...ys) <= y + 352.01, 'never overshoot');
  });
}

test('fine trackpad deltas remain continuous, not quantized into jumps', () => {
  const h = createScrollHarness({ y: 6000 });
  for (let n = 0; n < 20; n++) { h.wheel(12); h.frame(); }
  h.settle(); near(h.win.scrollY, 6528);
  h.wheel(.8); h.settle(); near(h.win.scrollY, 6529.76);
});

test('scrolling through the hero pauses briefly at the sage sigil diamond, then resumes', () => {
  const h = createScrollHarness({ y: 900, height: 720, pageHeight: 8500 });
  const sigilPauseY = Math.round((4824 - 720) * 0.42);
  h.wheel(1500);
  h.frames(45); // arrives at sigilPauseY and holds briefly
  near(h.win.scrollY, sigilPauseY, 1);
  h.frames(20); // still holding inside the 800ms sigil window
  near(h.win.scrollY, sigilPauseY, 1);
  h.settle();
  assert.ok(h.win.scrollY > sigilPauseY + 200, 'resumes smoothly after the sigil diamond stop');
});

test('scrolling onto categories tabs pauses ~1s for the orange diamond, then resumes', () => {
  const h = createScrollHarness({ y: 4400, height: 720, pageHeight: 8500 });
  const pauseY = 5200 - Math.round(720 * 0.85);
  h.wheel(1500);
  h.frames(40); // arrives at pauseY and is inside the 1s hold
  near(h.win.scrollY, pauseY, 1);
  h.frames(30); // still paused during the 1s window
  near(h.win.scrollY, pauseY, 1);
  h.settle();
  assert.ok(h.win.scrollY > pauseY + 200, 'resumes smoothly after the 1s diamond pause');
});

test('5 big scrolls reach from the landing page to the footer across viewport sizes', () => {
  for (const height of [600, 720, 900]) {
    const h = createScrollHarness({ y: 0, height, pageHeight: 8500 });
    const end = h.root.scrollHeight - height;
    for (let n = 0; n < 5; n++) { h.wheel(30000); h.settle(); }
    near(h.win.scrollY, end);
  }
});

test('10 small scrolls reach from the landing page to the footer', () => {
  const h = createScrollHarness({ y: 0, height: 800, pageHeight: 8500 });
  const end = h.root.scrollHeight - 800;
  for (let n = 0; n < 10; n++) { h.wheel(400); h.settle(); }
  near(h.win.scrollY, end);
});

test('large wheel gestures can queue at most 1/5th of total scroll travel', () => {
  for (const height of [600, 720, 900]) for (const delta of [-30000, 30000]) {
    const h = createScrollHarness({ y: 6000, height });
    const max = h.root.scrollHeight - height;
    h.wheel(delta); h.settle(); near(Math.abs(h.win.scrollY - 6000), max / 5);
  }
});

test('many events in one burst cannot exceed the 5-scroll limit', () => {
  const h = createScrollHarness({ y: 6000 });
  const max = h.root.scrollHeight - 720;
  for (let n = 0; n < 100; n++) h.wheel(120);
  h.settle(); near(h.win.scrollY, 6000 + max / 5);
});

test('a small reversal cancels the old queue immediately', () => {
  const h = createScrollHarness({ y: 6000 });
  h.wheel(3000); h.frames(6);
  const turn = h.win.scrollY, n = h.writes.length;
  h.wheel(-40); h.settle(); near(h.win.scrollY, turn - 88);
  assert.ok(h.writes.slice(n).every(w => w.y <= turn), 'no continued downward drift after reversing');
});

test('card and tunnel remain below the story pace ceiling during sustained input', () => {
  for (const y of [0, 2600]) {
    const h = createScrollHarness({ y });
    let previous = y, peak = 0;
    for (let i = 0; i < 60; i++) {
      h.wheel(120); h.frame();
      peak = Math.max(peak, (h.win.scrollY - previous) * 60); previous = h.win.scrollY;
    }
    assert.ok(peak <= 720 * 3.2 * 1.01, `peak ${peak} stays under 3.2 screens/second`);
    assert.ok(h.win.scrollY - y > 500, 'responsive to a deliberate sustained gesture');
    h.settle();
  }
});

test('gentle steady gestures retain their proportional pace', () => {
  const h = createScrollHarness({ y: 2600 });
  for (let i = 0; i < 60; i++) { if (i % 3 === 0) h.wheel(15); h.frame(); }
  const start = h.win.scrollY;
  for (let i = 0; i < 90; i++) { if (i % 3 === 0) h.wheel(15); h.frame(); }
  near((h.win.scrollY - start) / 1.5, 660, 24); // 300px/s physical input × 2.2
});

test('line and page delta modes use the same normalized control', () => {
  const line = createScrollHarness({ y: 6000 });
  line.wheel(3, { deltaMode: 1 }); line.settle(); near(line.win.scrollY, 6000 + 48 * 2.2);
  const page = createScrollHarness({ y: 6000 });
  const max = page.root.scrollHeight - 720;
  page.wheel(1, { deltaMode: 2 }); page.settle();
  assert.ok(page.win.scrollY > 6000 && page.win.scrollY <= 6000 + max / 5);
});

test('zoom, horizontal gestures, opt-out elements and invalid events remain native', () => {
  const h = createScrollHarness();
  for (const props of [
    { ctrlKey: true }, { shiftKey: true }, { deltaX: 200 },
    { deltaY: 0 }, { deltaY: NaN }, { deltaY: Infinity }, { deltaX: NaN },
    { target: h.node({ closest: s => s === '[data-smooth-prevent]' ? {} : null }) }
  ]) assert.equal(h.wheel(100, props).defaultPrevented, false);
  assert.equal(h.pendingFrames, 0);
});

test('scrollable drawers and overscroll-contained edges stay native', () => {
  const h = createScrollHarness({ y: 6000 });
  const drawer = h.node({ scrollHeight: 1000, clientHeight: 300, scrollTop: 50, parentElement: h.doc.body, css: { overflowY: 'auto' } });
  const inner = h.node({ parentElement: drawer });
  assert.equal(h.wheel(120, { target: inner }).defaultPrevented, false);
  drawer.scrollTop = 700; drawer.css.overscrollBehaviorY = 'contain';
  assert.equal(h.wheel(120, { target: inner }).defaultPrevented, false);
  assert.equal(h.pendingFrames, 0);
});

test('page boundaries clamp safely in both directions', () => {
  const h = createScrollHarness();
  h.wheel(-3000); h.settle(); near(h.win.scrollY, 0);
  const end = h.root.scrollHeight - h.win.innerHeight;
  h.win.scrollTo(0, end - 12); h.wheel(3000); h.settle(); near(h.win.scrollY, end);
});

test('native scrollbar / keyboard changes cancel the old target', () => {
  const h = createScrollHarness({ y: 6000 });
  h.wheel(3000); h.frames(6); h.win.scrollTo(0, 8000); h.frames(120);
  near(h.win.scrollY, 8000); assert.equal(h.pendingFrames, 0);
  h.wheel(100); h.settle(); near(h.win.scrollY, 8220);
});

test('links land below the sticky header, with gentle start/end and no overshoot', () => {
  const h = createScrollHarness();
  assert.ok(h.link().defaultPrevented);
  h.frame(); assert.ok(h.win.scrollY < 5, 'no fast initial leap');
  h.settle(); near(h.win.scrollY, 5200 - 96);
  assert.ok(h.writes.every(w => w.y >= 0 && w.y <= 5104.01));
  assert.deepEqual(h.history.pushes, ['#media']);
});

test('wheel and native scrolling can interrupt link navigation', () => {
  const h = createScrollHarness(); h.link(); h.frames(20);
  const at = h.win.scrollY;
  h.wheel(-60); h.settle(); near(h.win.scrollY, Math.max(0, at - 132));
  h.link(); h.frames(10); h.win.scrollTo(0, 1700); h.frames(120); near(h.win.scrollY, 1700);
});

test('touch and reduced-motion preferences retain native scroll', () => {
  for (const options of [{ reduce: true }, { coarse: true }]) {
    const h = createScrollHarness(options);
    assert.equal(h.wheel(100).defaultPrevented, false);
    assert.equal(h.pendingFrames, 0);
    assert.equal(h.root.style.scrollBehavior, '');
  }
  const h = createScrollHarness({ y: 6000 }); h.wheel(3000); h.frames(3);
  h.setReduced(true); const at = h.win.scrollY; h.frames(120); near(h.win.scrollY, at);
  assert.equal(h.wheel(100).defaultPrevented, false);
  h.setReduced(false); assert.equal(h.root.style.scrollBehavior, 'auto');
  h.wheel(100); h.settle(); near(h.win.scrollY, at + 220);
});

test('late non-WebGL fallback removes the story-only pace limit immediately', () => {
  const h = createScrollHarness({ y: 2500 }); h.setStatic(true);
  h.wheel(3000); h.frames(15);
  assert.ok(h.win.scrollY - 2500 > 500, 'normal browsing pace is restored without waiting for a timeout');
  h.settle(); near(h.win.scrollY, 2500 + (h.root.scrollHeight - 720) / 5);
});

test('different refresh rates converge to the same step', () => {
  for (const hz of [30, 60, 90, 120, 144]) {
    const h = createScrollHarness({ y: 6000 }); h.wheel(120); h.settle(600, hz);
    near(h.win.scrollY, 6264);
  }
});

test('Hidden Deep code, UI, unlock triggers, audio and sprite assets are deleted, not disabled', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  for (const token of ['hiddenWorld', 'hidden-world', 'hiddenDeep', 'pixelWorld', 'openHiddenWorld',
    'closeHiddenWorld', 'checkAllHot', 'worldRaf', 'world-open', 'world-touch', 'hatchClose',
    'HW_UPGRADES', 'HW_BIOMES', 'HW_SFX', 'HW_FX', 'hwEnsureAudio', 'SPRITE_BODY',
    'is-hot', 'is-hopping', 'hopButton', 'buttonHop', 'dataset.clicks', 'THE HIDDEN DEEP']) {
    assert.ok(!html.includes(token), `removed: ${token}`);
  }
  assert.ok(Buffer.byteLength(html) < 470000, 'keep the deleted game payload out of the page');
  for (const keep of ['function applyFilter', 'function addToCart', 'function toggleStudio', 'function publishStagedMedia',
    'function handleSecretLetter', 'id="introTrack"', 'id="mediaGrid"', 'assets/library-factory.js']) {
    assert.ok(html.includes(keep), `unrelated site feature stays: ${keep}`);
  }
});
