import React from "react";
import { ChatLog } from "../types";
import { Search, RefreshCw, Trash2, Download, AlertCircle, CheckCircle, MessageCircle, FileSpreadsheet, ArrowRightLeft } from "lucide-react";
import { motion } from "motion/react";

interface ActivityLogsProps {
  logs: ChatLog[];
  onFetchLogs: () => void;
  onClearLogs: () => Promise<void>;
}

export default function ActivityLogs({ logs, onFetchLogs, onClearLogs }: ActivityLogsProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<"all" | "incoming" | "outgoing_draft">("all");
  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onFetchLogs();
    setTimeout(() => setRefreshing(false), 800);
  };

  const handleClear = async () => {
    if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử hoạt động không?")) {
      await onClearLogs();
    }
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `telegram_bot_translation_logs_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Filter logs
  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.originalText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.translatedText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.chatName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.sender.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.expandedText && log.expandedText.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesType = typeFilter === "all" ? true : log.messageType === typeFilter;

    return matchesSearch && matchesType;
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">📋 Nhật Ký Hoạt Động Của Bot</h3>
          <p className="text-xs text-slate-500 mt-0.5">Danh sách các tin nhắn đã dịch qua lại trực tiếp trên Telegram</p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex-1 sm:flex-none py-1.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 text-slate-600 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Làm mới
          </button>
          <button
            onClick={handleExport}
            disabled={logs.length === 0}
            className="flex-1 sm:flex-none py-1.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 text-slate-600 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất dữ liệu
          </button>
          <button
            onClick={handleClear}
            disabled={logs.length === 0}
            className="flex-1 sm:flex-none py-1.5 px-3 rounded-xl border border-red-100 text-xs font-semibold hover:bg-red-50 text-red-600 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Xóa hết
          </button>
        </div>
      </div>

      {/* Filter and Search controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative col-span-2">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tin nhắn, người gửi, nhóm chat..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as any)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-600 focus:outline-none bg-white"
        >
          <option value="all">Tất cả loại tin nhắn</option>
          <option value="incoming">Tin đến (Song ngữ đối chiếu)</option>
          <option value="outgoing_draft">Tin đi (Nháp chuyên nghiệp)</option>
        </select>
      </div>

      {/* Logs rendering */}
      {filteredLogs.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-100 text-slate-400 space-y-2">
          <MessageCircle className="w-8 h-8 mx-auto stroke-[1.5]" />
          <p className="text-sm">Chưa ghi nhận sự kiện hoạt động nào.</p>
          <p className="text-xs">Bot sẽ bắt đầu ghi nhật ký khi bạn nhắn tin trên Telegram hoặc dùng thử ở tab Playground!</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
          {filteredLogs.map((log) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl border border-slate-100 bg-white hover:border-slate-200 transition-all space-y-3 shadow-sm"
            >
              {/* Top Meta row */}
              <div className="flex justify-between items-start gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 text-xs sm:text-sm">{log.chatName}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500 text-xs">{log.sender}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400">
                    <span>🕒 {log.timestamp}</span>
                    <span>•</span>
                    {log.messageType === "incoming" ? (
                      <span className="text-indigo-600 font-semibold flex items-center gap-1">
                        <ArrowRightLeft className="w-3 h-3" />
                        Song Ngữ Đối Chiếu
                      </span>
                    ) : (
                      <span className="text-teal-600 font-semibold flex items-center gap-1">
                        <ArrowRightLeft className="w-3 h-3" />
                        Phát Triển Ý Nháp
                      </span>
                    )}
                  </div>
                </div>

                {log.status === "success" ? (
                  <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-full">
                    <CheckCircle className="w-3 h-3" />
                    Thành công
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] bg-red-50 text-red-700 font-semibold px-2 py-0.5 rounded-full">
                    <AlertCircle className="w-3 h-3" />
                    Thất bại
                  </span>
                )}
              </div>

              {/* Translation comparison visual card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
                {/* Original content block */}
                <div className="p-3 bg-slate-50 rounded-lg space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                    <span>VĂN BẢN GỐC</span>
                    {log.detectedLang && <span>({log.detectedLang})</span>}
                  </div>
                  <p className="text-slate-700 font-medium whitespace-pre-wrap">{log.originalText}</p>
                </div>

                {/* Translated/Expanded content block */}
                <div className="p-3 bg-indigo-50/30 border border-indigo-50/50 rounded-lg space-y-1">
                  <div className="flex justify-between text-[10px] text-indigo-500 font-semibold">
                    <span>{log.messageType === "incoming" ? "BẢN DỊCH SONG NGỮ" : "BẢN DỊCH PHÁT TRIỂN Ý"}</span>
                  </div>
                  <p className="text-indigo-950 font-bold whitespace-pre-wrap">{log.translatedText}</p>
                  
                  {log.expandedText && (
                    <div className="mt-2 pt-2 border-t border-indigo-100/50">
                      <span className="text-[9px] text-teal-600 font-bold block uppercase mb-0.5">💎 Draft Ý Chuyên Nghiệp:</span>
                      <p className="text-teal-900 font-medium font-mono bg-white p-1.5 rounded border border-teal-50 leading-relaxed text-[11px]">
                        {log.expandedText}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Error block if any */}
              {log.errorMessage && (
                <div className="p-2.5 bg-red-50 rounded-lg text-[11px] text-red-700 flex gap-2 items-start border border-red-100">
                  <AlertCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Chi tiết lỗi:</span> {log.errorMessage}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
