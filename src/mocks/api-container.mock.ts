import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { vi } from 'vitest';

interface ApiContainerTool {
  readonly computeApiCodeHash: (apiRoot?: string) => string;
  readonly checkApiContainer: (options?: {
    readonly apiRoot?: string;
    readonly apiUrl?: string;
    readonly fetchFn?: (url: string) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
  }) => Promise<{ readonly ok: boolean; readonly codeHash: string }>;
}

const TOOL_PATH = resolve('apps/ibid-website/scripts/check-api-container.mjs');
const createdRoots: string[] = [];

export async function createMockApiRoot(sourceBody = 'export const v = 1;'): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'website-api-hash-'));
  createdRoots.push(root);
  await mkdir(join(root, 'src', 'mocks'), { recursive: true });
  await writeFile(join(root, 'package.json'), '{"name":"mock-api"}', 'utf8');
  await writeFile(join(root, 'tsconfig.json'), '{"compilerOptions":{}}', 'utf8');
  await writeFile(join(root, 'src', 'app.ts'), sourceBody, 'utf8');
  await writeFile(join(root, 'src', 'app.spec.ts'), 'export const ignoredSpec = true;', 'utf8');
  await writeFile(join(root, 'src', 'mocks', 'ignored.ts'), 'export const ignoredMock = true;', 'utf8');
  return root;
}

export async function removeMockApiRoots(): Promise<void> {
  await Promise.all(createdRoots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
}

export async function loadApiContainerTool(): Promise<ApiContainerTool> {
  return vi.importActual<ApiContainerTool>(TOOL_PATH);
}

export function createMockFetch(payload: { ok: boolean; status: number; body?: unknown; error?: Error }) {
  return async () => {
    if (payload.error) {
      throw payload.error;
    }
    return {
      ok: payload.ok,
      status: payload.status,
      json: async () => payload.body
    };
  };
}
