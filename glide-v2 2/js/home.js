/* Home page only: the pinned 3D story */
(function () {
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var stage = $('stage'), story = $('start'), canvas = $('gl'), gl = null;
  if (!stage || !canvas) return;
  var tags = {};
  all('.tag').forEach(function (t) { tags[t.dataset.k] = t; });
  function onFrame(pts, f) {
    Object.keys(tags).forEach(function (k) {
      var t = tags[k], p = pts[k], o = k === 'track' ? f.xray : f.explode;
      t.style.opacity = p[2] ? o.toFixed(2) : '0';
      t.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + (p[1] - 14).toFixed(1) + 'px)' + (t.classList.contains('rev') ? ' translateX(-100%)' : '');
    });
  }
  function progress() {
    var top = story.getBoundingClientRect().top + window.scrollY;
    var span = story.offsetHeight - stage.offsetHeight;
    var sticky = parseFloat(getComputedStyle(stage).top) || 0;
    var p = span > 0 ? (window.scrollY + sticky - top) / span : 0;
    p = Math.max(0, Math.min(1, p));
    if (reduce) p = p < 0.25 ? 0 : p < 0.72 ? 0.5 : 1;
    return p;
  }
  function size() {
    if (!gl) return;
    var r = stage.getBoundingClientRect(), w = window.innerWidth;
    gl.resize(Math.round(r.width), Math.round(r.height), w > 900, Math.min(window.devicePixelRatio || 1, w < 720 ? 1.5 : 2));
  }
  if (!window.THREE || !window.GlideScene) { root.classList.add('no-gl'); return; }
  gl = window.GlideScene.create(window.THREE, canvas, {onFrame: onFrame});
  if (!gl) { root.classList.add('no-gl'); return; }
  size();
  gl.setProgress(progress());
  document.addEventListener('glide:shift', size);
  document.addEventListener('glide:scroll', function () { gl.setProgress(progress()); });
  var hb = $('heatBtn');
  function heat(on) { if (hb) { hb.setAttribute('aria-pressed', String(on)); hb.textContent = on ? 'Back to normal view' : 'Infrared view'; } story.classList.toggle('ir', on); gl.setHeat(on); }
  if (hb) hb.addEventListener('click', function () { heat(hb.getAttribute('aria-pressed') !== 'true'); });
  var say = {
    'new': 'New: round steel wheels on a clean rail. The door moves with one finger.',
    worn: 'Worn: the wheels have flat spots and rust, the door sits lower, and sand grinds in the track.'
  };
  all('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      all('.seg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('say').textContent = say[b.dataset.set];
      gl.setWorn(b.dataset.set === 'worn');
      heat(b.dataset.set === 'worn');
    });
  });
})();
