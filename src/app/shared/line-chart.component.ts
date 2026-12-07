import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** One line of the chart. Every series of a chart must have the same number of values. */
export interface ChartSeries {
  label: string;
  color: string;
  values: number[];
}

/** Drawing area in SVG units; the SVG stretches it to the width of the screen. */
const WIDTH = 100;
const HEIGHT = 40;

/**
 * Minimal line chart in plain SVG: no chart library, so it works offline and weighs nothing.
 * X is the position in the array (one value per minute), Y goes from 0 to the biggest value.
 */
@Component({
  selector: 'app-line-chart',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './line-chart.component.scss',
  templateUrl: './line-chart.component.html',
})
export class LineChartComponent {
  readonly series = input.required<ChartSeries[]>();
  /** Shown next to the top value, e.g. "ms" or "req/min". */
  readonly unit = input('');
  readonly ariaLabel = input('Chart');

  protected readonly WIDTH = WIDTH;
  protected readonly HEIGHT = HEIGHT;

  /** Biggest value of every series; never 0 so a flat line at 0 does not divide by zero. */
  protected readonly max = computed(() => Math.max(1, ...this.series().flatMap((line) => line.values)));

  protected readonly lines = computed(() => {
    const max = this.max();
    return this.series().map((line) => {
      const last = Math.max(1, line.values.length - 1);
      const points = line.values
        .map((value, i) => `${(i / last) * WIDTH},${HEIGHT - (value / max) * HEIGHT}`)
        .join(' ');
      return { label: line.label, color: line.color, points };
    });
  });
}
