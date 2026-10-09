const CFG = {
  SUPABASE_URL: "https://byzdfbsgpycavidwidzr.supabase.co/rest/v1",
  SUPABASE_KEY: "sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q"
};
const CATS = ["Food & Beverage","Packaging","Raw Materials","Retail Goods","Electronics","Clothing & Textile","Office & Supplies","Services","Other"];
const NAV = [["index.html","Home"],["suppliers.html","Find suppliers"],["register.html","Become a supplier"],["offers.html","Post an offer"]];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const peso = n => "\u20B1" + Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
const today = () => new Date().toISOString().slice(0, 10);

async function api(path, opts = {}) {
  const r = await fetch(CFG.SUPABASE_URL + path, { ...opts, headers: {
    apikey: CFG.SUPABASE_KEY, Authorization: "Bearer " + CFG.SUPABASE_KEY,
    "Content-Type": "application/json", Prefer: "return=representation", ...(opts.headers || {}) } });
  const t = await r.text(), d = t ? JSON.parse(t) : null;
  if (!r.ok) throw new Error(d?.message || "Request failed (" + r.status + ")");
  return d;
}
const mine = () => { try { return JSON.parse(localStorage.getItem("mySuppliers") || "[]").filter(i => UUID.test(i)); } catch { return []; } };
const remember = id => { try { localStorage.setItem("mySuppliers", JSON.stringify([...new Set([...mine(), id])])); } catch {} };
const say = (el, text, good) => { el.className = "alert " + (good ? "good" : "bad"); el.textContent = text; };
const activeOffers = s => (s.offers || []).filter(o => !o.valid_until || o.valid_until >= today());

function chrome() {
  let cur = location.pathname.split("/").pop() || "index.html";
  if (cur === "supplier.html") cur = "suppliers.html";
  $("#site-header").outerHTML = `<header class="site"><div class="container bar">
    <a class="brand" href="index.html" aria-label="SupplierLink home">
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="8"/><circle cx="10" cy="16" r="3"/><circle cx="22" cy="10" r="3"/><circle cx="22" cy="22" r="3"/><path d="M13 15l6-4M13 17l6 4"/></svg>
      <span>SupplierLink</span></a>
    <button class="menu" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" aria-label="Primary">${NAV.map(([h, t]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav></div></header>`;
  $("#site-footer").outerHTML = `<footer class="site"><div class="container"><span>&copy; ${new Date().getFullYear()} SupplierLink. Connecting small businesses with suppliers.</span>
    <span>${NAV.slice(1).map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</span></div></footer>`;
  const b = $("button.menu"), n = $("#nav");
  b.onclick = () => b.setAttribute("aria-expanded", n.classList.toggle("open"));
}

function card(s) {
  const o = activeOffers(s), low = o.length ? Math.min(...o.map(x => Number(x.price))) : null;
  return `<a class="card sc" href="supplier.html?id=${esc(s.id)}">
    <span class="badge">${esc(s.category)}</span><h3>${esc(s.name)}</h3>
    <div class="mute small">${esc(s.location)}</div>
    <p class="desc">${esc(s.description)}</p>
    <div class="foot"><span>${o.length} active offer${o.length === 1 ? "" : "s"}</span><span>${low !== null ? "From <b>" + peso(low) + "</b>" : "No offers yet"}</span></div></a>`;
}
const fillCats = (sel, all) => { if (all) sel.add(new Option("All categories", "")); CATS.forEach(c => sel.add(new Option(c, c))); };

