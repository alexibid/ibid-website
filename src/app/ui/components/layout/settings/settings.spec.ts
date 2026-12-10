import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nService } from '../../../../infrastructure/services/i18n.service';
import { Settings } from './settings';
import { provideEmptyContentRepository } from '../../../../../mocks/content-repository.mock';
import { TEXT_SIZE_FIXTURES } from '../../../../../mocks/settings.mock';

const { storageKey, scaleProperty, language } = TEXT_SIZE_FIXTURES;

describe('Settings text size', () => {
  function clearTextSize(): void {
    localStorage.removeItem(storageKey);
    document.documentElement.style.removeProperty(scaleProperty);
  }

  async function renderSettings(): Promise<ComponentFixture<Settings>> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [Settings],
      providers: [provideRouter([]), provideEmptyContentRepository()]
    });
    TestBed.inject(I18nService).setLanguage(language);
    const fixture = TestBed.createComponent(Settings);
    await fixture.whenStable();
    return fixture;
  }

  function button(fixture: ComponentFixture<Settings>, label: string): HTMLButtonElement {
    const found = fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
    if (!(found instanceof HTMLButtonElement)) throw new Error(`Missing button ${label}`);
    return found;
  }

  async function press(fixture: ComponentFixture<Settings>, label: string, times: number): Promise<void> {
    for (let pressed = 0; pressed < times; pressed++) button(fixture, label).click();
    await fixture.whenStable();
  }

  const announcement = (fixture: ComponentFixture<Settings>): string =>
    fixture.nativeElement.querySelector('[aria-live]')?.textContent?.trim() ?? '';

  const scale = (): string => document.documentElement.style.getPropertyValue(scaleProperty);

  beforeEach(clearTextSize);

  afterEach(() => {
    clearTextSize();
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    TestBed.resetTestingModule();
  });

  it('should make the text larger and smaller, stopping at both limits with a message', async () => {
    const fixture = await renderSettings();

    await press(fixture, TEXT_SIZE_FIXTURES.largerLabel, TEXT_SIZE_FIXTURES.stepsToLargest + 1);
    expect(scale()).toBe(TEXT_SIZE_FIXTURES.largestScale);
    expect(button(fixture, TEXT_SIZE_FIXTURES.largerLabel).getAttribute('aria-disabled')).toBe('true');
    expect(announcement(fixture)).toBe(TEXT_SIZE_FIXTURES.largestMessage);

    await press(fixture, TEXT_SIZE_FIXTURES.smallerLabel, TEXT_SIZE_FIXTURES.stepsToSmallest + 1);
    expect(scale()).toBe(TEXT_SIZE_FIXTURES.smallestScale);
    expect(button(fixture, TEXT_SIZE_FIXTURES.smallerLabel).getAttribute('aria-disabled')).toBe('true');
    expect(announcement(fixture)).toBe(TEXT_SIZE_FIXTURES.smallestMessage);
  });

  it('should remember the chosen text size after reloading', async () => {
    await press(await renderSettings(), TEXT_SIZE_FIXTURES.largerLabel, TEXT_SIZE_FIXTURES.stepsToLargest);
    document.documentElement.style.removeProperty(scaleProperty);

    const reloaded = await renderSettings();

    expect(scale()).toBe(TEXT_SIZE_FIXTURES.largestScale);
    expect(button(reloaded, TEXT_SIZE_FIXTURES.largerLabel).getAttribute('aria-disabled')).toBe('true');
  });
});
