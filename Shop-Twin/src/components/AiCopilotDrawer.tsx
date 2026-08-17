import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import { useOwnerAccess } from "../context/OwnerAccessContext";
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  Lightbulb,
  ArrowRight,
  TrendingUp,
  Package,
  Receipt,
  RotateCcw,
} from "lucide-react";

interface AiCopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

export const AiCopilotDrawer: React.FC<AiCopilotDrawerProps> = ({ isOpen, onClose }) => {
  const { products, invoices, expenses, customers, suppliers, profile } = useBusiness();
  const { isOwnerVerified, requestOwnerAccess } = useOwnerAccess();

  const [inputQuery, setInputQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-1",
      sender: "ai",
      text: `Hello! I am your Shop Twin AI Business Advisor. I'm connected in real-time to your ${products.length} catalog products, GST invoices, and financial ledgers. Ask me anything about stock prediction, tax optimizations, pricing decisions, or marketing!`,
      timestamp: "Just now",
    },
  ]);

  const quickPrompts = [
    "What are my top 3 most profitable products?",
    "How much GST liability do I have to pay this month?",
    "Which products are at risk of running out of stock?",
    "How can I cut marketing expenses without losing sales?",
  ];

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: "user-" + Date.now(),
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai/business-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          contextData: {
            profile,
            products,
            suppliers,
            ...(isOwnerVerified
              ? {
                  invoices,
                  expenses,
                  customers,
                }
              : {}),
          },
          chatHistory: messages.map((message) => ({
            sender: message.sender,
            text: message.text,
          })),
        }),
      });

      if (response.status === 401) {
        const unlocked = await requestOwnerAccess();
        if (unlocked) {
          setMessages((prev) => [
            ...prev,
            {
              id: "ai-" + Date.now(),
              sender: "ai",
              text: "Owner access is now unlocked. Please send your finance question again so I can use the protected business data.",
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            },
          ]);
        }
        return;
      }

      const data = await response.json();
      const aiReplyText = data.reply || "I couldn't generate a useful answer just now.";

      setMessages((prev) => [
        ...prev,
        {
          id: "ai-" + Date.now(),
          sender: "ai",
          text: aiReplyText,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: "ai-" + Date.now(),
          sender: "ai",
          text: "I could not reach the business intelligence service. Please try again in a moment.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 bg-white shadow-2xl border-l border-slate-100 flex flex-col justify-between animate-in slide-in-from-right duration-300">
      {/* Drawer Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-[#4F46E5] text-white">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-white/20 text-white backdrop-blur-xs">
            <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold text-sm">Shop Twin AI Advisor</h3>
            <div className="flex items-center space-x-1 text-[10px] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
              <span>Online • Live Data Sync</span>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start space-x-2 ${
              m.sender === "user" ? "flex-row-reverse space-x-reverse" : "flex-row"
            }`}
          >
            <div
              className={`p-2 rounded-full shrink-0 ${
                m.sender === "user" ? "bg-[#4F46E5] text-white" : "bg-indigo-50 text-[#4F46E5]"
              }`}
            >
              {m.sender === "user" ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
            </div>

            <div
              className={`p-3.5 rounded-2xl max-w-[82%] leading-relaxed ${
                m.sender === "user"
                  ? "bg-[#4F46E5] text-white rounded-tr-none font-medium"
                  : "bg-slate-50 text-slate-800 rounded-tl-none border border-slate-100 shadow-2xs"
              }`}
            >
              <p className="whitespace-pre-line">{m.text}</p>
              <span className="text-[9px] opacity-60 block mt-1 text-right">{m.timestamp}</span>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center space-x-2 text-slate-400 text-xs py-2">
            <Bot className="h-3.5 w-3.5 animate-spin text-[#4F46E5]" />
            <span>Shop Twin AI is analyzing business data...</span>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="p-3.5 bg-slate-50 border-t border-slate-100 space-y-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
          <span>Ask Quick Questions</span>
        </div>
        {!isOwnerVerified && (
          <div className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
            Financial insights stay limited until owner access is unlocked.
          </div>
        )}
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              className="text-[10px] px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 hover:text-[#4F46E5] border border-slate-200/70 text-slate-700 font-medium text-left transition cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-3.5 border-t border-slate-100 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            placeholder="Ask AI about revenue, stock, taxes..."
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          <button
            type="submit"
            disabled={!inputQuery.trim() || isLoading}
            className="p-2.5 bg-[#4F46E5] hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl transition cursor-pointer shadow-xs"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
