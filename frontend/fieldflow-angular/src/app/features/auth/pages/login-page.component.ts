import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators as V } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthApi } from '../../../core/api/auth.api';
import { AuthStore } from '../../../core/auth/auth.store';
import { Page, InputComponent } from '../../../shared/page';
@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatIconModule, InputComponent],
  template: ` <main>
    <section>
      <div class="brand"><mat-icon>route</mat-icon>FieldFlow</div>
      <div class="intro">
        <h1>From dispatch<br />to sign-off.</h1>
        <p>Schedule visits, follow field teams and collect signed reports in one place.</p>
      </div>
      <svg viewBox="0 0 550 220" aria-hidden="true">
        <g fill="none" stroke="currentColor">
          <path
            d="M-20 190H140Q165 190 165 165V85Q165 60 190 60H345Q375 60 375 90V118Q375 148 405 148H560"
            stroke-width="5"
            stroke-dasharray="10 6"
          />
          <path
            d="M-5 80H550M0 110H550M85 0V220M275 0V220M310 0V220M0 18L230 220M0 200L220 0M430 0L550 110M495 0V220"
            opacity=".35"
            stroke-width="2"
          />
        </g>
        <g fill="currentColor">
          <circle cx="165" cy="145" r="11" />
          <circle cx="278" cy="60" r="11" />
          <path d="M439 148Q405 113 405 94a34 34 0 0 1 68 0Q473 113 439 148Z" />
        </g>
        <circle cx="439" cy="94" r="12" fill="var(--ff-nav-bg)" />
      </svg>
    </section>
    <form class="ff-stack" [formGroup]="form" (ngSubmit)="login()">
      <div class="ff-kicker">Team access</div>
      <h1>Sign in</h1>
      <p class="ff-muted">Use your FieldFlow work account.</p>
      @if (expired) {
        <p class="ff-note">Your session expired. Please sign in again.</p>
      }
      <ff-input label="Email address" type="email" auto="username" name="email" [group]="form" />
      <div class="password">
        <ff-input
          label="Password"
          [type]="visible() ? 'text' : 'password'"
          name="password"
          auto="current-password"
          [group]="form"
        /><button
          type="button"
          mat-icon-button
          (click)="visible.set(!visible())"
          [attr.aria-label]="visible() ? 'Hide password' : 'Show password'"
        >
          <mat-icon>{{ visible() ? 'visibility_off' : 'visibility' }}</mat-icon>
        </button>
      </div>
      @if (banner()) {
        <p role="alert">{{ banner() }}</p>
      }
      <button type="submit" mat-flat-button [disabled]="saving()">
        {{ saving() ? 'Signing in…' : 'Sign in' }} <mat-icon iconPositionEnd>arrow_forward</mat-icon>
      </button>
    </form>
  </main>`,
  styles: `
    main {
      display: grid;
      grid-template-columns: 45% 1fr;
      background: var(--ff-surface);
      min-height: 100dvh;
    }
    section {
      background: var(--ff-nav-bg);
      color: var(--ff-primary-contrast);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    section h1 {
      font-size: clamp(2rem, 5vw, 5rem);
      line-height: 1.08;
      margin-bottom: 24px;
    }
    .brand,
    .intro {
      padding: 8% 10%;
    }
    .intro p {
      max-width: 35ch;
      line-height: 1.7;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 1.5rem;
      font-weight: 700;
    }
    .brand mat-icon,
    svg {
      color: var(--ff-nav-accent);
    }
    form {
      width: min(400px, 84%);
      margin: auto;
      padding: 40px 0;
      gap: 22px;
    }
    form h1 {
      margin-bottom: -14px;
    }
    .password {
      position: relative;
    }
    .password button {
      position: absolute;
      right: 4px;
      top: 31px;
    }
    button[type='submit'],
    button[mat-flat-button] {
      height: 52px;
    }
    @media (max-width: 760px) {
      main {
        display: block;
      }
      .intro,
      svg {
        display: none;
      }
      .brand {
        padding: 22px 8%;
      }
    }
  `,
})
export class LoginPageComponent extends Page {
  api = inject(AuthApi);
  auth = inject(AuthStore);
  expired = this.route.snapshot.queryParamMap.has('expired');
  visible = signal(false);
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [V.required, V.email, V.maxLength(190)]],
    password: ['', [V.required, V.maxLength(100)]],
  });
  login() {
    this.save(
      this.api.login(this.form.getRawValue()),
      (r) => {
        this.auth.setSession(r);
        this.router.navigateByUrl(r.landingPath);
      },
      this.form,
      '',
    );
  }
}
