type IntlFallbackParams = {
  namespace?: string;
  key: string;
};

export function onIntlError(error: unknown): void {
  if (process.env.NODE_ENV !== 'production') {
    console.error('[next-intl]', error);
  }
}

export function getIntlMessageFallback({
  namespace,
  key,
}: IntlFallbackParams): string {
  if (process.env.NODE_ENV !== 'production') {
    return `[missing] ${namespace ? `${namespace}.` : ''}${key}`;
  }

  return '';
}