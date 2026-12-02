import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nService } from '../../../../infrastructure/services/i18n.service';
import { RoutingService } from '../../../../infrastructure/services/routing.service';
import { CONTENT_READ_REPOSITORY } from '../../../../infrastructure/tokens/content-repository.token';
import {
  createHeaderChapterRepository,
  HEADER_CHAPTERS
} from '../../../../../mocks/header-chapter.mock';
import { Header } from './header';

@Component({
  selector: 'website-header-menu-route-stub',
  standalone: true,
  template: ''
})
class HeaderMenuRouteStubComponent {}

describe('Header bookmark menu language', () => {
  const { startLang, switchedLang, menuTitles } = HEADER_CHAPTERS;
  let fixture: ComponentFixture<Header>;

  function menuLabels(): string[] {
    fixture.detectChanges();
    const root: unknown = fixture.nativeElement;
    if (!(root instanceof HTMLElement)) throw new Error('Header root is not an HTMLElement');
    return Array.from(root.querySelectorAll('.bookmark-nav__title'), (title) =>
      (title.textContent ?? '').trim()
    );
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([{ path: '**', component: HeaderMenuRouteStubComponent }]),
        { provide: CONTENT_READ_REPOSITORY, useValue: createHeaderChapterRepository() }
      ]
    });
    TestBed.inject(I18nService).setLanguage(startLang);
    await TestBed.inject(RoutingService).loadRoutes();
    fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    TestBed.resetTestingModule();
  });

  it('should show every bookmark menu link in the new language with no stale entry after a language switch', async () => {
    expect(menuLabels()).toEqual(menuTitles[startLang]);

    TestBed.inject(I18nService).setLanguage(switchedLang);
    await fixture.whenStable();

    expect(menuLabels()).toEqual(menuTitles[switchedLang]);
  });
});
