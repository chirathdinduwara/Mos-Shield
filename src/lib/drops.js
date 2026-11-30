// TODO: the product team must confirm all of these values. They are placeholders.
export const BURN_MINUTES = 60;

// [largest room size in m², drops]
const DROPS_BY_ROOM_M2 = [
  [10, 4],
  [20, 6],
  [30, 8],
];

export function suggestedDrops(roomM2) {
  const row = DROPS_BY_ROOM_M2.find(([max]) => roomM2 <= max);
  return row ? row[1] : DROPS_BY_ROOM_M2[DROPS_BY_ROOM_M2.length - 1][1];
}
