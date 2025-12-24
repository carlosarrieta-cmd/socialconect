"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { PilladoWindow, Player } from "@/lib/uno/types";

interface PilladoButtonProps {
    pilladoWindow?: PilladoWindow;
    players: Player[];
    onPillado: (targetId: string) => void;
    localPlayerId: string;
}

export default function PilladoButton({
    pilladoWindow,
    players,
    onPillado,
    localPlayerId
}: PilladoButtonProps) {
    const [timeLeft, setTimeLeft] = useState(0);

    useEffect(() => {
        if (!pilladoWindow) {
            setTimeLeft(0);
            return;
        }

        const updateTimer = () => {
            const remaining = Math.max(0, pilladoWindow.expiresAt - Date.now());
            setTimeLeft(remaining);
        };

        updateTimer();
        const interval = setInterval(updateTimer, 100);

        return () => clearInterval(interval);
    }, [pilladoWindow]);

    // Don't show if no active window or if I'm the cheater
    if (!pilladoWindow || timeLeft <= 0 || pilladoWindow.oderId === localPlayerId) {
        return null;
    }

    const cheater = players.find(p => p.id === pilladoWindow.oderId);
    const seconds = (timeLeft / 1000).toFixed(1);

    return (
        <AnimatePresence>
            <motion.div
                initial={{ scale: 0, opacity: 0, y: 50 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0, opacity: 0, y: 50 }}
                className="fixed bottom-32 left-1/2 -translate-x-1/2 z-[100]"
            >
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onPillado(pilladoWindow.oderId)}
                    className="relative group"
                >
                    {/* Pulsing Background */}
                    <div className="absolute inset-0 bg-red-500 rounded-2xl animate-ping opacity-30" />

                    {/* Main Button */}
                    <div className="relative px-8 py-5 bg-gradient-to-r from-red-600 to-orange-600 rounded-2xl border-4 border-white shadow-2xl shadow-red-500/50 flex flex-col items-center gap-2">
                        <div className="flex items-center gap-3">
                            <AlertTriangle size={24} className="text-white animate-bounce" />
                            <span className="text-2xl font-black uppercase tracking-widest text-white italic">
                                ¡PILLADO!
                            </span>
                            <AlertTriangle size={24} className="text-white animate-bounce" />
                        </div>

                        <div className="flex items-center gap-4">
                            <span className="text-xs text-white/70">
                                {cheater?.name} usó un power-up
                            </span>
                            <div className="px-3 py-1 bg-black/30 rounded-full">
                                <span className="text-sm font-black text-white tabular-nums">
                                    {seconds}s
                                </span>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30 rounded-b-xl overflow-hidden">
                            <motion.div
                                className="h-full bg-white"
                                initial={{ width: "100%" }}
                                animate={{ width: "0%" }}
                                transition={{ duration: 5, ease: "linear" }}
                            />
                        </div>
                    </div>

                    {/* Glow Effect */}
                    <div className="absolute inset-0 bg-red-500/20 blur-2xl rounded-full -z-10" />
                </motion.button>

                {/* Warning Text */}
                <p className="text-center text-xs text-white/40 mt-3 animate-pulse">
                    ¡Click para pillar! Si fallas, robas 2 cartas.
                </p>
            </motion.div>
        </AnimatePresence>
    );
}
