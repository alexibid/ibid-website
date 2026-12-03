import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import AdminList from './admin-list';
import { ADMIN_CONTENT_REPOSITORY } from '../../../../infrastructure/tokens/admin-content-repository.token';
import { RoutingService } from '../../../../infrastructure/services/routing.service';
import { ADMIN_DRAFT_FIXTURES, createMockAdminRepository } from '../../../../../mocks/admin.mock';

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
});
