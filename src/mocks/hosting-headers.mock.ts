import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type {} from 'vite';

interface HostingHeaderEntry {
  readonly key: string;
  readonly value: string;
}

interface HostingHeaderRule {
  readonly regex?: string;
  readonly headers: readonly HostingHeaderEntry[];
}

interface HostingRewrite {
  readonly source: string;
  readonly destination?: string;
  readonly function?: unknown;
}

interface HostingRedirect {
  readonly source: string;
  readonly destination: string;
  readonly type: number;
}

interface HostingSite {
  readonly target: string;
  readonly public: string;
  readonly headers?: readonly HostingHeaderRule[];
  readonly rewrites?: readonly HostingRewrite[];
  readonly redirects?: readonly HostingRedirect[];
}

interface WebsiteHosting {
  readonly public: string;
  readonly rewrites: readonly HostingRewrite[];
  readonly redirects: readonly HostingRedirect[];
}

const createdDirectories: string[] = [];

function websiteSite(): HostingSite {
  const config: { readonly hosting: readonly HostingSite[] } = JSON.parse(
    readFileSync('firebase.json', 'utf8')
  );
  const site = config.hosting.find((candidate) => candidate.target === 'ibid-website');
  if (site === undefined) throw new Error('firebase.json has no ibid-website hosting entry');
  return site;
}

function hostingRules(): readonly HostingHeaderRule[] {
  return websiteSite().headers ?? [];
}

function site(): WebsiteHosting {
  const { public: folder, rewrites, redirects } = websiteSite();
  return { public: folder, rewrites: rewrites ?? [], redirects: redirects ?? [] };
}

function rewritesToPage(): readonly HostingRewrite[] {
  return site().rewrites.filter((rewrite) => rewrite.destination !== undefined);
}

function headersFor(url: string, key: string): readonly string[] {
  return hostingRules()
    .filter((rule) => rule.regex !== undefined && new RegExp(rule.regex).test(url))
    .flatMap((rule) => rule.headers)
    .filter((header) => header.key === key)
    .map((header) => header.value);
}

function urlOf(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized === 'index.html') return '/';
  if (normalized.endsWith('/index.html')) return `/${normalized.slice(0, -'/index.html'.length)}`;
  return `/${normalized}`;
}

async function writeFakeFiles(files: readonly string[]): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'website-hosting-'));
  createdDirectories.push(root);
  await Promise.all(
    files.map(async (file) => {
      const target = join(root, file);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, '');
    })
  );
  return root;
}

async function listFiles(root: string): Promise<readonly string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1).replace(/\\/g, '/'))
    .sort();
}

export const HOSTING_BUILD = {
  write: writeFakeFiles,
  list: listFiles,
  urlOf,
  headersFor,
  site,
  rewritesToPage,
  remove: async (): Promise<void> => {
    await Promise.all(
      createdDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true }))
    );
  }
};
