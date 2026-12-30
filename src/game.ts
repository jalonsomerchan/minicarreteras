import { lines } from "./rules";
export const modes = [
  "Clásico",
  "Infinito",
  "Experto",
  "Creativo",
  "Reto diario",
  "Reto semanal",
  "Reto de ciudad",
];
export const tools = [
  "Carretera",
  "Puente",
  "Túnel",
  "Semáforo",
  "Rotonda",
  "Autopista",
  "Borrar",
];
export const x = (n: number) => n % 32,
  y = (n: number) => Math.floor(n / 32);
export const dist = (a: number, b: number) =>
  Math.hypot(x(a) - x(b), y(a) - y(b));
export function line(a: number, b: number) {
  const dx = x(b) - x(a),
    dy = y(b) - y(a),
    l = Math.max(1, Math.abs(dx), Math.abs(dy));
  return Array.from(
    { length: l + 1 },
    (_, i) => a + Math.round((dx * i) / l) + 32 * Math.round((dy * i) / l),
  );
}
type Site = {
  n: number;
  c: number;
  home: boolean;
  q: number;
  heat: number;
  big: boolean;
  station?: boolean;
  angle?: number;
};
type Car = {
  h: number;
  d: number;
  path: number[];
  back: number[];
  p: number;
  t: number;
  v: number;
  returning: boolean;
};
type Edge = {
  a: number;
  b: number;
  k: number;
  time: number;
  dead: boolean;
  id: number;
};
export function start(city: number, mode: number, tiles: number[], seed = 1) {
  const g = {
    guide: false,
    city,
    mode,
    seed,
    tiles,
    tick: 0,
    week: 1,
    score: 0,
    over: -1,
    reward: false,
    stock: [mode === 6 ? 16 : 32, 2, 1, 2, 1, 1],
    sites: [] as Site[],
    cars: [] as Car[],
    edges: [] as Edge[],
    lights: {} as Record<number, number>,
    serial: 0,
    revision: 0,
    rate: 1,
    level: 0,
    last: 0,
    growthVersion: 2,
  };
  const red = spawn(g, true, 0, 332);
  spawn(g, false, 0, 307, red ? [red.n] : []);
  const blue = spawn(g, true, 1, 211);
  spawn(g, false, 1, 205, blue ? [blue.n] : []);
  return g;
}
export type Game = ReturnType<typeof start>;
export const inside = (g: Game, n: number) =>
  n >= 0 &&
  n < 640 &&
  (g.mode === 3 ||
    (Math.abs(x(n) - 15.5) < 9 + g.level * 2 &&
      Math.abs(y(n) - 9.5) < 6 + g.level));
// Shortest buildable land distances, independent of the player's roads. New
// colours must not start on an isolated island or with impossibly long commutes.
// A diagonal road still costs sqrt(2), like the actual movement simulation.
function landDistances(g: Game, anchors: number[]) {
  const distances = new Map(anchors.map((n) => [n, 0]));
  const open = new Set(anchors);
  const blockers = new Set(g.sites.map((s) => s.n));
  while (open.size) {
    let a = -1, best = Infinity;
    for (const n of open) if (distances.get(n)! < best) {
      best = distances.get(n)!;
      a = n;
    }
    open.delete(a);
    for (const delta of [-33, -32, -31, -1, 1, 31, 32, 33]) {
      const b = a + delta;
      const length = dist(a, b);
      if (!inside(g, b) || g.tiles[b] || length > 1.5) continue;
      const next = best + length;
      if (next >= (distances.get(b) ?? Infinity)) continue;
      distances.set(b, next);
      // A building may be an endpoint, never a through road.
      if (!blockers.has(b)) open.add(b);
    }
  }
  return distances;
}
export function spawn(g: Game, home: boolean, c: number, target?: number, anchors: number[] = []) {
  let possible = g.tiles.flatMap((t, n) =>
    !t &&
    inside(g, n) &&
    !g.edges.some((e) => e.a === n || e.b === n) &&
    g.sites.every((s) => dist(s.n, n) > 1.8) &&
    [1, -1, 32, -32].some((d) => g.tiles[n + d] === 0 && dist(n, n + d) === 1)
      ? [n]
      : [],
  );
  if (anchors.length) {
    const distances = landDistances(g, anchors);
    const reachable = possible.filter((n) => distances.has(n));
    // Leave room for gradual growth. Prefer a short but meaningful first route
    // (up to 8.5 road-length units), relaxing the bound only when space runs out.
    const limit = 8.5 + Math.min(7, Math.max(0, g.week - 4));
    const nearby = reachable.filter((n) => distances.get(n)! <= limit);
    const nearest = Math.min(...reachable.map((n) => distances.get(n)!));
    possible = nearby.length ? nearby : reachable.filter((n) => distances.get(n)! <= nearest + 2);
  }
  if (!possible.length) return;
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  const n =
    target === undefined
      ? possible[g.seed % possible.length]
      : possible.sort((a, b) => dist(a, target) - dist(b, target))[0];
  const site: Site = { n, c, home, q: home ? 0 : 1, heat: 0, big: false };
  g.sites.push(site);
  return site;
}
// Give existing colours additional supply before raising demand. Use terrain
// and building layout rather than current queue/score, so disconnecting a
// destination never earns a reward and the same seed remains reproducible.
function reinforce(g: Game) {
  const destinations = g.sites.filter((s) => !s.home);
  const needs = [...new Set(destinations.map((s) => s.c))].map((c) => {
    const homes = g.sites.filter((s) => s.home && s.c === c);
    const distances = homes.length ? landDistances(g, homes.map((h) => h.n)) : new Map<number, number>();
    const local = destinations.filter((d) => d.c === c).map((d) => ({
      d,
      load: (d.big ? 1.65 : d.station ? 1.4 : 1) * Math.max(1, (distances.get(d.n) ?? 14) / 7),
    })).sort((a, b) => b.load - a.load);
    return { c, anchor: local[0].d.n, load: local.reduce((sum, d) => sum + d.load, 0) / Math.max(0.5, homes.length) };
  }).sort((a, b) => b.load - a.load || a.c - b.c);
  for (const need of needs) if (spawn(g, true, need.c, undefined, [need.anchor])) break;
}
function grow(g: Game, c: number) {
  let homes = g.sites.filter((s) => s.home && s.c === c);
  if (!homes.length) {
    const home = spawn(g, true, c);
    if (!home) return;
    homes = [home];
  }
  // If a new house has no destination on its island, place a destination near
  // it; otherwise choose a reachable site close to matching supply.
  const anchors = homes.map((h) => h.n);
  spawn(g, false, c, undefined, anchors);
}
export const edge = (g: Game, a: number, b: number) =>
  g.edges.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
