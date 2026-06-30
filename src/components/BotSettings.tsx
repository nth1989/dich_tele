import React from "react";
import { BotConfig } from "../types";
import { Save, Check, RefreshCw, AlertCircle, Shield, Globe, MessageSquare } from "lucide-react";
import { motion } from "motion/react";

interface BotSettingsProps {
  config: BotConfig;
  appUrl: string;
  hasGeminiKey: boolean;
  onUpdateConfig: (newConfig: BotConfig) => Promise<{ success: boolean; webhookSetupStatus: string; webhookError?: string }>;
}

export default function BotSettings({ config, appUrl, hasGeminiKey, onUpdateConfig }: BotSettingsProps) {
  const [token, setToken] = React.useState(config.botToken);
  const [targetLang, setTargetLang] = React.useState(config.targetLang);
  const [professionalTone, setProfessionalTone] = React.useState(config.professionalTone);
  const [isDraftMode, setIsDraftMode] = React.useState(config.isDraftModeByDefault);
  
  const [loading, setLoading] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState<{ type: "success" | "error" | null; message: string }>({ type: null, message: "" });

  React.useEffect(() => {
    setToken(config.botToken);
    setTargetLang(config.targetLang);
    setProfessionalTone(config.professionalTone);
    setIsDraftMode(config.isDraftModeByDefault);
  }, [config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaveStatus({ type: null, message: "" });

    try {
      const result = await onUpdateConfig({
        botToken: token.trim(),
        sourceLang: "Auto",
        targetLang,
        professionalTone,
        isDraftModeByDefault: isDraftMode,
        webhookActive: config.webhookActive
      });

      if (result.success) {
        if (result.webhookSetupStatus === "success") {
          setSaveStatus({
            type: "success",
            message: "🎉 Lưu cấu hình & Kích hoạt Webhook Telegram thành công!"
          });
        } else if (result.webhookSetupStatus === "failed") {
          setSaveStatus({
            type: "error",
            message: `⚠️ Đã lưu cấu hình nhưng không thể kết nối Webhook: ${result.webhookError || "Sai mã token hoặc lỗi Telegram API"}.`
          });
        } else if (result.webhookSetupStatus === "missing_app_url") {
          setSaveStatus({
            type: "success",
            message: "💾 Đã lưu cấu hình trên server! (Webhook không thể đặt tự động vì thiếu APP_URL ở môi trường nội bộ)."
          });
        } else {
          setSaveStatus({
            type: "success",
            message: "💾 Đã lưu cấu hình thành công!"
          });
        }
      } else {
        setSaveStatus({
          type: "error",
          message: "❌ Lỗi hệ thống: Không thể lưu cấu hình."
        });
      }
    } catch (err: any) {
      setSaveStatus({
        type: "error",
        message: `❌ Lỗi: ${err.message || "Không thể kết nối máy chủ"}`
      });
    } finally {
      setLoading(false);
    }
  };

  const languages = ["English", "Tiếng Nhật (Japanese)", "Tiếng Trung (Chinese)", "Tiếng Hàn (Korean)", "Tiếng Pháp (French)", "Tiếng Đức (German)", "Tiếng Việt (Vietnamese)"];
  
  const tones = [
    "Công sở & Lịch sự",
    "Thân thiện & Gần gũi",
    "Nghiêm túc & Trang trọng",
    "Thuyết phục & Ngoại giao",
    "Hài hước & Thú vị"
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">⚙️ Cấu Hình Telegram Bot</h3>
          <p className="text-xs text-slate-500 mt-0.5">Kết nối và điều khiển bot dịch thuật của riêng bạn</p>
        </div>
        <div className="flex items-center gap-2">
          {config.webhookActive ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-100">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Webhook: Đang Hoạt Động
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 text-slate-500 text-xs font-semibold rounded-full border border-slate-200">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
              Chưa Kết Nối Telegram
            </span>
          )}
        </div>
      </div>

      {!hasGeminiKey && (
        <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-semibold text-amber-800">Thiếu API Key Gemini</h4>
            <p className="text-xs text-amber-700 mt-1">
              Bạn cần cấu hình <code>GEMINI_API_KEY</code> trong mục <b>Settings &gt; Secrets</b> của AI Studio để bot dịch thuật có thể xử lý dịch bằng AI.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Token Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-slate-500" />
            Telegram Bot Token (từ @BotFather):
          </label>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Ví dụ: 123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono text-slate-700 placeholder:font-sans placeholder:text-slate-400"
            required
          />
        </div>

        {/* Translation Settings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              Ngôn Ngữ Mục Tiêu:
            </label>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700 bg-white"
            >
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400">
              Nhận diện tự động, chuyển đổi qua lại với ngôn ngữ này.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
              Tông Giọng Phát Triển Ý:
            </label>
            <select
              value={professionalTone}
              onChange={(e) => setProfessionalTone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700 bg-white"
            >
              {tones.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400">
              Sử dụng khi viết thảo nháp tin nhắn đi sang đối tác.
            </p>
          </div>
        </div>

        {/* Toggle Switch */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
          <div className="space-y-0.5">
            <span className="text-sm font-semibold text-slate-700 block">⚡ Bật Chế Độ Nháp Mặc Định</span>
            <span className="text-xs text-slate-500 block">
              Mọi tin nhắn thường gửi đến Bot sẽ được tự động phát triển ý chuyên nghiệp (không cần gõ lệnh <code>/draft</code>).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsDraftMode(!isDraftMode)}
            className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 focus:outline-none cursor-pointer ${
              isDraftMode ? "bg-indigo-600" : "bg-slate-300"
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow-sm transform duration-200 ${
                isDraftMode ? "translate-x-6" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Webhook Endpoint Info */}
        <div className="p-3 bg-indigo-50/50 rounded-xl text-xs space-y-1 text-slate-600 border border-indigo-50">
          <div className="flex justify-between">
            <span className="font-medium text-slate-700">Webhook URL:</span>
            <span className="font-mono text-indigo-700 truncate max-w-xs sm:max-w-md">
              {appUrl ? `${appUrl}/api/telegram-webhook` : "(Chạy trên localhost / chưa kích hoạt)"}
            </span>
          </div>
          <p className="text-[10px] text-slate-400">
            Nút 'Lưu & Kết Nối Bot' bên dưới sẽ tự động đăng ký liên kết Webhook này với Telegram.
          </p>
        </div>

        {/* Action Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm shadow-indigo-600/10 cursor-pointer disabled:opacity-50 transition-colors"
        >
          {loading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {loading ? "Đang thiết lập Webhook..." : "Lưu Cấu Hình & Kết Nối Bot"}
        </button>

        {/* Save Status Message */}
        {saveStatus.type && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-3.5 rounded-xl text-xs ${
              saveStatus.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-100"
                : "bg-red-50 text-red-800 border border-red-100"
            }`}
          >
            {saveStatus.message}
          </motion.div>
        )}
      </form>
    </motion.div>
  );
}
