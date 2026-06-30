import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client using the recommended modern @google/genai SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// App URL is auto-injected by AI Studio at runtime, used for Telegram Webhook
const APP_URL = process.env.APP_URL || "";

// In-memory configuration store (will be updated by the client)
interface BotConfig {
  botToken: string;
  sourceLang: string; // e.g. "Auto"
  targetLang: string; // e.g. "en" (English) or "vi" (Vietnamese)
  professionalTone: string; // e.g. "polite", "friendly", "formal", "persuasive"
  isDraftModeByDefault: boolean; // if true, any message sent to bot is treated as outgoing draft
  webhookActive: boolean;
}

let botConfig: BotConfig = {
  botToken: "",
  sourceLang: "Auto",
  targetLang: "English",
  professionalTone: "Công sở & Lịch sự",
  isDraftModeByDefault: false,
  webhookActive: false
};

// Simple store for chat logs so they can be viewed live on the Web UI
interface ChatLog {
  id: string;
  timestamp: string;
  chatName: string;
  sender: string;
  messageType: "incoming" | "outgoing_draft";
  originalText: string;
  detectedLang?: string;
  translatedText: string;
  expandedText?: string;
  status: "success" | "error";
  errorMessage?: string;
}

const chatLogs: ChatLog[] = [];

function addLog(log: Omit<ChatLog, "id" | "timestamp">) {
  const newLog: ChatLog = {
    ...log,
    id: Math.random().toString(36).substring(2, 11),
    timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };
  chatLogs.unshift(newLog);
  // Limit to 100 logs
  if (chatLogs.length > 100) {
    chatLogs.pop();
  }
}

// Helper function to send messages to Telegram
async function sendTelegramMessage(token: string, chatId: number, text: string, replyToMessageId?: number) {
  try {
    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    const payload: any = {
      chat_id: chatId,
      text: text,
      parse_mode: "HTML"
    };
    if (replyToMessageId) {
      payload.reply_to_message_id = replyToMessageId;
    }

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Failed to send message to Telegram:", errText);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Error sending message to Telegram:", error);
    return false;
  }
}

// ----------------- API ROUTE HANDLERS -----------------

// API: Get current configurations and active stats
app.get("/api/config", (req, res) => {
  res.json({
    config: botConfig,
    appUrl: APP_URL,
    hasGeminiKey: !!process.env.GEMINI_API_KEY
  });
});

// API: Update configuration and set up Webhook
app.post("/api/config", async (req, res) => {
  const { botToken, sourceLang, targetLang, professionalTone, isDraftModeByDefault } = req.body;
  
  botConfig.botToken = botToken || botConfig.botToken;
  botConfig.sourceLang = sourceLang || botConfig.sourceLang;
  botConfig.targetLang = targetLang || botConfig.targetLang;
  botConfig.professionalTone = professionalTone || botConfig.professionalTone;
  botConfig.isDraftModeByDefault = isDraftModeByDefault !== undefined ? isDraftModeByDefault : botConfig.isDraftModeByDefault;

  let webhookSetupStatus = "no_token";
  let webhookError = "";

  if (botConfig.botToken) {
    if (APP_URL) {
      try {
        const webhookUrl = `${APP_URL}/api/telegram-webhook`;
        const setWebhookUrl = `https://api.telegram.org/bot${botConfig.botToken}/setWebhook?url=${encodeURIComponent(webhookUrl)}`;
        
        const response = await fetch(setWebhookUrl);
        const data: any = await response.json();
        
        if (data.ok) {
          botConfig.webhookActive = true;
          webhookSetupStatus = "success";
        } else {
          botConfig.webhookActive = false;
          webhookSetupStatus = "failed";
          webhookError = data.description || "Unknown error";
        }
      } catch (error: any) {
        botConfig.webhookActive = false;
        webhookSetupStatus = "error";
        webhookError = error.message || "Failed to contact Telegram API";
      }
    } else {
      webhookSetupStatus = "missing_app_url";
    }
  }

  res.json({
    success: true,
    config: botConfig,
    webhookSetupStatus,
    webhookError
  });
});

// API: Get logs for the dashboard
app.get("/api/logs", (req, res) => {
  res.json({ logs: chatLogs });
});

// API: Clear logs
app.post("/api/logs/clear", (req, res) => {
  chatLogs.length = 0;
  res.json({ success: true });
});

