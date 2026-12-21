import { Component, Injectable, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;     // default "Confirm"
  cancelText?: string;      // default "Cancel"
  /** Red confirm button — use for every destructive action (delete, deactivate, fail a job...). */
  danger?: boolean;
}

@Component({
  selector: 'ff-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content><p class="ff-confirm-msg">{{ data.message }}</p></mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">{{ data.cancelText ?? 'Cancel' }}</button>
      <button mat-flat-button [mat-dialog-close]="true" [class.ff-danger]="data.danger" cdkFocusInitial>
        {{ data.confirmText ?? 'Confirm' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `.ff-confirm-msg { margin: 0; line-height: 1.5; }`,
})
export class ConfirmDialogComponent {
  protected readonly data = inject<ConfirmOptions>(MAT_DIALOG_DATA);
}

/**
 * Every destructive action asks first:
 *   if (!(await this.confirm.ask({ title: 'Delete customer?', message: '...', confirmText: 'Delete', danger: true }))) return;
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(MatDialog);

  async ask(options: ConfirmOptions): Promise<boolean> {
    const ref = this.dialog.open(ConfirmDialogComponent, { data: options, width: 'min(92vw, 420px)', autoFocus: false });
    return (await ref.afterClosed().toPromise()) === true;
  }
}
