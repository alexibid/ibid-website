import { Component, ChangeDetectionStrategy, inject, OnInit, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { UpperCasePipe } from '@angular/common';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map } from 'rxjs';
import { AdminFacade } from '../../../../application/facades/admin.facade';
import type { CmsPage, CmsUrl } from '../../../../domain/models/cms.interface';

export const CHAPTER_ROW_HEIGHT = { compact: 192, wide: 96 } as const;
const WIDE_LAYOUT_QUERY = '(min-width: 1024px)';

@Component({
  selector: 'website-admin-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UpperCasePipe, ScrollingModule],
  templateUrl: './admin-list.html',
  styleUrls: ['./admin-list.scss', './admin-list-table.scss'],
})
export default class AdminList implements OnInit {
  public readonly facade = inject(AdminFacade);
  private readonly route = inject(ActivatedRoute);

  public readonly chapterRowHeight: Signal<number> = toSignal(
    inject(BreakpointObserver)
      .observe(WIDE_LAYOUT_QUERY)
      .pipe(map(({ matches }) => (matches ? CHAPTER_ROW_HEIGHT.wide : CHAPTER_ROW_HEIGHT.compact))),
    { initialValue: CHAPTER_ROW_HEIGHT.compact }
  );

  async ngOnInit() {
    this.facade.lang.set(this.route.snapshot.paramMap.get('lang') || '');
    await this.facade.loadUrls();
  }

  public trackByUrlId(_index: number, record: CmsUrl): string {
    return record.id;
  }

  public isDraft(page: CmsPage | undefined): boolean {
    return page?.status === 'draft';
  }

  public async onToggleStatus(page: CmsPage | undefined): Promise<void> {
    if (!page) return;
    await this.facade.togglePageStatus(page);
  }

  public async onToggleLocationStatus(page: CmsPage | undefined): Promise<void> {
    const location = page?.metadata?.location;
    if (!page || !location) return;
    const nextStatus = page.status === 'draft' ? 'published' : 'draft';
    await this.facade.setLocationStatus(page.type, location, nextStatus);
  }
}
