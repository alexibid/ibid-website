import { Injectable, PLATFORM_ID, PendingTasks, TransferState, inject, signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { BookService } from '../state/book.service';
import { type BookPaginationDeps, type ChapterEstimator, StateService } from '../state/state.service';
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
  public readonly stateService = inject(StateService);

  public readonly sections = signal<readonly CmsPage[]>([]);
  public readonly currentChapter = signal<CmsPage | null>(null);
  public readonly activeChapter = this.currentChapter.asReadonly();
  public readonly isLoading = signal<boolean>(false);
  public readonly error = signal<string | null>(null);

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
    this.isLoading.set(true);
    this.error.set(null);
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
      this.error.set(err instanceof Error && err.message ? err.message : 'Failed to load sections.');
    } finally {
      if (token === this.sectionsRequestToken) {
        this.isLoading.set(false);
      }
      done();
    }
  }

  public async loadChapter(pageId: string): Promise<void> {
    const token = ++this.chapterRequestToken;
    const done = this.pendingTasks.add();
    this.isLoading.set(true);
    this.error.set(null);
    try {
      const chapter = await this.repo.getPage(pageId);
      if (token !== this.chapterRequestToken) {
        return;
      }
      this.currentChapter.set(chapter);
    } catch (err) {
      if (token !== this.chapterRequestToken) {
        return;
      }
      this.currentChapter.set(null);
      this.error.set(err instanceof Error && err.message ? err.message : 'Failed to load chapter.');
    } finally {
      if (token === this.chapterRequestToken) {
        this.isLoading.set(false);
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
    return this.stateService.syncAllChapterPageCounts(host, this.paginationDeps(), estimate);
  }

  public recordMeasuredChapterPage(
    host: HTMLElement, entry: { readonly slug: string; readonly totalCols: number }
  ): void {
    this.stateService.recordMeasuredChapterPage(host, this.paginationDeps(), entry);
  }

  private paginationDeps(): BookPaginationDeps {
    return {
      bookService: this.bookService,
      routingService: this.routingService,
      contentRepo: this.repo,
      isDesktop: this.stateService.isDesktop()
    };
  }

  private showHomeSections(sections: readonly CmsPage[]): void {
    this.sections.set([...sections]);
    const frontCover = sections.find((s) => s.metadata?.location === 'front-cover');
    if (frontCover) {
      this.stateService.coverData.set(frontCover);
    }
  }
}
