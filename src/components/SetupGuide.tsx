import React from "react";
import { Send, MessageSquarePlus, Copy, ShieldCheck, Check } from "lucide-react";
import { motion } from "motion/react";

interface SetupGuideProps {
  onPasteToken: (token: string) => void;
}

export default function SetupGuide({ onPasteToken }: SetupGuideProps) {
  const [copiedStep, setCopiedStep] = React.useState<number | null>(null);

  const copyToClipboard = (text: string, stepIndex: number) => {
    navigator.clipboard.writeText(text);
    setCopiedStep(stepIndex);
    setTimeout(() => setCopiedStep(null), 2000);
  };

  const steps = [
    {
      title: "Bước 1: Tìm kiếm BotFather",
      description: "Mở ứng dụng Telegram, tìm kiếm tài khoản chính thức @BotFather (có tích xanh) hoặc nhấp vào liên kết dưới đây.",
      badge: "@BotFather",
      actionText: "Mở @BotFather trên Telegram",
      actionUrl: "https://t.me/BotFather",
      icon: <Send className="w-5 h-5 text-indigo-500" />
    },
    {
      title: "Bước 2: Tạo Bot mới",
      description: "Gửi lệnh `/newbot` để yêu cầu tạo một bot mới. BotFather sẽ hỏi bạn đặt tên hiển thị và username cho bot.",
      badge: "/newbot",
      actionText: "Sao chép lệnh /newbot",
      actionCopy: "/newbot",
      icon: <MessageSquarePlus className="w-5 h-5 text-emerald-500" />
    },
    {
      title: "Bước 3: Nhận Token API",
      description: "Sau khi tạo thành công, BotFather sẽ gửi cho bạn một đoạn mã dài gọi là 'HTTP API Token'. Sao chép token này để dán vào ô cấu hình.",
      badge: "API Token",
      actionText: "Dùng Token mẫu để dùng thử",
      actionTokenSample: "123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ",
      icon: <ShieldCheck className="w-5 h-5 text-purple-500" />
    }
  ];

  return (
    <div id="setup-guide-container" className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-800 mb-2">🤖 Hướng Dẫn Tạo Bot Telegram</h3>
      <p className="text-slate-500 text-sm mb-6">
        Chỉ mất chưa đầy 1 phút để tạo một bot hoàn chỉnh và kết nối với hệ thống dịch thuật AI.
      </p>

      <div className="space-y-6">
        {steps.map((step, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="flex gap-4 p-4 rounded-xl hover:bg-slate-50/50 transition-colors"
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center border border-slate-100">
              {step.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
                  {step.badge}
                </span>
                <h4 className="font-medium text-slate-800 text-sm sm:text-base">{step.title}</h4>
              </div>
              <p className="text-slate-500 text-xs sm:text-sm leading-relaxed mb-3">
                {step.description}
              </p>

              {step.actionUrl && (
                <a
                  href={step.actionUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors"
                >
                  {step.actionText}
                </a>
              )}

              {step.actionCopy && (
                <button
                  onClick={() => copyToClipboard(step.actionCopy!, idx)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  {copiedStep === idx ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedStep === idx ? "Đã sao chép" : step.actionText}
                </button>
              )}

              {step.actionTokenSample && (
                <button
                  onClick={() => onPasteToken(step.actionTokenSample!)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  {step.actionText}
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 bg-slate-50/50 p-4 rounded-xl">
        <h5 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">📌 Mẹo nhỏ khi dùng thử:</h5>
        <ul className="text-xs text-slate-500 space-y-1.5 list-disc pl-4">
          <li>Bạn có thể thêm bot này vào bất kỳ cuộc đối thoại nhóm nào trên Telegram.</li>
          <li>Nhớ cấp quyền Admin cho Bot trong nhóm để Bot có thể tự động đọc và dịch tin nhắn của các thành viên khác.</li>
          <li>Khi muốn bot soạn thảo chuyên nghiệp, hãy dùng lệnh: <code>/draft [nội dung]</code> hoặc bật <b>Chế độ Nháp</b> mặc định.</li>
        </ul>
      </div>
    </div>
  );
}
