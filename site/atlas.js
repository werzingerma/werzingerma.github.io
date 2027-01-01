let area = 0,
  group = -1,
  topic = -1,
  mode = 0;
const n = (i) => data[i].groups.reduce((s, g) => s + g.topics.length, 0);
const pad = (i) => String(i).padStart(2, "0");

const line = (a, b, c, detail = "") =>
  '<a class="line" href="' +
  c +
  '"><span>' +
  a +
  (detail ? "<small>" + detail + "</small>" : "") +
  '</span><span class="count">' +
  b +
  '</span><span class="chev">›</span></a>';
function link(name, url, description = "") {
  return (
    "<" +
    (url
      ? 'a href="' + url + '"' + (url.startsWith("#") ? "" : ' target="_blank" rel="noopener"')
      : "div") +
    ' class="line"><span>' +
    name +
    "<small>" +
    description +
    '</small></span><span class="chev">' +
    (url ? "↗" : "") +
    "</span>" +
    (url ? "</a>" : "</div>")
  );
}
const reports = new Map([
  [kwicRoute, {
    title: "KWIC-Experiment", keywords: "kwic experiment ein index, drei entwürfe",
    topic: "KWIC", render: kwicReport,
  }],
  [reservationRoute, {
    title: "Reservierungsexperiment", keywords: "reservierung experiment sitzplatz fahrkartenautomat drucktest",
    topic: "Abstraktion und Kapselung", render: reservationReport,
  }],
  [shippingRoute, {
    title: "Versandexperiment", keywords: "versand experiment versandtarif versandkosten freigrenze shop filiale",
    topic: "Coupling und Cohesion", render: shippingReport,
  }],
  [testReportRoute, {
    title: "Testbericht-Experiment", keywords: "testbericht experiment ci-testbericht formatierer freigabe",
    topic: "SOLID, DRY, KISS, YAGNI", render: testReportExperiment,
  }],
  [hitRoute, {
    title: "Trefferexperiment", keywords: "treffer experiment schadensberechnung rüstung reihenfolge",
    topic: "Design Patterns und Anti-Patterns", render: hitReport,
  }],
  [photoRoute, {
    title: "Fotoimport-Experiment", keywords: "fotoimport experiment duplikate sqlite speicher",
    topic: "Dependency Injection", render: photoReport,
  }],
]);

const injectionTerms = [
  "di", "ioc", "inversion of control", "constructor injection", "konstruktorinjektion",
  "service locator", "composition root", "captive dependency", "lebensdauer", "scope", "spring", "junit", "clock",
];

const patternTerms = [
  "entwurfsmuster", "antipattern", "strategy", "decorator", "observer",
  "factory method", "golden hammer", "blob", "comparator", "inputstream", "beobachter",
];

const principleTerms = [
  "single responsibility", "open/closed", "open closed", "liskov substitution",
  "interface segregation", "dependency inversion", "don't repeat yourself",
  "keep it simple", "you aren't gonna need it", "srp", "ocp", "lsp", "isp", "dip",
];

const refactoringTerms = [
  "technical debt", "tech debt", "technische schulden", "code smell", "extract function",
  "charakterisierungstest", "characterization test", "retry", "retries", "nullish coalescing",
];

const monolithTerms = [
  "modular monolith", "monolithic architecture", "spring modulith", "modulgrenzen",
  "architekturtest", "packwerk", "shopify", "mengenrabatt",
];

const microserviceTerms = [
  "micro services", "micro-services", "verteilter monolith", "distributed monolith",
  "servicegrenzen", "preisservice", "timeout", "abortsignal", "api-kompatibilität",
  "database per service", "uber", "unabhängige deployments",
];

const eventTerms = [
  "eda", "event driven architecture", "ereignisgesteuerte architektur", "event sourcing",
  "pub/sub", "publish/subscribe", "rabbitmq", "transactional outbox", "outbox",
  "at least once", "idempotent consumer", "eventual consistency", "orderplaced", "webhooks",
];

