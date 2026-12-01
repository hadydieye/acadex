import {
  CalendarDays,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Settings,
  Sparkles,
  TrendingUp,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = { label: string; href: string; icon: LucideIcon; mobile: boolean };

/** Ordre et libellés : SPECIFICATIONS_UI_UX §2.1 ; 5 entrées mobiles : §2.2. */
export const NAV_ITEMS: NavItem[] = [
  { label: 'Tableau de bord', href: '/', icon: LayoutDashboard, mobile: true },
  { label: 'Cursus', href: '/academics', icon: GraduationCap, mobile: true },
  { label: 'Documents', href: '/documents', icon: FileText, mobile: true },
  { label: 'Assistant', href: '/assistant', icon: Sparkles, mobile: true },
  { label: 'Planning', href: '/planner', icon: CalendarDays, mobile: true },
  { label: 'Progrès', href: '/progress', icon: TrendingUp, mobile: false },
  { label: 'Exercices', href: '/assessments', icon: ListChecks, mobile: false },
  { label: 'Automatisations', href: '/automations', icon: Workflow, mobile: false },
];

export const SETTINGS_ITEM: NavItem = {
  label: 'Paramètres',
  href: '/settings',
  icon: Settings,
  mobile: false,
};

export function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
