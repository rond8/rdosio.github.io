# rdosio.github.io

## Article listing

Add article pages under `articles/` with `og:type` set to `article`, an `og:title`, and an `og:description`. Add `article:section` with a category such as `Interview`, `Essay`, `Profile`, or `App Update`; use `og:image` for the card thumbnail and a `pageviews.js` script with a `data-slug` for view counts. The article card is generated automatically during Vercel builds. To update it locally, run `node scripts/build-articles.js`.