const hexagonalTerms = [
  "hexagonale architektur", "ports and adapters", "ports & adapters", "ports und adapter",
  "eingangsport", "ausgangsport", "driving adapter", "driven adapter", "stornierung",
  "cockburn", "vertragstest", "contract test", "fake", "sqlite", "hexagonal architecture",
];

const dddTerms = [
  "domain driven design", "domänenmodell", "bounded context", "context map",
  "ubiquitous language", "aggregate root", "aggregat", "invariante", "subdomäne",
  "value object", "wertobjekt", "entity", "entität", "teillieferung", "versandfreigabe",
];

const decisionTerms = [
  "adr", "adrs", "madr", "architecture decision record", "architectural decision record",
  "atam", "architecture tradeoff analysis method", "tradeoff", "trade off", "arc42",
  "qualitätsszenario", "qualitätsziel", "entscheidungsprotokoll", "zielkonflikt", "outbox",
];

const bloodTerms = [
  "blood-lang", "programmiersprache blood", "ki-programmiersprache", "ki-agenten",
  "coding agents", "coding-agenten", "typed effects", "typisierte effekte", "effektsystem",
];

const scalingTerms = [
  "horizontale skalierung", "horizontal scaling", "vertical scaling", "autoscaling", "auto-scaling",
  "scale-up", "scale-out", "scale-in", "scale-down", "scale up", "scale out", "scale in", "scale down",
  "sticky sessions", "zustandslos", "verbindungspool", "warenkorb",
];

const balancingTerms = [
  "lastverteilung", "load balancer", "loadbalancer", "loadbalancing", "reverse proxy",
  "nginx", "haproxy", "round robin", "weighted round robin", "least connections", "least_conn",
  "layer 4", "layer 7", "health checks", "readiness", "liveness",
];

const cachingTerms = [
  "cache-aside", "cache aside", "cache hit", "cache miss", "cache stampede", "cache invalidation",
  "invalidierung", "cache-control", "ttl", "time to live", "eviction", "lru", "redis", "memcache",
  "request coalescing", "singleflight", "zwischenspeicher", "http caching",
];

const messagingTerms = [
  "warteschlange", "work queue", "message broker", "nachrichtenwarteschlange",
  "kafka", "apache kafka", "nats jetstream", "jetstream", "rabbitmq", "consumer group",
  "offset", "partition", "retention", "replay", "acknowledgment", "acknowledgement",
  "at least once", "at-least-once", "redelivery", "erneute zustellung",
];

const distributedTerms = [
  "distributed systems", "partial failure", "teilausfall", "teilausfälle", "timeout",
  "lamport", "happened-before", "happens-before", "kausalität", "kausale reihenfolge",
  "tombstones", "stornovermerk", "stornierung", "nebenläufigkeit", "idempotenz",
];

const resilienceTerms = [
  "fault tolerance", "redundancy", "failover", "n+1", "kapazitätsreserve", "fehlerdomäne",
  "active-active", "active-passive", "aktiv-aktiv", "aktiv-passiv", "single point of failure",
  "spof", "graceful degradation", "load shedding", "kaskadenausfall", "überlast",
];

