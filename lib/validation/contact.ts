import {z} from 'zod';

const phoneRegex = /^\d{9}$/;
const localeSchema = z.union([z.literal('ka'), z.literal('en')]);

function normalizePhoneInput(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  return value.replace(/\D/g, '').slice(0, 9);
}

export const contactProxySchema = z.object({
  locale: localeSchema,
  name: z.string().trim().min(2).max(80),
  phone: z.preprocess(
    normalizePhoneInput,
    z.union([z.literal(''), z.string().regex(phoneRegex)])
  ),
  email: z.string().trim().email().max(120),
  message: z.string().trim().min(10).max(1500),
  company: z.string().trim().max(0),
  formStartedAt: z.coerce.number().int().positive(),
});

export type ContactProxyInput = z.infer<typeof contactProxySchema>;
