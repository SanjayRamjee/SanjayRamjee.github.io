"""Generates scene.svg: a low-poly night scene (aurora, moon, mountains, lake).

Run:  python3 make_scene.py
Change SEED for a different arrangement of facets, stars and trees.
"""
import math
import random

SEED = 7
W, H = 1440, 900
HZ = 640                     # shoreline / horizon
MOON = (1110, 165, 44)       # x, y, radius
PAGE_BG = "#0a1428"          # must match --bg in style.css

random.seed(SEED)


# ---------- helpers ----------
def hex2rgb(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def rgb2hex(c):
    return "#%02x%02x%02x" % tuple(max(0, min(255, int(round(v)))) for v in c)


def mix(a, b, t):
    A, B = hex2rgb(a), hex2rgb(b)
    return rgb2hex([A[i] + (B[i] - A[i]) * t for i in range(3)])


def shade(h, f):
    return rgb2hex([v * f for v in hex2rgb(h)])


def poly(pts, fill, extra=""):
    p = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    return f'<polygon points="{p}" fill="{fill}"{extra}/>'


def tri_grid(x0, y0, x1, y1, cols, rows, jitter):
    """Jittered grid of points, returned as a list of triangles."""
    pts = []
    for r in range(rows + 1):
        row = []
        for c in range(cols + 1):
            x = x0 + (x1 - x0) * c / cols
            y = y0 + (y1 - y0) * r / rows
            if 0 < c < cols:
                x += random.uniform(-jitter, jitter) * (x1 - x0) / cols
            if 0 < r < rows:
                y += random.uniform(-jitter, jitter) * (y1 - y0) / rows
            row.append((x, y))
        pts.append(row)
    tris = []
    for r in range(rows):
        for c in range(cols):
            a, b = pts[r][c], pts[r][c + 1]
            d, e = pts[r + 1][c], pts[r + 1][c + 1]
            if random.random() < 0.5:
                tris += [(a, b, e), (a, e, d)]
            else:
                tris += [(a, b, d), (b, e, d)]
    return tris


def centroid(t):
    return (sum(p[0] for p in t) / 3, sum(p[1] for p in t) / 3)


out = []

# ---------- sky ----------
mx, my, mr = MOON
for t in tri_grid(0, 0, W, HZ + 10, 18, 8, 0.38):
    cx, cy = centroid(t)
    col = mix("#060c1d", "#1c2c56", (cy / HZ) ** 1.4)
    glow = math.exp(-math.hypot(cx - mx, cy - my) / 260) * 0.45
    col = mix(col, "#33467a", glow)
    out.append(poly(t, shade(col, random.uniform(0.97, 1.03))))

# ---------- stars ----------
stars = []
for _ in range(130):
    x, y = random.uniform(0, W), random.uniform(0, HZ - 140)
    if math.hypot(x - mx, y - my) < 110:
        continue
    r = random.uniform(0.6, 1.5)
    op = random.uniform(0.35, 0.9)
    cls = ' class="tw"' if random.random() < 0.35 else ""
    delay = f' style="animation-delay:{random.uniform(0, 4):.1f}s"' if cls else ""
    stars.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}" fill="#e9eefc" opacity="{op:.2f}"{cls}{delay}/>')
out.append("<g>" + "".join(stars) + "</g>")


# ---------- aurora ----------
def ribbon(base_y, amp, phase, height, low, high, op_lo, op_hi, n=26, freq=1.2):
    parts = []
    xs = [-80 + (W + 160) * i / n for i in range(n + 1)]

    def cy(x):
        u = x / W * 2 * math.pi
        return base_y + amp * math.sin(u * freq + phase) + amp * 0.35 * math.sin(u * 3.1 + phase * 2)

    bottoms = [(x, cy(x) + random.uniform(-6, 6)) for x in xs]
    tops = [(x, y - height * random.uniform(0.55, 1.0)) for x, y in bottoms]
    crowns = [(x, y - height * random.uniform(0.5, 1.1)) for x, y in tops]
    for i in range(n):
        b0, b1, t0, t1 = bottoms[i], bottoms[i + 1], tops[i], tops[i + 1]
        c0, c1 = crowns[i], crowns[i + 1]
        o = random.uniform(op_lo, op_hi)
        parts.append(poly((b0, b1, t1), low, f' opacity="{o:.2f}"'))
        parts.append(poly((b0, t1, t0), mix(low, high, 0.5), f' opacity="{o * 0.8:.2f}"'))
        parts.append(poly((t0, t1, c1), high, f' opacity="{o * 0.35:.2f}"'))
        parts.append(poly((t0, c1, c0), high, f' opacity="{o * 0.25:.2f}"'))
    return parts


