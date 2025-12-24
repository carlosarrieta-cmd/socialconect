"use client";

import { motion } from "framer-motion";
import { Player } from "@/lib/uno/types";
import { User, Bot } from "lucide-react";

export default function OpponentRow({
  opponents,
  activeId,
}: {
  opponents: Player[];
  activeId: string;
}) {
  return (
    <div className="flex gap-4 justify-center flex-wrap px-4">
      {opponents.map((p) => {
        const active = p.id === activeId;
        const avatarUrl = `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${encodeURIComponent(p.name)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;

        return (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`
              relative px-4 py-3 rounded-2xl border backdrop-blur-md flex flex-col items-center gap-2 min-w-[100px] transition-all
              ${active
                ? 'bg-white border-white scale-105 shadow-[0_0_20px_rgba(255,255,255,0.15)] z-10'
                : 'bg-dark-surface/40 border-white/5 opacity-70'}
            `}
          >
            {/* Avatar Circle */}
            <div className={`
              w-10 h-10 rounded-full overflow-hidden border-2 transition-colors
              ${active ? 'border-primary-blue bg-dark-bg' : 'border-white/10 bg-white/5'}
            `}>
              <img
                src={avatarUrl}
                alt={p.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col items-center">
              <span className={`text-[11px] font-black tracking-tight truncate max-w-[80px] ${active ? 'text-dark-bg' : 'text-white/80'}`}>
                {p.name}
              </span>
              <div className="flex items-center gap-1">
                <span className={`text-[9px] font-black uppercase tracking-widest ${active ? 'text-primary-blue' : 'text-white/20'}`}>
                  {p.hand.length}
                </span>
                <span className={`text-[8px] font-bold uppercase ${active ? 'text-primary-blue/60' : 'text-white/10'}`}>cards</span>
              </div>
            </div>

            {active && (
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-primary-blue rounded-full border-2 border-white animate-pulse" />
            )}

            {p.isAI && !active && (
              <Bot size={10} className="absolute top-2 right-2 text-white/20" />
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
