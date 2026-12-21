import { Pipe, PipeTransform, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { ApiClient } from '../../core/api/api-client';

/**
 * Photos and signatures are private: GET /api/files/{id} needs the Authorization header, which an
 * <img src> cannot send. This pipe downloads the file with HttpClient (so the interceptor adds the token)
 * and returns a blob: URL.
 *
 *   <img [src]="photo.url | ffAuthImage | async" alt="Site photo" />
 */
@Pipe({ name: 'ffAuthImage' })
export class AuthImagePipe implements PipeTransform {
  private urls: string[] = [];
  ngOnDestroy() {
    this.urls.forEach((url) => URL.revokeObjectURL(url));
  }
  private cache = new Map<string, Observable<string | null>>();
  private readonly api = inject(ApiClient);

  transform(url: string | null | undefined): Observable<string | null> {
    if (!url) return of(null);
    let cached = this.cache.get(url);
    if (!cached) {
      cached = this.api.getBlob(url.replace(/^\/api/, '')).pipe(
        map((blob) => {
          const url = URL.createObjectURL(blob);
          this.urls.push(url);
          return url;
        }),
        catchError(() => of(null)),
        shareReplay({ bufferSize: 1, refCount: true }),
      );
      this.cache.set(url, cached);
    }
    return cached;
  }
}
