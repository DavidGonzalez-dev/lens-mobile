import { Component, computed, effect, inject, input, resource, signal } from '@angular/core';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonTitle,
  IonToggle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { Aggregate } from '../../../telemetry/domain';
import { ALERT_REPOSITORY, TELEMETRY_REPOSITORY } from '../../../telemetry/telemetry.tokens';
import {
  AGGREGATE_LABELS,
  EMPTY_RULE_FORM,
  toAlertRule,
  toRuleForm,
  validateRuleForm,
  type AlertRuleForm,
} from '../alert-rule-form';
import { newRuleId } from '../new-rule-id';

/** RF-07: create a rule (no ruleId) or edit / delete one (ruleId from the route). */
@Component({
  selector: 'app-alert-rule-edit',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonToggle,
    IonNote,
    IonText,
    IonButton,
    IonSpinner,
  ],
  styleUrl: './alert-rule-edit.page.scss',
  templateUrl: './alert-rule-edit.page.html',
})
export class AlertRuleEditPage {
  /** Undefined on /alerts/new. */
  readonly ruleId = input<string>();

  protected readonly AGGREGATE_LABELS = AGGREGATE_LABELS;
  protected readonly aggregates = Object.values(Aggregate);

  private readonly alerts = inject(ALERT_REPOSITORY);
  private readonly telemetry = inject(TELEMETRY_REPOSITORY);
  private readonly nav = inject(NavController);
  private readonly alertController = inject(AlertController);

  /** The services to pick from, and the rule being edited (undefined when creating). */
  protected readonly data = resource({
    // Wrapped in an object: a resource whose params are undefined never loads, and on /new ruleId IS undefined.
    params: () => ({ ruleId: this.ruleId() }),
    loader: async ({ params: { ruleId } }) => {
      const [red, rules] = await Promise.all([this.telemetry.getServiceRed('24h'), this.alerts.getAlertRules()]);
      return {
        services: red.map((service) => service.service),
        rule: rules.find((rule) => rule.id === ruleId),
      };
    },
  });

  protected readonly form = signal<AlertRuleForm>(EMPTY_RULE_FORM);
  /** Errors stay hidden until the first Save, so an untouched form is not all red. */
  private readonly submitted = signal(false);
  protected readonly saving = signal(false);

  private readonly errors = computed(() =>
    validateRuleForm(this.form(), this.data.hasValue() ? this.data.value().services : []),
  );
  protected readonly shownErrors = computed(() => (this.submitted() ? this.errors() : {}));

  constructor() {
    // When the rule being edited arrives, fill the form with it.
    effect(() => {
      const rule = this.data.hasValue() ? this.data.value().rule : undefined;
      if (rule !== undefined) {
        this.form.set(toRuleForm(rule));
      }
    });
  }

  protected patch(changes: Partial<AlertRuleForm>): void {
    this.form.update((form) => ({ ...form, ...changes }));
  }

  /** ion-input gives text (or null); an empty box is null, not 0. */
  protected toNumber(value: string | null | undefined): number | null {
    return value === null || value === undefined || value === '' ? null : Number(value);
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    if (Object.keys(this.errors()).length > 0) {
      return;
    }

    this.saving.set(true);
    try {
      const existing = this.data.hasValue() ? this.data.value().rule : undefined;
      if (existing === undefined) {
        await this.alerts.createAlertRule(toAlertRule(this.form(), newRuleId(), Date.now()));
      } else {
        await this.alerts.updateAlertRule(toAlertRule(this.form(), existing.id, Date.now(), existing));
      }
      await this.nav.navigateBack('/tabs/alerts');
    } finally {
      this.saving.set(false);
    }
  }

  protected async confirmDelete(): Promise<void> {
    const dialog = await this.alertController.create({
      header: 'Delete rule?',
      message: 'Its history is kept.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: 'destructive', handler: () => void this.delete() },
      ],
    });
    await dialog.present();
  }

  private async delete(): Promise<void> {
    const id = this.ruleId();
    if (id === undefined) {
      return;
    }
    await this.alerts.deleteAlertRule(id);
    await this.nav.navigateBack('/tabs/alerts');
  }
}
