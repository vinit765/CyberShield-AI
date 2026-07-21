'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, ShieldAlert, Loader2 } from 'lucide-react';
import { apiPostJson } from '@/lib/api'; 

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
}

interface ChatResponse {
  answer?: string;
  reply?: string;
}

export default function LegalAIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'ai',
      content: 'CyberShield Legal AI initialized. How can I assist with your investigation today, Officer?'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // Matches your api.ts implementation exactly
      const res = await apiPostJson<ChatResponse>('/api/legal/chat', { query: userMsg.content });
      
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: res.answer || res.reply || "No response received from Intelligence Brain."
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error: any) {
      console.error('Chat Error:', error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'ai',
        content: `Error: ${error?.message || "Connection to Intelligence Brain failed."}`
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] w-full max-w-5xl mx-auto mt-4">
      <div className="flex flex-col flex-1 grid-panel rounded-xl overflow-hidden shadow-panel">
        
        {/* Header */}
        <div className="flex items-center px-6 py-4 border-b border-border bg-surface">
          <ShieldAlert className="w-6 h-6 text-accent mr-3" />
          <div>
            <h1 className="font-semibold text-lg text-foreground">CyberShield Legal AI</h1>
            <p className="text-xs text-muted-foreground">RAG-powered intelligence query system</p>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-transparent">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
                  msg.role === 'user' ? 'bg-accent ml-3' : 'bg-elevated border border-border mr-3'
                }`}>
                  {msg.role === 'user' ? <User size={16} className="text-accent-foreground" /> : <Bot size={16} className="text-accent" />}
                </div>
                <div className={`p-4 rounded-xl ${
                  msg.role === 'user' 
                    ? 'bg-accent text-accent-foreground rounded-tr-none' 
                    : 'bg-elevated border border-border text-foreground rounded-tl-none'
                }`}>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                </div>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex flex-row items-center max-w-[80%]">
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-elevated border border-border mr-3 flex items-center justify-center">
                  <Bot size={16} className="text-accent" />
                </div>
                <div className="p-4 rounded-xl bg-elevated border border-border rounded-tl-none flex gap-1.5 h-[52px] items-center">
                  <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-border bg-surface">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Query case law, IPC sections, or intelligence data..."
              className="w-full bg-background border border-border rounded-lg pl-4 pr-12 py-3 focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-sm placeholder:text-muted-foreground text-foreground transition-all"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-2 p-2 rounded-md text-muted-foreground hover:text-accent hover:bg-elevated disabled:opacity-50 transition-colors"
            >
              {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </form>
        </div>
        
      </div>
    </div>
  );
}