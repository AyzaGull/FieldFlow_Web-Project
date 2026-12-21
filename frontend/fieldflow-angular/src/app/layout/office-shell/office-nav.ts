import { UserRole } from '../../core/models';

export interface NavItem {
  label: string;
  icon: string;          // Material icon name
  path: string;          // absolute route
  roles: UserRole[];
}

/** Office navigation. FROZEN: every module's route is already listed. */
export const OFFICE_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'dashboard', path: '/office/dashboard', roles: ['Administrator', 'Planner'] },
  { label: 'Schedule', icon: 'calendar_month', path: '/office/schedule', roles: ['Administrator', 'Planner'] },
  { label: 'Jobs', icon: 'assignment', path: '/office/jobs', roles: ['Administrator', 'Planner'] },
  { label: 'Live map', icon: 'map', path: '/office/map', roles: ['Administrator', 'Planner'] },
  { label: 'Customers', icon: 'business', path: '/office/customers', roles: ['Administrator', 'Planner'] },
  { label: 'Sites', icon: 'location_on', path: '/office/sites', roles: ['Administrator', 'Planner'] },
  { label: 'Staff', icon: 'groups', path: '/office/staff', roles: ['Administrator'] },
];
