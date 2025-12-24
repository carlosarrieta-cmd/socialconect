"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bot } from "lucide-react";
import GameBoard from "@/components/game/GameBoard";
import { loadGame, loadPlayerName } from "@/lib/uno/storage";
import { GameState } from "@/lib/uno/types";

export default function SoloGamePage() {
  const router = useRouter();
  const [game, setGame] = useState<GameState | null>(null);
  const [localName, setLocalName] = useState("");

  useEffect(() => {
    setLocalName(loadPlayerName() || "Player");
  }, []);

  useEffect(() => {
    const loaded = loadGame("solo");
    if (loaded) setGame(loaded);
  }, []);

  if (!game) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-50">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 bg-blue-100 rounded-2xl mx-auto mb-4 flex items-center justify-center text-blue-600">
            <Bot size={32} />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-6">No hay una partida contra la IA activa.</h2>
          <button onClick={() => router.push("/")} className="btn-outline">
            Volver al Inicio
          </button>
        </motion.div>
      </main>
    );
  }

  return <GameBoard initial={game} gameId="solo" localPlayerName={localName} autoAI />;
}

