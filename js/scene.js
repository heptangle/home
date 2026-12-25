/* Heptangle figure. One field of particles that takes the shape each page asks for.
   window.Figure.show(name, options) is the only call the site needs. */
(function () {
  'use strict';

  var INK = [0.067, 0.067, 0.067];
  var RED = [0.773, 0.231, 0.184];
  var SALMON = [1.0, 0.525, 0.369];
  var GREEN = [0.165, 0.384, 0.239];
  var VIOLET = [0.40, 0.40, 0.72];
  // the seven colours of the seven stages
  var HUES = ['#5E9466', '#A89310', '#C25F5F', '#6262C0', '#4F9E95', '#7C7C7C', '#A968C0'].map(hex);
  var STEP = Math.PI * 2 / 7;
  var ANGLE_PATHS = [
    'M98.2481 80.1253C98.2481 79.5384 98.4708 78.2905 99.3618 77.9939C100.475 77.6233 100.94 77.9939 101.589 78.828C102.239 79.662 102.332 81.5153 101.589 82.9053C100.847 84.2953 98.5265 84.944 97.0416 84.2953C95.5566 83.6466 93.6076 82.2566 94.3501 77.9939C94.9441 74.5838 105.673 55.1979 110.963 45.9312C111.489 44.9428 112.652 42.8547 113.098 42.4099C113.654 41.8539 115.789 40.5565 123.585 38.8885C131.381 37.2205 150.776 34.7185 154.303 36.5719C157.83 38.4252 157.273 42.5026 155.509 44.4486C153.746 46.3946 150.128 45.8251 147.622 46.7518C145.116 47.6785 142.056 50.6272 142.056 55.4598C142.056 59.6861 144.692 63.0912 147.622 64.2604C150.872 65.5573 157.181 65.0727 157.181 71.0229C157.181 76.5444 152.822 77.6612 147.622 77.6612C143.992 77.6612 131.86 79.157 127.219 80.7323C122.579 82.3077 116.531 83.276 113.933 81.9786C111.334 80.6813 110.22 80.774 114.582 72.3413C118.072 65.5951 140.6 23.9383 151.427 3.95312',
    'M204.994 80.1253C204.994 79.5384 204.771 78.2905 203.88 77.9939C202.767 77.6233 202.303 77.9939 201.653 78.828C201.003 79.662 200.911 81.5153 201.653 82.9053C202.395 84.2953 204.716 84.944 206.201 84.2953C207.686 83.6466 209.635 82.2566 208.892 77.9939C208.298 74.5838 197.569 55.1979 192.279 45.9312C191.753 44.9428 190.59 42.8547 190.145 42.4099C189.588 41.8539 187.453 40.5565 179.657 38.8885C171.861 37.2205 152.466 34.7185 148.939 36.5719C145.413 38.4252 145.969 42.5026 147.733 44.4486C149.496 46.3946 153.114 45.8251 155.62 46.7518C158.126 47.6785 161.186 50.6272 161.186 55.4598C161.186 59.6861 158.55 63.0912 155.62 64.2604C152.37 65.5573 146.061 65.0727 146.061 71.0229C146.061 76.5444 150.421 77.6612 155.62 77.6612C159.251 77.6612 171.383 79.157 176.023 80.7323C180.663 82.3077 186.711 83.276 189.309 81.9786C191.908 80.6813 193.022 80.774 188.66 72.3413C185.17 65.5951 162.642 23.9383 151.815 3.95312'
  ];

  function hex(h) {
    return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; });
  }

  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = document.getElementById('figure');
  var api = window.Figure = { ok: false, reduced: reduced, show: function () {}, place: function () {}, burst: function () {}, project: function () { return null; }, stageAt: function () { return 0; } };

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  } catch (e) {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  api.ok = true;

  var small = Math.min(innerWidth, innerHeight) < 640;
  var N = small ? 13000 : 26000;

  /* ---------- state ---------- */
  var pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), tgt = new Float32Array(N * 3);
  var col = new Float32Array(N * 4), tcol = new Float32Array(N * 4);
  var stiff = new Float32Array(N), seed = new Float32Array(N), rnd = new Float32Array(N * 4);
  var i;
  for (i = 0; i < N; i++) {
    seed[i] = Math.random();
    stiff[i] = 9 + Math.pow(Math.random(), 1.6) * 34;
    rnd[i * 4] = Math.random(); rnd[i * 4 + 1] = Math.random(); rnd[i * 4 + 2] = Math.random(); rnd[i * 4 + 3] = gauss();
    var a0 = Math.random() * 6.283, r0 = 0.6 + Math.random() * 2.6;
    pos[i * 3] = Math.cos(a0) * r0; pos[i * 3 + 1] = Math.sin(a0) * r0; pos[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
  }
  function gauss() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random()); }

  /* ---------- the ornate angle, measured once ---------- */
  var angle = (function () {
    var pts = [];
    ANGLE_PATHS.forEach(function (d) {
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      var L = p.getTotalLength(), n = 700;
      for (var k = 0; k <= n; k++) {
        var q = p.getPointAtLength(L * k / n);
        pts.push((q.x - 151.07) / 150, -(q.y - 151.07) / 150);
      }
    });
    return pts;
  })();
  var angleN = angle.length / 2;

  /* ---------- writing targets ---------- */
  function put(k, x, y, z, c, a) {
    tgt[k * 3] = x; tgt[k * 3 + 1] = y; tgt[k * 3 + 2] = z;
    tcol[k * 4] = c[0]; tcol[k * 4 + 1] = c[1]; tcol[k * 4 + 2] = c[2]; tcol[k * 4 + 3] = a;
  }
  function dust(k, alpha) {
    var j = k * 4, w = 1.5 * Math.max(1, aspect());
    put(k, (rnd[j] - 0.5) * 2.4 * w, (rnd[j + 1] - 0.5) * 3.4, -1.4 + rnd[j + 2] * 1.7, INK, alpha);
  }
  function isDust(k) { return k % 19 === 0; }
  function aspect() { return innerWidth / Math.max(1, innerHeight); }

  var forms = {};

  /* the full seal. stage 0 is the seal in ink, 1 to 7 lights the angles in turn, 8 is all seven */
  forms.seal = function (o) {
    var stage = o.stage || 0, fade = o.fade || 1;
    for (var k = 0; k < N; k++) {
      if (isDust(k)) { dust(k, 0.28 * fade); continue; }
      var j = k * 4, u = rnd[j], w = rnd[j + 1] - 0.5, slot = k % 100, a, r;
      if (slot < 13) {
        a = u * 6.2832; r = 1 + w * 0.008;
        put(k, Math.cos(a) * r, Math.sin(a) * r, -0.16 + (rnd[j + 2] - .5) * .01, INK, 0.8 * fade);
      } else if (slot < 29) {
        // the inner ring is a torus
        a = u * 6.2832; var b = rnd[j + 2] * 6.2832, t = 0.021;
        r = 0.489 + Math.cos(b) * t;
        put(k, Math.cos(a) * r, Math.sin(a) * r, 0.1 + Math.sin(b) * t, INK, 0.85 * fade);
      } else {
        var s = k % 7, q = Math.floor(u * angleN) * 2;
        var x = angle[q] + w * 0.0095, y = angle[q + 1] + (rnd[j + 2] - 0.5) * 0.0095;
        var rad = Math.sqrt(x * x + y * y);
        var z = 0.1 - (rad - 0.489) * 0.5, c = INK, al = 0.85, push = 0;
        if (stage === 8) { c = HUES[s]; al = 0.95; }
        else if (stage > 0) {
          if (s === stage - 1) { c = HUES[s]; al = 1; push = 0.07; z += 0.34; }
          else if (s < stage - 1) { c = HUES[s]; al = 0.62; }
          else { al = 0.1; }
        }
        y += push;
        var th = -s * STEP, cs = Math.cos(th), sn = Math.sin(th);
        put(k, x * cs - y * sn, x * sn + y * cs, z, c, al * fade);
      }
    }
  };

  /* forecast. A measured line, then a point estimate inside a widening tube of error */
  function curve(t) { return -0.42 + 0.98 * Math.sin(t * 1.75) * 0.9 - t * t * 0.26; }
  forms.forecast = function () {
    for (var k = 0; k < N; k++) {
      if (isDust(k)) { dust(k, 0.22); continue; }
      var j = k * 4, slot = k % 100, u = rnd[j], x, t, a, r;
      if (slot < 7) { put(k, -1.08 + u * 2.16, -0.78 + (rnd[j + 1] - .5) * .006, 0, INK, 0.7); }
      else if (slot < 10) { put(k, -0.12 + (rnd[j + 1] - .5) * .005, -0.78 + Math.floor(u * 26) / 26 * 1.55 + rnd[j + 2] * .02, 0, INK, 0.45); }
      else if (slot < 30) { t = u * 0.45; x = -1 + t * 2; put(k, x, curve(t) + (rnd[j + 1] - .5) * .02, (rnd[j + 2] - .5) * .02, INK, 0.95); }
      else if (slot < 42) {
        t = 0.45 + (Math.floor(u * 22) + rnd[j + 1] * .42) / 22 * 0.55; x = -1 + t * 2;
        put(k, x, curve(t) + (rnd[j + 2] - .5) * .018, 0, GREEN, 1);
      } else if (slot < 46) {
        a = u * 6.283; r = Math.sqrt(rnd[j + 1]) * .034; t = 0.9;
        put(k, -1 + t * 2 + Math.cos(a) * r, curve(t) + Math.sin(a) * r, 0, GREEN, 1);
      } else {
        t = 0.45 + Math.pow(u, 0.62) * 0.55; x = -1 + t * 2;
        r = Math.pow((t - 0.45) / 0.55, 0.8) * 0.4; a = rnd[j + 1] * 6.283;
        var g = Math.min(1.35, Math.abs(rnd[j + 3]) * 0.62);
        put(k, x, curve(t) + Math.sin(a) * r * g, Math.cos(a) * r * g, GREEN, 0.34);
      }
    }
  };

  /* foresight. A tree of choices that opens in depth */
  var tree = (function () {
    var seg = [], level = [{ x: -1, y: 0, z: 0, a: 0, spread: 0.52, good: true }], xs = [-0.62, -0.2, 0.24, 0.62, 1];
    xs.forEach(function (x, d) {
      var next = [];
      level.forEach(function (n, ni) {
        var kids = d === 0 ? 3 : 2;
        for (var c = 0; c < kids; c++) {
          var a = d === 0 ? 1.5708 + c * 2.0944 : n.a + (c - 0.5) * (1.7 / d);
          var r = [0.3, 0.27, 0.22, 0.16, 0.11][d];
          var m = { x: x, y: n.y + Math.sin(a) * r, z: n.z + Math.cos(a) * r, a: a, good: n.good && c === (d % 2) };
          seg.push({ p: n, q: m, d: d, good: m.good });
          next.push(m);
        }
      });
      level = next;
    });
    return { seg: seg, leaves: level };
  })();
  var treePick = [];
  tree.seg.forEach(function (s, n) { var w = s.good ? 14 : [16, 8, 4, 2, 1][s.d]; while (w--) treePick.push(n); });
  forms.foresight = function () {
    for (var k = 0; k < N; k++) {
      if (isDust(k)) { dust(k, 0.22); continue; }
      var j = k * 4, slot = k % 100, a, b, r;
      if (slot < 24) {
        var lf = tree.leaves[Math.floor(rnd[j] * tree.leaves.length)];
        a = rnd[j + 1] * 6.283; b = Math.acos(2 * rnd[j + 2] - 1); r = lf.good ? .05 : .017;
        put(k, lf.x + Math.cos(b) * r, lf.y + Math.sin(b) * Math.sin(a) * r, lf.z + Math.sin(b) * Math.cos(a) * r, lf.good ? RED : INK, lf.good ? 1 : 0.8);
        continue;
      }
      var s = tree.seg[treePick[Math.floor(rnd[j] * treePick.length)]], t = rnd[j + 1], e = t * t * (3 - 2 * t);
      var w = (s.good ? 0.018 : 0.009);
      put(k, s.p.x + (s.q.x - s.p.x) * t, s.p.y + (s.q.y - s.p.y) * e + (rnd[j + 2] - .5) * w,
        s.p.z + (s.q.z - s.p.z) * e + (seed[k] - .5) * w, s.good ? RED : INK, s.good ? 1 : 0.62);
    }
  };

  /* providence. The cone of futures, with the preferred path inside it */
  var SHELLS = [0.86, 0.58, 0.35];
  function horn(t) { return Math.pow(t, 0.62); }
  forms.providence = function () {
    var tints = [[0.95, 0.60, 0.58], [0.90, 0.40, 0.38], [0.80, 0.24, 0.24]];
    for (var k = 0; k < N; k++) {
      if (isDust(k)) { dust(k, 0.2); continue; }
      var j = k * 4, slot = k % 100, t, a, r;
      if (slot < 58) {
        var s = slot < 26 ? 0 : slot < 44 ? 1 : 2;
        // a third of each shell gathers on its rim, the rest on hoops and the surface
        if (rnd[j + 2] < 0.3) t = 1; else if (rnd[j + 2] < 0.62) t = Math.ceil(rnd[j] * 9) / 9; else t = Math.sqrt(rnd[j]);
        a = rnd[j + 1] * 6.283; r = SHELLS[s] * horn(t);
        put(k, -1 + 2 * t + (seed[k] - .5) * .01, Math.sin(a) * r, Math.cos(a) * r, tints[s], t === 1 ? 0.95 : 0.42);
      } else if (slot < 72) {
        t = rnd[j]; put(k, -1 + 2 * t, (rnd[j + 1] - .5) * .02, (rnd[j + 2] - .5) * .02, [0.76, 0.05, 0.08], 1);
      } else if (slot < 90) {
        t = rnd[j]; a = 0.35 + t * 1.25; r = 0.47 * horn(t);
        put(k, -1 + 2 * t, Math.sin(a) * r + (rnd[j + 1] - .5) * .022, Math.cos(a) * r + (rnd[j + 2] - .5) * .022, VIOLET, 1);
      } else {
        a = rnd[j] * 6.283; r = Math.sqrt(rnd[j + 1]) * .045; var e = 1.6;
        put(k, 1, Math.sin(e) * 0.47 + Math.sin(a) * r, Math.cos(e) * 0.47 + Math.cos(a) * r, VIOLET, 1);
      }
    }
  };

  /* numerals of the year */
  var glyphs = {};
  function sampleText(txt) {
    if (glyphs[txt]) return glyphs[txt];
    var c = document.createElement('canvas'); c.width = 1000; c.height = 340;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.font = '500 330px Tomorrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var m = g.measureText(txt).width; if (m > 980) g.font = '500 ' + Math.floor(330 * 980 / m) + 'px Tomorrow, sans-serif';
    g.fillText(txt, 500, 180);
    var d = g.getImageData(0, 0, 1000, 340).data, body = [], edge = [];
    for (var y = 2; y < 338; y += 2) for (var x = 2; x < 998; x += 2) {
      if (d[(y * 1000 + x) * 4 + 3] > 128) {
        var e = d[(y * 1000 + x - 2) * 4 + 3] < 128 || d[(y * 1000 + x + 2) * 4 + 3] < 128 || d[((y - 2) * 1000 + x) * 4 + 3] < 128 || d[((y + 2) * 1000 + x) * 4 + 3] < 128;
        (e ? edge : body).push(x, y);
      }
    }
    return (glyphs[txt] = { body: body, edge: edge });
  }
  forms.year = function (o) {
    var s = sampleText(String(o.year));
    for (var k = 0; k < N; k++) {
      if (isDust(k)) { dust(k, 0.24); continue; }
      var j = k * 4, onEdge = k % 100 < 46, L = onEdge ? s.edge : s.body, q = Math.floor(rnd[j] * L.length / 2) * 2;
      put(k, (L[q] + rnd[j + 1] * 2 - 500) / 500, -(L[q + 1] + rnd[j + 2] * 2 - 176) / 500,
        (seed[k] - .5) * (onEdge ? 0.16 : 0.1), k % 23 === 0 ? RED : INK, onEdge ? 0.85 : 0.5);
    }
  };

  function cloud(name) {
    return function () {
      var S = window.HEPT_SHAPES[name], n = S.length / 3;
      for (var k = 0; k < N; k++) {
        if (isDust(k)) { dust(k, 0.22); continue; }
        var j = k * 4, q = Math.floor(rnd[j] * n) * 3, x = S[q] / 1000, y = S[q + 1] / 1000, o = S[q + 2];
        var z = name === 'pin' ? 0.32 * Math.cos(Math.min(1.5, Math.sqrt(x * x + (y - .2) * (y - .2)) * 1.7)) - .1 : 0.12 * Math.sin(x * 2.4);
        put(k, x + (rnd[j + 1] - .5) * .006, y + (rnd[j + 2] - .5) * .006, z + (seed[k] - .5) * .05, o ? SALMON : INK, o ? 0.95 : 0.8);
      }
    };
  }
  forms.pin = cloud('pin');
  forms.bubble = cloud('bubble');

  /* the portrait on the About page, one dot to one point */
  forms.face = function () {
    var S = window.HEPT_SHAPES.face, n = S.length / 3, f = 0;
    for (var k = 0; k < N; k++) {
      if (isDust(k)) { dust(k, 0.2); continue; }
      var j = k * 4, q = (f++ % n) * 3, w = N > n * 1.5 ? 0.0035 : 0.001;
      put(k, S[q] / 1000 + (rnd[j] - .5) * w, S[q + 1] / 1000 + (rnd[j + 1] - .5) * w, S[q + 2] / 1000 - 0.1, INK, N > n * 1.5 ? 0.85 : 0.92);
    }
  };

  /* how each shape sits: base tilt, whether it turns, how much it breathes */
  var POSE = {
    seal: { rx: -0.16, ry: 0, spin: 0.075 },
    stage: { rx: 0.5, ry: 0, spin: 0 },
    forecast: { rx: 0.1, ry: -0.34, spin: 0, sway: 0.16 },
    foresight: { rx: 0.12, ry: -0.42, spin: 0, sway: 0.3 },
    providence: { rx: 0.16, ry: -0.78, spin: 0, sway: 0.2 },
    face: { rx: 0, ry: 0, spin: 0, sway: 0.1 },
    year: { rx: 0, ry: -0.1, spin: 0, sway: 0.09 },
    pin: { rx: 0, ry: 0, spin: 0, sway: 0.34 },
    bubble: { rx: 0, ry: -0.12, spin: 0, sway: 0.2 }
  };

  /* ---------- three ---------- */
  var scene = new THREE.Scene();
  var cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  var CAMZ = 1 / Math.tan(15 * Math.PI / 180);
  cam.position.z = CAMZ;
  var geo = new THREE.BufferGeometry();
  var pAttr = new THREE.BufferAttribute(pos, 3); pAttr.setUsage(THREE.DynamicDrawUsage);
  var cAttr = new THREE.BufferAttribute(col, 4); cAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pAttr); geo.setAttribute('tint', cAttr);
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  var mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uT: { value: 0 }, uPx: { value: 2 }, uAir: { value: 0.0035 } },
    vertexShader: [
      'attribute vec4 tint; attribute float seed; uniform float uT; uniform float uPx; uniform float uAir; varying vec4 vC;',
      'void main(){ vec3 p = position; float s = seed * 6.2831;',
      'p += uAir * vec3(sin(uT*.9 + s*7.), cos(uT*.7 + s*11.), sin(uT*.6 + s*5.));',
      'vec4 mv = modelViewMatrix * vec4(p,1.);',
      'gl_Position = projectionMatrix * mv;',
      'gl_PointSize = uPx * (.72 + .62*seed) * ' + CAMZ.toFixed(3) + ' / max(.4, -mv.z);',
      'vC = tint; }'
    ].join('\n'),
    fragmentShader: [
      'precision mediump float; varying vec4 vC;',
      'void main(){ float d = length(gl_PointCoord - .5); float a = vC.a * smoothstep(.5, .32, d); if(a < .01) discard; gl_FragColor = vec4(vC.rgb, a); }'
    ].join('\n')
  });
  var points = new THREE.Points(geo, mat); points.frustumCulled = false;
  var group = new THREE.Group(); group.add(points); scene.add(group);

  /* ---------- pointer ---------- */
  var ptr = { x: 9, y: 9, on: false, px: 0, py: 0 }, ray = new THREE.Raycaster(), plane = new THREE.Plane(), hit = new THREE.Vector3(), v3 = new THREE.Vector3(), nd = new THREE.Vector2();
  function local(cx, cy) {
    nd.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(nd, cam);
    plane.normal.set(0, 0, 1).applyQuaternion(group.quaternion);
    plane.constant = -plane.normal.dot(group.position);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return group.worldToLocal(hit.clone());
  }
  var drag = null;
  addEventListener('pointermove', function (e) {
    ptr.on = true; ptr.px = e.clientX; ptr.py = e.clientY;
    ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = -(e.clientY / innerHeight) * 2 + 1;
    if (drag) {
      var a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx), d = a - drag.a;
      if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832;
      drag.a = a; drag.moved += Math.abs(d); spin -= d; spinV = -d * 28;
    }
    wake();
  }, { passive: true });
  addEventListener('pointerdown', function (e) {
    if (e.button || (e.target.closest && e.target.closest('a,button,details,summary,input,p,h1,h2,h3,li,header'))) return;
    var p = local(e.clientX, e.clientY); if (!p) return;
    if (Math.hypot(p.x, p.y) > 1.35) return;
    if (current === 'seal' && !opts.stage && e.pointerType !== 'touch') {
      var c = screenOf(0, 0, 0);
      drag = { cx: c.x, cy: c.y, a: Math.atan2(e.clientY - c.y, e.clientX - c.x), moved: 0 };
      document.documentElement.classList.add('grabbing');
    }
    api.burst(p.x, p.y);
  });
  function drop() { drag = null; document.documentElement.classList.remove('grabbing'); }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  document.addEventListener('pointerleave', function () { ptr.on = false; drop(); });
  addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') ptr.on = false; });

  var waves = [];
  api.burst = function (x, y) { if (reduced) return; waves.push({ x: x, y: y, t: 0 }); if (waves.length > 4) waves.shift(); wake(); };

  /* ---------- placing ---------- */
  var place = { x: 0, y: 0, s: 0.8 }, now = { x: 0, y: 0, s: 0.8 }, first = true;
  api.place = function (x, y, s, snap) {
    place.x = x; place.y = y; place.s = s;
    if (first || snap) { now.x = x; now.y = y; now.s = s; first = false; }
    wake();
  };
  function screenOf(x, y, z) {
    v3.set(x, y, z); group.updateMatrixWorld(); group.localToWorld(v3); v3.project(cam);
    return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight };
  }
  api.project = screenOf;
  api.stageAt = function (cx, cy) {
    var p = local(cx, cy); if (!p) return 0;
    var r = Math.hypot(p.x, p.y); if (r < 0.42 || r > 1.12) return 0;
    var a = Math.atan2(p.x, p.y); // clockwise from the top
    return ((Math.round(a / STEP) % 7) + 7) % 7 + 1;
  };

  /* ---------- choosing a shape ---------- */
  var current = '', opts = {}, pose = POSE.seal, spin = 0, spinV = 0, spinTo = null, rx = 0, ry = 0, sizeTo = 1, size = 1, px0 = 2;
  api.show = function (name, o) {
    o = o || {};
    var key = name + '|' + (o.stage || 0) + '|' + (o.year || '') + '|' + (o.fade || 1);
    if (api.key === key) return;
    api.key = key; current = name; opts = o;
    forms[name](o);
    pose = name === 'seal' && o.stage > 0 && o.stage < 8 ? POSE.stage : POSE[name];
    if (pose.spin) spinTo = null;
    else {
      var want = name === 'seal' ? (o.stage - 1) * STEP : 0;
      spinTo = want + Math.round((spin - want) / 6.28318) * 6.28318;
    }
    mat.uniforms.uAir.value = o.stage === 6 ? 0.02 : name === 'face' ? 0.0012 : 0.0035;
    sizeTo = name === 'face' && small ? 0.85 : 1;
    if (reduced) { pos.set(tgt); col.set(tcol); vel.fill(0); if (spinTo !== null) spin = spinTo; pAttr.needsUpdate = cAttr.needsUpdate = true; }
    wake();
  };

  /* ---------- loop ---------- */
  function resize() {
    var pr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = aspect(); cam.updateProjectionMatrix();
    px0 = pr * Math.max(1.5, Math.min(2.35, innerHeight / 430));
    api.key = api.key; wake();
  }
  addEventListener('resize', resize);

  var last = 0, T = 0, raf = 0;
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function step(dt) {
    var m = ptr.on && !drag ? local(ptr.px, ptr.py) : null, mx = m ? m.x : 99, my = m ? m.y : 99;
    var R = 0.2, R2 = R * R, ck = 1 - Math.exp(-dt * 4.2), w, k;
    for (w = waves.length; w--;) { waves[w].t += dt; if (waves[w].t > 1.5) waves.splice(w, 1); }
    for (k = 0; k < N; k++) {
      var p = k * 3, s = stiff[k], c = 1.72 * Math.sqrt(s);
      var x = pos[p], y = pos[p + 1], z = pos[p + 2];
      var ax = (tgt[p] - x) * s, ay = (tgt[p + 1] - y) * s, az = (tgt[p + 2] - z) * s;
      var dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        var d = Math.sqrt(d2) + 1e-4, f = (1 - d / R); f = f * f * 26;
        ax += dx / d * f; ay += dy / d * f; az += (seed[k] - 0.25) * f * 1.3;
      }
      for (w = 0; w < waves.length; w++) {
        var W = waves[w], ex = x - W.x, ey = y - W.y, e = Math.sqrt(ex * ex + ey * ey) + 1e-4, g = (e - W.t * 1.7) / 0.1;
        if (g < 2.4 && g > -2.4) { g = Math.exp(-g * g) * 20 * (1 - W.t / 1.5); ax += ex / e * g; ay += ey / e * g; az += g * (seed[k] * 1.6 - .3); }
      }
      var vx = vel[p] + (ax - vel[p] * c) * dt, vy = vel[p + 1] + (ay - vel[p + 1] * c) * dt, vz = vel[p + 2] + (az - vel[p + 2] * c) * dt;
      vel[p] = vx; vel[p + 1] = vy; vel[p + 2] = vz;
      pos[p] = x + vx * dt; pos[p + 1] = y + vy * dt; pos[p + 2] = z + vz * dt;
      var q = k * 4;
      col[q] += (tcol[q] - col[q]) * ck; col[q + 1] += (tcol[q + 1] - col[q + 1]) * ck;
      col[q + 2] += (tcol[q + 2] - col[q + 2]) * ck; col[q + 3] += (tcol[q + 3] - col[q + 3]) * ck;
    }
    pAttr.needsUpdate = cAttr.needsUpdate = true;
  }
  function frame(t) {
    raf = 0;
    var dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t; T += dt;
    var e = reduced ? 1 : 1 - Math.exp(-dt * 3.4);
    if (api.follow) { now.x = place.x; now.y = place.y; } else { now.x += (place.x - now.x) * e; now.y += (place.y - now.y) * e; }
    now.s += (place.s - now.s) * e;
    if (!reduced) {
      if (spinTo !== null) spin += (spinTo - spin) * (1 - Math.exp(-dt * 2.6));
      else if (!drag) { spinV += ((pose.spin || 0) - spinV) * (1 - Math.exp(-dt * 0.9)); spin += spinV * dt; }
    }
    var sway = pose.sway && !reduced ? Math.sin(T * 0.42) * pose.sway : 0;
    var tx = pose.rx - (ptr.on ? ptr.y * 0.24 : 0), ty = pose.ry + (ptr.on ? ptr.x * 0.3 : 0) + sway;
    rx += (tx - rx) * e; ry += (ty - ry) * e;
    group.position.set(now.x * cam.aspect, now.y, 0);
    group.scale.setScalar(now.s);
    group.rotation.set(rx, ry, spin);
    group.updateMatrixWorld(true);
    if (!reduced) step(dt);
    size += (sizeTo - size) * e; mat.uniforms.uPx.value = px0 * size;
    mat.uniforms.uT.value = reduced ? 0 : T;
    renderer.render(scene, cam);
    if (api.onframe) api.onframe();
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  resize();
})();