const pages = {
  async home() {
    $("#cats").innerHTML = CATS.map(c => `<a class="card cat-link" href="suppliers.html?cat=${encodeURIComponent(c)}">${esc(c)}<span aria-hidden="true">&rarr;</span></a>`).join("");
    try {
      const s = await api("/suppliers?select=id,offers(id)");
      $("#nS").textContent = s.length; $("#nO").textContent = s.reduce((a, x) => a + x.offers.length, 0);
      $("#stats").hidden = false;
    } catch {}
  },
  async suppliers() {
    const p = new URLSearchParams(location.search), q = $("#q"), cat = $("#cat"); let all = [];
    fillCats(cat, true); q.value = p.get("q") || ""; cat.value = CATS.includes(p.get("cat")) ? p.get("cat") : "";
    const draw = () => {
      const t = q.value.toLowerCase().trim(), rows = all.filter(s => (!cat.value || s.category === cat.value) &&
        (!t || [s.name, s.description, s.location, s.category, ...(s.offers || []).map(o => o.title + " " + (o.details || ""))].join(" ").toLowerCase().includes(t)));
      $("#count").textContent = rows.length + (rows.length === 1 ? " supplier" : " suppliers");
      $("#list").innerHTML = rows.length ? rows.map(card).join("") :
        `<div class="empty" style="grid-column:1/-1"><h3>No suppliers match your search</h3><p>Try a different keyword or category, or register as the first supplier in this space.</p><a class="btn" href="register.html">Become a supplier</a></div>`;
    };
    q.oninput = draw; cat.onchange = draw;
    try { all = await api("/suppliers?select=*,offers(*)&order=created_at.desc"); draw(); }
    catch (e) { $("#count").textContent = ""; $("#list").innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>Suppliers could not be loaded</h3><p>${esc(e.message)}</p></div>`; }
  },
  async detail() {
    const id = new URLSearchParams(location.search).get("id"), box = $("#detail");
    if (!UUID.test(id || "")) { box.innerHTML = `<div class="empty"><h3>Supplier not found</h3><a class="btn" href="suppliers.html">Browse suppliers</a></div>`; return; }
    try {
      const [s] = await api("/suppliers?id=eq." + id + "&select=*,offers(*)");
      if (!s) throw new Error("This supplier profile does not exist.");
      document.title = s.name + " | SupplierLink";
      const o = activeOffers(s), ph = String(s.phone || "").replace(/[^\d+]/g, "");
      box.innerHTML = `<div class="detail"><div>
        <span class="badge">${esc(s.category)}</span><h1 style="font-size:2rem">${esc(s.name)}</h1>
        <p class="lead" style="margin-top:12px">${esc(s.description)}</p>
        <h2 style="margin:36px 0 8px;font-size:1.3rem">Current offers</h2>
        <div class="card">${o.length ? o.map(x => `<div class="offer"><div><strong>${esc(x.title)}</strong>
          <div class="mute small">${[x.details, x.min_order && "Minimum order: " + x.min_order, x.valid_until && "Valid until " + x.valid_until].filter(Boolean).map(esc).join(" &middot; ")}</div></div>
          <div class="price">${peso(x.price)}<div class="mute small" style="font-weight:400">${esc(x.unit || "")}</div></div></div>`).join("") : `<p class="mute" style="margin:0">This supplier has not posted any active offers.</p>`}</div></div>
        <aside class="card"><h3>Contact</h3><dl>
          <dt>Location</dt><dd>${esc(s.location)}</dd>
          ${s.contact_name ? `<dt>Contact person</dt><dd>${esc(s.contact_name)}</dd>` : ""}
          <dt>Phone</dt><dd>${esc(s.phone)}</dd>${s.email ? `<dt>Email</dt><dd>${esc(s.email)}</dd>` : ""}</dl>
          <div class="actions">${ph ? `<a class="btn sm" href="tel:${esc(ph)}">Call supplier</a>` : ""}${s.email ? `<a class="btn sm secondary" href="mailto:${esc(s.email)}">Send email</a>` : ""}</div></aside></div>`;
    } catch (e) { box.innerHTML = `<div class="empty"><h3>Could not load this supplier</h3><p>${esc(e.message)}</p><a class="btn" href="suppliers.html">Browse suppliers</a></div>`; }
  },
  register() {
    fillCats($("#category"));
    $("#form").onsubmit = async e => {
      e.preventDefault(); const b = $("#go"), m = $("#msg"); b.disabled = true; b.textContent = "Creating profile...";
      const f = Object.fromEntries(new FormData(e.target)); for (const k in f) if (f[k] === "") f[k] = null;
      try { const [r] = await api("/suppliers", { method: "POST", body: JSON.stringify(f) }); remember(r.id); location.href = "offers.html?new=1"; }
      catch (err) { say(m, err.message, false); b.disabled = false; b.textContent = "Create supplier profile"; }
    };
  },
  async offers() {
    const ids = mine(), form = $("#form"), gate = $("#gate");
    if (new URLSearchParams(location.search).get("new")) say($("#msg"), "Your supplier profile is ready. Post your first offer below.", true);
    if (!ids.length) { gate.hidden = false; form.hidden = true; $("#msg").className = "alert"; return; }
    try {
      const own = await api("/suppliers?id=in.(" + ids.join(",") + ")&select=id,name");
      if (!own.length) { gate.hidden = false; form.hidden = true; return; }
      own.forEach(s => $("#sup").add(new Option(s.name, s.id)));
    } catch (e) { say($("#msg"), e.message, false); return; }
    form.onsubmit = async e => {
      e.preventDefault(); const b = $("#go"), m = $("#msg"); b.disabled = true;
      const f = Object.fromEntries(new FormData(e.target)); for (const k in f) if (f[k] === "") f[k] = null; f.price = Number(f.price);
      try { await api("/offers", { method: "POST", body: JSON.stringify(f) }); const id = f.supplier_id; e.target.reset(); $("#sup").value = id;
        m.className = "alert good"; m.innerHTML = `Offer published. <a href="supplier.html?id=${esc(id)}">View your profile</a>`; }
      catch (err) { say(m, err.message, false); }
      b.disabled = false;
    };
  }
};
chrome(); pages[document.body.dataset.page]?.();
