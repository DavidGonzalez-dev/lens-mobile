import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonNote,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { TELEMETRY_DATA_VERSION, TELEMETRY_REPOSITORY } from '../../../telemetry/telemetry.tokens';
import { loadComparison } from '../load-comparison';
import { serviceColor } from '../service-color';

const NS_PER_MS = 1_000_000;

/** RF-06: a slow trace next to a fast one of the same operation, with the difference per span. */
@Component({
  selector: 'app-trace-compare',
  imports: [
    RouterLink,
    DecimalPipe,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonButton,
    IonSpinner,
    IonText,
    IonNote,
  ],
  styleUrl: './trace-compare.page.scss',
  templateUrl: './trace-compare.page.html',
})
export class TraceComparePage {
  /** From the route `:traceId/compare` (withComponentInputBinding). */
  readonly traceId = input.required<string>();

  protected readonly NS_PER_MS = NS_PER_MS;
  protected readonly serviceColor = serviceColor;

  private readonly telemetry = inject(TELEMETRY_REPOSITORY);
  private readonly dataVersion = inject(TELEMETRY_DATA_VERSION);

  protected readonly comparison = resource({
    params: () => ({ traceId: this.traceId(), version: this.dataVersion() }),
    loader: ({ params }) => loadComparison(this.telemetry, params.traceId),
  });

  protected readonly result = computed(() => (this.comparison.hasValue() ? this.comparison.value() : null));

  /** The two cards, slow first. */
  protected readonly sides = computed(() => {
    const pair = this.result()?.pair;
    if (!pair) {
      return [];
    }
    return [
      { kind: 'slow', trace: pair.slow },
      { kind: 'fast', trace: pair.fast },
    ];
  });
}
