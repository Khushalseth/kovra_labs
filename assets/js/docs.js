/*
 * Kovra docs app.
 * Renders the Markdown files in /docs (the same files you see on GitHub)
 * with a sidebar, on-page outline, search and clean URLs.
 */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var GITHUB = document.body.getAttribute("data-github") || "";
  var DEFAULT = "getting-started/introduction";
  // Clean URLs (/docs/payments/webhooks) need the rewrite in vercel.json.
  // Local previews fall back to hash URLs (/docs/#/payments/webhooks).
  var PRETTY = /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(location.hostname);

  var nav = null, flat = [], searchIndex = null, current = null;
  var article = $("#doc"), toc = $("#toc"), side = $("#side-nav");

  /* ======================= Markdown ======================= */

  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function slugify(t) {
    return t.toLowerCase().replace(/<[^>]+>/g, "").replace(/`/g, "").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");
  }

  function inline(s) {
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
    s = esc(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2">');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, text, href) {
      var ext = /^https?:/.test(href);
      return '<a href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + text + "</a>";
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^\w*])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>");
    s = s.replace(/(^|[^\w])_([^_\n]+)_(?!\w)/g, "$1<em>$2</em>");
    s = s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return "<code>" + esc(codes[+i]) + "</code>"; });
    return s;
  }

  function codeBlock(code, lang, title) {
    var label = title || ({ ts: "TypeScript", typescript: "TypeScript", js: "JavaScript", javascript: "JavaScript", rust: "Rust", rs: "Rust", py: "Python", python: "Python", bash: "Terminal", sh: "Terminal", shell: "Terminal", json: "JSON", toml: "TOML", yaml: "YAML", yml: "YAML", http: "HTTP", text: "Text" }[lang] || lang || "Code");
    var html = window.KovraHighlight ? window.KovraHighlight(code, lang || "") : esc(code);
    return '<div class="code"><div class="code-bar"><span>' + esc(label) + '</span><button class="copy-btn" type="button"></button></div><pre data-lang="' + esc(lang || "") + '">' + html + "</pre></div>";
  }

  function renderList(lines, start) {
    // lines: array of raw lines belonging to one list block
    var out = [], i = start || 0;
    var first = lines[i].match(/^(\s*)([-*+]|\d+\.)\s+/);
    var indent = first[1].length;
    var ordered = /\d/.test(first[2]);
    out.push(ordered ? "<ol>" : "<ul>");
    while (i < lines.length) {
      var m = lines[i].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
      if (!m) { i++; continue; }
      var ind = m[1].length;
      if (ind < indent) break;
      if (ind > indent) {
        var sub = renderList(lines, i);
        out[out.length - 1] = out[out.length - 1].replace(/<\/li>$/, sub.html + "</li>");
        i = sub.next; continue;
      }
      var text = m[3];
      i++;
      while (i < lines.length && !/^\s*([-*+]|\d+\.)\s+/.test(lines[i]) && /^\s+\S/.test(lines[i])) {
        text += " " + lines[i].trim(); i++;
      }
      var task = text.match(/^\[( |x)\]\s+(.*)$/);
      if (task) text = (task[1] === "x" ? "&#9745; " : "&#9744; ") + task[2];
      out.push("<li>" + inline(text) + "</li>");
    }
    out.push(ordered ? "</ol>" : "</ul>");
    return { html: out.join(""), next: i };
  }

  function markdown(src, nested) {
    var lines = src.replace(/\r\n?/g, "\n").split("\n");
    var html = [], i = 0, title = "", lead = "";
    var para = [];
    function flush() {
      if (para.length) { html.push("<p>" + inline(para.join(" ")) + "</p>"); para = []; }
    }
    while (i < lines.length) {
      var line = lines[i];

      // fenced code
      var fence = line.match(/^```\s*([\w+-]*)\s*(?:title="([^"]*)")?\s*$/);
      if (fence) {
        flush();
        var buf = []; i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        html.push(codeBlock(buf.join("\n"), fence[1], fence[2]));
        continue;
      }

      // HTML comments
      if (/^<!--/.test(line)) { flush(); while (i < lines.length && !/-->/.test(lines[i])) i++; i++; continue; }

      // headings
      var h = line.match(/^(#{1,4})\s+(.*?)\s*#*\s*$/);
      if (h) {
        flush();
        var lvl = h[1].length, text = h[2];
        if (lvl === 1 && !title) { title = text; i++; continue; }
        var id = slugify(text);
        html.push("<h" + lvl + ' id="' + id + '"><a class="anchor" href="#' + id + '">' + inline(text) + "</a></h" + lvl + ">");
        i++; continue;
      }

      // hr
      if (/^(-{3,}|\*{3,})\s*$/.test(line)) { flush(); html.push("<hr>"); i++; continue; }

      // blockquote / GitHub alerts
      if (/^>\s?/.test(line)) {
        flush();
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, "")); i++; }
        var alert = q[0] && q[0].match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i);
        if (alert) {
          var kind = alert[1].toLowerCase();
          var label = kind.charAt(0).toUpperCase() + kind.slice(1);
          html.push('<div class="callout ' + kind + '"><span class="callout-title">' + label + "</span>" + markdown(q.slice(1).join("\n"), true).html + "</div>");
        } else {
          html.push("<blockquote>" + markdown(q.join("\n"), true).html + "</blockquote>");
        }
        continue;
      }

      // table
      if (/^\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        flush();
        var cells = function (l) { return l.trim().replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); }); };
        var head = cells(line); i += 2;
        var rows = [];
        while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) { rows.push(cells(lines[i])); i++; }
        html.push('<div class="table-wrap"><table><thead><tr>' + head.map(function (c) { return "<th>" + inline(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + inline(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>");
        continue;
      }

      // lists
      if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
        flush();
        var block = [];
        while (i < lines.length && (/^\s*([-*+]|\d+\.)\s+/.test(lines[i]) || (/^\s+\S/.test(lines[i]) && block.length))) { block.push(lines[i]); i++; }
        html.push(renderList(block, 0).html);
        continue;
      }

      // blank
      if (/^\s*$/.test(line)) { flush(); i++; continue; }

      para.push(line.trim());
      if (!lead && html.length === 0) { /* first paragraph becomes lead */ }
      i++;
    }
    flush();
    // promote first paragraph to lead
    if (!nested && html.length && /^<p>/.test(html[0])) { lead = html[0].replace(/^<p>/, '<p class="doc-lead">'); html[0] = lead; }
    return { title: title, html: html.join("\n") };
  }

  /* ======================= Routing ======================= */

  function slugFromLocation() {
    var p = location.pathname.replace(/\/index\.html$/, "/");
    var m = p.match(/^\/docs\/(.+?)\/?$/);
    if (m && !/\.md$/.test(m[1])) return m[1];
    var h = location.hash.match(/^#\/([^#]+)(#.*)?$/);
    if (h) return h[1];
    return DEFAULT;
  }
  function anchorFromLocation() {
    var h = location.hash;
    if (/^#\//.test(h)) { var parts = h.split("#"); return parts[2] || ""; }
    return h.replace(/^#/, "");
  }
  function urlFor(slug, anchor) {
    var a = anchor ? "#" + anchor : "";
    return PRETTY ? "/docs/" + slug + a : "/docs/#/" + slug + a;
  }

  function resolveHref(href) {
    // returns {slug, anchor} for internal doc links, or null
    if (/^(https?:|mailto:)/.test(href)) return null;
    var anchor = "";
    var hashIdx = href.indexOf("#");
    if (hashIdx === 0) return { slug: current, anchor: href.slice(1) };
    if (hashIdx > 0) { anchor = href.slice(hashIdx + 1); href = href.slice(0, hashIdx); }
    if (/^\/docs\//.test(href)) {
      var s = href.replace(/^\/docs\//, "").replace(/\.md$/, "").replace(/\/$/, "");
      return { slug: s || DEFAULT, anchor: anchor };
    }
    if (/\.md$/.test(href)) {
      var base = current.split("/").slice(0, -1), outside = false;
      href.split("/").forEach(function (seg) {
        if (seg === "..") { if (base.length) base.pop(); else outside = true; }
        else if (seg !== "." && seg) base.push(seg);
      });
      // links that leave /docs (e.g. ../../ECOSYSTEM.md) open on GitHub
      if (outside) return { external: GITHUB + "/blob/main/" + base.join("/") };
      var slug = base.join("/").replace(/\.md$/, "");
      if (slug === "README") slug = DEFAULT;
      return { slug: slug, anchor: anchor };
    }
    return null;
  }

  function go(slug, anchor, push) {
    if (push) history.pushState({ slug: slug }, "", urlFor(slug, anchor));
    load(slug, anchor);
  }

  /* ======================= Rendering ======================= */

  function buildSidebar() {
    side.innerHTML = nav.sections.map(function (sec) {
      return '<div class="side-group"><h5>' + esc(sec.title) + "</h5><ul>" +
        sec.items.map(function (it) { return '<li><a href="' + urlFor(it.path) + '" data-slug="' + it.path + '">' + esc(it.title) + "</a></li>"; }).join("") +
        "</ul></div>";
    }).join("");
  }

  function setActive(slug) {
    $$("a[data-slug]", side).forEach(function (a) {
      var on = a.getAttribute("data-slug") === slug;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      if (on) {
        var r = a.getBoundingClientRect(), sr = side.getBoundingClientRect();
        if (r.top < sr.top || r.bottom > sr.bottom) a.scrollIntoView({ block: "center" });
      }
    });
  }

  function load(slug, anchor) {
    current = slug;
    var idx = flat.findIndex(function (x) { return x.path === slug; });
    var meta = flat[idx];
    setActive(slug);
    $("#docs-side").classList.remove("is-open");
    article.innerHTML = '<div class="doc-loading">Loading…</div>';

    fetch("/docs/" + slug + ".md", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (src) {
      var md = markdown(src);
      var section = meta ? meta.section : "Docs";
      var prev = flat[idx - 1], next = flat[idx + 1];
      article.innerHTML =
        '<div class="doc-crumb">' + esc(section) + "</div>" +
        "<h1>" + inline(md.title || (meta && meta.title) || slug) + "</h1>" +
        md.html +
        '<div class="doc-foot"><a href="' + GITHUB + "/blob/main/docs/" + slug + '.md" target="_blank" rel="noopener">Edit this page on GitHub</a><span>Was this page useful? <a href="' + GITHUB + '/issues/new?labels=docs&title=Docs%20feedback:%20' + encodeURIComponent(slug) + '" target="_blank" rel="noopener">Tell us</a></span></div>' +
        '<nav class="pager" aria-label="Pagination">' +
        (prev ? '<a class="prev" href="' + urlFor(prev.path) + '" data-slug="' + prev.path + '"><small>Previous</small><span>' + esc(prev.title) + "</span></a>" : "<span></span>") +
        (next ? '<a class="next" href="' + urlFor(next.path) + '" data-slug="' + next.path + '"><small>Next</small><span>' + esc(next.title) + "</span></a>" : "") +
        "</nav>";
      document.title = (md.title || (meta && meta.title)) + " | Kovra Docs";
      $$(".code .copy-btn", article).forEach(function (btn) {
        var pre = btn.closest(".code").querySelector("pre");
        window.KovraWireCopy(btn, function () { return pre.textContent; });
      });
      buildToc();
      if (anchor) {
        var el = document.getElementById(anchor);
        if (el) { el.scrollIntoView(); return; }
      }
      window.scrollTo(0, 0);
    }).catch(function () {
      article.innerHTML = '<h1>Page not found</h1><div class="doc-error"><p>We couldn\'t find <code>' + esc(slug) + '.md</code>. It may have moved.</p><p><a href="' + urlFor(DEFAULT) + '" data-slug="' + DEFAULT + '">Go to the introduction</a></p></div>';
      toc.innerHTML = "";
    });
  }

  var tocObserver = null;
  function buildToc() {
    var heads = $$("h2, h3", article);
    if (!heads.length) { toc.innerHTML = ""; return; }
    toc.innerHTML = "<h6>On this page</h6><ul>" + heads.map(function (h) {
      return '<li><a class="lvl' + h.tagName[1] + '" href="#' + h.id + '" data-anchor="' + h.id + '">' + esc(h.textContent) + "</a></li>";
    }).join("") + "</ul>" +
      '<div class="toc-extra"><a href="' + GITHUB + "/blob/main/docs/" + current + '.md" target="_blank" rel="noopener"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>View source</a></div>';
    if (tocObserver) tocObserver.disconnect();
    if ("IntersectionObserver" in window) {
      tocObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            $$("a", toc).forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("data-anchor") === e.target.id); });
          }
        });
      }, { rootMargin: "-80px 0px -70% 0px" });
      heads.forEach(function (h) { tocObserver.observe(h); });
    }
  }

  /* ======================= Search ======================= */

  var modal = $("#search"), input = $("#search-input"), results = $("#search-results"), sel = 0;

  function openSearch() {
    modal.classList.add("is-open");
    input.value = ""; renderResults("");
    setTimeout(function () { input.focus(); }, 10);
    if (!searchIndex) {
      fetch("/docs/search-index.json").then(function (r) { return r.json(); }).then(function (d) { searchIndex = d; renderResults(input.value); }).catch(function () { searchIndex = []; });
    }
  }
  function closeSearch() { modal.classList.remove("is-open"); }

  function renderResults(q) {
    q = q.trim().toLowerCase();
    var pool = searchIndex && searchIndex.length ? searchIndex : flat.map(function (f) { return { path: f.path, title: f.title, section: f.section, headings: [], text: f.desc || "" }; });
    var hits;
    if (!q) {
      hits = pool.slice(0, 7).map(function (d) { return { d: d, score: 1, snip: d.section }; });
    } else {
      var terms = q.split(/\s+/);
      hits = [];
      pool.forEach(function (d) {
        var score = 0, t = d.title.toLowerCase(), body = (d.text || "").toLowerCase(), hs = (d.headings || []).join(" ").toLowerCase();
        var ok = terms.every(function (term) { return t.indexOf(term) > -1 || body.indexOf(term) > -1 || hs.indexOf(term) > -1; });
        if (!ok) return;
        terms.forEach(function (term) {
          if (t.indexOf(term) > -1) score += 10;
          if (hs.indexOf(term) > -1) score += 4;
          if (body.indexOf(term) > -1) score += 1;
        });
        var pos = body.indexOf(terms[0]), snip = d.section;
        if (pos > -1) {
          var raw = (d.text || "").slice(Math.max(0, pos - 40), pos + 90);
          snip = (pos > 40 ? "…" : "") + esc(raw).replace(new RegExp("(" + terms[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>") + "…";
        }
        hits.push({ d: d, score: score, snip: snip });
      });
      hits.sort(function (a, b) { return b.score - a.score; });
      hits = hits.slice(0, 9);
    }
    sel = 0;
    if (!hits.length) { results.innerHTML = '<li class="search-empty">No results for “' + esc(q) + '”. Try a shorter word.</li>'; return; }
    results.innerHTML = hits.map(function (h, i) {
      return '<li><a href="' + urlFor(h.d.path) + '" data-slug="' + h.d.path + '"' + (i === 0 ? ' class="is-sel"' : "") + '><span class="sr-title">' + esc(h.d.title) + '</span><span class="sr-path">' + esc(h.d.section) + '</span><span class="sr-snip">' + h.snip + "</span></a></li>";
    }).join("");
  }

  /* ======================= Wiring ======================= */

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    var slug = a.getAttribute("data-slug");
    var r = slug ? { slug: slug, anchor: "" } : (a.closest("#doc, #toc") ? resolveHref(a.getAttribute("href") || "") : null);
    if (!r) return;
    e.preventDefault();
    if (r.external) { window.open(r.external, "_blank", "noopener"); return; }
    closeSearch();
    if (r.slug === current && r.anchor) {
      var el = document.getElementById(r.anchor);
      if (el) { el.scrollIntoView({ behavior: "smooth" }); history.replaceState(null, "", urlFor(current, r.anchor)); }
      return;
    }
    go(r.slug, r.anchor, true);
  });

  window.addEventListener("popstate", function () { load(slugFromLocation(), anchorFromLocation()); });

  $(".search-trigger").addEventListener("click", openSearch);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeSearch(); });
  input.addEventListener("input", function () { renderResults(input.value); });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName))) {
      e.preventDefault(); openSearch(); return;
    }
    if (!modal.classList.contains("is-open")) return;
    var items = $$("a", results);
    if (e.key === "Escape") closeSearch();
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!items.length) return;
      items[sel].classList.remove("is-sel");
      sel = (sel + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
      items[sel].classList.add("is-sel"); items[sel].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && items[sel]) { e.preventDefault(); items[sel].click(); }
  });

  $(".docs-menu-btn").addEventListener("click", function () { $("#docs-side").classList.toggle("is-open"); });

  var kbd = $(".search-trigger kbd");
  if (kbd && !/Mac|iPhone|iPad/.test(navigator.platform)) kbd.textContent = "Ctrl K";

  fetch("/docs/nav.json").then(function (r) { return r.json(); }).then(function (data) {
    nav = data;
    nav.sections.forEach(function (s) { s.items.forEach(function (it) { flat.push({ path: it.path, title: it.title, desc: it.description, section: s.title }); }); });
    buildSidebar();
    var slug = slugFromLocation();
    // normalise /docs/ to the introduction without adding a history entry
    if (PRETTY && /^\/docs\/?(index\.html)?$/.test(location.pathname) && !location.hash) history.replaceState(null, "", urlFor(slug));
    load(slug, anchorFromLocation());
  }).catch(function () {
    article.innerHTML = '<h1>Docs failed to load</h1><div class="doc-error"><p>The docs are served from <code>/docs/*.md</code>. If you opened this file directly from your computer, preview it with a local web server instead (for example the Live Server extension in VS Code).</p></div>';
  });
})();
