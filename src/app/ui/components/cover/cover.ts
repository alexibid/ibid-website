import {Component, input, ChangeDetectionStrategy } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { PicturePreviewsDirective } from '../../directives/picture-previews.directive';
import { SafeHtmlPipe } from '../../pipes/safe-html.pipe';
import { CmsPage } from '../../../domain/models/cms.interface';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-cover',
  imports: [NgTemplateOutlet, PicturePreviewsDirective, SafeHtmlPipe],
  templateUrl: './cover.html',
  host: {
    class: 'cover'
  }
})
export class Cover {
  public data = input.required<CmsPage>();
  public isBack = input<boolean>(false);
  public fullSpread = input<boolean>(false);
  public isHeading = input<boolean>(true);
}
