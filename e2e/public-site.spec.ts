import { test, expect } from '@playwright/test';
import { PUBLIC_SITE_FIXTURES } from '../src/mocks/public-site.mock';

test.describe('Public site journey', () => {
  test('opens cover, navigates chapters, switches language, and renders 404 with zero sanitization warnings', async ({
    page
  }) => {
    const sanitizationWarnings: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'warning' && msg.text().toLowerCase().includes('sanitizing')) {
        sanitizationWarnings.push(msg.text());
      }
    });

    const { coverRoute, chapter, missingRoute } = PUBLIC_SITE_FIXTURES;
    await page.goto(coverRoute);
    await expect(page.locator('website-cover#cover')).toBeVisible();

    await page.goto(chapter.route);
    await expect(page.locator('website-chapter article.page-body')).toBeVisible();

    await page.goBack();
    await expect(page.locator('website-cover#cover')).toBeVisible();

    await page.getByRole('button', { name: 'Definições', exact: true }).click();
    await page.getByRole('group', { name: 'Idioma' }).getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page).toHaveURL(/.*\/en/);

    await page.goto(chapter.route);
    const headings = [
      { level: 1, name: chapter.title },
      { level: 2, name: chapter.section },
      { level: 3, name: chapter.subsection }
    ];
    for (const { level, name } of headings) {
      await expect(page.getByRole('heading', { level, name })).toBeVisible();
      await expect(page.locator(`h${level}`, { hasText: name })).toHaveCount(1);
    }

    await page.goto(missingRoute);
    await expect(page.locator('main.not-found')).toBeVisible();
    expect(sanitizationWarnings).toEqual([]);
  });
});
