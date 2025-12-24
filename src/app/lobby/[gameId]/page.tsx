"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Crown, User, Copy, ArrowLeft, Share2 } from "lucide-react";
import { loadGame, saveGame, loadPlayerName } from "@/lib/uno/storage";
import { buildDeck, shuffle } from "@/lib/uno/deck";
import { giveInitialPowerUps } from "@/lib/uno/dirtyGameEngine";
import { GameState, Player } from "@/lib/uno/types";
import Chat from "@/components/shared/Chat";
import { socket, joinRoom, syncState, emitAction } from "@/lib/uno/socket";

export default function LobbyPage() {
  const router = useRouter();
  const params = useParams<{ gameId: string }>();
  const gameId = (params?.gameId || "").toUpperCase();

  const [game, setGame] = useState<GameState | null>(null);
  const [localPlayerName, setLocalPlayerName] = useState("Player");

  useEffect(() => {
    const name = loadPlayerName() || "Player";
    setLocalPlayerName(name);
    const g = loadGame(gameId);
    setGame(g);

    // Join socket room
    joinRoom(gameId);

    let joinTimeout: NodeJS.Timeout;

    // If I'm the host and I have a local game, sync it to the server immediately
    const isMeHost = g && g.players.some(p => p.isHost && p.name.toLowerCase() === name.toLowerCase());

    if (isMeHost) {
      console.log("I am the host, syncing initial state");
      syncState(gameId, g);
    } else {
      console.log("I am a guest, emitting player-join");
      const join = () => {
        console.log("Emitting player-join...");
        emitAction(gameId, { type: "player-join", playerName: name });
      };
      join();
      // Retry join once after 2 seconds in case host wasn't ready
      joinTimeout = setTimeout(join, 2500);
    }

    // Listen for state updates
    socket.on("state-updated", (newState: GameState) => {
      console.log("State updated from server:", newState);
      setGame(newState);
      saveGame(newState);
    });

    // If I'm a guest (no local state), I request it from the host (or server now)
    if (!g) {
      console.log("No local state, requesting from room...");
      socket.emit("request-state", gameId);
    }

    // Listen for actions (like chat or other events)
    socket.on("action-received", (action: any) => {
      console.log("Action received in lobby:", action.type, action);
      // We don't process player-join here anymore as the server handles it
      // and broadcasts a state-updated event.
    });

    return () => {
      console.log("Cleaning up lobby socket listeners");
      socket.off("state-updated");
      socket.off("action-received");
      if (joinTimeout) clearTimeout(joinTimeout);
    };
  }, [gameId]);

  // Redirect guests when the host starts the game
  useEffect(() => {
    if (game?.status === "playing") {
      router.push(`/game/${gameId}`);
    }
  }, [game?.status, gameId, router]);

  const players = game?.players || [];
  const isLocalHost = players[0]?.name === localPlayerName;

  const copyCode = () => {
    navigator.clipboard.writeText(gameId);
    alert("Código copiado!");
  };

  const handleStart = () => {
    if (!game) return;
    const deck = shuffle(buildDeck());
    let drawPile = [...deck];

    const updatedPlayers = game.players.map((p) => {
      const hand = drawPile.slice(0, 7);
      drawPile = drawPile.slice(7);
      return { ...p, hand };
    });

    const discard = drawPile.shift()!;
    let started: GameState = {
      ...game,
      status: "playing",
      players: updatedPlayers,
      drawPile,
      discardPile: [discard],
      activeColor: discard.color === 'wild' ? 'red' : discard.color as any,
      currentPlayerIndex: 0,
    };

    // If dirty game, give initial power-ups to all players
    if (started.isDirtyGame) {
      started = giveInitialPowerUps(started);
    }

    saveGame(started);
    syncState(gameId, started); // Broadcast to everyone
    router.push(`/game/${gameId}`);
  };

  if (!game) return <div className="min-h-screen bg-dark-bg flex items-center justify-center text-white font-black italic uppercase tracking-widest animate-pulse">Loading Lobby...</div>;

  return (
    <div className="min-h-screen md:h-screen bg-dark-bg flex flex-col md:flex-row font-sans overflow-auto md:overflow-hidden text-white">
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-visible md:overflow-hidden">
        <header className="p-4 md:p-8 pb-0">
          <div className="flex items-center gap-2 md:gap-4 mb-1 flex-wrap">
            <button
              onClick={() => router.push('/')}
              className="p-2 md:p-3 bg-white/5 hover:bg-white/10 rounded-xl md:rounded-2xl transition-all border border-white/5 text-white/50"
            >
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-xl md:text-3xl font-black italic text-white tracking-tighter">Game Lobby</h1>
            {game?.isDirtyGame && (
              <div className="px-2 md:px-4 py-1 md:py-2 bg-gradient-to-r from-red-600/20 to-purple-600/20 border border-red-500/30 rounded-full flex items-center gap-1 md:gap-2 animate-pulse">
                <span className="text-sm md:text-lg">💀</span>
                <span className="text-[10px] md:text-xs font-black uppercase tracking-widest text-red-400">Juego Sucio</span>
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 p-4 md:p-8 pt-4 md:pt-6 space-y-8 md:space-y-12">
          {/* Game Code Section */}
          <div className="bg-dark-surface/50 border border-white/5 p-4 md:p-8 rounded-xl md:rounded-[2rem] max-w-2xl">
            <span className="text-[10px] md:text-xs font-black uppercase tracking-widest text-white/30 block mb-4 md:mb-6">Game Code</span>
            <div className="flex flex-col sm:flex-row items-stretch gap-3 md:gap-4">
              <div className="flex-1 bg-black/40 border border-white/5 rounded-lg md:rounded-xl p-3 md:p-5 text-lg md:text-2xl font-black tracking-[0.2em] md:tracking-[0.3em] text-white flex items-center justify-center sm:justify-start">
                {gameId}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={copyCode}
                  className="flex-1 sm:flex-initial px-4 md:px-6 py-3 bg-primary-blue hover:bg-blue-600 text-white rounded-lg md:rounded-xl flex items-center justify-center gap-2 font-bold transition-all text-sm"
                >
                  <Copy size={16} />
                  <span>Copy</span>
                </button>
                {isLocalHost && (
                  <button
                    onClick={() => game && syncState(gameId, game)}
                    className="flex-1 sm:flex-initial px-4 md:px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg md:rounded-xl flex items-center justify-center gap-2 font-bold transition-all text-sm"
                  >
                    <span>Sync</span>
                  </button>
                )}
                <button className="flex-1 sm:flex-initial px-4 md:px-6 py-3 bg-dark-surface border border-white/10 hover:bg-dark-active text-white rounded-lg md:rounded-xl flex items-center justify-center gap-2 font-bold transition-all text-sm">
                  <Share2 size={16} />
                  <span className="hidden sm:inline">Share</span>
                </button>
              </div>
            </div>
            <p className="text-xs md:text-sm font-bold text-white/20 mt-4 md:mt-6 tracking-wide italic">Share this code with your friends to have them join.</p>
          </div>

          {/* Players Section */}
          <div>
            <div className="flex items-center justify-between mb-4 md:mb-8 max-w-2xl">
              <h2 className="text-base md:text-xl font-black text-white italic">Players ({players.length}/8)</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 md:gap-4 max-w-3xl">
              {players.map((p, idx) => {
                const isHost = idx === 0;
                const isMe = p.name === localPlayerName;

                return (
                  <div
                    key={p.id}
                    className={`
                        relative group p-4 md:p-6 rounded-[2rem] md:rounded-[3rem] border-2 transition-all flex flex-col items-center gap-2 md:gap-4
                        ${isMe ? 'bg-dark-surface border-primary-blue shadow-lg shadow-primary-blue/10' : 'bg-dark-surface/30 border-white/5'}
                      `}
                  >
                    {isHost && (
                      <div className="absolute top-3 md:top-4 left-3 md:left-4 text-yellow-500">
                        <Crown size={14} fill="currentColor" />
                      </div>
                    )}

                    <div className={`w-14 h-14 md:w-20 md:h-20 rounded-full overflow-hidden border-2 md:border-4 transition-all ${isMe ? 'border-primary-blue bg-dark-bg' : 'border-white/5 bg-white/5'}`}>
                      <img
                        src={`https://api.dicebear.com/7.x/fun-emoji/svg?seed=${encodeURIComponent(p.name)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <span className="text-xs md:text-sm font-black text-white/80 truncate max-w-full">{p.name || "Jugador"}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Start Button Area */}
        <footer className="p-4 md:p-8 border-t border-white/5 flex justify-center bg-black/10 safe-bottom">
          {isLocalHost ? (
            <button
              onClick={handleStart}
              disabled={players.length < 2}
              className={`
                 px-8 md:px-12 py-4 md:py-5 rounded-xl md:rounded-2xl font-black uppercase tracking-[0.2em] md:tracking-[0.3em] italic text-base md:text-lg transition-all shadow-xl
                 ${players.length < 2 ? 'bg-white/5 text-white/20 cursor-not-allowed' : 'bg-primary-blue text-white hover:scale-105 shadow-primary-blue/20'}
               `}
            >
              Start Game
            </button>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-48 md:w-64 h-2 bg-white/5 rounded-full overflow-hidden relative">
                <div className="absolute inset-0 bg-primary-blue animate-shimmer" style={{ width: '40%' }} />
              </div>
              <p className="text-[10px] md:text-xs font-black uppercase tracking-widest text-white/20 italic text-center">Waiting for the host to start...</p>
            </div>
          )}
        </footer>
      </main>

      {/* Right Sidebar - Chat (hidden on mobile) */}
      <aside className="hidden lg:flex w-[300px] xl:w-[380px] bg-dark-surface border-l border-white/10 flex-col">
        <div className="p-4 xl:p-6 border-b border-white/10">
          <h2 className="text-lg xl:text-xl font-black tracking-tight flex items-center gap-2 xl:gap-3 text-white">
            Lobby Chat
            <span className="px-2 py-0.5 bg-black/30 rounded text-[10px] xl:text-xs text-white/40">{players.length} online</span>
          </h2>
        </div>
        <div className="flex-1 overflow-hidden">
          <Chat />
        </div>
      </aside>
    </div>
  );
}
