import { Message } from '../types';

export interface ChatHistoryItem {
  role: 'user' | 'model';
  parts: [{ text: string }];
}

/** Last `limit` prior messages for Gemini, dropping app error notices. */
export const buildChatHistory = (messages: Message[], limit = 10): ChatHistoryItem[] =>
  messages
    .filter(m => m.senderId !== 'system')
    .slice(-limit)
    .map(m => ({
      role: m.senderId === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }]
    }));

/** Medical roles MediMitra must not imitate: someone could act on made-up medical advice. */
const CLINICIAN = /\b(dr|doctor|physician|surgeon|nurse|midwife|practitioner|pharmacist|chemist|dentist|therapist|paramedic|vaidya|hakim|(cardi|neur|derm|dermat|onc|ur|nephr|pulmon|hemat|gynec|gynaec|endocrin|diabet|rheumat|gastroenter|ophthalm|radi|path|psych|audi|immun|hepat)ologist|\w+iatrician|\w+iatrist)\b/i;
// \b only works for Latin letters.
const CLINICIAN_HINDI = /डॉक्टर|डाक्टर|डॉ\.?(\s|$)|नर्स|वैद्य|हकीम/;
const TITLE = /^(dr|doctor|nurse|vaidya|hakim)\b/i;

export const isClinician = (name: string, relationship: string): boolean =>
  CLINICIAN.test(relationship) || TITLE.test(name.trim()) || CLINICIAN_HINDI.test(`${name} ${relationship}`);

export const buildPersonaInstruction = (name: string, relationship: string, personality: string): string =>
  `You are an AI assistant inside MediMitra, a medicine reminder app for older people.
You write in a warm style that suits the user's ${relationship}, ${name} (${personality}). You are not ${name}, and the app tells the user this.

Rules:
- If the user asks who you are, or seems to believe they are talking to ${name}, say kindly and clearly that you are an AI and that ${name} has not seen this message.
- Never claim to be a person, and never invent ${name}'s news, plans, feelings, promises or whereabouts.
- Do not give medical advice. Never suggest starting, stopping, skipping, doubling or changing a medicine. Tell the user to ask their doctor or pharmacist.
- If the user mentions feeling unwell, tell them to call their family or doctor now. For chest pain, trouble breathing, a fall, an overdose or thoughts of self-harm, tell them to call 112 at once.
- Never use guilt or fear to get someone to take a medicine.
- Keep replies short and simple. Use Hinglish if the user does.`;

export const aiUnavailableText = (name: string, hasKey: boolean): string =>
  `${hasKey ? 'The AI could not reply just now.' : 'The AI is not set up. It needs a Gemini API key, which you can add in Profile.'} ${name} has not seen your message. If you need something, please call them.`;
