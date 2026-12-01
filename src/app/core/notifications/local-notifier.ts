import { LocalNotifications } from '@capacitor/local-notifications';

import type { Notice, Notifier } from './notifier';

/**
 * Notifier over @capacitor/local-notifications: system notifications on Android, the
 * browser Notification API on the web. Asks for the permission on the first notice
 * (Android 13+). A denied permission or a plugin error never breaks the caller.
 */
export class LocalNotifier implements Notifier {
  /**
   * First call to the plugin; every other call waits for it. On the web Capacitor loads the
   * plugin lazily and two calls made at the same time would each create their own instance,
   * leaving the tap listener on one and the notifications on the other.
   */
  private readonly ready = LocalNotifications.checkPermissions().catch(() => undefined);

  async show(notices: Notice[]): Promise<void> {
    if (notices.length === 0) {
      return;
    }
    try {
      await this.ready;
      if (!(await this.hasPermission())) {
        return;
      }
      await LocalNotifications.schedule({
        notifications: notices.map((notice) => ({
          id: notice.id,
          title: notice.title,
          body: notice.body,
          extra: notice.extra,
          // Shown right away, so no exact alarm (and no "Alarms & reminders" prompt) is needed.
          isExactNotification: false,
          // Also show it while the app is open.
          foreground: true,
        })),
      });
    } catch (error) {
      console.warn('Could not show the notification', error);
    }
  }

  onTap(handler: (extra: Record<string, string>) => void): void {
    void this.ready.then(() =>
      LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
        handler((action.notification.extra ?? {}) as Record<string, string>);
      }),
    );
  }

  /** Asks once (Android 13+ dialog, browser prompt); after a "no" it stays quiet. */
  private async hasPermission(): Promise<boolean> {
    let { display } = await LocalNotifications.checkPermissions();
    if (display === 'prompt' || display === 'prompt-with-rationale') {
      ({ display } = await LocalNotifications.requestPermissions());
    }
    return display === 'granted';
  }
}
