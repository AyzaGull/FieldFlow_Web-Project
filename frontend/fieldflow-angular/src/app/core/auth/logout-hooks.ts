import { Injectable } from '@angular/core';

/**
 * Features that must clean up when the user logs out register a hook at RUNTIME, without the auth code
 * knowing about them. Example (Module 4, in the field shell component):
 *
 *   private readonly unregister = inject(LogoutHookRegistry).register(() => this.duty.endDutyQuietly());
 *   ngOnDestroy() { this.unregister(); }
 *
 * (A runtime registry is used, not a DI multi-token, because lazy-loaded routes get their own injector
 *  which the root-level AuthStore cannot see.)
 * Hooks run in parallel, each failure is ignored, BEFORE the session is cleared so they can still call the API.
 */
export type LogoutHook = () => void | Promise<void>;

@Injectable({ providedIn: 'root' })
export class LogoutHookRegistry {
  private readonly hooks = new Set<LogoutHook>();

  /** Returns a function that removes the hook again. */
  register(hook: LogoutHook): () => void {
    this.hooks.add(hook);
    return () => this.hooks.delete(hook);
  }

  /** Called by AuthStore.logout(). */
  async runAll(): Promise<void> {
    await Promise.allSettled([...this.hooks].map((h) => Promise.resolve().then(h)));
  }
}
