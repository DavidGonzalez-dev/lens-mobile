import { DecimalPipe, PercentPipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { sortServices, type ServiceSort, type TimeRange } from '../../../telemetry/domain';
import { TELEMETRY_DATA_VERSION, TELEMETRY_REPOSITORY } from '../../../telemetry/telemetry.tokens';

const NS_PER_MS = 1_000_000;
/** Error rate from which a service is critical (red dot) or a warning (yellow dot). */
const CRITICAL_ERROR_RATE = 0.05;
const WARNING_ERROR_RATE = 0.01;

/** RF-01: every service with its RED summary, in a range, sorted by errors or latency. */
@Component({
  selector: 'app-service-list',
  imports: [
    IonSelect,
    IonSelectOption,
    RouterLink,
    DecimalPipe,
    PercentPipe,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonList,
    IonItem,
    IonLabel,
    IonText,
    IonSpinner,
    IonButton,
  ],
  styleUrl: './service-list.page.scss',
  templateUrl: './service-list.page.html',
})
export class ServiceListPage {
  protected readonly NS_PER_MS = NS_PER_MS;
  protected readonly range = signal<TimeRange>('15m');
  protected readonly sortBy = signal<ServiceSort>('errors');

  private readonly telemetry = inject(TELEMETRY_REPOSITORY);
  /** Read in the resource params so another demo scenario reloads the screen. */
  private readonly dataVersion = inject(TELEMETRY_DATA_VERSION);

  /** Reloads by itself every time `range` changes. */
  protected readonly services = resource({
    params: () => ({ range: this.range(), version: this.dataVersion() }),
    loader: ({ params }) => this.telemetry.getServiceRed(params.range),
  });

  /** Re-sorts by itself when the data or `sortBy` change, without asking the repository again. */
  protected readonly sorted = computed(() =>
    sortServices(this.services.hasValue() ? this.services.value() : [], this.sortBy()),
  );

  /** CSS class of the status dot in front of each service. */
  protected health(errorRate: number): 'critical' | 'warning' | 'ok' {
    if (errorRate >= CRITICAL_ERROR_RATE) {
      return 'critical';
    }
    return errorRate >= WARNING_ERROR_RATE ? 'warning' : 'ok';
  }
}