function show() {
  $("list").hidden = !mode;
  $("map").hidden = !!mode;
  $("tree").className = mode ? "" : "on";
  $("index").className = mode ? "on" : "";
  if (!mode) {
    map();
    return;
  }
  let term = $("q").value.trim().toLowerCase(),
    out = "";
  if (term) {
    for (const [url, report] of reports) {
      if (report.title.toLowerCase().includes(term) || report.keywords.includes(term))
        out += line(report.title, "Experiment", url, "Software Architecture · " + report.topic);
    }
  }
  data.forEach((d, i) => {
    if (!term || d.name.toLowerCase().includes(term)) out += line(d.name, n(i) + " Themen", route(i));
    if (!term) return;
    d.groups.forEach((g, j) => {
      if (g.name.toLowerCase().includes(term)) out += line(g.name, "Gruppe", route(i, j), d.name);
      g.topics.forEach((t, k) => {
        if (t.toLowerCase().includes(term) ||
            (t === "Hybrid Search" && ("rrf".startsWith(term) || "reciprocal rank fusion".includes(term))) ||
            (t === "Blood für Coding-Agenten" && bloodTerms.some(name => name.startsWith(term))) ||
            (t === "Coupling und Cohesion" && "kopplung und kohäsion".includes(term)) ||
            (t === "Design Patterns und Anti-Patterns" && patternTerms.some(name => name.startsWith(term))) ||
            (t === "Dependency Injection" && injectionTerms.some(name => name.startsWith(term))) ||
            (t === "Refactoring und technische Schulden" && refactoringTerms.some(name => name.startsWith(term))) ||
            (t === "Monolithen und modulare Monolithen" && monolithTerms.some(name => name.startsWith(term))) ||
            (t === "Microservices" && microserviceTerms.some(name => name.startsWith(term))) ||
            (t === "Event-driven Architecture" && eventTerms.some(name => name.startsWith(term))) ||
            (t === "Hexagonal Architecture" && hexagonalTerms.some(name => name.startsWith(term))) ||
            (t === "Domain-Driven Design (DDD)" && dddTerms.some(name => name.startsWith(term))) ||
            (t === "Architekturentscheidungen und Trade-offs" && decisionTerms.some(name => name.startsWith(term))) ||
            (t === "Horizontale und vertikale Skalierung" && scalingTerms.some(name => name.startsWith(term))) ||
            (t === "Load Balancing" && balancingTerms.some(name => name.startsWith(term))) ||
            (t === "Caching" && cachingTerms.some(name => name.startsWith(term))) ||
            (t === "Message Queues und Event Streaming" && messagingTerms.some(name => name.startsWith(term))) ||
            (t === "Verteilte Systeme" && distributedTerms.some(name => name.startsWith(term))) ||
            (t === "Fehlertoleranz und Redundanz" && resilienceTerms.some(name => name.startsWith(term))) ||
            (t === "SOLID, DRY, KISS, YAGNI" && principleTerms.some(name => name.startsWith(term))))
          out += line(t, shortArticles.has(articles[route(i, j, k)]) ? "Kurzbeitrag" : "Thema",
            route(i, j, k), d.name + " / " + g.name);
      });
    });
    sources(d, i).forEach((b) => {
      if ((b.name + b.tag).toLowerCase().includes(term))
        out += link(b.name, b.url, d.name + " · " + formats[b.kind][0] + " · " + b.tag);
    });
  });
  $("list").innerHTML = out || "<p>Keine Treffer. Probier „Caching“ oder „RAG“.</p>";
}

const slugs = data.map((d) => d.slug);
let home = true;
const videos = [180, 34, 81, 130, 212];
const videoLink = (i) => "https://www.youtube.com/watch?v=NAiYZyhL9Gs&t=" + videos[i] + "s";
function route(i, j = -1, k = -1) {
  return (
    "#/" +
    slugs[i] +
    (j === "library"
      ? "/quellen"
      : j < 0
        ? ""
        : k < 0
          ? "/kapitel-" + (j + 1)
          : "/" + (j + 1) + "/" + (k + 1))
  );
}

