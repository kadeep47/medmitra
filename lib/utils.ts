/**
 * Escapes a value for safe inclusion in a single CSV field.
 * Fields containing commas, quotes or newlines are wrapped in double
 * quotes and internal quotes are doubled (RFC 4180).
 */
export const escapeCsvField = (value: string): string =>
  /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

/** Deterministic initials-avatar fallback for members without a photo. */
export const getFallbackAvatarUrl = (name: string): string =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim()) || '%3F'}&background=random`;
