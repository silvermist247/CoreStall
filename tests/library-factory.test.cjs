// Run with: node --test tests/library-factory.test.cjs
// No install/build step needed. Browser integration is tested separately against the static site.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { justifiedRows, scanProgress, scrollProgress, advance, elbow } = require('../assets/library-factory.js');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '../assets/library-factory.css'), 'utf8');
const media = html.slice(html.indexOf('<section id="media">'), html.indexOf('</section>', html.indexOf('<section id="media">')));
const images = [...media.matchAll(/<img\b[^>]*\bwidth="(\d+)"\s+height="(\d+)"[^>]*>/g)];
const ratios = images.map(m => Number(m[1]) / Number(m[2]));

function validate(ratios, width, target, gap) {
  const result = justifiedRows(ratios, width, target, gap);
  assert.equal(result.boxes.length, ratios.length);
  assert.ok(Number.isFinite(result.height));
  const rows = new Map();
  result.boxes.forEach((box, i) => {
    assert.equal(box.index, i, 'source order is preserved');
    assert.ok(box.width > 0 && box.height > 0);
    assert.ok(box.x >= 0 && box.y >= 0);
    assert.ok(box.x + box.width <= width + .001, 'photo stays inside the section');
    assert.ok(Math.abs(box.width / box.height - ratios[i]) < .002, 'native ratio preserved');
    if (!rows.has(box.row)) rows.set(box.row, []);
    rows.get(box.row).push(box);
  });
  for (const [row, boxes] of rows) {
    assert.equal(boxes[0].x, 0);
    boxes.forEach((box, i) => {
      assert.equal(box.height, boxes[0].height, 'a justified row has a common height');
      if (i) assert.ok(Math.abs(box.x - boxes[i - 1].x - boxes[i - 1].width - gap) < .001);
    });
    const edge = boxes.at(-1).x + boxes.at(-1).width;
    if (row < rows.size - 1) assert.ok(Math.abs(edge - width) < .1, 'complete rows fill the width');
  }
  return result;
}

test('all 18 existing previews have intrinsic, mixed proportions', () => {
  assert.equal(images.length, 18);
  assert.ok(new Set(ratios.map(n => n.toFixed(2))).size >= 7);
  assert.ok(ratios.some(n => n < 1) && ratios.some(n => n === 1) && ratios.some(n => n >= 2));
  assert.equal((media.match(/class="product-card"/g) || []).length, 18);
  assert.ok(!media.includes('data-build='), 'old timeline-only reveal is removed');
});

for (const width of [288, 343, 358, 398, 600, 736, 992, 1198, 1450, 1560]) {
  test(`justified rows fit ${width}px with no clipping or portrait columns`, () => {
    const target = width > 1200 ? 270 : width > 850 ? 235 : width > 580 ? 215 : 180;
    const result = validate(ratios, width, target, width <= 700 ? 6 : 8);
    assert.ok(new Set(result.boxes.map(b => Math.round(b.width))).size > 3);
  });
}

test('filters, one result, empty results, and appended uploads refit safely', () => {
  for (const source of [[], [1.25], [.8, 1.5], ratios.slice(0, 6), [2.1, ...ratios, .63]]) {
    for (const width of [343, 820, 1560]) validate(source, width, 235, 8);
  }
  const single = justifiedRows([.75], 1300, 250, 8);
  assert.equal(single.boxes[0].height, 250, 'one portrait must not fill the whole screen');
  assert.equal(single.boxes[0].width, 187.5);
  assert.deepEqual(justifiedRows([], 0, 235, 8), { boxes: [], height: 0, rows: 0 });
});

test('varied upload sets preserve row order and dimensions', () => {
  let seed = 17;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let run = 0; run < 90; run++) {
    const a = Array.from({ length: 1 + Math.floor(random() * 45) }, () => .45 + random() * 2.4);
    validate(a, 300 + random() * 1300, 190 + random() * 80, 8);
  }
});

test('bad image metadata falls back instead of producing NaN dimensions', () => {
  const result = justifiedRows([0, NaN, -1, Infinity, 1.5], 900, 240, 8);
  assert.equal(result.boxes.length, 5);
  result.boxes.forEach(b => assert.ok(Number.isFinite(b.width) && Number.isFinite(b.height)));
});

test('scroll drives the tool, the image seam follows, finished work never rewinds', () => {
  assert.equal(scrollProgress(1200, 250, 900), 0);
  assert.equal(scrollProgress(200, 250, 900), 1);
  assert.ok(scrollProgress(700, 250, 900) > 0 && scrollProgress(700, 250, 900) < 1);
  assert.equal(scanProgress(0), 0);
  assert.equal(scanProgress(.12), 0);
  assert.equal(scanProgress(.86), 1);
  assert.equal(scanProgress(1), 1);
  let p = 0, scan = 0;
  for (let i = 0; i < 90; i++) {
    const next = advance(p, 1, 1 / 60);
    assert.ok(next >= p && next <= 1);
    assert.ok(scanProgress(next) >= scan);
    p = next; scan = scanProgress(p);
  }
  assert.ok(p > .999);
  assert.equal(advance(1, 0, 1 / 60), 1, 'scrolling back does not dismantle a photograph');
  assert.equal(advance(.8, .2, 1 / 60), .8);
});

test('assembly motion is independent of refresh rate', () => {
  const sample = hz => { let p = 0; for (let i = 0; i < hz / 2; i++) p = advance(p, 1, 1 / hz); return p; };
  assert.ok(Math.abs(sample(60) - sample(120)) < 1e-10);
  assert.ok(Math.abs(sample(30) - sample(60)) < 1e-10);
});

test('robot hinges stay connected to both machined links', () => {
  for (const deploy of [0, .1, .5, .9, 1]) {
    const bx = -30, by = 0, tx = 0, ty = 9 + deploy * 24;
    const e = elbow(bx, by, tx, ty, 31, 29, -1);
    assert.ok(Math.abs(Math.hypot(e.x - bx, e.y - by) - 31) < 1e-8);
    assert.ok(Math.abs(Math.hypot(e.x - tx, e.y - ty) - 29) < 1e-8);
  }
  for (const p of [[0, 0], [1000, 1000]]) {
    const e = elbow(0, 0, ...p, 31, 29, 1);
    assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y));
  }
});

test('factory skin is scoped to the library, including reduced-motion fallbacks', () => {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const leaves = [...clean.matchAll(/([^{}]+)\{[^{}]*\}/g)].map(m => m[1].trim());
  leaves.forEach(rule => rule.split(',').forEach(selector => {
    assert.ok(selector.trim().startsWith('#media') || selector.trim() === 'html.factory-in-view #grain', `unscoped selector: ${selector}`);
  }));
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(css.includes('#media .factory-cover, #media #factoryCanvas { display: none; }'));
  assert.ok(!css.includes('backdrop-filter: blur'));
  assert.ok(!html.includes('buildLand'));
  assert.ok(!html.includes('drawDrones') && !html.includes('__introFramework'));
});
