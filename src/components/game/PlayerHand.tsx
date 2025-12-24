"use client";

import { motion } from "framer-motion";
import { Card } from "@/lib/uno/types";

export default function PlayerHand({
  cards,
  playableIds,
  onPlay,
}: {
  cards: Card[];
  playableIds: Set<string>;
  onPlay: (cardId: string) => void;
}) {
  return (
    <div className="relative flex gap-1 md:gap-2 justify-start py-4 md:py-6 px-4 md:px-8 bg-black/20 backdrop-blur-xl rounded-xl md:rounded-[2.5rem] border border-white/5 shadow-2xl overflow-x-auto overflow-y-visible scrollbar-hide group">
      <div className="flex gap-1 md:gap-2 justify-center mx-auto pb-2">
        {cards.map((c, idx) => {
          const playable = playableIds.has(c.id);
          const colorClass = c.color === 'wild'
            ? 'bg-black'
            : `bg-uno-${c.color}`;

          const val = typeof c.value === 'number' ? c.value : c.value.substring(0, 1).toUpperCase();
          const rotate = (idx - (cards.length - 1) / 2) * 3;

          return (
            <motion.button
              key={c.id}
              initial={{ opacity: 0, y: 50, rotate: rotate + 10 }}
              animate={{
                opacity: 1,
                y: 0,
                rotate: rotate,
                zIndex: idx
              }}
              whileHover={playable ? {
                y: -30,
                scale: 1.1,
                rotate: 0,
                zIndex: 100,
                transition: { type: "spring", stiffness: 400, damping: 20 }
              } : {}}
              whileTap={playable ? { scale: 0.95 } : {}}
              onClick={() => playable && onPlay(c.id)}
              disabled={!playable}
              className={`
              relative w-14 h-20 sm:w-16 sm:h-24 md:w-20 md:h-28 lg:w-24 lg:h-36 rounded-lg md:rounded-xl shadow-xl flex flex-col items-center justify-center border-2 md:border-4 border-white transition-all duration-300
              ${colorClass} ${playable ? 'cursor-pointer' : 'opacity-40 grayscale-[0.3] cursor-not-allowed'}
            `}
            >
              {/* Main Value */}
              <div className="relative text-white font-black text-xl sm:text-2xl md:text-3xl lg:text-4xl tracking-tighter italic select-none">
                {val}
              </div>

              {/* Corner Indicators */}
              <div className="absolute top-1 md:top-2 left-1 md:left-2 text-white font-black text-[8px] md:text-xs italic opacity-80">{val}</div>
              <div className="absolute bottom-1 md:bottom-2 right-1 md:right-2 text-white font-black text-[8px] md:text-xs italic opacity-80 rotate-180">{val}</div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
