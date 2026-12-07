import { Component, computed, input, signal } from '@angular/core';

import { TRUNCATE_AT, truncate } from './truncate';

/**
 * Shows a text cut to TRUNCATE_AT characters with a "Show more" toggle (RF-05).
 * The text is interpolated with {{ }}, so Angular escapes it: HTML inside a span is shown
 * as plain characters, never run (RNF-08).
 */
@Component({
  selector: 'app-expandable-text',
  styleUrl: './expandable-text.component.scss',
  templateUrl: './expandable-text.component.html',
})
export class ExpandableTextComponent {
  readonly text = input.required<string>();

  protected readonly expanded = signal(false);
  protected readonly isLong = computed(() => this.text().length > TRUNCATE_AT);
  protected readonly shortText = computed(() => truncate(this.text()));
}
