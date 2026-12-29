import { GoogleGenAI, Type } from "@google/genai";

import { buildPersonaInstruction, ChatHistoryItem, isClinician } from '../lib/persona';

// --- Client Management ---

// Vite exposes VITE_*-prefixed variables from .env.local via import.meta.env.
const ENV_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? '';

const USER_KEY_STORAGE = 'mm_gemini_api_key';

/** API key entered by the user in the Profile screen (stored locally, takes priority over the build-time key). */
export const getUserApiKey = (): string => {
  try {
    return localStorage.getItem(USER_KEY_STORAGE)?.trim() || '';
  } catch {
    return '';
  }
};

export const setUserApiKey = (key: string) => {
  try {
    localStorage.setItem(USER_KEY_STORAGE, key.trim());
  } catch {
    // Storage unavailable; the key will not persist for this session.
  }
};

export const clearUserApiKey = () => {
  try {
    localStorage.removeItem(USER_KEY_STORAGE);
  } catch {
    // Ignore.
  }
};

export const hasApiKey = (): boolean => !!(getUserApiKey() || ENV_API_KEY);

let cachedKey = '';
let cachedClient: GoogleGenAI | null = null;

const getAiClient = (): GoogleGenAI => {
  // A user-entered key wins so it can override a stale build-time key without a rebuild.
  const apiKey = getUserApiKey() || ENV_API_KEY;

  if (cachedClient && cachedKey === apiKey) return cachedClient;

  // Without a key every call would fail, so don't send what the user typed anywhere.
  if (!apiKey) throw new Error('No Gemini API key is set. Add one in Profile, or in .env.local.');

  cachedKey = apiKey;
  cachedClient = new GoogleGenAI({ apiKey });
  return cachedClient;
};

// --- Parsers ---
const scheduleSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: "Name of the medicine or activity" },
      time: { type: Type.STRING, description: "Time in HH:mm 24-hour format" },
      frequency: { type: Type.STRING, description: 'Exactly "Daily", or weekday names such as "Monday, Thursday". Otherwise the user\'s own words. "Not specified" if they did not say.' },
      instructions: { type: Type.STRING, description: "Instructions" },
      type: { type: Type.STRING, enum: ["medicine", "lifestyle"] },
    },
    required: ["name", "time", "frequency", "type"],
  },
};

export const parseSchedule = async (input: string) => {
  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Parse into JSON. Use one entry for each time of day. If no time is given, set time to "unknown". Current Time: ${new Date().toLocaleString()}. Input: "${input}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: scheduleSchema,
      },
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Schedule Parse Error:", error);
    alert(hasApiKey()
      ? 'The AI could not read that just now. Please try again, or use "Add without AI".'
      : 'The AI needs a Gemini API key, which you can add in Profile. Or use "Add without AI".');
    return [];
  }
};

// --- Family-style chat ---

/** Replies as an openly labelled AI. Throws on failure so the caller can say so, instead of faking a reply. */
export const generatePersonaChatReply = async (
    userMessage: string,
    history: ChatHistoryItem[],
    memberName: string,
    relationship: string,
    personality: string
): Promise<string> => {
    if (isClinician(memberName, relationship)) throw new Error('MediMitra does not imitate medical staff.');
    const chat = getAiClient().chats.create({
        model: "gemini-2.5-flash",
        config: { systemInstruction: buildPersonaInstruction(memberName, relationship, personality) },
        history: history || []
    });
    const result = await chat.sendMessage({ message: userMessage });
    if (!result.text) throw new Error('Empty AI reply');
    return result.text;
};
