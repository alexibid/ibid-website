import { test, expect, type BrowserContext } from '@playwright/test';
import { isRecord } from '../src/app/domain/models/static-routes.model';
import { ADMIN_E2E_FIXTURES } from '../src/mocks/admin.mock';

interface FakePageState {
  title: string;
  content: string;
  patchErrorStatus: number | null;
}

async function setupFakeCmsContext(
  context: BrowserContext,
  state: FakePageState
): Promise<void> {
  await context.addInitScript(() => {
    window.sessionStorage.setItem('ibid-content-mode', 'api');
  });

  await context.route('**/api/v1/pages**', async (route) => {
    const requestUrl = route.request().url();
    if (requestUrl.includes(ADMIN_E2E_FIXTURES.pageEndpointFragment)) {
      const method = route.request().method();
      if (method === 'PATCH' || method === 'PUT') {
        if (state.patchErrorStatus !== null) {
          await route.fulfill({
            status: state.patchErrorStatus,
            contentType: 'application/json',
            body: JSON.stringify({ message: 'Service unavailable' })
          });
          return;
        }
        const patchData: unknown = route.request().postDataJSON();
        if (isRecord(patchData)) {
          if (typeof patchData['title'] === 'string') {
            state.title = patchData['title'];
          }
          if (typeof patchData['content'] === 'string') {
            state.content = patchData['content'];
          }
        }
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(ADMIN_E2E_FIXTURES.createPageResponse(state.title, state.content))
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([ADMIN_E2E_FIXTURES.createPageResponse(state.title, state.content)])
    });
  });

  await context.route('**/api/v1/urls**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(ADMIN_E2E_FIXTURES.createUrlsResponse(state.title, state.content))
    });
  });
}

test.describe('Admin journey', () => {
  test('edits a page, saves it, and shows the updated content on the public site without clearing cache or emitting sanitization warnings', async ({
    context,
    page
  }) => {
    const sanitizationWarnings: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'warning' && msg.text().toLowerCase().includes('sanitizing')) {
        sanitizationWarnings.push(msg.text());
      }
    });

    const state: FakePageState = {
      title: ADMIN_E2E_FIXTURES.initialTitle,
      content: ADMIN_E2E_FIXTURES.initialSanitizedHtml,
      patchErrorStatus: null
    };
    await setupFakeCmsContext(context, state);

    await page.goto(ADMIN_E2E_FIXTURES.route);
    await expect(page.locator('website-chapter h1.page-title')).toHaveText(ADMIN_E2E_FIXTURES.initialTitle);
    await expect(page.locator('website-chapter article.page-body')).toContainText(ADMIN_E2E_FIXTURES.initialBodyText);
    await expect(page.locator('website-chapter #local-db-figure img')).toHaveAttribute('loading', 'lazy');
    await expect(page.locator('website-chapter #local-db-figure img')).toHaveAttribute('decoding', 'async');
    await expect(page.locator('website-chapter #local-db-figure img')).toHaveAttribute('data-caption', 'Local DB');
    await expect(page.locator('website-chapter .page-body script')).toHaveCount(0);
    await expect(page.locator('website-chapter .page-body img[src="/images/pic.webp"]')).not.toHaveAttribute('onerror', /.*/);

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.locator('a.btn-manage').first()).toBeVisible();

    await page.locator('a.btn-manage').first().click();
    await expect(page).toHaveURL(/.*\/admin\/pt/);

    await page.locator('.btn-edit').first().click();
    await expect(page.locator('#title')).toBeVisible();

    await page.locator('#title').fill(ADMIN_E2E_FIXTURES.updatedTitle);
    const editor = page.locator('.ql-editor');
    await expect(editor).toBeVisible();
    await editor.click();
    await editor.fill(ADMIN_E2E_FIXTURES.updatedBodyText);

    await page.locator('button', { hasText: 'Save Changes' }).click();
    await expect.poll(() => state.title).toBe(ADMIN_E2E_FIXTURES.updatedTitle);
    await expect.poll(() => state.content).toContain(ADMIN_E2E_FIXTURES.updatedBodyText);

    await page.goto(ADMIN_E2E_FIXTURES.route);
    await expect(page.locator('website-chapter h1.page-title')).toHaveText(ADMIN_E2E_FIXTURES.updatedTitle);
    await expect(page.locator('website-chapter article.page-body')).toContainText(ADMIN_E2E_FIXTURES.updatedBodyText);
    expect(sanitizationWarnings).toEqual([]);
  });

  test('keeps typed text and shows an error message when saving fails', async ({
    context,
    page
  }) => {
    const state: FakePageState = {
      title: ADMIN_E2E_FIXTURES.initialTitle,
      content: `<p>${ADMIN_E2E_FIXTURES.initialBodyText}</p>`,
      patchErrorStatus: null
    };
    await setupFakeCmsContext(context, state);

    await page.goto('/admin');
    await expect(page.locator('a.btn-manage').first()).toBeVisible();
    await page.locator('a.btn-manage').first().click();
    await expect(page).toHaveURL(/.*\/admin\/pt/);

    await page.locator('.btn-edit').first().click();
    await expect(page.locator('#title')).toBeVisible();

    await page.locator('#title').fill(ADMIN_E2E_FIXTURES.failedTitle);
    const editor = page.locator('.ql-editor');
    await expect(editor).toBeVisible();
    await editor.click();
    await editor.fill(ADMIN_E2E_FIXTURES.failedBodyText);

    state.patchErrorStatus = 503;
    await page.locator('button', { hasText: 'Save Changes' }).click();

    const alert = page.locator('[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Cannot reach the API server');
    await expect(page.locator('#title')).toHaveValue(ADMIN_E2E_FIXTURES.failedTitle);
    await expect(editor).toContainText(ADMIN_E2E_FIXTURES.failedBodyText);
  });
});
