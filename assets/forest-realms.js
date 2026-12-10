/* Procedural builders & custom GLSL shaders for the 20 monumental nocturnal/water realms.
   - REALM_SPAN = 840 (large open biomes with smooth cross-faded transitions & continuous valley river spine)
   - Dedicated rainMat (scroll-driven progressive rain) and orbitMat (animated black hole & arcane ring orb)
   - Zero raw rectangular wire-boxes; grounded hydrology; monumental mountain & cliff scale */
(function (root, make) {
  'use strict';
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.__corestallRealms = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  var REALM_SPAN = 840;
  var REALM_START_Z = 2000;
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var smooth = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  var hash = function (s, i, salt) {
    var h = Math.sin(s * 17.3 + i * 12.9898 + salt * 78.233) * 43758.5453;
    return h - Math.floor(h);
  };

  function realmBounds(realmIdx) {
    var z0 = REALM_START_Z + realmIdx * REALM_SPAN;
    return { z0: z0, z1: z0 + REALM_SPAN };
  }

  // Global continuous valley river spine so rivers physically align across every biome boundary
  function valleyRiverX(z, pathX) {
    return pathX(z) + Math.sin(z * 0.0052) * 54;
  }

  var REALM_META = [
    { id: 'moon-willow', title: '[ 04 // MOON-WILLOW LAKE ]', hint: 'Weeping boughs and tall cliff faces framing a moonlit mirror lake', bg: 0x040912, fog: 0x050d18, density: 0.00068, sky: 0.96 },
    { id: 'twin-falls', title: '[ 05 // TWIN FALLS GORGE ]', hint: 'Upper canyon spillways pouring twin falls into an emerald plunge lake', bg: 0x040b14, fog: 0x06101c, density: 0.00072, sky: 0.92 },
    { id: 'biolum-river', title: '[ 06 // BIOLUMINESCENT REED RIVER ]', hint: 'A slow glowing river winding beneath massive cliff walls and marsh reeds', bg: 0x030910, fog: 0x040e16, density: 0.00070, sky: 0.92 },
    { id: 'aurora-marsh', title: '[ 07 // AURORA MARSH ]', hint: 'Abundant northern lights rippling across a starry sky and marsh waters', bg: 0x040b12, fog: 0x06121a, density: 0.00064, sky: 1.00 },
    { id: 'drowned-cathedral', title: '[ 08 // DROWNED CATHEDRAL NAVE ]', hint: 'Vaulted stone cathedral roof, gothic ribs, and quiet flooded nave', bg: 0x04070e, fog: 0x060a14, density: 0.00080, sky: 0.12 },
    { id: 'tide-wall', title: '[ 09 // CRESTING SEA WALL ]', hint: 'Stone coastal headland and quiet tidal pools beneath sea cliffs', bg: 0x040a14, fog: 0x06101c, density: 0.00070, sky: 0.88 },
    { id: 'sky-arch-falls', title: '[ 10 // SKY-ARCH FALLS & BIOLUMINESCENT GORGE ]', hint: 'Towering glowing canyon walls and massive peaks framing twin cascades', bg: 0x050c18, fog: 0x081424, density: 0.00062, sky: 1.00 },
    { id: 'lantern-cove', title: '[ 11 // LANTERN COVE ]', hint: 'A serene stone breakwater and lantern-lit pier overlooking a calm harbor river', bg: 0x030810, fog: 0x050d16, density: 0.00070, sky: 0.90 },
    { id: 'banyan-crossing', title: '[ 12 // BANYAN ROOT CROSSING ]', hint: 'Colossal weeping banyans anchored along a wide braided valley river', bg: 0x04090b, fog: 0x060e10, density: 0.00075, sky: 0.58 },
    { id: 'hot-springs', title: '[ 13 // HOT SPRING TERRACES ]', hint: 'Steaming mineral pools feeding a warm creek beside a cedar pavilion', bg: 0x070812, fog: 0x0a0d1a, density: 0.00072, sky: 0.84 },
    { id: 'obsidian-basin', title: '[ 14 // OBSIDIAN MIRROR BASIN ]', hint: 'Volcanic caldera peaks, basalt colonnades, and a dark shrine promontory', bg: 0x050408, fog: 0x09070d, density: 0.00068, sky: 0.88 },
    { id: 'sunken-belfry', title: '[ 15 // SUNKEN BELL-TOWER FORD ]', hint: 'Monumental stone belfry spire and flooded cloister arches across the ford', bg: 0x050912, fog: 0x080f1c, density: 0.00070, sky: 0.88 },
    { id: 'rain-viaduct', title: '[ 16 // VIADUCT OF MIST & RAIN ]', hint: 'Two-tiered aqueduct arches under rain that gathers as you cross the valley', bg: 0x050810, fog: 0x070c16, density: 0.00074, sky: 0.65 },
    { id: 'cavern-river', title: '[ 17 // STARLIT CAVERN RIVER ]', hint: 'Deep high-vaulted limestone cavern roof above a dark underground river', bg: 0x03040a, fog: 0x050610, density: 0.00078, sky: 0.10 },
    { id: 'eclipse-harbor', title: '[ 18 // SINGULARITY HARBOR ]', hint: 'Swirling black-hole accretion rings mirrored across a wide dark bay', bg: 0x04050b, fog: 0x070912, density: 0.00062, sky: 1.00 },
    { id: 'crystal-geyser', title: '[ 19 // CRYSTAL ENERGY BASIN ]', hint: 'Colossal amethyst crystals radiating energy beside a spinning ring orb', bg: 0x050614, fog: 0x08091c, density: 0.00068, sky: 0.84 },
    { id: 'tidal-reef', title: '[ 20 // TIDAL CAUSEWAY & DUSK REEF ]', hint: 'Sculpted coral shelves, swaying sea fans, and clear tidal lagoon channels', bg: 0x040914, fog: 0x060f1d, density: 0.00068, sky: 0.92 },
    { id: 'veil-fjord', title: '[ 21 // VEIL FJORD CASCADES ]', hint: 'Glacier-carved 450m granite fjord cliffs ascending toward the high pass', bg: 0x040b15, fog: 0x071220, density: 0.00064, sky: 0.88 },
    { id: 'salt-mirror', title: '[ 22 // HIGHLAND SUMMIT & FOREST PASS ]', hint: 'Granite ridges and ancient pines descending gently toward the sanctuary basin', bg: 0x060914, fog: 0x090e1c, density: 0.00058, sky: 1.00 },
    { id: 'sunken-orrery', title: '[ 23 // THE HALF-SUNKEN ORRERY ]', hint: 'Colonnaded forest sanctuary framing turning brass astronomical rings', bg: 0x05070e, fog: 0x080b15, density: 0.00060, sky: 1.00 }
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
        '  gl_PointSize = clamp((aSize * uScale / mvDepth) * uPixelRatio, 1.25, 7.2);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float halo = pow(max(0.0, 1.0 - d * 2.0), 1.8);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.25, clamp(fogF * 0.82, 0.0, 0.86));',
        '  gl_FragColor = vec4(col, halo * 0.86);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    var darkWaterMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aPhase;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float vAlpha; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  float t = uTime;',
        '  float p1 = p.x * 0.11 + p.z * 0.08 + t * 1.15 + aPhase * 0.25;',
        '  float p2 = p.x * -0.07 + p.z * 0.14 - t * 0.92 + aPhase * 0.35;',
        '  float p3 = p.x * 0.18 - p.z * 0.16 + t * 1.55;',
        '  float h = sin(p1) * 0.12 + sin(p2) * 0.09 + cos(p3) * 0.05;',
        '  float dx = cos(p1) * 0.11 * 0.12 - cos(p2) * 0.07 * 0.09 - sin(p3) * 0.18 * 0.05;',
        '  float dz = cos(p1) * 0.08 * 0.12 + cos(p2) * 0.14 * 0.09 + sin(p3) * 0.16 * 0.05;',
        '  p.y += h;',
        '  vec3 N = normalize(vec3(-dx * 3.8, 1.0, -dz * 3.8));',
        '  vec4 worldP = modelMatrix * vec4(p, 1.0);',
        '  vec3 V = normalize(cameraPosition - worldP.xyz);',
        '  float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.3);',
        '  vec3 H = normalize(normalize(vec3(-0.20, 0.34, 0.92)) + V);',
        '  float spec = pow(clamp(dot(N, H), 0.0, 1.0), 20.0);',
        '  vec4 mv = viewMatrix * worldP;',
        '  mvDepth = max(1.0, -mv.z);',
        '  vec3 skyReflect = vec3(0.10, 0.26, 0.38) * fresnel;',
        '  vec3 moonGlint = vec3(0.62, 0.88, 0.98) * spec * 0.72;',
        '  vCol = color * (0.85 + 0.18 * sin(p1)) + skyReflect + moonGlint;',
        '  vAlpha = clamp(0.30 + fresnel * 0.36 + spec * 0.24, 0.26, 0.70);',
        '  gl_PointSize = clamp((4.6 * uScale / mvDepth) * uPixelRatio, 2.0, 8.2);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vAlpha; varying float mvDepth;',
        'void main(){',
        '  vec2 uv = gl_PointCoord - 0.5;',
        '  uv.y *= 2.85;',
        '  float d = length(uv); if(d > 0.5) discard;',
        '  float soft = smoothstep(0.5, 0.06, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor, clamp(fogF, 0.0, 0.90));',
        '  gl_FragColor = vec4(col, soft * vAlpha);',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, depthTest: true
    });

    var waterMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aPhase; attribute float aKind;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float vAlpha; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  float s = sin(uTime * 1.45 + aPhase + p.z * 0.12);',
        '  float flowAlpha = 1.0;',
        '  if(aKind > 1.5){',
        '    float life = fract(uTime * 0.42 + aPhase * 0.15915);',
        '    p.z += (life - 0.5) * 9.0;',
        '    flowAlpha = sin(life * 3.14159265);',
        '  } else if(aKind > 0.5){',
        '    p.y += s * 0.14;',
        '  } else {',
        '    p.x += sin(uTime * 1.9 + p.z * 0.24 + aPhase) * 0.85;',
        '    p.y += s * 0.10;',
        '  }',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        '  vCol = color;',
        '  vAlpha = aKind > 1.5 ? (0.42 * flowAlpha) : (aKind > 0.5 ? (0.24 + 0.26 * max(0.0, s)) : (0.22 + 0.30 * max(0.0, s)));',
        '  gl_PointSize = clamp(((aKind > 0.5 ? 2.6 : 3.2) * uScale / mvDepth) * uPixelRatio, 1.35, 6.2);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vAlpha; varying float mvDepth;',
        'void main(){',
        '  vec2 uv = gl_PointCoord - 0.5;',
        '  uv.y *= 3.2;',
        '  float d = length(uv); if(d > 0.5) discard;',
        '  float core = smoothstep(0.5, 0.08, d);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.25, clamp(fogF * 0.85, 0.0, 0.88));',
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
        '  float life = fract(uTime * 0.34 + aSeed);',
        '  vec3 p = position + aVel * (life * aSpan);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  vFade = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.84, life);',
        '  gl_PointSize = clamp((1.85 * uScale / mvDepth) * uPixelRatio, 1.05, 4.0);',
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
        '  gl_FragColor = vec4(col, core * vFade * 0.74);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    // Progressive scroll-driven rain shader (light drizzle -> heavy downpour as uRainIntensity grows)
    var rainMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aSeed; attribute float aThresh;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale; uniform float uRainIntensity;',
        'varying vec3 vCol; varying float vVis; varying float mvDepth;',
        'void main(){',
        '  vVis = smoothstep(aThresh - 0.08, aThresh + 0.08, uRainIntensity);',
        '  float life = fract(uTime * (0.45 + uRainIntensity * 0.35) + aSeed);',
        '  vec3 p = position + vec3(-4.0, -128.0, 0.0) * life;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  vVis *= smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.88, life);',
        '  gl_PointSize = clamp(((1.2 + uRainIntensity * 0.8) * uScale / mvDepth) * uPixelRatio, 1.0, 3.2);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vVis; varying float mvDepth;',
        'void main(){',
        '  if(vVis < 0.02) discard;',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.4, clamp(fogF * 0.8, 0.0, 0.88));',
        '  gl_FragColor = vec4(col, smoothstep(0.5, 0.08, d) * vVis * 0.65);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    // Animated Orbital Particle Shader (Black Hole swirling accretion disk + Arcane Ring Orb)
    var orbitMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute vec3 aCenter; attribute vec3 aTilt; attribute float aRadius; attribute float aSpeed; attribute float aPhase; attribute float aSize;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float ang = aPhase + uTime * aSpeed;',
        '  vec3 lp = vec3(cos(ang) * aRadius, sin(ang) * aRadius, 0.0);',
        '  float cx = cos(aTilt.x), sx = sin(aTilt.x);',
        '  float cy = cos(aTilt.y), sy = sin(aTilt.y);',
        '  float cz = cos(aTilt.z), sz = sin(aTilt.z);',
        '  vec3 p1 = vec3(lp.x, lp.y * cx - lp.z * sx, lp.y * sx + lp.z * cx);',
        '  vec3 p2 = vec3(p1.x * cy + p1.z * sy, p1.y, -p1.x * sy + p1.z * cy);',
        '  vec3 p3 = vec3(p2.x * cz - p2.y * sz, p2.x * sz + p2.y * cz, p2.z);',
        '  vec4 mv = modelViewMatrix * vec4(aCenter + p3, 1.0);',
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
        '  float halo = pow(max(0.0, 1.0 - d * 2.0), 1.6);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.25, clamp(fogF * 0.8, 0.0, 0.85));',
        '  gl_FragColor = vec4(col, halo * 0.88);',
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
      streamMat: streamMat, rainMat: rainMat, orbitMat: orbitMat, windMat: windMat
    };
  }

  function buildRealmZone(THREE, realmIdx, pathX, walkDeckY, shaders, occMat) {
    var bounds = realmBounds(realmIdx);
    var z0 = bounds.z0;
    var z1 = bounds.z1;
    var span = z1 - z0;
    var zMid = z0 + span * 0.5;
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
    var rnPos = [], rnCol = [], rnSeed = [], rnThresh = [];
    var obCenter = [], obTilt = [], obCol = [], obRad = [], obSpd = [], obPh = [], obSz = [];
    var sSeed = 200 + realmIdx * 43;

    function addS(x, y, z, r, g, b, sz) { sPos.push(x, y, z); sCol.push(r, g, b); sSize.push(sz || 1.45); }
    function addG(x, y, z, r, g, b, sz) { gPos.push(x, y, z); gCol.push(r, g, b); gSize.push(sz || 2.0); }
    function addDW(x, y, z, r, g, b, ph) { dwPos.push(x, y, z); dwCol.push(r, g, b); dwPhase.push(ph || 0); }
    function addW(x, y, z, r, g, b, ph, kind) { wPos.push(x, y, z); wCol.push(r, g, b); wPhase.push(ph || 0); wKind.push(kind || 0); }
    function addSt(x, y, z, vx, vy, vz, sp, r, g, b, seed) {
      stPos.push(x, y, z); stCol.push(r, g, b); stVel.push(vx, vy, vz); stSeed.push(seed); stSpan.push(sp);
    }
    function addWd(x, y, z, r, g, b, amp, ph) {
      wdPos.push(x, y, z); wdCol.push(r, g, b); wdAmp.push(amp); wdPhase.push(ph);
    }
    function addOrbPt(cxO, cyO, czO, tx, ty, tz, rad, spd, ph, r, g, b, sz) {
      obCenter.push(cxO, cyO, czO); obTilt.push(tx, ty, tz);
      obCol.push(r, g, b); obRad.push(rad); obSpd.push(spd); obPh.push(ph); obSz.push(sz || 2.0);
    }

    function addOccBox(x, y, z, w, h, d, ry) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), occMat);
      m.position.set(x, y, z);
      if (ry) m.rotation.y = ry;
      m.renderOrder = 0;
      group.add(m);
    }

    // Colossal real-life-scale mountain massif (360..640u tall!)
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
        var tPeak = smooth((u - 0.55) / 0.45);
        var shade = 0.82 + hash(sSeed, i * 4 + 4, 4) * 0.42;
        addS(
          px, py, pz,
          (colBase[0] * (1 - tPeak) + colPeak[0] * tPeak) * shade,
          (colBase[1] * (1 - tPeak) + colPeak[1] * tPeak) * shade,
          (colBase[2] * (1 - tPeak) + colPeak[2] * tPeak) * shade,
          1.55 + tPeak * 0.5
        );
      }
      sSeed += 11;
    }

    function addBackdropRange(colBase, colPeak, baseH) {
      for (var m = 0; m < 5; m++) {
        var side = m % 2 === 0 ? -1 : 1;
        var mz = z0 + 95 + m * 175;
        var mx = pathX(mz) + side * (390 + hash(sSeed, m, 1) * 180);
        var mh = baseH + hash(sSeed, m, 2) * 180;
        addMountainPeak(mx, walkDeckY(mz) - 18, mz, 240, mh, 220, colBase, colPeak, 1800);
      }
      sSeed += 17;
    }

    function addCliffMound(x, yBase, z, rx, h, rz, colBase, colTop, count) {
      addOccBox(x, yBase + h * 0.45, z, rx * 1.3, h * 0.85, rz * 1.3, 0);
      for (var i = 0; i < count; i++) {
        var u = hash(sSeed, i * 5 + 1, 1);
        var ang = hash(sSeed, i * 5 + 2, 2) * Math.PI * 2;
        var rad = Math.pow(hash(sSeed, i * 5 + 3, 3), 0.50) * (1 - u * 0.48);
        var crag = 0.82 + Math.sin(ang * 3 + u * 5) * 0.18;
        var px = x + Math.cos(ang) * rad * rx * crag;
        var pz = z + Math.sin(ang) * rad * rz * crag;
        var py = yBase + u * h;
        var tCol = clamp(u, 0, 1);
        var shade = 0.84 + hash(sSeed, i * 5 + 4, 4) * 0.36;
        addS(
          px, py, pz,
          (colBase[0] * (1 - tCol) + colTop[0] * tCol) * shade,
          (colBase[1] * (1 - tCol) + colTop[1] * tCol) * shade,
          (colBase[2] * (1 - tCol) + colTop[2] * tCol) * shade,
          1.5 + tCol * 0.35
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
        addS(x + Math.cos(a) * rr, yBase + u * h, z + Math.sin(a) * rr, col[0] * sh, col[1] * sh, col[2] * sh, 1.45);
      }
      sSeed += 7;
    }

    function addTree(x, yBase, z, sc, leafCol, drooping) {
      var trunkH = (drooping ? 24 : 32) * sc;
      var leanX = (hash(sSeed, 1, 1) - 0.5) * 2.8 * sc;
      var leanZ = (hash(sSeed, 2, 1) - 0.5) * 2.8 * sc;
      addOccBox(x + leanX * 0.4, yBase + trunkH * 0.45, z + leanZ * 0.4, 2.8 * sc, trunkH * 0.85, 2.8 * sc, 0);
      // Gnarled curved bark trunk + buttress root flares
      for (var bt = 0; bt < 110; bt++) {
        var uT = hash(sSeed, bt, 2);
        var aT = hash(sSeed, bt, 3) * Math.PI * 2;
        var rootFlare = uT < 0.14 ? (1 - uT / 0.14) * 2.2 * sc : 0;
        var rT = (1.65 * (1 - uT * 0.65) + rootFlare) * sc;
        var curve = Math.sin(uT * Math.PI) * 0.6;
        addS(
          x + leanX * uT + Math.cos(aT) * rT + curve,
          yBase - 1.2 + uT * trunkH,
          z + leanZ * uT + Math.sin(aT) * rT,
          0.25, 0.18, 0.12, 1.48
        );
      }
      if (drooping) {
        // Organic weeping moss & leafy canopy clouds (no straight spoke lines!)
        var crownCount = 9;
        for (var bc = 0; bc < crownCount; bc++) {
          var bAng = (bc / crownCount) * Math.PI * 2 + hash(sSeed, bc, 4) * 0.5;
          var bDist = (4.5 + hash(sSeed, bc, 5) * 7.5) * sc;
          var bxC = x + leanX + Math.cos(bAng) * bDist;
          var bzC = z + leanZ + Math.sin(bAng) * bDist;
          var byC = yBase + (20 + hash(sSeed, bc, 6) * 8) * sc;
          for (var lp = 0; lp < 24; lp++) {
            var uL = hash(sSeed, bc * 30 + lp, 7);
            var rxL = (hash(sSeed, bc * 30 + lp, 8) - 0.5) * 4.8 * sc;
            var rzL = (hash(sSeed, bc * 30 + lp, 9) - 0.5) * 4.8 * sc;
            var dropY = uL * (10 + hash(sSeed, bc, 10) * 8) * sc;
            var shL = 0.72 + (1 - uL) * 0.35;
            addWd(bxC + rxL, byC - dropY, bzC + rzL, leafCol[0] * shL, leafCol[1] * shL, leafCol[2] * shL, 0.55 * uL, bc + lp * 0.2);
          }
        }
      } else {
        // Real old-growth irregular evergreen bough clusters (7 asymmetrical needle clouds)
        var boughLevels = 7;
        for (var bl = 0; bl < boughLevels; bl++) {
          var uB = bl / (boughLevels - 1);
          var bY = yBase + (13 + uB * 22) * sc;
          var bSpread = (11.5 - uB * 7.5) * sc;
          var clusters = bl === boughLevels - 1 ? 2 : 4;
          for (var cl = 0; cl < clusters; cl++) {
            var ca = (cl / clusters) * Math.PI * 2 + bl * 1.4 + hash(sSeed, bl * 9 + cl, 1) * 0.6;
            var distC = cl === 0 && bl > 4 ? 0.5 * sc : bSpread * (0.45 + hash(sSeed, bl * 9 + cl, 2) * 0.55);
            var cxB = x + leanX * (0.4 + uB * 0.6) + Math.cos(ca) * distC;
            var czB = z + leanZ * (0.4 + uB * 0.6) + Math.sin(ca) * distC;
            for (var np = 0; np < 24; np++) {
              var na = hash(sSeed, bl * 100 + cl * 30 + np, 1) * Math.PI * 2;
              var nr = Math.pow(hash(sSeed, bl * 100 + cl * 30 + np, 2), 0.55) * (4.2 - uB * 1.6) * sc;
              var ny = (hash(sSeed, bl * 100 + cl * 30 + np, 3) - 0.5) * 3.4 * sc - nr * 0.28;
              var shN = 0.68 + uB * 0.22 + (nr / Math.max(1, 4 * sc)) * 0.24;
              addS(cxB + Math.cos(na) * nr, bY + ny, czB + Math.sin(na) * nr, leafCol[0] * shN, leafCol[1] * shN, leafCol[2] * shN, 1.5);
            }
          }
        }
      }
      sSeed += 13;
    }

    function addPond(lx, ly, lz, rx, rz, darkCol, glintCol, basePts, ringCenters) {
      var densePts = Math.round(basePts * 1.65);
      for (var i = 0; i < densePts; i++) {
        var a = hash(sSeed, i * 2 + 1, 1) * Math.PI * 2;
        var r = Math.sqrt(hash(sSeed, i * 2 + 2, 2));
        var wx = lx + Math.cos(a) * r * rx;
        var wz = lz + Math.sin(a) * r * rz;
        var ph = hash(sSeed, i, 3) * 6.283;
        var edge = smooth((r - 0.72) / 0.28);
        addDW(
          wx, ly, wz,
          darkCol[0] * (1 - edge * 0.15) + glintCol[0] * edge * 0.12,
          darkCol[1] * (1 - edge * 0.15) + glintCol[1] * edge * 0.12,
          darkCol[2] * (1 - edge * 0.15) + glintCol[2] * edge * 0.12,
          ph
        );
        if (i % 9 === 0 || (r > 0.93 && i % 3 === 0)) {
          addW(wx, ly + 0.14, wz, glintCol[0], glintCol[1], glintCol[2], ph, 0);
        }
        // Submerged basin depth & gentle deep caustics visible through translucent water
        if (i % 4 === 0) {
          var bedDepth = 15 * (1 - r * r * 0.85) + 1.8;
          addS(wx, ly - bedDepth, wz, 0.05 + glintCol[0] * 0.08, 0.10 + glintCol[1] * 0.09, 0.16 + glintCol[2] * 0.10, 1.45);
        }
      }
      // Swaying underwater pondweed rising from the submerged basin floor
      var kelpCount = Math.min(28, Math.max(8, Math.round(basePts / 260)));
      for (var kp = 0; kp < kelpCount; kp++) {
        var ka = hash(sSeed, kp, 5) * Math.PI * 2;
        var kr = 0.22 + hash(sSeed, kp, 6) * 0.62;
        var kx = lx + Math.cos(ka) * kr * rx;
        var kz = lz + Math.sin(ka) * kr * rz;
        var bedY = ly - (14 * (1 - kr * kr * 0.85) + 2);
        var kH = 5 + hash(sSeed, kp, 7) * 6;
        for (var ks = 0; ks < 6; ks++) {
          var ku = ks / 5;
          addWd(kx, bedY + ku * kH, kz, 0.07, 0.26 + ku * 0.10, 0.22, 0.35 * ku, kp + ks * 0.2);
        }
      }
      if (ringCenters) {
        for (var rc = 0; rc < ringCenters.length; rc++) {
          var c = ringCenters[rc];
          for (var rn = 1; rn <= 4; rn++) {
            var rr = rn * 5.5;
            for (var rp = 0; rp < 38; rp++) {
              var ra = (rp / 38) * Math.PI * 2 + hash(sSeed, rp + rn * 40, 4) * 0.12;
              addW(c[0] + Math.cos(ra) * rr, ly + 0.20, c[1] + Math.sin(ra) * rr, glintCol[0], glintCol[1], glintCol[2], rn * 1.3 + rp * 0.12, 1);
            }
          }
        }
      }
      sSeed += 19;
    }

    // Localized river flowing only through specific river/canyon realms (never endlessly winding under the path!)
    function addContinuousRiver(localCenterFn, halfWidth, darkCol, flowCol, bankCol, zInOff, zOutOff) {
      var rStart = z0 + (zInOff || 40);
      var rEnd = z1 - (zOutOff || 40);
      var riverX = function (z) {
        return localCenterFn ? localCenterFn(z) : pathX(z) - 48;
      };
      var rSpan = Math.max(80, rEnd - rStart);
      var steps = Math.max(90, Math.round(rSpan / 3.4));
      for (var iz = 0; iz < steps; iz++) {
        var uR = iz / (steps - 1);
        var z = rStart + uR * rSpan;
        var taper = smooth(uR / 0.14) * (1 - smooth((uR - 0.86) / 0.14));
        var wNow = halfWidth * (0.35 + 0.65 * taper);
        var rxC = riverX(z);
        var yLevel = walkDeckY(z) - 2.8;
        var samples = 20;
        for (var ix = 0; ix < samples; ix++) {
          var u = (ix / (samples - 1)) * 2 - 1 + (hash(sSeed, iz * 30 + ix, 1) - 0.5) * 0.14;
          var px = rxC + u * wNow;
          var pz = z + (hash(sSeed, iz * 30 + ix, 2) - 0.5) * 3.8;
          var ph = hash(sSeed, iz * 30 + ix, 3) * 6.283;
          addDW(px, yLevel, pz, darkCol[0], darkCol[1], darkCol[2], ph);
          if (Math.abs(u) < 0.72 && (iz + ix) % 4 === 0) {
            addW(px, yLevel + 0.16, pz, flowCol[0], flowCol[1], flowCol[2], ph, 2);
          }
        }
        if (bankCol) {
          for (var side = -1; side <= 1; side += 2) {
            var bx = rxC + side * (wNow + 1.5 + hash(sSeed, iz * 7 + side, 4) * 3.5);
            addS(bx, yLevel + 0.6 + hash(sSeed, iz, 5) * 1.1, z, bankCol[0], bankCol[1], bankCol[2], 1.4);
          }
        }
      }
      sSeed += 23;
      return riverX;
    }

    function addSpillwayCascade(cliffBackX, lipX, yTop, zCenter, width, yBot, waterCol, count) {
      var dir = lipX > cliffBackX ? 1 : -1;
      var len = Math.abs(lipX - cliffBackX);
      for (var s = 0; s < 340; s++) {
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
      var drop = yTop - yBot;
      for (var i = 0; i < count; i++) {
        var zOff = (hash(sSeed, i, 4) - 0.5) * width;
        var xJit = (hash(sSeed, i, 5) - 0.5) * 2.0;
        addSt(lipX + xJit, yTop, zCenter + zOff, dir * 6.0, -drop, 0, 1.0, waterCol[0], waterCol[1], waterCol[2], hash(sSeed, i, 6));
      }
      for (var fm = 0; fm < 180; fm++) {
        var fa = hash(sSeed, fm, 7) * Math.PI * 2, fr = 3 + hash(sSeed, fm, 8) * width * 0.72;
        addW(lipX + dir * 6 + Math.cos(fa) * fr, yBot + 0.28, zCenter + Math.sin(fa) * fr, waterCol[0], waterCol[1], waterCol[2], fa, 1);
      }
      sSeed += 29;
    }

    function addOrganicTerrain(colLow, colHigh, pointCount, riverFn, riverHalfW) {
      for (var i = 0; i < pointCount; i++) {
        var uZ = hash(sSeed, i * 3 + 1, 1);
        if ((uZ < 0.08 && hash(sSeed, i, 9) > uZ * 12) || (uZ > 0.92 && hash(sSeed, i, 9) > (1 - uZ) * 12)) continue;
        var z = z0 + uZ * span;
        var pxC = pathX(z);
        var side = (i % 2 === 0 ? -1 : 1);
        var dist = 7 + Math.pow(hash(sSeed, i * 3 + 2, 2), 1.32) * 330;
        var x = pxC + side * dist;
        if (riverFn && Math.abs(x - riverFn(z)) < (riverHalfW || 20)) continue;
        var bank = smooth((dist - 10) / 55);
        var fbm = (Math.sin(x * 0.008 + z * 0.006) * 26 + Math.cos(x * 0.017 - z * 0.013) * 13 + Math.sin(x * 0.032 + z * 0.025) * 5.5 + 16) * bank;
        var py = walkDeckY(z) - 2.8 + fbm;
        var tH = clamp((py - (walkDeckY(z) - 4)) / 42, 0, 1);
        var sh = 0.8 + hash(sSeed, i * 3 + 3, 3) * 0.42;
        addS(
          x, py, z,
          (colLow[0] * (1 - tH) + colHigh[0] * tH) * sh,
          (colLow[1] * (1 - tH) + colHigh[1] * tH) * sh,
          (colLow[2] * (1 - tH) + colHigh[2] * tH) * sh,
          1.45 + tH * 0.35
        );
      }
      sSeed += 31;
    }

    // Persistent 1st Forest framing & living undergrowth carried continuously across every outdoor Act!
    function addPersistentForest(riverFn, riverHalfW, pondKeepOut, treeTint) {
      var colLeaf = treeTint || [0.11, 0.38, 0.27];
      for (var ft = 0; ft < 38; ft++) {
        var fz = z0 + 18 + (ft / 37) * (span - 36);
        var fSide = ft % 2 === 0 ? -1 : 1;
        var lane = 36 + hash(sSeed, ft, 1) * 185;
        var fx = pathX(fz) + fSide * lane;
        if (riverFn && Math.abs(fx - riverFn(fz)) < (riverHalfW || 24) + 12) continue;
        if (pondKeepOut && Math.hypot((fx - pondKeepOut[0]) / pondKeepOut[2], (fz - pondKeepOut[1]) / pondKeepOut[3]) < 1.05) continue;
        var bank = smooth((lane - 10) / 55);
        var fY = walkDeckY(fz) - 2.6 + (Math.sin(fx * 0.008 + fz * 0.006) * 24 + Math.cos(fx * 0.017 - fz * 0.013) * 12 + 10) * bank;
        addTree(fx, fY, fz, 0.95 + hash(sSeed, ft, 2) * 1.15, colLeaf, false);
      }
      // Glowing forest-floor mushrooms, swaying ferns & bioluminescent plant buds
      for (var gp = 0; gp < 95; gp++) {
        var gz = z0 + 16 + hash(sSeed, gp * 3 + 1, 3) * (span - 32);
        var gSide = gp % 2 === 0 ? -1 : 1;
        var gDist = 9 + hash(sSeed, gp * 3 + 2, 4) * 75;
        var gx = pathX(gz) + gSide * gDist;
        if (riverFn && Math.abs(gx - riverFn(gz)) < (riverHalfW || 22) + 4) continue;
        if (pondKeepOut && Math.hypot((gx - pondKeepOut[0]) / pondKeepOut[2], (gz - pondKeepOut[1]) / pondKeepOut[3]) < 1.02) continue;
        var gy = walkDeckY(gz) - 2.6 + (Math.sin(gx * 0.008 + gz * 0.006) * 24 + Math.cos(gx * 0.017 - gz * 0.013) * 12 + 10) * smooth((gDist - 10) / 55);
        var huePick = hash(sSeed, gp, 5);
        var gc = huePick < 0.45 ? [0.38, 0.96, 0.78] : (huePick < 0.78 ? [0.98, 0.74, 0.42] : [0.68, 0.62, 0.98]);
        for (var fn = 0; fn < 7; fn++) {
          var fh = 0.6 + hash(sSeed, gp * 10 + fn, 6) * 2.4;
          addWd(gx + (hash(sSeed, gp * 10 + fn, 7) - 0.5) * 3.8, gy + fh, gz + (hash(sSeed, gp * 10 + fn, 8) - 0.5) * 3.8, 0.14, 0.46, 0.30, 0.25, gp + fn);
        }
        for (var gm = 0; gm < 4; gm++) {
          addG(gx + (hash(sSeed, gp * 10 + gm, 9) - 0.5) * 2.5, gy + 1.4 + hash(sSeed, gp * 10 + gm, 10) * 1.4, gz + (hash(sSeed, gp * 10 + gm, 11) - 0.5) * 2.5, gc[0], gc[1], gc[2], 2.1);
        }
      }
      sSeed += 41;
    }

    // High overhead POI lantern (27u above ground — only placed at actual Points of Interest!)
    function addFantasyLantern(lx, ly, lz, glowCol) {
      var dir = lx > pathX(lz) ? -1 : 1;
      for (var p = 0; p < 34; p++) {
        var u = p / 33;
        var archX = Math.pow(u, 2.2) * 5.2 * dir;
        addS(lx + archX, ly + u * 29.5, lz, 0.28, 0.20, 0.14, 1.55);
      }
      var tipX = lx + 5.2 * dir, tipY = ly + 26.8;
      addS(tipX, tipY + 1.8, lz, 0.32, 0.28, 0.24, 1.4);
      for (var h = 0; h < 24; h++) {
        var ang = hash(sSeed, h, 1) * Math.PI * 2, rad = hash(sSeed, h, 2) * 1.8;
        addG(tipX + Math.cos(ang) * rad, tipY + (hash(sSeed, h, 3) - 0.5) * 2.4, lz + Math.sin(ang) * rad, glowCol[0], glowCol[1], glowCol[2], 4.2);
      }
    }

    function addNaturalPath(kind, pathCol, accentCol) {
      var steps = kind === 'boardwalk' ? 280 : 340;
      for (var i = 0; i < steps; i++) {
        var z = z0 + (i / (steps - 1)) * span;
        var px = pathX(z), py = walkDeckY(z);
        if (kind === 'boardwalk') {
          var halfW = 6.4;
          for (var b = 0; b < 8; b++) {
            var u = (b / 7 - 0.5) * 2 + (hash(sSeed, i * 9 + b, 1) - 0.5) * 0.18;
            addS(px + u * halfW, py, z + (hash(sSeed, i * 9 + b, 2) - 0.5) * 1.4, pathCol[0], pathCol[1], pathCol[2], 1.35);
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
      // 04 // MOON-WILLOW LAKE (visible steep cliff faces + large lakeside bay + weeping willows)
      addBackdropRange([0.10, 0.16, 0.22], [0.30, 0.38, 0.48], 380);
      addNaturalPath('boardwalk', [0.26, 0.20, 0.15], [0.98, 0.80, 0.46]);
      addPond(cx + 85, dy - 2.8, zMid, 210, 300, [0.04, 0.10, 0.16], [0.58, 0.85, 0.96], 6200, [[cx + 75, zMid - 50], [cx + 35, zMid + 85]]);
      addOrganicTerrain([0.08, 0.18, 0.16], [0.16, 0.28, 0.26], 6000, null, 0);
      // Tall visible sheer cliff faces along the left & far right edges of Moon-Willow Lake
      addCliffMound(cx - 115, dy - 6, zMid - 90, 68, 175, 160, [0.14, 0.20, 0.28], [0.30, 0.38, 0.46], 3200);
      addCliffMound(cx + 155, dy - 6, zMid + 60, 72, 190, 170, [0.14, 0.20, 0.28], [0.30, 0.38, 0.46], 3200);
      for (var w = 0; w < 14; w++) {
        var side0 = w % 2 === 0 ? -1 : 1;
        addTree(pathX(z0 + 50 + w * 54) + side0 * (46 + hash(sSeed, w, 1) * 55), dy - 2.4, z0 + 50 + w * 54, 1.35, [0.20, 0.52, 0.44], true);
      }
      addPersistentForest(null, 0, [cx + 85, zMid, 210, 300], [0.12, 0.40, 0.30]);
      addFantasyLantern(pathX(zMid) - 18, dy - 2, zMid, [0.98, 0.80, 0.46]);
    } else if (realmIdx === 1) {
      // 05 // TWIN FALLS GORGE (outflow river fed by the twin waterfall plunge pools on the left)
      addBackdropRange([0.10, 0.15, 0.20], [0.28, 0.38, 0.46], 410);
      var r1 = addContinuousRiver(function (z) { return pathX(z) - 56 + Math.sin(z * 0.012) * 10; }, 28, [0.03, 0.09, 0.14], [0.46, 0.84, 0.95], [0.18, 0.25, 0.24], 260, 90);
      addNaturalPath('trail', [0.20, 0.22, 0.24], [0.55, 0.86, 0.98]);
      addPond(cx - 58, dy - 2.8, zMid - 10, 90, 120, [0.03, 0.10, 0.16], [0.56, 0.90, 0.98], 4400, [[cx - 58, zMid - 15], [cx - 50, zMid + 45]]);
      addOrganicTerrain([0.10, 0.16, 0.20], [0.22, 0.30, 0.34], 6200, r1, 34);
      addCliffMound(cx - 122, dy - 4, zMid - 25, 68, 155, 115, [0.14, 0.18, 0.25], [0.30, 0.38, 0.46], 2800);
      addCliffMound(cx - 110, dy - 4, zMid + 75, 58, 125, 90, [0.14, 0.18, 0.25], [0.28, 0.36, 0.44], 2200);
      addCliffMound(cx + 102, dy - 4, zMid + 10, 64, 135, 145, [0.14, 0.18, 0.25], [0.28, 0.36, 0.42], 2400);
      addSpillwayCascade(cx - 106, cx - 72, dy + 82, zMid - 14, 18, dy - 2.8, [0.62, 0.90, 1.0], 1150);
      addSpillwayCascade(cx - 98, cx - 68, dy + 64, zMid + 54, 14, dy - 2.8, [0.58, 0.88, 0.98], 950);
      addPersistentForest(r1, 34, [cx - 58, zMid - 10, 95, 125], [0.11, 0.36, 0.28]);
    } else if (realmIdx === 2) {
      // 06 // BIOLUMINESCENT REED RIVER
      addBackdropRange([0.08, 0.14, 0.16], [0.22, 0.34, 0.38], 350);
      var r2 = addContinuousRiver(function (z) { return pathX(z) + 46 + 24 * Math.sin((z - z0) * 0.012); }, 32, [0.02, 0.09, 0.11], [0.36, 0.92, 0.82], [0.12, 0.28, 0.22], 120, 120);
      addNaturalPath('boardwalk', [0.20, 0.26, 0.22], [0.42, 0.95, 0.82]);
      addPond(cx - 54, dy - 2.8, zMid, 72, 110, [0.02, 0.08, 0.11], [0.38, 0.92, 0.82], 2600, [[cx - 50, zMid]]);
      addOrganicTerrain([0.06, 0.16, 0.14], [0.12, 0.28, 0.22], 5400, r2, 36);
      addPersistentForest(r2, 36, [cx - 54, zMid, 75, 115], [0.10, 0.42, 0.32]);
      for (var rd = 0; rd < 620; rd++) {
        var rz2 = z0 + hash(sSeed, rd, 1) * span, rs = rd % 2 === 0 ? -1 : 1;
        var rx2 = r2(rz2) + rs * (28 + hash(sSeed, rd, 2) * 18);
        if (Math.abs(rx2 - pathX(rz2)) < 11) continue;
        var rh = 9 + hash(sSeed, rd, 3) * 10;
        for (var rk = 0; rk < 7; rk++) {
          var u = rk / 6;
          addWd(rx2, dy - 2.6 + u * rh, rz2, 0.16 + 0.22 * u, 0.56 + 0.36 * u, 0.45 + 0.35 * u, 0.7 * u, rd * 0.4);
        }
        addG(rx2, dy - 2.6 + rh, rz2, 0.36, 0.96, 0.82, 2.2);
      }
    } else if (realmIdx === 3) {
      // 07 // AURORA MARSH (6 abundant sweeping Northern Light curtains across the sky!)
      addBackdropRange([0.08, 0.14, 0.18], [0.24, 0.40, 0.38], 390);
      addNaturalPath('boardwalk', [0.22, 0.24, 0.26], [0.46, 0.96, 0.76]);
      addPond(cx + 68, dy - 2.8, zMid - 20, 175, 250, [0.03, 0.09, 0.12], [0.36, 0.86, 0.68], 5000, [[cx + 65, zMid]]);
      addOrganicTerrain([0.07, 0.16, 0.14], [0.12, 0.24, 0.22], 5400, null, 0);
      for (var t3 = 0; t3 < 12; t3++) {
        addTree(pathX(z0 + 50 + t3 * 65) + (t3 % 2 === 0 ? -74 : 78), dy - 2.2, z0 + 50 + t3 * 65, 1.3, [0.12, 0.30, 0.26], false);
      }
      addPersistentForest(null, 0, [cx + 68, zMid - 20, 175, 250], [0.11, 0.34, 0.26]);
      // 6 lush sweeping multi-colored Northern Light curtains overhead
      for (var ac = 0; ac < 6; ac++) {
        var cOff = (ac - 2.5) * 95;
        for (var ai = 0; ai < 140; ai++) {
          var az = z0 + 25 + (ai / 139) * (span - 50);
          var ax = pathX(az) + Math.sin(az * 0.014 + ac * 1.1) * 145 + cOff;
          var baseY = dy + 90 + (ac % 3) * 28 + Math.cos(az * 0.01 + ac) * 14;
          for (var av = 0; av < 22; av++) {
            var u3 = av / 21;
            var rCol = ac % 2 === 0 ? (0.14 + u3 * 0.28) : (0.28 + u3 * 0.36);
            var gCol = 0.95 - u3 * 0.36;
            var bCol = ac % 2 === 0 ? (0.58 + u3 * 0.36) : (0.78 + u3 * 0.20);
            addWd(ax, baseY + u3 * 105, az, rCol, gCol, bCol, 7.5, ai * 0.12 + ac * 0.9);
          }
        }
      }
    } else if (realmIdx === 4) {
      // 08 // DROWNED CATHEDRAL NAVE (vaulted ribbed stone roof + NO 3 orange triangles!)
      addNaturalPath('trail', [0.22, 0.25, 0.30], [0.92, 0.78, 0.50]);
      addPond(cx, dy - 2.6, zMid, 145, 340, [0.03, 0.06, 0.12], [0.68, 0.78, 0.92], 5800, null);
      addOrganicTerrain([0.08, 0.11, 0.16], [0.16, 0.20, 0.26], 3400, null, 0);
      // Vaulted stone cathedral roof + cross-ribs spanning continuously over bays 0..9
      for (var bay = 0; bay < 10; bay++) {
        var bz = z0 + 50 + bay * 80, bx = pathX(bz);
        addColumn(bx - 46, dy - 3, bz, 4.4, 3.4, 88, [0.34, 0.38, 0.46], 280, true);
        addColumn(bx + 46, dy - 3, bz, 4.4, 3.4, 88, [0.34, 0.38, 0.46], 280, true);
        for (var ar = 0; ar < 90; ar++) {
          var u4 = ar / 89, rx4 = (u4 - 0.5) * 92;
          var archY = dy + 84 + (1 - Math.abs(u4 - 0.5) * 2) * 42 - Math.pow(u4 - 0.5, 2) * 22;
          addS(bx + rx4, archY, bz, 0.42, 0.46, 0.54, 1.55);
        }
        // Continuous ribbed vaulted roof shell between bays
        if (bay < 9) {
          addOccBox(bx, dy + 114, bz + 40, 96, 12, 82, 0);
          for (var rf4 = 0; rf4 < 340; rf4++) {
            var ru = hash(sSeed, bay * 400 + rf4, 1), rv = hash(sSeed, bay * 400 + rf4, 2);
            var rxR = (ru - 0.5) * 92, rzR = bz + rv * 80;
            var ryR = dy + 84 + (1 - Math.abs(ru - 0.5) * 2) * 42 - Math.pow(ru - 0.5, 2) * 22;
            addS(pathX(rzR) + rxR, ryR, rzR, 0.26, 0.30, 0.38, 1.45);
          }
        }
      }
    } else if (realmIdx === 5) {
      // 09 // CRESTING SEA WALL (coastal headland & open sea bay on the left)
      addBackdropRange([0.10, 0.15, 0.22], [0.26, 0.34, 0.42], 360);
      addNaturalPath('boardwalk', [0.26, 0.24, 0.22], [0.58, 0.90, 0.98]);
      addPond(cx - 105, dy - 2.6, zMid, 155, 290, [0.03, 0.10, 0.16], [0.56, 0.92, 0.98], 5400, [[cx - 82, zMid - 50], [cx - 72, zMid + 65]]);
      addOrganicTerrain([0.10, 0.16, 0.22], [0.22, 0.28, 0.34], 5200, null, 0);
      addCliffMound(cx + 92, dy - 4, zMid, 62, 130, 220, [0.14, 0.18, 0.24], [0.28, 0.34, 0.40], 3000);
      addPersistentForest(null, 0, [cx - 105, zMid, 160, 295], [0.12, 0.34, 0.28]);
    } else if (realmIdx === 6) {
      // 10 // SKY-ARCH FALLS & BIOLUMINESCENT GORGE (deep canyon river below the high gorge cliffs)
      addBackdropRange([0.10, 0.22, 0.26], [0.34, 0.54, 0.56], 560);
      var r6 = addContinuousRiver(function (z) { return pathX(z) + Math.sin(z * 0.01) * 18; }, 42, [0.02, 0.10, 0.18], [0.42, 0.96, 0.92], [0.16, 0.32, 0.34], 140, 140);
      addNaturalPath('boardwalk', [0.24, 0.30, 0.34], [0.42, 0.98, 0.92]);
      addPond(cx, dy - 18, zMid, 195, 290, [0.02, 0.10, 0.18], [0.44, 0.98, 0.94], 5400, [[cx - 72, zMid - 30], [cx + 72, zMid + 40]]);
      // Massive readable canyon cliff walls (+/- 185u wide sky corridor for birds later!)
      addMountainPeak(cx - 190, dy - 22, zMid - 40, 120, 420, 220, [0.12, 0.24, 0.28], [0.30, 0.48, 0.52], 3800);
      addMountainPeak(cx + 195, dy - 22, zMid + 40, 120, 440, 220, [0.12, 0.24, 0.28], [0.30, 0.48, 0.52], 3800);
      addSpillwayCascade(cx - 140, cx - 86, dy + 110, zMid - 30, 22, dy - 18, [0.48, 0.98, 0.96], 1300);
      addSpillwayCascade(cx + 144, cx + 88, dy + 116, zMid + 40, 22, dy - 18, [0.48, 0.98, 0.96], 1300);
      // Bioluminescent cliff vines, glowing moss seams, and canyon ferns
      for (var bv = 0; bv < 420; bv++) {
        var sideB = bv % 2 === 0 ? -1 : 1;
        var bzB = z0 + 60 + hash(sSeed, bv, 1) * (span - 120);
        var bxB = pathX(bzB) + sideB * (88 + hash(sSeed, bv, 2) * 58);
        var byB = dy + hash(sSeed, bv, 3) * 145;
        addG(bxB, byB, bzB, bv % 3 === 0 ? 0.34 : 0.46, 0.98, bv % 3 === 0 ? 0.78 : 0.96, 2.5);
      }
      for (var bp = 0; bp < 8; bp++) {
        var pz6 = z0 + 80 + bp * 95, px6 = pathX(pz6);
        addColumn(px6 - 10, dy - 20, pz6, 2.4, 1.7, 24, [0.28, 0.34, 0.40], 110, true);
        addColumn(px6 + 10, dy - 20, pz6, 2.4, 1.7, 24, [0.28, 0.34, 0.40], 110, true);
      }
      addPersistentForest(r6, 46, [cx, zMid, 195, 290], [0.10, 0.40, 0.34]);
    } else if (realmIdx === 7) {
      // 11 // LANTERN COVE (calm stone pier & harbor cove on the left)
      addBackdropRange([0.08, 0.13, 0.18], [0.24, 0.32, 0.40], 360);
      addNaturalPath('boardwalk', [0.26, 0.22, 0.16], [0.98, 0.80, 0.44]);
      addPond(cx - 88, dy - 2.6, zMid, 185, 290, [0.03, 0.08, 0.14], [0.92, 0.78, 0.48], 5400, [[cx - 76, zMid]]);
      addOrganicTerrain([0.08, 0.15, 0.16], [0.16, 0.24, 0.26], 5400, null, 0);
      // Stone breakwater & glowing lantern boathouse pier on the left harbor shore (POI lanterns only)
      for (var pk = 0; pk < 6; pk++) {
        var pz7 = zMid - 110 + pk * 44, px7 = pathX(pz7) - 36;
        addColumn(px7, dy - 4, pz7, 2.4, 1.8, 18, [0.26, 0.28, 0.34], 90, true);
        if (pk === 0 || pk === 3 || pk === 5) addFantasyLantern(px7, dy - 1, pz7, [0.98, 0.80, 0.44]);
      }
      addPersistentForest(null, 0, [cx - 88, zMid, 185, 290], [0.11, 0.36, 0.26]);
    } else if (realmIdx === 8) {
      // 12 // BANYAN ROOT CROSSING
      addBackdropRange([0.07, 0.14, 0.12], [0.18, 0.30, 0.26], 340);
      var r8 = addContinuousRiver(function (z) { return pathX(z) + Math.sin(z * 0.012) * 32; }, 34, [0.02, 0.08, 0.09], [0.32, 0.72, 0.56], [0.12, 0.24, 0.16], 160, 160);
      addNaturalPath('boardwalk', [0.24, 0.20, 0.14], [0.52, 0.92, 0.68]);
      addOrganicTerrain([0.06, 0.15, 0.12], [0.12, 0.24, 0.18], 5200, r8, 38);
      for (var bt = 0; bt < 16; bt++) {
        var bz8 = z0 + 45 + bt * 48, side8 = bt % 2 === 0 ? -1 : 1;
        var bx8 = pathX(bz8) + side8 * (44 + hash(sSeed, bt, 1) * 40);
        addColumn(bx8, dy - 3, bz8, 4.6, 2.8, 40, [0.26, 0.19, 0.14], 190, true);
        for (var cr = 0; cr < 170; cr++) {
          var ca = hash(sSeed, bt * 200 + cr, 1) * Math.PI * 2, cRad = Math.pow(hash(sSeed, bt * 200 + cr, 2), 0.5) * 36;
          addS(bx8 + Math.cos(ca) * cRad, dy + 36 + Math.cos((cRad / 36) * Math.PI * 0.5) * 18 + (hash(sSeed, cr, 3) - 0.5) * 6, bz8 + Math.sin(ca) * cRad, 0.14, 0.42, 0.28, 1.5);
        }
        for (var ar8 = 0; ar8 < 8; ar8++) {
          var ra8 = (ar8 / 8) * Math.PI * 2 + bt;
          var rx8 = bx8 + Math.cos(ra8) * (12 + hash(sSeed, ar8, 4) * 14), rz8 = bz8 + Math.sin(ra8) * (12 + hash(sSeed, ar8, 5) * 14);
          for (var rp = 0; rp < 20; rp++) {
            var u8 = rp / 19;
            var archOut = Math.sin(u8 * Math.PI) * 3.8;
            addWd(rx8 + Math.cos(ra8) * archOut, dy - 2.6 + u8 * 38, rz8 + Math.sin(ra8) * archOut, 0.26, 0.20, 0.14, 0.45 * Math.sin(u8 * Math.PI), ar8);
          }
        }
      }
      addPersistentForest(r8, 38, null, [0.12, 0.40, 0.26]);
    } else if (realmIdx === 9) {
      // 13 // HOT SPRING TERRACES (distinct steaming mineral pools beside dry rocky trail)
      addBackdropRange([0.12, 0.12, 0.16], [0.28, 0.24, 0.30], 390);
      addNaturalPath('trail', [0.24, 0.22, 0.22], [0.98, 0.72, 0.46]);
      addOrganicTerrain([0.14, 0.14, 0.16], [0.26, 0.22, 0.24], 5600, null, 0);
      var poolSpecs = [[-52, z0 + 210, 38], [52, z0 + 320, 42], [-54, z0 + 480, 44], [54, z0 + 610, 40]];
      for (var ps = 0; ps < poolSpecs.length; ps++) {
        var sp = poolSpecs[ps], px9 = pathX(sp[1]) + sp[0], pz9 = sp[1], pr9 = sp[2], py9 = dy - 2.4 + ps * 0.4;
        addPond(px9, py9, pz9, pr9, pr9 * 0.85, [0.06, 0.16, 0.22], [0.48, 0.94, 0.98], 1050, [[px9, pz9]]);
        for (var rm = 0; rm < 150; rm++) {
          var ra9 = (rm / 150) * Math.PI * 2;
          addS(px9 + Math.cos(ra9) * pr9, py9 + 0.8, pz9 + Math.sin(ra9) * pr9 * 0.85, 0.40, 0.32, 0.28, 1.45);
        }
        for (var sm = 0; sm < 80; sm++) {
          var sa = hash(sSeed, ps * 100 + sm, 1) * Math.PI * 2, sr = hash(sSeed, ps * 100 + sm, 2) * pr9 * 0.65;
          addSt(px9 + Math.cos(sa) * sr, py9 + 0.5, pz9 + Math.sin(sa) * sr, 0, 11, 0, 1.0, 0.72, 0.82, 0.92, hash(sSeed, sm, 5));
        }
      }
      var bx9 = cx + 58, bz9 = zMid + 20;
      for (var cp = 0; cp < 4; cp++) {
        var ox = cp < 2 ? -16 : 16, oz = cp % 2 === 0 ? -20 : 20;
        addColumn(bx9 + ox, dy - 2, bz9 + oz, 1.0, 0.8, 24, [0.34, 0.22, 0.14], 75, false);
        addG(bx9 + ox, dy + 17, bz9 + oz, 0.98, 0.78, 0.44, 2.6);
      }
      for (var rf = 0; rf < 620; rf++) {
        var u9 = (hash(sSeed, rf, 1) - 0.5) * 2, v9 = (hash(sSeed, rf, 2) - 0.5) * 2;
        var peak9 = 1 - Math.max(Math.abs(u9), Math.abs(v9)), eaveLift = Math.pow(Math.max(Math.abs(u9), Math.abs(v9)), 3) * 4.5;
        addS(bx9 + u9 * 26, dy + 20 + peak9 * 14 + eaveLift, bz9 + v9 * 30, 0.36, 0.24, 0.18, 1.45);
      }
      addFantasyLantern(bx9 - 18, dy - 2, bz9, [0.98, 0.76, 0.42]);
      addPersistentForest(null, 0, [cx + 58, zMid + 20, 95, 95], [0.14, 0.34, 0.26]);
    } else if (realmIdx === 10) {
      // 14 // OBSIDIAN MIRROR BASIN
      addBackdropRange([0.08, 0.07, 0.12], [0.26, 0.18, 0.24], 420);
      addNaturalPath('trail', [0.18, 0.16, 0.22], [0.96, 0.58, 0.28]);
      addPond(cx, dy - 2.6, zMid, 225, 310, [0.02, 0.02, 0.05], [0.94, 0.56, 0.28], 5800, [[cx - 46, zMid]]);
      addOrganicTerrain([0.08, 0.07, 0.10], [0.16, 0.14, 0.20], 4800, null, 0);
      for (var ob = 0; ob < 34; ob++) {
        var oz = z0 + 45 + ob * 22, sideO = ob % 2 === 0 ? -1 : 1;
        var ox10 = pathX(oz) + sideO * (38 + hash(sSeed, ob, 1) * 68), oh10 = 26 + hash(sSeed, ob, 2) * 64;
        addColumn(ox10, dy - 3, oz, 5.4, 4.8, oh10, [0.16, 0.15, 0.20], 140, true);
        if (ob % 3 === 0) addG(ox10, dy - 2.1, oz, 0.96, 0.44, 0.18, 2.5);
      }
      var gx10 = cx - 56, gz10 = zMid + 15;
      addColumn(gx10 - 15, dy - 3, gz10, 2.4, 2.0, 42, [0.18, 0.16, 0.22], 130, true);
      addColumn(gx10 + 15, dy - 3, gz10, 2.4, 2.0, 42, [0.18, 0.16, 0.22], 130, true);
      for (var bm10 = 0; bm10 < 180; bm10++) {
        var bu10 = (bm10 / 179) * 2 - 1;
        addS(gx10 + bu10 * 24, dy + 39 + Math.pow(bu10, 2) * 4, gz10, 0.24, 0.20, 0.28, 1.45);
        addG(gx10 + bu10 * 18, dy + 31, gz10, 0.96, 0.50, 0.22, 1.9);
      }
      addPersistentForest(null, 0, [cx, zMid, 225, 310], [0.14, 0.30, 0.26]);
    } else if (realmIdx === 11) {
      // 15 // SUNKEN BELL-TOWER FORD (taller spire & larger cloister arches)
      addBackdropRange([0.08, 0.12, 0.18], [0.24, 0.30, 0.40], 390);
      addNaturalPath('boardwalk', [0.22, 0.24, 0.28], [0.96, 0.80, 0.46]);
      addPond(cx, dy - 2.4, zMid, 230, 315, [0.03, 0.07, 0.14], [0.76, 0.84, 0.96], 5800, [[cx + 56, zMid]]);
      addOrganicTerrain([0.08, 0.12, 0.18], [0.16, 0.20, 0.28], 4200, null, 0);
      var bx11 = cx + 56, bz11 = zMid;
      addOccBox(bx11, dy + 44, bz11, 28, 96, 28, 0);
      var offsets = [[-12, -12], [12, -12], [-12, 12], [12, 12]];
      for (var oc = 0; oc < 4; oc++) addColumn(bx11 + offsets[oc][0], dy - 4, bz11 + offsets[oc][1], 3.0, 2.2, 78, [0.34, 0.38, 0.46], 230, false);
      for (var sp11 = 0; sp11 < 620; sp11++) {
        var u11 = hash(sSeed, sp11, 1), a11 = hash(sSeed, sp11, 2) * Math.PI * 2, r11 = (1 - u11) * 16;
        addS(bx11 + Math.cos(a11) * r11, dy + 74 + u11 * 42, bz11 + Math.sin(a11) * r11, 0.36, 0.40, 0.50, 1.5);
      }
      for (var bl = 0; bl < 200; bl++) {
        var ba11 = hash(sSeed, bl, 3) * Math.PI * 2, bu11 = hash(sSeed, bl, 4), br11 = 2.6 + bu11 * 5.2;
        addG(bx11 + Math.cos(ba11) * br11, dy + 64 - bu11 * 12, bz11 + Math.sin(ba11) * br11, 0.98, 0.80, 0.42, 2.4);
      }
      for (var cl = 0; cl < 9; cl++) {
        var clz = z0 + 85 + cl * 82, clx = pathX(clz) - 48;
        addColumn(clx, dy - 4, clz, 2.4, 1.9, 36, [0.30, 0.34, 0.42], 130, true);
        if (cl < 8) {
          for (var ca11 = 0; ca11 < 50; ca11++) {
            var cu11 = ca11 / 49;
            addS(clx, dy + 30 + Math.sin(cu11 * Math.PI) * 14, clz + cu11 * 82, 0.34, 0.38, 0.46, 1.45);
          }
        }
      }
      addPersistentForest(null, 0, [cx, zMid, 230, 315], [0.11, 0.36, 0.28]);
    } else if (realmIdx === 12) {
      // 16 // VIADUCT OF MIST & RAIN (river flows alongside viaduct pillars on the left, not under the path)
      addBackdropRange([0.08, 0.11, 0.16], [0.22, 0.28, 0.36], 410);
      var r12 = addContinuousRiver(function (z) { return pathX(z) - 42 + Math.sin(z * 0.01) * 14; }, 32, [0.03, 0.07, 0.13], [0.54, 0.78, 0.94], [0.16, 0.20, 0.26], 110, 110);
      addNaturalPath('trail', [0.22, 0.24, 0.28], [0.66, 0.82, 0.96]);
      addOrganicTerrain([0.08, 0.11, 0.16], [0.16, 0.20, 0.26], 4800, r12, 36);
      for (var va = 0; va < 8; va++) {
        var vz = z0 + 55 + va * 102, vxP = pathX(vz) - 68;
        addColumn(vxP, dy - 6, vz, 5.4, 4.0, 108, [0.34, 0.38, 0.46], 280, true);
        if (va % 3 === 1) addG(vxP, dy + 105, vz, 0.96, 0.82, 0.54, 3.0);
        if (va < 7) {
          for (var ar12 = 0; ar12 < 150; ar12++) {
            var u12 = ar12 / 149, az12 = vz + u12 * 102, ax12 = pathX(az12) - 68;
            addS(ax12, dy + 48 + Math.sin(u12 * Math.PI) * 26, az12, 0.36, 0.40, 0.48, 1.5);
            addS(ax12, dy + 82 + Math.sin(u12 * Math.PI) * 18, az12, 0.38, 0.42, 0.50, 1.5);
            addS(ax12, dy + 102, az12, 0.40, 0.44, 0.52, 1.5);
          }
        }
      }
      // Progressive valley-wide rain (NOT a small block! Gradually thickens with uRainIntensity as user scrolls!)
      for (var rn12 = 0; rn12 < 2400; rn12++) {
        var rz12 = z0 + hash(sSeed, rn12, 1) * span;
        var rx12 = pathX(rz12) + (hash(sSeed, rn12, 2) - 0.5) * 420;
        rnPos.push(rx12, dy + 124, rz12);
        rnCol.push(0.58, 0.78, 0.96);
        rnSeed.push(hash(sSeed, rn12, 3));
        rnThresh.push(hash(sSeed, rn12, 4));
      }
      addPersistentForest(r12, 36, null, [0.10, 0.34, 0.28]);
    } else if (realmIdx === 13) {
      // 17 // STARLIT CAVERN RIVER (195u tall cavern roof with 3 nested layered depth ribs & stalactites!)
      var r13 = addContinuousRiver(function (z) { return pathX(z) - 24 + Math.sin(z * 0.014) * 14; }, 32, [0.02, 0.05, 0.12], [0.44, 0.78, 0.96], [0.14, 0.16, 0.22]);
      addNaturalPath('trail', [0.16, 0.18, 0.24], [0.58, 0.86, 1.0]);
      addOrganicTerrain([0.07, 0.08, 0.13], [0.14, 0.16, 0.24], 4400, r13, 34);
      // 3 layered cavern roof shells (inner ribbed vault, mid stone shell, outer deep limestone ceiling up to 195u!)
      for (var layer = 0; layer < 3; layer++) {
        var rCav = 130 + layer * 32;
        var ptsCount = 3400 - layer * 700;
        for (var cv = 0; cv < ptsCount; cv++) {
          var cz13 = z0 + hash(sSeed, layer * 5000 + cv, 1) * span, ang13 = (hash(sSeed, layer * 5000 + cv, 2) - 0.5) * Math.PI * 1.16;
          var cx13 = pathX(cz13) + Math.sin(ang13) * rCav, cy13 = dy + 10 + Math.cos(ang13) * rCav * 0.96;
          var shC = 1.0 - layer * 0.2;
          addS(cx13, cy13, cz13, 0.13 * shC, 0.16 * shC, 0.26 * shC, 1.55);
          if (layer === 0 && cv % 6 === 0 && Math.abs(ang13) < 0.82) addG(cx13, cy13 - 0.9, cz13, 0.62, 0.88, 1.0, 2.2);
        }
      }
      for (var st13 = 0; st13 < 26; st13++) {
        var sz13 = z0 + 35 + st13 * 30, sx13 = pathX(sz13) + (st13 % 2 === 0 ? -82 : 84);
        addColumn(sx13, dy + 126, sz13, 4.2, 0.6, -54, [0.22, 0.24, 0.34], 130, false);
        addColumn(sx13, dy - 3, sz13, 4.2, 0.7, 34, [0.20, 0.22, 0.32], 110, true);
      }
    } else if (realmIdx === 14) {
      // 18 // SINGULARITY HARBOR (animated swirling Black Hole accretion disk + photon rings!)
      addBackdropRange([0.06, 0.07, 0.13], [0.20, 0.24, 0.34], 400);
      addNaturalPath('boardwalk', [0.20, 0.22, 0.26], [0.96, 0.84, 0.58]);
      addPond(cx, dy - 2.6, zMid, 245, 340, [0.02, 0.04, 0.09], [0.76, 0.82, 0.96], 6200, [[cx, zMid]]);
      for (var gl = 0; gl < 1100; gl++) {
        var gz14 = z0 + 20 + hash(sSeed, gl, 1) * (span - 40);
        var gx14 = pathX(gz14) + (hash(sSeed, gl, 2) - 0.5) * 180 * Math.pow(hash(sSeed, gl, 3), 0.7);
        addW(gx14, dy - 2.4, gz14, 0.94, 0.88, 0.70, hash(sSeed, gl, 4) * 6.28, 0);
      }
      addColumn(cx - 76, dy - 4, zMid - 20, 8.8, 4.4, 98, [0.24, 0.26, 0.34], 320, true);
      addG(cx - 76, dy + 96, zMid - 20, 0.96, 0.84, 0.52, 4.0);
      addColumn(cx + 80, dy - 4, zMid + 30, 8.8, 4.4, 98, [0.24, 0.26, 0.34], 320, true);
      addG(cx + 80, dy + 96, zMid + 30, 0.96, 0.84, 0.52, 4.0);

      // Animated Swirling Black Hole: pitch-black event horizon + orbiting accretion plasma & gravitational lens rings
      var ex14 = pathX(z1 - 30), ey14 = dy + 145, ez14 = z1 - 30;
      var disc = new THREE.Mesh(new THREE.SphereGeometry(42, 28, 28), occMat);
      disc.position.set(ex14, ey14, ez14); disc.renderOrder = 0; group.add(disc);
      // Swirling equatorial accretion disk
      for (var bh = 0; bh < 2200; bh++) {
        var rDisk = 44 + Math.pow(hash(sSeed, bh, 1), 1.6) * 86;
        var phDisk = hash(sSeed, bh, 2) * Math.PI * 2;
        var spd = 0.65 * (48 / rDisk);
        var heat = 1 - clamp((rDisk - 44) / 86, 0, 1);
        addOrbPt(ex14, ey14, ez14, 1.32, 0.12, 0.22, rDisk, spd, phDisk, 0.88 + 0.12 * heat, 0.46 + 0.44 * heat, 0.28 + 0.56 * (1 - heat), 1.6 + heat * 1.4);
      }
      // Vertical gravitational-lensing photon rings spinning tightly around the event horizon
      for (var gr = 0; gr < 750; gr++) {
        var rLens = 43.2 + hash(sSeed, gr, 3) * 8.0;
        addOrbPt(ex14, ey14, ez14, 0.08, 0.04, 0.1, rLens, 0.42, hash(sSeed, gr, 4) * Math.PI * 2, 0.98, 0.86, 0.64, 2.0);
      }
      addPersistentForest(null, 0, [cx, zMid, 245, 340], [0.10, 0.32, 0.28]);
    } else if (realmIdx === 15) {
      // 19 // CRYSTAL ENERGY BASIN (dry amethyst stone valley + radiating energy crystals + animated Ring Orb on the left!)
      addBackdropRange([0.12, 0.08, 0.22], [0.34, 0.24, 0.52], 430);
      addNaturalPath('trail', [0.22, 0.20, 0.30], [0.84, 0.52, 1.0]);
      addOrganicTerrain([0.12, 0.08, 0.20], [0.24, 0.16, 0.38], 5800, null, 0);
      // Giant amethyst crystal cathedrals (80..145u tall!) with energy rising from tips & seams
      for (var cr15 = 0; cr15 < 24; cr15++) {
        var cz15 = z0 + 45 + cr15 * 32, cs15 = cr15 % 2 === 0 ? -1 : 1;
        var cx15 = pathX(cz15) + cs15 * (42 + hash(sSeed, cr15, 1) * 62), ch15 = 48 + hash(sSeed, cr15, 2) * 86;
        addColumn(cx15, dy - 3, cz15, 8.2, 0.6, ch15, [0.64, 0.38, 0.92], 240, true);
        addG(cx15, dy + ch15 * 0.85, cz15, 0.86, 0.54, 1.0, 3.2);
        for (var en = 0; en < 36; en++) {
          var ea15 = hash(sSeed, cr15 * 50 + en, 1) * Math.PI * 2;
          addSt(cx15 + Math.cos(ea15) * 3, dy + ch15 * 0.6, cz15 + Math.sin(ea15) * 3, Math.cos(ea15) * 14, 42 + hash(sSeed, en, 2) * 24, Math.sin(ea15) * 14, 1.0, 0.82, 0.54, 1.0, hash(sSeed, en, 3));
        }
      }
      // Animated Glowing Ring Orb hovering on the left above the basin
      var orbX = cx - 64, orbY = dy + 44, orbZ = zMid;
      addG(orbX, orbY, orbZ, 0.92, 0.72, 1.0, 5.2);
      var orbRings = [
        { r: 30, tx: 0.45, ty: 0.2, tz: 0.1, spd: 0.55, c: [0.86, 0.54, 1.0] },
        { r: 23, tx: -0.65, ty: 0.4, tz: -0.3, spd: -0.78, c: [0.54, 0.90, 1.0] },
        { r: 16, tx: 0.2, ty: -0.8, tz: 0.5, spd: 1.05, c: [0.98, 0.76, 0.96] }
      ];
      for (var ori = 0; ori < orbRings.length; ori++) {
        var or = orbRings[ori];
        for (var op = 0; op < 220; op++) {
          addOrbPt(orbX, orbY, orbZ, or.tx, or.ty, or.tz, or.r, or.spd, (op / 220) * Math.PI * 2, or.c[0], or.c[1], or.c[2], 2.2);
        }
      }
      addPersistentForest(null, 0, null, [0.16, 0.30, 0.36]);
    } else if (realmIdx === 16) {
      // 20 // TIDAL CAUSEWAY & DUSK REEF
      addBackdropRange([0.08, 0.14, 0.20], [0.24, 0.34, 0.40], 370);
      addNaturalPath('trail', [0.30, 0.26, 0.22], [0.46, 0.92, 0.88]);
      addPond(cx, dy - 2.4, zMid, 225, 315, [0.02, 0.08, 0.14], [0.46, 0.88, 0.94], 5800, [[cx - 52, zMid - 40], [cx + 55, zMid + 45]]);
      addOrganicTerrain([0.08, 0.14, 0.18], [0.16, 0.22, 0.28], 3800, null, 0);
      for (var rf16 = 0; rf16 < 20; rf16++) {
        var rz16 = z0 + 40 + rf16 * 38, side16 = rf16 % 2 === 0 ? -1 : 1;
        var rx16 = pathX(rz16) + side16 * (42 + hash(sSeed, rf16, 1) * 48);
        addCliffMound(rx16, dy - 4, rz16, 28, 18, 30, [0.18, 0.20, 0.26], [0.24, 0.44, 0.48], 340);
        for (var sf = 0; sf < 30; sf++) {
          var ang16 = hash(sSeed, rf16 * 30 + sf, 2) * Math.PI * 2, r16 = 3 + hash(sSeed, rf16 * 30 + sf, 3) * 12, sh16 = 4 + hash(sSeed, rf16 * 30 + sf, 4) * 7;
          addWd(rx16 + Math.cos(ang16) * r16, dy + 2 + sh16, rz16 + Math.sin(ang16) * r16, 0.34, 0.86, 0.84, 0.8, rf16 + sf * 0.2);
        }
      }
      addPersistentForest(null, 0, [cx, zMid, 225, 315], [0.11, 0.38, 0.32]);
    } else if (realmIdx === 17) {
      // 21 // VEIL FJORD CASCADES (ascending gently toward the highland pass)
      addBackdropRange([0.12, 0.18, 0.26], [0.34, 0.44, 0.56], 480);
      var r17 = addContinuousRiver(function (z) { return pathX(z) + Math.sin(z * 0.008) * 16; }, 52, [0.02, 0.08, 0.16], [0.58, 0.86, 0.98], [0.16, 0.22, 0.28]);
      addNaturalPath('boardwalk', [0.22, 0.26, 0.30], [0.68, 0.90, 1.0]);
      addPond(cx - 58, dy - 2.8, zMid - 10, 74, 100, [0.02, 0.08, 0.16], [0.62, 0.92, 1.0], 2400, [[cx - 58, zMid - 10]]);
      addMountainPeak(cx - 165, dy - 8, zMid - 15, 115, 380, 230, [0.12, 0.17, 0.24], [0.32, 0.44, 0.56], 3800);
      addMountainPeak(cx + 168, dy - 8, zMid + 20, 115, 360, 230, [0.12, 0.17, 0.24], [0.32, 0.44, 0.56], 3800);
      addSpillwayCascade(cx - 118, cx - 72, dy + 120, zMid - 12, 20, dy - 2.8, [0.68, 0.92, 1.0], 1300);
      addSpillwayCascade(cx + 120, cx + 74, dy + 110, zMid + 35, 18, dy - 2.8, [0.68, 0.92, 1.0], 1200);
      addPersistentForest(r17, 56, [cx - 58, zMid - 10, 76, 105], [0.11, 0.35, 0.30]);
    } else if (realmIdx === 18) {
      // 22 // HIGHLAND SUMMIT & FOREST PASS (granite ridges & old-growth pines descending gently into the sanctuary)
      addBackdropRange([0.12, 0.16, 0.24], [0.32, 0.40, 0.54], 470);
      addNaturalPath('trail', [0.26, 0.28, 0.34], [0.76, 0.86, 0.98]);
      addOrganicTerrain([0.10, 0.14, 0.22], [0.22, 0.28, 0.38], 5200, null, 0);
      for (var mt = 0; mt < 6; mt++) {
        var ms = mt % 2 === 0 ? -1 : 1;
        var mz18 = z0 + 95 + mt * 120;
        addMountainPeak(pathX(mz18) + ms * (215 + mt * 18), walkDeckY(mz18) - 8, mz18, 130, 240 + mt * 28, 130, [0.12, 0.16, 0.24], [0.28, 0.36, 0.48], 1700);
      }
      for (var ss18 = 0; ss18 < 12; ss18++) {
        var sz18 = z0 + 60 + ss18 * 64, sx18 = pathX(sz18) + (ss18 % 2 === 0 ? -42 : 44);
        addColumn(sx18, walkDeckY(sz18) - 3, sz18, 3.2, 1.5, 36, [0.24, 0.28, 0.36], 110, true);
      }
      addPersistentForest(null, 0, null, [0.11, 0.34, 0.28]);
    } else if (realmIdx === 19) {
      // 23 // THE HALF-SUNKEN ORRERY (grand finale forest sanctuary basin!)
      addBackdropRange([0.10, 0.13, 0.20], [0.28, 0.34, 0.46], 440);
      addNaturalPath('boardwalk', [0.26, 0.22, 0.16], [0.98, 0.84, 0.50]);
      addPond(cx, dy - 2.4, zMid, 270, 380, [0.03, 0.06, 0.12], [0.92, 0.80, 0.52], 6400, [[cx + 56, zMid + 20]]);
      addOrganicTerrain([0.08, 0.12, 0.16], [0.16, 0.22, 0.26], 3800, null, 0);
      var ox19 = cx + 56, oz19 = zMid + 20;
      addCliffMound(ox19, dy - 5, oz19, 46, 12, 46, [0.20, 0.22, 0.28], [0.30, 0.32, 0.38], 1100);
      for (var p19 = 0; p19 < 12; p19++) {
        var pa19 = (p19 / 12) * Math.PI * 2;
        var px19 = ox19 + Math.cos(pa19) * 118, pz19 = oz19 + Math.sin(pa19) * 118;
        if (Math.abs(px19 - pathX(pz19)) < 18) continue;
        addColumn(px19, dy - 4, pz19, 3.4, 2.3, 56, [0.28, 0.30, 0.38], 140, true);
        addG(px19, dy + 54, pz19, 0.96, 0.82, 0.48, 2.8);
      }
      var rings = [
        { r: 80, tx: 0.46, ty: 0.1, tz: 0.20, spd: 0.22, pts: 420 },
        { r: 66, tx: -0.54, ty: 0.2, tz: 0.42, spd: -0.32, pts: 360 },
        { r: 52, tx: 0.28, ty: -0.15, tz: -0.64, spd: 0.42, pts: 300 },
        { r: 38, tx: -0.32, ty: 0.3, tz: 0.22, spd: -0.55, pts: 240 },
        { r: 24, tx: 0.62, ty: -0.2, tz: 0.14, spd: 0.68, pts: 200 }
      ];
      for (var rIdx = 0; rIdx < rings.length; rIdx++) {
        var rg = rings[rIdx];
        for (var rp19 = 0; rp19 < rg.pts; rp19++) {
          addOrbPt(ox19, dy + 42, oz19, rg.tx, rg.ty, rg.tz, rg.r, rg.spd, (rp19 / rg.pts) * Math.PI * 2, 0.96, 0.80, 0.44, 2.3);
        }
      }
      addG(ox19, dy + 42, oz19, 1.0, 0.90, 0.62, 5.2);
      addFantasyLantern(pathX(z0 + 180) - 20, dy - 2, z0 + 180, [0.98, 0.84, 0.50]);
      addFantasyLantern(pathX(z1 - 180) + 20, dy - 2, z1 - 180, [0.98, 0.84, 0.50]);
      addPersistentForest(null, 0, [cx, zMid, 270, 380], [0.11, 0.36, 0.28]);
    }

    function makePoints(posArr, colArr, mat, order, extra) {
      if (!posArr.length) return;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colArr), 3));
      if (extra) for (var k in extra) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(extra[k]), 1));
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
    if (rnPos.length) {
      makePoints(rnPos, rnCol, shaders.rainMat, 2, { aSeed: rnSeed, aThresh: rnThresh });
    }
    if (obCenter.length) {
      var obGeo = new THREE.BufferGeometry();
      obGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(obCenter), 3));
      obGeo.setAttribute('aCenter', new THREE.BufferAttribute(new Float32Array(obCenter), 3));
      obGeo.setAttribute('aTilt', new THREE.BufferAttribute(new Float32Array(obTilt), 3));
      obGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(obCol), 3));
      obGeo.setAttribute('aRadius', new THREE.BufferAttribute(new Float32Array(obRad), 1));
      obGeo.setAttribute('aSpeed', new THREE.BufferAttribute(new Float32Array(obSpd), 1));
      obGeo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(obPh), 1));
      obGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(obSz), 1));
      var obPts = new THREE.Points(obGeo, shaders.orbitMat);
      obPts.renderOrder = 2;
      group.add(obPts);
    }
    makePoints(wdPos, wdCol, shaders.windMat, 1, { aAmp: wdAmp, aPhase: wdPhase });

    return {
      group: group, meta: meta, zMin: z0 - 140, zMax: z1 + 140,
      particleCount: (sPos.length + gPos.length + dwPos.length + wPos.length + stPos.length + rnPos.length + obCenter.length + wdPos.length) / 3
    };
  }

  return {
    REALM_SPAN: REALM_SPAN,
    REALM_START_Z: REALM_START_Z,
    realmBounds: realmBounds,
    REALM_META: REALM_META,
    createShaders: createShaders,
    buildRealmZone: buildRealmZone
  };
});
