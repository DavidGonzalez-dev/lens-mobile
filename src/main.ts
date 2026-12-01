import { inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
  PreloadAllModules,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { LocalNotifier } from './app/core/notifications/local-notifier';
import { NOTIFIER } from './app/core/notifications/notifier';
import { SettingsStore } from './app/features/settings/settings.store';
import { provideTelemetry } from './app/telemetry/infrastructure/provide-telemetry';

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular(),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    provideTelemetry(),
    { provide: NOTIFIER, useClass: LocalNotifier },
    // Apply the saved theme and scenario before the first screen shows.
    provideAppInitializer(() => inject(SettingsStore).init()),
  ],
});
