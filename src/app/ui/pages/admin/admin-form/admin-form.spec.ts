import { ComponentFixture, TestBed } from '@angular/core/testing';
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

function queryElement(root: ParentNode, selector: string): HTMLElement {
  const el = root.querySelector(selector);
  if (!(el instanceof HTMLElement)) {
    throw new Error(`Expected HTMLElement for ${selector}`);
  }
  return el;
}

describe('AdminForm', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function renderForm(): ComponentFixture<AdminForm> {
    TestBed.configureTestingModule({
      imports: [AdminForm],
      providers: [
        provideRouter([]),
        { provide: ADMIN_CONTENT_REPOSITORY, useValue: createMockAdminRepository() },
        { provide: RoutingService, useValue: { refreshRoutes: vi.fn().mockResolvedValue(undefined) } }
      ]
    });
    return TestBed.createComponent(AdminForm);
  }

  it('should close the image window with Escape, with its close button and with a click outside it', async () => {
    const fixture = renderForm();
    const root: HTMLElement = fixture.nativeElement;
    await fixture.whenStable();
    const editor = await vi.waitFor(() => queryElement(root, '.ql-editor'));
    const image = document.createElement('img');
    editor.appendChild(image);
    const isOpen = (): boolean => root.querySelector('.image-modal') !== null;
    const openImageWindow = async (): Promise<void> => {
      image.click();
      await fixture.whenStable();
      expect(isOpen()).toBe(true);
    };
    const closeBy = async (action: () => void): Promise<boolean> => {
      action();
      await fixture.whenStable();
      return isOpen();
    };

    await openImageWindow();
    expect(await closeBy(() => queryElement(root, '#image-alt').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    ))).toBe(false);

    await openImageWindow();
    expect(await closeBy(() => queryElement(root, '.image-modal__close').click())).toBe(false);

    await openImageWindow();
    expect(await closeBy(() => queryElement(root, '.image-modal').click())).toBe(true);
    expect(await closeBy(() => queryElement(root, '.modal-backdrop').click())).toBe(false);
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
