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

import { SpanStatusCode, criticalPath } from '../../../telemetry/domain';
import { TELEMETRY_REPOSITORY } from '../../../telemetry/telemetry.tokens';
import { serviceColor } from '../service-color';
import { buildWaterfall } from '../waterfall';

const NS_PER_MS = 1_000_000;
/** Indentation per tree level, in pixels. */
const INDENT_PX = 12;
/** Bars shorter than this are still drawn, so a 0.1 ms span stays tappable and visible. */
const MIN_BAR_PCT = 0.5;

/** RF-04: spans nested by parent, colored by service, critical path highlighted. */
@Component({
  selector: 'app-trace-waterfall',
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
  styleUrl: './trace-waterfall.page.scss',
  templateUrl: './trace-waterfall.page.html',
})
export class TraceWaterfallPage {
  readonly traceId = input.required<string>();

  protected readonly NS_PER_MS = NS_PER_MS;
  protected readonly INDENT_PX = INDENT_PX;
  protected readonly MIN_BAR_PCT = MIN_BAR_PCT;
  protected readonly SpanStatusCode = SpanStatusCode;
  protected readonly serviceColor = serviceColor;

  private readonly telemetry = inject(TELEMETRY_REPOSITORY);

  protected readonly spans = resource({
    params: () => this.traceId(),
    loader: ({ params: traceId }) => this.telemetry.getSpansFromTrace(traceId),
  });

  private readonly loadedSpans = computed(() => (this.spans.hasValue() ? this.spans.value() : []));
  protected readonly rows = computed(() => buildWaterfall(this.loadedSpans()));
  /** A Set answers "is this span critical?" without walking a list for every row. */
  protected readonly critical = computed(() => new Set(criticalPath(this.loadedSpans())));
}
