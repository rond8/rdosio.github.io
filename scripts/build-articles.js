const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const articlesDirectory = path.join(root, 'articles');
const categoryDirectory = path.join(root, 'categories');
const startMarker = '<!-- AUTO-ARTICLES:START -->';
const endMarker = '<!-- AUTO-ARTICLES:END -->';
const categoryPages = {
  interview: 'interviews.html',
  essay: 'essays.html',
  profile: 'profiles.html',
  'app update': 'app-updates.html',
  'app updates': 'app-updates.html'
};

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function getAttribute(tag, name) {
  for (const match of tag.matchAll(/([^\s=]+)\s*=\s*(["'])(.*?)\2/g)) {
    if (match[1].toLowerCase() === name.toLowerCase()) return decodeEntities(match[3]);
  }
  return '';
}

function getMeta(html, key) {
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const name = getAttribute(tag[0], 'name');
    const property = getAttribute(tag[0], 'property');
    if (name.toLowerCase() === key.toLowerCase() || property.toLowerCase() === key.toLowerCase()) {
      return getAttribute(tag[0], 'content');
    }
  }
  return '';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (character) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
  });
}

function inferCategory(title, description) {
  const content = (title + ' ' + description).toLowerCase();
  if (content.includes('interview')) return 'Interview';
  if (content.includes('profile')) return 'Profile';
  if (/app update|crush counter|event/.test(content)) return 'App Update';
  return 'Essay';
}

function getArticleSlug(html, filePath) {
  const explicitSlug = getMeta(html, 'article:slug');
  if (explicitSlug) return explicitSlug;
  const script = html.match(/<script\b[^>]*data-slug\s*=\s*(["'])(.*?)\1[^>]*>/i);
  return script ? decodeEntities(script[2]) : path.basename(filePath, '.html');
}

function getCardImage(html, filePath, title) {
  const image = getMeta(html, 'article:image') || getMeta(html, 'og:image');
  if (!image) return null;
  if (/^https?:\/\//i.test(image)) {
    return { src: image, alt: getMeta(html, 'og:image:alt') || 'Article image for ' + title };
  }

  const imagePath = image.startsWith('/')
    ? path.resolve(root, image.slice(1))
    : path.resolve(path.dirname(filePath), image);
  if (!fs.existsSync(imagePath)) return null;

  return {
    src: path.relative(root, imagePath).split(path.sep).map(encodeURIComponent).join('/'),
    alt: getMeta(html, 'og:image:alt') || 'Article image for ' + title
  };
}

function makeCard(article) {
  const listingDirectory = path.dirname(path.join(root, article.listingPage));
  const href = path.relative(listingDirectory, path.join(root, article.href))
    .split(path.sep).map(encodeURIComponent).join('/');
  const imageSrc = article.image && /^https?:\/\//i.test(article.image.src)
    ? article.image.src
    : article.image
      ? path.relative(listingDirectory, path.resolve(root, decodeURIComponent(article.image.src)))
        .split(path.sep).map(encodeURIComponent).join('/')
      : '';
  const image = article.image
    ? '<img src="' + escapeHtml(imageSrc) + '" alt="' + escapeHtml(article.image.alt) + '" loading="lazy">\n        '
    : '';

  return [
    '      <article class="article-card" data-slug="' + escapeHtml(article.slug) + '" data-image="' + escapeHtml(imageSrc) + '" data-like-key="' + escapeHtml(article.slug) + '">',
    '        <a class="article-card-link" href="' + escapeHtml(href) + '">',
    '        ' + image + '<span class="article-tag">' + escapeHtml(article.category) + '</span>',
    '        <h2>' + escapeHtml(article.title) + '</h2>',
    '        <p>' + escapeHtml(article.description) + '</p>',
    '        <span class="article-link">Read article</span>',
    '        </a>',
    '        <div class="article-actions"><span class="article-views">Loading views...</span><button class="article-like" type="button" aria-pressed="false"><span aria-hidden="true">&#9829;</span><span class="article-like-label">Like</span><span class="article-like-count">...</span></button></div>',
    '      </article>'
  ].join('\n');
}

function collectArticles() {
  return fs.readdirSync(articlesDirectory)
    .filter(function (name) { return name.endsWith('.html'); })
    .map(function (name) {
      const filePath = path.join(articlesDirectory, name);
      const html = fs.readFileSync(filePath, 'utf8');
      if (getMeta(html, 'og:type').toLowerCase() !== 'article') return null;

      const title = (getMeta(html, 'og:title') || getMeta(html, 'title') || path.basename(name, '.html'))
        .replace(/\s*\|\s*RD Osio\s*$/i, '');
      const description = getMeta(html, 'og:description') || getMeta(html, 'description');
      const category = getMeta(html, 'article:section') || getMeta(html, 'article:category') || inferCategory(title, description);

      return {
        href: path.relative(root, filePath).split(path.sep).join('/'),
        slug: getArticleSlug(html, filePath),
        title: title,
        description: description,
        category: category,
        image: getCardImage(html, filePath, title)
      };
    })
    .filter(Boolean);
}

function updateGeneratedSection(filePath, articles) {
  const listing = fs.readFileSync(filePath, 'utf8');
  const startIndex = listing.indexOf(startMarker);
  const endIndex = listing.indexOf(endMarker, startIndex + startMarker.length);
  if (startIndex < 0 || endIndex < 0 || listing.indexOf(startMarker, startIndex + startMarker.length) >= 0) {
    throw new Error('Expected exactly one auto-articles marker pair in ' + path.relative(root, filePath) + '.');
  }

  const beforeGenerated = listing.slice(0, startIndex);
  const existingHrefs = new Set(Array.from(beforeGenerated.matchAll(/class="article-card-link"\s+href="([^"]+)"/g), function (match) {
    return decodeURIComponent(match[1].split(/[?#]/)[0]);
  }));
  const pageName = path.relative(root, filePath).split(path.sep).join('/');
  const newArticles = articles.filter(function (article) {
    return !existingHrefs.has(path.posix.relative(path.posix.dirname(pageName), article.href));
  }).map(function (article) {
    return Object.assign({}, article, { listingPage: pageName });
  });
  const generatedCards = newArticles.map(makeCard).join('\n\n');
  const generatedSection = generatedCards ? '\n' + generatedCards + '\n      ' : '\n      ';
  const updatedListing = listing.slice(0, startIndex + startMarker.length) + generatedSection + listing.slice(endIndex);
  if (updatedListing !== listing) fs.writeFileSync(filePath, updatedListing);
  return newArticles.length;
}

const articles = collectArticles();
const mainCount = updateGeneratedSection(path.join(root, 'articles.html'), articles);
const categoryCounts = Object.create(null);
articles.forEach(function (article) {
  const page = categoryPages[article.category.toLowerCase().replace(/\s+/g, ' ').trim()];
  if (!page) return;
  const categoryPath = path.join(categoryDirectory, page);
  categoryCounts[page] = categoryCounts[page] || [];
  categoryCounts[page].push(article);
});

const uniqueCategoryPages = Array.from(new Set(Object.values(categoryPages)));
let categoryTotal = 0;
uniqueCategoryPages.forEach(function (page) {
  categoryTotal += updateGeneratedSection(path.join(categoryDirectory, page), categoryCounts[page] || []);
});
console.log('Generated ' + mainCount + ' main-list card(s) and ' + categoryTotal + ' category card(s).');