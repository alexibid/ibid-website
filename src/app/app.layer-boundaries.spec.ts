import type { ESLint } from 'eslint';
import {
  LAYER_PROBES,
  createLayerLinter,
  errorsOfCurrentCode,
  readLintConfig,
  readScreenSources,
  ruleIdsOf,
  type LintProbe
} from '../mocks/layer-boundaries.mock';

describe('layer boundaries check', () => {
  let linter: ESLint;

  beforeAll(() => {
    linter = createLayerLinter();
  }, 60000);

  async function expectRule(probes: readonly LintProbe[], rule: string, reported: boolean): Promise<void> {
    for (const probe of probes) {
      expect({ probe, reported: (await ruleIdsOf(linter, probe)).includes(rule) }).toEqual({ probe, reported });
    }
  }

  it('should fail when the domain code imports a framework or any other layer', async () => {
    await expectRule(LAYER_PROBES.domainViolations, LAYER_PROBES.importRule, true);
    await expectRule(LAYER_PROBES.domainAllowed, LAYER_PROBES.importRule, false);
  });

  it('should fail when the application or technical services code imports a screen, route building included', async () => {
    await expectRule(LAYER_PROBES.innerLayerViolations, LAYER_PROBES.importRule, true);
  });

  it('should fail when a screen imports a technical service or the content source', async () => {
    await expectRule(LAYER_PROBES.screenViolations, LAYER_PROBES.importRule, true);
    await expectRule(LAYER_PROBES.screenAllowed, LAYER_PROBES.importRule, false);
  });

  it('should fail when application state imports a facade', async () => {
    await expectRule(LAYER_PROBES.stateViolations, LAYER_PROBES.importRule, true);
    await expectRule(LAYER_PROBES.stateAllowed, LAYER_PROBES.importRule, false);
  });

  it('should fail when application code reads the browser globals instead of the port', async () => {
    await expectRule(LAYER_PROBES.applicationBrowserReads, LAYER_PROBES.globalsRule, true);
    await expectRule(LAYER_PROBES.applicationBrowserAllowed, LAYER_PROBES.globalsRule, false);
  });

  it('should fail when a screen reads window, matchMedia or document.fonts directly', async () => {
    const globalProbes = LAYER_PROBES.screenBrowserReads.slice(0, 2);
    const fontsProbe = LAYER_PROBES.screenBrowserReads.slice(2);

    await expectRule(globalProbes, LAYER_PROBES.globalsRule, true);
    await expectRule(fontsProbe, LAYER_PROBES.syntaxRule, true);
    await expectRule(LAYER_PROBES.screenBrowserAllowed, LAYER_PROBES.globalsRule, false);
  });

  it('should fail when one entry point of the application layer imports another', async () => {
    await expectRule(LAYER_PROBES.facadeViolations, LAYER_PROBES.importRule, true);
    await expectRule(LAYER_PROBES.facadeAllowed, LAYER_PROBES.importRule, false);
  });

  it('should fail when a screen writes the book state directly instead of asking its owner', async () => {
    await expectRule(LAYER_PROBES.stateWrites, LAYER_PROBES.syntaxRule, true);
  });

  it('should pass when a screen only reads the book state or asks its owner to change it', async () => {
    await expectRule(LAYER_PROBES.stateReads, LAYER_PROBES.syntaxRule, false);
  });

  it('should apply the accessibility checks to every page template, not only the contact page', async () => {
    const reported = await Promise.all(LAYER_PROBES.templates.map((probe) => ruleIdsOf(linter, probe)));

    expect(reported.flat()).toEqual(expect.arrayContaining([...LAYER_PROBES.templateRules]));
    expect(reported.every((rules) => rules.some((rule) => LAYER_PROBES.templateRules.some((name) => name === rule)))).toBe(
      true
    );
  });

  it('should pass on the current code and no longer name folders that do not exist', async () => {
    const config = await readLintConfig();

    expect(await errorsOfCurrentCode(linter)).toEqual([]);
    LAYER_PROBES.removedConfigNames.forEach((name) => expect(config).not.toContain(name));
    expect(config).not.toContain(LAYER_PROBES.exceptionListName);
  }, 60000);

  it('should keep every screen, screen helper and translation helper away from technical services', async () => {
    const screens = await readScreenSources();
    const modules = LAYER_PROBES.technicalServiceModules.join('|');
    const technicalImport = new RegExp(`from '[^']*/(${modules})'`);

    expect([...screens].filter(([, source]) => technicalImport.test(source)).map(([file]) => file)).toEqual([]);
  });

  it('should keep the cover and chapter screens from reaching the content source directly', async () => {
    const screens = await readScreenSources();

    for (const screen of LAYER_PROBES.coverAndChapterScreens) {
      const source = screens.get(screen) ?? '';
      expect(source).not.toBe('');
      LAYER_PROBES.contentSourceNames.forEach((name) => expect({ screen, name, found: source.includes(name) }).toEqual({
        screen,
        name,
        found: false
      }));
    }
  });
});
