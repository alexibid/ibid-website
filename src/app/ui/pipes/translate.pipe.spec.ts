import { Component, inject } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { I18nService } from '../../infrastructure/services/i18n.service';
import { TRANSLATE_PIPE_FIXTURES } from '../../../mocks/i18n.mock';
import { TranslatePipe } from './translate.pipe';

@Component({
  imports: [TranslatePipe],
  template: `
    <span data-testid="base">{{ baseKey | translate: i18n.ui() }}</span>
    <span data-testid="ns">{{ namespaceKey | translate: i18n.ui() }}</span>
    <span data-testid="missing">{{ missingKey | translate: i18n.ui() }}</span>
  `
})
class TranslatePipeHost {
  protected readonly i18n = inject(I18nService);
  protected readonly baseKey = TRANSLATE_PIPE_FIXTURES.baseKey;
  protected readonly namespaceKey = TRANSLATE_PIPE_FIXTURES.namespaceKey;
  protected readonly missingKey = TRANSLATE_PIPE_FIXTURES.missingKey;
}

function textOf(fixture: ComponentFixture<TranslatePipeHost>, testId: string): string {
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new Error('Expected HTMLElement host');
  }
  const el = root.querySelector(`[data-testid="${testId}"]`);
  return el?.textContent?.trim() ?? '';
}

describe('TranslatePipe', () => {
  let fixture: ComponentFixture<TranslatePipeHost>;
  let i18n: I18nService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TranslatePipeHost]
    }).compileComponents();
    i18n = TestBed.inject(I18nService);
    i18n.setLanguage('pt');
    fixture = TestBed.createComponent(TranslatePipeHost);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should update translated text only when the language or translation table changes and return the key path when missing', () => {
    const transformSpy = vi.spyOn(TranslatePipe.prototype, 'transform');

    expect(textOf(fixture, 'base')).toBe(TRANSLATE_PIPE_FIXTURES.ptBase);
    expect(textOf(fixture, 'ns')).toBe(TRANSLATE_PIPE_FIXTURES.namespaceKey);
    expect(textOf(fixture, 'missing')).toBe(TRANSLATE_PIPE_FIXTURES.missingKey);

    fixture.detectChanges();
    expect(transformSpy).not.toHaveBeenCalled();
    expect(textOf(fixture, 'base')).toBe(TRANSLATE_PIPE_FIXTURES.ptBase);

    i18n.setLanguage('en');
    fixture.detectChanges();
    expect(transformSpy).toHaveBeenCalled();
    expect(textOf(fixture, 'base')).toBe(TRANSLATE_PIPE_FIXTURES.enBase);

    transformSpy.mockClear();
    fixture.detectChanges();
    expect(transformSpy).not.toHaveBeenCalled();

    i18n.registerNamespace(
      TRANSLATE_PIPE_FIXTURES.namespaceName,
      TRANSLATE_PIPE_FIXTURES.namespaceTables
    );
    fixture.detectChanges();
    expect(transformSpy).toHaveBeenCalled();
    expect(textOf(fixture, 'ns')).toBe(TRANSLATE_PIPE_FIXTURES.namespaceTables.en.greeting);

    i18n.setLanguage('pt');
    fixture.detectChanges();
    expect(textOf(fixture, 'ns')).toBe(TRANSLATE_PIPE_FIXTURES.namespaceTables.pt.greeting);
    expect(textOf(fixture, 'missing')).toBe(TRANSLATE_PIPE_FIXTURES.missingKey);
  });
});
