"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Gamepad2 } from "lucide-react";
import GameBoard from "@/components/game/GameBoard";
import { loadGame, loadPlayerName } from "@/lib/uno/storage";
import { GameState } from "@/lib/uno/types";

export default function MultiGamePage() {
  const router = useRouter();
  const params = useParams<{ gameId: string }>();
  const gameId = (params?.gameId || "").toUpperCase();
  const [localName, setLocalName] = useState("");

  useEffect(() => {
    setLocalName(loadPlayerName());
  }, []);
  const [game, setGame] = useState<GameState | null>(null);

  useEffect(() => {
    const loaded = loadGame(gameId);
    if (loaded) {
      setGame(loaded);
    }
  }, [gameId]);

  // If we don't have the "playing" state yet, GameBoard will handle the wait/request
  return <GameBoard initial={game} gameId={gameId} localPlayerName={localName} autoAI={false} />;
}

