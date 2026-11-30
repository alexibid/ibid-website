import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Subject } from 'rxjs';

const TEXT_SCALES = [0.875, 1, 1.125, 1.25, 1.375] as const;
const DEFAULT_STEP = 1;
const STORAGE_KEY = 'ibid-text-size';

export type TextSizeLimit = 'smallest' | 'largest' | '';

@Injectable({ providedIn: 'root' })
export class TextSizeService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly step = signal<number>(DEFAULT_STEP);
  private readonly limit = signal<TextSizeLimit>('');

  public readonly isSmallest = computed(() => this.step() === 0);
  public readonly isLargest = computed(() => this.step() === TEXT_SCALES.length - 1);
  public readonly reachedLimit = this.limit.asReadonly();
  public readonly resized = new Subject<void>();

  constructor() {
    const stored = this.readStoredStep();
    if (stored !== DEFAULT_STEP) this.apply(stored);
  }

  public increase(): void {
    if (this.isLargest()) return this.limit.set('largest');
    this.apply(this.step() + 1);
  }

  public decrease(): void {
    if (this.isSmallest()) return this.limit.set('smallest');
    this.apply(this.step() - 1);
  }

  private apply(step: number): void {
    this.step.set(step);
    this.limit.set('');
    if (!this.isBrowser) return;
    this.document.documentElement.style.setProperty('--text-scale', String(TEXT_SCALES[step]));
    this.storeStep(step);
    this.resized.next();
  }

  private readStoredStep(): number {
    if (!this.isBrowser) return DEFAULT_STEP;
    try {
      const stored = Number(localStorage.getItem(STORAGE_KEY) ?? DEFAULT_STEP);
      return TEXT_SCALES[stored] === undefined ? DEFAULT_STEP : stored;
    } catch {
      return DEFAULT_STEP;
    }
  }

  private storeStep(step: number): void {
    try {
      localStorage.setItem(STORAGE_KEY, String(step));
    } catch {
      return;
    }
  }
}
