import { TestBed } from '@angular/core/testing';
import { PageType } from '../../domain/models/page-type.enum';
import {
  FAKE_MOBILE_WIDTH,
  createBrowserEnvironmentFake,
  provideBrowserFakes,
  type BrowserEnvironmentFakeOptions
} from '../../../mocks/browser-fakes.mock';
import { provideEmptyContentRepository } from '../../../mocks/content-repository.mock';
import { BookService } from './book.service';
import { CoverMotionState } from './cover-motion.state';

const MISSED_TURN_MARGIN_MS = 100;
const TURN_DURATION_MS = 500;
const DEFAULT_TURN_FALLBACK_MS = 800;

function startOnHome(options: BrowserEnvironmentFakeOptions): {
  readonly cover: CoverMotionState;
  readonly environment: ReturnType<typeof createBrowserEnvironmentFake>;
} {
  const environment = createBrowserEnvironmentFake(options);
  TestBed.configureTestingModule({ providers: [provideEmptyContentRepository(), ...provideBrowserFakes(environment)] });
  TestBed.inject(BookService).setActivePageType(PageType.Home);
  return { cover: TestBed.inject(CoverMotionState), environment };
}

describe('CoverMotionState', () => {
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('should skip the turn and land at once when the visitor prefers reduced motion', () => {
    const { cover } = startOnHome({ viewportWidth: FAKE_MOBILE_WIDTH, prefersReducedMotion: true });
    const landings: number[] = [];
    cover.landed.subscribe(() => landings.push(1));

    cover.open();
    expect(cover.isOpen()).toBe(true);
    expect(cover.isTurning()).toBe(false);

    cover.close();
    expect(landings).toEqual([1]);
    expect(cover.isTurning()).toBe(false);
  });

  it('should end a phone turn that never reported back after the turn duration plus 100 ms', () => {
    vi.useFakeTimers();
    const { cover, environment } = startOnHome({ viewportWidth: FAKE_MOBILE_WIDTH, turnDurationMs: TURN_DURATION_MS });
    const landings: number[] = [];
    cover.landed.subscribe(() => landings.push(1));
    cover.open();
    cover.close();
    expect(cover.isTurning()).toBe(true);

    vi.advanceTimersByTime(TURN_DURATION_MS + MISSED_TURN_MARGIN_MS - 1);
    expect(cover.isTurning()).toBe(true);
    vi.advanceTimersByTime(1);

    expect(cover.isTurning()).toBe(false);
    expect(landings).toEqual([1]);
    expect(environment.readTurnDurationMs).toHaveBeenCalledWith(DEFAULT_TURN_FALLBACK_MS);
  });

  it('should not run a turn timer on desktop', () => {
    const { cover } = startOnHome({});

    cover.open();

    expect(cover.isTurning()).toBe(false);
  });
});
