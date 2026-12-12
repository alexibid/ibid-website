import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PageType } from '../../../../domain/models/page-type.enum';
import { BookService } from '../../../../application/state/book.service';
import { BOOK_NAVIGATION_FIXTURES } from '../../../../../mocks/book-navigation.mock';
import { PageTurn } from './page-turn';
import { provideEmptyContentRepository } from '../../../../../mocks/content-repository.mock';

function hostElementOf(fixture: ComponentFixture<PageTurn>): HTMLElement {
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new Error('Expected HTMLElement host');
  }
  return root;
}

describe('PageTurn', () => {
  let fixture: ComponentFixture<PageTurn>;
  let bookService: BookService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageTurn],
      providers: [provideRouter([]), provideEmptyContentRepository()]
    }).compileComponents();
    bookService = TestBed.inject(BookService);
    bookService.setRouteOrder([...BOOK_NAVIGATION_FIXTURES.routes]);
    bookService.setPageCount(BOOK_NAVIGATION_FIXTURES.prefaceSlug, 4);
    fixture = TestBed.createComponent(PageTurn);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should apply page-turn--to-cover and page-turn--from-cover host classes based on book state', () => {
    const host = hostElementOf(fixture);

    bookService.setActivePageType(PageType.Home);
    bookService.setActiveChapter('');
    bookService.setCurrentPage(1);
    fixture.detectChanges();

    expect(host.classList.contains('page-turn')).toBe(true);
    expect(host.classList.contains('page-turn--from-cover')).toBe(true);
    expect(host.classList.contains('page-turn--to-cover')).toBe(false);

    bookService.setActivePageType(PageType.Chapter);
    bookService.setActiveChapter(BOOK_NAVIGATION_FIXTURES.prefaceSlug);
    bookService.setCurrentPage(1);
    fixture.detectChanges();

    expect(host.classList.contains('page-turn--from-cover')).toBe(false);
    expect(host.classList.contains('page-turn--to-cover')).toBe(true);

    bookService.setCurrentPage(2);
    fixture.detectChanges();

    expect(host.classList.contains('page-turn--from-cover')).toBe(false);
    expect(host.classList.contains('page-turn--to-cover')).toBe(false);
  });

  it('should not animate a leaf back when the turn ends, and keep the 3D faces from showing their back', () => {
    const host = hostElementOf(fixture);
    const rightLeaf = host.querySelector('.right-leaf');
    const face = host.querySelector('.face');
    if (!(rightLeaf instanceof HTMLElement) || !(face instanceof HTMLElement)) throw new Error('Leaf not rendered');

    expect(getComputedStyle(rightLeaf).transitionDuration).toBe('0s');
    expect(getComputedStyle(face).backfaceVisibility).toBe('hidden');
    expect(getComputedStyle(host).transformStyle).not.toBe('preserve-3d');

    bookService.triggerFlip(1);
    fixture.detectChanges();

    expect(rightLeaf.classList.contains('is-active')).toBe(true);
    expect(getComputedStyle(rightLeaf).transitionDuration).not.toBe('0s');
  });
});
