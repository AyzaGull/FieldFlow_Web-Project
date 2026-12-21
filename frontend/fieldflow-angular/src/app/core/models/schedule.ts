import { JobSummary } from './jobs';

// Module 3 contracts (schedule, dashboard, map). FROZEN — see docs/API_CONTRACTS.md sections 9-11.

export interface StaffDay {
  userId: number;
  fullName: string;
  phone: string | null;
  isOnDuty: boolean;
  jobs: JobSummary[];            // ordered by window start
}

export interface DaySchedule {
  date: string;
  staff: StaffDay[];             // every ACTIVE field staff member, even with no jobs
  unassigned: JobSummary[];      // status Created on that date
}

export interface StaffWeek {
  userId: number;
  fullName: string;
  jobsByDate: Record<string, JobSummary[]>;   // key = yyyy-MM-dd, all 7 days present
}

export interface WeekSchedule {
  weekStart: string;             // Monday
  weekEnd: string;               // Sunday
  days: string[];                // the 7 dates
  staff: StaffWeek[];
  unassigned: Record<string, JobSummary[]>;
}

export interface DashboardSummary {
  date: string;
  completedToday: number;        // jobs dated today with status Completed
  inProgress: number;            // status Started (any date)
  overdue: number;               // see JobSql.OverduePredicate
  unassigned: number;            // status Created, dated today or later
  failedToday: number;
  totalToday: number;
  staffOnDuty: number;
}

export interface CurrentJobRef {
  id: number;
  title: string;
  siteName: string;
  status: 'Started';
  windowStart: string;
  windowEnd: string;
  siteLatitude: number;
  siteLongitude: number;
}

export interface StaffPosition {
  userId: number;
  fullName: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  lastPingAt: string;
  ageSeconds: number;
  /** true when the last ping is older than Tracking:StaleAfterSeconds — show a grey marker. */
  isStale: boolean;
  dutyStartedAt: string;
  /** The job this person has Started right now, or null. */
  currentJob: CurrentJobRef | null;
}
