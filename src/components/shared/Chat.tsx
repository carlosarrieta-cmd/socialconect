"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, User } from "lucide-react";
import { socket, emitAction } from "@/lib/uno/socket";
import { useParams } from "next/navigation";
import { loadPlayerName } from "@/lib/uno/storage";

const QUICK = ["Listo", "Empieza", "Espera", "¡Suerte!"];

export default function Chat() {
  const params = useParams<{ gameId: string }>();
  const gameId = (params?.gameId || "").toUpperCase();
  const [messages, setMessages] = useState<{ id: number, user: string, text: string, time: string, color: string }[]>([]);
  const [text, setText] = useState("");
  const [localName, setLocalName] = useState("Player");

  useEffect(() => {
    setLocalName(loadPlayerName() || "Player");

    socket.on("action-received", (action: any) => {
      if (action.type === "chat-msg") {
        setMessages((m) => [...m, {
          id: Date.now(),
          user: action.user,
          text: action.text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          color: action.user.charAt(0).toUpperCase()
        }]);
      }
    });

    return () => {
      socket.off("action-received");
    };
  }, []);

  const send = (msgText: string) => {
    const msg = msgText.trim();
    if (!msg) return;

    const newMsg = {
      id: Date.now(),
      user: localName,
      text: msg,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      color: localName.charAt(0).toUpperCase()
    };

    setMessages((m) => [...m, newMsg]);
    emitAction(gameId, { type: "chat-msg", user: localName, text: msg });
    setText("");
  };

  return (
    <div className="flex flex-col h-full bg-dark-surface font-sans text-white">
      {/* Quick Actions */}
      <div className="p-4 border-b border-white/5 bg-black/20">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {QUICK.map((q) => (
            <button
              key={q}
              onClick={() => send(q)}
              className="whitespace-nowrap px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs font-black uppercase tracking-widest text-white/40 hover:text-white hover:border-white/30 hover:bg-white/10 transition-all"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <AnimatePresence initial={false}>
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-white/10 gap-2">
              <Sparkles size={32} />
              <p className="font-black uppercase tracking-[0.2em] text-[10px]">No messages yet</p>
            </div>
          ) : (
            messages.map((m) => {
              const isMe = m.user === localName;
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, x: isMe ? 20 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex gap-4 items-start ${isMe ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 shadow-lg ${isMe ? 'bg-primary-blue text-white' : 'bg-white/5 text-white/40 border border-white/10'}`}>
                    {m.color}
                  </div>
                  <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/30">{m.user}</span>
                      <span className="text-[9px] font-bold text-white/10">{m.time}</span>
                    </div>
                    <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${isMe ? 'bg-primary-blue text-white rounded-tr-none' : 'bg-white/5 text-white/70 border border-white/5 rounded-tl-none'}`}>
                      {m.text}
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Input Area */}
      <div className="p-6 bg-black/20 border-t border-white/5">
        <form
          onSubmit={(e) => { e.preventDefault(); send(text); }}
          className="flex gap-3 items-center"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="SendMessage..."
            className="flex-1 bg-black/40 border-2 border-white/5 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-primary-blue/30 transition-all placeholder:text-white/5"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="w-12 h-12 bg-primary-blue text-white rounded-xl flex items-center justify-center hover:scale-105 active:scale-95 disabled:opacity-20 disabled:scale-100 transition-all shadow-lg shadow-primary-blue/20"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
