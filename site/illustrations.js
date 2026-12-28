(() => {
  const el = document.getElementById("abend"),
    ct = el.getContext("2d");
  let seed;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  const p = (x, y, w, h, c) => {
    ct.fillStyle = c;
    ct.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };
  function orb(x, y, rad, c) {
    for (let j = -rad; j <= rad; j++) {
      let v = Math.floor(Math.sqrt(rad * rad - j * j));
      p(x - v, y + j, 2 * v + 1, 1, c);
    }
  }
  function pine(x, y, h, c, side) {
    p(x - (h > 31 ? 1 : 0), y - h, h > 31 ? 2 : 1, h, c);
    const count = 5;
    for (let a = 0; a < count; a++) {
      let t = Math.floor(y - h + a * h * 0.146),
        b = Math.floor((0.16 + a * 0.026) * h);
      for (let j = 0; j <= b; j++) {
        let w = Math.max(0, Math.floor(j * (0.37 + a * 0.044) + r() * 1.5) - 1);
        p(x - w, t + j, 2 * w + 1, 1, c);
        if (w > 1 && r() > 0.39) p(x - w - ri(0, 1), t + j, 1 + ri(0, 1), 1, side || c);
        if (j === b) for (let k = 0; k < 4; k++) p(x + ri(-w, w), t + j, 1, ri(1, 3), c);
      }
    }
  }
  function draw() {
    if (!el.clientHeight) return;
    seed = 672;
    const W = (el.width = Math.round(el.clientWidth / (el.clientHeight / 130))),
      H = (el.height = 130);
    const X = W - 86,
      Y = 48;
    const colors = [
      "#101529",
      "#151b37",
      "#1b2146",
      "#28285c",
      "#393479",
      "#4e408d",
      "#694d9d",
      "#8e59a0",
      "#ac629d",
      "#d17498",
      "#f48988",
      "#ffa378",
      "#ffc581",
      "#ffd693",
    ];
    for (let j = 0; j < 14; j++) {
      p(0, j * 6, W, 7, colors[j]);
      if (j)
        for (let i = 0; i < 78; i++)
          p(ri(0, W), j * 6 + ri(-1, 1), ri(1, 10), 1, r() > 0.5 ? colors[j] : colors[j - 1]);
    }
    for (let i = 0; i < Math.floor(W * 0.43); i++) {
      let x = ri(1, W),
        y = ri(0, 53);
      p(x, y, 1, 1, ["#c8d1ee", "#e8cfd5", "#646897", "#8483b8"][ri(0, 3)]);
      if (i % 18 === 0) {
        p(x - 1, y, 3, 1, "#ffecbc");
        p(x, y - 1, 1, 3, "#ffecbc");
        p(x, y, 1, 1, "white");
      }
    }
    for (let i = 0; i < 13; i++)
      p(X - 52 + i, 17 - Math.floor(i / 2), 1, 1, "rgba(200,218,255," + (0.95 - i * 0.07) + ")");
    for (let i = 0; i < 4; i++)
      orb(X, Y, 25 - i * 4, ["#ffb6800d", "#ffb68018", "#ffce9222", "#ffddaa44"][i]);
    orb(X, Y, 11, "#ffeeae");
    orb(X, Y - 1, 10, "#fff2bf");
    for (let i = 0; i < 23; i++) {
      let x = W - ri(0, 245),
        y = ri(32, 68),
        w = ri(7, 28),
        c = y < 46 ? "#d18baf70" : "#ffb28dba";
      p(x, y, w, 1, c);
      p(x + 5, y - 1, Math.floor(w * 0.5), 1, c);
      p(x + ri(-8, 7), y + 2, ri(2, 11), 1, c);
    }
    const water = 84;
    function ridge(nodes, base, light) {
      for (let a = 1; a < nodes.length; a++) {
        let [x1, y1] = nodes[a - 1],
          [x2, y2] = nodes[a];
        for (let i = x1; i <= x2; i++) {
          let j = Math.round(
            y1 + ((y2 - y1) * (i - x1)) / (x2 - x1) + Math.sin(i * 0.48) * 0.8 + r() * 1.6,
          );
          p(X + i, j, 1, water - j, base);
          if ((i < 0 && y2 > y1) || (i >= 0 && y1 > y2))
            p(X + i, j, 1, ri(1, 3) + (Math.sin(i * 0.42) > 0 ? 2 : 0), light);
        }
      }
    }
    ridge(
      [
        [-W, 53],
        [-115, 61],
        [-81, 46],
        [-69, 56],
        [-59, 53],
        [-42, 62],
        [-25, 56],
        [-12, 65],
        [1, 69],
        [17, 58],
        [27, 62],
        [48, 42],
        [59, 54],
        [66, 51],
        [95, 65],
      ],
      "#875689",
      "#d4879b",
    );
    ridge(
      [
        [-W, 61],
        [-112, 62],
        [-96, 48],
        [-55, 70],
        [-46, 67],
        [-23, 75],
        [3, 80],
        [30, 69],
        [38, 61],
        [46, 65],
        [66, 51],
        [91, 62],
      ],
      "#503d76",
      "#87528a",
    );
    ridge(
      [
        [-W, 56],
        [-110, 56],
        [-75, 70],
        [-55, 73],
        [-42, 78],
        [-2, 84],
        [18, 82],
        [40, 73],
        [58, 68],
        [84, 53],
        [97, 52],
      ],
      "#302b57",
      "#4b3870",
    );
    p(0, water, W, 46, "#524782");
    for (let j = 0; j < 28; j++) {
      const side = Math.floor(2 + j * 0.64);
      p(X - side, 84 + j, side * 2, 1, j < 10 ? "#d98099" : "#976498");
      for (let k = 0; k < 11; k++)
        p(X + ri(-58, 61), 84 + j, ri(1, 12), 1, ["#362e66", "#8964a4", "#655198"][ri(0, 2)]);
      p(X + ri(-side, 1), 84 + j, ri(2, side + 2), 1, j < 11 ? "#ffcd88" : "#f09891");
    }
    for (let a = -119; a < 86; a += 2) {
      let j = Math.floor(84 - Math.abs(a) * 0.16 + 4 * Math.sin(a * 0.07));
      if (Math.abs(a) > 23) {
        pine(X + a, j + 3, ri(3, 10), "#25234a");
        p(X + a, j + 2, 3, 12, "#25234a");
      }
    }
    for (let i = 0; i < 58; i++) {
      const a = ri(-96, 85);
      if (a < -36 || a > 18) p(X + a, ri(82, 84), 1, 1, r() > 0.45 ? "#ffb87b" : "#e88670");
    }
    for (let a = -126; a < -39; a += 4) pine(X + a, 93, ri(10, 31), "#171c3a", "#473865");
    // Extend the distant shore when the viewport is wider than the original scene.
    for (let x = X - 126; x >= 0; x -= 3) {
      const y = Math.round(78 + 4 * Math.sin(x / 14));
      p(x, y, 3, 35, "#171c3a");
      pine(x, y + 4, ri(9, 23), "#171c3a", "#473865");
    }
    for (let a = 34; a < 91; a += 3) pine(X + a, 94, ri(12, 39), "#191d38", "#473765");
    p(X + 22, 92, 66, 9, "#171b32");
    // Hütte am Ufer
    const u = X + 46,
      v = 89;
    function b(x, y, w, h, c) {
      p(u + x, v + y, w, h, c);
    }
    for (let i = 0; i < 7; i++)
      b(3 + Math.floor(Math.sin(i * 0.8) * 3), -24 - i * 2, ri(2, 5), 2, "#d7a4aa70");
    b(3, -23, 4, 12, "#3b2541");
    b(2, -24, 6, 2, "#211b38");
    b(-12, -11, 26, 13, "#432642");
    b(-11, -11, 15, 12, "#89404c");
    for (let j = 0; j < 13; j++) {
      b(-14 + j, -10 - j, 18, 1, "#231d38");
      b(-14 + j, -10 - j, 2, 1, "#e17461");
      b(-13 + j, -10 - j, 15, 1, j % 3 === 0 ? "#693552" : "#532c4b");
      b(-12 + j, -10 - j, 1, 1, "#ffac69");
    }
    for (let j = 0; j <= 11; j++) {
      b(-15 + j, -10 - j, 25 - j * 2, 1, "#281c36");
      b(-13 + j, -10 - j, 21 - j * 2, 1, "#7e3947");
      b(-13 + j, -10 - j, 2, 1, "#ff9859");
    }
    b(-5, -16, 3, 4, "#ffb85a");
    b(-11, -9, 15, 1, "#512341");
    b(-10, -7, 4, 5, "#ffc460");
    b(-1, -7, 4, 8, "#ff8b4e");
    b(7, -7, 5, 5, "#ffb85b");
    for (const a of [-8, 9]) {
      b(a, -7, 1, 5, "#ad5245");
      b(a - 2, -5, 5, 1, "#ad5245");
    }
    b(-15, 1, 30, 2, "#221933");
    b(-15, 1, 20, 1, "#e46f58");
    pine(W - 10, 99, 69, "#101629", "#323058");
    pine(W - 22, 100, 41, "#11172d", "#3a2a4b");
    pine(X - 76, 102, 58, "#10162a", "#272749");
    pine(X - 88, 105, 72, "#10162a", "#272749");
    for (let i = 0; i < W; i++) {
      const a = i - X,
        j = Math.floor(98 + 6 * Math.cos((a - 5) * 0.069) - 3 * Math.sin(a * 0.04) + r() * 1.7);
      p(i, j, 1, H - j, "#131629");
      p(i, j, 1, ri(1, 4), "#235360");
      p(i, j, 1, 1, r() > 0.45 ? "#45816f" : "#68a17b");
      if (r() > 0.65) p(i, j - ri(1, 4), 1, 3, "#377665");
      for (let k = 0; k < 3; k++)
        p(i, j + ri(4, 23), ri(1, 4), ri(1, 3), r() > 0.6 ? "#23233d" : "#1c1b34");
    }
    for (let j = 0; j < 34; j++) {
      let mid = X + 45 - j * 0.97 + 6 * Math.sin(j * 0.21),
        w = 3 + j * 0.48;
      p(mid - w, j + 94, 2 * w, 1, "#784155");
      for (let i = 0; i < 4; i++)
        p(mid + ri(-w, w), j + 94, ri(1, 5), 1, r() > 0.5 ? "#b05a58" : "#5f3550");
    }
    // Kleiner Wanderer aus dem Skill Tree
    const person = [
      "....kkkk....",
      "...khhhhk...",
      "..khhhhhhk..",
      "..khkkhhhk..",
      "..ksssshhk..",
      "..kskskssk..",
      "...kssssk...",
      "..krrrrrrk..",
      ".krroooorrk.",
      ".ksroooorsk.",
      "..krrrrrrk..",
      "...kbbbbk...",
      "...kbbkbk...",
      "...kk.kkk...",
    ];
    const pal = { k: "#100f24", h: "#4c2938", s: "#ffcb8c", o: "#ef5547", r: "#b93346", b: "#475080" };
    person.forEach((s, j) =>
      [...s].forEach((c, i) => {
        if (pal[c]) p(X - 39 + i, 81 + j, 1, 1, pal[c]);
      }),
    );
    for (let i = 0; i < 65; i++) {
      const a = ri(-91, 81),
        y = ri(99, 125);
      if ((a < 6 || a > 54) && r() > 0.45) {
        p(X + a, y, 1, 2, "#304d55");
        p(X + a, y, 1, 1, ["#ffc781", "#e4888e", "#7cba95"][ri(0, 2)]);
      }
    }
    for (let i = 0; i < 20; i++) {
      let x = X + ri(-77, 86),
        y = ri(70, 110);
      orb(x, y, 2, "#ffc96c12");
      p(x, y, 1, 1, "#ffd392");
    }
  }
  new ResizeObserver(draw).observe(el);
  draw();
})();

