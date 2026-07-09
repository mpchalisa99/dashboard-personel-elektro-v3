import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Sparkles, X, RefreshCw, Trash2 } from "lucide-react";

interface Message {
  role: "user" | "model";
  text: string;
}

const SUGGESTIONS = [
  "Berapa jumlah personel di setiap sub-korps?",
  "Siapa saja Letkol di sub-korps Radar?",
  "Tampilkan personel yang sedang menempuh Pendidikan",
  "Siapa saja perwira lulusan AAU tahun 2018?"
];

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      text: "Siap! Saya adalah Asisten AI Pembinaan Profesi Elektronika TNI AU. Ada yang bisa saya bantu terkait analisis database kekuatan personel hari ini?"
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend?: string) => {
    const prompt = textToSend || inputValue;
    if (!prompt.trim() || isLoading) return;

    // Add user message
    const newMsg: Message = { role: "user", text: prompt };
    setMessages((prev) => [...prev, newMsg]);
    if (!textToSend) setInputValue("");
    setIsLoading(true);

    try {
      // Collect history
      const history = messages.slice(1).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: prompt,
          chatHistory: history,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setMessages((prev) => [...prev, { role: "model", text: data.text }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "model", text: `Mohon maaf, terjadi kendala: ${data.error}` },
        ]);
      }
    } catch (error: any) {
      setMessages((prev) => [
        ...prev,
        { role: "model", text: `Gagal menghubungi asisten AI. Pastikan server aktif.` },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: "model",
        text: "Siap! Obrolan telah dibersihkan. Ada analisis kekuatan personel lain yang ingin Anda diskusikan?"
      }
    ]);
  };

  // Helper to render markdown-like table & bullet highlights
  const renderMessageText = (text: string) => {
    // Check if contains markdown tables
    if (text.includes("|") && text.includes("-|-")) {
      const lines = text.split("\n");
      let isTable = false;

      return (
        <div className="space-y-3 overflow-x-auto w-full">
          {lines.map((line, lIdx) => {
            const isRow = line.trim().startsWith("|") && line.trim().endsWith("|");
            if (isRow) {
              if (line.includes("-|-")) return null; // skip divider line
              const cells = line.split("|").map(c => c.trim()).filter((_, i, a) => i > 0 && i < a.length - 1);
              return (
                <div key={lIdx} className={`grid gap-2 border-b border-zinc-800 py-2 text-xs font-mono ${!isTable ? "bg-zinc-800 text-white font-bold px-2.5 rounded-t-lg" : "text-zinc-300 hover:bg-zinc-850/50 px-2.5"}`}>
                  {cells.map((cell, cIdx) => (
                    <span key={cIdx}>{cell}</span>
                  ))}
                  {(() => { isTable = true; return null; })()}
                </div>
              );
            } else {
              isTable = false;
              // format bold, italics etc.
              return <p key={lIdx} className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed" dangerouslySetInnerHTML={{ __html: formatBoldAndLists(line) }} />;
            }
          })}
        </div>
      );
    }

    return (
      <div className="space-y-1.5 text-xs text-zinc-300 whitespace-pre-line leading-relaxed" dangerouslySetInnerHTML={{ __html: formatBoldAndLists(text) }} />
    );
  };

  const formatBoldAndLists = (str: string) => {
    // format **bold**
    let formatted = str.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    // format * bullet points
    if (formatted.trim().startsWith("* ")) {
      formatted = `<li class="list-disc ml-4 mt-1 text-zinc-300">${formatted.trim().substring(2)}</li>`;
    }
    return formatted;
  };

  return (
    <>
      {/* Floating Chat Trigger Button */}
      <button
        id="ai-trigger-floating"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 p-4 bg-zinc-900 text-emerald-400 rounded-full shadow-2xl border border-zinc-800 hover:bg-zinc-800 hover:text-white hover:scale-105 transition-all flex items-center justify-center gap-2 group z-40 cursor-pointer"
      >
        <Sparkles className="w-5 h-5 animate-pulse text-emerald-400" />
        <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-out font-black text-xs uppercase tracking-wider">
          Asisten AI Profesi
        </span>
      </button>

      {/* Slide-over Drawer Backdrop */}
      {isOpen && (
        <div
          id="ai-backdrop"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs z-40"
        />
      )}

      {/* Drawer Panel */}
      <div
        id="ai-panel"
        className={`fixed top-0 right-0 h-full w-full sm:w-[450px] bg-zinc-950 border-l border-zinc-800 shadow-2xl flex flex-col justify-between z-50 transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="bg-zinc-900 text-white p-4 flex items-center justify-between border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-emerald-400 animate-pulse" />
            <div>
              <h3 className="text-sm font-black tracking-wide">Asisten AI Elektronika</h3>
              <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">Pakar Analisis Profesi TNI AU</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              id="ai-clear-btn"
              onClick={clearChat}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Bersihkan Obrolan"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              id="ai-close-btn"
              onClick={() => setIsOpen(false)}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message Panel */}
        <div className="flex-1 overflow-y-auto p-4 bg-zinc-950 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 shadow-md border ${
                  msg.role === "user"
                    ? "bg-emerald-950/40 text-emerald-300 border-emerald-900/50 rounded-br-none"
                    : "bg-zinc-900 text-zinc-100 border border-zinc-800 rounded-bl-none"
                }`}
              >
                {msg.role === "user" ? (
                  <p className="text-xs leading-relaxed whitespace-pre-line font-bold text-emerald-300">{msg.text}</p>
                ) : (
                  renderMessageText(msg.text)
                )}
              </div>
              <span className="text-[9px] text-zinc-500 font-extrabold mt-1 font-mono px-1">
                {msg.role === "user" ? "USER" : "AI ASISTEN"}
              </span>
            </div>
          ))}

          {/* Thinking spinner */}
          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-zinc-400 font-semibold p-2 bg-zinc-900 border border-zinc-800 rounded-lg max-w-[220px] shadow-sm">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              <span>Memproses analisis kekuatan...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* suggestion and inputs */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950 space-y-3">
          {/* Suggestion Chips */}
          {messages.length === 1 && (
            <div>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Rekomendasi Analisis:</p>
              <div className="flex flex-col gap-1.5">
                {SUGGESTIONS.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(s)}
                    className="p-2 text-left bg-zinc-900 border border-zinc-800 rounded-xl text-[11px] text-zinc-300 hover:bg-zinc-850 hover:text-emerald-400 hover:border-emerald-500/40 transition-all font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="truncate">{s}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Form input */}
          <form
            id="ai-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              id="ai-chat-input"
              type="text"
              placeholder="Tanyakan analisis kekuatan personel..."
              className="flex-1 border border-zinc-850 rounded-xl px-3.5 py-2 text-xs focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:bg-zinc-950 text-white placeholder-zinc-500 bg-zinc-900"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <button
              id="ai-send-btn"
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="p-2.5 bg-emerald-600 text-white border border-emerald-500 rounded-xl hover:bg-emerald-500 hover:brightness-110 transition-all disabled:opacity-40 disabled:hover:bg-emerald-600 cursor-pointer flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

