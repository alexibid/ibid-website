import { readFile, readdir } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { ESLint } from 'eslint';

export interface LintProbe {
  readonly file: string;
  readonly source: string;
}

const APP_ROOT = resolve('apps/ibid-website');
const UI_ROOT = join(APP_ROOT, 'src/app/ui');
const IMPORT_RULE = 'no-restricted-imports';
const SYNTAX_RULE = 'no-restricted-syntax';

const importOf = (path: string): string => `import { probe } from '${path}';\nexport const used = probe;\n`;

const probesOf = (file: string, paths: readonly string[]): readonly LintProbe[] =>
  paths.map((path) => ({ file, source: importOf(path) }));

const screenInComponent = (body: string): string =>
  `export class Probe {\n  run(): void {\n    ${body}\n  }\n}\n`;

export const LAYER_PROBES = {
  importRule: IMPORT_RULE,
  syntaxRule: SYNTAX_RULE,
  domainViolations: probesOf('src/app/domain/models/probe.ts', [
    '@angular/core',
    'rxjs',
    '../../application/facades/book.facade',
    '../../infrastructure/services/i18n.service',
    '../../ui/pages/home/home'
  ]),
  domainAllowed: probesOf('src/app/domain/models/probe.ts', ['./page-type.enum']),
  innerLayerViolations: [
    ...probesOf('src/app/application/state/probe.ts', ['../../ui/pages/home/home', '../../app.routes', '../../app.config']),
    ...probesOf('src/app/infrastructure/services/probe.ts', [
      '../../ui/pages/home/home',
      '../../app.routes',
      '../../app.config'
    ])
  ],
  screenViolations: [
    ...probesOf('src/app/ui/pages/home/probe.ts', [
      '../../../infrastructure/services/i18n.service',
      '../../../infrastructure/tokens/content-repository.token',
      '../../../infrastructure/repositories/static-html-content.repository',
      '../../../../content/content.snapshot.json'
    ]),
    ...probesOf('src/app/ui/pages/exit/probe.ts', [
      '../../../infrastructure/services/i18n.service',
      '../../../application/state/book.service',
      '../../../../content/content.snapshot.json'
    ])
  ],
  screenAllowed: probesOf('src/app/ui/pages/home/probe.ts', [
    '../../../infrastructure/services/book-layout-measure',
    '../../../application/facades/book.facade'
  ]),
  facadeViolations: probesOf('src/app/application/facades/admin.facade.ts', ['./book.facade', '../../ui/pages/home/home']),
  facadeAllowed: probesOf('src/app/application/facades/admin.facade.ts', ['../state/state.service']),
  stateWrites: [
    { file: 'src/app/ui/pages/home/probe.ts', source: screenInComponent('this.bookService.isFlipping.set(true);') },
    { file: 'src/app/ui/pages/home/probe.ts', source: screenInComponent('this.bookService.currentChapterPage.update((page) => page + 1);') },
    { file: 'src/app/ui/pages/home/probe.ts', source: screenInComponent('this.book.sections.set([]);') },
    { file: 'src/app/ui/pages/home/probe.ts', source: screenInComponent("bookService.activeChapterSlug.set('x');") }
  ],
  stateReads: [
    { file: 'src/app/ui/pages/home/probe.ts', source: screenInComponent('this.bookService.isFlipping();') },
    { file: 'src/app/ui/pages/home/probe.ts', source: screenInComponent('this.bookService.setCurrentPage(2);') },
    { file: 'src/app/ui/pages/home/probe.spec.ts', source: screenInComponent('this.bookService.isFlipping.set(true);') }
  ],
  templates: [
    { file: 'src/app/ui/pages/home/probe.html', source: '<div (click)="go()"></div>' },
    { file: 'src/app/ui/components/layout/header/probe.html', source: '<label>x</label>' },
    { file: 'src/app/ui/pages/chapter/probe.html', source: '<img src="a.webp">' }
  ],
  templateRules: [
    '@angular-eslint/template/click-events-have-key-events',
    '@angular-eslint/template/interactive-supports-focus',
    '@angular-eslint/template/label-has-associated-control',
    '@angular-eslint/template/alt-text'
  ],
  technicalServiceModules: [
    'i18n.service',
    'routing.service',
    'ui-error.service',
    'text-size.service',
    'page-stylesheet.service',
    'page-numbers.service'
  ],
  contentSourceNames: ['CONTENT_READ_REPOSITORY', 'content-repository.token', 'RoutingService'],
  coverAndChapterScreens: ['pages/home/home.ts', 'pages/chapter/chapter.ts'],
  removedConfigNames: ['src/app/domains', 'pocketbase']
} as const;

export function createLayerLinter(): ESLint {
  return new ESLint({ cwd: APP_ROOT });
}

export async function ruleIdsOf(linter: ESLint, probe: LintProbe): Promise<readonly string[]> {
  const [result] = await linter.lintText(probe.source, { filePath: join(APP_ROOT, probe.file) });
  return result.messages.map((message) => message.ruleId ?? '');
}

export async function errorsOfCurrentCode(linter: ESLint): Promise<readonly string[]> {
  const results = await linter.lintFiles(['src/app/**/*.ts', 'src/app/**/*.html']);
  return results.flatMap((result) =>
    result.messages
      .filter((message) => message.severity === 2)
      .map((message) => `${relative(APP_ROOT, result.filePath)}: ${message.ruleId}`)
  );
}

export function readLintConfig(): Promise<string> {
  return readFile(join(APP_ROOT, 'eslint.config.mjs'), 'utf8');
}

export async function readScreenSources(): Promise<ReadonlyMap<string, string>> {
  const entries = await readdir(UI_ROOT, { recursive: true });
  const screens = entries.filter((entry) => entry.endsWith('.ts') && !entry.endsWith('.spec.ts'));
  const sources = await Promise.all(screens.map((entry) => readFile(join(UI_ROOT, entry), 'utf8')));
  return new Map(screens.map((entry, index) => [entry, sources[index]]));
}