function cost(g: Game) {
  const used = new Set<number>(),
    out = [0, 0, 0, Object.keys(g.lights).length, 0, 0],
    rings = new Set<number>();
  for (const e of g.edges) {
    if (e.k === 4) {
      rings.add(e.id);
      continue;
    }
    if (e.k === 5) out[5]++;
    for (const n of [e.a, e.b])
      if (!g.sites.some((s) => s.n === n)) used.add(n);
  }
  out[0] = used.size;
  out[4] = rings.size;
  for (const n of used) {
    const t = g.tiles[n];
    if (!t) continue;
    out[t]++;
    const stack = [n];
    used.delete(n);
    while (stack.length) {
      const a = stack.pop();
      for (const e of g.edges)
        if (e.a === a || e.b === a) {
          const b = e.a === a ? e.b : e.a;
          if (g.tiles[b] === t && used.delete(b)) stack.push(b);
        }
    }
  }
  return out;
}
function refund(g: Game) {
  const before = cost(g);
  g.revision++;
  g.edges = g.edges.filter(
    (e) =>
      !e.dead ||
      g.cars.some((c) =>
        [c.path, c.back].some((p) =>
          p.some((a, i) => edge(g, a, p[i + 1]) === e),
        ),
      ),
  );
  const after = cost(g);
  g.stock = g.stock.map((s, i) => s + before[i] - after[i]);
}
export function build(g: Game, path: number[], k: number) {
  const n = path[0],
    end = path.at(-1)!;
  if (
    k !== 6 &&
    g.edges.some(
      (e) =>
        e.k === 4 && path.includes(g.edges.find((f) => f.id === e.id)!.a + 33),
    )
  )
    return false;
  if (!path.length || path.some((a) => !inside(g, a))) return false;
  const editable = (t: number) => g.mode !== 2 || g.tick - t < 160;
  if (k === 6) {
    for (const a of path) {
      if (a in g.lights && editable(g.lights[a])) {
        delete g.lights[a];
        g.stock[3]++;
        continue;
      }
      for (const e of g.edges)
        if ((e.a === a || e.b === a) && editable(e.time))
          for (const f of g.edges)
            if (e === f || (e.k === 4 && e.id === f.id)) f.dead = true;
    }
    refund(g);
    return true;
  }
  if (k === 3) {
    if (
      n in g.lights ||
      (g.stock[k] < 1 && g.mode !== 3) ||
      g.edges.filter((e) => !e.dead && (e.a === n || e.b === n)).length < 3
    )
      return false;
    g.lights[n] = g.tick;
    g.stock[k]--;
    return true;
  }
  if (k === 4) {
    path = [-33, -32, -31, 1, 33, 32, 31, -1, -33].map((d) => n + d);
    if (
      [...path, n].some(
        (a) =>
          dist(a, n) > 1.5 ||
          !inside(g, a) ||
          g.tiles[a] ||
          g.sites.some((s) => s.n === a) ||
          g.edges.some((e) => e.a === a || e.b === a),
      )
    )
      return false;
  }
  if (k === 5) {
    if (dist(n, end) < 3 || line(n, end).some((a) => g.tiles[a] === 2))
      return false;
    for (let j = 0; j <= 96; j++) {
      const t = j / 96,
        col = Math.round(x(n) + (x(end) - x(n)) * t),
        row = Math.round(y(n) + (y(end) - y(n)) * t - 4 * t * (1 - t));
      if (row < 0 || g.tiles[col + row * 32] === 2) return false;
    }
    path = [n, end];
  }
  if (
    path.length < 2 ||
    path.some(
      (a, i) =>
        (g.tiles[a] && g.tiles[a] !== k) ||
        (i > 0 && i < path.length - 1 && g.sites.some((s) => s.n === a)),
    )
  )
    return false;
  if (path.some((a, i) => i && edge(g, path[i - 1], a)?.dead)) return false;
  const before = cost(g),
    len = g.edges.length,
    id = ++g.serial;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    if (a !== b && !edge(g, a, b))
      g.edges.push({ a, b, k, time: g.tick, dead: false, id });
  }
  const after = cost(g),
    stock = g.stock.map((s, i) => s + before[i] - after[i]);
  if (g.mode !== 3 && stock.some((s) => s < 0)) {
    g.edges.length = len;
    return false;
  }
  g.stock = stock;
  g.revision++;
  return true;
}
type Graph = {
  version: number;
  adj: Map<number, Edge[]>;
  paths: Map<number, number[]>;
};
const graphs = new WeakMap<Game, Graph>();
export function route(g: Game, a: number, b: number) {
  let graph = graphs.get(g);
  if (!graph || graph.version !== g.revision) {
    graph = { version: g.revision, adj: new Map(), paths: new Map() };
    for (const e of g.edges)
      if (!e.dead) {
        for (const n of [e.a, e.b]) {
          const list = graph.adj.get(n) ?? [];
          list.push(e);
          graph.adj.set(n, list);
        }
      }
    graphs.set(g, graph);
  }
  const id = a * 640 + b;
  const cached = graph.paths.get(id);
  if (cached) return cached;
  const path = search(g, a, b, graph.adj);
  graph.paths.set(id, path);
  return path;
}
function search(g: Game, a: number, b: number, adj: Graph["adj"]) {
  const costs = new Map([[a, 0]]),
    prev = new Map<number, number>(),
    open = new Set([a]);
  while (open.size) {
    let u = -1,
      best = Infinity;
    for (const v of open)
      if (costs.get(v)! < best) {
        best = costs.get(v)!;
        u = v;
      }
    if (u === b) {
      const p = [u];
      while (u !== a) {
        u = prev.get(u)!;
        p.unshift(u);
      }
      return p;
    }
    open.delete(u);
    for (const e of adj.get(u) ?? []) {
      if (e.dead || (e.a !== u && (e.b !== u || e.k === 4))) continue;
      const v = e.a === u ? e.b : e.a,
        d = best + dist(u, v) / (e.k === 5 ? 2.5 : 1);
      if (
        d >= (costs.get(v) ?? Infinity) ||
        (v !== b && g.sites.some((s) => s.n === v))
      )
        continue;
      prev.set(v, u);
      costs.set(v, d);
      open.add(v);
    }
  }
  return [];
}
function roadLength(g: Game, path: number[]) {
  let length = 0;
  const adj = graphs.get(g)?.adj;
  for (let i = 1; i < path.length; i++) {
    const e = adj?.get(path[i - 1])?.find((e) => e.a === path[i] || e.b === path[i]);
    length += dist(path[i - 1], path[i]) / (e?.k === 5 ? 2.5 : 1);
  }
  return length;
}
export const capacity = (big: boolean) => (big ? 9 : 5);
export const day = (g: Game) => Math.floor(g.tick / 200) % 7;
export const rush = (g: Game) =>
  Math.floor(g.tick / 200) % Math.min(5, g.level + 2);
