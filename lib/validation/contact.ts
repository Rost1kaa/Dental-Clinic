import {z} from 'zod';

const phoneRegex = /^[0-9+()\-\s]{7,30}$/;

export const contactProxySchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(phoneRegex).max(30).optional().or(z.literal('')),
  email: z.string().trim().email().max(120),
  message: z.string().trim().min(10).max(1500),
  company: z.string().trim().max(0),
  formStartedAt: z.coerce.number().int().positive(),
});

export type ContactProxyInput = z.infer<typeof contactProxySchema>;