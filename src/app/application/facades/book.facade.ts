import { Injectable, PLATFORM_ID, PendingTasks, TransferState, inject, signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { BookService } from '../state/book.service';
import { type ChapterEstimator, recordMeasuredChapterPage, syncAllChapterPageCounts } from '../state/chapter-page-counts';
import { NavigationState } from '../state/navigation.state';
import { PaginationDepsBuilder } from '../state/pagination-deps.builder';
import { RoutingService } from '../../infrastructure/services/routing.service';
import { PageNumbersService } from '../state/page-numbers.service';
import { readTransferredSections, writeTransferredSections } from '../state/page-sections.transfer';
import { PageType } from '../../domain/models/page-type.enum';
import { CmsPage, CmsRouteData, CmsTranslationLink } from '../../domain/models/cms.interface';
import { locationToInt } from '../../domain/utils/location.utils';

@Injectable({
  providedIn: 'root'
})
export class BookFacade {
  private readonly repo = inject(CONTENT_READ_REPOSITORY);
  private readonly bookService = inject(BookService);
  private readonly routingService = inject(RoutingService);
  private readonly pageNumbers = inject(PageNumbersService);
  private readonly pendingTasks = inject(PendingTasks);
  private readonly transferState = inject(TransferState);
  private readonly isServer = isPlatformServer(inject(PLATFORM_ID));
  private readonly paginationDeps = inject(PaginationDepsBuilder);
  public readonly navigation = inject(NavigationState);

  private readonly sectionsState = signal<readonly CmsPage[]>([]);
  private readonly currentChapterState = signal<CmsPage | null>(null);
  private readonly isLoadingState = signal<boolean>(false);
  private readonly errorState = signal<string | null>(null);

  public readonly sections = this.sectionsState.asReadonly();
  public readonly currentChapter = this.currentChapterState.asReadonly();
  public readonly activeChapter = this.currentChapterState.asReadonly();
  public readonly isLoading = this.isLoadingState.asReadonly();
  public readonly error = this.errorState.asReadonly();

  private sectionsRequestToken = 0;
  private chapterRequestToken = 0;

  public async loadHomeSections(lang: string): Promise<void> {
    const transferred = readTransferredSections(this.transferState, PageType.Home, lang);
    if (transferred.length > 0) {
      this.showHomeSections(transferred);
      return;
    }
    const token = ++this.sectionsRequestToken;
    const done = this.pendingTasks.add();
    this.isLoadingState.set(true);
    this.errorState.set(null);
    try {
      const records = await this.repo.loadSections(PageType.Home, lang);
      if (token !== this.sectionsRequestToken) {
        return;
      }
      const sorted = [...records].sort(
        (a, b) => locationToInt(a.metadata?.location) - locationToInt(b.metadata?.location)
      );
      this.showHomeSections(sorted);
      if (this.isServer) writeTransferredSections(this.transferState, PageType.Home, { lang, sections: sorted });
    } catch (err) {
      if (token !== this.sectionsRequestToken) {
        return;
      }
      this.errorState.set(err instanceof Error && err.message ? err.message : 'Failed to load sections.');
    } finally {
      if (token === this.sectionsRequestToken) {
        this.isLoadingState.set(false);
      }
      done();
    }
  }

  public async loadChapter(pageId: string): Promise<void> {
    const token = ++this.chapterRequestToken;
    const done = this.pendingTasks.add();
    this.isLoadingState.set(true);
    this.errorState.set(null);
    try {
      const chapter = await this.repo.getPage(pageId);
      if (token !== this.chapterRequestToken) {
        return;
      }
      this.currentChapterState.set(chapter);
    } catch (err) {
      if (token !== this.chapterRequestToken) {
        return;
      }
      this.currentChapterState.set(null);
      this.errorState.set(err instanceof Error && err.message ? err.message : 'Failed to load chapter.');
    } finally {
      if (token === this.chapterRequestToken) {
        this.isLoadingState.set(false);
      }
      done();
    }
  }

  public pageLabelOf(slug: string): string {
    return this.pageNumbers.labelOf(slug);
  }

  public hasPage(address: string, type: PageType): boolean {
    return this.routingService.hasPage(address, type);
  }

  public pageAt(address: string): CmsRouteData {
    return this.routingService.getPage(address);
  }

  public addressesOf(location: string): readonly CmsTranslationLink[] {
    return this.routingService.translationMap.get(location) ?? [];
  }

  public setPageCount(slug: string, count: number): void {
    this.bookService.setPageCount(slug, count);
  }

  public syncBookPagination(host: HTMLElement, estimate: ChapterEstimator): Promise<void> {
    return syncAllChapterPageCounts(host, this.paginationDeps.build(), estimate);
  }

  public recordMeasuredChapterPage(
    host: HTMLElement, entry: { readonly slug: string; readonly totalCols: number }
  ): void {
    recordMeasuredChapterPage(host, this.paginationDeps.build(), entry);
  }

  private showHomeSections(sections: readonly CmsPage[]): void {
    this.sectionsState.set([...sections]);
    const frontCover = sections.find((s) => s.metadata?.location === 'front-cover');
    if (frontCover) {
      this.navigation.coverData.set(frontCover);
    }
  }
}
