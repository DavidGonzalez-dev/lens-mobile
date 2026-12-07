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
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { sortServices, type ServiceSort, type TimeRange } from '../../../telemetry/domain';
import { TELEMETRY_DATA_VERSION, TELEMETRY_REPOSITORY } from '../../../telemetry/telemetry.tokens';

const NS_PER_MS = 1_000_000;

/** RF-01: every service with its RED summary, in a range, sorted by errors or latency. */
@Component({
  selector: 'app-service-list',
  imports: [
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
}
