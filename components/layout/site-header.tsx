'use client';

import {LanguageSwitcher} from '@/components/layout/language-switcher';
import {clinicInfo} from '@/data/clinic';
import {Link, usePathname} from '@/i18n/navigation';
import {useTranslations} from 'next-intl';
import {useEffect, useId, useRef, useState} from 'react';

const navItems = [
  {href: '/', key: 'home'},
  {href: '/about', key: 'about'},
  {href: '/services', key: 'services'},
  {href: '/team', key: 'team'},
  {href: '/pricing', key: 'pricing'},
  {href: '/contact', key: 'contact'},
] as const;

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) {
    return [];
  }

  const focusables = container.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
  );

  return Array.from(focusables);
}

export function SiteHeader() {
  const t = useTranslations();
  const pathname = usePathname();
  const drawerTitleId = useId();
  const closeMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  const openMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const closeMenu = () => setIsMenuOpen(false);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeMenuButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        openMenuButtonRef.current?.focus();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusableElements = getFocusableElements(drawerRef.current);
      if (focusableElements.length === 0) {
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <>
      <div className="border-b border-cyan-900 bg-cyan-950 text-cyan-50">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 sm:text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`tel:${clinicInfo.phone.replace(/\s+/g, '')}`}
              className="font-medium text-cyan-50 transition hover:text-white"
              aria-label={`${t('header.topBar.phoneLabel')}: ${clinicInfo.phone}`}
            >
              {clinicInfo.phone}
            </a>
            <span className="text-cyan-100" aria-label={`${t('header.topBar.addressLabel')}: ${clinicInfo.address}`}>
              {clinicInfo.address}
            </span>
          </div>

          <Link
            href="/appointment"
            className="rounded-full border border-cyan-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-cyan-900 transition hover:bg-cyan-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t('common.bookAppointment')}
          </Link>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-cyan-100/90 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="text-lg font-extrabold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
          >
            {clinicInfo.name}
          </Link>

          <nav aria-label={t('header.navigation')} className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/' && pathname.startsWith(item.href));

                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      className={`rounded-full px-3 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 ${
                        isActive
                          ? 'bg-cyan-700 text-white'
                          : 'text-slate-700 hover:bg-cyan-50 hover:text-cyan-800'
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      {t(`nav.${item.key}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <LanguageSwitcher />
            <Link
              href="/appointment"
              className="rounded-full bg-cyan-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
            >
              {t('common.bookAppointment')}
            </Link>
          </div>

          <button
            ref={openMenuButtonRef}
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-200 text-cyan-800 transition hover:bg-cyan-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 lg:hidden"
            aria-label={t('header.openMenu')}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setIsMenuOpen(true)}
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      {isMenuOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-[60] bg-slate-950/45"
            aria-label={t('header.closeMenu')}
            onClick={closeMenu}
          />

          <div
            id="mobile-nav-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={drawerTitleId}
            className="fixed inset-y-0 right-0 z-[70] w-full max-w-xs overflow-y-auto border-l border-cyan-100 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 id={drawerTitleId} className="text-base font-bold text-slate-900">
                {t('header.mobileMenuTitle')}
              </h2>
              <button
                ref={closeMenuButtonRef}
                type="button"
                onClick={closeMenu}
                className="rounded-xl border border-cyan-200 px-3 py-1.5 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
              >
                {t('header.closeMenu')}
              </button>
            </div>

            <nav className="mt-5" aria-label={t('header.navigation')}>
              <ul className="space-y-1">
                {navItems.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== '/' && pathname.startsWith(item.href));

                  return (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        onClick={closeMenu}
                        className={`block rounded-xl px-3 py-2 text-sm font-medium transition ${
                          isActive
                            ? 'bg-cyan-700 text-white'
                            : 'text-slate-800 hover:bg-cyan-50 hover:text-cyan-900'
                        }`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        {t(`nav.${item.key}`)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="mt-5">
              <LanguageSwitcher className="w-fit" onNavigate={closeMenu} />
            </div>

            <Link
              href="/appointment"
              onClick={closeMenu}
              className="mt-5 inline-flex rounded-full bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
            >
              {t('common.bookAppointment')}
            </Link>
          </div>
        </>
      ) : null}
    </>
  );
}