(() => {
  function pen(id, w = 24, h = 24) {
    const canvas = document.getElementById(id);
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    return (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
    };
  }
  let p = pen("editor");
  function box(x, y, w, h, c) {
    p(x + 1, y, w - 2, h, c);
    p(x, y + 1, w, h - 2, c);
  }
  function disc(cx, cy, r, c) {
    for (let j = -r; j <= r; j++) {
      const v = Math.floor(Math.sqrt(r * r - j * j));
      p(cx - v, cy + j, v * 2 + 1, 1, c);
    }
  }
  box(5, 3, 15, 19, "#537cb2");
  box(3, 2, 15, 18, "#92d3f0");
  p(4, 3, 12, 16, "#d7f0ff");
  p(6, 5, 7, 2, "#386197");
  for (let i = 0; i < 4; i++) p(6, 9 + i * 2, i === 3 ? 4 : 8, 1, "#73a7cb");
  for (let i = 0; i < 10; i++) {
    let x = i + 10,
      y = 18 - i;
    p(x, y, 3, 3, "#9b5151");
    p(x, y, 2, 2, i > 7 ? "#fa8479" : "#ffb656");
    p(x, y, 1, 1, i > 7 ? "#ffc68a" : "#ffe6a5");
  }
  p(10, 18, 2, 2, "#ffe9c9");
  p(9, 20, 1, 1, "#78556d");
  p = pen("lupe");
  for (let i = 0; i < 8; i++) {
    p(12 + i, 13 + i, 4, 3, "#9c5352");
    p(13 + i, 13 + i, 3, 2, "#ef995a");
    p(14 + i, 13 + i, 2, 1, "#ffe598");
  }
  disc(9, 9, 8, "#287987");
  disc(9, 8, 7, "#a4f5d6");
  disc(9, 8, 5, "#2f556f");
  disc(10, 9, 4, "#478a9e");
  p(6, 6, 2, 3, "#b3ecff");
  p(7, 5, 3, 1, "#d6ffff");
  p(13, 15, 3, 1, "#3f364a");
  p(15, 14, 1, 3, "#3f364a");
  p = pen("arcade");
  box(4, 2, 16, 21, "#7353a5");
  box(4, 1, 15, 20, "#b394f6");
  p(5, 1, 13, 1, "#e1ccff");
  box(6, 3, 11, 10, "#432f65");
  p(7, 4, 9, 7, "#7bd8c3");
  p(8, 5, 7, 1, "#b6f4ce");
  p(8, 9, 4, 1, "#2f716d");
  p(11, 7, 1, 2, "#2f716d");
  p(13, 7, 1, 1, "#2f716d");
  p(6, 16, 5, 1, "#38295d");
  p(8, 14, 1, 5, "#38295d");
  p(13, 16, 2, 2, "#993b6b");
  p(16, 14, 2, 2, "#993b6b");
  p(13, 16, 2, 1, "#ff7789");
  p(16, 14, 2, 1, "#ff7789");
  p = pen("mini", 96, 80);
  let seed = 101;
  function r(n) {
    return (seed = (seed * 16807) % 2147483647) % n;
  }
  for (let i = 0; i < 60; i++) {
    let x = r(96),
      y = r(65);
    p(x, y, 1, 1, ["#67779b", "#424f78", "#ffe2a5"][r(3)]);
  }
  function wood(x, y, xx, yy, w) {
    let l = Math.max(Math.abs(x - xx), Math.abs(y - yy));
    for (let i = 0; i <= l; i++) {
      let a = x + ((xx - x) * i) / l,
        b = y + ((yy - y) * i) / l;
      p(a - w, b - w, 2 * w, 2 * w, "#502f38");
      p(a - w + 1, b - w, 2 * w - 1, 2 * w - 1, "#9a5743");
      p(a - w + 1, b - w, 1, 1, "#fab86f");
    }
  }
  wood(48, 66, 48, 20, 5);
  for (let [x, y, j] of [
    [17, 47, 55],
    [75, 46, 54],
    [24, 29, 39],
    [70, 28, 40],
  ]) {
    wood(48, j, x, j - 5, 3);
    wood(x, j - 5, x, y - 1, 3);
  }
  for (let i = 0; i < 96; i++) {
    let y = 65 + Math.round(Math.sin(i * 0.14) * 2);
    p(i, y, 1, 16, "#372e45");
    p(i, y, 1, 4, "#2f7b76");
    p(i, y, 1, 1, "#91dda1");
    if (r(4) === 1) p(i, y - 2, 1, 2, "#76bc80");
    if (r(3) === 0) p(i, y + 6 + r(9), 2, 1, "#54405b");
  }
  wood(48, 61, 23, 71, 3);
  wood(48, 61, 69, 71, 3);
  wood(48, 61, 46, 79, 3);
  function leaves(x, y, c) {
    for (const [a, b, t] of [
      [-6, 1, 8],
      [6, 1, 8],
      [0, -4, 9],
      [0, 2, 9],
    ]) {
      disc(x + a, y + b, t, c[0]);
      disc(x + a, y + b - 2, t - 1, c[1]);
      disc(x + a - 2, y + b - 4, t - 4, c[2]);
      for (let i = 0; i < 11; i++) p(x + a + r(10) - 6, y + b + r(9) - 7, 2, 1, c[r(3)]);
    }
    p(x - 1, y - 5, 2, 9, "#fff5b4");
    p(x - 4, y - 2, 8, 3, "#fff5b4");
    p(x - 2, y - 3, 4, 5, "#fff5b4");
  }
  leaves(23, 30, ["#a53345", "#e86152", "#ffaf73"]);
  leaves(72, 30, ["#216457", "#4ea65f", "#a6e877"]);
  leaves(48, 17, ["#2d5998", "#4d9fd5", "#94e2ff"]);
  leaves(16, 49, ["#aa5331", "#ed9c33", "#ffde72"]);
  leaves(78, 48, ["#694091", "#a168d0", "#dab1ff"]);
})();

