export const limits = { city: 40, challenge: 1000, expert: 600 };
export const bundles = { plain: 26, mixed: 14, late: 4 };
export const lines: Record<
  number,
  { type: "rail" | "ferry"; nodes: number[] }
> = {
  2: { type: "rail", nodes: [65, 168, 173, 282, 350] },
  3: { type: "rail", nodes: [32, 166, 172, 211, 221] },
  5: { type: "ferry", nodes: [484, 464, 443] },
  11: { type: "ferry", nodes: [556, 499, 381] },
  17: { type: "ferry", nodes: [481, 469, 345] },
  22: { type: "rail", nodes: [130, 203, 272, 312] },
  23: { type: "ferry", nodes: [352, 429, 436, 347] },
  25: { type: "ferry", nodes: [515, 472, 279] },
};
