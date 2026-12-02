import userEvent from '@testing-library/user-event';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { BookService } from '../../../../infrastructure/services/book.service';
import { I18nService } from '../../../../infrastructure/services/i18n.service';
import { RoutingService } from '../../../../infrastructure/services/routing.service';
import { CONTENT_READ_REPOSITORY } from '../../../../infrastructure/tokens/content-repository.token';
import {
  createPublishedBookRepository,
  PUBLISHED_BOOK
} from '../../../../../mocks/app-routes.mock';
import {
  createHeaderChapterRepository,
  HEADER_CHAPTERS
} from '../../../../../mocks/header-chapter.mock';
import { Header } from './header';

@Component({
  selector: 'website-header-route-stub',
  standalone: true,
  template: ''
})
class HeaderRouteStubComponent {}

describe('Header', () => {
  let fixture: ComponentFixture<Header>;

  function host(): HTMLElement {
    const root: unknown = fixture.nativeElement;
    if (!(root instanceof HTMLElement)) throw new Error('Header root is not an HTMLElement');
    return root;
  }

  function logo(): HTMLButtonElement {
    const button = host().querySelector('button[aria-controls="bookmark-nav"]');
    if (!(button instanceof HTMLButtonElement)) throw new Error('Logo button not found');
    return button;
  }

  function isMenuOpen(): boolean {
    fixture.detectChanges();
    return logo().getAttribute('aria-expanded') === 'true';
  }

  function movePointer(type: 'pointerenter' | 'pointerleave', pointerType: string): void {
    const event = new Event(type);
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    logo().parentElement?.dispatchEvent(event);
  }

  function menuLink(path: string): HTMLAnchorElement {
    const link = host().querySelector(`a[href="${path}"]`);
    if (!(link instanceof HTMLAnchorElement)) throw new Error(`Menu link not found: ${path}`);
    return link;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([{ path: '**', component: HeaderRouteStubComponent }]),
        { provide: CONTENT_READ_REPOSITORY, useValue: createPublishedBookRepository() }
      ]
    });
    TestBed.inject(I18nService).setLanguage(PUBLISHED_BOOK.lang);
    await TestBed.inject(RoutingService).loadRoutes();
    fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    TestBed.resetTestingModule();
  });

  it('should link to the index and the pages without any # fragment, header logo included', async () => {
    logo().click();
    fixture.detectChanges();
    const hrefs = Array.from(host().querySelectorAll('a'), (link) => link.getAttribute('href'));

    expect(hrefs).toEqual(PUBLISHED_BOOK.menuLinks);
    expect(hrefs.join()).not.toContain('#');
    expect(logo().closest('a')).toBeNull();

    menuLink(PUBLISHED_BOOK.indexUrl).click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe(PUBLISHED_BOOK.indexUrl);
    expect(isMenuOpen()).toBe(false);
  });

  it('should number the chapter entries in Roman numerals and keep their link names readable', () => {
    logo().click();
    fixture.detectChanges();
    const numerals = Array.from(host().querySelectorAll('.bookmark-nav__number'), (number) => number.textContent?.trim())
      .filter(Boolean);

    expect(numerals).toEqual(['I', 'III']);
    expect(menuLink(PUBLISHED_BOOK.chapterUrl).getAttribute('aria-label')).toContain(`I ${PUBLISHED_BOOK.chapterTitle}`);
    expect(menuLink(PUBLISHED_BOOK.indexUrl).getAttribute('aria-label')).toContain(PUBLISHED_BOOK.indexTitle);
  });

  it('should open the bookmark menu by click or mouse hover and close it by Escape or outside click', () => {
    expect(isMenuOpen()).toBe(false);

    logo().click();
    expect(isMenuOpen()).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(isMenuOpen()).toBe(false);

    logo().click();
    document.body.click();
    expect(isMenuOpen()).toBe(false);

    movePointer('pointerenter', 'mouse');
    expect(isMenuOpen()).toBe(true);
    movePointer('pointerleave', 'mouse');
    expect(isMenuOpen()).toBe(false);

    movePointer('pointerenter', 'touch');
    logo().click();
    movePointer('pointerleave', 'touch');
    expect(isMenuOpen()).toBe(true);
  });

  it.each(['{Enter}', ' '])(
    'should toggle the bookmark menu from the keyboard with %j and keep aria-expanded in step',
    async (key) => {
      const user = userEvent.setup();
      logo().focus();

      await user.keyboard(key);
      expect(isMenuOpen()).toBe(true);

      await user.keyboard(key);
      expect(isMenuOpen()).toBe(false);
    }
  );

  it('should take the reader to a chosen destination in the current language and close the menu', async () => {
    const user = userEvent.setup();
    logo().click();
    fixture.detectChanges();

    await user.click(menuLink(PUBLISHED_BOOK.chapterUrl));
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe(PUBLISHED_BOOK.chapterUrl);
    expect(TestBed.inject(Router).url.startsWith(`/${PUBLISHED_BOOK.lang}/`)).toBe(true);
    expect(isMenuOpen()).toBe(false);
  });

  it('should walk the destinations in order with Tab, keep the menu open, and close it when focus leaves', async () => {
    const user = userEvent.setup();
    logo().focus();
    await user.keyboard('{Enter}');
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 250));

    const visited: (string | null)[] = [];
    for (const _link of PUBLISHED_BOOK.menuLinks) {
      await user.tab();
      visited.push(document.activeElement?.getAttribute('href') ?? null);
    }

    expect(visited).toEqual(PUBLISHED_BOOK.menuLinks);
    expect(isMenuOpen()).toBe(true);

    await user.tab();
    expect(isMenuOpen()).toBe(false);
  });

  it('should mark the current destination in the bookmark and show the chapter title only on a chapter route', async () => {
    const bookService = TestBed.inject(BookService);
    const chapterTitle = (): string | undefined => {
      fixture.detectChanges();
      return host().querySelector('.header-chapter')?.textContent?.trim();
    };

    await TestBed.inject(Router).navigateByUrl(PUBLISHED_BOOK.chapterUrl);
    bookService.activeChapterSlug.set(PUBLISHED_BOOK.chapterSlug);
    fixture.detectChanges();

    expect(menuLink(PUBLISHED_BOOK.chapterUrl).getAttribute('aria-current')).toBe('page');
    expect(menuLink(PUBLISHED_BOOK.indexUrl).hasAttribute('aria-current')).toBe(false);
    expect(chapterTitle()).toContain(PUBLISHED_BOOK.chapterTitle);

    bookService.activeChapterSlug.set(PUBLISHED_BOOK.exitSlug);
    expect(chapterTitle()).toBeUndefined();
  });
});

