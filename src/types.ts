export interface BotConfig {
  botToken: string;
  sourceLang: string;
  targetLang: string;
  professionalTone: string;
  isDraftModeByDefault: boolean;
  webhookActive: boolean;
}

export interface ChatLog {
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

export interface PlaygroundResult {
  detected_lang?: string;
  translation?: string;
  direct_translation?: string;
  professional_expansion?: string;
}
