// Coordenadas en casillas. Los polígonos costeros se cierran fuera del tablero.
export const atlas = [
  [
    "Los Ángeles",
    "Estados Unidos",
    "M-30 -10L0 -10Q-2 5 5 9Q9 11 8 15Q10 19 18 21L18 40H-30Z",
    "M21 -8Q18 3 23 6T25 14T28 28",
    "9,0 13,1 29,3",
  ],
  ["Pekín", "China", "", "M-2 2Q5 2 6 9T20 17L35 24", "2,1 6,0 30,18"],
  [
    "Tokio",
    "Japón",
    "M32 6Q24 5 23 10L20 13L20 19L13 22H40V5Z",
    "M10 -3L19 4L24 12M28 -2L25 8",
    "1,5",
  ],
  [
    "Londres",
    "Reino Unido",
    "",
    "M-4 9Q4 6 6 12T14 14Q18 9 21 13T26 11T36 8",
    "",
  ],
  [
    "Mumbai",
    "India",
    "M-5 -2H9L7 7L12 14L12 24H-6ZM22 -2L22 7L18 14L16 23H21L25 9L35 6V-3Z",
    "",
    "29,13",
  ],
  [
    "Nueva York",
    "Estados Unidos",
    "M2 23L13 14L20 -3H17L10 12L-1 19ZM14 23L19 13L25 9L27 -2H25L23 8L17 13L10 23Z",
    "",
    "",
  ],
  [
    "Dar es Salaam",
    "Tanzania",
    "M27 -4L22 6L26 11Q16 16 26 15L24 24H40V-5Z",
    "",
    "2,18",
  ],
  ["Moscú", "Rusia", "", "M0 1Q12 1 7 11T17 15T25 12L31 23", ""],
  ["Múnich", "Alemania", "", "M8 24L13 15L21 6L23 -4", "3,19 29,19"],
  [
    "Zúrich",
    "Suiza",
    "M15 13Q18 11 23 18L31 25H21Z",
    "M16 14Q15 6 5 4L0 -2",
    "9,16 25,8",
  ],
  [
    "Manila",
    "Filipinas",
    "M-5 -3H6Q14 5 8 11L4 23H-5ZM22 23Q17 12 27 14L36 22Z",
    "M8 9Q15 5 18 11L25 16",
    "30,3",
  ],
  [
    "Río de Janeiro",
    "Brasil",
    "M19 -4Q26 4 20 8L25 13Q15 19 -2 17V25H40V12L28 11L30 -4Z",
    "",
    "7,11 12,15 15,2",
  ],
  [
    "Dubái",
    "Emiratos Árabes Unidos",
    "M-4 19L23 -2H-4Z",
    "M17 1Q31 3 23 11L19 14",
    "",
  ],
  [
    "Ciudad de México",
    "México",
    "M27 5L31 8L27 13L24 10Z",
    "",
    "3,6 7,17 18,19 30,1",
  ],
  [
    "Wellington",
    "Nueva Zelanda",
    "M19 -2Q29 5 21 9Q15 15 26 14L26 24H13L12 16L7 22H39V-3Z",
    "",
    "6,5 12,2",
  ],
  ["Varsovia", "Polonia", "", "M11 -4Q21 5 19 11T23 25", ""],
  [
    "Chiang Mai",
    "Tailandia",
    "",
    "M24 -5L21 4L24 10L22 16L25 24",
    "3,9 6,3 2,17",
  ],
  [
    "Lisboa",
    "Portugal",
    "M-2 14Q17 16 21 9L25 -3H34L29 12L21 18L-2 18Z",
    "",
    "4,3",
  ],
  [
    "Busan",
    "Corea del Sur",
    "M35 3L24 9L21 16L15 14L9 24H39Z",
    "M7 -2L10 8L4 21",
    "14,3 6,14 28,3",
  ],
  [
    "Reikiavik",
    "Islandia",
    "M-2 13L9 12L5 8L19 6L25 -3H-4ZM25 9L31 6L38 8Z",
    "",
    "26,17",
  ],
  [
    "Vancouver",
    "Canadá",
    "M-3 4L12 5L23 4L35 1V3L20 7L11 7L6 10L11 12L-3 16Z",
    "M-3 18Q12 13 19 17T35 14",
    "15,0 24,0",
  ],
  [
    "Cairns",
    "Australia",
    "M17 -2L21 8Q18 14 29 15L33 23H39V-3Z",
    "M21 10L27 8L33 11",
    "5,5 6,13 13,19",
  ],
  [
    "Copenhague",
    "Dinamarca",
    "M23 -3L20 3L23 9L18 16L26 24H38V-3ZM24 11L29 17L24 18L21 15Z",
    "M11 -3L15 6L20 9",
    "",
  ],
  [
    "Hong Kong",
    "China",
    "M-3 11L9 10L13 13L21 12L29 7L36 8V13L19 15L11 16L3 13L-3 18Z",
    "",
    "5,4 22,4 16,19",
  ],
  [
    "Ciudad del Cabo",
    "Sudáfrica",
    "M-2 -2H24Q22 6 14 7L9 12L11 24H-3Z",
    "",
    "17,16 22,18",
  ],
  [
    "Estambul",
    "Turquía",
    "M23 -2L19 5L22 9L18 14L-3 16V24H34V16L22 14L25 9L22 5L27 -2Z",
    "M20 13L11 9L5 3",
    "",
  ],
  [
    "Singapur",
    "Singapur",
    "M-2 5Q15 -1 33 5V3Q17 -4 -2 3ZM-3 13L11 16L18 14L28 11L36 13V24H-3ZM5 18L11 17L9 19Z",
    "",
    "",
  ],
  ["Roma", "Italia", "", "M14 -3Q9 5 14 8T12 14L7 23", "25,3 28,12"],
];
export const themes = ["#c5e3b4", "#d4e5ac", "#c2e5cb", "#baddb8", "#efdfb6"];
export function terrain(i: number) {
  const [, , sea, river, hills] = atlas[i],
    water = new Path2D(sea),
    stream = new Path2D(river);
  const peaks = hills
    ? hills.split(" ").map((p) => p.split(",").map(Number))
    : [];
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.lineWidth = 1.05;
  const tiles = Array.from({ length: 640 }, (_, n) => {
    const x = (n % 32) + 0.5,
      y = Math.floor(n / 32) + 0.5;
    return ctx.isPointInPath(water, x, y, "evenodd") ||
      ctx.isPointInStroke(stream, x, y)
      ? 1
      : peaks.some(([a, b]) => Math.hypot(x - a, y - b) < 1.9)
        ? 2
        : 0;
  });
  return { tiles, water, stream, peaks };
}
