import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const createdRoots: string[] = [];

export function createMockApiHashTree(): string {
  const root = mkdtempSync(join(tmpdir(), 'api-code-hash-'));
  createdRoots.push(root);
  mkdirSync(join(root, 'src', 'mocks'), { recursive: true });
  writeFileSync(join(root, 'package.json'), '{"name":"ibid-website-api"}', 'utf8');
  writeFileSync(join(root, 'tsconfig.json'), '{"compilerOptions":{}}', 'utf8');
  writeFileSync(join(root, 'src', 'app.service.ts'), 'export const version = 1;', 'utf8');
  writeFileSync(join(root, 'src', 'app.service.spec.ts'), 'export const spec = 1;', 'utf8');
  writeFileSync(join(root, 'src', 'mocks', 'fixture.ts'), 'export const mock = 1;', 'utf8');
  return root;
}

export function writeMockSourceFile(root: string, relPath: string, content: string): void {
  writeFileSync(join(root, relPath), content, 'utf8');
}

export function cleanupMockApiHashTrees(): void {
  for (const root of createdRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
}
