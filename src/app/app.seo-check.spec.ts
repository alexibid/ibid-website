import { SEO_BUILD, SEO_PAGES } from '../mocks/seo-check.mock';

describe('SEO check of the built pages', () => {
  afterEach(async () => {
    await SEO_BUILD.remove();
  });

  it('should pass a clean build with the share images CI ships and fail the command on an error', async () => {
    const clean = await SEO_BUILD.write(SEO_PAGES.clean);

    expect(await SEO_BUILD.reportOf(clean)).toMatchObject({ pageCount: SEO_PAGES.clean.length, errors: [] });
    expect(await SEO_BUILD.exitCodeOf(clean)).toBe(0);
    expect(await SEO_BUILD.exitCodeOf(await SEO_BUILD.write(SEO_PAGES.oneBroken))).toBe(1);
  });

  it('should name each broken title, description, address, heading and share image', async () => {
    for (const { defect, pages } of SEO_PAGES.broken) {
      const { errors } = await SEO_BUILD.reportOf(await SEO_BUILD.write(pages));

      expect(errors).toContain(defect);
    }
  });

  it('should list every published page in llms.txt under its language', async () => {
    const llms = await SEO_BUILD.llmsOf(await SEO_BUILD.write(SEO_PAGES.clean));

    expect(llms).toContain(SEO_PAGES.englishLlmsLine);
    expect(llms.match(/^## \w+$/gm)).toEqual(SEO_PAGES.llmsSections);
    expect(llms.match(/^- \[/gm)).toHaveLength(SEO_PAGES.clean.length);
  });
});
