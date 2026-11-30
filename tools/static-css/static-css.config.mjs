const KB = 1024;

export default {
  sharedBundle: 'layout',
  pageBundles: [
    { marker: '<website-home', bundle: 'home' },
    { marker: '<website-exit', bundle: 'exit' }
  ],
  media: { mobile: '(max-width: 767.98px)', desktop: '(min-width: 768px)' },
  viewports: [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'desktop', width: 1440, height: 940 }
  ],
  manifestId: 'website-stylesheets',
  budgets: {
    foldBrotli: 14 * KB,
    cssMobile: 10 * KB,
    cssDesktop: 50 * KB,
    criticalPath: 170 * KB
  }
};