// API: Direct translation / draft test playground
app.post("/api/translate-playground", async (req, res) => {
  const { text, mode, tone, targetLang } = req.body;

  if (!text) {
    return res.status(400).json({ error: "Text is required" });
  }

  try {
    if (mode === "draft") {
      // Outgoing professional translation & expansion
      const prompt = `Bạn là một trợ lý dịch thuật chuyên nghiệp. Hãy thực hiện hai nhiệm vụ sau cho đoạn văn bản đầu vào:
1. Dịch đoạn văn bản này sang ngôn ngữ mục tiêu là "${targetLang || "English"}".
2. Phát triển và mở rộng ý tưởng của đoạn văn bản gốc thành một tin nhắn trả lời cực kỳ chuyên nghiệp, lịch thiệp, phù hợp với môi trường công sở theo tông giọng/phong cách: "${tone || "Công sở & Lịch sự"}".

Đầu vào của người dùng: "${text}"

Hãy trả về kết quả dưới định dạng JSON có cấu trúc chính xác như sau:
{
  "detected_lang": "Ngôn ngữ phát hiện của văn bản gốc",
  "direct_translation": "Bản dịch trực tiếp sát nghĩa nhất sang ngôn ngữ mục tiêu",
  "professional_expansion": "Bản phát triển ý chuyên nghiệp, lịch sự đã dịch sang ngôn ngữ mục tiêu"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detected_lang: { type: Type.STRING },
              direct_translation: { type: Type.STRING },
              professional_expansion: { type: Type.STRING }
            },
            required: ["detected_lang", "direct_translation", "professional_expansion"]
          }
        }
      });

      const result = JSON.parse(response.text || "{}");
      res.json({ success: true, ...result });

    } else {
      // Incoming Bilingual comparison translation
      const prompt = `Bạn là một trợ lý dịch thuật song ngữ siêu tốc. Bạn cần dịch tin nhắn sau.
Nếu tin nhắn gốc là tiếng Việt, hãy dịch nó sang ngôn ngữ mục tiêu là "${targetLang || "English"}".
Nếu tin nhắn gốc là một ngôn ngữ khác (ví dụ: tiếng Anh, tiếng Nhật, v.v.), hãy dịch nó sang "tiếng Việt".
Hãy tự động phát hiện ngôn ngữ gốc.

Văn bản gốc: "${text}"

Hãy trả về kết quả dưới định dạng JSON có cấu trúc chính xác như sau:
{
  "detected_lang": "Ngôn ngữ gốc phát hiện được (ví dụ: Vietnamese, English, Japanese...)",
  "translation": "Bản dịch tương ứng"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detected_lang: { type: Type.STRING },
              translation: { type: Type.STRING }
            },
            required: ["detected_lang", "translation"]
          }
        }
      });

      const result = JSON.parse(response.text || "{}");
      res.json({ success: true, ...result });
    }
  } catch (error: any) {
    console.error("Playground error:", error);
    res.status(500).json({ error: error.message || "Failed to process translation" });
  }
});

