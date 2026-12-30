import { test, expect } from "vitest";
import { start, step, build, route, line, dist, inside, type Game } from "../src/game";
import { atlas } from "../src/maps";
import { mapTiles } from "./terrain-fixtures";

// A deterministic test player, not part of the actual game. Builds ordinary
// legal roads with the game's stock; does not increase vehicle speed/capacity,
// mutate the queues, remove a building or disable the defeat condition.
function landPath(g: Game, a: number, b: number) {
  const costs = new Map([[a, 0]]), prev = new Map<number, number>(), open = new Set([a]);
  while (open.size) {
    let u = -1, best = Infinity;
    for (const v of open) if (costs.get(v)! < best) { best = costs.get(v)!; u = v; }
    if (u === b) {
      const p = [u];
      while (u !== a) { u = prev.get(u)!; p.unshift(u); }
      return p;
    }
    open.delete(u);
    for (const delta of [-33, -32, -31, -1, 1, 31, 32, 33]) {
      const v = u + delta, length = dist(u, v);
      if (!inside(g,v) || length > 1.5 || g.tiles[v] || g.sites.some(s => s.n === v && v !== b)) continue;
      const cost = best + length + (g.edges.some(e => e.a === v || e.b === v) ? 0.1 : 0);
      if (cost >= (costs.get(v) ?? Infinity)) continue;
      costs.set(v, cost); prev.set(v, u); open.add(v);
    }
  }
  return [];
}
function connect(g: Game) {
  for (const d of g.sites.filter(s => !s.home)) for (const h of g.sites.filter(s => s.home && s.c === d.c)) {
    if (route(g, h.n, d.n).length) continue;
    const path = landPath(g, h.n, d.n);
    if (path.length) build(g,path,0);
  }
}
function progress(g: Game, until: number) {
  let count = g.sites.length;
  while (g.tick < until && g.over < 0) {
    step(g);
    if (g.reward) { g.reward = false; g.stock[0] += 26; }
    if (count !== g.sites.length) { count = g.sites.length; connect(g); }
  }
}
function legacyGame() {
  const g = start(0, 0, mapTiles(0), 1);
  // Reproduce existing saves before changing the opening layout: the original
  // blue home is at (19,6) and its destination is at (12,13). A valid 14-edge
  // orthogonal route used to lose at tick 1642 despite being connected.
  g.sites[3].n = 428;
  expect(build(g,line(332,307),0)).toBe(true);
  expect(build(g,[211,210,...line(210,434).slice(1),...line(434,428).slice(1)],0)).toBe(true);
  return g;
}
test.each([1,2,3,4,42,99,111])("Los Ángeles: semilla %i llega holgadamente a la semana 6", (seed) => {
  const g = start(0, 0, mapTiles(0), seed);
  connect(g); progress(g,7000);
  expect(g.week).toBe(6); expect(g.over).toBe(-1); expect(g.score).toBeGreaterThan(240);
});
test("la ruta azul de 14 tramos recibe una segunda casa antes de saturarse", () => {
  const g = legacyGame();
  progress(g,700);
  expect(g.sites.filter(s => s.home && s.c === 1)).toHaveLength(2);
  progress(g,5600);
  expect(g.week).toBe(5); expect(g.over).toBe(-1);
  expect(g.sites.find(s => s.n === 428)!.heat).toBe(0);
});
test("al reanudar una partida antigua no se mueve la red y se recupera el refuerzo una única vez", () => {
  const g = legacyGame();
  g.rate = 0;
  progress(g,1300);
  const old = JSON.parse(JSON.stringify(g)) as Game;
  delete (old as Partial<Game>).growthVersion;
  old.rate = 1;
  const sites = old.sites.map(s => s.n), edges = old.edges.map(e => [e.a,e.b]);
  step(old);
  expect(old.sites.map(s => s.n).slice(0,sites.length)).toEqual(sites);
  expect(old.edges.map(e => [e.a,e.b])).toEqual(edges);
  const count = old.sites.length;
  expect(count).toBe(sites.length+1);
  step(old); expect(old.sites).toHaveLength(count);
  connect(old); progress(old,4200);
  expect(old.week).toBe(4); expect(old.over).toBe(-1);
});
test.each(atlas.flatMap((city, i) => [1,42].map(seed=>[city[0],i,seed] as const)))("%s (%i), semilla %i: llega a semana 4", (_, city, seed) => {
  const g = start(city,0,mapTiles(city),seed);
  connect(g); progress(g,4200);
  expect(g.week).toBe(4); expect(g.over).toBe(-1);
  expect(g.sites.filter(s=>!s.home).every(d=>g.sites.some(h=>h.home&&h.c===d.c&&route(g,h.n,d.n).length))).toBe(true);
});
test.each([0,1,2,3,4,5,6])("modo %i: la red funcional llega a semana 4",mode=>{
  const g=start(0,mode,mapTiles(0),42); connect(g); progress(g,4200); expect(g.over).toBe(-1); expect(g.week).toBe(4);
});
test.each([0,2,4,5,6])("modo %i: seguir desconectado causa derrota",mode=>{
  const g=start(0,mode,mapTiles(0),42); progressWithoutRoads(g,1400); expect(g.over).toBeGreaterThanOrEqual(0); expect(g.score).toBe(0);
});
function progressWithoutRoads(g:Game,until:number){while(g.tick<until&&g.over<0){step(g);if(g.reward)g.reward=false;}}
