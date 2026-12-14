/* Brand glider: door panels with brand names slide along a track through a fixed frame.
   Built on native horizontal scrolling, so swipe works on phones and the list still scrolls with scripts off. */
(function () {
  'use strict';
  var root = document.getElementById('glider');
  if (!root) return;
  var track = root.querySelector('.g-track');
  var items = [].slice.call(root.querySelectorAll('.g-item'));
  var nowName = root.querySelector('.g-now b'), nowCount = root.querySelector('.g-now span');
  var prev = root.querySelector('[data-g="prev"]'), next = root.querySelector('[data-g="next"]');
  if (!track || !items.length) return;

  var HUES = ['--sp-cyan', '--sp-green', '--sp-yellow', '--sp-orange', '--sp-red', '--sp-blue'];
  var n = items.length, cur = -1, hold = false, inView = false, timer = 0, ticking = false, resumeAt = 0;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduce = !!(mq && mq.matches);

  function centre(el) { return el.offsetLeft + el.offsetWidth / 2; }

  function set(i) {
    if (i === cur) return;
    cur = i;
    for (var k = 0; k < n; k++) {
      items[k].classList.toggle('is-in', k === i);
      items[k].firstElementChild.setAttribute('aria-pressed', k === i ? 'true' : 'false');
    }
    root.style.setProperty('--hue', 'var(' + HUES[i % HUES.length] + ')');
    if (nowName) nowName.textContent = items[i].getAttribute('data-name');
    if (nowCount) nowCount.textContent = (i + 1) + ' of ' + n;
  }

  function pick() {
    ticking = false;
    var mid = track.scrollLeft + track.clientWidth / 2, best = 0, gap = Infinity;
    for (var k = 0; k < n; k++) {
      var d = Math.abs(centre(items[k]) - mid);
      if (d < gap) { gap = d; best = k; }
    }
    set(best);
  }

  function go(i, smooth) {
    i = ((i % n) + n) % n;
    var left = Math.round(centre(items[i]) - track.clientWidth / 2);
    if (track.scrollTo && smooth && !reduce) track.scrollTo({left: left, behavior: 'smooth'});
    else track.scrollLeft = left;
    if (reduce || !smooth) set(i);
  }

  /* whatever panel is standing in the frame is the selected one */
  track.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; (window.requestAnimationFrame || setTimeout)(pick); }
  }, {passive: true});

  /* a visitor who touches it takes over; the automatic glide waits a while before resuming */
  function pause(ms) { resumeAt = Date.now() + (ms || 9000); }

  items.forEach(function (el, i) {
    el.firstElementChild.addEventListener('click', function (e) {
      if (dragged) { e.preventDefault(); return; }
      pause(); go(i, true);
    });
  });
  if (prev) prev.addEventListener('click', function () { pause(); go(cur - 1, true); });
  if (next) next.addEventListener('click', function () { pause(); go(cur + 1, true); });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); pause(); go(cur + 1, true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); pause(); go(cur - 1, true); }
  });

  /* drag with a mouse; touch uses the browser's own swipe */
  var down = false, dragged = false, startX = 0, startLeft = 0;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; dragged = false; startX = e.clientX; startLeft = track.scrollLeft; pause();
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!dragged && Math.abs(dx) > 6) { dragged = true; root.classList.add('dragging'); }
    if (dragged) track.scrollLeft = startLeft - dx;
  });
  function release() {
    if (!down) return;
    down = false;
    if (dragged) {
      root.classList.remove('dragging');
      pick(); go(cur, true);
      setTimeout(function () { dragged = false; }, 0);
    }
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  root.addEventListener('pointerenter', function () { hold = true; });
  root.addEventListener('pointerleave', function () { hold = false; });
  root.addEventListener('focusin', function () { hold = true; });
  root.addEventListener('focusout', function () { hold = false; });
  track.addEventListener('touchstart', function () { pause(); }, {passive: true});
  track.addEventListener('wheel', function () { pause(); }, {passive: true});

  /* automatic glide: one brand at a time, only while the frame is on screen */
  function tick() {
    if (reduce || hold || !inView || document.hidden || down || Date.now() < resumeAt) return;
    go(cur + 1, true);
  }
  function start() { if (!timer && !reduce) timer = setInterval(tick, 2600); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      inView = es[0].isIntersecting;
      if (inView && !root.classList.contains('seen')) root.classList.add('seen');
    }, {threshold: 0.35}).observe(root);
  } else { inView = true; root.classList.add('seen'); }
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { reduce = mq.matches; });

  window.addEventListener('resize', function () { go(cur < 0 ? 0 : cur, false); });
  root.classList.add('ready');
  go(Math.min(2, n - 1), false);
  pick();
  start();
})();
