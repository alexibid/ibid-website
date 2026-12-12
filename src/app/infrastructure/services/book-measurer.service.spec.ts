import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MEASURER_FIXTURES } from '../../../mocks/browser-fakes.mock';
import { BookMeasurerService } from './book-measurer.service';

const { hostSize, signature, textScale, font, plainText, hyphenatedText } = MEASURER_FIXTURES;

function createMeasurer(platform: 'browser' | 'server'): BookMeasurerService {
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
  return TestBed.inject(BookMeasurerService);
}

function createHost(): HTMLElement {
  const host = document.createElement('div');
  Object.defineProperty(host, 'clientWidth', { value: hostSize.width, configurable: true });
  Object.defineProperty(host, 'clientHeight', { value: hostSize.height, configurable: true });
  return host;
}

function parse(html: string): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container;
}

describe('BookMeasurerService in the browser', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('--text-scale');
    Reflect.deleteProperty(document, 'fonts');
    TestBed.resetTestingModule();
  });

  it('should build the pagination key from the host size, the layout, the fonts and the text scale', () => {
    const measurer = createMeasurer('browser');
    const context = { isDesktop: true, signature };
    Object.defineProperty(document, 'fonts', { value: { status: 'loaded' }, configurable: true });

    expect(measurer.buildPaginationViewportKey(createHost(), context)).toBe(`320x640:true:f1:${signature}`);

    Object.defineProperty(document, 'fonts', { value: { status: 'loading' }, configurable: true });
    document.documentElement.style.setProperty('--text-scale', textScale);

    expect(measurer.buildPaginationViewportKey(createHost(), { ...context, isDesktop: false }))
      .toBe(`320x640:false:f0x${textScale}:${signature}`);
  });

  it('should count one line when the text fits and more when it does not, breaking after hyphens', () => {
    const measurer = createMeasurer('browser');
    const { wideWidthPx, narrowWidthPx } = MEASURER_FIXTURES;

    expect(measurer.measureTextLines(plainText, wideWidthPx, font)).toBe(1);
    expect(measurer.measureTextLines(plainText, narrowWidthPx, font)).toBe(3);
    expect(measurer.measureTextLines(hyphenatedText, narrowWidthPx, font)).toBe(2);
    expect(measurer.measureTextLines(hyphenatedText, narrowWidthPx, font)).toBe(2);
  });

  it('should count a line break and measure bold and italic text like the plain text it contains', () => {
    const measurer = createMeasurer('browser');
    const { wideWidthPx } = MEASURER_FIXTURES;

    expect(measurer.measureTextLines(parse('alpha<br>beta'), wideWidthPx, font)).toBe(2);
    expect(measurer.measureTextLines(parse('<strong>alpha</strong> <em>beta</em>'), wideWidthPx, font)).toBe(1);
  });

  it('should tell which sides of the page carry a feature picture', () => {
    const measurer = createMeasurer('browser');

    expect(measurer.readFeatureSides(createHost())).toEqual({ left: false, right: false });
  });
});

describe('BookMeasurerService on the server render', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should refuse every measurement instead of inventing a value', () => {
    const measurer = createMeasurer('server');
    const host = createHost();
    const message = 'BookMeasurerPort is only available in the browser';

    expect(() => measurer.buildPaginationViewportKey(host, { isDesktop: true, signature })).toThrow(message);
    expect(() => measurer.readLayoutMetrics(host, { isDesktop: true })).toThrow(message);
    expect(() => measurer.readFeatureSides(host)).toThrow(message);
    expect(() => measurer.measureTextLines(plainText, MEASURER_FIXTURES.wideWidthPx, font)).toThrow(message);
  });
});
