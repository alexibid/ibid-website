import { FONT_EXPECTATIONS, SITE_FILES, STYLE_READERS } from '../../mocks/font-delivery.mock';
import { readFontFile } from '../../mocks/woff2.mock';

const { families, contentCharacters, acceptedGaps, charactersOutsideLatin } = FONT_EXPECTATIONS;
const nativeStackLeaders: readonly string[] = FONT_EXPECTATIONS.nativeStackLeaders;

const webFontStacks = (css: string) =>
  STYLE_READERS.stacks(css).filter(([family]) => !nativeStackLeaders.includes(family));

describe('Site web fonts', () => {
  const css = SITE_FILES.compiledStyles();
  const fonts = STYLE_READERS.webFonts(css);
  const files = fonts.map(font => ({ ...font, ...readFontFile(font.path) }));

  it('should serve every font as a self-hosted immutable WOFF2 with no Google request or stylesheet import', () => {
    expect(SITE_FILES.sources()).not.toMatch(FONT_EXPECTATIONS.fontOrigin);
    expect(css).not.toMatch(FONT_EXPECTATIONS.fontOrigin);
    expect(css).not.toContain('@import');
    expect(files.length).toBeGreaterThan(0);
    files.forEach(file => {
      expect(file.url).toMatch(/^\/fonts\/[\w-]+\.woff2$/);
      expect(file.signature).toBe('wOF2');
      expect(SITE_FILES.cacheControlFor(file.url)).toEqual([FONT_EXPECTATIONS.immutableCaching]);
    });
  });

  it('should keep the two web families as Latin subsets, Newsreader without opsz and one static italic 400', () => {
    const stacked = new Set(webFontStacks(css).map(stack => stack[0]));
    const italics = files.filter(file => file.family === 'Newsreader' && file.style === 'italic');

    expect([...new Set(files.map(file => file.family))].sort()).toEqual([...families]);
    expect([...stacked].sort()).toEqual([...families]);
    expect(italics.map(file => [file.weight, file.axes])).toEqual([['400', []]]);
    files.forEach(file => {
      expect(file.axes).not.toContain('opsz');
      const extra = charactersOutsideLatin.filter(character => file.characters.has(character.codePointAt(0) ?? 0));
      expect(extra, file.url).toEqual([]);
    });
  });

  it('should render every content character from the web font, except the accepted missing one', () => {
    const unexpected = files.flatMap(file => {
      const ranges = [...(file.descriptors.get('unicode-range') ?? '').matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)]
        .map(([, from, to]) => [parseInt(from, 16), parseInt(to ?? from, 16)]);
      const missing = [...contentCharacters].filter(character => {
        const code = character.codePointAt(0) ?? 0;
        return !file.characters.has(code) || !ranges.some(([from, to]) => code >= from && code <= to);
      });
      const accepted: string[] = acceptedGaps.filter(gap => gap.family === file.family).map(gap => gap.character);
      return missing
        .filter(character => !accepted.includes(character))
        .map(character => `${file.url} U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase()}`);
    });

    expect(unexpected).toEqual([]);
  });

  it('should give every web font a metric-adjusted fallback face next in its font stack', () => {
    const faces = STYLE_READERS.faces(css);

    fonts.forEach(font => {
      const fallback = faces.find(face =>
        face.family === `${font.family} Fallback` && face.style === font.style && face.weight === font.weight
      );
      FONT_EXPECTATIONS.fallbackDescriptors.forEach(descriptor => {
        expect(fallback?.descriptors.get(descriptor), `${font.url} ${descriptor}`).toMatch(/^[\d.]+%$/);
      });
    });
    webFontStacks(css).forEach(([family, next]) => expect(next).toBe(`${family} Fallback`));
  });
});
