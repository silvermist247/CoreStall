// Deterministic browser/RAF stub for the real inline scroll controller. No DOM dependencies or duplicated physics.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createScrollHarness(options = {}) {
  const html = options.html || fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
  const start = html.indexOf('    (function smoothScroll() {');
  const end = html.indexOf('    // ---- 2. pinned intro:', start);
  if (start < 0 || end < 0) throw new Error('Inline scroll controller not found');
  const code = html.slice(start, end);
  const events = { window: new Map(), document: new Map() };
  const rafs = new Map(), timers = new Map(), observers = [], writes = [];
  let now = 0, next = 1;
  const listen = side => (name, fn) => {
    if (!events[side].has(name)) events[side].set(name, []);
    events[side].get(name).push(fn);
  };
  const emit = (side, name, event = {}) => (events[side].get(name) || []).forEach(fn => fn(event));
  const node = (props = {}) => ({
    nodeType: 1, scrollHeight: 0, clientHeight: 0, scrollWidth: 0, clientWidth: 0,
    scrollTop: 0, parentElement: null, style: {}, closest() { return null; }, ...props
  });
  const body = node(), root = node({ scrollHeight: options.pageHeight || 24000, style: { scrollBehavior: '' } });
  const track = node({ offsetHeight: 4824, static: !!options.static });
  track.classList = { contains: name => name === 'intro-static' && track.static };
  const win = {
    scrollY: options.y || 0, innerWidth: options.width || 1280, innerHeight: options.height || 720,
    addEventListener: listen('window')
  };
  track.getBoundingClientRect = () => ({ top: -win.scrollY });
  const media = node({ css: { scrollMarginTop: '96px' } });
  media.getBoundingClientRect = () => ({ top: 5200 - win.scrollY });
  const doc = {
    body, documentElement: root,
    addEventListener: listen('document'),
    getElementById: id => id === 'introTrack' ? track : id === 'media' ? media : null
  };
  const getComputedStyle = el => ({ overflowY: 'visible', overflowX: 'visible', ...el.css });
  win.scrollTo = (x, y) => {
    if (typeof x === 'object') y = x.top;
    win.scrollY = Math.max(0, Math.min(root.scrollHeight - win.innerHeight, y));
    writes.push({ time: now, y: win.scrollY });
    emit('window', 'scroll');
  };
  const query = matches => ({ matches, changes: [], addEventListener(name, cb) { this.changes.push(cb); } });
  const reduce = query(!!options.reduce), coarse = query(!!options.coarse);
  class ResizeObserver {
    constructor(cb) { this.cb = cb; observers.push(this); }
    observe(el) { this.el = el; }
  }
  const context = {
    window: win, document: doc, reduce, coarse, ResizeObserver,
    history: { pushes: [], pushState(a, b, hash) { this.pushes.push(hash); } },
    performance: { now: () => now }, getComputedStyle,
    requestAnimationFrame(cb) { const id = next++; rafs.set(id, cb); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(cb, delay) { const id = next++; timers.set(id, { cb, at: now + delay }); return id; },
    clearTimeout(id) { timers.delete(id); }
  };
  win.ResizeObserver = ResizeObserver;
  vm.runInNewContext(code, context);

  function frame(ms = 1000 / 60) {
    now += ms;
    for (const [id, timer] of [...timers]) if (timer.at <= now) { timers.delete(id); timer.cb(); }
    for (const [id, fn] of [...rafs]) if (rafs.has(id)) { rafs.delete(id); fn(now); }
  }
  function frames(n, hz = 60) { for (let i = 0; i < n; i++) frame(1000 / hz); }
  function settle(max = 600, hz = 60) {
    let n = 0; while (rafs.size && n < max) { frame(1000 / hz); n++; }
    if (rafs.size) throw new Error('Scroll did not settle');
    return n / hz;
  }
  function wheel(deltaY, props = {}) {
    const e = {
      deltaY, deltaX: 0, deltaMode: 0, ctrlKey: false, shiftKey: false, defaultPrevented: false,
      target: node({ parentElement: body }), preventDefault() { this.defaultPrevented = true; }, ...props
    };
    emit('window', 'wheel', e); return e;
  }
  function link(props = {}) {
    const anchor = { getAttribute: () => '#media' };
    const e = {
      button: 0, defaultPrevented: false, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false,
      target: node({ closest: selector => selector === 'a[href^="#"]' ? anchor : null }),
      preventDefault() { this.defaultPrevented = true; }, ...props
    };
    emit('document', 'click', e); return e;
  }
  function setReduced(value) { reduce.matches = value; reduce.changes.forEach(cb => cb({ matches: value })); }
  function setStatic(value) { track.static = value; observers.forEach(o => o.cb()); }
  return { win, doc, track, media, root, writes, wheel, frame, frames, settle, link, node, emit,
    setReduced, setStatic, history: context.history, get pendingFrames() { return rafs.size; }, get now() { return now; } };
}
module.exports = { createScrollHarness };
