(function () {
  var api = 'https://byzdfbsgpycavidwidzr.supabase.co/rest/v1';
  var key = 'sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q';
  var headers = { apikey: key, 'Content-Type': 'application/json' };
  var likesStorageKey = 'rdosio-article-likes';
  var voterStorageKey = 'rdosio-like-voter-id';
  var cards = Array.from(document.querySelectorAll('.article-card[data-slug]'));
  var search = document.getElementById('article-search');
  var noResults = document.getElementById('no-results');
  var memoryLikes = {};

  function readLikes() {
    try {
      return JSON.parse(localStorage.getItem(likesStorageKey) || '{}');
    } catch (error) {
      return memoryLikes;
    }
  }

  function saveLikes(likes) {
    memoryLikes = likes;
    try {
      localStorage.setItem(likesStorageKey, JSON.stringify(likes));
    } catch (error) {}
  }

  function getVoterId() {
    try {
      var savedId = localStorage.getItem(voterStorageKey);
      if (savedId) return savedId;
      var newId = window.crypto && window.crypto.randomUUID
        ? window.crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (character) {
          var random = Math.random() * 16 | 0;
          return (character === 'x' ? random : (random & 3 | 8)).toString(16);
        });
      localStorage.setItem(voterStorageKey, newId);
      return newId;
    } catch (error) {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (character) {
        var random = Math.random() * 16 | 0;
        return (character === 'x' ? random : (random & 3 | 8)).toString(16);
      });
    }
  }

  var voterId = getVoterId();

  function updateLikeButton(button, liked) {
    button.setAttribute('aria-pressed', String(liked));
    button.querySelector('.article-like-label').textContent = liked ? 'Liked' : 'Like';
  }

  function updateLikeCount(likeKey, count) {
    document.querySelectorAll('.article-like').forEach(function (button) {
      if (button.closest('.article-card').dataset.likeKey === likeKey) {
        button.querySelector('.article-like-count').textContent = Number(count).toLocaleString();
      }
    });
  }

  document.querySelectorAll('.article-like').forEach(function (button) {
    var likeKey = button.closest('.article-card').dataset.likeKey;
    updateLikeButton(button, Boolean(readLikes()[likeKey]));
    button.addEventListener('click', function () {
      var likes = readLikes();
      var wasLiked = Boolean(likes[likeKey]);
      var isLiked = !wasLiked;
      likes[likeKey] = isLiked;
      saveLikes(likes);
      updateLikeButton(button, isLiked);
      button.disabled = true;

      fetch(api + '/rpc/toggle_article_like', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ p_article_slug: likeKey, p_voter_id: voterId, p_like: isLiked })
      })
        .then(function (response) {
          if (!response.ok) throw new Error(response.status);
          return response.json();
        })
        .then(function (count) { updateLikeCount(likeKey, count); })
        .catch(function () {
          var currentLikes = readLikes();
          if (wasLiked) currentLikes[likeKey] = true;
          else delete currentLikes[likeKey];
          saveLikes(currentLikes);
          updateLikeButton(button, wasLiked);
          button.querySelector('.article-like-count').textContent = 'Unavailable';
        })
        .then(function () { button.disabled = false; });
    });
  });

  var likeKeys = Array.from(new Set(cards.map(function (card) { return card.dataset.likeKey; })));
  if (likeKeys.length) {
    fetch(api + '/rpc/get_article_like_counts', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ p_article_slugs: likeKeys })
    })
      .then(function (response) {
        if (!response.ok) throw new Error(response.status);
        return response.json();
      })
      .then(function (rows) {
        rows.forEach(function (row) { updateLikeCount(row.article_slug, row.likes); });
      })
      .catch(function () {
        document.querySelectorAll('.article-like-count').forEach(function (count) {
          count.textContent = 'Unavailable';
        });
      });
  }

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
          title.textContent = (index + 1) + '. ' + card.querySelector('h2').textContent;
          count.textContent = views.toLocaleString() + (views === 1 ? ' view' : ' views');
          if (card.dataset.image) {
            image.src = card.dataset.image;
            image.alt = '';
            item.appendChild(image);
          }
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