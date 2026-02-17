import type {ServiceIcon} from '@/data/types';

type ServiceIconProps = {
  icon: ServiceIcon;
  className?: string;
};

export function ServiceIcon({icon, className}: ServiceIconProps) {
  const classes = className ?? 'h-6 w-6';

  switch (icon) {
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={classes} aria-hidden="true">
          <path
            d="M12 3 4 6v6c0 5 3.4 8.8 8 10 4.6-1.2 8-5 8-10V6l-8-3Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={classes} aria-hidden="true">
          <path d="M12 3 9.8 9.8 3 12l6.8 2.2L12 21l2.2-6.8L21 12l-6.8-2.2L12 3Z" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'implant':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={classes} aria-hidden="true">
          <path d="M12 2v8M8 6h8M9 12h6M10 16h4M11 20h2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="7" y="10" width="10" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'tooth':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={classes} aria-hidden="true">
          <path
            d="M7 3c-2 0-4 1.6-4 4.3 0 5.2 3.2 13.7 6.2 13.7 1.1 0 1.2-2.4 2.8-2.4S13.7 21 14.8 21C17.8 21 21 12.5 21 7.3 21 4.6 19 3 17 3c-2.1 0-3 1-5 1s-2.9-1-5-1Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'smile':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={classes} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 13c1 2 2.6 3 4 3s3-.8 4-3" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'child':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={classes} aria-hidden="true">
          <circle cx="12" cy="7" r="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M6 21v-4a6 6 0 0 1 12 0v4" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'scan':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={classes} aria-hidden="true">
          <path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'emergency':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={classes} aria-hidden="true">
          <path d="M12 3v18M3 12h18" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    default:
      return null;
  }
}
