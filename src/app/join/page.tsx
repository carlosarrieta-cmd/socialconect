"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Hash, LogIn } from "lucide-react";
import { loadGame, loadPlayerName, saveGame } from "@/lib/uno/storage";
import { Player } from "@/lib/uno/types";
import { socket, joinRoom, emitAction, validateRoom } from "@/lib/uno/socket";

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [playerName, setPlayerName] = useState("Player");

  useEffect(() => {
    setPlayerName(loadPlayerName() || "Player");
  }, []);

  const valid = useMemo(() => code.trim().length === 6, [code]);

  const onJoin = async () => {
    const gameId = code.trim().toUpperCase();
    setMsg("Validating room...");

    const response = await validateRoom(gameId);

    if (!response.valid) {
      setMsg(response.message || "Invalid room.");
      return;
    }

    // If valid, we can use the state provided by the server or wait for the lobby to sync it
    if (response.state) {
      saveGame(response.state);
    }

    joinRoom(gameId);

    // We redirect to the lobby. The lobby will handle emitting the join action.
    router.push(`/lobby/${gameId}`);
  };

  return (
    <main className="min-h-screen bg-dark-bg flex items-center justify-center p-4 md:p-6 relative overflow-hidden font-sans text-white">
      <div className="absolute top-[-20%] right-[-20%] w-[60%] h-[60%] bg-primary-blue/10 blur-[150px] rounded-full" />
      <div className="absolute bottom-[-20%] left-[-20%] w-[60%] h-[60%] bg-uno-red/10 blur-[150px] rounded-full" />

      <div className="w-full max-w-sm relative z-10">
        <button
          onClick={() => router.push('/')}
          className="mb-6 md:mb-8 p-2 md:p-3 bg-white/5 hover:bg-white/10 rounded-xl md:rounded-2xl transition-all border border-white/5 text-white/50"
        >
          <ArrowLeft size={18} />
        </button>

        <h1 className="text-3xl md:text-5xl font-black italic tracking-tighter text-white text-center mb-8 md:mb-12">
          Join a <span className="text-primary-blue">Game</span>
        </h1>

        <div className="space-y-6 md:space-y-8 bg-dark-surface/50 backdrop-blur-xl p-6 md:p-10 rounded-[1.5rem] md:rounded-[2.5rem] border border-white/5 shadow-2xl">
          <div className="space-y-3 md:space-y-4">
            <label className="block text-[10px] md:text-xs font-black uppercase tracking-widest text-white/30 ml-1">Lobby Code</label>
            <div className="relative">
              <input
                type="text"
                placeholder="ABCDEF"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full bg-black/40 border-2 border-white/5 rounded-xl md:rounded-2xl p-4 md:p-5 text-white focus:outline-none focus:border-primary-blue/50 transition-all text-xl md:text-2xl font-black tracking-[0.2em] md:tracking-[0.3em] placeholder:text-white/5 placeholder:tracking-normal text-center"
              />
              <Hash className="absolute right-4 md:right-5 top-1/2 -translate-y-1/2 text-white/10" size={20} />
            </div>
            {msg && <p className="text-uno-red text-[10px] md:text-xs font-bold italic ml-1">{msg}</p>}
          </div>

          <button
            onClick={onJoin}
            disabled={!valid}
            className={`
              w-full py-4 md:py-5 rounded-xl md:rounded-2xl font-black uppercase tracking-[0.15em] md:tracking-[0.2em] italic text-base md:text-lg transition-all
              ${valid ? 'bg-primary-blue text-white shadow-lg shadow-primary-blue/20 hover:scale-[1.02] active:scale-95' : 'bg-white/5 text-white/20 cursor-not-allowed'}
            `}
          >
            Join Lobby
          </button>
        </div>

        <p className="mt-6 md:mt-8 text-center text-white/20 text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] md:tracking-[0.3em] leading-relaxed italic">
          Enter the 6-character code <br /> to join your friends
        </p>
      </div>
    </main>
  );
}
