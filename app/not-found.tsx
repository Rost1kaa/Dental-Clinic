import Link from 'next/link';
import kaMessages from '@/messages/ka.json';

export default function RootNotFound() {
  const t = kaMessages.notFound;

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-bold text-slate-900">404</h1>
      <p className="mt-3 text-slate-700">{t.description}</p>
      <Link
        href="/ka"
        className="mt-6 rounded-full bg-cyan-700 px-5 py-2 text-sm font-semibold text-white"
      >
        {t.goHome}
      </Link>
    </main>
  );
}

