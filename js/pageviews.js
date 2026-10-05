/* Page views counter (Supabase) - counts every page load */
function pageview(n) {
  // Wait for the DOM if the script is loaded in <head>
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { pageview(n); });
    return;
  }

  var CFG = {
    SUPABASE_URL: "https://byzdfbsgpycavidwidzr.supabase.co/rest/v1",
    SUPABASE_KEY: "sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q",
    SLUG: n
  };
  var HEADERS = { apikey: CFG.SUPABASE_KEY, "Content-Type": "application/json" };
  var views = null;

  // Atomic increment via RPC (returns the new total)
  function hit() {
    return fetch(CFG.SUPABASE_URL + "/rpc/increment_page_view", {
      method: "POST", headers: HEADERS, body: JSON.stringify({ p_slug: CFG.SLUG })
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  function render() {
    if (views === null) return;
    var footer = document.querySelector("footer");
    if (!footer) return;
    var el = document.getElementById("pv-counter");
    if (!el) {
      var cols = footer.querySelectorAll(".grid > div");
      var host = cols.length ? cols[cols.length - 1] : footer;
      el = document.createElement("div");
      el.id = "pv-counter";
      el.style.cssText = "margin-top:12px;display:inline-block;padding:4px 10px;border:1px solid rgba(0,0,0,.15);" +
        "border-radius:999px;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:rgba(224, 209, 209, 0.6);" +
        "font-variant-numeric:tabular-nums;";
      host.appendChild(el);
    }
    el.textContent = Number(views).toLocaleString() + (views === 1 ? " page view" : " page views");
  }

  // The page may render after load (e.g. React), so re-attach if the footer appears/re-renders.
  var root = document.getElementById("root") || document.body;
  new MutationObserver(function () {
    if (views !== null && !document.getElementById("pv-counter")) render();
  }).observe(root, { childList: true, subtree: true });

  hit()
    .then(function (c) { views = c; render(); })
    .catch(function (err) { console.warn("[page views]", err); });
}

// Auto-run if the script tag has data-slug, e.g. <script src="pageviews.js" data-slug="main">
(function () {
  var s = document.currentScript;
  if (s && s.getAttribute("data-slug")) pageview(s.getAttribute("data-slug"));
})();