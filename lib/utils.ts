/**
 * Escapes a value for safe inclusion in a single CSV field.
 * Fields containing commas, quotes or newlines are wrapped in double
 * quotes and internal quotes are doubled (RFC 4180).
 */
export const escapeCsvField = (value: string): string =>
  /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

/** A time for today's messages, and a date for older ones. */
export const formatWhen = (timestamp: number, now = new Date()): string => {
  const d = new Date(timestamp);
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
};
