const HTML_ESCAPE_LOOKUP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function sanitizeText(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ESCAPE_LOOKUP[char]);
}

export function sanitizeRecord<T extends Record<string, unknown>>(input: T): T {
  const output: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input)) {
    output[key] = typeof value === 'string' ? sanitizeText(value) : value;
  }

  return output as T;
}
