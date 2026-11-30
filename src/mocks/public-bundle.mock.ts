import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { vi } from 'vitest';

export interface PublishedFile {
  readonly path: string;
  readonly content: string;
}

export interface PublicBuild {
  readonly files: readonly PublishedFile[];
  readonly licenses: string;
  readonly routesJson: string;
}

export interface PublicBundleTool {
  readonly findPublicBundleViolations: (build: PublicBuild) => readonly string[];
}

interface CodeMarker {
  readonly marker: string;
  readonly reason: string;
}

interface PublicBundleRules {
  readonly forbiddenPathSegments: readonly string[];
  readonly forbiddenCodeMarkers: readonly CodeMarker[];
  readonly requiredCodeMarkers: readonly CodeMarker[];
  readonly forbiddenPackages: readonly string[];
}

interface PublicBundleChecker {
  readonly findPublicBundleViolations: (build: PublicBuild, rules: PublicBundleRules) => readonly string[];
}

interface PublicBundleConfig {
  readonly default: PublicBundleRules;
}

const PUBLIC_BUNDLE_CHECKER = 'tools/public-bundle/check-public-bundle.mjs';
const PUBLIC_BUNDLE_CONFIG = 'tools/projects/ibid-website/public-bundle/public-bundle.config.mjs';

export interface FileReplacement {
  readonly replace: string;
  readonly with: string;
}

export interface BuildConfiguration {
  readonly fileReplacements?: readonly FileReplacement[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function recordAt(value: unknown, key: string): Record<string, unknown> {
  const child = isRecord(value) ? value[key] : undefined;
  if (!isRecord(child)) {
    throw new Error(`Missing "${key}" in project.json`);
  }
  return child;
}

function isFileReplacement(value: unknown): value is FileReplacement {
  return isRecord(value) && typeof value['replace'] === 'string' && typeof value['with'] === 'string';
}

function toConfiguration(value: unknown): BuildConfiguration {
  const replacements = isRecord(value) ? value['fileReplacements'] : undefined;
  return Array.isArray(replacements) ? { fileReplacements: replacements.filter(isFileReplacement) } : {};
}

export async function loadPublicBundleTool(): Promise<PublicBundleTool> {
  const checker = await vi.importActual<PublicBundleChecker>(resolve(PUBLIC_BUNDLE_CHECKER));
  const { default: rules } = await vi.importActual<PublicBundleConfig>(resolve(PUBLIC_BUNDLE_CONFIG));
  return { findPublicBundleViolations: (build) => checker.findPublicBundleViolations(build, rules) };
}

export function readProject(): Record<string, unknown> {
  const project: unknown = JSON.parse(readFileSync(resolve('apps/ibid-website/project.json'), 'utf8'));
  if (!isRecord(project)) {
    throw new Error('project.json is not an object');
  }
  return project;
}

export function readTarget(name: string): Record<string, unknown> {
  return recordAt(recordAt(readProject(), 'targets'), name);
}

export function readBuildConfigurations(): Readonly<Record<string, BuildConfiguration>> {
  const configurations = recordAt(readTarget('build-app'), 'configurations');
  return Object.fromEntries(Object.entries(configurations).map(([name, value]) => [name, toConfiguration(value)]));
}

const CLEAN_MAIN = 'const CONTACT_ENDPOINT="/api/v1/contact";fetch(CONTACT_ENDPOINT,{method:"POST"})';

export const PUBLIC_BUNDLE_FIXTURES = {
  adminFileSources: ['app.routes.ts', 'app.routes.server.ts', 'app.content.providers.ts'],
  localOnlyConfigurations: ['development', 'e2e'],
  guardCommand: `node ${PUBLIC_BUNDLE_CHECKER} ${PUBLIC_BUNDLE_CONFIG} dist/ibid-website`,
  cleanBuild: {
    files: [
      { path: 'main-ABCDEFGH.js', content: CLEAN_MAIN },
      { path: 'layout.css', content: '.book{display:grid}' },
      { path: 'pt/index.html', content: '' }
    ],
    licenses: 'Package: rxjs\nPackage: @angular/core\n',
    routesJson: JSON.stringify({ routes: { '/': {}, '/pt': {}, '/en/contacts': {} } })
  },
  leaks: {
    writeEndpoint: { path: 'main-ABCDEFGH.js', content: 'post("/api/v1/pages",page)' },
    mediaEndpoint: { path: 'chunk-ABCDEFGH.js', content: 'post("/api/v1/media",form)' },
    adminToken: { path: 'main-ABCDEFGH.js', content: 'new InjectionToken("ADMIN_CONTENT_REPOSITORY")' },
    httpClient: { path: 'chunk-HTTPHTTP.js', content: 'xsrfCookieName="XSRF-TOKEN";reportDownloadProgress=!1' },
    adminScreen: { path: 'chunk-ADMINADM.js', content: 'selectors:[["website-admin-list"]]' },
    editorStyles: { path: 'styles.css', content: '.ql-editor{min-height:8rem}' },
    adminPage: { path: 'admin/index.html', content: '' }
  },
  editorLicenses: 'Package: rxjs\nPackage: ngx-quill\nPackage: quill\n',
  adminRoutesJson: JSON.stringify({ routes: { '/pt': {}, '/admin': {}, '/admin/pt': {} } }),
  unrelatedAdminWord: { path: 'pt/administration-notes.html', content: 'administration' }
} as const;
