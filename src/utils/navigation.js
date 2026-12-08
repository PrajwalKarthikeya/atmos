import { Activity, CalendarDays, Compass, GitCompare, Map } from 'lucide-react';

/**
 * Single source of truth for ATMOS primary navigation routes.
 * Shared between desktop Navbar and mobile bottom dock.
 */
export const NAV_ITEMS = [
  {
    path: '/',
    label: 'Overview',
    shortLabel: 'Home',
    icon: Compass,
  },
  {
    path: '/forecast',
    label: 'Forecast',
    shortLabel: 'Forecast',
    icon: CalendarDays,
  },
  {
    path: '/maps',
    label: 'Radar & Maps',
    shortLabel: 'Maps',
    icon: Map,
  },
  {
    path: '/compare',
    label: 'Compare',
    shortLabel: 'Compare',
    icon: GitCompare,
  },
  {
    path: '/analytics',
    label: 'Analytics',
    shortLabel: 'Analytics',
    icon: Activity,
  },
];
