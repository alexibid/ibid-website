import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PICTURE_PREVIEW_FIXTURES } from '../../../mocks/picture-preview.mock';
import { SafeHtmlPipe } from '../pipes/safe-html.pipe';
import { PicturePreviewsDirective } from './picture-previews.directive';

@Component({
  selector: 'website-preview-host',
  imports: [PicturePreviewsDirective, SafeHtmlPipe],
  template: '<div [innerHTML]="html() | safeHtml" [websitePicturePreviews]="html()"></div>'
})
class PreviewHostComponent {
  public readonly html = signal<string>(PICTURE_PREVIEW_FIXTURES.html);
}

describe('picture previews', () => {
  it('should paint the blurred preview behind its picture and ignore anything but a WebP data URL', async () => {
    const fixture = TestBed.createComponent(PreviewHostComponent);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;

    const styles = Array.from(root.querySelectorAll('img'), (image) => image.getAttribute('style'));

    expect(styles).toEqual([`background-image:url(${PICTURE_PREVIEW_FIXTURES.preview})`, null, null, null]);
  });

  it('should keep one blurred preview for the phone and another for the desktop', async () => {
    const fixture = TestBed.createComponent(PreviewHostComponent);
    fixture.componentInstance.html.set(PICTURE_PREVIEW_FIXTURES.artDirectedHtml);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('img')?.getAttribute('style')).toBe(
      `--picture-preview:url(${PICTURE_PREVIEW_FIXTURES.preview});` +
        `--picture-preview-wide:url(${PICTURE_PREVIEW_FIXTURES.widePreview})`
    );
  });
});
