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
  styles: `
    .operation {
      display: block;
      padding: 12px 16px 0;
    }
    .cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      padding: 12px 16px;
    }
    .card {
      display: block;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid var(--ion-color-step-150, #333);
      color: inherit;
      text-decoration: none;
    }
    .card.slow {
      border-color: var(--ion-color-danger);
    }
    .card.fast {
      border-color: var(--ion-color-success);
    }
    .card .label {
      font-size: 12px;
      text-transform: uppercase;
      opacity: 0.8;
    }
    .card .duration {
      display: block;
      font-size: 22px;
      font-weight: 700;
      margin: 4px 0;
    }
    .card small {
      display: block;
      opacity: 0.7;
    }
    .total {
      padding: 0 16px 8px;
      font-size: 14px;
    }
    .row {
      display: grid;
      grid-template-columns: 1fr 56px 56px 64px;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      padding: 4px 16px;
      border-bottom: 1px solid var(--ion-color-step-100, #2a2a2a);
      font-size: 14px;
    }
    .row.head {
      min-height: 32px;
      font-size: 12px;
      font-weight: 600;
      opacity: 0.8;
    }
    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .name {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .name small {
      display: block;
      opacity: 0.7;
    }
    .dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-right: 4px;
    }
    .worse {
      color: var(--ion-color-danger);
      font-weight: 600;
    }
    .better {
      color: var(--ion-color-success);
    }
  `,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button [defaultHref]="'/tabs/traces/' + traceId()" />
        </ion-buttons>
        <ion-title>Compare</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (comparison.error()) {
        <div class="ion-padding ion-text-center">
          <ion-text color="danger"><p>Could not load the comparison.</p></ion-text>
          <ion-button (click)="comparison.reload()">Retry</ion-button>
        </div>
      } @else if (comparison.isLoading()) {
        <div class="ion-padding ion-text-center"><ion-spinner /></div>
      } @else if (result() === null) {
        <p class="ion-padding ion-text-center">This trace no longer exists.</p>
      } @else if (result()!.pair === null) {
        <p class="ion-padding ion-text-center">
          There is no other trace of {{ result()!.current.rootName }} in the last 24 h to compare with.
        </p>
      } @else {
        @let pair = result()!.pair!;
        <ion-note class="operation">{{ pair.slow.rootService }} · {{ pair.slow.rootName }}</ion-note>

        <div class="cards">
          @for (side of sides(); track side.kind) {
            <a class="card" [class]="side.kind" [routerLink]="['/tabs/traces', side.trace.traceId]">
              <span class="label">{{ side.kind }}{{ side.trace.traceId === traceId() ? ' · this trace' : '' }}</span>
              <span class="duration">{{ side.trace.durationNs / NS_PER_MS | number: '1.0-1' }} ms</span>
              <small>{{ side.trace.spanCount }} spans{{ side.trace.hasError ? ' · error' : '' }}</small>
            </a>
          }
        </div>

        <p class="total">
          The slow trace took
          <strong>{{ (pair.slow.durationNs - pair.fast.durationNs) / NS_PER_MS | number: '1.0-1' }} ms more</strong>
          @if (pair.fast.durationNs > 0) {
            ({{ pair.slow.durationNs / pair.fast.durationNs | number: '1.0-1' }}× slower).
          }
        </p>

        <div class="row head">
          <span>Span</span>
          <span class="num">Slow</span>
          <span class="num">Fast</span>
          <span class="num">Δ ms</span>
        </div>
        @for (diff of result()!.diffs; track $index) {
          <div class="row">
            <span class="name">
              {{ diff.name }}
              <small><span class="dot" [style.background]="serviceColor(diff.service)"></span>{{ diff.service }}</small>
            </span>
            <span class="num">{{ diff.slowNs === null ? '—' : (diff.slowNs / NS_PER_MS | number: '1.0-1') }}</span>
            <span class="num">{{ diff.fastNs === null ? '—' : (diff.fastNs / NS_PER_MS | number: '1.0-1') }}</span>
            <span class="num" [class.worse]="diff.deltaNs > 0" [class.better]="diff.deltaNs < 0">
              {{ diff.deltaNs > 0 ? '+' : '' }}{{ diff.deltaNs / NS_PER_MS | number: '1.0-1' }}
            </span>
          </div>
        }
      }
    </ion-content>
  `,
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
