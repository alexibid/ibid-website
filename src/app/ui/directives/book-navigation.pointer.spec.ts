import { TestBed } from '@angular/core/testing';
import { BookNavigationDirective } from './book-navigation.directive';
import {
  createBookNavigationDirective,
  type BookNavigationDirectiveFixture
} from '../../../mocks/book-navigation-directive.mock';
import {
  BOOK_NAVIGATION_FIXTURES,
  BOOK_NAVIGATION_SCENARIOS,
  stubMotionPreference
} from '../../../mocks/book-navigation.mock';

const { viewportWidth, navigationDelayMs, scrollLockMs, mobileTurnMs } = BOOK_NAVIGATION_FIXTURES;
const lastSpreadScroll = BOOK_NAVIGATION_FIXTURES.scrollWidth - viewportWidth;

describe('BookNavigationDirective pointer and keyboard ownership', () => {
  let fixture: BookNavigationDirectiveFixture;
  let directive: BookNavigationDirective;

  function createDirective(url: string, scrollLeft: number): void {
    fixture = createBookNavigationDirective(url, scrollLeft);
    directive = fixture.directive;
  }


  function createTextArea(scrollHeight: number): HTMLTextAreaElement {
    const textArea = document.createElement('textarea');
    const { visibleHeight } = BOOK_NAVIGATION_SCENARIOS.textAreaGestures;
    Object.defineProperty(textArea, 'clientHeight', { value: visibleHeight });
    Object.defineProperty(textArea, 'scrollHeight', { value: scrollHeight });
    return textArea;
  }

  function wheelOver(target: Node): void {
    const event = new WheelEvent('wheel', { deltaY: BOOK_NAVIGATION_SCENARIOS.textAreaGestures.wheelDeltaY });
    target.dispatchEvent(event);
    directive.onWheel(event);
  }

  function swipeOver(target: Node): void {
    const { touchStartX, touchEndX } = BOOK_NAVIGATION_SCENARIOS.textAreaGestures;
    const touchAt = (type: string, clientX: number): TouchEvent => {
      const event = new TouchEvent(type);
      Object.defineProperty(event, 'touches', { value: [{ clientX, clientY: 0 }] });
      target.dispatchEvent(event);
      return event;
    };
    directive.onTouchStart(touchAt('touchstart', touchStartX));
    directive.onTouchMove(touchAt('touchmove', touchEndX));
  }

  async function mobileTurnSettles(): Promise<void> {
    await vi.advanceTimersByTimeAsync(mobileTurnMs);
  }
  beforeEach(() => {
    vi.useFakeTimers();
    stubMotionPreference(true);
  });

  afterEach(() => {
    directive.ngOnDestroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });


  it('should never turn the page on wheel or swipe inside a scrollable textarea, and turn it when the textarea does not overflow', async () => {
    const { overflowingScrollHeight, fittingScrollHeight, typedText } = BOOK_NAVIGATION_SCENARIOS.textAreaGestures;
    createDirective('/preface', 0);
    const scrollable = createTextArea(overflowingScrollHeight);
    const fitting = createTextArea(fittingScrollHeight);
    const textInside = scrollable.appendChild(document.createTextNode(typedText));
    const paragraph = document.createElement('p');

    wheelOver(scrollable);
    swipeOver(scrollable);
    wheelOver(textInside);
    swipeOver(textInside);
    await vi.advanceTimersByTimeAsync(navigationDelayMs);

    expect(fixture.harness.host.scrollBy).not.toHaveBeenCalled();
    expect(fixture.harness.host.scrollLeft).toBe(0);
    expect(fixture.harness.stateService.navigateWithFlip).not.toHaveBeenCalled();
    expect(fixture.harness.router.navigate).not.toHaveBeenCalled();

    wheelOver(fitting);
    await mobileTurnSettles();
    expect(fixture.harness.host.scrollLeft).toBe(viewportWidth);
    await vi.advanceTimersByTimeAsync(scrollLockMs);
    swipeOver(fitting);
    await mobileTurnSettles();
    expect(fixture.harness.host.scrollLeft).toBe(lastSpreadScroll);

    await vi.advanceTimersByTimeAsync(scrollLockMs);
    fixture.harness.host.scrollLeft = 0;
    wheelOver(paragraph);
    await mobileTurnSettles();
    expect(fixture.harness.host.scrollLeft).toBe(viewportWidth);
    await vi.advanceTimersByTimeAsync(scrollLockMs);
    swipeOver(paragraph);
    await mobileTurnSettles();
    expect(fixture.harness.host.scrollLeft).toBe(lastSpreadScroll);
  });

  it('should not turn a page on arrow keys pressed in a field, or on a button inside a form or dialog, and turn it elsewhere', async () => {
    createDirective('/preface', 0);
    const form = document.createElement('form');
    const field = form.appendChild(document.createElement('input'));
    const dialogButton = document.createElement('dialog').appendChild(document.createElement('button'));
    const formButton = form.appendChild(document.createElement('button'));
    const page = document.createElement('p');
    [form, dialogButton.parentElement ?? page, page].forEach(element => document.body.appendChild(element));
    const pressArrowRight = (target: Element): void => {
      const press = (event: Event): void => {
        if (event instanceof KeyboardEvent) directive.onKeyDown(event);
      };
      target.addEventListener('keydown', press, { once: true });
      target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    };

    [field, formButton, dialogButton].forEach(pressArrowRight);
    await mobileTurnSettles();
    expect(fixture.harness.host.scrollLeft).toBe(0);

    pressArrowRight(page);
    await mobileTurnSettles();
    expect(fixture.harness.host.scrollLeft).toBe(viewportWidth);
    document.body.replaceChildren();
  });
});
