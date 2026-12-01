/* Telecom Knowledge Portal — single-page UI over window.PORTAL (built by pipeline/build.py). */
(() => {
  "use strict";
  const P = window.PORTAL;
  const $main = document.getElementById("main");
  const $layout = document.getElementById("layout");
  if (!P) {
    $main.innerHTML = `<div class="banner draft"><b>No data.</b> Run <code>python3 pipeline/build.py</code> to generate <code>site/data/portal.js</code>, then reload.</div>`;
    return;
  }

  // ------------------------------------------------------------------ routing state
  let route = location.hash.startsWith("#/") ? location.hash : "#/";
  function navigate(to) {
    route = to;
    try { if (location.hash !== to) history.pushState(null, "", to); } catch { /* sandboxed viewer */ }
    render();
  }
  window.addEventListener("popstate", () => { if (location.hash.startsWith("#/")) { route = location.hash; render(); } });
  const EMBEDDED = !!window.PORTAL_EMBEDDED;

  // ------------------------------------------------------------------ helpers
  const STATUS = {
    "verified": { label: "Verified", note: "Built from a dedicated Phase-1 discovery pass with real counter/alarm/feature counts." },
    "verified-architecture-only": { label: "Architecture-only", note: "Features and procedures come from the CPC HLD only. No KPI/counter or alarm guide exists in the current document set — sections 7–8 stay empty on purpose." },
    "conceptual": { label: "Conceptual", note: "Built from personal study notes, not a counter-level PDF pass. Good for learning; not a reference for exact counter or alarm names." },
    "draft": { label: "Draft", note: "Reconstructed from router-training classifier code, not a formal discovery pass. Do not treat as authoritative — verify against the PD guide." },
  };
  const COUNT_FIELDS = [["kpi_count", "KPIs"], ["alarm_count", "Alarms"], ["feature_count", "Features"], ["procedure_count", "Procedures"], ["interface_count", "Interfaces"]];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nodes = P.nodes;
  const node = (id) => nodes[id];
  const fmt = (n) => (n == null ? "—" : Number(n).toLocaleString());
  const badge = (st) => `<span class="badge st-${st}"><span class="dot ${st}"></span>${esc(STATUS[st]?.label || st)}</span>`;
  const dot = (n) => `<span class="dot ${n.verification_status}${n.has_page ? "" : " hollow"}" title="${esc(STATUS[n.verification_status]?.label)}${n.has_page ? "" : " · stub"}"></span>`;
  const nodeLink = (id, label) => node(id) ? `<a href="#/node/${id}">${esc(label || node(id).name)}</a>` : esc(label || id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  };
  const done = new Set(store.get("kp.done", []));
  const saveDone = () => store.set("kp.done", [...done]);
  const loaded = {};
  const loadScript = (src) => loaded[src] || (loaded[src] = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("failed to load " + src));
    document.head.appendChild(s);
  }));
  const isDark = () => getComputedStyle(document.documentElement).colorScheme.includes("dark");
  const cssVar = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  // ordered list of all node ids following the taxonomy tree
  const ORDER = [];
  P.domains.forEach((d) => { ORDER.push(d.id); ORDER.push(...d.children); });

  // ------------------------------------------------------------------ theme
  const applyTheme = (t) => { if (t) document.documentElement.setAttribute("data-theme", t); else document.documentElement.removeAttribute("data-theme"); };
  applyTheme(store.get("kp.theme", null));
  document.getElementById("themeToggle").addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    store.set("kp.theme", next); applyTheme(next); render();
  });
  document.getElementById("navToggle").addEventListener("click", () => $layout.classList.toggle("nav-open"));

  // ------------------------------------------------------------------ markdown
  const BLUEPRINT_FILES = new Set(Object.keys(P.blueprint));
  const PAGE_FILES = {};
  Object.entries(P.pages).forEach(([id, p]) => { PAGE_FILES[p.file] = id; });

  function fixMermaid(src) {
    // Quote flowchart labels containing characters mermaid rejects unquoted; turn literal \n into line breaks.
    let s = src.replace(/\\n/g, "<br/>");
    if (/^\s*(flowchart|graph)\b/.test(s)) {
      s = s.replace(/([A-Za-z0-9_]+)\[(?![("])([^\]\n]*?)\]/g, (m, id, label) =>
        /[()\/&]/.test(label) ? `${id}["${label.replace(/"/g, "'")}"]` : m);
    }
    return s;
  }

  const renderer = new marked.Renderer();
  renderer.code = (code, lang) => {
    if ((lang || "").trim() === "mermaid") return `<div class="mermaid-wrap"><pre class="mermaid-src" hidden>${esc(code)}</pre><div class="mermaid-out muted small">Rendering diagram…</div></div>`;
    return `<pre><code>${esc(code)}</code></pre>`;
  };
  renderer.link = (href, title, text) => {
    href = href || "";
    if (/^(https?:|mailto:|#)/.test(href)) return `<a href="${esc(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
    const file = href.split("/").pop().split("#")[0];
    if (PAGE_FILES[file]) return `<a href="#/node/${PAGE_FILES[file]}">${text}</a>`;
    if (BLUEPRINT_FILES.has(file) && !href.includes("../")) return `<a href="#/doc/${encodeURIComponent(file)}">${text}</a>`;
    return `<span class="ext-link" title="${esc(href)} — not included in this portal build">${text}</span>`;
  };
  const md = (text) => marked.parse(text || "", { renderer, gfm: true });

  let mermaidReady = null;
  async function renderMermaid(root) {
    const blocks = [...root.querySelectorAll(".mermaid-wrap")];
    if (!blocks.length) return;
    try {
      if (!mermaidReady) mermaidReady = loadScript("vendor/mermaid.min.js");
      await mermaidReady;
      window.mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: isDark() ? "dark" : "default", fontFamily: "inherit" });
    } catch (e) {
      blocks.forEach((b) => { b.querySelector(".mermaid-out").textContent = "Diagram library failed to load."; });
      return;
    }
    let i = 0;
    for (const b of blocks) {
      const src = b.querySelector(".mermaid-src").textContent;
      const out = b.querySelector(".mermaid-out");
      const mid = `mmd-${Date.now()}-${i++}`;
      try {
        const { svg } = await window.mermaid.render(mid, fixMermaid(src));
        out.className = "mermaid-out"; out.innerHTML = svg;
      } catch (e) {
        out.className = "mermaid-out";
        out.innerHTML = `<div class="mermaid-error">Diagram could not be parsed: ${esc(String(e.message || e).split("\n")[0])}</div><pre><code>${esc(src)}</code></pre>`;
        document.getElementById("d" + mid)?.remove(); // mermaid leaves its error SVG in <body>
      }
    }
  }

  // ------------------------------------------------------------------ sidebar tree
  const $tree = document.getElementById("tree");
  const openDomains = new Set(store.get("kp.open", ["foundation"]));
  function renderTree(filter = "") {
    const f = filter.trim().toLowerCase();
    const match = (n) => !f || n.name.toLowerCase().includes(f) || n.id.includes(f) || (n.title || "").toLowerCase().includes(f);
    $tree.innerHTML = P.domains.map((d) => {
      const dn = node(d.id);
      const kids = d.children.map(node).filter((c) => match(c) || match(dn));
      if (f && !kids.length && !match(dn)) return "";
      const authored = d.children.filter((c) => node(c).has_page).length + (dn.has_page ? 1 : 0);
      let lastGroup = null;
      const items = kids.map((c) => {
        let g = "";
        if (c.group && c.group !== lastGroup) { g = `<div class="tree-group">${esc(c.group)}</div>`; }
        lastGroup = c.group;
        return `${g}<a class="tree-item${c.has_page ? "" : " stub"}" data-id="${c.id}" href="#/node/${c.id}">${dot(c)}<span>${esc(c.name)}</span>${done.has(c.id) ? '<span class="done">✓</span>' : ""}</a>`;
      }).join("");
      return `<details class="tree-domain" data-domain="${d.id}" ${f || openDomains.has(d.id) ? "open" : ""}>
        <summary data-id="${d.id}">${dot(dn)}<a href="#/node/${d.id}" style="color:inherit">${esc(dn.name)}</a><span class="tree-count" title="authored pages / nodes">${authored}/${d.children.length + 1}</span></summary>${items}</details>`;
    }).join("");
    $tree.querySelectorAll("details").forEach((el) => el.addEventListener("toggle", () => {
      if (f) return;
      el.open ? openDomains.add(el.dataset.domain) : openDomains.delete(el.dataset.domain);
      store.set("kp.open", [...openDomains]);
    }));
    highlightTree();
  }
  function highlightTree() {
    const id = (route.match(/^#\/node\/([^?]+)/) || [])[1];
    $tree.querySelectorAll(".active").forEach((e) => e.classList.remove("active"));
    if (id) $tree.querySelectorAll(`[data-id="${CSS.escape(id)}"]`).forEach((e) => e.classList.add("active"));
  }
  document.getElementById("treeFilter").addEventListener("input", (e) => renderTree(e.target.value));
  document.getElementById("legend").innerHTML = Object.entries(STATUS).map(([k, v]) => `<span><span class="dot ${k}"></span>${v.label}</span>`).join("") +
    `<span><span class="dot hollow"></span>Hollow = stub (no page yet)</span>`;

  // ------------------------------------------------------------------ graph helpers
  const EDGES = P.graph.edges;
  const GNODES = Object.fromEntries(P.graph.nodes.map((n) => [n.id, n]));
  const gName = (id) => GNODES[id]?.name || id;
  function relationsOf(id) {
    const out = EDGES.filter((e) => e.source === id && e.type !== "CONTAINS");
    const inc = EDGES.filter((e) => e.target === id && e.type !== "CONTAINS");
    return { out, inc };
  }
  const relItem = (e, otherId, dir) => {
    const other = node(otherId) ? nodeLink(otherId) : `<span>${esc(gName(otherId))}</span> <span class="muted small">(${esc(GNODES[otherId]?.type || "")})</span>`;
    return `<li><span class="rel-type">${dir === "out" ? "" : "← "}${esc(e.type)}${dir === "out" ? " →" : ""}</span>${other}${e.interface ? `<span class="muted small">${esc(e.interface)}</span>` : ""}${e.wildcard ? '<span class="chip">any-5GC-NF</span>' : ""}</li>`;
  };

  // ------------------------------------------------------------------ views
  function viewHome() {
    const m = P.meta;
    const st = {};
    Object.values(nodes).forEach((n) => { st[n.verification_status] = (st[n.verification_status] || 0) + 1; });
    const next = nextRecommended();
    return `<div class="hero">
      <h1>One content model, four surfaces</h1>
      <p class="lede">Every page follows the same 14-section template. The build renders it as a learning page, indexes its front-matter for the Explorer, splits it into RAG chunks for the Copilot and turns its relationships into graph edges. Nothing is written twice.</p>
      <div class="row">${next ? `<a class="btn primary" href="#/node/${next}">Continue learning: ${esc(node(next).name)} →</a>` : ""}<a class="btn" href="#/roadmap">Open roadmap</a></div>
    </div>
    <div class="grid cols-4">
      <div class="card"><div class="stat">${m.nodes}</div><div class="stat-label">taxonomy nodes (${m.domains} domains · ${m.subdomains} subdomains)</div></div>
      <div class="card"><div class="stat">${m.pages}</div><div class="stat-label">authored 14-section pages · ${m.nodes - m.pages} stubs awaiting source</div></div>
      <div class="card"><div class="stat">${m.chunks}</div><div class="stat-label">RAG chunks with inherited metadata</div></div>
      <div class="card"><div class="stat">${m.edges}</div><div class="stat-label">knowledge-graph edges</div></div>
    </div>
    <section class="block"><h2>Surfaces</h2><div class="grid cols-4">
      ${[["Learning Portal", "Domain and subdomain pages, Beginner→Expert.", "#/node/foundation", "Start at Foundation"],
         ["Documentation Explorer", "Faceted search over every node's front-matter.", "#/explore", "Search and filter"],
         ["Telecom Copilot", "Retrieval over the RAG chunks, with citations and hedging rules.", "#/ask", "Ask a question"],
         ["Knowledge Graph", "Nodes coloured by how far you can trust them.", "#/graph", "Explore the graph"]]
        .map(([k, p, h, c], i) => `<a class="card surface-card" href="${h}" style="color:inherit;text-decoration:none"><div class="kicker">Surface ${i + 1}</div><h3>${k}</h3><p>${p}</p><span style="color:var(--link)">${c} →</span></a>`).join("")}
    </div></section>
    <section class="block"><h2>Domains</h2><div class="grid cols-3">
      ${P.domains.map((d) => {
        const dn = node(d.id); const total = d.children.length;
        const authored = d.children.filter((c) => node(c).has_page).length;
        const learned = d.children.filter((c) => done.has(c)).length;
        return `<a class="card domain-card" href="#/node/${d.id}" style="color:inherit;text-decoration:none">
          <h3>${dot(dn)}${esc(dn.name)}</h3><div class="muted small">${esc(dn.title)}</div>
          <div class="row" style="margin-top:8px">${badge(dn.verification_status)}<span class="badge">${total} subdomains</span></div>
          <div class="bar"><span style="width:${total ? (learned / total) * 100 : 0}%"></span></div>
          <div class="muted small">${learned}/${total} learned · ${authored + (dn.has_page ? 1 : 0)} authored page${authored + (dn.has_page ? 1 : 0) === 1 ? "" : "s"}</div></a>`;
      }).join("")}
    </div></section>
    <section class="block"><h2>Trust levels</h2><div class="grid cols-4">
      ${Object.entries(STATUS).map(([k, v]) => `<div class="card"><div class="row">${badge(k)}<b>${st[k] || 0}</b><span class="muted small">nodes</span></div><p class="small muted" style="margin:8px 0 0">${v.note}</p></div>`).join("")}
    </div></section>
    <p class="muted small">Built ${esc(m.built_at)} · ${P.report.errors.length} validation errors · ${P.report.warnings.length} warnings — <a href="#/report">see build report</a></p>`;
  }

  function viewNode(id) {
    const n = node(id);
    if (!n) return `<div class="banner draft">Unknown node <code>${esc(id)}</code>. <a href="#/explore">Search the explorer</a>.</div>`;
    const page = P.pages[id];
    const parent = n.parent ? node(n.parent) : null;
    const crumbs = [`<a href="#/">Portal</a>`, parent ? nodeLink(parent.id) : null, n.group ? esc(n.group) : null, esc(n.name)].filter(Boolean).join(" › ");
    const counts = COUNT_FIELDS.map(([k, label]) => `<div class="card"><div class="stat ${n.counts[k] == null ? "na" : ""}">${fmt(n.counts[k])}</div><div class="stat-label">${label}</div></div>`).join("");
    const { out, inc } = relationsOf(id);
    const children = n.children.length ? `<section class="block"><h2>${n.children.length} subdomains</h2><div class="children">${n.children.map((c) => {
      const cn = node(c); return `<a class="child" href="#/node/${c}">${dot(cn)}${esc(cn.name)}<span class="tag">${cn.has_page ? "page" : "stub"}</span></a>`; }).join("")}</div></section>` : "";
    const meta = `<dl class="meta">
      <dt>SME owner</dt><dd>${esc(n.sme_owner || "— not in SME map")}</dd>
      <dt>Priority · Complexity</dt><dd>${esc(n.priority || "—")} · ${esc(n.complexity || "—")}${n.sme_note ? ` <span class="muted small">(${esc(n.sme_note)})</span>` : ""}</dd>
      <dt>Roadmap level</dt><dd>${n.level ? `<a href="#/roadmap">Level ${n.level} — ${esc(P.levels[n.level].name)}</a>` : n.tier === "subdomain" ? '<span class="muted">not placed on the roadmap</span>' : "—"}</dd>
      ${n.source_docs.length ? `<dt>Source documents</dt><dd><ul>${n.source_docs.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></dd>` : ""}
      ${n.tags.length ? `<dt>Tags</dt><dd class="chips">${n.tags.map((t) => `<a class="chip" href="#/explore?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join("")}</dd>` : ""}
      ${n.related_nodes.length ? `<dt>Related</dt><dd class="chips">${n.related_nodes.map((r) => `<a class="chip" href="#/node/${r}">${esc(node(r)?.name || r)}</a>`).join("")}</dd>` : ""}
      ${n.last_verified ? `<dt>Last verified</dt><dd>${esc(n.last_verified)}</dd>` : ""}
    </dl>`;
    const learnBtn = `<button class="btn ${done.has(id) ? "on" : ""}" data-learn="${id}">${done.has(id) ? "✓ Learned" : "Mark as learned"}</button>`;
    const rels = (out.length || inc.length) ? `<section class="block"><h2>Graph relationships</h2><div class="rels">
        <div class="card"><h4 style="margin:0 0 6px">Outgoing (${out.length})</h4><ul class="rel-list">${out.map((e) => relItem(e, e.target, "out")).join("") || '<li class="muted">none</li>'}</ul></div>
        <div class="card"><h4 style="margin:0 0 6px">Incoming (${inc.length})</h4><ul class="rel-list">${inc.map((e) => relItem(e, e.source, "in")).join("") || '<li class="muted">none</li>'}</ul></div>
      </div></section>` : "";

    const head = `<div class="page-head"><div class="crumbs">${crumbs}</div>
      <h1 class="title">${esc(page ? page.title : n.name + (n.title !== n.name ? " — " + n.title : ""))}</h1>
      <div class="row">${badge(n.verification_status)}${n.priority ? `<span class="badge">Priority: ${esc(n.priority)}</span>` : ""}${n.complexity ? `<span class="badge">${esc(n.complexity)}</span>` : ""}<span class="badge">${n.tier}</span>${page ? "" : '<span class="badge">stub</span>'}${n.needs_discovery_pass ? '<span class="badge st-draft">needs Phase-1 discovery</span>' : ""}
      <span style="flex:1"></span>${learnBtn}<a class="btn" href="#/graph?focus=${id}">View in graph</a></div></div>
      <div class="banner ${n.verification_status}"><b>${esc(STATUS[n.verification_status].label)}.</b> ${esc(STATUS[n.verification_status].note)}</div>
      <div class="stats-row">${counts}</div>`;

    if (!page) {
      return `${head}
        <div class="card" style="margin-bottom:18px"><h3 style="margin-top:0">No page generated yet</h3>
          <p class="muted" style="margin-top:0">This node is in the taxonomy, so it already appears in the Explorer, the roadmap and the graph. The 14-section page is not written yet, and inventing its content would mean making up facts about a real product.</p>
          <p style="margin-bottom:0"><b>Source needed:</b> ${esc(n.source_needed || "—")}<br><span class="muted small">Add <code>content/pages/&lt;NAME&gt;.md</code> following <a href="#/doc/03_PAGE_TEMPLATE.md">the 14-section template</a> with <code>id: ${esc(id)}</code>, then rebuild. The validation gate checks it before it goes live.</span></p></div>
        <div class="card">${meta}</div>${children}${rels}`;
    }
    const toc = page.sections.map((s) => `<a href="#/node/${id}?s=${s.n}">${esc(s.heading)}</a>`).join("");
    const body = (page.preamble ? md(page.preamble) : "") + page.sections.map((s) => `<h2 id="s-${s.n}">${esc(s.heading)}</h2>${md(s.md)}`).join("");
    return `<div class="node-layout"><div>${head}<div class="card" style="margin-bottom:8px">${meta}</div>${children}
      <article class="md">${body}</article>${rels}</div>
      <nav class="toc" aria-label="Sections"><h4>On this page</h4>${toc}</nav></div>`;
  }

  // ---- explorer
  const FACETS = [
    ["domain", "Domain", (n) => n.domain],
    ["verification_status", "Verification", (n) => n.verification_status],
    ["page", "Page", (n) => (n.has_page ? "authored" : "stub")],
    ["tier", "Tier", (n) => n.tier],
    ["group", "Group", (n) => n.group || "(none)"],
    ["complexity", "Complexity", (n) => n.complexity || "(unset)"],
    ["priority", "Priority", (n) => n.priority || "(unset)"],
  ];
  const exState = { q: "", sel: {} };
  const pageText = {};
  Object.entries(P.pages).forEach(([id, p]) => { pageText[id] = (p.title + " " + p.preamble + " " + p.sections.map((s) => s.md).join(" ")).toLowerCase(); });
  function exMatches(n, skip) {
    const q = exState.q.trim().toLowerCase();
    if (q) {
      const hay = [n.id, n.name, n.title, n.domain, n.group, n.sme_owner, ...n.tags, ...n.source_docs].join(" ").toLowerCase() + " " + (pageText[n.id] || "");
      if (!q.split(/\s+/).every((t) => hay.includes(t))) return false;
    }
    return FACETS.every(([k, , get]) => k === skip || !exState.sel[k]?.size || exState.sel[k].has(get(n)));
  }
  function viewExplore(params) {
    if (params.get("q") != null) exState.q = params.get("q");
    return `<div class="page-head"><h1 class="title">Documentation Explorer</h1>
      <p class="lede">Every node in the taxonomy, faceted by the front-matter fields from the RAG metadata schema. Stubs show up too, so gaps in coverage are visible.</p>
      <input class="search-input" id="exQ" type="search" placeholder="Search names, tags, owners, source docs and page text…" value="${esc(exState.q)}" aria-label="Search"></div>
      <div class="explorer"><aside id="exFacets"></aside><div><div class="row" style="justify-content:space-between;margin-bottom:8px"><span id="exCount" class="muted small"></span>
      <span class="row small"${EMBEDDED ? " hidden" : ""}><a href="data/chunks.jsonl" download>chunks.jsonl</a>·<a href="data/graph.json" download>graph.json</a>·<a href="data/graph.cypher" download>graph.cypher</a>·<a href="data/copilot_system_prompt.txt" download>copilot prompt</a></span></div>
      <div class="table-wrap"><table class="results"><thead><tr><th>Node</th><th>Status</th><th>Owner</th><th>Level</th><th>KPIs</th><th>Alarms</th><th>Features</th></tr></thead><tbody id="exRows"></tbody></table></div></div></div>`;
  }
  function wireExplore() {
    const draw = () => {
      const all = ORDER.map(node);
      $main.querySelector("#exFacets").innerHTML = FACETS.map(([k, label, get]) => {
        const counts = {};
        all.filter((n) => exMatches(n, k)).forEach((n) => { const v = get(n); counts[v] = (counts[v] || 0) + 1; });
        const values = [...new Set(all.map(get))];
        return `<div class="facet"><h4>${label}</h4>${values.map((v) => `<label><input type="checkbox" data-f="${k}" value="${esc(v)}" ${exState.sel[k]?.has(v) ? "checked" : ""}>${k === "verification_status" ? `<span class="dot ${v}"></span>${esc(STATUS[v]?.label || v)}` : esc(v)}<span class="n">${counts[v] || 0}</span></label>`).join("")}</div>`;
      }).join("") + `<button class="btn small" id="exClear">Clear filters</button>`;
      const rows = all.filter((n) => exMatches(n));
      $main.querySelector("#exCount").textContent = `${rows.length} of ${all.length} nodes`;
      $main.querySelector("#exRows").innerHTML = rows.map((n) => `<tr class="clickable" data-go="${n.id}">
        <td>${dot(n)} <b>${esc(n.name)}</b> <span class="muted small">${esc(n.domain)}${n.group ? " · " + esc(n.group) : ""}${n.has_page ? "" : " · stub"}</span><div class="muted small"><code>${esc(n.id)}</code></div></td>
        <td>${badge(n.verification_status)}</td><td class="small">${esc(n.sme_owner || "—")}</td><td>${n.level || "—"}</td>
        <td>${fmt(n.counts.kpi_count)}</td><td>${fmt(n.counts.alarm_count)}</td><td>${fmt(n.counts.feature_count)}</td></tr>`).join("") || `<tr><td colspan="7" class="muted">No nodes match.</td></tr>`;
      $main.querySelectorAll("[data-f]").forEach((cb) => cb.addEventListener("change", () => {
        const s = exState.sel[cb.dataset.f] || (exState.sel[cb.dataset.f] = new Set());
        cb.checked ? s.add(cb.value) : s.delete(cb.value); draw();
      }));
      $main.querySelector("#exClear").addEventListener("click", () => { exState.sel = {}; exState.q = ""; $main.querySelector("#exQ").value = ""; draw(); });
      $main.querySelectorAll("[data-go]").forEach((tr) => tr.addEventListener("click", () => { navigate("#/node/" + tr.dataset.go); }));
    };
    $main.querySelector("#exQ").addEventListener("input", (e) => { exState.q = e.target.value; draw(); });
    draw();
  }

  // ---- copilot (retrieval-only BM25 over the RAG chunks)
  const tok = (s) => (s.toLowerCase().match(/[a-z0-9_]+(?:[-/][a-z0-9_]+)*/g) || []).flatMap((t) => (t.includes("-") || t.includes("/") ? [t, ...t.split(/[-/]/)] : [t]));
  const STOP = new Set("a an the is are was were be of to in on for and or with what which who how why does do did this that it its at by from as can i me my about there their when where".split(" "));
  const index = (() => {
    const docs = P.chunks.map((c) => {
      const terms = tok([c.text, c.section_title, node(c.page_id)?.name, c.tags.join(" ")].join(" ")).filter((t) => !STOP.has(t));
      const tf = {}; terms.forEach((t) => { tf[t] = (tf[t] || 0) + 1; });
      return { c, tf, len: terms.length };
    });
    const df = {}; docs.forEach((d) => Object.keys(d.tf).forEach((t) => { df[t] = (df[t] || 0) + 1; }));
    const avg = docs.reduce((a, d) => a + d.len, 0) / docs.length;
    return { docs, df, avg, N: docs.length };
  })();
  const NAME_INDEX = Object.values(nodes).flatMap((n) => [n.name, ...(n.aliases || [])].map((a) => [a.toLowerCase(), n.id]));
  function mentionedNodes(q) {
    const ql = " " + q.toLowerCase().replace(/[^a-z0-9/&-]+/g, " ") + " ";
    const ids = new Set();
    NAME_INDEX.forEach(([name, id]) => { const nm = name.replace(/[^a-z0-9/&-]+/g, " ").trim(); if (nm.length >= 2 && ql.includes(" " + nm + " ")) ids.add(id); });
    return [...ids];
  }
  function search(q, k = 6) {
    const terms = tok(q).filter((t) => !STOP.has(t));
    const ment = new Set(mentionedNodes(q));
    const { docs, df, avg, N } = index; const k1 = 1.4, b = 0.75;
    return docs.map((d) => {
      let s = 0;
      terms.forEach((t) => { const f = d.tf[t]; if (!f) return; const idf = Math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5)); s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / avg)); });
      if (ment.has(d.c.page_id)) s *= 1.8;
      if (d.c.section === "node_card" && !ment.has(d.c.page_id)) s *= 0.5;
      return { c: d.c, s };
    }).filter((r) => r.s > 0).sort((a, b) => b.s - a.s).filter((r, _, arr) => r.s >= 0.35 * arr[0].s).slice(0, k);
  }
  const EXAMPLES = ["What does the Cx interface do?", "Which KPIs does SMF have?", "How does AMF handle N26 mobility?", "CCLB alarms on AMF", "What is MDE?", "Who owns CMS fault management?", "first checks for EID_DIAMETER_LINK_DOWN"];
  function viewAsk(params) {
    const q = params.get("q") || "";
    return `<div class="page-head"><h1 class="title">Telecom Copilot</h1>
      <p class="lede">Retrieval over ${P.chunks.length} RAG chunks using BM25, with the grounding rules from the RAG schema applied: it cites page and section, hedges on draft or conceptual sources, and won't name KPIs for architecture-only NFs. No LLM is wired in. "Copy LLM prompt" packages the system prompt, the retrieved chunks and your question for any model you choose.</p></div>
      <form class="ask-box" id="askForm"><input class="search-input" id="askQ" placeholder="Ask about an NF, interface, alarm, KPI…" value="${esc(q)}" aria-label="Question"><button class="btn primary" type="submit">Ask</button></form>
      <div class="examples">${EXAMPLES.map((e) => `<a class="chip" href="#/ask?q=${encodeURIComponent(e)}">${esc(e)}</a>`).join("")}</div>
      <div class="answer" id="answer"></div>`;
  }
  function wireAsk(params) {
    const form = $main.querySelector("#askForm");
    form.addEventListener("submit", (e) => { e.preventDefault(); navigate("#/ask?q=" + encodeURIComponent($main.querySelector("#askQ").value)); });
    const q = params.get("q");
    if (!q) return;
    const res = search(q);
    const ment = mentionedNodes(q).map(node);
    const wantsCounters = /\b(kpis?|counters?|alarms?|metrics?|events?)\b/i.test(q);
    const archOnly = ment.filter((n) => n.verification_status === "verified-architecture-only");
    const verifiedWithCounts = ment.filter((n) => n.counts.kpi_count != null || n.counts.alarm_count != null);
    let html = "";
    if (wantsCounters && archOnly.length && !verifiedWithCounts.length) {
      html += `<div class="guard"><b>No KPI/counter guide exists in the current document set for ${archOnly.map((n) => esc(n.name)).join(", ")}.</b> ${archOnly.length > 1 ? "These NFs are" : "This NF is"} <i>verified-architecture-only</i>: features and procedures come from the CPC HLD, and KPI or alarm names won't be invented.</div>`;
    }
    if (!res.length) { $main.querySelector("#answer").innerHTML = html + `<div class="card muted">No grounded passages found. Try an NF name, interface (Cx, N2, N11), or alarm name.</div>`; return; }
    const top = res[0].c;
    if (["draft", "conceptual"].includes(top.verification_status)) html += `<div class="hedge"><b>Based on preliminary/unverified source material:</b> the best match comes from a <i>${esc(top.verification_status)}</i> page.</div>`;
    html += res.map((r, i) => {
      const c = r.c; const n = node(c.page_id);
      return `<div class="card passage"><div class="cite"><b>${i === 0 ? "Best match" : "#" + (i + 1)}</b>${badge(c.verification_status)}<a href="#/node/${c.page_id}${c.section !== "node_card" ? "?s=" + (parseInt(c.section_title, 10) || "") : ""}"><code>${esc(c.page_id)} §${esc(c.section_title)}</code></a><span>score ${r.s.toFixed(2)}</span></div>
        <div class="md">${md(c.text)}</div>
        <div class="cite" style="margin:8px 0 0">Source: ${esc(c.citable_source)}${n ? ` · Owner: ${esc(c.sme_owner || "—")}` : ""}</div></div>`;
    }).join("");
    html += `<div class="row"><button class="btn" id="copyPrompt">Copy LLM prompt</button><span class="muted small" id="copyMsg"></span></div>`;
    $main.querySelector("#answer").innerHTML = html;
    renderMermaid($main.querySelector("#answer"));
    $main.querySelector("#copyPrompt").addEventListener("click", async () => {
      const ctx = res.map((r) => `[${r.c.chunk_id}] (verification_status: ${r.c.verification_status}; source: ${r.c.citable_source})\n${r.c.text}`).join("\n\n---\n\n");
      const text = `${P.copilot.system_prompt}\n\n# Retrieved chunks\n\n${ctx}\n\n# Question\n\n${q}\n`;
      try { await navigator.clipboard.writeText(text); $main.querySelector("#copyMsg").textContent = "Copied."; }
      catch { $main.querySelector("#copyMsg").textContent = "Clipboard unavailable — prompt logged to console."; console.log(text); }
    });
  }

  // ---- roadmap
  function roadmapNodes() {
    const by = {}; ORDER.forEach((id) => { const n = node(id); if (n.level) (by[n.level] = by[n.level] || []).push(id); });
    return by;
  }
  function nextRecommended() {
    const by = roadmapNodes();
    for (const lvl of Object.keys(by).map(Number).sort((a, b) => a - b)) {
      const ids = by[lvl].filter((id) => !done.has(id));
      if (ids.length) return ids.find((id) => node(id).has_page) || ids[0];
    }
    return null;
  }
  function viewRoadmap() {
    const by = roadmapNodes();
    const placed = Object.values(by).flat();
    const learned = placed.filter((id) => done.has(id)).length;
    const next = nextRecommended();
    const unplaced = ORDER.filter((id) => node(id).tier === "subdomain" && !node(id).level);
    const chip = (id) => { const n = node(id); return `<span class="rm-node${done.has(id) ? " done" : ""}${id === next ? " next" : ""}"><input type="checkbox" data-learn-cb="${id}" ${done.has(id) ? "checked" : ""} aria-label="Learned ${esc(n.name)}">${dot(n)}<a href="#/node/${id}">${esc(n.name)}</a>${n.domain !== "FOUNDATION" ? `<span class="muted small">${esc(n.domain)}</span>` : ""}</span>`; };
    return `<div class="page-head"><h1 class="title">Beginner → Expert roadmap</h1>
      <p class="lede">The 14 levels from the SME and roadmap doc. Ticking a node marks it learned (saved in this browser), and "Continue learning" always points at the first unlearned node at the lowest level.</p>
      <div class="card"><div class="row" style="justify-content:space-between"><b>${learned} / ${placed.length} learned</b>${next ? `<a class="btn primary" href="#/node/${next}">Next: ${esc(node(next).name)} →</a>` : "<b>All levels complete 🎉</b>"}</div>
      <div class="bar"><span style="width:${(learned / placed.length) * 100}%"></span></div></div></div>
      ${Object.entries(P.levels).map(([lvl, L]) => `<div class="level"><div class="level-num">${lvl}</div><div><h3>${esc(L.name)}</h3><div class="muted small">${esc(L.detail)}</div>
        <div class="chips">${(by[lvl] || []).map(chip).join("") || '<span class="muted small">No single node — practise with cross-domain <a href="#/graph">graph traversal</a> and multi-domain scenarios.</span>'}</div></div></div>`).join("")}
      ${unplaced.length ? `<section class="block"><h2>Not placed on the roadmap (${unplaced.length})</h2><p class="muted small">These nodes are in the taxonomy, but the roadmap doc doesn't assign them a level. Fix this in <code>content/taxonomy.yaml</code>.</p><div class="chips">${unplaced.map(chip).join("")}</div></section>` : ""}`;
  }

  // ---- blueprint + report
  function viewBlueprint() {
    return `<div class="page-head"><h1 class="title">Platform blueprint</h1><p class="lede">The design documents this portal is built from, rendered with their diagrams.</p></div>
      <div class="grid cols-3">${Object.keys(P.blueprint).map((f) => { const t = (P.blueprint[f].match(/^#\s+(.+)$/m) || [, f])[1]; return `<a class="card" href="#/doc/${encodeURIComponent(f)}" style="color:inherit;text-decoration:none"><div class="muted small"><code>${esc(f)}</code></div><b>${esc(t)}</b></a>`; }).join("")}</div>`;
  }
  function viewDoc(file) {
    const src = P.blueprint[file];
    if (!src) return `<div class="banner draft">Unknown document <code>${esc(file)}</code>.</div>`;
    return `<div class="crumbs"><a href="#/blueprint">Blueprint</a> › ${esc(file)}</div><article class="md">${md(src)}</article>`;
  }
  function viewReport() {
    const r = P.report;
    const rows = [["ERROR", r.errors], ["WARN", r.warnings], ["INFO", r.info]].flatMap(([s, items]) => items.map((it) => `<tr class="report-row"><td><span class="sev ${s}">${s}</span></td><td><code>${esc(it.code)}</code></td><td class="small">${esc(it.where)}</td><td>${esc(it.msg)}</td></tr>`)).join("");
    return `<div class="page-head"><h1 class="title">Build report</h1>
      <p class="lede">The validation gate from the generation plan: schema and enum checks, all 14 sections present, related nodes exist, summary counts match section headings, and no KPI or alarm counts on unverified pages. Errors block the build. Warnings are gaps or inconsistencies in the blueprint itself.</p>
      <div class="row"><span class="badge st-draft">${r.errors.length} errors</span><span class="badge st-verified-architecture-only">${r.warnings.length} warnings</span><span class="badge">${r.info.length} info</span><span class="muted small">built ${esc(P.meta.built_at)}</span></div></div>
      <div class="table-wrap"><table class="results"><thead><tr><th>Level</th><th>Check</th><th>Where</th><th>Message</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Clean.</td></tr>'}</tbody></table></div>`;
  }

  // ---- graph
  let cy = null;
  const gState = { domains: new Set(P.domains.map((d) => node(d.id).domain)), structural: true, wildcard: false, extras: false };
  function viewGraph() {
    return `<div class="graph-wrap"><div class="graph-controls">
      <h3 style="margin:0 0 4px">Knowledge Graph</h3><p class="muted small" style="margin:0 0 12px">Colour shows how far you can trust each node. Size follows KPI count, or feature count when KPIs are null. A hollow node is a stub.</p>
      <input class="search-input" id="gFind" type="search" placeholder="Find node…" aria-label="Find node">
      <div class="facet" style="margin-top:12px"><h4>Domains</h4>${P.domains.map((d) => { const dn = node(d.id); return `<label><input type="checkbox" data-gd="${dn.domain}" ${gState.domains.has(dn.domain) ? "checked" : ""}>${esc(dn.name)}</label>`; }).join("")}</div>
      <div class="facet"><h4>Edges & nodes</h4>
        <label><input type="checkbox" id="gStruct" ${gState.structural ? "checked" : ""}>Hierarchy (CONTAINS)</label>
        <label><input type="checkbox" id="gWild" ${gState.wildcard ? "checked" : ""}>any-5GC-NF → SCP/SEPP</label>
        <label><input type="checkbox" id="gExtra" ${gState.extras ? "checked" : ""}>Alarms, documents, external</label></div>
      <div class="row"><button class="btn small" id="gFit">Fit</button><button class="btn small" id="gRelayout">Re-layout</button></div>
      <div class="facet" style="margin-top:14px"><h4>Legend</h4><div class="graph-legend">
        ${Object.entries(STATUS).map(([k, v]) => `<span><span class="sq" style="background:var(--st-${k === "verified-architecture-only" ? "arch" : k})"></span>${v.label}</span>`).join("")}
        <span><span class="sq" style="background:var(--n-alarm)"></span>Alarm</span><span><span class="sq" style="background:var(--n-doc)"></span>Document</span><span><span class="sq" style="background:var(--n-ext)"></span>External / unresolved</span>
        <span>▢ Domain · ○ Subdomain</span></div></div>
    </div><div id="cy" role="img" aria-label="Knowledge graph"></div><div class="graph-panel" id="gPanel"><p class="muted">Click a node to see its details and relationships.</p></div></div>`;
  }
  async function wireGraph(params) {
    const $cy = $main.querySelector("#cy");
    try { await loadScript("vendor/cytoscape.min.js"); } catch (e) { $cy.innerHTML = `<div class="banner draft" style="margin:16px">Graph library failed to load.</div>`; return; }
    const col = { verified: cssVar("--st-verified"), "verified-architecture-only": cssVar("--st-arch"), conceptual: cssVar("--st-conceptual"), draft: cssVar("--st-draft"), Alarm: cssVar("--n-alarm"), Document: cssVar("--n-doc"), External: cssVar("--n-ext") };
    const text = cssVar("--text"), muted = cssVar("--muted"), bg = cssVar("--bg"), accent = cssVar("--accent"), border = cssVar("--border");
    const size = (n) => { if (n.type === "Domain") return 54; const v = n.kpi_count ?? n.feature_count; return v ? 22 + Math.min(30, Math.log10(v + 1) * 10) : 20; };
    const visible = (n) => {
      if (["Alarm", "Document", "External"].includes(n.type)) return gState.extras;
      return gState.domains.has(n.domain);
    };
    const vis = new Set(P.graph.nodes.filter(visible).map((n) => n.id));
    const els = P.graph.nodes.filter((n) => vis.has(n.id)).map((n) => ({ data: { id: n.id, label: n.name, type: n.type, color: col[n.type === "Domain" || n.type === "Subdomain" ? n.verification_status : n.type], size: size(n), stub: n.type === "Subdomain" || n.type === "Domain" ? !n.has_page : false } }))
      .concat(EDGES.filter((e) => vis.has(e.source) && vis.has(e.target) && (gState.structural || e.type !== "CONTAINS") && (gState.wildcard || !e.wildcard))
        .map((e, i) => ({ data: { id: "e" + i, source: e.source, target: e.target, type: e.type, label: e.type === "CONTAINS" ? "" : e.type.replace(/_/g, " ").toLowerCase(), structural: e.type === "CONTAINS" } })));
    if (cy) cy.destroy();
    cy = window.cytoscape({
      container: $cy, elements: els, wheelSensitivity: 0.25, minZoom: 0.15, maxZoom: 3,
      style: [
        { selector: "node", style: { "background-color": "data(color)", width: "data(size)", height: "data(size)", label: "data(label)", color: text, "font-size": 10, "text-valign": "bottom", "text-margin-y": 4, "text-outline-color": bg, "text-outline-width": 2, "border-width": 0 } },
        { selector: 'node[type = "Domain"]', style: { shape: "round-rectangle", "font-size": 13, "font-weight": 700, "text-valign": "center", "text-margin-y": 0, color: "#fff", "text-outline-width": 0 } },
        { selector: "node[?stub]", style: { "background-opacity": 0.18, "border-width": 2.5, "border-color": "data(color)" } },
        { selector: 'node[?stub][type = "Domain"]', style: { color: text } },
        { selector: 'node[type = "External"]', style: { "border-style": "dashed", "border-width": 2, "border-color": muted, "background-opacity": 0.3 } },
        { selector: 'node[type = "Alarm"]', style: { shape: "diamond" } },
        { selector: 'node[type = "Document"]', style: { shape: "rectangle" } },
        { selector: "edge", style: { width: 1.4, "line-color": muted, "target-arrow-color": muted, "target-arrow-shape": "triangle", "curve-style": "bezier", "arrow-scale": 0.8, opacity: 0.75, label: "", "font-size": 8, color: muted, "text-rotation": "autorotate", "text-background-color": bg, "text-background-opacity": 1, "text-background-padding": 1 } },
        { selector: "edge[?structural]", style: { "line-style": "dotted", "line-color": border, "target-arrow-shape": "none", opacity: 0.9, width: 1 } },
        { selector: ".faded", style: { opacity: 0.12 } },
        { selector: "node.hl", style: { "border-width": 3, "border-color": accent } },
        { selector: "edge.hl", style: { "line-color": accent, "target-arrow-color": accent, opacity: 1, width: 2.2, color: text, label: "data(label)" } },
      ],
      layout: { name: "cose", animate: false, nodeRepulsion: () => 9000, idealEdgeLength: (e) => (e.data("structural") ? 70 : 110), gravity: 0.25, numIter: 1500, randomize: true, padding: 30 },
    });
    const panel = $main.querySelector("#gPanel");
    const focus = (id) => {
      const ele = cy.getElementById(id); if (!ele.length) return;
      cy.elements().removeClass("hl faded");
      const hood = ele.closedNeighborhood();
      cy.elements().not(hood).addClass("faded"); hood.addClass("hl");
      cy.fit(hood, 80);
      if (cy.zoom() > 1.3) cy.zoom({ level: 1.3, position: ele.position() });
      const n = node(id); const g = GNODES[id];
      const { out, inc } = relationsOf(id);
      panel.classList.add("show");
      panel.innerHTML = `<button class="btn small only-mobile" id="gClose" style="float:right">Close</button>
        <div class="muted small">${esc(g.type)}${n ? " · " + esc(n.domain) : ""}</div><h3 style="margin:2px 0 8px">${esc(g.name)}</h3>
        ${n ? `<div class="row" style="margin-bottom:10px">${badge(n.verification_status)}${n.has_page ? "" : '<span class="badge">stub</span>'}</div>
        <dl class="meta small"><dt>Owner</dt><dd>${esc(n.sme_owner || "—")}</dd><dt>KPIs · Alarms</dt><dd>${fmt(n.counts.kpi_count)} · ${fmt(n.counts.alarm_count)}</dd><dt>Features</dt><dd>${fmt(n.counts.feature_count)}</dd></dl>
        <p><a class="btn primary" href="#/node/${id}">Open page →</a></p>` : ""}
        <h4 style="margin:12px 0 4px">Outgoing</h4><ul class="rel-list">${out.map((e) => relItem(e, e.target, "out")).join("") || '<li class="muted">none</li>'}</ul>
        <h4 style="margin:12px 0 4px">Incoming</h4><ul class="rel-list">${inc.map((e) => relItem(e, e.source, "in")).join("") || '<li class="muted">none</li>'}</ul>`;
      panel.querySelector("#gClose")?.addEventListener("click", () => panel.classList.remove("show"));
    };
    cy.on("tap", "node", (e) => focus(e.target.id()));
    cy.on("tap", (e) => { if (e.target === cy) { cy.elements().removeClass("hl faded"); panel.classList.remove("show"); } });
    $main.querySelectorAll("[data-gd]").forEach((cb) => cb.addEventListener("change", () => { cb.checked ? gState.domains.add(cb.dataset.gd) : gState.domains.delete(cb.dataset.gd); wireGraph(new URLSearchParams()); }));
    $main.querySelector("#gStruct").addEventListener("change", (e) => { gState.structural = e.target.checked; wireGraph(new URLSearchParams()); });
    $main.querySelector("#gWild").addEventListener("change", (e) => { gState.wildcard = e.target.checked; wireGraph(new URLSearchParams()); });
    $main.querySelector("#gExtra").addEventListener("change", (e) => { gState.extras = e.target.checked; wireGraph(new URLSearchParams()); });
    $main.querySelector("#gFit").onclick = () => cy.fit(undefined, 30);
    $main.querySelector("#gRelayout").onclick = () => cy.layout({ name: "cose", animate: true, randomize: true, nodeRepulsion: () => 9000, padding: 30 }).run();
    $main.querySelector("#gFind").addEventListener("change", (e) => {
      const q = e.target.value.trim().toLowerCase(); if (!q) return;
      const hit = cy.nodes().filter((n) => n.data("label").toLowerCase() === q)[0] || cy.nodes().filter((n) => n.data("label").toLowerCase().includes(q))[0];
      if (hit) focus(hit.id());
    });
    const f = params.get("focus");
    if (f) {
      const g = GNODES[f];
      if (g && g.domain && !gState.domains.has(g.domain)) { gState.domains.add(g.domain); return wireGraph(params); }
      setTimeout(() => focus(f), 50);
    }
  }

  // ------------------------------------------------------------------ router
  function render() {
    const raw = route.replace(/^#/, "") || "/";
    const [path, qs] = raw.split("?");
    const params = new URLSearchParams(qs || "");
    const parts = path.split("/").filter(Boolean);
    const view = parts[0] || "home";
    const arg = decodeURIComponent(parts.slice(1).join("/"));
    const tab = { home: "home", node: "home", explore: "explore", graph: "graph", ask: "ask", roadmap: "roadmap", blueprint: "blueprint", doc: "blueprint", report: "report" }[view];
    document.querySelectorAll("#tabs a").forEach((a) => a.classList.toggle("active", a.dataset.tab === tab));
    $layout.classList.toggle("full", view === "graph");
    $layout.classList.remove("nav-open");
    const views = { home: viewHome, node: () => viewNode(arg), explore: () => viewExplore(params), graph: viewGraph, ask: () => viewAsk(params), roadmap: viewRoadmap, blueprint: viewBlueprint, doc: () => viewDoc(arg), report: viewReport };
    $main.innerHTML = (views[view] || viewHome)();
    document.title = (view === "node" && node(arg) ? node(arg).name + " · " : view === "doc" ? arg + " · " : "") + "Telecom Knowledge Portal";
    if (view === "explore") wireExplore();
    if (view === "ask") wireAsk(params);
    if (view === "graph") wireGraph(params);
    renderMermaid($main);
    $main.querySelectorAll("[data-learn]").forEach((b) => b.addEventListener("click", () => { const id = b.dataset.learn; done.has(id) ? done.delete(id) : done.add(id); saveDone(); render(); renderTree(document.getElementById("treeFilter").value); }));
    $main.querySelectorAll("[data-learn-cb]").forEach((cb) => cb.addEventListener("change", () => { const id = cb.dataset.learnCb; cb.checked ? done.add(id) : done.delete(id); saveDone(); render(); renderTree(document.getElementById("treeFilter").value); }));
    if (view === "node" && node(arg)) {
      const dn = node(arg).parent || arg;
      if (!openDomains.has(dn)) { openDomains.add(dn); store.set("kp.open", [...openDomains]); renderTree(document.getElementById("treeFilter").value); }
    }
    highlightTree();
    const s = params.get("s");
    if (view === "node" && s) { const t = document.getElementById("s-" + s); if (t) { t.scrollIntoView(); return; } }
    if (view !== "graph") window.scrollTo(0, 0);
  }
  renderTree();
  // Route lives in `route`; location.hash mirrors it when the host allows (some embedded viewers strip "#/..." hashes).
  window.addEventListener("hashchange", () => { if (location.hash.startsWith("#/") && location.hash !== route) { route = location.hash; render(); } });
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); navigate(a.getAttribute("href"));
  });
  render();
})();
