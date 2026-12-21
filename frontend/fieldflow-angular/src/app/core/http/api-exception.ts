import { ErrorCode } from '../models';

/**
 * The ONLY error type features ever see from the API layer.
 * The error interceptor converts every failure (server error envelope, network down, timeout)
 * into this, so components never touch HttpErrorResponse.
 */
export class ApiException extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode | string,
    message: string,
    public readonly fieldErrors: Record<string, string[]> | null = null,
    public readonly traceId: string | null = null,
  ) {
    super(message);
    this.name = 'ApiException';
  }

  get isNetworkError(): boolean { return this.code === 'NETWORK_ERROR'; }
  get isValidation(): boolean { return this.code === 'VALIDATION_ERROR'; }
  get isConflict(): boolean { return this.status === 409; }
  get isForbidden(): boolean { return this.status === 403; }
  get isNotFound(): boolean { return this.status === 404; }
}

export const isApiException = (e: unknown): e is ApiException => e instanceof ApiException;

/** Message safe to show to a user for any thrown value. */
export function errorMessage(e: unknown): string {
  if (isApiException(e)) return e.message;
  return 'Something unexpected went wrong. Please try again.';
}