out.append('<g class="au au2">' + "".join(
    ribbon(175, 35, 2.2, 55, "#8b7cf0", "#6f8ff0", 0.10, 0.20, freq=0.9)) + "</g>")
out.append('<g class="au au1">' + "".join(
    ribbon(255, 55, 0.4, 85, "#4fe0a0", "#3cc8c8", 0.22, 0.42)) + "</g>")

# ---------- moon ----------
for r, op in ((110, 0.04), (80, 0.06), (60, 0.08)):
    pts = [(mx + r * math.cos(a), my + r * math.sin(a)) for a in [i * 2 * math.pi / 16 for i in range(16)]]
    out.append(poly(pts, "#c9d6ff", f' opacity="{op}"'))
n = 14
rim = [(mx + mr * random.uniform(0.97, 1.0) * math.cos(i * 2 * math.pi / n),
        my + mr * random.uniform(0.97, 1.0) * math.sin(i * 2 * math.pi / n)) for i in range(n)]
core = (mx + 6, my - 6)
moon_cols = ["#f6f1dc", "#ece5c9", "#fbf8ea", "#e4dcbf"]
for i in range(n):
    a, b = rim[i], rim[(i + 1) % n]
    ang = math.atan2((a[1] + b[1]) / 2 - my, (a[0] + b[0]) / 2 - mx)
    lit = 0.5 + 0.5 * math.cos(ang + math.pi / 4)       # lit toward the upper right
    col = mix("#d9d0b0", "#fbf8ea", lit)
    out.append(poly((core, a, b), shade(col, random.uniform(0.98, 1.02))))
for (cx, cy, r) in ((mx - 14, my + 8, 8), (mx + 12, my + 16, 5), (mx - 4, my - 18, 4)):
    pts = [(cx + r * math.cos(i * 2 * math.pi / 6), cy + r * math.sin(i * 2 * math.pi / 6)) for i in range(6)]
    out.append(poly(pts, "#d6cdac", ' opacity="0.7"'))


# ---------- mountains ----------
def mountain(x, h, wl, wr, lit, dark, snow=None, snow_frac=0.24):
    base = HZ + 3
    apex = (x, HZ - h)
    L, R = (x - wl, base), (x + wr, base)
    split = (x + random.uniform(-0.15, 0.25) * min(wl, wr), base)
    parts = [poly((L, apex, split), dark), poly((split, apex, R), lit)]
    # a second facet on each face so it reads as low-poly, not flat
    mL = ((L[0] + apex[0]) / 2 + random.uniform(-10, 10), (L[1] + apex[1]) / 2)
    mR = ((R[0] + apex[0]) / 2 + random.uniform(-10, 10), (R[1] + apex[1]) / 2)
    parts.append(poly((L, mL, split), shade(dark, 0.9)))
    parts.append(poly((split, mR, R), shade(lit, 0.92)))
    if snow:
        s_lit, s_dark = snow
        f = snow_frac

        def along(p, q, t):
            return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)

        pl, pr, pm = along(apex, L, f), along(apex, R, f), along(apex, split, f * 1.15)
        jl = along(pl, pm, 0.5)
        jl = (jl[0], jl[1] - h * 0.05)
        jr = along(pm, pr, 0.5)
        jr = (jr[0], jr[1] - h * 0.04)
        parts.append(poly((apex, pl, jl, pm), s_dark))
        parts.append(poly((apex, pm, jr, pr), s_lit))
    return parts


def tree(x, h, lit, dark):
    parts, w = [], h * 0.42
    for k in range(3):
        top = HZ - h + k * h * 0.28
        bot = top + h * 0.45
        ww = w * (0.55 + k * 0.25)
        parts.append(poly(((x - ww, bot), (x, top), (x, bot)), dark))
        parts.append(poly(((x, bot), (x, top), (x + ww, bot)), lit))
    return parts