export function step(g: Game) {
  if (g.over >= 0 || g.reward) return;
  const t = ++g.tick;
  // Old saves keep every existing building and road. If their first supply
  // event already passed, introduce the missing reinforcement once on resume.
  if (g.growthVersion !== 2) {
    g.growthVersion = 2;
    if (t > 700 && g.rate && t % (700 / g.rate) !== 0) reinforce(g);
  }
  if (t % 1400 === 0) {
    g.week++;
    g.reward = g.mode !== 3;
    if (g.mode !== 1 || g.score - g.last >= 8) {
      g.level++;
      g.last = g.score;
    }
    const service = lines[g.city];
    if (service && g.level === 1 && !g.sites.some((s) => s.station)) {
      const station = spawn(g, false, 0, service.nodes[1]);
      if (station) {
        station.station = true;
        // A station introduces three requests per service. Provide its own
        // nearby house to avoid doubling demand on an already busy red fleet.
        spawn(g, true, 0, undefined, [station.n]);
      }
    }
    const d = g.sites.find((s) => !s.home && !s.big);
    if (d && g.week % 2 === 0) d.big = true;
  }
  if (
    g.rate &&
    t % (700 / g.rate) === 0 &&
    (g.mode !== 1 ||
      g.score - g.last >= 4 ||
      (t % 1400 === 0 && g.level === g.week - 1))
  ) {
    const c = (2 + Math.floor((t * g.rate - 1) / 1400)) % 5;
    if ((t * g.rate) % 1400) reinforce(g);
    else grow(g, c);
  }
  for (const s of g.sites)
    if (!s.home) {
      const period = Math.max(
        32,
        Math.round(
          (s.big ? 100 : 156) /
            (1 +
              g.week * 0.055 +
              (rush(g) === s.c ? 0.48 : 0) +
              (g.mode >= 4 ? 0.25 : 0)),
        ),
      );
      if (
        s.station
          ? t % (lines[g.city]?.type === "rail" ? 280 : 360) === 0
          : t % period === 0
      )
        s.q = Math.min(15, s.q + (s.station ? 3 : 1));
      s.heat = Math.max(0, s.heat + (s.q >= capacity(s.big) ? 1 : -2));
      if (s.heat >= 500 && ![1, 3].includes(g.mode)) {
        g.over = s.n;
        return;
      }
      if (
        t % 10 ||
        s.q <= g.cars.filter((c) => c.d === s.n && !c.returning).length
      )
        continue;
      const homes = g.sites
        .filter(
          (h) =>
            h.home &&
            h.c === s.c &&
            g.cars.filter((c) => c.h === h.n).length < 2,
        )
        .map((h) => ({ h, path: route(g, h.n, s.n), back: route(g, s.n, h.n) }))
        .filter(({ path, back }) => path.length && back.length)
        .sort((a, b) => roadLength(g, a.path) + roadLength(g, a.back) - roadLength(g, b.path) - roadLength(g, b.back));
      const nearest = homes[0];
      if (nearest) g.cars.push({
        h: nearest.h.n,
        d: s.n,
        path: nearest.path,
        back: nearest.back,
        p: 0,
        t: 0,
        v: 0,
        returning: false,
      });
    }
  const occupied = new Set<number>();
  const lanes = new Map<number, Car[]>();
  for (const c of g.cars) {
    const id = c.path[c.p] * 640 + c.path[c.p + 1];
    const queue = lanes.get(id) ?? [];
    queue.push(c);
    lanes.set(id, queue);
  }
  // El primero de la cola tiene prioridad. Un coche parado detrás no reserva el cruce.
  const remaining = (c: Car) => (1 - c.t) * dist(c.path[c.p], c.path[c.p + 1]);
  const approaching = [...g.cars].sort((a,b) => remaining(a) - remaining(b));
  for (const c of approaching) {
    const a = c.path[c.p],
      b = c.path[c.p + 1],
      l = dist(a, b),
      fast = edge(g, a, b)?.k === 5;
    const stop =
      (b in g.lights && Math.floor(t / 48) % 2 !== Number(x(a) === x(b))) ||
      occupied.has(b);
    const ahead = lanes
      .get(a * 640 + b)!
      .some(
        (o) =>
          o !== c &&
          o.path[o.p] === a &&
          o.path[o.p + 1] === b &&
          o.t > c.t &&
          (o.t - c.t) * l < 0.46,
      );
    const curve = c.p > 0 && a - c.path[c.p - 1] !== b - a;
    c.v =
      ahead || (stop && (1 - c.t) * l < 0.52)
        ? 0
        : Math.min(
            c.v + 0.012,
            fast ? 0.21 : curve || b in g.lights ? 0.055 : 0.085,
          );
    c.t += c.v / l;
    if ((1 - c.t) * l < 0.54 && !stop && !ahead) occupied.add(b);
    if (c.t < 1) continue;
    c.p++;
    c.t = 0;
    if (c.p < c.path.length - 1 && g.edges.some((e) => e.dead)) {
      const reroute = route(g, b, c.returning ? c.h : c.d);
      if (reroute.length) {
        c.path = reroute;
        c.p = 0;
      }
    }
    if (c.p === c.path.length - 1) {
      if (c.returning) g.cars.splice(g.cars.indexOf(c), 1);
      else {
        g.score++;
        g.sites.find((s) => s.n === c.d)!.q--;
        c.path = route(g, c.d, c.h);
        if (!c.path.length) c.path = c.back;
        c.p = 0;
        c.returning = true;
      }
      if (g.edges.some((e) => e.dead)) refund(g);
    }
  }
}
