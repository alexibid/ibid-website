import { Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { BookService } from './book.service';
import { ViewportState } from './viewport.state';
import { BROWSER_ENVIRONMENT } from '../tokens/browser.tokens';
import { PageType } from '../../domain/models/page-type.enum';

export type CoverPosition = 'closed' | 'open';
export type BackCoverPosition = 'closed' | 'open';

const FALLBACK_TURN_MS = 800;
const FALLBACK_MARGIN_MS = 100;

@Injectable({ providedIn: 'root' })
export class CoverMotionState {
  private readonly bookService = inject(BookService);
  private readonly viewport = inject(ViewportState);
  private readonly environment = inject(BROWSER_ENVIRONMENT);
  private readonly position = signal<CoverPosition>('closed');
  private readonly backPosition = signal<BackCoverPosition>('open');
  private readonly turning = signal<boolean>(false);
  private readonly landing = new Subject<void>();
  private turnTimer: ReturnType<typeof setTimeout> | undefined;

  public readonly isOpen: Signal<boolean> = computed(() => this.position() === 'open');
  public readonly isBackClosed: Signal<boolean> = computed(() => this.backPosition() === 'closed');
  public readonly isTurning: Signal<boolean> = this.turning.asReadonly();
  public readonly landed: Observable<void> = this.landing.asObservable();

  constructor() {
    effect(() => this.resetAwayFromHome());
  }

  public open(): void {
    if (this.position() === 'open') return;
    this.position.set('open');
    if (this.prefersReducedMotion()) return;
    this.beginTurn();
  }

  public close(): void {
    this.position.set('closed');
    if (this.prefersReducedMotion()) return this.land();
    this.beginTurn();
  }

  public closeBack(): void {
    this.backPosition.set('closed');
    this.beginBackTurn();
  }

  public reopenBack(): void {
    this.backPosition.set('open');
    this.beginBackTurn();
  }

  public land(): void {
    this.landing.next();
  }

  public endTurn(): void {
    clearTimeout(this.turnTimer);
    this.turning.set(false);
  }

  private beginTurn(): void {
    if (this.viewport.isDesktop()) return;
    this.turning.set(true);
    clearTimeout(this.turnTimer);
    this.turnTimer = setTimeout(() => this.finishMissedTurn(), this.fallbackDelayMs());
  }

  private beginBackTurn(): void {
    if (this.prefersReducedMotion()) return;
    this.beginTurn();
  }

  private finishMissedTurn(): void {
    if (!this.isOpen() && this.turning()) this.land();
    this.endTurn();
  }

  private fallbackDelayMs(): number {
    return this.environment.readTurnDurationMs(FALLBACK_TURN_MS) + FALLBACK_MARGIN_MS;
  }

  private prefersReducedMotion(): boolean {
    return this.environment.prefersReducedMotion();
  }

  private resetAwayFromHome(): void {
    if (this.bookService.activePageType() !== PageType.Exit) this.backPosition.set('open');
    if (this.bookService.activePageType() === PageType.Home) return;
    this.position.set('closed');
    this.endTurn();
  }
}
