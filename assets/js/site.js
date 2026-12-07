/* Kovra — shared site behaviour. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Header state + mobile menu ---------- */
  var header = $(".site-header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var toggle = $(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = document.documentElement.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".mobile-panel a").forEach(function (a) {
      a.addEventListener("click", function () { document.documentElement.classList.remove("nav-open"); });
    });
  }

  /* ---------- Syntax highlighting (tiny, for marketing + docs) ---------- */
  var KW = {
    ts: "import export from const let var function return async await new class extends interface type if else for while of in try catch throw true false null undefined as default switch case break this void",
    rust: "use pub fn let mut struct enum impl trait match if else for while loop return self Self mod crate super as const static true false Ok Err Some None where async await",
    py: "import from def return if else elif for while in as with class try except raise True False None and or not async await lambda pass",
    bash: "",
    json: "true false null",
    toml: "true false",
    yaml: "true false null"
  };
  var ALIAS = { js: "ts", javascript: "ts", typescript: "ts", tsx: "ts", jsx: "ts", rs: "rust", python: "py", sh: "bash", shell: "bash", zsh: "bash", console: "bash", yml: "yaml", http: "bash" };

  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function highlight(code, lang) {
    lang = ALIAS[lang] || lang;
    if (!KW.hasOwnProperty(lang)) return esc(code);
    var kws = {};
    KW[lang].split(" ").forEach(function (k) { if (k) kws[k] = 1; });
    var comment = (lang === "py" || lang === "bash" || lang === "toml" || lang === "yaml") ? "#[^\\n]*" : "\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/";
    var parts = [
      "(" + comment + ")",
      "(\"(?:[^\"\\\\\\n]|\\\\.)*\"|'(?:[^'\\\\\\n]|\\\\.)*'|`(?:[^`\\\\]|\\\\.)*`)",
      "(\\b\\d[\\d_]*(?:\\.\\d+)?(?:e[+-]?\\d+)?\\b)",
      "(--?[a-zA-Z][\\w-]*)",
      "([A-Za-z_$][\\w$]*)"
    ];
    var re = new RegExp(parts.join("|"), "g");
    var out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      var t = m[0];
      if (m[1]) out += '<span class="tok-c">' + esc(t) + "</span>";
      else if (m[2]) out += '<span class="tok-s">' + esc(t) + "</span>";
      else if (m[3]) out += '<span class="tok-n">' + esc(t) + "</span>";
      else if (m[4]) {
        if (lang === "bash" && /(^|\s)$/.test(code.slice(Math.max(0, m.index - 1), m.index))) out += '<span class="tok-k">' + esc(t) + "</span>";
        else out += esc(t);
      }
      else if (m[5]) {
        if (kws[t]) out += '<span class="tok-k">' + t + "</span>";
        else if (code.charAt(m.index + t.length) === "(" || code.charAt(m.index + t.length) === "!") out += '<span class="tok-f">' + t + "</span>";
        else out += esc(t);
      }
      last = re.lastIndex;
    }
    return out + esc(code.slice(last));
  }
  window.KovraHighlight = highlight;

  $$("pre[data-lang]").forEach(function (pre) {
    if (pre.hasAttribute("data-raw")) return;
    pre.innerHTML = highlight(pre.textContent, pre.getAttribute("data-lang"));
  });

  /* ---------- Code tabs + copy ---------- */
  $$("[data-tabs]").forEach(function (box) {
    var tabs = $$(".code-tab", box);
    var panes = $$("pre", box);
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t, j) { t.setAttribute("aria-selected", i === j ? "true" : "false"); });
        panes.forEach(function (p, j) { p.hidden = i !== j; });
      });
    });
  });

  var COPY_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg>';
  function wireCopy(btn, getText) {
    btn.innerHTML = COPY_ICON + "<span>Copy</span>";
    btn.addEventListener("click", function () {
      var text = getText();
      var done = function () {
        btn.querySelector("span").textContent = "Copied";
        setTimeout(function () { btn.querySelector("span").textContent = "Copy"; }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done);
      else done();
    });
  }
  window.KovraWireCopy = wireCopy;
  $$(".code .copy-btn").forEach(function (btn) {
    var box = btn.closest(".code");
    wireCopy(btn, function () {
      var pre = $$("pre", box).filter(function (p) { return !p.hidden; })[0];
      if (!pre) return "";
      // copy only the resulting code: skip deleted diff lines
      var clone = pre.cloneNode(true);
      $$(".ln-del", clone).forEach(function (n) { n.remove(); });
      return clone.textContent.replace(/\n{2,}/g, "\n\n").trim();
    });
  });

  /* ---------- Live network numbers (simulated, deterministic by clock) ---------- */
  var stats = $$("[data-stat]");
  if (stats.length) {
    var GENESIS = Date.UTC(2026, 0, 14, 16, 0, 0); // mainnet genesis (fictional)
    var SLOT_MS = 400;
    var fmt = new Intl.NumberFormat("en-US");
    var tps = 4180, fee = 0.00012, fin = 0.81;
    function tick() {
      var now = Date.now();
      var slot = Math.floor((now - GENESIS) / SLOT_MS) + 12000000;
      tps += (Math.random() - 0.5) * 220; tps = Math.max(3600, Math.min(5400, tps));
      fee += (Math.random() - 0.5) * 0.000004; fee = Math.max(0.000105, Math.min(0.000135, fee));
      fin += (Math.random() - 0.5) * 0.03; fin = Math.max(0.74, Math.min(0.88, fin));
      var day = Math.floor((now / 1000) % 86400);
      var payments = 2840000 + Math.floor(day * 13.7);
      stats.forEach(function (el) {
        var k = el.getAttribute("data-stat");
        if (k === "slot") el.textContent = fmt.format(slot);
        if (k === "tps") el.textContent = fmt.format(Math.round(tps));
        if (k === "fee") el.textContent = "$" + fee.toFixed(5);
        if (k === "finality") el.textContent = fin.toFixed(2);
        if (k === "payments") el.textContent = fmt.format(payments);
      });
    }
    tick();
    if (!reduceMotion) setInterval(tick, SLOT_MS);
  }

  /* ---------- In-view triggers (data visuals only) ---------- */
  function onView(el, cb, threshold) {
    if (!el) return;
    if (!("IntersectionObserver" in window) || reduceMotion) { cb(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { cb(); io.disconnect(); }
    }, { threshold: threshold || 0.35 });
    io.observe(el);
  }
  $$(".fee-table").forEach(function (t) { onView(t, function () { t.classList.add("in-view"); }); });

  /* ---------- Architecture stack ---------- */
  var stack = $(".stack");
  if (stack) {
    var plates = $$(".plate", stack);
    var items = $$(".arch-item");
    function activate(idx) {
      items.forEach(function (it, i) {
        it.classList.toggle("is-active", i === idx);
        var b = $("button", it); if (b) b.setAttribute("aria-expanded", i === idx ? "true" : "false");
      });
      plates.forEach(function (p) { p.classList.toggle("is-active", +p.getAttribute("data-layer") === idx); });
    }
    items.forEach(function (it, i) {
      var b = $("button", it);
      b.addEventListener("click", function () { activate(i); });
      b.addEventListener("mouseenter", function () { activate(i); });
      b.addEventListener("focus", function () { activate(i); });
    });
    onView(stack, function () { stack.classList.add("is-built"); }, 0.25);
    activate(0);
  }

  /* ---------- Checkout: pointer tilt + pay demo ---------- */
  $$("[data-tilt]").forEach(function (card) {
    var scene = card.parentElement;
    if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
      scene.addEventListener("pointermove", function (e) {
        var r = scene.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add("is-tracking");
        card.style.setProperty("--ry", (px * 18).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-py * 14).toFixed(2) + "deg");
      });
      scene.addEventListener("pointerleave", function () {
        card.classList.remove("is-tracking");
        card.style.removeProperty("--ry"); card.style.removeProperty("--rx");
      });
    }
    var pay = $(".co-pay", card);
    var label = pay && $(".co-pay-label", pay);
    if (pay && label) {
      var original = label.textContent;
      pay.addEventListener("click", function () {
        if (card.getAttribute("data-state") === "paying") return;
        if (card.getAttribute("data-state") === "paid") {
          card.setAttribute("data-state", "idle"); label.textContent = original; return;
        }
        card.setAttribute("data-state", "paying");
        label.textContent = "Confirming";
        var ms = 380 + Math.round(Math.random() * 70);
        setTimeout(function () {
          card.setAttribute("data-state", "paid");
          label.textContent = "Paid. Settled in " + ms + " ms";
          var sig = $(".co-sig", card);
          if (sig) {
            var abc = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz", s = "";
            for (var i = 0; i < 12; i++) s += abc[(Math.random() * abc.length) | 0];
            sig.textContent = s.slice(0, 6) + "…" + s.slice(6);
          }
        }, ms + 520);
      });
    }
  });

  /* ---------- Ecosystem filters ---------- */
  var filters = $$(".filter");
  if (filters.length) {
    var cards = $$(".eco");
    filters.forEach(function (f) {
      var cat = f.getAttribute("data-filter");
      var n = cat === "all" ? cards.length : cards.filter(function (c) { return c.getAttribute("data-cat") === cat; }).length;
      var cnt = $(".count", f); if (cnt) cnt.textContent = n;
      f.addEventListener("click", function () {
        filters.forEach(function (x) { x.setAttribute("aria-pressed", x === f ? "true" : "false"); });
        cards.forEach(function (c) { c.hidden = !(cat === "all" || c.getAttribute("data-cat") === cat); });
      });
    });
  }

  /* ---------- Local preview: point deep docs links at hash routes ----------
     On the live site, /docs/payments/webhooks is served by a rewrite in
     vercel.json. Simple local servers don't do rewrites, so use /docs/#/… there. */
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(location.hostname) && !document.body.classList.contains("docs-body")) {
    $$('a[href^="/docs/"]').forEach(function (a) {
      var m = a.getAttribute("href").match(/^\/docs\/([^#?]+?)\/?(#.*)?$/);
      if (m) a.setAttribute("href", "/docs/#/" + m[1] + (m[2] || ""));
    });
  }

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