describe('Header chapter title', () => {
  const { firstChapter, secondChapter, contact } = HEADER_CHAPTERS;
  let fixture: ComponentFixture<Header>;

  function shownChapterTitle(): string | undefined {
    fixture.detectChanges();
    const root: unknown = fixture.nativeElement;
    if (!(root instanceof HTMLElement)) throw new Error('Header root is not an HTMLElement');
    return root.querySelector('.header-chapter')?.textContent?.replace(/\s+/g, ' ').trim();
  }

  async function openPage(url: string, slug: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    TestBed.inject(BookService).activeChapterSlug.set(slug);
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([{ path: '**', component: HeaderRouteStubComponent }]),
        { provide: CONTENT_READ_REPOSITORY, useValue: createHeaderChapterRepository() }
      ]
    });
    TestBed.inject(I18nService).setLanguage(HEADER_CHAPTERS.startLang);
    await TestBed.inject(RoutingService).loadRoutes();
    fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    TestBed.resetTestingModule();
  });

  it('should show the chapter title in the new language after the language is switched', async () => {
    await openPage(firstChapter.es.url, firstChapter.es.slug);
    expect(shownChapterTitle()).toBe(`${firstChapter.es.label} · ${firstChapter.es.title}`);

    TestBed.inject(I18nService).setLanguage(HEADER_CHAPTERS.switchedLang);
    await openPage(firstChapter.en.url, firstChapter.en.slug);

    expect(shownChapterTitle()).toBe(`${firstChapter.en.label} · ${firstChapter.en.title}`);
  });

  it('should update the chapter title when the reader moves from one chapter to the next', async () => {
    await openPage(firstChapter.es.url, firstChapter.es.slug);
    expect(shownChapterTitle()).toContain(firstChapter.es.title);

    await openPage(secondChapter.es.url, secondChapter.es.slug);

    expect(shownChapterTitle()).toBe(`${secondChapter.es.label} · ${secondChapter.es.title}`);
    expect(shownChapterTitle()).not.toContain(firstChapter.es.title);
  });

  it('should show no chapter title once the router lands on the contact page', async () => {
    await openPage(firstChapter.es.url, firstChapter.es.slug);
    expect(shownChapterTitle()).toBeDefined();

    await openPage(contact.url, contact.slug);

    expect(TestBed.inject(Router).url).toBe(contact.url);
    expect(shownChapterTitle()).toBeUndefined();
  });
});
