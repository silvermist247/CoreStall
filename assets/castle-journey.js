/* Three.js WebGL Forest + 20 Post-Forest Particle Realms (Custom GLSL Shaders, Two-Pass Dark Water,
   Winding Rivers & Ponds, Camera-Centered Sky Dome, Depth Occlusion & Camera-View Zone Culling). */
(function (root, make) {
  'use strict';
  var api = make(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) api.mount(root);
})(typeof window === 'undefined' ? null : window, function (root) {
  'use strict';
  var Realms = (root && root.__corestallRealms) || (typeof require === 'function' ? require('./forest-realms.js') : null);
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var smooth = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  var hash = function (s, i, salt) {
    var h = Math.sin(s * 17.3 + i * 12.9898 + salt * 78.233) * 43758.5453;
    return h - Math.floor(h);
  };

  var FOREST_END_Z = 2000;
  var TOTAL_END_Z = 2000 + 20 * 620; // 14400
  var TARN_X = -68;
  var TARN_Z = 920;
  var TARN_R = 135;
  var TARN_Y = 4.2;

  function pathX(z) {
    if (z <= FOREST_END_Z) {
      var u = clamp(z / FOREST_END_Z, 0, 1);
      return (Math.sin(u * Math.PI * 1.45) * -195 - (1 - smooth(u / 0.48)) * 145) * (1 - smooth((u - 0.85) / 0.15));
    }
    var rZ = z - FOREST_END_Z;
    return Math.sin(rZ * 0.0022) * 80;
  }

  function walkDeckY(z) {
    if (z <= FOREST_END_Z) {
      var blendOut = smooth((z - 1720) / 280);
      var fY = Math.max(TARN_Y + 2.2, terrainHeight(pathX(z), z));
      return fY * (1 - blendOut) + 8.5 * blendOut;
    }
    var base = 8.5;
    // Gentle sky-arch bridge rise over Sky-Arch Falls canyon river (realmIdx 6: z 5720..6340)
    if (z > 5680 && z < 6380) {
      var u6 = clamp((z - 5680) / 700, 0, 1);
      base += (1 - Math.cos(u6 * Math.PI * 2)) * 2.5;
    }
    return base;
  }

  function terrainHeight(x, z) {
    var trailDist = z <= FOREST_END_Z + 80 ? Math.abs(x - pathX(clamp(z, 0, FOREST_END_Z))) : 999;
    var carve = z <= FOREST_END_Z + 80 ? smooth((trailDist - 18) / 105) : 1;
    var rolling = (Math.sin(x * 0.0042 + z * 0.0031) * 38 + Math.cos(x * 0.0068 - z * 0.0048) * 20 + 24) * carve;
    var gentleTrailBed = Math.sin(z * 0.0038) * 6 + 4;
    var h = Math.max(gentleTrailBed, rolling);

    var distTarn = Math.hypot(x - TARN_X, z - TARN_Z);
    if (distTarn < TARN_R + 48) {
      var basinBlend = 1 - smooth((distTarn - (TARN_R - 20)) / 68);
      var bedY = -14 + Math.sin(distTarn * 0.04) * 2;
      h = h * (1 - basinBlend) + bedY * basinBlend;
    }
    if (z > 1760) {
      var taper = smooth((z - 1760) / 260);
      h = h * (1 - taper) + 4.5 * taper;
    }
    return h;
  }

  function cameraState(p) {
    p = clamp(p, 0, 1);
    var camZ = p * TOTAL_END_Z;
    var camX = pathX(camZ);
    var camY = walkDeckY(camZ) + 12.5 + (camZ <= FOREST_END_Z ? Math.sin(p * Math.PI * 160) * 0.35 : 0);

    var az = Math.min(TOTAL_END_Z + 140, camZ + 135);
    var lookX = pathX(az);
    var lookY = walkDeckY(az) + 13.5;
    var lookZ = az;

    if (camZ > 640 && camZ < 1240) {
      var tarnGlance = Math.sin(clamp((camZ - 640) / 600, 0, 1) * Math.PI) * 0.30;
      lookX = lookX * (1 - tarnGlance) + TARN_X * tarnGlance;
      lookY = lookY * (1 - tarnGlance) + (TARN_Y + 9) * tarnGlance;
      lookZ = lookZ * (1 - tarnGlance) + TARN_Z * tarnGlance;
    }

    var realmIdx = camZ < FOREST_END_Z ? -1 : clamp(Math.floor((camZ - FOREST_END_Z) / 620), 0, 19);
    if (realmIdx >= 0) {
      var localU = clamp((camZ - (FOREST_END_Z + realmIdx * 620)) / 620, 0, 1);
      var focus = Math.sin(localU * Math.PI);
      if (realmIdx === 0) { lookX += focus * 18; lookY -= focus * 3; }
      else if (realmIdx === 1) { lookX -= focus * 24; lookY += focus * 14; }
      else if (realmIdx === 3) { lookY += focus * 26; }
      else if (realmIdx === 4) { lookY += focus * 14; }
      else if (realmIdx === 5) { lookX -= focus * 26; lookY += focus * 6; }
      else if (realmIdx === 6) { lookY -= focus * 4; }
      else if (realmIdx === 7) { lookX -= focus * 20; lookY -= focus * 3; }
      else if (realmIdx === 11) { lookX += focus * 22; lookY += focus * 12; }
      else if (realmIdx === 13) { lookY += focus * 20; }
      else if (realmIdx === 14) { lookY += focus * 22; }
      else if (realmIdx === 17) { lookY += focus * 24; }
      else if (realmIdx === 19) { lookX += focus * 20; lookY -= focus * 4; }
    }

    return {
      p: p, act: realmIdx < 0 ? (camZ < 640 ? 1 : (camZ < 1350 ? 2 : 3)) : 4 + realmIdx,
      realmIdx: realmIdx, camX: camX, camY: camY, camZ: camZ,
      lookX: lookX, lookY: lookY, lookZ: lookZ
    };
  }

  function buildWorldData() {
    var trees = [];
    for (var i = 0; i < 420; i++) {
      var z = 20 + i * 4.7 + (hash(3, i, 1) - 0.5) * 4;
      var side = i % 2 === 0 ? -1 : 1;
      var lane = 22 + hash(3, i, 2) * 260;
      var tx = pathX(z) + side * lane;
      var ty = terrainHeight(tx, z);
      if (Math.hypot(tx - TARN_X, z - TARN_Z) < TARN_R + 10) continue;
      if (z > FOREST_END_Z - 90 && Math.abs(tx - pathX(FOREST_END_Z)) < 70) continue;
      trees.push({ x: tx, y: ty, z: z, scale: 0.85 + hash(3, i, 3) * 1.25 });
    }

    var flora = [];
    for (var fl = 0; fl < 480; fl++) {
      var flz = 25 + hash(5, fl, 1) * (FOREST_END_Z - 40);
      var flSide = fl % 2 === 0 ? -1 : 1;
      var flx = pathX(flz) + flSide * (10 + hash(5, fl, 2) * 44);
      if (Math.hypot(flx - TARN_X, flz - TARN_Z) < TARN_R + 6) continue;
      var fly = terrainHeight(flx, flz);
      flora.push({ x: flx, y: fly, z: flz, isFlower: hash(5, fl, 3) < 0.45, hueKind: hash(5, fl, 4) });
    }

    var fireflies = [];
    for (var f = 0; f < 90; f++) {
      var fz = 35 + hash(9, f, 1) * (FOREST_END_Z - 90);
      var fx = pathX(fz) + (hash(9, f, 2) - 0.5) * 190;
      var fy = Math.max(TARN_Y + 3, terrainHeight(fx, fz)) + 4 + hash(9, f, 3) * 26;
      fireflies.push({ x: fx, y: fy, z: fz, phase: hash(9, f, 4) * Math.PI * 2 });
    }

    return { trees: trees, flora: flora, fireflies: fireflies };
  }

  function mount(win) {
    var doc = win.document;
    var bar = doc.getElementById('castleContinueBar');
    var btn = doc.getElementById('castleContinueBtn');
    var track = doc.getElementById('castleWalkTrack');
    var stage = doc.getElementById('castleWalkStage');
    var canvas = doc.getElementById('castleWalkCanvas');
    var chapterEl = doc.getElementById('castleHudChapter');
    var hintEl = doc.getElementById('castleHudHint');
    var backBtn = doc.getElementById('castleBackBtn');
    var endScreen = doc.getElementById('castleEndScreen');
    var replayBtn = doc.getElementById('castleReplayBtn');
    var archiveBtn = doc.getElementById('castleArchiveBtn');
    if (!bar || !btn || !track || !stage || !canvas) return;

    var vw = win.innerWidth, vh = win.innerHeight;
    var unlocked = false, promptShown = false, raf = 0, lastSub = '', endShown = false;
    var lookOffsetX = 0, lookOffsetY = 0, targetLookX = 0, targetLookY = 0;
    var engine = null, initStarted = false;

    var audioState = null;
    function startAmbientAudio() {
      var AC = win.AudioContext || win.webkitAudioContext;
      if (!AC || audioState) return;
      try {
        var ctx = new AC();
        var buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        var noise = ctx.createBufferSource();
        noise.buffer = buf; noise.loop = true;
        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass'; filter.frequency.value = 340; filter.Q.value = 0.8;
        var gain = ctx.createGain();
        gain.gain.value = 0.0001;
        noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        noise.start();
        audioState = { ctx: ctx, filter: filter, gain: gain };
      } catch (e) {}
    }
    function updateAudio(st, active) {
      if (!audioState) return;
      var t = audioState.ctx.currentTime;
      if (!active || st.p >= 0.985) {
        audioState.gain.gain.setTargetAtTime(0.0001, t, 0.25);
        return;
      }
      var isWaterfall = st.realmIdx === 1 || st.realmIdx === 6 || st.realmIdx === 17;
      audioState.filter.frequency.setTargetAtTime(isWaterfall ? 680 : 320, t, 0.25);
      audioState.gain.gain.setTargetAtTime(isWaterfall ? 0.018 : 0.008, t, 0.25);
    }

    function showPrompt() {
      if (unlocked || promptShown) return;
      promptShown = true;
      bar.classList.add('is-visible');
    }
    function hidePrompt() {
      if (!promptShown) return;
      promptShown = false;
      bar.classList.remove('is-visible');
    }
    function unlockWalk() {
      if (unlocked) return;
      unlocked = true;
      hidePrompt();
      track.classList.add('is-unlocked');
      win.dispatchEvent(new win.Event('resize'));
      startAmbientAudio();
      if (!initStarted) initThreeEngine();
      var r = track.getBoundingClientRect();
      var startY = r.top + win.scrollY - Math.round(vh * 0.25);
      win.scrollTo({ top: Math.max(0, startY), behavior: 'smooth' });
      queue();
    }

    btn.addEventListener('click', unlockWalk);
    backBtn && backBtn.addEventListener('click', function () {
      var media = doc.getElementById('media');
      if (media) media.scrollIntoView({ behavior: 'smooth' });
    });
    archiveBtn && archiveBtn.addEventListener('click', function () {
      var media = doc.getElementById('media');
      if (media) media.scrollIntoView({ behavior: 'smooth' });
    });
    replayBtn && replayBtn.addEventListener('click', function () {
      var r = track.getBoundingClientRect();
      win.scrollTo({ top: Math.max(0, r.top + win.scrollY), behavior: 'smooth' });
    });
    stage.addEventListener('pointermove', function (e) {
      targetLookX = ((e.clientX / Math.max(1, vw)) - 0.5) * 0.24;
      targetLookY = ((e.clientY / Math.max(1, vh)) - 0.5) * -0.15;
    }, { passive: true });
    win.addEventListener('corestall:footer-overscroll', showPrompt);
    win.addEventListener('scroll', function () {
      var max = Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
      if (!unlocked) {
        if (win.scrollY < max - 120) hidePrompt();
        else if (win.scrollY >= max - 6) showPrompt();
      } else {
        queue();
      }
    }, { passive: true });
    win.addEventListener('resize', function () {
      vw = win.innerWidth; vh = win.innerHeight;
      if (engine) {
        engine.camera.aspect = vw / Math.max(1, vh);
        engine.camera.updateProjectionMatrix();
        engine.renderer.setSize(vw, vh, false);
        engine.uniforms.uPixelRatio.value = Math.min(win.devicePixelRatio || 1, 1.4);
        engine.uniforms.uScale.value = vh * 0.5;
      }
      if (unlocked) queue();
    }, { passive: true });

    function makeFireflySprite() {
      var c = doc.createElement('canvas'); c.width = c.height = 64;
      var s = c.getContext && c.getContext('2d');
      if (!s) return c;
      var grd = s.createRadialGradient(32, 34, 0, 32, 34, 24);
      grd.addColorStop(0, 'rgba(232, 255, 165, 1)');
      grd.addColorStop(0.24, 'rgba(182, 255, 120, 0.75)');
      grd.addColorStop(1, 'rgba(120, 220, 140, 0)');
      s.fillStyle = grd;
      s.fillRect(0, 0, 64, 64);
      s.strokeStyle = 'rgba(236, 255, 225, 0.85)';
      s.lineWidth = 2.4;
      s.beginPath();
      s.moveTo(16, 20); s.quadraticCurveTo(26, 24, 32, 34);
      s.moveTo(48, 20); s.quadraticCurveTo(38, 24, 32, 34);
      s.stroke();
      return c;
    }

    async function initThreeEngine() {
      initStarted = true;
      var THREE = win.__corestallTHREE || null;
      if (!THREE) {
        try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'); }
        catch (e) { return; }
      }

      var renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
      } catch (e) { return; }
      var pr = Math.min(win.devicePixelRatio || 1, 1.4);
      renderer.setPixelRatio(pr);
      renderer.setSize(vw, vh, false);

      var scene = new THREE.Scene();
      scene.background = new THREE.Color(0x060b12);
      scene.fog = new THREE.FogExp2(0x070d15, 0.0018);
      var camera = new THREE.PerspectiveCamera(58, vw / Math.max(1, vh), 1.5, 1800);
      var worldData = buildWorldData();

      var sharedUniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: pr },
        uScale: { value: vh * 0.5 },
        uFogColor: { value: new THREE.Color(0x070d15) },
        uFogDensity: { value: 0.0018 },
        uSkyAlpha: { value: 0.9 }
      };

      var occMat = new THREE.MeshBasicMaterial({
        colorWrite: false, depthWrite: true,
        polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4
      });

      var shaders = Realms.createShaders(THREE, sharedUniforms);

      // ---- CAMERA-CENTERED STARFIELD & SKY WISP DOME ----
      var skyPos = [], skyCol = [], skySize = [];
      for (var si = 0; si < 950; si++) {
        var theta = hash(41, si, 1) * Math.PI * 2;
        var phi = hash(41, si, 2) * Math.PI * 0.44;
        var rSky = 680 + hash(41, si, 3) * 180;
        skyPos.push(Math.cos(theta) * Math.cos(phi) * rSky, 45 + Math.sin(phi) * rSky, Math.sin(theta) * Math.cos(phi) * rSky);
        var isWisp = hash(41, si, 4) < 0.25;
        if (isWisp) { skyCol.push(0.24, 0.42, 0.56); skySize.push(4.5); }
        else { skyCol.push(0.74, 0.86, 1.0); skySize.push(1.8 + hash(41, si, 5) * 1.2); }
      }
      var skyGeo = new THREE.BufferGeometry();
      skyGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(skyPos), 3));
      skyGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(skyCol), 3));
      skyGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(skySize), 1));
      var skyMat = new THREE.ShaderMaterial({
        uniforms: sharedUniforms,
        vertexShader: [
          'attribute vec3 color; attribute float aSize;',
          'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
          'varying vec3 vCol; varying float vSize;',
          'void main(){',
          '  vec3 p = position; p.x += sin(uTime * 0.05 + position.z * 0.01) * 4.0;',
          '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
          '  vCol = color; vSize = aSize;',
          '  gl_PointSize = clamp((aSize * uScale / max(1.0, -mv.z)) * uPixelRatio, 1.0, 6.0);',
          '  gl_Position = projectionMatrix * mv;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uSkyAlpha;',
          'varying vec3 vCol; varying float vSize;',
          'void main(){',
          '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
          '  float a = smoothstep(0.5, 0.06, d) * (vSize > 3.2 ? 0.20 : 0.72) * uSkyAlpha;',
          '  gl_FragColor = vec4(vCol, a);',
          '}'
        ].join('\n'),
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
      });
      var skyDome = new THREE.Points(skyGeo, skyMat);
      skyDome.renderOrder = 0;
      scene.add(skyDome);

      // ---- ZONE 0: CULLED FOREST WALK (z -60..2080) ----
      var forestGroup = new THREE.Group();
      var wPos = [], wCol = [], wSize = [];
      var gPos = [], gCol = [], gSize = [];
      var wdPos = [], wdCol = [], wdAmp = [], wdPhase = [];
      var dwPos = [], dwCol = [], dwPhase = [];
      var wtPos = [], wtCol = [], wtPhase = [], wtKind = [];

      function addP(x, y, z, r, g, b, sz) { wPos.push(x, y, z); wCol.push(r, g, b); wSize.push(sz || 1.5); }
      function addG(x, y, z, r, g, b, sz) { gPos.push(x, y, z); gCol.push(r, g, b); gSize.push(sz || 2.2); }

      var terrOccGeo = new THREE.PlaneGeometry(2800, 2240, 120, 110);
      terrOccGeo.rotateX(-Math.PI / 2);
      terrOccGeo.translate(0, 0, 1020);
      var tPos = terrOccGeo.attributes.position;
      for (var vi = 0; vi < tPos.count; vi++) {
        tPos.setY(vi, terrainHeight(tPos.getX(vi), tPos.getZ(vi)) - 2.2);
      }
      var terrOccMesh = new THREE.Mesh(terrOccGeo, occMat);
      terrOccMesh.renderOrder = 0;
      forestGroup.add(terrOccMesh);

      // Organic jittered forest floor & hill sampling (zero straight grid rows/lines!)
      for (var fi = 0; fi < 32000; fi++) {
        var jz = -60 + hash(1, fi, 1) * 2140;
        var sideF = fi % 2 === 0 ? -1 : 1;
        var distF = Math.pow(hash(1, fi, 2), 1.45) * 950;
        var jx = pathX(jz) + sideF * distF + (hash(1, fi, 3) - 0.5) * 14;
        var jy = terrainHeight(jx, jz);
        if (jy < TARN_Y - 0.6 && Math.hypot(jx - TARN_X, jz - TARN_Z) < TARN_R + 4) continue;
        var tone = 0.78 + hash(1, fi, 4) * 0.44;
        var tSlope = clamp(jy / 65, 0, 1);
        addP(jx, jy, jz, (0.09 + 0.08 * tSlope) * tone, (0.24 + 0.12 * tSlope) * tone, (0.19 + 0.12 * tSlope) * tone, 1.45);
      }

      // Layered pine & cedar trees (organic foliage clusters)
      for (var ti = 0; ti < worldData.trees.length; ti++) {
        var tr = worldData.trees[ti], sc = tr.scale;
        for (var bk = 0; bk < 28; bk++) {
          var ba = hash(2, ti * 40 + bk, 1) * Math.PI * 2, by = hash(2, ti * 40 + bk, 2) * 25 * sc;
          addP(tr.x + Math.cos(ba) * 1.2 * sc, tr.y + by, tr.z + Math.sin(ba) * 1.2 * sc, 0.28, 0.19, 0.13, 1.45);
        }
        for (var tier = 0; tier < 4; tier++) {
          var tierBaseY = tr.y + (15 + tier * 11) * sc, tierR = (14.0 - tier * 2.7) * sc;
          for (var np = 0; np < 36; np++) {
            var na = hash(2, ti * 120 + tier * 40 + np, 1) * Math.PI * 2;
            var nr = Math.pow(hash(2, ti * 120 + tier * 40 + np, 2), 0.6) * tierR;
            var ny = tierBaseY + (1 - nr / tierR) * 9 * sc - (nr / tierR) * 6 * sc;
            var tint = 0.75 + tier * 0.13 + hash(2, ti * 120 + np, 3) * 0.22;
            addP(tr.x + Math.cos(na) * nr, ny, tr.z + Math.sin(na) * nr, 0.11 * tint, 0.40 * tint, 0.28 * tint, 1.5);
          }
        }
      }

      // Forest ground ferns & wildflowers
      for (var fl = 0; fl < worldData.flora.length; fl++) {
        var fItem = worldData.flora[fl];
        for (var fp = 0; fp < 10; fp++) {
          var fh = hash(6, fl * 12 + fp, 3) * 3.4;
          wdPos.push(fItem.x + (hash(6, fl * 12 + fp, 1) - 0.5) * 5.0, fItem.y + fh, fItem.z + (hash(6, fl * 12 + fp, 2) - 0.5) * 5.0);
          wdCol.push(0.14, 0.44, 0.30); wdAmp.push(0.30 * (fh / 3.4)); wdPhase.push(fl * 0.4);
        }
        if (fItem.isFlower) {
          var isWarm = fItem.hueKind > 0.65;
          var br = isWarm ? [0.95, 0.72, 0.48] : [0.52, 0.94, 0.78];
          for (var bp = 0; bp < 5; bp++) {
            addG(fItem.x + (hash(6, fl * 19 + bp, 4) - 0.5) * 2.0, fItem.y + 3.0 + hash(6, fl * 19 + bp, 5) * 1.2, fItem.z + (hash(6, fl * 19 + bp, 6) - 0.5) * 2.0, br[0], br[1], br[2], 1.8);
          }
        }
      }

      // Trail lanterns
      for (var lz = 240; lz <= FOREST_END_Z - 140; lz += 340) {
        var lSide = ((lz / 340 | 0) % 2 === 0) ? -1 : 1;
        var lx = pathX(lz) + lSide * 17, ly = terrainHeight(lx, lz);
        if (Math.hypot(lx - TARN_X, lz - TARN_Z) < TARN_R + 8) continue;
        for (var ps = 0; ps < 24; ps++) addP(lx, ly + ps * 0.62, lz, 0.32, 0.22, 0.16, 1.45);
        for (var lb = 0; lb < 14; lb++) {
          addG(lx - lSide * 1.8 + (hash(7, lz + lb, 1) - 0.5) * 1.4, ly + 13.5 + (hash(7, lz + lb, 2) - 0.5) * 1.4, lz + (hash(7, lz + lb, 3) - 0.5) * 1.4, 0.96, 0.86, 0.58, 2.4);
        }
      }

      // The Black Tarn: continuous ink-dark mirror pond + gentle forest creek feeding in + concentric ripples (NO loose brown/blue stick clutter!)
      for (var tp = 0; tp < 5200; tp++) {
        var ta = hash(22, tp, 1) * Math.PI * 2, trR = Math.sqrt(hash(22, tp, 2)) * TARN_R;
        var wxT = TARN_X + Math.cos(ta) * trR, wzT = TARN_Z + Math.sin(ta) * trR, phT = hash(22, tp, 4) * 6.283;
        dwPos.push(wxT, TARN_Y, wzT); dwCol.push(0.03, 0.08, 0.13); dwPhase.push(phT);
        if (tp % 14 === 0) {
          wtPos.push(wxT, TARN_Y + 0.14, wzT); wtCol.push(0.50, 0.80, 0.88); wtPhase.push(phT); wtKind.push(0);
        }
      }
      // Subtle concentric pond ripples on The Black Tarn
      for (var rn = 1; rn <= 5; rn++) {
        var rRad = rn * 18;
        for (var rp = 0; rp < 56; rp++) {
          var ra = (rp / 56) * Math.PI * 2;
          wtPos.push(TARN_X + Math.cos(ra) * rRad, TARN_Y + 0.22, TARN_Z + Math.sin(ra) * rRad);
          wtCol.push(0.46, 0.78, 0.88); wtPhase.push(rn * 1.2 + rp * 0.1); wtKind.push(1);
        }
      }

      var ffGeo = new THREE.BufferGeometry();
      var ffPos = new Float32Array(worldData.fireflies.length * 3);
      for (var ffi = 0; ffi < worldData.fireflies.length; ffi++) {
        var ff = worldData.fireflies[ffi];
        ffPos[ffi * 3] = ff.x; ffPos[ffi * 3 + 1] = ff.y; ffPos[ffi * 3 + 2] = ff.z;
      }
      ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
      var ffPoints = new THREE.Points(ffGeo, new THREE.PointsMaterial({
        size: 5.0, map: new THREE.CanvasTexture(makeFireflySprite()),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      ffPoints.renderOrder = 2;
      forestGroup.add(ffPoints);

      var fWorldGeo = new THREE.BufferGeometry();
      fWorldGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wPos), 3));
      fWorldGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wCol), 3));
      fWorldGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(wSize), 1));
      var fWorldPts = new THREE.Points(fWorldGeo, shaders.staticMat);
      fWorldPts.renderOrder = 1;
      forestGroup.add(fWorldPts);

      var fGlowGeo = new THREE.BufferGeometry();
      fGlowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(gPos), 3));
      fGlowGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gCol), 3));
      fGlowGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(gSize), 1));
      var fGlowPts = new THREE.Points(fGlowGeo, shaders.glowMat);
      fGlowPts.renderOrder = 2;
      forestGroup.add(fGlowPts);

      var fWindGeo = new THREE.BufferGeometry();
      fWindGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wdPos), 3));
      fWindGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wdCol), 3));
      fWindGeo.setAttribute('aAmp', new THREE.BufferAttribute(new Float32Array(wdAmp), 1));
      fWindGeo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(wdPhase), 1));
      var fWindPts = new THREE.Points(fWindGeo, shaders.windMat);
      fWindPts.renderOrder = 1;
      forestGroup.add(fWindPts);

      var fDarkTarnGeo = new THREE.BufferGeometry();
      fDarkTarnGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dwPos), 3));
      fDarkTarnGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dwCol), 3));
      fDarkTarnGeo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(dwPhase), 1));
      var fDarkTarnPts = new THREE.Points(fDarkTarnGeo, shaders.darkWaterMat);
      fDarkTarnPts.renderOrder = 1;
      forestGroup.add(fDarkTarnPts);

      var fTarnGeo = new THREE.BufferGeometry();
      fTarnGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wtPos), 3));
      fTarnGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wtCol), 3));
      fTarnGeo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(wtPhase), 1));
      fTarnGeo.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(wtKind), 1));
      var fTarnPts = new THREE.Points(fTarnGeo, shaders.waterMat);
      fTarnPts.renderOrder = 2;
      forestGroup.add(fTarnPts);

      scene.add(forestGroup);

      // ---- ZONES 1..20: ALL 20 POST-FOREST REALMS ----
      var zones = [{
        group: forestGroup, zMin: -60, zMax: FOREST_END_Z + 80,
        bgColor: new THREE.Color(0x060b12), fogColor: new THREE.Color(0x070d15), fogDensity: 0.0018, skyAlpha: 0.9,
        particleCount: (wPos.length + gPos.length + wdPos.length + dwPos.length + wtPos.length + ffPos.length) / 3
      }];

      for (var ri = 0; ri < 20; ri++) {
        var rZone = Realms.buildRealmZone(THREE, ri, pathX, walkDeckY, shaders, occMat);
        rZone.bgColor = new THREE.Color(rZone.meta.bg);
        rZone.fogColor = new THREE.Color(rZone.meta.fog);
        rZone.fogDensity = rZone.meta.density;
        rZone.skyAlpha = rZone.meta.sky;
        rZone.group.visible = false;
        scene.add(rZone.group);
        zones.push(rZone);
      }

      engine = {
        THREE: THREE, renderer: renderer, scene: scene, camera: camera,
        uniforms: sharedUniforms, ffGeo: ffGeo, ffBase: worldData.fireflies,
        zones: zones, forestGroup: forestGroup, skyDome: skyDome
      };
      queue();
    }

    function queue() {
      if (!raf && unlocked && !doc.hidden) raf = win.requestAnimationFrame(draw);
    }

    function updateHud(st) {
      var ch = '', hint = '';
      if (st.realmIdx < 0) {
        if (st.camZ < 640) {
          ch = '[ 01 // PINE VALLEY HILLS ]';
          hint = 'Walk slowly through the fireflies and wooded hills';
        } else if (st.camZ < 1350) {
          ch = '[ 02 // THE BLACK TARN ]';
          hint = 'Still mirror pond ringed by quiet pines and concentric ripples';
        } else {
          ch = '[ 03 // DEEP CEDAR CLEARING ]';
          hint = 'Quiet lantern-lit woods opening toward twenty nocturnal realms';
        }
      } else {
        var meta = Realms.REALM_META[st.realmIdx];
        ch = meta.title;
        hint = meta.hint;
      }

      if (ch !== lastSub) {
        lastSub = ch;
        if (chapterEl) chapterEl.textContent = ch;
        if (hintEl) hintEl.textContent = hint;
      }

      var showEnd = st.p >= 0.985;
      if (showEnd !== endShown) {
        endShown = showEnd;
        if (endScreen) endScreen.classList.toggle('is-visible', showEnd);
      }
    }

    function draw(now) {
      raf = 0;
      if (!unlocked || doc.hidden) return;
      var rect = track.getBoundingClientRect();
      var trackRange = Math.max(1, track.offsetHeight - vh);
      var rawP = clamp((-rect.top) / trackRange, -0.15, 1);
      var vis = clamp((-rect.top + vh * 0.5) / (vh * 0.6), 0, 1);
      stage.classList.toggle('is-active', vis > 0.01);
      stage.style.opacity = vis.toFixed(3);
      if (vis <= 0.01) {
        updateAudio({ p: 0, realmIdx: -1 }, false);
        return;
      }

      var st = cameraState(Math.max(0, rawP));
      updateHud(st);
      updateAudio(st, true);

      lookOffsetX += (targetLookX - lookOffsetX) * 0.08;
      lookOffsetY += (targetLookY - lookOffsetY) * 0.08;

      if (engine) {
        var t = now * 0.001;
        engine.uniforms.uTime.value = t;

        var activeIdx = st.realmIdx < 0 ? 0 : st.realmIdx + 1;
        var activeZ = engine.zones[activeIdx];
        var nextZ = engine.zones[Math.min(engine.zones.length - 1, activeIdx + 1)];
        var blendNext = smooth((st.camZ - (activeZ.zMax - 180)) / 180);

        engine.scene.background.copy(activeZ.bgColor).lerp(nextZ.bgColor, blendNext);
        engine.scene.fog.color.copy(activeZ.fogColor).lerp(nextZ.fogColor, blendNext);
        engine.scene.fog.density = activeZ.fogDensity * (1 - blendNext) + nextZ.fogDensity * blendNext;
        engine.uniforms.uFogColor.value.copy(engine.scene.fog.color);
        engine.uniforms.uFogDensity.value = engine.scene.fog.density;
        engine.uniforms.uSkyAlpha.value = activeZ.skyAlpha * (1 - blendNext) + nextZ.skyAlpha * blendNext;

        engine.skyDome.position.set(st.camX, 0, st.camZ);

        for (var zi = 0; zi < engine.zones.length; zi++) {
          var zn = engine.zones[zi];
          zn.group.visible = (zn.zMax >= st.camZ - 140 && zn.zMin <= st.camZ + 860);
        }

        if (engine.forestGroup.visible) {
          var pos = engine.ffGeo.attributes.position.array;
          for (var fi = 0; fi < engine.ffBase.length; fi++) {
            var fb = engine.ffBase[fi];
            pos[fi * 3] = fb.x + Math.sin(t * 1.4 + fb.phase) * 7;
            pos[fi * 3 + 1] = fb.y + Math.cos(t * 1.1 + fb.phase) * 4;
          }
          engine.ffGeo.attributes.position.needsUpdate = true;
        }

        engine.camera.position.set(st.camX, st.camY, st.camZ);
        var dx = st.lookX - st.camX, dy = st.lookY - st.camY, dz = st.lookZ - st.camZ;
        var baseYaw = Math.atan2(dx, dz), basePitch = Math.atan2(dy, Math.max(1, Math.hypot(dx, dz)));
        var yaw = baseYaw + lookOffsetX, pitch = basePitch + lookOffsetY;
        var dist = Math.max(10, Math.hypot(dx, dy, dz));
        engine.camera.lookAt(
          st.camX + Math.sin(yaw) * Math.cos(pitch) * dist,
          st.camY + Math.sin(pitch) * dist,
          st.camZ + Math.cos(yaw) * Math.cos(pitch) * dist
        );
        engine.renderer.render(engine.scene, engine.camera);
      }

      if (vis > 0.01) raf = win.requestAnimationFrame(draw);
    }
  }

  return {
    pathX: pathX,
    walkDeckY: walkDeckY,
    terrainHeight: terrainHeight,
    cameraState: cameraState,
    buildWorldData: buildWorldData,
    mount: mount
  };
});
