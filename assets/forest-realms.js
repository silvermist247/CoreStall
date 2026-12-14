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

  // Continuous multi-realm river network (Twin Falls -> Reed River -> Aurora Marsh Lagoon, Sky-Arch -> Banyan, Viaduct -> Cavern, Veil Fjord)
  function riverInfoAt(z, pathX) {
    if (z >= 3100 && z <= 5140) {
      // Realm 1 plunge pond (3120) -> under Twin Falls bridge (3490) -> Realm 2 (3680..4520) -> empties seamlessly into Realm 3 Aurora Marsh Lagoon (4520..5140)
      if (z <= 3680) {
        var u1 = clamp((z - 3120) / 560, 0, 1);
        return { x: pathX(z) - 82 + smooth(u1) * 158, halfW: 34, yDepth: 18.0, active: true };
      }
      if (z <= 4520) {
        var u2 = clamp((z - 3680) / 840, 0, 1);
        return { x: pathX(z) + 76 - smooth(u2) * 140, halfW: 36, yDepth: 18.0, active: true };
      }
      var u3 = clamp((z - 4520) / 620, 0, 1);
      return { x: pathX(z) - 64 + smooth(u3) * 144, halfW: 38 + smooth(u3) * 28, yDepth: 18.0, active: true };
    }
    if (z >= 5340 && z <= 7060) {
      // Realm 4 Sky-Arch gorge -> sweeps from left bank under Sky-Arch bridge (5440..6120) -> flows seamlessly into Realm 5 Banyan Crossing
      if (z <= 6200) {
        var u4 = clamp((z - 5360) / 840, 0, 1);
        var s4 = smooth(u4);
        return { x: pathX(z) - 68 + Math.pow(Math.sin(u4 * Math.PI), 2.0) * 86 + s4 * 10, halfW: 40, yDepth: 18.0, active: true };
      }
      var u5 = clamp((z - 6200) / 840, 0, 1);
      return { x: pathX(z) - 58 + smooth(u5) * 124, halfW: 38, yDepth: 18.0, active: true };
    }
    if (z >= 8700 && z <= 10420) {
      // Realm 8 Viaduct canyon -> flows continuously into Realm 9 Starlit Cavern River
      return { x: pathX(z) - 66 + Math.sin(z * 0.011) * 10, halfW: 30, yDepth: 14.0, active: true };
    }
    if (z >= 12900 && z <= 13780) {
      var u13 = clamp((z - 12920) / 840, 0, 1);
      return { x: pathX(z) - 78 + Math.pow(Math.sin(u13 * Math.PI), 2.2) * 96, halfW: 46, yDepth: 18.0, active: true };
    }
    return null;
  }

  var REALM_META = [
    { id: 'moon-willow', title: '[ 04 // MOON-WILLOW LAKE ]', hint: 'Weeping boughs and tall cliff faces framing a moonlit mirror lake', bg: 0x040912, fog: 0x050d18, density: 0.00068, sky: 0.96 },
    { id: 'twin-falls', title: '[ 05 // TWIN FALLS GORGE ]', hint: 'Upper canyon spillways pouring twin falls into an emerald plunge lake', bg: 0x040b14, fog: 0x06101c, density: 0.00072, sky: 0.92 },
    { id: 'biolum-river', title: '[ 06 // BIOLUMINESCENT REED RIVER ]', hint: 'A slow glowing river winding beneath massive cliff walls and marsh reeds', bg: 0x030910, fog: 0x040e16, density: 0.00070, sky: 0.92 },
    { id: 'aurora-marsh', title: '[ 07 // AURORA MARSH ]', hint: 'Abundant northern lights rippling across a starry sky and marsh waters', bg: 0x040b12, fog: 0x06121a, density: 0.00064, sky: 1.00 },
    { id: 'sky-arch-falls', title: '[ 08 // SKY-ARCH FALLS & BIOLUMINESCENT GORGE ]', hint: 'Towering glowing canyon walls and massive peaks framing twin cascades', bg: 0x050c18, fog: 0x081424, density: 0.00062, sky: 1.00 },
    { id: 'banyan-crossing', title: '[ 09 // BANYAN ROOT CROSSING ]', hint: 'Colossal weeping banyans anchored along a wide braided valley river', bg: 0x04090b, fog: 0x060e10, density: 0.00075, sky: 0.58 },
    { id: 'hot-springs', title: '[ 10 // HOT SPRING TERRACES ]', hint: 'Steaming mineral pools feeding a warm creek beside a cedar pavilion', bg: 0x070812, fog: 0x0a0d1a, density: 0.00072, sky: 0.84 },
    { id: 'sunken-belfry', title: '[ 11 // SUNKEN BELL-TOWER FORD ]', hint: 'Monumental stone belfry spire and flooded cloister arches across the ford', bg: 0x050912, fog: 0x080f1c, density: 0.00070, sky: 0.88 },
    { id: 'rain-viaduct', title: '[ 12 // VIADUCT OF MIST & RAIN ]', hint: 'Two-tiered aqueduct arches under rain that gathers as you cross the valley', bg: 0x050810, fog: 0x070c16, density: 0.00074, sky: 0.65 },
    { id: 'cavern-river', title: '[ 13 // STARLIT CAVERN RIVER ]', hint: 'Deep high-vaulted limestone cavern roof above a dark underground river', bg: 0x03040a, fog: 0x050610, density: 0.00078, sky: 0.10 },
    { id: 'eclipse-harbor', title: '[ 14 // SINGULARITY HARBOR ]', hint: 'Step through the dimensional rift into an event horizon ringed by orbiting black holes', bg: 0x04040b, fog: 0x060712, density: 0.00056, sky: 1.00 },
    { id: 'crystal-geyser', title: '[ 15 // CRYSTAL ENERGY BASIN ]', hint: 'Dimensional amethyst spires beneath orbiting black holes and a colossal sky singularity', bg: 0x050514, fog: 0x08071e, density: 0.00058, sky: 1.00 },
    { id: 'tidal-reef', title: '[ 16 // TIDAL CAUSEWAY & DUSK REEF ]', hint: 'Sculpted coral shelves, swaying sea fans, and clear tidal lagoon channels', bg: 0x040914, fog: 0x060f1d, density: 0.00068, sky: 0.92 },
    { id: 'veil-fjord', title: '[ 17 // VEIL FJORD CASCADES ]', hint: 'Glacier-carved 450m granite fjord cliffs framing glacial cascades', bg: 0x040b15, fog: 0x071220, density: 0.00064, sky: 0.88 },
    { id: 'sunken-orrery', title: '[ 18 // THE HALF-SUNKEN ORRERY ]', hint: 'Colonnaded forest sanctuary framing turning brass astronomical rings', bg: 0x05070e, fog: 0x080b15, density: 0.00060, sky: 1.00 }
  ];

  function createShaders(THREE, uniforms) {
    var fogChunk = 'float fogF = 1.0 - exp(-uFogDensity * uFogDensity * mvDepth * mvDepth);\n';
    var lanternChunk = [
      'vec3 lanternLight = vec3(0.0);',
      'float lFlick = 0.90 + 0.10 * sin(uTime * 3.4 + position.z * 0.07) * cos(uTime * 2.1 + position.x * 0.09);',
      'for (int li = 0; li < 16; li++) {',
      '  float lRad = uLanternPos[li].w;',
      '  if (lRad > 0.5) {',
      '    vec3 dL = position - uLanternPos[li].xyz;',
      '    float d2 = dot(dL, dL);',
      '    float r2 = lRad * lRad;',
      '    if (d2 < r2) {',
      '      float att = 1.0 - d2 / r2;',
      '      lanternLight += uLanternCol[li] * (att * att) * 1.15 * lFlick;',
      '    }',
      '  }',
      '}\n'
    ].join('\n');

    var staticMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aSize;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'uniform vec4 uLanternPos[16]; uniform vec3 uLanternCol[16];',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        lanternChunk,
        '  vCol = color + lanternLight * (0.48 + 0.52 * min(1.0, length(color) * 1.6));',
        '  gl_PointSize = clamp((aSize * uScale / mvDepth) * uPixelRatio, 1.15, 3.8);',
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
        'attribute vec3 color; attribute float aSize; attribute float aPulse;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale; uniform float uFrissonBloom;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        '  float ph = position.x * 0.17 + position.z * 0.13 + position.y * 0.21;',
        '  float wave = 0.5 + 0.5 * sin(uTime * 1.15 + ph);',
        '  float breath = mix(1.0, 0.36 + 1.24 * pow(wave, 1.55), aPulse);',
        '  float szScale = mix(1.0, 0.76 + 0.56 * pow(wave, 1.4), aPulse);',
        '  vCol = color * breath * (1.0 + uFrissonBloom * 0.42);',
        '  gl_PointSize = clamp((aSize * szScale * (1.0 + uFrissonBloom * 0.22) * uScale / mvDepth) * uPixelRatio, 1.25, 8.8);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float halo = pow(max(0.0, 1.0 - d * 2.0), 1.75);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.25, clamp(fogF * 0.82, 0.0, 0.86));',
        '  gl_FragColor = vec4(col, halo * 0.88);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    var darkWaterMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aPhase;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'uniform vec4 uLanternPos[16]; uniform vec3 uLanternCol[16];',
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
        lanternChunk,
        '  vec3 skyReflect = vec3(0.10, 0.26, 0.38) * fresnel;',
        '  vec3 moonGlint = vec3(0.62, 0.88, 0.98) * spec * 0.72;',
        '  vCol = color * (0.85 + 0.18 * sin(p1)) + skyReflect + moonGlint + lanternLight * (0.55 + fresnel * 0.85);',
        '  vAlpha = clamp(0.30 + fresnel * 0.36 + spec * 0.24 + min(0.24, length(lanternLight) * 0.3), 0.26, 0.78);',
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
        'uniform vec4 uLanternPos[16]; uniform vec3 uLanternCol[16];',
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
        lanternChunk,
        '  vCol = color + lanternLight * 0.72;',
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

    // Progressive scroll-driven rain shader (light drizzle -> heavy downpour, dilated near Singularity!)
    var rainMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aSeed; attribute float aThresh;',
        'uniform float uRainTime; uniform float uPixelRatio; uniform float uScale; uniform float uRainIntensity;',
        'varying vec3 vCol; varying float vVis; varying float mvDepth;',
        'void main(){',
        '  vVis = smoothstep(aThresh - 0.08, aThresh + 0.08, uRainIntensity);',
        '  float life = fract(uRainTime * (0.45 + uRainIntensity * 0.35) + aSeed);',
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

    // Animated Orbital Particle Shader (Black Hole swirling accretion disk, orbiting companion black holes, & Arcane Ring Orb)
    var orbitMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute vec3 aCenter; attribute vec3 aTilt; attribute vec3 aMacro; attribute float aRadius; attribute float aSpeed; attribute float aPhase; attribute float aSize;',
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
        '  float mAng = aMacro.z + uTime * aMacro.y;',
        '  vec3 macroOff = aMacro.x > 0.0 ? vec3(cos(mAng) * aMacro.x, sin(mAng) * aMacro.x * 0.34, sin(mAng * 0.7) * aMacro.x * 0.28) : vec3(0.0);',
        '  vec4 mv = modelViewMatrix * vec4(aCenter + macroOff + p3, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color;',
        '  gl_PointSize = clamp((aSize * uScale / mvDepth) * uPixelRatio, 1.25, 5.8);',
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
        'uniform vec4 uLanternPos[16]; uniform vec3 uLanternCol[16];',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  p.x += sin(uTime * 1.1 + aPhase + p.z * 0.05) * aAmp;',
        '  p.z += cos(uTime * 0.85 + aPhase * 1.3) * aAmp * 0.35;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        lanternChunk,
        '  float breath = 0.84 + 0.32 * pow(0.5 + 0.5 * sin(uTime * 1.15 + aPhase), 1.5);',
        '  vCol = color * (aAmp < 1.2 ? breath : 1.0) + lanternLight * 0.85;',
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

    var auroraMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aAmp; attribute float aPhase; attribute float aSize;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float mvDepth; varying float vBand;',
        'void main(){',
        '  vec3 p = position;',
        '  float wave = sin(uTime * 0.52 + aPhase + p.z * 0.012);',
        '  float ripple = cos(uTime * 0.95 + aPhase * 1.7 - p.y * 0.03);',
        '  p.x += wave * aAmp + ripple * (aAmp * 0.35);',
        '  p.y += sin(uTime * 0.42 + aPhase * 0.8) * 3.5;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        '  vCol = color * (0.82 + 0.30 * sin(uTime * 0.85 + aPhase * 2.1));',
        '  vBand = aSize;',
        '  gl_PointSize = clamp((aSize * uScale / mvDepth) * uPixelRatio, 3.0, 14.5);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float mvDepth; varying float vBand;',
        'void main(){',
        '  vec2 uv = gl_PointCoord - 0.5;',
        '  uv.x *= 1.55;',
        '  float d = length(uv); if(d > 0.5) discard;',
        '  float soft = pow(max(0.0, 1.0 - d * 2.0), 1.45);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.12, clamp(fogF * 0.45, 0.0, 0.55));',
        '  gl_FragColor = vec4(col, soft * 0.36);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    var lightningMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aPhase; attribute float aSize;',
        'uniform float uTime; uniform float uPixelRatio; uniform float uScale;',
        'varying vec3 vCol; varying float vFlash; varying float mvDepth;',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  mvDepth = max(1.0, -mv.z);',
        '  float s1 = max(0.0, sin(uTime * 1.15 + aPhase));',
        '  float s2 = max(0.0, sin(uTime * 5.8 + aPhase * 2.3));',
        '  float dbl = max(0.0, sin(uTime * 14.0 + aPhase * 4.1));',
        '  vFlash = pow(s1, 10.0) * (0.45 + 0.55 * pow(s2, 3.0)) * (0.55 + 0.45 * dbl);',
        '  vCol = color * (0.6 + 1.8 * vFlash);',
        '  gl_PointSize = clamp((aSize * (0.8 + 0.7 * vFlash) * uScale / mvDepth) * uPixelRatio, 1.2, 11.0);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vFlash; varying float mvDepth;',
        'void main(){',
        '  if(vFlash < 0.03) discard;',
        '  float d = length(gl_PointCoord - 0.5); if(d > 0.5) discard;',
        '  float halo = pow(max(0.0, 1.0 - d * 2.0), 1.35);',
        fogChunk,
        '  vec3 col = mix(vCol, uFogColor * 0.2, clamp(fogF * 0.35, 0.0, 0.45));',
        '  gl_FragColor = vec4(col, halo * clamp(vFlash * 1.15, 0.0, 0.95));',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    });

    return {
      staticMat: staticMat, glowMat: glowMat,
      darkWaterMat: darkWaterMat, waterMat: waterMat,
      streamMat: streamMat, rainMat: rainMat, orbitMat: orbitMat, windMat: windMat,
      auroraMat: auroraMat, lightningMat: lightningMat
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
    var gPos = [], gCol = [], gSize = [], gPulse = [];
    var dwPos = [], dwCol = [], dwPhase = [];
    var wPos = [], wCol = [], wPhase = [], wKind = [];
    var stPos = [], stCol = [], stVel = [], stSeed = [], stSpan = [];
    var wdPos = [], wdCol = [], wdAmp = [], wdPhase = [];
    var rnPos = [], rnCol = [], rnSeed = [], rnThresh = [];
    var obCenter = [], obTilt = [], obMacro = [], obCol = [], obRad = [], obSpd = [], obPh = [], obSz = [];
    var auPos = [], auCol = [], auAmp = [], auPhase = [], auSize = [];
    var ltPos = [], ltCol = [], ltPhase = [], ltSize = [];
    var zoneLanterns = [];
    var sSeed = 200 + realmIdx * 43;

    function addS(x, y, z, r, g, b, sz) { sPos.push(x, y, z); sCol.push(r, g, b); sSize.push(sz || 1.45); }
    function addG(x, y, z, r, g, b, sz, pulse) { gPos.push(x, y, z); gCol.push(r, g, b); gSize.push(sz || 2.0); gPulse.push(pulse || 0); }
    function addAu(x, y, z, r, g, b, amp, ph, sz) {
      auPos.push(x, y, z); auCol.push(r, g, b); auAmp.push(amp); auPhase.push(ph); auSize.push(sz || 8.5);
    }
    function addLt(x, y, z, r, g, b, ph, sz) {
      ltPos.push(x, y, z); ltCol.push(r, g, b); ltPhase.push(ph); ltSize.push(sz || 3.2);
    }
    function addDW(x, y, z, r, g, b, ph) { dwPos.push(x, y, z); dwCol.push(r, g, b); dwPhase.push(ph || 0); }
    function addW(x, y, z, r, g, b, ph, kind) { wPos.push(x, y, z); wCol.push(r, g, b); wPhase.push(ph || 0); wKind.push(kind || 0); }
    function addSt(x, y, z, vx, vy, vz, sp, r, g, b, seed) {
      stPos.push(x, y, z); stCol.push(r, g, b); stVel.push(vx, vy, vz); stSeed.push(seed); stSpan.push(sp);
    }
    function addWd(x, y, z, r, g, b, amp, ph) {
      wdPos.push(x, y, z); wdCol.push(r, g, b); wdAmp.push(amp); wdPhase.push(ph);
    }
    function addOrbPt(cxO, cyO, czO, tx, ty, tz, rad, spd, ph, r, g, b, sz, mRad, mSpd, mPh) {
      obCenter.push(cxO, cyO, czO); obTilt.push(tx, ty, tz);
      obMacro.push(mRad || 0, mSpd || 0, mPh || 0);
      obCol.push(r, g, b); obRad.push(rad); obSpd.push(spd); obPh.push(ph); obSz.push(sz || 2.0);
    }

    // Colossal real-life-scale mountain massif (full-width tapered occMat silhouette + pure pixel ridge points)
    function addMountainPeak(mx, yBase, mz, rx, height, rz, colBase, colPeak, count) {
      var peakOcc = new THREE.Mesh(new THREE.ConeGeometry(rx * 0.88, height * 0.90, 11), occMat);
      peakOcc.position.set(mx, yBase + height * 0.45, mz);
      if (peakOcc.scale && peakOcc.scale.set) peakOcc.scale.set(1, 1, rz / Math.max(1, rx));
      peakOcc.renderOrder = 0;
      group.add(peakOcc);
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
      var cliffOcc = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.56, rx * 0.86, Math.max(4, h * 0.88), 10), occMat);
      cliffOcc.position.set(x, yBase + h * 0.44, z);
      if (cliffOcc.scale && cliffOcc.scale.set) cliffOcc.scale.set(1, 1, rz / Math.max(1, rx));
      cliffOcc.renderOrder = 0;
      group.add(cliffOcc);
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
      if (occ) {
        var absH = Math.abs(h);
        var colOcc = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.4, rTop * 0.82), Math.max(0.5, rBot * 0.88), absH, 8), occMat);
        colOcc.position.set(x, yBase + h * 0.5, z);
        colOcc.renderOrder = 0;
        group.add(colOcc);
      }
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
      // Sleek tapered dark cylindrical occMat core + dense dark bark pixel points (crisp dark trunks in pure pixel theme!)
      var trunkOcc = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * sc, 1.38 * sc, trunkH, 7), occMat);
      trunkOcc.position.set(x + leanX * 0.5, yBase + trunkH * 0.5 - 1.0, z + leanZ * 0.5);
      trunkOcc.rotation.z = -Math.atan2(leanX, trunkH);
      trunkOcc.rotation.x = Math.atan2(leanZ, trunkH);
      trunkOcc.renderOrder = 0;
      group.add(trunkOcc);
      var trunkPts = sc >= 2.6 ? 240 : 170;
      for (var bt = 0; bt < trunkPts; bt++) {
        var uT = hash(sSeed, bt, 2);
        var aT = hash(sSeed, bt, 3) * Math.PI * 2;
        var rootFlare = uT < 0.14 ? (1 - uT / 0.14) * 2.2 * sc : 0;
        var rT = (1.65 * (1 - uT * 0.65) + rootFlare) * sc;
        var curve = Math.sin(uT * Math.PI) * 0.6;
        var bTone = 0.72 + 0.34 * Math.max(0, Math.cos(aT + 0.7));
        addS(
          x + leanX * uT + Math.cos(aT) * rT + curve,
          yBase - 1.2 + uT * trunkH,
          z + leanZ * uT + Math.sin(aT) * rT,
          0.24 * bTone, 0.16 * bTone, 0.10 * bTone, sc >= 2.6 ? 1.8 : 1.6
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
        // Real old-growth irregular evergreen bough clusters with deep inner shadow vs bright outer moonlight
        var isGiant = sc >= 2.6;
        var boughLevels = isGiant ? 9 : (sc >= 1.1 ? 7 : 4);
        for (var bl = 0; bl < boughLevels; bl++) {
          var uB = bl / (boughLevels - 1);
          var bY = yBase + (12 + uB * 22) * sc;
          var bSpread = (11.8 - uB * 7.5) * sc;
          var clusters = bl === boughLevels - 1 ? 2 : (isGiant ? 4 : 3);
          var nPts = isGiant ? 26 : (sc >= 1.1 ? 22 : 13);
          for (var cl = 0; cl < clusters; cl++) {
            var ca = (cl / clusters) * Math.PI * 2 + bl * 1.4 + hash(sSeed, bl * 9 + cl, 1) * 0.6;
            var distC = cl === 0 && bl > boughLevels - 2 ? 0.5 * sc : bSpread * (0.42 + hash(sSeed, bl * 9 + cl, 2) * 0.58);
            var cxB = x + leanX * (0.4 + uB * 0.6) + Math.cos(ca) * distC;
            var czB = z + leanZ * (0.4 + uB * 0.6) + Math.sin(ca) * distC;
            for (var np = 0; np < nPts; np++) {
              var na = hash(sSeed, bl * 100 + cl * 30 + np, 1) * Math.PI * 2;
              var radFrac = Math.pow(hash(sSeed, bl * 100 + cl * 30 + np, 2), 0.55);
              var nr = radFrac * (4.3 - uB * 1.6) * sc;
              var ny = (hash(sSeed, bl * 100 + cl * 30 + np, 3) - 0.5) * 3.5 * sc - nr * 0.26;
              var shN = 0.44 + uB * 0.26 + radFrac * 0.42;
              addS(cxB + Math.cos(na) * nr, bY + ny, czB + Math.sin(na) * nr, leafCol[0] * shN, leafCol[1] * shN, leafCol[2] * shN, isGiant ? 1.6 : 1.48);
            }
          }
        }
      }
      sSeed += 13;
    }

    function pondEdgeScale(ang, shoreSeed) {
      return 1.0 + 0.18 * Math.sin(ang * 3 + shoreSeed) + 0.11 * Math.cos(ang * 5 - shoreSeed * 0.7) + 0.06 * Math.sin(ang * 7 + 1.2);
    }

    function addPond(lx, ly, lz, rx, rz, darkCol, glintCol, basePts, ringCenters) {
      var shoreSeed = sSeed * 0.37;
      var densePts = Math.round(basePts * 1.65);
      for (var i = 0; i < densePts; i++) {
        var a = hash(sSeed, i * 2 + 1, 1) * Math.PI * 2;
        var r = Math.sqrt(hash(sSeed, i * 2 + 2, 2));
        var scEdge = pondEdgeScale(a, shoreSeed);
        var wx = lx + Math.cos(a) * r * rx * scEdge;
        var wz = lz + Math.sin(a) * r * rz * scEdge;
        var ph = hash(sSeed, i, 3) * 6.283;
        var edge = smooth((r - 0.68) / 0.32);
        addDW(
          wx, ly + 0.05, wz,
          darkCol[0] * (1 - edge * 0.16) + glintCol[0] * edge * 0.16,
          darkCol[1] * (1 - edge * 0.16) + glintCol[1] * edge * 0.16,
          darkCol[2] * (1 - edge * 0.16) + glintCol[2] * edge * 0.16,
          ph
        );
        if (i % 7 === 0 || (r > 0.91 && i % 3 === 0)) {
          addW(wx, ly + 0.18, wz, glintCol[0], glintCol[1], glintCol[2], ph, 0);
        }
      }
      // Sculpted organic earth & mossy granite shoreline bank cradling the pond (never a floating blue saucer!)
      var rimPts = Math.min(2400, Math.max(700, Math.round(basePts * 0.42)));
      for (var rb = 0; rb < rimPts; rb++) {
        var raR = hash(sSeed + 3, rb, 1) * Math.PI * 2;
        var rNormR = 0.96 + Math.pow(hash(sSeed + 3, rb, 2), 0.72) * 0.36;
        var scRim = pondEdgeScale(raR, shoreSeed);
        var bxR = lx + Math.cos(raR) * rNormR * rx * scRim;
        var bzR = lz + Math.sin(raR) * rNormR * rz * scRim;
        var slopeH = Math.sin(clamp((rNormR - 0.95) / 0.36, 0, 1) * Math.PI) * 3.8;
        var byR = ly - 0.4 + slopeH + (hash(sSeed + 3, rb, 3) - 0.5) * 1.1;
        var rockyR = rNormR < 1.12 && hash(sSeed + 3, rb, 4) < 0.55;
        var shR = 0.78 + hash(sSeed + 3, rb, 5) * 0.42;
        addS(bxR, byR, bzR, (rockyR ? 0.22 : 0.11) * shR, (rockyR ? 0.25 : 0.31) * shR, (rockyR ? 0.29 : 0.22) * shR, 1.52);
      }
      // Shoreline boulders & lakeside reeds along the organic rim
      var boulderCount = Math.min(18, Math.max(6, Math.round(basePts / 340)));
      for (var rk = 0; rk < boulderCount; rk++) {
        var baR = (rk / boulderCount) * Math.PI * 2 + hash(sSeed + 5, rk, 1) * 0.25;
        var scB = pondEdgeScale(baR, shoreSeed);
        var bRad = 5.5 + hash(sSeed + 5, rk, 2) * 9.0;
        var rxB = lx + Math.cos(baR) * rx * scB * 1.02;
        var rzB = lz + Math.sin(baR) * rz * scB * 1.02;
        if (Math.abs(rxB - pathX(rzB)) < 18) continue;
        for (var bp = 0; bp < 48; bp++) {
          var aB = hash(sSeed + 5, rk * 50 + bp, 3) * Math.PI * 2;
          var rB = Math.pow(hash(sSeed + 5, rk * 50 + bp, 4), 0.55) * bRad;
          var yB = ly - 0.8 + (1 - Math.pow(rB / bRad, 1.6)) * (3.5 + hash(sSeed + 5, rk, 5) * 4.5);
          var isMossB = yB > ly + 1.8;
          addS(rxB + Math.cos(aB) * rB, yB, rzB + Math.sin(aB) * rB, isMossB ? 0.12 : 0.24, isMossB ? 0.34 : 0.27, isMossB ? 0.22 : 0.30, 1.5);
        }
      }
      // Swaying underwater pondweed + submerged mossy stones + faint glowing pond-bed spores
      var kelpCount = Math.min(28, Math.max(8, Math.round(basePts / 260)));
      for (var kp = 0; kp < kelpCount; kp++) {
        var ka = hash(sSeed, kp, 5) * Math.PI * 2;
        var kr = 0.22 + hash(sSeed, kp, 6) * 0.62;
        var kSc = pondEdgeScale(ka, shoreSeed);
        var kx = lx + Math.cos(ka) * kr * rx * kSc;
        var kz = lz + Math.sin(ka) * kr * rz * kSc;
        var bedY = ly - (14 * (1 - kr * kr * 0.85) + 2);
        var kH = 5 + hash(sSeed, kp, 7) * 6;
        for (var ks = 0; ks < 6; ks++) {
          var ku = ks / 5;
          addWd(kx, bedY + ku * kH, kz, 0.07, 0.28 + ku * 0.12, 0.23, 0.38 * ku, kp + ks * 0.2);
        }
        if (kp % 3 === 0) addG(kx, bedY + kH * 0.72, kz, glintCol[0] * 0.7, glintCol[1] * 0.95, glintCol[2] * 0.9, 1.95, 1.0);
      }
      // Glowing floating aquatic lotus buds & shoreline water-blooms inside realm ponds (breathing pulse!)
      var bloomCount = Math.min(18, Math.max(6, Math.round(kelpCount * 0.65)));
      for (var blP = 0; blP < bloomCount; blP++) {
        var baP = hash(sSeed + 11, blP, 1) * Math.PI * 2;
        var brP = 0.25 + hash(sSeed + 11, blP, 2) * 0.64;
        var bSc = pondEdgeScale(baP, shoreSeed);
        var bxP = lx + Math.cos(baP) * brP * rx * bSc, bzP = lz + Math.sin(baP) * brP * rz * bSc;
        if (Math.abs(bxP - pathX(bzP)) < 16) continue;
        for (var lpP = 0; lpP < 12; lpP++) {
          var laP = hash(sSeed + 11, blP * 14 + lpP, 3) * Math.PI * 2;
          var lrP = Math.sqrt(hash(sSeed + 11, blP * 14 + lpP, 4)) * 3.8;
          addS(bxP + Math.cos(laP) * lrP, ly + 0.16, bzP + Math.sin(laP) * lrP, 0.14, 0.46, 0.28, 1.45);
        }
        addG(bxP, ly + 0.55, bzP, blP % 2 === 0 ? 0.42 : 0.96, blP % 2 === 0 ? 0.96 : 0.68, blP % 2 === 0 ? 0.84 : 0.86, 2.55, 1.0);
      }
      var stoneCount = Math.min(8, Math.max(3, Math.round(kelpCount / 3)));
      for (var st = 0; st < stoneCount; st++) {
        var saS = hash(sSeed + 7, st, 1) * Math.PI * 2;
        var srS = 0.25 + hash(sSeed + 7, st, 2) * 0.55;
        var sSc = pondEdgeScale(saS, shoreSeed);
        var sxS = lx + Math.cos(saS) * srS * rx * sSc, szS = lz + Math.sin(saS) * srS * rz * sSc;
        var syS = ly - (14 * (1 - srS * srS * 0.85) + 2);
        var sRad = 3.2 + hash(sSeed + 7, st, 3) * 4.5;
        for (var spS = 0; spS < 26; spS++) {
          var paS = hash(sSeed + 7, st * 30 + spS, 1) * Math.PI * 2;
          var prS = Math.pow(hash(sSeed + 7, st * 30 + spS, 2), 0.55) * sRad;
          addS(sxS + Math.cos(paS) * prS, syS + (1 - prS / sRad) * 2.4, szS + Math.sin(paS) * prS, 0.09, 0.20, 0.24, 1.45);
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

    // Deep continuous river with pure pixel water & flowing highlights + deep canyon banks
    function addContinuousRiver(localCenterFn, halfWidth, darkCol, flowCol, bankCol, zInOff, zOutOff, yDepth) {
      var rStart = z0 + (zInOff === undefined ? 0 : zInOff);
      var rEnd = z1 - (zOutOff === undefined ? 0 : zOutOff);
      var depthBelow = yDepth || 18.0;
      var riverX = function (z) {
        return localCenterFn ? localCenterFn(z) : pathX(z) - 64;
      };
      var rSpan = Math.max(80, rEnd - rStart);
      var steps = Math.max(108, Math.round(rSpan / 2.8));

      for (var iz = 0; iz < steps; iz++) {
        var uR = iz / (steps - 1);
        var z = rStart + uR * rSpan;
        var wNow = halfWidth;
        var rxC = riverX(z);
        var yLevel = dy - depthBelow;
        var samples = 18;
        for (var ix = 0; ix < samples; ix++) {
          var u = (ix / (samples - 1)) * 2 - 1 + (hash(sSeed, iz * 30 + ix, 1) - 0.5) * 0.14;
          var px = rxC + u * wNow;
          var pz = z + (hash(sSeed, iz * 30 + ix, 2) - 0.5) * 3.8;
          var ph = hash(sSeed, iz * 30 + ix, 3) * 6.283;
          addDW(px, yLevel + 0.06, pz, darkCol[0], darkCol[1], darkCol[2], ph);
          if (Math.abs(u) < 0.78 && (iz + ix) % 2 === 0) {
            addW(px, yLevel + 0.22, pz, flowCol[0], flowCol[1], flowCol[2], ph, 2);
          }
        }
        if (bankCol) {
          for (var side = -1; side <= 1; side += 2) {
            for (var bk = 0; bk < 5; bk++) {
              var bx = rxC + side * (wNow + 1.2 + bk * 3.4 + hash(sSeed, iz * 7 + side + bk, 4) * 2.2);
              addS(bx, yLevel + 0.3 + bk * (depthBelow * 0.22) + hash(sSeed, iz, 5) * 0.9, z, bankCol[0], bankCol[1], bankCol[2], 1.52);
            }
          }
        }
      }
      sSeed += 23;
      return riverX;
    }

    // Elevated pixel timber & stone bridge carrying the path cleanly OVER rivers & flooded basins (occMat deck occlusion!)
    function addRiverBridge(bz0, bz1, waterY, pierCount) {
      var bSpan = bz1 - bz0;
      var segs = Math.max(10, Math.round(bSpan / 22));
      for (var s = 0; s < segs; s++) {
        var zA = bz0 + (s / segs) * bSpan;
        var zB = bz0 + ((s + 1) / segs) * bSpan;
        var zM = (zA + zB) * 0.5;
        var deckOcc = new THREE.Mesh(new THREE.BoxGeometry(14.8, 1.8, (zB - zA) + 2.5), occMat);
        deckOcc.position.set(pathX(zM), walkDeckY(zM) - 1.05, zM);
        deckOcc.rotation.y = Math.atan2(pathX(zB) - pathX(zA), zB - zA);
        deckOcc.rotation.x = -Math.atan2(walkDeckY(zB) - walkDeckY(zA), zB - zA);
        deckOcc.renderOrder = 0;
        group.add(deckOcc);
      }
      // Stone bridgehead abutments at both ends + anchored piers into deep river bed
      var pCount = pierCount || 3;
      for (var pi = 0; pi < pCount; pi++) {
        var pz = bz0 + ((pi + 0.5) / pCount) * bSpan;
        var px = pathX(pz), py = walkDeckY(pz);
        for (var ps = -1; ps <= 1; ps += 2) {
          addColumn(px + ps * 7.4, waterY - 16, pz, 2.4, 1.8, (py - (waterY - 16)), [0.28, 0.30, 0.35], 110, true);
        }
      }
      for (var bz = bz0; bz <= bz1; bz += 1.4) {
        var bx = pathX(bz), by = walkDeckY(bz);
        for (var pk = -6; pk <= 6; pk++) {
          var sh = 0.85 + hash(sSeed, Math.round(bz) + pk, 1) * 0.25;
          addS(bx + pk * 1.12, by - 0.08, bz, 0.30 * sh, 0.21 * sh, 0.14 * sh, 1.45);
        }
        for (var sr = -1; sr <= 1; sr += 2) {
          addS(bx + sr * 7.4, by + 2.6, bz, 0.32, 0.22, 0.14, 1.48);
          if (Math.round(bz) % 14 === 0) {
            for (var hp = 0; hp <= 5; hp++) addS(bx + sr * 7.4, by + (hp / 5) * 2.6, bz, 0.26, 0.18, 0.12, 1.45);
          }
        }
      }
      sSeed += 17;
    }

    function addSpillwayCascade(cliffBackX, lipX, yTop, zCenter, width, yBot, waterCol, count) {
      var dir = lipX > cliffBackX ? 1 : -1;
      var len = Math.abs(lipX - cliffBackX);
      // Tall visible moonlit granite cliff face enclosing the waterfall wall so cascades never look like floating pipes
      addCliffMound(cliffBackX - dir * 24, yBot - 10, zCenter, len + 52, (yTop - yBot) + 46, width * 2.0 + 60, [0.22, 0.28, 0.36], [0.38, 0.48, 0.56], 2100);
      for (var s = 0; s < 300; s++) {
        var t = hash(sSeed, s, 1);
        var sx = cliffBackX + dir * t * len;
        var sz = zCenter + (hash(sSeed, s, 2) - 0.5) * (width + 6);
        if (Math.abs(sz - zCenter) > width * 0.48) {
          addS(sx, yTop + 1.4, sz, 0.28, 0.34, 0.40, 1.5);
        } else {
          addDW(sx, yTop + 0.2, sz, 0.05, 0.18, 0.28, hash(sSeed, s, 3) * 6.28);
          addW(sx, yTop + 0.4, sz, waterCol[0], waterCol[1], waterCol[2], hash(sSeed, s, 3) * 6.28, 0);
        }
      }
      var drop = yTop - yBot;
      for (var i = 0; i < count; i++) {
        var zOff = (hash(sSeed, i, 4) - 0.5) * width;
        var xJit = (hash(sSeed, i, 5) - 0.5) * 3.0;
        var archOut = 10.0 + hash(sSeed, i, 9) * 8.0;
        addSt(lipX + xJit, yTop, zCenter + zOff, dir * archOut, -drop, 0, 1.0, waterCol[0], waterCol[1], waterCol[2], hash(sSeed, i, 6));
      }
      for (var fm = 0; fm < 260; fm++) {
        var fa = hash(sSeed, fm, 7) * Math.PI * 2, fr = 2 + hash(sSeed, fm, 8) * width * 0.95;
        addW(lipX + dir * 11 + Math.cos(fa) * fr, yBot + 0.28, zCenter + Math.sin(fa) * fr, waterCol[0], waterCol[1], waterCol[2], fa, 1);
      }
      sSeed += 29;
    }

    function terrainFbm(x, z, pxC, dist) {
      var bank = smooth((dist - 16) / 62);
      var dxP = x - pxC;
      var fbm = (
        Math.sin(dxP * 0.0095 + Math.sin(z * 0.0072) * 1.9) * 28 +
        Math.cos(x * 0.013 - z * 0.0085) * 18 +
        Math.sin(x * 0.026 + z * 0.021) * 7.5 +
        14
      ) * bank;
      return fbm;
    }

    function addOrganicTerrain(colLow, colHigh, pointCount, riverFn, riverHalfW, basinY, pondKeepOut) {
      // Pure occMat terrain occluder underneath pixel hills (exact z0..z1 span so adjacent realms NEVER clip, tight -0.55 offset so hills NEVER leak stars!)
      var gxN = 84, gzN = 64;
      var tPos = [], tIdx = [];
      for (var izG = 0; izG <= gzN; izG++) {
        var gzT = z0 + (izG / gzN) * span;
        var pxC = pathX(gzT), pyC = walkDeckY(gzT);
        var seamEnv = smooth((gzT - z0) / 55) * smooth((z1 - gzT) / 55);
        for (var ixG = 0; ixG <= gxN; ixG++) {
          var uX = (ixG / gxN) * 2 - 1;
          var gxT = pxC + Math.sign(uX) * Math.pow(Math.abs(uX), 1.45) * 440;
          var distT = Math.abs(gxT - pxC);
          var fbm = terrainFbm(gxT, gzT, pxC, distT);
          var tyG = pyC - 3.3 + fbm;
          var rInf = riverFn ? riverFn(gzT) : null;
          var rActive = riverFn ? Math.abs(gxT - rInf) : 999;
          var rHW = riverHalfW || 28;
          if (rActive < rHW + 18) {
            var carveR = 1 - smooth((rActive - rHW * 0.65) / (rHW * 0.35 + 18));
            tyG = tyG * (1 - carveR) + (pyC - 34) * carveR;
          }
          if (pondKeepOut) {
            var pNorm = Math.hypot((gxT - pondKeepOut[0]) / pondKeepOut[2], (gzT - pondKeepOut[1]) / pondKeepOut[3]);
            if (pNorm < 1.25) {
              var carveP = 1 - smooth((pNorm - 0.85) / 0.40);
              tyG = Math.min(tyG, (typeof basinY === 'number' ? basinY : pyC - 10) - 10 * carveP);
            }
          }
          tPos.push(gxT, tyG, gzT);
        }
      }
      var rowLen = gxN + 1;
      for (var rIz = 0; rIz < gzN; rIz++) {
        for (var rIx = 0; rIx < gxN; rIx++) {
          var aI = rIz * rowLen + rIx, bI = aI + 1, cI = aI + rowLen, dI = cI + 1;
          tIdx.push(aI, cI, bI, bI, cI, dI);
        }
      }
      var tGeo = new THREE.BufferGeometry();
      tGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tPos), 3));
      if (tGeo.setIndex) tGeo.setIndex(tIdx);
      var tMesh = new THREE.Mesh(tGeo, occMat);
      tMesh.renderOrder = 0;
      group.add(tMesh);

      for (var i = 0; i < pointCount; i++) {
        var uZ = hash(sSeed, i * 3 + 1, 1);
        var z = z0 + uZ * span;
        var pxC2 = pathX(z);
        var side = (i % 2 === 0 ? -1 : 1);
        var dist = 4.5 + Math.pow(hash(sSeed, i * 3 + 2, 2), 1.32) * 332;
        var x = pxC2 + side * dist;
        if (riverFn && Math.abs(x - riverFn(z)) < (riverHalfW || 24) + 10) continue;
        if (pondKeepOut && Math.hypot((x - pondKeepOut[0]) / pondKeepOut[2], (z - pondKeepOut[1]) / pondKeepOut[3]) < 1.03) continue;
        var fbm2 = terrainFbm(x, z, pxC2, dist);
        var py = walkDeckY(z) - 2.8 + fbm2;
        var tH2 = clamp((py - (walkDeckY(z) - 4)) / 42, 0, 1);
        var sh = 0.8 + hash(sSeed, i * 3 + 3, 3) * 0.42;
        addS(
          x, py, z,
          (colLow[0] * (1 - tH2) + colHigh[0] * tH2) * sh,
          (colLow[1] * (1 - tH2) + colHigh[1] * tH2) * sh,
          (colLow[2] * (1 - tH2) + colHigh[2] * tH2) * sh,
          1.45 + tH2 * 0.35
        );
      }
      sSeed += 31;
    }

    // Persistent 1st Forest framing & living undergrowth + backdrop plants & glowing mushrooms across every outdoor Act!
    function addPersistentForest(riverFn, riverHalfW, pondKeepOut, treeTint) {
      var colLeaf = treeTint || [0.11, 0.38, 0.27];
      for (var ft = 0; ft < 48; ft++) {
        var fz = z0 + 16 + (ft / 47) * (span - 32);
        var fSide = ft % 2 === 0 ? -1 : 1;
        var lane = 32 + hash(sSeed, ft, 1) * 245;
        var fx = pathX(fz) + fSide * lane;
        var gRiv = riverInfoAt(fz, pathX);
        if (riverFn && Math.abs(fx - riverFn(fz)) < (riverHalfW || 26) + 22) continue;
        if (gRiv && Math.abs(fx - gRiv.x) < gRiv.halfW + 22) continue;
        if (pondKeepOut && Math.hypot((fx - pondKeepOut[0]) / (pondKeepOut[2] * 1.18), (fz - pondKeepOut[1]) / (pondKeepOut[3] * 1.18)) < 1.10) continue;
        var fY = walkDeckY(fz) - 2.6 + terrainFbm(fx, fz, pathX(fz), lane);
        var tierPick = hash(sSeed, ft, 14);
        var treeSc = tierPick < 0.25
          ? (0.48 + hash(sSeed, ft, 2) * 0.38)
          : (tierPick < 0.76
            ? (1.15 + hash(sSeed, ft, 2) * 0.85)
            : (2.75 + hash(sSeed, ft, 2) * 1.45));
        addTree(fx, fY, fz, treeSc, colLeaf, false);
        if (ft % 9 === 2 && treeSc >= 1.15) {
          var showH = 32 * treeSc;
          var showPal = ft % 2 === 0 ? [[0.98, 0.80, 0.42], [0.36, 0.94, 0.96]] : [[0.80, 0.48, 1.0], [0.38, 0.96, 0.82]];
          for (var ls = 0; ls < 12; ls++) {
            var lsAng = (ls / 12) * Math.PI * 2 + hash(sSeed, ft * 20 + ls, 15) * 0.4;
            var lsRad = (4.2 + hash(sSeed, ft * 20 + ls, 16) * 5.8) * treeSc;
            var lsX = fx + Math.cos(lsAng) * lsRad, lsZ = fz + Math.sin(lsAng) * lsRad;
            var lsTop = fY + showH * (0.48 + hash(sSeed, ft * 20 + ls, 17) * 0.36);
            var lsCol = showPal[ls % 2];
            for (var ld = 0; ld < 6; ld++) {
              var lu = ld / 5;
              addG(lsX, lsTop - lu * (6.5 + treeSc * 3.2), lsZ, lsCol[0], lsCol[1], lsCol[2], 2.8 - lu * 0.6, 1.0);
            }
          }
          zoneLanterns.push({ x: fx, y: fY + showH * 0.55, z: fz, rad: 95, r: showPal[0][0], g: showPal[0][1], b: showPal[0][2] });
        }
      }
      // Glowing forest-floor mushrooms & radially arching organic fern rosettes spread across BOTH trailside AND deep hillside backdrop!
      for (var gp = 0; gp < 175; gp++) {
        var gz = z0 + 14 + hash(sSeed, gp * 3 + 1, 3) * (span - 28);
        var gSide = gp % 2 === 0 ? -1 : 1;
        var isBackdrop = gp >= 90;
        var gDist = isBackdrop ? (65 + hash(sSeed, gp * 3 + 2, 4) * 185) : (12 + hash(sSeed, gp * 3 + 2, 4) * 65);
        var gx = pathX(gz) + gSide * gDist;
        var gRiv2 = riverInfoAt(gz, pathX);
        if (riverFn && Math.abs(gx - riverFn(gz)) < (riverHalfW || 24) + 12) continue;
        if (gRiv2 && Math.abs(gx - gRiv2.x) < gRiv2.halfW + 12) continue;
        if (pondKeepOut && Math.hypot((gx - pondKeepOut[0]) / pondKeepOut[2], (gz - pondKeepOut[1]) / pondKeepOut[3]) < 1.06) continue;
        var gy = walkDeckY(gz) - 2.6 + (Math.sin(gx * 0.008 + gz * 0.006) * 24 + Math.cos(gx * 0.017 - gz * 0.013) * 12 + 10) * smooth((gDist - 10) / 55);
        var huePick = hash(sSeed, gp, 5);
        var gc = huePick < 0.40 ? [0.38, 0.96, 0.78] : (huePick < 0.72 ? [0.98, 0.74, 0.42] : [0.72, 0.60, 1.0]);
        for (var fr = 0; fr < 5; fr++) {
          var fAng = (fr / 5) * Math.PI * 2 + hash(sSeed, gp * 13 + fr, 6) * 0.8;
          for (var segF = 1; segF <= 3; segF++) {
            var uF = segF / 3;
            var fRad = uF * (1.8 + hash(sSeed, gp * 13 + fr, 7) * 1.4);
            var fArcY = Math.sin(uF * Math.PI * 0.75) * 2.1;
            addWd(gx + Math.cos(fAng) * fRad, gy + fArcY, gz + Math.sin(fAng) * fRad, 0.13, 0.44 + uF * 0.08, 0.28, 0.25 * uF, gp + fr);
          }
        }
        for (var gm = 0; gm < 5; gm++) {
          var mAng = hash(sSeed, gp * 10 + gm, 9) * Math.PI * 2;
          var mRad = 0.35 + hash(sSeed, gp * 10 + gm, 10) * 1.9;
          var mH = 0.85 + hash(sSeed, gp * 10 + gm, 11) * 1.6;
          addS(gx + Math.cos(mAng) * mRad, gy + mH * 0.45, gz + Math.sin(mAng) * mRad, 0.76, 0.74, 0.68, 1.2);
          addG(gx + Math.cos(mAng) * mRad, gy + mH, gz + Math.sin(mAng) * mRad, gc[0], gc[1], gc[2], 2.6, 1.0);
        }
      }
      sSeed += 41;
    }

    // Distant multi-depth Northern Lights curtains high in the sky with layered altitude & horizon distance!
    function addAuroraCurtains(intensity) {
      if (intensity <= 0.02) return;
      var ribbons = Math.max(3, Math.round(3 + intensity * 2));
      var colsPerRibbon = Math.round(90 + intensity * 70);
      var rowsPerCol = Math.round(14 + intensity * 10);
      for (var ac = 0; ac < ribbons; ac++) {
        var depthLayer = ac / Math.max(1, ribbons - 1);
        var sideSign = ac % 2 === 0 ? -1 : 1;
        var cOff = sideSign * (135 + depthLayer * 290) + (ac - (ribbons - 1) * 0.5) * 65;
        var zPush = 90 + depthLayer * 460;
        var altBase = dy + 142 + depthLayer * 145 + (1 - intensity) * 24;
        var tall = 98 + depthLayer * 92 + intensity * 64;
        var distFade = 1.0 - depthLayer * 0.34;
        for (var col = 0; col < colsPerRibbon; col++) {
          var uZ = (col + 0.5) / colsPerRibbon;
          var az = z0 + zPush + uZ * (span + depthLayer * 220);
          var fold = Math.sin(az * (0.0068 - depthLayer * 0.0022) + ac * 1.45) * (120 + depthLayer * 110 + intensity * 60) + Math.cos(az * 0.014 - ac * 0.9) * (38 + depthLayer * 24);
          var baseX = pathX(Math.min(az, z1)) + cOff + fold;
          var baseY = altBase + Math.cos(az * 0.009 + ac) * (16 + depthLayer * 14);
          var colShade = 0.65 + 0.35 * Math.sin(uZ * 18.0 + ac * 2.3);
          var endEnv = Math.sin(uZ * Math.PI);
          for (var row = 0; row < rowsPerCol; row++) {
            var uH = row / (rowsPerCol - 1);
            var hCurve = Math.pow(uH, 1.15);
            var ax = baseX + Math.sin(uH * 2.8 + uZ * 11.0 + ac) * (10.0 + depthLayer * 8.0);
            var ay = baseY + hCurve * tall;
            var vertEnv = Math.sin(Math.pow(uH, 0.65) * Math.PI);
            var bri = (0.38 + 0.62 * vertEnv) * endEnv * colShade * distFade * (0.55 + 0.45 * intensity);
            var rCol, gCol, bCol;
            if (uH < 0.28) {
              var bT = uH / 0.28;
              rCol = (0.10 + 0.08 * bT) * bri * 1.25;
              gCol = (1.00 - 0.08 * bT) * bri * 1.25;
              bCol = (0.48 + 0.34 * bT) * bri * 1.25;
            } else if (uH < 0.68) {
              var mT = (uH - 0.28) / 0.40;
              rCol = (0.18 + 0.40 * mT) * bri;
              gCol = (0.92 - 0.38 * mT) * bri;
              bCol = (0.82 + 0.16 * mT) * bri;
            } else {
              var tT = (uH - 0.68) / 0.32;
              rCol = (0.58 + 0.34 * tT) * bri * 0.85;
              gCol = (0.54 - 0.34 * tT) * bri * 0.85;
              bCol = (0.98 - 0.12 * tT) * bri * 0.85;
            }
            addAu(ax, ay, az, rCol, gCol, bCol, (8.0 + depthLayer * 6.5) * (0.45 + 0.55 * intensity), uZ * 9.5 + ac * 1.35, 8.2 + depthLayer * 3.8 + (1 - uH) * 4.5);
          }
          if (col % 4 === 0 && depthLayer < 0.6) {
            addG(baseX, baseY + tall * 0.14, az, 0.18 * endEnv * distFade, 0.94 * endEnv * distFade, 0.64 * endEnv * distFade, 3.8 * (0.5 + 0.5 * intensity), 1.0);
          }
        }
      }
      sSeed += 47;
    }

    // Dramatic branching sky-lightning bolts + sheet-lightning cloud flashes overhead!
    function addSkyLightning(boltCount, boltColor) {
      var colB = boltColor || [0.76, 0.88, 1.0];
      for (var bi = 0; bi < boltCount; bi++) {
        var bz = z0 + 60 + ((bi + 0.5) / boltCount) * (span - 120);
        var bSide = bi % 2 === 0 ? -1 : 1;
        var bx = pathX(bz) + bSide * (120 + hash(sSeed + 71, bi, 1) * 190);
        var byTop = dy + 235 + hash(sSeed + 71, bi, 2) * 85;
        var byBot = dy + 92 + hash(sSeed + 71, bi, 3) * 45;
        var phB = hash(sSeed + 71, bi, 4) * 6.283;
        var segs = 38;
        var curX = bx, curZ = bz;
        for (var bs = 0; bs <= segs; bs++) {
          var bu = bs / segs;
          var by = byTop * (1 - bu) + byBot * bu;
          curX += (hash(sSeed + 71, bi * 60 + bs, 5) - 0.5) * 18;
          curZ += (hash(sSeed + 71, bi * 60 + bs, 6) - 0.5) * 14;
          addLt(curX, by, curZ, colB[0], colB[1], colB[2], phB, 4.2 - bu * 1.4);
          if (bs > 6 && bs < 28 && bs % 7 === 0) {
            var brX = curX, brY = by, brZ = curZ;
            var dirBr = (bs % 14 === 0 ? 1 : -1) * 9.5;
            for (var bk = 1; bk <= 12; bk++) {
              brX += dirBr + (hash(sSeed + 71, bi * 100 + bs + bk, 7) - 0.5) * 8;
              brY -= 6.5;
              brZ += (hash(sSeed + 71, bi * 100 + bs + bk, 8) - 0.5) * 8;
              addLt(brX, brY, brZ, colB[0] * 0.9, colB[1] * 0.9, colB[2], phB, 2.8);
            }
          }
        }
        // Sheet-lightning cloud flash halo around top of bolt
        for (var cl = 0; cl < 18; cl++) {
          addLt(bx + (hash(sSeed + 71, bi * 30 + cl, 9) - 0.5) * 95, byTop + (hash(sSeed + 71, bi * 30 + cl, 10) - 0.5) * 28, bz + (hash(sSeed + 71, bi * 30 + cl, 11) - 0.5) * 75, colB[0] * 0.6, colB[1] * 0.72, colB[2], phB, 9.5);
        }
      }
      sSeed += 53;
    }

    // High overhead POI lantern + real dynamic point light casting warm glow across ground, trees & water!
    function addFantasyLantern(lx, ly, lz, glowCol) {
      var dir = lx > pathX(lz) ? -1 : 1;
      for (var p = 0; p < 58; p++) {
        var u = p / 57;
        var archX = Math.pow(u, 1.85) * 9.0 * dir;
        addS(lx + archX, ly + u * 44.0 + Math.sin(u * Math.PI) * 2.0, lz, 0.28, 0.20, 0.14, 1.65);
      }
      var tipX = lx + 9.0 * dir, tipY = ly + 40.5;
      addS(tipX, tipY + 2.6, lz, 0.32, 0.28, 0.24, 1.5);
      for (var h = 0; h < 36; h++) {
        var ang = hash(sSeed, h, 1) * Math.PI * 2, rad = hash(sSeed, h, 2) * 2.8;
        addG(tipX + Math.cos(ang) * rad, tipY + (hash(sSeed, h, 3) - 0.5) * 3.4, lz + Math.sin(ang) * rad, glowCol[0], glowCol[1], glowCol[2], 6.0);
      }
      for (var ha = 0; ha < 16; ha++) {
        var hAng = hash(sSeed, ha + 90, 1) * Math.PI * 2, hRad = 4.0 + hash(sSeed, ha + 90, 2) * 14.0;
        addG(tipX + Math.cos(hAng) * hRad, ly + 4 + hash(sSeed, ha + 90, 3) * 26.0, lz + Math.sin(hAng) * hRad, glowCol[0] * 0.72, glowCol[1] * 0.65, glowCol[2] * 0.45, 3.0, 1.0);
      }
      zoneLanterns.push({ x: tipX, y: ly + 14.0, z: lz, rad: 82, r: glowCol[0], g: glowCol[1], b: glowCol[2] });
    }

    // Pure pixel walkway / boardwalk / stone trail seamlessly connecting every realm and bridge!
    function addNaturalPath(kind, pathCol, accentCol) {
      var steps = 520;
      for (var i = 0; i < steps; i++) {
        var z = z0 + (i / (steps - 1)) * span;
        var px = pathX(z), py = walkDeckY(z);
        if (kind === 'boardwalk') {
          var halfW2 = 6.6;
          for (var b = 0; b < 9; b++) {
            var u = (b / 8) * 2 - 1 + (hash(sSeed, i * 9 + b, 1) - 0.5) * 0.12;
            var shP = 0.85 + hash(sSeed, i * 9 + b, 2) * 0.26;
            addS(px + u * halfW2, py - 0.04, z + (hash(sSeed, i * 9 + b, 3) - 0.5) * 0.9, pathCol[0] * shP, pathCol[1] * shP, pathCol[2] * shP, 1.4);
          }
        } else {
          for (var t = 0; t < 9; t++) {
            var spread = (hash(sSeed, i * 11 + t, 1) - 0.5) * 14.5;
            var jitterZ = (hash(sSeed, i * 11 + t, 2) - 0.5) * 1.4;
            var edgeFade = 1 - Math.abs(spread) / 15.0;
            addS(px + spread, py - 0.06, z + jitterZ, pathCol[0] * edgeFade, pathCol[1] * edgeFade, pathCol[2] * edgeFade, 1.42);
          }
        }
      }
      sSeed += 37;
    }

    // ==================== ALL 15 MONUMENTAL REALMS ====================

    if (realmIdx === 0) {
      // 04 // MOON-WILLOW LAKE (dry lakeside boardwalk beside an organic cliff-rimmed mirror lake)
      addBackdropRange([0.10, 0.16, 0.22], [0.30, 0.38, 0.48], 380);
      addNaturalPath('boardwalk', [0.26, 0.20, 0.15], [0.98, 0.80, 0.46]);
      addPond(cx + 150, dy - 4.2, zMid, 122, 245, [0.04, 0.10, 0.16], [0.58, 0.85, 0.96], 6200, [[cx + 125, zMid - 50], [cx + 105, zMid + 75]]);
      addOrganicTerrain([0.08, 0.18, 0.16], [0.16, 0.28, 0.26], 6400, null, 0, dy - 4.2, [cx + 150, zMid, 128, 252]);
      addCliffMound(cx - 120, dy - 8, zMid - 90, 72, 185, 165, [0.20, 0.26, 0.34], [0.36, 0.44, 0.52], 3400);
      addCliffMound(cx + 255, dy - 8, zMid + 60, 68, 195, 165, [0.20, 0.26, 0.34], [0.36, 0.44, 0.52], 3400);
      for (var w = 0; w < 14; w++) {
        var side0 = w % 2 === 0 ? -1 : 1;
        var wz0 = z0 + 50 + w * 54, wx0 = pathX(wz0) + side0 * (46 + hash(sSeed, w, 1) * 55);
        var riv0 = riverInfoAt(wz0, pathX);
        if (riv0 && Math.abs(wx0 - riv0.x) < riv0.halfW + 22) continue;
        if (Math.hypot((wx0 - (cx + 150)) / 132, (wz0 - zMid) / 258) < 1.22) continue;
        addTree(wx0, dy - 2.4, wz0, 1.35, [0.20, 0.52, 0.44], true);
      }
      addPersistentForest(null, 0, [cx + 150, zMid, 132, 258], [0.12, 0.40, 0.30]);
      addFantasyLantern(pathX(zMid) - 18, dy - 2, zMid, [0.98, 0.80, 0.46]);
      zoneLanterns.push({ x: cx + 150, y: dy + 18, z: zMid, rad: 160, r: 0.62, g: 0.84, b: 1.0 });
    } else if (realmIdx === 1) {
      // 05 // TWIN FALLS GORGE (visible moonlit cliffs -> twin waterfalls -> plunge pond -> deep continuous outflow river UNDER raised bridge!)
      addBackdropRange([0.12, 0.17, 0.22], [0.30, 0.40, 0.48], 430);
      var plungeZ = z0 + 280;
      var bridgeZ0 = z0 + 440, bridgeZ1 = z0 + 740;
      var r1 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) - 82);
      }, 34, [0.02, 0.08, 0.14], [0.48, 0.86, 0.96], [0.18, 0.25, 0.24], 260, -28, 18.0);
      addNaturalPath('trail', [0.20, 0.22, 0.24], [0.55, 0.86, 0.98]);
      addRiverBridge(bridgeZ0, bridgeZ1, dy - 18.0, 3);
      addPond(pathX(plungeZ) - 82, dy - 18.0, plungeZ, 68, 108, [0.02, 0.09, 0.15], [0.58, 0.92, 0.98], 4600, [[pathX(plungeZ) - 82, plungeZ - 24], [pathX(plungeZ) - 76, plungeZ + 32]]);
      addOrganicTerrain([0.10, 0.16, 0.20], [0.22, 0.30, 0.34], 6600, r1, 38, dy - 18.0, [pathX(plungeZ) - 82, plungeZ, 74, 114]);
      addCliffMound(pathX(plungeZ) - 162, dy - 20, plungeZ - 28, 66, 175, 118, [0.22, 0.28, 0.36], [0.38, 0.48, 0.56], 3400);
      addCliffMound(pathX(plungeZ) - 152, dy - 20, plungeZ + 62, 58, 150, 96, [0.22, 0.28, 0.36], [0.36, 0.46, 0.54], 2800);
      addCliffMound(pathX(zMid + 20) + 185, dy - 12, zMid + 20, 68, 145, 130, [0.18, 0.24, 0.32], [0.34, 0.42, 0.48], 2600);
      addFantasyLantern(pathX(z0 + 180) + 16, walkDeckY(z0 + 180) - 2, z0 + 180, [0.62, 0.90, 1.0]);
      addFantasyLantern(pathX(bridgeZ0 - 20) - 16, walkDeckY(bridgeZ0 - 20) - 2, bridgeZ0 - 20, [0.98, 0.80, 0.48]);
      addSpillwayCascade(pathX(plungeZ) - 140, pathX(plungeZ) - 96, dy + 84, plungeZ - 26, 20, dy - 18.0, [0.62, 0.90, 1.0], 1300);
      addSpillwayCascade(pathX(plungeZ) - 132, pathX(plungeZ) - 92, dy + 66, plungeZ + 34, 16, dy - 18.0, [0.58, 0.88, 0.98], 1100);
      zoneLanterns.push({ x: pathX(plungeZ) - 82, y: dy + 12, z: plungeZ, rad: 150, r: 0.44, g: 0.88, b: 0.96 });
      addPersistentForest(r1, 38, [pathX(plungeZ) - 82, plungeZ, 78, 115], [0.11, 0.36, 0.28]);
      addAuroraCurtains(0.28);
    } else if (realmIdx === 2) {
      // 06 // BIOLUMINESCENT REED RIVER (continuous deep valley river seamlessly flowing from Realm 1 UNDER a raised timber bridge into Realm 3!)
      addBackdropRange([0.08, 0.14, 0.16], [0.22, 0.34, 0.38], 350);
      var r2 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) + 76);
      }, 36, [0.02, 0.08, 0.12], [0.36, 0.92, 0.82], [0.12, 0.28, 0.22], -28, -28, 18.0);
      addNaturalPath('boardwalk', [0.20, 0.26, 0.22], [0.42, 0.95, 0.82]);
      addRiverBridge(z0 + 240, z0 + 680, dy - 18.0, 4);
      addPond(cx - 115, dy - 18.0, zMid + 160, 60, 88, [0.02, 0.08, 0.11], [0.38, 0.92, 0.82], 2600, [[cx - 108, zMid + 160]]);
      zoneLanterns.push({ x: cx - 115, y: dy + 12, z: zMid + 160, rad: 140, r: 0.36, g: 0.92, b: 0.82 });
      addOrganicTerrain([0.06, 0.16, 0.14], [0.12, 0.28, 0.22], 5800, r2, 40, dy - 18.0, [cx - 115, zMid + 160, 66, 94]);
      addPersistentForest(r2, 40, [cx - 115, zMid + 160, 68, 95], [0.10, 0.42, 0.32]);
      for (var rd = 0; rd < 620; rd++) {
        var rz2 = z0 + hash(sSeed, rd, 1) * span, rs = rd % 2 === 0 ? -1 : 1;
        var rx2 = r2(rz2) + rs * (37 + hash(sSeed, rd, 2) * 18);
        if (Math.abs(rx2 - pathX(rz2)) < 16) continue;
        var rh = 9 + hash(sSeed, rd, 3) * 10;
        for (var rk = 0; rk < 7; rk++) {
          var u = rk / 6;
          addWd(rx2, dy - 17.6 + u * rh, rz2, 0.16 + 0.22 * u, 0.56 + 0.36 * u, 0.45 + 0.35 * u, 0.7 * u, rd * 0.4);
        }
        addG(rx2, dy - 17.6 + rh, rz2, 0.36, 0.96, 0.82, 2.4, 1.0);
      }
      addAuroraCurtains(0.55);
    } else if (realmIdx === 3) {
      // 07 // AURORA MARSH (continuous river from Reed River emptying smoothly into a sweeping Aurora Marsh Lagoon!)
      addBackdropRange([0.08, 0.14, 0.18], [0.24, 0.40, 0.38], 390);
      var r3 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) + 80);
      }, 42, [0.02, 0.08, 0.12], [0.36, 0.88, 0.72], [0.12, 0.24, 0.18], -28, 220, 18.0);
      addNaturalPath('boardwalk', [0.22, 0.24, 0.26], [0.46, 0.96, 0.76]);
      addRiverBridge(z0 + 110, z0 + 580, dy - 18.0, 4);
      addPond(cx + 96, dy - 18.0, zMid + 60, 128, 240, [0.03, 0.09, 0.12], [0.36, 0.86, 0.68], 5600, [[cx + 96, zMid + 60]]);
      zoneLanterns.push({ x: cx + 96, y: dy + 16, z: zMid + 60, rad: 145, r: 0.34, g: 0.92, b: 0.70 });
      addOrganicTerrain([0.07, 0.16, 0.14], [0.12, 0.24, 0.22], 5800, r3, 44, dy - 18.0, [cx + 96, zMid + 60, 134, 246]);
      for (var t3 = 0; t3 < 12; t3++) {
        var tz3 = z0 + 50 + t3 * 65, tx3 = pathX(tz3) + (t3 % 2 === 0 ? -74 : 78);
        var riv3 = riverInfoAt(tz3, pathX);
        if (riv3 && Math.abs(tx3 - riv3.x) < riv3.halfW + 22) continue;
        if (Math.hypot((tx3 - (cx + 96)) / 136, (tz3 - (zMid + 60)) / 248) < 1.22) continue;
        addTree(tx3, dy - 2.2, tz3, 1.3, [0.12, 0.30, 0.26], false);
      }
      addPersistentForest(r3, 44, [cx + 96, zMid + 60, 136, 248], [0.11, 0.34, 0.26]);
      addAuroraCurtains(0.88);
    } else if (realmIdx === 4) {
      // 08 // SKY-ARCH FALLS & BIOLUMINESCENT GORGE (deep 18u canyon river UNDER elevated sky-bridge, flowing continuously into Realm 5!)
      addBackdropRange([0.12, 0.22, 0.28], [0.36, 0.54, 0.58], 560);
      var r6 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : pathX(z);
      }, 42, [0.02, 0.09, 0.17], [0.42, 0.96, 0.92], [0.18, 0.32, 0.34], -16, -28, 18.0);
      addNaturalPath('boardwalk', [0.24, 0.30, 0.34], [0.42, 0.98, 0.92]);
      addRiverBridge(z0 + 80, z1 - 80, dy - 18.0, 6);
      addPond(cx, dy - 18.0, zMid, 125, 205, [0.02, 0.09, 0.17], [0.44, 0.98, 0.94], 5400, [[cx - 72, zMid - 30], [cx + 72, zMid + 40]]);
      addOrganicTerrain([0.09, 0.18, 0.22], [0.20, 0.34, 0.38], 5200, r6, 46, dy - 18.0, [cx, zMid, 130, 210]);
      addMountainPeak(pathX(zMid - 30) - 220, dy - 24, zMid - 30, 120, 420, 185, [0.18, 0.28, 0.34], [0.36, 0.52, 0.58], 4000);
      addMountainPeak(pathX(zMid + 40) + 225, dy - 24, zMid + 40, 120, 440, 185, [0.18, 0.28, 0.34], [0.36, 0.52, 0.58], 4000);
      addSpillwayCascade(cx - 126, cx - 84, dy + 106, zMid - 30, 24, dy - 18.0, [0.48, 0.98, 0.96], 1300);
      addSpillwayCascade(cx + 128, cx + 86, dy + 112, zMid + 40, 24, dy - 18.0, [0.48, 0.98, 0.96], 1300);
      zoneLanterns.push({ x: cx - 84, y: dy + 16, z: zMid - 30, rad: 155, r: 0.44, g: 0.96, b: 0.94 });
      zoneLanterns.push({ x: cx + 86, y: dy + 16, z: zMid + 40, rad: 155, r: 0.44, g: 0.96, b: 0.94 });
      for (var bv = 0; bv < 420; bv++) {
        var sideB = bv % 2 === 0 ? -1 : 1;
        var bzB = z0 + 60 + hash(sSeed, bv, 1) * (span - 120);
        var bxB = pathX(bzB) + sideB * (88 + hash(sSeed, bv, 2) * 58);
        var byB = dy + hash(sSeed, bv, 3) * 145;
        addG(bxB, byB, bzB, bv % 3 === 0 ? 0.34 : 0.46, 0.98, bv % 3 === 0 ? 0.78 : 0.96, 2.5);
      }
      addPersistentForest(r6, 48, [cx, zMid, 135, 215], [0.10, 0.40, 0.34]);
      addAuroraCurtains(1.00);
      addSkyLightning(4, [0.48, 0.96, 0.96]);
    } else if (realmIdx === 5) {
      // 09 // BANYAN ROOT CROSSING (continuous deep river seamlessly sweeping UNDER a raised banyan-root bridge into an estuary basin!)
      addBackdropRange([0.07, 0.14, 0.12], [0.18, 0.30, 0.26], 340);
      var r8 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) - 58);
      }, 38, [0.02, 0.08, 0.09], [0.32, 0.72, 0.56], [0.12, 0.24, 0.16], -28, 60, 18.0);
      addNaturalPath('boardwalk', [0.24, 0.20, 0.14], [0.52, 0.92, 0.68]);
      addRiverBridge(z0 + 140, z0 + 640, dy - 18.0, 5);
      addPond(pathX(z1 - 110) + 60, dy - 18.0, z1 - 110, 76, 110, [0.02, 0.08, 0.09], [0.32, 0.72, 0.56], 2400, [[pathX(z1 - 110) + 60, z1 - 110]]);
      addOrganicTerrain([0.06, 0.15, 0.12], [0.12, 0.24, 0.18], 5600, r8, 42, dy - 18.0, [pathX(z1 - 110) + 60, z1 - 110, 82, 116]);
      for (var bt = 0; bt < 16; bt++) {
        var bz8 = z0 + 45 + bt * 48, side8 = bt % 2 === 0 ? -1 : 1;
        var bx8 = pathX(bz8) + side8 * (56 + hash(sSeed, bt, 1) * 40);
        var riv8 = riverInfoAt(bz8, pathX);
        if (riv8 && Math.abs(bx8 - riv8.x) < riv8.halfW + 18) continue;
        addColumn(bx8, dy - 16, bz8, 4.6, 2.8, 54, [0.26, 0.19, 0.14], 190, true);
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
      zoneLanterns.push({ x: cx, y: dy + 22, z: zMid, rad: 145, r: 0.46, g: 0.90, b: 0.58 });
      addAuroraCurtains(0.76);
    } else if (realmIdx === 6) {
      // 10 // HOT SPRING TERRACES (distinct steaming mineral pools beside dry rocky trail)
      addBackdropRange([0.12, 0.12, 0.16], [0.28, 0.24, 0.30], 390);
      addNaturalPath('trail', [0.24, 0.22, 0.22], [0.98, 0.72, 0.46]);
      addOrganicTerrain([0.14, 0.14, 0.16], [0.26, 0.22, 0.24], 5600, null, 0, dy - 3.6);
      var poolSpecs = [[-76, z0 + 210, 36], [76, z0 + 320, 40], [-78, z0 + 480, 42], [78, z0 + 610, 38]];
      for (var ps = 0; ps < poolSpecs.length; ps++) {
        var sp = poolSpecs[ps], px9 = pathX(sp[1]) + sp[0], pz9 = sp[1], pr9 = sp[2], py9 = walkDeckY(sp[1]) - 3.6 + ps * 0.4;
        var rimSeed9 = sSeed * 0.37;
        addPond(px9, py9, pz9, pr9, pr9 * 0.85, [0.06, 0.16, 0.22], [0.48, 0.94, 0.98], 1250, [[px9, pz9]]);
        for (var rm9 = 0; rm9 < 42; rm9++) {
          var aRm9 = (rm9 / 42) * Math.PI * 2;
          var rSc9 = pondEdgeScale(aRm9, rimSeed9);
          addG(px9 + Math.cos(aRm9) * (pr9 * rSc9 + 1.5), py9 + 0.65, pz9 + Math.sin(aRm9) * (pr9 * 0.85 * rSc9 + 1.5), 0.96, 0.72, 0.42, 2.2, 1.0);
        }
        for (var sm = 0; sm < 80; sm++) {
          var sa = hash(sSeed, ps * 100 + sm, 1) * Math.PI * 2, sr = hash(sSeed, ps * 100 + sm, 2) * pr9 * 0.65;
          addSt(px9 + Math.cos(sa) * sr, py9 + 0.5, pz9 + Math.sin(sa) * sr, 0, 11, 0, 1.0, 0.72, 0.82, 0.92, hash(sSeed, sm, 5));
        }
      }
      var bx9 = cx + 58, bz9 = zMid + 20, by9 = walkDeckY(bz9);
      addCliffMound(bx9, by9 - 10, bz9, 30, 8.8, 34, [0.22, 0.24, 0.28], [0.32, 0.34, 0.38], 520);
      for (var cp = 0; cp < 4; cp++) {
        var ox = cp < 2 ? -16 : 16, oz = cp % 2 === 0 ? -20 : 20;
        addColumn(bx9 + ox, by9 - 4, bz9 + oz, 1.0, 0.8, 26, [0.34, 0.22, 0.14], 75, true);
        addG(bx9 + ox, by9 + 17, bz9 + oz, 0.98, 0.78, 0.44, 2.6);
        zoneLanterns.push({ x: bx9 + ox, y: by9 + 12, z: bz9 + oz, rad: 48, r: 0.98, g: 0.76, b: 0.42 });
      }
      for (var rf = 0; rf < 620; rf++) {
        var u9 = (hash(sSeed, rf, 1) - 0.5) * 2, v9 = (hash(sSeed, rf, 2) - 0.5) * 2;
        var peak9 = 1 - Math.max(Math.abs(u9), Math.abs(v9)), eaveLift = Math.pow(Math.max(Math.abs(u9), Math.abs(v9)), 3) * 4.5;
        addS(bx9 + u9 * 26, by9 + 20 + peak9 * 14 + eaveLift, bz9 + v9 * 30, 0.36, 0.24, 0.18, 1.45);
      }
      addFantasyLantern(bx9 - 18, by9 - 2, bz9, [0.98, 0.76, 0.42]);
      zoneLanterns.push({ x: bx9, y: by9 + 14, z: bz9, rad: 135, r: 0.98, g: 0.74, b: 0.40 });
      addFantasyLantern(pathX(z0 + 210) + 18, walkDeckY(z0 + 210) - 2, z0 + 210, [0.98, 0.76, 0.42]);
      addPersistentForest(null, 0, [cx + 58, zMid + 20, 95, 95], [0.14, 0.34, 0.26]);
      addAuroraCurtains(0.62);
    } else if (realmIdx === 7) {
      // 11 // SUNKEN BELL-TOWER FORD (elevated stone bridge spanning high over the sunken cloister lake; tower rooted to lakebed!)
      addBackdropRange([0.08, 0.12, 0.18], [0.24, 0.30, 0.40], 390);
      addNaturalPath('boardwalk', [0.22, 0.24, 0.28], [0.96, 0.80, 0.46]);
      addRiverBridge(z0 + 80, z1 - 80, dy - 6.5, 5);
      addPond(cx, dy - 6.5, zMid, 210, 295, [0.03, 0.07, 0.14], [0.76, 0.84, 0.96], 5800, [[cx + 56, zMid]]);
      addOrganicTerrain([0.08, 0.12, 0.18], [0.16, 0.20, 0.28], 4200, null, 0, dy - 6.5, [cx, zMid, 215, 300]);
      var bx11 = cx + 56, bz11 = zMid;
      // Stepped submerged stone foundation & solid cylindrical dark slate belfry shaft rooted deep into lakebed (never floats!)
      addCliffMound(bx11, dy - 18, bz11, 24, 14, 24, [0.18, 0.22, 0.28], [0.30, 0.34, 0.42], 620);
      var belfryOcc = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 14.5, 94, 8), occMat);
      belfryOcc.position.set(bx11, dy + 29, bz11);
      belfryOcc.renderOrder = 0;
      group.add(belfryOcc);
      var offsets = [[-12, -12], [12, -12], [-12, 12], [12, 12]];
      for (var oc = 0; oc < 4; oc++) addColumn(bx11 + offsets[oc][0], dy - 16, bz11 + offsets[oc][1], 3.2, 2.2, 90, [0.34, 0.38, 0.46], 250, true);
      // Glowing amethyst crystal spire replacing the slate cone (occMat hex shard + purple facets + breathing glow)
      var spireOcc = new THREE.Mesh(new THREE.ConeGeometry(15.5, 52, 6), occMat);
      spireOcc.position.set(bx11, dy + 98, bz11);
      spireOcc.renderOrder = 0;
      group.add(spireOcc);
      for (var sp11 = 0; sp11 < 640; sp11++) {
        var u11 = hash(sSeed, sp11, 1), a11 = hash(sSeed, sp11, 2) * Math.PI * 2;
        var hexA = Math.floor(a11 / (Math.PI / 3)) * (Math.PI / 3) + Math.PI / 6;
        var r11 = (1 - u11) * 15.8;
        var sx11 = bx11 + Math.cos(a11) * r11 * 0.92 + Math.cos(hexA) * r11 * 0.10;
        var sz11 = bz11 + Math.sin(a11) * r11 * 0.92 + Math.sin(hexA) * r11 * 0.10;
        var sy11 = dy + 72 + u11 * 52;
        addS(sx11, sy11, sz11, 0.56 + u11 * 0.26, 0.22 + u11 * 0.24, 0.92 + u11 * 0.08, 1.55);
      }
      for (var sg11 = 0; sg11 < 150; sg11++) {
        var gu11 = hash(sSeed + 17, sg11, 1), ga11 = hash(sSeed + 17, sg11, 2) * Math.PI * 2;
        var gr11 = (1 - gu11) * 16.2 + 0.6;
        addG(bx11 + Math.cos(ga11) * gr11, dy + 72 + gu11 * 53, bz11 + Math.sin(ga11) * gr11, 0.80, 0.42, 1.0, 2.8 + gu11 * 1.4, 1.0);
      }
      for (var crH11 = 0; crH11 < 28; crH11++) {
        var cha11 = (crH11 / 28) * Math.PI * 2;
        addG(bx11 + Math.cos(cha11) * 4.5, dy + 124 + Math.sin(cha11 * 3) * 1.6, bz11 + Math.sin(cha11) * 4.5, 0.92, 0.68, 1.0, 3.6, 1.0);
      }
      // Crackling purple-white lightning arcs radiating from the crystal spire
      for (var la11 = 0; la11 < 9; la11++) {
        var laAng = (la11 / 9) * Math.PI * 2 + hash(sSeed, la11, 31) * 0.45;
        var laPh = (la11 / 9) * Math.PI * 2;
        var laReach = 48 + hash(sSeed, la11, 33) * 56;
        var laX = bx11 + Math.cos(laAng) * 4, laY = dy + 104 + hash(sSeed, la11, 34) * 14, laZ = bz11 + Math.sin(laAng) * 4;
        for (var ls11 = 0; ls11 < 20; ls11++) {
          var lu11 = ls11 / 19;
          var stepR = laReach / 19;
          laX += Math.cos(laAng) * stepR + (hash(sSeed + la11, ls11, 35) - 0.5) * 9.0;
          laY -= 1.6 + hash(sSeed + la11, ls11, 36) * 3.8;
          laZ += Math.sin(laAng) * stepR + (hash(sSeed + la11, ls11, 37) - 0.5) * 9.0;
          addLt(laX, laY, laZ, 0.88, 0.66, 1.0, laPh, 3.0 - lu11 * 1.1);
          if (la11 % 2 === 0 && ls11 % 2 === 0) addG(laX, laY, laZ, 0.86, 0.60, 1.0, 2.8 - lu11 * 0.9, 1.0);
          if (ls11 === 6 || ls11 === 13) {
            var fbAng = laAng + (ls11 === 6 ? 0.55 : -0.55);
            var fx11 = laX, fy11 = laY, fz11 = laZ;
            for (var fs11 = 0; fs11 < 6; fs11++) {
              fx11 += Math.cos(fbAng) * 5.2 + (hash(sSeed + la11, ls11 * 10 + fs11, 38) - 0.5) * 4.0;
              fy11 -= 2.2 + hash(sSeed + la11, ls11 * 10 + fs11, 39) * 2.4;
              fz11 += Math.sin(fbAng) * 5.2 + (hash(sSeed + la11, ls11 * 10 + fs11, 40) - 0.5) * 4.0;
              addLt(fx11, fy11, fz11, 0.84, 0.56, 1.0, laPh, 2.2 - fs11 * 0.2);
            }
          }
        }
      }
      zoneLanterns.push({ x: bx11, y: dy + 96, z: bz11, rad: 150, r: 0.78, g: 0.38, b: 1.0 });
      zoneLanterns.push({ x: bx11, y: dy + 44, z: bz11, rad: 96, r: 0.74, g: 0.34, b: 0.98 });
      // Breathing purple crystal clusters along the curved ford path
      var fordCrystals = [7925, 7985, 8075, 8175, 8255, 8385, 8465, 8555, 8645, 8695];
      for (var fc11 = 0; fc11 < fordCrystals.length; fc11++) {
        var fcz = fordCrystals[fc11];
        var fcs = fc11 % 2 === 0 ? -1 : 1;
        var fcx = pathX(fcz) + fcs * (32 + hash(sSeed, fc11, 41) * 8);
        var fcy = dy - 6.5;
        var fch = 10 + hash(sSeed, fc11, 42) * 12;
        for (var sh11 = 0; sh11 < 3; sh11++) {
          var shH = sh11 === 0 ? fch : fch * (0.58 + sh11 * 0.08);
          var shR = sh11 === 0 ? 3.2 : 2.3;
          var shOx = sh11 === 0 ? 0 : (sh11 === 1 ? -2.4 : 2.2);
          var shOz = sh11 === 0 ? 0 : (sh11 === 1 ? 1.8 : -1.9);
          var shOcc = new THREE.Mesh(new THREE.ConeGeometry(shR, shH, 6), occMat);
          shOcc.position.set(fcx + shOx, fcy + shH * 0.5, fcz + shOz);
          if (sh11 > 0) {
            shOcc.rotation.z = (sh11 === 1 ? 0.24 : -0.22);
            shOcc.rotation.x = (sh11 === 1 ? -0.16 : 0.18);
          }
          shOcc.renderOrder = 0;
          group.add(shOcc);
          for (var spC = 0; spC < 44; spC++) {
            var cuC = hash(sSeed + fc11 * 7 + sh11, spC, 43);
            var caC = hash(sSeed + fc11 * 7 + sh11, spC, 44) * Math.PI * 2;
            var crC = (1 - cuC) * (shR + 0.25);
            addS(fcx + shOx + Math.cos(caC) * crC, fcy + cuC * shH, fcz + shOz + Math.sin(caC) * crC, 0.58 + cuC * 0.22, 0.24 + cuC * 0.20, 0.94, 1.4);
          }
        }
        addG(fcx, fcy + fch * 0.72, fcz, 0.82, 0.44, 1.0, 3.0, 1.0);
        for (var cg11 = 0; cg11 < 14; cg11++) {
          var cga = hash(sSeed + fc11, cg11, 45) * Math.PI * 2;
          var cgr = 1.4 + hash(sSeed + fc11, cg11, 46) * 3.4;
          addG(fcx + Math.cos(cga) * cgr, fcy + 2.0 + hash(sSeed + fc11, cg11, 47) * (fch * 0.85), fcz + Math.sin(cga) * cgr, 0.78, 0.38, 1.0, 2.3, 1.0);
        }
      }
      for (var bl = 0; bl < 200; bl++) {
        var ba11 = hash(sSeed, bl, 3) * Math.PI * 2, bu11 = hash(sSeed, bl, 4), br11 = 2.6 + bu11 * 5.2;
        addG(bx11 + Math.cos(ba11) * br11, dy + 64 - bu11 * 12, bz11 + Math.sin(ba11) * br11, 0.98, 0.80, 0.42, 2.4);
      }
      for (var cl = 0; cl < 9; cl++) {
        var clz = z0 + 85 + cl * 82, clx = pathX(clz) - 48;
        addColumn(clx, dy - 16, clz, 2.6, 1.9, 48, [0.30, 0.34, 0.42], 140, true);
        if (cl < 8) {
          for (var ca11 = 0; ca11 < 50; ca11++) {
            var cu11 = ca11 / 49;
            addS(clx, dy + 30 + Math.sin(cu11 * Math.PI) * 14, clz + cu11 * 82, 0.34, 0.38, 0.46, 1.45);
          }
        }
      }
      addPersistentForest(null, 0, [cx, zMid, 230, 315], [0.11, 0.36, 0.28]);
      addAuroraCurtains(0.42);
      addSkyLightning(5, [0.76, 0.88, 1.0]);
    } else if (realmIdx === 8) {
      // 12 // VIADUCT OF MIST & RAIN (deep river recessed cleanly in canyon on the left, seamlessly entering Cavern River!)
      addBackdropRange([0.08, 0.11, 0.16], [0.22, 0.28, 0.36], 410);
      var r12 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) - 66);
      }, 30, [0.03, 0.07, 0.13], [0.54, 0.78, 0.94], [0.16, 0.20, 0.26], -16, -28, 14.0);
      addNaturalPath('trail', [0.22, 0.24, 0.28], [0.66, 0.82, 0.96]);
      addOrganicTerrain([0.08, 0.11, 0.16], [0.16, 0.20, 0.26], 5200, r12, 36, null);
      for (var va = 0; va < 8; va++) {
        var vz = z0 + 55 + va * 102, vxP = pathX(vz) - 92;
        addColumn(vxP, dy - 16, vz, 5.4, 4.0, 118, [0.34, 0.38, 0.46], 280, true);
        if (va % 3 === 1) {
          addG(vxP, dy + 105, vz, 0.96, 0.82, 0.54, 3.0);
          zoneLanterns.push({ x: vxP, y: dy + 88, z: vz, rad: 140, r: 0.92, g: 0.74, b: 0.44 });
        }
        if (va < 7) {
          for (var ar12 = 0; ar12 < 150; ar12++) {
            var u12 = ar12 / 149, az12 = vz + u12 * 102, ax12 = pathX(az12) - 92;
            addS(ax12, dy + 48 + Math.sin(u12 * Math.PI) * 26, az12, 0.36, 0.40, 0.48, 1.5);
            addS(ax12, dy + 82 + Math.sin(u12 * Math.PI) * 18, az12, 0.38, 0.42, 0.50, 1.5);
            addS(ax12, dy + 102, az12, 0.40, 0.44, 0.52, 1.5);
          }
        }
      }
      for (var rn12 = 0; rn12 < 2400; rn12++) {
        var rz12 = z0 + hash(sSeed, rn12, 1) * span;
        var rx12 = pathX(rz12) + (hash(sSeed, rn12, 2) - 0.5) * 420;
        rnPos.push(rx12, dy + 124, rz12);
        rnCol.push(0.58, 0.78, 0.96);
        rnSeed.push(hash(sSeed, rn12, 3));
        rnThresh.push(hash(sSeed, rn12, 4));
      }
      addPersistentForest(r12, 36, null, [0.10, 0.34, 0.28]);
      addAuroraCurtains(0.24);
      addSkyLightning(6, [0.68, 0.88, 1.0]);
    } else if (realmIdx === 9) {
      // 13 // STARLIT CAVERN RIVER (underground river continuing seamlessly from Viaduct in a deep carved cavern channel on the left!)
      var r13 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) - 66);
      }, 30, [0.02, 0.05, 0.12], [0.44, 0.78, 0.96], [0.14, 0.16, 0.22], -28, -16, 14.0);
      addNaturalPath('trail', [0.16, 0.18, 0.24], [0.58, 0.86, 1.0]);
      addOrganicTerrain([0.07, 0.08, 0.13], [0.14, 0.16, 0.24], 4600, r13, 36, null);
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
        if (st13 % 4 === 0) {
          addG(sx13, dy + 28, sz13, 0.44, 0.84, 1.0, 2.8, 1.0);
          zoneLanterns.push({ x: sx13, y: dy + 22, z: sz13, rad: 120, r: 0.36, g: 0.76, b: 0.98 });
          var cavCr = new THREE.Mesh(new THREE.ConeGeometry(2.8, 14, 6), occMat);
          cavCr.position.set(sx13 * 0.92 + pathX(sz13) * 0.08, dy + 4, sz13);
          cavCr.renderOrder = 0;
          group.add(cavCr);
        }
      }
    } else if (realmIdx === 10 || realmIdx === 11) {
      // 14 & 15 // DEEP-SPACE SINGULARITY REALMS: Distant Colossal Black Hole + Orbiting Black Holes in Space + Biblically Accurate Ophanim Angel!
      var isAct14 = realmIdx === 10;
      addAuroraCurtains(isAct14 ? 0.14 : 0.10);
      addSkyLightning(isAct14 ? 5 : 7, isAct14 ? [0.64, 0.84, 1.0] : [0.84, 0.68, 1.0]);

      // Shared Colossal Gargantuan Black Hole positioned FAR AWAY in deep space + 5 smaller black holes orbiting high in space (never on the path!)
      if (isAct14) {
        var megaZ = z1 + 1980;
        var megaX = pathX(megaZ) - 180;
        var megaY = dy + 560;
        var megaOcc = new THREE.Mesh(new THREE.SphereGeometry(142, 28, 28), new THREE.MeshBasicMaterial({ color: 0x020205 }));
        megaOcc.position.set(megaX, megaY, megaZ); megaOcc.renderOrder = 0; group.add(megaOcc);
        // Colossal distant accretion disk & blazing gravitational photon ring
        for (var mbh = 0; mbh < 2800; mbh++) {
          var mRad = 156 + Math.pow(hash(sSeed, mbh, 1), 1.55) * 290;
          var mPh = hash(sSeed, mbh, 2) * Math.PI * 2;
          var mSpd = 0.38 * (160 / mRad);
          var mHeat = 1 - clamp((mRad - 156) / 290, 0, 1);
          addOrbPt(megaX, megaY, megaZ, 1.32, 0.14, 0.20, mRad, mSpd, mPh, 0.94 + 0.06 * mHeat, 0.44 + 0.48 * mHeat, 0.32 + 0.62 * (1 - mHeat), 2.4 + mHeat * 2.0);
        }
        for (var mgr = 0; mgr < 820; mgr++) {
          var mLens = 148 + hash(sSeed, mgr, 3) * 16.0;
          addOrbPt(megaX, megaY, megaZ, 0.08, 0.04, 0.10, mLens, 0.28, hash(sSeed, mgr, 4) * Math.PI * 2, 1.0, 0.88, 0.66, 2.6);
        }
        // 5 smaller black holes orbiting FAR UP IN SPACE around the distant colossal singularity (never near ground/path/pillars!)
        var compSpecs = [
          { orbitR: 340, orbitSpd: 0.11, orbitPh: 0.3, bhR: 26, tilt: [1.15, 0.3, 0.2], c: [0.98, 0.68, 0.38] },
          { orbitR: 385, orbitSpd: -0.09, orbitPh: 1.7, bhR: 30, tilt: [0.85, -0.4, 0.5], c: [0.74, 0.54, 1.0] },
          { orbitR: 420, orbitSpd: 0.10, orbitPh: 3.1, bhR: 24, tilt: [1.4, 0.2, -0.4], c: [0.48, 0.90, 1.0] },
          { orbitR: 360, orbitSpd: -0.13, orbitPh: 4.5, bhR: 28, tilt: [0.95, 0.5, 0.1], c: [0.98, 0.52, 0.72] },
          { orbitR: 450, orbitSpd: 0.08, orbitPh: 5.4, bhR: 25, tilt: [1.22, -0.2, 0.3], c: [0.96, 0.84, 0.54] }
        ];
        for (var ci = 0; ci < compSpecs.length; ci++) {
          var cp = compSpecs[ci];
          for (var dCore = 0; dCore < 100; dCore++) {
            var dcR = Math.pow(hash(sSeed, ci * 100 + dCore, 5), 0.5) * (cp.bhR * 0.85);
            addOrbPt(megaX, megaY, megaZ, hash(sSeed, dCore, 6) * 3.1, hash(sSeed, dCore, 7) * 3.1, 0, dcR, 0.15, hash(sSeed, dCore, 8) * 6.28, 0.01, 0.01, 0.03, 4.2, cp.orbitR, cp.orbitSpd, cp.orbitPh);
          }
          for (var crPt = 0; crPt < 240; crPt++) {
            var rComp = cp.bhR + Math.pow(hash(sSeed, ci * 300 + crPt, 9), 1.4) * (cp.bhR * 1.9);
            var phComp = hash(sSeed, ci * 300 + crPt, 10) * Math.PI * 2;
            var hComp = 1 - (rComp - cp.bhR) / (cp.bhR * 1.9);
            addOrbPt(megaX, megaY, megaZ, cp.tilt[0], cp.tilt[1], cp.tilt[2], rComp, 0.85 * (cp.bhR / rComp), phComp, cp.c[0] * (0.7 + 0.3 * hComp), cp.c[1] * (0.65 + 0.35 * hComp), cp.c[2], 2.0 + hComp * 1.2, cp.orbitR, cp.orbitSpd, cp.orbitPh);
          }
        }
      }

      // Upward anti-gravity dimensional dust & warped rift embers across both Act 14 & Act 15
      for (var ag = 0; ag < 280; ag++) {
        var agz = z0 + 20 + hash(sSeed, ag, 13) * (span - 40);
        var agx = pathX(agz) + (hash(sSeed, ag, 14) - 0.5) * 320;
        addSt(agx, dy - 2, agz, (hash(sSeed, ag, 15) - 0.5) * 18, 65 + hash(sSeed, ag, 16) * 75, (hash(sSeed, ag, 17) - 0.5) * 18, 1.0, ag % 2 === 0 ? 0.76 : 0.98, ag % 2 === 0 ? 0.54 : 0.78, ag % 2 === 0 ? 1.0 : 0.44, hash(sSeed, ag, 18));
      }

      if (isAct14) {
        // 14 // SINGULARITY HARBOR — Clean Elevated Causeway Bridge & Star-Crowned Columns (no ring trapping the bridge!)
        addBackdropRange([0.07, 0.06, 0.16], [0.26, 0.22, 0.44], 420);
        addNaturalPath('boardwalk', [0.22, 0.20, 0.28], [0.96, 0.80, 0.56]);
        addRiverBridge(z0 + 90, z1 - 90, dy - 6.5, 5);
        addPond(cx, dy - 6.5, zMid, 225, 310, [0.02, 0.04, 0.10], [0.78, 0.74, 0.98], 6200, [[cx, zMid]]);
        addOrganicTerrain([0.06, 0.05, 0.14], [0.18, 0.14, 0.32], 3200, null, 0, dy - 6.5, [cx, zMid, 230, 315]);
        addColumn(cx - 88, dy - 18, zMid - 20, 8.8, 4.4, 114, [0.24, 0.24, 0.36], 320, true);
        addG(cx - 88, dy + 96, zMid - 20, 0.96, 0.84, 0.52, 4.0);
        zoneLanterns.push({ x: cx - 88, y: dy + 40, z: zMid - 20, rad: 95, r: 0.96, g: 0.82, b: 0.48 });
        addColumn(cx + 92, dy - 18, zMid + 30, 8.8, 4.4, 114, [0.24, 0.24, 0.36], 320, true);
        addG(cx + 92, dy + 96, zMid + 30, 0.96, 0.84, 0.52, 4.0);
        zoneLanterns.push({ x: cx + 92, y: dy + 40, z: zMid + 30, rad: 95, r: 0.96, g: 0.82, b: 0.48 });
        zoneLanterns.push({ x: cx, y: dy + 32, z: zMid, rad: 150, r: 0.68, g: 0.42, b: 0.98 });
        addPersistentForest(null, 0, [cx, zMid, 245, 340], [0.14, 0.28, 0.36]);
      } else {
        // 15 // CRYSTAL ENERGY BASIN — Warped Amethyst Spires + Radiant Biblically Accurate Angel (Ophanim) High in Open Sky!
        addBackdropRange([0.14, 0.08, 0.26], [0.42, 0.24, 0.62], 450);
        addNaturalPath('trail', [0.22, 0.18, 0.32], [0.86, 0.54, 1.0]);
        addOrganicTerrain([0.13, 0.08, 0.22], [0.28, 0.16, 0.44], 5800, null, 0, null);
        var angelX = cx - 108, angelY = dy + 96, angelZ = zMid + 65;
        for (var cr15 = 0; cr15 < 26; cr15++) {
          var cz15 = z0 + 40 + cr15 * 30, cs15 = cr15 % 2 === 0 ? -1 : 1;
          var cx15 = pathX(cz15) + cs15 * (48 + hash(sSeed, cr15, 1) * 66), ch15 = 52 + hash(sSeed, cr15, 2) * 86;
          if (Math.hypot(cx15 - angelX, cz15 - angelZ) < 105) continue;
          addColumn(cx15, dy - 6, cz15, 8.4, 0.6, ch15 + 3, [0.68, 0.40, 0.96], 250, true);
          addG(cx15, dy + ch15 * 0.85, cz15, 0.88, 0.56, 1.0, 3.4);
          for (var en = 0; en < 36; en++) {
            var ea15 = hash(sSeed, cr15 * 50 + en, 1) * Math.PI * 2;
            addSt(cx15 + Math.cos(ea15) * 3, dy + ch15 * 0.6, cz15 + Math.sin(ea15) * 3, Math.cos(ea15) * 14, 42 + hash(sSeed, en, 2) * 24, Math.sin(ea15) * 14, 1.0, 0.82, 0.54, 1.0, hash(sSeed, en, 3));
          }
        }
        // Floating warped dimensional shards suspended cleanly away from the Ophanim angel
        for (var sh15 = 0; sh15 < 14; sh15++) {
          var sz15 = z0 + 60 + sh15 * 52, ss15 = sh15 % 2 === 0 ? -1 : 1;
          var sx15 = pathX(sz15) + ss15 * (38 + hash(sSeed, sh15, 4) * 58);
          var sy15 = dy + 44 + hash(sSeed, sh15, 5) * 48;
          if (Math.hypot(sx15 - angelX, sy15 - angelY, sz15 - angelZ) < 92) continue;
          addCliffMound(sx15, sy15, sz15, 8, 16, 8, [0.22, 0.14, 0.36], [0.76, 0.54, 1.0], 120);
        }
        // BIBLICALLY ACCURATE ANGEL (OPHANIM): Blazing Seraphic Core + 4 Eye-Studded Interlocking Spinning Wheels + 6 Radiant Wings + Radiating Light!
        for (var scA = 0; scA < 42; scA++) {
          var aTh = hash(sSeed + 91, scA, 1) * Math.PI * 2, aPh = Math.acos(2 * hash(sSeed + 91, scA, 2) - 1), aR = hash(sSeed + 91, scA, 3) * 6.8;
          addG(angelX + Math.sin(aPh) * Math.cos(aTh) * aR, angelY + Math.cos(aPh) * aR, angelZ + Math.sin(aPh) * Math.sin(aTh) * aR, 1.0, 0.94, 0.72, 5.2, 1.0);
        }
        var ophWheels = [
          { r: 44, tx: 0.42, ty: 0.18, tz: 0.12, spd: 0.52, c: [1.0, 0.82, 0.38], eyes: 10 },
          { r: 34, tx: -0.68, ty: 0.44, tz: -0.32, spd: -0.74, c: [0.54, 0.94, 1.0], eyes: 8 },
          { r: 24, tx: 0.24, ty: -0.82, tz: 0.54, spd: 0.98, c: [0.98, 0.72, 0.98], eyes: 6 },
          { r: 15, tx: 0.88, ty: 0.35, tz: -0.62, spd: -1.25, c: [1.0, 0.96, 0.82], eyes: 4 }
        ];
        for (var owi = 0; owi < ophWheels.length; owi++) {
          var ow = ophWheels[owi];
          for (var owp = 0; owp < 320; owp++) {
            var owPh = (owp / 320) * Math.PI * 2;
            var bandOff = (owp % 3 - 1) * 1.15;
            addOrbPt(angelX, angelY, angelZ, ow.tx, ow.ty, ow.tz, ow.r + bandOff, ow.spd, owPh, ow.c[0], ow.c[1], ow.c[2], 2.75);
          }
          // Blazing All-Seeing Eyes studded along each spinning Ophanim wheel!
          for (var ei = 0; ei < ow.eyes; ei++) {
            var ePh = (ei / ow.eyes) * Math.PI * 2;
            addOrbPt(angelX, angelY, angelZ, ow.tx, ow.ty, ow.tz, ow.r, ow.spd, ePh, 1.0, 0.98, 0.88, 5.4);
            addOrbPt(angelX, angelY, angelZ, ow.tx, ow.ty, ow.tz, ow.r, ow.spd, ePh + 0.03, 0.38, 0.96, 1.0, 4.2);
            addOrbPt(angelX, angelY, angelZ, ow.tx, ow.ty, ow.tz, ow.r, ow.spd, ePh - 0.03, 0.98, 0.74, 0.28, 4.0);
          }
        }
        // 6 Sweeping Radiant Feathered Seraph Wings fanning out from the core
        for (var wg = 0; wg < 6; wg++) {
          var wgAng = (wg / 6) * Math.PI * 2 + 0.25;
          var wgElev = (wg % 2 === 0 ? 0.34 : -0.22);
          for (var fp = 0; fp < 65; fp++) {
            var fu = fp / 64;
            var reach = 12 + fu * 52;
            var arcY = Math.sin(fu * Math.PI * 0.85) * 14 + reach * wgElev;
            var wxF = angelX + Math.cos(wgAng) * reach;
            var wyF = angelY + arcY;
            var wzF = angelZ + Math.sin(wgAng) * reach * 0.55;
            addWd(wxF, wyF, wzF, 1.0, 0.90 - fu * 0.22, 0.62 + fu * 0.36, 1.8 * fu, wg * 1.1 + fu * 3.0);
            if (fp % 3 === 0) addG(wxF, wyF, wzF, 1.0, 0.88, 0.64, 2.8 + (1 - fu) * 1.2, 1.0);
          }
        }
        // Radiating beams & angelic energy sparks streaming outward in all directions
        for (var ryA = 0; ryA < 180; ryA++) {
          var rTh = hash(sSeed + 95, ryA, 1) * Math.PI * 2, rPh = Math.acos(2 * hash(sSeed + 95, ryA, 2) - 1);
          var rSpd = 38 + hash(sSeed + 95, ryA, 3) * 44;
          var vxA = Math.sin(rPh) * Math.cos(rTh) * rSpd, vyA = Math.cos(rPh) * rSpd, vzA = Math.sin(rPh) * Math.sin(rTh) * rSpd;
          var isGoldRay = ryA % 2 === 0;
          addSt(angelX, angelY, angelZ, vxA, vyA, vzA, 1.0, isGoldRay ? 1.0 : 0.56, isGoldRay ? 0.88 : 0.96, isGoldRay ? 0.52 : 1.0, hash(sSeed + 95, ryA, 4));
        }
        zoneLanterns.push({ x: angelX, y: angelY - 24, z: angelZ, rad: 165, r: 1.0, g: 0.86, b: 0.56 });
        addPersistentForest(null, 0, null, [0.20, 0.26, 0.42]);
      }
    } else if (realmIdx === 12) {
      // 16 // TIDAL CAUSEWAY & DUSK REEF (elevated causeway bridge above a luminous coral lagoon with glowing dusk reefs & sea fans!)
      addBackdropRange([0.08, 0.14, 0.20], [0.24, 0.34, 0.40], 370);
      addNaturalPath('trail', [0.30, 0.26, 0.22], [0.46, 0.92, 0.88]);
      addRiverBridge(z0 + 80, z1 - 80, dy - 6.0, 5);
      zoneLanterns.push({ x: cx - 45, y: dy + 14, z: zMid - 60, rad: 135, r: 0.36, g: 0.92, b: 0.86 });
      zoneLanterns.push({ x: cx + 48, y: dy + 14, z: zMid + 70, rad: 135, r: 0.96, g: 0.56, b: 0.78 });
      addPond(cx, dy - 6.0, zMid, 210, 295, [0.02, 0.08, 0.14], [0.46, 0.88, 0.94], 6200, [[cx - 52, zMid - 40], [cx + 55, zMid + 45]]);
      addOrganicTerrain([0.08, 0.14, 0.18], [0.16, 0.22, 0.28], 4200, null, 0, dy - 6.0, [cx, zMid, 215, 300]);
      for (var rf16 = 0; rf16 < 22; rf16++) {
        var rz16 = z0 + 36 + rf16 * 36, side16 = rf16 % 2 === 0 ? -1 : 1;
        var rx16 = pathX(rz16) + side16 * (46 + hash(sSeed, rf16, 1) * 52);
        addCliffMound(rx16, dy - 12, rz16, 28, 22, 30, [0.18, 0.20, 0.26], [0.24, 0.44, 0.48], 360);
        var coralPal = rf16 % 3 === 0 ? [0.98, 0.54, 0.70] : (rf16 % 3 === 1 ? [0.42, 0.96, 0.88] : [0.98, 0.78, 0.44]);
        for (var sf = 0; sf < 36; sf++) {
          var ang16 = hash(sSeed, rf16 * 36 + sf, 2) * Math.PI * 2, r16 = 3 + hash(sSeed, rf16 * 36 + sf, 3) * 14, sh16 = 4 + hash(sSeed, rf16 * 36 + sf, 4) * 9;
          addWd(rx16 + Math.cos(ang16) * r16, dy - 3 + sh16, rz16 + Math.sin(ang16) * r16, coralPal[0] * 0.7, coralPal[1] * 0.8, coralPal[2] * 0.8, 0.85, rf16 + sf * 0.2);
          if (sf % 4 === 0) addG(rx16 + Math.cos(ang16) * r16, dy - 2.5 + sh16, rz16 + Math.sin(ang16) * r16, coralPal[0], coralPal[1], coralPal[2], 2.55, 1.0);
        }
      }
      addFantasyLantern(pathX(z0 + 180) - 18, dy - 2, z0 + 180, [0.46, 0.96, 0.88]);
      addFantasyLantern(pathX(z1 - 180) + 18, dy - 2, z1 - 180, [0.98, 0.74, 0.52]);
      addPersistentForest(null, 0, [cx, zMid, 215, 300], [0.11, 0.38, 0.32]);
      addAuroraCurtains(0.35);
    } else if (realmIdx === 13) {
      // 17 // VEIL FJORD CASCADES (towering lit cliffs -> twin cascades -> plunge basin -> deep fjord river UNDER elevated bridge!)
      addBackdropRange([0.14, 0.20, 0.28], [0.36, 0.46, 0.58], 490);
      var r17 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : pathX(z);
      }, 50, [0.02, 0.08, 0.16], [0.58, 0.86, 0.98], [0.16, 0.22, 0.28], 0, 0, 18.0);
      addNaturalPath('boardwalk', [0.22, 0.26, 0.30], [0.68, 0.90, 1.0]);
      addRiverBridge(z0 + 70, z1 - 70, dy - 18.0, 5);
      addPond(cx, dy - 18.0, zMid, 120, 185, [0.02, 0.08, 0.16], [0.62, 0.92, 1.0], 3400, [[cx - 64, zMid - 12], [cx + 66, zMid + 35]]);
      addOrganicTerrain([0.08, 0.12, 0.18], [0.18, 0.26, 0.34], 4200, r17, 54, dy - 18.0, [cx, zMid, 125, 190]);
      addMountainPeak(pathX(zMid - 15) - 215, dy - 20, zMid - 15, 115, 390, 190, [0.18, 0.24, 0.32], [0.36, 0.48, 0.58], 4000);
      addMountainPeak(pathX(zMid + 20) + 215, dy - 20, zMid + 20, 115, 370, 190, [0.18, 0.24, 0.32], [0.36, 0.48, 0.58], 4000);
      addSpillwayCascade(cx - 120, cx - 74, dy + 118, zMid - 12, 20, dy - 18.0, [0.68, 0.92, 1.0], 1300);
      addSpillwayCascade(cx + 122, cx + 76, dy + 110, zMid + 35, 18, dy - 18.0, [0.68, 0.92, 1.0], 1200);
      zoneLanterns.push({ x: cx - 74, y: dy + 18, z: zMid - 12, rad: 155, r: 0.56, g: 0.86, b: 1.0 });
      zoneLanterns.push({ x: cx + 76, y: dy + 18, z: zMid + 35, rad: 155, r: 0.56, g: 0.86, b: 1.0 });
      addPersistentForest(r17, 56, [cx, zMid, 122, 185], [0.11, 0.35, 0.30]);
      addAuroraCurtains(0.45);
      addSkyLightning(4, [0.68, 0.90, 1.0]);
    } else if (realmIdx === 14) {
      // 18 // THE HALF-SUNKEN ORRERY (elevated sanctuary bridge over the golden mirror basin; Orrery rooted solidly on island plinth!)
      addBackdropRange([0.10, 0.13, 0.20], [0.28, 0.34, 0.46], 440);
      addMountainPeak(pathX(z1) - 60, dy - 18, z1 + 215, 250, 320, 175, [0.09, 0.13, 0.20], [0.22, 0.28, 0.38], 2600);
      addMountainPeak(pathX(z1) + 230, dy - 18, z1 + 195, 220, 290, 175, [0.09, 0.13, 0.20], [0.22, 0.28, 0.38], 2200);
      addNaturalPath('boardwalk', [0.26, 0.22, 0.16], [0.98, 0.84, 0.50]);
      addRiverBridge(z0 + 80, z1 - 80, dy - 6.5, 5);
      addPond(cx, dy - 6.5, zMid, 245, 345, [0.03, 0.06, 0.12], [0.92, 0.80, 0.52], 6400, [[cx + 78, zMid + 110]]);
      addOrganicTerrain([0.08, 0.12, 0.16], [0.16, 0.22, 0.26], 3800, null, 0, dy - 6.5, [cx, zMid, 250, 350]);
      var ox19 = cx + 78, oz19 = zMid + 110;
      zoneLanterns.push({ x: ox19, y: dy + 36, z: oz19, rad: 165, r: 0.98, g: 0.80, b: 0.42 });
      addCliffMound(ox19, dy - 18, oz19, 46, 18, 46, [0.20, 0.22, 0.28], [0.30, 0.32, 0.38], 1100);
      for (var p19 = 0; p19 < 12; p19++) {
        var pa19 = (p19 / 12) * Math.PI * 2;
        var px19 = ox19 + Math.cos(pa19) * 96, pz19 = oz19 + Math.sin(pa19) * 96;
        if (Math.abs(px19 - pathX(pz19)) < 22) continue;
        addColumn(px19, dy - 16, pz19, 3.2, 2.1, 64, [0.28, 0.30, 0.38], 150, true);
        addG(px19, dy + 50, pz19, 0.96, 0.82, 0.48, 2.8);
        zoneLanterns.push({ x: px19, y: dy + 30, z: pz19, rad: 58, r: 0.96, g: 0.82, b: 0.48 });
      }
      var rings = [
        { r: 78, tx: 0.46, ty: 0.1, tz: 0.20, spd: 0.22, pts: 560 },
        { r: 64, tx: -0.54, ty: 0.2, tz: 0.42, spd: -0.32, pts: 480 },
        { r: 50, tx: 0.28, ty: -0.15, tz: -0.64, spd: 0.42, pts: 400 },
        { r: 36, tx: -0.32, ty: 0.3, tz: 0.22, spd: -0.55, pts: 320 },
        { r: 22, tx: 0.62, ty: -0.2, tz: 0.14, spd: 0.68, pts: 260 }
      ];
      for (var rIdx = 0; rIdx < rings.length; rIdx++) {
        var rg = rings[rIdx];
        for (var rp19 = 0; rp19 < rg.pts; rp19++) {
          addOrbPt(ox19, dy + 44, oz19, rg.tx, rg.ty, rg.tz, rg.r, rg.spd, (rp19 / rg.pts) * Math.PI * 2, 1.0, 0.84, 0.46, 2.8);
        }
      }
      addG(ox19, dy + 44, oz19, 1.0, 0.90, 0.62, 6.0, 1.0);
      zoneLanterns.push({ x: ox19, y: dy + 40, z: oz19, rad: 120, r: 1.0, g: 0.86, b: 0.48 });
      addFantasyLantern(pathX(z0 + 180) - 20, dy - 2, z0 + 180, [0.98, 0.84, 0.50]);
      addFantasyLantern(pathX(z1 - 180) + 20, dy - 2, z1 - 180, [0.98, 0.84, 0.50]);
      addPersistentForest(null, 0, [cx, zMid, 290, 410], [0.11, 0.36, 0.28]);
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
    makePoints(gPos, gCol, shaders.glowMat, 2, { aSize: gSize, aPulse: gPulse });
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
      obGeo.setAttribute('aMacro', new THREE.BufferAttribute(new Float32Array(obMacro), 3));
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
    if (auPos.length) makePoints(auPos, auCol, shaders.auroraMat, 2, { aAmp: auAmp, aPhase: auPhase, aSize: auSize });
    if (ltPos.length) makePoints(ltPos, ltCol, shaders.lightningMat, 2, { aPhase: ltPhase, aSize: ltSize });

    return {
      group: group, meta: meta, zMin: z0 - 140, zMax: z1 + 140,
      visMax: realmIdx === 10 ? (z1 + 600) : (z1 + 140),
      lanterns: zoneLanterns,
      particleCount: (sPos.length + gPos.length + dwPos.length + wPos.length + stPos.length + rnPos.length + obCenter.length + wdPos.length + auPos.length + ltPos.length) / 3
    };
  }

  return {
    REALM_SPAN: REALM_SPAN,
    REALM_START_Z: REALM_START_Z,
    realmBounds: realmBounds,
    riverInfoAt: riverInfoAt,
    REALM_META: REALM_META,
    createShaders: createShaders,
    buildRealmZone: buildRealmZone
  };
});
