const SERVICE_ID_REGEX = /^[a-z0-9-]{2,80}$/;

export function parseServiceIdsCsv(value: string): string[] {
  const ids = value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .filter((entry) => SERVICE_ID_REGEX.test(entry));

  return Array.from(new Set(ids));
}

export function hasValidServiceIdFormat(ids: string[]): boolean {
  return ids.length > 0 && ids.every((id) => SERVICE_ID_REGEX.test(id));
}
