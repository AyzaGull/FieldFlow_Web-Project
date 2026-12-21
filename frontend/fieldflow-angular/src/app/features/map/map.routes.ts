import { Component, computed, inject, signal } from '@angular/core';
import { Routes, RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Page } from '../../shared/page';
import { MapApi } from '../../core/api/map.api';
import { StaffPosition } from '../../core/models';
import { INTERVALS } from '../../core/config/app-config';
import { MapComponent, MapMarker } from '../../shared/map/map.component';
import { StateComponent } from '../../shared/components/state.component';
@Component({
  imports: [MapComponent, StateComponent, RouterLink],
  template: ` <div class="ff-stack ff-page">
    <h1>Live map</h1>
    <p class="ff-muted">Positions are shown only while staff are on duty. Updates every 15 seconds.</p>
    <ff-state
      [loading]="loading()"
      [error]="error()"
      (retry)="reload()"
      [empty]="!people().length"
      emptyTitle="Nobody is on duty right now"
      emptyMessage="Only recent positions are shown."
    >
      <div class="grid">
        <section class="ff-card">
          <h2>Field staff</h2>
          @for (w of people(); track w.userId) {
            <button [class.selected]="selected() === w.userId" (click)="selected.set(w.userId)">
              <strong>{{ w.fullName }}</strong>
              <p>{{ w.currentJob?.title || 'No job in progress' }}</p>
              <small>{{ w.isStale ? 'Stale · ' : '' }}Updated {{ w.ageSeconds }} s ago</small>
            </button>
            @if (w.userId === selected() && w.currentJob; as j) {
              <a [routerLink]="['/office/jobs', j.id]">View job at {{ j.siteName }}</a>
            }
          }
        </section>
        <ff-map [markers]="markers()" height="min(68vh,650px)" (markerClick)="select($event)" /></div
    ></ff-state>
  </div>`,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: 16px;
    }
    button {
      width: 100%;
      background: var(--ff-surface);
      padding: 16px;
      text-align: left;
      font: inherit;
      border: 0;
      border-bottom: 1px solid var(--ff-border);
      cursor: pointer;
    }
    button.selected {
      background: var(--ff-status-assigned-bg);
    }
    small {
      color: var(--ff-text-muted);
    }
    @media (max-width: 800px) {
      .grid {
        display: flex;
        flex-direction: column-reverse;
      }
    }
  `,
})
class LivePage extends Page {
  api = inject(MapApi);
  people = signal<StaffPosition[]>([]);
  selected = signal(0);
  markers = computed(() => {
    const m: MapMarker[] = this.people().map((w) => ({
      id: w.userId,
      lat: w.latitude,
      lng: w.longitude,
      label: w.fullName
        .split(' ')
        .map((x) => x[0])
        .join('')
        .slice(0, 2),
      popup: w.fullName,
      kind: 'staff',
      tone: w.isStale ? 'muted' : 'primary',
    }));
    const j = this.people().find((w) => w.userId === this.selected())?.currentJob;
    if (j)
      m.push({
        id: 'site',
        lat: j.siteLatitude,
        lng: j.siteLongitude,
        label: 'S',
        popup: j.siteName,
        tone: 'warning',
      });
    return m;
  });
  select(m: MapMarker) {
    if (typeof m.id === 'number') this.selected.set(m.id);
  }
  constructor() {
    super();
    this.reload();
    interval(INTERVALS.mapPollMs)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.reload(true));
  }
  reload(quiet = false) {
    this.load(this.api.staffPositions(), (v) => this.people.set(v), quiet);
  }
}
export const MAP_ROUTES: Routes = [{ path: '', component: LivePage }];
