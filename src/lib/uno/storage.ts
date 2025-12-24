import { GameState } from "./types";

const KEY_PREFIX = "uno_social_connect_game_";
const PLAYER_KEY = "uno_social_connect_player_name";

export function savePlayerName(name: string) {
  localStorage.setItem(PLAYER_KEY, name);
}

export function loadPlayerName(): string {
  return localStorage.getItem(PLAYER_KEY) ?? "";
}

export function saveGame(game: GameState) {
  localStorage.setItem(KEY_PREFIX + game.gameId, JSON.stringify(game));
}

export function loadGame(gameId: string): GameState | null {
  const raw = localStorage.getItem(KEY_PREFIX + gameId);
  if (!raw) return null;
  try { return JSON.parse(raw) as GameState; } catch { return null; }
}

export function createGameId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}
