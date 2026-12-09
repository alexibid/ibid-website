import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClickOutsideDirective } from './click-outside.directive';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ClickOutsideDirective],
  template: `
    <div (websiteClickOutside)="onOutside()">
      <button type="button" data-testid="inside">Inside</button>
    </div>
    <button type="button" data-testid="outside">Outside</button>
  `
})
class ClickOutsideHost {
  public readonly outsideClicks = signal(0);

  protected onOutside(): void {
    this.outsideClicks.update((count) => count + 1);
  }
}

function queryButton(fixture: ComponentFixture<ClickOutsideHost>, testId: string): HTMLButtonElement {
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new Error('Expected HTMLElement host');
  }
  const el = root.querySelector(`[data-testid="${testId}"]`);
  if (!(el instanceof HTMLButtonElement)) {
    throw new Error(`Button not found: ${testId}`);
  }
  return el;
}

describe('ClickOutsideDirective', () => {
  let fixture: ComponentFixture<ClickOutsideHost>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClickOutsideHost]
    }).compileComponents();
    fixture = TestBed.createComponent(ClickOutsideHost);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should emit websiteClickOutside when clicking outside the host element and ignore clicks inside', () => {
    queryButton(fixture, 'inside').click();
    expect(fixture.componentInstance.outsideClicks()).toBe(0);

    queryButton(fixture, 'outside').click();
    expect(fixture.componentInstance.outsideClicks()).toBe(1);
  });
});
