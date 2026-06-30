import React from "react";
import { BotConfig, ChatLog, PlaygroundResult } from "./types";
import SetupGuide from "./components/SetupGuide";
import BotSettings from "./components/BotSettings";
import Playground from "./components/Playground";
import ActivityLogs from "./components/ActivityLogs";
import PhoneSimulator from "./components/PhoneSimulator";
import { motion, AnimatePresence } from "motion/react";
import { Settings, Sparkles, ClipboardList, Info, HelpCircle, ArrowRightLeft, Radio, Globe } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = React.useState<"setup" | "playground" | "logs">("setup");
  const [config, setConfig] = React.useState<BotConfig>({
    botToken: "",
    sourceLang: "Auto",
    targetLang: "English",
    professionalTone: "Công sở & Lịch sự",
    isDraftModeByDefault: false,
    webhookActive: false
  });
  const [appUrl, setAppUrl] = React.useState("");
  const [hasGeminiKey, setHasGeminiKey] = React.useState(true);
  const [logs, setLogs] = React.useState<ChatLog[]>([]);
  const [simulatedMessage, setSimulatedMessage] = React.useState<{
    inputText: string;
    isDraft: boolean;
    result: PlaygroundResult;
  } | null>(null);

  // Fetch initial configuration on mount
  const fetchConfig = async () => {
    try {
      const response = await fetch("/api/config");
      if (response.ok) {
        const data = await response.json();
        if (data.config) {
          setConfig(data.config);
        }
        setAppUrl(data.appUrl);
        setHasGeminiKey(data.hasGeminiKey);
      }
    } catch (error) {
      console.error("Failed to fetch bot config:", error);
    }
  };

  // Fetch logs
  const fetchLogs = async () => {
    try {
      const response = await fetch("/api/logs");
      if (response.ok) {
        const data = await response.json();
        setLogs(data.logs || []);
      }
    } catch (error) {
      console.error("Failed to fetch logs:", error);
    }
  };

  React.useEffect(() => {
    fetchConfig();
    fetchLogs();

    // Start auto-polling logs so the dashboard updates live if someone messages the bot on Telegram!
    const interval = setInterval(fetchLogs, 4000);
    return () => clearInterval(interval);
  }, []);

  // Update Config
  const handleUpdateConfig = async (newConfig: BotConfig) => {
    try {
      const response = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newConfig)
      });
      if (response.ok) {
        const data = await response.json();
        if (data.config) {
          setConfig(data.config);
        }
        // Refresh logs in case some setup logs were created
        fetchLogs();
        return {
          success: true,
          webhookSetupStatus: data.webhookSetupStatus,
          webhookError: data.webhookError
        };
      }
      return { success: false, webhookSetupStatus: "error" };
    } catch (error: any) {
      console.error("Failed to save configuration:", error);
      return { success: false, webhookSetupStatus: "error", webhookError: error.message };
    }
  };

  // Clear logs on server
  const handleClearLogs = async () => {
    try {
      const response = await fetch("/api/logs/clear", { method: "POST" });
      if (response.ok) {
        setLogs([]);
      }
    } catch (error) {
      console.error("Failed to clear logs:", error);
    }
  };

  // Handle simulations from sandbox playground
  const handleSimulateTelegramMessage = (text: string, isDraft: boolean, result: PlaygroundResult) => {
    setSimulatedMessage({
      inputText: text,
      isDraft,
      result
    });
    // Add local fake log temporarily for visual continuity
    const newFakeLog: ChatLog = {
      id: `fake-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      chatName: "Playground Test Chat",
      sender: "Sandbox User",
      messageType: isDraft ? "outgoing_draft" : "incoming",
      originalText: text,
      detectedLang: result.detected_lang || "Tự động phát hiện",
      translatedText: isDraft ? (result.direct_translation || "") : (result.translation || ""),
      expandedText: result.professional_expansion,
      status: "success"
    };
    setLogs((prev) => [newFakeLog, ...prev]);
  };

  // Bot Display Name Helper
  const botDisplayName = config.botToken ? `Bot (${config.botToken.split(":")[0]})` : "TranslateBot 🤖";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased">
      {/* Top Banner Header */}
      <header className="bg-white border-b border-slate-100 py-4 px-6 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/10">
              <ArrowRightLeft className="w-5 h-5 stroke-[2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">TeleTranslate AI</h1>
                <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full uppercase">
                  Fullstack Node
                </span>
              </div>
              <p className="text-xs text-slate-500">Cổng điều khiển & Giám sát Bot Dịch thuật Song ngữ Telegram</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {config.webhookActive ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-100">
                <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-500" />
                Live: Webhook Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-semibold rounded-lg border border-amber-100">
                <Info className="w-3.5 h-3.5 text-amber-500" />
                Offline: Setup required
              </span>
            )}

            {hasGeminiKey ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-100">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                Gemini 3.5 AI Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 text-xs font-semibold rounded-lg border border-red-100 animate-bounce">
                ⚠️ Cần cấu hình API Key
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Interactive / Configuration Column */}
        <section className="lg:col-span-8 space-y-6">
          
          {/* Dashboard Summary State Badge */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Ngôn ngữ đích</span>
              <span className="text-sm font-semibold text-slate-800 flex items-center gap-1">
                <Globe className="w-4 h-4 text-indigo-500 shrink-0" />
                {config.targetLang}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Phong cách ý</span>
              <span className="text-sm font-semibold text-slate-800 truncate block">
                {config.professionalTone}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Chế độ mặc định</span>
              <span className={`text-xs font-bold ${config.isDraftModeByDefault ? "text-indigo-600" : "text-slate-500"}`}>
                {config.isDraftModeByDefault ? "🟢 Auto-Phát triển ý" : "🔵 Dịch song ngữ"}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Tổng giao dịch</span>
              <span className="text-sm font-semibold text-slate-800">
                {logs.length} tin nhắn
              </span>
            </div>
          </div>

          {/* Navigation Control Tabs */}
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab("setup")}
              className={`py-2.5 px-4 text-xs sm:text-sm font-semibold cursor-pointer transition-all border-b-2 flex items-center gap-2 ${
                activeTab === "setup"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Settings className="w-4 h-4" />
              1. Cài Đặt & Kết Nối Bot
            </button>
            <button
              onClick={() => setActiveTab("playground")}
              className={`py-2.5 px-4 text-xs sm:text-sm font-semibold cursor-pointer transition-all border-b-2 flex items-center gap-2 ${
                activeTab === "playground"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              2. Thử Nghiệm Sandbox
            </button>
            <button
              onClick={() => setActiveTab("logs")}
              className={`py-2.5 px-4 text-xs sm:text-sm font-semibold cursor-pointer transition-all border-b-2 flex items-center gap-2 ${
                activeTab === "logs"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              3. Lịch Sử & Hoạt Động
              {logs.length > 0 && (
                <span className="bg-indigo-100 text-indigo-800 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                  {logs.length}
                </span>
              )}
            </button>
          </div>

          {/* Render Active View Tab */}
          <div className="min-h-[400px]">
            <AnimatePresence mode="wait">
              {activeTab === "setup" && (
                <motion.div
                  key="setup"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-6"
                >
                  <BotSettings
                    config={config}
                    appUrl={appUrl}
                    hasGeminiKey={hasGeminiKey}
                    onUpdateConfig={handleUpdateConfig}
                  />
                  <SetupGuide onPasteToken={(token) => setConfig((prev) => ({ ...prev, botToken: token }))} />
                </motion.div>
              )}

              {activeTab === "playground" && (
                <motion.div
                  key="playground"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <Playground
                    currentLanguage={config.targetLang}
                    currentTone={config.professionalTone}
                    onSimulateTelegramMessage={handleSimulateTelegramMessage}
                  />
                </motion.div>
              )}

              {activeTab === "logs" && (
                <motion.div
                  key="logs"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <ActivityLogs
                    logs={logs}
                    onFetchLogs={fetchLogs}
                    onClearLogs={handleClearLogs}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Right High-Fidelity Smartphone Simulator Column */}
        <aside className="lg:col-span-4 sticky top-24 flex flex-col items-center justify-center py-6 lg:py-0">
          <div className="text-center mb-4 hidden lg:block">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Mô Phỏng Trực Quan</span>
            <p className="text-[11px] text-slate-500">Mẫu tin nhắn hiển thị song đối so sánh trên Telegram</p>
          </div>
          <PhoneSimulator
            botName={botDisplayName}
            targetLang={config.targetLang}
            currentTone={config.professionalTone}
            simulatedMessage={simulatedMessage}
          />
        </aside>

      </main>

      {/* Footer copyright */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-12 text-center text-xs text-slate-400">
        <p>© 2026 TeleTranslate AI • Được hỗ trợ bởi Gemini Flash 3.5 và Antigravity AI Engine.</p>
        <p className="mt-1">Tự động dịch song ngữ đối chiếu trực tiếp & Hoạch định tin nhắn chuyên nghiệp.</p>
      </footer>
    </div>
  );
}
