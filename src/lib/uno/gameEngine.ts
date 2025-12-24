import { buildDeck, shuffle } from "./deck";
import { Card, GameState, Player } from "./types";
import { isPlayable, mustPickColor } from "./rules";
import { giveInitialPowerUps } from "./dirtyGameEngine";

function nextIndex(state: GameState, steps = 1) {
  const n = state.players.length;
  let idx = state.currentPlayerIndex;
  for (let i = 0; i < steps; i++) {
    idx = (idx + state.direction + n) % n;
  }
  return idx;
}

function drawOne(state: GameState): { state: GameState; card?: Card } {
  let drawPile = [...state.drawPile];
  let discardPile = [...state.discardPile];

  if (drawPile.length === 0) {
    const top = discardPile.pop();
    const reshuffle = shuffle(discardPile);
    drawPile = reshuffle;
    discardPile = top ? [top] : [];
  }

  const card = drawPile.shift();
  return { state: { ...state, drawPile, discardPile }, card };
}

export function createSoloGame(playerName: string, isDirtyGame: boolean = false): GameState {
  const deck = shuffle(buildDeck());

  const players: Player[] = [
    { id: "p1", name: playerName, hand: [], isHost: true },
    { id: "ai1", name: "Bot A", hand: [], isAI: true },
    { id: "ai2", name: "Bot B", hand: [], isAI: true },
    { id: "ai3", name: "Bot C", hand: [], isAI: true },
  ];

  let drawPile = [...deck];
  const deal = 7;

  const dealtPlayers = players.map(p => {
    const hand = drawPile.slice(0, deal);
    drawPile = drawPile.slice(deal);
    return { ...p, hand };
  });

  let discard: Card | undefined;
  while (drawPile.length > 0) {
    const c = drawPile.shift()!;
    if (c.color !== "wild") { discard = c; break; }
    drawPile.push(c);
  }
  if (!discard) discard = { id: "init", color: "red", value: 0 };

  let state: GameState = {
    gameId: "solo",
    status: "playing",
    players: dealtPlayers,
    currentPlayerIndex: 0,
    direction: 1,
    drawPile,
    discardPile: [discard],
    activeColor: discard.color as any,
    pendingDraw: 0,
    pendingSkip: false,
    createdAt: Date.now(),
    lastAction: isDirtyGame ? "🎭 Juego Sucio iniciado" : "Juego iniciado",
    isDirtyGame,
  };

  // Give initial power-ups if dirty game
  if (isDirtyGame) {
    state = giveInitialPowerUps(state);
  }

  return state;
}

export function applyPlayCard(
  state: GameState,
  playerId: string,
  cardId: string,
  chosenColor?: "red" | "yellow" | "green" | "blue"
): GameState {
  const pIndex = state.players.findIndex(p => p.id === playerId);
  if (pIndex !== state.currentPlayerIndex) return { ...state, lastAction: "No es tu turno." };

  const player = state.players[pIndex];
  const card = player.hand.find(c => c.id === cardId);
  if (!card) return { ...state, lastAction: "Carta no encontrada." };

  if (!isPlayable(card, state)) return { ...state, lastAction: "Carta no jugable." };

  const newHand = player.hand.filter(c => c.id !== cardId);
  const players = state.players.map((p, i) => (i === pIndex ? { ...p, hand: newHand } : p));

  const discardPile = [...state.discardPile, card];

  let activeColor = state.activeColor;
  if (card.color === "wild") {
    if (!chosenColor) return { ...state, lastAction: "Debes elegir color." };
    activeColor = chosenColor;
  } else {
    activeColor = card.color as any;
  }

  let direction = state.direction;
  let pendingDraw = state.pendingDraw;

  // Handle special card effects
  if (card.value === "reverse") direction = (direction === 1 ? -1 : 1);
  if (card.value === "draw2") pendingDraw += 2;
  if (card.value === "wild4") pendingDraw += 4;

  let winnerId: string | undefined;
  let status = state.status;
  if (newHand.length === 0) {
    winnerId = player.id;
    status = "finished";
  }

  // Calculate next player
  // For skip: skip 2 players (the next one is skipped)
  // For +2/+4: go to next player (they will have to draw due to pendingDraw)
  // For reverse in 2-player: acts like skip
  let next = nextIndex({ ...state, direction }, 1);
  if (card.value === "skip") {
    next = nextIndex({ ...state, direction }, 2);
  }
  // In a 2-player game, reverse acts like skip
  if (card.value === "reverse" && state.players.length === 2) {
    next = nextIndex({ ...state, direction }, 2);
  }

  return {
    ...state,
    status,
    winnerId,
    players,
    discardPile,
    activeColor,
    direction,
    pendingDraw,
    pendingSkip: false,
    currentPlayerIndex: status === "finished" ? state.currentPlayerIndex : next,
    lastAction: `${player.name} jugó ${formatCard(card)}.`,
  };
}

export function applyDraw(state: GameState, playerId: string): GameState {
  const pIndex = state.players.findIndex(p => p.id === playerId);
  if (pIndex !== state.currentPlayerIndex) return { ...state, lastAction: "No es tu turno." };

  let s = { ...state };
  const player = s.players[pIndex];

  // If there's a penalty (+2, +4), draw all those cards and skip the turn
  if (s.pendingDraw > 0) {
    let hand = [...player.hand];
    const penalty = s.pendingDraw;
    for (let i = 0; i < penalty; i++) {
      const r = drawOne(s);
      s = r.state;
      if (r.card) hand.push(r.card);
    }
    const players = s.players.map((p, i) => i === pIndex ? { ...p, hand } : p);
    const next = nextIndex(s, 1);
    return {
      ...s,
      players,
      pendingDraw: 0,
      currentPlayerIndex: next,
      lastAction: `${player.name} robó ${penalty} por penalización.`,
    };
  }

  // Normal draw: draw one card and pass turn (unless it's playable? Standard UNO: draw one, if playable you MAY play it. For simplicity, we draw one and end turn)
  let hand = [...player.hand];
  const r = drawOne(s);
  s = r.state;
  if (r.card) hand.push(r.card);

  const players = s.players.map((p, i) => i === pIndex ? { ...p, hand } : p);
  const next = nextIndex(s, 1);

  return {
    ...s,
    players,
    currentPlayerIndex: next,
    lastAction: `${player.name} robó una carta.`
  };
}

export function formatCard(c: Card) {
  const v = typeof c.value === "number" ? c.value : c.value.toUpperCase();
  return c.color === "wild" ? `${v}` : `${c.color.toUpperCase()} ${v}`;
}
