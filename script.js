(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Nav background once scrolled ---------- */
  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > window.innerHeight * 0.6);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
  }), { threshold: 0.1 });
  document.querySelectorAll(".reveal").forEach((n) => io.observe(n));

  /* ---------- Wind farm: NSGA-III max-AEP layout (coordinates in metres) ---------- */
  const wf = document.getElementById("windfarm");
  if (wf) {
    const R = 1300, scale = 84 / R;
    const P = (x, y) => [100 + x * scale, 100 - y * scale];
    const turbines = [
      [-350, -100], [-830, 360], [-1030, 130], [-1300, -120], [-640, 590], [-400, 820], [-170, 1010], [10, 1300],
      [400, -560], [700, -250], [880, -60], [1060, 160], [1230, 420], [150, -720], [-180, -1000], [-360, -1220],
    ];
    // cable routes: 0 is the substation, turbine i is i + 1
    const cables = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 8],
                    [0, 9], [9, 10], [10, 11], [11, 12], [12, 13], [9, 14], [14, 15], [15, 16]];
    const nodes = [[0, 0], ...turbines].map(([x, y]) => P(x, y));
    el("circle", { cx: 100, cy: 100, r: 84, class: "wf-site" }, wf);
    for (const [a, b] of cables) {
      el("line", { x1: nodes[a][0], y1: nodes[a][1], x2: nodes[b][0], y2: nodes[b][1], class: "wf-cable" }, wf);
    }
    el("rect", { x: 96, y: 96, width: 8, height: 8, class: "wf-sub" }, wf);
    nodes.slice(1).forEach(([x, y], i) => {
      const L = 6.5;
      const d = [0, 120, 240].map((deg) => {
        const a = (deg - 90) * Math.PI / 180;
        return `M${x} ${y} L${(x + L * Math.cos(a)).toFixed(2)} ${(y + L * Math.sin(a)).toFixed(2)}`;
      }).join(" ");
      const blades = el("path", { d, class: "wf-blades" }, wf);
      blades.style.animationDuration = `${2.4 + (i % 4) * 0.35}s`;
      el("circle", { cx: x, cy: y, r: 1.8, class: "wf-hub" }, wf);
    });
  }

  /* ---------- Wumpus World: 6x6, three agents, goblins, one big monster ---------- */
  const wu = document.getElementById("wumpus");
  if (wu) {
    const N = 6, C = 40;
    const key = (r, c) => `${r},${c}`;
    const cells = {};
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      cells[key(r, c)] = el("rect", { x: c * C + 1, y: r * C + 1, width: C - 2, height: C - 2, rx: 3, class: "wu-cell" }, wu);
    }

    const goblinCells = [[1, 2], [4, 1], [2, 5]];
    const monsterCells = [[3, 3], [3, 4], [4, 3], [4, 4]];   // the monster fills a 2x2 block
    const paths = [
      [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
      [[5, 0], [4, 0], [3, 0], [3, 1]],
      [[0, 5], [0, 4], [0, 3], [1, 3], [1, 4], [2, 4]],
    ];
    const agentColors = ["#f1e9cc", "#8ec3ff", "#f2a65a"];

    // sprites
    const goblin = (r, c) => {
      const g = el("g", { class: "wu-hazard", transform: `translate(${c * C},${r * C})` }, wu);
      el("path", { d: "M11 36 Q20 27 29 36 Z", fill: "#3f7a34" }, g);
      el("polygon", { points: "12,19 3,12 13,25", fill: "#5f9e4f" }, g);
      el("polygon", { points: "28,19 37,12 27,25", fill: "#5f9e4f" }, g);
      el("ellipse", { cx: 20, cy: 21, rx: 8.5, ry: 7.5, fill: "#73b560" }, g);
      el("circle", { cx: 16.8, cy: 20, r: 1.7, fill: "#ffdf6b" }, g);
      el("circle", { cx: 23.2, cy: 20, r: 1.7, fill: "#ffdf6b" }, g);
      el("path", { d: "M16 25 Q20 27.5 24 25", stroke: "#24421d", "stroke-width": 1.2, fill: "none" }, g);
      return g;
    };
    const monster = () => {
      const [r, c] = monsterCells[0];
      const g = el("g", { class: "wu-hazard", transform: `translate(${c * C},${r * C})` }, wu);
      const body = el("g", { class: "wu-monster" }, g);
      el("polygon", { points: "20,24 11,3 29,17", fill: "#e8dcc0" }, body);
      el("polygon", { points: "60,24 69,3 51,17", fill: "#e8dcc0" }, body);
      el("path", { d: "M7 77 C 3 42, 17 13, 40 13 C 63 13, 77 42, 73 77 Z", fill: "#6a4ea6" }, body);
      el("path", { d: "M18 77 C 18 55, 28 44, 40 44 C 52 44, 62 55, 62 77 Z", fill: "#7d63b8" }, body);
      el("ellipse", { cx: 30, cy: 36, rx: 6, ry: 6.5, fill: "#fff6dc" }, body);
      el("ellipse", { cx: 50, cy: 36, rx: 6, ry: 6.5, fill: "#fff6dc" }, body);
      el("circle", { cx: 31, cy: 37, r: 2.6, fill: "#d93b3b" }, body);
      el("circle", { cx: 49, cy: 37, r: 2.6, fill: "#d93b3b" }, body);
      el("path", { d: "M27 52 Q40 63 53 52 Z", fill: "#1a0f2e" }, body);
      el("polygon", { points: "31,53.5 34,58 36,55", fill: "#f4efd9" }, body);
      el("polygon", { points: "44,55 46,58 49,53.5", fill: "#f4efd9" }, body);
      return g;
    };
    const agent = (color) => {
      const g = el("g", { class: "wu-sprite" }, wu);
      el("circle", { cx: 20, cy: 13, r: 5.5, fill: color }, g);
      el("path", { d: "M11 34 Q11 21 20 21 Q29 21 29 34 Z", fill: color }, g);
      return g;
    };

    const goblins = goblinCells.map(([r, c]) => ({ cells: [[r, c]], node: goblin(r, c) }));
    const theMonster = { cells: monsterCells, node: monster() };
    const hazards = [...goblins, theMonster];
    const agents = agentColors.map(agent);

    const adjacent = ([r1, c1], [r2, c2]) => Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
    const HOLD = 4;
    const lastStep = Math.max(...paths.map((p) => p.length - 1));
    let step = 0;

    const render = () => {
      const s = Math.min(step, lastStep);
      const visited = paths.flatMap((p) => p.slice(0, Math.min(s, p.length - 1) + 1));
      Object.values(cells).forEach((n) => n.classList.remove("seen"));
      visited.forEach(([r, c]) => cells[key(r, c)].classList.add("seen"));
      hazards.forEach((h) => {
        const sensed = h.cells.some((hc) => visited.some((v) => adjacent(v, hc)));
        h.node.classList.toggle("shown", sensed);
      });
      agents.forEach((a, i) => {
        const [r, c] = paths[i][Math.min(s, paths[i].length - 1)];
        a.style.transform = `translate(${c * C}px,${r * C}px)`;
      });
    };

    const tick = () => {
      step++;
      if (step > lastStep + HOLD) {
        // restart: jump the agents home without sliding
        step = 0;
        agents.forEach((a) => (a.style.transition = "none"));
        render();
        requestAnimationFrame(() => requestAnimationFrame(() => agents.forEach((a) => (a.style.transition = ""))));
        return;
      }
      render();
    };

    render();
    if (reduceMotion) { step = lastStep; render(); }
    else setInterval(tick, 850);
  }

  /* ---------- Snow ---------- */
  const canvas = document.getElementById("snow");
  const ctx = canvas.getContext("2d");
  const toggle = document.getElementById("snow-toggle");
  let flakes = [], w = 0, h = 0, running = !reduceMotion, raf = null;

  const makeFlake = (anywhere) => ({
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -6,
    r: Math.random() * 1.5 + 0.5,
    vy: Math.random() * 0.4 + 0.2,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: Math.random() * 0.01 + 0.004,
    a: Math.random() * 0.4 + 0.3,
  });
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: Math.round(Math.min(70, (w * h) / 20000)) }, () => makeFlake(true));
  };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.sway += f.swaySpeed;
      f.y += f.vy;
      f.x += Math.sin(f.sway) * 0.3;
      if (f.y > h + 6) Object.assign(f, makeFlake(false));
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235, 242, 255, ${f.a})`;
      ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  };
  const setSnow = (on) => {
    running = on;
    toggle.setAttribute("aria-pressed", String(on));
    toggle.textContent = `Snow: ${on ? "on" : "off"}`;
    if (on && !raf) draw();
    if (!on) { cancelAnimationFrame(raf); raf = null; ctx.clearRect(0, 0, w, h); }
  };
  window.addEventListener("resize", resize);
  toggle.addEventListener("click", () => setSnow(!running));
  resize();
  setSnow(running);
})();
