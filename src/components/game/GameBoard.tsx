"use client";

import { useEffect, useMemo, useState } from "react";
import { GameState, Player, PowerUpType } from "@/lib/uno/types";
import { applyDraw, applyPlayCard, formatCard } from "@/lib/uno/gameEngine";
import { usePowerUp, handlePillado, giveInitialPowerUps, cleanupExpiredWindows } from "@/lib/uno/dirtyGameEngine";
import { isPlayable } from "@/lib/uno/rules";
import PlayerHand from "./PlayerHand";
import OpponentRow from "./OpponentRow";
import WildColorPicker from "./WildColorPicker";
import PowerUpBar from "./PowerUpBar";
import PilladoButton from "./PilladoButton";
import TargetPicker from "./TargetPicker";
import { chooseCard, chooseColorFromHand, needsColorPick } from "@/lib/uno/ai";
import { saveGame, loadGame, loadPlayerName } from "@/lib/uno/storage";
import { ArrowLeftRight, RotateCcw, Box, Layers, AlertCircle, MessageSquare, Bot, User, Skull } from "lucide-react";
import Chat from "@/components/shared/Chat";
import { motion, AnimatePresence } from "framer-motion";
import { socket, joinRoom, syncState } from "@/lib/uno/socket";

export default function GameBoard({
  initial,
  gameId: passedGameId,
  localPlayerName: passedName,
  autoAI = false,
}: {
  initial: GameState | null;
  gameId: string;
  localPlayerName?: string;
  autoAI?: boolean;
}) {
  const [game, setGame] = useState<GameState | null>(initial);
  const [wildPendingCardId, setWildPendingCardId] = useState<string | null>(null);
  const [localName, setLocalName] = useState(passedName || "");

  // Dirty Game States
  const [pendingPowerUp, setPendingPowerUp] = useState<PowerUpType | null>(null);
  const [targetPickerOpen, setTargetPickerOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  useEffect(() => {
    if (!localName) setLocalName(loadPlayerName() || "Player");

    joinRoom(passedGameId);

    socket.on("state-updated", (newState: GameState) => {
      console.log("Game state received:", newState.status);
      setGame(newState);
      saveGame(newState);
    });

    socket.on("state-requested", () => {
      const current = loadGame(passedGameId);
      // If I'm the host (first player), I broadcast my state
      if (current && current.players[0].name.toLowerCase() === localName.toLowerCase()) {
        syncState(passedGameId, current);
      }
    });

    // If we don't have the game or it's not "playing", request it
    if (!initial || initial.status !== "playing") {
      console.log("Requesting playing state...");
      socket.emit("request-state", passedGameId);
    }

    return () => {
      socket.off("state-updated");
      socket.off("state-requested");
    };
  }, [passedGameId, localName, initial]);

  // Case insensitive match
  const me = useMemo(() => {
    if (!game) return null;
    return game.players.find(p => p.name.toLowerCase() === localName.toLowerCase()) || game.players[0];
  }, [game, localName]);
  const activePlayer = useMemo(() => {
    if (!game) return null;
    return game.players[game.currentPlayerIndex];
  }, [game]);

  const localPlayerId = me?.id;
  const isMyTurn = activePlayer?.id === localPlayerId;

  const playableIds = useMemo(() => {
    const s = new Set<string>();
    if (!game || !me || !isMyTurn || game.status !== "playing") return s;
    for (const c of me.hand) if (isPlayable(c, game)) s.add(c.id);
    return s;
  }, [me, game, isMyTurn]);

  const top = game?.discardPile[game.discardPile.length - 1];

  const commit = (g: GameState) => {
    if (!game) return;
    setGame(g);
    saveGame(g);
    syncState(passedGameId, g);
  };

  const onPlay = (cardId: string) => {
    if (!game || !me) return;
    const card = me.hand.find(c => c.id === cardId);
    if (!card) return;

    if (card.color === "wild") {
      setWildPendingCardId(cardId);
      return;
    }

    commit(applyPlayCard(game, me.id, cardId));
  };

  const onPickColor = (color: "red" | "yellow" | "green" | "blue") => {
    if (!wildPendingCardId || !game || !me) return;
    commit(applyPlayCard(game, me.id, wildPendingCardId, color));
    setWildPendingCardId(null);
  };

  // Clean up expired windows periodically (every 1s) to ensure Pillado button disappears
  useEffect(() => {
    if (!game || !game.isDirtyGame || (!game.pilladoWindow && !game.lieCardPending)) return;

    const interval = setInterval(() => {
      const cleaned = cleanupExpiredWindows(game);
      if (cleaned.pilladoWindow !== game.pilladoWindow || cleaned.lieCardPending !== game.lieCardPending) {
        setGame(cleaned); // Just update local, no need to sync just for cleanup unless we want to be strict
        // logic: syncing might be too spammy. effectively pillado validates on server/action time anyway.
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [game]);

  const onDraw = () => {
    console.log("onDraw called", { isMyTurn, gameStatus: game?.status, localName });
    if (!isMyTurn || !game || !me) {
      console.log("onDraw blocked", { isMyTurn, hasGame: !!game, hasMe: !!me });
      return;
    }
    commit(applyDraw(game, me.id));
  };

  // ==================== DIRTY GAME HANDLERS ====================

  const onUsePowerUp = (type: PowerUpType) => {
    if (!game || !me || !game.isDirtyGame) return;

    // For power-ups that need a target, open the picker
    if (type === "force_swap" || type === "sabotage" || type === "steal_discard") {
      setPendingPowerUp(type);
      setTargetPickerOpen(true);
      return;
    }

    // For lie_card, it will be handled when playing a card
    // For now just show a message
    console.log("Power-up ready:", type);
  };

  const onSelectTarget = (targetId: string, cardId?: string) => {
    if (!game || !me || !pendingPowerUp) return;

    const newState = usePowerUp(game, me.id, pendingPowerUp, targetId, cardId);
    commit(newState);

    setPendingPowerUp(null);
    setTargetPickerOpen(false);
  };

  const onPillado = (targetId: string) => {
    if (!game || !me) return;
    const newState = handlePillado(game, me.id, targetId);
    commit(newState);
  };

  const cancelPowerUp = () => {
    setPendingPowerUp(null);
    setTargetPickerOpen(false);
  };

  // Auto-draw penalty if player has no stackable cards
  useEffect(() => {
    if (isMyTurn && game?.status === "playing" && game.pendingDraw > 0 && playableIds.size === 0 && me) {
      console.log("Auto-applying penalty in 2 seconds...");
      const timer = setTimeout(() => {
        console.log("Executing auto-draw for penalty");
        commit(applyDraw(game, me.id));
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isMyTurn, game, playableIds.size, me]);

  // AI Logic (only runs if I am the host to avoid multiple AI attempts)
  const isHost = game?.players[0].name.toLowerCase() === localName.toLowerCase();

  useEffect(() => {
    if (!game || !activePlayer || !isHost) return;
    // Only auto-play for AI players, never for human players
    if (!activePlayer.isAI) return;
    if (game.status !== "playing") return;

    const timer = setTimeout(() => {
      const card = chooseCard(game, activePlayer.hand);
      if (!card) {
        commit(applyDraw(game, activePlayer.id));
        return;
      }

      if (needsColorPick(card)) {
        const color = chooseColorFromHand(activePlayer.hand);
        commit(applyPlayCard(game, activePlayer.id, card.id, color));
        return;
      }

      commit(applyPlayCard(game, activePlayer.id, card.id));
    }, 1500);

    return () => clearTimeout(timer);
  }, [game, autoAI, isHost, activePlayer]);

  if (!game || !me || !activePlayer) {
    return (
      <div className="h-screen bg-dark-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-blue border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/50 font-black uppercase tracking-widest text-xs">Waiting for game state...</p>
        </div>
      </div>
    );
  }

  const restart = () => {
    // For multiplayer, restart means returning to lobby
    window.location.href = `/lobby/${passedGameId}`;
  };

  return (
    <main className="min-h-screen md:h-screen bg-dark-bg text-white overflow-auto md:overflow-hidden flex flex-col md:flex-row font-sans">
      {/* Main Game Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Top Header */}
        <header className="p-2 md:p-4 flex justify-end items-center absolute top-0 left-0 right-0 z-10">
          <button
            onClick={restart}
            className="px-3 md:px-4 py-1.5 md:py-2 bg-dark-surface hover:bg-dark-active rounded-lg transition-all border border-white/10 flex items-center gap-1.5 md:gap-2 text-[10px] md:text-xs font-bold uppercase tracking-widest text-white/70 shadow-lg"
          >
            <RotateCcw size={12} />
            <span className="hidden sm:inline">Lobby / Restart</span>
            <span className="sm:hidden">Exit</span>
          </button>
        </header>

        {/* Last Action Banner */}
        <div className="bg-black/20 border-b border-white/5 py-3 md:py-6 pt-12 md:pt-6 relative">
          {game.lastAction && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              key={game.lastAction}
              className="absolute top-12 left-0 right-0 flex justify-center z-20 pointer-events-none"
            >
              <div className="bg-dark-surface/90 border border-white/10 px-6 py-2 rounded-full shadow-lg backdrop-blur-md">
                <span className="text-white text-xs md:text-sm font-bold tracking-wider italic">
                  {game.lastAction}
                </span>
              </div>
            </motion.div>
          )}
          <OpponentRow
            opponents={game.players.filter(p => !me || p.id !== me.id)}
            activeId={activePlayer.id}
          />
        </div>

        {/* Play Area */}
        <div className="flex-1 relative flex flex-col items-center justify-center p-4 md:p-8 bg-[radial-gradient(circle_at_center,_#1a1d21_0%,_#0b0e11_100%)]">

          {/* Central Piles */}
          <div className="flex items-center gap-6 md:gap-16 mb-4">
            {/* Draw Pile */}
            <div className="flex flex-col items-center gap-2 md:gap-4">
              <motion.button
                whileHover={isMyTurn ? { scale: 1.05, boxShadow: "0 0 40px rgba(59, 130, 246, 0.4)" } : {}}
                whileTap={isMyTurn ? { scale: 0.95 } : {}}
                onClick={() => {
                  console.log("Draw button clicked");
                  onDraw();
                }}
                disabled={!isMyTurn || game.status !== "playing"}
                className={`
                   w-20 h-28 sm:w-24 sm:h-36 md:w-32 md:h-44 lg:w-36 lg:h-52 rounded-xl md:rounded-2xl border-2 md:border-4 transition-all flex flex-col items-center justify-center relative overflow-hidden
                   ${isMyTurn
                    ? 'cursor-pointer border-primary-blue bg-dark-lighter shadow-2xl'
                    : 'cursor-not-allowed border-white/10 opacity-30 bg-transparent'}
                 `}
              >
                <div className="absolute inset-0 bg-white/5 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '16px 16px' }} />
                <span className={`font-black text-xl sm:text-2xl md:text-3xl lg:text-4xl rotate-45 select-none ${isMyTurn ? 'text-primary-blue' : 'text-white/10'}`}>UNO</span>
                {isMyTurn && (
                  <div className="absolute bottom-2 md:bottom-4 inset-x-0 text-center">
                    <span className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] text-primary-blue/50">Draw</span>
                  </div>
                )}
              </motion.button>
              <span className="text-[10px] md:text-xs font-black text-white/30 tracking-widest uppercase">
                {game.drawPile.length} CARDS
              </span>
            </div>

            {/* Discard Pile */}
            <div className="flex flex-col items-center gap-2 md:gap-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={top?.id || 'empty'}
                  initial={{ scale: 0.8, opacity: 0, rotate: -10 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  className={`
                     w-20 h-28 sm:w-24 sm:h-36 md:w-32 md:h-44 lg:w-36 lg:h-52 rounded-xl md:rounded-2xl border-2 md:border-4 border-white shadow-2xl flex items-center justify-center relative
                     ${top?.color === 'wild' ? 'bg-black' : `bg-uno-${top?.color || 'dark-lighter'}`}
                   `}
                >
                  <span className="text-white font-black text-3xl sm:text-4xl md:text-5xl lg:text-6xl italic drop-shadow-2xl select-none">
                    {top ? (typeof top.value === 'number' ? top.value : top.value.substring(0, 1).toUpperCase()) : "—"}
                  </span>
                  {top && (
                    <>
                      <span className="absolute top-1.5 md:top-3 left-1.5 md:left-3 text-white font-black text-lg md:text-2xl italic">{typeof top.value === 'number' ? top.value : top.value.substring(0, 1).toUpperCase()}</span>
                      <span className="absolute bottom-1.5 md:bottom-3 right-1.5 md:right-3 text-white font-black text-lg md:text-2xl italic rotate-180">{typeof top.value === 'number' ? top.value : top.value.substring(0, 1).toUpperCase()}</span>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
              <span className="text-[10px] md:text-xs font-black text-white/30 tracking-widest uppercase">
                Discard
              </span>
            </div>
          </div>

          {/* Player Hand Section (Bottom) */}
          <div className="mt-auto w-full max-w-4xl px-2 md:px-8 pb-4 relative z-10">
            <div className="flex flex-wrap items-center justify-between mb-3 md:mb-4 gap-2">
              <div className="flex items-center gap-3 md:gap-6">
                <div className="flex items-center gap-2 md:gap-3">
                  <div className={`w-3 h-3 md:w-4 md:h-4 rounded-full bg-uno-${game.activeColor} shadow-[0_0_15px_rgba(255,255,255,0.4)]`} />
                  <span className="text-[10px] md:text-sm font-black uppercase tracking-widest text-white/60 italic">{game.activeColor}</span>
                </div>

                {/* Local Player Mini Profile */}
                <div className="hidden sm:flex items-center gap-2 md:gap-3 pl-3 md:pl-6 border-l border-white/10">
                  <div className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 border-white/20 overflow-hidden bg-dark-bg/50">
                    <img
                      src={`https://api.dicebear.com/7.x/fun-emoji/svg?seed=${encodeURIComponent(me.name)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`}
                      alt={me.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-white/30">You</span>
                    <span className="text-[10px] md:text-xs font-black text-white italic">{me.name}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 md:gap-4">
                {isMyTurn && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="px-3 md:px-6 py-1 md:py-2 bg-primary-blue/20 border border-primary-blue/30 rounded-full text-[10px] md:text-xs font-black uppercase tracking-widest text-primary-blue animate-pulse"
                  >
                    Your Turn
                  </motion.div>
                )}

                <motion.button
                  whileHover={me.hand.length <= 2 ? { scale: 1.1 } : {}}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => alert("¡UNO!")}
                  disabled={me.hand.length > 2}
                  className={`
                      px-4 md:px-8 py-2 md:py-3 rounded-lg md:rounded-xl font-black uppercase tracking-[0.1em] md:tracking-[0.2em] italic transition-all border-b-2 md:border-b-4 shadow-xl text-sm md:text-base
                      ${me.hand.length <= 2
                      ? 'bg-uno-red text-white border-red-900 shadow-uno-red/20'
                      : 'bg-dark-surface text-white/10 border-white/5 cursor-not-allowed'}
                    `}
                >
                  ¡UNO!
                </motion.button>
              </div>
            </div>

            {/* Power-Up Bar for Dirty Game */}
            {game.isDirtyGame && me.powerUps && (
              <div className="mb-4">
                <PowerUpBar
                  powerUps={me.powerUps}
                  coins={me.coins}
                  onUsePowerUp={onUsePowerUp}
                  disabled={!isMyTurn}
                />
              </div>
            )}

            <PlayerHand cards={me.hand} playableIds={playableIds} onPlay={onPlay} />
          </div>

          {/* Penalty Popup */}
          <AnimatePresence>
            {game.pendingDraw > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-uno-red px-10 py-6 rounded-[2rem] shadow-2xl border-4 border-white flex items-center gap-6 pointer-events-none"
              >
                <AlertCircle size={40} className="text-white" />
                <div className="flex flex-col">
                  <span className="text-5xl font-black italic tracking-tighter text-white">+{game.pendingDraw}</span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/70">Penalty</span>
                  {isMyTurn && playableIds.size === 0 && (
                    <span className="text-[8px] font-black uppercase tracking-widest text-white/40 mt-1 animate-pulse">Auto-drawing...</span>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Win Screen Overlay */}
          {game.status === "finished" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-md"
            >
              <div className="text-center p-16 bg-dark-surface border-4 border-white/10 rounded-[4rem] shadow-[0_0_150px_rgba(0,0,0,0.8)] scale-110">
                <span className="text-sm font-black uppercase tracking-[0.6em] text-white/20 mb-4 block">Victory</span>
                <h2 className="text-6xl font-black text-white italic tracking-tighter mb-12 leading-tight">
                  {game.players.find(p => p.id === game.winnerId)?.name} <br /> <span className="text-primary-blue">Wins!</span>
                </h2>
                <button
                  onClick={restart}
                  className="px-16 py-6 bg-primary-blue text-white rounded-2xl font-black uppercase tracking-[0.4em] italic text-xl hover:scale-110 transition-transform shadow-2xl shadow-primary-blue/30"
                >
                  Play Again
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Right Sidebar - Chat (hidden on smaller screens) */}
      <aside className="hidden xl:flex w-[320px] 2xl:w-[380px] bg-dark-surface border-l border-white/10 flex-col shadow-2xl">
        <div className="p-4 2xl:p-8 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-lg 2xl:text-xl font-black italic tracking-tight flex items-center gap-2 2xl:gap-3 text-white">
            Game Chat
          </h2>
          <span className="px-2 2xl:px-3 py-1 bg-white/5 rounded-full text-[9px] 2xl:text-[10px] font-black uppercase tracking-widest text-white/30">{game.players.length} Online</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <Chat />
        </div>
      </aside>

      {/* Mobile Chat Button & Modal */}
      <div className="xl:hidden">
        {/* FAB */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setMobileChatOpen(true)}
          className="fixed bottom-6 right-6 z-40 w-14 h-14 bg-primary-blue text-white rounded-full shadow-2xl shadow-primary-blue/30 flex items-center justify-center border-2 border-white/10"
        >
          <MessageSquare size={24} />
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-uno-red rounded-full border-2 border-dark-bg" />
        </motion.button>

        {/* Modal Overlay */}
        <AnimatePresence>
          {mobileChatOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6"
              onClick={() => setMobileChatOpen(false)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="w-full sm:max-w-md h-[80vh] sm:h-[600px] bg-dark-surface border-t sm:border border-white/10 sm:rounded-[2rem] rounded-t-[2rem] overflow-hidden flex flex-col shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/20">
                  <h2 className="text-xl font-black italic tracking-tight flex items-center gap-2 text-white">
                    Game Chat
                    <span className="px-2 py-0.5 bg-white/5 rounded-full text-[10px] font-black uppercase tracking-widest text-white/30">{game.players.length} Online</span>
                  </h2>
                  <button
                    onClick={() => setMobileChatOpen(false)}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors"
                  >
                    <div className="w-6 h-0.5 bg-white/50 rotate-45 absolute translate-y-1.5" />
                    <div className="w-6 h-0.5 bg-white/50 -rotate-45 absolute translate-y-1.5" />
                    <div className="w-6 h-6" /> {/* Spacer */}
                  </button>
                </div>
                <div className="flex-1 overflow-hidden">
                  <Chat />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <WildColorPicker open={!!wildPendingCardId} onPick={onPickColor} />

      {/* Dirty Game Components */}
      {game.isDirtyGame && (
        <>
          <PilladoButton
            pilladoWindow={game.pilladoWindow}
            players={game.players}
            localPlayerId={me.id}
            onPillado={onPillado}
          />

          {pendingPowerUp && (
            <TargetPicker
              open={targetPickerOpen}
              powerUpType={pendingPowerUp}
              players={game.players}
              discardPile={game.discardPile}
              localPlayerId={me.id}
              onSelectPlayer={(id) => onSelectTarget(id)}
              onSelectCard={(cardId) => onSelectTarget("", cardId)}
              onCancel={cancelPowerUp}
            />
          )}
        </>
      )}
    </main>
  );
}
