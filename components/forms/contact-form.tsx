'use client';

import {contactProxySchema} from '@/lib/validation/contact';
import {useTranslations} from 'next-intl';
import {useEffect, useMemo, useState} from 'react';
import {z} from 'zod';

type FieldErrors = Partial<Record<'name' | 'phone' | 'email' | 'message', string>>;

type StatusState = {
  type: 'idle' | 'success' | 'error';
  message: string;
};

type ContactFormValues = {
  name: string;
  phone: string;
  email: string;
  message: string;
  company: string;
};

type ContactFormProps = {
  locale: 'ka' | 'en';
};

const initialValues: ContactFormValues = {
  name: '',
  phone: '',
  email: '',
  message: '',
  company: '',
};

function sanitizePhone(value: string): string {
  return value.replace(/\D/g, '').slice(0, 9);
}

function extractFieldErrors(error: z.ZodError, invalidFieldMessage: string): FieldErrors {
  const nextErrors: FieldErrors = {};

  for (const issue of error.issues) {
    const [path] = issue.path;
    if (path === 'name' || path === 'phone' || path === 'email' || path === 'message') {
      nextErrors[path] = invalidFieldMessage;
    }
  }

  return nextErrors;
}

export function ContactForm({locale}: ContactFormProps) {
  const t = useTranslations('forms');
  const [values, setValues] = useState<ContactFormValues>(initialValues);
  const [formStartedAt, setFormStartedAt] = useState<number>(() => Date.now());
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<StatusState>({type: 'idle', message: ''});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setFormStartedAt(Date.now());
  }, []);

  const payload = useMemo(
    () => ({
      locale,
      ...values,
      formStartedAt,
    }),
    [locale, values, formStartedAt]
  );

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const {name, value} = event.target;
    if (name === 'phone') {
      setValues((previous) => ({...previous, phone: sanitizePhone(value)}));
      return;
    }

    setValues((previous) => ({...previous, [name]: value}));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = contactProxySchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error, t('common.invalidField')));
      setStatus({type: 'error', message: t('common.validationError')});
      return;
    }

    setFieldErrors({});
    setStatus({type: 'idle', message: ''});
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(parsed.data),
      });

      if (response.ok) {
        setStatus({type: 'success', message: t('contact.successMessage')});
        setValues(initialValues);
        setFormStartedAt(Date.now());
        return;
      }

      if (response.status === 429) {
        setStatus({type: 'error', message: t('common.rateLimited')});
        return;
      }

      setStatus({type: 'error', message: t('common.genericError')});
    } catch {
      setStatus({type: 'error', message: t('common.genericError')});
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input
          id="company"
          name="company"
          type="text"
          value={values.company}
          onChange={handleChange}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <input type="hidden" name="formStartedAt" value={formStartedAt} readOnly />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('contact.nameLabel')}</span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={handleChange}
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.name)}
          />
          {fieldErrors.name ? <span className="text-xs text-rose-700">{fieldErrors.name}</span> : null}
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('contact.emailLabel')}</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email ? <span className="text-xs text-rose-700">{fieldErrors.email}</span> : null}
        </label>

        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="font-medium text-slate-900">{t('contact.phoneLabel')}</span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="numeric"
            pattern="[0-9]{9}"
            maxLength={9}
            value={values.phone}
            onChange={handleChange}
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.phone)}
          />
          {fieldErrors.phone ? <span className="text-xs text-rose-700">{fieldErrors.phone}</span> : null}
        </label>

        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="font-medium text-slate-900">{t('contact.messageLabel')}</span>
          <textarea
            name="message"
            rows={5}
            value={values.message}
            onChange={handleChange}
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            aria-invalid={Boolean(fieldErrors.message)}
          />
          {fieldErrors.message ? <span className="text-xs text-rose-700">{fieldErrors.message}</span> : null}
        </label>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-full bg-cyan-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? t('common.submitting') : t('contact.submitLabel')}
      </button>

      {status.type !== 'idle' ? (
        <p className={`text-sm ${status.type === 'success' ? 'text-emerald-700' : 'text-rose-700'}`} role="status">
          {status.message}
        </p>
      ) : null}
    </form>
  );
}
