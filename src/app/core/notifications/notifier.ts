import { InjectionToken } from '@angular/core';

/** A notification shown on the device right away. */
export interface Notice {
  /** Showing a notice with the id of one still on screen replaces it. 32-bit integer (Android). */
  id: number;
  title: string;
  body: string;
  /** Data handed back when the user taps the notification. */
  extra: Record<string, string>;
}

/** Port for system notifications, so the alert logic does not depend on Capacitor. */
export interface Notifier {
  show(notices: Notice[]): Promise<void>;
  /** Calls `handler` with the notice's `extra` when the user taps a notification. */
  onTap(handler: (extra: Record<string, string>) => void): void;
}

export const NOTIFIER = new InjectionToken<Notifier>('NOTIFIER');
