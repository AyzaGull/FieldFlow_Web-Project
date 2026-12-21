import { PageQuery } from './common';

// Module 3 contracts (jobs). FROZEN — see docs/API_CONTRACTS.md section 8 and docs/JOB_STATUS_FLOW.md.
// Dates are "yyyy-MM-dd", times "HH:mm", instants are ISO-8601 UTC strings.

export type JobStatus = 'Created' | 'Assigned' | 'Started' | 'Completed' | 'Failed';
export type JobPriority = 'Low' | 'Normal' | 'High' | 'Urgent';

export const JOB_STATUSES: JobStatus[] = ['Created', 'Assigned', 'Started', 'Completed', 'Failed'];
export const JOB_PRIORITIES: JobPriority[] = ['Low', 'Normal', 'High', 'Urgent'];

/**
 * Mirror of the server's state machine, ONLY for hiding/disabling buttons.
 * The server is the authority and will reject anything illegal (409 INVALID_STATUS_TRANSITION).
 */
export const NEXT_STATUSES: Record<JobStatus, JobStatus[]> = {
  Created: ['Assigned'],
  Assigned: ['Assigned', 'Created', 'Started', 'Failed'],
  Started: ['Completed', 'Failed'],
  Completed: [],
  Failed: [],
};
export const isJobEditable = (s: JobStatus) => s === 'Created' || s === 'Assigned';
export const isJobFinished = (s: JobStatus) => s === 'Completed' || s === 'Failed';

export interface JobSummary {
  id: number;
  title: string;
  jobDate: string;
  windowStart: string;
  windowEnd: string;
  priority: JobPriority;
  status: JobStatus;
  siteId: number;
  siteName: string;
  siteAddress: string;
  customerId: number;
  customerName: string;
  assignedUserId: number | null;
  assignedUserName: string | null;
  /** Send this back on update/assign/unassign (optimistic concurrency). */
  rowVersion: number;
}

export interface JobDetail extends JobSummary {
  description: string | null;
  failureReason: string | null;
  siteLatitude: number;
  siteLongitude: number;
  siteContactName: string | null;
  siteContactPhone: string | null;
  accessNotes: string | null;
  customerContactName: string | null;
  customerPhone: string | null;
  customerEmail: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobListQuery extends PageQuery {
  dateFrom?: string;
  dateTo?: string;
  status?: JobStatus;
  priority?: JobPriority;
  assignedUserId?: number;
  unassigned?: boolean;
  overdue?: boolean;
  siteId?: number;
  customerId?: number;
  search?: string;
  sort?: 'jobDate' | '-jobDate' | 'priority' | '-priority' | 'status' | 'title';
}

export interface CreateJobRequest {
  title: string;
  description: string | null;
  siteId: number;
  jobDate: string;
  windowStart: string;
  windowEnd: string;
  priority: JobPriority;
  /** Optional: create the job already assigned (status becomes Assigned). */
  assignedUserId: number | null;
}

export interface UpdateJobRequest {
  title: string;
  description: string | null;
  siteId: number;
  jobDate: string;
  windowStart: string;
  windowEnd: string;
  priority: JobPriority;
  rowVersion: number;
}

export interface AssignJobRequest {
  assignedUserId: number;
  rowVersion: number;
}

export interface UnassignJobRequest {
  rowVersion: number;
}

export interface JobHistoryEntry {
  id: number;
  oldStatus: JobStatus | null;
  newStatus: JobStatus;
  changedByUserId: number;
  changedByName: string;
  assignedUserId: number | null;
  assignedUserName: string | null;
  note: string | null;
  changedAt: string;
}
