import { isPlatformBrowser } from '@angular/common';
import { Directive, ElementRef, PLATFORM_ID, effect, inject, input } from '@angular/core';
import { showPicturePreviews } from './picture-previews';

@Directive({
  selector: '[websitePicturePreviews]'
})
export class PicturePreviewsDirective {
  public readonly websitePicturePreviews = input.required<string>();

  private readonly element: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  constructor() {
    effect(() => {
      const html = this.websitePicturePreviews();
      if (this.isBrowser) {
        showPicturePreviews(this.element, html);
      }
    });
  }
}
