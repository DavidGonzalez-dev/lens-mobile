import { Injectable, Injector, effect, inject, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';

import { NOTIFIER } from '../../core/notifications/notifier';
import { ALERT_REPOSITORY, TELEMETRY_DATA_VERSION, TELEMETRY_REPOSITORY } from '../../telemetry/telemetry.tokens';

import { checkAndNotify } from './check-and-notify';
import type { EvaluatedRule } from './evaluate-alert-rules';

/** RF-08: rules are evaluated again every 15 minutes while the app is open. */
export const CHECK_INTERVAL_MS = 15 * 60_000;

/**
 * RF-08: the single place where alert rules get evaluated. It runs when the app opens,
 * when it comes back to the foreground, every 15 minutes while open and whenever another
 * demo scenario is loaded. Tapping a notification opens the affected service.
 */
@Injectable({ providedIn: 'root' })
export class AlertMonitor {
  private readonly alerts = inject(ALERT_REPOSITORY);
  private readonly telemetry = inject(TELEMETRY_REPOSITORY);
  private readonly notifier = inject(NOTIFIER);
  private readonly router = inject(Router);
  private readonly dataVersion = inject(TELEMETRY_DATA_VERSION);
  private readonly injector = inject(Injector);

  /** The check in progress; the next one waits for it so a transition is never recorded twice. */
  private last: Promise<unknown> = Promise.resolve();
  private started = false;

  check(): Promise<EvaluatedRule[]> {
    const run = this.last
      .catch(() => undefined)
      .then(() => checkAndNotify(this.alerts, this.telemetry, this.notifier, Date.now()));
    this.last = run;
    return run;
  }

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    this.notifier.onTap((extra) => {
      if (extra['service']) {
        void this.router.navigate(['/tabs/services', extra['service']]);
      }
    });

    // Runs once right away (the app just opened) and again every time a scenario is loaded.
    effect(
      () => {
        this.dataVersion();
        untracked(() => void this.check());
      },
      { injector: this.injector },
    );

    setInterval(() => void this.check(), CHECK_INTERVAL_MS);
    // Android pauses the WebView timers in the background, so check again on return.
    void App.addListener('resume', () => void this.check());
  }
}
