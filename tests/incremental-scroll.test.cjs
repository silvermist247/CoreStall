// node --test tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createScrollHarness } = require('./helpers/scroll-harness.cjs');
const near = (a, b, tolerance = .01) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≈ ${b}`);

for (const y of [0, 2600, 6000]) {
  test(`small inputs stay proportional with 45% less travel at page position ${y}`, () => {
    const h = createScrollHarness({ y });
    for (let n = 0; n < 4; n++) assert.ok(h.wheel(40).defaultPrevented);
    const duration = h.settle();
    near(h.win.scrollY - y, 88);
    assert.ok(duration < 1.2, 'small steps settle promptly rather than drifting for seconds');
    assert.equal(h.pendingFrames, 0);
    const ys = h.writes.map(x => x.y);
    assert.ok(ys.every((v, i) => !i || v >= ys[i - 1]));
    assert.ok(Math.max(...ys) <= y + 88.01, 'never overshoot');
  });
}

test('fine trackpad deltas remain continuous, not quantized into jumps', () => {
  const h = createScrollHarness({ y: 6000 });
  for (let n = 0; n < 20; n++) { h.wheel(12); h.frame(); }
  h.settle(); near(h.win.scrollY, 6132);
  h.wheel(.8); h.settle(); near(h.win.scrollY, 6132.44);
});

test('large wheel gestures can queue at most half a viewport', () => {
  for (const height of [600, 720, 900]) for (const delta of [-30000, 30000]) {
    const h = createScrollHarness({ y: 6000, height });
    h.wheel(delta); h.settle(); near(Math.abs(h.win.scrollY - 6000), height * .5);
  }
});

test('many events in one burst cannot accumulate multiple screens of travel', () => {
  const h = createScrollHarness({ y: 6000 });
  for (let n = 0; n < 100; n++) h.wheel(120);
  h.settle(); near(h.win.scrollY, 6360);
});

test('a small reversal cancels the old queue immediately', () => {
  const h = createScrollHarness({ y: 6000 });
  h.wheel(3000); h.frames(6);
  const turn = h.win.scrollY, n = h.writes.length;
  h.wheel(-40); h.settle(); near(h.win.scrollY, turn - 22);
  assert.ok(h.writes.slice(n).every(w => w.y <= turn), 'no continued downward drift after reversing');
});

test('card and tunnel remain below the calmer story pace during sustained input', () => {
  for (const y of [0, 2600]) {
    const h = createScrollHarness({ y });
    let previous = y, peak = 0;
    for (let i = 0; i < 60; i++) {
      h.wheel(120); h.frame();
      peak = Math.max(peak, (h.win.scrollY - previous) * 60); previous = h.win.scrollY;
    }
    assert.ok(peak <= 720 * .85 * 1.01, `peak ${peak} stays under 0.85 screens/second`);
    assert.ok(h.win.scrollY - y > 250, 'still responsive to a deliberate sustained gesture');
    h.settle();
  }
});

test('gentle steady gestures retain their reduced proportional pace', () => {
  const h = createScrollHarness({ y: 2600 });
  for (let i = 0; i < 60; i++) { if (i % 3 === 0) h.wheel(15); h.frame(); }
  const start = h.win.scrollY;
  for (let i = 0; i < 90; i++) { if (i % 3 === 0) h.wheel(15); h.frame(); }
  near((h.win.scrollY - start) / 1.5, 165, 12); // 300px/s physical input × .55
});

test('line and page delta modes use the same normalized control', () => {
  const line = createScrollHarness({ y: 6000 });
  line.wheel(3, { deltaMode: 1 }); line.settle(); near(line.win.scrollY, 6000 + 48 * .55);
  const page = createScrollHarness({ y: 6000 });
  page.wheel(1, { deltaMode: 2 }); page.settle();
  assert.ok(page.win.scrollY > 6000 && page.win.scrollY <= 6360);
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
  h.wheel(100); h.settle(); near(h.win.scrollY, 8055);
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
  h.wheel(-60); h.settle(); near(h.win.scrollY, Math.max(0, at - 33));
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
  h.wheel(100); h.settle(); near(h.win.scrollY, at + 55);
});

test('late non-WebGL fallback removes the story-only pace limit immediately', () => {
  const h = createScrollHarness({ y: 2500 }); h.setStatic(true);
  h.wheel(3000); h.frames(15);
  assert.ok(h.win.scrollY - 2500 > 230, 'normal browsing pace is restored without waiting for a timeout');
  h.settle(); near(h.win.scrollY, 2860);
});

test('different refresh rates converge to the same step', () => {
  for (const hz of [30, 60, 90, 120, 144]) {
    const h = createScrollHarness({ y: 6000 }); h.wheel(120); h.settle(600, hz);
    near(h.win.scrollY, 6066);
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
