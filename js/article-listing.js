(function () {
  var api = 'https://byzdfbsgpycavidwidzr.supabase.co/rest/v1';
  var key = 'sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q';
  var headers = { apikey: key, 'Content-Type': 'application/json' };
  var storageKey = 'rdosio-article-likes';
  var cards = Array.from(document.querySelectorAll('.article-card[data-slug]'));
  var search = document.getElementById('article-search');
  var noResults = document.getElementById('no-results');

  function readLikes() {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '{}');
    } catch (error) {
      return {};
    }
  }

  function updateLikeButtons() {
    var likes = readLikes();
    document.querySelectorAll('.article-like').forEach(function (button) {
      var likeKey = button.closest('.article-card').dataset.likeKey;
      var liked = Boolean(likes[likeKey]);
      button.setAttribute('aria-pressed', String(liked));
      button.querySelector('span:not([aria-hidden])').textContent = liked ? 'Liked' : 'Like';
    });
  }

  document.querySelectorAll('.article-like').forEach(function (button) {
    button.addEventListener('click', function () {
      var likes = readLikes();
      var likeKey = button.closest('.article-card').dataset.likeKey;
      if (likes[likeKey]) delete likes[likeKey];
      else likes[likeKey] = true;
      try {
        localStorage.setItem(storageKey, JSON.stringify(likes));
      } catch (error) {}
      updateLikeButtons();
    });
  });
  updateLikeButtons();

  if (search) {
    search.addEventListener('input', function () {
      var query = search.value.trim().toLocaleLowerCase();
      var visible = 0;
      cards.forEach(function (card) {
        var content = card.querySelector('.article-card-link').textContent.toLocaleLowerCase();
        var matches = content.indexOf(query) !== -1;
        card.hidden = !matches;
        if (matches) visible += 1;
      });
      if (noResults) noResults.hidden = visible !== 0;
    });
  }

  var mostViewed = document.getElementById('most-viewed');
  if (mostViewed && cards.length) {
    var slugs = Array.from(new Set(cards.map(function (card) { return card.dataset.slug; })));
    var filter = 'in.(' + slugs.join(',') + ')';
    fetch(api + '/page_views?slug=' + encodeURIComponent(filter) + '&select=slug,views', { headers: headers })
      .then(function (response) {
        if (!response.ok) throw new Error(response.status);
        return response.json();
      })
      .then(function (rows) {
        var viewsBySlug = {};
        rows.forEach(function (row) { viewsBySlug[row.slug] = Number(row.views) || 0; });

        cards.forEach(function (card) {
          var views = viewsBySlug[card.dataset.slug] || 0;
          var output = card.querySelector('.article-views');
          if (output) output.textContent = views.toLocaleString() + (views === 1 ? ' view' : ' views');
        });

        var ranked = cards.filter(function (card, index) {
          return cards.findIndex(function (candidate) {
            return candidate.dataset.slug === card.dataset.slug;
          }) === index;
        }).sort(function (first, second) {
          return (viewsBySlug[second.dataset.slug] || 0) - (viewsBySlug[first.dataset.slug] || 0);
        }).slice(0, 3);
        var list = mostViewed.querySelector('.most-viewed-list');

        ranked.forEach(function (card, index) {
          var item = document.createElement('a');
          var image = document.createElement('img');
          var title = document.createElement('strong');
          var count = document.createElement('span');
          var views = viewsBySlug[card.dataset.slug] || 0;

          item.className = 'most-viewed-item';
          item.href = card.querySelector('.article-card-link').href;
          image.src = card.dataset.image;
          image.alt = '';
          title.textContent = (index + 1) + '. ' + card.querySelector('h2').textContent;
          count.textContent = views.toLocaleString() + (views === 1 ? ' view' : ' views');
          item.appendChild(image);
          item.appendChild(title);
          item.appendChild(count);
          list.appendChild(item);
        });
        if (ranked.length) mostViewed.hidden = false;
      })
      .catch(function () {
        cards.forEach(function (card) {
          var output = card.querySelector('.article-views');
          if (output) output.textContent = 'Views unavailable';
        });
      });
  }
})();