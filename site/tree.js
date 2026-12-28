const $ = (id) => document.getElementById(id);
let night = true;
const D = data.map(({ id, name, hub }, index) => ({ id, name, hub, index }));
const A = D.filter((d) => !d.hub);
let drawArt, map, iconFor;
(() => {
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const F = {
    A: "7E1111117E",
    B: "7F49494936",
    C: "3E41414122",
    D: "7F4141221C",
    E: "7F49494941",
    F: "7F09090901",
    G: "3E4149497A",
    H: "7F0808087F",
    I: "00417F4100",
    J: "2040413F01",
    K: "7F08142241",
    L: "7F40404040",
    M: "7F020C027F",
    N: "7F0408107F",
    O: "3E4141413E",
    P: "7F09090906",
    Q: "3E4151215E",
    R: "7F09192946",
    S: "4649494931",
    T: "01017F0101",
    U: "3F4040403F",
    V: "1F2040201F",
    W: "3F4038403F",
    X: "6314081463",
    Y: "0708700807",
    Z: "6151494543",
    "&": "3649552250",
    "(": "001C224100",
    ")": "0041221C00",
    " ": "0000000000",
  };
  function pix(s, px, col) {
    s = s.toUpperCase();
    let r = "";
    [...s].forEach((c, i) => {
      const g = F[c] || F[" "];
      for (let x = 0; x < 5; x++) {
        const b = parseInt(g.substr(x * 2, 2), 16);
        for (let y = 0; y < 7; y++) if ((b >> y) & 1) r += `M${i * 6 + x} ${y}h1v1h-1z`;
      }
    });
    const w = s.length * 6 - 1;
    return `<svg class="pt" width="${w * px}" height="${7 * px}" viewBox="0 0 ${w} 7" shape-rendering="crispEdges" aria-hidden="true"><path d="${r}" fill="${col}"/></svg>`;
  }
  const IC = {
    arch: [
      "#.#.#.#.#.#",
      "###########",
      ".#########.",
      "..#######..",
      "..##.#.##..",
      "..#######..",
      "..#######..",
      "..###.###..",
      "..##...##..",
      ".###...###.",
      "####...####",
    ],
    sec: [
      "###########",
      "#####.....#",
      "#####.....#",
      "#####.....#",
      "#####.....#",
      "#.....#####",
      "#.....#####",
      ".#....####.",
      ".##...####.",
      "..##..###..",
      "....###....",
    ],
    sre: [
      "...........",
      "..##...##..",
      ".####.####.",
      "####.######",
      "####.######",
      "....#.#....",
      "######.####",
      ".#####.###.",
      "..#######..",
      "....###....",
      ".....#.....",
    ],
    perf: [
      "......###..",
      ".....###...",
      "....###....",
      "...###.....",
      "..#######..",
      ".....###...",
      "....###....",
      "...###.....",
      "..###......",
      "..##.......",
      "..#........",
    ],
    ai: [
      ".....#.....",
      ".....#.....",
      ".#########.",
      ".#.......#.",
      "##.##.##.##",
      "##.##.##.##",
      ".#.......#.",
      ".#.#####.#.",
      ".#.......#.",
      ".#########.",
      "...#...#...",
    ],
    test: [
      "...#####...",
      "....#.#....",
      "....#.#....",
      "....#.#....",
      "...#...#...",
      "..#.....#..",
      "..#######..",
      ".#########.",
      "###########",
      "###########",
      ".#########.",
    ],
    req: [
      ".#########.",
      "##.......##",
      "##.#####.#.",
      ".#.......#.",
      ".#.#####.#.",
      ".#.......#.",
      ".#.###...#.",
      ".#.......#.",
      ".#.......##",
      "##.......##",
      ".#########.",
    ],
    code: [
      "..#####....",
      ".#.....#...",
      "#..##...#..",
      "#.#.....#..",
      "#.......#..",
      "#.......#..",
      ".#.....#...",
      "..######...",
      ".......###.",
      "........###",
      ".........##",
    ],
  };
  const PAL = {
    arch: ["#163a5f", "#23659a", "#3d95c9", "#8bd0ec"],
    sec: ["#6b1a2b", "#a92f37", "#dc5a43", "#f79f6b"],
    sre: ["#154a37", "#24784a", "#4ea955", "#a5d86a"],
    perf: ["#7a4310", "#b8761a", "#e6ac2f", "#fbe07a"],
    ai: ["#432063", "#7440a3", "#a66ccf", "#dfafee"],
  };
  const GEM = { test: "#7fe0c3", req: "#ffd75e", code: "#ff9e80" };
  const LAB = {
    arch: ["Software", "Architecture"],
    sec: ["Security", "Engineering"],
    sre: ["Site Reliability", "Engineering"],
    perf: ["Performance", "Engineering"],
    ai: ["AI", "Engineering"],
    test: ["Testing &", "Verification"],
    req: ["Requirements", "Engineering"],
    code: ["Code Reading", "& Debugging"],
  };
  const L = {
    wide: {
      w: 226,
      h: 186,
      g: 126,

      p: {
        arch: [113, 27],
        sec: [50, 40],
        sre: [177, 37],
        perf: [36, 90],
        ai: [189, 87],
        test: [37, 150],
        req: [113, 156],
        code: [189, 149],
      },
    },
    slim: {
      w: 172,
      h: 280,
      g: 173,

      p: {
        arch: [52, 24],
        sec: [40, 79],
        sre: [130, 49],
        perf: [37, 134],
        ai: [134, 109],
        test: [39, 195],
        code: [132, 199],
        req: [86, 239],
      },
    },
  };
  const rnd = (x, y) => {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  // Keep the pixels square. Extra space extends the scenery around the tree.
  function scene(cv, l, W, Hh) {
    const spread = Math.min(W, 376) / l.w,
      skyOffset = Math.round((Hh - l.h) * 0.6),
      G = l.g + skyOffset,
      c = cv.getContext("2d");
    cv.width = W;
    cv.height = Hh;
    const P = (x, y, col, w = 1, h = 1) => {
      c.fillStyle = col;
      c.fillRect(x | 0, y | 0, w, h);
    };
    const sky = night
      ? ["#0b111c", "#142344", "#1e4065", "#336483", "#68a99e"]
      : ["#62b7cf", "#7fc8d3", "#a2d9d2", "#c9e8cd", "#eef2c6"];
    for (let y = 0; y < G; y++)
      for (let x = 0; x < W; x++) {
        const v = (y / G) * 4.4,
          b = [
            [0, 0.5],
            [0.75, 0.25],
          ][y & 1][x & 1];
        P(x, y, sky[Math.min(4, Math.floor(v) + (v % 1 > b * 0.5 + 0.5 ? 1 : 0))]);
      }
    if (night) {
      for (let j = 0; j < W * 0.48; j++) {
        let x = (rnd(j, 99) * W) | 0,
          y = (rnd(j, 71) * G * 0.78) | 0;
        P(x, y, ["#7294ac", "#b2d8d0", "#f4e3a9"][j % 3]);
        if (j % 11 === 1) {
          P(x - 1, y, "#7294ac", 3, 1);
          P(x, y - 1, "#7294ac", 1, 3);
          P(x, y, "#fff0bf");
        }
      }
      let X = Math.round(W * 0.9),
        Y = 13 + Math.round(skyOffset * 0.5);
      for (let j = -9; j <= 9; j++)
        for (let i = -9; i <= 9; i++) {
          let q = i * i + j * j;
          if (q < 63 && (i - 3) ** 2 + (j + 3) ** 2 > 46) P(X + i, Y + j, q < 43 ? "#fff5b0" : "#ffce87");
        }
    } else
      [
        [0.27, 0.09, 18],
        [0.72, 0.62, 14],
        [0.9, 0.05, 15],
        [0.24, 0.6, 12],
      ].forEach(([a, b, n]) => {
        const x = (a * W) | 0,
          y = (b * G) | 0;
        P(x - n / 2, y, "#f7f7e4", n, 3);
        P(x - n / 4, y - 2, "#f7f7e4", n / 2, 2);
        P(x - n / 2 + 2, y + 3, "#d7ecdc", n - 3, 1);
      });
    for (let x = 0; x < W; x++) {
      const a = G - 15 - Math.round(7 * Math.sin(x / 21) + 4 * Math.sin(x / 9 + 1)),
        b = G - 7 - Math.round(4 * Math.sin(x / 15 + 2) + 2 * Math.sin(x / 6));
      P(x, a, night ? "#24526a" : "#8cc7a6", 1, G - a);
      P(x, b, night ? "#143b4a" : "#5fa983", 1, G - b);
      if (rnd(x, 7) > 0.6) P(x, b - 1, night ? "#143b4a" : "#5fa983");
    }
    if (night)
      for (let i = 0; i < W / 3; i++) {
        let x = (rnd(i, 801) * W) | 0,
          h = 6 + Math.floor(rnd(i, 92) * 17);
        for (let y = 0; y < h; y++) {
          let sz = Math.floor((y + 1) * 0.23);
          P(x - sz, G - h + y, i % 3 ? "#143647" : "#11293b", 1 + sz * 2);
        }
      }
    for (let y = G; y < Hh; y++)
      for (let x = 0; x < W; x++) {
        const r = rnd(x >> 1, y >> 1),
          dp = (y - G) / (Hh - G);
        let q = dp < 0.35 ? "#6b4131" : dp < 0.7 ? "#573229" : "#452522";
        if (r > 0.94) q = dp < 0.5 ? "#7f5139" : "#61392e";
        if (r < 0.05) q = "#3a1f20";
        P(
          x,
          y,
          night
            ? {
                "#6b4131": "#34283c",
                "#573229": "#251f34",
                "#452522": "#18192b",
                "#7f5139": "#453348",
                "#61392e": "#35263b",
                "#3a1f20": "#181627",
              }[q]
            : q,
        );
      }
    for (let i = 0; i < W / 11; i++) {
      const x = (rnd(i, 3) * W) | 0,
        y = (G + 12 + rnd(i, 5) * (Hh - G - 16)) | 0;
      P(x, y, night ? "#52445c" : "#8d7a78", 4, 3);
      P(x + 1, y - 1, night ? "#685773" : "#a99a94", 3, 1);
      P(x, y + 3, "#3a1f20", 4, 1);
    }
    for (let x = 0; x < W; x++) {
      const d = 3 + Math.floor(rnd(x >> 1, 1) * 4);
      P(x, G - 1, night ? "#83e5b3" : "#a9d65c");
      P(x, G, night ? "#3a9273" : "#5fae45", 1, d);
      P(x, G + d, night ? "#21544a" : "#2f6b3b", 1, 1);
      if (rnd(x, 9) > 0.72) P(x, G - 3, night ? "#68bd86" : "#7cc04d", 1, 2);
    }
    const p = {};
    for (const [k, [x, y]] of Object.entries(l.p)) {
      p[k] = [Math.round(W / 2 + (x - l.w / 2) * spread), y + skyOffset];
    }
    const cx = p.req[0];
    const limb = (x0, y0, x1, y1, x2, y2, r0, r1) => {
      const pt = [];
      for (let i = 0; i <= 70; i++) {
        const t = i / 70,
          u = 1 - t;
        pt.push([
          u * u * x0 + 2 * u * t * x1 + t * t * x2,
          u * u * y0 + 2 * u * t * y1 + t * t * y2,
          r0 + (r1 - r0) * t,
        ]);
      }
      return pt;
    };
    const disc = (x, y, r, f) => {
      for (let j = Math.floor(-r); j <= r; j++)
        for (let i = Math.floor(-r); i <= r; i++)
          if (i * i + j * j <= r * r) f(Math.round(x + i), Math.round(y + j));
    };
    const wood = (ls) => {
      const B = ["#33191d", "#6a3a2a", "#92573a", "#c18550"];
      ls.forEach((q) => q.forEach(([x, y, r]) => disc(x, y, r + 1.1, (a, b) => P(a, b, B[0]))));
      ls.forEach((q) => q.forEach(([x, y, r]) => disc(x, y, r, (a, b) => P(a, b, B[1]))));
      ls.forEach((q) =>
        q.forEach(([x, y, r]) =>
          disc(x - r * 0.28, y - r * 0.1, r * 0.66, (a, b) =>
            P(a, b, rnd(a, b >> 2) > 0.82 ? B[1] : B[2]),
          ),
        ),
      );
      ls.forEach((q) =>
        q.forEach(([x, y, r]) => {
          if (r > 1.6)
            disc(x - r * 0.5, y - r * 0.15, r * 0.25, (a, b) => {
              if (rnd(a, b >> 1) > 0.35) P(a, b, B[3]);
            });
        }),
      );
    };
    const R = ["test", "req", "code"];
    const roots = R.map((k, j) => {
      const dir = j - 1,
        [x, y] = p[k];
      if (dir === 0)
        return limb(cx, G - 6, cx + (l === L.slim ? 11 : 3), G + (y - G) * 0.45, x, y - 3, 8.5, 2);
      const start = limb(cx + dir * 2, G - 9, cx + dir * 8, G + 1, cx + dir * 23, G + 4, 6.6, 4.1);
      return start.concat(limb(cx + dir * 23, G + 4, cx + dir * 42, G + 7, x, y - 3, 4.1, 1.55));
    });
    const tr = limb(cx, G - 5, cx - 5, (G + p.arch[1]) / 2, p.arch[0], p.arch[1] + 8, 10, 3.6);
    const br = (k, t, r) => {
      const o = tr[t];
      return limb(o[0], o[1], (o[0] + p[k][0]) / 2, o[1] - 3, p[k][0], p[k][1] + 7, r, 2.2);
    };
    wood([
      br("perf", l === L.slim ? 22 : 19, 5),
      br("ai", l === L.slim ? 25 : 23, 5),
      br("sec", l === L.slim ? 40 : 41, 4.4),
      br("sre", l === L.slim ? 46 : 46, 4.4),
      tr,
      ...roots,
    ]);
    const blobs = [
      [0, 0, 1],
      [-0.95, 0.22, 0.72],
      [0.95, 0.18, 0.76],
      [-0.5, -0.5, 0.74],
      [0.52, -0.48, 0.72],
      [-0.35, 0.5, 0.66],
      [0.45, 0.5, 0.66],
    ];
    A.forEach((a, n) => {
      const [X, Y] = p[a.id],
        rad = l === L.slim ? 13 : 14.5,
        pal = PAL[a.id],
        V = new Map();
      for (let y = -26; y <= 26; y++)
        for (let x = -34; x <= 34; x++) {
          let best = -9,
            li = 0;
          blobs.forEach(([bx, by, br]) => {
            const r = rad * br,
              dx = (x - bx * rad * 1.05) / r,
              dy = (y - by * rad * 0.95) / r,
              d = dx * dx + dy * dy;
            if (d <= 1) {
              const z = Math.sqrt(1 - d);
              if (z * r + by * 3 > best) {
                best = z * r + by * 3;
                li = -dx * 0.5 - dy * 0.68 + z * 0.45;
              }
            }
          });
          if (best > -9)
            V.set(x + "," + y, li - y * 0.012 + (rnd((x + n * 50) >> 1, y + n * 31) - 0.5) * 0.42);
        }
      V.forEach((v, k) => {
        const [x, y] = k.split(",").map(Number),
          edge =
            !V.has(x - 1 + "," + y) ||
            !V.has(x + 1 + "," + y) ||
            !V.has(x + "," + (y - 1)) ||
            !V.has(x + "," + (y + 1));
        P(
          X + x,
          Y + y,
          edge ? pal[0] : v > 0.72 ? pal[3] : v > 0.38 ? pal[2] : v > -0.02 ? pal[1] : pal[0],
        );
      });
    });
    const icon = (k, X, Y, col, ol) => {
      const q = [];
      IC[k].forEach((r, y) => [...r].forEach((ch, x) => ch === "#" && q.push([X - 5 + x, Y - 5 + y])));
      q.forEach(([x, y]) => P(x - 1, y - 1, ol, 3, 3));
      q.forEach(([x, y]) => P(x, y, col));
    };
    A.forEach((a) => icon(a.id, p[a.id][0], p[a.id][1] - 3, "#fffbe8", PAL[a.id][0]));
    R.forEach((k) => {
      const [X, Y] = p[k];
      disc(X, Y, 10.5, (a, b) => P(a, b, "#24131a"));
      disc(X, Y, 9.3, (a, b) => P(a, b, "#3b2130"));
      icon(k, X, Y, GEM[k], "#24131a");
    });
    const hero = [
        "..hhhh..",
        ".hhhhhh.",
        ".hssss..",
        ".ssksk..",
        "..ssss..",
        ".rrrrrr.",
        "srrrrrrs",
        "srrrrrrs",
        ".bbbbbb.",
        ".bb..bb.",
        ".dd..dd.",
      ],
      hc = { h: "#4b2a35", s: "#f2c08f", k: "#241a35", r: "#d8433f", b: "#33518c", d: "#241a35" };
    hero.forEach((r, y) => [...r].forEach((ch, x) => hc[ch] && P(cx + 36 + x, G - 12 + y, hc[ch])));
    if (night)
      for (let i = 0; i < 27; i++) {
        let x = Math.round(rnd(i, 321) * W),
          y = Math.round(G - 5 - rnd(i, 201) * 23);
        if (Math.abs(cx - x) > 14) {
          P(x - 1, y - 1, "#ffec6930", 3, 3);
          P(x, y, "#fff69c");
        }
      }
    return p;
  }
  let geo;
  function drawC() {
    const stage = $(".stage");
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    const l = w >= 680 ? L.wide : L.slim;
    const pixel = Math.min(w / l.w, h / l.h);
    const cols = Math.round(w / pixel),
      rows = Math.round(h / pixel);
    const sx = w / cols,
      sy = h / rows;
    const tx = w < 342 ? 1.65 : Math.min(4, Math.max(2, Math.round(pixel * 0.58)));
    const cam = $(".cam");
    cam.innerHTML = "<canvas></canvas>";
    const cv = $("canvas", cam);
    cv.setAttribute("aria-hidden", "true");
    const p = scene(cv, l, cols, rows);
    D.forEach((d) => {
      const [x, y] = p[d.id],
        b = document.createElement("a");
      const up = d.hub ? 11 : 23;
      b.className = "node";
      b.dataset.c = d.id;
      b.setAttribute("aria-label", d.name);
      const labelWidth = Math.max(...LAB[d.id].map((q) => q.length * 6 * tx)) + 18;
      const lx = Math.min(w - labelWidth / 2 - 4, Math.max(labelWidth / 2 + 4, x * sx));
      b.style.left = lx + "px";
      b.style.top = (y - up) * sy + "px";
      b.style.width = Math.max(labelWidth, (d.hub ? 22 : 54) * sx) + "px";
      b.style.paddingTop = (up + (d.hub ? 11 : 12)) * sy + "px";
      b.innerHTML = `<svg class="cur pt" width="21" height="15" viewBox="0 0 7 5" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h7v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z" fill="#241a35"/><path d="M1 0h5v1h-1v1h-1v1h-1v-1h-1v-1h-1z" fill="#ffd75e"/></svg><span class="tag"></span>`;
      b.href = route(d.index);
      cam.append(b);
    });
    geo = { w, h, tx };
    updC();
  }

  function updC() {
    if (!geo) return;
    const px = geo.tx,
      d = D[area],
      color = d.hub ? GEM[d.id] : PAL[d.id][3];
    $("#atlas").style.setProperty("--accent", color);
    $$(".node").forEach((b) => {
      let key = b.dataset.c,
        on = key === d.id;
      b.classList.toggle("last", on);
      b.href = route(D.findIndex((x) => x.id === key));
      $(".tag", b).innerHTML = LAB[key].map((s) => pix(s, px, on ? "#101829" : "#eff3ff")).join("");
    });
  }
  drawArt = drawC;
  map = () => {
    const stage = $(".stage");
    if (!stage.clientWidth) return;
    if (!geo || geo.w !== stage.clientWidth || geo.h !== stage.clientHeight) drawC();
    else updC();
  };
  new ResizeObserver(map).observe($(".stage"));
  iconFor = (i) =>
    '<span class="ticon"><svg width="22" height="22" viewBox="0 0 11 11" fill="var(--accent)" aria-hidden="true">' +
    IC[D[i].id]
      .map((r, y) =>
        [...r]
          .map((c, x) => (c === "#" ? '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>' : ""))
          .join(""),
      )
      .join("") +
    "</svg></span>";
})();
function skyIcon() {
  $("sky").innerHTML =
    '<svg fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" viewBox="0 0 24 24">' +
    (night
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>'
      : '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>') +
    "</svg>";
  $("sky").title = night ? "Zur Tagesansicht" : "Zur Nachtansicht";
  $("sky").setAttribute("aria-label", $("sky").title);
}
$("sky").onclick = () => {
  night = !night;
  skyIcon();
  if (mode) {
    mode = 0;
    $("q").value = "";
    show();
  }
  drawArt();
};
skyIcon();

function landscape() {
  const c = $("panorama");
  if (!c || !c.clientWidth) return;
  const ctx = c.getContext("2d"),
    scale = Math.max(2.5, c.clientHeight / 68),
    W = (c.width = Math.round(c.clientWidth / scale)),
    H = (c.height = Math.round(c.clientHeight / scale));
  let seed = 341,
    rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function p(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }
  function circle(x, y, r, col) {
    for (let j = -r; j <= r; j++) {
      let l = Math.floor(Math.sqrt(r * r - j * j));
      p(x - l, y + j, 2 * l + 1, 1, col);
    }
  }
  const sky = [
    ["#282456", "#3c3478", "#54458e", "#77539f", "#ac669d", "#e38799", "#ffa181", "#ffcb8b"],
    ["#251c46", "#432452", "#632351", "#8f3453", "#bc4756", "#e66b54", "#ff9860", "#ffd07c"],
    ["#142e4b", "#174159", "#215c66", "#297873", "#3a9884", "#6db38e", "#b5dd99", "#ffeba6"],
    ["#242244", "#3d3053", "#684163", "#a8545b", "#cc6f52", "#ed9457", "#ffbb64", "#ffe0a2"],
    ["#211847", "#302062", "#483886", "#6a4da3", "#8368bd", "#ad82d5", "#e7aced", "#ffd5e6"],
    ["#162445", "#22355e", "#304e79", "#356f87", "#509599", "#79c1ac", "#a5dabb", "#dff2d1"],
    ["#33264a", "#544463", "#775972", "#9c6a76", "#c29271", "#d9ae70", "#f6cc83", "#ffe1b3"],
    ["#231c45", "#432761", "#664081", "#80518a", "#bf7391", "#e48e81", "#f4ac78", "#ffce94"],
  ][area];
  for (let y = 0; y < H; y++) p(0, y, W, 1, sky[Math.min(7, Math.floor((y * 12) / H))]);
  const X = Math.round(W * 0.735),
    Y = Math.round(H * 0.265);
  for (let i = 0; i < W * 0.26; i++) {
    let x = rand() * W,
      y = rand() * H * 0.48;
    p(x, y, 1, 1, "#ffecb8");
    if (i % 9 === 1) {
      p(x - 1, y, 3, 1, "#b5a2da");
      p(x, y - 1, 1, 3, "#f9dcb6");
    }
  }
  circle(X, Y, 14, "#ffc4881e");
  circle(X, Y, 11, "#ffd7af35");
  circle(X, Y, 8, "#ffedbc");
  for (let i = 0; i < 20; i++) {
    let x = rand() * W,
      y = rand() * 12 + 17;
    p(x, y, rand() * 17 + 3, 1, "#ffbc9b88");
    p(x + 5, y - 1, rand() * 9 + 2, 1, "#ffa9a177");
  }
  const G = H - 9;
  for (let l = 0; l < 3; l++) {
    let cs = ["#77548c", "#4f417e", "#313059"],
      base = H * (0.51 + l * 0.115);
    for (let x = 0; x < W; x++) {
      let y = Math.round(
        base - 7 * Math.abs(Math.sin(x * 0.056 + 3 * l)) - 4 * Math.sin(x * 0.104 + l) + rand() * 1.7,
      );
      p(x, y, 1, H - y, cs[l]);
      if (l === 0 && y < base - 9) p(x, y, 1, 1, "#e697af");
    }
  }
  const river = Math.round(W * 0.64);
  for (let j = 0; j < 12; j++) {
    let mid = river + Math.sin(j * 0.35) * 6,
      w = 7 + j * 3;
    p(mid - w, G + j - 11, 2 * w, 1, "#75649f");
    p(mid - 1 + rand() * 5, G + j - 11, 2 + rand() * 12, 1, j % 2 ? "#f8a891" : "#b37cb6");
  }
  function pine(x, y, h, col) {
    p(x - 1, y - h, 2, h, col);
    for (let i = 0; i < 4; i++) {
      let a = Math.floor((i * 0.14 + 0.18) * h);
      for (let b = 0; b < a; b++) {
        let v = Math.floor(b * 0.41);
        p(x - v, y - h + i * h * 0.15 + b, v * 2 + 1, 1, col);
      }
    }
  }
  for (let i = 0; i < W; i += 3) {
    if (Math.abs(i - river) > 25) pine(i, G - 3, 5 + rand() * 13, "#212143");
  }
  p(0, G, W, 12, "#14152c");
  for (let x = 0; x < W; x++) {
    let y = G + Math.round(Math.sin(x * 0.091) * 1.3);
    p(x, y, 1, H - y, "#131629");
    p(x, y, 1, 1, "#695079");
    if (rand() > 0.79) p(x, y - 2, 1, 2, "#262043");
  }
  let tx = (W * 0.837) | 0,
    ty = G - 1;
  function tower(x, y, w, h) {
    p(x - w, y - h, w * 2, h, "#151931");
    p(x - w + 1, y - h, w, h, "#514773");
    p(x - w + 1, y - h, 2, h, "#9b6681");
    for (let k = 0; k < h; k += 4) p(x - w + 1 + rand() * w, y - h + k, 2, 1, "#70557a");
    for (let k = 0; k < w + 4; k++) {
      let rad = w + 3 - k;
      p(x - rad, y - h - k, rad * 2 + 1, 1, "#241d46");
      p(x - rad, y - h - k, rad, 1, "#84445a");
      p(x - rad, y - h - k, 1, 1, "#e59472");
    }
    p(x, y - h - w - 8, 1, 7, "#151931");
    p(x + 1, y - h - w - 8, 5, 2, "#ffc864");
    p(x + 1, y - h - w - 6, 3, 1, "#ec774c");
    for (let k = 5; k < h - 1; k += 7) {
      p(x - 3, y - k, 2, 3, "#ffbd5c");
      p(x + 2, y - k, 1, 3, "#ef8358");
    }
  }
  tower(tx, ty, 6, 24);
  tower(tx - 9, ty, 4, 14);
  tower(tx + 9, ty, 4, 17);
  p(tx - 12, ty - 6, 25, 7, "#28203f");
  p(tx - 2, ty - 5, 5, 6, "#ffb45c");
  p(tx - 1, ty - 6, 3, 1, "#ffe097");
  for (let i = 0; i < 9; i++) p(tx - 2 - i * 0.95, ty + i, 5 + i, 1, "#90506a");
  for (let j = 0; j < 8; j++) {
    pine(W - j * (W < 185 ? 1.15 : 3), H + 1, 21 + rand() * 25, "#101427");
    pine(j * 4, H + 2, 16 + rand() * 24, "#17172c");
  }
  pine(river - 18, H, 21, "#14152b");
  pine(river - 13, H, 15, "#15152b");
  for (let i = 0; i < 25; i++) p(rand() * W, G + rand() * 6, 1, 1, "#ed984e");
}
