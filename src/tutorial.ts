import type { Game } from "./game";
export function guidance(g: Game) {
  if (!g.edges.length)
    return "1 · Une la casa roja con el marcador rojo arrastrando.";
  if (!g.score)
    return "2 · Observa el primer viaje. Comprueba que la ruta sea continua.";
  if (new Set(g.cars.map((c) => c.h)).size < 2 && g.score < 4)
    return "3 · Conecta también los azules. Separa los flujos para evitar colas.";
  if (!g.edges.some((e) => g.tiles[e.a] === 1 || g.tiles[e.b] === 1))
    return "4 · Elige Puente y traza una vía entre dos orillas.";
  if (!g.edges.some((e) => e.k === 5))
    return "5 · Une dos puntos separados por tres casillas o más con Autopista.";
  if (!Object.keys(g.lights).length)
    return "6 · Crea un cruce en T y coloca un semáforo en el centro.";
  if (!g.edges.some((e) => e.k === 4))
    return "7 · Coloca una rotonda en una zona libre de 3 × 3.";
  if (g.week === 1 || g.reward)
    return "8 · Al terminar el domingo, elige suministros para ampliar tu red.";
  return "Has completado la guía. Sigue gestionando la ciudad.";
}
