/**
 * Turns a typed phone number into +<country><number>, or null if it can't be one.
 * Indian mobile numbers may be typed without +91.
 */
export const normalisePhone = (input: string): string | null => {
  const s = input.trim().replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (/^\+[1-9]\d{7,14}$/.test(s)) return s;
  const indian = /^0?([6-9]\d{9})$/.exec(s);
  return indian ? `+91${indian[1]}` : null;
};

/** Opens WhatsApp with the text filled in. The person still has to press send there. */
export const whatsAppLink = (phone: string, text: string): string =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
