"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Users, Play, Gamepad2 } from "lucide-react";
import { createGameId, loadPlayerName, savePlayerName, saveGame } from "@/lib/uno/storage";
import { createSoloGame } from "@/lib/uno/gameEngine";
import { buildDeck, shuffle } from "@/lib/uno/deck";
import { GameState, Player } from "@/lib/uno/types";

function validateName(name: string) {
  const n = name.trim();
  if (n.length < 2) return "Min. 2 characters.";
  if (n.length > 12) return "Max. 12 characters.";
  return "";
}

export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [isDirtyGame, setIsDirtyGame] = useState(false);

  useEffect(() => {
    setName(loadPlayerName());
  }, []);
  const nameValid = name.trim().length >= 2;

  const handleCreate = () => {
    if (!nameValid) return;
    savePlayerName(name.trim());
    const gameId = createGameId();
    const players: Player[] = [{ id: "p1", name: name.trim(), isHost: true, hand: [] }];
    const deck = shuffle(buildDeck());

    const initial: GameState = {
      gameId,
      status: "waiting",
      players,
      currentPlayerIndex: 0,
      direction: 1,
      drawPile: deck,
      discardPile: [],
      activeColor: "red",
      pendingDraw: 0,
      pendingSkip: false,
      createdAt: Date.now(),
      lastAction: isDirtyGame ? "Lobby creado - 🎭 MODO JUEGO SUCIO" : "Lobby created",
      isDirtyGame,
    };

    saveGame(initial);
    router.push(`/lobby/${gameId}`);
  };

  const handleSolo = () => {
    if (!nameValid) return;
    savePlayerName(name.trim());
    const solo = createSoloGame(name.trim(), isDirtyGame);
    saveGame(solo);
    router.push("/game/solo");
  };

  return (
    <main className="min-h-screen bg-dark-bg text-white flex items-center justify-center p-4 md:p-6 relative overflow-hidden font-sans">
      {/* Background Decor */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-primary-blue/10 blur-[150px] rounded-full" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-uno-red/10 blur-[150px] rounded-full" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8 md:mb-12">
          <div className="flex items-center justify-center gap-2 md:gap-4 mb-2">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-gradient-to-tr from-primary-blue to-cyan-400 rounded-lg md:rounded-xl rotate-12 shadow-lg shadow-primary-blue/20" />
            <h1 className="text-3xl md:text-5xl font-black italic tracking-tighter text-white">
              UNO <span className="text-primary-blue">Social</span>
            </h1>
          </div>
          <p className="text-white/20 font-bold uppercase tracking-[0.2em] md:tracking-[0.4em] text-[9px] md:text-[10px]">Premium Multiplayer Experience</p>
        </div>

        <div className="space-y-6 md:space-y-8 bg-dark-surface/50 backdrop-blur-xl p-6 md:p-10 rounded-[1.5rem] md:rounded-[2.5rem] border border-white/5 shadow-2xl">
          <div>
            <label className="block text-[10px] md:text-xs font-black uppercase tracking-widest text-white/30 mb-3 md:mb-4 ml-1">Player Name</label>
            <input
              type="text"
              placeholder="Enter your name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-black/40 border-2 border-white/5 rounded-xl md:rounded-2xl p-4 md:p-5 text-white focus:outline-none focus:border-primary-blue/50 transition-all text-lg md:text-xl font-bold placeholder:text-white/10"
            />
          </div>

          {/* Juego Sucio Toggle */}
          <div
            onClick={() => setIsDirtyGame(!isDirtyGame)}
            className={`
              cursor-pointer p-4 md:p-5 rounded-xl md:rounded-2xl border-2 transition-all flex items-center justify-between gap-3
              ${isDirtyGame
                ? 'bg-gradient-to-r from-red-900/30 to-purple-900/30 border-red-500/50 shadow-lg shadow-red-500/10'
                : 'bg-black/20 border-white/5 hover:border-white/10'
              }
            `}
          >
            <div className="flex items-center gap-3 md:gap-4">
              <div className={`w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl flex items-center justify-center text-xl md:text-2xl transition-all flex-shrink-0 ${isDirtyGame ? 'bg-red-500/20 animate-pulse' : 'bg-white/5'
                }`}>
                {isDirtyGame ? '💀' : '🎭'}
              </div>
              <div className="min-w-0">
                <span className={`font-black uppercase tracking-wider text-xs md:text-sm block ${isDirtyGame ? 'text-red-400' : 'text-white/40'
                  }`}>
                  Juego Sucio
                </span>
                <p className="text-[9px] md:text-[10px] text-white/20 mt-0.5 md:mt-1 truncate">
                  {isDirtyGame ? '¡Power-ups activados!' : 'Activa trampas y caos'}
                </p>
              </div>
            </div>
            <div className={`w-12 h-7 md:w-14 md:h-8 rounded-full p-1 transition-all flex-shrink-0 ${isDirtyGame ? 'bg-red-500' : 'bg-white/10'
              }`}>
              <div className={`w-5 h-5 md:w-6 md:h-6 rounded-full bg-white shadow-md transition-all ${isDirtyGame ? 'translate-x-5 md:translate-x-6' : 'translate-x-0'
                }`} />
            </div>
          </div>

          <div className="flex flex-col gap-3 md:gap-4">
            <button
              onClick={handleCreate}
              disabled={!nameValid}
              className={`
                w-full py-4 md:py-5 rounded-xl md:rounded-2xl font-black uppercase tracking-[0.15em] md:tracking-[0.2em] italic text-base md:text-lg transition-all
                ${nameValid ? 'bg-primary-blue text-white shadow-lg shadow-primary-blue/20 hover:scale-[1.02] active:scale-95' : 'bg-white/5 text-white/20 cursor-not-allowed'}
              `}
            >
              Create Game
            </button>
            <button
              onClick={() => {
                if (nameValid) {
                  savePlayerName(name.trim());
                  router.push(`/join?name=${encodeURIComponent(name)}`);
                }
              }}
              disabled={!nameValid}
              className="w-full py-4 md:py-5 bg-dark-surface border border-white/10 text-white/50 rounded-xl md:rounded-2xl font-black uppercase tracking-[0.15em] md:tracking-[0.2em] italic text-base md:text-lg hover:bg-dark-active transition-all disabled:opacity-50"
            >
              Join Game
            </button>
            <button
              onClick={handleSolo}
              disabled={!nameValid}
              className="w-full py-4 md:py-5 bg-dark-surface border border-white/10 text-white/50 rounded-xl md:rounded-2xl font-black uppercase tracking-[0.15em] md:tracking-[0.2em] italic text-base md:text-lg hover:bg-dark-active transition-all disabled:opacity-50"
            >
              Play Solo (vs AI)
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
