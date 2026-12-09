import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import AdminList, { CHAPTER_ROW_HEIGHT } from './admin-list';
import { ADMIN_CONTENT_REPOSITORY } from '../../../../infrastructure/tokens/admin-content-repository.token';
import { RoutingService } from '../../../../infrastructure/services/routing.service';
import {
  ADMIN_DRAFT_FIXTURES,
  ADMIN_URL_FIXTURES,
  createMockAdminRepository,
  createMockChapterUrls
} from '../../../../../mocks/admin.mock';
import type { CmsUrl } from '../../../../domain/models/cms.interface';

function toHtmlRoot(root: unknown): HTMLElement {
  if (!(root instanceof HTMLElement)) {
    throw new Error('Expected HTMLElement root');
  }
  return root;
}

function findRowByTitle(root: HTMLElement, title: string): HTMLTableRowElement | undefined {
  return Array.from(root.querySelectorAll('tr.admin-list__row')).find(
    (row): row is HTMLTableRowElement =>
      row instanceof HTMLTableRowElement && (row.textContent?.includes(title) ?? false)
  );
}

function renderedChapterNumbers(root: HTMLElement): number[] {
  return Array.from(root.querySelectorAll('tr.admin-list__row--virtual .admin-list__title-text'))
    .map((el) => Number((el.textContent ?? '').replace(/\D+/g, '')))
    .filter((num) => Number.isFinite(num) && num > 0);
}

function expectContiguousUniqueOrder(numbers: number[]): void {
  expect(numbers.length).toBeGreaterThan(0);
  expect(new Set(numbers).size).toBe(numbers.length);
  for (let i = 1; i < numbers.length; i++) {
    expect(numbers[i]).toBe(numbers[i - 1] + 1);
  }
}

async function createAdminListFixture(urls: CmsUrl[]): Promise<ComponentFixture<AdminList>> {
  const mockRepo = createMockAdminRepository({
    getUrls: vi.fn(async () => urls)
  });

  TestBed.configureTestingModule({
    imports: [AdminList],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ lang: 'pt' }) } } },
      { provide: ADMIN_CONTENT_REPOSITORY, useValue: mockRepo },
      { provide: RoutingService, useValue: { refreshRoutes: vi.fn().mockResolvedValue(undefined) } }
    ]
  });

  const fixture = TestBed.createComponent(AdminList);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

