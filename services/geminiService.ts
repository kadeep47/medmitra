import { GoogleGenAI, Type } from "@google/genai";

import { buildPersonaInstruction, isClinician } from '../lib/persona';
import { getFallbackAvatarUrl } from '../lib/utils';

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

let cachedKey = '';
let cachedClient: GoogleGenAI | null = null;

const getAiClient = (): GoogleGenAI => {
  // A user-entered key wins so it can override a stale build-time key without a rebuild.
  const apiKey = getUserApiKey() || ENV_API_KEY;

  if (cachedClient && cachedKey === apiKey) return cachedClient;

  if (!apiKey) {
    console.warn(
      '[MediMitra] GEMINI API key is not set. AI features will fail until you add ' +
      'VITE_GEMINI_API_KEY to .env.local (see .env.example) or enter a key in your Profile.'
    );
    // Return a dummy client to prevent immediate crash; calls will fail gracefully in try-catches.
    cachedKey = 'dummy';
    cachedClient = new GoogleGenAI({ apiKey: 'dummy' });
    return cachedClient;
  }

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
    alert("Could not parse schedule. Please try again.");
    return [];
  }
};

// --- Persona & Image Generation ---

export const generateAvatar = async (
  name: string,
  age: string,
  relationship: string,
  personality: string
) => {
  try {
    const ai = getAiClient();
    const prompt = `A professional, realistic square headshot profile picture of ${name}, who is a ${age} year old ${relationship}. Personality traits: ${personality}. High quality, soft lighting, neutral background.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: { aspectRatio: "1:1", imageSize: "1K" }
      }
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    return getFallbackAvatarUrl(name); // Fallback
  } catch (e) {
    console.error("Avatar Gen Error", e);
    return getFallbackAvatarUrl(name);
  }
};

/** Replies as an openly labelled AI. Throws on failure so the caller can say so, instead of faking a reply. */
export const generatePersonaChatReply = async (
    userMessage: string,
    history: any[],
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

/**
 * Persona video generation.
 *
 * PENDING FEATURE: real Veo (text/image-to-video) generation requires a
 * Google AI Studio project with Veo access. Until that is wired up this
 * returns null so the UI can show an honest "unavailable" message instead
 * of writing an empty videoUrl back into the message (the old behaviour,
 * which left users with a fake spinner and a permanently broken message).
 */
export const generatePersonaVideo = async (_prompt: string, _imageBase64OrUrl: string): Promise<string | null> => {
    await new Promise(r => setTimeout(r, 500));
    console.warn('[MediMitra] generatePersonaVideo is not implemented yet — Veo API access required.');
    return null;
}