export type UnoColor = "red" | "yellow" | "green" | "blue" | "wild";
export type UnoValue =
  | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
  | "skip" | "reverse" | "draw2"
  | "wild" | "wild4";

export type Card = {
  id: string;
  color: UnoColor;
  value: UnoValue;
};

// ==================== JUEGO SUCIO TYPES ====================

export type PowerUpType =
  | "steal_discard"    // Robacarta Sigilosa - roba del descarte
  | "force_swap"       // Intercambio Forzado - cambia carta con oponente
  | "sabotage"         // Sabotaje - salta turno de jugador específico
  | "lie_card";        // Mentira Piadosa - juega carta inválida

export type PowerUp = {
  id: string;
  type: PowerUpType;
  usedAt?: number;     // Timestamp cuando se usó
};

export type PilladoWindow = {
  oderId: string;      // Quien usó el power-up
  expiresAt: number;   // Cuándo expira la ventana de pillado
  powerUpUsed: PowerUpType;
};

export type LieCardPending = {
  playerId: string;
  cardId: string;
  expiresAt: number;   // 3 segundos para pillar
};

// Frases predefinidas para chat de distracción
export const DIRTY_CHAT_PHRASES = [
  "¡Tu conexión va mal! 🔌",
  "Mira qué carta tan mala tienes... 😏",
  "¡Todos contra él! 🎯",
  "¿Seguro que quieres jugar esa? 🤔",
  "Te estoy vigilando... 👀",
  "¡Ups! Se me escapó el click 🙊",
  "Confía en mí, no tengo nada bueno 😇",
  "¿Alguien más se quedó sin cartas? 🃏"
];

// ==================== CORE TYPES ====================

export type Player = {
  id: string;
  name: string;
  isHost?: boolean;
  isAI?: boolean;
  hand: Card[];
  // Juego Sucio fields
  powerUps?: PowerUp[];
  coins?: number;
};

export type GameStatus = "waiting" | "playing" | "finished";

export type GameState = {
  gameId: string;
  status: GameStatus;
  players: Player[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  drawPile: Card[];
  discardPile: Card[];
  activeColor: Exclude<UnoColor, "wild">;
  pendingDraw: number;
  pendingSkip: boolean;
  winnerId?: string;
  lastAction?: string;
  createdAt: number;
  // Juego Sucio fields
  isDirtyGame?: boolean;
  pilladoWindow?: PilladoWindow;
  lieCardPending?: LieCardPending;
};
