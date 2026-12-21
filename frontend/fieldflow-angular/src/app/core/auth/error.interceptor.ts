import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { ApiException } from '../http/api-exception';
import { ApiErrorBody } from '../models';
import { AuthStore } from './auth.store';

/**
 * Turns EVERY failed HTTP call into an ApiException (see core/http/api-exception.ts):
 *   - server error envelope -> code/message/fieldErrors/traceId from the body
 *   - status 0 / timeout     -> NETWORK_ERROR ("can't reach the server")
 *   - unexpected body        -> generic message with the status
 * A 401 on anything except the login call means the session is gone: clear it and go to /login.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);

      // Blob requests (file downloads) deliver the error body as a Blob: read it as text first.
      const bodyPromise = err.error instanceof Blob ? err.error.text().then(safeParse) : Promise.resolve(err.error);

      return from(bodyPromise).pipe(
        switchMap((body) => {
          const ex = toApiException(err, body);
          const isLoginCall = req.url.endsWith('/auth/login');
          if (ex.status === 401 && !isLoginCall && auth.isLoggedIn()) auth.expire();
          return throwError(() => ex);
        }),
      );
    }),
  );
};

function safeParse(text: string): unknown {
  try { return JSON.parse(text); } catch { return null; }
}

function toApiException(err: HttpErrorResponse, body: unknown): ApiException {
  if (err.status === 0) {
    return new ApiException(0, 'NETWORK_ERROR', "Can't reach the server. Check your internet connection and try again.");
  }
  const e = (body as ApiErrorBody | null)?.error;
  if (e && typeof e.code === 'string') {
    return new ApiException(err.status, e.code, e.message, e.fieldErrors ?? null, e.traceId ?? null);
  }
  return new ApiException(err.status, 'INTERNAL_ERROR', `The server returned an unexpected response (${err.status}).`);
}
