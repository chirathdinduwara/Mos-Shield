export const BOTTLE_ML = 20;
const DROPS_PER_ML = 20; // estimate for a dropper bottle; verify with a real bottle

export function remainingMl(sessionDrops) {
  const used = sessionDrops.reduce((sum, d) => sum + d / DROPS_PER_ML, 0);
  return Math.max(0, BOTTLE_ML - used);
}

// Remind at 25% left.
export function reorderSoon(remaining) {
  return remaining <= BOTTLE_ML * 0.25;
}
