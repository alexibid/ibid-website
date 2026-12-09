import { Component, PLATFORM_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { BookService } from '../../infrastructure/services/book.service';
import { I18nService } from '../../infrastructure/services/i18n.service';
import { Cover } from '../components/cover/cover';
import { Chapter } from '../pages/chapter/chapter';
import { Exit } from '../pages/exit/exit';
import { Home } from '../pages/home/home';
import { SAFE_HTML_FIXTURES } from '../../../mocks/safe-html.mock';
import { SafeHtmlPipe } from './safe-html.pipe';

@Component({
  imports: [SafeHtmlPipe],
  template: '<div class="safe-host" [innerHTML]="html() | safeHtml"></div>'
})
class SafeHtmlHost {
  public readonly html = signal<string>(SAFE_HTML_FIXTURES.approvedAttributesHtml);
}

function requireHost(root: unknown): HTMLElement {
  if (!(root instanceof HTMLElement)) {
    throw new Error('Expected HTMLElement host');
  }
  return root;
}

function assertSanitizedContainer(container: Element | null): void {
  expect(container).not.toBeNull();
  const hero = container?.querySelector('img[src="/images/hero.webp"]');
  expect(hero?.getAttribute('loading')).toBe('lazy');
  expect(hero?.getAttribute('decoding')).toBe('async');
  expect(hero?.getAttribute('data-caption')).toBe('Hero caption');
  expect(hero?.getAttribute('data-preview')).toBe(SAFE_HTML_FIXTURES.previewDataUri);
  expect(container?.querySelector('#media-slot-ch1-hero')).not.toBeNull();
  expect(container?.querySelector('#safe-node')?.textContent).toBe('Safe copy');

  expect(container?.querySelector('script')).toBeNull();
  expect(container?.querySelector('iframe')).toBeNull();
  expect(container?.querySelector('svg')).toBeNull();
  const pic = container?.querySelector('img[src="/images/pic.webp"]');
  expect(pic?.hasAttribute('onerror')).toBe(false);
  expect(container?.querySelector('a')?.hasAttribute('onclick')).toBe(false);
  expect(container?.querySelector('a')?.hasAttribute('href')).toBe(false);
  expect(container?.querySelector('img[src^="data:text/html"]')).toBeNull();
}

describe('SafeHtmlPipe', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should preserve approved modern attributes and strip unsafe markup with zero sanitization warnings in browser and server rendering', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [SafeHtmlHost],
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }]
    }).compileComponents();

    const fixture = TestBed.createComponent(SafeHtmlHost);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = requireHost(fixture.nativeElement).querySelector('.safe-host');
    expect(host?.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    expect(host?.querySelector('img')?.getAttribute('decoding')).toBe('async');
    expect(host?.querySelector('#media-slot-ch1-hero')).not.toBeNull();
    expect(host?.querySelector('img')?.getAttribute('data-caption')).toBe('Hero caption');

    fixture.componentInstance.html.set(SAFE_HTML_FIXTURES.unsafeHtml);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host?.querySelector('#safe-node')?.textContent).toBe('Safe copy');
    expect(host?.querySelector('script')).toBeNull();
    expect(host?.querySelector('iframe')).toBeNull();
    expect(host?.querySelector('svg')).toBeNull();
    expect(host?.querySelector('img[src="/images/pic.webp"]')?.hasAttribute('onerror')).toBe(false);
    expect(host?.querySelector('a')?.hasAttribute('onclick')).toBe(false);
    expect(host?.querySelector('a')?.hasAttribute('href')).toBe(false);
    expect(warnSpy).not.toHaveBeenCalled();

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      providers: [SafeHtmlPipe, { provide: PLATFORM_ID, useValue: 'server' }]
    }).compileComponents();

    const serverPipe = TestBed.inject(SafeHtmlPipe);
    const serverApproved = String(serverPipe.transform(SAFE_HTML_FIXTURES.approvedAttributesHtml));
    const serverUnsafe = String(serverPipe.transform(SAFE_HTML_FIXTURES.unsafeHtml));

    expect(serverApproved).toContain('loading="lazy"');
    expect(serverApproved).toContain('decoding="async"');
    expect(serverApproved).toContain('id="media-slot-ch1-hero"');
    expect(serverApproved).toContain('data-caption="Hero caption"');
    expect(serverUnsafe).not.toContain('<script');
    expect(serverUnsafe).not.toContain('onerror');
    expect(serverUnsafe).not.toContain('javascript:');
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('should display sanitized HTML with approved attributes and zero warnings across cover, preface, chapters, contact intro, and about section', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [Cover, Home, Chapter, Exit],
      providers: [
        provideRouter([]),
        { provide: CONTENT_READ_REPOSITORY, useValue: SAFE_HTML_FIXTURES.createRepository() }
      ]
    }).compileComponents();

    TestBed.inject(I18nService).setLanguage('pt');

    const coverFixture = TestBed.createComponent(Cover);
    coverFixture.componentRef.setInput('data', SAFE_HTML_FIXTURES.coverPage);
    coverFixture.detectChanges();
    await coverFixture.whenStable();
    assertSanitizedContainer(requireHost(coverFixture.nativeElement).querySelector('.cover-content'));

    const homeFixture = TestBed.createComponent(Home);
    homeFixture.detectChanges();
    await homeFixture.whenStable();
    homeFixture.detectChanges();
    assertSanitizedContainer(requireHost(homeFixture.nativeElement).querySelector('.preface-content'));

    const chapterFixture = TestBed.createComponent(Chapter);
    chapterFixture.componentRef.setInput('pageId', SAFE_HTML_FIXTURES.chapterPage.id);
    chapterFixture.componentRef.setInput('title', SAFE_HTML_FIXTURES.chapterPage.title);
    chapterFixture.componentRef.setInput('lang', SAFE_HTML_FIXTURES.chapterPage.lang);
    chapterFixture.componentRef.setInput('type', SAFE_HTML_FIXTURES.chapterPage.type);
    chapterFixture.componentRef.setInput('content', SAFE_HTML_FIXTURES.chapterPage.content);
    chapterFixture.componentRef.setInput('metadata', SAFE_HTML_FIXTURES.chapterPage.metadata);
    chapterFixture.componentRef.setInput('location', 'I');
    chapterFixture.detectChanges();
    await chapterFixture.whenStable();
    chapterFixture.detectChanges();
    assertSanitizedContainer(requireHost(chapterFixture.nativeElement).querySelector('article.page-body'));

    const exitFixture: ComponentFixture<Exit> = TestBed.createComponent(Exit);
    Object.defineProperty(requireHost(exitFixture.nativeElement), 'scrollTo', {
      value: vi.fn(),
      configurable: true
    });
    exitFixture.componentRef.setInput('lang', 'pt');
    exitFixture.detectChanges();
    await exitFixture.whenStable();
    exitFixture.detectChanges();
    const exitRoot = requireHost(exitFixture.nativeElement);
    assertSanitizedContainer(exitRoot.querySelector('#contact-form'));
    assertSanitizedContainer(exitRoot.querySelector('#about'));

    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('should render empty, whitespace-only, plain-text, and malformed HTML cleanly without errors or breaking chapter page counting', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [Chapter],
      providers: [
        provideRouter([]),
        { provide: CONTENT_READ_REPOSITORY, useValue: SAFE_HTML_FIXTURES.createRepository() }
      ]
    }).compileComponents();

    const bookService = TestBed.inject(BookService);
    const fixture = TestBed.createComponent(Chapter);
    fixture.componentRef.setInput('pageId', SAFE_HTML_FIXTURES.chapterPage.id);
    fixture.componentRef.setInput('title', SAFE_HTML_FIXTURES.chapterPage.title);
    fixture.componentRef.setInput('lang', SAFE_HTML_FIXTURES.chapterPage.lang);
    fixture.componentRef.setInput('type', SAFE_HTML_FIXTURES.chapterPage.type);
    fixture.componentRef.setInput('metadata', SAFE_HTML_FIXTURES.chapterPage.metadata);
    fixture.componentRef.setInput('location', 'I');

    for (const content of [
      SAFE_HTML_FIXTURES.edgeCaseInputs.empty,
      SAFE_HTML_FIXTURES.edgeCaseInputs.whitespace,
      SAFE_HTML_FIXTURES.edgeCaseInputs.plainText,
      SAFE_HTML_FIXTURES.edgeCaseInputs.malformed
    ]) {
      fixture.componentRef.setInput('content', content);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(bookService.getChapterPages('capitulo-1')).toBeGreaterThanOrEqual(1);
    }

    const article = requireHost(fixture.nativeElement).querySelector('article.page-body');
    expect(article?.textContent).toContain('Unclosed paragraph');
    expect(article?.querySelector('strong')?.textContent).toBe('bold');
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