function go(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  loadPage(hash);
}
function loadPage(h = location.hash) {
  const landing = !h.startsWith("#/") && h !== "#baum";
  $("portfolioCSS").media = landing ? "all" : "not all";
  $("wikiCSS").media = landing ? "not all" : "all";
  $("book").hidden = landing;
  $("start").hidden = !landing;
  if (landing) {
    document.title = "Max Werzinger · Portfolio";
    if (h === "#projekte") $("projekte").scrollIntoView();
    else window.scrollTo(0, 0);
    return;
  }

  const [slug, j, k] = h.slice(2).split("/"),
    i = slugs.indexOf(slug);
  home = i < 0;
  $("home").hidden = !home;
  $("page").hidden = home;
  if (home) {
    mode = 0;
    $("q").value = "";
    show();
    document.title = "Engineering Atlas · Max Werzinger";
  } else {
    area = i;
    group = Number(j) - 1;
    topic = Number(k) - 1;
    const d = data[i];
    let isArticle = !!d.groups[group]?.topics[topic],
      library = j === "quellen";
    const experiment = reports.get(h);
    document.title =
      (experiment ? experiment.title : isArticle ? d.groups[group].topics[topic] : library ? "Quellen" : d.name) + " · Engineering Atlas";
    $("page").className = isArticle || library ? "reader" : "agenda";
    $("page").style.setProperty("--chapter", palettes[group] || "var(--warm)");
    $("page").innerHTML = experiment ? experiment.render(d) : isArticle ? article(d) : library ? libraryPage(d) : agenda(d);
    landscape();
  }
  window.scrollTo(0, 0);
  if (!home && /^kapitel-[0-9]+$/.test(j)) document.getElementById(j)?.scrollIntoView({ block: "start" });
}
document.addEventListener("click", (e) => {
  let a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  e.preventDefault();
  go(a.getAttribute("href"));
});
window.addEventListener("hashchange", () => loadPage());
$("tree").onclick = () => {
  mode = 0;
  $("q").value = "";
  show();
};
$("index").onclick = () => {
  mode = 1;
  $("q").value = "";
  show();
};
$("q").oninput = () => {
  mode = Number(!!$("q").value);
  show();
};
window.onresize = () => {
  if ($("book").hidden) return;
  if (!home) landscape();
};
function topNav(d, inside = false, lib = false) {
  return (
    '<nav class="top"><a href="#baum">← Skill Tree</a>' +
    (inside
      ? '<a class="trail" href="' + route(area) + '">' + d.name + "</a>"
      : '<span class="trail">Engineering Atlas</span>') +
    '<a class="portfolioLink" href="#start">Portfolio</a>' +
    (lib
      ? ""
      : '<a class="lastlink"  href="' +
        route(area, "library") +
        '">Quellen (' +
        sources(d, area).length +
        ")</a>") +
    "</nav>"
  );
}
function banner(title, { tag = "h1", label, subtitle } = {}) {
  return (
    '<div class="scene"><canvas id="panorama" aria-hidden="true"></canvas><div class="sceneText">' +
    (label ? '<div class="eyeline">' + label + "</div>" : "") +
    `<${tag}>${title}</${tag}>` +
    (subtitle ? "<small>" + subtitle + "</small>" : "") +
    "</div></div>"
  );
}
const palettes = ["#a2e8d0", "#f6c887", "#99cdff", "#ccaef4", "#ffa993", "#a1e2eb", "#e4c990"];
const patterns = [
  [
    ".......aa...",
    "......aba...",
    ".....abba...",
    "....abba....",
    "...abba.....",
    "..abba....a.",
    ".abbac...aa.",
    ".abacc..aa..",
    "caacc..aa...",
    "ccc...aa....",
    ".....aaaaaa.",
  ],
  [
    "a...a..a...a",
    "aa.aa..aa.aa",
    "aaaaaaaabaaa",
    ".accabbacca.",
    ".accabbacca.",
    ".aaaaaaaaaa.",
    ".abbbaabbba.",
    ".abbaaaabba.",
    ".abaa..aaba.",
    "aaaaa..aaaaa",
  ],
  [
    "....aaaa....",
    "....abba....",
    "....abba....",
    "....aaaa....",
    ".....cc.....",
    "..cccccccc..",
    "..c......c..",
    "aaaa....aaaa",
    "abba....abba",
    "abba....abba",
    "aaaa....aaaa",
  ],
  [
    "..aaaaaaaa..",
    ".abbbbbbbba.",
    ".aaaaaaaaaa.",
    ".abccccccba.",
    ".aaaaaaaaaa.",
    ".abccccccba.",
    ".aaaaaaaaaa.",
    ".abccccccba.",
    ".aaaaaaaaaa.",
  ],
  [
    "...a....a...",
    "..aa....aa..",
    ".aa..a...aa.",
    "aa...a....aa",
    "aa..a.....aa",
    ".aa.a....aa.",
    "..aa....aa..",
    "...a....a...",
  ],
  [
    ".aaaa..aaaa.",
    "abbbbaabbbba",
    "abccbaabccba",
    "abbbbaabbbba",
    "abccbaabccba",
    "abbbbaabbbba",
    "abccbaabccba",
    "abbbbaabbbba",
    "aaaaabbaaaaa",
    ".....aa.....",
  ],
  [
    "....aaaa....",
    "...abbbba...",
    "..abaaaaba..",
    "..aba..aba..",
    "..aba..aba..",
    ".aaaaaaaaaa.",
    ".abbbbbbbba.",
    ".abbbccbbba.",
    ".abbbccbbba.",
    ".abbbbbbbba.",
    ".aaaaaaaaaa.",
  ],
];
function stamp(i) {
  let x = "",
    p = patterns[i];
  p.forEach((s, y) =>
    [...s].forEach((v, j) => {
      if (v !== ".")
        x +=
          '<rect x="' +
          j +
          '" y="' +
          y +
          '" width="1" height="1" fill="' +
          { a: "currentColor", b: "#fff3ce", c: "#5b5685" }[v] +
          '"/>';
    }),
  );
  return '<svg viewBox="0 -1 12 13" shape-rendering="crispEdges" aria-hidden="true">' + x + "</svg>";
}
function branch(d, j) {
  const g = d.groups[j],
    lib = !g,
    id = lib ? 5 : j === 0 && area === 1 ? 6 : j === 5 ? 6 : j;
  const title = lib ? "Lektüre & Medien" : g.name;
  const items = lib
    ? [
        d.books.length === 1 ? "Buchempfehlung" : "Quellen nach Medientyp",
        ...(area < 5 ? ["Video zum Bereich"] : []),
      ]
    : g.topics;
  return (
    '<section class="branchGroup" style="--tint:' +
    palettes[lib ? 6 : j] +
    '" id="kapitel-' +
    (j + 1) +
    '"><div class="branchHead"><span class="badge">' +
    stamp(id) +
    "</span><div>" +
    (lib ? "<small>Bibliothek</small>" : "") +
    "<h2>" +
    title +
    '</h2></div></div><ul class="sprigs">' +
    items
      .map((t, k) => {
        let active = lib || articles[route(area, j, k)],
          url = lib ? (k ? videoLink(area) : route(area, "library")) : route(area, j, k);
        return (
          '<li><a href="' +
          url +
          '" ' +
          (active ? "" : 'class="planned" ') +
          (lib && k ? 'target="_blank" rel="noopener"' : "") +
          ">" +
          t +
          (active ? "<em>" + (lib && k ? "↗" : "→") + "</em>" : '<span class="sr"> (geplant)</span>') +
          "</a></li>"
        );
      })
      .join("") +
    "</ul></section>"
  );
}
function agenda(d) {
  const len = d.groups.length;
  let out = topNav(d) + banner(d.name);
  out +=
    '<div class="forest' +
    (len >= 5 ? " wideForest" : "") +
    '"><div class="rootIcon">' +
    iconFor(area) +
    "</div>";
  for (let j = 0; j <= len; j += 2) {
    const single = j === len;
    out +=
      '<section class="pair ' +
      (single ? "end single" : j + 1 === len ? "end" : "") +
      '"><i class="trunk"></i>' +
      branch(d, j) +
      (single ? "" : branch(d, j + 1)) +
      "</section>";
  }
  return (
    out +
    '</div><footer class="key"><span><i class="full"></i>Veröffentlicht</span><span><i></i>Geplant</span><a href="' +
    route(area, "library") +
    '">Alle Quellen →</a></footer>'
  );
}
const formats = {
  book: ["Bücher", "#f6c887", "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"],
  article: ["Fachartikel", "#a2e8d0", "M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h6"],
  course: ["Kurse & Lernplattformen", "#ccaef4", "M1 9l11-6 11 6-11 6z M6 12v5q6 5 12 0v-5 M22 10v7"],
  docs: ["Dokumentation & Leitfäden", "#99cdff", "M4 3h16v18H4z M9 3v18 M12 8h5 M12 12h4"],
  video: ["Videos", "#ffa993", "M2 5h20v14H2z M10 9l5 3-5 3z"],
  repo: ["Projekte & Tools", "#b4c9ff", "M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18"],
};
function sources(d, i) {
  const entries = d.books.slice();
  if (i < 5)
    entries.push({
      kind: "video",
      name: "Programming skills you should bet on for 2027",
      url: videoLink(i),
      tag: "bigboxSWE · Einstieg bei " + Math.floor(videos[i] / 60) + ":" + pad(videos[i] % 60),
    });
  return entries;
}
function libraryPage(d) {
  let out =
    topNav(d, true, true) +
    banner("Lektüre & Medien", { label: "Bibliothek", subtitle: d.name }) +
    '<section class="text library"><div class="crumb"><a href="' +
    route(area) +
    '">← Kapitelübersicht</a></div>';
  const entries = sources(d, area);
  for (const [kind, [name, color, path]] of Object.entries(formats)) {
    const rows = entries.filter((item) => item.kind === kind);
    if (!rows.length) continue;
    out +=
      '<section class="shelf" data-kind="' +
      kind +
      '" style="--category:' +
      color +
      '"><h2><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      path +
      '"/></svg>' +
      name +
      "<small>" +
      rows.length +
      "</small></h2>";
    out +=
      rows
        .map((b) =>
          link(
            b.name,
            b.url,
            b.tag +
              (b.url === "https://github.com/chiphuyen/aie-book" ? " · Begleitmaterial zum Buch" : ""),
          ),
        )
        .join("") + "</section>";
  }
  return out + "</section>";
}
function numbered(d) {
  return d.groups
    .flatMap((g, j) => g.topics.map((v, k) => ({ v, j, k })))
    .filter((t) => articles[route(area, t.j, t.k)]);
}
function article(d) {
  const g = d.groups[group],
    t = g.topics[topic],
    renderArticle = articles[route(area, group, topic)],
    list = numbered(d),
    idx = list.findIndex((q) => q.j === group && q.k === topic),
    next = list[idx + 1];
  let out =
    topNav(d, true) +
    banner(g.name, { tag: "h2" }) +
    '<article class="text"><div class="crumb"><a href="' +
    route(area) +
    '">← Kapitelübersicht</a></div><h1>' +
    t +
    "</h1>";
  if (!renderArticle)
    out +=
      '<p class="lede">Dieser Artikel ist geplant.</p><p>Die Lektüre für ' +
      d.name +
      " findest du in der Bibliothek. Dieser Beitrag aus demselben Bereich ist schon verfügbar.</p>" +
      link(list[0].v, route(area, list[0].j, list[0].k), "Zum Beitrag");
  else {
    if (shortArticles.has(renderArticle)) out += '<span class="short-label">Kurzbeitrag</span>';
    out += renderArticle();
  }
  return (
    out +
    '<nav class="endlinks"><a href="' +
    route(area) +
    '">← ' +
    d.name +
    "</a>" +
    (next
      ? '<a href="' + route(area, next.j, next.k) + '">' + next.v + " →</a>"
      : '<a href="' + route(area, "library") + '">Alle Quellen →</a>') +
    "</nav></article>"
  );
}

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
loadPage();
window.addEventListener("load", () => window.onresize());
