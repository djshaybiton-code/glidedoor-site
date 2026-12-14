/* Glide Door Experts: shared behaviour for every page */
(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };

  /* 1. Display detection: reads screen width and input type, never the browser name.
        phone: under 720px wide. tablet: 720 to 1079px. desktop (PC): 1080px and wider. */
  function shift() {
    var w = window.innerWidth, touch = matchMedia('(pointer: coarse)').matches;
    var device = w < 720 ? 'phone' : w < 1080 ? 'tablet' : 'desktop';
    root.dataset.device = device; root.dataset.input = touch ? 'touch' : 'mouse';
    var tag = $('deviceTag');
    if (tag) tag.textContent = {phone: 'Phone display', tablet: 'Tablet display', desktop: 'PC display'}[device] + ', ' + (touch ? 'touch' : 'mouse');
    placeTicks();
    document.dispatchEvent(new CustomEvent('glide:shift', {detail: {device: device, width: w}}));
  }

  /* 2. Track, roller, sills and the process rail follow the scroll */
  var ticks = all('.jamb a'), secs = ticks.map(function (a) { return $(a.getAttribute('href').replace('#', '')); });
  var sills = all('.sill'), steps = $('steps');
  function maxScroll() { return Math.max(1, document.documentElement.scrollHeight - window.innerHeight); }
  function placeTicks() {
    var max = maxScroll();
    ticks.forEach(function (a, i) { if (secs[i]) a.style.setProperty('--at', Math.min(1, (secs[i].getBoundingClientRect().top + window.scrollY) / max).toFixed(4)); });
  }
  function within(el, vh) { var r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height))); }
  var queued = false;
  function onScroll() {
    queued = false;
    var y = window.scrollY, vh = window.innerHeight;
    root.style.setProperty('--p', Math.min(1, y / maxScroll()).toFixed(4));
    root.classList.toggle('scrolled', y > 90);
    if (!reduce) root.style.setProperty('--r', (y * 0.8).toFixed(1) + 'deg');
    sills.forEach(function (s) { s.style.setProperty('--t', within(s, vh).toFixed(3)); });
    if (steps) steps.style.setProperty('--t', Math.max(0, Math.min(1, within(steps, vh) * 1.6 - 0.3)).toFixed(3));
    var cur = 0;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < vh * 0.45) cur = i; });
    ticks.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    document.dispatchEvent(new CustomEvent('glide:scroll'));
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, {passive: true});
  addEventListener('resize', function () { shift(); onScroll(); });

  /* 3. Menu sheet on phone and tablet */
  var nav = $('nav'), menuBtn = $('menuBtn');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = !nav.classList.contains('open');
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.lastChild.textContent = open ? 'Close' : 'Menu';
    });
  }

  /* 4. The door closes before the next page and opens on arrival */
  var wipe = $('wipe');
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    var href = a.getAttribute('href');
    if (!/^[a-z0-9-]+\.html(#[a-z0-9-]+)?$/i.test(href)) return;
    var here = (location.pathname.split('/').pop() || 'index.html');
    if (href.split('#')[0] === here) { if (nav) nav.classList.remove('open'); return; }
    if (reduce || !wipe) return;
    e.preventDefault();
    wipe.classList.add('shut');
    setTimeout(function () { location.href = href; }, 330);
    setTimeout(function () { wipe.classList.remove('shut'); }, 2200);
  });
  addEventListener('pageshow', function () { if (wipe) wipe.classList.remove('shut'); });

  /* 5. Symptom picker (home) */
  var tabs = all('[role="tab"]'), sch = $('sch');
  function pick(i, focus) {
    tabs.forEach(function (t, n) { var on = n === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('pan-' + n).hidden = !on; });
    if (sch) sch.dataset.active = tabs[i].dataset.part;
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(i); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); pick((i + 1) % tabs.length, true); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); pick((i + tabs.length - 1) % tabs.length, true); }
    });
  });

  /* 6. Job videos: a still frame first, nothing downloads until Play is pressed */
  var clips = all('.clip');
  function stopOthers(keep) { clips.forEach(function (c) { var v = c.querySelector('video'); if (keep.indexOf(v) < 0) v.pause(); }); }
  function start(c, muted) {
    var v = c.querySelector('video');
    v.muted = !!muted; v.controls = true; c.classList.add('playing');
    var p = v.play();
    if (p && p.catch) p.catch(function () { c.classList.remove('playing'); v.controls = false; });
    return v;
  }
  clips.forEach(function (c) {
    var v = c.querySelector('video');
    c.querySelector('.play').addEventListener('click', function () { stopOthers([v]); start(c, false); });
    v.addEventListener('ended', function () { c.classList.remove('playing'); v.controls = false; v.load(); });
  });
  all('.job').forEach(function (job) {
    var both = job.querySelector('.both');
    if (both) both.addEventListener('click', function () {
      var mine = all('.clip', job), vids = mine.map(function (c) { return c.querySelector('video'); });
      stopOthers(vids);
      mine.forEach(function (c) { var v = c.querySelector('video'); try { v.currentTime = 0; } catch (err) {} start(c, true); });
    });
    all('.job-toggle button', job).forEach(function (b) {
      b.addEventListener('click', function () {
        job.dataset.show = b.dataset.show;
        all('.job-toggle button', job).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        all('video', job).forEach(function (v) { v.pause(); });
      });
    });
  });

  /* 7. Estimate form: same Web3Forms delivery the current site uses */
  all('form[data-estimate]').forEach(function (form) {
    var note = form.querySelector('[data-note]'), btn = form.querySelector('button[type="submit"]');
    function say(text, ok) { note.hidden = false; note.textContent = text; note.style.color = ok ? '' : '#B42318'; note.style.background = ok ? '' : '#FDECEA'; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, name = f.name.value.trim(), phone = f.phone.value.trim();
      if (f.botcheck && f.botcheck.checked) return;
      if (!name) { say('Add your name so we know who to call.', false); f.name.focus(); return; }
      if (phone.replace(/\D/g, '').length < 7) { say('Add a phone number we can reach you on.', false); f.phone.focus(); return; }
      btn.disabled = true; btn.textContent = 'Sending';
      fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify({access_key: 'c771587f-fc05-400e-88be-fc74cf232c5d', subject: 'New Estimate Request - ' + name, from_name: 'Glide Door Website', Name: name, Phone: phone, City: f.city.value, Service: f.service.value, Message: 'Sent from ' + document.title})
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.success) throw new Error('not sent');
        say('Thanks. Your request is in, and we will call you back today.', true);
        form.reset(); btn.textContent = 'Sent';
        try { if (window.gtag) window.gtag('event', 'conversion', {send_to: 'AW-18163940291/fd48CKmrhdUcEMP3ntVD'}); } catch (err) {}
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Send my estimate request';
        say('That did not send. Please call (646) 221-7897 and we will take it by phone.', false);
      });
    });
  });

  shift();
  onScroll();
})();
