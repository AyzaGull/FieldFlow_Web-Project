import { Injectable, inject, signal } from '@angular/core';
import { FieldApi } from '../../../core/api/field.api';
import { INTERVALS } from '../../../core/config/app-config';
import { ApiException } from '../../../core/http/api-exception';
@Injectable()
export class LocationService {
  private api = inject(FieldApi);
  private watch?: number;
  private timer?: number;
  private lock?: WakeLockSentinel;
  private fix?: GeolocationCoordinates;
  warning = signal('');
  permission() {
    return new Promise<GeolocationPosition>((ok, no) =>
      navigator.geolocation.getCurrentPosition(ok, no, { timeout: 15000, enableHighAccuracy: true }),
    );
  }
  async wake() {
    try {
      if (!this.lock || this.lock.released) {
        const lock = await navigator.wakeLock.request('screen');
        if (this.watch === undefined) await lock.release();
        else this.lock = lock;
      }
    } catch {
      /* Some phones do not support wake locks. */
    }
  }
  start(pos: GeolocationPosition, off: () => void) {
    this.stop();
    this.warning.set('');
    this.fix = pos.coords;
    const ping = () => {
      const c = this.fix;
      if (!c || !navigator.onLine) return;
      this.api
        .sendPing({ latitude: c.latitude, longitude: c.longitude, accuracyMeters: c.accuracy })
        .subscribe({
          error: (e: ApiException) => {
            if (e.code === 'NOT_ON_DUTY' || e.status === 401) {
              this.stop();
              off();
            }
          },
        });
    };
    this.watch = navigator.geolocation.watchPosition(
      (p) => {
        this.fix = p.coords;
        this.warning.set('');
      },
      (e) => {
        this.fix = undefined;
        this.warning.set('Location unavailable. Check GPS permissions.');
        if (e.code === 1) {
          this.stop();
          off();
        }
      },
      { enableHighAccuracy: true },
    );
    this.timer = window.setInterval(ping, INTERVALS.locationPingMs);
    this.visible = () => {
      if (document.visibilityState === 'visible') {
        ping();
        this.wake();
      }
    };
    document.addEventListener('visibilitychange', this.visible);
    this.visible();
  }
  private visible = () => {};
  stop() {
    if (this.watch !== undefined) navigator.geolocation.clearWatch(this.watch);
    this.watch = undefined;
    this.fix = undefined;
    window.clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.visible);
    this.lock?.release().catch(() => {});
    this.lock = undefined;
  }
  ngOnDestroy() {
    this.stop();
  }
}
