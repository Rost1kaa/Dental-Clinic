import {z} from 'zod';
import {hasValidServiceIdFormat, parseServiceIdsCsv} from '@/lib/booking/service-ids';

const localeSchema = z.union([z.literal('ka'), z.literal('en')]);

const phoneRegex = /^\d{9}$/;

function normalizePhoneInput(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  return value.replace(/\D/g, '').slice(0, 9);
}

const commonFields = {
  locale: localeSchema,
  website: z.string().trim().max(0),
  startedAt: z.coerce.number().int().positive(),
};

const nameField = z.string().trim().min(2).max(80);
const phoneField = z.preprocess(normalizePhoneInput, z.string().regex(phoneRegex));
const emailRequiredField = z.string().trim().email().max(120);
const emailOptionalField = z
  .string()
  .trim()
  .email()
  .max(120)
  .optional()
  .or(z.literal(''));

export const contactSchema = z.object({
  ...commonFields,
  name: nameField,
  email: emailRequiredField,
  phone: phoneField,
  message: z.string().trim().min(10).max(1500),
});

export const appointmentSchema = z.object({
  ...commonFields,
  name: nameField,
  email: emailOptionalField,
  phone: phoneField,
  serviceIds: z
    .string()
    .trim()
    .min(1)
    .refine((value) => {
      const ids = parseServiceIdsCsv(value);
      return hasValidServiceIdFormat(ids);
    }, {message: 'Invalid services'}),
  preferredDate: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((value) => !value || !Number.isNaN(Date.parse(value)), {
      message: 'Invalid date',
    }),
  notes: z.string().trim().max(1500).optional().or(z.literal('')),
  consent: z.preprocess(
    (value) => value === true || value === 'true' || value === 'on' || value === '1',
    z.literal(true)
  ),
});

export type ContactInput = z.infer<typeof contactSchema>;
export type AppointmentInput = z.infer<typeof appointmentSchema>;

export function formDataToObject(formData: FormData): Record<string, string> {
  const object = Object.fromEntries(formData.entries());

  return Object.fromEntries(
    Object.entries(object).map(([key, value]) => [key, typeof value === 'string' ? value : ''])
  );
}

export function mapZodFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const [firstPath] = issue.path;
    if (typeof firstPath === 'string' && !fieldErrors[firstPath]) {
      fieldErrors[firstPath] = issue.message;
    }
  }

  return fieldErrors;
}