(() => {
  const c = document.getElementById("handheld").getContext("2d");
  function p(x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  function rect(x, y, w, h, r, col) {
    p(x + r, y, w - 2 * r, h, col);
    p(x, y + r, w, h - 2 * r, col);
    for (let i = 1; i < r; i++) {
      p(x + i, y + r - i, w - 2 * i, h - 2 * (r - i), col);
    }
  }
  let seed = 34122;
  function r(max) {
    return (seed = (16807 * seed) % 2147483647) % max;
  }
  const sky = [
    "#171b3c",
    "#222453",
    "#2e2a62",
    "#393274",
    "#4c3988",
    "#604298",
    "#7852a5",
    "#9a60ac",
    "#bc72a7",
    "#e1889b",
    "#f4a392",
    "#ffbe95",
  ];
  sky.forEach((v, i) => {
    p(0, i * 7, 216, 7, v);
    for (let j = 0; j < 20; j++) p(r(216), i * 7 - 1, r(6) + 1, 2, v);
  });
  for (let i = 0; i < 87; i++) {
    const x = r(216),
      y = r(57);
    p(x, y, 1, 1, ["#fae1ac", "#f5c2e8", "#978bd5"][r(3)]);
    if (i % 10 === 3) {
      p(x - 1, y, 3, 1, "#ffdea7");
      p(x, y - 1, 1, 3, "#fff0c8");
    }
  }
  for (let i = 0; i < 12; i++) {
    let x = r(216),
      y = 45 + r(25);
    p(x, y, r(15) + 5, 1, "#ffc1b083");
    p(x + 4, y - 1, r(10) + 1, 1, "#ffc1b061");
  }
  for (let a = 0; a < 3; a++)
    for (let i = 0; i < 216; i++) {
      let y = Math.round(
        73 +
          a * 10 +
          6 * Math.sin(i * 0.11 + 2 * a) -
          10 * Math.abs(Math.sin(0.044 * i + 1.6 * a)) +
          r(3),
      );
      p(i, y, 1, 108 - y, ["#6d4789", "#3a3165", "#252446"][a]);
    }
  for (let i = 0; i < 216; i += 3) {
    let y = 98 + r(7),
      h = 10 + r(18);
    p(i, y - h, 1, 28, "#191a35");
    for (let j = 0; j < 3; j++)
      for (let k = 1; k <= h * 0.44; k++) {
        let w = Math.floor(k * 0.33);
        p(i - w, y - h + j * h * 0.23 + k, 2 * w + 1, 1, "#191a35");
      }
  }
  p(0, 100, 216, 8, "#16182f");
  const dark = "#15162b",
    shadow = "#4b397c",
    lilac = "#b599ec",
    violet = "#8065bb";
  rect(35, 21, 146, 73, 9, dark);
  rect(37, 23, 142, 69, 8, shadow);
  rect(37, 23, 142, 64, 7, violet);
  rect(37, 21, 142, 62, 7, lilac);
  p(44, 21, 128, 2, "#ead3ff");
  p(38, 28, 2, 47, "#d4bbff");
  rect(67, 27, 82, 51, 3, "#dcc4ff");
  rect(67, 26, 82, 51, 3, dark);
  rect(69, 28, 78, 47, 2, "#343057");
  rect(72, 31, 72, 41, 1, "#172a39");
  for (let i = 73; i < 143; i += 4) for (let j = 32; j < 72; j += 4) p(i, j, 1, 1, "#23444e");
  const snake = [
    [82, 54],
    [82, 58],
    [82, 62],
    [86, 62],
    [90, 62],
    [94, 62],
    [98, 62],
    [98, 58],
    [98, 54],
    [98, 50],
    [98, 46],
    [102, 46],
    [106, 46],
    [110, 46],
    [114, 46],
    [114, 50],
    [114, 54],
    [118, 54],
    [122, 54],
  ];
  snake.forEach(([x, y], i) => {
    p(x, y, 4, 4, "#3b9c84");
    p(x, y, 3, 3, i > 7 ? "#8cf1ba" : "#64c498");
  });
  p(125, 53, 5, 6, "#a4f6b9");
  p(128, 54, 1, 1, dark);
  p(128, 57, 1, 1, dark);
  rect(131, 41, 6, 5, 1, "#ff735f");
  p(132, 42, 2, 1, "#ffcb94");
  p(134, 39, 2, 2, "#b4e179");
  for (let k = 0; k < 3; k++) {
    let x = 76 + 7 * k;
    p(x, 35, 2, 2, "#fd9b91");
    p(x + 3, 35, 2, 2, "#fd9b91");
    p(x + 1, 36, 3, 2, "#fd9b91");
    p(x + 2, 38, 1, 1, "#fd9b91");
  }
  rect(42, 43, 21, 7, 1, shadow);
  rect(49, 36, 7, 21, 1, shadow);
  p(43, 43, 19, 6, dark);
  p(50, 36, 5, 20, dark);
  p(50, 36, 5, 1, "#635982");
  p(43, 43, 7, 1, "#635982");
  p(55, 43, 7, 1, "#635982");
  p(51, 45, 3, 3, "#454267");
  for (const [x, y, t] of [
    [152, 47, "#ef807a"],
    [164, 39, "#ffcb84"],
  ]) {
    rect(x, y + 1, 10, 11, 3, shadow);
    rect(x, y, 10, 10, 3, dark);
    rect(x + 1, y + 1, 8, 8, 2, t);
    p(x + 3, y + 1, 4, 1, "#ffe9c3");
  }
  p(48, 66, 6, 2, shadow);
  p(56, 66, 6, 2, shadow);
  for (let k = 0; k < 4; k++) p(155 + 4 * k, 66 - k, 2, 6, shadow);
  p(53, 86, 20, 1, "#9b80d9");
  p(138, 86, 23, 1, "#9b80d9");
  p(94, 89, 29, 1, "#2d2850");
})();
