const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const realms = require('../assets/forest-realms.js');
const journey = require('../assets/castle-journey.js');
const { pathX, walkDeckY, terrainHeight, cameraState, buildWorldData } = journey;

test('continuous camera path & smooth elevation connect Forest -> Cliff Descent (walk & paraglide) -> all 20 Realms with zero jumps', () => {
  for (const mode of ['walk', 'paraglide']) {
    let prev = cameraState(0, mode);
    for (let i = 1; i <= 500; i++) {
      const cur = cameraState(i / 500, mode);
      const dy = Math.abs(cur.camY - prev.camY);
      assert.ok(dy < 3.0, `smooth elevation step (${mode}) at p=${i / 500}, dy=${dy}`);
      assert.ok(cur.camZ >= prev.camZ);
      prev = cur;
    }
  }
  assert.equal(cameraState(0.05).realmIdx, -1);
  assert.equal(cameraState(0.16).act, 4);
  assert.notEqual(cameraState(0.16, 'paraglide').camX, cameraState(0.16, 'walk').camX);
  assert.equal(cameraState(0.25).realmIdx, 0);
  assert.equal(cameraState(0.99).realmIdx, 19);
  assert.ok(terrainHeight(-68, 920) < 38, 'Black Tarn carves a real hollow beside the highland ridge');
  assert.ok(Number.isFinite(walkDeckY(6000)));
  assert.ok(Number.isFinite(pathX(8000)));
});

test('world data keeps 90 fireflies strictly inside forest (zero in realms 1..20) and builds all 20 realm metadata entries', () => {
  const data = buildWorldData();
  assert.ok(data.trees.length >= 260);
  assert.ok(data.flora.length >= 260);
  assert.equal(data.fireflies.length, 90);
  for (const ff of data.fireflies) {
    assert.ok(ff.z < 1950, `firefly at z=${ff.z} stays inside forest`);
  }
  assert.equal(realms.REALM_META.length, 20);
  assert.equal(realms.REALM_META[0].title, '[ 05 // MOON-WILLOW LAKE ]');
  assert.equal(realms.REALM_META[19].title, '[ 24 // THE HALF-SUNKEN ORRERY ]');
});

test('engine uses pure Three.js Points with custom GLSL shaders, two-pass dark water, depth-only occluders, and camera-view zone culling', () => {
  const jSrc = fs.readFileSync(path.join(__dirname, '../assets/castle-journey.js'), 'utf8');
  const rSrc = fs.readFileSync(path.join(__dirname, '../assets/forest-realms.js'), 'utf8');
  assert.match(jSrc, /zn\.group\.visible\s*=\s*\(zn\.zMax\s*>=\s*st\.camZ/);
  assert.match(jSrc, /skyDome\.position\.set/);
  assert.match(jSrc, /pgGroup\.visible/);
  assert.match(jSrc, /colorWrite:\s*false,\s*depthWrite:\s*true/);
  assert.match(rSrc, /new THREE\.Points\(/);
  assert.match(rSrc, /darkWaterMat/);
  assert.match(rSrc, /staticMat/);
  assert.match(rSrc, /addSpillwayCascade/);
  assert.match(rSrc, /new THREE\.ShaderMaterial\(/);
  assert.doesNotMatch(jSrc + rSrc, /MeshStandardMaterial/);
});

test('castle-journey CSS includes cliff choice dialog, end screen dialog, & preserves readable Continue button', () => {
  const css = fs.readFileSync(path.join(__dirname, '../assets/castle-journey.css'), 'utf8');
  assert.match(css, /#cliffChoiceBar\.is-visible/);
  assert.match(css, /#castleEndScreen\.is-visible/);
  assert.match(css, /height:\s*3800vh;/);
  assert.match(css, /#castleContinueBtn[\s\S]*background:\s*#0f7f75;[\s\S]*color:\s*#ffffff;/);
});
