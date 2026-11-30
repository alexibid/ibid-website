import {
  PUBLIC_BUNDLE_FIXTURES,
  type PublicBuild,
  type PublishedFile,
  loadPublicBundleTool,
  readBuildConfigurations,
  readTarget
} from '../mocks/public-bundle.mock';

const fixtures = PUBLIC_BUNDLE_FIXTURES;

function withFiles(...files: readonly PublishedFile[]): PublicBuild {
  return { ...fixtures.cleanBuild, files: [...fixtures.cleanBuild.files, ...files] };
}

function replacedSources(configuration: string): readonly string[] {
  const replacements = readBuildConfigurations()[configuration]?.fileReplacements ?? [];
  return replacements.map((replacement) => replacement.replace.split('/').pop() ?? '');
}

describe('public build configurations', () => {
  it('should swap the admin routes and the editor providers in only on the local development and e2e builds', () => {
    const configurations = Object.keys(readBuildConfigurations());

    for (const configuration of configurations) {
      const swapsAdmin = fixtures.adminFileSources.some((source) => replacedSources(configuration).includes(source));
      const isLocalOnly = fixtures.localOnlyConfigurations.some((name) => name === configuration);
      expect({ configuration, swapsAdmin }).toEqual({ configuration, swapsAdmin: isLocalOnly });
    }
    for (const configuration of fixtures.localOnlyConfigurations) {
      expect(replacedSources(configuration)).toEqual(expect.arrayContaining([...fixtures.adminFileSources]));
    }
  });

  it('should build and publish the production configuration and check its bundle before anything else runs', () => {
    const build = readTarget('build');
    const options = build['options'];
    const commands = typeof options === 'object' && options !== null && 'commands' in options ? options.commands : [];

    expect(readTarget('build-app')['defaultConfiguration']).toBe('production');
    expect(build['dependsOn']).toEqual(['build-app']);
    expect(Array.isArray(commands) ? commands[0] : undefined).toBe(fixtures.guardCommand);
    expect(readTarget('publish')['dependsOn']).toEqual(['build']);
  });
});

describe('public bundle check', () => {
  it('should pass a public build that keeps only the contact endpoint', async () => {
    const { findPublicBundleViolations } = await loadPublicBundleTool();

    expect(findPublicBundleViolations(fixtures.cleanBuild)).toEqual([]);
    expect(findPublicBundleViolations(withFiles(fixtures.unrelatedAdminWord))).toEqual([]);
  });

  it('should fail on write endpoints, editor tokens, the HTTP client, admin screens and editor styles', async () => {
    const { findPublicBundleViolations } = await loadPublicBundleTool();

    for (const leak of Object.values(fixtures.leaks)) {
      const violations = findPublicBundleViolations(withFiles(leak));
      expect(violations.length).toBeGreaterThan(0);
      expect(violations.every((violation) => violation.includes(leak.path))).toBe(true);
    }
  });

  it('should fail when editor packages are bundled, admin routes are prerendered or the contact endpoint is missing', async () => {
    const { findPublicBundleViolations } = await loadPublicBundleTool();
    const withoutContact = { ...fixtures.cleanBuild, files: fixtures.cleanBuild.files.slice(1) };

    expect(findPublicBundleViolations({ ...fixtures.cleanBuild, licenses: fixtures.editorLicenses })).toHaveLength(2);
    expect(findPublicBundleViolations({ ...fixtures.cleanBuild, routesJson: fixtures.adminRoutesJson })).toHaveLength(2);
    expect(findPublicBundleViolations(withoutContact)).toEqual([expect.stringContaining('/api/v1/contact')]);
  });
});
