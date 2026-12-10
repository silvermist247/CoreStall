/* Three.js WebGL Persistent Old-Growth Forest (with Towering POI Lanterns, Glowing Flora & Nurse Logs,
   Deep Pond Fish & Frogs), Starry Sky Dome, and 20 Monumental Nocturnal/Water Realms
   continuing smoothly through the Half-Sunken Orrery. */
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
  var TOTAL_END_Z = 14600;
  var TARN_X = -115;
  var TARN_Z = 930;
  var TARN_RX = 240;
  var TARN_RZ = 210;
  var TARN_Y = 3.2;
  var BRIDGE_Z0 = 670;
  var BRIDGE_Z1 = 1190;

  function tarnEdgeScale(ang) {
    return 1.0 + 0.11 * Math.sin(ang * 3 + 0.6) + 0.07 * Math.cos(ang * 5 - 0.4);
  }

  function tarnNormDist(x, z) {
    var dx = (x - TARN_X) / TARN_RX;
    var dz = (z - TARN_Z) / TARN_RZ;
    var ang = Math.atan2(dz, dx);
    return Math.hypot(dx, dz) / tarnEdgeScale(ang);
  }

  function pathX(z) {
    if (z <= FOREST_END_Z) {
      var u = clamp(z / FOREST_END_Z, 0, 1);
      var envF = 1 - smooth((u - 0.85) / 0.15);
      var baseF = Math.sin(u * Math.PI * 1.45) * -175 - (1 - smooth(u / 0.48)) * 125;
      var weaveF = Math.sin(u * Math.PI * 4.5) * 78 * Math.sin(u * Math.PI);
      return (baseF + weaveF) * envF;
    }
    var rZ = z - FOREST_END_Z;
    var env = smooth(rZ / 240);
    return (Math.sin(rZ * 0.0044) * 135 + Math.sin(rZ * 0.0092 + 0.7) * 52 + Math.cos(rZ * 0.0021) * 38 - 38) * env;
  }

  function walkDeckY(z) {
    if (z <= FOREST_END_Z) {
      var blendOut = smooth((z - 1550) / 450);
      var fY = Math.max(TARN_Y + 2.4, terrainHeight(pathX(z), z));
      if (z >= BRIDGE_Z0 && z <= BRIDGE_Z1) {
        var uB = clamp((z - BRIDGE_Z0) / (BRIDGE_Z1 - BRIDGE_Z0), 0, 1);
        var startY = Math.max(TARN_Y + 2.4, terrainHeight(pathX(BRIDGE_Z0), BRIDGE_Z0));
        var endY = Math.max(TARN_Y + 2.4, terrainHeight(pathX(BRIDGE_Z1), BRIDGE_Z1));
        var rampBase = startY * (1 - uB) + endY * uB;
        var arch = Math.sin(uB * Math.PI) * 8.2;
        fY = rampBase + arch;
      }
      return fY * (1 - blendOut) + 8.5 * blendOut;
    }
    var rZ = z - FOREST_END_Z;
    // Rolling dry-trail elevation between bridges & basins so the trail dips and climbs naturally
    var hillEnv = smooth(rZ / 180);
    var bridges = [
      [2040, 2780, 0.0],
      [3280, 3580, 3.8], [3920, 4360, 3.8], [4630, 5100, 3.4], [5440, 6120, 3.4],
      [6340, 6840, 3.6], [7960, 8640, 1.9], [10490, 11150, 2.1], [12160, 12840, 1.8],
      [12990, 13690, 2.8], [13840, 14480, 2.0]
    ];
    var onBridge = 0;
    var archLift = 0;
    for (var bi = 0; bi < bridges.length; bi++) {
      var b0 = bridges[bi][0], b1 = bridges[bi][1];
      if (z >= b0 - 160 && z <= b1 + 160) {
        var fadeB = smooth((z - (b0 - 160)) / 160) * (1 - smooth((z - b1) / 160));
        if (fadeB > onBridge) onBridge = fadeB;
      }
      if (z > b0 && z < b1) {
        var uBr = clamp((z - b0) / (b1 - b0), 0, 1);
        archLift += (1 - Math.cos(uBr * Math.PI * 2)) * bridges[bi][2];
      }
    }
    var hillRoll = (Math.sin(rZ * 0.0046) * 2.2 + Math.cos(rZ * 0.0094 + 0.4) * 1.1 + 3.3) * hillEnv * (1 - onBridge);
    return 8.5 + hillRoll + archLift;
  }

  function terrainHeight(x, z) {
    var trailX = z <= FOREST_END_Z + 80 ? pathX(clamp(z, 0, FOREST_END_Z)) : 0;
    var trailDist = z <= FOREST_END_Z + 80 ? Math.abs(x - trailX) : 999;
    var carve = z <= FOREST_END_Z + 80 ? smooth((trailDist - 12) / 64) : 1;
    var rolling = (
      Math.sin((x - trailX) * 0.0075 + Math.sin(z * 0.006) * 1.6) * 34 +
      Math.cos(x * 0.011 - z * 0.0078) * 20 +
      Math.sin(x * 0.022 + z * 0.017) * 9.5 +
      Math.cos(x * 0.038 + z * 0.031) * 4.0 +
      24
    ) * carve;
    var rollingTrail = Math.sin(z * 0.0048) * 8.4 + Math.cos(z * 0.0096) * 3.8 + 8.5;
    var h = Math.max(rollingTrail, rolling);

    var rNorm = tarnNormDist(x, z);
    if (rNorm < 1.45) {
      var rimBell = Math.exp(-Math.pow((rNorm - 1.12) / 0.16, 2)) * (1 - smooth((trailDist < 22 ? (22 - trailDist) / 22 : 0))) * 9.2;
      h += rimBell;
      if (rNorm < 1.18) {
        var bowlDepth = -26.0 + Math.pow(clamp(rNorm, 0, 1), 1.55) * 32.0;
        var bowlBlend = 1 - smooth((rNorm - 0.96) / 0.22);
        h = h * (1 - bowlBlend) + bowlDepth * bowlBlend;
      }
    }
    if (z > 1760) {
      var taper = smooth((z - 1760) / 260);
      h = h * (1 - taper) + 5.8 * taper;
    }
    return h;
  }

  function frissonThresholds(camZ) {
    // Threshold Compression -> Cathedral Release before monumental realms (Twin Falls, Sky-Arch, Singularity, Orrery)
    var gates = [2840, 5360, 10400, 13760];
    var camOffset = 0;
    var bloom = 0;
    var gravitas = 1.0;
    for (var i = 0; i < gates.length; i++) {
      var d = camZ - gates[i];
      if (d > -200 && d < 0) {
        var uPre = (d + 200) / 200;
        camOffset -= Math.sin(uPre * Math.PI) * 1.8;
        gravitas = Math.min(gravitas, 0.72);
      } else if (d >= 0 && d < 260) {
        var uPost = d / 260;
        var lift = Math.sin(uPost * Math.PI);
        camOffset += lift * 2.2;
        bloom = Math.max(bloom, lift);
        gravitas = Math.min(gravitas, 0.60 + 0.40 * (1 - lift));
      }
    }
    // Landmark gravitas slow-down at Black Tarn crest & Orrery sanctuary
    if (camZ > 840 && camZ < 1020) gravitas = Math.min(gravitas, 0.68);
    if (camZ > 14000 && camZ < 14350) {
      gravitas = Math.min(gravitas, 0.62);
      bloom = Math.max(bloom, Math.sin(((camZ - 14000) / 350) * Math.PI) * 0.9);
    }
    return { camOffset: camOffset, bloom: bloom, gravitas: gravitas };
  }

  function cameraState(p) {
    p = clamp(p, 0, 1);
    var camZ = p * TOTAL_END_Z;
    var camX = pathX(camZ);
    var fr = frissonThresholds(camZ);
    var camY = walkDeckY(camZ) + 12.5 + fr.camOffset + (camZ <= FOREST_END_Z ? Math.sin(p * Math.PI * 160) * 0.28 : 0);

    var az = Math.min(TOTAL_END_Z + 120, camZ + 92);
    var lookX = pathX(az);
    var lookY = walkDeckY(az) + 13.5;
    var lookZ = az;

    if (camZ > 560 && camZ < 1280) {
      var tarnGlance = Math.sin(clamp((camZ - 560) / 720, 0, 1) * Math.PI) * 0.32;
      lookX = lookX * (1 - tarnGlance) + (TARN_X - 24) * tarnGlance;
      lookY = lookY * (1 - tarnGlance) + (TARN_Y + 4) * tarnGlance;
      lookZ = lookZ * (1 - tarnGlance) + TARN_Z * tarnGlance;
    }

    var realmIdx = -1;
    var act = 1;
    if (camZ < FOREST_END_Z) {
      act = camZ < 640 ? 1 : (camZ < 1350 ? 2 : 3);
    } else {
      realmIdx = clamp(Math.floor((camZ - FOREST_END_Z) / 840), 0, 14);
      act = 4 + realmIdx;
    }

    if (realmIdx >= 0) {
      var b = Realms ? Realms.realmBounds(realmIdx) : { z0: 2000 + realmIdx * 840, z1: 2000 + (realmIdx + 1) * 840 };
      var localU = clamp((camZ - b.z0) / Math.max(1, b.z1 - b.z0), 0, 1);
      var focus = Math.sin(localU * Math.PI);
      if (realmIdx === 0) { lookX += focus * 18; lookY -= focus * 3; }
      else if (realmIdx === 1) { lookX -= focus * 24; lookY += focus * 16; }
      else if (realmIdx === 3) { lookY += focus * 30; }
      else if (realmIdx === 4) { lookY += focus * 16; }
      else if (realmIdx === 7) { lookX += focus * 22; lookY += focus * 14; }
      else if (realmIdx === 9) { lookY += focus * 22; }
      else if (realmIdx === 10) { lookY += focus * 26; }
      else if (realmIdx === 11) { lookX -= focus * 24; lookY += focus * 14; }
      else if (realmIdx === 13) { lookY += focus * 28; }
      else if (realmIdx === 14) { lookX += focus * 22; lookY -= focus * 4; }
    }

    return {
      p: p, act: act, realmIdx: realmIdx, mode: 'walk',
      camX: camX, camY: camY, camZ: camZ,
      lookX: lookX, lookY: lookY, lookZ: lookZ
    };
  }

  function buildWorldData() {
    var trees = [];
    for (var i = 0; i < 620; i++) {
      var z = 15 + i * 3.25 + (hash(3, i, 1) - 0.5) * 4;
      var side = i % 2 === 0 ? -1 : 1;
      var lane = 24 + Math.pow(hash(3, i, 2), 0.92) * 380;
      var tx = pathX(z) + side * lane;
      var ty = terrainHeight(tx, z);
      if (tarnNormDist(tx, z) < 1.07) continue;
      if (ty < 0.2) continue;
      if (z > FOREST_END_Z - 90 && Math.abs(tx - pathX(FOREST_END_Z)) < 70) continue;
      var sizeTier = hash(3, i, 4);
      var scTree = sizeTier < 0.26
        ? (0.42 + hash(3, i, 3) * 0.42)
        : (sizeTier < 0.74
          ? (1.15 + hash(3, i, 3) * 0.95)
          : (2.85 + hash(3, i, 3) * 1.75));
      trees.push({ x: tx, y: ty, z: z, scale: scTree });
    }

    var flora = [];
    for (var fl = 0; fl < 1650; fl++) {
      var flz = 18 + hash(5, fl, 1) * (FOREST_END_Z - 26);
      var flSide = fl % 2 === 0 ? -1 : 1;
      var inBackdrop = fl >= 860;
      var flDist = inBackdrop ? (65 + hash(5, fl, 2) * 235) : (10 + hash(5, fl, 2) * 68);
      var flx = pathX(flz) + flSide * flDist;
      if (tarnNormDist(flx, flz) < 1.04) continue;
      flora.push({
        x: flx,
        y: terrainHeight(flx, flz),
        z: flz,
        isFlower: hash(5, fl, 3) < 0.74,
        isMushroom: hash(5, fl, 5) < 0.58,
        hueKind: hash(5, fl, 4)
      });
    }

    var fireflies = [];
    for (var f = 0; f < 96; f++) {
      var fz = 35 + hash(9, f, 1) * (FOREST_END_Z - 90);
      var deep = f >= 48;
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
    var jumpBottomBtn = doc.getElementById('tempJumpBottomBtn');
    var inspectTourBtn = doc.getElementById('inspectTourBtn');
    var inspectNextBtn = doc.getElementById('castleInspectNextBtn');
    var inspectAutoBtn = doc.getElementById('castleInspectAutoBtn');
    var inspectSpeedInput = doc.getElementById('castleInspectSpeed');
    var inspectSpeedLabel = doc.getElementById('castleInspectSpeedLabel');
    if (!bar || !btn || !track || !stage || !canvas) return;

    var INSPECT_POINTS = [
      { z: 220, yaw: 0.0, pitch: -0.04, label: '1/18 Act 01 Forest Lantern' },
      { z: 890, yaw: -0.18, pitch: -0.04, label: '2/18 Act 02 Black Tarn Bridge' },
      { z: 1620, yaw: 0.08, pitch: -0.02, label: '3/18 Act 03 Forest Clearing' },
      { z: 2220, yaw: 0.16, pitch: -0.02, label: '4/18 Act 04 Moon-Willow Curve' },
      { z: 3140, yaw: -0.12, pitch: 0.06, label: '5/18 Act 05 Twin Falls Gorge' },
      { z: 3960, yaw: 0.14, pitch: -0.04, label: '6/18 Act 06 Reed River Bridge' },
      { z: 4780, yaw: 0.0, pitch: 0.04, label: '7/18 Act 07 Aurora Marsh' },
      { z: 5620, yaw: -0.10, pitch: 0.08, label: '8/18 Act 08 Sky-Arch Falls' },
      { z: 6460, yaw: -0.10, pitch: 0.02, label: '9/18 Act 09 Banyan Crossing' },
      { z: 7340, yaw: 0.18, pitch: -0.02, label: '10/18 Act 10 Hot Springs' },
      { z: 8140, yaw: 0.22, pitch: 0.08, label: '11/18 Act 11 Bell-Tower Ford' },
      { z: 8960, yaw: -0.14, pitch: 0.05, label: '12/18 Act 12 Rain Viaduct' },
      { z: 9840, yaw: 0.04, pitch: 0.04, label: '13/18 Act 13 Starlit Cavern' },
      { z: 10680, yaw: 0.02, pitch: 0.14, label: '14/18 Act 14 Singularity BH' },
      { z: 11540, yaw: -0.32, pitch: 0.12, label: '15/18 Act 15 Ophanim Angel' },
      { z: 12360, yaw: 0.10, pitch: -0.02, label: '16/18 Act 16 Tidal Reef' },
      { z: 13200, yaw: -0.14, pitch: 0.06, label: '17/18 Act 17 Veil Fjord' },
      { z: 14120, yaw: 0.06, pitch: 0.04, label: '18/18 Act 18 Sunken Orrery' }
    ];
    var inspectIdx = 0;
    var inspectAutoOn = false;
    var inspectSpeed = 3;
    var inspectAutoTimer = 0;

    var vw = win.innerWidth, vh = win.innerHeight;
    var unlocked = false, promptShown = false, raf = 0, lastSub = '', endShown = false;
    var lookOffsetX = 0, lookOffsetY = 0, targetLookX = 0, targetLookY = 0;
    var dragYaw = 0, dragPitch = 0, targetDragYaw = 0, targetDragPitch = 0;
    var keysHeld = { w: false, s: false }, walkKeyVel = 0;
    var isDragging = false, lastPtrX = 0, lastPtrY = 0;
    var engine = null, initStarted = false;
    var lastMotionMs = 0, lastScrollVal = 0, rainClock = 0, prevDrawMs = 0, lastChimeAct = -1;

    var audioState = null;
    function startAmbientAudio() {
      var AC = win.AudioContext || win.webkitAudioContext;
      if (!AC || audioState) return;
      try {
        var ctx = new AC();
        var master = ctx.createGain();
        master.gain.value = 0.85;
        master.connect(ctx.destination);

        // Layer A: Pink-ish nocturnal wind & waterfall cascade noise
        var buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        var data = buf.getChannelData(0);
        var b0 = 0, b1 = 0;
        for (var i = 0; i < data.length; i++) {
          var w = Math.random() * 2 - 1;
          b0 = 0.992 * b0 + w * 0.08;
          b1 = 0.96 * b1 + w * 0.14;
          data[i] = clamp(b0 + b1 + w * 0.2, -1, 1);
        }
        var noise = ctx.createBufferSource();
        noise.buffer = buf; noise.loop = true;
        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass'; filter.frequency.value = 320; filter.Q.value = 0.7;
        var gain = ctx.createGain();
        gain.gain.value = 0.0001;
        noise.connect(filter); filter.connect(gain); gain.connect(master);
        noise.start();

        // Layer B: Warm sub-bass frisson drone (55Hz A1 + 82.5Hz E2 harmonic fifth)
        var subOsc1 = ctx.createOscillator(), subOsc2 = ctx.createOscillator();
        subOsc1.type = 'sine'; subOsc1.frequency.value = 55.0;
        subOsc2.type = 'triangle'; subOsc2.frequency.value = 82.5;
        var subFilter = ctx.createBiquadFilter();
        subFilter.type = 'lowpass'; subFilter.frequency.value = 140;
        var subGain = ctx.createGain();
        subGain.gain.value = 0.0001;
        subOsc1.connect(subFilter); subOsc2.connect(subFilter);
        subFilter.connect(subGain); subGain.connect(master);
        subOsc1.start(); subOsc2.start();

        audioState = { ctx: ctx, master: master, filter: filter, gain: gain, subGain: subGain, subOsc1: subOsc1, subOsc2: subOsc2 };
      } catch (e) {}
    }

    function triggerChime(act) {
      if (!audioState || audioState.ctx.state === 'suspended') return;
      try {
        var ctx = audioState.ctx, t0 = ctx.currentTime;
        var isCosmic = act >= 14;
        var chord = isCosmic ? [138.59, 207.65, 311.13, 415.30] : [293.66, 440.0, 659.25, 739.99];
        for (var ci = 0; ci < chord.length; ci++) {
          var osc = ctx.createOscillator(), cg = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(chord[ci], t0 + ci * 0.14);
          cg.gain.setValueAtTime(0.0001, t0 + ci * 0.14);
          cg.gain.exponentialRampToValueAtTime(0.011 / (1 + ci * 0.35), t0 + ci * 0.14 + 0.06);
          cg.gain.exponentialRampToValueAtTime(0.0001, t0 + ci * 0.14 + 3.2);
          osc.connect(cg); cg.connect(audioState.master);
          osc.start(t0 + ci * 0.14);
          osc.stop(t0 + ci * 0.14 + 3.4);
        }
      } catch (e) {}
    }

    function updateAudio(st, active) {
      if (!audioState) return;
      if (audioState.ctx.state === 'suspended') {
        try { audioState.ctx.resume(); } catch (e) {}
      }
      var t = audioState.ctx.currentTime;
      if (!active || st.p >= 0.985) {
        audioState.gain.gain.setTargetAtTime(0.0001, t, 0.25);
        audioState.subGain.gain.setTargetAtTime(0.0001, t, 0.35);
        return;
      }
      if (st.act !== lastChimeAct) {
        lastChimeAct = st.act;
        triggerChime(st.act);
      }
      var isWaterfall = st.realmIdx === 1 || st.realmIdx === 4 || st.realmIdx === 13;
      var isRiver = st.realmIdx === 2 || st.realmIdx === 5 || st.realmIdx === 8 || st.realmIdx === 9;
      var preSingularityHush = st.camZ > 10180 && st.camZ < 10430 ? 0.18 : 1.0;
      var windVol = (isWaterfall ? 0.024 : (isRiver ? 0.015 : 0.009)) * preSingularityHush;
      var subVol = (st.realmIdx >= 10 ? 0.022 : 0.011) * preSingularityHush;
      audioState.filter.frequency.setTargetAtTime(isWaterfall ? 720 : (isRiver ? 480 : 300), t, 0.25);
      audioState.gain.gain.setTargetAtTime(windVol, t, 0.25);
      audioState.subGain.gain.setTargetAtTime(subVol, t, 0.35);
      audioState.subOsc1.frequency.setTargetAtTime(st.realmIdx >= 10 && st.realmIdx <= 11 ? 46.25 : 55.0, t, 0.6);
      audioState.subOsc2.frequency.setTargetAtTime(st.realmIdx >= 10 && st.realmIdx <= 11 ? 69.30 : 82.5, t, 0.6);
    }

    function showPrompt() {
      if (unlocked || promptShown) return;
      promptShown = true;
      bar.classList.add('is-visible');
      if (jumpBottomBtn) jumpBottomBtn.classList.add('is-hidden');
      if (inspectTourBtn) inspectTourBtn.classList.add('is-hidden');
    }
    function hidePrompt() {
      if (!promptShown) return;
      promptShown = false;
      bar.classList.remove('is-visible');
      if (!unlocked && jumpBottomBtn) jumpBottomBtn.classList.remove('is-hidden');
      if (!unlocked && inspectTourBtn) inspectTourBtn.classList.remove('is-hidden');
    }
    function inspectDelayMs() {
      return Math.max(1000, (6 - clamp(inspectSpeed, 1, 5)) * 1000);
    }
    function syncInspectLabel() {
      var pt = INSPECT_POINTS[inspectIdx];
      if (inspectNextBtn && pt) inspectNextBtn.textContent = pt.label + ' \u00b7 Next \u2192';
      if (inspectAutoBtn) {
        inspectAutoBtn.textContent = inspectAutoOn ? 'Auto: On' : 'Auto: Off';
        inspectAutoBtn.setAttribute('aria-pressed', inspectAutoOn ? 'true' : 'false');
        inspectAutoBtn.classList.toggle('is-on', inspectAutoOn);
      }
      if (inspectSpeedLabel) {
        var secs = Math.round(inspectDelayMs() / 1000);
        inspectSpeedLabel.textContent = 'Speed ' + inspectSpeed + ' \u00b7 ' + secs + 's';
      }
    }
    function scheduleInspectAuto() {
      if (inspectAutoTimer) { win.clearTimeout(inspectAutoTimer); inspectAutoTimer = 0; }
      if (!inspectAutoOn) return;
      inspectAutoTimer = win.setTimeout(function () {
        inspectAutoTimer = 0;
        if (!inspectAutoOn || !unlocked) return;
        jumpToInspectPoint(inspectIdx + 1);
      }, inspectDelayMs());
    }
    function setInspectAuto(on) {
      inspectAutoOn = !!on;
      syncInspectLabel();
      scheduleInspectAuto();
    }
    function jumpToInspectPoint(idx) {
      inspectIdx = ((idx % INSPECT_POINTS.length) + INSPECT_POINTS.length) % INSPECT_POINTS.length;
      var pt = INSPECT_POINTS[inspectIdx];
      syncInspectLabel();
      if (!unlocked) unlockWalk(pt.z, pt.yaw, pt.pitch);
      else win.__corestallInspect(pt.z, pt.yaw, pt.pitch);
      if (inspectAutoOn) scheduleInspectAuto();
    }
    function unlockWalk(jumpZ, jumpYaw, jumpPitch) {
      if (unlocked) return;
      unlocked = true;
      hidePrompt();
      if (jumpBottomBtn) jumpBottomBtn.classList.add('is-hidden');
      if (inspectTourBtn) inspectTourBtn.classList.add('is-hidden');
      track.classList.add('is-unlocked');
      win.dispatchEvent(new win.Event('resize'));
      startAmbientAudio();
      if (!initStarted) initThreeEngine();
      var r = track.getBoundingClientRect();
      var trackRange = Math.max(1, track.offsetHeight - vh);
      var targetY = r.top + win.scrollY - Math.round(vh * 0.25);
      if (typeof jumpZ === 'number' && !isNaN(jumpZ)) {
        var zp = clamp(jumpZ / TOTAL_END_Z, 0, 1);
        targetY = r.top + win.scrollY + zp * trackRange;
        if (typeof jumpYaw === 'number' && !isNaN(jumpYaw)) { targetDragYaw = jumpYaw; dragYaw = jumpYaw; }
        if (typeof jumpPitch === 'number' && !isNaN(jumpPitch)) { targetDragPitch = jumpPitch; dragPitch = jumpPitch; }
      }
      win.scrollTo({ top: Math.max(0, targetY), behavior: typeof jumpZ === 'number' ? 'auto' : 'smooth' });
      queue();
    }

    win.__corestallInspect = function (zPos, yawRad, pitchRad) {
      if (!unlocked) unlockWalk(Number(zPos), Number(yawRad || 0), Number(pitchRad || 0));
      else {
        var r2 = track.getBoundingClientRect();
        var tr2 = Math.max(1, track.offsetHeight - vh);
        var zp2 = clamp(Number(zPos) / TOTAL_END_Z, 0, 1);
        if (typeof yawRad === 'number' && !isNaN(yawRad)) { targetDragYaw = yawRad; dragYaw = yawRad; }
        if (typeof pitchRad === 'number' && !isNaN(pitchRad)) { targetDragPitch = pitchRad; dragPitch = pitchRad; }
        win.scrollTo({ top: Math.max(0, r2.top + win.scrollY + zp2 * tr2), behavior: 'auto' });
        queue();
      }
    };
    if (win.location && win.location.search) {
      var qMatch = win.location.search.match(/[?&]z=(-?\d+(?:\.\d+)?)/);
      if (qMatch) {
        var yMatch = win.location.search.match(/[?&]yaw=(-?\d+(?:\.\d+)?)/);
        var pMatch = win.location.search.match(/[?&]pitch=(-?\d+(?:\.\d+)?)/);
        setTimeout(function () {
          unlockWalk(parseFloat(qMatch[1]), yMatch ? parseFloat(yMatch[1]) : 0, pMatch ? parseFloat(pMatch[1]) : 0);
        }, 120);
      }
    }

    btn.addEventListener('click', function () { unlockWalk(); });
    inspectTourBtn && inspectTourBtn.addEventListener('click', function () {
      inspectAutoOn = true;
      jumpToInspectPoint(0);
    });
    inspectNextBtn && inspectNextBtn.addEventListener('click', function () { jumpToInspectPoint(inspectIdx + 1); });
    inspectAutoBtn && inspectAutoBtn.addEventListener('click', function () { setInspectAuto(!inspectAutoOn); });
    inspectSpeedInput && inspectSpeedInput.addEventListener('input', function () {
      var v = parseInt(inspectSpeedInput.value, 10);
      inspectSpeed = isNaN(v) ? 3 : clamp(v, 1, 5);
      syncInspectLabel();
      if (inspectAutoOn) scheduleInspectAuto();
    });
    syncInspectLabel();
    jumpBottomBtn && jumpBottomBtn.addEventListener('click', function () {
      var max = Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
      win.scrollTo({ top: max, behavior: 'auto' });
      showPrompt();
    });
    backBtn && backBtn.addEventListener('click', function () {
      setInspectAuto(false);
      var media = doc.getElementById('media');
      if (media) media.scrollIntoView({ behavior: 'smooth' });
    });
    archiveBtn && archiveBtn.addEventListener('click', function () {
      setInspectAuto(false);
      var media = doc.getElementById('media');
      if (media) media.scrollIntoView({ behavior: 'smooth' });
    });
    replayBtn && replayBtn.addEventListener('click', function () {
      setInspectAuto(false);
      targetDragYaw = 0; targetDragPitch = 0;
      var r = track.getBoundingClientRect();
      win.scrollTo({ top: Math.max(0, r.top + win.scrollY), behavior: 'smooth' });
    });
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target && e.target.closest && e.target.closest('button, a, input, label, #castleInspectBar, #castleEndScreen, #castleContinueBar')) return;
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
        // Inverted, heavy, lower-sensitivity drag look
        targetDragYaw -= dx * 0.0020;
        targetDragPitch = clamp(targetDragPitch - dy * 0.0017, -1.25, 1.25);
      } else {
        targetLookX = ((e.clientX / Math.max(1, vw)) - 0.5) * 0.05;
        targetLookY = ((e.clientY / Math.max(1, vh)) - 0.5) * -0.04;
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
    // W rolls forward along the fixed world path, S rolls backward
    function isTypingTarget(el) {
      if (!el || !el.tagName) return false;
      var tag = el.tagName.toUpperCase();
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    }
    win.addEventListener('keydown', function (e) {
      if (!unlocked || isTypingTarget(e.target)) return;
      var k = (e.key || '').toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') {
        keysHeld.w = true;
        queue();
      } else if (k === 's' || e.key === 'ArrowDown') {
        keysHeld.s = true;
        queue();
      }
    });
    win.addEventListener('keyup', function (e) {
      var k = (e.key || '').toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keysHeld.w = false;
      else if (k === 's' || e.key === 'ArrowDown') keysHeld.s = false;
    });
    win.addEventListener('blur', function () {
      keysHeld.w = false;
      keysHeld.s = false;
    });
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
      var camera = new THREE.PerspectiveCamera(58, vw / Math.max(1, vh), 0.4, 3400);
      var worldData = buildWorldData();

      var lanternPosArr = [], lanternColArr = [];
      for (var liU = 0; liU < 16; liU++) {
        lanternPosArr.push(new THREE.Vector4(0, 0, 0, 0));
        lanternColArr.push(new THREE.Vector3(0, 0, 0));
      }

      var sharedUniforms = {
        uTime: { value: 0 },
        uRainTime: { value: 0 },
        uPixelRatio: { value: pr },
        uScale: { value: vh * 0.5 },
        uFogColor: { value: new THREE.Color(0x070d15) },
        uFogDensity: { value: 0.00070 },
        uSkyAlpha: { value: 0.94 },
        uRainIntensity: { value: 0.15 },
        uFrissonBloom: { value: 0.0 },
        uSingularity: { value: 0.0 },
        uLanternPos: { value: lanternPosArr },
        uLanternCol: { value: lanternColArr }
      };

      var occMat = new THREE.MeshBasicMaterial({
        colorWrite: false, depthWrite: true,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2
      });

      var shaders = Realms.createShaders(THREE, sharedUniforms);

      // ---- STARRY NIGHT SKY DOME + LUMINOUS MILKY WAY BAND + SHOOTING STARS ----
      var skyPos = [], skyCol = [], skySize = [];
      for (var si = 0; si < 3400; si++) {
        var theta = hash(41, si, 1) * Math.PI * 2;
        var phi = Math.pow(hash(41, si, 2), 0.72) * Math.PI * 0.46;
        var rSky = 1400 + hash(41, si, 3) * 340;
        skyPos.push(Math.cos(theta) * Math.cos(phi) * rSky, 60 + Math.sin(phi) * rSky, Math.sin(theta) * Math.cos(phi) * rSky);
        var kind = hash(41, si, 4);
        if (kind < 0.18) { skyCol.push(0.28, 0.48, 0.68); skySize.push(4.8); }
        else if (kind < 0.36) { skyCol.push(0.98, 0.88, 0.70); skySize.push(2.4 + hash(41, si, 5) * 1.4); }
        else { skyCol.push(0.76, 0.88, 1.0); skySize.push(1.6 + hash(41, si, 5) * 1.6); }
      }
      // Diagonal Milky Way cosmic nebula band & warm/cyan distant star clusters
      for (var mw = 0; mw < 1200; mw++) {
        var uMw = (hash(42, mw, 1) - 0.5) * Math.PI * 0.95;
        var vMw = (hash(42, mw, 2) + hash(42, mw, 3) - 1.0) * 0.17;
        var rMw = 1480 + hash(42, mw, 4) * 240;
        var mx = Math.sin(uMw) * rMw;
        var my = Math.cos(uMw) * Math.cos(vMw) * rMw * 0.82 + 180;
        var mz = Math.sin(vMw) * rMw + Math.sin(uMw * 1.2) * 320;
        if (my < 140) continue;
        skyPos.push(mx, my, mz);
        var isDust = mw % 4 === 0;
        if (isDust) {
          skyCol.push(0.22 + hash(42, mw, 5) * 0.24, 0.42 + hash(42, mw, 6) * 0.28, 0.78);
          skySize.push(6.8 + hash(42, mw, 7) * 4.5);
        } else {
          skyCol.push(0.84, 0.90, 1.0);
          skySize.push(1.8 + hash(42, mw, 7) * 1.8);
        }
      }
      var skyGeo = new THREE.BufferGeometry();
      skyGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(skyPos), 3));
      skyGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(skyCol), 3));
      skyGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(skySize), 1));
      var skyMat = new THREE.ShaderMaterial({
        uniforms: sharedUniforms,
        vertexShader: [
          'attribute vec3 color; attribute float aSize;',
          'uniform float uTime; uniform float uPixelRatio; uniform float uScale; uniform float uSingularity;',
          'varying vec3 vCol; varying float vSize;',
          'void main(){',
          '  vec3 p = position; p.x += sin(uTime * 0.04 + position.z * 0.01) * 3.0;',
          '  if(uSingularity > 0.01){',
          '    float ang = uSingularity * 0.28 * (p.y / 1400.0);',
          '    float ca = cos(ang), sa = sin(ang);',
          '    p.xz = vec2(p.x * ca - p.z * sa, p.x * sa + p.z * ca);',
          '  }',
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

      // ---- ZONE 0: FOREST WALK + TOWERING POI LANTERNS + DEEP BLACK TARN + ORGANIC TREES & GLOWING FLORA ----
      var forestGroup = new THREE.Group();
      var forestLanterns = [];
      var wPos = [], wCol = [], wSize = [];
      var gPos = [], gCol = [], gSize = [], gPulse = [];
      var wdPos = [], wdCol = [], wdAmp = [], wdPhase = [];
      var dwPos = [], dwCol = [], dwPhase = [];
      var wtPos = [], wtCol = [], wtPhase = [], wtKind = [];

      function addP(x, y, z, r, g, b, sz) { wPos.push(x, y, z); wCol.push(r, g, b); wSize.push(sz || 1.45); }
      function addG(x, y, z, r, g, b, sz, pulse) { gPos.push(x, y, z); gCol.push(r, g, b); gSize.push(sz || 2.2); gPulse.push(pulse || 0); }

      var terrOccGeo = new THREE.PlaneGeometry(1720, 2080, 150, 140);
      terrOccGeo.rotateX(-Math.PI / 2);
      terrOccGeo.translate(0, 0, 960);
      var tPos = terrOccGeo.attributes.position;
      for (var vi = 0; vi < tPos.count; vi++) {
        var rawX = tPos.getX(vi);
        var uX = rawX / 860;
        var tx = Math.sign(uX) * Math.pow(Math.abs(uX), 1.42) * 860;
        var tz = tPos.getZ(vi);
        tPos.setX(vi, tx);
        var ty = terrainHeight(tx, tz) - 0.55;
        if (tarnNormDist(tx, tz) < 1.05) ty = Math.min(ty, TARN_Y - 18.0);
        if (tz > 1920) {
          var sSeam = smooth((tz - 1920) / 80);
          var r0Target = walkDeckY(tz) - 3.3 + (Math.sin(tx * 0.008 + tz * 0.006) * 26 + Math.cos(tx * 0.017 - tz * 0.013) * 13 + Math.sin(tx * 0.032 + tz * 0.025) * 5.5 + 16) * smooth((Math.abs(tx - pathX(tz)) - 10) / 55);
          ty = ty * (1 - sSeam) + r0Target * sSeam;
        }
        tPos.setY(vi, ty);
      }
      var terrOccMesh = new THREE.Mesh(terrOccGeo, occMat);
      terrOccMesh.renderOrder = 0;
      forestGroup.add(terrOccMesh);

      // Colossal Alpine Mountains framing the Forest valley (pure pixel peaks + full-width occMat depth occlusion)
      for (var fm = 0; fm < 6; fm++) {
        var fSide = fm % 2 === 0 ? -1 : 1, fmz = 220 + fm * 310;
        var fmx = pathX(fmz) + fSide * (380 + hash(14, fm, 1) * 140), fmh = 340 + hash(14, fm, 2) * 120;
        var mOcc = new THREE.Mesh(new THREE.ConeGeometry(195, fmh * 0.90, 11), occMat);
        mOcc.position.set(fmx, fmh * 0.45 - 16, fmz); mOcc.renderOrder = 0; forestGroup.add(mOcc);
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
        var jz = -60 + hash(1, fi, 1) * 2060, sideF = fi % 2 === 0 ? -1 : 1;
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
        var isGiant = sc >= 2.7;
        var leanX = (hash(2, ti, 1) - 0.5) * 3.0 * sc;
        var leanZ = (hash(2, ti, 2) - 0.5) * 3.0 * sc;
        var trunkH = 30 * sc;
        // Sleek tapered dark cylindrical occluder + dense pixel bark points (crisp dark trunks in pure pixel theme!)
        var trunkOcc = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * sc, 1.38 * sc, trunkH, 7), occMat);
        trunkOcc.position.set(tr.x + leanX * 0.5, tr.y + trunkH * 0.5 - 1.0, tr.z + leanZ * 0.5);
        trunkOcc.rotation.z = -Math.atan2(leanX, trunkH);
        trunkOcc.rotation.x = Math.atan2(leanZ, trunkH);
        trunkOcc.renderOrder = 0;
        forestGroup.add(trunkOcc);
        var barkPts = isGiant ? 210 : (sc >= 1.1 ? 130 : 65);
        for (var bk = 0; bk < barkPts; bk++) {
          var uT = hash(2, ti * 80 + bk, 1);
          var ba = hash(2, ti * 80 + bk, 2) * Math.PI * 2;
          var flare = uT < 0.16 ? (1 - uT / 0.16) * 2.2 * sc : 0;
          var rT = (1.55 * (1 - uT * 0.62) + flare) * sc;
          var curveX = Math.sin(uT * Math.PI) * 0.75 * sc;
          var bTone = 0.72 + 0.36 * Math.max(0, Math.cos(ba + 0.7));
          addP(tr.x + leanX * uT + Math.cos(ba) * rT + curveX, tr.y - 1.2 + uT * trunkH, tr.z + leanZ * uT + Math.sin(ba) * rT, 0.25 * bTone, 0.17 * bTone, 0.11 * bTone, isGiant ? 1.85 : 1.55);
        }
        // Real asymmetrical old-growth evergreen bough clusters with inner shadow vs outer moonlight for 3D depth
        var boughLevels = isGiant ? 9 : (sc >= 1.1 ? 6 : 4);
        for (var tier = 0; tier < boughLevels; tier++) {
          var uB = tier / (boughLevels - 1);
          var tierBaseY = tr.y + (11 + uB * 22) * sc;
          var spread = (11.8 - uB * 7.4) * sc;
          var cCount = tier === boughLevels - 1 ? 2 : (isGiant ? 4 : 3);
          var ptsPerCluster = isGiant ? 18 : (sc >= 1.1 ? 14 : 9);
          for (var cl = 0; cl < cCount; cl++) {
            var ca = (cl / cCount) * Math.PI * 2 + tier * 1.6 + hash(2, ti * 30 + tier * 5 + cl, 1) * 0.7;
            var distC = cl === 0 && tier > boughLevels - 2 ? 0.5 * sc : spread * (0.42 + hash(2, ti * 30 + tier * 5 + cl, 2) * 0.58);
            var bxC = tr.x + leanX * (0.4 + uB * 0.6) + Math.cos(ca) * distC;
            var bzC = tr.z + leanZ * (0.4 + uB * 0.6) + Math.sin(ca) * distC;
            for (var np = 0; np < ptsPerCluster; np++) {
              var na = hash(2, ti * 240 + tier * 55 + cl * 20 + np, 1) * Math.PI * 2;
              var radFrac = Math.pow(hash(2, ti * 240 + tier * 55 + cl * 20 + np, 2), 0.55);
              var nr = radFrac * (4.3 - uB * 1.6) * sc;
              var ny = (hash(2, ti * 240 + tier * 55 + cl * 20 + np, 3) - 0.5) * 3.5 * sc - nr * 0.26;
              var depthShade = 0.42 + uB * 0.28 + radFrac * 0.42;
              addP(bxC + Math.cos(na) * nr, tierBaseY + ny, bzC + Math.sin(na) * nr, 0.10 * depthShade, 0.40 * depthShade, 0.29 * depthShade, isGiant ? 1.6 : 1.48);
            }
          }
        }
      }

      // Rich glowing living forest floor & deep hills: radially arching organic fern rosettes, abundant glowing mushrooms & mossy nurse trunks
      for (var fl = 0; fl < worldData.flora.length; fl++) {
        var fItem = worldData.flora[fl];
        for (var fr = 0; fr < 5; fr++) {
          var fAng = (fr / 5) * Math.PI * 2 + hash(6, fl * 13 + fr, 1) * 0.85;
          var frondLen = 1.6 + hash(6, fl * 13 + fr, 2) * 1.6;
          for (var segF = 1; segF <= 3; segF++) {
            var uF = segF / 3;
            var fArcY = Math.sin(uF * Math.PI * 0.78) * 2.2;
            wdPos.push(fItem.x + Math.cos(fAng) * uF * frondLen, fItem.y + fArcY, fItem.z + Math.sin(fAng) * uF * frondLen);
            wdCol.push(0.13, 0.46 + uF * 0.10, 0.30); wdAmp.push(0.28 * uF); wdPhase.push(fl * 0.4 + fr);
          }
        }
        if (fItem.isMushroom) {
          var mCol = fItem.hueKind < 0.38 ? [0.36, 0.98, 0.80] : (fItem.hueKind < 0.68 ? [0.98, 0.76, 0.42] : (fItem.hueKind < 0.86 ? [0.76, 0.60, 1.0] : [0.46, 0.88, 1.0]));
          for (var ms = 0; ms < 6; ms++) {
            var mAng = hash(6, fl * 29 + ms, 1) * Math.PI * 2;
            var mRad = 0.35 + hash(6, fl * 29 + ms, 2) * 2.0;
            var mx = fItem.x + Math.cos(mAng) * mRad;
            var mz = fItem.z + Math.sin(mAng) * mRad;
            var mh = 0.9 + hash(6, fl * 29 + ms, 3) * 1.8;
            addP(mx, fItem.y + mh * 0.45, mz, 0.78, 0.76, 0.70, 1.25);
            addG(mx, fItem.y + mh, mz, mCol[0], mCol[1], mCol[2], 2.9, 1.0);
            addG(mx + 0.25, fItem.y + mh * 0.94, mz - 0.2, mCol[0], mCol[1], mCol[2], 2.2, 1.0);
          }
        } else if (fItem.isFlower) {
          var isWarm = fItem.hueKind > 0.62, br = isWarm ? [0.98, 0.74, 0.46] : [0.46, 0.96, 0.78];
          for (var bp = 0; bp < 5; bp++) {
            var bAngF = hash(6, fl * 19 + bp, 4) * Math.PI * 2;
            var bRadF = 0.4 + hash(6, fl * 19 + bp, 5) * 1.6;
            addG(fItem.x + Math.cos(bAngF) * bRadF, fItem.y + 1.8 + hash(6, fl * 19 + bp, 6) * 1.4, fItem.z + Math.sin(bAngF) * bRadF, br[0], br[1], br[2], 2.15, 1.0);
          }
        }
      }
      // Gnarled ancient mossy tree-stump hollows & spreading root mounds (completely replaces linear rod logs!)
      for (var nl = 0; nl < 26; nl++) {
        var nlz = 60 + nl * 72 + hash(8, nl, 1) * 35;
        var nlSide = nl % 2 === 0 ? -1 : 1;
        var nlx = pathX(nlz) + nlSide * (22 + hash(8, nl, 2) * 58);
        if (tarnNormDist(nlx, nlz) < 1.08) continue;
        var stumpAng = hash(8, nl, 3) * Math.PI * 2;
        for (var lobe = 0; lobe < 4; lobe++) {
          var lAng = stumpAng + (lobe / 4) * Math.PI * 2 + (hash(8, nl * 5 + lobe, 1) - 0.5) * 0.4;
          for (var rp = 0; rp < 28; rp++) {
            var ru = rp / 27;
            var rDist = ru * (3.2 + hash(8, nl * 5 + lobe, 2) * 2.2);
            var rxS = nlx + Math.cos(lAng) * rDist + (hash(8, nl * 30 + rp, 3) - 0.5) * 0.9;
            var rzS = nlz + Math.sin(lAng) * rDist + (hash(8, nl * 30 + rp, 4) - 0.5) * 0.9;
            var rhS = (1 - ru * 0.85) * (2.6 + hash(8, nl, 5) * 1.4);
            var ryS = terrainHeight(rxS, rzS) + rhS;
            var mossCap = ru < 0.65 && rhS > 1.2;
            addP(rxS, ryS, rzS, mossCap ? 0.11 : 0.25, mossCap ? 0.40 : 0.18, mossCap ? 0.24 : 0.12, 1.5);
            if (mossCap && rp % 7 === 0) addG(rxS, ryS + 0.5, rzS, 0.42, 0.96, 0.78, 2.25, 1.0);
          }
        }
      }

      // Towering Overhead POI Lanterns + real warm point lighting across trees, path & foliage!
      var forestPoiZ = [260, 1520, 1880];
      for (var lpi = 0; lpi < forestPoiZ.length; lpi++) {
        var lz = forestPoiZ[lpi];
        var lSide = lpi % 2 === 0 ? -1 : 1;
        var lx = pathX(lz) + lSide * 24, ly = terrainHeight(lx, lz);
        for (var ps = 0; ps < 64; ps++) {
          var pu = ps / 63;
          var crookX = -lSide * Math.pow(pu, 1.85) * 9.5;
          var crookY = pu * 42.0 + Math.sin(pu * Math.PI) * 2.0;
          addP(lx + crookX, ly + crookY, lz, 0.30, 0.20, 0.13, 1.72);
        }
        var orbX = lx - lSide * 9.5, orbY = ly + 38.5;
        addP(orbX, orbY + 3.2, lz, 0.25, 0.28, 0.34, 1.55);
        addP(orbX, orbY + 2.0, lz, 0.25, 0.28, 0.34, 1.45);
        for (var lb = 0; lb < 40; lb++) {
          var angL = hash(7, lz + lb, 1) * Math.PI * 2, radL = hash(7, lz + lb, 2) * 3.0;
          addG(orbX + Math.cos(angL) * radL, orbY + (hash(7, lz + lb, 3) - 0.5) * 3.8, lz + Math.sin(angL) * radL, 1.0, 0.80, 0.42, 6.2);
        }
        for (var la = 0; la < 18; la++) {
          var laAng = hash(7, lz + la + 120, 1) * Math.PI * 2, laRad = 4.0 + hash(7, lz + la + 120, 2) * 14.0;
          addG(orbX + Math.cos(laAng) * laRad, ly + 4 + hash(7, lz + la + 120, 3) * 26.0, lz + Math.sin(laAng) * laRad, 0.85, 0.62, 0.28, 3.1, 1.0);
        }
        forestLanterns.push({ x: orbX, y: ly + 15.0, z: lz, rad: 88, r: 1.0, g: 0.78, b: 0.38 });
      }

      // Deep Black Tarn basin: carved deep underwater bed (-26u), submerged boulders, sunken logs, swaying kelp & bioluminescent spores
      for (var ub = 0; ub < 7200; ub++) {
        var ua = hash(21, ub, 1) * Math.PI * 2, urN = Math.sqrt(hash(21, ub, 2)) * 0.99;
        var eSc = tarnEdgeScale(ua);
        var ux = TARN_X + Math.cos(ua) * urN * TARN_RX * eSc, uz = TARN_Z + Math.sin(ua) * urN * TARN_RZ * eSc;
        var uy = terrainHeight(ux, uz);
        var shallow = clamp((uy + 26) / 30, 0, 1);
        var caust = ub % 6 === 0 ? 0.10 : 0;
        addP(ux, uy, uz, 0.04 + 0.15 * shallow + caust * 0.5, 0.09 + 0.19 * shallow + caust, 0.15 + 0.14 * shallow + caust * 1.1, 1.5);
      }
      // Submerged mossy boulders & sunken driftwood resting on the deep pond floor
      for (var sb = 0; sb < 18; sb++) {
        var saB = hash(36, sb, 1) * Math.PI * 2, srB = 0.20 + hash(36, sb, 2) * 0.62;
        var scB = tarnEdgeScale(saB);
        var sxB = TARN_X + Math.cos(saB) * srB * TARN_RX * scB, szB = TARN_Z + Math.sin(saB) * srB * TARN_RZ * scB;
        var syB = terrainHeight(sxB, szB);
        var rRock = 5 + hash(36, sb, 3) * 8;
        for (var spB = 0; spB < 55; spB++) {
          var paB = hash(36, sb * 60 + spB, 1) * Math.PI * 2, prB = Math.pow(hash(36, sb * 60 + spB, 2), 0.55) * rRock;
          var pyB = syB + (1 - prB / rRock) * 3.5;
          addP(sxB + Math.cos(paB) * prB, pyB, szB + Math.sin(paB) * prB, 0.09, 0.22, 0.24, 1.48);
        }
      }
      // Underwater swaying pondweed / kelp & faint glowing pond-bed spores visible through translucent water
      for (var kp = 0; kp < 68; kp++) {
        var ka = hash(27, kp, 1) * Math.PI * 2;
        var kr = 0.16 + hash(27, kp, 2) * 0.70;
        var kSc = tarnEdgeScale(ka);
        var kx = TARN_X + Math.cos(ka) * kr * TARN_RX * kSc;
        var kz = TARN_Z + Math.sin(ka) * kr * TARN_RZ * kSc;
        var kBed = terrainHeight(kx, kz);
        var kH = 8.0 + hash(27, kp, 3) * 11.0;
        for (var ks = 0; ks < 8; ks++) {
          var ku = ks / 7;
          wdPos.push(kx + (hash(27, kp * 10 + ks, 4) - 0.5) * 1.5, kBed + ku * kH, kz + (hash(27, kp * 10 + ks, 5) - 0.5) * 1.5);
          wdCol.push(0.08, 0.34 + ku * 0.14, 0.24); wdAmp.push(0.45 * ku); wdPhase.push(kp + ks * 0.2);
        }
        if (kp % 3 === 0) addG(kx, kBed + kH * 0.75, kz, 0.32, 0.88, 0.78, 2.05, 1.0);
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
        // Lakeside reeds, glowing cattail plumes & luminescent aquatic shoreline flora
        if (rk % 2 === 0) {
          for (var rdT = 0; rdT < 10; rdT++) {
            var rdx = rxB + (hash(24, rk * 10 + rdT, 1) - 0.5) * 11;
            var rdz = rzB + (hash(24, rk * 10 + rdT, 2) - 0.5) * 11;
            var rdh = 4.8 + hash(24, rk * 10 + rdT, 3) * 5.6;
            for (var rds = 0; rds < 6; rds++) {
              var uRd = rds / 5;
              wdPos.push(rdx, TARN_Y - 0.5 + uRd * rdh, rdz);
              wdCol.push(0.16, 0.46, 0.28); wdAmp.push(0.35 * uRd); wdPhase.push(rk + rdT * 0.4);
            }
            addP(rdx, TARN_Y - 0.5 + rdh, rdz, 0.36, 0.20, 0.10, 1.6);
            if (rdT % 3 === 0) addG(rdx, TARN_Y - 0.4 + rdh + 0.4, rdz, 0.40, 0.96, 0.82, 2.35, 1.0);
          }
        }
      }
      // Liquid mirror water surface: 21,000 directional wave-stroked pixel particles + turquoise shallows -> deep indigo center
      for (var tp = 0; tp < 21000; tp++) {
        var ta = hash(22, tp, 1) * Math.PI * 2, trN = Math.sqrt(hash(22, tp, 2));
        var eScW = tarnEdgeScale(ta);
        var wxT = TARN_X + Math.cos(ta) * trN * TARN_RX * eScW;
        var wzT = TARN_Z + Math.sin(ta) * trN * TARN_RZ * eScW;
        var phT = hash(22, tp, 4) * 6.283;
        var edgeT = smooth((trN - 0.66) / 0.34);
        dwPos.push(wxT, TARN_Y, wzT);
        dwCol.push(0.015 + 0.055 * edgeT, 0.052 + 0.18 * edgeT, 0.11 + 0.17 * edgeT);
        dwPhase.push(phT);
        if (tp % 12 === 0 || (trN > 0.93 && tp % 3 === 0)) {
          wtPos.push(wxT, TARN_Y + 0.10, wzT);
          wtCol.push(0.42 + 0.14 * edgeT, 0.78 + 0.10 * edgeT, 0.92); wtPhase.push(phT); wtKind.push(0);
        }
      }

      // ---- GRAND ARCHED WOODED & STONE LANTERN FOOTBRIDGE ANCHORED SOLIDLY ONTO DRY GROUND (z 670..1190) ----
      var bridgeDeckSpan = BRIDGE_Z1 - BRIDGE_Z0;
      for (var bzSeg = 0; bzSeg < 11; bzSeg++) {
        var zA = BRIDGE_Z0 + (bzSeg / 11) * bridgeDeckSpan;
        var zB = BRIDGE_Z0 + ((bzSeg + 1) / 11) * bridgeDeckSpan;
        var zM = (zA + zB) * 0.5;
        var segLen = (zB - zA) + 2;
        var deckOcc = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.2, segLen), occMat);
        deckOcc.position.set(pathX(zM), walkDeckY(zM) - 1.2, zM);
        deckOcc.rotation.y = Math.atan2(pathX(zB) - pathX(zA), zB - zA);
        deckOcc.rotation.x = -Math.atan2(walkDeckY(zB) - walkDeckY(zA), zB - zA);
        deckOcc.renderOrder = 0;
        forestGroup.add(deckOcc);
      }
      // Solid stone & earth bridgehead abutment ramps at both shorelines (z 665..715 and 1145..1195)
      var abutRanges = [[665, 715], [1145, 1195]];
      for (var ab = 0; ab < abutRanges.length; ab++) {
        var ab0 = abutRanges[ab][0], ab1 = abutRanges[ab][1];
        var abMid = (ab0 + ab1) * 0.5;
        var abH = walkDeckY(abMid) + 6;
        var abOcc = new THREE.Mesh(new THREE.BoxGeometry(17.5, abH, (ab1 - ab0) + 4), occMat);
        abOcc.position.set(pathX(abMid), walkDeckY(abMid) - abH * 0.5 - 0.3, abMid);
        abOcc.renderOrder = 0;
        forestGroup.add(abOcc);
        for (var az = ab0; az <= ab1; az += 1.5) {
          var axA = pathX(az), ayA = walkDeckY(az);
          for (var aw = -8.6; aw <= 8.6; aw += 1.4) {
            for (var ad = 0; ad < 7; ad++) {
              var sDepth = (ad / 6) * 10.5;
              var shA = 0.78 + hash(31, Math.round(az * 10) + Math.round(aw * 5) + ad, 1) * 0.34;
              addP(axA + aw, ayA - 0.35 - sDepth, az, 0.25 * shA, 0.26 * shA, 0.29 * shA, 1.55);
            }
          }
        }
      }
      // 4 pairs of stone piers anchored down to the deep pond floor + concentric water ripples around piers
      var pierZs = [775, 875, 985, 1085];
      for (var pi = 0; pi < pierZs.length; pi++) {
        var pzBr = pierZs[pi], pxBr = pathX(pzBr), pyBr = walkDeckY(pzBr);
        for (var psBr = -1; psBr <= 1; psBr += 2) {
          var pierX = pxBr + psBr * 7.6;
          var pOcc = new THREE.Mesh(new THREE.BoxGeometry(4.2, pyBr + 26, 4.2), occMat);
          pOcc.position.set(pierX, (pyBr - 26) * 0.5, pzBr);
          pOcc.renderOrder = 0; forestGroup.add(pOcc);
          for (var ppBr = 0; ppBr < 210; ppBr++) {
            var pU = hash(28, pi * 400 + psBr * 200 + ppBr, 1);
            var pA = hash(28, pi * 400 + psBr * 200 + ppBr, 2) * Math.PI * 2;
            var pRadB = 2.4 - pU * 0.55;
            var pY = -25 + pU * (pyBr + 24.6);
            var wet = pY < TARN_Y + 1.2 ? 0.65 : 1.0;
            addP(pierX + Math.cos(pA) * pRadB, pY, pzBr + Math.sin(pA) * pRadB, 0.24 * wet, 0.26 * wet, 0.30 * wet, 1.5);
          }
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
      // 2 Towering Overhead Bridgehead Gate Lanterns + real warm point light illuminating bridge & water!
      var brLanternZs = [700, 1160];
      for (var blI = 0; blI < brLanternZs.length; blI++) {
        var blz = brLanternZs[blI], blSide = blI % 2 === 0 ? -1 : 1;
        var blx = pathX(blz) + blSide * 10.5, bly = walkDeckY(blz);
        for (var psB = 0; psB < 58; psB++) {
          var puB = psB / 57;
          addP(blx - blSide * Math.pow(puB, 1.85) * 7.4, bly + puB * 40.0, blz, 0.28, 0.19, 0.12, 1.68);
        }
        var bOrbX = blx - blSide * 7.4, bOrbY = bly + 36.5;
        for (var blb = 0; blb < 38; blb++) {
          var bAng = hash(30, blI * 40 + blb, 1) * Math.PI * 2, bRad = hash(30, blI * 40 + blb, 2) * 2.8;
          addG(bOrbX + Math.cos(bAng) * bRad, bOrbY + (hash(30, blI * 40 + blb, 3) - 0.5) * 3.4, blz + Math.sin(bAng) * bRad, 1.0, 0.80, 0.42, 6.0);
        }
        for (var bla = 0; bla < 14; bla++) {
          var blaAng = hash(30, blI * 80 + bla, 1) * Math.PI * 2, blaRad = 3.0 + hash(30, blI * 80 + bla, 2) * 12.0;
          addG(bOrbX + Math.cos(blaAng) * blaRad, bly + 3 + hash(30, blI * 80 + bla, 3) * 22.0, blz + Math.sin(blaAng) * blaRad, 0.86, 0.64, 0.28, 2.9, 1.0);
        }
        forestLanterns.push({ x: bOrbX, y: bly + 14.0, z: blz, rad: 84, r: 1.0, g: 0.78, b: 0.36 });
        for (var rfl = 0; rfl < 44; rfl++) {
          var rfOffZ = (hash(30, blI * 60 + rfl, 4) - 0.5) * 60;
          var rfOffX = (hash(30, blI * 60 + rfl, 5) - 0.5) * 6.0;
          wtPos.push(bOrbX + rfOffX, TARN_Y + 0.12, blz + (blI === 0 ? 55 : -55) + rfOffZ);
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

      // Lush circular lily pads + glowing aquatic lotus blossoms & luminous water-blooms
      var pads = [];
      for (var pd = 0; pd < 34; pd++) {
        var pa = (pd / 34) * Math.PI * 2 + 0.22;
        var pSc = tarnEdgeScale(pa), prNorm = 0.28 + (pd % 5) * 0.14;
        var pxP = TARN_X + Math.cos(pa) * prNorm * TARN_RX * pSc;
        var pzP = TARN_Z + Math.sin(pa) * prNorm * TARN_RZ * pSc;
        if (Math.abs(pxP - pathX(pzP)) < 20) continue;
        pads.push({ x: pxP, z: pzP });
        for (var pp = 0; pp < 44; pp++) {
          var pAng = hash(25, pd * 50 + pp, 1) * Math.PI * 2, pRad = Math.sqrt(hash(25, pd * 50 + pp, 2)) * 5.6;
          addP(pxP + Math.cos(pAng) * pRad, TARN_Y + 0.26, pzP + Math.sin(pAng) * pRad, 0.14, 0.50, 0.27, 1.55);
        }
        // Glowing lotus & pond-lily blossoms + floating aquatic star-buds (breathing pulse!)
        if (pd % 2 === 0) {
          var isCyanLotus = pd % 4 === 2;
          var lc = isCyanLotus ? [0.46, 0.98, 0.88] : [0.98, 0.66, 0.84];
          addG(pxP + 1.0, TARN_Y + 0.72, pzP - 0.6, lc[0], lc[1], lc[2], 3.1, 1.0);
          for (var pt = 0; pt < 5; pt++) {
            var ptA = (pt / 5) * Math.PI * 2;
            addG(pxP + 1.0 + Math.cos(ptA) * 0.85, TARN_Y + 0.62, pzP - 0.6 + Math.sin(ptA) * 0.85, lc[0], lc[1], lc[2], 2.2, 1.0);
          }
        }
      }
      // Glowing aquatic star-grass & floating bioluminescent water lilies across the pond surface (breathing pulse!)
      for (var aq = 0; aq < 42; aq++) {
        var aqA = hash(37, aq, 1) * Math.PI * 2, aqR = 0.35 + hash(37, aq, 2) * 0.56;
        var aqSc = tarnEdgeScale(aqA);
        var aqX = TARN_X + Math.cos(aqA) * aqR * TARN_RX * aqSc;
        var aqZ = TARN_Z + Math.sin(aqA) * aqR * TARN_RZ * aqSc;
        if (Math.abs(aqX - pathX(aqZ)) < 18) continue;
        for (var ab2 = 0; ab2 < 4; ab2++) {
          var abA = hash(37, aq * 5 + ab2, 3) * Math.PI * 2;
          addG(aqX + Math.cos(abA) * 1.4, TARN_Y + 0.28 + hash(37, aq * 5 + ab2, 4) * 0.8, aqZ + Math.sin(abA) * 1.4, 0.40, 0.96, 0.82, 2.25, 1.0);
        }
      }

      // Deep-swimming 3D Pond Fish (22 fish swimming deep in the translucent basin 7..18u below the surface!)
      var fishData = [];
      for (var fsh = 0; fsh < 22; fsh++) {
        fishData.push({
          cx: TARN_X + (hash(26, fsh, 1) - 0.5) * 160,
          cz: TARN_Z + (hash(26, fsh, 2) - 0.5) * 140,
          rx: 20 + hash(26, fsh, 3) * 36,
          rz: 18 + hash(26, fsh, 4) * 32,
          baseDepth: 7.5 + hash(26, fsh, 5) * 9.5,
          diveAmp: 2.2 + hash(26, fsh, 6) * 2.8,
          diveFreq: 0.42 + hash(26, fsh, 7) * 0.35,
          speed: 0.08 + hash(26, fsh, 8) * 0.06,
          phase: hash(26, fsh, 9) * Math.PI * 2,
          isGold: fsh % 2 === 0
        });
      }
      var fishPos = new Float32Array(22 * 10 * 3), fishCol = new Float32Array(22 * 10 * 3), fishSz = new Float32Array(22 * 10);
      for (var fsh2 = 0; fsh2 < 22; fsh2++) {
        var isG = fishData[fsh2].isGold;
        for (var seg = 0; seg < 10; seg++) {
          var idx = (fsh2 * 10 + seg) * 3;
          fishCol[idx] = isG ? 0.76 : 0.46;
          fishCol[idx + 1] = isG ? 0.42 : 0.68;
          fishCol[idx + 2] = isG ? 0.20 : 0.78;
          fishSz[fsh2 * 10 + seg] = seg < 5 ? 1.85 : 1.4;
        }
      }
      var fishGeo = new THREE.BufferGeometry();
      fishGeo.setAttribute('position', new THREE.BufferAttribute(fishPos, 3));
      fishGeo.setAttribute('color', new THREE.BufferAttribute(fishCol, 3));
      fishGeo.setAttribute('aSize', new THREE.BufferAttribute(fishSz, 1));
      var fishPts = new THREE.Points(fishGeo, shaders.staticMat);
      fishPts.renderOrder = 2;
      forestGroup.add(fishPts);

      // Expressive Articulated Pond Frogs (10 frogs with glowing amber eyes, pulsing croaking throat, tucked/kicking hind legs!)
      var frogCount = 10;
      var frogPtsPer = 18;
      var frogData = [];
      for (var frg = 0; frg < frogCount; frg++) {
        var pA = pads[(frg * 3) % pads.length], pB = pads[(frg * 3 + 1) % pads.length];
        frogData.push({ ax: pA.x, az: pA.z, bx: pB.x, bz: pB.z, phase: frg * 1.17, rate: 0.14 + (frg % 4) * 0.03 });
      }
      var frogPos = new Float32Array(frogCount * frogPtsPer * 3);
      var frogCol = new Float32Array(frogCount * frogPtsPer * 3);
      var frogSz = new Float32Array(frogCount * frogPtsPer);
      for (var frg2 = 0; frg2 < frogCount; frg2++) {
        for (var fp2 = 0; fp2 < frogPtsPer; fp2++) {
          var fIdx = (frg2 * frogPtsPer + fp2) * 3;
          if (fp2 === 5 || fp2 === 6) {
            // Bright amber-gold frog eyes
            frogCol[fIdx] = 1.0; frogCol[fIdx + 1] = 0.82; frogCol[fIdx + 2] = 0.28;
            frogSz[frg2 * frogPtsPer + fp2] = 2.15;
          } else if (fp2 === 7) {
            // Cream-gold pulsing vocal throat sac
            frogCol[fIdx] = 0.92; frogCol[fIdx + 1] = 0.88; frogCol[fIdx + 2] = 0.56;
            frogSz[frg2 * frogPtsPer + fp2] = 2.05;
          } else if (fp2 < 5) {
            // Emerald-lime plump torso & head
            frogCol[fIdx] = 0.26; frogCol[fIdx + 1] = 0.78; frogCol[fIdx + 2] = 0.30;
            frogSz[frg2 * frogPtsPer + fp2] = fp2 === 1 ? 2.4 : 2.1;
          } else {
            // Darker moss-green tucked thighs, calves, forelimbs & webbed feet
            frogCol[fIdx] = 0.16; frogCol[fIdx + 1] = 0.56; frogCol[fIdx + 2] = 0.24;
            frogSz[frg2 * frogPtsPer + fp2] = 1.7;
          }
        }
      }
      var frogGeo = new THREE.BufferGeometry();
      frogGeo.setAttribute('position', new THREE.BufferAttribute(frogPos, 3));
      frogGeo.setAttribute('color', new THREE.BufferAttribute(frogCol, 3));
      frogGeo.setAttribute('aSize', new THREE.BufferAttribute(frogSz, 1));
      var frogPts = new THREE.Points(frogGeo, shaders.staticMat);
      frogPts.renderOrder = 2;
      forestGroup.add(frogPts);

      // Subtle Climbing Woodland Tree Lizards (just 8 lizards creeping slowly along select near-trail elder tree trunks!)
      var lizardHosts = [];
      for (var tiL = 0; tiL < worldData.trees.length && lizardHosts.length < 8; tiL++) {
        var trL = worldData.trees[tiL];
        if (trL.scale >= 1.6 && Math.abs(trL.x - pathX(trL.z)) < 85) lizardHosts.push({ tr: trL, idx: tiL });
      }
      var lizardCount = lizardHosts.length;
      var lizardPtsPer = 12;
      var lizardData = [];
      for (var lzi = 0; lzi < lizardCount; lzi++) {
        var host = lizardHosts[lzi].tr;
        var angL = Math.atan2(pathX(host.z) - host.x, 0) + (lzi % 2 === 0 ? 0.35 : -0.35);
        lizardData.push({
          tr: host,
          leanX: (hash(2, lizardHosts[lzi].idx, 1) - 0.5) * 3.0 * host.scale,
          leanZ: (hash(2, lizardHosts[lzi].idx, 2) - 0.5) * 3.0 * host.scale,
          ang: angL,
          phase: lzi * 1.4,
          speed: 0.14 + (lzi % 3) * 0.04
        });
      }
      var lizardPos = new Float32Array(lizardCount * lizardPtsPer * 3);
      var lizardCol = new Float32Array(lizardCount * lizardPtsPer * 3);
      var lizardSz = new Float32Array(lizardCount * lizardPtsPer);
      for (var lzc = 0; lzc < lizardCount; lzc++) {
        for (var lpz = 0; lpz < lizardPtsPer; lpz++) {
          var lIdx = (lzc * lizardPtsPer + lpz) * 3;
          if (lpz === 1 || lpz === 2) {
            // Subtle warm golden eyes
            lizardCol[lIdx] = 0.98; lizardCol[lIdx + 1] = 0.78; lizardCol[lIdx + 2] = 0.32;
            lizardSz[lzc * lizardPtsPer + lpz] = 1.65;
          } else if (lpz === 4 || lpz === 6) {
            // Amber-gold dorsal spot markings
            lizardCol[lIdx] = 0.86; lizardCol[lIdx + 1] = 0.62; lizardCol[lIdx + 2] = 0.28;
            lizardSz[lzc * lizardPtsPer + lpz] = 1.75;
          } else {
            // Jade-emerald body, splayed legs & long tail
            lizardCol[lIdx] = 0.24; lizardCol[lIdx + 1] = 0.72; lizardCol[lIdx + 2] = 0.42;
            lizardSz[lzc * lizardPtsPer + lpz] = lpz >= 8 ? 1.35 : 1.65;
          }
        }
      }
      var lizardGeo = new THREE.BufferGeometry();
      lizardGeo.setAttribute('position', new THREE.BufferAttribute(lizardPos, 3));
      lizardGeo.setAttribute('color', new THREE.BufferAttribute(lizardCol, 3));
      lizardGeo.setAttribute('aSize', new THREE.BufferAttribute(lizardSz, 1));
      var lizardPts = new THREE.Points(lizardGeo, shaders.staticMat);
      lizardPts.renderOrder = 2;
      forestGroup.add(lizardPts);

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
      addGroupPts(forestGroup, gPos, gCol, shaders.glowMat, 2, { aSize: gSize, aPulse: gPulse });
      addGroupPts(forestGroup, wdPos, wdCol, shaders.windMat, 1, { aAmp: wdAmp, aPhase: wdPhase });
      addGroupPts(forestGroup, dwPos, dwCol, shaders.darkWaterMat, 1, { aPhase: dwPhase });
      addGroupPts(forestGroup, wtPos, wtCol, shaders.waterMat, 2, { aPhase: wtPhase, aKind: wtKind });
      scene.add(forestGroup);

      // ---- ANIMATED SCHOOLS OF DEEP RIVER FISH SWIMMING DOWN THE CONTINUOUS REALM RIVERS ----
      var rFishSpans = [
        { z0: 3160, z1: 4480 },
        { z0: 5400, z1: 7000 },
        { z0: 8760, z1: 10360 },
        { z0: 12960, z1: 13720 }
      ];
      var riverFishCount = 42, riverFishPtsPer = 8;
      var riverFishData = [];
      for (var rf = 0; rf < riverFishCount; rf++) {
        var spn = rFishSpans[rf % rFishSpans.length];
        riverFishData.push({
          z0: spn.z0, z1: spn.z1,
          uOffset: hash(44, rf, 1),
          xBias: (hash(44, rf, 2) - 0.5) * 0.65,
          speed: 14 + hash(44, rf, 3) * 14,
          depthOff: 1.4 + hash(44, rf, 4) * 3.2,
          phase: hash(44, rf, 5) * Math.PI * 2,
          isGold: rf % 3 === 0
        });
      }
      var riverFishPos = new Float32Array(riverFishCount * riverFishPtsPer * 3);
      var riverFishCol = new Float32Array(riverFishCount * riverFishPtsPer * 3);
      var riverFishSz = new Float32Array(riverFishCount * riverFishPtsPer);
      for (var rfi = 0; rfi < riverFishCount; rfi++) {
        var rGold = riverFishData[rfi].isGold;
        for (var rfp = 0; rfp < riverFishPtsPer; rfp++) {
          var rfIdx = (rfi * riverFishPtsPer + rfp) * 3;
          riverFishCol[rfIdx] = rGold ? 0.98 : 0.44;
          riverFishCol[rfIdx + 1] = rGold ? 0.74 : 0.94;
          riverFishCol[rfIdx + 2] = rGold ? 0.34 : 0.92;
          riverFishSz[rfi * riverFishPtsPer + rfp] = rfp < 4 ? 2.1 : 1.5;
        }
      }
      var riverFishGeo = new THREE.BufferGeometry();
      riverFishGeo.setAttribute('position', new THREE.BufferAttribute(riverFishPos, 3));
      riverFishGeo.setAttribute('color', new THREE.BufferAttribute(riverFishCol, 3));
      riverFishGeo.setAttribute('aSize', new THREE.BufferAttribute(riverFishSz, 1));
      var riverFishPts = new THREE.Points(riverFishGeo, shaders.staticMat);
      riverFishPts.frustumCulled = false;
      riverFishPts.renderOrder = 2;
      scene.add(riverFishPts);

      // ---- FRISSON "WITNESS" EFFECT: Distant Forest Spirit/Owl Eye Glints That Appear When You Pause ----
      var witnessCount = 16;
      var witnessData = [];
      for (var wi = 0; wi < witnessCount; wi++) {
        var wz = 220 + wi * 780 + hash(51, wi, 1) * 240;
        var wSide = wi % 2 === 0 ? -1 : 1;
        var wx = pathX(wz) + wSide * (42 + hash(51, wi, 2) * 58);
        var wy = walkDeckY(wz) + 22 + hash(51, wi, 3) * 24;
        witnessData.push({ x: wx, y: wy, z: wz, side: wSide, phase: hash(51, wi, 4) * Math.PI * 2 });
      }
      var witnessPos = new Float32Array(witnessCount * 2 * 3);
      var witnessCol = new Float32Array(witnessCount * 2 * 3);
      var witnessSz = new Float32Array(witnessCount * 2);
      for (var wic = 0; wic < witnessCount; wic++) {
        var wd = witnessData[wic];
        for (var eye = 0; eye < 2; eye++) {
          var wIdx = (wic * 2 + eye) * 3;
          witnessPos[wIdx] = wd.x + (eye === 0 ? -0.75 : 0.75);
          witnessPos[wIdx + 1] = wd.y;
          witnessPos[wIdx + 2] = wd.z;
          witnessCol[wIdx] = 0; witnessCol[wIdx + 1] = 0; witnessCol[wIdx + 2] = 0;
          witnessSz[wic * 2 + eye] = 2.6;
        }
      }
      var witnessGeo = new THREE.BufferGeometry();
      witnessGeo.setAttribute('position', new THREE.BufferAttribute(witnessPos, 3));
      witnessGeo.setAttribute('color', new THREE.BufferAttribute(witnessCol, 3));
      witnessGeo.setAttribute('aSize', new THREE.BufferAttribute(witnessSz, 1));
      witnessGeo.setAttribute('aPulse', new THREE.BufferAttribute(new Float32Array(witnessCount * 2), 1));
      var witnessPts = new THREE.Points(witnessGeo, shaders.glowMat);
      witnessPts.frustumCulled = false;
      witnessPts.renderOrder = 2;
      scene.add(witnessPts);

      // ---- REALMS 0..14 CONTINUOUS PERSISTENT FOREST PROGRESSION (z 2000..14600) ----
      var worldLanterns = forestLanterns.slice();
      var zones = [{
        group: forestGroup, zMin: -60, zMax: FOREST_END_Z + 420,
        bgColor: new THREE.Color(0x060b12), fogColor: new THREE.Color(0x070d15), fogDensity: 0.00070, skyAlpha: 0.94,
        particleCount: (wPos.length + gPos.length + wdPos.length + dwPos.length + wtPos.length + ffPos.length) / 3
      }];

      for (var ri = 0; ri < 15; ri++) {
        var rZone = Realms.buildRealmZone(THREE, ri, pathX, walkDeckY, shaders, occMat);
        rZone.bgColor = new THREE.Color(rZone.meta.bg);
        rZone.fogColor = new THREE.Color(rZone.meta.fog);
        rZone.fogDensity = rZone.meta.density;
        rZone.skyAlpha = rZone.meta.sky;
        rZone.group.visible = false;
        scene.add(rZone.group);
        zones.push(rZone);
        if (rZone.lanterns) {
          for (var zli = 0; zli < rZone.lanterns.length; zli++) worldLanterns.push(rZone.lanterns[zli]);
        }
      }

      engine = {
        THREE: THREE, renderer: renderer, scene: scene, camera: camera,
        uniforms: sharedUniforms, ffGeo: ffGeo, ffBase: worldData.fireflies,
        fishGeo: fishGeo, fishData: fishData, frogGeo: frogGeo, frogData: frogData,
        lizardGeo: lizardGeo, lizardData: lizardData,
        riverFishGeo: riverFishGeo, riverFishData: riverFishData,
        witnessGeo: witnessGeo, witnessData: witnessData,
        worldLanterns: worldLanterns,
        zones: zones, forestGroup: forestGroup, skyDome: skyDome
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
        hint = 'Scroll or hold W / S to roll along the trail · Drag slowly to look around';
      } else if (st.act === 2) {
        ch = '[ 02 // THE BLACK TARN ]';
        hint = 'Cross the grounded bridge above deep swimming fish · Scroll or W / S · Drag to look';
      } else if (st.act === 3) {
        ch = '[ 03 // DEEP CEDAR CLEARING ]';
        hint = 'Persistent old-growth woods weaving onward through fifteen nocturnal realms';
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
      var dirW = (keysHeld.w ? 1 : 0) - (keysHeld.s ? 1 : 0);
      var targetKeyVel = dirW * Math.max(2.5, vh * 0.0065);
      walkKeyVel += (targetKeyVel - walkKeyVel) * 0.14;
      if (Math.abs(walkKeyVel) > 0.15) {
        var minTop = rect.top + win.scrollY;
        var maxTop = minTop + trackRange;
        var targetScroll = clamp(win.scrollY + walkKeyVel, minTop, maxTop);
        if (Math.abs(targetScroll - win.scrollY) > 0.3) {
          win.scrollTo({ top: targetScroll, behavior: 'auto' });
          rect = track.getBoundingClientRect();
        }
      }
      var rawP = clamp((-rect.top) / trackRange, -0.15, 1);
      var vis = clamp((-rect.top + vh * 0.5) / (vh * 0.6), 0, 1);
      stage.classList.toggle('is-active', vis > 0.01);
      stage.style.opacity = vis.toFixed(3);
      if (jumpBottomBtn) jumpBottomBtn.classList.toggle('is-hidden', vis > 0.01 || promptShown);
      if (inspectTourBtn) inspectTourBtn.classList.toggle('is-hidden', vis > 0.01 || promptShown);
      if (vis <= 0.01) {
        updateAudio({ p: 0, act: 1, realmIdx: -1 }, false);
        return;
      }

      var st = cameraState(Math.max(0, rawP));
      var frState = frissonThresholds(st.camZ);
      win.__corestallGravitas = frState.gravitas;
      if (Math.abs(win.scrollY - lastScrollVal) > 0.6 || Math.abs(walkKeyVel) > 0.25) {
        lastScrollVal = win.scrollY;
        lastMotionMs = now;
      }
      var idleSec = Math.max(0, (now - lastMotionMs) * 0.001);
      var witnessLevel = smooth((idleSec - 1.1) / 1.8);

      updateHud(st);
      updateAudio(st, true);

      lookOffsetX += (targetLookX - lookOffsetX) * 0.06;
      lookOffsetY += (targetLookY - lookOffsetY) * 0.06;
      dragYaw += (targetDragYaw - dragYaw) * 0.055;
      dragPitch += (targetDragPitch - dragPitch) * 0.055;

      if (engine) {
        var t = now * 0.001;
        var dt = prevDrawMs ? clamp((now - prevDrawMs) * 0.001, 0, 0.1) : 0.016;
        prevDrawMs = now;
        var isSingularity = st.realmIdx === 10 ? smooth((st.camZ - 10400) / 420) : (st.realmIdx === 11 ? 1.0 - smooth((st.camZ - 11700) / 380) : 0.0);
        rainClock += dt * (1.0 - isSingularity * 0.78);
        engine.uniforms.uTime.value = t;
        engine.uniforms.uRainTime.value = rainClock;
        engine.uniforms.uFrissonBloom.value = frState.bloom;
        engine.uniforms.uSingularity.value = isSingularity;

        if (Realms && Realms.realmBounds) {
          var r8b = Realms.realmBounds(8);
          var rainU = clamp((st.camZ - r8b.z0) / (r8b.z1 - r8b.z0), 0, 1);
          engine.uniforms.uRainIntensity.value = 0.12 + rainU * 0.88;
        }

        var activeIdx = st.act <= 3 ? 0 : st.realmIdx + 1;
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

        // Update 16 closest lantern point lights around the camera so nearby ground, trees, bridges & water glow warmly!
        if (engine.worldLanterns && engine.uniforms.uLanternPos) {
          var wl = engine.worldLanterns;
          var nearL = [];
          for (var wli = 0; wli < wl.length; wli++) {
            var dzL = Math.abs(wl[wli].z - (st.camZ + 80));
            if (dzL < 540) nearL.push({ d: dzL, l: wl[wli] });
          }
          nearL.sort(function (a, b) { return a.d - b.d; });
          for (var liS = 0; liS < 16; liS++) {
            if (liS < nearL.length) {
              var nl0 = nearL[liS].l;
              engine.uniforms.uLanternPos.value[liS].set(nl0.x, nl0.y, nl0.z, nl0.rad);
              engine.uniforms.uLanternCol.value[liS].set(nl0.r, nl0.g, nl0.b);
            } else {
              engine.uniforms.uLanternPos.value[liS].set(0, 0, 0, 0);
              engine.uniforms.uLanternCol.value[liS].set(0, 0, 0);
            }
          }
        }

        for (var zi = 0; zi < engine.zones.length; zi++) {
          var zn = engine.zones[zi];
          zn.group.visible = ((zn.visMax || zn.zMax) >= st.camZ - 240 && zn.zMin <= st.camZ + 2400);
        }

        if (engine.forestGroup.visible) {
          var pos = engine.ffGeo.attributes.position.array;
          for (var fi = 0; fi < engine.ffBase.length; fi++) {
            var fb = engine.ffBase[fi];
            var pull = witnessLevel * 0.35 * Math.exp(-Math.abs(fb.z - (st.camZ + 80)) / 240);
            pos[fi * 3] = fb.x * (1 - pull) + st.camX * pull + Math.sin(t * 1.4 + fb.phase) * 7;
            pos[fi * 3 + 1] = fb.y * (1 - pull) + (st.camY + 4) * pull + Math.cos(t * 1.1 + fb.phase) * 4;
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

          // Update 10 articulated frogs: croaking throat sac when perched + extending kicking hind legs mid-leap!
          var gArr = engine.frogGeo.attributes.position.array;
          for (var frg = 0; frg < engine.frogData.length; frg++) {
            var gd = engine.frogData[frg];
            var cyc = (t * gd.rate + gd.phase) % 2.0;
            var segDir = cyc < 1.0;
            var uSeg = segDir ? cyc : (cyc - 1.0);
            var hopU = clamp((uSeg - 0.55) / 0.45, 0, 1);
            var startX = segDir ? gd.ax : gd.bx, startZ = segDir ? gd.az : gd.bz;
            var endX = segDir ? gd.bx : gd.ax, endZ = segDir ? gd.bz : gd.az;
            var dX = endX - startX, dZ = endZ - startZ;
            var dLen = Math.max(0.01, Math.hypot(dX, dZ));
            var fwdX = dX / dLen, fwdZ = dZ / dLen;
            var rtX = -fwdZ, rtZ = fwdX;
            var fxP = startX + dX * smooth(hopU);
            var fzP = startZ + dZ * smooth(hopU);
            var jumpArc = Math.sin(hopU * Math.PI);
            var fyP = TARN_Y + 0.55 + jumpArc * 3.4;
            var kick = Math.sin(hopU * Math.PI);
            var croak = hopU === 0 ? Math.max(0, Math.sin(t * 5.2 + gd.phase * 3)) * 0.34 : 0;
            var bodyPitch = hopU > 0 ? Math.cos(hopU * Math.PI) * 0.55 : 0.25;
            var localPts = [
              // 0..4: pelvis, plump mid-torso, upper back, shoulders, snout
              [-0.45, 0.22, 0], [0.0, 0.52, 0], [0.22, 0.65 + bodyPitch * 0.3, 0], [0.55, 0.68 + bodyPitch * 0.45, 0], [0.95, 0.72 + bodyPitch * 0.6, 0],
              // 5..6: wide-set bright amber-gold eyes on top of head
              [0.72, 1.02 + bodyPitch * 0.5, 0.36], [0.72, 1.02 + bodyPitch * 0.5, -0.36],
              // 7: pulsing croaking throat sac
              [0.76, 0.36 - croak * 0.4, 0],
              // 8..9: front forelegs & hands
              [0.65, 0.12, 0.55], [0.65, 0.12, -0.55],
              // 10..13: tucked/extending hind thighs & knees (kick back mid-leap!)
              [-0.35 - kick * 0.55, 0.48 - kick * 0.15, 0.68], [-0.35 - kick * 0.55, 0.48 - kick * 0.15, -0.68],
              [-0.55 - kick * 1.15, 0.22 - kick * 0.35, 0.58], [-0.55 - kick * 1.15, 0.22 - kick * 0.35, -0.58],
              // 14..17: webbed hind feet extending back dynamically
              [-0.42 - kick * 1.65, 0.04 - kick * 0.45, 0.76], [-0.42 - kick * 1.65, 0.04 - kick * 0.45, -0.76],
              [-0.65 - kick * 1.80, 0.04 - kick * 0.45, 0.52], [-0.65 - kick * 1.80, 0.04 - kick * 0.45, -0.52]
            ];
            for (var fp2 = 0; fp2 < 18; fp2++) {
              var lpF = localPts[fp2];
              var gIdx = (frg * 18 + fp2) * 3;
              gArr[gIdx] = fxP + fwdX * lpF[0] + rtX * lpF[2];
              gArr[gIdx + 1] = fyP + lpF[1];
              gArr[gIdx + 2] = fzP + fwdZ * lpF[0] + rtZ * lpF[2];
            }
          }
          engine.frogGeo.attributes.position.needsUpdate = true;

          // Update 8 climbing woodland lizards creeping slowly up & down elder trunks
          var lArr = engine.lizardGeo.attributes.position.array;
          for (var lzi = 0; lzi < engine.lizardData.length; lzi++) {
            var ld = engine.lizardData[lzi];
            var trL = ld.tr, scL = trL.scale;
            var climbU = 0.14 + (0.5 + 0.5 * Math.sin(t * ld.speed + ld.phase)) * 0.34;
            var dirClimb = Math.cos(t * ld.speed + ld.phase) >= 0 ? 1 : -1;
            var rBark = (1.58 * (1 - climbU * 0.62)) * scL + 0.18;
            var angShift = ld.ang + Math.sin(t * 0.22 + ld.phase) * 0.25;
            var cxT = trL.x + ld.leanX * climbU + Math.sin(climbU * Math.PI) * 0.75 * scL + Math.cos(angShift) * rBark;
            var czT = trL.z + ld.leanZ * climbU + Math.sin(angShift) * rBark;
            var cyT = trL.y - 1.2 + climbU * (30 * scL);
            var txT = -Math.sin(angShift), tzT = Math.cos(angShift);
            var wiggle = Math.sin(t * 3.8 + ld.phase) * 0.32;
            var lizPts = [
              // 0: snout, 1..2: eyes, 3..6: undulating sinuous spine
              [0, 1.0 * dirClimb, 0], [0.22, 0.85 * dirClimb, 0], [-0.22, 0.85 * dirClimb, 0],
              [wiggle * 0.2, 0.45 * dirClimb, 0], [-wiggle * 0.3, 0.0, 0], [wiggle * 0.4, -0.55 * dirClimb, 0], [-wiggle * 0.4, -1.05 * dirClimb, 0],
              // 7..10: 4 splayed legs gripping bark
              [0.52, 0.45 * dirClimb, 0], [-0.52, 0.45 * dirClimb, 0], [0.50, -0.50 * dirClimb, 0], [-0.50, -0.50 * dirClimb, 0],
              // 11: long curling tail tip
              [wiggle * 0.9, -1.95 * dirClimb, 0]
            ];
            for (var lpz = 0; lpz < 12; lpz++) {
              var lp3 = lizPts[lpz];
              var lIdx = (lzi * 12 + lpz) * 3;
              lArr[lIdx] = cxT + txT * lp3[0];
              lArr[lIdx + 1] = cyT + lp3[1];
              lArr[lIdx + 2] = czT + tzT * lp3[0];
            }
          }
          engine.lizardGeo.attributes.position.needsUpdate = true;
        }

        // Update 42 animated river fish swimming down continuous realm rivers beneath the bridges
        if (Realms && Realms.riverInfoAt && engine.riverFishGeo) {
          var rfArr = engine.riverFishGeo.attributes.position.array;
          for (var rfi = 0; rfi < engine.riverFishData.length; rfi++) {
            var rfd = engine.riverFishData[rfi];
            var rSpan = rfd.z1 - rfd.z0;
            var rz = rfd.z0 + ((rfd.uOffset * rSpan + t * rfd.speed) % rSpan);
            var rInf = Realms.riverInfoAt(rz, pathX);
            if (!rInf) continue;
            var rx = rInf.x + rfd.xBias * rInf.halfW + Math.sin(t * 1.4 + rfd.phase) * 3.5;
            var ry = 8.5 - rInf.yDepth - rfd.depthOff + Math.sin(t * 1.8 + rfd.phase) * 0.9;
            var wagR = Math.sin(t * 6.0 + rfd.phase) * 0.45;
            var segPts = [
              [0, 0.1, 1.4], [0, 0.4, 0.5], [0, -0.3, 0.5], [0.45, 0, 0.3], [-0.45, 0, 0.3],
              [wagR * 0.3, 0, -0.5], [wagR * 0.7, 0.25, -1.2], [wagR, -0.25, -1.7]
            ];
            for (var rseg = 0; rseg < 8; rseg++) {
              var rp3 = segPts[rseg];
              var rIdx = (rfi * 8 + rseg) * 3;
              rfArr[rIdx] = rx + rp3[0];
              rfArr[rIdx + 1] = ry + rp3[1];
              rfArr[rIdx + 2] = rz + rp3[2];
            }
          }
          engine.riverFishGeo.attributes.position.needsUpdate = true;
        }

        // Update "Witness" spirit eye glints softly brightening when paused
        if (engine.witnessGeo) {
          var wColArr = engine.witnessGeo.attributes.color.array;
          for (var wci = 0; wci < engine.witnessData.length; wci++) {
            var wcd = engine.witnessData[wci];
            var blink = Math.max(0, Math.sin(t * 0.9 + wcd.phase));
            var visW = witnessLevel * (0.35 + 0.65 * blink);
            for (var ey = 0; ey < 2; ey++) {
              var wcIdx = (wci * 2 + ey) * 3;
              wColArr[wcIdx] = 0.98 * visW;
              wColArr[wcIdx + 1] = 0.78 * visW;
              wColArr[wcIdx + 2] = 0.38 * visW;
            }
          }
          engine.witnessGeo.attributes.color.needsUpdate = true;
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
