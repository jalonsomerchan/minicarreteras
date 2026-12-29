import { test, expect } from "vitest";
import { build, route, line, step, start, type Game } from "../src/game";
const game = () => start(0, 0, Array(640).fill(0));
function run(g: Game, t: number) {
  for (let i = 0; i < t; i++) step(g);
}
test("inventario y rutas", () => {
  const g = game();
  expect(build(g, line(332, 307), 0)).toBe(true);
  expect(g.stock[0]).toBe(26);
  expect(route(g, 307, 332)).toEqual(line(332, 307).reverse());
  build(g, [335], 6);
  expect(route(g, 307, 332)).toEqual([]);
  expect(g.stock[0]).toBe(27);
});
test("un viaje reservado, devolución diferida", () => {
  const g = game();
  build(g, line(332, 307), 0);
  run(g, 11);
  expect(g.cars.length).toBe(1);
  build(g, line(332, 307), 6);
  expect(g.stock[0]).toBe(26);
  run(g, 230);
  expect(g.score).toBe(1);
  expect(g.stock[0]).toBe(32);
});
test("construcción atómica y puente continuo", () => {
  const g = game();
  g.tiles[333] = g.tiles[334] = 1;
  expect(build(g, line(332, 336), 0)).toBe(false);
  expect(build(g, line(332, 336), 1)).toBe(true);
  expect(g.stock.slice(0, 2)).toEqual([28, 1]);
});
test("semáforo requiere cruce", () => {
  const g = game();
  build(g, line(332, 336), 0);
  expect(build(g, [334], 3)).toBe(false);
  build(g, line(334, 366), 0);
  expect(build(g, [334], 3)).toBe(true);
  expect(g.stock[3]).toBe(1);
});
test("saturación y modo infinito", () => {
  const g = game(),
    h = game();
  h.mode = 1;
  run(g, 1400);
  run(h, 1400);
  expect(g.over).toBeGreaterThan(0);
  expect(h.over).toBe(-1);
});
test("guardado y reproducción determinista", () => {
  const g = game();
  g.mode = 3;
  run(g, 800);
  const copy = JSON.parse(JSON.stringify(g));
  run(g, 2000);
  run(copy, 2000);
  expect(copy).toEqual(g);
  expect(
    g.sites
      .filter((d) => !d.home)
      .every((d) => g.sites.some((h) => h.home && h.c === d.c)),
  ).toBe(true);
});
test("permanencia experto", () => {
  const g = game();
  g.mode = 2;
  build(g, line(332, 336), 0);
  run(g, 161);
  build(g, [334], 6);
  expect(g.edges).toHaveLength(4);
});
