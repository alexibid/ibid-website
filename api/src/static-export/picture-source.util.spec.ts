import { ConfigService } from '../config/config.service';
import { createMockDrizzleDb } from '../mocks/drizzle-db.mock';
import { createMockFileSystem } from '../mocks/file-system.mock';
import { PICTURE_SOURCE_FIXTURES } from '../mocks/picture-source.mock';
import { CONFIG_MOCK_ENVS } from '../mocks/static-export-fixtures.mock';
import { StaticExportService } from './static-export.service';

const fixtures = PICTURE_SOURCE_FIXTURES;

async function exportPictures(): Promise<string> {
  const db = createMockDrizzleDb();
  db.seedTableRows('pages', [...fixtures.pageRows]);
  db.seedTableRows('urls', []);
  db.seedTableRows('media', []);
  const fs = createMockFileSystem(await fixtures.createMediaFiles());
  await new StaticExportService(db, fs, new ConfigService(CONFIG_MOCK_ENVS.configured)).exportAll();
  return String(fs.getFile(fixtures.pageFile));
}

function tagOf(html: string, alt: string): string {
  return html.match(/<img\b[^>]*>/g)?.find((tag) => tag.includes(`alt="${alt}"`)) ?? '';
}

function attributesOf(tag: string, names: readonly string[]): Record<string, string | undefined> {
  return Object.fromEntries(
    names.map((name) => [name, new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]]),
  );
}

describe('exported content pictures', () => {
  it('should carry their dimensions, srcset and sizes, with a preview only when opaque', async () => {
    const html = await exportPictures();
    const [photo, diagram] = [tagOf(html, 'Photo'), tagOf(html, 'Diagram')];
    const names = ['src', 'srcset', 'width', 'height'];

    expect(attributesOf(photo, names)).toEqual(fixtures.photo);
    expect(attributesOf(diagram, names)).toEqual(fixtures.diagram);
    const pageWidth = attributesOf(photo, ['sizes'])['sizes'];
    const textWidth = attributesOf(diagram, ['sizes'])['sizes'];
    expect(pageWidth).toMatch(/^\(min-width: 768px\) min\(49vw.+, min\(97vw/);
    expect(textWidth).toMatch(/^\(min-width: 768px\) calc\(.+ - 48px\), calc\(min\(97vw/);
    expect(photo).toContain('data-preview="data:image/webp;base64,');
    expect(diagram).not.toContain('data-preview');
    expect(html).toContain(fixtures.remoteTag);
  });
});
