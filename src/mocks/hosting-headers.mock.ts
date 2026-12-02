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

interface HostingSite {
  readonly target: string;
  readonly headers?: readonly HostingHeaderRule[];
}

const createdDirectories: string[] = [];

function hostingRules(): readonly HostingHeaderRule[] {
  const config: { readonly hosting: readonly HostingSite[] } = JSON.parse(
    readFileSync('firebase.json', 'utf8')
  );
  return config.hosting.find((candidate) => candidate.target === 'ibid-website')?.headers ?? [];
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
  remove: async (): Promise<void> => {
    await Promise.all(
      createdDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true }))
    );
  }
};
