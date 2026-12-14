/* Reviews page: shows your real Google reviews (name, photo, stars, words) straight from Google.
   Nothing is copied into the site. It switches on when an API key is added to GLIDE_REVIEWS below the page. */
(function () {
  var CFG = window.GLIDE_REVIEWS || {}, box = document.getElementById('g-reviews'), wrap = document.getElementById('g-reviews-wrap');
  if (!box || !wrap || !CFG.apiKey || !CFG.placeId) return;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function render(place) {
    var list = place.reviews || [];
    if (!list.length) return;
    box.textContent = '';
    list.forEach(function (r) {
      var card = el('article'), who = el('div', 'who'), a = r.authorAttribution || {};
      if (a.photoURI) { var im = el('img'); im.src = a.photoURI; im.alt = ''; im.width = 40; im.height = 40; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; who.appendChild(im); }
      var name = el(a.uri ? 'a' : 'span', 'name', a.displayName || 'Google user'); if (a.uri) { name.href = a.uri; name.rel = 'noopener'; }
      var meta = el('div'); meta.appendChild(name); meta.appendChild(el('span', 'when', r.relativePublishTimeDescription || ''));
      who.appendChild(meta); card.appendChild(who);
      var stars = el('span', 'stars', '★★★★★'.slice(0, Math.round(r.rating || 5))); stars.setAttribute('role', 'img'); stars.setAttribute('aria-label', (r.rating || 5) + ' out of 5 stars');
      card.appendChild(stars); card.appendChild(el('p', '', r.text || ''));
      box.appendChild(card);
    });
    wrap.hidden = false;
  }
  window.__glideReviews = function () {
    google.maps.importLibrary('places').then(function (lib) {
      var place = new lib.Place({id: CFG.placeId});
      return place.fetchFields({fields: ['reviews', 'rating', 'userRatingCount']}).then(function () { render(place); });
    }).catch(function () {});
  };
  var s = document.createElement('script');
  s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(CFG.apiKey) + '&v=weekly&loading=async&callback=__glideReviews';
  s.async = true; document.head.appendChild(s);
})();
