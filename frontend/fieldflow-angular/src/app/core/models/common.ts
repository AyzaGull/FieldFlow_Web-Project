// Shared API envelope + paging types. FROZEN — see docs/API_CONTRACTS.md sections 1-3.

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: ErrorCode | string;
    message: string;
    /** Keys are camelCase JSON property names, e.g. { "windowEnd": ["End must be after start."] } */
    fieldErrors: Record<string, string[]> | null;
    traceId: string | null;
  };
}

export type ErrorCode =
  | 'VALIDATION_ERROR' | 'INVALID_CREDENTIALS' | 'UNAUTHORIZED' | 'ACCOUNT_INACTIVE' | 'FORBIDDEN'
  | 'NOT_FOUND' | 'DUPLICATE' | 'HAS_DEPENDENTS' | 'CONCURRENCY_CONFLICT' | 'INVALID_STATUS_TRANSITION'
  | 'BUSINESS_RULE_VIOLATION' | 'NOT_ON_DUTY' | 'PAYLOAD_TOO_LARGE' | 'UNSUPPORTED_MEDIA_TYPE'
  | 'DATABASE_UNAVAILABLE' | 'INTERNAL_ERROR' | 'NETWORK_ERROR';

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PageQuery {
  page?: number;      // default 1
  pageSize?: number;  // default 20, max 100
}
