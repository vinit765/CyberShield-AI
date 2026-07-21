"use client";

import { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Loader2, Shield, User } from "lucide-react";

interface Message {
  role: "user" | "ai";
  text: string;
}

export default function LegalCopilotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "ai",
      text: "CyberShield Legal AI Initialized.\nHow can I assist with your investigation today, Officer?",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scrolls the drawer to the latest answer when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userQuery = input.trim();
    setInput("");
    
    // 1. Append User Message to UI
    setMessages((prev) => [...prev, { role: "user", text: userQuery }]);
    setIsLoading(true);

    try {
      // 2. Connect directly to your running FastAPI Server
      // Adjust this URL if your endpoint path differs (e.g., /api/chat instead of /intelligence/chat)
      const response = await fetch(`http://localhost:8000/intelligence/chat?query=${encodeURIComponent(userQuery)}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Backend connection failed");
      }

      const data = await response.json();
      
      // Adapt key based on your FastAPI response payload structure (e.g., data.response or data.answer)
      const aiAnswer = data.answer || data.response || data.text || "No legible response returned.";

      setMessages((prev) => [...prev, { role: "ai", text: aiAnswer }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: "SYSTEM ERROR: Could not connect to the backend intelligence cluster. Please verify that your FastAPI server terminal is active.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* 1. FLOATING ACTION BUTTON */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl transition-all duration-300 z-50 flex items-center gap-2 group
        ${isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100 bg-blue-600 hover:bg-blue-700 hover:scale-105 text-white animate-bounce-slow"}`}
      >
        <MessageSquare size={22} />
        <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-500 ease-in-out text-sm font-medium tracking-wide whitespace-nowrap">
          Legal Copilot
        </span>
      </button>

      {/* 2. SLIDING SIDE PANEL PANEL (Wider width for comfortable legal reading) */}
      <div
        className={`fixed top-0 right-0 h-full w-[460px] max-w-[100vw] bg-slate-900 border-l border-slate-800 shadow-2xl transform transition-transform duration-300 ease-in-out z-50 flex flex-col font-sans
        ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* PANEL HEADER */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/10 rounded-lg text-blue-500 border border-blue-500/20">
              <Shield size={18} className="animate-pulse" />
            </div>
            <div>
              <h2 className="text-white text-sm font-semibold tracking-wide">CyberShield Legal AI</h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50"></span>
                <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Intelligence Core Active</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-slate-800 border border-transparent hover:border-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {/* MESSAGES LAYER */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/40 custom-scrollbar">
          {messages.map((msg, index) => (
            <div key={index} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {/* AI Profile Avatar placement */}
              {msg.role === "ai" && (
                <div className="w-7 h-7 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-blue-400 shrink-0 shadow-sm">
                  <Shield size={14} />
                </div>
              )}

              {/* Message Box Containers */}
              <div
                className={`text-sm max-w-[82%] p-3.5 shadow-md leading-relaxed whitespace-pre-wrap tracking-wide
                ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white rounded-2xl rounded-tr-sm"
                    : "bg-slate-900/90 border border-slate-800 text-slate-200 rounded-2xl rounded-tl-sm font-medium"
                }`}
              >
                {msg.text}
              </div>

              {/* User Profile Avatar placement */}
              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-md bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0 shadow-sm">
                  <User size={14} />
                </div>
              )}
            </div>
          ))}

          {/* ASYNC PIPELINE WAITING STATE INDICATOR */}
          {isLoading && (
            <div className="flex gap-3 justify-start items-center">
              <div className="w-7 h-7 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-blue-400 shrink-0">
                <Loader2 size={14} className="animate-spin" />
              </div>
              <div className="bg-slate-900/50 border border-slate-800 text-xs text-slate-400 px-4 py-2.5 rounded-xl flex items-center gap-2">
                <span>Querying local vector structures...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* STICKY FOOTER INPUT CONTROLLER */}
        <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-900/70 backdrop-blur-md">
          <div className="relative flex items-center bg-slate-950 border border-slate-800 rounded-xl transition-all focus-within:border-blue-500/50 focus-within:ring-1 focus-within:ring-blue-500/30 px-3 py-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Query case law, IPC sections, or intelligence data..."
              disabled={isLoading}
              className="flex-1 bg-transparent text-slate-200 placeholder-slate-500 text-xs py-3 pr-10 focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-2 p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-all disabled:opacity-30 disabled:bg-slate-800 disabled:text-slate-600"
            >
              <Send size={14} />
            </button>
          </div>
          <div className="text-center text-[10px] text-slate-500 mt-2 tracking-wide">
            Authorized Law Enforcement Personnel System Only
          </div>
        </form>
      </div>

      {/* 3. BACKGROUND BLUR OVERLAY MASK */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] z-40 transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}