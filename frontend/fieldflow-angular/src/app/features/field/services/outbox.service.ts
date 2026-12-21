import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { createStore, values, set, del } from 'idb-keyval';
import { firstValueFrom, fromEvent, interval, merge, Subject, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FieldApi } from '../../../core/api/field.api';
import { AuthStore } from '../../../core/auth/auth.store';
import { NotificationService } from '../../../core/notify/notification.service';
import { ApiException, errorMessage } from '../../../core/http/api-exception';
import { CompleteJobPayload, JobSummary } from '../../../core/models';
export interface Pending extends CompleteJobPayload {
  user: number;
  jobId: number;
  createdAt: number;
  state: 'queued' | 'sending' | 'rejected';
  lastError: string;
  job: JobSummary;
}
@Injectable()
export class OutboxService {
  private store = createStore('fieldflow', 'ff-outbox');
  private auth = inject(AuthStore);
  private api = inject(FieldApi);
  private notify = inject(NotificationService);
  private owner = this.auth.user()!.id;
  private ref = inject(DestroyRef);
  private sending = new Set<string>();
  items = signal<Pending[]>([]);
  count = computed(() => this.items().length);
  sent = new Subject<void>();
  cached: JobSummary[] = [];
  today = '';
  constructor() {
    this.refresh()
      .then(() => this.retry())
      .catch(() => this.notify.error('Storage unavailable. Enable browser storage for offline reports.'));
    merge(fromEvent(window, 'online'), interval(60000))
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.retry());
  }
  async refresh() {
    this.items.set(
      (await values<Pending>(this.store))
        .filter((i) => i.user === this.owner)
        .sort((a, b) => a.createdAt - b.createdAt),
    );
  }
  pending(id: number) {
    return this.items().find((i) => i.jobId === id);
  }
  async submit(job: JobSummary, payload: CompleteJobPayload) {
    const item: Pending = {
      ...payload,
      user: this.owner,
      job: {
        id: job.id,
        title: job.title,
        jobDate: job.jobDate,
        windowStart: job.windowStart,
        windowEnd: job.windowEnd,
        customerId: job.customerId,
        customerName: job.customerName,
        siteId: job.siteId,
        siteName: job.siteName,
        siteAddress: job.siteAddress,
        status: job.status,
        priority: job.priority,
        assignedUserId: job.assignedUserId,
        assignedUserName: job.assignedUserName,
        rowVersion: job.rowVersion,
      },
      jobId: job.id,
      createdAt: Date.now(),
      state: 'queued',
      lastError: '',
    };
    await set(item.clientSubmissionId, item, this.store);
    await this.refresh();
    if (!navigator.onLine) {
      this.notify.info('Saved on this phone — not sent yet');
      return;
    }
    await this.send(item);
  }
  async retry() {
    for (const item of this.items()) if (item.state !== 'rejected') await this.send(item);
  }
  async discard(item: Pending) {
    await del(item.clientSubmissionId, this.store);
    await this.refresh();
  }
  async send(item: Pending) {
    const key = item.clientSubmissionId;
    if (this.ref.destroyed || this.auth.user()?.id !== item.user || this.sending.has(key)) return;
    this.sending.add(key);
    try {
      if (!navigator.onLine) return;
      this.items.update((items) =>
        items.map((x) => (x.clientSubmissionId === key ? { ...x, state: 'sending' } : x)),
      );
      if (this.ref.destroyed) return;
      await firstValueFrom(this.api.complete(item.jobId, item).pipe(timeout(60000)));
      await this.discard(item);
      this.notify.success('Report submitted ✓');
      this.sent.next();
    } catch (e) {
      const rejected = e instanceof ApiException && e.status >= 400 && e.status < 500 && e.status !== 401;
      item.state = rejected ? 'rejected' : 'queued';
      item.lastError =
        e instanceof ApiException
          ? Object.values(e.fieldErrors ?? {})
              .flat()
              .join(' ') || e.message
          : errorMessage(e);
      await set(key, item, this.store);
      await this.refresh();
      if (rejected) this.notify.error(item.lastError);
      else this.notify.info('Saved on this phone — not sent yet');
    } finally {
      this.sending.delete(key);
    }
  }
}
