import { Component, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { UpperCasePipe } from '@angular/common';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { AdminFacade } from '../../../../application/facades/admin.facade';
import type { CmsPage } from '../../../../domain/models/cms.interface';

@Component({
  selector: 'website-admin-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UpperCasePipe, ScrollingModule],
  templateUrl: './admin-list.html',
  styleUrl: './admin-list.scss',
})
export default class AdminList implements OnInit {
  public readonly facade = inject(AdminFacade);
  private readonly route = inject(ActivatedRoute);

  async ngOnInit() {
    this.facade.lang.set(this.route.snapshot.paramMap.get('lang') || '');
    await this.facade.loadUrls();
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
