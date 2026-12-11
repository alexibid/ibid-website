import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CONTENT_READ_REPOSITORY } from '../../../infrastructure/tokens/content-repository.token';
import { BookService } from '../../../application/state/book.service';
import { BookFacade } from '../../../application/facades/book.facade';
import { StateService } from '../../../application/state/state.service';
import { BOOK_NAVIGATION_FIXTURES } from '../../../../mocks/book-navigation.mock';
import { I18nService } from '../../../infrastructure/services/i18n.service';
import { BookNavigationDirective } from '../../directives/book-navigation.directive';
import { createMockContentReadRepository } from '../../../../mocks/static-html.mock';
import { Home } from './home';

function queryBackLink(fixture: ComponentFixture<Home>): HTMLAnchorElement {
  const host: unknown = fixture.nativeElement;
  const link = host instanceof HTMLElement ? host.querySelector('.page-subheader') : null;
  if (!(link instanceof HTMLAnchorElement)) throw new Error('Back link not rendered');
  return link;
}

describe('Home', () => {
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: CONTENT_READ_REPOSITORY, useValue: createMockContentReadRepository() }
      ]
    }).compileComponents();

    TestBed.inject(I18nService).setLanguage('pt');
    fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should render the index back link as a crawlable link to the language cover', () => {
    expect(queryBackLink(fixture).getAttribute('href')).toBe('/pt');
  });

  it('should turn the page back on a plain click instead of following the link', () => {
    const nav = fixture.debugElement.injector.get(BookNavigationDirective);
    const turnPage = vi.spyOn(nav, 'handleNavigation').mockImplementation(() => undefined);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });

    queryBackLink(fixture).dispatchEvent(click);

    expect(click.defaultPrevented).toBe(true);
    expect(turnPage).toHaveBeenCalledWith(-1);
  });

  it('should let modified clicks open the link natively', () => {
    const nav = fixture.debugElement.injector.get(BookNavigationDirective);
    const turnPage = vi.spyOn(nav, 'handleNavigation').mockImplementation(() => undefined);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true });
    queryBackLink(fixture).addEventListener('click', (event) => event.preventDefault());

    queryBackLink(fixture).dispatchEvent(click);

    expect(turnPage).not.toHaveBeenCalled();
  });

  it('should reveal the index once when requested and dismiss the request afterwards', async () => {
    const bookService = TestBed.inject(BookService);
    const nav = fixture.debugElement.injector.get(BookNavigationDirective);
    const revealSection = vi.spyOn(nav, 'revealSection').mockImplementation(() => undefined);

    fixture.componentRef.setInput('location', 'index');
    bookService.requestIndexReveal();
    fixture.detectChanges();

    await vi.waitFor(() => {
      expect(revealSection).toHaveBeenCalledTimes(1);
    });

    expect(revealSection).toHaveBeenCalledWith('menu');
    expect(bookService.indexRevealRequested()).toBe(false);
  });

  it('should list each chapter of the index with the page where it starts', async () => {
    const bookService = TestBed.inject(BookService);
    bookService.setRouteOrder([...BOOK_NAVIGATION_FIXTURES.routes]);
    bookService.setPageCount('preface', 4);
    bookService.setPageCount('chapter-one', 6);
    fixture.detectChanges();
    await fixture.whenStable();

    const labels = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.index-list__page'))
      .map((label) => label.textContent?.trim());
    expect(labels).toEqual(expect.arrayContaining(['5']));
  });

  it('should count the book pages again once when the layout switches between phone and desktop', async () => {
    const bookService = TestBed.inject(BookService);
    const stateService = TestBed.inject(StateService);
    const sync = vi.spyOn(TestBed.inject(BookFacade), 'syncBookPagination').mockResolvedValue();
    bookService.setRouteOrder([...BOOK_NAVIGATION_FIXTURES.routes]);
    stateService.isDesktop.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    sync.mockClear();

    stateService.isDesktop.set(false);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(sync).toHaveBeenCalledTimes(1);
  });
});
