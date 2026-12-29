import { test, expect } from "vitest";
import { start, step, line } from "../src/game";

test("carga sintética con 2000 vehículos en ambos sentidos", () => {
  const g = start(0, 3, Array(640).fill(0));
  g.sites = [];
  for (let row = 0; row < 20; row++) {
    const road = line(row * 32, row * 32 + 31);
    for (let i = 1; i < road.length; i++) {
      g.edges.push({ a: road[i - 1], b: road[i], k: 0, dead: false, id: row, time: 0 });
    }
    for (const path of [road, [...road].reverse()]) {
      for (let j = 0; j < 50; j++) {
        g.cars.push({
          path, back: [], h: path[31], d: path[0], returning: true,
          p: Math.floor(j / 2), t: (j % 2) / 2, v: 0,
        });
      }
    }
  }
  const times = [];
  for (let i = 0; i < 50; i++) {
    const before = performance.now();
    step(g);
    times.push(performance.now() - before);
  }
  times.sort((a,b) => a-b);
  console.log("Simulación sin render, p95 por paso (ms)", times[47].toFixed(2));
  expect(g.cars).toHaveLength(2000);
  expect(g.cars.some(c=>c.v > 0)).toBe(true);
});
