import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { AlertMonitor } from './features/alerts/alert-monitor';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    // RF-08: evaluate the alert rules from launch, whatever screen is open.
    inject(AlertMonitor).start();
  }
}
