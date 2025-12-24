"use client";

import { motion, AnimatePresence } from "framer-motion";

export default function WildColorPicker({
  open,
  onPick,
}: {
  open: boolean;
  onPick: (c: "red" | "yellow" | "green" | "blue") => void;
}) {
  const colors: Array<{ id: "red" | "yellow" | "green" | "blue", label: string, class: string, hex: string }> = [
    { id: "red", label: "Rojo", class: "bg-uno-red", hex: "#EF4444" },
    { id: "yellow", label: "Amarillo", class: "bg-uno-yellow", hex: "#FBBF24" },
    { id: "green", label: "Verde", class: "bg-uno-green", hex: "#10B981" },
    { id: "blue", label: "Azul", class: "bg-uno-blue", hex: "#3B82F6" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-xl"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 40 }}
            className="relative w-full max-w-md bg-white/10 backdrop-blur-2xl rounded-[3.5rem] border border-white/20 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] p-12 overflow-hidden"
          >
            {/* Ambient Glow */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-white/10 blur-[100px] rounded-full" />

            <div className="text-center mb-10 relative">
              <span className="text-[11px] font-black uppercase tracking-[0.5em] text-white/40 mb-3 block">Selección Especial</span>
              <h3 className="text-4xl font-black text-white italic tracking-tight">Elige un Color</h3>
            </div>

            <div className="grid grid-cols-2 gap-5 relative">
              {colors.map((c) => (
                <motion.button
                  key={c.id}
                  whileHover={{ scale: 1.05, y: -5 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onPick(c.id)}
                  className={`
                    ${c.class} h-32 rounded-[2rem] flex flex-col items-center justify-center text-white shadow-2xl border-4 border-white/20 transition-all border-b-8 relative group overflow-hidden
                  `}
                >
                  {/* Subtle inner glow */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <span className="text-xl font-black tracking-tight drop-shadow-lg uppercase italic">{c.label}</span>

                  {/* Reflective shine element */}
                  <div className="absolute -top-[100%] left-0 w-full h-[50%] bg-white/20 skew-y-12 transition-all group-hover:top-[120%] duration-700" />
                </motion.button>
              ))}
            </div>

            <div className="mt-10 text-center relative">
              <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Este color determinará el siguiente turno</p>
            </div>

            {/* Premium border gradient */}
            <div className="absolute top-0 left-0 w-full h-1.5 flex">
              <div className="flex-1 bg-uno-red" />
              <div className="flex-1 bg-uno-yellow" />
              <div className="flex-1 bg-uno-green" />
              <div className="flex-1 bg-uno-blue" />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

