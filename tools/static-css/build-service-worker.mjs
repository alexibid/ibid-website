import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { writeServiceWorker } from './service-worker.mjs';

const STATIC_CSS_REPORT = 'static-css-report.json';

function stylesheetUrlsOf(bundleFiles) {
  return Object.values(bundleFiles).flat().map((file) => `/${file.path}`);
}

async function main(browserDir) {
  const { pages, bundleFiles } = JSON.parse(await readFile(join(dirname(browserDir), STATIC_CSS_REPORT), 'utf8'));
  const sampleHtml = await readFile(join(browserDir, pages[0].file), 'utf8');
  await writeServiceWorker(browserDir, stylesheetUrlsOf(bundleFiles), sampleHtml);
}

await main(process.argv[2] ?? 'dist/ibid-website/browser');
