import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const HASH_FILENAME = 'code-hash.txt';

function collectSourceFiles(apiRoot: string, directory: string, files: string[]): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);
    const relPath = relative(apiRoot, fullPath).split(sep).join('/');
    if (entry.isDirectory()) {
      if (relPath === 'src/mocks' || relPath.startsWith('src/mocks/')) {
        continue;
      }
      collectSourceFiles(apiRoot, fullPath, files);
      continue;
    }
    if (entry.isFile() && !relPath.endsWith('.spec.ts')) {
      files.push(relPath);
    }
  }
}

export function computeApiCodeHash(apiRoot: string): string {
  const files: string[] = [];
  for (const rootFile of ['package.json', 'tsconfig.json']) {
    if (existsSync(join(apiRoot, rootFile))) {
      files.push(rootFile);
    }
  }
  const srcDir = join(apiRoot, 'src');
  if (existsSync(srcDir)) {
    collectSourceFiles(apiRoot, srcDir, files);
  }
  files.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const hash = createHash('sha256');
  for (const relPath of files) {
    hash.update(relPath);
    hash.update('\0');
    hash.update(readFileSync(join(apiRoot, relPath)));
    hash.update('\0');
  }
  return hash.digest('hex');
}

export function writeCodeHash(apiRoot: string): string {
  const hash = computeApiCodeHash(apiRoot);
  const distDir = join(apiRoot, 'dist');
  mkdirSync(distDir, { recursive: true });
  writeFileSync(join(distDir, HASH_FILENAME), hash, 'utf8');
  return hash;
}

export function readCodeHash(apiRoot: string): string {
  const hashPath = join(apiRoot, 'dist', HASH_FILENAME);
  if (existsSync(hashPath)) {
    return readFileSync(hashPath, 'utf8').trim();
  }
  return computeApiCodeHash(apiRoot);
}