land = []
back = [(60, 150, 200, 190), (300, 215, 230, 210), (560, 165, 200, 230), (800, 240, 250, 240),
        (1020, 180, 210, 190), (1250, 225, 240, 250), (1450, 160, 200, 200)]
for x, h, wl, wr in back:
    land += mountain(x, h, wl, wr, "#2b3f72", "#1b2a50", snow=("#c9d6ee", "#8798bd"))
front = [(-20, 95, 160, 170), (190, 125, 170, 190), (430, 80, 160, 170), (660, 115, 190, 180),
         (900, 90, 170, 180), (1130, 130, 190, 200), (1360, 100, 180, 200)]
for x, h, wl, wr in front:
    land += mountain(x, h, wl, wr, "#18264a", "#111c38", snow=("#9fb0d2", "#66779e"), snow_frac=0.16)
# shoreline trees: clusters at the edges, a few scattered
xs = [random.uniform(0, 300) for _ in range(14)] + [random.uniform(1180, 1440) for _ in range(12)] + \
     [random.uniform(320, 1160) for _ in range(9)]
for x in sorted(xs, key=lambda _: random.random()):
    land += tree(x, random.uniform(28, 72), "#0d1932", "#070e1f")
land.append(poly(((0, HZ), (W, HZ), (W, HZ + 5), (0, HZ + 5)), "#0b1630"))
out.append("<g>" + "".join(land) + "</g>")

# ---------- lake ----------
lake = []
for t in tri_grid(0, HZ + 4, W, H, 12, 5, 0.35):
    cx, cy = centroid(t)
    k = (cy - HZ) / (H - HZ)
    col = mix("#13214a", PAGE_BG, min(1, k * 1.25))
    lake.append(poly(t, shade(col, 1 + random.uniform(-0.04, 0.04) * (1 - k))))
out.append("<g>" + "".join(lake) + "</g>")
# reflection of the land
out.append(f'<g opacity="0.28" transform="translate(0,{2 * HZ + 6}) scale(1,-1)">' + "".join(land) + "</g>")
# moonlight on the water
out.append(poly(((mx - 70, HZ + 4), (mx + 70, HZ + 4), (mx + 18, H), (mx - 18, H)), "#e8e2c8", ' opacity="0.04"'))
bars = []
y = HZ + 9
while y < H - 8:
    k = (y - HZ) / (H - HZ)
    span = 110 * (1 - k * 0.75)
    for _ in range(random.choice((1, 1, 2, 2, 3))):
        w = random.uniform(10, 46) * (1 - k * 0.6)
        x = mx + random.uniform(-span / 2, span / 2)
        th = random.uniform(1.6, 2.8)
        op = (0.7 * (1 - k) + 0.08) * random.uniform(0.6, 1)
        bars.append(poly(((x - w / 2, y), (x + w / 2, y), (x + w / 2 - 3, y + th), (x - w / 2 + 3, y + th)),
                         "#f4efd9", f' opacity="{op:.2f}" class="sh" style="animation-delay:{random.uniform(0, 3):.1f}s"'))
    y += random.uniform(7, 13) * (1 + k * 0.6)
out.append("<g>" + "".join(bars) + "</g>")

style = """<style>
.au1{animation:au 16s ease-in-out infinite alternate}
.au2{animation:au 22s ease-in-out infinite alternate-reverse}
@keyframes au{from{opacity:.7;transform:translateX(-24px)}to{opacity:1;transform:translateX(24px)}}
.tw{animation:tw 3.5s ease-in-out infinite alternate}
@keyframes tw{to{opacity:.15}}
.sh{transform-box:fill-box;transform-origin:center;animation:sh 2.8s ease-in-out infinite alternate}
@keyframes sh{from{transform:scaleX(.8)}to{transform:scaleX(1.12)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>"""

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
       f'preserveAspectRatio="xMaxYMid slice" shape-rendering="geometricPrecision">'
       + style + "".join(out) + "</svg>")
with open("scene.svg", "w") as f:
    f.write(svg)
print(f"wrote scene.svg ({len(svg) // 1024} KB)")
