"use client";

import { motion, AnimatePresence } from "framer-motion";
import { PowerUp, PowerUpType } from "@/lib/uno/types";
import { Sparkles, Shuffle, SkipForward, Drama } from "lucide-react";

const POWERUP_CONFIG: Record<PowerUpType, {
    icon: React.ReactNode;
    name: string;
    color: string;
    description: string;
}> = {
    steal_discard: {
        icon: <Sparkles size={20} />,
        name: "Robacarta",
        color: "from-yellow-500 to-orange-500",
        description: "Roba una carta del descarte"
    },
    force_swap: {
        icon: <Shuffle size={20} />,
        name: "Intercambio",
        color: "from-purple-500 to-pink-500",
        description: "Cambia carta con un oponente"
    },
    sabotage: {
        icon: <SkipForward size={20} />,
        name: "Sabotaje",
        color: "from-red-500 to-rose-500",
        description: "Salta el turno de alguien"
    },
    lie_card: {
        icon: <Drama size={20} />,
        name: "Mentira",
        color: "from-emerald-500 to-teal-500",
        description: "Juega una carta inválida"
    }
};

interface PowerUpBarProps {
    powerUps: PowerUp[];
    onUsePowerUp: (type: PowerUpType) => void;
    disabled?: boolean;
    coins?: number;
}

export default function PowerUpBar({ powerUps, onUsePowerUp, disabled, coins = 0 }: PowerUpBarProps) {
    if (!powerUps || powerUps.length === 0) {
        return (
            <div className="flex items-center gap-2 px-4 py-2 bg-black/20 rounded-xl border border-white/5">
                <span className="text-xs text-white/30 italic">Sin power-ups</span>
            </div>
        );
    }

    // Group power-ups by type for display
    const groupedPowerUps = powerUps.reduce((acc, pu) => {
        acc[pu.type] = (acc[pu.type] || 0) + 1;
        return acc;
    }, {} as Record<PowerUpType, number>);

    return (
        <div className="flex items-center gap-3">
            {/* Coins Display */}
            <div className="flex items-center gap-2 px-3 py-2 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                <span className="text-lg">🪙</span>
                <span className="text-sm font-black text-yellow-400">{coins}</span>
            </div>

            {/* Power-ups */}
            <div className="flex items-center gap-2">
                <AnimatePresence>
                    {Object.entries(groupedPowerUps).map(([type, count]) => {
                        const config = POWERUP_CONFIG[type as PowerUpType];
                        return (
                            <motion.button
                                key={type}
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0, opacity: 0 }}
                                whileHover={!disabled ? { scale: 1.1, y: -2 } : {}}
                                whileTap={!disabled ? { scale: 0.9 } : {}}
                                onClick={() => !disabled && onUsePowerUp(type as PowerUpType)}
                                disabled={disabled}
                                className={`
                  relative group px-4 py-3 rounded-xl border-2 transition-all flex items-center gap-2
                  ${disabled
                                        ? 'opacity-40 cursor-not-allowed border-white/5 bg-black/20'
                                        : `bg-gradient-to-r ${config.color} border-white/20 shadow-lg cursor-pointer hover:shadow-xl`
                                    }
                `}
                                title={config.description}
                            >
                                <span className="text-white">{config.icon}</span>
                                <span className="text-xs font-black text-white uppercase tracking-wide">
                                    {config.name}
                                </span>
                                {count > 1 && (
                                    <span className="absolute -top-2 -right-2 w-5 h-5 bg-white text-black text-xs font-black rounded-full flex items-center justify-center shadow-md">
                                        {count}
                                    </span>
                                )}

                                {/* Tooltip */}
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1 bg-black/90 rounded-lg text-[10px] text-white/70 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                    {config.description}
                                </div>
                            </motion.button>
                        );
                    })}
                </AnimatePresence>
            </div>
        </div>
    );
}
