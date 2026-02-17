'use server';

import {headers} from 'next/headers';
import {parseServiceIdsCsv} from '@/lib/booking/service-ids';
import {
  calculateBookingTotal,
  getBookingServicesByIds,
} from '@/lib/data/booking-services';
import {prisma} from '@/lib/prisma';
import {applyRateLimit} from '@/lib/security/rate-limit';
import {isSameOriginServerAction} from '@/lib/security/same-origin';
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
  if (!(await isSameOriginServerAction())) {
    return {ok: false, code: 'GENERIC_ERROR'};
  }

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

function toIsoDateOrNull(value: string | undefined): Date | null {
  if (!value) {
    return null;
  }

  const normalized = `${value}T00:00:00.000Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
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
    const selectedServiceIds = parseServiceIdsCsv(sanitizedPayload.serviceIds);
    if (selectedServiceIds.length === 0) {
      return {ok: false, code: 'VALIDATION'};
    }

    const selectedServices = await getBookingServicesByIds(
      sanitizedPayload.serviceIds
    );

    if (selectedServices.length !== selectedServiceIds.length) {
      return {ok: false, code: 'VALIDATION'};
    }

    const recalculatedTotalGel = calculateBookingTotal(selectedServices);

    const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT?.trim() ?? '';
    if (!formspreeEndpoint) {
      return {ok: false, code: 'GENERIC_ERROR'};
    }

    const localeLabel = sanitizedPayload.locale === 'ka' ? 'KA' : 'EN';
    const formattedServices = selectedServices
      .map((service) => {
        const title =
          sanitizedPayload.locale === 'ka' ? service.titleKa : service.titleEn;
        return `• ${title} — ${service.priceGel}₾`;
      })
      .join('\n');

    const formattedMessage = [
      `New Appointment Request — Cyan Smile (${localeLabel})`,
      `Name: ${sanitizedPayload.name}`,
      `Phone: ${sanitizedPayload.phone}`,
      `Email: ${sanitizedPayload.email || '-'}`,
      `Preferred date: ${parsed.data.preferredDate || '-'}`,
      '',
      'Selected services:',
      formattedServices || '-',
      '',
      `Total: ${recalculatedTotalGel}₾`,
      '',
      `Notes: ${sanitizedPayload.notes || '-'}`,
    ].join('\n');

    const formspreePayload = {
      subject: `New Appointment Request — Cyan Smile (${localeLabel})`,
      locale: sanitizedPayload.locale,
      fullName: sanitizedPayload.name,
      phone: sanitizedPayload.phone,
      email: sanitizedPayload.email || '',
      preferredDate: parsed.data.preferredDate || '',
      selectedServiceIds: selectedServiceIds.join(','),
      total_gel: recalculatedTotalGel,
      message: formattedMessage,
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

    try {
      await prisma.booking.create({
        data: {
          locale: sanitizedPayload.locale,
          fullName: sanitizedPayload.name,
          phone: sanitizedPayload.phone,
          email: sanitizedPayload.email ? sanitizedPayload.email : null,
          preferredDate: toIsoDateOrNull(parsed.data.preferredDate),
          notes: sanitizedPayload.notes ? sanitizedPayload.notes : null,
          totalGel: recalculatedTotalGel,
          selectedServiceIds,
        },
      });
    } catch {
      // Formspree delivery is primary, DB persistence is best effort.
    }

    return {ok: true, code: 'SUCCESS'};
  } catch {
    return {ok: false, code: 'GENERIC_ERROR'};
  }
}
