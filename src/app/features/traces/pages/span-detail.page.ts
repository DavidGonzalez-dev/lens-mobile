import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, resource } from '@angular/core';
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
  IonListHeader,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { ExpandableTextComponent } from '../../../shared/expandable-text.component';
import { SpanStatusCode } from '../../../telemetry/domain';
import { TELEMETRY_REPOSITORY } from '../../../telemetry/telemetry.tokens';
import { toAttributeRows } from '../attribute-rows';

const NS_PER_MS = 1_000_000;

/** RF-05: attributes, events, status and error message of one span. Texts shown as plain text (RNF-08). */
@Component({
  selector: 'app-span-detail',
  imports: [
    DatePipe,
    DecimalPipe,
    ExpandableTextComponent,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonList,
    IonListHeader,
    IonItem,
    IonLabel,
    IonBadge,
    IonText,
    IonButton,
    IonSpinner,
  ],
  styleUrl: './span-detail.page.scss',
  templateUrl: './span-detail.page.html',
})
export class SpanDetailPage {
  readonly traceId = input.required<string>();
  readonly spanId = input.required<string>();

  protected readonly NS_PER_MS = NS_PER_MS;
  protected readonly SpanStatusCode = SpanStatusCode;
  protected readonly toAttributeRows = toAttributeRows;

  private readonly telemetry = inject(TELEMETRY_REPOSITORY);

  /** The repository has no "get one span": load the trace (already cached in memory) and pick it. */
  protected readonly spans = resource({
    params: () => this.traceId(),
    loader: ({ params: traceId }) => this.telemetry.getSpansFromTrace(traceId),
  });

  protected readonly span = computed(() =>
    this.spans.hasValue() ? this.spans.value().find((span) => span.spanId === this.spanId()) : undefined,
  );
  protected readonly attributes = computed(() => toAttributeRows(this.span()?.attributes ?? {}));
}
