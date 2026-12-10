const DESKTOP_TURN_MS = 900;
const PHONE_TURN_MS = 580;
const PHONE_MIDDLE_OF_TURN_MS = 290;
const LEAF_FADED_IN_MS = 120;
const LEAF_LANDED_MS = 540;
const FIRST_DESKTOP_WIDTH = 768;

export type TurnTiming = { readonly endMs: number; readonly revealMs: number };

export function turnCoverDelayMs(direction: number): number {
  return direction === 1 ? LEAF_FADED_IN_MS : LEAF_LANDED_MS;
}

export function turnTimingOf(direction: number, viewportWidth: number): TurnTiming {
  const isPhone = viewportWidth < FIRST_DESKTOP_WIDTH;
  if (!isPhone) return { endMs: DESKTOP_TURN_MS, revealMs: DESKTOP_TURN_MS };
  return { endMs: PHONE_TURN_MS, revealMs: direction === 1 ? PHONE_MIDDLE_OF_TURN_MS : PHONE_TURN_MS };
}