// ----------------- TELEGRAM WEBHOOK ENDPOINT -----------------
app.post("/api/telegram-webhook", async (req, res) => {
  // Acknowledge the telegram server immediately so it doesn't retry
  res.status(200).send("OK");

  const update = req.body;
  if (!update || !update.message) return;

  const message = update.message;
  const chatId = message.chat.id;
  const text = message.text;
  const chatName = message.chat.title || `${message.chat.first_name || ""} ${message.chat.last_name || ""}`.trim() || `User ID: ${message.chat.id}`;
  const senderName = `${message.from?.first_name || ""} ${message.from?.last_name || ""}`.trim() || message.from?.username || "Unknown";

  if (!text) return;

  // Handle bot commands
  if (text.startsWith("/")) {
    const command = text.split(" ")[0].toLowerCase();
    
    if (command === "/start" || command === "/help") {
      const welcomeMsg = `🤖 <b>Chào mừng bạn đến với Telegram Translation Bot!</b>\n\n` +
        `Bot đã được kết nối thành công với Control Center. Dưới đây là các tính năng chính:\n\n` +
        `🔄 <b>1. Dịch Song Ngữ Đối Chiếu (Tin nhắn đến):</b>\n` +
        `Chỉ cần nhắn tin trực tiếp hoặc thêm Bot vào nhóm, Bot sẽ tự động nhận diện ngôn ngữ và hiển thị bản dịch song ngữ song song để bạn dễ đối chiếu.\n\n` +
        `💼 <b>2. Soạn Thảo Ý Kiến Chuyên Nghiệp (Tin nhắn đi):</b>\n` +
        `Để soạn một tin nhắn chuyên nghiệp gửi cho đối tác nước ngoài:\n` +
        `👉 Sử dụng lệnh: <code>/draft &lt;nội dung ngắn gọn&gt;</code>\n` +
        `<i>Ví dụ:</i> <code>/draft xin loi vi den muon, toi se toi sau 10 phut nữa</code>\n` +
        `👉 Hoặc dùng lệnh viết tắt: <code>/y &lt;nội dung ngắn gọn&gt;</code>\n\n` +
        `⚙️ <b>3. Cài Đặt Chế Độ Nháp (/mode):</b>\n` +
        `Gõ <code>/mode</code> để bật/tắt chế độ tự động chuyển đổi mọi tin nhắn gửi đến thành bản dịch phát triển ý chuyên nghiệp.\n\n` +
        `<i>Cài đặt hiện tại: Ngôn ngữ mục tiêu: <b>${botConfig.targetLang}</b> | Phong cách: <b>${botConfig.professionalTone}</b></i>`;
      
      await sendTelegramMessage(botConfig.botToken, chatId, welcomeMsg);
      return;
    }

    if (command === "/mode") {
      botConfig.isDraftModeByDefault = !botConfig.isDraftModeByDefault;
      const modeMsg = `⚙️ <b>Đã thay đổi cài đặt!</b>\n\n` +
        `Chế độ tự động phát triển ý chuyên nghiệp hiện đang: <b>${botConfig.isDraftModeByDefault ? "BẬT 🟢 (Mọi tin nhắn thường sẽ được phát triển ý chuyên nghiệp)" : "TẮT 🔴 (Tin nhắn thường sẽ được dịch song ngữ đối chiếu thông thường)"}</b>.`;
      await sendTelegramMessage(botConfig.botToken, chatId, modeMsg);
      return;
    }

    // Handle /draft or /y (expansion command)
    if (command === "/draft" || command === "/y") {
      const draftText = text.substring(command.length).trim();
      if (!draftText) {
        await sendTelegramMessage(botConfig.botToken, chatId, "⚠️ Vui lòng nhập nội dung sau lệnh. Ví dụ: <code>/draft xin chao, toi muon gui hop dong</code>", message.message_id);
        return;
      }
      
      await handleDraftExpansion(chatId, draftText, chatName, senderName, message.message_id);
      return;
    }
  }

  // Handle normal text messages (either normal translation or auto-draft expansion)
  if (botConfig.isDraftModeByDefault) {
    await handleDraftExpansion(chatId, text, chatName, senderName, message.message_id);
  } else {
    await handleBilingualTranslation(chatId, text, chatName, senderName, message.message_id);
  }
});

