import { Component, ElementRef, OnDestroy, afterNextRender, effect, input, output, viewChild } from '@angular/core';
import * as L from 'leaflet';
import { DEFAULT_MAP_CENTER } from '../../core/config/app-config';

export interface MapMarker {
  id: string | number;
  lat: number;
  lng: number;
  /** Short text inside the marker (e.g. initials). */
  label?: string;
  /** Plain-text popup (escaped). Use \n for line breaks. */
  popup?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'muted';
  kind?: 'site' | 'staff';
}

/**
 * The ONE map component (Leaflet + OpenStreetMap tiles — free, no API key). FROZEN.
 *  - Module 2: <ff-map [markers]="[siteMarker]" [pickable]="true" (picked)="setCoordinates($event)" />
 *  - Module 3: live staff map: <ff-map [markers]="staffMarkers()" (markerClick)="select($event)" />
 *  - Module 4: small read-only site map on the job detail screen.
 * Markers are Leaflet divIcons (CSS), so no marker image files are needed (avoids the classic bundler icon bug).
 * The map re-draws whenever `markers` changes and fits the view to the markers when `autoFit` is true.
 */
@Component({
  selector: 'ff-map',
  template: `<div #host class="ff-map-host" [style.height]="height()"></div>`,
  styles: `
    :host { display: block; }
    .ff-map-host { width: 100%; min-height: 220px; border-radius: var(--ff-radius); border: 1px solid var(--ff-border); z-index: 0; }
  `,
})
export class MapComponent implements OnDestroy {
  readonly markers = input<MapMarker[]>([]);
  readonly height = input('420px');
  readonly center = input<{ lat: number; lng: number } | null>(null);
  readonly zoom = input<number>(DEFAULT_MAP_CENTER.zoom);
  readonly autoFit = input(true);
  /** When true, clicking the map emits `picked` with the clicked coordinates (used to set a site location). */
  readonly pickable = input(false);

  readonly picked = output<{ lat: number; lng: number }>();
  readonly markerClick = output<MapMarker>();

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  private map?: L.Map;
  private layer?: L.LayerGroup;
  private resizeObserver?: ResizeObserver;
  private fittedOnce = false;

  constructor() {
    afterNextRender(() => {
      this.map = L.map(this.host().nativeElement, { zoomControl: true, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(this.map);
      this.layer = L.layerGroup().addTo(this.map);

      const c = this.center() ?? DEFAULT_MAP_CENTER;
      this.map.setView([c.lat, c.lng], this.zoom());
      this.map.on('click', (e: L.LeafletMouseEvent) => {
        if (this.pickable()) this.picked.emit({ lat: round6(e.latlng.lat), lng: round6(e.latlng.lng) });
      });

      this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize());
      this.resizeObserver.observe(this.host().nativeElement);
      this.draw();
    });

    effect(() => {
      this.markers();
      this.center();
      this.draw();
    });
  }

  private draw(): void {
    if (!this.map || !this.layer) return;
    const markers = this.markers();
    this.layer.clearLayers();

    for (const m of markers) {
      const icon = L.divIcon({
        className: 'ff-marker-wrap',
        html: `<span class="ff-marker ff-marker-${m.tone ?? 'primary'} ff-marker-${m.kind ?? 'site'}"><span>${escapeHtml(m.label ?? '')}</span></span>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });
      const marker = L.marker([m.lat, m.lng], { icon, title: m.popup?.split('\n')[0] ?? '' }).addTo(this.layer);
      if (m.popup) marker.bindPopup(escapeHtml(m.popup).replace(/\n/g, '<br>'));
      marker.on('click', () => this.markerClick.emit(m));
    }

    const c = this.center();
    if (markers.length > 0 && this.autoFit() && !(this.fittedOnce && markers.length > 1 && this.pickable())) {
      const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng] as L.LatLngTuple));
      this.map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 });
      this.fittedOnce = true;
    } else if (c && markers.length === 0) {
      this.map.setView([c.lat, c.lng], this.zoom());
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.map?.remove();
  }
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
