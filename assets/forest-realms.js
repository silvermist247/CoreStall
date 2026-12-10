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

  // Continuous multi-realm river network (Twin Falls -> Reed River, Sky-Arch -> Banyan, Viaduct -> Cavern, Veil Fjord)
  function riverInfoAt(z, pathX) {
    if (z >= 3120 && z <= 4520) {
      // Realm 1 plunge pond (3120) -> flows under Twin Falls bridge (3490) -> joins Realm 2 at z=3680 (pathX+76) -> under Reed bridge (4080) -> exits at 4520
      if (z <= 3680) {
        var u1 = clamp((z - 3120) / 560, 0, 1);
        return { x: pathX(z) - 82 + smooth(u1) * 158, halfW: 32, yDepth: 18.0, active: true };
      }
      var u2 = clamp((z - 3680) / 840, 0, 1);
      return { x: pathX(z) + 76 - smooth(u2) * 152, halfW: 34, yDepth: 18.0, active: true };
    }
    if (z >= 5360 && z <= 7040) {
      // Realm 4 Sky-Arch gorge -> flows continuously into Realm 5 Banyan Crossing under both bridges
      if (z <= 6200) {
        var u4 = clamp((z - 5360) / 840, 0, 1);
        return { x: pathX(z) + Math.sin(z * 0.01) * 14 - smooth(u4) * 58, halfW: 42, yDepth: 20.0, active: true };
      }
      var u5 = clamp((z - 6200) / 840, 0, 1);
      return { x: pathX(z) - 58 + smooth(u5) * 124, halfW: 36, yDepth: 18.0, active: true };
    }
    if (z >= 8720 && z <= 10400) {
      // Realm 8 Viaduct canyon -> flows continuously into Realm 9 Starlit Cavern River
      return { x: pathX(z) - 66 + Math.sin(z * 0.011) * 10, halfW: 28, yDepth: 14.0, active: true };
    }
    if (z >= 12920 && z <= 13760) {
      return { x: pathX(z) + Math.sin(z * 0.008) * 14, halfW: 50, yDepth: 18.0, active: true };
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
        'uniform float uPixelRatio; uniform float uScale; uniform float uFrissonBloom;',
        'varying vec3 vCol; varying float mvDepth;',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  mvDepth = max(1.0, -mv.z); vCol = color * (1.0 + uFrissonBloom * 0.42);',
        '  gl_PointSize = clamp((aSize * (1.0 + uFrissonBloom * 0.22) * uScale / mvDepth) * uPixelRatio, 1.25, 7.6);',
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

    // Opaque deep reflective shader for continuous pond & river water surfaces (blocks empty void underneath!)
    var waterSurfaceMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: [
        'attribute vec3 color; attribute float aEdge;',
        'uniform float uTime;',
        'varying vec3 vCol; varying float vEdge; varying vec3 vWorld; varying float mvDepth;',
        'void main(){',
        '  vec3 p = position;',
        '  float wave = sin(p.x * 0.14 + uTime * 1.1) * 0.12 + cos(p.z * 0.12 - uTime * 0.85) * 0.10;',
        '  p.y += wave * (1.0 - aEdge * 0.65);',
        '  vec4 worldP = modelMatrix * vec4(p, 1.0);',
        '  vec4 mv = viewMatrix * worldP;',
        '  mvDepth = max(1.0, -mv.z);',
        '  vWorld = worldP.xyz; vCol = color; vEdge = aEdge;',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform vec3 uFogColor; uniform float uFogDensity;',
        'varying vec3 vCol; varying float vEdge; varying vec3 vWorld; varying float mvDepth;',
        'void main(){',
        '  float r1 = sin(vWorld.x * 0.22 + vWorld.z * 0.16 + uTime * 1.35);',
        '  float r2 = cos(vWorld.x * -0.17 + vWorld.z * 0.26 - uTime * 1.05);',
        '  float r3 = sin((vWorld.x + vWorld.z) * 0.34 + uTime * 1.8);',
        '  vec3 N = normalize(vec3((r1 - r2) * 0.11, 1.0, (r2 + r3) * 0.11));',
        '  vec3 V = normalize(cameraPosition - vWorld);',
        '  float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);',
        '  vec3 L = normalize(vec3(-0.18, 0.38, 0.91));',
        '  float spec = pow(clamp(dot(N, normalize(L + V)), 0.0, 1.0), 28.0);',
        '  float caustic = smoothstep(0.35, 0.95, 0.5 + 0.5 * (r1 * r2));',
        '  vec3 deepBase = vCol * (0.68 + 0.24 * caustic) + vec3(0.02, 0.12, 0.18) * (1.0 - vEdge);',
        '  vec3 skyCol = vec3(0.09, 0.26, 0.38) * fresnel;',
        '  vec3 moonCol = vec3(0.68, 0.92, 1.0) * spec * 0.85;',
        '  vec3 shoreGlow = vec3(0.24, 0.62, 0.66) * smoothstep(0.72, 1.0, vEdge) * (0.28 + 0.16 * r3);',
        '  vec3 col = deepBase + skyCol + moonCol + shoreGlow;',
        fogChunk,
        '  col = mix(col, uFogColor, clamp(fogF, 0.0, 0.92));',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n'),
      transparent: false, depthWrite: true, depthTest: true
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
      waterSurfaceMat: waterSurfaceMat,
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
    var obCenter = [], obTilt = [], obMacro = [], obCol = [], obRad = [], obSpd = [], obPh = [], obSz = [];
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
    function addOrbPt(cxO, cyO, czO, tx, ty, tz, rad, spd, ph, r, g, b, sz, mRad, mSpd, mPh) {
      obCenter.push(cxO, cyO, czO); obTilt.push(tx, ty, tz);
      obMacro.push(mRad || 0, mSpd || 0, mPh || 0);
      obCol.push(r, g, b); obRad.push(rad); obSpd.push(spd); obPh.push(ph); obSz.push(sz || 2.0);
    }

    var barkMat = new THREE.MeshBasicMaterial({ color: 0x150d08 });
    var stoneDarkMat = new THREE.MeshBasicMaterial({ color: 0x0b1016 });
    var moundMat = new THREE.MeshBasicMaterial({ color: 0x070d12 });
    var terrainMeshMat = new THREE.MeshBasicMaterial({ vertexColors: true });

    // Colossal real-life-scale mountain massif (solid tapered stone cone core + sculpted point ridges, zero box cutouts!)
    function addMountainPeak(mx, yBase, mz, rx, height, rz, colBase, colPeak, count) {
      var peakCore = new THREE.Mesh(new THREE.ConeGeometry(Math.min(rx, rz) * 0.62, height * 0.90, 9), moundMat);
      peakCore.position.set(mx, yBase + height * 0.45, mz);
      peakCore.renderOrder = 0;
      group.add(peakCore);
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
      var cliffCore = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(rx, rz) * 0.46, Math.min(rx, rz) * 0.78, Math.max(4, h * 0.88), 8), moundMat);
      cliffCore.position.set(x, yBase + h * 0.44, z);
      cliffCore.renderOrder = 0;
      group.add(cliffCore);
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
        var colCore = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.4, rTop * 0.82), Math.max(0.5, rBot * 0.88), absH, 8), stoneDarkMat);
        colCore.position.set(x, yBase + h * 0.5, z);
        colCore.renderOrder = 0;
        group.add(colCore);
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
      // Solid tapered cylindrical wooden trunk core + dense outer bark points (solid trunks, zero black rectangles!)
      var trunkMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * sc, 1.42 * sc, trunkH + 2.0, 7), barkMat);
      trunkMesh.position.set(x + leanX * 0.5, yBase + trunkH * 0.5 - 1.0, z + leanZ * 0.5);
      trunkMesh.rotation.z = -Math.atan2(leanX, trunkH);
      trunkMesh.rotation.x = Math.atan2(leanZ, trunkH);
      trunkMesh.renderOrder = 0;
      group.add(trunkMesh);
      var trunkPts = sc >= 2.6 ? 150 : 110;
      for (var bt = 0; bt < trunkPts; bt++) {
        var uT = hash(sSeed, bt, 2);
        var aT = hash(sSeed, bt, 3) * Math.PI * 2;
        var rootFlare = uT < 0.14 ? (1 - uT / 0.14) * 2.2 * sc : 0;
        var rT = (1.65 * (1 - uT * 0.65) + rootFlare) * sc;
        var curve = Math.sin(uT * Math.PI) * 0.6;
        var bTone = 0.82 + 0.34 * Math.max(0, Math.cos(aT + 0.7));
        addS(
          x + leanX * uT + Math.cos(aT) * rT + curve,
          yBase - 1.2 + uT * trunkH,
          z + leanZ * uT + Math.sin(aT) * rT,
          0.32 * bTone, 0.21 * bTone, 0.14 * bTone, sc >= 2.6 ? 1.65 : 1.48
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

    function addPond(lx, ly, lz, rx, rz, darkCol, glintCol, basePts, ringCenters) {
      var shoreSeed = sSeed * 0.37;
      function pondEdgeScale(ang) {
        return 1.0 + 0.18 * Math.sin(ang * 3 + shoreSeed) + 0.11 * Math.cos(ang * 5 - shoreSeed * 0.7) + 0.06 * Math.sin(ang * 7 + 1.2);
      }
      // Solid opaque reflective water surface mesh so pond bottoms & empty space NEVER show through!
      var segRad = 36, ringsW = 4;
      var wSurfPos = [lx, ly - 0.06, lz];
      var wSurfCol = [darkCol[0], darkCol[1], darkCol[2]];
      var wSurfEdge = [0.0];
      var wSurfIdx = [];
      for (var rrW = 1; rrW <= ringsW; rrW++) {
        var fracR = rrW / ringsW;
        for (var saW = 0; saW < segRad; saW++) {
          var angW = (saW / segRad) * Math.PI * 2;
          var scW = pondEdgeScale(angW);
          wSurfPos.push(lx + Math.cos(angW) * fracR * rx * scW, ly - 0.06, lz + Math.sin(angW) * fracR * rz * scW);
          wSurfCol.push(
            darkCol[0] * (1 - fracR * 0.25) + glintCol[0] * fracR * 0.14,
            darkCol[1] * (1 - fracR * 0.25) + glintCol[1] * fracR * 0.18,
            darkCol[2] * (1 - fracR * 0.25) + glintCol[2] * fracR * 0.18
          );
          wSurfEdge.push(fracR);
        }
      }
      for (var sa0 = 0; sa0 < segRad; sa0++) {
        var sa1 = (sa0 + 1) % segRad;
        wSurfIdx.push(0, 1 + sa1, 1 + sa0);
        for (var rr0 = 0; rr0 < ringsW - 1; rr0++) {
          var rowA = 1 + rr0 * segRad, rowB = 1 + (rr0 + 1) * segRad;
          wSurfIdx.push(rowA + sa0, rowA + sa1, rowB + sa1);
          wSurfIdx.push(rowA + sa0, rowB + sa1, rowB + sa0);
        }
      }
      var wSurfGeo = new THREE.BufferGeometry();
      wSurfGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wSurfPos), 3));
      wSurfGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wSurfCol), 3));
      wSurfGeo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(wSurfEdge), 1));
      if (wSurfGeo.setIndex) wSurfGeo.setIndex(wSurfIdx);
      var wSurfMesh = new THREE.Mesh(wSurfGeo, shaders.waterSurfaceMat);
      wSurfMesh.renderOrder = 1;
      group.add(wSurfMesh);

      var densePts = Math.round(basePts * 0.85);
      for (var i = 0; i < densePts; i++) {
        var a = hash(sSeed, i * 2 + 1, 1) * Math.PI * 2;
        var r = Math.sqrt(hash(sSeed, i * 2 + 2, 2));
        var scEdge = pondEdgeScale(a);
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
        var scRim = pondEdgeScale(raR);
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
        var scB = pondEdgeScale(baR);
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
        var kSc = pondEdgeScale(ka);
        var kx = lx + Math.cos(ka) * kr * rx * kSc;
        var kz = lz + Math.sin(ka) * kr * rz * kSc;
        var bedY = ly - (14 * (1 - kr * kr * 0.85) + 2);
        var kH = 5 + hash(sSeed, kp, 7) * 6;
        for (var ks = 0; ks < 6; ks++) {
          var ku = ks / 5;
          addWd(kx, bedY + ku * kH, kz, 0.07, 0.28 + ku * 0.12, 0.23, 0.38 * ku, kp + ks * 0.2);
        }
        if (kp % 3 === 0) addG(kx, bedY + kH * 0.72, kz, glintCol[0] * 0.7, glintCol[1] * 0.95, glintCol[2] * 0.9, 1.85);
      }
      // Glowing floating aquatic lotus buds & shoreline water-blooms inside realm ponds
      var bloomCount = Math.min(18, Math.max(6, Math.round(kelpCount * 0.65)));
      for (var blP = 0; blP < bloomCount; blP++) {
        var baP = hash(sSeed + 11, blP, 1) * Math.PI * 2;
        var brP = 0.25 + hash(sSeed + 11, blP, 2) * 0.64;
        var bSc = pondEdgeScale(baP);
        var bxP = lx + Math.cos(baP) * brP * rx * bSc, bzP = lz + Math.sin(baP) * brP * rz * bSc;
        if (Math.abs(bxP - pathX(bzP)) < 16) continue;
        for (var lpP = 0; lpP < 12; lpP++) {
          var laP = hash(sSeed + 11, blP * 14 + lpP, 3) * Math.PI * 2;
          var lrP = Math.sqrt(hash(sSeed + 11, blP * 14 + lpP, 4)) * 3.8;
          addS(bxP + Math.cos(laP) * lrP, ly + 0.16, bzP + Math.sin(laP) * lrP, 0.14, 0.46, 0.28, 1.45);
        }
        addG(bxP, ly + 0.55, bzP, blP % 2 === 0 ? 0.42 : 0.96, blP % 2 === 0 ? 0.96 : 0.68, blP % 2 === 0 ? 0.84 : 0.86, 2.35);
      }
      var stoneCount = Math.min(8, Math.max(3, Math.round(kelpCount / 3)));
      for (var st = 0; st < stoneCount; st++) {
        var saS = hash(sSeed + 7, st, 1) * Math.PI * 2;
        var srS = 0.25 + hash(sSeed + 7, st, 2) * 0.55;
        var sSc = pondEdgeScale(saS);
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

    // Deep continuous river with opaque reflective shader surface, deep canyon banks, & flowing highlights
    function addContinuousRiver(localCenterFn, halfWidth, darkCol, flowCol, bankCol, zInOff, zOutOff, yDepth) {
      var rStart = z0 + (zInOff === undefined ? 0 : zInOff);
      var rEnd = z1 - (zOutOff === undefined ? 0 : zOutOff);
      var depthBelow = yDepth || 18.0;
      var riverX = function (z) {
        return localCenterFn ? localCenterFn(z) : pathX(z) - 64;
      };
      var rSpan = Math.max(80, rEnd - rStart);
      var steps = Math.max(96, Math.round(rSpan / 3.2));

      // Solid opaque water ribbon mesh across the river channel so stars/void never show through!
      var ribSteps = Math.max(40, Math.round(rSpan / 14));
      var ribPos = [], ribCol = [], ribEdge = [], ribIdx = [];
      for (var ri = 0; ri <= ribSteps; ri++) {
        var uRib = ri / ribSteps;
        var zr = rStart + uRib * rSpan;
        var rxRib = riverX(zr), yRib = dy - depthBelow - 0.06;
        var wRib = halfWidth * 1.04;
        for (var colR = 0; colR < 5; colR++) {
          var sFrac = (colR / 4) * 2 - 1;
          ribPos.push(rxRib + sFrac * wRib, yRib, zr);
          ribCol.push(darkCol[0], darkCol[1], darkCol[2]);
          ribEdge.push(Math.abs(sFrac));
        }
        if (ri < ribSteps) {
          var r0 = ri * 5, r1 = (ri + 1) * 5;
          for (var cR = 0; cR < 4; cR++) {
            ribIdx.push(r0 + cR, r0 + cR + 1, r1 + cR + 1);
            ribIdx.push(r0 + cR, r1 + cR + 1, r1 + cR);
          }
        }
      }
      var ribGeo = new THREE.BufferGeometry();
      ribGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ribPos), 3));
      ribGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ribCol), 3));
      ribGeo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(ribEdge), 1));
      if (ribGeo.setIndex) ribGeo.setIndex(ribIdx);
      var ribMesh = new THREE.Mesh(ribGeo, shaders.waterSurfaceMat);
      ribMesh.renderOrder = 1;
      group.add(ribMesh);

      for (var iz = 0; iz < steps; iz++) {
        var uR = iz / (steps - 1);
        var z = rStart + uR * rSpan;
        var wNow = halfWidth;
        var rxC = riverX(z);
        var yLevel = dy - depthBelow;
        var samples = 16;
        for (var ix = 0; ix < samples; ix++) {
          var u = (ix / (samples - 1)) * 2 - 1 + (hash(sSeed, iz * 30 + ix, 1) - 0.5) * 0.14;
          var px = rxC + u * wNow;
          var pz = z + (hash(sSeed, iz * 30 + ix, 2) - 0.5) * 3.8;
          var ph = hash(sSeed, iz * 30 + ix, 3) * 6.283;
          addDW(px, yLevel + 0.06, pz, darkCol[0], darkCol[1], darkCol[2], ph);
          if (Math.abs(u) < 0.76 && (iz + ix) % 3 === 0) {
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

    // Solid elevated timber & stone bridge carrying the path cleanly OVER rivers & flooded basins
    function addRiverBridge(bz0, bz1, waterY, pierCount) {
      var bSpan = bz1 - bz0;
      var segs = Math.max(6, Math.round(bSpan / 36));
      for (var s = 0; s < segs; s++) {
        var zA = bz0 + (s / segs) * bSpan;
        var zB = bz0 + ((s + 1) / segs) * bSpan;
        var zM = (zA + zB) * 0.5;
        var deckSlab = new THREE.Mesh(new THREE.BoxGeometry(14.8, 1.8, (zB - zA) + 2.5), barkMat);
        deckSlab.position.set(pathX(zM), walkDeckY(zM) - 1.05, zM);
        deckSlab.rotation.y = Math.atan2(pathX(zB) - pathX(zA), zB - zA);
        deckSlab.rotation.x = -Math.atan2(walkDeckY(zB) - walkDeckY(zA), zB - zA);
        deckSlab.renderOrder = 1;
        group.add(deckSlab);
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

    function addOrganicTerrain(colLow, colHigh, pointCount, riverFn, riverHalfW, basinY) {
      // Solid opaque dark nocturnal terrain mesh underneath particle dots so terrain is NEVER see-through!
      var gxN = 48, gzN = 42;
      var tPos = [], tCol = [], tIdx = [];
      for (var izG = 0; izG <= gzN; izG++) {
        var gzT = z0 - 28 + (izG / gzN) * (span + 56);
        var pxC = pathX(gzT), pyC = walkDeckY(gzT);
        for (var ixG = 0; ixG <= gxN; ixG++) {
          var uX = (ixG / gxN) * 2 - 1;
          var gxT = pxC + Math.sign(uX) * Math.pow(Math.abs(uX), 1.45) * 440;
          var distT = Math.abs(gxT - pxC);
          var bank = smooth((distT - 10) / 55);
          var fbm = (Math.sin(gxT * 0.008 + gzT * 0.006) * 26 + Math.cos(gxT * 0.017 - gzT * 0.013) * 13 + Math.sin(gxT * 0.032 + gzT * 0.025) * 5.5 + 16) * bank;
          var tyG = pyC - 3.0 + fbm;
          var rInf = riverFn ? riverFn(gzT) : null;
          var rActive = riverFn ? Math.abs(gxT - rInf) : 999;
          var rHW = riverHalfW || 28;
          if (rActive < rHW + 14) {
            var carveR = 1 - smooth((rActive - rHW * 0.7) / (rHW * 0.3 + 14));
            tyG = tyG * (1 - carveR) + (pyC - 32) * carveR;
          }
          if (typeof basinY === 'number' && distT < 280) {
            var carveB = 1 - smooth((distT - 120) / 160);
            tyG = Math.min(tyG, basinY - 12 * carveB);
          }
          var tH = clamp((tyG - (pyC - 4)) / 42, 0, 1);
          tPos.push(gxT, tyG, gzT);
          tCol.push((colLow[0] * (1 - tH) + colHigh[0] * tH) * 0.24, (colLow[1] * (1 - tH) + colHigh[1] * tH) * 0.24, (colLow[2] * (1 - tH) + colHigh[2] * tH) * 0.24);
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
      tGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tCol), 3));
      if (tGeo.setIndex) tGeo.setIndex(tIdx);
      var tMesh = new THREE.Mesh(tGeo, terrainMeshMat);
      tMesh.renderOrder = 0;
      group.add(tMesh);

      for (var i = 0; i < pointCount; i++) {
        var uZ = hash(sSeed, i * 3 + 1, 1);
        if ((uZ < 0.08 && hash(sSeed, i, 9) > uZ * 12) || (uZ > 0.92 && hash(sSeed, i, 9) > (1 - uZ) * 12)) continue;
        var z = z0 + uZ * span;
        var pxC2 = pathX(z);
        var side = (i % 2 === 0 ? -1 : 1);
        var dist = 7 + Math.pow(hash(sSeed, i * 3 + 2, 2), 1.32) * 330;
        var x = pxC2 + side * dist;
        if (riverFn && Math.abs(x - riverFn(z)) < (riverHalfW || 24) + 4) continue;
        var bank2 = smooth((dist - 10) / 55);
        var fbm2 = (Math.sin(x * 0.008 + z * 0.006) * 26 + Math.cos(x * 0.017 - z * 0.013) * 13 + Math.sin(x * 0.032 + z * 0.025) * 5.5 + 16) * bank2;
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
        if (pondKeepOut && Math.hypot((fx - pondKeepOut[0]) / pondKeepOut[2], (fz - pondKeepOut[1]) / pondKeepOut[3]) < 1.12) continue;
        var bank = smooth((lane - 10) / 55);
        var fY = walkDeckY(fz) - 2.6 + (Math.sin(fx * 0.008 + fz * 0.006) * 24 + Math.cos(fx * 0.017 - fz * 0.013) * 12 + 10) * bank;
        var tierPick = hash(sSeed, ft, 14);
        var treeSc = tierPick < 0.25
          ? (0.48 + hash(sSeed, ft, 2) * 0.38)
          : (tierPick < 0.76
            ? (1.15 + hash(sSeed, ft, 2) * 0.85)
            : (2.75 + hash(sSeed, ft, 2) * 1.45));
        addTree(fx, fY, fz, treeSc, colLeaf, false);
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
          addG(gx + Math.cos(mAng) * mRad, gy + mH, gz + Math.sin(mAng) * mRad, gc[0], gc[1], gc[2], 2.5);
        }
      }
      sSeed += 41;
    }

    // Organic silky Northern Lights curtains placed visibly in the upper sky above the treetops (Acts 5..14)!
    function addAuroraCurtains(intensity) {
      if (intensity <= 0.02) return;
      var ribbons = Math.max(3, Math.round(3 + intensity * 6));
      var ptsPerRibbon = Math.round(280 + intensity * 520);
      for (var ac = 0; ac < ribbons; ac++) {
        var cOff = (ac - (ribbons - 1) * 0.5) * (72 - intensity * 10);
        var altBase = dy + 44 + (ac % 3) * 18 + (1 - intensity) * 20;
        var tall = 56 + intensity * 72;
        for (var p = 0; p < ptsPerRibbon; p++) {
          var uZ = hash(sSeed + ac * 17, p, 1);
          var az = z0 + 25 + uZ * (span - 30);
          var fold = Math.sin(az * 0.011 + ac * 1.35) * (88 + intensity * 70) + Math.cos(az * 0.023 - ac) * 28;
          var uH = Math.pow(hash(sSeed + ac * 17, p, 2), 0.78);
          var ax = pathX(az) + cOff + fold + (hash(sSeed + ac * 17, p, 3) - 0.5) * 16 + Math.sin(uH * 3.1 + az * 0.015) * 12;
          var ay = altBase + uH * tall + Math.cos(az * 0.013 + ac) * 12;
          var fadeEnv = Math.sin(uZ * Math.PI) * Math.sin(uH * Math.PI);
          var bri = (0.45 + 0.55 * fadeEnv) * (0.55 + 0.45 * intensity);
          var rCol = (ac % 2 === 0 ? (0.14 + uH * 0.30) : (0.32 + uH * 0.42)) * bri;
          var gCol = (0.98 - uH * 0.30) * bri;
          var bCol = (ac % 2 === 0 ? (0.62 + uH * 0.34) : (0.82 + uH * 0.18)) * bri;
          addWd(ax, ay, az, rCol, gCol, bCol, 7.5 * (0.4 + 0.6 * intensity), uZ * 8.0 + ac * 1.1 + hash(sSeed, p, 4) * 0.8);
          if (p % 4 === 0) addG(ax, ay, az, rCol * 0.55, gCol * 0.65, bCol * 0.65, 2.8);
        }
      }
      sSeed += 47;
    }

    // High overhead POI lantern (54u above ground — towering cleanly above trail & trees!)
    function addFantasyLantern(lx, ly, lz, glowCol) {
      var dir = lx > pathX(lz) ? -1 : 1;
      for (var p = 0; p < 58; p++) {
        var u = p / 57;
        var archX = Math.pow(u, 1.85) * 9.0 * dir;
        addS(lx + archX, ly + u * 58.0 + Math.sin(u * Math.PI) * 2.2, lz, 0.28, 0.20, 0.14, 1.65);
      }
      var tipX = lx + 9.0 * dir, tipY = ly + 54.0;
      addS(tipX, tipY + 2.6, lz, 0.32, 0.28, 0.24, 1.5);
      for (var h = 0; h < 36; h++) {
        var ang = hash(sSeed, h, 1) * Math.PI * 2, rad = hash(sSeed, h, 2) * 2.8;
        addG(tipX + Math.cos(ang) * rad, tipY + (hash(sSeed, h, 3) - 0.5) * 3.4, lz + Math.sin(ang) * rad, glowCol[0], glowCol[1], glowCol[2], 6.0);
      }
    }

    // Continuous solid walkway / boardwalk / stone trail seamlessly connecting every realm and bridge!
    function addNaturalPath(kind, pathCol, accentCol) {
      var deckSegs = 120;
      var dPos = [], dCol = [], dIdx = [];
      for (var ds = 0; ds <= deckSegs; ds++) {
        var dz = z0 + (ds / deckSegs) * span;
        var dxP = pathX(dz), dyP = walkDeckY(dz) - 0.16;
        var halfW = kind === 'boardwalk' ? 6.8 : 7.4;
        for (var sideD = -1; sideD <= 1; sideD += 2) {
          dPos.push(dxP + sideD * halfW, dyP, dz);
          dCol.push(pathCol[0] * 0.42, pathCol[1] * 0.42, pathCol[2] * 0.42);
        }
        if (ds < deckSegs) {
          var v0 = ds * 2, v1 = v0 + 2;
          dIdx.push(v0, v0 + 1, v1 + 1, v0, v1 + 1, v1);
        }
      }
      var dGeo = new THREE.BufferGeometry();
      dGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dPos), 3));
      dGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dCol), 3));
      if (dGeo.setIndex) dGeo.setIndex(dIdx);
      var dMesh = new THREE.Mesh(dGeo, terrainMeshMat);
      dMesh.renderOrder = 1;
      group.add(dMesh);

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
      addOrganicTerrain([0.08, 0.18, 0.16], [0.16, 0.28, 0.26], 6400, null, 0, dy - 4.2);
      addCliffMound(cx - 120, dy - 8, zMid - 90, 72, 185, 165, [0.20, 0.26, 0.34], [0.36, 0.44, 0.52], 3400);
      addCliffMound(cx + 215, dy - 8, zMid + 60, 78, 195, 175, [0.20, 0.26, 0.34], [0.36, 0.44, 0.52], 3400);
      for (var w = 0; w < 14; w++) {
        var side0 = w % 2 === 0 ? -1 : 1;
        var wz0 = z0 + 50 + w * 54, wx0 = pathX(wz0) + side0 * (46 + hash(sSeed, w, 1) * 55);
        var riv0 = riverInfoAt(wz0, pathX);
        if (riv0 && Math.abs(wx0 - riv0.x) < riv0.halfW + 22) continue;
        if (Math.hypot((wx0 - (cx + 150)) / 132, (wz0 - zMid) / 258) < 1.05) continue;
        addTree(wx0, dy - 2.4, wz0, 1.35, [0.20, 0.52, 0.44], true);
      }
      addPersistentForest(null, 0, [cx + 150, zMid, 132, 258], [0.12, 0.40, 0.30]);
      addFantasyLantern(pathX(zMid) - 18, dy - 2, zMid, [0.98, 0.80, 0.46]);
    } else if (realmIdx === 1) {
      // 05 // TWIN FALLS GORGE (visible moonlit cliffs -> twin waterfalls -> plunge pond -> deep continuous outflow river UNDER raised bridge!)
      addBackdropRange([0.12, 0.17, 0.22], [0.30, 0.40, 0.48], 430);
      var plungeZ = z0 + 280;
      var bridgeZ0 = z0 + 540, bridgeZ1 = z0 + 760;
      var r1 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) - 82);
      }, 32, [0.02, 0.08, 0.14], [0.48, 0.86, 0.96], [0.18, 0.25, 0.24], 280, 0, 18.0);
      addNaturalPath('trail', [0.20, 0.22, 0.24], [0.55, 0.86, 0.98]);
      addRiverBridge(bridgeZ0, bridgeZ1, dy - 18.0, 3);
      addPond(cx - 82, dy - 18.0, plungeZ, 68, 108, [0.02, 0.09, 0.15], [0.58, 0.92, 0.98], 4600, [[cx - 82, plungeZ - 24], [cx - 76, plungeZ + 32]]);
      addOrganicTerrain([0.10, 0.16, 0.20], [0.22, 0.30, 0.34], 6600, r1, 36, dy - 18.0);
      addCliffMound(cx - 148, dy - 20, plungeZ - 28, 72, 175, 118, [0.22, 0.28, 0.36], [0.38, 0.48, 0.56], 3400);
      addCliffMound(cx - 138, dy - 20, plungeZ + 62, 64, 150, 96, [0.22, 0.28, 0.36], [0.36, 0.46, 0.54], 2800);
      addCliffMound(cx + 125, dy - 12, zMid + 20, 70, 145, 150, [0.18, 0.24, 0.32], [0.34, 0.42, 0.48], 2600);
      addSpillwayCascade(cx - 134, cx - 94, dy + 84, plungeZ - 26, 20, dy - 18.0, [0.62, 0.90, 1.0], 1300);
      addSpillwayCascade(cx - 126, cx - 90, dy + 66, plungeZ + 34, 16, dy - 18.0, [0.58, 0.88, 0.98], 1100);
      addPersistentForest(r1, 36, [cx - 82, plungeZ, 78, 115], [0.11, 0.36, 0.28]);
      addAuroraCurtains(0.28);
    } else if (realmIdx === 2) {
      // 06 // BIOLUMINESCENT REED RIVER (continuous deep valley river seamlessly flowing from Realm 1 UNDER a raised timber bridge!)
      addBackdropRange([0.08, 0.14, 0.16], [0.22, 0.34, 0.38], 350);
      var r2 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) + 76);
      }, 34, [0.02, 0.08, 0.12], [0.36, 0.92, 0.82], [0.12, 0.28, 0.22], 0, 0, 18.0);
      addNaturalPath('boardwalk', [0.20, 0.26, 0.22], [0.42, 0.95, 0.82]);
      addRiverBridge(z0 + 280, z0 + 520, dy - 18.0, 3);
      addPond(cx - 115, dy - 18.0, zMid + 160, 60, 88, [0.02, 0.08, 0.11], [0.38, 0.92, 0.82], 2600, [[cx - 108, zMid + 160]]);
      addOrganicTerrain([0.06, 0.16, 0.14], [0.12, 0.28, 0.22], 5800, r2, 38, dy - 18.0);
      addPersistentForest(r2, 38, [cx - 115, zMid + 160, 68, 95], [0.10, 0.42, 0.32]);
      for (var rd = 0; rd < 620; rd++) {
        var rz2 = z0 + hash(sSeed, rd, 1) * span, rs = rd % 2 === 0 ? -1 : 1;
        var rx2 = r2(rz2) + rs * (35 + hash(sSeed, rd, 2) * 18);
        if (Math.abs(rx2 - pathX(rz2)) < 16) continue;
        var rh = 9 + hash(sSeed, rd, 3) * 10;
        for (var rk = 0; rk < 7; rk++) {
          var u = rk / 6;
          addWd(rx2, dy - 17.6 + u * rh, rz2, 0.16 + 0.22 * u, 0.56 + 0.36 * u, 0.45 + 0.35 * u, 0.7 * u, rd * 0.4);
        }
        addG(rx2, dy - 17.6 + rh, rz2, 0.36, 0.96, 0.82, 2.2);
      }
      addAuroraCurtains(0.55);
    } else if (realmIdx === 3) {
      // 07 // AURORA MARSH (sweeping silky Northern Light curtains above a mossy-banked marsh cove beside the dry boardwalk)
      addBackdropRange([0.08, 0.14, 0.18], [0.24, 0.40, 0.38], 390);
      addNaturalPath('boardwalk', [0.22, 0.24, 0.26], [0.46, 0.96, 0.76]);
      addPond(cx + 135, dy - 4.4, zMid - 10, 112, 220, [0.03, 0.09, 0.12], [0.36, 0.86, 0.68], 5200, [[cx + 120, zMid]]);
      addOrganicTerrain([0.07, 0.16, 0.14], [0.12, 0.24, 0.22], 5800, null, 0, dy - 4.4);
      for (var t3 = 0; t3 < 12; t3++) {
        var tz3 = z0 + 50 + t3 * 65, tx3 = pathX(tz3) + (t3 % 2 === 0 ? -74 : 78);
        var riv3 = riverInfoAt(tz3, pathX);
        if (riv3 && Math.abs(tx3 - riv3.x) < riv3.halfW + 22) continue;
        if (Math.hypot((tx3 - (cx + 135)) / 120, (tz3 - (zMid - 10)) / 230) < 1.05) continue;
        addTree(tx3, dy - 2.2, tz3, 1.3, [0.12, 0.30, 0.26], false);
      }
      addPersistentForest(null, 0, [cx + 135, zMid - 10, 120, 230], [0.11, 0.34, 0.26]);
      addAuroraCurtains(0.88);
    } else if (realmIdx === 4) {
      // 08 // SKY-ARCH FALLS & BIOLUMINESCENT GORGE (deep 20u canyon river UNDER elevated sky-bridge, flowing continuously into Realm 5!)
      addBackdropRange([0.12, 0.22, 0.28], [0.36, 0.54, 0.58], 560);
      var r6 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : pathX(z);
      }, 42, [0.02, 0.09, 0.17], [0.42, 0.96, 0.92], [0.18, 0.32, 0.34], 0, 0, 20.0);
      addNaturalPath('boardwalk', [0.24, 0.30, 0.34], [0.42, 0.98, 0.92]);
      addRiverBridge(z0 + 120, z1 - 120, dy - 20.0, 6);
      addPond(cx, dy - 20.0, zMid, 125, 205, [0.02, 0.09, 0.17], [0.44, 0.98, 0.94], 5400, [[cx - 72, zMid - 30], [cx + 72, zMid + 40]]);
      addOrganicTerrain([0.09, 0.18, 0.22], [0.20, 0.34, 0.38], 5200, r6, 46, dy - 20.0);
      addMountainPeak(cx - 175, dy - 24, zMid - 30, 130, 420, 220, [0.18, 0.28, 0.34], [0.36, 0.52, 0.58], 4000);
      addMountainPeak(cx + 180, dy - 24, zMid + 40, 130, 440, 220, [0.18, 0.28, 0.34], [0.36, 0.52, 0.58], 4000);
      addSpillwayCascade(cx - 126, cx - 84, dy + 106, zMid - 30, 24, dy - 20.0, [0.48, 0.98, 0.96], 1300);
      addSpillwayCascade(cx + 128, cx + 86, dy + 112, zMid + 40, 24, dy - 20.0, [0.48, 0.98, 0.96], 1300);
      for (var bv = 0; bv < 420; bv++) {
        var sideB = bv % 2 === 0 ? -1 : 1;
        var bzB = z0 + 60 + hash(sSeed, bv, 1) * (span - 120);
        var bxB = pathX(bzB) + sideB * (88 + hash(sSeed, bv, 2) * 58);
        var byB = dy + hash(sSeed, bv, 3) * 145;
        addG(bxB, byB, bzB, bv % 3 === 0 ? 0.34 : 0.46, 0.98, bv % 3 === 0 ? 0.78 : 0.96, 2.5);
      }
      addPersistentForest(r6, 48, [cx, zMid, 135, 215], [0.10, 0.40, 0.34]);
      addAuroraCurtains(1.00);
    } else if (realmIdx === 5) {
      // 09 // BANYAN ROOT CROSSING (continuous deep river seamlessly sweeping UNDER a raised banyan-root bridge!)
      addBackdropRange([0.07, 0.14, 0.12], [0.18, 0.30, 0.26], 340);
      var r8 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) - 58);
      }, 36, [0.02, 0.08, 0.09], [0.32, 0.72, 0.56], [0.12, 0.24, 0.16], 0, 0, 18.0);
      addNaturalPath('boardwalk', [0.24, 0.20, 0.14], [0.52, 0.92, 0.68]);
      addRiverBridge(z0 + 280, z0 + 540, dy - 18.0, 3);
      addOrganicTerrain([0.06, 0.15, 0.12], [0.12, 0.24, 0.18], 5600, r8, 40, dy - 18.0);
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
      addAuroraCurtains(0.76);
    } else if (realmIdx === 6) {
      // 10 // HOT SPRING TERRACES (distinct steaming mineral pools beside dry rocky trail)
      addBackdropRange([0.12, 0.12, 0.16], [0.28, 0.24, 0.30], 390);
      addNaturalPath('trail', [0.24, 0.22, 0.22], [0.98, 0.72, 0.46]);
      addOrganicTerrain([0.14, 0.14, 0.16], [0.26, 0.22, 0.24], 5600, null, 0, dy - 3.6);
      var poolSpecs = [[-76, z0 + 210, 36], [76, z0 + 320, 40], [-78, z0 + 480, 42], [78, z0 + 610, 38]];
      for (var ps = 0; ps < poolSpecs.length; ps++) {
        var sp = poolSpecs[ps], px9 = pathX(sp[1]) + sp[0], pz9 = sp[1], pr9 = sp[2], py9 = dy - 3.6 + ps * 0.4;
        addPond(px9, py9, pz9, pr9, pr9 * 0.85, [0.06, 0.16, 0.22], [0.48, 0.94, 0.98], 1050, [[px9, pz9]]);
        for (var sm = 0; sm < 80; sm++) {
          var sa = hash(sSeed, ps * 100 + sm, 1) * Math.PI * 2, sr = hash(sSeed, ps * 100 + sm, 2) * pr9 * 0.65;
          addSt(px9 + Math.cos(sa) * sr, py9 + 0.5, pz9 + Math.sin(sa) * sr, 0, 11, 0, 1.0, 0.72, 0.82, 0.92, hash(sSeed, sm, 5));
        }
      }
      var bx9 = cx + 58, bz9 = zMid + 20;
      addCliffMound(bx9, dy - 10, bz9, 30, 8.8, 34, [0.22, 0.24, 0.28], [0.32, 0.34, 0.38], 520);
      for (var cp = 0; cp < 4; cp++) {
        var ox = cp < 2 ? -16 : 16, oz = cp % 2 === 0 ? -20 : 20;
        addColumn(bx9 + ox, dy - 4, bz9 + oz, 1.0, 0.8, 26, [0.34, 0.22, 0.14], 75, true);
        addG(bx9 + ox, dy + 17, bz9 + oz, 0.98, 0.78, 0.44, 2.6);
      }
      for (var rf = 0; rf < 620; rf++) {
        var u9 = (hash(sSeed, rf, 1) - 0.5) * 2, v9 = (hash(sSeed, rf, 2) - 0.5) * 2;
        var peak9 = 1 - Math.max(Math.abs(u9), Math.abs(v9)), eaveLift = Math.pow(Math.max(Math.abs(u9), Math.abs(v9)), 3) * 4.5;
        addS(bx9 + u9 * 26, dy + 20 + peak9 * 14 + eaveLift, bz9 + v9 * 30, 0.36, 0.24, 0.18, 1.45);
      }
      addFantasyLantern(bx9 - 18, dy - 2, bz9, [0.98, 0.76, 0.42]);
      addPersistentForest(null, 0, [cx + 58, zMid + 20, 95, 95], [0.14, 0.34, 0.26]);
      addAuroraCurtains(0.62);
    } else if (realmIdx === 7) {
      // 11 // SUNKEN BELL-TOWER FORD (elevated stone bridge spanning high over the sunken cloister lake; tower rooted to lakebed!)
      addBackdropRange([0.08, 0.12, 0.18], [0.24, 0.30, 0.40], 390);
      addNaturalPath('boardwalk', [0.22, 0.24, 0.28], [0.96, 0.80, 0.46]);
      addRiverBridge(z0 + 80, z1 - 80, dy - 6.5, 5);
      addPond(cx, dy - 6.5, zMid, 210, 295, [0.03, 0.07, 0.14], [0.76, 0.84, 0.96], 5800, [[cx + 56, zMid]]);
      addOrganicTerrain([0.08, 0.12, 0.18], [0.16, 0.20, 0.28], 4200, null, 0, dy - 6.5);
      var bx11 = cx + 56, bz11 = zMid;
      // Stepped submerged stone foundation & solid cylindrical dark slate belfry shaft rooted deep into lakebed (never floats!)
      addCliffMound(bx11, dy - 18, bz11, 24, 14, 24, [0.18, 0.22, 0.28], [0.30, 0.34, 0.42], 620);
      var belfryCore = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 14.5, 94, 8), stoneDarkMat);
      belfryCore.position.set(bx11, dy + 29, bz11);
      belfryCore.renderOrder = 0;
      group.add(belfryCore);
      var offsets = [[-12, -12], [12, -12], [-12, 12], [12, 12]];
      for (var oc = 0; oc < 4; oc++) addColumn(bx11 + offsets[oc][0], dy - 16, bz11 + offsets[oc][1], 3.2, 2.2, 90, [0.34, 0.38, 0.46], 250, true);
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
    } else if (realmIdx === 8) {
      // 12 // VIADUCT OF MIST & RAIN (deep river recessed cleanly in canyon on the left, seamlessly entering Cavern River!)
      addBackdropRange([0.08, 0.11, 0.16], [0.22, 0.28, 0.36], 410);
      var r12 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) - 66);
      }, 28, [0.03, 0.07, 0.13], [0.54, 0.78, 0.94], [0.16, 0.20, 0.26], 0, 0, 14.0);
      addNaturalPath('trail', [0.22, 0.24, 0.28], [0.66, 0.82, 0.96]);
      addOrganicTerrain([0.08, 0.11, 0.16], [0.16, 0.20, 0.26], 5200, r12, 34, null);
      for (var va = 0; va < 8; va++) {
        var vz = z0 + 55 + va * 102, vxP = pathX(vz) - 92;
        addColumn(vxP, dy - 16, vz, 5.4, 4.0, 118, [0.34, 0.38, 0.46], 280, true);
        if (va % 3 === 1) addG(vxP, dy + 105, vz, 0.96, 0.82, 0.54, 3.0);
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
    } else if (realmIdx === 9) {
      // 13 // STARLIT CAVERN RIVER (underground river continuing seamlessly from Viaduct in a deep carved cavern channel on the left!)
      var r13 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : (pathX(z) - 66);
      }, 28, [0.02, 0.05, 0.12], [0.44, 0.78, 0.96], [0.14, 0.16, 0.22], 0, 0, 14.0);
      addNaturalPath('trail', [0.16, 0.18, 0.24], [0.58, 0.86, 1.0]);
      addOrganicTerrain([0.07, 0.08, 0.13], [0.14, 0.16, 0.24], 4600, r13, 32, null);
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
    } else if (realmIdx === 10 || realmIdx === 11) {
      // 14 & 15 // STEPPING INTO A NEW DIMENSION: Inside-a-Black-Hole Basin + Orbiting Companion Black Holes around a Colossal Sky Singularity!
      var isAct14 = realmIdx === 10;
      addAuroraCurtains(isAct14 ? 0.08 : 0);

      // Shared Colossal Gargantuan Black Hole far out in the sky + 5 smaller black holes orbiting high overhead (never on the path!)
      if (isAct14) {
        var megaZ = z1 + 980;
        var megaX = pathX(megaZ) + 45;
        var megaY = dy + 310;
        var megaOcc = new THREE.Mesh(new THREE.SphereGeometry(84, 24, 24), new THREE.MeshBasicMaterial({ color: 0x020205 }));
        megaOcc.position.set(megaX, megaY, megaZ); megaOcc.renderOrder = 0; group.add(megaOcc);
        // Colossal central accretion disk & blazing gravitational photon ring
        for (var mbh = 0; mbh < 2400; mbh++) {
          var mRad = 92 + Math.pow(hash(sSeed, mbh, 1), 1.55) * 190;
          var mPh = hash(sSeed, mbh, 2) * Math.PI * 2;
          var mSpd = 0.42 * (100 / mRad);
          var mHeat = 1 - clamp((mRad - 92) / 190, 0, 1);
          addOrbPt(megaX, megaY, megaZ, 1.32, 0.14, 0.20, mRad, mSpd, mPh, 0.92 + 0.08 * mHeat, 0.42 + 0.48 * mHeat, 0.32 + 0.62 * (1 - mHeat), 2.1 + mHeat * 1.8);
        }
        for (var mgr = 0; mgr < 720; mgr++) {
          var mLens = 88 + hash(sSeed, mgr, 3) * 11.0;
          addOrbPt(megaX, megaY, megaZ, 0.08, 0.04, 0.10, mLens, 0.32, hash(sSeed, mgr, 4) * Math.PI * 2, 1.0, 0.88, 0.66, 2.4);
        }
        // 5 smaller black holes orbiting high around the colossal singularity (kept high above ground/path!)
        var compSpecs = [
          { orbitR: 220, orbitSpd: 0.12, orbitPh: 0.3, bhR: 18, tilt: [1.15, 0.3, 0.2], c: [0.98, 0.68, 0.38] },
          { orbitR: 255, orbitSpd: -0.09, orbitPh: 1.7, bhR: 22, tilt: [0.85, -0.4, 0.5], c: [0.74, 0.54, 1.0] },
          { orbitR: 280, orbitSpd: 0.10, orbitPh: 3.1, bhR: 16, tilt: [1.4, 0.2, -0.4], c: [0.48, 0.90, 1.0] },
          { orbitR: 240, orbitSpd: -0.14, orbitPh: 4.5, bhR: 20, tilt: [0.95, 0.5, 0.1], c: [0.98, 0.52, 0.72] },
          { orbitR: 300, orbitSpd: 0.08, orbitPh: 5.4, bhR: 17, tilt: [1.22, -0.2, 0.3], c: [0.96, 0.84, 0.54] }
        ];
        for (var ci = 0; ci < compSpecs.length; ci++) {
          var cp = compSpecs[ci];
          for (var dCore = 0; dCore < 90; dCore++) {
            var dcR = Math.pow(hash(sSeed, ci * 100 + dCore, 5), 0.5) * (cp.bhR * 0.85);
            addOrbPt(megaX, megaY, megaZ, hash(sSeed, dCore, 6) * 3.1, hash(sSeed, dCore, 7) * 3.1, 0, dcR, 0.15, hash(sSeed, dCore, 8) * 6.28, 0.01, 0.01, 0.03, 3.8, cp.orbitR, cp.orbitSpd, cp.orbitPh);
          }
          for (var crPt = 0; crPt < 220; crPt++) {
            var rComp = cp.bhR + Math.pow(hash(sSeed, ci * 300 + crPt, 9), 1.4) * (cp.bhR * 1.9);
            var phComp = hash(sSeed, ci * 300 + crPt, 10) * Math.PI * 2;
            var hComp = 1 - (rComp - cp.bhR) / (cp.bhR * 1.9);
            addOrbPt(megaX, megaY, megaZ, cp.tilt[0], cp.tilt[1], cp.tilt[2], rComp, 0.85 * (cp.bhR / rComp), phComp, cp.c[0] * (0.7 + 0.3 * hComp), cp.c[1] * (0.65 + 0.35 * hComp), cp.c[2], 1.8 + hComp * 1.1, cp.orbitR, cp.orbitSpd, cp.orbitPh);
          }
        }
      }

      // High-altitude surrounding horizon ring canopy (kept high overhead so nothing intersects the boardwalk!)
      var wrapCenterZ = zMid + 40;
      for (var ew = 0; ew < 780; ew++) {
        var ewRad = 240 + hash(sSeed, ew, 11) * 115;
        var ewPh = hash(sSeed, ew, 12) * Math.PI * 2;
        var isGold = ew % 3 !== 0;
        addOrbPt(cx, dy + 110, wrapCenterZ, 1.48, 0.12 + (ew % 5) * 0.05, -0.10, ewRad, 0.14 + (ew % 4) * 0.03, ewPh, isGold ? 0.96 : 0.64, isGold ? 0.72 : 0.44, isGold ? 0.38 : 0.98, 2.2);
      }
      // Upward anti-gravity dimensional dust & warped rift embers across both Act 14 & Act 15
      for (var ag = 0; ag < 260; ag++) {
        var agz = z0 + 20 + hash(sSeed, ag, 13) * (span - 40);
        var agx = pathX(agz) + (hash(sSeed, ag, 14) - 0.5) * 320;
        addSt(agx, dy - 2, agz, (hash(sSeed, ag, 15) - 0.5) * 18, 65 + hash(sSeed, ag, 16) * 75, (hash(sSeed, ag, 17) - 0.5) * 18, 1.0, ag % 2 === 0 ? 0.76 : 0.98, ag % 2 === 0 ? 0.54 : 0.78, ag % 2 === 0 ? 1.0 : 0.44, hash(sSeed, ag, 18));
      }

      if (isAct14) {
        // 14 // SINGULARITY HARBOR — Elevated Causeway Bridge + High Sky-Vault Threshold Arch (never cutting the path!)
        addBackdropRange([0.07, 0.06, 0.16], [0.26, 0.22, 0.44], 420);
        addNaturalPath('boardwalk', [0.22, 0.20, 0.28], [0.96, 0.80, 0.56]);
        addRiverBridge(z0 + 90, z1 - 90, dy - 6.5, 5);
        addPond(cx, dy - 6.5, zMid, 225, 310, [0.02, 0.04, 0.10], [0.78, 0.74, 0.98], 6200, [[cx, zMid]]);
        addOrganicTerrain([0.06, 0.05, 0.14], [0.18, 0.14, 0.32], 3200, null, 0, dy - 6.5);
        // High sky-vault portal framing the heavens ABOVE the bridge (bottom sits well above walkway!)
        var pZ = z0 + 95, pX = pathX(pZ);
        for (var pr = 0; pr < 360; pr++) {
          var pAng = (pr / 360) * Math.PI * 2;
          addOrbPt(pX, dy + 68, pZ, 0.04, 0.02, 0.0, 44 + (pr % 5) * 2.4, (pr % 2 === 0 ? 0.55 : -0.45), pAng, pr % 2 === 0 ? 0.54 : 0.98, pr % 2 === 0 ? 0.88 : 0.72, 1.0, 2.4);
        }
        addColumn(cx - 88, dy - 18, zMid - 20, 8.8, 4.4, 114, [0.24, 0.24, 0.36], 320, true);
        addG(cx - 88, dy + 96, zMid - 20, 0.96, 0.84, 0.52, 4.0);
        addColumn(cx + 92, dy - 18, zMid + 30, 8.8, 4.4, 114, [0.24, 0.24, 0.36], 320, true);
        addG(cx + 92, dy + 96, zMid + 30, 0.96, 0.84, 0.52, 4.0);
        addPersistentForest(null, 0, [cx, zMid, 245, 340], [0.14, 0.28, 0.36]);
      } else {
        // 15 // CRYSTAL ENERGY BASIN — Warped Dimensional Amethyst Spires + Off-Path Arcane Core under Orbiting Black Holes!
        addBackdropRange([0.14, 0.08, 0.26], [0.42, 0.24, 0.62], 450);
        addNaturalPath('trail', [0.22, 0.18, 0.32], [0.86, 0.54, 1.0]);
        addOrganicTerrain([0.13, 0.08, 0.22], [0.28, 0.16, 0.44], 5800, null, 0, null);
        for (var cr15 = 0; cr15 < 26; cr15++) {
          var cz15 = z0 + 40 + cr15 * 30, cs15 = cr15 % 2 === 0 ? -1 : 1;
          var cx15 = pathX(cz15) + cs15 * (48 + hash(sSeed, cr15, 1) * 66), ch15 = 52 + hash(sSeed, cr15, 2) * 92;
          if (Math.abs(cx15 - (cx - 125)) < 46 && Math.abs(cz15 - zMid) < 46) continue;
          addColumn(cx15, dy - 6, cz15, 8.4, 0.6, ch15 + 3, [0.68, 0.40, 0.96], 250, true);
          addG(cx15, dy + ch15 * 0.85, cz15, 0.88, 0.56, 1.0, 3.4);
          for (var en = 0; en < 36; en++) {
            var ea15 = hash(sSeed, cr15 * 50 + en, 1) * Math.PI * 2;
            addSt(cx15 + Math.cos(ea15) * 3, dy + ch15 * 0.6, cz15 + Math.sin(ea15) * 3, Math.cos(ea15) * 14, 42 + hash(sSeed, en, 2) * 24, Math.sin(ea15) * 14, 1.0, 0.82, 0.54, 1.0, hash(sSeed, en, 3));
          }
        }
        // Floating warped dimensional shards suspended in zero-gravity above the canyon
        for (var sh15 = 0; sh15 < 14; sh15++) {
          var sz15 = z0 + 60 + sh15 * 52, ss15 = sh15 % 2 === 0 ? -1 : 1;
          var sx15 = pathX(sz15) + ss15 * (38 + hash(sSeed, sh15, 4) * 58);
          var sy15 = dy + 44 + hash(sSeed, sh15, 5) * 48;
          addCliffMound(sx15, sy15, sz15, 8, 16, 8, [0.22, 0.14, 0.36], [0.76, 0.54, 1.0], 120);
        }
        // 3-Circle Arcane Core positioned cleanly off the path on the left vista (never sliced or blocking the trail!)
        var orbX = cx - 125, orbY = dy + 68, orbZ = zMid;
        addG(orbX, orbY, orbZ, 0.92, 0.72, 1.0, 5.4);
        var orbRings = [
          { r: 30, tx: 0.45, ty: 0.2, tz: 0.1, spd: 0.55, c: [0.86, 0.54, 1.0] },
          { r: 22, tx: -0.65, ty: 0.4, tz: -0.3, spd: -0.78, c: [0.54, 0.90, 1.0] },
          { r: 15, tx: 0.2, ty: -0.8, tz: 0.5, spd: 1.05, c: [0.98, 0.76, 0.96] }
        ];
        for (var ori = 0; ori < orbRings.length; ori++) {
          var or = orbRings[ori];
          for (var op = 0; op < 220; op++) {
            addOrbPt(orbX, orbY, orbZ, or.tx, or.ty, or.tz, or.r, or.spd, (op / 220) * Math.PI * 2, or.c[0], or.c[1], or.c[2], 2.2);
          }
        }
        addPersistentForest(null, 0, null, [0.20, 0.26, 0.42]);
      }
    } else if (realmIdx === 12) {
      // 16 // TIDAL CAUSEWAY & DUSK REEF (elevated causeway bridge above the clear coral lagoon!)
      addBackdropRange([0.08, 0.14, 0.20], [0.24, 0.34, 0.40], 370);
      addNaturalPath('trail', [0.30, 0.26, 0.22], [0.46, 0.92, 0.88]);
      addRiverBridge(z0 + 80, z1 - 80, dy - 6.0, 5);
      addPond(cx, dy - 6.0, zMid, 210, 295, [0.02, 0.08, 0.14], [0.46, 0.88, 0.94], 5800, [[cx - 52, zMid - 40], [cx + 55, zMid + 45]]);
      addOrganicTerrain([0.08, 0.14, 0.18], [0.16, 0.22, 0.28], 3800, null, 0, dy - 6.0);
      for (var rf16 = 0; rf16 < 20; rf16++) {
        var rz16 = z0 + 40 + rf16 * 38, side16 = rf16 % 2 === 0 ? -1 : 1;
        var rx16 = pathX(rz16) + side16 * (42 + hash(sSeed, rf16, 1) * 48);
        addCliffMound(rx16, dy - 12, rz16, 28, 22, 30, [0.18, 0.20, 0.26], [0.24, 0.44, 0.48], 340);
        for (var sf = 0; sf < 30; sf++) {
          var ang16 = hash(sSeed, rf16 * 30 + sf, 2) * Math.PI * 2, r16 = 3 + hash(sSeed, rf16 * 30 + sf, 3) * 12, sh16 = 4 + hash(sSeed, rf16 * 30 + sf, 4) * 7;
          addWd(rx16 + Math.cos(ang16) * r16, dy - 3 + sh16, rz16 + Math.sin(ang16) * r16, 0.34, 0.86, 0.84, 0.8, rf16 + sf * 0.2);
        }
      }
      addPersistentForest(null, 0, [cx, zMid, 215, 300], [0.11, 0.38, 0.32]);
    } else if (realmIdx === 13) {
      // 17 // VEIL FJORD CASCADES (towering lit cliffs -> twin cascades -> plunge basin -> deep fjord river UNDER elevated bridge!)
      addBackdropRange([0.14, 0.20, 0.28], [0.36, 0.46, 0.58], 490);
      var r17 = addContinuousRiver(function (z) {
        var inf = riverInfoAt(z, pathX);
        return inf ? inf.x : pathX(z);
      }, 50, [0.02, 0.08, 0.16], [0.58, 0.86, 0.98], [0.16, 0.22, 0.28], 0, 0, 18.0);
      addNaturalPath('boardwalk', [0.22, 0.26, 0.30], [0.68, 0.90, 1.0]);
      addRiverBridge(z0 + 110, z1 - 110, dy - 18.0, 5);
      addPond(cx, dy - 18.0, zMid, 120, 185, [0.02, 0.08, 0.16], [0.62, 0.92, 1.0], 3400, [[cx - 64, zMid - 12], [cx + 66, zMid + 35]]);
      addOrganicTerrain([0.08, 0.12, 0.18], [0.18, 0.26, 0.34], 4200, r17, 54, dy - 18.0);
      addMountainPeak(cx - 165, dy - 20, zMid - 15, 120, 390, 230, [0.18, 0.24, 0.32], [0.36, 0.48, 0.58], 4000);
      addMountainPeak(cx + 168, dy - 20, zMid + 20, 120, 370, 230, [0.18, 0.24, 0.32], [0.36, 0.48, 0.58], 4000);
      addSpillwayCascade(cx - 120, cx - 74, dy + 118, zMid - 12, 20, dy - 18.0, [0.68, 0.92, 1.0], 1300);
      addSpillwayCascade(cx + 122, cx + 76, dy + 110, zMid + 35, 18, dy - 18.0, [0.68, 0.92, 1.0], 1200);
      addPersistentForest(r17, 56, [cx, zMid, 122, 185], [0.11, 0.35, 0.30]);
    } else if (realmIdx === 14) {
      // 18 // THE HALF-SUNKEN ORRERY (elevated sanctuary bridge over the golden mirror basin; Orrery rooted solidly on island plinth off-path!)
      addBackdropRange([0.10, 0.13, 0.20], [0.28, 0.34, 0.46], 440);
      addNaturalPath('boardwalk', [0.26, 0.22, 0.16], [0.98, 0.84, 0.50]);
      addRiverBridge(z0 + 80, z1 - 80, dy - 6.5, 5);
      addPond(cx, dy - 6.5, zMid, 245, 345, [0.03, 0.06, 0.12], [0.92, 0.80, 0.52], 6400, [[cx + 114, zMid + 25]]);
      addOrganicTerrain([0.08, 0.12, 0.16], [0.16, 0.22, 0.26], 3800, null, 0, dy - 6.5);
      var ox19 = cx + 114, oz19 = zMid + 25;
      addCliffMound(ox19, dy - 18, oz19, 46, 18, 46, [0.20, 0.22, 0.28], [0.30, 0.32, 0.38], 1100);
      for (var p19 = 0; p19 < 12; p19++) {
        var pa19 = (p19 / 12) * Math.PI * 2;
        var px19 = ox19 + Math.cos(pa19) * 114, pz19 = oz19 + Math.sin(pa19) * 114;
        if (Math.abs(px19 - pathX(pz19)) < 22) continue;
        addColumn(px19, dy - 16, pz19, 3.4, 2.3, 68, [0.28, 0.30, 0.38], 150, true);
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
          addOrbPt(ox19, dy + 44, oz19, rg.tx, rg.ty, rg.tz, rg.r, rg.spd, (rp19 / rg.pts) * Math.PI * 2, 0.96, 0.80, 0.44, 2.3);
        }
      }
      addG(ox19, dy + 44, oz19, 1.0, 0.90, 0.62, 5.2);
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

    return {
      group: group, meta: meta, zMin: z0 - 140, zMax: z1 + 140,
      visMax: realmIdx === 10 ? (z1 + 1400) : (z1 + 140),
      particleCount: (sPos.length + gPos.length + dwPos.length + wPos.length + stPos.length + rnPos.length + obCenter.length + wdPos.length) / 3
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
