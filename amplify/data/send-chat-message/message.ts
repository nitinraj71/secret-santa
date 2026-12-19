export function sanitizeMessageBody(raw: string): string {
  // Normalize CRLF/CR to LF, then strip all ASCII control chars except \n (0x0A).
  const normalized = raw.replace(/\r\n?/g, '\n');
  const stripped = normalized.replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '');
  return stripped.trim();
}

export function validateMessageBody(raw: string): string {
  const clean = sanitizeMessageBody(raw);
  if (clean.length === 0) {
    throw new Error('Message cannot be empty.');
  }
  if (clean.length > 500) {
    throw new Error('Message must be 500 characters or fewer.');
  }
  return clean;
}
