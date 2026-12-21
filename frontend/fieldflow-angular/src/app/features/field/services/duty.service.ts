import { Injectable, inject, signal, DestroyRef } from '@angular/core';
import { FieldApi } from '../../../core/api/field.api';
import { AuthStore } from '../../../core/auth/auth.store';
import { ConfirmService } from '../../../core/ui/confirm.service';
import { NotificationService } from '../../../core/notify/notification.service';
import { firstValueFrom, timeout } from 'rxjs';
import { LocationService } from './location.service';
@Injectable()
export class DutyService {
  api = inject(FieldApi);
  auth = inject(AuthStore);
  confirm = inject(ConfirmService);
  notify = inject(NotificationService);
  location = inject(LocationService);
  ref = inject(DestroyRef);
  since = signal<string | null>(null);
  busy = signal(false);
  private epoch = 0;
  // Remember the exact shift. A delayed retry must never close a newer shift.
  private readonly stopKey = 'ff.stop.' + this.auth.user()?.id;
  pending = signal(localStorage.getItem(this.stopKey));
  constructor() {
    const reconnect = () => {
      if (this.pending() && !this.busy()) void this.restore();
    };
    window.addEventListener('online', reconnect);
    this.ref.onDestroy(() => window.removeEventListener('online', reconnect));
    this.restore();
  }
  async restore() {
    this.busy.set(true);
    try {
      const s = await firstValueFrom(this.api.duty());
      if (this.ref.destroyed) return;
      if (this.pending()) {
        if (s.onDuty && s.startedAt === this.pending()) {
          await this.end();
          return;
        }
        this.clearStop();
        // A different shift needs an explicit opt-in on this device.
        return;
      }
      if (s.onDuty) await this.start(s.startedAt);
    } catch (e) {
      this.notify.error(e);
    } finally {
      this.busy.set(false);
    }
  }
  async start(existing: string | null = null) {
    const key = 'ff.privacy.' + this.auth.user()?.id;
    this.busy.set(true);
    const epoch = ++this.epoch;
    try {
      if (!localStorage.getItem(key)) {
        if (
          !(await this.confirm.ask({
            title: 'Share location on duty?',
            message:
              'The office sees your position every 30 seconds while on duty. Locations are kept for 30 days. Stop sharing at any time by going off duty.',
            confirmText: 'I understand — start duty',
          }))
        ) {
          if (existing) await this.end();
          return;
        }
        localStorage.setItem(key, 'yes');
      }
      if (this.ref.destroyed || epoch !== this.epoch) return;
      const pos = await this.location.permission();
      if (epoch !== this.epoch || this.ref.destroyed) return;
      const since = existing ?? (await firstValueFrom(this.api.startDuty())).startedAt;
      if (epoch !== this.epoch || this.ref.destroyed) return;
      this.since.set(since);
      if (!existing) this.notify.success('On duty');
      this.location.start(pos, () => this.end(true));
    } catch {
      this.notify.error('Unable to start duty. Allow location access, use HTTPS and check your connection.');
      if (existing) await this.end();
    } finally {
      this.busy.set(false);
    }
  }
  private clearStop() {
    localStorage.removeItem(this.stopKey);
    this.pending.set(null);
  }
  async end(quiet = false) {
    this.epoch++;
    this.location.stop();
    this.busy.set(true);
    const shift = this.since();
    this.since.set(null);
    if (shift) {
      this.pending.set(shift);
      localStorage.setItem(this.stopKey, shift);
    }
    try {
      await firstValueFrom(this.api.endDuty().pipe(timeout(2500)));
      this.clearStop();
      if (!quiet) this.notify.success('Off duty');
    } catch {
      if (!quiet) this.notify.error('Tracking stopped here. Reconnect to close your server session.');
    } finally {
      this.busy.set(false);
    }
  }
}
