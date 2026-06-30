import React from "react";
import { Send, Menu, ShieldCheck, Smile, MoreVertical, Wifi, Battery, Check } from "lucide-react";
import { PlaygroundResult } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface PhoneMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  isBilingual?: boolean;
  isDraftExpansion?: boolean;
  timestamp: string;
  originalText?: string;
  translation?: string;
  expandedText?: string;
  tone?: string;
}

interface PhoneSimulatorProps {
  botName: string;
  targetLang: string;
  currentTone: string;
  simulatedMessage?: {
    inputText: string;
    isDraft: boolean;
    result: PlaygroundResult;
  } | null;
}

export default function PhoneSimulator({ botName, targetLang, currentTone, simulatedMessage }: PhoneSimulatorProps) {
  const [messages, setMessages] = React.useState<PhoneMessage[]>([
    {
      id: "1",
      sender: "bot",
      text: "👋 Xin chào! Tôi là Bot Dịch Thuật & Soạn Thảo Chuyên Nghiệp. Hãy gửi tin nhắn để tôi hỗ trợ dịch đối chiếu song ngữ nhé!",
      timestamp: "12:00"
    },
    {
      id: "2",
      sender: "user",
      text: "hello! Can we meet at 2 PM tomorrow to discuss the contract?",
      timestamp: "12:01"
    },
    {
      id: "3",
      sender: "bot",
      text: "📝 <b>Đối chiếu song ngữ (Tiếng Anh ➡️ Tiếng Việt):</b>\n\n💬 <i>Original:</i>\nhello! Can we meet at 2 PM tomorrow to discuss the contract?\n\n🔄 <i>Translated:</i>\n<b>Xin chào! Chúng ta có thể gặp nhau lúc 2 giờ chiều mai để thảo luận về hợp đồng không?</b>",
      isBilingual: true,
      originalText: "hello! Can we meet at 2 PM tomorrow to discuss the contract?",
      translation: "Xin chào! Chúng ta có thể gặp nhau lúc 2 giờ chiều mai để thảo luận về hợp đồng không?",
      timestamp: "12:01"
    }
  ]);

  const [inputVal, setInputVal] = React.useState("");
  const chatEndRef = React.useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle incoming simulated messages from the playground
  React.useEffect(() => {
    if (simulatedMessage) {
      const { inputText, isDraft, result } = simulatedMessage;
      const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      
      const userMsg: PhoneMessage = {
        id: `user-${Date.now()}`,
        sender: "user",
        text: inputText,
        timestamp: timeStr
      };

      let botResponseText = "";
      let botMsg: PhoneMessage;

      if (isDraft) {
        botResponseText = `💼 <b>PHÁT TRIỂN Ý CHUYÊN NGHIỆP (${currentTone})</b>\n\n💡 <i>Ý gốc:</i>\n<code>${inputText}</code>\n\n🎯 <i>Dịch trực tiếp:</i>\n<code>${result.direct_translation}</code>\n\n✨ <b>Tin nhắn gửi đi:</b>\n<pre>${result.professional_expansion}</pre>`;
        
        botMsg = {
          id: `bot-${Date.now()}`,
          sender: "bot",
          text: botResponseText,
          isDraftExpansion: true,
          originalText: inputText,
          translation: result.direct_translation,
          expandedText: result.professional_expansion,
          tone: currentTone,
          timestamp: timeStr
        };
      } else {
        botResponseText = `📝 <b>Đối chiếu song ngữ (${result.detected_lang || "Gốc"} ➡️ ${result.detected_lang === "Tiếng Việt" ? targetLang : "Tiếng Việt"}):</b>\n\n💬 <i>Original:</i>\n${inputText}\n\n🔄 <i>Translated:</i>\n<b>${result.translation}</b>`;
        
        botMsg = {
          id: `bot-${Date.now()}`,
          sender: "bot",
          text: botResponseText,
          isBilingual: true,
          originalText: inputText,
          translation: result.translation,
          timestamp: timeStr
        };
      }

      setMessages((prev) => [...prev, userMsg, botMsg]);
    }
  }, [simulatedMessage]);

  const handleSendLocalMessage = () => {
    if (!inputVal.trim()) return;
    const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    
    const userMsg: PhoneMessage = {
      id: `local-user-${Date.now()}`,
      sender: "user",
      text: inputVal,
      timestamp: timeStr
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal("");

    // Simple bot reply echo simulation
    setTimeout(() => {
      const botMsg: PhoneMessage = {
        id: `local-bot-${Date.now()}`,
        sender: "bot",
        text: `🤖 <i>Tôi đã nhận tin nhắn "${inputVal}". Bạn hãy kết nối Token API thực sự của bot hoặc chuyển sang tab <b>Playground</b> để trải nghiệm dịch thuật AI đầy đủ nhé!</i>`,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, botMsg]);
    }, 1000);
  };

  return (
    <div className="w-[320px] h-[600px] bg-slate-950 rounded-[40px] p-3 shadow-xl border-4 border-slate-800 flex flex-col relative overflow-hidden shrink-0 mx-auto select-none">
      {/* Speaker and notch */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-28 h-5 bg-slate-900 rounded-b-2xl flex items-center justify-center z-20">
        <div className="w-12 h-1 bg-slate-700 rounded-full mb-1"></div>
      </div>

      {/* Top Mobile Status Bar */}
      <div className="flex justify-between items-center px-6 pt-1 text-[10px] font-bold text-white z-10 select-none">
        <span>18:22</span>
        <div className="flex items-center gap-1.5">
          <Wifi className="w-3 h-3" />
          <span className="text-[9px]">5G</span>
          <Battery className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Screen Frame Content */}
      <div className="flex-1 rounded-[30px] bg-slate-100 flex flex-col overflow-hidden relative mt-2">
        {/* Telegram App Header */}
        <div className="bg-slate-800 text-white px-3 py-2 flex items-center justify-between shadow-sm z-10 pt-3">
          <div className="flex items-center gap-2">
            <Menu className="w-4 h-4 text-slate-300" />
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-400 flex items-center justify-center font-bold text-sm shadow-sm">
                🤖
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-800"></span>
            </div>
            <div>
              <h4 className="text-xs font-bold truncate w-28 text-slate-100">{botName || "TranslateBot"}</h4>
              <span className="text-[9px] text-slate-300 block">bot dịch thuật</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <MoreVertical className="w-4 h-4 text-slate-300" />
          </div>
        </div>

        {/* Telegram Chat Wallpaper Pattern */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#eef1f5] flex flex-col relative select-text">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`max-w-[85%] rounded-2xl p-2.5 text-xs shadow-sm leading-normal flex flex-col space-y-1 ${
                  msg.sender === "user"
                    ? "bg-indigo-600 text-white rounded-tr-none align-self-end self-end ml-auto"
                    : "bg-white text-slate-800 rounded-tl-none mr-auto"
                }`}
              >
                {/* Regular HTML Rendering or plain text */}
                {msg.isBilingual ? (
                  <div className="space-y-1">
                    <span className="text-[10px] text-indigo-600 font-bold block border-b border-slate-100 pb-1">
                      📝 Dịch song ngữ đối chiếu:
                    </span>
                    <p className="text-slate-500 italic">“{msg.originalText}”</p>
                    <p className="text-slate-800 font-bold mt-1 bg-indigo-50/50 p-1.5 rounded-lg">
                      👉 {msg.translation}
                    </p>
                  </div>
                ) : msg.isDraftExpansion ? (
                  <div className="space-y-1.5">
                    <span className="text-[9px] text-teal-600 font-bold block uppercase tracking-wider">
                      💼 Bản Phát triển ý ({msg.tone}):
                    </span>
                    <div className="text-[10px] bg-slate-50 p-1 rounded text-slate-500">
                      Ý gốc: {msg.originalText}
                    </div>
                    <div className="text-[10px] bg-slate-100 p-1 rounded font-mono text-slate-600">
                      Dịch thô: {msg.translation}
                    </div>
                    <div className="text-slate-900 font-semibold bg-emerald-50 p-2 rounded-lg border border-emerald-100 font-mono mt-1 text-[11px] select-all cursor-pointer">
                      {msg.expandedText}
                    </div>
                    <span className="text-[8px] text-slate-400 block text-right mt-1">Tap to Copy</span>
                  </div>
                ) : (
                  <p dangerouslySetInnerHTML={{ __html: msg.text }}></p>
                )}

                <span className={`text-[8px] self-end mt-0.5 block ${msg.sender === "user" ? "text-indigo-200" : "text-slate-400"}`}>
                  {msg.timestamp} {msg.sender === "user" && <Check className="w-2.5 h-2.5 inline ml-0.5" />}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={chatEndRef}></div>
        </div>

        {/* Telegram Chat Input Bar */}
        <div className="p-2 bg-white flex items-center gap-1.5 border-t border-slate-100">
          <Smile className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSendLocalMessage();
            }}
            placeholder="Viết tin nhắn cho bot..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-slate-300"
          />
          <button
            onClick={handleSendLocalMessage}
            className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 cursor-pointer hover:bg-indigo-700 transition-colors"
          >
            <Send className="w-3.5 h-3.5 transform rotate-45 -translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Safe Area Home Indicator */}
      <div className="w-32 h-1.5 bg-slate-800 rounded-full mx-auto mt-2 shrink-0"></div>
    </div>
  );
}
