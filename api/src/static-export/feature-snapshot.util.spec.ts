import { FEATURE_VARIANT_FIXTURES as fixtures } from '../mocks/feature-variant.mock';
import { useMobileSnapshotOnDesktop } from './feature-snapshot.util';

describe('useMobileSnapshotOnDesktop', () => {
  it('should show the mobile snapshot on desktop too', () => {
    const html = useMobileSnapshotOnDesktop(fixtures.featurePairHtml);

    expect(html.split(`src="${fixtures.mobileSource}"`)).toHaveLength(3);
    expect(html).not.toContain(`src="${fixtures.desktopSource}"`);
  });

  it('should leave a feature image without a mobile pair untouched', () => {
    expect(useMobileSnapshotOnDesktop(fixtures.smallFeatureHtml)).toBe(fixtures.smallFeatureHtml);
  });
});
