import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { errorMessage } from '../http/api-exception';

/**
 * Every successful save shows success(); every unexpected failure shows error().
 * (Teacher requirement: "every save tells the user it succeeded".) FROZEN.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snack = inject(MatSnackBar);

  success(message: string): void {
    this.snack.open(message, 'OK', { duration: 3500, panelClass: 'ff-snack-success', verticalPosition: 'top' });
  }

  info(message: string): void {
    this.snack.open(message, 'OK', { duration: 4000, panelClass: 'ff-snack-info', verticalPosition: 'top' });
  }

  /** Accepts a string or any thrown value (ApiException, Error...). Stays until dismissed or 8 s. */
  error(messageOrError: unknown): void {
    const text = typeof messageOrError === 'string' ? messageOrError : errorMessage(messageOrError);
    this.snack.open(text, 'Dismiss', { duration: 8000, panelClass: 'ff-snack-error', verticalPosition: 'top' });
  }
}
