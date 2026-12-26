import { FloatingHubItem } from '../types';

export const FLOATING_HUBS: FloatingHubItem[] = [
  {
    id: 'sat',
    title: 'Prepare for SAT',
    shortLabel: 'SAT Prep',
    iconName: 'BookOpenCheck',
    description: 'Bluebook-style Digital SAT practice tests, question bank, and study theory.',
    badge: 'Digital SAT Format',
    colorTheme: 'blue',
    gradient: 'from-blue-600 via-blue-700 to-slate-800',
  },
  {
    id: 'scholarship',
    title: 'Government Scholarships',
    shortLabel: 'Scholarships',
    iconName: 'GraduationCap',
    description: 'Explore fully funded government grants, bilateral sponsorships, and national awards.',
    badge: 'Government Programs',
    colorTheme: 'emerald',
    gradient: 'from-emerald-700 via-slate-800 to-slate-900',
  },
  {
    id: 'match',
    title: 'Find Your Best Match',
    shortLabel: 'University Match',
    iconName: 'Compass',
    description: 'Share your preferences and discover universities tailored to your goals.',
    badge: 'University Catalog',
    colorTheme: 'blue',
    gradient: 'from-slate-800 via-blue-900 to-slate-950',
  },
  {
    id: 'pakistani',
    title: 'Pakistani Scholarships',
    shortLabel: 'Pakistani Grants',
    iconName: 'Building2',
    description: 'HEC, Ehsaas, PEEF, LUMS NOP, NUST, FAST, and provincial funding programs.',
    badge: 'National Portal',
    colorTheme: 'green',
    gradient: 'from-emerald-700 via-green-700 to-slate-900',
  },
];
