const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const realms = require('../assets/forest-realms.js');
const journey = require('../assets/castle-journey.js');
const { pathX, walkDeckY, terrainHeight, cameraState, buildWorldData } = journey;

test('continuous camera path & smooth elevation connect Forest -> Realms 0..14 -> Orrery with zero jumps and grounded bridgeheads', () => {
  let prev = cameraState(0);
  for (let i = 1; i <= 500; i++) {
    const cur = cameraState(i / 500);
    const dy = Math.abs(cur.camY - prev.camY);
    assert.ok(dy < 3.0, `smooth elevation step at p=${i / 500}, dy=${dy}`);
    assert.ok(cur.camZ >= prev.camZ);
    prev = cur;
  }
  assert.equal(cameraState(0.05).realmIdx, -1);
  assert.equal(cameraState(0.15).realmIdx, 0);
  assert.equal(cameraState(0.99).realmIdx, 14);
  assert.ok(terrainHeight(-115, 930) < -10, 'Black Tarn carves a deep translucent basin beside the forest trail');
  const southGround = terrainHeight(pathX(670), 670);
  const northGround = terrainHeight(pathX(1190), 1190);
  assert.ok(Math.abs(walkDeckY(670) - Math.max(5.6, southGround)) < 0.5, 'south bridgehead connects solidly to ground');
  assert.ok(Math.abs(walkDeckY(1190) - Math.max(5.6, northGround)) < 0.5, 'north bridgehead connects solidly to ground');
  assert.ok(Number.isFinite(walkDeckY(6000)));
  assert.ok(Number.isFinite(pathX(8000)));
  assert.ok(walkDeckY(3430) > walkDeckY(3280) + 3.0, 'Twin Falls outflow bridge arches visibly above river');
  assert.ok(walkDeckY(4140) > walkDeckY(3920) + 3.0, 'Bioluminescent Reed River bridge arches visibly above river');
  assert.ok(walkDeckY(4865) > walkDeckY(4630) + 3.0, 'Aurora Marsh boardwalk bridge arches cleanly above river');
  for (let z = 2000; z <= 14600; z += 20) {
    const riv = realms.riverInfoAt(z, pathX);
    if (riv && Math.abs(riv.x - pathX(z)) < riv.halfW + 4) {
      assert.ok(walkDeckY(z) >= 8.65, `river crossing at z=${z} must be bridged (walkDeckY=${walkDeckY(z)})`);
    }
  }
});

test('world data populates organic trees, rich glowing flora/mushrooms, 96 fireflies inside forest, and 15 realm metadata entries', () => {
  const data = buildWorldData();
  assert.ok(data.trees.length >= 500);
  assert.ok(data.trees.some(t => t.scale < 0.85), 'includes small understory saplings');
  assert.ok(data.trees.some(t => t.scale >= 2.85), 'includes absolute-unit cathedral elder trees');
  assert.ok(data.flora.length >= 1250);
  assert.ok(data.flora.some(f => Math.abs(f.x - pathX(f.z)) > 90), 'includes backdrop plants far from the trail');
  assert.ok(data.flora.some(f => f.isMushroom), 'includes glowing forest mushrooms');
  assert.equal(data.fireflies.length, 96);
  let deepCount = 0;
  for (const ff of data.fireflies) {
    assert.ok(ff.z < 1950, `firefly at z=${ff.z} stays inside forest`);
    if (Math.abs(ff.x - pathX(ff.z)) > 110) deepCount++;
  }
  assert.ok(deepCount >= 35, 'fireflies populate deep forest background among trees');
  assert.equal(realms.REALM_META.length, 15);
  assert.equal(realms.REALM_META[0].title, '[ 04 // MOON-WILLOW LAKE ]');
  assert.equal(realms.REALM_META[14].title, '[ 18 // THE HALF-SUNKEN ORRERY ]');
  const slugs = realms.REALM_META.map(m => m.id);
  for (const removed of ['drowned-cathedral', 'tide-wall', 'lantern-cove', 'obsidian-basin', 'salt-mirror']) {
    assert.ok(!slugs.includes(removed), `${removed} should be removed`);
  }
});

