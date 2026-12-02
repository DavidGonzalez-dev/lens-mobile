import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';

import { AppComponent } from './app.component';
import { AlertMonitor } from './features/alerts/alert-monitor';

describe('AppComponent', () => {
  it('starts the alert monitor on launch (RF-08)', async () => {
    const monitor = { start: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), { provide: AlertMonitor, useValue: monitor }],
    }).compileComponents();

    TestBed.createComponent(AppComponent);

    expect(monitor.start).toHaveBeenCalledOnce();
  });
});
