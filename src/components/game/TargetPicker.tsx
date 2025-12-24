"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Target, Crosshair } from "lucide-react";
import { Player, Card, PowerUpType } from "@/lib/uno/types";

interface TargetPickerProps {
    open: boolean;
    powerUpType: PowerUpType;
    players: Player[];
    discardPile?: Card[];
    localPlayerId: string;
    onSelectPlayer?: (playerId: string) => void;
    onSelectCard?: (cardId: string) => void;
    onCancel: () => void;
}

const POWERUP_NAMES: Record<PowerUpType, string> = {
    steal_discard: "Robacarta Sigilosa",
    force_swap: "Intercambio Forzado",
    sabotage: "Sabotaje",
    lie_card: "Mentira Piadosa"
};

export default function TargetPicker({
    open,
    powerUpType,
    players,
    discardPile = [],
    localPlayerId,
    onSelectPlayer,
    onSelectCard,
    onCancel
}: TargetPickerProps) {
    if (!open) return null;

    const needsPlayerTarget = powerUpType === "force_swap" || powerUpType === "sabotage";
    const needsCardTarget = powerUpType === "steal_discard";

    // Filter out local player for targeting
    const targetablePlayers = players.filter(p => p.id !== localPlayerId);

    // Get cards from discard (excluding top card)
    const stealableCards = discardPile.slice(0, -1);

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-center justify-center p-8"
                onClick={onCancel}
            >
                <motion.div
                    initial={{ scale: 0.8, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.8, opacity: 0, y: 20 }}
                    onClick={e => e.stopPropagation()}
                    className="bg-dark-surface border border-white/10 rounded-3xl p-8 max-w-lg w-full shadow-2xl"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-orange-500 rounded-xl flex items-center justify-center">
                                <Target size={24} className="text-white" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-white italic">
                                    {POWERUP_NAMES[powerUpType]}
                                </h2>
                                <p className="text-xs text-white/40">Selecciona tu objetivo</p>
                            </div>
                        </div>
                        <button
                            onClick={onCancel}
                            className="p-2 hover:bg-white/10 rounded-xl transition-all"
                        >
                            <X size={20} className="text-white/50" />
                        </button>
                    </div>

                    {/* Player Targets */}
                    {needsPlayerTarget && (
                        <div className="space-y-3">
                            <span className="text-xs font-black uppercase tracking-widest text-white/30">
                                Elige un jugador
                            </span>
                            <div className="grid grid-cols-2 gap-3">
                                {targetablePlayers.map(player => (
                                    <motion.button
                                        key={player.id}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => onSelectPlayer?.(player.id)}
                                        className="p-4 bg-dark-bg hover:bg-dark-active border border-white/10 hover:border-red-500/50 rounded-2xl transition-all flex items-center gap-4"
                                    >
                                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/10">
                                            <img
                                                src={`https://api.dicebear.com/7.x/fun-emoji/svg?seed=${encodeURIComponent(player.name)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`}
                                                alt={player.name}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="text-left">
                                            <span className="font-black text-white block">{player.name}</span>
                                            <span className="text-xs text-white/30">{player.hand.length} cartas</span>
                                        </div>
                                        <Crosshair size={20} className="ml-auto text-red-500/50" />
                                    </motion.button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Card Targets (for steal_discard) */}
                    {needsCardTarget && (
                        <div className="space-y-3">
                            <span className="text-xs font-black uppercase tracking-widest text-white/30">
                                Elige una carta del descarte
                            </span>
                            {stealableCards.length === 0 ? (
                                <div className="p-8 text-center text-white/30 italic">
                                    No hay cartas disponibles para robar
                                </div>
                            ) : (
                                <div className="grid grid-cols-4 gap-2 max-h-60 overflow-y-auto">
                                    {stealableCards.map(card => (
                                        <motion.button
                                            key={card.id}
                                            whileHover={{ scale: 1.05, y: -2 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={() => onSelectCard?.(card.id)}
                                            className={`
                        aspect-[3/4] rounded-xl border-2 border-white/20 hover:border-yellow-500 
                        transition-all flex items-center justify-center font-black text-2xl text-white
                        ${card.color === 'wild' ? 'bg-black' : `bg-uno-${card.color}`}
                      `}
                                        >
                                            {typeof card.value === 'number' ? card.value : card.value.charAt(0).toUpperCase()}
                                        </motion.button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Cancel Button */}
                    <button
                        onClick={onCancel}
                        className="w-full mt-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-white/50 font-bold uppercase tracking-widest text-sm transition-all"
                    >
                        Cancelar
                    </button>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
