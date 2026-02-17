import type {ClinicHour} from './types';

export const clinicInfo = {
  name: 'CyanSmile Dental Clinic',
  address: 'XXXX',
  phone: '+995 XXX XXX XXX',
  email: 'info@cyansmile.ge',
  city: 'Tbilisi',
};

export const clinicHours: ClinicHour[] = [
  {dayKey: 'monday', opensAt: '09:00', closesAt: '19:00'},
  {dayKey: 'tuesday', opensAt: '09:00', closesAt: '19:00'},
  {dayKey: 'wednesday', opensAt: '09:00', closesAt: '19:00'},
  {dayKey: 'thursday', opensAt: '09:00', closesAt: '19:00'},
  {dayKey: 'friday', opensAt: '09:00', closesAt: '18:00'},
  {dayKey: 'saturday', opensAt: '10:00', closesAt: '16:00'},
  {dayKey: 'sunday', opensAt: '00:00', closesAt: '00:00', closed: true},
];