describe('AdminList', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should clearly distinguish draft items from published items across languages', async () => {
    const mockRepo = createMockAdminRepository({
      getUrls: vi.fn(async () => ADMIN_DRAFT_FIXTURES.urls)
    });

    TestBed.configureTestingModule({
      imports: [AdminList],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ lang: 'pt' }) } } },
        { provide: ADMIN_CONTENT_REPOSITORY, useValue: mockRepo },
        { provide: RoutingService, useValue: { refreshRoutes: vi.fn().mockResolvedValue(undefined) } }
      ]
    });

    const fixture = TestBed.createComponent(AdminList);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = toHtmlRoot(fixture.nativeElement);
    await vi.waitFor(() => {
      expect(findRowByTitle(root, ADMIN_DRAFT_FIXTURES.draftChapterPt.title)).toBeDefined();
    });

    const publishedPtRow = findRowByTitle(root, ADMIN_DRAFT_FIXTURES.publishedHomePt.title);
    const draftPtRow = findRowByTitle(root, ADMIN_DRAFT_FIXTURES.draftChapterPt.title);
    expect(publishedPtRow?.querySelector('.admin-list__badge--draft')).toBeNull();
    expect(publishedPtRow?.querySelector('.row-action--toggle')?.textContent?.trim()).toBe('Set Draft');
    expect(draftPtRow?.querySelector('.admin-list__badge--draft')?.textContent?.trim()).toBe('Draft');
    expect(draftPtRow?.querySelector('.row-action--toggle')?.textContent?.trim()).toBe('Publish');

    fixture.componentInstance.facade.lang.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    await vi.waitFor(() => {
      expect(findRowByTitle(root, ADMIN_DRAFT_FIXTURES.draftChapterEn.title)).toBeDefined();
    });

    const publishedEnRow = findRowByTitle(root, ADMIN_DRAFT_FIXTURES.publishedHomeEn.title);
    const draftEnRow = findRowByTitle(root, ADMIN_DRAFT_FIXTURES.draftChapterEn.title);
    expect(publishedEnRow?.querySelector('.admin-list__badge--draft')).toBeNull();
    expect(publishedEnRow?.querySelector('.row-action--toggle')?.textContent?.trim()).toBe('Set Draft');
    expect(draftEnRow?.querySelector('.admin-list__badge--draft')?.textContent?.trim()).toBe('Draft');
    expect(draftEnRow?.querySelector('.row-action--toggle')?.textContent?.trim()).toBe('Publish');
  });

  it('should render and scroll through a thousand test pages in order with no gaps or repeated rows', async () => {
    const fixture = await createAdminListFixture(createMockChapterUrls(1000, 'pt'));
    const root = toHtmlRoot(fixture.nativeElement);

    await vi.waitFor(() => {
      expect(renderedChapterNumbers(root).length).toBeGreaterThan(0);
    });

    const initialNumbers = renderedChapterNumbers(root);
    expect(initialNumbers.length).toBeLessThan(1000);
    expect(initialNumbers[0]).toBe(1);
    expectContiguousUniqueOrder(initialNumbers);

    const viewport = root.querySelector('cdk-virtual-scroll-viewport');
    expect(viewport instanceof HTMLElement).toBe(true);
    if (viewport instanceof HTMLElement) {
      const rowHeight = fixture.componentInstance.chapterRowHeight();
      viewport.scrollTop = rowHeight * 500;
      viewport.dispatchEvent(new Event('scroll'));

      await vi.waitFor(() => {
        const scrolledNumbers = renderedChapterNumbers(root);
        expect(scrolledNumbers[0]).toBeGreaterThan(400);
      });

      const middleNumbers = renderedChapterNumbers(root);
      expectContiguousUniqueOrder(middleNumbers);

      viewport.scrollTop = viewport.scrollHeight;
      viewport.dispatchEvent(new Event('scroll'));

      await vi.waitFor(() => {
        const endNumbers = renderedChapterNumbers(root);
        expect(endNumbers).toContain(1000);
      });

      const endNumbers = renderedChapterNumbers(root);
      expectContiguousUniqueOrder(endNumbers);
      expect(endNumbers[endNumbers.length - 1]).toBe(1000);
    }
  });

  it('should cover a short list and an empty list with fake data', async () => {
    const shortFixture = await createAdminListFixture(createMockChapterUrls(3, 'pt'));
    const shortRoot = toHtmlRoot(shortFixture.nativeElement);

    await vi.waitFor(() => {
      expect(renderedChapterNumbers(shortRoot)).toEqual([1, 2, 3]);
    });

    TestBed.resetTestingModule();

    const emptyFixture = await createAdminListFixture(ADMIN_URL_FIXTURES.emptyUrls);
    const emptyRoot = toHtmlRoot(emptyFixture.nativeElement);

    await vi.waitFor(() => {
      expect(emptyRoot.querySelector('cdk-virtual-scroll-viewport')).toBeNull();
      expect(emptyRoot.textContent).toContain("No 'Chapter' records found for this language.");
    });
  });

  it('should fit the list within its box on phone and desktop without cutting off its buttons', async () => {
    const fixture = await createAdminListFixture(createMockChapterUrls(12, 'pt'));
    const root = toHtmlRoot(fixture.nativeElement);

    await vi.waitFor(() => {
      expect(renderedChapterNumbers(root).length).toBeGreaterThan(0);
    });

    for (const width of ['375px', '1280px']) {
      root.style.display = 'block';
      root.style.width = width;
      fixture.detectChanges();
      await fixture.whenStable();

      const scrollBox = root.querySelector('.admin-list__scroll');
      expect(scrollBox instanceof HTMLElement).toBe(true);
      if (scrollBox instanceof HTMLElement) {
        const boxRect = scrollBox.getBoundingClientRect();
        const buttons = Array.from(root.querySelectorAll('tr.admin-list__row--virtual .row-action'));
        expect(buttons.length).toBeGreaterThan(0);
        for (const button of buttons) {
          const rect = button.getBoundingClientRect();
          expect(rect.width).toBeGreaterThan(0);
          expect(rect.height).toBeGreaterThan(0);
          expect(rect.left).toBeGreaterThanOrEqual(boxRect.left - 1);
          expect(rect.right).toBeLessThanOrEqual(boxRect.right + 1);
        }
      }
    }

    expect([CHAPTER_ROW_HEIGHT.compact, CHAPTER_ROW_HEIGHT.wide]).toContain(
      fixture.componentInstance.chapterRowHeight()
    );
  });
});
