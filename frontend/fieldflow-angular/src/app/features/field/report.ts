import { Component, inject, signal, ElementRef, viewChild, afterNextRender } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import SignaturePad from 'signature_pad';
import { Page } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import { FieldApi } from '../../core/api/field.api';
import { JobSummary } from '../../core/models';
import { LIMITS } from '../../core/config/app-config';
import { OutboxService } from './services/outbox.service';
function blob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob>((ok, no) =>
    canvas.toBlob((b) => (b ? ok(b) : no()), type, LIMITS.photoJpegQuality),
  );
}
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, LIMITS.photoMaxEdgePx / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * ratio);
    c.height = Math.round(img.height * ratio);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return await blob(c, 'image/jpeg');
  } finally {
    img.close();
  }
}
@Component({
  imports: [RouterLink, MatButtonModule, ReactiveFormsModule, StateComponent],
  template: ` <a [routerLink]="['/field/jobs', id]">← Back to visit</a>
    <h1>Complete job</h1>
    <ff-state [loading]="loading()" [error]="error()" (retry)="reload()"
      ><h2>{{ job()?.title }}</h2></ff-state
    >
    <div class="ff-stack" [hidden]="loading() || !!error()">
      <label
        >Work completed<textarea
          [formControl]="notes"
          maxlength="2000"
          rows="5"
          placeholder="What did you do? Include results and follow-up."
        ></textarea>
      </label>
      <div>
        Photos ({{ photos().length }} / {{ limit }})<input
          #files
          hidden
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          (change)="add(files)"
        />
      </div>
      <button
        mat-stroked-button
        (click)="files.click()"
        [disabled]="processing() || photos().length >= limit"
      >
        {{ processing() ? 'Preparing…' : '+ Add photo' }}
      </button>
      <div class="ff-inline">
        @for (photo of photos(); track photo.url) {
          <div>
            <img [src]="photo.url" width="112" height="90" alt="Visit photo" /><br /><button
              mat-button
              (click)="remove(photo.url)"
            >
              Remove
            </button>
          </div>
        }
      </div>
      <div class="ff-split">
        <strong>Customer signature</strong><button mat-button (click)="clear()">Clear</button>
      </div>
      <canvas #canvas aria-label="Customer signature pad"></canvas>
      @if (oldUrl()) {
        <img [src]="oldUrl()" alt="Saved signature" />
        <p>Draw again to replace the saved signature.</p>
      }
      @if (banner()) {
        <p role="alert">{{ banner() }}</p>
      }
      <button
        mat-flat-button
        class="ff-main"
        (click)="submit()"
        [disabled]="
          !job() || saving() || processing() || !notes.value.trim() || !photos().length || !signed()
        "
      >
        {{ saving() ? 'Saving report…' : 'Submit report' }}
      </button>
    </div>`,
  styles: `
    canvas {
      width: 100%;
      height: 175px;
      border-radius: var(--ff-radius);
      border: 1px solid var(--ff-border-strong);
      background: var(--ff-surface);
      touch-action: none;
    }
    img {
      max-width: 100%;
      object-fit: cover;
      border-radius: var(--ff-radius-sm);
    }
    [hidden] {
      display: none !important;
    }
  `,
})
export class ReportPage extends Page {
  api = inject(FieldApi);
  box = inject(OutboxService);
  job = signal<JobSummary | null>(null);
  notes = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(2000)],
  });
  limit = LIMITS.maxPhotos;
  processing = signal(false);
  photos = signal<{ data: Blob; url: string }[]>([]);
  signed = signal(false);
  oldUrl = signal('');
  old?: Blob;
  key: string = crypto.randomUUID();
  canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  pad?: SignaturePad;
  observer?: ResizeObserver;
  constructor() {
    super();
    this.reload();
    afterNextRender(() => {
      const c = this.canvas().nativeElement;
      const pad = (this.pad = new SignaturePad(c, {
        penColor: getComputedStyle(c).getPropertyValue('--ff-text').trim(),
      }));
      pad.addEventListener('endStroke', () => this.signed.set(!pad.isEmpty()));
      this.observer = new ResizeObserver(() => {
        if (!c.clientWidth) return;
        const strokes = pad.toData();
        const scale = window.devicePixelRatio || 1;
        c.width = c.clientWidth * scale;
        c.height = c.clientHeight * scale;
        c.getContext('2d')!.scale(scale, scale);
        pad.clear();
        pad.fromData(strokes);
      });
      this.observer.observe(c);
    });
  }
  reload() {
    const pending = this.box.pending(this.id);
    if (pending?.state === 'rejected') {
      this.job.set(pending.job);
      this.key = pending.clientSubmissionId;
      this.notes.setValue(pending.notes);
      this.photos.set(pending.photos.map((data) => ({ data, url: URL.createObjectURL(data) })));
      this.old = pending.signature;
      this.oldUrl.set(URL.createObjectURL(this.old));
      this.signed.set(true);
      return;
    }
    this.load(this.api.job(this.id), (j) => {
      if (j.status !== 'Started' || pending)
        this.error.set('A report requires a started job with no pending submission.');
      else this.job.set(j);
    });
  }
  async add(input: HTMLInputElement) {
    this.processing.set(true);
    try {
      for (const file of Array.from(input.files ?? [])) {
        if (this.photos().length >= this.limit) break;
        const data = await shrink(file);
        this.photos.update((v) => [...v, { data, url: URL.createObjectURL(data) }]);
      }
    } catch {
      this.banner.set('Choose a readable image.');
    } finally {
      input.value = '';
      this.processing.set(false);
    }
  }
  async remove(url: string) {
    if (
      await this.confirm.ask({
        title: 'Remove photo?',
        message: 'This photo will be left out of the report.',
        danger: true,
      })
    ) {
      URL.revokeObjectURL(url);
      this.photos.update((v) => v.filter((p) => p.url !== url));
    }
  }
  async clear() {
    if (
      this.signed() &&
      !(await this.confirm.ask({
        title: 'Clear signature?',
        message: 'The customer will need to sign again.',
        danger: true,
      }))
    )
      return;
    this.pad?.clear();
    this.signed.set(false);
    this.old = undefined;
    URL.revokeObjectURL(this.oldUrl());
    this.oldUrl.set('');
  }
  async submit() {
    this.saving.set(true);
    try {
      const signature =
        this.pad?.isEmpty() && this.old ? this.old : await blob(this.canvas().nativeElement, 'image/png');
      await this.box.submit(this.job()!, {
        clientSubmissionId: this.key,
        notes: this.notes.value,
        photos: this.photos().map((p) => p.data),
        signature,
      });
      await this.router.navigateByUrl('/field/jobs');
    } catch {
      this.banner.set('Could not save the report. Check free storage and try again.');
    } finally {
      this.saving.set(false);
    }
  }
  ngOnDestroy() {
    this.observer?.disconnect();
    this.pad?.off();
    this.photos().forEach((p) => URL.revokeObjectURL(p.url));
    URL.revokeObjectURL(this.oldUrl());
  }
}
