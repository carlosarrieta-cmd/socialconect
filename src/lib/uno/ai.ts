import { Card, GameState } from "./types";
import { isPlayable, mustPickColor } from "./rules";

export function chooseCard(state: GameState, hand: Card[]): Card | null {
  const playable = hand.filter(c => isPlayable(c, state));
  if (playable.length === 0) return null;

  const score = (c: Card) => {
    if (c.value === "wild4") return 100;
    if (c.value === "draw2") return 80;
    if (c.value === "skip" || c.value === "reverse") return 60;
    if (typeof c.value === "number") return 40;
    if (c.value === "wild") return 20;
    return 0;
  };

  playable.sort((a,b) => score(b) - score(a));
  return playable[0];
}

export function chooseColorFromHand(hand: Card[]): "red"|"yellow"|"green"|"blue" {
  const counts = { red:0, yellow:0, green:0, blue:0 };
  for (const c of hand) {
    if (c.color === "red") counts.red++;
    if (c.color === "yellow") counts.yellow++;
    if (c.color === "green") counts.green++;
    if (c.color === "blue") counts.blue++;
  }
  const entries = Object.entries(counts) as Array<[keyof typeof counts, number]>;
  entries.sort((a,b) => b[1] - a[1]);
  return entries[0][0];
}

export function needsColorPick(card: Card) {
  return mustPickColor(card);
}
