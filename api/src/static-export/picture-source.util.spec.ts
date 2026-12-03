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
  const names = ['src', 'srcset', 'width', 'height'];

  it('should give each feature picture only the files of its own device, without 4x', async () => {
    const html = await exportPictures();

    expect(attributesOf(tagOf(html, 'Cover'), names)).toEqual(fixtures.desktopFeature);
    expect(attributesOf(tagOf(html, 'Cover phone'), names)).toEqual(fixtures.mobileFeature);
    expect(html).not.toContain('-4x');
  });

  it('should serve gallery pictures per device inside a picture, captioned outside of it', async () => {
    const html = await exportPictures();
    const gallery = tagOf(html, 'Photo');

    expect(attributesOf(gallery, ['src', 'srcset'])).toEqual({
      src: fixtures.gallery.src,
      srcset: fixtures.gallery.srcset,
    });
    expect(html).toContain(`<picture>${fixtures.gallery.desktopSource}<img`);
    expect(html).toMatch(/<figure class="cms-figure"><picture>.*<\/picture><figcaption/);
    expect(html).toContain(fixtures.gallery.caption);
  });

  it('should leave pictures without device files and remote pictures untouched, with a preview only when opaque', async () => {
    const html = await exportPictures();
    const diagram = attributesOf(tagOf(html, 'Diagram'), names);

    expect(diagram['src']).toBe(fixtures.diagram.src);
    expect(diagram['srcset']).toBeUndefined();
    expect(html).not.toContain('data-preview="data:image/webp;base64,V0lERQ');
    expect(tagOf(html, 'Cover')).toContain('data-preview="data:image/webp;base64,');
    expect(html).toContain(fixtures.remoteTag);
  });
});
