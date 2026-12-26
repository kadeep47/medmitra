/**
 * Turns a typed phone number into +<country><number>, or null if it can't be one.
 * Indian mobile numbers may be typed without +91.
 */
export const normalisePhone = (input: string): string | null => {
  // "+44 (0)20 ...": the bracketed 0 is not dialled with a country code.
  const s = input.trim().replace(/\(0\)/g, '').replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (s.startsWith('+91')) {
    const local = /^\+910?([1-9]\d{9})$/.exec(s);
    return local ? `+91${local[1]}` : null;
  }
  if (/^\+[1-9]\d{7,14}$/.test(s)) return s;
  const indian = /^0?([6-9]\d{9})$/.exec(s);
  return indian ? `+91${indian[1]}` : null;
};

/** Spaced for reading, so a wrong digit or country is easier to notice. */
export const formatPhone = (phone: string): string => phone.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');

/** Opens WhatsApp with the text filled in. The person still has to press send there. */
export const whatsAppLink = (phone: string, text: string): string =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
