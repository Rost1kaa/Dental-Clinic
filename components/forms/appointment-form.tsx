'use client';

import {submitAppointmentAction, type FormActionResult} from '@/actions/forms';
import {appointmentServices} from '@/data/appointment-services';
import {appointmentSchema, formDataToObject} from '@/lib/validation/forms';
import {useTranslations} from 'next-intl';
import {useMemo, useRef, useState, useTransition} from 'react';
import {z} from 'zod';

type AppointmentFormProps = {
  locale: string;
};

type Status =
  | {type: 'idle'; text: ''}
  | {type: 'success'; text: string}
  | {type: 'error'; text: string};

function mapZodToGenericFieldErrors(error: z.ZodError, message: string) {
  const nextErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const [path] = issue.path;
    if (typeof path === 'string') {
      nextErrors[path] = message;
    }
  }

  return nextErrors;
}

function toStatus(
  result: FormActionResult,
  t: ReturnType<typeof useTranslations>
): Status {
  if (result.code === 'SUCCESS') {
    return {type: 'success', text: t('appointment.successMessage')};
  }

  if (result.code === 'RATE_LIMITED') {
    return {type: 'error', text: t('common.rateLimited')};
  }

  if (result.code === 'SUBMITTED_TOO_FAST') {
    return {type: 'error', text: t('common.tooFast')};
  }

  return {type: 'error', text: t('common.genericError')};
}

function formatPrice(price: number, locale: string): string {
  const number = new Intl.NumberFormat(locale === 'ka' ? 'ka-GE' : 'en-US').format(
    price
  );
  return `${number} ₾`;
}

