import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SPLIT_STYLESHEETS, mountSplitStylesheetsOnPhone } from '../../../mocks/page-stylesheet.mock';
import { PageStylesheetService } from './page-stylesheet.service';

describe('split stylesheets of a built page', () => {
  it('should switch the matching files on together after all load and never leave the other one on print', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'browser' }] });
    const page = await mountSplitStylesheetsOnPhone();
    const { desktopMedia } = SPLIT_STYLESHEETS;

    TestBed.inject(PageStylesheetService).applyDeferredMedia();
    expect(page.media()).toEqual(['print', desktopMedia, 'print']);

    page.load(1);
    page.load(0);
    expect(page.media()).toEqual(['print', desktopMedia, 'print']);

    page.load(2);
    expect(page.media()).toEqual(['all', desktopMedia, 'all']);
    page.dispose();
  });
});
