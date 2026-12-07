import { DatePipe } from '@angular/common';
import { Component, inject, resource } from '@angular/core';
import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { AlertStatus } from '../../../telemetry/domain';
import { ALERT_REPOSITORY } from '../../../telemetry/telemetry.tokens';
import { formatAlertValue } from '../alert-rule-form';

/** RF-09: rule transitions, newest first. FIRING → OK is shown as "resolved". */
@Component({
  selector: 'app-alert-history',
  imports: [
    DatePipe,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonText,
    IonButton,
    IonSpinner,
  ],
  templateUrl: './alert-history.page.html',
})
export class AlertHistoryPage {
  protected readonly AlertStatus = AlertStatus;

  private readonly alerts = inject(ALERT_REPOSITORY);

  /** Each transition with the name of its rule; a deleted rule still shows its history. */
  protected readonly history = resource({
    loader: async () => {
      const [transitions, rules] = await Promise.all([this.alerts.getAlertHistory(), this.alerts.getAlertRules()]);
      const rulesById = new Map(rules.map((rule) => [rule.id, rule]));

      return transitions.map((transition) => {
        const rule = rulesById.get(transition.ruleId);
        return {
          transition,
          ruleName: rule?.name ?? 'Deleted rule',
          value: rule ? formatAlertValue(rule.aggregate, transition.value) : String(transition.value),
        };
      });
    },
  });

  ionViewWillEnter(): void {
    this.history.reload();
  }
}
