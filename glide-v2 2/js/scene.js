/* The 3D scene: a two-panel aluminium sliding patio door set in a wall (fixed panel on the outer track, operating panel on the inner track), its sill rails, and the tandem roller assembly that carries it. Pure functions first so they can be tested without a browser. */
(function (global) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var R = 1.6, G = 0.28, RAIL_TOP = 0.83, WHEEL_Y = RAIL_TOP + R - G;
  var CLOSED_X = -44, OPEN_X = 30, SASH_Y = 1.2, ROLLER_A = -30, ROLLER_B = 30;
  var SPIN_OPEN = -(OPEN_X - CLOSED_X) / (R - G);

  function phases(p) {
    return {
      slide: ease(p / 0.30),
      zoom: ease((p - 0.26) / 0.30),
      xray: ease((p - 0.40) / 0.16),
      fade: ease((p - 0.58) / 0.12),
      cam2: ease((p - 0.60) / 0.22),
      explode: ease((p - 0.72) / 0.22)
    };
  }

  function buildModel(THREE) {
    var std = function (o, env) { var m = new THREE.MeshStandardMaterial(o); m.envMapIntensity = env === undefined ? 1.15 : env; return m; };
    var glassOpt = {color: 0xbfe3dc, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false};
    var mat = {
      frame: std({color: 0xb9c0ca, metalness: 0.75, roughness: 0.4}),
      fixed: std({color: 0xb9c0ca, metalness: 0.75, roughness: 0.4}),
      sash: std({color: 0xc9cfd8, metalness: 0.75, roughness: 0.34}),
      rail: std({color: 0xc9cfd8, metalness: 0.75, roughness: 0.34}),
      gasket: std({color: 0x10151d, metalness: 0.1, roughness: 0.8}, 0.3),
      wall: std({color: 0x3a4d6b, metalness: 0, roughness: 0.95}, 0.2),
      trim: std({color: 0x4a5f80, metalness: 0, roughness: 0.85}, 0.2),
      floor: std({color: 0x2b3b57, metalness: 0, roughness: 0.6}, 0.35),
      patio: std({color: 0x56606f, metalness: 0, roughness: 0.96}, 0.2),
      handle: std({color: 0x1d2636, metalness: 0.7, roughness: 0.4}),
      glass: std(glassOpt),
      glassFixed: std(glassOpt),
      track: std({color: 0xd0d6de, metalness: 0.85, roughness: 0.3}),
      trackDull: std({color: 0x9d9485, metalness: 0.5, roughness: 0.88}),
      steel: std({color: 0xe6eaee, metalness: 1, roughness: 0.18, side: THREE.DoubleSide}),
      zinc: std({color: 0xb9c0ca, metalness: 1, roughness: 0.34}),
      zincWorn: std({color: 0x8f7f6e, metalness: 0.55, roughness: 0.82}),
      shield: std({color: 0x1b2433, metalness: 0.5, roughness: 0.55}),
      brass: std({color: 0xc8a257, metalness: 1, roughness: 0.32}),
      rust: std({color: 0x7a4a2e, metalness: 0.3, roughness: 0.95, side: THREE.DoubleSide}),
      sand: std({color: 0xd9b27c, metalness: 0, roughness: 1})
    };
    var root = new THREE.Group();
    var add = function (geo, m, x, y, z, parent) { var mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); (parent || root).add(mesh); return mesh; };
    var box = function (w, h, d, m, x, y, z, parent) { return add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent); };

    /* ---- the opening: a section of wall, the interior floor and the patio slab outside ---- */
    var ctx = new THREE.Group(); root.add(ctx);
    box(34, 252, 12, mat.wall, -109, 124.6, -1, ctx); box(34, 252, 12, mat.wall, 109, 124.6, -1, ctx);
    box(184, 44.6, 12, mat.wall, 0, 228.3, -1, ctx);
    box(29, 9, 1, mat.trim, -111.5, 3.1, 5.5, ctx); box(29, 9, 1, mat.trim, 111.5, 3.1, 5.5, ctx);
    box(5, 212, 1.2, mat.trim, -94.5, 104.6, 5.6, ctx); box(5, 212, 1.2, mat.trim, 94.5, 104.6, 5.6, ctx); box(194, 5, 1.2, mat.trim, 0, 208.5, 5.6, ctx);
    box(252, 3, 70, mat.floor, 0, -2.9, 40, ctx);
    box(252, 3, 50, mat.patio, 0, -3.6, -32, ctx);

    /* ---- the frame: sill with two raised rails, head with guide channels, two jambs ---- */
    box(184, 1.4, 13, mat.frame, 0, -0.7, 0);
    box(176, 1.5, 0.5, mat.frame, 0, 0.75, 6.25); box(176, 0.9, 0.5, mat.frame, 0, 0.45, -6.25);
    box(176, 0.5, 0.3, mat.frame, 0, 0.25, -4.4);
    box(184, 4, 13, mat.frame, 0, 204, 0);
    [3.3, 0, -3.3].forEach(function (z) { box(176, 4.6, 0.36, mat.frame, 0, 199.9, z); });
    box(4, 207.4, 13, mat.frame, -90, 102.3, 0);
    box(4, 207.4, 13, mat.frame, 90, 102.3, 0);
    box(0.5, 198, 0.36, mat.frame, -87.75, 100.2, 3.3); box(0.5, 198, 0.36, mat.frame, -87.75, 100.2, 0);
    box(0.7, 7, 1.5, mat.handle, -87.65, 87, 1.6);
    box(2.4, 1.2, 2.2, mat.gasket, -86, 201.4, 1.6); box(2.4, 1.2, 2.2, mat.gasket, 86, 201.4, 1.6);
    var frontRail = [];
    [1.6, -1.6].forEach(function (z, i) {
      var m = i === 0 ? mat.track : mat.frame;
      var body = box(176, 0.62, 0.42, m, 0, 0.31, z);
      var capGeo = new THREE.CylinderGeometry(0.21, 0.21, 176, 12); capGeo.rotateZ(Math.PI / 2);
      var cap = add(capGeo, m, 0, 0.62, z);
      if (i === 0) frontRail.push(body, cap);
    });

    /* ---- one door panel: stiles, rails, a dark glazing gasket and two panes of glass ---- */
    function panel(g, w, D, mFrame, mRail, mGlass) {
      var H = 198, sw = 5.5, top = 5.5, bot = 7, x = w / 2 - sw / 2, gw = w - 2 * sw, gh = H - top - bot, gy = bot + gh / 2;
      box(sw, H, D, mFrame, -x, H / 2, 0, g); box(sw, H, D, mFrame, x, H / 2, 0, g);
      box(gw, top, D, mFrame, 0, H - top / 2, 0, g);
      box(gw, bot, D, mRail, 0, bot / 2, 0, g);
      box(gw, 0.7, D * 0.62, mat.gasket, 0, bot + 0.35, 0, g); box(gw, 0.7, D * 0.62, mat.gasket, 0, H - top - 0.35, 0, g);
      box(0.7, gh, D * 0.62, mat.gasket, -gw / 2 + 0.35, gy, 0, g); box(0.7, gh, D * 0.62, mat.gasket, gw / 2 - 0.35, gy, 0, g);
      add(new THREE.PlaneGeometry(gw - 1.4, gh - 1.4), mGlass, 0, gy, 0.75, g);
      add(new THREE.PlaneGeometry(gw - 1.4, gh - 1.4), mGlass, 0, gy, -0.75, g);
    }

    /* fixed panel on the outer track: it is held by clips and never moves */
    var fixed = new THREE.Group(); fixed.position.set(41.5, SASH_Y, -1.6); root.add(fixed);
    panel(fixed, 93, 2.8, mat.fixed, mat.fixed, mat.glassFixed);
    box(0.5, 198, 0.4, mat.gasket, -46.5 + 5.0, 99, 1.5, fixed);
    box(3, 1.6, 0.5, mat.fixed, -30, -0.5, 1.5, fixed); box(3, 1.6, 0.5, mat.fixed, 30, -0.5, 1.5, fixed);

    /* sliding panel on the inner track, with a pull handle, escutcheon and thumb latch */
    var sash = new THREE.Group(); sash.position.set(CLOSED_X, SASH_Y, 1.6); root.add(sash);
    panel(sash, 88, 2.8, mat.sash, mat.rail, mat.glass);
    box(2.8, 30, 0.45, mat.handle, -41.25, 100, 1.62, sash);
    box(1.3, 19, 1.3, mat.handle, -41.25, 102, 4.2, sash);
    box(1.3, 1.3, 2.4, mat.handle, -41.25, 110.6, 3.0, sash); box(1.3, 1.3, 2.4, mat.handle, -41.25, 93.4, 3.0, sash);
    box(1.7, 3.2, 1.0, mat.handle, -41.25, 88.4, 2.3, sash);
    box(0.5, 198, 0.4, mat.gasket, -43.9, 99, 0, sash);

    /* roller parts */
    function wheelGeo(flat) {
      var pts = [new THREE.Vector2(0.56, -0.45)], i, t, c;
      for (i = 0; i <= 16; i++) { t = i / 16; c = Math.cos((t - 0.5) * Math.PI); pts.push(new THREE.Vector2(R - G * c * c - ((i === 0 || i === 16) ? 0.07 : 0), (t - 0.5) * 0.9)); }
      pts.push(new THREE.Vector2(0.56, 0.45));
      var g = new THREE.LatheGeometry(pts, 48);
      if (flat) { var pos = g.attributes.position, lim = (R - G) * 0.92; for (i = 0; i < pos.count; i++) { if (pos.getX(i) > lim) pos.setX(i, lim); } pos.needsUpdate = true; }
      g.rotateX(Math.PI / 2);
      g.computeVertexNormals();
      return g;
    }
    var geoNew = wheelGeo(false), geoWorn = wheelGeo(true);
    var hubGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.94, 32); hubGeo.rotateX(Math.PI / 2);
    var raceGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.98, 20); raceGeo.rotateX(Math.PI / 2);
    var dotGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.0, 10); dotGeo.rotateX(Math.PI / 2);
    var pinGeo = new THREE.CylinderGeometry(0.2, 0.2, 1.7, 16); pinGeo.rotateX(Math.PI / 2);
    var headGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 20); headGeo.rotateX(Math.PI / 2);
    var plate = new THREE.Shape(), x0 = -4.6, x1 = 4.6, y0 = -0.45, y1 = 2.35, rr = 0.5;
    plate.moveTo(x0 + rr, y0); plate.lineTo(x1 - rr, y0); plate.quadraticCurveTo(x1, y0, x1, y0 + rr); plate.lineTo(x1, y1); plate.lineTo(x0, y1); plate.lineTo(x0, y0 + rr); plate.quadraticCurveTo(x0, y0, x0 + rr, y0);
    [-2.4, 2.4].forEach(function (cx) { var h = new THREE.Path(); h.absarc(cx, 0, 0.26, 0, Math.PI * 2, true); plate.holes.push(h); });
    var plateGeo = new THREE.ExtrudeGeometry(plate, {depth: 0.14, bevelEnabled: false, curveSegments: 10});
    var screwGeo = new THREE.CylinderGeometry(0.2, 0.2, 2.4, 14); screwGeo.rotateZ(Math.PI / 2);
    var screwHeadGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 20); screwHeadGeo.rotateZ(Math.PI / 2);

    function buildRoller() {
      var g = new THREE.Group(), housing = new THREE.Group(); g.add(housing); root.add(g);
      var shell = [add(plateGeo, mat.zinc, 0, 0, 0.55, housing), add(plateGeo, mat.zinc, 0, 0, -0.69, housing),
        box(9.2, 0.14, 1.38, mat.zinc, 0, 2.42, 0, housing), box(0.14, 1.5, 1.38, mat.zinc, 4.67, 1.6, 0, housing)];
      var screw = new THREE.Group(); screw.position.set(4.74, 1.6, 0); housing.add(screw);
      add(screwGeo, mat.brass, 1.2, 0, 0, screw); add(screwHeadGeo, mat.brass, 2.5, 0, 0, screw);
      box(0.06, 0.52, 0.12, mat.shield, 2.66, 0, 0, screw); box(0.06, 0.12, 0.52, mat.shield, 2.66, 0, 0, screw);
      var wheels = [], pins = [];
      [-2.4, 2.4].forEach(function (x) {
        var w = new THREE.Group(); w.position.set(x, 0, 0); g.add(w);
        w.userData.tyre = add(geoNew, mat.steel, 0, 0, 0, w);
        add(hubGeo, mat.shield, 0, 0, 0, w); add(raceGeo, mat.steel, 0, 0, 0, w); add(dotGeo, mat.zinc, 0.4, 0, 0, w);
        wheels.push(w);
        var p = new THREE.Group(); p.position.set(x, 0, 0); g.add(p);
        add(pinGeo, mat.steel, 0, 0, 0, p); add(headGeo, mat.steel, 0, 0, 0.88, p); add(headGeo, mat.steel, 0, 0, -0.88, p);
        pins.push(p);
      });
      return {group: g, housing: housing, screw: screw, wheels: wheels, pins: pins, shell: shell};
    }
    var rollers = [buildRoller(), buildRoller()];

    /* sand for the worn state */
    var sand = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), mat.sand, 70);
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), k, s;
    for (k = 0; k < 70; k++) { s = 0.5 + rnd() * 1.3; ps.set((rnd() - 0.5) * 22, 0.05 * s, 0.75 + rnd() * 1.9); sc.set(s, s, s); m4.compose(ps, q, sc); sand.setMatrixAt(k, m4); }
    sand.instanceMatrix.needsUpdate = true; sand.visible = false; root.add(sand);

    ['frame', 'fixed', 'sash', 'rail', 'track', 'gasket', 'wall', 'trim', 'floor', 'patio', 'handle'].forEach(function (k) { mat[k].color.convertSRGBToLinear(); });
    return {root: root, mat: mat, ctx: ctx, sash: sash, fixed: fixed, rollers: rollers, frontRail: frontRail, sand: sand, geoNew: geoNew, geoWorn: geoWorn};
  }

  function setOpacity(m, o) { var t = o < 0.995; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = o; }

  function poseModel(model, p, worn) {
    var f = phases(p), m = model.mat, drop = worn ? -0.16 : 0;
    var sashX = lerp(CLOSED_X, OPEN_X, f.slide), show = 1 - f.fade;
    model.sash.position.set(sashX, SASH_Y + drop + 30 * f.fade, 1.6);
    setOpacity(m.sash, show); setOpacity(m.handle, show); setOpacity(m.fixed, show); setOpacity(m.gasket, show);
    var room = 1 - f.zoom; setOpacity(m.wall, room); setOpacity(m.trim, room); setOpacity(m.floor, room); setOpacity(m.patio, room); model.ctx.visible = room > 0.01;
    setOpacity(m.rail, show * (1 - 0.88 * f.xray));
    m.glass.opacity = 0.13 * show; m.glassFixed.opacity = 0.13 * show;
    model.sash.visible = show > 0.01; model.fixed.visible = show > 0.01;
    var spin = -(sashX - CLOSED_X) / (R - G);
    model.rollers.forEach(function (r, i) {
      var e = i === 0 ? f.explode : 0;
      r.group.position.set(sashX + (i === 0 ? ROLLER_A : ROLLER_B), WHEEL_Y + drop, 1.6);
      r.group.visible = i === 0 || show > 0.01;
      r.housing.position.y = 3.6 * e;
      r.screw.position.x = 4.74 + 2.4 * e;
      r.wheels.forEach(function (w, k) {
        var side = k === 0 ? -1 : 1;
        w.position.x = side * (2.4 + 1.1 * e);
        w.rotation.z = worn ? (spin - SPIN_OPEN - Math.PI / 2 + 0.3 * k) : spin;
        w.userData.tyre.geometry = worn ? model.geoWorn : model.geoNew;
        w.userData.tyre.material = worn ? m.rust : m.steel;
      });
      r.pins.forEach(function (pn, k) { pn.position.set((k === 0 ? -1 : 1) * (2.4 + 1.1 * e), 0, 3.8 * e); });
      r.shell.forEach(function (h) { h.material = worn ? m.zincWorn : m.zinc; });
    });
    model.frontRail.forEach(function (mesh) { mesh.material = worn ? m.trackDull : m.track; });
    model.sand.visible = !!worn; model.sand.position.x = sashX + ROLLER_A;
    var ax = sashX + ROLLER_A, ay = WHEEL_Y + drop, e = f.explode;
    return {f: f, A: [ax, ay, 1.6], anchors: {
      housing: [ax - 1.5, ay + 2.5 + 3.6 * e, 2.3],
      wheel: [ax - 2.4 - 1.1 * e, ay - 0.3, 2.1],
      axle: [ax + 2.4 + 1.1 * e, ay, 2.5 + 3.8 * e],
      screw: [ax + 7.3 + 2.4 * e, ay + 1.6 + 3.6 * e, 1.6],
      track: [ax - 7.5, RAIL_TOP, 1.6]
    }};
  }

  function cameraPose(THREE, pose, aspect, shiftOn) {
    var f = pose.f, A = pose.A, tan = Math.tan(Math.PI / 12);
    var d0 = Math.max(112 / tan, 104 / (tan * aspect)) * (shiftOn ? 1.22 : 1.12);
    var d1 = Math.max(26, 36 / aspect), d2 = Math.max(40, 46 / aspect);
    var mix = function (a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
    /* the aim point closes in on the roller in step with the distance, so the roller never leaves the frame mid-zoom */
    var distZ = Math.exp(lerp(Math.log(d0), Math.log(d1), f.zoom)), kz = (distZ - d1) / (d0 - d1);
    var look = mix(mix([A[0] + 0.5, A[1] + 1.2, A[2]], [0, 101, 0], kz), [A[0] + 2.0, A[1] + 2.2, A[2] + 1.0], f.cam2);
    var dir = new THREE.Vector3().fromArray(mix(mix([-0.32, 0.08, 1], [-0.5, 0.26, 1], f.zoom), [0.55, 0.36, 1], f.cam2)).normalize();
    var dist = Math.exp(lerp(Math.log(distZ), Math.log(d2), f.cam2));
    var lookV = new THREE.Vector3().fromArray(look), pos = lookV.clone().addScaledVector(dir, dist);
    if (shiftOn) {
      var frac = lerp(lerp(0.2, 0.17, f.zoom), 0.16, f.cam2);
      var right = new THREE.Vector3().crossVectors(dir.clone().negate(), new THREE.Vector3(0, 1, 0)).normalize();
      var off = right.multiplyScalar(-2 * dist * tan * aspect * frac);
      pos.add(off); lookV.add(off);
    }
    return {pos: pos, look: lookV, dist: dist};
  }

  function create(THREE, canvas, opt) {
    var renderer;
    try { renderer = new THREE.WebGLRenderer({canvas: canvas, antialias: true, alpha: true}); } catch (err) { return null; }
    if (!renderer || !renderer.getContext()) return null;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.setClearColor(0x000000, 0);
    var scene = new THREE.Scene();
    /* studio reflections: a dark room with a few light cards, baked once */
    var room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.MeshBasicMaterial({color: 0x1a2436, side: THREE.BackSide})));
    var card = function (w, h, color, x, y, z) { var c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: color, side: THREE.DoubleSide})); c.position.set(x, y, z); c.lookAt(0, 0, 0); room.add(c); };
    card(50, 30, 0xffffff, 0, 40, 12); card(22, 46, 0xdbe7ff, -42, 8, 20); card(18, 32, 0xffe1b5, 40, 6, -8); card(64, 26, 0xf2f6fb, 0, 4, 46); card(70, 70, 0x24364f, 0, -40, 0);
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(room, 0.03).texture;
    pmrem.dispose();
    var key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-90, 170, 160); scene.add(key);
    var fill = new THREE.DirectionalLight(0x9fb6d8, 0.45); fill.position.set(120, 60, 120); scene.add(fill);
    scene.add(new THREE.AmbientLight(0x8fa6c4, 0.3));
    var camera = new THREE.PerspectiveCamera(30, 1, 1, 4000);
    var model = buildModel(THREE); scene.add(model.root);
    var st = {p: 0, worn: false, w: 1, h: 1, shift: false, queued: false, heat: false}, v = new THREE.Vector3();
    /* heat view: an infrared-style palette, hottest where parts are worn and grinding */
    var STOPS = [[0, 0x10123f], [0.15, 0x1e3fb8], [0.32, 0x18a6d6], [0.48, 0x29c383], [0.64, 0xe8e04a], [0.8, 0xf58a2a], [0.92, 0xe5322d], [1, 0xfff1dc]];
    var heatColor = function (t) { for (var i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) { var a = STOPS[i - 1], b = STOPS[i]; return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), (t - a[0]) / (b[0] - a[0])); } return new THREE.Color(0xfff1dc); };
    var MM = model.mat, temps = [[MM.frame, 0.1], [MM.fixed, 0.1], [MM.sash, 0.1], [MM.rail, 0.1], [MM.handle, 0.12], [MM.glass, 0.06], [MM.glassFixed, 0.06], [MM.track, 0.16], [MM.trackDull, 0.74], [MM.steel, 0.24], [MM.zinc, 0.26], [MM.zincWorn, 0.6], [MM.shield, 0.2], [MM.brass, 0.3], [MM.rust, 0.97], [MM.sand, 0.62], [MM.gasket, 0.1], [MM.wall, 0.07], [MM.trim, 0.07], [MM.floor, 0.05], [MM.patio, 0.2]];
    var meshes = [], cache = {};
    model.root.traverse(function (o) { if (o.isMesh) meshes.push(o); });
    function thermal(base) {
      var t = 0.14, i; for (i = 0; i < temps.length; i++) if (temps[i][0] === base) t = temps[i][1];
      var key = Math.round(t * 24) + (base.transparent ? 't' + Math.round(base.opacity * 20) : 'o');
      if (!cache[key]) { var col = heatColor(t); cache[key] = new THREE.MeshStandardMaterial({color: col.clone().multiplyScalar(0.4), emissive: col, emissiveIntensity: 0.9, metalness: 0, roughness: 0.78, transparent: base.transparent, opacity: base.opacity, depthWrite: base.depthWrite, side: base.side}); cache[key].envMapIntensity = 0.25; }
      return cache[key];
    }

    function aim(p, worn, aspect, shift) {
      meshes.forEach(function (m) { if (m.userData.orig) { m.material = m.userData.orig; m.userData.orig = null; } });
      var pose = poseModel(model, p, worn), cam = cameraPose(THREE, pose, aspect, shift);
      if (st.heat) meshes.forEach(function (m) { m.userData.orig = m.material; m.material = thermal(m.material); });
      camera.aspect = aspect; camera.updateProjectionMatrix();
      camera.position.copy(cam.pos); camera.lookAt(cam.look);
      return pose;
    }
    function draw() {
      st.queued = false;
      var pose = aim(st.p, st.worn, st.w / st.h, st.shift);
      renderer.render(scene, camera);
      if (opt && opt.onFrame) {
        var pts = {};
        Object.keys(pose.anchors).forEach(function (k) { v.fromArray(pose.anchors[k]).project(camera); pts[k] = [(v.x * 0.5 + 0.5) * st.w, (-v.y * 0.5 + 0.5) * st.h, v.z < 1]; });
        opt.onFrame(pts, pose.f);
      }
    }
    var api = {
      request: function () { if (!st.queued) { st.queued = true; requestAnimationFrame(draw); } },
      setProgress: function (p) { p = clamp(p, 0, 1); if (p !== st.p) { st.p = p; api.request(); } },
      setWorn: function (b) { st.worn = !!b; api.request(); },
      setHeat: function (b) { st.heat = !!b; api.request(); },
      resize: function (w, h, shift, dpr) { st.w = Math.max(1, w); st.h = Math.max(1, h); st.shift = !!shift; renderer.setPixelRatio(dpr); renderer.setSize(st.w, st.h, false); api.request(); },
      snapshot: function (worn, w, h) {
        var pr = renderer.getPixelRatio(), url = '';
        renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0x0b1f3a, 1);
        aim(0.715, worn, w / h, false); renderer.render(scene, camera);
        try { url = canvas.toDataURL('image/jpeg', 0.86); } catch (e) { url = ''; }
        renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(pr); renderer.setSize(st.w, st.h, false);
        draw();
        return url;
      },
      sheet: function (tiles) {
        var cols = 2, rows = Math.ceil(tiles.length / cols), tw = st.w / cols, th = st.h / rows;
        renderer.setScissorTest(true); renderer.setClearColor(0x0b1f3a, 1);
        tiles.forEach(function (t, i) {
          var x = (i % cols) * tw, y = st.h - (Math.floor(i / cols) + 1) * th;
          renderer.setViewport(x, y, tw, th); renderer.setScissor(x, y, tw, th);
          aim(t[0], t[1], tw / th, t[2]); renderer.clear(); renderer.render(scene, camera);
        });
        renderer.setScissorTest(false); renderer.setViewport(0, 0, st.w, st.h);
      }
    };
    return api;
  }

  global.GlideScene = {phases: phases, buildModel: buildModel, poseModel: poseModel, cameraPose: cameraPose, create: create};
})(typeof window !== 'undefined' ? window : globalThis);
