export type ServiceIcon =
  | 'shield'
  | 'sparkle'
  | 'implant'
  | 'tooth'
  | 'smile'
  | 'child'
  | 'scan'
  | 'emergency';

export type Service = {
  slug: string;
  translationKey: string;
  icon: ServiceIcon;
  priceRange: string;
  durationMinutes: number;
  featured: boolean;
};

export type Doctor = {
  id: string;
  name: string;
  photoSrc: string;
  photoWidth?: number;
  photoHeight?: number;
  experienceYears: number;
  translationKey: string;
};

export type Testimonial = {
  id: string;
  author: string;
  translationKey: string;
  rating: number;
};

export type FAQ = {
  id: string;
  translationKey: string;
  category: 'general' | 'payment' | 'treatment';
};

export type ClinicHour = {
  dayKey: string;
  opensAt: string;
  closesAt: string;
  closed?: boolean;
};
