/* Three.js WebGL Forest (with Fantasy Lanterns, Deep Tree Fireflies, Animated Pond Fish & Frogs),
   Starry Sky Dome, 20 Monumental Nocturnal/Water Realms, & Finale Cliff Precipice Choice
   (Paraglider vs Switchback Cliff Path) descending to The Half-Sunken Orrery. */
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
  var CLIMB_START_Z = 16280; // Realms 17..18 ascend gently to the summit precipice
  var CLIFF_EDGE_Z = 17960;  // End of Realm 18 -> Sheer Cliff Precipice!
  var DESCENT_END_Z = 19760; // End of Paraglide / Switchback descent -> Realm 19 (Half-Sunken Orrery)
  var TOTAL_END_Z = 20600;
  var TARN_X = -115;
  var TARN_Z = 930;
  var TARN_RX = 240;
  var TARN_RZ = 210;
  var TARN_Y = 3.2;
  var BRIDGE_Z0 = 735;
  var BRIDGE_Z1 = 1125;
  var CLIFF_TOP_Y = 78.0;

  function tarnEdgeScale(ang) {
    return 1.0 + 0.11 * Math.sin(ang * 3 + 0.6) + 0.07 * Math.cos(ang * 5 - 0.4);
  }

  function tarnNormDist(x, z) {
    var dx = (x - TARN_X) / TARN_RX;
    var dz = (z - TARN_Z) / TARN_RZ;
    var ang = Math.atan2(dz, dx);
    return Math.hypot(dx, dz) / tarnEdgeScale(ang);
  }

  function pathX(z, mode) {
    if (z <= FOREST_END_Z) {
      var u = clamp(z / FOREST_END_Z, 0, 1);
      return (Math.sin(u * Math.PI * 1.45) * -175 - (1 - smooth(u / 0.48)) * 125) * (1 - smooth((u - 0.85) / 0.15));
    }
    if (z > CLIFF_EDGE_Z && z <= DESCENT_END_Z) {
      var baseEdgeX = Math.sin((CLIFF_EDGE_Z - FOREST_END_Z) * 0.0020) * 80;
      var baseLandX = Math.sin((DESCENT_END_Z - FOREST_END_Z) * 0.0020) * 80;
      var ud = clamp((z - CLIFF_EDGE_Z) / (DESCENT_END_Z - CLIFF_EDGE_Z), 0, 1);
      var env = Math.sin(ud * Math.PI);
      var midX = baseEdgeX * (1 - ud) + baseLandX * ud;
      if (mode === 'paraglide') return midX + Math.sin(ud * Math.PI * 1.5) * 96 * env;
      return midX + Math.sin(ud * Math.PI * 3.0) * 84 * env;
    }
    var rZ = z - FOREST_END_Z;
    return Math.sin(rZ * 0.0020) * 80;
  }

  function walkDeckY(z, mode) {
    if (z <= FOREST_END_Z) {
      var blendOut = smooth((z - 1700) / 300);
      var fY = Math.max(TARN_Y + 2.4, terrainHeight(pathX(z), z));
      if (z > 670 && z < 1190) {
        var bridgeBlend = smooth((z - 670) / 65) * (1 - smooth((z - 1125) / 65));
        var bridgeU = clamp((z - BRIDGE_Z0) / (BRIDGE_Z1 - BRIDGE_Z0), 0, 1);
        var bridgeY = 8.4 + Math.sin(bridgeU * Math.PI) * 5.6;
        fY = fY * (1 - bridgeBlend) + bridgeY * bridgeBlend;
      }
      return fY * (1 - blendOut) + 8.5 * blendOut;
    }
    if (z > CLIMB_START_Z && z <= CLIFF_EDGE_Z) {
      var uc = clamp((z - CLIMB_START_Z) / (CLIFF_EDGE_Z - CLIMB_START_Z), 0, 1);
      return 8.5 + (CLIFF_TOP_Y - 8.5) * smooth(uc);
    }
    if (z > CLIFF_EDGE_Z && z <= DESCENT_END_Z) {
      var ud = clamp((z - CLIFF_EDGE_Z) / (DESCENT_END_Z - CLIFF_EDGE_Z), 0, 1);
      var descend = CLIFF_TOP_Y * (1 - smooth(ud)) + 8.5 * smooth(ud);
      if (mode === 'paraglide') return descend + Math.sin(ud * Math.PI) * 14.0;
      return descend;
    }
    var base = 8.5;
    if (z > 7440 && z < 8240) {
      var u6 = clamp((z - 7440) / 800, 0, 1);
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

    var rNorm = tarnNormDist(x, z);
    if (rNorm < 1.45) {
      var rimBell = Math.exp(-Math.pow((rNorm - 1.12) / 0.16, 2)) * (1 - smooth((trailDist < 24 ? (24 - trailDist) / 24 : 0))) * 7.8;
      h += rimBell;
      if (rNorm < 1.18) {
        var bowlDepth = -20.0 + Math.pow(clamp(rNorm, 0, 1), 1.65) * 26.2;
        var bowlBlend = 1 - smooth((rNorm - 0.96) / 0.22);
        h = h * (1 - bowlBlend) + bowlDepth * bowlBlend;
      }
    }
    if (z > 1760) {
      var taper = smooth((z - 1760) / 260);
      h = h * (1 - taper) + 5.0 * taper;
    }
    return h;
  }

  function cameraState(p, mode) {
    p = clamp(p, 0, 1);
    var camZ = p * TOTAL_END_Z;
    var camX = pathX(camZ, mode);
    var camY = walkDeckY(camZ, mode) + 12.5 + (camZ <= FOREST_END_Z ? Math.sin(p * Math.PI * 160) * 0.30 : 0);

    var az = Math.min(TOTAL_END_Z + 140, camZ + 145);
    var lookX = pathX(az, mode);
    var lookY = walkDeckY(az, mode) + 13.5;
    var lookZ = az;

    // Gentle pan overlooking The Black Tarn bridge, lily pads, and mirror water (while drag-look works 360!)
    if (camZ > 560 && camZ < 1280) {
      var tarnGlance = Math.sin(clamp((camZ - 560) / 720, 0, 1) * Math.PI) * 0.34;
      lookX = lookX * (1 - tarnGlance) + (TARN_X - 24) * tarnGlance;
      lookY = lookY * (1 - tarnGlance) + (TARN_Y + 5) * tarnGlance;
      lookZ = lookZ * (1 - tarnGlance) + TARN_Z * tarnGlance;
    }

    // At the Finale Cliff Precipice (z 17820..18100), look out & down toward The Half-Sunken Orrery below
    if (camZ > 17820 && camZ < 18120) {
      var edgePeek = Math.sin(clamp((camZ - 17820) / 300, 0, 1) * Math.PI);
      lookY -= edgePeek * 18;
    }

    var realmIdx = -1;
    var act = 1;
    if (camZ < FOREST_END_Z) {
      act = camZ < 640 ? 1 : (camZ < 1350 ? 2 : 3);
    } else if (camZ < CLIFF_EDGE_Z) {
      realmIdx = clamp(Math.floor((camZ - FOREST_END_Z) / 840), 0, 18);
      act = 4 + realmIdx;
    } else if (camZ < DESCENT_END_Z) {
      act = 23;
    } else {
      realmIdx = 19;
      act = 24;
    }

    if (realmIdx >= 0) {
      var b = Realms ? Realms.realmBounds(realmIdx) : { z0: 2000 + realmIdx * 840, z1: 2000 + (realmIdx + 1) * 840 };
      var localU = clamp((camZ - b.z0) / Math.max(1, b.z1 - b.z0), 0, 1);
      var focus = Math.sin(localU * Math.PI);
      if (realmIdx === 0) { lookX += focus * 18; lookY -= focus * 3; }
      else if (realmIdx === 1) { lookX -= focus * 24; lookY += focus * 16; }
      else if (realmIdx === 3) { lookY += focus * 30; }
      else if (realmIdx === 4) { lookY += focus * 14; }
      else if (realmIdx === 6) { lookY += focus * 16; }
      else if (realmIdx === 11) { lookX += focus * 22; lookY += focus * 14; }
      else if (realmIdx === 13) { lookY += focus * 22; }
      else if (realmIdx === 14) { lookY += focus * 26; }
      else if (realmIdx === 15) { lookX -= focus * 24; lookY += focus * 14; }
      else if (realmIdx === 17) { lookY += focus * 28; }
      else if (realmIdx === 19) { lookX += focus * 22; lookY -= focus * 4; }
    }

    return {
      p: p, act: act, realmIdx: realmIdx, mode: mode || 'walk',
      camX: camX, camY: camY, camZ: camZ,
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
      if (tarnNormDist(tx, z) < 1.07) continue;
      if (z > FOREST_END_Z - 90 && Math.abs(tx - pathX(FOREST_END_Z)) < 70) continue;
      trees.push({ x: tx, y: ty, z: z, scale: 0.9 + hash(3, i, 3) * 1.35 });
    }

    var flora = [];
    for (var fl = 0; fl < 480; fl++) {
      var flz = 25 + hash(5, fl, 1) * (FOREST_END_Z - 40);
      var flSide = fl % 2 === 0 ? -1 : 1;
      var flx = pathX(flz) + flSide * (10 + hash(5, fl, 2) * 44);
      if (tarnNormDist(flx, flz) < 1.04) continue;
      flora.push({ x: flx, y: terrainHeight(flx, flz), z: flz, isFlower: hash(5, fl, 3) < 0.45, hueKind: hash(5, fl, 4) });
    }

    // 90 fireflies strictly inside forest: half near trail, half deep back among the pine trees for depth!
    var fireflies = [];
    for (var f = 0; f < 90; f++) {
      var fz = 35 + hash(9, f, 1) * (FOREST_END_Z - 90);
      var deep = f >= 45;
      var fSide = f % 2 === 0 ? -1 : 1;
      var fx = pathX(fz) + (deep ? fSide * (115 + hash(9, f, 2) * 235) : (hash(9, f, 2) - 0.5) * 145);
      var fy = Math.max(TARN_Y + 3, terrainHeight(fx, fz)) + 4 + hash(9, f, 3) * (deep ? 38 : 22);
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
    var choiceBar = doc.getElementById('cliffChoiceBar');
    var paraglideBtn = doc.getElementById('cliffParaglideBtn');
    var walkPathBtn = doc.getElementById('cliffWalkBtn');
    var switchBtn = doc.getElementById('cliffSwitchBtn');
    var jumpBottomBtn = doc.getElementById('tempJumpBottomBtn');
    if (!bar || !btn || !track || !stage || !canvas) return;

    var vw = win.innerWidth, vh = win.innerHeight;
    var unlocked = false, promptShown = false, raf = 0, lastSub = '', endShown = false;
    var lookOffsetX = 0, lookOffsetY = 0, targetLookX = 0, targetLookY = 0;
    var dragYaw = 0, dragPitch = 0, targetDragYaw = 0, targetDragPitch = 0;
    var isDragging = false, lastPtrX = 0, lastPtrY = 0;
    var descentMode = null;
    var autoGlideActive = false;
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
      var isWind = st.act === 23 && st.mode === 'paraglide';
      var isWaterfall = st.realmIdx === 1 || st.realmIdx === 6 || st.realmIdx === 17;
      audioState.filter.frequency.setTargetAtTime(isWind ? 520 : (isWaterfall ? 680 : 320), t, 0.25);
      audioState.gain.gain.setTargetAtTime(isWind ? 0.022 : (isWaterfall ? 0.018 : 0.008), t, 0.25);
    }

    function showPrompt() {
      if (unlocked || promptShown) return;
      promptShown = true;
      bar.classList.add('is-visible');
      if (jumpBottomBtn) jumpBottomBtn.classList.add('is-hidden');
    }
    function hidePrompt() {
      if (!promptShown) return;
      promptShown = false;
      bar.classList.remove('is-visible');
      if (!unlocked && jumpBottomBtn) jumpBottomBtn.classList.remove('is-hidden');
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

    function chooseDescent(mode) {
      descentMode = mode;
      if (choiceBar) choiceBar.classList.remove('is-visible');
      if (mode === 'paraglide') {
        autoGlideActive = true;
      } else {
        autoGlideActive = false;
        var r = track.getBoundingClientRect();
        var trackRange = Math.max(1, track.offsetHeight - vh);
        var startDescentTop = r.top + win.scrollY + ((CLIFF_EDGE_Z + 120) / TOTAL_END_Z) * trackRange;
        win.scrollTo({ top: Math.round(startDescentTop), behavior: 'smooth' });
      }
      queue();
    }

    btn.addEventListener('click', unlockWalk);
    jumpBottomBtn && jumpBottomBtn.addEventListener('click', function () {
      var max = Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
      win.scrollTo({ top: max, behavior: 'auto' });
      showPrompt();
    });
    paraglideBtn && paraglideBtn.addEventListener('click', function () { chooseDescent('paraglide'); });
    walkPathBtn && walkPathBtn.addEventListener('click', function () { chooseDescent('walk'); });
    switchBtn && switchBtn.addEventListener('click', function () {
      chooseDescent(descentMode === 'paraglide' ? 'walk' : 'paraglide');
    });
    backBtn && backBtn.addEventListener('click', function () {
      var media = doc.getElementById('media');
      if (media) media.scrollIntoView({ behavior: 'smooth' });
    });
    archiveBtn && archiveBtn.addEventListener('click', function () {
      var media = doc.getElementById('media');
      if (media) media.scrollIntoView({ behavior: 'smooth' });
    });
    replayBtn && replayBtn.addEventListener('click', function () {
      descentMode = null; autoGlideActive = false;
      var r = track.getBoundingClientRect();
      win.scrollTo({ top: Math.max(0, r.top + win.scrollY), behavior: 'smooth' });
    });
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target && e.target.closest && e.target.closest('button, a, #cliffChoiceBar, #castleEndScreen, #castleContinueBar')) return;
      isDragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      stage.classList.add('is-dragging');
      if (stage.setPointerCapture) {
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });
    stage.addEventListener('pointermove', function (e) {
      if (isDragging) {
        var dx = e.clientX - lastPtrX;
        var dy = e.clientY - lastPtrY;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        targetDragYaw += dx * 0.0046;
        targetDragPitch = clamp(targetDragPitch + dy * 0.0040, -1.35, 1.35);
      } else {
        targetLookX = ((e.clientX / Math.max(1, vw)) - 0.5) * 0.14;
        targetLookY = ((e.clientY / Math.max(1, vh)) - 0.5) * -0.09;
      }
    }, { passive: true });
    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove('is-dragging');
      if (e && stage.releasePointerCapture) {
        try { stage.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('dblclick', function (e) {
      if (e.target && e.target.closest && e.target.closest('button, a')) return;
      targetDragYaw = 0;
      targetDragPitch = 0;
    });
    win.addEventListener('wheel', function () { autoGlideActive = false; }, { passive: true });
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
      grd.addColorStop(0.24, 'rgba(182, 255, 120, 0.78)');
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
      scene.fog = new THREE.FogExp2(0x070d15, 0.00070);
      var camera = new THREE.PerspectiveCamera(58, vw / Math.max(1, vh), 1.5, 3400);
      var worldData = buildWorldData();

      var sharedUniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: pr },
        uScale: { value: vh * 0.5 },
        uFogColor: { value: new THREE.Color(0x070d15) },
        uFogDensity: { value: 0.00070 },
        uSkyAlpha: { value: 0.94 },
        uRainIntensity: { value: 0.15 }
      };

      var occMat = new THREE.MeshBasicMaterial({
        colorWrite: false, depthWrite: true,
        polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4
      });

      var shaders = Realms.createShaders(THREE, sharedUniforms);

      // ---- STARRY NIGHT SKY DOME (2600 crisp stars + Milky Way band!) ----
      var skyPos = [], skyCol = [], skySize = [];
      for (var si = 0; si < 2600; si++) {
        var theta = hash(41, si, 1) * Math.PI * 2;
        var phi = Math.pow(hash(41, si, 2), 0.72) * Math.PI * 0.46;
        var rSky = 1400 + hash(41, si, 3) * 340;
        skyPos.push(Math.cos(theta) * Math.cos(phi) * rSky, 60 + Math.sin(phi) * rSky, Math.sin(theta) * Math.cos(phi) * rSky);
        var kind = hash(41, si, 4);
        if (kind < 0.16) { skyCol.push(0.28, 0.48, 0.68); skySize.push(4.8); }
        else if (kind < 0.34) { skyCol.push(0.98, 0.88, 0.70); skySize.push(2.4 + hash(41, si, 5) * 1.4); }
        else { skyCol.push(0.76, 0.88, 1.0); skySize.push(1.6 + hash(41, si, 5) * 1.6); }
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
          '  vec3 p = position; p.x += sin(uTime * 0.04 + position.z * 0.01) * 3.0;',
          '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
          '  vCol = color; vSize = aSize;',
          '  gl_PointSize = clamp((aSize * uScale / max(1.0, -mv.z)) * uPixelRatio, 1.1, 5.4);',
          '  gl_Position = projectionMatrix * mv;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uSkyAlpha;',
          'varying vec3 vCol; varying float vSize;',
          'void main(){',
          '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
          '  float a = smoothstep(0.5, 0.06, d) * (vSize > 3.6 ? 0.24 : 0.86) * uSkyAlpha;',
          '  gl_FragColor = vec4(vCol, a);',
          '}'
        ].join('\n'),
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
      });
      var skyDome = new THREE.Points(skyGeo, skyMat);
      skyDome.renderOrder = 0;
      scene.add(skyDome);

      // ---- PARAGLIDER CANOPY & LINES (for the Finale Cliff Descent) ----
      var pgGroup = new THREE.Group();
      var pgPos = [], pgCol = [], pgSize = [];
      for (var arc = 0; arc < 110; arc++) {
        var u = (arc / 109) * 2 - 1;
        for (var ch = 0; ch < 12; ch++) {
          var v = (ch / 11) * 2 - 1;
          pgPos.push(u * 16, 11.5 - u * u * 3.8 + (1 - Math.abs(v)) * 0.7, v * 4.2);
          if (Math.abs(u) > 0.88 || Math.abs(v) > 0.85) { pgCol.push(0.42, 0.96, 0.86); pgSize.push(2.1); }
          else { pgCol.push(0.86, 0.94, 1.0); pgSize.push(1.5); }
        }
      }
      var risers = [-12, -6, 6, 12];
      for (var riP = 0; riP < risers.length; riP++) {
        var rxP = risers[riP];
        for (var ln = 0; ln < 18; ln++) {
          var lu = ln / 17;
          pgPos.push(rxP * lu, 2.0 + lu * (11.5 - (rxP / 16) * (rxP / 16) * 3.8 - 2.0), 0);
          pgCol.push(0.55, 0.72, 0.82); pgSize.push(1.2);
        }
      }
      var pgGeo = new THREE.BufferGeometry();
      pgGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pgPos), 3));
      pgGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pgCol), 3));
      pgGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(pgSize), 1));
      var pgPts = new THREE.Points(pgGeo, shaders.glowMat);
      pgPts.renderOrder = 3;
      pgGroup.add(pgPts);
      pgGroup.visible = false;
      scene.add(pgGroup);

      // ---- ZONE 0: FOREST WALK + FANTASY LANTERNS + BLACK TARN POND WITH ANIMATED FISH & FROGS ----
      var forestGroup = new THREE.Group();
      var wPos = [], wCol = [], wSize = [];
      var gPos = [], gCol = [], gSize = [];
      var wdPos = [], wdCol = [], wdAmp = [], wdPhase = [];
      var dwPos = [], dwCol = [], dwPhase = [];
      var wtPos = [], wtCol = [], wtPhase = [], wtKind = [];

      function addP(x, y, z, r, g, b, sz) { wPos.push(x, y, z); wCol.push(r, g, b); wSize.push(sz || 1.45); }
      function addG(x, y, z, r, g, b, sz) { gPos.push(x, y, z); gCol.push(r, g, b); gSize.push(sz || 2.2); }

      var terrOccGeo = new THREE.PlaneGeometry(2800, 2240, 110, 100);
      terrOccGeo.rotateX(-Math.PI / 2);
      terrOccGeo.translate(0, 0, 1020);
      var tPos = terrOccGeo.attributes.position;
      for (var vi = 0; vi < tPos.count; vi++) tPos.setY(vi, terrainHeight(tPos.getX(vi), tPos.getZ(vi)) - 2.2);
      var terrOccMesh = new THREE.Mesh(terrOccGeo, occMat);
      terrOccMesh.renderOrder = 0;
      forestGroup.add(terrOccMesh);

      // Colossal Alpine Mountains framing the Forest valley (340-460u tall)
      for (var fm = 0; fm < 6; fm++) {
        var fSide = fm % 2 === 0 ? -1 : 1, fmz = 220 + fm * 310;
        var fmx = pathX(fmz) + fSide * (380 + hash(14, fm, 1) * 140), fmh = 340 + hash(14, fm, 2) * 120;
        var mOcc = new THREE.Mesh(new THREE.BoxGeometry(220, fmh * 0.78, 220), occMat);
        mOcc.position.set(fmx, fmh * 0.39 - 16, fmz); mOcc.renderOrder = 0; forestGroup.add(mOcc);
        for (var mp = 0; mp < 1600; mp++) {
          var mu = Math.pow(hash(14, fm * 2000 + mp, 1), 0.82), ma = hash(14, fm * 2000 + mp, 2) * Math.PI * 2;
          var mr = (0.35 + hash(14, fm * 2000 + mp, 3) * 0.65) * (1 - mu * 0.85) * (0.75 + Math.abs(Math.cos(ma * 2.5 + mu * 2)) * 0.35);
          var tSnow = smooth((mu - 0.55) / 0.45), msh = 0.8 + hash(14, fm * 2000 + mp, 4) * 0.4;
          addP(fmx + Math.cos(ma) * mr * 220, -16 + mu * fmh, fmz + Math.sin(ma) * mr * 220, (0.10 * (1 - tSnow) + 0.34 * tSnow) * msh, (0.18 * (1 - tSnow) + 0.42 * tSnow) * msh, (0.22 * (1 - tSnow) + 0.52 * tSnow) * msh, 1.55 + tSnow * 0.45);
        }
      }

      // Dense sculpted forest floor: 36,000 rich near-trail & lakeside earth/moss points + 22,000 outer valley hillsides
      for (var fi = 0; fi < 58000; fi++) {
        var nearBand = fi < 36000;
        var jz = -60 + hash(1, fi, 1) * 2140, sideF = fi % 2 === 0 ? -1 : 1;
        var distF = nearBand ? Math.pow(hash(1, fi, 2), 1.35) * 260 : (180 + hash(1, fi, 2) * 720);
        var jx = pathX(jz) + sideF * distF + (hash(1, fi, 3) - 0.5) * 10, jy = terrainHeight(jx, jz);
        if (jy < TARN_Y - 0.3 && tarnNormDist(jx, jz) < 1.03) continue;
        var tone = 0.78 + hash(1, fi, 4) * 0.48, tSlope = clamp(jy / 65, 0, 1);
        var onTrail = nearBand && distF < 11.5 && (jz < BRIDGE_Z0 || jz > BRIDGE_Z1);
        if (onTrail) {
          addP(jx, jy + 0.15, jz, 0.24 * tone, 0.21 * tone, 0.17 * tone, 1.45);
        } else {
          addP(jx, jy, jz, (0.10 + 0.10 * tSlope) * tone, (0.27 + 0.13 * tSlope) * tone, (0.20 + 0.12 * tSlope) * tone, 1.48);
        }
      }
      // Extra dense sculpted mossy bank & granite rim ring around the enlarged Black Tarn
      for (var tb = 0; tb < 8200; tb++) {
        var bAng = hash(17, tb, 1) * Math.PI * 2;
        var eScale = tarnEdgeScale(bAng);
        var bNorm = 0.98 + Math.pow(hash(17, tb, 2), 0.72) * 0.42;
        var bxT = TARN_X + Math.cos(bAng) * TARN_RX * eScale * bNorm;
        var bzT = TARN_Z + Math.sin(bAng) * TARN_RZ * eScale * bNorm;
        var byT = terrainHeight(bxT, bzT);
        var bShade = 0.75 + hash(17, tb, 3) * 0.45;
        var rocky = bNorm < 1.12 && hash(17, tb, 4) < 0.56;
        addP(bxT, byT, bzT, (rocky ? 0.22 : 0.11) * bShade, (rocky ? 0.24 : 0.30) * bShade, (rocky ? 0.27 : 0.21) * bShade, 1.5);
      }

      for (var ti = 0; ti < worldData.trees.length; ti++) {
        var tr = worldData.trees[ti], sc = tr.scale;
        for (var bk = 0; bk < 28; bk++) {
          var ba = hash(2, ti * 40 + bk, 1) * Math.PI * 2, by = hash(2, ti * 40 + bk, 2) * 25 * sc;
          addP(tr.x + Math.cos(ba) * 1.2 * sc, tr.y + by, tr.z + Math.sin(ba) * 1.2 * sc, 0.28, 0.19, 0.13, 1.4);
        }
        for (var tier = 0; tier < 4; tier++) {
          var tierBaseY = tr.y + (15 + tier * 11) * sc, tierR = (14.0 - tier * 2.7) * sc;
          for (var np = 0; np < 36; np++) {
            var na = hash(2, ti * 120 + tier * 40 + np, 1) * Math.PI * 2;
            var nr = Math.pow(hash(2, ti * 120 + tier * 40 + np, 2), 0.6) * tierR;
            var ny = tierBaseY + (1 - nr / tierR) * 9 * sc - (nr / tierR) * 6 * sc;
            var tint = 0.75 + tier * 0.13 + hash(2, ti * 120 + np, 3) * 0.22;
            addP(tr.x + Math.cos(na) * nr, ny, tr.z + Math.sin(na) * nr, 0.11 * tint, 0.40 * tint, 0.28 * tint, 1.45);
          }
        }
      }

      for (var fl = 0; fl < worldData.flora.length; fl++) {
        var fItem = worldData.flora[fl];
        for (var fp = 0; fp < 10; fp++) {
          var fh = hash(6, fl * 12 + fp, 3) * 3.4;
          wdPos.push(fItem.x + (hash(6, fl * 12 + fp, 1) - 0.5) * 5.0, fItem.y + fh, fItem.z + (hash(6, fl * 12 + fp, 2) - 0.5) * 5.0);
          wdCol.push(0.14, 0.44, 0.30); wdAmp.push(0.30 * (fh / 3.4)); wdPhase.push(fl * 0.4);
        }
        if (fItem.isFlower) {
          var isWarm = fItem.hueKind > 0.65, br = isWarm ? [0.95, 0.72, 0.48] : [0.52, 0.94, 0.78];
          for (var bp = 0; bp < 5; bp++) {
            addG(fItem.x + (hash(6, fl * 19 + bp, 4) - 0.5) * 2.0, fItem.y + 3.0 + hash(6, fl * 19 + bp, 5) * 1.2, fItem.z + (hash(6, fl * 19 + bp, 6) - 0.5) * 2.0, br[0], br[1], br[2], 1.8);
          }
        }
      }

      // BIGGER FANTASY HANGING LANTERNS along the forest trail (outside the bridge span, which has its own bridge lanterns)
      for (var lz = 220; lz <= FOREST_END_Z - 140; lz += 320) {
        var lSide = ((lz / 320 | 0) % 2 === 0) ? -1 : 1;
        var lx = pathX(lz) + lSide * 19, ly = terrainHeight(lx, lz);
        if (tarnNormDist(lx, lz) < 1.06) continue;
        // Curved gnarled wooden crook post
        for (var ps = 0; ps < 32; ps++) {
          var pu = ps / 31;
          var crookX = -lSide * Math.pow(pu, 2.2) * 4.5;
          var crookY = pu * 22.0 + Math.sin(pu * Math.PI) * 1.2;
          addP(lx + crookX, ly + crookY, lz, 0.30, 0.20, 0.13, 1.6);
        }
        var orbX = lx - lSide * 4.5, orbY = ly + 19.2;
        // Lantern iron cap & hanging chain
        addP(orbX, orbY + 2.4, lz, 0.25, 0.28, 0.34, 1.5);
        addP(orbX, orbY + 1.5, lz, 0.25, 0.28, 0.34, 1.4);
        // Large luminous warm fantasy lantern crystal orb
        for (var lb = 0; lb < 26; lb++) {
          var angL = hash(7, lz + lb, 1) * Math.PI * 2, radL = hash(7, lz + lb, 2) * 1.9;
          addG(orbX + Math.cos(angL) * radL, orbY + (hash(7, lz + lb, 3) - 0.5) * 2.8, lz + Math.sin(angL) * radL, 1.0, 0.80, 0.42, 4.4);
        }
      }

      // Enlarged Black Tarn sunken pond (~2.8x area): deep underwater basin floor, rocky boulders, cattails, liquid mirror water & reflections
      for (var ub = 0; ub < 5200; ub++) {
        var ua = hash(21, ub, 1) * Math.PI * 2, urN = Math.sqrt(hash(21, ub, 2)) * 0.99;
        var eSc = tarnEdgeScale(ua);
        var ux = TARN_X + Math.cos(ua) * urN * TARN_RX * eSc, uz = TARN_Z + Math.sin(ua) * urN * TARN_RZ * eSc;
        var uy = terrainHeight(ux, uz);
        var shallow = clamp((uy + 20) / 24, 0, 1);
        addP(ux, uy, uz, 0.05 + 0.14 * shallow, 0.09 + 0.16 * shallow, 0.13 + 0.12 * shallow, 1.45);
      }
      // Sculpted rocky shoreline boulders, mossy bank stones & lakeside cattail reeds around the enlarged organic rim
      for (var rk = 0; rk < 46; rk++) {
        var ra = (rk / 46) * Math.PI * 2 + hash(23, rk, 1) * 0.14;
        var eScR = tarnEdgeScale(ra), rrNorm = 0.96 + hash(23, rk, 2) * 0.12;
        var rxB = TARN_X + Math.cos(ra) * TARN_RX * eScR * rrNorm;
        var rzB = TARN_Z + Math.sin(ra) * TARN_RZ * eScR * rrNorm;
        if (Math.abs(rxB - pathX(rzB)) < 18) continue;
        var ryB = Math.max(TARN_Y - 1.2, terrainHeight(rxB, rzB));
        var bRad = 7 + hash(23, rk, 3) * 13, bH = 4.0 + hash(23, rk, 4) * 7.8;
        for (var bp2 = 0; bp2 < 120; bp2++) {
          var ba2 = hash(23, rk * 120 + bp2, 1) * Math.PI * 2;
          var br2 = Math.pow(hash(23, rk * 120 + bp2, 2), 0.55) * bRad;
          var by2 = ryB - 2.0 + (1 - Math.pow(br2 / bRad, 1.6)) * bH;
          var shB = 0.72 + hash(23, rk * 120 + bp2, 3) * 0.45;
          var isMoss = by2 > ryB + bH * 0.38;
          addP(rxB + Math.cos(ba2) * br2, by2, rzB + Math.sin(ba2) * br2 * 0.85, (isMoss ? 0.12 : 0.25) * shB, (isMoss ? 0.33 : 0.28) * shB, (isMoss ? 0.21 : 0.31) * shB, 1.52);
        }
        // Lakeside reeds & cattails growing from the wet rim bank
        if (rk % 2 === 0) {
          for (var rdT = 0; rdT < 9; rdT++) {
            var rdx = rxB + (hash(24, rk * 10 + rdT, 1) - 0.5) * 10;
            var rdz = rzB + (hash(24, rk * 10 + rdT, 2) - 0.5) * 10;
            var rdh = 4.5 + hash(24, rk * 10 + rdT, 3) * 5.2;
            for (var rds = 0; rds < 6; rds++) {
              var uRd = rds / 5;
              wdPos.push(rdx, TARN_Y - 0.5 + uRd * rdh, rdz);
              wdCol.push(0.16, 0.42, 0.24); wdAmp.push(0.35 * uRd); wdPhase.push(rk + rdT * 0.4);
            }
            addP(rdx, TARN_Y - 0.5 + rdh, rdz, 0.36, 0.20, 0.10, 1.6);
          }
        }
      }
      // Liquid mirror water surface: 18,000 directional wave-stroked particles + shallow turquoise shore edge
      for (var tp = 0; tp < 18000; tp++) {
        var ta = hash(22, tp, 1) * Math.PI * 2, trN = Math.sqrt(hash(22, tp, 2));
        var eScW = tarnEdgeScale(ta);
        var wxT = TARN_X + Math.cos(ta) * trN * TARN_RX * eScW;
        var wzT = TARN_Z + Math.sin(ta) * trN * TARN_RZ * eScW;
        var phT = hash(22, tp, 4) * 6.283;
        var edgeT = smooth((trN - 0.72) / 0.28);
        dwPos.push(wxT, TARN_Y, wzT);
        dwCol.push(0.018 + 0.045 * edgeT, 0.055 + 0.14 * edgeT, 0.10 + 0.16 * edgeT);
        dwPhase.push(phT);
        if (tp % 14 === 0 || (trN > 0.94 && tp % 4 === 0)) {
          wtPos.push(wxT, TARN_Y + 0.10, wzT);
          wtCol.push(0.42, 0.76, 0.90); wtPhase.push(phT); wtKind.push(0);
        }
      }

      // ---- GRAND ARCHED WOODEN & STONE LANTERN FOOTBRIDGE ACROSS THE BLACK TARN (z 735..1125) ----
      var bridgeDeckSpan = BRIDGE_Z1 - BRIDGE_Z0;
      for (var bzSeg = 0; bzSeg < 9; bzSeg++) {
        var zA = BRIDGE_Z0 + (bzSeg / 9) * bridgeDeckSpan;
        var zB = BRIDGE_Z0 + ((bzSeg + 1) / 9) * bridgeDeckSpan;
        var zM = (zA + zB) * 0.5;
        var segLen = (zB - zA) + 2;
        var deckOcc = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.0, segLen), occMat);
        deckOcc.position.set(pathX(zM), walkDeckY(zM) - 1.15, zM);
        deckOcc.rotation.y = Math.atan2(pathX(zB) - pathX(zA), zB - zA);
        deckOcc.rotation.x = -Math.atan2(walkDeckY(zB) - walkDeckY(zA), zB - zA);
        deckOcc.renderOrder = 0;
        forestGroup.add(deckOcc);
      }
      // 4 pairs of stone piers anchored down to the pond floor + concentric water ripples around piers
      var pierZs = [785, 880, 980, 1075];
      for (var pi = 0; pi < pierZs.length; pi++) {
        var pzBr = pierZs[pi], pxBr = pathX(pzBr), pyBr = walkDeckY(pzBr);
        for (var psBr = -1; psBr <= 1; psBr += 2) {
          var pierX = pxBr + psBr * 7.6;
          var pOcc = new THREE.Mesh(new THREE.BoxGeometry(4.2, pyBr + 18, 4.2), occMat);
          pOcc.position.set(pierX, (pyBr - 18) * 0.5, pzBr);
          pOcc.renderOrder = 0; forestGroup.add(pOcc);
          for (var ppBr = 0; ppBr < 190; ppBr++) {
            var pU = hash(28, pi * 400 + psBr * 200 + ppBr, 1);
            var pA = hash(28, pi * 400 + psBr * 200 + ppBr, 2) * Math.PI * 2;
            var pRadB = 2.4 - pU * 0.55;
            var pY = -18 + pU * (pyBr + 17.6);
            var wet = pY < TARN_Y + 1.2 ? 0.65 : 1.0;
            addP(pierX + Math.cos(pA) * pRadB, pY, pzBr + Math.sin(pA) * pRadB, 0.24 * wet, 0.26 * wet, 0.30 * wet, 1.5);
          }
          // Water ripple glints where the stone pier enters the water
          for (var wr = 1; wr <= 3; wr++) {
            var wrR = 3.2 + wr * 3.0;
            for (var wa = 0; wa < 24; wa++) {
              var wAng = (wa / 24) * Math.PI * 2;
              wtPos.push(pierX + Math.cos(wAng) * wrR, TARN_Y + 0.16, pzBr + Math.sin(wAng) * wrR);
              wtCol.push(0.46, 0.80, 0.92); wtPhase.push(wr * 1.4 + wa * 0.25); wtKind.push(1);
            }
          }
        }
      }
      // Curved wooden plank deck, under-arch timber ribs, & open handrail balusters
      for (var brZ = BRIDGE_Z0; brZ <= BRIDGE_Z1; brZ += 1.25) {
        var bxC = pathX(brZ), byC = walkDeckY(brZ);
        for (var pkX = -7; pkX <= 7; pkX++) {
          var pSh = 0.84 + hash(29, Math.round(brZ * 10) + pkX, 1) * 0.30;
          addP(bxC + pkX * 1.08, byC - 0.15, brZ, 0.30 * pSh, 0.20 * pSh, 0.13 * pSh, 1.48);
        }
        // Curved side arch stringers & top wooden handrails (+2.9u high, open view down to water)
        for (var sBr = -1; sBr <= 1; sBr += 2) {
          addP(bxC + sBr * 7.8, byC - 0.85, brZ, 0.22, 0.15, 0.10, 1.55);
          addP(bxC + sBr * 7.8, byC + 2.85, brZ, 0.32, 0.22, 0.14, 1.5);
          if (Math.round(brZ) % 14 === 0) {
            for (var bpH = 0; bpH <= 6; bpH++) {
              addP(bxC + sBr * 7.8, byC + (bpH / 6) * 2.85, brZ, 0.26, 0.18, 0.12, 1.48);
            }
          }
        }
      }
      // 6 Hanging Bridge Lanterns + warm golden rippled water reflections directly underneath the bridge!
      var brLanternZs = [775, 845, 915, 955, 1020, 1085];
      for (var blI = 0; blI < brLanternZs.length; blI++) {
        var blz = brLanternZs[blI], blSide = blI % 2 === 0 ? -1 : 1;
        var blx = pathX(blz) + blSide * 8.1, bly = walkDeckY(blz);
        for (var psB = 0; psB < 24; psB++) {
          var puB = psB / 23;
          addP(blx - blSide * Math.pow(puB, 2.0) * 2.2, bly + puB * 13.5, blz, 0.28, 0.19, 0.12, 1.55);
        }
        var bOrbX = blx - blSide * 2.2, bOrbY = bly + 11.4;
        for (var blb = 0; blb < 24; blb++) {
          var bAng = hash(30, blI * 30 + blb, 1) * Math.PI * 2, bRad = hash(30, blI * 30 + blb, 2) * 1.5;
          addG(bOrbX + Math.cos(bAng) * bRad, bOrbY + (hash(30, blI * 30 + blb, 3) - 0.5) * 2.2, blz + Math.sin(bAng) * bRad, 1.0, 0.80, 0.42, 4.0);
        }
        // Shimmering golden lantern reflection column across the water surface below
        for (var rfl = 0; rfl < 44; rfl++) {
          var rfOffZ = (hash(30, blI * 60 + rfl, 4) - 0.5) * 46;
          var rfOffX = (hash(30, blI * 60 + rfl, 5) - 0.5) * 5.0;
          wtPos.push(bOrbX + rfOffX, TARN_Y + 0.12, blz + rfOffZ);
          wtCol.push(0.98, 0.74, 0.34); wtPhase.push(rfl * 0.4 + blI); wtKind.push(0);
        }
      }
      // Subtle inverted emerald tree-line reflection streaks on the outer pond water
      for (var trf = 0; trf < 900; trf++) {
        var tra = hash(35, trf, 1) * Math.PI * 2;
        var trNorm = 0.76 + hash(35, trf, 2) * 0.20;
        var trSc = tarnEdgeScale(tra);
        var trX = TARN_X + Math.cos(tra) * trNorm * TARN_RX * trSc;
        var trZ = TARN_Z + Math.sin(tra) * trNorm * TARN_RZ * trSc;
        wtPos.push(trX, TARN_Y + 0.06, trZ);
        wtCol.push(0.09, 0.34, 0.24); wtPhase.push(trf * 0.2); wtKind.push(0);
      }

      // Lush circular lily pads (placed cleanly outside the bridge corridor!) + lotus blossoms
      var pads = [];
      for (var pd = 0; pd < 28; pd++) {
        var pa = (pd / 28) * Math.PI * 2 + 0.22;
        var pSc = tarnEdgeScale(pa), prNorm = 0.32 + (pd % 4) * 0.15;
        var pxP = TARN_X + Math.cos(pa) * prNorm * TARN_RX * pSc;
        var pzP = TARN_Z + Math.sin(pa) * prNorm * TARN_RZ * pSc;
        if (Math.abs(pxP - pathX(pzP)) < 22) continue;
        pads.push({ x: pxP, z: pzP });
        for (var pp = 0; pp < 42; pp++) {
          var pAng = hash(25, pd * 50 + pp, 1) * Math.PI * 2, pRad = Math.sqrt(hash(25, pd * 50 + pp, 2)) * 5.2;
          addP(pxP + Math.cos(pAng) * pRad, TARN_Y + 0.26, pzP + Math.sin(pAng) * pRad, 0.14, 0.48, 0.26, 1.55);
        }
        if (pd % 4 === 0) addP(pxP + 1.2, TARN_Y + 0.55, pzP - 0.8, 0.88, 0.58, 0.72, 1.7);
      }

      // Submerged 3D Diving Pond Fish (18 fish, 10 volumetric body points each — diving & surfacing in 3D!)
      var fishData = [];
      for (var fsh = 0; fsh < 18; fsh++) {
        fishData.push({
          cx: TARN_X + (hash(26, fsh, 1) - 0.5) * 165,
          cz: TARN_Z + (hash(26, fsh, 2) - 0.5) * 145,
          rx: 22 + hash(26, fsh, 3) * 38,
          rz: 20 + hash(26, fsh, 4) * 34,
          baseDepth: 3.4 + hash(26, fsh, 5) * 3.0,
          diveAmp: 2.2 + hash(26, fsh, 6) * 2.0,
          diveFreq: 0.45 + hash(26, fsh, 7) * 0.35,
          speed: 0.08 + hash(26, fsh, 8) * 0.06,
          phase: hash(26, fsh, 9) * Math.PI * 2,
          isGold: fsh % 2 === 0
        });
      }
      var fishPos = new Float32Array(18 * 10 * 3), fishCol = new Float32Array(18 * 10 * 3), fishSz = new Float32Array(18 * 10);
      for (var fsh2 = 0; fsh2 < 18; fsh2++) {
        var isG = fishData[fsh2].isGold;
        for (var seg = 0; seg < 10; seg++) {
          var idx = (fsh2 * 10 + seg) * 3;
          fishCol[idx] = isG ? 0.86 : 0.58;
          fishCol[idx + 1] = isG ? 0.44 : 0.74;
          fishCol[idx + 2] = isG ? 0.16 : 0.84;
          fishSz[fsh2 * 10 + seg] = seg < 5 ? 1.8 : 1.35;
        }
      }
      var fishGeo = new THREE.BufferGeometry();
      fishGeo.setAttribute('position', new THREE.BufferAttribute(fishPos, 3));
      fishGeo.setAttribute('color', new THREE.BufferAttribute(fishCol, 3));
      fishGeo.setAttribute('aSize', new THREE.BufferAttribute(fishSz, 1));
      var fishPts = new THREE.Points(fishGeo, shaders.staticMat);
      fishPts.renderOrder = 2;
      forestGroup.add(fishPts);

      // Grounded Pond Frogs (just 3 calm frogs resting quietly on select lily pads!)
      var frogData = [];
      for (var frg = 0; frg < 3; frg++) {
        var pA = pads[(frg * 5) % pads.length], pB = pads[(frg * 5 + 1) % pads.length];
        frogData.push({ ax: pA.x, az: pA.z, bx: pB.x, bz: pB.z, phase: frg * 2.1, rate: 0.08 + frg * 0.015 });
      }
      var frogPos = new Float32Array(3 * 5 * 3), frogCol = new Float32Array(3 * 5 * 3), frogSz = new Float32Array(3 * 5);
      for (var frg2 = 0; frg2 < 3; frg2++) {
        for (var fp2 = 0; fp2 < 5; fp2++) {
          var fIdx = (frg2 * 5 + fp2) * 3;
          frogCol[fIdx] = fp2 === 0 ? 0.34 : 0.24;
          frogCol[fIdx + 1] = fp2 === 0 ? 0.74 : 0.58;
          frogCol[fIdx + 2] = 0.22;
          frogSz[frg2 * 5 + fp2] = fp2 === 0 ? 2.0 : 1.5;
        }
      }
      var frogGeo = new THREE.BufferGeometry();
      frogGeo.setAttribute('position', new THREE.BufferAttribute(frogPos, 3));
      frogGeo.setAttribute('color', new THREE.BufferAttribute(frogCol, 3));
      frogGeo.setAttribute('aSize', new THREE.BufferAttribute(frogSz, 1));
      var frogPts = new THREE.Points(frogGeo, shaders.staticMat);
      frogPts.renderOrder = 2;
      forestGroup.add(frogPts);

      var ffGeo = new THREE.BufferGeometry();
      var ffPos = new Float32Array(worldData.fireflies.length * 3);
      for (var ffi = 0; ffi < worldData.fireflies.length; ffi++) {
        var ff = worldData.fireflies[ffi];
        ffPos[ffi * 3] = ff.x; ffPos[ffi * 3 + 1] = ff.y; ffPos[ffi * 3 + 2] = ff.z;
      }
      ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
      var ffPoints = new THREE.Points(ffGeo, new THREE.PointsMaterial({
        size: 5.4, map: new THREE.CanvasTexture(makeFireflySprite()),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      ffPoints.renderOrder = 2;
      forestGroup.add(ffPoints);

      function addGroupPts(targetGroup, pos, col, mat, order, extra) {
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
        if (extra) for (var k in extra) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(extra[k]), 1));
        var p = new THREE.Points(geo, mat);
        p.renderOrder = order;
        targetGroup.add(p);
      }

      addGroupPts(forestGroup, wPos, wCol, shaders.staticMat, 1, { aSize: wSize });
      addGroupPts(forestGroup, gPos, gCol, shaders.glowMat, 2, { aSize: gSize });
      addGroupPts(forestGroup, wdPos, wdCol, shaders.windMat, 1, { aAmp: wdAmp, aPhase: wdPhase });
      addGroupPts(forestGroup, dwPos, dwCol, shaders.darkWaterMat, 1, { aPhase: dwPhase });
      addGroupPts(forestGroup, wtPos, wtCol, shaders.waterMat, 2, { aPhase: wtPhase, aKind: wtKind });
      scene.add(forestGroup);

      // ---- REALMS 0..18 (z 2000..17960) + CLIFF DESCENT (z 17960..19760) + REALM 19 ORRERY (z 19760..20600) ----
      var zones = [{
        group: forestGroup, zMin: -60, zMax: FOREST_END_Z + 140,
        bgColor: new THREE.Color(0x060b12), fogColor: new THREE.Color(0x070d15), fogDensity: 0.00070, skyAlpha: 0.94,
        particleCount: (wPos.length + gPos.length + wdPos.length + dwPos.length + wtPos.length + ffPos.length) / 3
      }];

      for (var ri = 0; ri < 19; ri++) {
        var rZone = Realms.buildRealmZone(THREE, ri, pathX, walkDeckY, shaders, occMat);
        rZone.bgColor = new THREE.Color(rZone.meta.bg);
        rZone.fogColor = new THREE.Color(rZone.meta.fog);
        rZone.fogDensity = rZone.meta.density;
        rZone.skyAlpha = rZone.meta.sky;
        rZone.group.visible = false;
        scene.add(rZone.group);
        zones.push(rZone);
      }

      // ---- FINALE CLIFF PRECIPICE DESCENT ZONE (z 17960..19760) ----
      var descentGroup = new THREE.Group();
      var dPos = [], dCol = [], dSize = [], dGPos = [], dGCol = [], dGSize = [], dDWPos = [], dDWCol = [], dDWPh = [], dWPos = [], dWCol = [], dWPh = [], dWK = [];
      var edgeCenterX = pathX(CLIFF_EDGE_Z);
      var cliffOcc = new THREE.Mesh(new THREE.BoxGeometry(620, 72, 120), occMat);
      cliffOcc.position.set(edgeCenterX, 38, CLIFF_EDGE_Z - 45); cliffOcc.renderOrder = 0; descentGroup.add(cliffOcc);
      for (var cw = 0; cw < 6800; cw++) {
        var cxW = edgeCenterX + (hash(31, cw, 1) - 0.5) * 620, cuW = hash(31, cw, 2);
        var czW = CLIFF_EDGE_Z + cuW * 135 + (hash(31, cw, 3) - 0.5) * 14;
        var cyW = CLIFF_TOP_Y * (1 - cuW) + 5.0 * cuW, shW = 0.8 + hash(31, cw, 4) * 0.35;
        dPos.push(cxW, cyW, czW); dCol.push(0.18 * shW, 0.22 * shW, 0.28 * shW); dSize.push(1.5);
      }
      for (var sw = 0; sw < 560; sw++) {
        var sz = CLIFF_EDGE_Z + (sw / 559) * (DESCENT_END_Z - CLIFF_EDGE_Z);
        var sx = pathX(sz, 'walk'), sy = walkDeckY(sz, 'walk');
        for (var sp = 0; sp < 7; sp++) {
          var off = (sp / 6 - 0.5) * 12;
          dPos.push(sx + off, sy, sz); dCol.push(0.30, 0.28, 0.26); dSize.push(1.4);
        }
        for (var sl = 1; sl <= 5; sl++) {
          dPos.push(sx + (hash(32, sw * 6 + sl, 1) - 0.5) * 16, sy - sl * 3.5, sz);
          dCol.push(0.16, 0.20, 0.25); dSize.push(1.45);
        }
        if (sw % 22 === 0) {
          dGPos.push(sx + 6.5, sy + 5.5, sz); dGCol.push(0.98, 0.80, 0.48); dGSize.push(2.8);
        }
      }
      // Dry rocky alpine valley floor beneath the cliff descent (no continuous under-path river)
      for (var vr = 0; vr < 450; vr++) {
        var rzD = CLIFF_EDGE_Z + 120 + (vr / 449) * (DESCENT_END_Z - CLIFF_EDGE_Z - 120);
        var rxD = pathX(rzD);
        for (var rix = -12; rix <= 12; rix++) {
          var pxD = rxD + rix * 14 + (hash(33, vr * 26 + rix, 1) - 0.5) * 8;
          dPos.push(pxD, 4.8 + Math.sin(pxD * 0.02 + rzD * 0.01) * 2.2, rzD);
          dCol.push(0.11, 0.16, 0.20); dSize.push(1.45);
        }
      }
      for (var dm = 0; dm < 6; dm++) {
        var dSide = dm % 2 === 0 ? -1 : 1, dmz = CLIFF_EDGE_Z + 280 + dm * 260;
        var dmx = pathX(dmz) + dSide * (390 + hash(34, dm, 1) * 140), dmh = 380 + hash(34, dm, 2) * 120;
        var dmOcc = new THREE.Mesh(new THREE.BoxGeometry(220, dmh * 0.78, 220), occMat);
        dmOcc.position.set(dmx, dmh * 0.39, dmz); dmOcc.renderOrder = 0; descentGroup.add(dmOcc);
        for (var dp = 0; dp < 1500; dp++) {
          var du = Math.pow(hash(34, dm * 2000 + dp, 1), 0.82), da = hash(34, dm * 2000 + dp, 2) * Math.PI * 2;
          var dr = (0.35 + hash(34, dm * 2000 + dp, 3) * 0.65) * (1 - du * 0.85), tS = smooth((du - 0.56) / 0.44);
          dPos.push(dmx + Math.cos(da) * dr * 220, du * dmh, dmz + Math.sin(da) * dr * 220);
          dCol.push(0.11 * (1 - tS) + 0.32 * tS, 0.16 * (1 - tS) + 0.40 * tS, 0.22 * (1 - tS) + 0.50 * tS);
          dSize.push(1.55 + tS * 0.45);
        }
      }
      addGroupPts(descentGroup, dPos, dCol, shaders.staticMat, 1, { aSize: dSize });
      addGroupPts(descentGroup, dGPos, dGCol, shaders.glowMat, 2, { aSize: dGSize });
      addGroupPts(descentGroup, dDWPos, dDWCol, shaders.darkWaterMat, 1, { aPhase: dDWPh });
      addGroupPts(descentGroup, dWPos, dWCol, shaders.waterMat, 2, { aPhase: dWPh, aKind: dWK });
      descentGroup.visible = false;
      scene.add(descentGroup);

      zones.push({
        group: descentGroup, zMin: CLIFF_EDGE_Z - 140, zMax: DESCENT_END_Z + 140,
        bgColor: new THREE.Color(0x050a14), fogColor: new THREE.Color(0x060f1d), fogDensity: 0.00060, skyAlpha: 0.98,
        particleCount: (dPos.length + dGPos.length + dDWPos.length + dWPos.length) / 3
      });

      var orreryZone = Realms.buildRealmZone(THREE, 19, pathX, walkDeckY, shaders, occMat);
      orreryZone.bgColor = new THREE.Color(orreryZone.meta.bg);
      orreryZone.fogColor = new THREE.Color(orreryZone.meta.fog);
      orreryZone.fogDensity = orreryZone.meta.density;
      orreryZone.skyAlpha = orreryZone.meta.sky;
      orreryZone.group.visible = false;
      scene.add(orreryZone.group);
      zones.push(orreryZone);

      engine = {
        THREE: THREE, renderer: renderer, scene: scene, camera: camera,
        uniforms: sharedUniforms, ffGeo: ffGeo, ffBase: worldData.fireflies,
        fishGeo: fishGeo, fishData: fishData, frogGeo: frogGeo, frogData: frogData,
        zones: zones, forestGroup: forestGroup, skyDome: skyDome, pgGroup: pgGroup
      };
      queue();
    }

    function queue() {
      if (!raf && unlocked && !doc.hidden) raf = win.requestAnimationFrame(draw);
    }

    function updateHud(st) {
      var ch = '', hint = '';
      if (st.act === 1) {
        ch = '[ 01 // PINE VALLEY HILLS ]';
        hint = 'Walk slowly past glowing fantasy lanterns and deep forest fireflies';
      } else if (st.act === 2) {
        ch = '[ 02 // THE BLACK TARN ]';
        hint = 'Cross the arched lantern bridge over the pond · Drag to look anywhere, double-click to recenter';
      } else if (st.act === 3) {
        ch = '[ 03 // DEEP CEDAR CLEARING ]';
        hint = 'Lantern-lit woods opening smoothly onto twenty nocturnal realms';
      } else if (st.act === 23) {
        if (st.mode === 'paraglide') {
          ch = '[ 23A // PARAGLIDER DESCENT ]';
          hint = 'Soaring down from the cliff precipice toward The Half-Sunken Orrery';
        } else {
          ch = '[ 23B // CLIFF SWITCHBACK TRAIL ]';
          hint = 'Walking down the lantern-lit stone cliff path to the sanctuary basin';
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

      if (switchBtn) {
        switchBtn.classList.toggle('is-visible', st.act === 23 && descentMode !== null);
        switchBtn.textContent = descentMode === 'paraglide' ? 'Switch to Cliff Path' : 'Switch to Paraglider';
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
      if (jumpBottomBtn) jumpBottomBtn.classList.toggle('is-hidden', vis > 0.01 || promptShown);
      if (vis <= 0.01) {
        updateAudio({ p: 0, act: 1, realmIdx: -1 }, false);
        return;
      }

      var rawCamZ = Math.max(0, rawP) * TOTAL_END_Z;

      // Finale Cliff Precipice Gate right at z = 17960!
      if (rawCamZ >= CLIFF_EDGE_Z - 50 && rawCamZ <= CLIFF_EDGE_Z + 180 && descentMode === null) {
        if (choiceBar) choiceBar.classList.add('is-visible');
        if (rawCamZ > CLIFF_EDGE_Z + 15) {
          var clampTop = track.offsetTop + ((CLIFF_EDGE_Z + 15) / TOTAL_END_Z) * trackRange;
          win.scrollTo({ top: Math.round(clampTop), behavior: 'auto' });
          rawP = (CLIFF_EDGE_Z + 15) / TOTAL_END_Z;
        }
      } else if (choiceBar && (rawCamZ < CLIFF_EDGE_Z - 80 || descentMode !== null)) {
        choiceBar.classList.remove('is-visible');
      }

      if (autoGlideActive && descentMode === 'paraglide') {
        if (rawCamZ < DESCENT_END_Z) win.scrollBy(0, Math.max(3, vh * 0.008));
        else autoGlideActive = false;
      }

      var st = cameraState(Math.max(0, rawP), descentMode || 'walk');
      updateHud(st);
      updateAudio(st, true);

      lookOffsetX += (targetLookX - lookOffsetX) * 0.08;
      lookOffsetY += (targetLookY - lookOffsetY) * 0.08;
      dragYaw += (targetDragYaw - dragYaw) * 0.15;
      dragPitch += (targetDragPitch - dragPitch) * 0.15;

      if (engine) {
        var t = now * 0.001;
        engine.uniforms.uTime.value = t;

        // Progressive scroll-driven Rain intensity inside Viaduct of Mist & Rain (realmIdx === 12)
        if (Realms && Realms.realmBounds) {
          var r12b = Realms.realmBounds(12);
          var rainU = clamp((st.camZ - r12b.z0) / (r12b.z1 - r12b.z0), 0, 1);
          engine.uniforms.uRainIntensity.value = 0.12 + rainU * 0.88;
        }

        var activeIdx = st.act <= 3 ? 0 : (st.act === 23 ? 20 : (st.realmIdx === 19 ? 21 : st.realmIdx + 1));
        var activeZ = engine.zones[activeIdx];
        var nextZ = engine.zones[Math.min(engine.zones.length - 1, activeIdx + 1)];
        var blendNext = smooth((st.camZ - (activeZ.zMax - 320)) / 320);

        engine.scene.background.copy(activeZ.bgColor).lerp(nextZ.bgColor, blendNext);
        engine.scene.fog.color.copy(activeZ.fogColor).lerp(nextZ.fogColor, blendNext);
        engine.scene.fog.density = activeZ.fogDensity * (1 - blendNext) + nextZ.fogDensity * blendNext;
        engine.uniforms.uFogColor.value.copy(engine.scene.fog.color);
        engine.uniforms.uFogDensity.value = engine.scene.fog.density;
        engine.uniforms.uSkyAlpha.value = activeZ.skyAlpha * (1 - blendNext) + nextZ.skyAlpha * blendNext;

        engine.skyDome.position.set(st.camX, 0, st.camZ);

        if (st.act === 23 && st.mode === 'paraglide') {
          engine.pgGroup.visible = true;
          engine.pgGroup.position.set(st.camX, st.camY, st.camZ);
          engine.pgGroup.rotation.z = -lookOffsetX * 0.7;
        } else {
          engine.pgGroup.visible = false;
        }

        for (var zi = 0; zi < engine.zones.length; zi++) {
          var zn = engine.zones[zi];
          zn.group.visible = (zn.zMax >= st.camZ - 240 && zn.zMin <= st.camZ + 1950);
        }

        if (engine.forestGroup.visible) {
          var pos = engine.ffGeo.attributes.position.array;
          for (var fi = 0; fi < engine.ffBase.length; fi++) {
            var fb = engine.ffBase[fi];
            pos[fi * 3] = fb.x + Math.sin(t * 1.4 + fb.phase) * 7;
            pos[fi * 3 + 1] = fb.y + Math.cos(t * 1.1 + fb.phase) * 4;
          }
          engine.ffGeo.attributes.position.needsUpdate = true;

          // Update 3D diving & surfacing pond fish inside The Black Tarn
          var fArr = engine.fishGeo.attributes.position.array;
          for (var fsh = 0; fsh < engine.fishData.length; fsh++) {
            var fd = engine.fishData[fsh];
            var th = t * fd.speed + fd.phase;
            var fxC = fd.cx + Math.cos(th) * fd.rx;
            var fzC = fd.cz + Math.sin(th) * fd.rz;
            var fyC = TARN_Y - fd.baseDepth + Math.sin(t * fd.diveFreq + fd.phase) * fd.diveAmp;
            var vx = -Math.sin(th) * fd.rx * fd.speed;
            var vz = Math.cos(th) * fd.rz * fd.speed;
            var vy = Math.cos(t * fd.diveFreq + fd.phase) * fd.diveAmp * fd.diveFreq;
            var vLen = Math.max(0.01, Math.hypot(vx, vy, vz));
            var fx = vx / vLen, fy = vy / vLen, fz = vz / vLen;
            var sx = -fz, sz = fx;
            var wag = Math.sin(t * 4.2 + fd.phase) * 0.45;
            // 10 volumetric points per fish: head, upper/lower dorsal, left/right flanks, mid-spine, tail fork
            var bodyPts = [
              [1.3, 0.1, 0], [0.5, 0.45, 0], [0.5, -0.35, 0], [0.3, 0.05, 0.55], [0.3, 0.05, -0.55],
              [-0.4, 0.1, wag * 0.3], [-1.1, 0.0, wag * 0.7], [-1.8, 0.35, wag], [-1.8, -0.35, wag], [-2.2, 0.0, wag * 1.1]
            ];
            for (var seg = 0; seg < 10; seg++) {
              var bp3 = bodyPts[seg];
              var idx = (fsh * 10 + seg) * 3;
              fArr[idx] = fxC + fx * bp3[0] + sx * bp3[2];
              fArr[idx + 1] = fyC + fy * bp3[0] + bp3[1];
              fArr[idx + 2] = fzC + fz * bp3[0] + sz * bp3[2];
            }
          }
          engine.fishGeo.attributes.position.needsUpdate = true;

          // Update grounded frogs: rest calmly on lily pads 80% of the time, short low hop 20% of the time!
          var gArr = engine.frogGeo.attributes.position.array;
          for (var frg = 0; frg < engine.frogData.length; frg++) {
            var gd = engine.frogData[frg];
            var cyc = (t * gd.rate + gd.phase) % 2.0;
            var segDir = cyc < 1.0;
            var uSeg = segDir ? cyc : (cyc - 1.0);
            var hopU = clamp((uSeg - 0.80) / 0.20, 0, 1);
            var startX = segDir ? gd.ax : gd.bx, startZ = segDir ? gd.az : gd.bz;
            var endX = segDir ? gd.bx : gd.ax, endZ = segDir ? gd.bz : gd.az;
            var fxP = startX + (endX - startX) * smooth(hopU);
            var fzP = startZ + (endZ - startZ) * smooth(hopU);
            var fyP = TARN_Y + 0.42 + Math.sin(hopU * Math.PI) * 1.35;
            var offs = [[0, 0.25, 0.3], [-0.45, 0, -0.35], [0.45, 0, -0.35], [-0.28, 0.05, 0.25], [0.28, 0.05, 0.25]];
            for (var fp2 = 0; fp2 < 5; fp2++) {
              var gIdx = (frg * 5 + fp2) * 3;
              gArr[gIdx] = fxP + offs[fp2][0];
              gArr[gIdx + 1] = fyP + offs[fp2][1];
              gArr[gIdx + 2] = fzP + offs[fp2][2];
            }
          }
          engine.frogGeo.attributes.position.needsUpdate = true;
        }

        engine.camera.position.set(st.camX, st.camY, st.camZ);
        var dx = st.lookX - st.camX, dy = st.lookY - st.camY, dz = st.lookZ - st.camZ;
        var baseYaw = Math.atan2(dx, dz), basePitch = Math.atan2(dy, Math.max(1, Math.hypot(dx, dz)));
        var yaw = baseYaw + lookOffsetX + dragYaw;
        var pitch = clamp(basePitch + lookOffsetY + dragPitch, -1.42, 1.42);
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