test('engine uses pure Three.js Points, persistent forest across acts, inverted heavy drag, fixed-path scroll + W/S roll, and no paraglider UI', () => {
  const jSrc = fs.readFileSync(path.join(__dirname, '../assets/castle-journey.js'), 'utf8');
  const rSrc = fs.readFileSync(path.join(__dirname, '../assets/forest-realms.js'), 'utf8');
  assert.match(jSrc, /zn\.group\.visible\s*=\s*\(\(zn\.visMax\s*\|\|\s*zn\.zMax\)\s*>=\s*st\.camZ/);
  assert.match(jSrc, /skyDome\.position\.set/);
  assert.match(jSrc, /targetDragYaw\s*-=\s*dx\s*\*\s*0\.0020/);
  assert.match(jSrc, /keysHeld/);
  assert.doesNotMatch(jSrc, /steerOffsetX|targetSteerX|facingYaw/);
  assert.match(jSrc, /fishGeo/);
  assert.match(jSrc, /frogGeo/);
  assert.match(jSrc, /frogCount\s*=\s*10/);
  assert.match(jSrc, /lizardGeo/);
  assert.match(jSrc, /lizardHosts\.length\s*<\s*8/);
  assert.match(jSrc, /riverFishGeo/);
  assert.match(jSrc, /riverFishCount\s*=\s*42/);
  assert.match(jSrc, /witnessGeo/);
  assert.match(jSrc, /frissonThresholds/);
  assert.match(jSrc, /triggerChime/);
  assert.match(jSrc, /uFrissonBloom/);
  assert.match(jSrc, /uSingularity/);
  assert.match(jSrc, /uRainTime/);
  assert.match(jSrc, /trunkOcc/);
  assert.match(jSrc, /CylinderGeometry/);
  assert.doesNotMatch(jSrc, /floorMeshMat|barkMat|waterSurfaceMat/);
  assert.doesNotMatch(jSrc, /trOcc/);
  assert.match(jSrc, /uRainIntensity/);
  assert.match(jSrc, /uLanternPos/);
  assert.match(jSrc, /worldLanterns/);
  assert.match(jSrc, /aPulse/);
  assert.match(jSrc, /__corestallInspect/);
  assert.match(jSrc, /INSPECT_POINTS/);
  assert.doesNotMatch(jSrc, /TOTAL_JOURNEY_Z/);
  assert.match(jSrc, /colorWrite:\s*false,\s*depthWrite:\s*true/);
  assert.doesNotMatch(jSrc, /cliffChoiceBar|pgGroup|Paraglider/);
  assert.match(rSrc, /addPersistentForest/);
  assert.match(rSrc, /addAuroraCurtains/);
  assert.match(rSrc, /addRiverBridge/);
  assert.match(rSrc, /riverInfoAt/);
  assert.match(rSrc, /trunkOcc/);
  assert.match(rSrc, /uLanternPos/);
  assert.match(rSrc, /aPulse/);
  assert.match(rSrc, /auroraMat/);
  assert.match(rSrc, /lightningMat/);
  assert.match(rSrc, /addSkyLightning/);
  // Ensure every single realm 0..14 populates rich points (catches empty/duplicate realm branches!)
  const Vec = n => ({ set: () => {}, copy: () => {}, length: n });
  const THREE = {
    Group: function () { this.children = []; this.add = c => this.children.push(c); },
    BufferGeometry: function () { this.attrs = {}; this.setAttribute = (k, v) => { this.attrs[k] = v; }; this.setIndex = () => {}; },
    BufferAttribute: function (a, s) { this.array = a; this.itemSize = s; },
    Points: function (g, m) { this.geometry = g; this.material = m; },
    Mesh: function (g, m) { this.geometry = g; this.material = m; this.position = { set: () => {} }; this.rotation = {}; this.scale = { set: () => {} }; },
    CylinderGeometry: function () {}, ConeGeometry: function () {}, BoxGeometry: function () {}, SphereGeometry: function () {},
    MeshBasicMaterial: function (o) { return o; },
    ShaderMaterial: function (o) { this.vertexShader = o.vertexShader; this.fragmentShader = o.fragmentShader; },
    PointsMaterial: function (o) { return o; },
    AdditiveBlending: 1
  };
  const sh = realms.createShaders(THREE, {
    uTime: { value: 0 }, uRainTime: { value: 0 }, uPixelRatio: { value: 1 }, uScale: { value: 400 },
    uFogColor: { value: {} }, uFogDensity: { value: 0.001 }, uFrissonBloom: { value: 0 },
    uRainIntensity: { value: 0.5 }, uSingularity: { value: 0 },
    uLanternPos: { value: Array(16).fill(Vec(4)) }, uLanternCol: { value: Array(16).fill(Vec(3)) }
  });
  for (let ri = 0; ri < 15; ri++) {
    const rz = realms.buildRealmZone(THREE, ri, pathX, walkDeckY, sh, {});
    assert.ok(rz.particleCount >= 20000, `Realm ${ri} (${rz.meta.title}) populated (${rz.particleCount} pts)`);
  }
  assert.doesNotMatch(rSrc, /terrainMeshMat|barkMat|stoneDarkMat|waterSurfaceMat/);
  assert.doesNotMatch(rSrc, /z0 - 24/);
  assert.doesNotMatch(rSrc, /addOccBox/);
  for (const seamZ of [3680, 4520, 6200, 9560]) {
    const a = realms.riverInfoAt(seamZ - 0.1, pathX);
    const b = realms.riverInfoAt(seamZ + 0.1, pathX);
    assert.ok(a && b, `river continuous across z=${seamZ}`);
    assert.ok(Math.abs(a.x - b.x) < 0.25, `smooth river X at z=${seamZ}: dx=${Math.abs(a.x - b.x)}`);
    assert.ok(Math.abs(a.yDepth - b.yDepth) < 0.1, `smooth river depth at z=${seamZ}`);
  }
  assert.match(rSrc, /pondEdgeScale/);
  assert.match(rSrc, /aMacro/);
  assert.match(rSrc, /new THREE\.Points\(/);
  assert.match(rSrc, /darkWaterMat/);
  assert.match(rSrc, /rainMat/);
  assert.match(rSrc, /orbitMat/);
  assert.match(rSrc, /addSpillwayCascade/);
  assert.match(rSrc, /new THREE\.ShaderMaterial\(/);
  assert.doesNotMatch(jSrc + rSrc, /MeshStandardMaterial/);
  const htmlSrc = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.match(htmlSrc, /inWalkTrack\(\)/);
  assert.match(htmlSrc, /INPUT_SCALE\s*\*\s*0\.48\s*\*\s*gravitas/);
  assert.match(htmlSrc, /__corestallGravitas/);
  assert.match(htmlSrc, /inspectTourBtn/);
  assert.match(htmlSrc, /castleInspectBar/);
  assert.match(htmlSrc, /castleInspectNextBtn/);
  assert.match(htmlSrc, /castleInspectAutoBtn/);
  assert.match(htmlSrc, /castleInspectSpeed/);
  assert.match(jSrc, /scheduleInspectAuto/);
});

test('castle-journey CSS removes cliff choice dialog, keeps end screen dialog, & preserves readable Continue button', () => {
  const css = fs.readFileSync(path.join(__dirname, '../assets/castle-journey.css'), 'utf8');
  assert.doesNotMatch(css, /#cliffChoiceBar/);
  assert.doesNotMatch(css, /#cliffSwitchBtn/);
  assert.match(css, /#castleEndScreen\.is-visible/);
  assert.match(css, /height:\s*4400vh;/);
  assert.match(css, /#castleContinueBtn[\s\S]*background:\s*#0f7f75;[\s\S]*color:\s*#ffffff;/);
});
