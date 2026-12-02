import { computeApiCodeHash, readCodeHash, writeCodeHash } from './code-hash';
import {
  cleanupMockApiHashTrees,
  createMockApiHashTree,
  writeMockSourceFile
} from '../mocks/code-hash.mock';

describe('code-hash', () => {
  afterEach(() => {
    cleanupMockApiHashTrees();
  });

  it('should compute a deterministic hash ignoring specs and mocks, persist it, and change when source code changes', () => {
    const root = createMockApiHashTree();
    const initialHash = computeApiCodeHash(root);

    writeMockSourceFile(root, 'src/app.service.spec.ts', 'export const spec = 2;');
    writeMockSourceFile(root, 'src/mocks/fixture.ts', 'export const mock = 2;');
    expect(computeApiCodeHash(root)).toBe(initialHash);

    const writtenHash = writeCodeHash(root);
    expect(writtenHash).toBe(initialHash);
    expect(readCodeHash(root)).toBe(initialHash);

    writeMockSourceFile(root, 'src/app.service.ts', 'export const version = 2;');
    expect(computeApiCodeHash(root)).not.toBe(initialHash);
  });
});
