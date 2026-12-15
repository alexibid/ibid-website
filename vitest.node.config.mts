import { defineConfig, mergeConfig } from 'vitest/config';
import baseConfig from '../../tools/vitest/node.config.mts';

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      globals: true,
      setupFiles: ['tools/vitest/forbid-network.ts'],
      include: [
        'apps/ibid-website/src/app/app.api-container.spec.ts',
        'apps/ibid-website/src/app/app.delivery.spec.ts',
        'apps/ibid-website/src/app/app.dev-diff.spec.ts',
        'apps/ibid-website/src/app/app.hosting.spec.ts',
        'apps/ibid-website/src/app/app.layer-boundaries.spec.ts',
        'apps/ibid-website/src/app/app.public-build.spec.ts',
        'apps/ibid-website/src/app/app.seo-check.spec.ts',
        'apps/ibid-website/src/app/ui/layouts/frontoffice-layout/frontoffice-layout-media.spec.ts',
        'apps/ibid-website/src/app/domain/utils/book-outline.utils.spec.ts',
        'apps/ibid-website/src/app/domain/utils/page-turn-timing.utils.spec.ts',
        'apps/ibid-website/src/app/domain/utils/stored-page-counts.utils.spec.ts',
        'apps/ibid-website/src/styles/fold-budget.spec.ts',
        'apps/ibid-website/src/styles/base/font-faces.spec.ts',
        'apps/ibid-website/src/styles/base/font-preloads.spec.ts',
        'apps/ibid-website/src/styles/base/image-preloads.spec.ts',
      ],
    },
  })
);
