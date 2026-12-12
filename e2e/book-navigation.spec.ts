import { test, expect, type Page } from '@playwright/test';
import { PUBLIC_SITE_FIXTURES } from '../src/mocks/public-site.mock';

const settleUrl = async (page: Page, expectedUrl: RegExp) => {
  await expect(page).toHaveURL(expectedUrl, { timeout: 10000 });
  await page.waitForTimeout(900);
  await expect(page).toHaveURL(expectedUrl);
};

const dismissCookieBannerIfVisible = async (page: Page) => {
  const declineBtn = page.getByRole('button', { name: 'Recusar', exact: true });
  if (await declineBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
    await declineBtn.click();
  }
};

const expectElementInViewport = async (page: Page, selector: string) => {
  await expect(async () => {
    const metrics = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return {
        viewportWidth: window.innerWidth,
        left: rect.left,
        right: rect.right,
        width: rect.width,
        height: rect.height
      };
    }, selector);
    expect(metrics).not.toBeNull();
    if (metrics) {
      expect(metrics.width).toBeGreaterThan(0);
      expect(metrics.height).toBeGreaterThan(0);
      expect(metrics.left).toBeGreaterThanOrEqual(-1);
      expect(metrics.right).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    }
  }).toPass({ timeout: 8000 });
};

const turnForwardToChapter = async (page: Page, chapterRoute: string) => {
  for (let step = 0; step < 4; step++) {
    if (new RegExp(`${chapterRoute}(#page-\\d+)?$`).test(page.url())) {
      return;
    }
    await page.locator('.page-next').click();
    await page.waitForTimeout(700);
  }
};

