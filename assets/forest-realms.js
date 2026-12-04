/* Procedural builders & custom GLSL shaders for the 20 monumental nocturnal/water realms.
   Shared rules:
   - Crisp distance-adaptive ShaderMaterials (fine close-up pixels, readable distant mountain silhouettes)
   - Colossal 240-480u mountain massifs & Z-buffer depth occluders for true alpine scale
   - 100% physically grounded hydrology: upper spillway channels -> cascades -> plunge-pool lakes -> continuous rivers
   - Two-pass dark mirror water (NormalBlending base + smooth non-popping AdditiveBlending ripples/currents)
   - Zero raw rectangular wire-boxes; zero water spawning from or vanishing into empty air */
(function (root, make) {
  'use strict';
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.__corestallRealms = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  var REALM_SPAN = 620;
  var REALM_START_Z = 3800;
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var smooth = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  var hash = function (s, i, salt) {
    var h = Math.sin(s * 17.3 + i * 12.9898 + salt * 78.233) * 43758.5453;
    return h - Math.floor(h);
  };

  var REALM_META = [
    { id: 'moon-willow', title: '[ 05 // MOON-WILLOW LAKE ]', hint: 'Weeping boughs trailing over a vast mirror lake ringed by alpine peaks', bg: 0x040912, fog: 0x050d18, density: 0.00072, sky: 0.95 },
    { id: 'twin-falls', title: '[ 06 // TWIN FALLS GORGE ]', hint: 'Upper canyon spillways pouring twin falls into an emerald plunge lake and river', bg: 0x040b14, fog: 0x06101c, density: 0.00076, sky: 0.90 },
    { id: 'biolum-river', title: '[ 07 // BIOLUMINESCENT REED RIVER ]', hint: 'A slow glowing river winding past towering mountain walls and marsh reeds', bg: 0x030910, fog: 0x040e16, density: 0.00074, sky: 0.90 },
    { id: 'aurora-marsh', title: '[ 08 // AURORA MARSH ]', hint: 'Emerald sky curtains reflected across marsh ponds beneath snow-dusted summits', bg: 0x040b12, fog: 0x06121a, density: 0.00068, sky: 1.00 },
    { id: 'drowned-cathedral', title: '[ 09 // DROWNED CATHEDRAL NAVE ]', hint: 'Soaring gothic vaults, carved piers, and flooded nave waters', bg: 0x04070e, fog: 0x060a14, density: 0.00085, sky: 0.15 },
    { id: 'tide-wall', title: '[ 10 // CRESTING SEA WALL ]', hint: 'Curved ocean swells breaking down into swirling tidal pools beside towering headlands', bg: 0x040a14, fog: 0x06101c, density: 0.00074, sky: 0.85 },
    { id: 'sky-arch-falls', title: '[ 11 // SKY-ARCH FALLS & CANYON RIVER ]', hint: 'Massive canyon mesas pouring twin rivers from upper rock notches into the gorge', bg: 0x050c18, fog: 0x081424, density: 0.00068, sky: 1.00 },
    { id: 'lantern-cove', title: '[ 12 // LANTERN COVE & SUNKEN BRIGANTINE ]', hint: 'A grounded tall-masted hull resting inside a mountain-sheltered harbor cove', bg: 0x030810, fog: 0x050d16, density: 0.00075, sky: 0.88 },
    { id: 'banyan-crossing', title: '[ 13 // BANYAN ROOT CROSSING ]', hint: 'Colossal weeping banyans anchored along a wide braided valley river', bg: 0x04090b, fog: 0x060e10, density: 0.00082, sky: 0.55 },
    { id: 'hot-springs', title: '[ 14 // HOT SPRING TERRACES ]', hint: 'Cascading mineral pools feeding a warm creek beside a cedar pavilion and peaks', bg: 0x070812, fog: 0x0a0d1a, density: 0.00078, sky: 0.82 },
    { id: 'obsidian-basin', title: '[ 15 // OBSIDIAN MIRROR BASIN ]', hint: 'Volcanic caldera peaks, basalt colonnades, and a dark shrine promontory', bg: 0x050408, fog: 0x09070d, density: 0.00072, sky: 0.85 },
    { id: 'sunken-belfry', title: '[ 16 // SUNKEN BELL-TOWER FORD ]', hint: 'Flooded cloister arches, lantern skiffs, and a tall stone belfry spire', bg: 0x050912, fog: 0x080f1c, density: 0.00074, sky: 0.85 },
    { id: 'rain-viaduct', title: '[ 17 // VIADUCT OF MIST & RAIN ]', hint: 'Two-tiered stone aqueduct arches and watchtowers spanning a misty gorge river', bg: 0x050810, fog: 0x070c16, density: 0.00080, sky: 0.65 },
    { id: 'cavern-river', title: '[ 18 // STARLIT CAVERN RIVER ]', hint: 'Monumental vaulted limestone cavern, terraced pools, and lantern-lit docks', bg: 0x03040a, fog: 0x050610, density: 0.00088, sky: 0.10 },
    { id: 'eclipse-harbor', title: '[ 19 // ECLIPSE HARBOR ]', hint: 'Twin tall harbor lighthouses, seawalls, moored ships, and a wide eclipsed bay', bg: 0x04050b, fog: 0x070912, density: 0.00066, sky: 1.00 },
    { id: 'crystal-geyser', title: '[ 20 // CRYSTAL GEYSER BASIN ]', hint: 'Towering quartz spires in terraced geothermal basins beneath snowy ridges', bg: 0x050612, fog: 0x08091a, density: 0.00074, sky: 0.78 },
    { id: 'tidal-reef', title: '[ 21 // TIDAL CAUSEWAY & DUSK REEF ]', hint: 'Sculpted coral archways, swaying sea fans, and clear tidal lagoon channels', bg: 0x040914, fog: 0x060f1d, density: 0.00072, sky: 0.90 },
    { id: 'veil-fjord', title: '[ 22 // VEIL FJORD CASCADES ]', hint: 'Glacier-carved 350m granite fjord walls pouring bridal-veil falls into deep cobalt water', bg: 0x040b15, fog: 0x071220, density: 0.00068, sky: 0.85 },
    { id: 'salt-mirror', title: '[ 23 // SALT FLATS MIRROR ]', hint: 'Endless hexagonal salt pans mirroring colossal cordillera peaks and standing stones', bg: 0x060914, fog: 0x090e1c, density: 0.00060, sky: 1.00 },
    { id: 'sunken-orrery', title: '[ 24 // THE HALF-SUNKEN ORRERY ]', hint: 'Colonnaded sanctuary basin framing eight turning brass astronomical rings', bg: 0x05070e, fog: 0x080b15, density: 0.00062, sky: 1.00 }
  ];

  function createShaders(THREE, uniforms) {
    var fogChunk = 'float fogF = 1.0 - exp(-uFogDensity * uFogDensity * mvDepth * mvDepth);\n';

    // Crisp fine close-up pixels (max 3.6px) + readable distant mountain peaks (min 1.15px)
    var staticMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aSize;',
        'uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  gl_PointSize = clamp((aSize * uScale / mvDepth) * uPixelRatio, 1.15, 3.6);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float core = smoothstep(0.5, 0.12, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor, clamp(fogF, 0.0, 0.88));',
        '  gl_FragColor = vec4(col, core * 0.90);',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, depthTest: true
    });

    var glowMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aSize;',
        'uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  gl_PointSize = clamp((aSize * uScale / mvDepth) * uPixelRatio, 1.25, 5.2);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float halo = pow(max(0.0, 1.0 - d * 2.0), 1.85);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.25, clamp(fogF * 0.82, 0.0, 0.86));',
        '  gl_FragColor = vec4(col, halo * 0.84);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    // Pass 1: Continuous dark mirror water base (NormalBlending)
    var darkWaterMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aPhase;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  float r = sin(uTime * 1.1 + aPhase + p.x * 0.05 + p.z * 0.04);',
        '  p.y += r * 0.16;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        '  vCol = color * (0.88 + 0.14 * r);',
        '  gl_PointSize = clamp((2.8 * uScale / mvDepth) * uPixelRatio, 1.45, 5.5);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float soft = smoothstep(0.5, 0.05, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor, clamp(fogF, 0.0, 0.90));',
        '  gl_FragColor = vec4(col, soft * 0.78);',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, depthTest: true
    });

    // Pass 2: Smooth non-popping specular glints, concentric ripples, & continuous river currents
    var waterMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aPhase; attribute float aKind;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float vAlpha; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  float s = sin(uTime * 1.5 + aPhase);',
        '  float flowAlpha = 1.0;',
        '  if(aKind > 1.5){',
        '    float life = fract(uTime * 0.42 + aPhase * 0.15915);',
        '    p.z += (life - 0.5) * 9.0;',
        '    flowAlpha = sin(life * 3.14159265);',
        '  } else {',
        '    p.y += s * (aKind > 0.5 ? 0.24 : 0.12);',
        '  }',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        '  vCol = color;',
        '  vAlpha = aKind > 1.5 ? (0.40 * flowAlpha) : (aKind > 0.5 ? (0.32 + 0.34 * max(0.0, s)) : (0.16 + 0.24 * max(0.0, s)));',
        '  gl_PointSize = clamp(((aKind > 0.5 ? 2.1 : 1.55) * uScale / mvDepth) * uPixelRatio, 1.0, 3.8);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vAlpha; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float core = smoothstep(0.5, 0.1, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.25, clamp(fogF * 0.85, 0.0, 0.88));',
        '  gl_FragColor = vec4(col, core * vAlpha);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    // Waterfall & confined steam streams: strictly tethered from source spillway to plunge basin (never teleporting)
    var streamMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute vec3 aVel; attribute float aSeed; attribute float aSpan;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float vFade; varying float mvDepth;',
        'void main(){',
        '  float life = fract(uTime * 0.34 + aSeed);',
        '  vec3 p = position + aVel * (life * aSpan);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  vFade = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.84, life);',
        '  gl_PointSize = clamp((1.75 * uScale / mvDepth) * uPixelRatio, 1.05, 3.8);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vFade; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float core = smoothstep(0.5, 0.1, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.3, clamp(fogF * 0.8, 0.0, 0.88));',
        '  gl_FragColor = vec4(col, core * vFade * 0.72);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    var windMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aAmp; attribute float aPhase;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  p.x += sin(uTime * 1.1 + aPhase + p.z * 0.05) * aAmp;',
        '  p.z += cos(uTime * 0.85 + aPhase * 1.3) * aAmp * 0.35;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  gl_PointSize = clamp((1.65 * uScale / mvDepth) * uPixelRatio, 1.0, 3.6);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  vec3 col = mix(vCol, uFogColor, clamp(1.0 - exp(-uFogDensity * uFogDensity * mvDepth * mvDepth), 0.0, 0.90));',
        '  gl_FragColor = vec4(col, smoothstep(0.5, 0.12, d) * 0.86);',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, depthTest: true
    });

    return {
      staticMat: staticMat, glowMat: glowMat,
      darkWaterMat: darkWaterMat, waterMat: waterMat,
      streamMat: streamMat, windMat: windMat
    };
  }

  function buildRealmZone(THREE, realmIdx, pathX, walkDeckY, shaders, occMat) {
    var z0 = REALM_START_Z + realmIdx * REALM_SPAN;
    var z1 = z0 + REALM_SPAN;
    var zMid = z0 + REALM_SPAN * 0.5;
    var cx = pathX(zMid);
    var dy = walkDeckY(zMid);
    var meta = REALM_META[realmIdx];
    var group = new THREE.Group();

    var sPos = [], sCol = [], sSize = [];
    var gPos = [], gCol = [], gSize = [];
    var dwPos = [], dwCol = [], dwPhase = [];
    var wPos = [], wCol = [], wPhase = [], wKind = [];
    var stPos = [], stCol = [], stVel = [], stSeed = [], stSpan = [];
    var wdPos = [], wdCol = [], wdAmp = [], wdPhase = [];
    var sSeed = 200 + realmIdx * 43;

    function addS(x, y, z, r, g, b, sz) { sPos.push(x, y, z); sCol.push(r, g, b); sSize.push(sz || 1.45); }
    function addG(x, y, z, r, g, b, sz) { gPos.push(x, y, z); gCol.push(r, g, b); gSize.push(sz || 2.0); }
    function addDW(x, y, z, r, g, b, ph) { dwPos.push(x, y, z); dwCol.push(r, g, b); dwPhase.push(ph || 0); }
    function addW(x, y, z, r, g, b, ph, kind) { wPos.push(x, y, z); wCol.push(r, g, b); wPhase.push(ph || 0); wKind.push(kind || 0); }
    function addSt(x, y, z, vx, vy, vz, span, r, g, b, seed) {
      stPos.push(x, y, z); stCol.push(r, g, b); stVel.push(vx, vy, vz); stSeed.push(seed); stSpan.push(span);
    }
    function addWd(x, y, z, r, g, b, amp, ph) {
      wdPos.push(x, y, z); wdCol.push(r, g, b); wdAmp.push(amp); wdPhase.push(ph);
    }

    function addOccBox(x, y, z, w, h, d, ry) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), occMat);
      m.position.set(x, y, z);
      if (ry) m.rotation.y = ry;
      m.renderOrder = 0;
      group.add(m);
    }

    // Colossal Alpine Mountain Massif (240..460u tall with occluder silhouette + ridgeline crags + frost crests)
    function addMountainPeak(mx, yBase, mz, rx, height, rz, colBase, colPeak, count) {
      addOccBox(mx, yBase + height * 0.40, mz, rx * 1.15, height * 0.80, rz * 1.15, 0);
      addOccBox(mx, yBase + height * 0.72, mz, rx * 0.55, height * 0.42, rz * 0.55, 0);
      for (var i = 0; i < count; i++) {
        var u = Math.pow(hash(sSeed, i * 4 + 1, 1), 0.82);
        var ang = hash(sSeed, i * 4 + 2, 2) * Math.PI * 2;
        var ridge = 0.72 + Math.abs(Math.cos(ang * 2.5 + u * 2.2)) * 0.36;
        var rad = (0.35 + hash(sSeed, i * 4 + 3, 3) * 0.65) * (1 - u * 0.86) * ridge;
        var px = mx + Math.cos(ang) * rad * rx;
        var pz = mz + Math.sin(ang) * rad * rz;
        var py = yBase + u * height;
        var tPeak = smooth((u - 0.58) / 0.42);
        var shade = 0.80 + hash(sSeed, i * 4 + 4, 4) * 0.40;
        addS(
          px, py, pz,
          (colBase[0] * (1 - tPeak) + colPeak[0] * tPeak) * shade,
          (colBase[1] * (1 - tPeak) + colPeak[1] * tPeak) * shade,
          (colBase[2] * (1 - tPeak) + colPeak[2] * tPeak) * shade,
          1.5 + tPeak * 0.45
        );
      }
      sSeed += 11;
    }

    // Flanking mountain cordillera flanking each realm for monumental scale
    function addBackdropRange(colBase, colPeak, baseH) {
      for (var m = 0; m < 4; m++) {
        var side = m % 2 === 0 ? -1 : 1;
        var mz = z0 + 95 + m * 145;
        var mx = pathX(mz) + side * (320 + hash(sSeed, m, 1) * 140);
        var mh = baseH + hash(sSeed, m, 2) * 140;
        addMountainPeak(mx, dy - 16, mz, 195, mh, 185, colBase, colPeak, 1600);
      }
      sSeed += 17;
    }

    function addCliffMound(x, yBase, z, rx, h, rz, colBase, colTop, count) {
      addOccBox(x, yBase + h * 0.45, z, rx * 1.3, h * 0.85, rz * 1.3, 0);
      for (var i = 0; i < count; i++) {
        var u = hash(sSeed, i * 5 + 1, 1);
        var ang = hash(sSeed, i * 5 + 2, 2) * Math.PI * 2;
        var rad = Math.pow(hash(sSeed, i * 5 + 3, 3), 0.52) * (1 - u * 0.52);
        var crag = 0.82 + Math.sin(ang * 3 + u * 5) * 0.18;
        var px = x + Math.cos(ang) * rad * rx * crag;
        var pz = z + Math.sin(ang) * rad * rz * crag;
        var py = yBase + u * h;
        var tCol = clamp(u, 0, 1);
        var shade = 0.82 + hash(sSeed, i * 5 + 4, 4) * 0.36;
        addS(
          px, py, pz,
          (colBase[0] * (1 - tCol) + colTop[0] * tCol) * shade,
          (colBase[1] * (1 - tCol) + colTop[1] * tCol) * shade,
          (colBase[2] * (1 - tCol) + colTop[2] * tCol) * shade,
          1.45 + tCol * 0.35
        );
      }
      sSeed += 11;
    }

    function addColumn(x, yBase, z, rBot, rTop, h, col, count, occ) {
      if (occ) addOccBox(x, yBase + h * 0.5, z, rBot * 1.6, h, rBot * 1.6, 0);
      for (var i = 0; i < count; i++) {
        var u = hash(sSeed, i * 3 + 1, 1);
        var a = hash(sSeed, i * 3 + 2, 2) * Math.PI * 2;
        var rr = rBot * (1 - u) + rTop * u;
        var sh = 0.82 + hash(sSeed, i * 3 + 3, 3) * 0.35;
        addS(x + Math.cos(a) * rr, yBase + u * h, z + Math.sin(a) * rr, col[0] * sh, col[1] * sh, col[2] * sh, 1.4);
      }
      sSeed += 7;
    }

    function addTree(x, yBase, z, sc, leafCol, drooping) {
      addColumn(x, yBase, z, 1.6 * sc, 0.8 * sc, 24 * sc, [0.24, 0.17, 0.12], 95, true);
      if (drooping) {
        for (var br = 0; br < 14; br++) {
          var ba = (br / 14) * Math.PI * 2 + hash(sSeed, br, 1) * 0.4;
          var dist = (7 + hash(sSeed, br, 2) * 9) * sc;
          var topY = yBase + (22 + hash(sSeed, br, 3) * 7) * sc;
          var len = (14 + hash(sSeed, br, 4) * 11) * sc;
          for (var d = 0; d < 20; d++) {
            var u = d / 19;
            addWd(x + Math.cos(ba) * dist * (0.4 + 0.6 * u), topY - u * len, z + Math.sin(ba) * dist * (0.4 + 0.6 * u), leafCol[0], leafCol[1], leafCol[2], 0.55 * u, br * 0.7 + u * 2);
          }
        }
      } else {
        for (var tier = 0; tier < 4; tier++) {
          var ty = yBase + (15 + tier * 10) * sc;
          var tr = (14.0 - tier * 2.6) * sc;
          for (var p = 0; p < 75; p++) {
            var a = hash(sSeed, tier * 80 + p, 1) * Math.PI * 2;
            var r = Math.pow(hash(sSeed, tier * 80 + p, 2), 0.6) * tr;
            var py = ty + (1 - r / tr) * 7 * sc - (r / tr) * 4 * sc;
            var sh = 0.75 + tier * 0.12 + hash(sSeed, tier * 80 + p, 3) * 0.25;
            addS(x + Math.cos(a) * r, py, z + Math.sin(a) * r, leafCol[0] * sh, leafCol[1] * sh, leafCol[2] * sh, 1.5);
          }
        }
      }
      sSeed += 13;
    }

    function addPond(lx, ly, lz, rx, rz, darkCol, glintCol, basePts, ringCenters) {
      for (var i = 0; i < basePts; i++) {
        var a = hash(sSeed, i * 2 + 1, 1) * Math.PI * 2;
        var r = Math.sqrt(hash(sSeed, i * 2 + 2, 2));
        var wx = lx + Math.cos(a) * r * rx;
        var wz = lz + Math.sin(a) * r * rz;
        var ph = hash(sSeed, i, 3) * 6.283;
        var edge = smooth((r - 0.84) / 0.16);
        addDW(wx, ly, wz, darkCol[0] * (1 - edge * 0.3), darkCol[1] * (1 - edge * 0.3), darkCol[2] * (1 - edge * 0.3), ph);
        if (i % 10 === 0) addW(wx, ly + 0.14, wz, glintCol[0], glintCol[1], glintCol[2], ph, 0);
      }
      if (ringCenters) {
        for (var rc = 0; rc < ringCenters.length; rc++) {
          var c = ringCenters[rc];
          for (var rn = 1; rn <= 4; rn++) {
            var rr = rn * 5.5;
            for (var rp = 0; rp < 42; rp++) {
              var ra = (rp / 42) * Math.PI * 2;
              addW(c[0] + Math.cos(ra) * rr, ly + 0.22, c[1] + Math.sin(ra) * rr, glintCol[0], glintCol[1], glintCol[2], rn * 1.3 + rp * 0.12, 1);
            }
          }
        }
      }
      sSeed += 19;
    }

    function addWindingRiver(zStart, zEnd, xCenterFn, halfWidth, yLevel, darkCol, flowCol, bankCol) {
      var steps = Math.max(95, Math.round((zEnd - zStart) / 3.2));
      for (var iz = 0; iz < steps; iz++) {
        var z = zStart + (iz / (steps - 1)) * (zEnd - zStart);
        var rxC = xCenterFn(z);
        var samples = 20;
        for (var ix = 0; ix < samples; ix++) {
          var u = (ix / (samples - 1)) * 2 - 1 + (hash(sSeed, iz * 30 + ix, 1) - 0.5) * 0.14;
          var px = rxC + u * halfWidth;
          var pz = z + (hash(sSeed, iz * 30 + ix, 2) - 0.5) * 3.8;
          var ph = hash(sSeed, iz * 30 + ix, 3) * 6.283;
          addDW(px, yLevel, pz, darkCol[0], darkCol[1], darkCol[2], ph);
          if (Math.abs(u) < 0.72 && (iz + ix) % 4 === 0) {
            addW(px, yLevel + 0.16, pz, flowCol[0], flowCol[1], flowCol[2], ph, 2);
          }
        }
        if (bankCol) {
          for (var side = -1; side <= 1; side += 2) {
            var bx = rxC + side * (halfWidth + 1.5 + hash(sSeed, iz * 7 + side, 4) * 3.5);
            addS(bx, yLevel + 0.6 + hash(sSeed, iz, 5) * 1.1, z, bankCol[0], bankCol[1], bankCol[2], 1.4);
          }
        }
      }
      sSeed += 23;
    }

    // Grounded waterfall: builds a real carved stone spillway ledge from cliffBackX -> lipX at yTop,
    // an upper feed stream flowing along the ledge, and a curtain pouring straight into the plunge lake at yBot!
    function addSpillwayCascade(cliffBackX, lipX, yTop, zCenter, width, yBot, waterCol, count) {
      var dir = lipX > cliffBackX ? 1 : -1;
      var len = Math.abs(lipX - cliffBackX);
      // Stone spillway trough & upper feed stream sitting ON the rock ledge (never spawning from empty air!)
      for (var s = 0; s < 320; s++) {
        var t = hash(sSeed, s, 1);
        var sx = cliffBackX + dir * t * len;
        var sz = zCenter + (hash(sSeed, s, 2) - 0.5) * (width + 6);
        if (Math.abs(sz - zCenter) > width * 0.48) {
          addS(sx, yTop + 1.4, sz, 0.24, 0.30, 0.36, 1.45);
        } else {
          addDW(sx, yTop + 0.2, sz, 0.05, 0.18, 0.28, hash(sSeed, s, 3) * 6.28);
          addW(sx, yTop + 0.4, sz, waterCol[0], waterCol[1], waterCol[2], hash(sSeed, s, 3) * 6.28, 0);
        }
      }
      // Continuous vertical curtain falling cleanly from lipX at yTop down to yBot inside the plunge pool
      var drop = yTop - yBot;
      for (var i = 0; i < count; i++) {
        var zOff = (hash(sSeed, i, 4) - 0.5) * width;
        var xJit = (hash(sSeed, i, 5) - 0.5) * 2.0;
        addSt(
          lipX + xJit, yTop, zCenter + zOff,
          dir * 6.0, -drop, 0,
          1.0, waterCol[0], waterCol[1], waterCol[2], hash(sSeed, i, 6)
        );
      }
      // Subtle foam ring strictly on the water surface around the impact zone (zero floating air spray!)
      for (var fm = 0; fm < 180; fm++) {
        var fa = hash(sSeed, fm, 7) * Math.PI * 2;
        var fr = 3 + hash(sSeed, fm, 8) * width * 0.72;
        addW(lipX + dir * 6 + Math.cos(fa) * fr, yBot + 0.28, zCenter + Math.sin(fa) * fr, waterCol[0], waterCol[1], waterCol[2], fa, 1);
      }
      sSeed += 29;
    }

    function addOrganicTerrain(colLow, colHigh, pointCount, riverFn, riverHalfW) {
      for (var i = 0; i < pointCount; i++) {
        var z = z0 + hash(sSeed, i * 3 + 1, 1) * REALM_SPAN;
        var pxC = pathX(z);
        var side = (i % 2 === 0 ? -1 : 1);
        var dist = 8 + Math.pow(hash(sSeed, i * 3 + 2, 2), 1.35) * 290;
        var x = pxC + side * dist;
        if (riverFn && Math.abs(x - riverFn(z)) < (riverHalfW || 18)) continue;
        var bank = smooth((dist - 16) / 78);
        var hill = (Math.sin(x * 0.013 + z * 0.011) * 14 + Math.cos(x * 0.022 - z * 0.016) * 8 + 11) * bank;
        var py = dy - 3.2 + hill;
        var tH = clamp((py - (dy - 4)) / 30, 0, 1);
        var sh = 0.8 + hash(sSeed, i * 3 + 3, 3) * 0.4;
        addS(
          x, py, z,
          (colLow[0] * (1 - tH) + colHigh[0] * tH) * sh,
          (colLow[1] * (1 - tH) + colHigh[1] * tH) * sh,
          (colLow[2] * (1 - tH) + colHigh[2] * tH) * sh,
          1.4 + tH * 0.35
        );
      }
      sSeed += 31;
    }

    function addNaturalPath(kind, pathCol, accentCol) {
      var steps = kind === 'boardwalk' ? 220 : 280;
      for (var i = 0; i < steps; i++) {
        var z = z0 + (i / (steps - 1)) * REALM_SPAN;
        var px = pathX(z), py = walkDeckY(z);
        if (kind === 'boardwalk') {
          var halfW = 6.4;
          for (var b = 0; b < 8; b++) {
            var u = (b / 7 - 0.5) * 2 + (hash(sSeed, i * 9 + b, 1) - 0.5) * 0.18;
            addS(px + u * halfW, py, z + (hash(sSeed, i * 9 + b, 2) - 0.5) * 1.4, pathCol[0], pathCol[1], pathCol[2], 1.35);
          }
          if (i % 18 === 0) {
            var ls = ((i / 18) | 0) % 2 === 0 ? -1 : 1;
            addColumn(px + ls * 7.2, py - 2.5, z, 0.45, 0.35, 7.2, [0.24, 0.18, 0.13], 18, false);
            addG(px + ls * 7.2, py + 5.0, z, accentCol[0], accentCol[1], accentCol[2], 2.2);
          }
        } else {
          for (var t = 0; t < 7; t++) {
            var spread = (hash(sSeed, i * 11 + t, 1) - 0.5) * 14.0;
            var jitterZ = (hash(sSeed, i * 11 + t, 2) - 0.5) * 2.2;
            var edgeFade = 1 - Math.abs(spread) / 14.5;
            addS(px + spread, py - 0.2, z + jitterZ, pathCol[0] * edgeFade, pathCol[1] * edgeFade, pathCol[2] * edgeFade, 1.35);
          }
        }
      }
      sSeed += 37;
    }

    // ==================== ALL 20 MONUMENTAL REALMS ====================

    if (realmIdx === 0) {
      // 05 // MOON-WILLOW LAKE
      addBackdropRange([0.08, 0.13, 0.18], [0.26, 0.34, 0.42], 290);
      addNaturalPath('boardwalk', [0.26, 0.20, 0.15], [0.95, 0.82, 0.52]);
      addPond(cx + 35, dy - 2.5, zMid + 20, 220, 280, [0.04, 0.10, 0.16], [0.58, 0.85, 0.96], 5400, [[cx + 42, zMid - 40], [cx - 30, zMid + 65]]);
      addWindingRiver(z0, z1, function (z) { return pathX(z) + 55; }, 28, dy - 2.5, [0.03, 0.08, 0.13], [0.42, 0.72, 0.86], [0.16, 0.24, 0.20]);
      addOrganicTerrain([0.08, 0.18, 0.16], [0.14, 0.26, 0.24], 5000, function (z) { return pathX(z) + 55; }, 45);
      for (var w = 0; w < 12; w++) {
        var side0 = w % 2 === 0 ? -1 : 1;
        addTree(pathX(z0 + 40 + w * 48) + side0 * (45 + hash(sSeed, w, 1) * 55), dy - 2.2, z0 + 40 + w * 48, 1.3, [0.20, 0.52, 0.44], true);
      }
    } else if (realmIdx === 1) {
      // 06 // TWIN FALLS GORGE (anchored spillways on colossal canyon walls -> emerald plunge lake -> river)
      addBackdropRange([0.10, 0.15, 0.20], [0.28, 0.38, 0.46], 340);
      var gorgeRiver = function (z) { return pathX(z) - 52 + Math.sin(z * 0.014) * 12; };
      addNaturalPath('trail', [0.20, 0.22, 0.24], [0.55, 0.86, 0.98]);
      addPond(cx - 56, dy - 3.0, zMid + 15, 84, 110, [0.03, 0.10, 0.16], [0.56, 0.90, 0.98], 4000, [[cx - 58, zMid - 12], [cx - 50, zMid + 38]]);
      addWindingRiver(z0, z1, gorgeRiver, 26, dy - 3.0, [0.03, 0.09, 0.14], [0.46, 0.84, 0.95], [0.18, 0.25, 0.24]);
      addOrganicTerrain([0.10, 0.16, 0.20], [0.22, 0.30, 0.34], 5400, gorgeRiver, 34);
      addCliffMound(cx - 118, dy - 4, zMid - 20, 62, 115, 95, [0.12, 0.16, 0.22], [0.28, 0.36, 0.42], 2400);
      addCliffMound(cx - 108, dy - 4, zMid + 58, 54, 92, 74, [0.12, 0.16, 0.22], [0.26, 0.34, 0.40], 1900);
      addCliffMound(cx + 96, dy - 4, zMid + 10, 56, 98, 120, [0.12, 0.16, 0.22], [0.26, 0.34, 0.38], 2100);
      addSpillwayCascade(cx - 105, cx - 72, dy + 66, zMid - 12, 18, dy - 3.0, [0.62, 0.90, 1.0], 1100);
      addSpillwayCascade(cx - 98, cx - 68, dy + 52, zMid + 38, 14, dy - 3.0, [0.58, 0.88, 0.98], 950);
    } else if (realmIdx === 2) {
      // 07 // BIOLUMINESCENT REED RIVER
      addBackdropRange([0.06, 0.12, 0.14], [0.20, 0.32, 0.34], 270);
      var reedRiver = function (z) { return pathX(z) + 34 * Math.sin((z - z0) * 0.015); };
      addNaturalPath('boardwalk', [0.20, 0.26, 0.22], [0.42, 0.95, 0.82]);
      addWindingRiver(z0, z1, reedRiver, 34, dy - 2.6, [0.02, 0.09, 0.11], [0.36, 0.92, 0.82], [0.12, 0.28, 0.22]);
      addPond(cx - 48, dy - 2.6, zMid, 68, 92, [0.02, 0.08, 0.11], [0.38, 0.92, 0.82], 2400, [[cx - 45, zMid]]);
      addOrganicTerrain([0.06, 0.16, 0.14], [0.12, 0.28, 0.22], 4600, reedRiver, 36);
      for (var rd = 0; rd < 520; rd++) {
        var rz2 = z0 + hash(sSeed, rd, 1) * REALM_SPAN;
        var rs = rd % 2 === 0 ? -1 : 1;
        var rx2 = reedRiver(rz2) + rs * (28 + hash(sSeed, rd, 2) * 16);
        if (Math.abs(rx2 - pathX(rz2)) < 11) continue;
        var rh = 8 + hash(sSeed, rd, 3) * 9;
        for (var rk = 0; rk < 7; rk++) {
          var u = rk / 6;
          addWd(rx2, dy - 2.5 + u * rh, rz2, 0.16 + 0.22 * u, 0.56 + 0.36 * u, 0.45 + 0.35 * u, 0.7 * u, rd * 0.4);
        }
        addG(rx2, dy - 2.5 + rh, rz2, 0.36, 0.96, 0.82, 2.0);
      }
    } else if (realmIdx === 3) {
      // 08 // AURORA MARSH
      addBackdropRange([0.07, 0.14, 0.16], [0.22, 0.38, 0.36], 320);
      var marshRiver = function (z) { return pathX(z) - 26 + Math.cos(z * 0.01) * 20; };
      addNaturalPath('boardwalk', [0.22, 0.24, 0.26], [0.46, 0.96, 0.76]);
      addPond(cx + 42, dy - 2.6, zMid - 20, 185, 230, [0.03, 0.09, 0.12], [0.36, 0.86, 0.68], 4600, [[cx + 50, zMid]]);
      addWindingRiver(z0, z1, marshRiver, 28, dy - 2.6, [0.02, 0.08, 0.11], [0.34, 0.84, 0.66], [0.10, 0.22, 0.18]);
      addOrganicTerrain([0.07, 0.16, 0.14], [0.12, 0.24, 0.22], 4200, marshRiver, 34);
      for (var t3 = 0; t3 < 10; t3++) {
        addTree(pathX(z0 + 50 + t3 * 55) + (t3 % 2 === 0 ? -74 : 78), dy - 2.2, z0 + 50 + t3 * 55, 1.25, [0.12, 0.30, 0.26], false);
      }
      for (var ac = 0; ac < 2; ac++) {
        for (var ai = 0; ai < 130; ai++) {
          var az = z0 + 35 + (ai / 129) * (REALM_SPAN - 70);
          var ax = pathX(az) + Math.sin(az * 0.018 + ac * 1.6) * 130 + (ac === 0 ? -55 : 65);
          for (var av = 0; av < 18; av++) {
            var u3 = av / 17;
            addWd(ax, dy + 115 + u3 * 88, az, 0.18 + u3 * 0.24, 0.94 - u3 * 0.34, 0.56 + u3 * 0.38, 5.5, ai * 0.15 + ac);
          }
        }
      }
    } else if (realmIdx === 4) {
      // 09 // DROWNED CATHEDRAL NAVE (monumental 115u gothic vaults & flooded nave)
      addNaturalPath('trail', [0.22, 0.25, 0.30], [0.92, 0.78, 0.50]);
      addPond(cx, dy - 2.0, zMid, 130, 300, [0.03, 0.06, 0.12], [0.68, 0.78, 0.92], 5200, null);
      addOrganicTerrain([0.08, 0.11, 0.16], [0.16, 0.20, 0.26], 3000, null, 0);
      for (var bay = 0; bay < 8; bay++) {
        var bz = z0 + 55 + bay * 72, bx = pathX(bz);
        addColumn(bx - 42, dy - 3, bz, 4.2, 3.2, 84, [0.34, 0.38, 0.45], 260, true);
        addColumn(bx + 42, dy - 3, bz, 4.2, 3.2, 84, [0.34, 0.38, 0.45], 260, true);
        for (var ar = 0; ar < 80; ar++) {
          var u4 = ar / 79, rx4 = (u4 - 0.5) * 84;
          var archY = dy + 80 + (1 - Math.abs(u4 - 0.5) * 2) * 38 - Math.pow(u4 - 0.5, 2) * 20;
          addS(bx + rx4, archY, bz, 0.40, 0.44, 0.52, 1.5);
        }
      }
      for (var lw = -1; lw <= 1; lw++) {
        var lx = pathX(z1 - 45) + lw * 18, lh = lw === 0 ? 52 : 38;
        for (var lp = 0; lp < 110; lp++) {
          var lu = lp / 109, ly = dy + 18 + lu * lh;
          var wHalf = 6.0 * (1 - Math.pow(Math.max(0, lu - 0.55) / 0.45, 1.6));
          addG(lx - wHalf, ly, z1 - 45, 0.94, 0.78, 0.46, 2.2);
          addG(lx + wHalf, ly, z1 - 45, 0.94, 0.78, 0.46, 2.2);
        }
      }
    } else if (realmIdx === 5) {
      // 10 // CRESTING SEA WALL
      addBackdropRange([0.10, 0.15, 0.22], [0.26, 0.34, 0.42], 280);
      addNaturalPath('boardwalk', [0.26, 0.24, 0.22], [0.58, 0.90, 0.98]);
      addPond(cx - 58, dy - 2.6, zMid, 140, 260, [0.03, 0.10, 0.16], [0.56, 0.92, 0.98], 4800, [[cx - 48, zMid - 40], [cx - 42, zMid + 45]]);
      addOrganicTerrain([0.10, 0.16, 0.22], [0.22, 0.28, 0.34], 4200, null, 0);
      addCliffMound(cx + 86, dy - 4, zMid, 54, 88, 190, [0.14, 0.18, 0.24], [0.28, 0.34, 0.40], 2800);
      addOccBox(cx - 80, dy + 18, zMid, 38, 38, 185, 0);
      for (var wi = 0; wi < 4400; wi++) {
        var wz = z0 + 70 + hash(sSeed, wi, 1) * (REALM_SPAN - 140), wU = hash(sSeed, wi, 2);
        var ang = wU * Math.PI * 1.15;
        var wx = pathX(wz) - 88 + Math.sin(ang) * 34 + (wU > 0.78 ? (wU - 0.78) * 60 : 0);
        var wy = dy - 2.5 + (1 - Math.cos(ang)) * 26 + (hash(sSeed, wi, 3) - 0.5) * 1.6;
        var crest = smooth((wU - 0.72) / 0.28);
        addS(wx, wy, wz, 0.14 + crest * 0.62, 0.46 + crest * 0.44, 0.68 + crest * 0.30, 1.5);
      }
    } else if (realmIdx === 6) {
      // 11 // SKY-ARCH FALLS & CANYON RIVER (grounded spillways on monumental mesas -> canyon river below!)
      addBackdropRange([0.12, 0.16, 0.24], [0.28, 0.38, 0.48], 380);
      var canyonRiver = function (z) { return pathX(z) + Math.sin(z * 0.012) * 18; };
      addNaturalPath('boardwalk', [0.26, 0.28, 0.32], [0.62, 0.92, 1.0]);
      addPond(cx, dy - 18, zMid, 175, 260, [0.03, 0.09, 0.16], [0.56, 0.90, 0.98], 4600, [[cx - 58, zMid - 20], [cx + 58, zMid + 30]]);
      addWindingRiver(z0, z1, canyonRiver, 38, dy - 18, [0.03, 0.09, 0.15], [0.46, 0.85, 0.96], [0.16, 0.24, 0.28]);
      addCliffMound(cx - 108, dy - 20, zMid - 25, 62, 118, 105, [0.14, 0.18, 0.24], [0.24, 0.46, 0.44], 2600);
      addCliffMound(cx + 112, dy - 20, zMid + 25, 62, 122, 105, [0.14, 0.18, 0.24], [0.24, 0.46, 0.44], 2600);
      addSpillwayCascade(cx - 96, cx - 64, dy + 62, zMid - 20, 18, dy - 18, [0.64, 0.92, 1.0], 1150);
      addSpillwayCascade(cx + 98, cx + 66, dy + 64, zMid + 30, 18, dy - 18, [0.64, 0.92, 1.0], 1150);
      for (var bp = 0; bp < 6; bp++) {
        var pz6 = z0 + 90 + bp * 85, px6 = pathX(pz6);
        addColumn(px6 - 9, dy - 20, pz6, 2.2, 1.6, 24, [0.28, 0.32, 0.38], 100, true);
        addColumn(px6 + 9, dy - 20, pz6, 2.2, 1.6, 24, [0.28, 0.32, 0.38], 100, true);
      }
    } else if (realmIdx === 7) {
      // 12 // LANTERN COVE & SUNKEN BRIGANTINE
      addBackdropRange([0.08, 0.12, 0.18], [0.24, 0.30, 0.38], 310);
      addNaturalPath('boardwalk', [0.28, 0.20, 0.14], [0.98, 0.80, 0.44]);
      addPond(cx - 35, dy - 2.4, zMid, 200, 270, [0.03, 0.08, 0.14], [0.92, 0.78, 0.48], 5000, [[cx - 50, zMid]]);
      addOrganicTerrain([0.08, 0.14, 0.16], [0.16, 0.22, 0.26], 4000, null, 0);
      var sx7 = cx - 58, sz7 = zMid + 10;
      addOccBox(sx7, dy + 8, sz7, 30, 22, 108, 0.26);
      for (var ri7 = 0; ri7 < 28; ri7++) {
        var u7 = (ri7 / 27) * 2 - 1, beam = (1 - u7 * u7) * 18;
        for (var kp = -18; kp <= 18; kp++) {
          var ku = kp / 18;
          addS(sx7 + ku * beam * Math.cos(0.26) - u7 * 54 * Math.sin(0.26), dy - 2 + Math.pow(Math.abs(ku), 1.65) * 18, sz7 + ku * beam * Math.sin(0.26) + u7 * 54 * Math.cos(0.26), 0.38, 0.24, 0.16, 1.5);
        }
      }
      addColumn(sx7 - 4, dy + 2, sz7 - 16, 1.6, 0.8, 64, [0.36, 0.26, 0.18], 160, false);
      addColumn(sx7 + 5, dy + 2, sz7 + 20, 1.3, 0.7, 50, [0.36, 0.26, 0.18], 130, false);
      addG(sx7 - 4, dy + 58, sz7 - 16, 0.98, 0.80, 0.44, 2.8);
    } else if (realmIdx === 8) {
      // 13 // BANYAN ROOT CROSSING
      addBackdropRange([0.07, 0.13, 0.11], [0.18, 0.28, 0.24], 270);
      var swampRiver = function (z) { return pathX(z) + Math.sin(z * 0.015) * 25; };
      addNaturalPath('boardwalk', [0.24, 0.20, 0.14], [0.52, 0.92, 0.68]);
      addWindingRiver(z0, z1, swampRiver, 40, dy - 2.6, [0.02, 0.08, 0.09], [0.32, 0.72, 0.56], [0.12, 0.24, 0.16]);
      addOrganicTerrain([0.06, 0.15, 0.12], [0.12, 0.24, 0.18], 4400, swampRiver, 42);
      for (var bt = 0; bt < 12; bt++) {
        var bz8 = z0 + 45 + bt * 48, side8 = bt % 2 === 0 ? -1 : 1;
        var bx8 = pathX(bz8) + side8 * (42 + hash(sSeed, bt, 1) * 36);
        addColumn(bx8, dy - 3, bz8, 4.4, 2.6, 36, [0.26, 0.19, 0.14], 180, true);
        for (var cr = 0; cr < 160; cr++) {
          var ca = hash(sSeed, bt * 200 + cr, 1) * Math.PI * 2, cRad = Math.pow(hash(sSeed, bt * 200 + cr, 2), 0.5) * 34;
          addS(bx8 + Math.cos(ca) * cRad, dy + 32 + Math.cos((cRad / 34) * Math.PI * 0.5) * 16 + (hash(sSeed, cr, 3) - 0.5) * 6, bz8 + Math.sin(ca) * cRad, 0.14, 0.42, 0.28, 1.5);
        }
        for (var ar8 = 0; ar8 < 8; ar8++) {
          var ra8 = (ar8 / 8) * Math.PI * 2 + bt;
          var rx8 = bx8 + Math.cos(ra8) * (12 + hash(sSeed, ar8, 4) * 14), rz8 = bz8 + Math.sin(ra8) * (12 + hash(sSeed, ar8, 5) * 14);
          for (var rp = 0; rp < 20; rp++) {
            var u8 = rp / 19;
            addWd(rx8, dy - 2.6 + u8 * 34, rz8, 0.26, 0.20, 0.14, 0.45 * Math.sin(u8 * Math.PI), ar8);
          }
        }
      }
    } else if (realmIdx === 9) {
      // 14 // HOT SPRING TERRACES
      addBackdropRange([0.12, 0.12, 0.16], [0.28, 0.24, 0.30], 330);
      var springRiver = function (z) { return pathX(z) - 42; };
      addNaturalPath('trail', [0.24, 0.22, 0.22], [0.98, 0.72, 0.46]);
      addWindingRiver(z0, z1, springRiver, 26, dy - 2.8, [0.05, 0.12, 0.16], [0.46, 0.88, 0.94], [0.28, 0.24, 0.22]);
      addOrganicTerrain([0.14, 0.14, 0.16], [0.26, 0.22, 0.24], 4400, springRiver, 30);
      var poolSpecs = [[-46, z0 + 160, 34], [46, z0 + 235, 38], [-48, z0 + 355, 40], [48, z0 + 445, 36]];
      for (var ps = 0; ps < poolSpecs.length; ps++) {
        var sp = poolSpecs[ps], px9 = pathX(sp[1]) + sp[0], pz9 = sp[1], pr9 = sp[2], py9 = dy - 2.4 + ps * 0.5;
        addPond(px9, py9, pz9, pr9, pr9 * 0.85, [0.06, 0.16, 0.22], [0.48, 0.94, 0.98], 950, [[px9, pz9]]);
        for (var rm = 0; rm < 150; rm++) {
          var ra9 = (rm / 150) * Math.PI * 2;
          addS(px9 + Math.cos(ra9) * pr9, py9 + 0.8, pz9 + Math.sin(ra9) * pr9 * 0.85, 0.40, 0.32, 0.28, 1.45);
        }
        for (var sm = 0; sm < 80; sm++) {
          var sa = hash(sSeed, ps * 100 + sm, 1) * Math.PI * 2, sr = hash(sSeed, ps * 100 + sm, 2) * pr9 * 0.65;
          addSt(px9 + Math.cos(sa) * sr, py9 + 0.5, pz9 + Math.sin(sa) * sr, 0, 11, 0, 1.0, 0.72, 0.82, 0.92, hash(sSeed, sm, 5));
        }
      }
      var bx9 = cx + 56, bz9 = zMid + 20;
      for (var cp = 0; cp < 4; cp++) {
        var ox = cp < 2 ? -15 : 15, oz = cp % 2 === 0 ? -19 : 19;
        addColumn(bx9 + ox, dy - 2, bz9 + oz, 1.0, 0.8, 22, [0.34, 0.22, 0.14], 70, false);
        addG(bx9 + ox, dy + 16, bz9 + oz, 0.98, 0.78, 0.44, 2.4);
      }
      for (var rf = 0; rf < 580; rf++) {
        var u9 = (hash(sSeed, rf, 1) - 0.5) * 2, v9 = (hash(sSeed, rf, 2) - 0.5) * 2;
        var peak9 = 1 - Math.max(Math.abs(u9), Math.abs(v9)), eaveLift = Math.pow(Math.max(Math.abs(u9), Math.abs(v9)), 3) * 4.0;
        addS(bx9 + u9 * 24, dy + 18 + peak9 * 13 + eaveLift, bz9 + v9 * 28, 0.36, 0.24, 0.18, 1.45);
      }
    } else if (realmIdx === 10) {
      // 15 // OBSIDIAN MIRROR BASIN (colossal volcanic caldera peaks + hexagonal basalt colonnades + obsidian lakeside shrine)
      addBackdropRange([0.08, 0.07, 0.12], [0.26, 0.18, 0.24], 360);
      addNaturalPath('trail', [0.18, 0.16, 0.22], [0.96, 0.58, 0.28]);
      addPond(cx, dy - 2.4, zMid, 210, 285, [0.02, 0.02, 0.05], [0.94, 0.56, 0.28], 5400, [[cx - 46, zMid]]);
      addOrganicTerrain([0.08, 0.07, 0.10], [0.16, 0.14, 0.20], 4200, null, 0);
      for (var ob = 0; ob < 30; ob++) {
        var oz = z0 + 35 + ob * 19, sideO = ob % 2 === 0 ? -1 : 1;
        var ox10 = pathX(oz) + sideO * (38 + hash(sSeed, ob, 1) * 64), oh10 = 24 + hash(sSeed, ob, 2) * 58;
        addColumn(ox10, dy - 3, oz, 5.2, 4.6, oh10, [0.16, 0.15, 0.20], 130, true);
        if (ob % 3 === 0) addG(ox10, dy - 2.1, oz, 0.96, 0.44, 0.18, 2.4);
      }
      // Obsidian torii shrine gate on left promontory
      var gx10 = cx - 54, gz10 = zMid + 15;
      addColumn(gx10 - 14, dy - 3, gz10, 2.2, 1.8, 38, [0.18, 0.16, 0.22], 120, true);
      addColumn(gx10 + 14, dy - 3, gz10, 2.2, 1.8, 38, [0.18, 0.16, 0.22], 120, true);
      for (var bm10 = 0; bm10 < 180; bm10++) {
        var bu10 = (bm10 / 179) * 2 - 1;
        addS(gx10 + bu10 * 22, dy + 35 + Math.pow(bu10, 2) * 4, gz10, 0.24, 0.20, 0.28, 1.45);
        addG(gx10 + bu10 * 16, dy + 28, gz10, 0.96, 0.50, 0.22, 1.8);
      }
    } else if (realmIdx === 11) {
      // 16 // SUNKEN BELL-TOWER FORD (multi-tiered flooded cloister arches + moored lantern skiffs + tall belfry spire)
      addBackdropRange([0.08, 0.12, 0.18], [0.24, 0.30, 0.40], 320);
      addNaturalPath('boardwalk', [0.22, 0.24, 0.28], [0.96, 0.80, 0.46]);
      addPond(cx, dy - 2.2, zMid, 225, 295, [0.03, 0.07, 0.14], [0.76, 0.84, 0.96], 5600, [[cx + 52, zMid]]);
      addOrganicTerrain([0.08, 0.12, 0.18], [0.16, 0.20, 0.28], 3800, null, 0);
      var bx11 = cx + 52, bz11 = zMid;
      addOccBox(bx11, dy + 36, bz11, 24, 80, 24, 0);
      var offsets = [[-10, -10], [10, -10], [-10, 10], [10, 10]];
      for (var oc = 0; oc < 4; oc++) addColumn(bx11 + offsets[oc][0], dy - 4, bz11 + offsets[oc][1], 2.6, 2.0, 62, [0.34, 0.38, 0.46], 200, false);
      for (var sp11 = 0; sp11 < 540; sp11++) {
        var u11 = hash(sSeed, sp11, 1), a11 = hash(sSeed, sp11, 2) * Math.PI * 2, r11 = (1 - u11) * 14;
        addS(bx11 + Math.cos(a11) * r11, dy + 58 + u11 * 34, bz11 + Math.sin(a11) * r11, 0.36, 0.40, 0.50, 1.45);
      }
      for (var bl = 0; bl < 180; bl++) {
        var ba11 = hash(sSeed, bl, 3) * Math.PI * 2, bu11 = hash(sSeed, bl, 4), br11 = 2.4 + bu11 * 4.5;
        addG(bx11 + Math.cos(ba11) * br11, dy + 50 - bu11 * 10, bz11 + Math.sin(ba11) * br11, 0.98, 0.80, 0.42, 2.2);
      }
      // Flooded cloister arcade arches flanking the ford
      for (var cl = 0; cl < 7; cl++) {
        var clz = z0 + 90 + cl * 72, clx = pathX(clz) - 46;
        addColumn(clx, dy - 4, clz, 2.0, 1.6, 28, [0.30, 0.34, 0.42], 110, true);
        if (cl < 6) {
          for (var ca11 = 0; ca11 < 44; ca11++) {
            var cu11 = ca11 / 43;
            addS(clx, dy + 22 + Math.sin(cu11 * Math.PI) * 11, clz + cu11 * 72, 0.34, 0.38, 0.46, 1.4);
          }
        }
      }
    } else if (realmIdx === 12) {
      // 17 // VIADUCT OF MIST & RAIN (monumental 120u two-tier stone aqueduct + bridge towers + misty valley river)
      addBackdropRange([0.08, 0.11, 0.16], [0.22, 0.28, 0.36], 350);
      var mistRiver = function (z) { return pathX(z) + Math.sin(z * 0.011) * 28; };
      addNaturalPath('trail', [0.22, 0.24, 0.28], [0.66, 0.82, 0.96]);
      addWindingRiver(z0, z1, mistRiver, 44, dy - 3.0, [0.03, 0.07, 0.13], [0.54, 0.78, 0.94], [0.16, 0.20, 0.26]);
      addOrganicTerrain([0.08, 0.11, 0.16], [0.16, 0.20, 0.26], 4200, mistRiver, 46);
      for (var va = 0; va < 6; va++) {
        var vz = z0 + 55 + va * 95, vxP = pathX(vz) - 64;
        addColumn(vxP, dy - 6, vz, 5.2, 3.8, 96, [0.34, 0.38, 0.46], 260, true);
        if (va === 2 || va === 4) addG(vxP, dy + 94, vz, 0.96, 0.82, 0.54, 2.8);
        if (va < 5) {
          for (var ar12 = 0; ar12 < 140; ar12++) {
            var u12 = ar12 / 139, az12 = vz + u12 * 95, ax12 = pathX(az12) - 64;
            addS(ax12, dy + 42 + Math.sin(u12 * Math.PI) * 24, az12, 0.36, 0.40, 0.48, 1.5);
            addS(ax12, dy + 72 + Math.sin(u12 * Math.PI) * 16, az12, 0.38, 0.42, 0.50, 1.5);
            addS(ax12, dy + 90, az12, 0.40, 0.44, 0.52, 1.5);
          }
        }
      }
      // Rain sheet landing strictly inside the valley river corridor
      for (var rn12 = 0; rn12 < 900; rn12++) {
        var rz12 = z0 + hash(sSeed, rn12, 1) * REALM_SPAN, rx12 = pathX(rz12) + (hash(sSeed, rn12, 2) - 0.5) * 180;
        addSt(rx12, dy + 110, rz12, -3, -112, 0, 1.0, 0.58, 0.78, 0.96, hash(sSeed, rn12, 3));
      }
    } else if (realmIdx === 13) {
      // 18 // STARLIT CAVERN RIVER (120u tall vaulted limestone cavern + ribbed arches + glowing crystal seams + lantern dock)
      var cavRiver = function (z) { return pathX(z) - 24 + Math.sin(z * 0.016) * 14; };
      addNaturalPath('trail', [0.16, 0.18, 0.24], [0.58, 0.86, 1.0]);
      addWindingRiver(z0, z1, cavRiver, 28, dy - 2.6, [0.02, 0.05, 0.12], [0.44, 0.78, 0.96], [0.14, 0.16, 0.22]);
      addOrganicTerrain([0.07, 0.08, 0.13], [0.14, 0.16, 0.24], 4000, cavRiver, 30);
      for (var cv = 0; cv < 4800; cv++) {
        var cz13 = z0 + hash(sSeed, cv, 1) * REALM_SPAN, ang13 = (hash(sSeed, cv, 2) - 0.5) * Math.PI * 1.15;
        var rad13 = 115 + (hash(sSeed, cv, 3) - 0.5) * 14;
        var cx13 = pathX(cz13) + Math.sin(ang13) * rad13, cy13 = dy + 8 + Math.cos(ang13) * rad13 * 0.88;
        addS(cx13, cy13, cz13, 0.12, 0.14, 0.22, 1.5);
        if (cv % 7 === 0 && Math.abs(ang13) < 0.80) addG(cx13, cy13 - 0.8, cz13, 0.62, 0.88, 1.0, 2.0);
      }
      for (var st13 = 0; st13 < 20; st13++) {
        var sz13 = z0 + 35 + st13 * 29, sx13 = pathX(sz13) + (st13 % 2 === 0 ? -74 : 76);
        addColumn(sx13, dy + 84, sz13, 3.2, 0.5, -36, [0.22, 0.24, 0.34], 110, false);
        addColumn(sx13, dy - 3, sz13, 3.6, 0.6, 26, [0.20, 0.22, 0.32], 100, true);
      }
    } else if (realmIdx === 14) {
      // 19 // ECLIPSE HARBOR (320u crescent sea cliffs + twin 120u lighthouses + moored ships + wide dark bay + huge 65u corona)
      addBackdropRange([0.06, 0.07, 0.13], [0.20, 0.24, 0.34], 340);
      addNaturalPath('boardwalk', [0.20, 0.22, 0.26], [0.96, 0.84, 0.58]);
      addPond(cx, dy - 2.6, zMid, 250, 305, [0.02, 0.04, 0.09], [0.76, 0.82, 0.96], 5800, [[cx, zMid]]);
      for (var gl = 0; gl < 950; gl++) {
        var gz14 = z0 + 20 + hash(sSeed, gl, 1) * (REALM_SPAN - 40);
        var gx14 = pathX(gz14) + (hash(sSeed, gl, 2) - 0.5) * 160 * Math.pow(hash(sSeed, gl, 3), 0.7);
        addW(gx14, dy - 2.4, gz14, 0.94, 0.88, 0.70, hash(sSeed, gl, 4) * 6.28, 0);
      }
      addColumn(cx - 72, dy - 4, zMid - 20, 8.5, 4.2, 92, [0.24, 0.26, 0.34], 320, true);
      addG(cx - 72, dy + 90, zMid - 20, 0.96, 0.84, 0.52, 3.8);
      addColumn(cx + 76, dy - 4, zMid + 30, 8.5, 4.2, 92, [0.24, 0.26, 0.34], 320, true);
      addG(cx + 76, dy + 90, zMid + 30, 0.96, 0.84, 0.52, 3.8);
      var ex14 = pathX(z1 - 25), ey14 = dy + 135, ez14 = z1 - 25;
      var disc = new THREE.Mesh(new THREE.SphereGeometry(38, 24, 24), occMat);
      disc.position.set(ex14, ey14, ez14); disc.renderOrder = 0; group.add(disc);
      for (var ec = 0; ec < 1800; ec++) {
        var ea = hash(sSeed, ec, 1) * Math.PI * 2, er = 38.4 + Math.pow(hash(sSeed, ec, 2), 2.4) * 44;
        addG(ex14 + Math.cos(ea) * er, ey14 + Math.sin(ea) * er, ez14, 0.96, 0.88, 0.68, 2.0);
      }
    } else if (realmIdx === 15) {
      // 20 // CRYSTAL GEYSER BASIN (70u quartz & amethyst cathedral spires + steaming pools + snowy peaks)
      addBackdropRange([0.10, 0.08, 0.18], [0.28, 0.22, 0.42], 350);
      var geyserRiver = function (z) { return pathX(z) + 32 * Math.cos((z - z0) * 0.012); };
      addNaturalPath('trail', [0.22, 0.20, 0.28], [0.78, 0.52, 0.98]);
      addWindingRiver(z0, z1, geyserRiver, 26, dy - 2.6, [0.05, 0.04, 0.12], [0.64, 0.48, 0.94], [0.22, 0.18, 0.30]);
      addPond(cx - 48, dy - 2.6, zMid, 68, 92, [0.05, 0.04, 0.14], [0.76, 0.52, 0.98], 2400, [[cx - 48, zMid]]);
      addOrganicTerrain([0.10, 0.08, 0.16], [0.20, 0.16, 0.30], 4600, geyserRiver, 30);
      for (var cr15 = 0; cr15 < 20; cr15++) {
        var cz15 = z0 + 40 + cr15 * 28, cs15 = cr15 % 2 === 0 ? -1 : 1;
        var cx15 = pathX(cz15) + cs15 * (36 + hash(sSeed, cr15, 1) * 52), ch15 = 28 + hash(sSeed, cr15, 2) * 52;
        addColumn(cx15, dy - 3, cz15, 6.2, 0.5, ch15, [0.58, 0.38, 0.86], 180, true);
        addG(cx15, dy + ch15 * 0.65, cz15, 0.78, 0.50, 0.98, 2.3);
      }
    } else if (realmIdx === 16) {
      // 21 // TIDAL CAUSEWAY & DUSK REEF (coral archways + swaying sea fans + distant volcanic peaks)
      addBackdropRange([0.08, 0.14, 0.20], [0.24, 0.34, 0.40], 310);
      addNaturalPath('trail', [0.30, 0.26, 0.22], [0.46, 0.92, 0.88]);
      addPond(cx, dy - 2.4, zMid, 230, 295, [0.02, 0.08, 0.14], [0.46, 0.88, 0.94], 5600, [[cx - 50, zMid - 30], [cx + 55, zMid + 40]]);
      addOrganicTerrain([0.08, 0.14, 0.18], [0.16, 0.22, 0.28], 3400, null, 0);
      for (var rf16 = 0; rf16 < 16; rf16++) {
        var rz16 = z0 + 40 + rf16 * 34, side16 = rf16 % 2 === 0 ? -1 : 1;
        var rx16 = pathX(rz16) + side16 * (40 + hash(sSeed, rf16, 1) * 46);
        addCliffMound(rx16, dy - 4, rz16, 26, 16, 28, [0.18, 0.20, 0.26], [0.24, 0.44, 0.48], 320);
        for (var sf = 0; sf < 30; sf++) {
          var ang16 = hash(sSeed, rf16 * 30 + sf, 2) * Math.PI * 2, r16 = 3 + hash(sSeed, rf16 * 30 + sf, 3) * 12, sh16 = 4 + hash(sSeed, rf16 * 30 + sf, 4) * 7;
          addWd(rx16 + Math.cos(ang16) * r16, dy + 2 + sh16, rz16 + Math.sin(ang16) * r16, 0.34, 0.86, 0.84, 0.8, rf16 + sf * 0.2);
        }
      }
    } else if (realmIdx === 17) {
      // 22 // VEIL FJORD CASCADES (350u glacier-carved fjord cliffs + grounded upper spillways -> cobalt fjord channel)
      addBackdropRange([0.12, 0.18, 0.26], [0.34, 0.44, 0.56], 410);
      var fjordRiver = function (z) { return pathX(z) + Math.sin(z * 0.008) * 16; };
      addNaturalPath('boardwalk', [0.22, 0.26, 0.30], [0.68, 0.90, 1.0]);
      addWindingRiver(z0, z1, fjordRiver, 52, dy - 3.2, [0.02, 0.08, 0.16], [0.58, 0.86, 0.98], [0.16, 0.22, 0.28]);
      addPond(cx - 58, dy - 3.2, zMid - 10, 68, 86, [0.02, 0.08, 0.16], [0.62, 0.92, 1.0], 2200, [[cx - 58, zMid - 10]]);
      addMountainPeak(cx - 145, dy - 6, zMid - 15, 95, 295, 195, [0.12, 0.17, 0.24], [0.32, 0.44, 0.56], 3600);
      addMountainPeak(cx + 148, dy - 6, zMid + 20, 95, 280, 195, [0.12, 0.17, 0.24], [0.32, 0.44, 0.56], 3600);
      addSpillwayCascade(cx - 110, cx - 72, dy + 115, zMid - 12, 18, dy - 3.2, [0.68, 0.92, 1.0], 1300);
      addSpillwayCascade(cx + 112, cx + 74, dy + 104, zMid + 35, 16, dy - 3.2, [0.68, 0.92, 1.0], 1200);
    } else if (realmIdx === 18) {
      // 23 // SALT FLATS MIRROR (endless mirror salt lake + colossal 420u cordillera peaks + standing monolith stones)
      addBackdropRange([0.12, 0.16, 0.24], [0.30, 0.38, 0.50], 400);
      addNaturalPath('trail', [0.24, 0.28, 0.34], [0.76, 0.86, 0.98]);
      addPond(cx, dy - 2.0, zMid, 250, 305, [0.04, 0.06, 0.12], [0.66, 0.78, 0.94], 5800, [[cx - 35, zMid], [cx + 40, zMid + 45]]);
      for (var mt = 0; mt < 6; mt++) {
        var ms = mt % 2 === 0 ? -1 : 1;
        addMountainPeak(cx + ms * (210 + mt * 18), dy - 6, z0 + 75 + mt * 90, 120, 210 + mt * 24, 120, [0.12, 0.16, 0.24], [0.28, 0.36, 0.48], 1600);
      }
      for (var ss18 = 0; ss18 < 10; ss18++) {
        var sz18 = z0 + 60 + ss18 * 54, sx18 = pathX(sz18) + (ss18 % 2 === 0 ? -42 : 44);
        addColumn(sx18, dy - 3, sz18, 3.0, 1.4, 34, [0.24, 0.28, 0.36], 110, true);
      }
    } else if (realmIdx === 19) {
      // 24 // THE HALF-SUNKEN ORRERY (grand finale: colonnaded sanctuary basin + 12 rune pillars + colossal mountain amphitheater + 8-ring astronomical orrery)
      addBackdropRange([0.10, 0.13, 0.20], [0.28, 0.34, 0.46], 380);
      addNaturalPath('boardwalk', [0.26, 0.22, 0.16], [0.98, 0.84, 0.50]);
      addPond(cx, dy - 2.4, zMid, 250, 305, [0.03, 0.06, 0.12], [0.92, 0.80, 0.52], 6000, [[cx + 56, zMid + 20]]);
      addOrganicTerrain([0.08, 0.12, 0.16], [0.16, 0.22, 0.26], 3600, null, 0);
      var ox19 = cx + 56, oz19 = zMid + 20;
      addCliffMound(ox19, dy - 5, oz19, 44, 12, 44, [0.20, 0.22, 0.28], [0.30, 0.32, 0.38], 1100);
      // 12 sanctuary colonnade monolith pillars encircling the orrery basin
      for (var p19 = 0; p19 < 12; p19++) {
        var pa19 = (p19 / 12) * Math.PI * 2;
        var px19 = ox19 + Math.cos(pa19) * 112, pz19 = oz19 + Math.sin(pa19) * 112;
        if (Math.abs(px19 - pathX(pz19)) < 18) continue;
        addColumn(px19, dy - 4, pz19, 3.2, 2.2, 54, [0.28, 0.30, 0.38], 140, true);
        addG(px19, dy + 52, pz19, 0.96, 0.82, 0.48, 2.6);
      }
      var rings = [
        { r: 78, tiltX: 0.46, tiltZ: 0.20, pts: 520 },
        { r: 64, tiltX: -0.54, tiltZ: 0.42, pts: 460 },
        { r: 52, tiltX: 0.28, tiltZ: -0.64, pts: 400 },
        { r: 40, tiltX: -0.32, tiltZ: 0.22, pts: 340 },
        { r: 28, tiltX: 0.62, tiltZ: 0.14, pts: 280 },
        { r: 18, tiltX: -0.22, tiltZ: -0.45, pts: 220 }
      ];
      for (var rIdx = 0; rIdx < rings.length; rIdx++) {
        var rg = rings[rIdx];
        for (var rp19 = 0; rp19 < rg.pts; rp19++) {
          var a19 = (rp19 / rg.pts) * Math.PI * 2;
          var lx19 = Math.cos(a19) * rg.r, ly19 = Math.sin(a19) * rg.r;
          var y1 = ly19 * Math.cos(rg.tiltX);
          var z1r = ly19 * Math.sin(rg.tiltX);
          var x2 = lx19 * Math.cos(rg.tiltZ) - y1 * Math.sin(rg.tiltZ);
          var y2 = lx19 * Math.sin(rg.tiltZ) + y1 * Math.cos(rg.tiltZ);
          var wy19 = dy + 36 + y2;
          if (wy19 >= dy - 2.2) addG(ox19 + x2, wy19, oz19 + z1r, 0.96, 0.80, 0.44, 2.2);
        }
      }
      addG(ox19, dy + 36, oz19, 1.0, 0.90, 0.62, 4.8);
    }

    function makePoints(posArr, colArr, mat, order, extra) {
      if (!posArr.length) return;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colArr), 3));
      if (extra) {
        for (var k in extra) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(extra[k]), 1));
      }
      var pts = new THREE.Points(geo, mat);
      pts.renderOrder = order;
      group.add(pts);
    }

    makePoints(sPos, sCol, shaders.staticMat, 1, { aSize: sSize });
    makePoints(dwPos, dwCol, shaders.darkWaterMat, 1, { aPhase: dwPhase });
    makePoints(wPos, wCol, shaders.waterMat, 2, { aPhase: wPhase, aKind: wKind });
    makePoints(gPos, gCol, shaders.glowMat, 2, { aSize: gSize });
    if (stPos.length) {
      var stGeo = new THREE.BufferGeometry();
      stGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(stPos), 3));
      stGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(stCol), 3));
      stGeo.setAttribute('aVel', new THREE.BufferAttribute(new Float32Array(stVel), 3));
      stGeo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(stSeed), 1));
      stGeo.setAttribute('aSpan', new THREE.BufferAttribute(new Float32Array(stSpan), 1));
      var stPts = new THREE.Points(stGeo, shaders.streamMat);
      stPts.renderOrder = 2;
      group.add(stPts);
    }
    makePoints(wdPos, wdCol, shaders.windMat, 1, { aAmp: wdAmp, aPhase: wdPhase });

    return {
      group: group, meta: meta, zMin: z0 - 120, zMax: z1 + 120,
      particleCount: (sPos.length + gPos.length + dwPos.length + wPos.length + stPos.length + wdPos.length) / 3
    };
  }

  return {
    REALM_SPAN: REALM_SPAN,
    REALM_START_Z: REALM_START_Z,
    REALM_META: REALM_META,
    createShaders: createShaders,
    buildRealmZone: buildRealmZone
  };
});
