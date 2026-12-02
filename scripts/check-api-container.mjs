import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_API_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../api');
const DEFAULT_API_URL = 'http://127.0.0.1:4510/';
const START_COMMAND = 'npx nx run ibid-website-api:docker-up';

function collectSourceFiles(apiRoot, directory, files) {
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

export function computeApiCodeHash(apiRoot = DEFAULT_API_ROOT) {
  const files = [];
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

export async function checkApiContainer({
  apiRoot = DEFAULT_API_ROOT,
  apiUrl = DEFAULT_API_URL,
  fetchFn = globalThis.fetch
} = {}) {
  const localHash = computeApiCodeHash(apiRoot);
  let response;
  try {
    response = await fetchFn(apiUrl);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `ibid-website-api is not running on http://localhost:4510 (${detail}). Run: ${START_COMMAND}`
    );
  }
  if (!response || !response.ok) {
    const status = response ? response.status : 'unknown';
    throw new Error(
      `ibid-website-api is not running on http://localhost:4510 (HTTP ${status}). Run: ${START_COMMAND}`
    );
  }
  const payload = await response.json();
  if (!payload || typeof payload.codeHash !== 'string' || payload.codeHash !== localHash) {
    throw new Error(
      `ibid-website-api is running outdated code (expected ${localHash}, got ${payload?.codeHash ?? 'none'}). Run: ${START_COMMAND}`
    );
  }
  return { ok: true, codeHash: localHash };
}

async function main() {
  try {
    const result = await checkApiContainer();
    console.log(`API container check passed (${result.codeHash.slice(0, 12)})`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
