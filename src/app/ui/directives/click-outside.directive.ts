import { Directive, ElementRef, inject, output } from '@angular/core';

@Directive({
  selector: '[websiteClickOutside]',
  host: {
    '(document:click)': 'onClick($event.target)'
  }
})
export class ClickOutsideDirective {
  private readonly elementRef = inject(ElementRef);
  public readonly websiteClickOutside = output<void>();

  public onClick(target: EventTarget | null) {
    if (target instanceof Node) {
      const clickedInside = this.elementRef.nativeElement.contains(target);
      if (!clickedInside) {
        this.websiteClickOutside.emit();
      }
    }
  }
}
