import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT } from '@angular/common';
import { Router, NavigationEnd, ActivatedRoute, Data } from '@angular/router';
import { filter, map, switchMap } from 'rxjs/operators';
import { I18nService } from './i18n.service';
import { RoutingService } from './routing.service';
import { ShareTagsService } from './share-tags.service';
import { extractLanguageFromPath } from '../../domain/constants/languages';
import { SITE_ORIGIN } from '../../domain/constants/site';
import { pageAlternatesOf } from '../../domain/utils/page-alternates.utils';
import { isRecord } from '../../domain/models/static-routes.model';

const BRAND = 'ibid.';
const TITLE_SEPARATOR = ' | ';

function stringField(data: Data, key: string): string {
  const value = data[key];
  return typeof value === 'string' ? value : '';
}

function isProductPage(data: Data): boolean {
  const metadata: unknown = data['metadata'];
  return isRecord(metadata) && metadata['product'] === true;
}

function metadataText(data: Data, key: string): string {
  const metadata: unknown = data['metadata'];
  const value = isRecord(metadata) ? metadata[key] : '';
  return typeof value === 'string' ? value.trim() : '';
}

export function toDocumentTitle(data: Data): string {
  const title = metadataText(data, 'seoTitle') || stringField(data, 'title');
  if (!title) {
    return BRAND;
  }
  return isProductPage(data) ? title + TITLE_SEPARATOR + BRAND : BRAND + TITLE_SEPARATOR + title;
}

function canonicalPathOf(event: NavigationEnd): string {
  const requestedPath = event.url.split(/[?#]/)[0];
  return requestedPath === '/' ? requestedPath : event.urlAfterRedirects.split(/[?#]/)[0];
}

@Injectable({
  providedIn: 'root'
})
export class MetaService {
  private readonly titleService = inject(Title);
  private readonly metaTags = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly cmsRouter = inject(RoutingService);
  private readonly shareTags = inject(ShareTagsService);

  public init(): void {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => ({ route: this.deepestRoute(), path: canonicalPathOf(event) })),
        filter(({ route }) => route.outlet === 'primary'),
        switchMap(({ route, path }) => route.data.pipe(map((data) => ({ data, path }))))
      )
      .subscribe(({ data, path }) => {
        const lang = stringField(data, 'lang');
        if (lang) {
          this.i18n.setLanguage(lang);
        } else {
          const urlLang = extractLanguageFromPath(this.router.url);
          if (urlLang) {
            this.i18n.setLanguage(urlLang);
          }
        }
        const currentLang = this.i18n.currentLangCode();
        this.document.documentElement.lang = currentLang;
        this.titleService.setTitle(toDocumentTitle(data));
        this.applyDescription(metadataText(data, 'seoDescription'));
        this.cleanupSeoTags();
        this.applyIndexing(data, path);
        this.shareTags.apply({
          lang: currentLang,
          path,
          location: stringField(data, 'location'),
          title: toDocumentTitle(data),
          description: metadataText(data, 'seoDescription'),
          isPage: Boolean(stringField(data, 'location'))
        });
      });
  }

  private applyDescription(description: string): void {
    if (description) {
      this.metaTags.updateTag({ name: 'description', content: description });
    } else {
      this.metaTags.removeTag('name="description"');
    }
  }

  private deepestRoute(): ActivatedRoute {
    let current = this.activatedRoute;
    while (current.firstChild) {
      current = current.firstChild;
    }
    return current;
  }

  private applyIndexing(data: Data, path: string): void {
    if (data['noindex'] === true) {
      this.metaTags.updateTag({ name: 'robots', content: 'noindex' });
      return;
    }
    this.metaTags.removeTag('name="robots"');
    this.generateMetaTags(stringField(data, 'location'), path);
  }

  private cleanupSeoTags(): void {
    const head = this.document.head;
    const links = head.querySelectorAll('link[rel="canonical"], link[rel="alternate"]');
    links.forEach((link) => head.removeChild(link));
  }

  private generateMetaTags(location: string, path: string): void {
    const baseOrigin = SITE_ORIGIN;
    this.createLinkElement('canonical', `${baseOrigin}${path}`);
    if (!location) {
      return;
    }
    const translations = this.cmsRouter.translationMap.get(location) ?? [];
    const alternates = translations.map((trans) => ({ hreflang: trans.lang, href: `${baseOrigin}${trans.url}` }));
    pageAlternatesOf(alternates).forEach((alternate) => {
      this.createLinkElement('alternate', alternate.href, alternate.hreflang);
    });
  }

  private createLinkElement(rel: string, href: string, hreflang?: string): void {
    const link = this.document.createElement('link');
    link.setAttribute('rel', rel);
    link.setAttribute('href', href);
    if (hreflang) {
      link.setAttribute('hreflang', hreflang);
    }
    this.document.head.appendChild(link);
  }
}
