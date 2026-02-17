'use server';

import {headers} from 'next/headers';
import {
  calculateAppointmentTotal,
  getAppointmentServicesByIds,
  parseAppointmentServiceIds,
} from '@/data/appointment-services';
import {prisma} from '@/lib/prisma';
import {applyRateLimit} from '@/lib/security/rate-limit';
import {sanitizeRecord} from '@/lib/security/sanitize';
import {
  appointmentSchema,
  formDataToObject,
  mapZodFieldErrors,
} from '@/lib/validation/forms';

type FormErrorCode =
  | 'SUCCESS'
  | 'VALIDATION'
  | 'RATE_LIMITED'
  | 'SUBMITTED_TOO_FAST'
  | 'GENERIC_ERROR';

export type FormActionResult = {
  ok: boolean;
  code: FormErrorCode;
  fieldErrors?: Record<string, string>;
};

const RATE_LIMIT_WINDOW_MS = parseInt(
  process.env.FORM_RATE_LIMIT_WINDOW_MS ?? '600000',
  10
);
const RATE_LIMIT_MAX_REQUESTS = parseInt(
  process.env.FORM_RATE_LIMIT_MAX_REQUESTS ?? '5',
  10
);
const MIN_SUBMISSION_MS = parseInt(process.env.FORM_MIN_SUBMISSION_MS ?? '3000', 10);

function getClientIp(forwardHeaders: Headers): string {
  const forwardedFor = forwardHeaders.get('x-forwarded-for');
  if (forwardedFor) {
    const [first] = forwardedFor.split(',');
    return first.trim();
  }

  const realIp = forwardHeaders.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }

  return 'unknown';
}

async function runSpamChecks(
  formType: 'appointment',
  website: string,
  startedAt: number
): Promise<FormActionResult | null> {
  if (website.trim().length > 0) {
    return {ok: false, code: 'GENERIC_ERROR'};
  }

  if (Date.now() - startedAt < MIN_SUBMISSION_MS) {
    return {ok: false, code: 'SUBMITTED_TOO_FAST'};
  }

  const requestHeaders = await headers();
  const clientIp = getClientIp(requestHeaders);
  const result = applyRateLimit({
    key: `${formType}:${clientIp}`,
    limit: RATE_LIMIT_MAX_REQUESTS,
    windowMs: RATE_LIMIT_WINDOW_MS,
  });

  if (!result.allowed) {
    return {ok: false, code: 'RATE_LIMITED'};
  }

  return null;
}

export async function submitAppointmentAction(
  formData: FormData
): Promise<FormActionResult> {
  try {
    const raw = formDataToObject(formData);
    const parsed = appointmentSchema.safeParse(raw);

    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION',
        fieldErrors: mapZodFieldErrors(parsed.error),
      };
    }

    const antiSpamResult = await runSpamChecks(
      'appointment',
      parsed.data.website,
      parsed.data.startedAt
    );

    if (antiSpamResult) {
      return antiSpamResult;
    }

    const sanitizedPayload = sanitizeRecord(parsed.data);
    const selectedServiceIds = parseAppointmentServiceIds(
      sanitizedPayload.serviceIds
    );
    const selectedServices = getAppointmentServicesByIds(selectedServiceIds);
    const recalculatedTotalGel = calculateAppointmentTotal(selectedServiceIds);

    if (selectedServices.length === 0) {
      return {ok: false, code: 'VALIDATION'};
    }

    const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT?.trim() ?? '';
    if (!formspreeEndpoint) {
      return {ok: false, code: 'GENERIC_ERROR'};
    }

    const formspreePayload = {
      formType: 'appointment_request',
      locale: sanitizedPayload.locale,
      fullName: sanitizedPayload.name,
      phone: sanitizedPayload.phone,
      email: sanitizedPayload.email || '',
      preferredDate: parsed.data.preferredDate || '',
      selectedServiceIds: selectedServiceIds.join(','),
      selectedServices: selectedServices.map((service) => ({
        id: service.id,
        title_ka: service.title_ka,
        title_en: service.title_en,
        price_gel: service.price_gel,
      })),
      total_gel: recalculatedTotalGel,
      notes: sanitizedPayload.notes || '',
    };

    let formspreeResponse: Response;
    try {
      formspreeResponse = await fetch(formspreeEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(formspreePayload),
        cache: 'no-store',
      });
    } catch {
      return {ok: false, code: 'GENERIC_ERROR'};
    }

    if (!formspreeResponse.ok) {
      return {ok: false, code: 'GENERIC_ERROR'};
    }

    const messageParts = [
      sanitizedPayload.notes?.trim() ?? '',
      `services:${selectedServiceIds.join(',')}`,
      `total_gel:${recalculatedTotalGel}`,
    ].filter((value) => value.length > 0);

    const preferredDate = parsed.data.preferredDate
      ? new Date(parsed.data.preferredDate).toISOString()
      : null;

    try {
      await prisma.appointment.create({
        data: {
          fullName: sanitizedPayload.name,
          phone: sanitizedPayload.phone,
          email: sanitizedPayload.email ? sanitizedPayload.email : null,
          service: selectedServiceIds.join(','),
          date: preferredDate ? new Date(preferredDate) : null,
          message: messageParts.length > 0 ? messageParts.join('\n') : null,
        },
      });
    } catch {
      // Optional persistence path: Formspree delivery remains primary.
    }

    return {ok: true, code: 'SUCCESS'};
  } catch {
    return {ok: false, code: 'GENERIC_ERROR'};
  }
}