// Helper: Handle incoming message translation (Bilingual comparison)
async function handleBilingualTranslation(chatId: number, text: string, chatName: string, senderName: string, messageId: number) {
  try {
    const targetLang = botConfig.targetLang;
    
    // Call Gemini
    const prompt = `Bạn là một trợ lý dịch thuật song ngữ siêu tốc cho Telegram. Hãy dịch tin nhắn sau.
Nếu tin nhắn gốc là tiếng Việt, hãy dịch nó sang ngôn ngữ mục tiêu là "${targetLang}".
Nếu tin nhắn gốc là một ngôn ngữ khác (ví dụ: tiếng Anh, tiếng Nhật, tiếng Trung v.v.), hãy dịch nó sang "tiếng Việt".
Hãy tự động phát hiện ngôn ngữ gốc.

Văn bản gốc: "${text}"

Hãy trả về kết quả dưới định dạng JSON có cấu trúc chính xác như sau:
{
  "detected_lang": "Tên ngôn ngữ gốc phát hiện được bằng tiếng Việt (ví dụ: Tiếng Anh, Tiếng Việt, Tiếng Nhật...)",
  "translation": "Bản dịch tương ứng"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detected_lang: { type: Type.STRING },
            translation: { type: Type.STRING }
          },
          required: ["detected_lang", "translation"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    const detectedLang = result.detected_lang || "Tự động phát hiện";
    const translation = result.translation || "";

    // Build bilingual response for comparison
    const replyMessage = `📝 <b>Đối chiếu song ngữ (${detectedLang} ➡️ ${detectedLang === "Tiếng Việt" ? targetLang : "Tiếng Việt"}):</b>\n\n` +
      `💬 <i>Original:</i>\n${text}\n\n` +
      `🔄 <i>Translated:</i>\n<b>${translation}</b>`;

    await sendTelegramMessage(botConfig.botToken, chatId, replyMessage, messageId);

    // Add log to dashboard
    addLog({
      chatName,
      sender: senderName,
      messageType: "incoming",
      originalText: text,
      detectedLang,
      translatedText: translation,
      status: "success"
    });

  } catch (error: any) {
    console.error("Error in handleBilingualTranslation:", error);
    
    // Add failure log
    addLog({
      chatName,
      sender: senderName,
      messageType: "incoming",
      originalText: text,
      translatedText: "",
      status: "error",
      errorMessage: error.message
    });

    await sendTelegramMessage(botConfig.botToken, chatId, `⚠️ <i>Lỗi dịch thuật: Không thể dịch tin nhắn lúc này. (${error.message || "Unknown error"})</i>`, messageId);
  }
}

// Helper: Handle draft message translation and professional expansion
async function handleDraftExpansion(chatId: number, text: string, chatName: string, senderName: string, messageId: number) {
  try {
    const targetLang = botConfig.targetLang;
    const tone = botConfig.professionalTone;

    const prompt = `Bạn là một chuyên gia soạn thảo truyền thông quốc tế chuyên nghiệp. Hãy thực hiện hai nhiệm vụ sau cho đoạn ý tưởng/nháp sau:
1. Dịch ý tưởng này sang ngôn ngữ mục tiêu là "${targetLang}".
2. Từ ý tưởng thô đó, hãy viết lại thành một tin nhắn trả lời cực kỳ chỉn chu, lịch sự, chuyên nghiệp, phù hợp với phong cách làm việc quốc tế và tông giọng: "${tone}".

Nội dung nháp gốc: "${text}"

Hãy trả về kết quả dưới định dạng JSON có cấu trúc chính xác như sau:
{
  "detected_lang": "Tên ngôn ngữ nháp gốc phát hiện được bằng tiếng Việt",
  "direct_translation": "Bản dịch trực tiếp sát nghĩa nhất sang ngôn ngữ mục tiêu",
  "professional_expansion": "Bản phát triển ý chuyên nghiệp, lịch thiệp đã dịch sang ngôn ngữ mục tiêu"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detected_lang: { type: Type.STRING },
            direct_translation: { type: Type.STRING },
            professional_expansion: { type: Type.STRING }
          },
          required: ["detected_lang", "direct_translation", "professional_expansion"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    const detectedLang = result.detected_lang || "Tự động phát hiện";
    const directTranslation = result.direct_translation || "";
    const professionalExpansion = result.professional_expansion || "";

    // Build beautifully formatted professional message to send back
    const replyMessage = `💼 <b>PHÁT TRIỂN Ý CHUYÊN NGHIỆP (${tone})</b>\n\n` +
      `💡 <i>Ý gốc của bạn:</i>\n<code>${text}</code>\n\n` +
      `🎯 <i>Bản dịch trực tiếp (${targetLang}):</i>\n<code>${directTranslation}</code>\n\n` +
      `✨ <b>Bản chuyên nghiệp để gửi đi (Nhấn để sao chép):</b>\n` +
      `<pre>${professionalExpansion}</pre>\n\n` +
      `<i>👉 Bạn có thể sao chép bản tin nhắn trên và gửi trực tiếp cho đối tác!</i>`;

    await sendTelegramMessage(botConfig.botToken, chatId, replyMessage, messageId);

    // Add log to dashboard
    addLog({
      chatName,
      sender: senderName,
      messageType: "outgoing_draft",
      originalText: text,
      detectedLang,
      translatedText: directTranslation,
      expandedText: professionalExpansion,
      status: "success"
    });

  } catch (error: any) {
    console.error("Error in handleDraftExpansion:", error);

    // Add failure log
    addLog({
      chatName,
      sender: senderName,
      messageType: "outgoing_draft",
      originalText: text,
      translatedText: "",
      status: "error",
      errorMessage: error.message
    });

    await sendTelegramMessage(botConfig.botToken, chatId, `⚠️ <i>Lỗi phát triển ý: Không thể xử lý yêu cầu lúc này. (${error.message || "Unknown error"})</i>`, messageId);
  }
}

// ----------------- VITE DEVELOPMENT & PRODUCTION INTEGRATION -----------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] running on http://0.0.0.0:${PORT}`);
    console.log(`[Server] Webhook is expected at ${APP_URL || "http://localhost:3000"}/api/telegram-webhook`);
  });
}

startServer();
