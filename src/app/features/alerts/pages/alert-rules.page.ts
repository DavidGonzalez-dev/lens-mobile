import { Component, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';

import { AlertStatus } from '../../../telemetry/domain';
import { AlertMonitor } from '../alert-monitor';
import { AGGREGATE_LABELS, formatAlertValue } from '../alert-rule-form';

/** RF-07: alert rules with their current status. Opening the screen evaluates them (RF-09 history). */
@Component({
  selector: 'app-alert-rules',
  imports: [
    IonFab,
    IonFabButton,
    IonIcon,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButton,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonText,
    IonSpinner,
  ],
  styleUrl: './alert-rules.page.scss',
  templateUrl: './alert-rules.page.html',
})
export class AlertRulesPage {
  protected readonly AlertStatus = AlertStatus;
  protected readonly AGGREGATE_LABELS = AGGREGATE_LABELS;
  protected readonly formatAlertValue = formatAlertValue;

  private readonly monitor = inject(AlertMonitor);

  /** Goes through the monitor, so a rule that fires here also sends its notification. */
  protected readonly rules = resource({
    loader: () => this.monitor.check(),
  });

  constructor() {
    addIcons({ add });
  }

  /** Ionic keeps this page alive under the tab: re-evaluate when coming back from the editor. */
  ionViewWillEnter(): void {
    this.rules.reload();
  }
}
