import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RoutingService } from './routing.service';
import { PageType } from '../../domain/models/page-type.enum';
import { buildShareTags, buildStructuredData, type ShareFields, type ShareTag } from '../../domain/utils/share-tags.utils';

export interface SharedPage {
  readonly lang: string;
  readonly path: string;
  readonly location: string;
  readonly title: string;
  readonly description: string;
  readonly isPage: boolean;
}

const SHARE_TAG_SELECTOR = 'meta[property^="og:"], meta[name^="twitter:"], script[type="application/ld+json"]';

@Injectable({ providedIn: 'root' })
export class ShareTagsService {
  private readonly document = inject(DOCUMENT);
  private readonly metaTags = inject(Meta);
  private readonly routing = inject(RoutingService);

  public apply(page: SharedPage): void {
    this.document.head.querySelectorAll(SHARE_TAG_SELECTOR).forEach((node) => node.remove());
    if (!page.isPage || !this.routing.hasPage(page.lang, PageType.Home)) return;
    const home = this.routing.getPage(page.lang);
    const description = page.description || (home.metadata?.seoDescription ?? '').trim();
    const languages = [...this.routing.translationMap.values()].flat().map((link) => link.lang);
    const fields = { ...page, description, homeTitle: home.title, languages };
    this.addTags(buildShareTags(fields));
    this.addStructuredData(fields);
  }

  private addTags(tags: readonly ShareTag[]): void {
    tags
      .filter((tag) => tag.content)
      .forEach((tag) => this.metaTags.addTag({ [tag.attribute]: tag.key, content: tag.content }, true));
  }

  private addStructuredData(fields: ShareFields): void {
    const script = this.document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.textContent = buildStructuredData(fields);
    this.document.head.appendChild(script);
  }
}
