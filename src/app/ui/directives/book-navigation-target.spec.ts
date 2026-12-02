import { EDITABLE_ROLE_FIXTURES } from '../../../mocks/book-navigation-target.mock';
import { isEditableNavigationTarget } from './book-navigation-target';

describe('isEditableNavigationTarget', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each(EDITABLE_ROLE_FIXTURES.roles)('should treat an element with role %s as editable', (role) => {
    const widget = document.createElement('div');
    widget.setAttribute('role', role);
    const inner = document.createElement('span');
    widget.appendChild(inner);
    document.body.appendChild(widget);

    expect(isEditableNavigationTarget(widget)).toBe(true);
    expect(isEditableNavigationTarget(inner)).toBe(true);
  });

  it('should not treat plain content as editable', () => {
    document.body.innerHTML = EDITABLE_ROLE_FIXTURES.plainHtml;

    expect(isEditableNavigationTarget(document.body.querySelector('span'))).toBe(false);
  });
});
