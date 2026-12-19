(function () {
  if (window.__relatedArticles) return;
  window.__relatedArticles = true;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function norm(p) {
    try { p = decodeURIComponent(p); } catch (e) {}
    return p.replace(/\/index\.html$/, '/').replace(/\/+$/, '').toLowerCase();
  }

  var css = '.more-articles{max-width:1100px;margin:48px auto 24px;padding:32px 24px 0;border-top:1px solid rgba(128,128,128,.3);color:inherit;box-sizing:border-box}' +
    '.more-articles h2{margin:0 0 18px;font-size:1.4rem;line-height:1.2}' +
    '.more-articles-grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}' +
    '.more-articles a{display:flex;flex-direction:column;gap:8px;color:inherit;text-decoration:none;border:1px solid rgba(128,128,128,.3);border-radius:14px;overflow:hidden;background:rgba(128,128,128,.07);transition:transform .15s,border-color .15s}' +
    '.more-articles a:hover,.more-articles a:focus-visible{transform:translateY(-2px);border-color:rgba(128,128,128,.7)}' +
    '.more-articles img{width:100%;height:150px;object-fit:cover;display:block}' +
    '.more-articles .ma-body{padding:4px 16px 16px;display:flex;flex-direction:column;gap:6px}' +
    '.more-articles .ma-tag{font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;opacity:.7}' +
    '.more-articles .ma-title{font-weight:700;line-height:1.3;font-size:1.02rem}' +
    '.more-articles .ma-more{margin-top:20px;font-size:.95rem}' +
    '.more-articles .ma-more a{display:inline;border:0;background:none;text-decoration:underline;border-radius:0}';

  fetch('/articles.html', { credentials: 'same-origin' })
    .then(function (r) { if (!r.ok) throw 0; return r.text(); })
    .then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var here = norm(location.pathname);
      var items = [];
      doc.querySelectorAll('.article-card').forEach(function (card) {
        var a = card.querySelector('.article-card-link');
        var h = card.querySelector('h2');
        if (!a || !h) return;
        var url = new URL(a.getAttribute('href'), location.origin + '/');
        var img = card.dataset.image ? new URL(card.dataset.image, location.origin + '/').href : '';
        var tag = card.querySelector('.article-tag');
        items.push({
          path: norm(url.pathname), href: url.href, title: h.textContent.trim(),
          tag: tag ? tag.textContent.trim() : '', img: img
        });
      });
      var idx = items.findIndex(function (i) { return i.path === here; });
      var others = items.filter(function (i) { return i.path !== here; });
      // Start after the current article (cyclic) so each article suggests different ones.
      var start = idx >= 0 ? idx : 0;
      var ordered = items.slice(start + 1).concat(items.slice(0, start)).filter(function (i) { return i.path !== here; });
      var picks = (idx >= 0 ? ordered : others).slice(0, 3);
      if (!picks.length) return;

      var style = document.createElement('style');
      style.textContent = css;
      document.head.appendChild(style);

      var sec = document.createElement('section');
      sec.className = 'more-articles';
      sec.setAttribute('aria-label', 'More articles');
      sec.innerHTML = '<h2>More articles you might like</h2><div class="more-articles-grid">' +
        picks.map(function (p) {
          return '<a href="' + esc(p.href) + '">' +
            (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : '') +
            '<span class="ma-body">' + (p.tag ? '<span class="ma-tag">' + esc(p.tag) + '</span>' : '') +
            '<span class="ma-title">' + esc(p.title) + '</span></span></a>';
        }).join('') +
        '</div><p class="ma-more"><a href="/articles.html">Browse all articles &rarr;</a></p>';

      var footer = document.querySelector('body > footer') || document.querySelector('footer');
      var main = document.querySelector('main');
      if (footer && footer.parentNode) footer.parentNode.insertBefore(sec, footer);
      else if (main && main.parentNode) main.parentNode.insertBefore(sec, main.nextSibling);
      else document.body.appendChild(sec);
    })
    .catch(function () {});
})();
