import { GoogleGenAI, Type } from "@google/genai";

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
      frequency: { type: Type.STRING, description: "Frequency (e.g., Daily)" },
      instructions: { type: Type.STRING, description: "Instructions" },
      type: { type: Type.STRING, enum: ["medicine", "lifestyle"] },
    },
    required: ["name", "time", "type"],
  },
};

export const parseSchedule = async (input: string) => {
  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Parse into JSON. Current Time: ${new Date().toLocaleString()}. Input: "${input}"`,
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

export const generatePersonaMessage = async (
  reminderName: string,
  memberName: string,
  relationship: string,
  personality: string
) => {
  try {
    const ai = getAiClient();
    const isDoctor = relationship.toLowerCase().includes('doctor');
    
    let prompt = "";
    if (isDoctor) {
        prompt = `You are Dr. ${memberName}. Write a short, professional but caring message reminding the patient to take "${reminderName}". Include a brief (5-8 words) mention of the medical advantage of adherence or a recent health fact related to it.`;
    } else {
        prompt = `You are acting as ${memberName}, who is the ${relationship} of the user.
        Personality traits: ${personality}.
        Task: Write a very short (1 sentence), WhatsApp-style message reminding the user to take/do "${reminderName}".
        Language: Mix English with some Hindi words (Hinglish) if appropriate for an Indian family context.
        Do not give medical advice. Be emotional and personal based on the traits.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    return response.text?.trim();
  } catch (error) {
    return `Please take your ${reminderName}`;
  }
};

export const generatePersonaChatReply = async (
    userMessage: string,
    history: any[],
    memberName: string,
    relationship: string,
    personality: string
) => {
    try {
        const ai = getAiClient();
        const systemInstruction = `You are ${memberName}, the ${relationship} of the user (Ram Prasad/Nanu).
        Your personality is: ${personality}.
        Context: This is a private chat between you and the user in a medicine reminder app.
        Goal: Reply to the user's message naturally. Keep it relatively short (WhatsApp style).
        Cultural Context: Indian family setting. Use Hinglish if appropriate for the persona.
        Constraint: Never say you are an AI. Stay in character completely.
        `;

        const chat = ai.chats.create({
            model: "gemini-2.5-flash",
            config: {
                systemInstruction: systemInstruction,
            },
            history: history || []
        });

        const result = await chat.sendMessage({ message: userMessage });
        const replyText = result.text || "Ok, I understand.";
        return replyText;
    } catch (error) {
        console.error("generatePersonaChatReply error:", error);
        return "Ok, I understand.";
    }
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