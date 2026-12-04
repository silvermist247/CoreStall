/* Procedural builders & custom GLSL shaders for the 20 post-forest nocturnal/water realms.
   Every realm follows shared craft rules:
   - Custom crisp ShaderMaterials (no flat PointsMaterial) with soft organic falloff & depth fog
   - Two-pass dark mirror water (NormalBlending dark base + AdditiveBlending specular ripples/glints)
   - Every waterfall plunges downward into a real lake/pond basin and connects to a winding river
   - Organic sculpted forms (tapered cliffs, pointed arches, sloped-roof pavilions, layered foliage) — zero raw rectangular wire-boxes
   - Invisible Z-buffer depth occlusion volumes behind structures & cliffs; strict clearance around camera path */
(function (root, make) {
  'use strict';
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.__corestallRealms = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  var REALM_SPAN = 620;
  var REALM_START_Z = 2000;
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var smooth = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  var hash = function (s, i, salt) {
    var h = Math.sin(s * 17.3 + i * 12.9898 + salt * 78.233) * 43758.5453;
    return h - Math.floor(h);
  };

  var REALM_META = [
    { id: 'moon-willow', title: '[ 04 // MOON-WILLOW LAKE ]', hint: 'Weeping boughs trailing over calm moonlit ripples and a timber pier', bg: 0x040912, fog: 0x050d18, density: 0.0018, sky: 0.95 },
    { id: 'twin-falls', title: '[ 05 // TWIN FALLS GORGE ]', hint: 'Stepped canyon falls pouring into an emerald plunge pool and river', bg: 0x040b14, fog: 0x06101c, density: 0.0019, sky: 0.90 },
    { id: 'biolum-river', title: '[ 06 // BIOLUMINESCENT REED RIVER ]', hint: 'A slow glowing river winding between swaying blue-green marsh reeds', bg: 0x030910, fog: 0x040e16, density: 0.0018, sky: 0.90 },
    { id: 'aurora-marsh', title: '[ 07 // AURORA MARSH ]', hint: 'Emerald sky curtains reflected across glassy marsh ponds and river channels', bg: 0x040b12, fog: 0x06121a, density: 0.0017, sky: 1.00 },
    { id: 'drowned-cathedral', title: '[ 08 // DROWNED CATHEDRAL NAVE ]', hint: 'Pointed gothic arches and stained-glass shafts over a quiet flooded hall', bg: 0x04070e, fog: 0x060a14, density: 0.0020, sky: 0.15 },
    { id: 'tide-wall', title: '[ 09 // CRESTING SEA WALL ]', hint: 'Curved coastal swells breaking into swirling tidal pools beside the boardwalk', bg: 0x040a14, fog: 0x06101c, density: 0.0019, sky: 0.85 },
    { id: 'sky-arch-falls', title: '[ 10 // SKY-ARCH FALLS & CANYON RIVER ]', hint: 'Twin cliff mesas pouring ribbons of water into a deep gorge river below', bg: 0x050c18, fog: 0x081424, density: 0.0016, sky: 1.00 },
    { id: 'lantern-cove', title: '[ 11 // LANTERN COVE & SUNKEN BRIGANTINE ]', hint: 'A grounded wooden hull resting quietly inside a lantern-lit harbor cove', bg: 0x030810, fog: 0x050d16, density: 0.0019, sky: 0.88 },
    { id: 'banyan-crossing', title: '[ 12 // BANYAN ROOT CROSSING ]', hint: 'Woven timber footbridge over a dark river shaded by weeping banyan roots', bg: 0x04090b, fog: 0x060e10, density: 0.0020, sky: 0.55 },
    { id: 'hot-springs', title: '[ 13 // HOT SPRING TERRACES ]', hint: 'Steaming mineral pools cascading into a warm creek beside a cedar pavilion', bg: 0x070812, fog: 0x0a0d1a, density: 0.0020, sky: 0.82 },
    { id: 'obsidian-basin', title: '[ 14 // OBSIDIAN MIRROR BASIN ]', hint: 'Stepped hexagonal basalt columns ringing an ink-black caldera lake', bg: 0x050408, fog: 0x09070d, density: 0.0019, sky: 0.85 },
    { id: 'sunken-belfry', title: '[ 15 // SUNKEN BELL-TOWER FORD ]', hint: 'A gabled stone belfry rising out of a flooded river ford with pulsing rings', bg: 0x050912, fog: 0x080f1c, density: 0.0019, sky: 0.85 },
    { id: 'rain-viaduct', title: '[ 16 // VIADUCT OF MIST & RAIN ]', hint: 'Arched stone piers spanning a misty river under fine silver rain', bg: 0x050810, fog: 0x070c16, density: 0.0020, sky: 0.65 },
    { id: 'cavern-river', title: '[ 17 // STARLIT CAVERN RIVER ]', hint: 'An underground limestone river beneath glowing ceiling mineral veins', bg: 0x03040a, fog: 0x050610, density: 0.0020, sky: 0.10 },
    { id: 'eclipse-harbor', title: '[ 18 // ECLIPSE HARBOR ]', hint: 'A shadowed moon corona shimmering softly across a wide dark bay', bg: 0x04050b, fog: 0x070912, density: 0.0016, sky: 1.00 },
    { id: 'crystal-geyser', title: '[ 19 // CRYSTAL GEYSER BASIN ]', hint: 'Quartz spires grounded in steaming geothermal ponds and outflow creeks', bg: 0x050612, fog: 0x08091a, density: 0.0019, sky: 0.78 },
    { id: 'tidal-reef', title: '[ 20 // TIDAL CAUSEWAY & DUSK REEF ]', hint: 'A shallow sandbar trail through calm coral lagoon pools and tide channels', bg: 0x040914, fog: 0x060f1d, density: 0.0018, sky: 0.90 },
    { id: 'veil-fjord', title: '[ 21 // VEIL FJORD CASCADES ]', hint: 'Glacier-carved cliffs dropping silver cascades into a cobalt fjord channel', bg: 0x040b15, fog: 0x071220, density: 0.0018, sky: 0.85 },
    { id: 'salt-mirror', title: '[ 22 // SALT FLATS MIRROR ]', hint: 'Stepped horizon ridges reflected in a quiet highland salt lake', bg: 0x060914, fog: 0x090e1c, density: 0.0015, sky: 1.00 },
    { id: 'sunken-orrery', title: '[ 23 // THE HALF-SUNKEN ORRERY ]', hint: 'Tilted brass rings turning slowly above a still circular sanctuary lake', bg: 0x05070e, fog: 0x080b15, density: 0.0016, sky: 1.00 }
  ];

  function createShaders(THREE, uniforms) {
    var fogChunk = 'float fogF = 1.0 - exp(-uFogDensity * uFogDensity * mvDepth * mvDepth);\n';

    var staticMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aSize;',
        'uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  gl_PointSize = clamp((aSize * uScale / mvDepth) * uPixelRatio, 1.0, 5.5);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float core = smoothstep(0.5, 0.08, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor, clamp(fogF, 0.0, 0.94));',
        '  gl_FragColor = vec4(col, core * 0.88);',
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
        '  gl_PointSize = clamp((aSize * uScale / mvDepth) * uPixelRatio, 1.4, 7.5);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float halo = pow(max(0.0, 1.0 - d * 2.0), 1.7);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.2, clamp(fogF * 0.85, 0.0, 0.88));',
        '  gl_FragColor = vec4(col, halo * 0.82);',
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
        'varying vec3 vCol; varying float vRip; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  float r = sin(uTime * 1.15 + aPhase + p.x * 0.06 + p.z * 0.05);',
        '  p.y += r * 0.22;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        '  vCol = color * (0.85 + 0.18 * r);',
        '  vRip = r;',
        '  gl_PointSize = clamp((3.1 * uScale / mvDepth) * uPixelRatio, 1.8, 7.2);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vRip; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float soft = smoothstep(0.5, 0.04, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor, clamp(fogF, 0.0, 0.94));',
        '  gl_FragColor = vec4(col, soft * 0.72);',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, depthTest: true
    });

    // Pass 2: Specular glints, river currents, & expanding ring ripples (AdditiveBlending)
    var waterMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aPhase; attribute float aKind;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float vAlpha; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  float s = sin(uTime * 1.65 + aPhase);',
        '  p.y += s * (aKind > 0.5 ? 0.30 : 0.16);',
        '  if(aKind > 1.5){ p.z += mod(uTime * 7.5 + aPhase * 8.0, 12.0) - 6.0; }',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        '  vCol = color;',
        '  vAlpha = aKind > 1.5 ? 0.42 : (aKind > 0.5 ? (0.35 + 0.35 * max(0.0, s)) : (0.18 + 0.25 * max(0.0, s)));',
        '  gl_PointSize = clamp(((aKind > 0.5 ? 2.4 : 1.75) * uScale / mvDepth) * uPixelRatio, 1.0, 4.8);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vAlpha; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float core = smoothstep(0.5, 0.08, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.25, clamp(fogF * 0.85, 0.0, 0.90));',
        '  gl_FragColor = vec4(col, core * vAlpha);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    var streamMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute vec3 aVel; attribute float aSeed; attribute float aSpan;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float vFade; varying float mvDepth;',
        'void main(){',
        '  float life = fract(uTime * 0.30 + aSeed);',
        '  vec3 p = position + aVel * (life * aSpan);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  vFade = sin(life * 3.14159265);',
        '  gl_PointSize = clamp((1.9 * uScale / mvDepth) * uPixelRatio, 1.0, 4.6);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vFade; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float core = smoothstep(0.5, 0.08, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.3, clamp(fogF * 0.8, 0.0, 0.9));',
        '  gl_FragColor = vec4(col, core * vFade * 0.68);',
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
        '  gl_PointSize = clamp((1.7 * uScale / mvDepth) * uPixelRatio, 1.0, 4.4);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor, clamp(fogF, 0.0, 0.94));',
        '  gl_FragColor = vec4(col, smoothstep(0.5, 0.1, d) * 0.85);',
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
    var sSeed = 100 + realmIdx * 37;

    function addS(x, y, z, r, g, b, sz) { sPos.push(x, y, z); sCol.push(r, g, b); sSize.push(sz || 1.55); }
    function addG(x, y, z, r, g, b, sz) { gPos.push(x, y, z); gCol.push(r, g, b); gSize.push(sz || 2.2); }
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

    // Organic sculpted rock ridge / cliff / spire (NO hard rectangular wire-boxes!)
    function addCliffMound(x, yBase, z, rx, h, rz, colBase, colTop, count) {
      addOccBox(x, yBase + h * 0.45, z, rx * 1.4, h * 0.85, rz * 1.4, 0);
      for (var i = 0; i < count; i++) {
        var u = hash(sSeed, i * 5 + 1, 1);
        var ang = hash(sSeed, i * 5 + 2, 2) * Math.PI * 2;
        var rad = Math.pow(hash(sSeed, i * 5 + 3, 3), 0.55) * (1 - u * 0.58);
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
          1.45 + (1 - tCol) * 0.4
        );
      }
      sSeed += 11;
    }

    // Tapered stone pier / column (octagonal/cylindrical stone masonry, never raw box dots)
    function addColumn(x, yBase, z, rBot, rTop, h, col, count, occ) {
      if (occ) addOccBox(x, yBase + h * 0.5, z, rBot * 1.6, h, rBot * 1.6, 0);
      for (var i = 0; i < count; i++) {
        var u = hash(sSeed, i * 3 + 1, 1);
        var a = hash(sSeed, i * 3 + 2, 2) * Math.PI * 2;
        var rr = rBot * (1 - u) + rTop * u;
        var sh = 0.82 + hash(sSeed, i * 3 + 3, 3) * 0.35;
        addS(x + Math.cos(a) * rr, yBase + u * h, z + Math.sin(a) * rr, col[0] * sh, col[1] * sh, col[2] * sh, 1.45);
      }
      sSeed += 7;
    }

    // Natural layered conifer / cedar / willow tree
    function addTree(x, yBase, z, sc, leafCol, drooping) {
      addColumn(x, yBase, z, 1.4 * sc, 0.7 * sc, 20 * sc, [0.24, 0.17, 0.12], 95, true);
      if (drooping) {
        for (var br = 0; br < 14; br++) {
          var ba = (br / 14) * Math.PI * 2 + hash(sSeed, br, 1) * 0.4;
          var dist = (6 + hash(sSeed, br, 2) * 8) * sc;
          var topY = yBase + (20 + hash(sSeed, br, 3) * 6) * sc;
          var len = (12 + hash(sSeed, br, 4) * 10) * sc;
          for (var d = 0; d < 20; d++) {
            var u = d / 19;
            var wx = x + Math.cos(ba) * dist * (0.4 + 0.6 * u);
            var wz = z + Math.sin(ba) * dist * (0.4 + 0.6 * u);
            var wy = topY - u * len;
            addWd(wx, wy, wz, leafCol[0], leafCol[1], leafCol[2], 0.55 * u, br * 0.7 + u * 2);
          }
        }
      } else {
        for (var tier = 0; tier < 4; tier++) {
          var ty = yBase + (13 + tier * 9) * sc;
          var tr = (12.5 - tier * 2.4) * sc;
          for (var p = 0; p < 70; p++) {
            var a = hash(sSeed, tier * 80 + p, 1) * Math.PI * 2;
            var r = Math.pow(hash(sSeed, tier * 80 + p, 2), 0.6) * tr;
            var py = ty + (1 - r / tr) * 7 * sc - (r / tr) * 4 * sc;
            var sh = 0.75 + tier * 0.12 + hash(sSeed, tier * 80 + p, 3) * 0.25;
            addS(x + Math.cos(a) * r, py, z + Math.sin(a) * r, leafCol[0] * sh, leafCol[1] * sh, leafCol[2] * sh, 1.55);
          }
        }
      }
      sSeed += 13;
    }

    // Two-pass Lake / Pond basin with continuous dark base + subtle specular ripples + optional concentric rings
    function addPond(lx, ly, lz, rx, rz, darkCol, glintCol, basePts, ringCenters) {
      for (var i = 0; i < basePts; i++) {
        var a = hash(sSeed, i * 2 + 1, 1) * Math.PI * 2;
        var r = Math.sqrt(hash(sSeed, i * 2 + 2, 2));
        var wx = lx + Math.cos(a) * r * rx;
        var wz = lz + Math.sin(a) * r * rz;
        var ph = hash(sSeed, i, 3) * 6.283;
        var edge = smooth((r - 0.84) / 0.16);
        addDW(wx, ly, wz, darkCol[0] * (1 - edge * 0.3), darkCol[1] * (1 - edge * 0.3), darkCol[2] * (1 - edge * 0.3), ph);
        if (i % 10 === 0) {
          addW(wx, ly + 0.14, wz, glintCol[0], glintCol[1], glintCol[2], ph, 0);
        }
      }
      if (ringCenters) {
        for (var rc = 0; rc < ringCenters.length; rc++) {
          var c = ringCenters[rc];
          for (var rn = 1; rn <= 4; rn++) {
            var rr = rn * 4.8;
            for (var rp = 0; rp < 38; rp++) {
              var ra = (rp / 38) * Math.PI * 2;
              addW(c[0] + Math.cos(ra) * rr, ly + 0.22, c[1] + Math.sin(ra) * rr, glintCol[0], glintCol[1], glintCol[2], rn * 1.3 + rp * 0.12, 1);
            }
          }
        }
      }
      sSeed += 19;
    }

    // Winding flowing river across a z-span (continuous dark bed + flowing current streaks + mossy/rocky shoreline)
    function addWindingRiver(zStart, zEnd, xCenterFn, halfWidth, yLevel, darkCol, flowCol, bankCol) {
      var steps = Math.max(80, Math.round((zEnd - zStart) / 3.5));
      for (var iz = 0; iz < steps; iz++) {
        var z = zStart + (iz / (steps - 1)) * (zEnd - zStart);
        var rxC = xCenterFn(z);
        var samples = 18;
        for (var ix = 0; ix < samples; ix++) {
          var u = (ix / (samples - 1)) * 2 - 1 + (hash(sSeed, iz * 30 + ix, 1) - 0.5) * 0.14;
          var px = rxC + u * halfWidth;
          var pz = z + (hash(sSeed, iz * 30 + ix, 2) - 0.5) * 4.0;
          var ph = hash(sSeed, iz * 30 + ix, 3) * 6.283;
          addDW(px, yLevel, pz, darkCol[0], darkCol[1], darkCol[2], ph);
          if (Math.abs(u) < 0.72 && (iz + ix) % 4 === 0) {
            addW(px, yLevel + 0.16, pz, flowCol[0], flowCol[1], flowCol[2], ph, 2);
          }
        }
        // Subtle natural shoreline boulders / foam edges
        if (bankCol) {
          for (var side = -1; side <= 1; side += 2) {
            var bx = rxC + side * (halfWidth + 1.5 + hash(sSeed, iz * 7 + side, 4) * 3.5);
            addS(bx, yLevel + 0.6 + hash(sSeed, iz, 5) * 1.1, z, bankCol[0], bankCol[1], bankCol[2], 1.45);
          }
        }
      }
      sSeed += 23;
    }

    // Downward Waterfall pouring into a plunge pool lake + optional radial mist
    function addCascade(fx, yTop, fz, width, drop, vxDrift, waterCol, mistCol, count) {
      for (var i = 0; i < count; i++) {
        var u = (hash(sSeed, i, 1) - 0.5) * width;
        var d = (hash(sSeed, i, 2) - 0.5) * 2.5;
        addSt(
          fx + u, yTop, fz + d,
          vxDrift + (hash(sSeed, i, 3) - 0.5) * 3, -drop, (hash(sSeed, i, 4) - 0.5) * 3,
          1.0, waterCol[0], waterCol[1], waterCol[2], hash(sSeed, i, 5)
        );
      }
      // Plunge pool splash mist at base
      for (var m = 0; m < Math.round(count * 0.25); m++) {
        var ma = hash(sSeed, m, 6) * Math.PI * 2;
        var mr = hash(sSeed, m, 7) * width * 0.9;
        addSt(
          fx + Math.cos(ma) * mr, yTop - drop + 1.5, fz + Math.sin(ma) * mr,
          Math.cos(ma) * 9, 4 + hash(sSeed, m, 8) * 6, Math.sin(ma) * 9,
          0.9, mistCol[0], mistCol[1], mistCol[2], hash(sSeed, m, 9)
        );
      }
      sSeed += 29;
    }

    // Organic jittered terrain valley (NO straight grid lines! Smooth slope + corridor clearance)
    function addOrganicTerrain(colLow, colHigh, pointCount, riverFn, riverHalfW) {
      for (var i = 0; i < pointCount; i++) {
        var z = z0 + hash(sSeed, i * 3 + 1, 1) * REALM_SPAN;
        var pxC = pathX(z);
        var side = (i % 2 === 0 ? -1 : 1);
        var dist = 8 + Math.pow(hash(sSeed, i * 3 + 2, 2), 1.35) * 240;
        var x = pxC + side * dist;
        if (riverFn && Math.abs(x - riverFn(z)) < (riverHalfW || 18)) continue;
        var bank = smooth((dist - 16) / 70);
        var hill = (Math.sin(x * 0.015 + z * 0.012) * 10 + Math.cos(x * 0.025 - z * 0.018) * 6 + 8) * bank;
        var py = dy - 3.2 + hill;
        var tH = clamp((py - (dy - 4)) / 24, 0, 1);
        var sh = 0.8 + hash(sSeed, i * 3 + 3, 3) * 0.4;
        addS(
          x, py, z,
          (colLow[0] * (1 - tH) + colHigh[0] * tH) * sh,
          (colLow[1] * (1 - tH) + colHigh[1] * tH) * sh,
          (colLow[2] * (1 - tH) + colHigh[2] * tH) * sh,
          1.4 + tH * 0.4
        );
      }
      sSeed += 31;
    }

    // Soft organic walkway blended into terrain (NO rigid border lines!)
    function addNaturalPath(kind, pathCol, accentCol) {
      var steps = kind === 'boardwalk' ? 220 : 280;
      for (var i = 0; i < steps; i++) {
        var z = z0 + (i / (steps - 1)) * REALM_SPAN;
        var px = pathX(z), py = walkDeckY(z);
        if (kind === 'lily') {
          if (i % 6 === 0) {
            var lx = px + Math.sin(i * 0.9) * 3.8;
            for (var p = 0; p < 34; p++) {
              var a = hash(sSeed, i * 40 + p, 1) * Math.PI * 2;
              var r = Math.sqrt(hash(sSeed, i * 40 + p, 2)) * 6.5;
              addS(lx + Math.cos(a) * r, py + 0.15, z + Math.sin(a) * r, pathCol[0], pathCol[1], pathCol[2], 1.45);
            }
          }
        } else if (kind === 'boardwalk') {
          var halfW = 6.2;
          for (var b = 0; b < 8; b++) {
            var u = (b / 7 - 0.5) * 2 + (hash(sSeed, i * 9 + b, 1) - 0.5) * 0.18;
            addS(px + u * halfW, py, z + (hash(sSeed, i * 9 + b, 2) - 0.5) * 1.4, pathCol[0], pathCol[1], pathCol[2], 1.35);
          }
          if (i % 18 === 0) {
            var ls = ((i / 18) | 0) % 2 === 0 ? -1 : 1;
            addColumn(px + ls * 7.2, py - 2.5, z, 0.45, 0.35, 7.2, [0.24, 0.18, 0.13], 18, false);
            addG(px + ls * 7.2, py + 5.0, z, accentCol[0], accentCol[1], accentCol[2], 2.5);
          }
        } else {
          // Soft organic earth / stone trail
          for (var t = 0; t < 7; t++) {
            var spread = (hash(sSeed, i * 11 + t, 1) - 0.5) * 13.5;
            var jitterZ = (hash(sSeed, i * 11 + t, 2) - 0.5) * 2.2;
            var edgeFade = 1 - Math.abs(spread) / 14;
            addS(px + spread, py - 0.2, z + jitterZ, pathCol[0] * edgeFade, pathCol[1] * edgeFade, pathCol[2] * edgeFade, 1.35);
          }
        }
      }
      sSeed += 37;
    }

    // ==================== 20 DISTINCT REALMS ====================

    if (realmIdx === 0) {
      // 04 // MOON-WILLOW LAKE (wide mirror lake + weeping willows + pier + gentle river outflow)
      addNaturalPath('boardwalk', [0.26, 0.20, 0.15], [0.95, 0.82, 0.52]);
      addPond(cx + 35, dy - 2.5, zMid + 20, 200, 260, [0.04, 0.10, 0.16], [0.58, 0.85, 0.96], 5200, [[cx + 42, zMid - 40], [cx - 30, zMid + 65]]);
      addWindingRiver(z0, z1, function (z) { return pathX(z) + 55; }, 28, dy - 2.5, [0.03, 0.08, 0.13], [0.42, 0.72, 0.86], [0.16, 0.24, 0.20]);
      addOrganicTerrain([0.08, 0.18, 0.16], [0.14, 0.26, 0.24], 5500, function (z) { return pathX(z) + 55; }, 45);
      for (var w = 0; w < 10; w++) {
        var side0 = w % 2 === 0 ? -1 : 1;
        var wx0 = pathX(z0 + 50 + w * 55) + side0 * (45 + hash(sSeed, w, 1) * 55);
        addTree(wx0, dy - 2.2, z0 + 50 + w * 55, 1.15, [0.20, 0.52, 0.44], true);
      }
    } else if (realmIdx === 1) {
      // 05 // TWIN FALLS GORGE (sculpted stepped cliff ledges + twin downward falls -> emerald plunge lake -> river)
      var gorgeRiver = function (z) { return pathX(z) - 46 + Math.sin(z * 0.014) * 14; };
      addNaturalPath('trail', [0.20, 0.22, 0.24], [0.55, 0.86, 0.98]);
      addPond(cx - 52, dy - 3.0, zMid + 15, 76, 95, [0.03, 0.10, 0.16], [0.56, 0.90, 0.98], 3800, [[cx - 56, zMid - 10], [cx - 42, zMid + 35]]);
      addWindingRiver(z0, z1, gorgeRiver, 24, dy - 3.0, [0.03, 0.09, 0.14], [0.46, 0.84, 0.95], [0.18, 0.25, 0.24]);
      addOrganicTerrain([0.10, 0.16, 0.20], [0.22, 0.30, 0.34], 6000, gorgeRiver, 32);
      // Stepped gorge cliff shelves on left & right (well off the path)
      addCliffMound(cx - 108, dy - 4, zMid - 25, 52, 92, 75, [0.12, 0.16, 0.22], [0.28, 0.36, 0.42], 2200);
      addCliffMound(cx - 98, dy - 4, zMid + 58, 44, 72, 62, [0.12, 0.16, 0.22], [0.26, 0.34, 0.40], 1700);
      addCliffMound(cx + 88, dy - 4, zMid + 10, 48, 68, 95, [0.12, 0.16, 0.22], [0.26, 0.34, 0.38], 1800);
      // Twin downward waterfalls pouring into the plunge pool lake
      addCascade(cx - 72, dy + 68, zMid - 12, 18, 70, 8, [0.62, 0.90, 1.0], [0.76, 0.95, 1.0], 1250);
      addCascade(cx - 64, dy + 52, zMid + 38, 14, 54, 10, [0.58, 0.88, 0.98], [0.72, 0.92, 1.0], 1000);
    } else if (realmIdx === 2) {
      // 06 // BIOLUMINESCENT REED RIVER
      var reedRiver = function (z) { return pathX(z) + 34 * Math.sin((z - z0) * 0.015); };
      addNaturalPath('boardwalk', [0.20, 0.26, 0.22], [0.42, 0.95, 0.82]);
      addWindingRiver(z0, z1, reedRiver, 32, dy - 2.6, [0.02, 0.09, 0.11], [0.36, 0.92, 0.82], [0.12, 0.28, 0.22]);
      addPond(cx - 48, dy - 2.6, zMid, 62, 84, [0.02, 0.08, 0.11], [0.38, 0.92, 0.82], 2400, [[cx - 45, zMid]]);
      addOrganicTerrain([0.06, 0.16, 0.14], [0.12, 0.28, 0.22], 5200, reedRiver, 34);
      for (var rd = 0; rd < 520; rd++) {
        var rz2 = z0 + hash(sSeed, rd, 1) * REALM_SPAN;
        var rs = rd % 2 === 0 ? -1 : 1;
        var rx2 = reedRiver(rz2) + rs * (28 + hash(sSeed, rd, 2) * 14);
        if (Math.abs(rx2 - pathX(rz2)) < 11) continue;
        var rh = 7 + hash(sSeed, rd, 3) * 8;
        for (var rk = 0; rk < 7; rk++) {
          var u = rk / 6;
          addWd(rx2, dy - 2.5 + u * rh, rz2, 0.16 + 0.22 * u, 0.56 + 0.36 * u, 0.45 + 0.35 * u, 0.7 * u, rd * 0.4);
        }
        addG(rx2, dy - 2.5 + rh, rz2, 0.36, 0.96, 0.82, 2.2);
      }
    } else if (realmIdx === 3) {
      // 07 // AURORA MARSH (glassy marsh ponds + river + sweeping sky curtains)
      var marshRiver = function (z) { return pathX(z) - 26 + Math.cos(z * 0.01) * 20; };
      addNaturalPath('boardwalk', [0.22, 0.24, 0.26], [0.46, 0.96, 0.76]);
      addPond(cx + 42, dy - 2.6, zMid - 20, 175, 220, [0.03, 0.09, 0.12], [0.36, 0.86, 0.68], 4600, [[cx + 50, zMid]]);
      addWindingRiver(z0, z1, marshRiver, 28, dy - 2.6, [0.02, 0.08, 0.11], [0.34, 0.84, 0.66], [0.10, 0.22, 0.18]);
      addOrganicTerrain([0.07, 0.16, 0.14], [0.12, 0.24, 0.22], 4600, marshRiver, 34);
      for (var t3 = 0; t3 < 8; t3++) {
        var tx3 = pathX(z0 + 60 + t3 * 70) + (t3 % 2 === 0 ? -72 : 76);
        addTree(tx3, dy - 2.2, z0 + 60 + t3 * 70, 1.0, [0.12, 0.30, 0.26], false);
      }
      // Sweeping aurora sky curtains
      for (var ac = 0; ac < 2; ac++) {
        for (var ai = 0; ai < 120; ai++) {
          var az = z0 + 40 + (ai / 119) * (REALM_SPAN - 80);
          var ax = pathX(az) + Math.sin(az * 0.018 + ac * 1.6) * 110 + (ac === 0 ? -45 : 55);
          for (var av = 0; av < 16; av++) {
            var u = av / 15;
            addWd(ax, dy + 82 + u * 62, az, 0.18 + u * 0.24, 0.94 - u * 0.34, 0.56 + u * 0.38, 4.5, ai * 0.15 + ac);
          }
        }
      }
    } else if (realmIdx === 4) {
      // 08 // DROWNED CATHEDRAL NAVE (flooded mirror nave + pointed gothic arches + vertical stained-glass shafts; NO bullseye/bar!)
      addNaturalPath('trail', [0.22, 0.25, 0.30], [0.92, 0.78, 0.50]);
      addPond(cx, dy - 2.0, zMid, 120, 290, [0.03, 0.06, 0.12], [0.68, 0.78, 0.92], 5200, null);
      addOrganicTerrain([0.08, 0.11, 0.16], [0.16, 0.20, 0.26], 3400, null, 0);
      for (var bay = 0; bay < 8; bay++) {
        var bz = z0 + 55 + bay * 72;
        var bx = pathX(bz);
        addColumn(bx - 30, dy - 3, bz, 2.8, 2.2, 54, [0.34, 0.38, 0.45], 210, true);
        addColumn(bx + 30, dy - 3, bz, 2.8, 2.2, 54, [0.34, 0.38, 0.45], 210, true);
        // Gothic pointed arch rib connecting left and right columns smoothly overhead
        for (var ar = 0; ar < 64; ar++) {
          var u = ar / 63;
          var rx = (u - 0.5) * 60;
          var archY = dy + 51 + (1 - Math.abs(u - 0.5) * 2) * 24 - Math.pow(u - 0.5, 2) * 14;
          addS(bx + rx, archY, bz, 0.40, 0.44, 0.52, 1.5);
        }
        // Soft vertical golden stained-glass light shafts descending from high lancets onto the flooded floor
        if (bay % 2 === 1) {
          var sideL = bay % 4 === 1 ? -1 : 1;
          for (var sh = 0; sh < 110; sh++) {
            var su = hash(sSeed, bay * 120 + sh, 1);
            addSt(
              bx + sideL * (24 - su * 14) + (hash(sSeed, sh, 2) - 0.5) * 3,
              dy + 48 - su * 50,
              bz + (hash(sSeed, sh, 3) - 0.5) * 4,
              -sideL * 4, -14, 0, 0.85, 0.92, 0.76, 0.42, hash(sSeed, sh, 4)
            );
          }
        }
      }
      // Distant gothic lancet window triad at the far end of the nave (subtle glowing arch, NOT a bullseye)
      for (var lw = -1; lw <= 1; lw++) {
        var lx = pathX(z1 - 45) + lw * 12;
        var lh = lw === 0 ? 32 : 24;
        for (var lp = 0; lp < 80; lp++) {
          var lu = lp / 79;
          var ly = dy + 16 + lu * lh;
          var wHalf = 4.2 * (1 - Math.pow(Math.max(0, lu - 0.55) / 0.45, 1.6));
          addG(lx - wHalf, ly, z1 - 45, 0.94, 0.78, 0.46, 2.2);
          addG(lx + wHalf, ly, z1 - 45, 0.94, 0.78, 0.46, 2.2);
        }
      }
    } else if (realmIdx === 5) {
      // 09 // CRESTING SEA WALL & TIDE POOLS (cohesive carved stone headland + ocean swell breaking into tide pools)
      addNaturalPath('boardwalk', [0.26, 0.24, 0.22], [0.58, 0.90, 0.98]);
      addPond(cx - 58, dy - 2.6, zMid, 120, 250, [0.03, 0.10, 0.16], [0.56, 0.92, 0.98], 4800, [[cx - 48, zMid - 40], [cx - 42, zMid + 45]]);
      addOrganicTerrain([0.10, 0.16, 0.22], [0.22, 0.28, 0.34], 4800, null, 0);
      addCliffMound(cx + 78, dy - 4, zMid, 46, 56, 175, [0.14, 0.18, 0.24], [0.28, 0.34, 0.40], 2600);
      // Cohesive curving cresting wave wall off to the left breaking into the tide pool
      addOccBox(cx - 72, dy + 16, zMid, 36, 36, 180, 0);
      for (var wi = 0; wi < 4200; wi++) {
        var wz = z0 + 70 + hash(sSeed, wi, 1) * (REALM_SPAN - 140);
        var wU = hash(sSeed, wi, 2); // 0 = base water -> 1 = crest lip
        var ang = wU * Math.PI * 1.15;
        var wx = pathX(wz) - 82 + Math.sin(ang) * 32 + (wU > 0.78 ? (wU - 0.78) * 58 : 0);
        var wy = dy - 2.5 + (1 - Math.cos(ang)) * 22 + (hash(sSeed, wi, 3) - 0.5) * 1.6;
        var crest = smooth((wU - 0.72) / 0.28);
        addS(wx, wy, wz, 0.14 + crest * 0.62, 0.46 + crest * 0.44, 0.68 + crest * 0.30, 1.55);
        if (wU > 0.88 && wi % 4 === 0) {
          addSt(wx, wy, wz, 14, -18, 0, 0.85, 0.76, 0.95, 1.0, hash(sSeed, wi, 4));
        }
      }
    } else if (realmIdx === 6) {
      // 10 // SKY-ARCH FALLS & CANYON RIVER (cliff mesas on LEFT & RIGHT so camera never hits floating slabs! High sky bridge over canyon river!)
      var canyonRiver = function (z) { return pathX(z) + Math.sin(z * 0.012) * 18; };
      addNaturalPath('boardwalk', [0.26, 0.28, 0.32], [0.62, 0.92, 1.0]);
      addPond(cx, dy - 16, zMid, 160, 260, [0.03, 0.09, 0.16], [0.56, 0.90, 0.98], 4600, [[cx - 56, zMid - 20], [cx + 58, zMid + 30]]);
      addWindingRiver(z0, z1, canyonRiver, 34, dy - 16, [0.03, 0.09, 0.15], [0.46, 0.85, 0.96], [0.16, 0.24, 0.28]);
      // Left and right canyon cliff mesas (cleanly outside camera corridor |x - pathX| > 44!)
      addCliffMound(cx - 95, dy - 18, zMid - 30, 52, 86, 90, [0.14, 0.18, 0.24], [0.24, 0.46, 0.44], 2400);
      addCliffMound(cx + 98, dy - 18, zMid + 25, 54, 92, 95, [0.14, 0.18, 0.24], [0.24, 0.46, 0.44], 2400);
      // Twin waterfalls plunging down from the left & right canyon mesas into the canyon river far below
      addCascade(cx - 56, dy + 54, zMid - 20, 16, 70, 10, [0.64, 0.92, 1.0], [0.78, 0.96, 1.0], 1150);
      addCascade(cx + 58, dy + 58, zMid + 30, 16, 74, -10, [0.64, 0.92, 1.0], [0.78, 0.96, 1.0], 1150);
      // Tall slender bridge piers supporting the high path cleanly from the canyon floor below
      for (var bp = 0; bp < 6; bp++) {
        var pz6 = z0 + 90 + bp * 85;
        var px6 = pathX(pz6);
        addColumn(px6 - 9, dy - 18, pz6, 2.0, 1.5, 22, [0.28, 0.32, 0.38], 100, true);
        addColumn(px6 + 9, dy - 18, pz6, 2.0, 1.5, 22, [0.28, 0.32, 0.38], 100, true);
      }
    } else if (realmIdx === 7) {
      // 11 // LANTERN COVE & SUNKEN BRIGANTINE
      addNaturalPath('boardwalk', [0.28, 0.20, 0.14], [0.98, 0.80, 0.44]);
      addPond(cx - 35, dy - 2.4, zMid, 180, 260, [0.03, 0.08, 0.14], [0.92, 0.78, 0.48], 5000, [[cx - 48, zMid]]);
      addOrganicTerrain([0.08, 0.14, 0.16], [0.16, 0.22, 0.26], 4200, null, 0);
      // Grounded curved wooden ship hull + tilted masts on left of cove
      var sx7 = cx - 54, sz7 = zMid + 10;
      addOccBox(sx7, dy + 6, sz7, 26, 18, 86, 0.26);
      for (var ri7 = 0; ri7 < 24; ri7++) {
        var u7 = (ri7 / 23) * 2 - 1;
        var beam = (1 - u7 * u7) * 14;
        for (var kp = -16; kp <= 16; kp++) {
          var ku = kp / 16;
          var rx7 = sx7 + ku * beam * Math.cos(0.26) - u7 * 44 * Math.sin(0.26);
          var rz7 = sz7 + ku * beam * Math.sin(0.26) + u7 * 44 * Math.cos(0.26);
          var ry7 = dy - 2 + Math.pow(Math.abs(ku), 1.65) * 15;
          addS(rx7, ry7, rz7, 0.38, 0.24, 0.16, 1.55);
        }
      }
      addColumn(sx7 - 4, dy + 2, sz7 - 12, 1.3, 0.7, 48, [0.36, 0.26, 0.18], 130, false);
      addColumn(sx7 + 5, dy + 2, sz7 + 16, 1.1, 0.6, 38, [0.36, 0.26, 0.18], 110, false);
      addG(sx7 - 4, dy + 44, sz7 - 12, 0.98, 0.80, 0.44, 2.8);
    } else if (realmIdx === 8) {
      // 12 // BANYAN ROOT CROSSING (smooth level bridge + weeping aerial banyan roots + dark swamp river; NO steep hump, NO lollipop trees!)
      var swampRiver = function (z) { return pathX(z) + Math.sin(z * 0.015) * 25; };
      addNaturalPath('boardwalk', [0.24, 0.20, 0.14], [0.52, 0.92, 0.68]);
      addWindingRiver(z0, z1, swampRiver, 38, dy - 2.6, [0.02, 0.08, 0.09], [0.32, 0.72, 0.56], [0.12, 0.24, 0.16]);
      addOrganicTerrain([0.06, 0.15, 0.12], [0.12, 0.24, 0.18], 4600, swampRiver, 40);
      for (var bt = 0; bt < 10; bt++) {
        var bz8 = z0 + 55 + bt * 56;
        var side8 = bt % 2 === 0 ? -1 : 1;
        var bx8 = pathX(bz8) + side8 * (38 + hash(sSeed, bt, 1) * 34);
        // Sweeping wide layered banyan crown + drooping aerial roots grounded into river banks
        addColumn(bx8, dy - 3, bz8, 3.6, 2.2, 26, [0.26, 0.19, 0.14], 150, true);
        for (var cr = 0; cr < 140; cr++) {
          var ca = hash(sSeed, bt * 200 + cr, 1) * Math.PI * 2;
          var cRad = Math.pow(hash(sSeed, bt * 200 + cr, 2), 0.5) * 28;
          var cy = dy + 22 + Math.cos((cRad / 28) * Math.PI * 0.5) * 14 + (hash(sSeed, cr, 3) - 0.5) * 5;
          addS(bx8 + Math.cos(ca) * cRad, cy, bz8 + Math.sin(ca) * cRad, 0.14, 0.42, 0.28, 1.55);
        }
        for (var ar8 = 0; ar8 < 8; ar8++) {
          var ra8 = (ar8 / 8) * Math.PI * 2 + bt;
          var rx8 = bx8 + Math.cos(ra8) * (10 + hash(sSeed, ar8, 4) * 12);
          var rz8 = bz8 + Math.sin(ra8) * (10 + hash(sSeed, ar8, 5) * 12);
          for (var rp = 0; rp < 18; rp++) {
            var u = rp / 17;
            addWd(rx8, dy - 2.6 + u * 26, rz8, 0.26, 0.20, 0.14, 0.45 * Math.sin(u * Math.PI), ar8);
          }
        }
      }
    } else if (realmIdx === 9) {
      // 13 // HOT SPRING TERRACES (curved travertine steaming pools + warm outflow river + eaved cedar pavilion — NO brown box + stick!)
      var springRiver = function (z) { return pathX(z) - 38; };
      addNaturalPath('trail', [0.24, 0.22, 0.22], [0.98, 0.72, 0.46]);
      addWindingRiver(z0, z1, springRiver, 24, dy - 2.8, [0.05, 0.12, 0.16], [0.46, 0.88, 0.94], [0.28, 0.24, 0.22]);
      addOrganicTerrain([0.14, 0.14, 0.16], [0.26, 0.22, 0.24], 4800, springRiver, 28);
      // 4 natural crescent mineral pools terraced gently off to the right and left
      var poolSpecs = [[-46, z0 + 170, 32, 0.2], [44, z0 + 240, 36, 1.6], [-48, z0 + 360, 38, 0.8], [46, z0 + 440, 34, 1.2]];
      for (var ps = 0; ps < poolSpecs.length; ps++) {
        var sp = poolSpecs[ps];
        var px9 = pathX(sp[1]) + sp[0], pz9 = sp[1], pr9 = sp[2], py9 = dy - 2.4 + ps * 0.6;
        addPond(px9, py9, pz9, pr9, pr9 * 0.85, [0.06, 0.16, 0.22], [0.48, 0.94, 0.98], 950, [[px9, pz9]]);
        // Curved travertine stone rim around each pool
        for (var rm = 0; rm < 140; rm++) {
          var ra9 = (rm / 140) * Math.PI * 2;
          addS(px9 + Math.cos(ra9) * pr9, py9 + 0.8, pz9 + Math.sin(ra9) * pr9 * 0.85, 0.40, 0.32, 0.28, 1.5);
        }
        // Rising geothermal mist
        for (var sm = 0; sm < 90; sm++) {
          var sa = hash(sSeed, ps * 100 + sm, 1) * Math.PI * 2;
          var sr = hash(sSeed, ps * 100 + sm, 2) * pr9 * 0.7;
          addSt(px9 + Math.cos(sa) * sr, py9 + 1, pz9 + Math.sin(sa) * sr, (hash(sSeed, sm, 3) - 0.5) * 4, 14, (hash(sSeed, sm, 4) - 0.5) * 4, 1.0, 0.72, 0.82, 0.92, hash(sSeed, sm, 5));
        }
      }
      // Graceful eaved Japanese-style cedar bath pavilion on the right bank (sloped curved eaves + corner posts + warm lanterns)
      var bx9 = cx + 52, bz9 = zMid + 20;
      for (var cp = 0; cp < 4; cp++) {
        var ox = cp < 2 ? -14 : 14, oz = cp % 2 === 0 ? -18 : 18;
        addColumn(bx9 + ox, dy - 2, bz9 + oz, 0.9, 0.8, 18, [0.34, 0.22, 0.14], 60, false);
        addG(bx9 + ox, dy + 13, bz9 + oz, 0.98, 0.78, 0.44, 2.6);
      }
      // Curved hip-and-gable pavilion roof
      for (var rf = 0; rf < 520; rf++) {
        var u = (hash(sSeed, rf, 1) - 0.5) * 2;
        var v = (hash(sSeed, rf, 2) - 0.5) * 2;
        var peak = 1 - Math.max(Math.abs(u), Math.abs(v));
        var eaveLift = Math.pow(Math.max(Math.abs(u), Math.abs(v)), 3) * 3.5;
        addS(bx9 + u * 22, dy + 15 + peak * 11 + eaveLift, bz9 + v * 26, 0.36, 0.24, 0.18, 1.5);
      }
    } else if (realmIdx === 10) {
      // 14 // OBSIDIAN MIRROR BASIN
      addNaturalPath('trail', [0.18, 0.16, 0.22], [0.96, 0.58, 0.28]);
      addPond(cx, dy - 2.4, zMid, 195, 275, [0.02, 0.02, 0.05], [0.94, 0.56, 0.28], 5200, [[cx - 42, zMid]]);
      addOrganicTerrain([0.08, 0.07, 0.10], [0.16, 0.14, 0.20], 4200, null, 0);
      for (var ob = 0; ob < 24; ob++) {
        var oz = z0 + 45 + ob * 23;
        var sideO = ob % 2 === 0 ? -1 : 1;
        var ox = pathX(oz) + sideO * (36 + hash(sSeed, ob, 1) * 58);
        var oh = 16 + hash(sSeed, ob, 2) * 44;
        addColumn(ox, dy - 3, oz, 4.8, 4.2, oh, [0.16, 0.15, 0.20], 110, true);
        if (ob % 3 === 0) addG(ox, dy - 2.2, oz, 0.96, 0.44, 0.18, 2.4);
      }
    } else if (realmIdx === 11) {
      // 15 // SUNKEN BELL-TOWER FORD (flooded river ford + gabled stone belfry + brass bell + ripples)
      addNaturalPath('boardwalk', [0.22, 0.24, 0.28], [0.96, 0.80, 0.46]);
      addPond(cx, dy - 2.2, zMid, 210, 290, [0.03, 0.07, 0.14], [0.76, 0.84, 0.96], 5400, [[cx + 46, zMid]]);
      addOrganicTerrain([0.08, 0.12, 0.18], [0.16, 0.20, 0.28], 3800, null, 0);
      var bx11 = cx + 46, bz11 = zMid;
      addOccBox(bx11, dy + 24, bz11, 20, 56, 20, 0);
      // Four corner piers of the open belfry + pointed spire roof + warm brass bell
      var offsets = [[-8, -8], [8, -8], [-8, 8], [8, 8]];
      for (var oc = 0; oc < 4; oc++) {
        addColumn(bx11 + offsets[oc][0], dy - 4, bz11 + offsets[oc][1], 2.2, 1.8, 44, [0.32, 0.36, 0.44], 160, false);
      }
      // Stone spire pyramid
      for (var sp11 = 0; sp11 < 420; sp11++) {
        var u11 = hash(sSeed, sp11, 1);
        var a11 = hash(sSeed, sp11, 2) * Math.PI * 2;
        var r11 = (1 - u11) * 12;
        addS(bx11 + Math.cos(a11) * r11, dy + 40 + u11 * 24, bz11 + Math.sin(a11) * r11, 0.34, 0.38, 0.48, 1.45);
      }
      // Hanging bronze bell inside the open arch
      for (var bl = 0; bl < 150; bl++) {
        var ba11 = hash(sSeed, bl, 3) * Math.PI * 2;
        var bu11 = hash(sSeed, bl, 4);
        var br11 = 2.0 + bu11 * 3.8;
        addG(bx11 + Math.cos(ba11) * br11, dy + 35 - bu11 * 8, bz11 + Math.sin(ba11) * br11, 0.98, 0.80, 0.42, 2.2);
      }
    } else if (realmIdx === 12) {
      // 16 // VIADUCT OF MIST & RAIN (arched stone aqueduct spanning a misty valley river + fine cool silver rain; NO orange laser rain!)
      var mistRiver = function (z) { return pathX(z) + Math.sin(z * 0.011) * 28; };
      addNaturalPath('trail', [0.22, 0.24, 0.28], [0.66, 0.82, 0.96]);
      addWindingRiver(z0, z1, mistRiver, 42, dy - 3.0, [0.03, 0.07, 0.13], [0.54, 0.78, 0.94], [0.16, 0.20, 0.26]);
      addOrganicTerrain([0.08, 0.11, 0.16], [0.16, 0.20, 0.26], 4200, mistRiver, 44);
      // Multi-arch viaduct sweeping gracefully off to the left across the river valley
      for (var va = 0; va < 6; va++) {
        var vz = z0 + 60 + va * 92;
        var vxP = pathX(vz) - 52;
        addColumn(vxP, dy - 6, vz, 3.6, 2.8, 52, [0.34, 0.38, 0.46], 180, true);
        if (va < 5) {
          for (var ar12 = 0; ar12 < 120; ar12++) {
            var u12 = ar12 / 119;
            var az12 = vz + u12 * 92;
            var ax12 = pathX(az12) - 52;
            var archY12 = dy + 30 + Math.sin(u12 * Math.PI) * 16;
            addS(ax12 + (hash(sSeed, ar12, 1) - 0.5) * 4, archY12, az12, 0.36, 0.40, 0.48, 1.5);
            addS(ax12 + (hash(sSeed, ar12, 2) - 0.5) * 6, dy + 48, az12, 0.38, 0.42, 0.50, 1.5);
          }
        }
      }
      // Fine silver-blue rain falling softly onto the valley river
      for (var rn12 = 0; rn12 < 950; rn12++) {
        var rz12 = z0 + hash(sSeed, rn12, 1) * REALM_SPAN;
        var rx12 = pathX(rz12) + (hash(sSeed, rn12, 2) - 0.5) * 200;
        addSt(rx12, dy + 88, rz12, -4, -68, 0, 1.3, 0.58, 0.78, 0.96, hash(sSeed, rn12, 3));
      }
    } else if (realmIdx === 13) {
      // 17 // STARLIT CAVERN RIVER (underground river + organic limestone cavern vault + glowing mineral veins)
      var cavRiver = function (z) { return pathX(z) - 20 + Math.sin(z * 0.016) * 12; };
      addNaturalPath('trail', [0.16, 0.18, 0.24], [0.58, 0.86, 1.0]);
      addWindingRiver(z0, z1, cavRiver, 26, dy - 2.6, [0.02, 0.05, 0.12], [0.44, 0.78, 0.96], [0.14, 0.16, 0.22]);
      addOrganicTerrain([0.07, 0.08, 0.13], [0.14, 0.16, 0.24], 3800, cavRiver, 28);
      // Vaulted limestone cavern arch ceiling + glowing mineral points
      for (var cv = 0; cv < 3600; cv++) {
        var cz13 = z0 + hash(sSeed, cv, 1) * REALM_SPAN;
        var ang13 = (hash(sSeed, cv, 2) - 0.5) * Math.PI * 1.15;
        var rad13 = 72 + (hash(sSeed, cv, 3) - 0.5) * 10;
        var cx13 = pathX(cz13) + Math.sin(ang13) * rad13;
        var cy13 = dy + 4 + Math.cos(ang13) * rad13 * 0.82;
        addS(cx13, cy13, cz13, 0.12, 0.14, 0.22, 1.55);
        if (cv % 9 === 0 && Math.abs(ang13) < 0.75) {
          addG(cx13, cy13 - 0.6, cz13, 0.62, 0.88, 1.0, 2.1);
        }
      }
      for (var st13 = 0; st13 < 16; st13++) {
        var sz13 = z0 + 40 + st13 * 36;
        var sx13 = pathX(sz13) + (st13 % 2 === 0 ? -50 : 52);
        addColumn(sx13, dy + 42, sz13, 2.2, 0.4, -22, [0.22, 0.24, 0.34], 75, false);
      }
    } else if (realmIdx === 14) {
      // 18 // ECLIPSE HARBOR (soft shadowed moon + feathered corona + wide dark harbor bay + tapered stone harbor beacons — NO rectangle box, NO hard floor line!)
      addNaturalPath('boardwalk', [0.20, 0.22, 0.26], [0.96, 0.84, 0.58]);
      addPond(cx, dy - 2.6, zMid, 240, 300, [0.02, 0.04, 0.09], [0.76, 0.82, 0.96], 5600, [[cx, zMid]]);
      // Wide gentle shimmering water glints scattered softly across the bay toward the eclipsed moon
      for (var gl = 0; gl < 950; gl++) {
        var gz14 = z0 + 20 + hash(sSeed, gl, 1) * (REALM_SPAN - 40);
        var gx14 = pathX(gz14) + (hash(sSeed, gl, 2) - 0.5) * 140 * Math.pow(hash(sSeed, gl, 3), 0.7);
        addW(gx14, dy - 2.4, gz14, 0.94, 0.88, 0.70, hash(sSeed, gl, 4) * 6.28, 0);
      }
      // Twin tapered circular stone harbor lighthouses (no raw boxes!)
      addColumn(cx - 58, dy - 4, zMid - 20, 6.2, 3.2, 54, [0.24, 0.26, 0.34], 240, true);
      addG(cx - 58, dy + 52, zMid - 20, 0.96, 0.84, 0.52, 3.2);
      addColumn(cx + 62, dy - 4, zMid + 30, 6.2, 3.2, 54, [0.24, 0.26, 0.34], 240, true);
      addG(cx + 62, dy + 52, zMid + 30, 0.96, 0.84, 0.52, 3.2);
      // Soft feathered solar/lunar eclipse corona on the distant horizon
      var ex14 = pathX(z1 - 35), ey14 = dy + 82, ez14 = z1 - 35;
      var disc = new THREE.Mesh(new THREE.SphereGeometry(23, 24, 24), occMat);
      disc.position.set(ex14, ey14, ez14); disc.renderOrder = 0; group.add(disc);
      for (var ec = 0; ec < 1400; ec++) {
        var ea = hash(sSeed, ec, 1) * Math.PI * 2;
        var er = 23.2 + Math.pow(hash(sSeed, ec, 2), 2.4) * 28;
        addG(ex14 + Math.cos(ea) * er, ey14 + Math.sin(ea) * er, ez14, 0.96, 0.88, 0.68, 1.9);
      }
    } else if (realmIdx === 15) {
      // 19 // CRYSTAL GEYSER BASIN (faceted quartz spires grounded in steaming geothermal ponds & outflow river)
      var geyserRiver = function (z) { return pathX(z) + 32 * Math.cos((z - z0) * 0.012); };
      addNaturalPath('trail', [0.22, 0.20, 0.28], [0.78, 0.52, 0.98]);
      addWindingRiver(z0, z1, geyserRiver, 24, dy - 2.6, [0.05, 0.04, 0.12], [0.64, 0.48, 0.94], [0.22, 0.18, 0.30]);
      addPond(cx - 45, dy - 2.6, zMid, 62, 85, [0.05, 0.04, 0.14], [0.76, 0.52, 0.98], 2200, [[cx - 45, zMid]]);
      addOrganicTerrain([0.10, 0.08, 0.16], [0.20, 0.16, 0.30], 4600, geyserRiver, 28);
      for (var cr15 = 0; cr15 < 16; cr15++) {
        var cz15 = z0 + 50 + cr15 * 34;
        var cs15 = cr15 % 2 === 0 ? -1 : 1;
        var cx15 = pathX(cz15) + cs15 * (34 + hash(sSeed, cr15, 1) * 44);
        var ch15 = 18 + hash(sSeed, cr15, 2) * 30;
        addColumn(cx15, dy - 3, cz15, 4.5, 0.4, ch15, [0.58, 0.38, 0.86], 140, true);
        addG(cx15, dy + ch15 * 0.65, cz15, 0.78, 0.50, 0.98, 2.2);
      }
    } else if (realmIdx === 16) {
      // 20 // TIDAL CAUSEWAY & DUSK REEF (clear moonlit lagoon + shallow sandy trail + coral shelves + gentle glowing anemones; NO confusing purple/orange soup!)
      addNaturalPath('trail', [0.30, 0.26, 0.22], [0.46, 0.92, 0.88]);
      addPond(cx, dy - 2.4, zMid, 220, 290, [0.02, 0.08, 0.14], [0.46, 0.88, 0.94], 5400, [[cx - 50, zMid - 30], [cx + 55, zMid + 40]]);
      addOrganicTerrain([0.08, 0.14, 0.18], [0.16, 0.22, 0.28], 3200, null, 0);
      // Submerged & low-tide rocky coral shelves flanking the lagoon + softly glowing tide-pool sea fans
      for (var rf16 = 0; rf16 < 14; rf16++) {
        var rz16 = z0 + 50 + rf16 * 38;
        var side16 = rf16 % 2 === 0 ? -1 : 1;
        var rx16 = pathX(rz16) + side16 * (38 + hash(sSeed, rf16, 1) * 42);
        addCliffMound(rx16, dy - 4, rz16, 22, 10, 24, [0.18, 0.20, 0.26], [0.24, 0.44, 0.48], 260);
        for (var sf = 0; sf < 26; sf++) {
          var ang16 = hash(sSeed, rf16 * 30 + sf, 2) * Math.PI * 2;
          var r16 = 3 + hash(sSeed, rf16 * 30 + sf, 3) * 10;
          var sh16 = 3 + hash(sSeed, rf16 * 30 + sf, 4) * 5;
          addWd(rx16 + Math.cos(ang16) * r16, dy + 2 + sh16, rz16 + Math.sin(ang16) * r16, 0.34, 0.86, 0.84, 0.7, rf16 + sf * 0.2);
        }
      }
    } else if (realmIdx === 17) {
      // 21 // VEIL FJORD CASCADES (glacier-carved cliffs -> cobalt fjord river channel + silver falls pouring into plunge pools)
      var fjordRiver = function (z) { return pathX(z) + Math.sin(z * 0.008) * 16; };
      addNaturalPath('boardwalk', [0.22, 0.26, 0.30], [0.68, 0.90, 1.0]);
      addWindingRiver(z0, z1, fjordRiver, 48, dy - 3.2, [0.02, 0.08, 0.16], [0.58, 0.86, 0.98], [0.16, 0.22, 0.28]);
      addPond(cx - 56, dy - 3.2, zMid - 10, 62, 76, [0.02, 0.08, 0.16], [0.62, 0.92, 1.0], 2000, [[cx - 56, zMid - 10]]);
      addCliffMound(cx - 105, dy - 5, zMid - 20, 56, 118, 175, [0.12, 0.17, 0.24], [0.26, 0.36, 0.46], 3400);
      addCliffMound(cx + 108, dy - 5, zMid + 20, 56, 112, 175, [0.12, 0.17, 0.24], [0.26, 0.36, 0.46], 3400);
      addCascade(cx - 64, dy + 94, zMid - 12, 18, 96, 8, [0.68, 0.92, 1.0], [0.80, 0.96, 1.0], 1300);
      addCascade(cx + 66, dy + 86, zMid + 35, 16, 88, -8, [0.68, 0.92, 1.0], [0.80, 0.96, 1.0], 1200);
    } else if (realmIdx === 18) {
      // 22 // SALT FLATS MIRROR (vast calm highland mirror lake + stepped distant mountain ridges)
      addNaturalPath('trail', [0.24, 0.28, 0.34], [0.76, 0.86, 0.98]);
      addPond(cx, dy - 2.0, zMid, 240, 300, [0.04, 0.06, 0.12], [0.66, 0.78, 0.94], 5600, [[cx - 35, zMid], [cx + 40, zMid + 45]]);
      for (var mt = 0; mt < 6; mt++) {
        var ms = mt % 2 === 0 ? -1 : 1;
        addCliffMound(cx + ms * (130 + mt * 12), dy - 4, z0 + 80 + mt * 90, 68, 42 + mt * 4, 85, [0.12, 0.16, 0.24], [0.24, 0.30, 0.42], 1400);
      }
    } else if (realmIdx === 19) {
      // 23 // THE HALF-SUNKEN ORRERY (circular stone island in a still sanctuary lake + tilted brass armillary rings)
      addNaturalPath('boardwalk', [0.26, 0.22, 0.16], [0.98, 0.84, 0.50]);
      addPond(cx, dy - 2.4, zMid, 220, 290, [0.03, 0.06, 0.12], [0.92, 0.80, 0.52], 5600, [[cx + 50, zMid + 20]]);
      addOrganicTerrain([0.08, 0.12, 0.16], [0.16, 0.22, 0.26], 3400, null, 0);
      var ox19 = cx + 52, oz19 = zMid + 20;
      addCliffMound(ox19, dy - 5, oz19, 32, 9, 32, [0.20, 0.22, 0.28], [0.30, 0.32, 0.38], 800);
      var rings = [
        { r: 44, tiltX: 0.48, tiltZ: 0.22, pts: 380 },
        { r: 34, tiltX: -0.58, tiltZ: 0.46, pts: 320 },
        { r: 24, tiltX: 0.24, tiltZ: -0.68, pts: 260 },
        { r: 15, tiltX: -0.28, tiltZ: 0.18, pts: 180 }
      ];
      for (var rIdx = 0; rIdx < rings.length; rIdx++) {
        var rg = rings[rIdx];
        for (var rp19 = 0; rp19 < rg.pts; rp19++) {
          var a19 = (rp19 / rg.pts) * Math.PI * 2;
          var lx19 = Math.cos(a19) * rg.r, ly19 = Math.sin(a19) * rg.r, lz19 = 0;
          var y1 = ly19 * Math.cos(rg.tiltX) - lz19 * Math.sin(rg.tiltX);
          var z1r = ly19 * Math.sin(rg.tiltX) + lz19 * Math.cos(rg.tiltX);
          var x2 = lx19 * Math.cos(rg.tiltZ) - y1 * Math.sin(rg.tiltZ);
          var y2 = lx19 * Math.sin(rg.tiltZ) + y1 * Math.cos(rg.tiltZ);
          var wy19 = dy + 22 + y2;
          if (wy19 >= dy - 2.2) addG(ox19 + x2, wy19, oz19 + z1r, 0.96, 0.80, 0.44, 2.3);
        }
      }
      addG(ox19, dy + 22, oz19, 1.0, 0.90, 0.62, 4.2);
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
      group: group, meta: meta, zMin: z0 - 80, zMax: z1 + 80,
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
