import { Component, computed, inject, signal } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonRadio,
  IonRadioGroup,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';

import type { ScenarioId } from '../../../telemetry/infrastructure/demo/scenarios';
import { SCENARIO_OPTIONS, type ThemePreference } from '../app-settings';
import { SettingsStore } from '../settings.store';

/** RF-10: data source, demo scenario and theme. */
@Component({
  selector: 'app-settings',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonListHeader,
    IonItem,
    IonLabel,
    IonNote,
    IonRadioGroup,
    IonRadio,
    IonSelect,
    IonSelectOption,
    IonButton,
    IonSegment,
    IonSegmentButton,
  ],
  styleUrl: './settings.page.scss',
  templateUrl: './settings.page.html',
})
export class SettingsPage {
  protected readonly store = inject(SettingsStore);
  private readonly toasts = inject(ToastController);

  protected readonly scenarios = SCENARIO_OPTIONS;
  /** What the select shows; nothing is loaded until the user taps "Load scenario". */
  protected readonly selectedScenario = signal<ScenarioId>(this.store.settings().scenario);
  protected readonly selectedDescription = computed(
    () => SCENARIO_OPTIONS.find((option) => option.id === this.selectedScenario())?.description ?? '',
  );

  protected setTheme(value: unknown): void {
    this.store.setTheme(value as ThemePreference);
  }

  protected async loadScenario(): Promise<void> {
    const scenario = this.selectedScenario();
    this.store.loadScenario(scenario);

    const label = SCENARIO_OPTIONS.find((option) => option.id === scenario)?.label;
    const toast = await this.toasts.create({ message: `${label} loaded`, duration: 1500, position: 'top' });
    await toast.present();
  }
}
