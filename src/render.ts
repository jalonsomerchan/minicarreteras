import { lines } from "./rules";
import { terrain, themes } from "./maps";
import { x, y, edge, inside, type Game } from "./game";
export const colors = ["#fa5351", "#3387ed", "#ffb720", "#9664de", "#05ac94"];
export const accessible = [
  "#d55e00",
  "#0072b2",
  "#f5ce32",
  "#cc79a7",
  "#009e73",
];
const routes = [
  "M-4 6H8Q9 6 9 7V11Q9 12 10 12H16Q17 12 17 11V5Q17 4 18 4H24Q25 4 25 3V-2",
  "M5 -3V5Q5 6 6 6H12Q13 6 13 5V-2",
  "M9 9H5M13 12V17Q13 18 14 18H20Q21 18 21 17V10Q21 9 22 9H36",
  "M17 8H13M21 4V8Q21 9 20 9H17M25 9V14Q25 15 26 15H35M29 15V22",
  "M28 9V5H31M21 14H18M9 6V4H7M13 12V10H11M25 12H28M21 16H23",
];
const buildings = [
  [7, 4, 0],
  [5, 9, 1],
  [11, 10, 2],
  [13, 8, 2],
  [18, 14, 0],
  [23, 16, 1],
  [28, 12, 2],
  [31, 5, 0],
  [5, 3, 1],
  [13, 3, 0],
  [21, 6, 1],
  [17, 6, 0],
  [29, 17, 0],
  [29, 7, 2],
  [9, 9, 0, 1],
  [13, 6, 1, 1],
  [17, 12, 2, 1],
  [21, 9, 0, 1],
  [25, 4, 2, 1],
  [29, 15, 1, 1],
];
export function painter(
  canvas: HTMLCanvasElement,
  g: Game,
  menu: boolean,
  theme: number,
) {
  const ctx = canvas.getContext("2d")!,
    { water, stream, peaks } = terrain(g.city),
    night = theme === 1,
    pal = theme === 2 ? accessible : colors;
  const cache = document.createElement("canvas"),
    c = cache.getContext("2d")!;
  let portrait = false,
    W = 0,
    H = 0,
    S = 1,
    X = 0,
    Y = 0,
    key = "";
  function box(
    a: CanvasRenderingContext2D,
    l: number,
    t: number,
    w: number,
    h: number,
    r: number,
    f: string,
  ) {
    a.fillStyle = f;
    a.beginPath();
    a.roundRect(l, t, w, h, r);
    a.fill();
  }
  function dot(
    a: CanvasRenderingContext2D,
    l: number,
    t: number,
    r: number,
    f: string,
  ) {
    a.fillStyle = f;
    a.beginPath();
    a.arc(l, t, r, 0, 7);
    a.fill();
  }
  function stroke(
    a: CanvasRenderingContext2D,
    p: Path2D,
    w: number,
    f: string,
  ) {
    a.lineWidth = w;
    a.strokeStyle = f;
    a.stroke(p);
  }
  const hd = "#27354a",
    road = night ? "#647186" : "#687885";
  function base() {
    if (portrait) c.setTransform(0, S, -S, 0, X, Y);
    else c.setTransform(S, 0, 0, S, X, Y);
    c.lineJoin = c.lineCap = "round";
    c.fillStyle = night ? "#223c40" : themes[g.city % 5];
    c.fillRect(-100, -100, 232, 220);
    let seed = 348 + g.city;
    const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    for (let i = 0; i < 95; i++) {
      const a = rand() * 50 - 9,
        b = rand() * 34 - 7;
      for (let j = 0; j < 6; j++)
        dot(
          c,
          a + rand() * 3,
          b + rand() * 2,
          0.45 + rand() * 1.7,
          night ? "#254447" : "#75bd7212",
        );
    }
    const sea = night ? "#205273" : "#75cbea";
    stroke(c, water, 0.45, "#f8eab9");
    stroke(c, stream, 1.31, night ? "#426367" : "#e2edbc");
    c.fillStyle = sea;
    c.fill(water, "evenodd");
    stroke(c, stream, 1.05, sea);
    c.save();
    c.clip(water, "evenodd");
    stroke(c, water, 0.24, "#ffffff55");
    for (let i = 0; i < 850; i++)
      box(
        c,
        rand() * 52 - 10,
        rand() * 32 - 6,
        0.15 + rand() * 0.65,
        0.05,
        0.025,
        "#ffffff52",
      );
    c.restore();
    for (const [a, b] of peaks) {
      for (let j = 0; j < 3; j++) {
        c.save();
        c.translate(a + j - 1, b + (j % 2 ? -0.6 : 0.3));
        c.scale(1.25, 1.25);
        for (const [d, f] of [
          ["M-1 1L0 -1L1 1Z", "#8aafa0"],
          ["M0 -1L1 1H0Z", "#679687"],
          ["M-.42 -.16L0 -1L.42 -.16L.1 -.32L-.1 -.15L-.24 -.3Z", "#fafcf4"],
        ]) {
          c.fillStyle = f;
          c.fill(new Path2D(d));
        }
        c.restore();
      }
    }
    for (let i = 0; i < 175; i++) {
      const a = rand() * 42 - 5,
        b = rand() * 26 - 3;
      for (let j = 0; j < 1 + rand() * 7; j++) {
        const u = a + rand() * 2,
          v = b + rand() * 1.7,
          r = 0.09 + rand() * 0.22;
        const px = portrait ? X - v * S : X + u * S,
          py = portrait ? Y + u * S : Y + v * S;
        if (
          c.isPointInPath(water, px, py, "evenodd") ||
          c.isPointInStroke(stream, px, py) ||
          (menu && buildings.some(([l, t]) => Math.hypot(l - u, t - v) < 1.25))
        )
          continue;
        dot(c, u + 0.05, v + 0.09, r, "#194d432b");
        dot(
          c,
          u,
          v,
          r,
          night
            ? "#256552"
            : ["#68b77b", "#4ca978", "#86c478", "#56b581"][i % 4],
        );
        dot(c, u - 0.04, v - 0.05, r * 0.72, "#e1ffad26");
      }
    }
    if (!menu) {
      c.beginPath();
      c.rect(-60, -60, 150, 150);
      for (let n = 0; n < 640; n++) if (inside(g, n)) c.rect(x(n), y(n), 1, 1);
      c.fillStyle = "#192e4652";
      c.fill("evenodd");
    }
    const service = lines[g.city];
    if (service) {
      const track = new Path2D();
      for (const n of service.nodes) track.lineTo(x(n) + 0.5, y(n) + 0.5);
      if (service.type === "rail") stroke(c, track, 0.18, hd);
      c.setLineDash([0.18, 0.19]);
      stroke(c, track, 0.1, "white");
      c.setLineDash([]);
    }
    const paths = new Path2D(),
      dead = new Path2D(),
      bridges = new Path2D();
    if (menu) routes.forEach((d) => paths.addPath(new Path2D(d)));
    else
      for (const { a, b, dead: f, k } of g.edges) {
        if (k === 5) continue;
        const p = new Path2D();
        p.moveTo(x(a) + 0.5, y(a) + 0.5);
        p.lineTo(x(b) + 0.5, y(b) + 0.5);
        if (g.tiles[a] || g.tiles[b]) bridges.addPath(p);
        (f ? dead : paths).addPath(p);
      }
    c.save();
    c.translate(0, 0.09);
    stroke(c, paths, 0.73, "#1935423d");
    c.restore();
    stroke(c, bridges, 0.94, hd);
    stroke(c, paths, 0.72, "#fffdf1");
    stroke(c, paths, 0.6, road);
    c.setLineDash([0.16, 0.2]);
    stroke(c, paths, 0.038, "#ffffffb5");
    c.setLineDash([]);
    stroke(c, dead, 0.58, "#68788577");
  }
  function building(
    a: number,
    b: number,
    i: number,
    d: boolean,
    q = 0,
    heat = 0,
    big = false,
    angle = 0,
  ) {
    const f = pal[i];
    ctx.save();
    ctx.translate(a, b);
    if (portrait) ctx.rotate(-Math.PI / 2);
    ctx.rotate((angle * Math.PI) / 2);
    if (menu) ctx.scale(1.28, 1.28);
    if (d) {
      const r = big ? 0.58 : 0.19;
      box(ctx, -0.84, -0.71, 1.68, 1.72, 0.28, "#17314c36");
      box(ctx, -0.84, -0.86, 1.68, 1.72, 0.28, "#fffdf3");
      box(ctx, -0.75, -0.77, 1.5, 1.54, 0.21, road);
      box(ctx, -0.64, -0.54, 1.28, 1.22, r, "#27354a77");
      box(ctx, -0.64, -0.67, 1.28, 1.22, r, f);
      box(ctx, -0.54, -0.58, 1.08, 0.12, 0.06, "#ffffff40");
      if (menu || q) {
        ctx.fillStyle = "white";
        ctx.fill(
          new Path2D(
            "M0 .34Q-.32 -.01 -.32 -.18A.32 .32 0 1 1 .32 -.18Q.32 0 0 .34",
          ),
        );
        dot(ctx, 0, -0.18, 0.135, f);
      }
      if (!menu) {
        for (let j = 0; j < Math.min(q, 9); j++)
          dot(
            ctx,
            ((j % 5) - 2) * 0.23,
            0.46 + Math.floor(j / 5) * 0.2,
            0.085,
            "white",
          );
        if (heat) {
          dot(ctx, 0.65, -0.75, 0.48, hd);
          ctx.beginPath();
          ctx.arc(
            0.65,
            -0.75,
            0.41,
            -1.57,
            -1.57 + 6.28 * Math.min(1, heat / 500),
          );
          ctx.lineWidth = 0.11;
          ctx.strokeStyle = "#ff5343";
          ctx.stroke();
          ctx.fillStyle = "white";
          ctx.font = "bold .55px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("!", 0.65, -0.55);
        }
      }
    } else {
      box(ctx, -0.45, -0.33, 0.94, 0.94, 0.14, "#2037483d");
      box(ctx, -0.47, -0.47, 0.94, 0.94, 0.14, "#fffef7");
      box(ctx, -0.4, -0.4, 0.8, 0.8, 0.09, f);
      ctx.fillStyle = "white";
      ctx.fill(
        new Path2D(
          "M-.27 -.02L0 -.26L.27 -.02H.2V.21H.055V.04H-.055V.21H-.2V-.02Z",
        ),
      );
    }
    ctx.restore();
  }
  function car(a: number, b: number, r: number, i: number) {
    ctx.save();
    ctx.translate(a, b);
    ctx.rotate(r);
    ctx.translate(0, 0.145);
    box(ctx, -0.2, -0.115, 0.42, 0.25, 0.075, "#23334880");
    box(ctx, -0.2, -0.13, 0.4, 0.22, 0.07, pal[i]);
    box(ctx, 0.025, -0.11, 0.075, 0.18, 0.025, "#fffefa");
    box(ctx, -0.15, -0.11, 0.04, 0.18, 0.02, hd);
    ctx.restore();
  }
  return {
    point: (u: number, v: number) => {
      const a = ((u * W) / canvas.clientWidth - X) / S,
        b = ((v * H) / canvas.clientHeight - Y) / S;
      const col = Math.floor(portrait ? b : a),
        row = Math.floor(portrait ? -a : b);
      return col < 0 || col > 31 || row < 0 || row > 19 ? -1 : col + 32 * row;
    },
    draw(
      time: number,
      zoom = 1,
      dx = 0,
      dy = 0,
      path: number[] = [],
      dirty = false,
    ) {
      const ratio = Math.min(2, devicePixelRatio),
        w = Math.round(canvas.clientWidth * ratio),
        h = Math.round(canvas.clientHeight * ratio);
      const k = [w, h, zoom, dx, dy, g.level, g.mode, g.revision].join();
      if (key !== k || dirty) {
        key = k;
        if (W !== w || H !== h) {
          W = w;
          H = h;
          canvas.width = cache.width = W;
          canvas.height = cache.height = H;
        }
        portrait = !menu && H > W * 1.17;
        S = menu
          ? Math.max(W / 33, H / 21)
          : Math.min(
              (portrait ? H * 0.78 : W) /
                Math.min(33, g.mode === 3 ? 33 : 19 + 4 * g.level),
              (portrait ? W : H * 0.8) /
                Math.min(21, g.mode === 3 ? 21 : 13 + 2 * g.level),
            ) * zoom;
        X = W / 2 + S * (portrait ? 10 : -16) + dx * ratio;
        Y = H * (menu ? 0.46 : 0.49) - S * (portrait ? 16 : 10) + dy * ratio;
        base();
      }
      ctx.resetTransform();
      ctx.drawImage(cache, 0, 0);
      if (portrait) ctx.setTransform(0, S, -S, 0, X, Y);
      else ctx.setTransform(S, 0, 0, S, X, Y);
      if (menu) {
        for (const [a, b, i, d] of buildings) building(a, b, i, !!d);
        for (const [a, b, u, v, i] of [
          [5, 6, 8, 6, 0],
          [9, 7, 9, 8, 1],
          [10, 12, 12, 12, 0],
          [17, 10, 17, 7, 2],
          [21, 11, 21, 15, 0],
          [26, 9, 30, 9, 1],
          [19, 4, 23, 4, 0],
          [13, 5, 13, 1, 2],
          [25, 14, 25, 10, 2],
          [2, 6, 4, 6, 1],
          [15, 12, 16, 12, 1],
          [17, 17.99, 20, 17.99, 0],
        ]) {
          const t = (time / 3600 + a * 0.31) % 1;
          car(a + (u - a) * t, b + (v - b) * t, Math.atan2(v - b, u - a), i);
        }
        return;
      }
      if (path.length) {
        for (let n = 0; n < 640; n++)
          if (inside(g, n)) dot(ctx, x(n), y(n), 0.04, "#27354a66");
        for (const n of path)
          dot(ctx, x(n) + 0.5, y(n) + 0.5, 0.4, "#ffffffaa");
      }
      for (const s of g.sites) {
        building(
          x(s.n) + 0.5,
          y(s.n) + 0.5,
          s.c,
          !s.home,
          s.q,
          s.heat,
          s.big,
          s.angle,
        );
        if (s.station) {
          ctx.save();
          ctx.translate(x(s.n) + 0.5, y(s.n) + 0.5);
          if (portrait) ctx.rotate(-Math.PI / 2);
          box(ctx, -0.74, -1.16, 1.48, 0.5, 0.16, hd);
          ctx.font = "bold .32px sans-serif";
          ctx.fillStyle = "white";
          ctx.textAlign = "center";
          ctx.fillText(
            lines[g.city]?.type === "rail" ? "TREN" : "FERRI",
            0,
            -0.8,
          );
          ctx.restore();
        }
      }
      for (const n of Object.keys(g.lights).map(Number))
        dot(
          ctx,
          x(n) + 0.5,
          y(n) + 0.5,
          0.18,
          Math.floor(g.tick / 48) % 2 ? "red" : "lime",
        );
      for (const e of g.edges)
        if (e.k === 5) {
          const a = x(e.a) + 0.5,
            b = y(e.a) + 0.5,
            u = x(e.b) + 0.5,
            v = y(e.b) + 0.5,
            p = new Path2D();
          p.moveTo(a, b);
          p.quadraticCurveTo((a + u) / 2, (b + v) / 2 - 2, u, v);
          stroke(ctx, p, 0.83, "#23334855");
          stroke(ctx, p, 0.69, "white");
          stroke(ctx, p, 0.57, hd);
          dot(ctx, (a + u) / 2, (b + v) / 2 - 1, 0.38, "#226bdd");
          ctx.fillStyle = "white";
          ctx.textAlign = "center";
          ctx.font = "bold .44px sans-serif";
          ctx.save();
          ctx.translate((a + u) / 2, (b + v) / 2 - 1);
          if (portrait) ctx.rotate(-Math.PI / 2);
          ctx.fillText(String(e.id), 0, 0.15);
          ctx.restore();
        }
      for (const c of g.cars) {
        const a = c.path[c.p],
          b = c.path[c.p + 1],
          t = c.t,
          f = edge(g, a, b)?.k === 5;
        car(
          x(a) + 0.5 + (x(b) - x(a)) * t,
          y(a) + 0.5 + (y(b) - y(a)) * t - (f ? 4 * t * (1 - t) : 0),
          Math.atan2(y(b) - y(a), x(b) - x(a)),
          g.sites.find((s) => s.n === c.h)!.c,
        );
      }
    },
  };
}
