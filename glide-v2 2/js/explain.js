/* How we repair: wires each 3D explainer to its buttons, labels and drag-to-turn */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  function setup(el) {
    if (el.dataset.ready) return; el.dataset.ready = '1';
    var kind = el.dataset.kind, stage = el.querySelector('.ex-stage'), canvas = el.querySelector('canvas'), say = el.querySelector('.ex-say');
    var tags = {}; all('.tag', el).forEach(function (t) { tags[t.dataset.k] = t; });
    function place(pts, f) {
      Object.keys(tags).forEach(function (k) {
        var t = tags[k], p = pts[k]; if (!p) return;
        var o = f ? (p[2] ? (k === 'track' ? 1 : f.explode) : 0) : p[2];
        t.style.opacity = Number(o).toFixed(2);
        t.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + (p[1] - 14).toFixed(1) + 'px)' + (t.classList.contains('rev') ? ' translateX(-100%)' : '');
      });
    }
    var api = null, dpr = function () { return Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.5 : 2); };
    if (window.THREE) {
      if (kind === 'roller' && window.GlideScene) api = window.GlideScene.create(window.THREE, canvas, {onFrame: place});
      else if (window.GlideExhibits) api = window.GlideExhibits.create(window.THREE, canvas, kind, {onFrame: place});
    }
    if (!api) { el.classList.add('no-3d'); return; }
    var sw = all('.view-switch button', el);
    function view(v) { sw.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); }); stage.classList.toggle('ir', v === 'ir'); api.setHeat(v === 'ir'); }
    sw.forEach(function (b) { b.addEventListener('click', function () { view(b.dataset.view); }); });
    view('ir');
    function size() { var r = stage.getBoundingClientRect(); if (r.width < 2) return; if (kind === 'roller') api.resize(Math.round(r.width), Math.round(r.height), false, dpr()); else api.resize(Math.round(r.width), Math.round(r.height), dpr()); }
    size(); addEventListener('resize', size);
    if (kind === 'roller') {
      var range = el.querySelector('input[type="range"]');
      var apply = function () { api.setProgress(0.715 + 0.285 * (range.value / 100)); };
      range.addEventListener('input', apply); apply();
      all('[data-set]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          all('[data-set]', el).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          api.setWorn(b.dataset.set === 'worn'); if (say) say.textContent = b.dataset.say;
        });
      });
      return;
    }
    all('[data-state]', el).forEach(function (b) {
      b.addEventListener('click', function () {
        all('[data-state]', el).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        api.setState(b.dataset.state, reduce); if (say) say.textContent = b.dataset.say;
      });
    });
    var drag = null, yaw = 0;
    stage.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('.view-switch')) return; drag = {x: e.clientX, yaw: yaw}; try { stage.setPointerCapture(e.pointerId); } catch (err) {} });
    stage.addEventListener('pointermove', function (e) { if (!drag) return; yaw = Math.max(-0.7, Math.min(0.7, drag.yaw + (e.clientX - drag.x) * 0.006)); api.setYaw(yaw); });
    ['pointerup', 'pointercancel'].forEach(function (t) { stage.addEventListener(t, function () { drag = null; }); });
  }
  var list = all('.exhibit');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { setup(e.target); io.unobserve(e.target); } }); }, {rootMargin: '300px'});
    list.forEach(function (el) { io.observe(el); });
  } else list.forEach(setup);
})();
