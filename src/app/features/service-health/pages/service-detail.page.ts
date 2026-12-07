import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { type ChartSeries, LineChartComponent } from '../../../shared/line-chart.component';
import { buildServiceSeries, topOperationsByLatency, type TimeRange } from '../../../telemetry/domain';
import { TELEMETRY_DATA_VERSION, TELEMETRY_REPOSITORY } from '../../../telemetry/telemetry.tokens';

const NS_PER_MS = 1_000_000;

/** RF-02: rate, errors and p50/p90/p99 of one service in a range, plus its 5 slowest operations. */
@Component({
  selector: 'app-service-detail',
  imports: [
    RouterLink,
    DecimalPipe,
    LineChartComponent,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonList,
    IonListHeader,
    IonItem,
    IonText,
    IonSpinner,
    IonButton,
  ],
  styleUrl: './service-detail.page.scss',
  templateUrl: './service-detail.page.html',
})
export class ServiceDetailPage {
  /** From the route `:service` (withComponentInputBinding). */
  readonly service = input.required<string>();

  protected readonly NS_PER_MS = NS_PER_MS;
  protected readonly range = signal<TimeRange>('15m');

  private readonly telemetry = inject(TELEMETRY_REPOSITORY);
  /** Read in the resource params so another demo scenario reloads the screen. */
  private readonly dataVersion = inject(TELEMETRY_DATA_VERSION);

  /** Reloads by itself when the service or the range change. */
  protected readonly points = resource({
    params: () => ({ service: this.service(), range: this.range(), version: this.dataVersion() }),
    loader: ({ params }) => this.telemetry.getRedSeries(params.service, params.range),
  });

  private readonly loadedPoints = computed(() => (this.points.hasValue() ? this.points.value() : []));
  protected readonly series = computed(() => buildServiceSeries(this.loadedPoints()));
  protected readonly topOperations = computed(() => topOperationsByLatency(this.loadedPoints()));

  protected readonly rateChart = computed<ChartSeries[]>(() => [
    { label: 'requests', color: 'var(--ion-color-primary)', values: this.series().map((m) => m.requestCount) },
  ]);
  protected readonly errorChart = computed<ChartSeries[]>(() => [
    { label: 'errors', color: 'var(--ion-color-danger)', values: this.series().map((m) => m.errorCount) },
  ]);
  protected readonly latencyChart = computed<ChartSeries[]>(() => [
    { label: 'p50', color: 'var(--ion-color-success)', values: this.series().map((m) => m.p50Ns / NS_PER_MS) },
    { label: 'p90', color: 'var(--ion-color-warning)', values: this.series().map((m) => m.p90Ns / NS_PER_MS) },
    { label: 'p99', color: 'var(--ion-color-danger)', values: this.series().map((m) => m.p99Ns / NS_PER_MS) },
  ]);
}