export function AppointmentForm({locale}: AppointmentFormProps) {
  const t = useTranslations('forms');
  const formRef = useRef<HTMLFormElement | null>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now().toString());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>({type: 'idle', text: ''});
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const minDate = new Date().toISOString().split('T')[0];

  const selectedServices = useMemo(
    () =>
      appointmentServices.filter((service) => selectedServiceIds.includes(service.id)),
    [selectedServiceIds]
  );

  const totalPriceGel = useMemo(
    () => selectedServices.reduce((sum, service) => sum + service.price_gel, 0),
    [selectedServices]
  );

  const selectedServiceIdsCsv = selectedServiceIds.join(',');

  function handleServiceToggle(serviceId: string, checked: boolean) {
    setSelectedServiceIds((previous) => {
      if (checked) {
        if (previous.includes(serviceId)) {
          return previous;
        }
        return [...previous, serviceId];
      }

      return previous.filter((id) => id !== serviceId);
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    formData.set('serviceIds', selectedServiceIdsCsv);

    const raw = formDataToObject(formData);
    const parsed = appointmentSchema.safeParse(raw);

    if (!parsed.success) {
      setFieldErrors(mapZodToGenericFieldErrors(parsed.error, t('common.invalidField')));
      setStatus({type: 'error', text: t('common.validationError')});
      return;
    }

    setFieldErrors({});
    setStatus({type: 'idle', text: ''});

    startTransition(async () => {
      const result = await submitAppointmentAction(formData);
      setStatus(toStatus(result, t));

      if (!result.ok && result.code === 'VALIDATION' && result.fieldErrors) {
        const genericFieldErrors = Object.fromEntries(
          Object.keys(result.fieldErrors).map((key) => [key, t('common.invalidField')])
        );
        setFieldErrors(genericFieldErrors);
      }

      if (result.ok) {
        formRef.current?.reset();
        setSelectedServiceIds([]);
        setStartedAt(Date.now().toString());
      }
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm"
    >
      <input
        type="hidden"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />
      <input type="hidden" name="startedAt" value={startedAt} readOnly />
      <input type="hidden" name="locale" value={locale} readOnly />
      <input type="hidden" name="serviceIds" value={selectedServiceIdsCsv} readOnly />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('appointment.nameLabel')}</span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.name)}
          />
          {fieldErrors.name ? (
            <span className="text-xs text-rose-700">{fieldErrors.name}</span>
          ) : null}
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('appointment.emailLabel')}</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email ? (
            <span className="text-xs text-rose-700">{fieldErrors.email}</span>
          ) : null}
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('appointment.phoneLabel')}</span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.phone)}
          />
          {fieldErrors.phone ? (
            <span className="text-xs text-rose-700">{fieldErrors.phone}</span>
          ) : null}
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('appointment.dateLabel')}</span>
          <input
            name="preferredDate"
            type="date"
            min={minDate}
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.preferredDate)}
          />
          {fieldErrors.preferredDate ? (
            <span className="text-xs text-rose-700">{fieldErrors.preferredDate}</span>
          ) : null}
        </label>

        <fieldset className="space-y-2 text-sm sm:col-span-2">
          <legend className="font-medium text-slate-900">
            {t('appointment.servicesLabel')}
          </legend>
          <p className="text-xs text-slate-600">{t('appointment.servicesHint')}</p>

          <div className="grid gap-2 sm:grid-cols-2">
            {appointmentServices.map((service) => {
              const checked = selectedServiceIds.includes(service.id);
              const label =
                locale === 'ka' ? service.title_ka : service.title_en;

              return (
                <label
                  key={service.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-cyan-100 bg-cyan-50/50 px-3 py-2"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) =>
                        handleServiceToggle(service.id, event.currentTarget.checked)
                      }
                      className="h-4 w-4 rounded border-cyan-300 text-cyan-700 focus:ring-cyan-500"
                    />
                    <span className="text-slate-800">{label}</span>
                  </span>
                  <span className="whitespace-nowrap text-xs font-semibold text-cyan-900">
                    {formatPrice(service.price_gel, locale)}
                  </span>
                </label>
              );
            })}
          </div>
          {fieldErrors.serviceIds ? (
            <span className="text-xs text-rose-700">{fieldErrors.serviceIds}</span>
          ) : null}
        </fieldset>

        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="font-medium text-slate-900">{t('appointment.notesLabel')}</span>
          <textarea
            name="notes"
            rows={4}
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.notes)}
          />
        </label>

        <aside className="rounded-2xl border border-cyan-100 bg-cyan-50/40 p-4 sm:col-span-2 lg:sticky lg:top-24">
          <h3 className="text-base font-semibold text-slate-900">
            {t('appointment.calculatorTitle')}
          </h3>

          {selectedServices.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">
              {t('appointment.calculatorEmpty')}
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {selectedServices.map((service) => (
                <li key={service.id} className="flex items-center justify-between gap-2">
                  <span className="text-slate-700">
                    {locale === 'ka' ? service.title_ka : service.title_en}
                  </span>
                  <span className="font-semibold text-cyan-900">
                    {formatPrice(service.price_gel, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-cyan-200 pt-3">
            <span className="text-sm font-medium text-slate-800">
              {t('appointment.calculatorTotal')}
            </span>
            <span className="text-lg font-bold text-cyan-900">
              {formatPrice(totalPriceGel, locale)}
            </span>
          </div>

          <p className="mt-3 text-xs text-slate-600">
            {t('appointment.priceDisclaimer')}
          </p>
        </aside>

        <label className="flex items-start gap-2 text-sm sm:col-span-2">
          <input
            name="consent"
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-cyan-300 text-cyan-700 focus:ring-cyan-500"
            aria-invalid={Boolean(fieldErrors.consent)}
          />
          <span className="text-slate-700">{t('appointment.consentLabel')}</span>
        </label>
        {fieldErrors.consent ? (
          <span className="sm:col-span-2 text-xs text-rose-700">
            {fieldErrors.consent}
          </span>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-cyan-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? t('common.submitting') : t('appointment.submitLabel')}
      </button>

      {status.type !== 'idle' ? (
        <p
          className={`text-sm ${status.type === 'success' ? 'text-emerald-700' : 'text-rose-700'}`}
          role="status"
        >
          {status.text}
        </p>
      ) : null}
    </form>
  );
}
