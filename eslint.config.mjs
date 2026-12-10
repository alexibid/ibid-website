import nx from '@nx/eslint-plugin';
import baseConfig from '../../eslint.config.mjs';

const FRAMEWORK_IMPORTS = {
  group: ['@angular/**', '@ngrx/**', 'rxjs', 'rxjs/**', 'firebase', 'firebase/**'],
  message: 'The domain layer stays framework-free.'
};

const OUTER_LAYER_IMPORTS = {
  group: [
    '**/application/**',
    '**/infrastructure/**',
    '**/ui/**',
    '**/app.routes*',
    '**/app.config*'
  ],
  message: 'The domain layer never imports another layer.'
};

const SCREEN_IMPORTS = {
  group: ['**/ui/**', '**/app.routes*', '**/app.config*'],
  message: 'Application and infrastructure code never import screens or route building.'
};

const SIBLING_FACADE_IMPORTS = {
  group: ['**/*.facade', '**/facades/**'],
  message: 'A facade never imports another facade.'
};

const TECHNICAL_SERVICE_IMPORTS = {
  regex: '/infrastructure/(?!services/(book-layout-measure|text-lines)$)',
  message: 'Screens reach technical services and the content source only through application facades.'
};

const CONTENT_SOURCE_IMPORTS = {
  group: ['**/content/**', '**/public/**', '**/*.json'],
  message: 'Screens never read the content source directly.'
};

const STATE_IMPORTS = {
  group: ['**/infrastructure/**', '**/application/state/**'],
  message: 'Exit UI must communicate exclusively through application facades and directives.'
};

const BOOK_STATE_HOLDERS = '/^(bookService|bookFacade|book)$/';

const BOOK_STATE_WRITE_MESSAGE =
  'Screens read the book state and change it only by asking its owner (a BookService or BookFacade method).';

const BOOK_STATE_WRITES = [
  {
    selector: `CallExpression[callee.property.name=/^(set|update)$/][callee.object.object.property.name=${BOOK_STATE_HOLDERS}]`,
    message: BOOK_STATE_WRITE_MESSAGE
  },
  {
    selector: `CallExpression[callee.property.name=/^(set|update)$/][callee.object.object.name=${BOOK_STATE_HOLDERS}]`,
    message: BOOK_STATE_WRITE_MESSAGE
  }
];

const restrictImports = (...patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

export default [
  {
    ignores: [
      '**/api/**',
      'api/**',
      '**/functions/**',
      'functions/**',
      '**/dist/**',
      '**/out-tsc/**',
      '**/test-results/**'
    ]
  },
  ...nx.configs['flat/angular'],
  ...nx.configs['flat/angular-template'],
  ...baseConfig,
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'website', style: 'kebab-case' }
      ],
      '@angular-eslint/prefer-inject': 'warn',
      '@angular-eslint/no-output-native': 'off',
      '@angular-eslint/no-empty-lifecycle-method': 'off'
    }
  },
  {
    files: ['src/app/domain/**/*.ts'],
    rules: restrictImports(FRAMEWORK_IMPORTS, OUTER_LAYER_IMPORTS)
  },
  {
    files: ['src/app/application/**/*.ts', 'src/app/infrastructure/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: restrictImports(SCREEN_IMPORTS)
  },
  {
    files: ['src/app/application/facades/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: restrictImports(SCREEN_IMPORTS, SIBLING_FACADE_IMPORTS)
  },
  {
    files: ['src/app/ui/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      ...restrictImports(TECHNICAL_SERVICE_IMPORTS, CONTENT_SOURCE_IMPORTS),
      'no-restricted-syntax': ['error', ...BOOK_STATE_WRITES]
    }
  },
  {
    files: ['src/app/ui/pages/exit/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: restrictImports(CONTENT_SOURCE_IMPORTS, STATE_IMPORTS)
  },
  {
    files: ['**/*.html'],
    rules: {
      '@angular-eslint/template/click-events-have-key-events': 'error',
      '@angular-eslint/template/interactive-supports-focus': 'error',
      '@angular-eslint/template/label-has-associated-control': 'error',
      '@angular-eslint/template/alt-text': 'error'
    }
  }
];
