/* 3D explainers: the bottom track and its cap, the hook latch, and the weatherstrip seal.
   Model builders are pure so they can be tested without a browser. */
(function (global) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var R = 1.6, G = 0.28;
  /* infrared-style palette for the heat view: cold violet through magenta to hot yellow-white */
  var STOPS = [[0, 0x10123f], [0.15, 0x1e3fb8], [0.32, 0x18a6d6], [0.48, 0x29c383], [0.64, 0xe8e04a], [0.8, 0xf58a2a], [0.92, 0xe5322d], [1, 0xfff1dc]];
  function heatColor(THREE, t) {
    t = clamp(t, 0, 1);
    for (var i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) { var a = STOPS[i - 1], b = STOPS[i]; return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), (t - a[0]) / (b[0] - a[0])); }
    return new THREE.Color(0xfff1dc);
  }
  var T = function (mesh, t) { mesh.userData.t = t; return mesh; };

  function materials(THREE) {
    var std = function (o) { var m = new THREE.MeshStandardMaterial(o); m.envMapIntensity = 1.5; return m; };
    return {
      alu: std({color: 0xcfd6df, metalness: 1, roughness: 0.48}),
      ghost: std({color: 0xcfd6df, metalness: 0.6, roughness: 0.5, transparent: true, opacity: 0.28, depthWrite: false}),
      track: std({color: 0xc5ccd6, metalness: 1, roughness: 0.38}),
      dull: std({color: 0x9d9485, metalness: 0.5, roughness: 0.88}),
      steel: std({color: 0xe6eaee, metalness: 1, roughness: 0.18, side: THREE.DoubleSide}),
      stainless: std({color: 0xf1f4f7, metalness: 1, roughness: 0.12, side: THREE.DoubleSide}),
      dark: std({color: 0x1b2433, metalness: 0.5, roughness: 0.55}),
      pile: std({color: 0x2a3140, metalness: 0, roughness: 1}),
      brass: std({color: 0xc8a257, metalness: 1, roughness: 0.32}),
      warn: std({color: 0xd9793a, metalness: 0.2, roughness: 0.7, side: THREE.DoubleSide}),
      sand: std({color: 0xd9b27c, metalness: 0, roughness: 1}),
      glass: std({color: 0xb5e6d2, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false}),
      sun: new THREE.MeshBasicMaterial({color: 0xffd9a0})
    };
  }
  function helpers(THREE, root) {
    var add = function (geo, m, x, y, z, parent) { var mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); (parent || root).add(mesh); return mesh; };
    return {add: add, box: function (w, h, d, m, x, y, z, parent) { return add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent); }};
  }
  function grains(THREE, mat, n, place) {
    var mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.08, 0), mat, n);
    var seed = 11, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), i, s;
    for (i = 0; i < n; i++) { s = 0.5 + rnd() * 1.2; place(ps, rnd, s); sc.set(s, s, s); m4.compose(ps, q, sc); mesh.setMatrixAt(i, m4); }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }

  /* ---- 1. Bottom track, cut across so its profile shows; worn rail; stainless cap ---- */
  function buildTrack(THREE, M) {
    var root = new THREE.Group(), h = helpers(THREE, root), L = 9;
    var extrude = function (shape, mat, z) { var g = new THREE.ExtrudeGeometry(shape, {depth: L, bevelEnabled: false, curveSegments: 14}); g.rotateY(Math.PI / 2); g.translate(-L / 2, 0, 0); return h.add(g, mat, 0, 0, z); };
    var poly = function (pts) { var s = new THREE.Shape(); pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); return s; };
    var rail = function () { var s = new THREE.Shape(); s.moveTo(-0.21, 0); s.lineTo(-0.21, 0.62); s.absarc(0, 0.62, 0.21, Math.PI, 0, true); s.lineTo(0.21, 0); return s; };
    var cap = new THREE.Shape(); cap.moveTo(-0.33, 0.06); cap.lineTo(-0.33, 0.68); cap.absarc(0, 0.68, 0.33, Math.PI, 0, true); cap.lineTo(0.33, 0.06); cap.lineTo(0.27, 0.06); cap.lineTo(0.27, 0.68); cap.absarc(0, 0.68, 0.27, 0, Math.PI, false); cap.lineTo(-0.27, 0.06);
    T(extrude(poly([[-4.5, -1.5], [4.5, -1.5], [4.5, 0], [-4.5, 0]]), M.alu, 0), 0.08);
    T(extrude(rail(), M.alu, -1.6), 0.14);
    var good = extrude(rail(), M.track, 1.6);
    var bad = extrude(poly([[-0.21, 0], [-0.21, 0.32], [-0.31, 0.44], [-0.17, 0.5], [0, 0.42], [0.15, 0.5], [0.29, 0.43], [0.21, 0.3], [0.21, 0]]), M.dull, 1.6);
    var capMesh = extrude(cap, M.stainless, 1.6);
    var rub = function (p) { return p.wear * (1 - p.cap); };
    T(good, 0.16); T(bad, function (p) { return lerp(0.3, 0.86, rub(p)); }); T(capMesh, 0.12);
    var pts = [new THREE.Vector2(0.56, -0.45)], i, t, c;
    for (i = 0; i <= 16; i++) { t = i / 16; c = Math.cos((t - 0.5) * Math.PI); pts.push(new THREE.Vector2(R - G * c * c - ((i === 0 || i === 16) ? 0.07 : 0), (t - 0.5) * 0.9)); }
    pts.push(new THREE.Vector2(0.56, 0.45));
    var tyre = new THREE.LatheGeometry(pts, 48); tyre.rotateX(Math.PI / 2); tyre.computeVertexNormals();
    var hub = new THREE.CylinderGeometry(0.6, 0.6, 0.94, 32); hub.rotateX(Math.PI / 2);
    var wheel = new THREE.Group(); wheel.position.set(0, 0, 1.6); root.add(wheel);
    T(h.add(tyre, M.steel, 0, 0, 0, wheel), function (p) { return lerp(0.24, 0.98, rub(p)); }); T(h.add(hub, M.dark, 0, 0, 0, wheel), function (p) { return lerp(0.2, 0.7, rub(p)); });
    var door = T(h.box(L, 3.4, 3.2, M.ghost, 0, 0, 1.6), 0.1);
    var sand = grains(THREE, M.sand, 60, function (ps, rnd, s) { ps.set((rnd() - 0.5) * 8.4, 0.04 * s, 0.7 + rnd() * 1.9); });
    root.add(sand); T(sand, 0.6);
    var topOf = function (p) { return lerp(lerp(0.83, 0.5, p.wear), 1.01, p.cap); };
    return {
      root: root, first: 'healthy',
      states: {healthy: {wear: 0, cap: 0}, worn: {wear: 1, cap: 0}, capped: {wear: 1, cap: 1}},
      view: {look: [0, 1.3, 0.7], dir: [-0.8, 0.42, 0.9], h: 8.6, w: 13},
      pose: function (p) {
        var lift = 2.2 * Math.sin(Math.PI * clamp(p.cap, 0, 1)), wy = topOf(p) + R - G + lift;
        good.visible = p.wear < 0.5; bad.visible = p.wear >= 0.5;
        capMesh.visible = p.cap > 0.01; capMesh.position.y = lerp(2.6, 0, ease(p.cap));
        wheel.position.y = wy; wheel.rotation.x = 0.1 * p.wear * (1 - p.cap);
        door.position.y = wy + 0.75;
        sand.visible = p.wear > 0.5 && p.cap < 0.5;
      },
      labels: function (p) {
        var top = topOf(p);
        return {rail: [-3.1, top, 1.6, 1], wheel: [0.9, top + R - G + 0.5, 2.1, 1], cap: [3.1, 1.0, 1.95, p.cap > 0.6 ? 1 : 0], sand: [-2.2, 0.12, 2.7, p.wear > 0.5 && p.cap < 0.5 ? 1 : 0]};
      }
    };
  }

  /* ---- 2. Hook latch and keeper ---- */
  function buildLock(THREE, M) {
    var root = new THREE.Group(), h = helpers(THREE, root), gap = 0.35;
    T(h.box(3.2, 24, 4.4, M.ghost, -1.6, 0, 0), 0.1);
    var jam = function (p) { return p.drop > 0.3 ? 1 : 0; };
    var keeper = new THREE.Group(); root.add(keeper);
    T(h.box(0.16, 1.0, 1.8, M.stainless, -0.02, 1.2, 0, keeper), 0.3);
    var lip = T(h.box(0.16, 1.0, 1.8, M.stainless, -0.02, -0.7, 0, keeper), function (p) { return lerp(0.3, 0.92, jam(p)); });
    T(h.box(0.16, 0.9, 0.5, M.stainless, -0.02, 0.25, 0.65, keeper), 0.3); T(h.box(0.16, 0.9, 0.5, M.stainless, -0.02, 0.25, -0.65, keeper), 0.3);
    var door = new THREE.Group(); root.add(door);
    T(h.box(5, 24, 3.2, M.ghost, gap + 2.5, 0, 0, door), 0.1);
    T(h.add(new THREE.PlaneGeometry(8, 24), M.glass, gap + 9, 0, 0, door), 0.3);
    T(h.box(1.6, 5.2, 1.4, M.dark, gap + 1.1, 0.3, 0, door), 0.36);
    var hook = new THREE.Group(); hook.position.set(gap + 0.9, 0.3, 0); door.add(hook);
    var s = new THREE.Shape(); s.moveTo(0, -0.22); s.lineTo(-1.9, -0.22); s.lineTo(-1.9, 0.75); s.lineTo(-1.5, 0.75); s.lineTo(-1.5, 0.22); s.lineTo(0, 0.22);
    var hg = new THREE.ExtrudeGeometry(s, {depth: 0.3, bevelEnabled: false}); hg.translate(0, 0, -0.15);
    var hookMesh = T(h.add(hg, M.steel, 0, 0, 0, hook), function (p) { return lerp(0.55, 1, jam(p)); });
    h.box(0.7, 7, 0.9, M.dark, gap + 3.3, 0.3, 2.35, door);
    h.box(0.5, 0.5, 0.8, M.dark, gap + 3.3, 3.1, 1.9, door); h.box(0.5, 0.5, 0.8, M.dark, gap + 3.3, -2.5, 1.9, door);
    var lever = new THREE.CylinderGeometry(0.36, 0.36, 0.5, 20); lever.rotateX(Math.PI / 2);
    T(h.add(lever, M.brass, gap + 1.1, -1.2, 1.8, door), 0.45);
    return {
      root: root, first: 'locked',
      states: {unlocked: {angle: 1.35, drop: 0}, locked: {angle: 0, drop: 0}, dropped: {angle: 0.25, drop: 0.55}},
      view: {look: [1.5, 0.2, 0], dir: [0.42, 0.16, 1], h: 10.5, w: 12},
      pose: function (p) {
        var blocked = p.drop > 0.3;
        door.position.y = -p.drop; hook.rotation.z = -p.angle;
        hookMesh.material = blocked ? M.warn : M.steel; lip.material = blocked ? M.warn : M.stainless;
      },
      labels: function (p) {
        return {hook: [gap - 0.2, 0.9 - p.drop, 0.3, 1], keeper: [-0.1, 1.7, 0.9, 1], body: [gap + 1.1, -2.3 - p.drop, 0.7, 1], handle: [gap + 3.3, 3.9 - p.drop, 2.8, 1]};
      }
    };
  }

  /* ---- 3. Weatherstrip seal: the closing edge of the door seen from inside the room.
          Worn: the fuzzy strip is flattened and bald in the middle, daylight shows in the gap and spills across the floor.
          New: the strip fills the gap and the light is gone. ---- */
  function buildSeal(THREE, M) {
    var root = new THREE.Group(), h = helpers(THREE, root), EDGE = 0.8, FLOOR = -6;
    var matte = function (color) { var m = new THREE.MeshStandardMaterial({color: color, metalness: 0, roughness: 0.92}); m.envMapIntensity = 0.6; return m; };
    var wall = matte(0xe7dcc8), tile = matte(0xb56a45);
    /* room: floor, wall, threshold */
    var floor = T(h.add(new THREE.PlaneGeometry(30, 13), tile, 3, FLOOR, 6.5), 0.16); floor.rotation.x = -Math.PI / 2;
    h.box(30, 0.5, 4.6, M.alu, 3, FLOOR - 0.25, 0);
    T(h.box(9, 15, 1.2, wall, -7.5, FLOOR + 7.5, 0.4), 0.2);
    /* wall frame the door closes against */
    T(h.box(3, 15, 4.4, M.alu, -1.5, FLOOR + 7.5, 0), 0.3);
    /* the door: edge stile, bottom rail, glass, handle */
    T(h.box(5, 14.6, 3.2, M.alu, EDGE + 2.5, FLOOR + 7.7, 0), 0.3);
    T(h.box(11, 5, 3.2, M.alu, EDGE + 10.5, FLOOR + 2.9, 0), 0.28);
    T(h.add(new THREE.PlaneGeometry(11, 9.6), M.glass, EDGE + 10.5, FLOOR + 10.2, 0), 0.5);
    h.box(0.7, 6, 0.9, M.dark, EDGE + 2.6, FLOOR + 7.2, 2.3);
    h.box(0.5, 0.5, 0.8, M.dark, EDGE + 2.6, FLOOR + 9.6, 1.9); h.box(0.5, 0.5, 0.8, M.dark, EDGE + 2.6, FLOOR + 4.8, 1.9);
    /* daylight behind the gap; the strip hides it when it is healthy */
    T(h.add(new THREE.PlaneGeometry(EDGE, 14.6), M.sun, EDGE / 2, FLOOR + 7.7, -1.7), 1);
    /* the fuzzy strip, as rows of bristles growing from the door edge toward the frame */
    var bristle = new THREE.BoxGeometry(1, 0.12, 0.09); bristle.translate(-0.5, 0, 0);
    var strip = function (worn) {
      var rows = [], y, zi, seed = 5, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (y = FLOOR + 0.5; y < FLOOR + 14.9; y += 0.13) for (zi = -1; zi <= 1; zi++) {
        var r = rnd();
        if (worn) { if (y > FLOOR + 3.6 && y < FLOOR + 9.2) continue; if (r < 0.45) continue; rows.push([y, zi * 0.22, 0.14 + r * 0.2]); }
        else rows.push([y + zi * 0.043, zi * 0.22, EDGE * (0.94 + r * 0.08)]);
      }
      var mesh = new THREE.InstancedMesh(bristle, M.pile, rows.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
      rows.forEach(function (row, i) { ps.set(0, row[0], row[1]); sc.set(row[2], 1, 1); m4.compose(ps, q, sc); mesh.setMatrixAt(i, m4); });
      mesh.instanceMatrix.needsUpdate = true; mesh.position.set(EDGE, 0, 0.9); root.add(mesh); return mesh;
    };
    var fresh = T(strip(false), 0.2), tired = T(strip(true), 0.66);
    h.box(0.08, 14.4, 0.8, M.dark, EDGE - 0.02, FLOOR + 7.7, 0.9);
    var core = h.box(EDGE - 0.06, 14.4, 0.1, M.pile, EDGE / 2, FLOOR + 7.7, 0.62);
    /* light spilling across the floor from the gap, and the dust that comes with it */
    var wedgeShape = new THREE.Shape(); wedgeShape.moveTo(0, 0); wedgeShape.lineTo(EDGE, 0); wedgeShape.lineTo(EDGE + 2.6, 9.5); wedgeShape.lineTo(-1.4, 9.5);
    var wedgeGeo = new THREE.ShapeGeometry(wedgeShape); wedgeGeo.rotateX(Math.PI / 2);
    var glow = new THREE.MeshBasicMaterial({color: 0xffd9a0, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide});
    var wedge = T(h.add(wedgeGeo, glow, 0, FLOOR + 0.02, 1.7), 0.9);
    var dust = grains(THREE, M.sand, 46, function (ps, rnd) { var z = 2.2 + rnd() * 6; ps.set(EDGE / 2 + (rnd() - 0.5) * (0.8 + z * 0.35), FLOOR + 0.06, z); });
    root.add(dust); T(dust, 0.74);
    return {
      root: root, first: 'worn',
      states: {worn: {wear: 1}, fresh: {wear: 0}},
      view: {look: [3.2, FLOOR + 5.6, 1.5], dir: [0.5, 0.3, 1], h: 15.5, w: 19},
      pose: function (p) {
        fresh.visible = p.wear < 0.6; fresh.scale.x = lerp(1, 0.3, clamp(p.wear / 0.6, 0, 1));
        tired.visible = p.wear >= 0.6; core.visible = p.wear < 0.25;
        wedge.visible = p.wear > 0.05; wedge.scale.z = clamp(p.wear, 0.001, 1); glow.opacity = 0.6 * clamp(p.wear, 0, 1);
        dust.visible = p.wear > 0.5;
      },
      labels: function (p) {
        var on = p.wear > 0.5 ? 1 : 0;
        return {seal: [EDGE / 2, FLOOR + 11.6, 1.3, 1], gap: [EDGE / 2, FLOOR + 6.4, 0.9, on], light: [1.0, FLOOR + 0.05, 4.4, on], frame: [-1.6, FLOOR + 9.4, 2.2, 1], door: [EDGE + 9, FLOOR + 3.2, 1.7, 1]};
      }
    };
  }
  var builders = {track: buildTrack, lock: buildLock, seal: buildSeal};

  function create(THREE, canvas, kind, opt) {
    var renderer;
    try { renderer = new THREE.WebGLRenderer({canvas: canvas, antialias: true, alpha: true}); } catch (err) { return null; }
    if (!renderer || !renderer.getContext()) return null;
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.setClearColor(0x000000, 0);
    var scene = new THREE.Scene(), room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.MeshBasicMaterial({color: 0x5f6f87, side: THREE.BackSide})));
    var card = function (w, hh, color, x, y, z) { var c = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({color: color, side: THREE.DoubleSide})); c.position.set(x, y, z); c.lookAt(0, 0, 0); room.add(c); };
    card(50, 30, 0xffffff, 0, 40, 12); card(22, 46, 0xdbe7ff, -42, 8, 20); card(18, 32, 0xffe1b5, 40, 6, -8); card(64, 26, 0xf2f6fb, 0, 4, 46); card(70, 70, 0x24364f, 0, -40, 0);
    var pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(room, 0.03).texture; pmrem.dispose();
    var key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(-30, 60, 70); scene.add(key); scene.add(new THREE.AmbientLight(0x8fa6c4, 0.3));
    var camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);
    var ex = builders[kind](THREE, materials(THREE)), pivot = new THREE.Group(); pivot.add(ex.root); scene.add(pivot);
    var st = {w: 1, h: 1, yaw: 0, queued: false, anim: null, heat: false, p: {}}, v = new THREE.Vector3(), k;
    var meshes = [], cache = {};
    ex.root.traverse(function (o) { if (o.isMesh) { o.userData.base = o.material; meshes.push(o); } });
    function thermal(t, base) {
      var key = Math.round(t * 24) + (base.transparent ? 't' + Math.round(base.opacity * 20) : 'o') + (base.isMeshBasicMaterial ? 'b' : 's');
      if (!cache[key]) {
        var c = heatColor(THREE, t), o = {transparent: base.transparent, opacity: base.opacity, depthWrite: base.depthWrite, side: base.side};
        if (base.isMeshBasicMaterial) { o.color = c; cache[key] = new THREE.MeshBasicMaterial(o); }
        else { o.color = c.clone().multiplyScalar(0.4); o.emissive = c; o.emissiveIntensity = 0.9; o.metalness = 0; o.roughness = 0.78; cache[key] = new THREE.MeshStandardMaterial(o); cache[key].envMapIntensity = 0.25; }
      }
      return cache[key];
    }
    for (k in ex.states[ex.first]) st.p[k] = ex.states[ex.first][k];
    function draw() {
      st.queued = false;
      meshes.forEach(function (m) { m.material = m.userData.base; });
      ex.pose(st.p); pivot.rotation.y = st.yaw;
      if (st.heat) meshes.forEach(function (m) { var t = m.userData.t; t = typeof t === 'function' ? t(st.p) : (t === undefined ? 0.14 : t); m.material = thermal(t, m.material); });
      var tan = Math.tan(Math.PI / 12), aspect = st.w / st.h, dist = Math.max(ex.view.h / (2 * tan), ex.view.w / (2 * tan * aspect));
      var look = new THREE.Vector3().fromArray(ex.view.look), dir = new THREE.Vector3().fromArray(ex.view.dir).normalize();
      camera.aspect = aspect; camera.updateProjectionMatrix(); camera.position.copy(look).addScaledVector(dir, dist); camera.lookAt(look);
      renderer.render(scene, camera);
      if (opt && opt.onFrame) {
        var lab = ex.labels(st.p), pts = {};
        Object.keys(lab).forEach(function (key2) { v.set(lab[key2][0], lab[key2][1], lab[key2][2]).applyMatrix4(pivot.matrixWorld).project(camera); pts[key2] = [(v.x * 0.5 + 0.5) * st.w, (-v.y * 0.5 + 0.5) * st.h, v.z < 1 ? lab[key2][3] : 0]; });
        opt.onFrame(pts);
      }
    }
    var api = {
      states: Object.keys(ex.states),
      request: function () { if (!st.queued) { st.queued = true; requestAnimationFrame(draw); } },
      resize: function (w, hh, dpr) { st.w = Math.max(1, w); st.h = Math.max(1, hh); renderer.setPixelRatio(dpr); renderer.setSize(st.w, st.h, false); api.request(); },
      setYaw: function (y) { st.yaw = clamp(y, -0.7, 0.7); api.request(); },
      setHeat: function (b) { st.heat = !!b; api.request(); },
      setState: function (name, instant) {
        var to = ex.states[name]; if (!to) return;
        var from = {}, t0 = null, key3; for (key3 in to) from[key3] = st.p[key3];
        st.anim = name;
        if (instant) { for (key3 in to) st.p[key3] = to[key3]; api.request(); return; }
        requestAnimationFrame(function step(ts) {
          if (st.anim !== name) return;
          if (t0 === null) t0 = ts;
          var kk = clamp((ts - t0) / 750, 0, 1), key4;
          for (key4 in to) st.p[key4] = lerp(from[key4], to[key4], ease(kk));
          draw();
          if (kk < 1) requestAnimationFrame(step);
        });
      }
    };
    return api;
  }
  global.GlideExhibits = {builders: builders, materials: materials, create: create};
})(typeof window !== 'undefined' ? window : globalThis);