test.describe('Book navigation and WebKit layout', () => {
  test('forward page turns from cover to index to chapter to next page complete without reverting', async ({
    page
  }) => {
    const { coverRoute, chapter, contactRoutes } = PUBLIC_SITE_FIXTURES;
    await page.goto(coverRoute);
    await dismissCookieBannerIfVisible(page);
    await expect(page.locator('website-frontoffice-layout.frontoffice-layout--cover')).toBeVisible();
    await expect(page.locator('.page-prev')).toBeDisabled();

    await page.locator('.page-next').click();
    await expect(page.locator('website-frontoffice-layout')).not.toHaveClass(/frontoffice-layout--cover/, {
      timeout: 8000
    });
    await expectElementInViewport(page, '#menu.index-section');

    await turnForwardToChapter(page, chapter.route);
    await settleUrl(page, new RegExp(`${chapter.route}(#page-\\d+)?$`));
    await expect(page.getByRole('heading', { level: 1, name: chapter.title })).toBeVisible();

    await page.locator('.page-next').click();
    await page.waitForTimeout(900);
    const currentUrl = page.url();
    const isOnChapterOrContact =
      new RegExp(`${chapter.route}(#page-\\d+)?$`).test(currentUrl) ||
      new RegExp(`${contactRoutes.pt}(#page-\\d+)?$`).test(currentUrl);
    expect(isOnChapterOrContact).toBe(true);
    await expect(page.locator('.page-body:visible')).toBeVisible();
  });

  test('backward page turns from chapter to index to cover complete without blank pages or snapping back', async ({
    page
  }) => {
    const { chapter } = PUBLIC_SITE_FIXTURES;
    await page.goto(chapter.route);
    await dismissCookieBannerIfVisible(page);
    await expect(page.getByRole('heading', { level: 1, name: chapter.title })).toBeVisible();

    await page.locator('.page-prev').click();
    await settleUrl(page, /\/pt(\/mock-indice)?(#page-\d+)?$/);
    await expect(page.locator('#menu.index-section')).toBeVisible();
    const indexText = await page.locator('#menu.index-section').innerText();
    expect(indexText.trim().length).toBeGreaterThan(0);

    for (let step = 0; step < 3; step++) {
      const isCover = await page
        .locator('website-frontoffice-layout.frontoffice-layout--cover')
        .isVisible()
        .catch(() => false);
      if (isCover) break;
      await page.locator('.page-prev').click();
      await page.waitForTimeout(700);
    }

    await settleUrl(page, /\/pt$/);
    await expect(page.locator('website-frontoffice-layout.frontoffice-layout--cover')).toBeVisible();
    await expect(page.locator('website-cover#cover .cover-title')).toBeVisible();
  });

  test('consecutive turns forward twice and forward then back settle cleanly on the right page', async ({
    page
  }) => {
    const { coverRoute, chapter } = PUBLIC_SITE_FIXTURES;
    await page.goto(coverRoute);
    await dismissCookieBannerIfVisible(page);
    await expect(page.locator('website-frontoffice-layout.frontoffice-layout--cover')).toBeVisible();

    await page.locator('.page-next').click();
    await expect(page.locator('website-frontoffice-layout')).not.toHaveClass(/frontoffice-layout--cover/, {
      timeout: 8000
    });
    await expectElementInViewport(page, '#menu.index-section');

    await turnForwardToChapter(page, chapter.route);
    await settleUrl(page, new RegExp(`${chapter.route}(#page-\\d+)?$`));
    await expect(page.getByRole('heading', { level: 1, name: chapter.title })).toBeVisible();

    await page.locator('.page-prev').click();
    await settleUrl(page, /\/pt(\/mock-indice)?(#page-\d+)?$/);
    await expect(page.locator('#menu.index-section')).toBeVisible();
  });

  test('header bookmarks and settings dropdowns render above book leaves and are clickable', async ({
    page
  }) => {
    const { chapter, contactRoutes } = PUBLIC_SITE_FIXTURES;
    await page.goto(chapter.route);
    await dismissCookieBannerIfVisible(page);

    const logoBtn = page.locator('#header-logo');
    await logoBtn.click();
    const bookmarkList = page.locator('#bookmark-nav .bookmark-nav__list--open');
    await expect(bookmarkList).toBeVisible();

    const contactLink = bookmarkList.locator(`a[href="${contactRoutes.pt}"]`);
    await expect(contactLink).toBeVisible();

    const contactBox = await contactLink.boundingBox();
    expect(contactBox).not.toBeNull();
    if (contactBox) {
      const topTag = await page.evaluate(
        ({ x, y }) => {
          const el = document.elementFromPoint(x, y);
          return el ? el.closest('#bookmark-nav') !== null : false;
        },
        { x: contactBox.x + contactBox.width / 2, y: contactBox.y + contactBox.height / 2 }
      );
      expect(topTag).toBe(true);
    }

    await contactLink.click();
    await settleUrl(page, new RegExp(`${contactRoutes.pt}(#page-\\d+)?$`));

    const settingsBtn = page.getByRole('button', { name: 'Definições', exact: true });
    await settingsBtn.click();
    const settingsMenu = page.locator('#settings-menu.settings-menu--open');
    await expect(settingsMenu).toBeVisible();

    const enButton = settingsMenu.getByRole('group', { name: 'Idioma' }).getByRole('button', {
      name: 'EN',
      exact: true
    });
    await expect(enButton).toBeVisible();
    const enBox = await enButton.boundingBox();
    expect(enBox).not.toBeNull();
    if (enBox) {
      const isSettingsOnTop = await page.evaluate(
        ({ x, y }) => {
          const el = document.elementFromPoint(x, y);
          return el ? el.closest('#settings-menu') !== null : false;
        },
        { x: enBox.x + enBox.width / 2, y: enBox.y + enBox.height / 2 }
      );
      expect(isSettingsOnTop).toBe(true);
    }

    await enButton.click();
    await settleUrl(page, /\/en/);
  });

  test('index return link and content render cleanly without horizontal clipping or blank frames', async ({
    page
  }) => {
    await page.goto('/pt');
    await dismissCookieBannerIfVisible(page);
    await page.locator('.page-next').click();
    await expect(page.locator('website-frontoffice-layout')).not.toHaveClass(/frontoffice-layout--cover/, {
      timeout: 8000
    });
    await page.waitForTimeout(1200);

    const returnLink = page.locator('#menu.index-section a.page-subheader');
    await expect(returnLink).toBeVisible();
    await expect(returnLink).toContainText('Voltar');
    await expectElementInViewport(page, '#menu.index-section a.page-subheader');
    await expectElementInViewport(page, '#menu.index-section');

    const docOverflow = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      docScrollWidth: document.documentElement.scrollWidth
    }));
    expect(docOverflow.docScrollWidth).toBeLessThanOrEqual(docOverflow.viewportWidth + 1);

    await returnLink.click();
    await expect(page.locator('website-frontoffice-layout.frontoffice-layout--cover')).toBeVisible({
      timeout: 8000
    });
  });

  test('browser back/forward and direct page loads show the expected page', async ({ page }) => {
    const { coverRoute, chapter, contactRoutes } = PUBLIC_SITE_FIXTURES;

    await page.goto(coverRoute);
    await dismissCookieBannerIfVisible(page);
    await expect(page.locator('website-cover#cover')).toBeVisible();

    await page.goto(chapter.route);
    await expect(page.getByRole('heading', { level: 1, name: chapter.title })).toBeVisible();

    await page.goto(contactRoutes.pt);
    await expect(page.locator('.page-body:visible')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${chapter.route}(#page-\\d+)?$`));
    await expect(page.getByRole('heading', { level: 1, name: chapter.title })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${coverRoute}(#page-\\d+)?$`));
    await expect(page.locator('website-cover#cover')).toBeVisible();

    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`${chapter.route}(#page-\\d+)?$`));
    await expect(page.getByRole('heading', { level: 1, name: chapter.title })).toBeVisible();
  });

  test('chapter pages 3-4+ keep symmetric horizontal margins without touching right edge or spine', async ({
    page
  }) => {
    const { chapter } = PUBLIC_SITE_FIXTURES;
    await page.goto(chapter.route);
    await dismissCookieBannerIfVisible(page);
    await expect(page.getByRole('heading', { level: 1, name: chapter.title })).toBeVisible();

    await page.locator('.page-next').click();
    await page.waitForTimeout(900);

    const metrics = await page.evaluate(() => {
      const host = document.querySelector('website-chapter');
      if (!host) return null;
      const hostRect = host.getBoundingClientRect();
      const marginPx = parseFloat(getComputedStyle(host).getPropertyValue('--book-margin')) || 16;
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const expectedMargin = getComputedStyle(host).getPropertyValue('--book-margin').trim().endsWith('rem')
        ? marginPx * rootFontSize
        : marginPx;
      const isDesktop = window.innerWidth >= 768;
      const visibleParagraphs = [...host.querySelectorAll('p')]
        .map((p) => {
          const r = p.getBoundingClientRect();
          const cs = getComputedStyle(p);
          return {
            left: r.left - hostRect.left + parseFloat(cs.paddingLeft),
            right: r.right - hostRect.left - parseFloat(cs.paddingRight)
          };
        })
        .filter((r) => r.right > 0 && r.left < hostRect.width);
      return {
        scrollLeft: host.scrollLeft,
        scrollWidth: host.scrollWidth,
        clientWidth: host.clientWidth,
        hostWidth: hostRect.width,
        isDesktop,
        expectedMargin,
        visibleParagraphs
      };
    });

    expect(metrics).not.toBeNull();
    if (metrics) {
      expect(metrics.scrollLeft).toBeGreaterThan(0);
      expect(metrics.visibleParagraphs.length).toBeGreaterThan(0);
      for (const p of metrics.visibleParagraphs) {
        if (metrics.isDesktop) {
          const half = metrics.hostWidth / 2;
          const isLeftCol = p.left < half;
          if (isLeftCol) {
            expect(p.left).toBeGreaterThanOrEqual(metrics.expectedMargin - 2);
            expect(half - p.right).toBeGreaterThanOrEqual(metrics.expectedMargin - 2);
          } else {
            expect(p.left - half).toBeGreaterThanOrEqual(metrics.expectedMargin - 2);
            expect(metrics.hostWidth - p.right).toBeGreaterThanOrEqual(metrics.expectedMargin - 2);
          }
        } else {
          expect(p.left).toBeGreaterThanOrEqual(metrics.expectedMargin - 2);
          expect(metrics.hostWidth - p.right).toBeGreaterThanOrEqual(metrics.expectedMargin - 2);
        }
      }
    }
  });

  test('footer renders privacy policy link and navigates to privacy page', async ({ page }) => {
    const { coverRoute } = PUBLIC_SITE_FIXTURES;
    await page.goto(coverRoute);
    await dismissCookieBannerIfVisible(page);

    const privacyLink = page.locator('website-footer .footer-legal a[href="/pt/politica-de-privacidade"]');
    await expect(privacyLink).toBeVisible();
    await privacyLink.click();
    await settleUrl(page, /\/pt\/politica-de-privacidade(#page-\d+)?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Política de privacidade' })).toBeVisible();
  });
});
