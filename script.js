(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Nav background on scroll ---------- */
  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Typing tagline ---------- */
  const phrases = [
    "intelligent agents.",
    "multi-agent systems.",
    "evolutionary optimizers.",
    "data pipelines that matter.",
    "things that reason under uncertainty.",
  ];
  const typed = document.getElementById("typed");
  if (reduceMotion) {
    typed.textContent = phrases[0];
  } else {
    let p = 0, i = 0, deleting = false;
    const tick = () => {
      const word = phrases[p];
      typed.textContent = word.slice(0, i);
      if (!deleting && i < word.length) { i++; setTimeout(tick, 65); }
      else if (!deleting) { deleting = true; setTimeout(tick, 1800); }
      else if (i > 0) { i--; setTimeout(tick, 30); }
      else { deleting = false; p = (p + 1) % phrases.length; setTimeout(tick, 350); }
    };
    tick();
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
    }),
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- Wind farm turbines (4x4 layout, jittered) ---------- */
  const tg = document.querySelector(".windfarm .turbines");
  if (tg) {
    const ns = "http://www.w3.org/2000/svg";
    const jitter = [[-6,4],[5,-3],[-2,7],[6,2],[3,-6],[-5,-2],[7,5],[-4,6],[2,3],[-7,-5],[4,-4],[-3,2],[6,-6],[-2,-7],[5,6],[-6,1]];
    let k = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const [jx, jy] = jitter[k++];
        const x = 35 + c * 43 + jx, y = 35 + r * 43 + jy;
        const g = document.createElementNS(ns, "g");
        const ring = document.createElementNS(ns, "circle");
        ring.setAttribute("cx", x); ring.setAttribute("cy", y); ring.setAttribute("r", 16);
        ring.setAttribute("class", "turbine-ring");
        const blades = document.createElementNS(ns, "path");
        blades.setAttribute("d", `M${x} ${y-9} L${x} ${y} M${x} ${y} L${x+7.8} ${y+4.5} M${x} ${y} L${x-7.8} ${y+4.5}`);
        blades.setAttribute("class", "turbine-blades");
        blades.style.animationDuration = `${2 + (k % 5) * 0.4}s`;
        const hub = document.createElementNS(ns, "circle");
        hub.setAttribute("cx", x); hub.setAttribute("cy", y); hub.setAttribute("r", 2.2);
        hub.setAttribute("class", "turbine-hub");
        g.append(ring, blades, hub);
        tg.appendChild(g);
      }
    }
  }

  /* ---------- Wumpus grid: agents exploring, marking safe/danger cells ---------- */
  const grid = document.getElementById("wumpus-grid");
  if (grid) {
    const N = 5;
    const hazards = { 7: "🕳️", 13: "👹", 19: "🕳️" };
    const gold = 24;
    const cells = [];
    for (let i = 0; i < N * N; i++) {
      const d = document.createElement("div");
      d.className = "cell";
      grid.appendChild(d);
      cells.push(d);
    }
    // Three agents with scripted safe paths
    const paths = [
      [0, 1, 2, 3, 4, 9, 14],
      [0, 5, 10, 15, 20, 21, 22],
      [0, 5, 6, 11, 16, 17, 18, 23, 24],
    ];
    const glyphs = ["🤖", "🛰️", "🧭"];
    let step = 0;
    const reset = () => cells.forEach((c) => { c.className = "cell"; c.textContent = ""; });
    const neighbors = (i) => [i - N, i + N, i % N ? i - 1 : -1, (i + 1) % N ? i + 1 : -1].filter((n) => n >= 0 && n < N * N);
    const render = () => {
      reset();
      const maxLen = Math.max(...paths.map((p) => p.length));
      paths.forEach((path, a) => {
        const upto = Math.min(step, path.length - 1);
        for (let s = 0; s <= upto; s++) {
          cells[path[s]].classList.add("safe");
          neighbors(path[s]).forEach((n) => { if (hazards[n]) { cells[n].classList.add("danger"); cells[n].textContent = hazards[n]; } });
        }
        const here = path[upto];
        cells[here].classList.add("agent");
        cells[here].textContent = here === gold ? "✨" : glyphs[a];
      });
      step = step >= maxLen + 2 ? 0 : step + 1;
    };
    render();
    if (!reduceMotion) setInterval(render, 700);
    else { step = 99; render(); }
  }

  /* ---------- Snow ---------- */
  const canvas = document.getElementById("snow");
  const ctx = canvas.getContext("2d");
  const toggle = document.getElementById("snow-toggle");
  let flakes = [], w = 0, h = 0, running = !reduceMotion, raf = null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(110, (w * h) / 14000));
    flakes = Array.from({ length: count }, () => makeFlake(true));
  };
  const makeFlake = (anywhere) => ({
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -10,
    r: Math.random() * 1.8 + 0.6,
    vy: Math.random() * 0.5 + 0.25,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: Math.random() * 0.01 + 0.004,
    a: Math.random() * 0.5 + 0.35,
  });
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.sway += f.swaySpeed;
      f.y += f.vy;
      f.x += Math.sin(f.sway) * 0.35;
      if (f.y > h + 10) Object.assign(f, makeFlake(false));
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235, 245, 255, ${f.a})`;
      ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  };
  const setSnow = (on) => {
    running = on;
    toggle.setAttribute("aria-pressed", String(on));
    toggle.textContent = `❄ snow: ${on ? "on" : "off"}`;
    if (on && !raf) draw();
    if (!on) { cancelAnimationFrame(raf); raf = null; ctx.clearRect(0, 0, w, h); }
  };
  window.addEventListener("resize", resize);
  toggle.addEventListener("click", () => setSnow(!running));
  resize();
  setSnow(running);
})();
