import React from "react";
import { Sparkles, ArrowRight, Copy, Check, Info, FileText, ToggleLeft, ToggleRight, MessageSquareCode } from "lucide-react";
import { PlaygroundResult } from "../types";
import { motion } from "motion/react";

interface PlaygroundProps {
  currentLanguage: string;
  currentTone: string;
  onSimulateTelegramMessage?: (text: string, isDraft: boolean, result: PlaygroundResult) => void;
}

export default function Playground({ currentLanguage, currentTone, onSimulateTelegramMessage }: PlaygroundProps) {
  const [inputText, setInputText] = React.useState("toi muon xin loi vi khong the tham gia cuoc hop ngay mai. toi se gui lai bao cao som");
  const [mode, setMode] = React.useState<"draft" | "translate">("draft");
  const [tone, setTone] = React.useState(currentTone);
  const [targetLang, setTargetLang] = React.useState(currentLanguage);
  
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<PlaygroundResult | null>(null);
  const [copiedField, setCopiedField] = React.useState<string | null>(null);

  React.useEffect(() => {
    setTone(currentTone);
  }, [currentTone]);

  React.useEffect(() => {
    setTargetLang(currentLanguage);
  }, [currentLanguage]);

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/translate-playground", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          mode,
          tone,
          targetLang
        })
      });

      if (!response.ok) {
        throw new Error("Lỗi máy chủ khi dịch");
      }

      const data = await response.json();
      if (data.success) {
        const resObj: PlaygroundResult = {
          detected_lang: data.detected_lang,
          translation: data.translation,
          direct_translation: data.direct_translation,
          professional_expansion: data.professional_expansion
        };
        setResult(resObj);
        
        // Also simulate on the phone preview!
        if (onSimulateTelegramMessage) {
          onSimulateTelegramMessage(inputText, mode === "draft", resObj);
        }
      }
    } catch (error: any) {
      console.error(error);
      alert(`⚠️ Không thể kết nối với AI: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const sampleTexts = [
    {
      label: "Nháp xin lỗi muộn",
      text: "xin loi minh dang ket xe nen den muon 15p nhe",
      mode: "draft" as const
    },
    {
      label: "Nháp gửi hợp đồng",
      text: "da gui hop dong roi do nho xem va ky som giup toi nha",
      mode: "draft" as const
    },
    {
      label: "Tin nhắn tiếng Anh đến",
      text: "Hello team, we reviewed your proposal. Some terms need minor adjustments. Let's align on a quick call.",
      mode: "translate" as const
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6"
    >
      <div>
        <h3 className="text-lg font-semibold text-slate-800">🧪 Playground: Thử Nghiệm Bản Dịch AI</h3>
        <p className="text-xs text-slate-500 mt-0.5">Trải nghiệm dịch thuật và phát triển ý trước khi triển khai thực tế trên Telegram</p>
      </div>

      {/* Mode Switches */}
      <div className="flex bg-slate-100 p-1.5 rounded-xl gap-2 w-full max-w-md">
        <button
          onClick={() => setMode("draft")}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
            mode === "draft" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:text-slate-800"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Phát Triển Ý Chuyên Nghiệp (Tin đi)
        </button>
        <button
          onClick={() => setMode("translate")}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
            mode === "translate" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:text-slate-800"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Dịch Song Ngữ Đối Chiếu (Tin đến)
        </button>
      </div>

      <div className="space-y-4">
        {/* Input box */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <label className="text-xs font-semibold text-slate-700">Văn bản đầu vào (gốc hoặc nháp thô):</label>
            <div className="flex gap-2">
              {sampleTexts.map((sample, sIdx) => (
                <button
                  key={sIdx}
                  onClick={() => {
                    setInputText(sample.text);
                    setMode(sample.mode);
                  }}
                  className="text-[10px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium px-2 py-0.5 rounded transition-colors cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={3}
            placeholder={
              mode === "draft"
                ? "Gõ ý định sơ sài của bạn bằng tiếng Việt... ví dụ: 'ok toi dong y nhung can kiem tra lai'"
                : "Dán tin nhắn nhận được cần dịch... tiếng Anh, Việt, Nhật, v.v."
            }
            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700 resize-none leading-relaxed"
          />
        </div>

        {/* Override controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Ngôn ngữ đích:</span>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
            >
              <option value="English">English</option>
              <option value="Tiếng Nhật (Japanese)">Tiếng Nhật (Japanese)</option>
              <option value="Tiếng Trung (Chinese)">Tiếng Trung (Chinese)</option>
              <option value="Tiếng Hàn (Korean)">Tiếng Hàn (Korean)</option>
              <option value="Tiếng Pháp (French)">Tiếng Pháp (French)</option>
              <option value="Tiếng Đức (German)">Tiếng Đức (German)</option>
            </select>
          </div>

          {mode === "draft" && (
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Tông giọng chuyên nghiệp:</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
              >
                <option value="Công sở & Lịch sự">Công sở & Lịch sự</option>
                <option value="Thân thiện & Gần gũi">Thân thiện & Gần gũi</option>
                <option value="Nghiêm túc & Trang trọng">Nghiêm túc & Trang trọng</option>
                <option value="Thuyết phục & Ngoại giao">Thuyết phục & Ngoại giao</option>
                <option value="Hài hước & Thú vị">Hài hước & Thú vị</option>
              </select>
            </div>
          )}
        </div>

        {/* Action Button */}
        <button
          onClick={handleTranslate}
          disabled={loading || !inputText.trim()}
          className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
          ) : (
            <Sparkles className="w-4 h-4 text-amber-400" />
          )}
          {loading ? "Đang xử lý với Gemini..." : "Xử Lý Dịch Thuật & Phát Triển Ý"}
        </button>
      </div>

      {/* Result panels */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-4"
        >
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span className="text-xs font-semibold text-slate-700">Kết quả từ Gemini AI</span>
            </div>
            {result.detected_lang && (
              <span className="text-[10px] bg-slate-200 text-slate-600 font-medium px-2 py-0.5 rounded-full">
                Phát hiện: {result.detected_lang}
              </span>
            )}
          </div>

          {mode === "draft" ? (
            <div className="space-y-4">
              {/* Direct translation */}
              {result.direct_translation && (
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-500">📍 Bản dịch sát nghĩa thô ({targetLang}):</span>
                    <button
                      onClick={() => copyToClipboard(result.direct_translation!, "direct")}
                      className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-[11px] cursor-pointer"
                    >
                      {copiedField === "direct" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedField === "direct" ? "Đã sao chép" : "Sao chép"}
                    </button>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-slate-100 text-sm text-slate-600 font-mono italic">
                    {result.direct_translation}
                  </div>
                </div>
              )}

              {/* Expanded Translation */}
              {result.professional_expansion && (
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-indigo-600 flex items-center gap-1">
                      ✨ Bản Phát Triển Ý Chuyên Nghiệp ({tone}):
                    </span>
                    <button
                      onClick={() => copyToClipboard(result.professional_expansion!, "expanded")}
                      className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                    >
                      {copiedField === "expanded" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedField === "expanded" ? "Đã sao chép" : "Sao chép bản này"}
                    </button>
                  </div>
                  <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 text-sm text-indigo-900 font-medium leading-relaxed">
                    {result.professional_expansion}
                  </div>
                  <p className="text-[10px] text-slate-400 italic">
                    💡 Bản tin nhắn này đã được phát triển thêm các cấu trúc lịch thiệp (xin chào, chào mừng, chúc một ngày tốt lành, lời chúc,...) phù hợp tuyệt đối cho công sở.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Bilingual Compare */
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-500 block">Văn bản gốc:</span>
                  <div className="p-3 bg-white rounded-xl border border-slate-100 text-sm text-slate-600 min-h-[60px]">
                    {inputText}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700 block">Bản dịch tương ứng:</span>
                    <button
                      onClick={() => copyToClipboard(result.translation!, "translation")}
                      className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-[10px] cursor-pointer"
                    >
                      {copiedField === "translation" ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      {copiedField === "translation" ? "Đã sao chép" : "Sao chép"}
                    </button>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-indigo-100 text-sm text-indigo-950 font-semibold min-h-[60px]">
                    {result.translation}
                  </div>
                </div>
              </div>

              {/* Show mock bilingual response preview */}
              <div className="bg-indigo-600/5 p-3 rounded-xl border border-indigo-50 text-[11px] text-indigo-800 space-y-1">
                <span className="font-semibold block text-indigo-900 uppercase tracking-wide text-[9px]">Giao diện đối chiếu song ngữ khi hiển thị trên Telegram:</span>
                <p className="font-mono text-slate-700 leading-normal">
                  📝 <b>Đối chiếu song ngữ ({result.detected_lang || "Gốc"} ➡️ {targetLang}):</b><br />
                  💬 <i>Original:</i><br />
                  {inputText}<br /><br />
                  🔄 <i>Translated:</i><br />
                  <b>{result.translation}</b>
                </p>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
