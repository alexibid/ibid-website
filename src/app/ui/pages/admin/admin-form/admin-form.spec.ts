import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AdminForm } from './admin-form';
import { CmsPagePayload } from '../../../../domain/models/cms.interface';
import { ADMIN_CONTENT_REPOSITORY } from '../../../../infrastructure/tokens/admin-content-repository.token';
import { RoutingService } from '../../../../infrastructure/services/routing.service';
import { ADMIN_DRAFT_FIXTURES, createMockAdminRepository } from '../../../../../mocks/admin.mock';

function querySelect(root: unknown, selector: string): HTMLSelectElement {
  if (!(root instanceof HTMLElement)) {
    throw new Error('Expected HTMLElement root');
  }
  const el = root.querySelector(selector);
  if (!(el instanceof HTMLSelectElement)) {
    throw new Error(`Expected HTMLSelectElement for ${selector}`);
  }
  return el;
}

describe('AdminForm', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should save new and edited pages with draft status when draft is selected', async () => {
    const mockRepo = createMockAdminRepository();
    TestBed.configureTestingModule({
      imports: [AdminForm],
      providers: [
        provideRouter([]),
        { provide: ADMIN_CONTENT_REPOSITORY, useValue: mockRepo },
        { provide: RoutingService, useValue: { refreshRoutes: vi.fn().mockResolvedValue(undefined) } }
      ]
    });

    const fixture = TestBed.createComponent(AdminForm);
    const saved: CmsPagePayload[] = [];
    fixture.componentInstance.save.subscribe((payload) => saved.push(payload));
    await fixture.whenStable();
    fixture.detectChanges();

    const statusSelect = querySelect(fixture.nativeElement, '#status');
    statusSelect.value = 'draft';
    statusSelect.dispatchEvent(new Event('change'));
    fixture.componentInstance.form.patchValue({
      title: 'Draft Chapter',
      content: '<p>Draft body</p>'
    });
    fixture.detectChanges();

    await fixture.componentInstance.onSubmit();
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('draft');

    const editFixture = TestBed.createComponent(AdminForm);
    const editSaved: CmsPagePayload[] = [];
    editFixture.componentInstance.save.subscribe((payload) => editSaved.push(payload));
    editFixture.componentRef.setInput('initialData', ADMIN_DRAFT_FIXTURES.draftChapterPt);
    await editFixture.whenStable();
    editFixture.detectChanges();

    const editStatusSelect = querySelect(editFixture.nativeElement, '#status');
    expect(editStatusSelect.value).toBe('draft');
    await editFixture.componentInstance.onSubmit();
    expect(editSaved).toHaveLength(1);
    expect(editSaved[0].status).toBe('draft');
  });
});
