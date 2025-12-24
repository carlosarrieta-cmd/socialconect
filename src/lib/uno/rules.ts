import { Card, GameState, UnoColor } from "./types";

export function isPlayable(card: Card, state: GameState): boolean {
  const top = state.discardPile[state.discardPile.length - 1];

  if (state.pendingDraw > 0) {
    if (card.value === "draw2" && card.color !== "wild") return true;
    if (card.value === "wild4") return true;
    return false;
  }

  if (card.color === "wild") return true;

  if (card.color === state.activeColor) return true;

  if (top) {
    if (top.color !== "wild" && card.value === top.value) return true;
    if (top.color === "wild" && card.value === top.value) return true;
  }

  return false;
}

export function mustPickColor(card: Card): boolean {
  return card.value === "wild" || card.value === "wild4";
}

export function normalizeColor(c: UnoColor): Exclude<UnoColor,"wild"> {
  return (c === "wild" ? "red" : c) as Exclude<UnoColor,"wild">;
}
