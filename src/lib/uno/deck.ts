import { Card, UnoColor, UnoValue } from "./types";

const COLORS: Exclude<UnoColor, "wild">[] = ["red","yellow","green","blue"];

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function buildDeck(): Card[] {
  const deck: Card[] = [];

  for (const c of COLORS) {
    deck.push({ id: uid(), color: c, value: 0 });

    for (let n = 1; n <= 9; n++) {
      deck.push({ id: uid(), color: c, value: n as UnoValue });
      deck.push({ id: uid(), color: c, value: n as UnoValue });
    }

    const actions: UnoValue[] = ["skip","reverse","draw2"];
    for (const a of actions) {
      deck.push({ id: uid(), color: c, value: a });
      deck.push({ id: uid(), color: c, value: a });
    }
  }

  for (let i = 0; i < 4; i++) deck.push({ id: uid(), color: "wild", value: "wild" });
  for (let i = 0; i < 4; i++) deck.push({ id: uid(), color: "wild", value: "wild4" });

  return deck;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
