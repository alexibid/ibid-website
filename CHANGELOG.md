## 1.3.5 (2026-12-18)

### 🐛 Bug Fixes

- **ibid-website:** load 3x images on desktop while keeping mobile srcset (b4cd7e2)

## 1.3.4 (2026-12-16)

### 🐛 Bug Fixes

- **ibid-website:** refine mobile layout, margins, bookmark nav, and device e2e coverage (40b6dd4)

## 1.3.3 (2026-12-15)

### 🐛 Bug Fixes

- **ibid-website:** restore reduced-motion cascade in exit styles (65d2afd)
- **ibid-website:** trim exit mobile css and fix admin spec providers (9da9447)
- **ibid-website:** keep the original font sizes outside the iPhone SE (a8061ea)
- **ibid-website:** fit the contact form on one page on every device (5b63ca4)

## 0.9.3 (2026-12-14)

### 🐛 Bug Fixes

- **ibid-website:** use a free port for e2e tests (52a1ede)

## 0.1.4 (2026-12-14)

### 🐛 Bug Fixes

- **ibid-website:** run the e2e server on a free port (c93b086)

## 0.1.3 (2026-12-13)

### 🐛 Bug Fixes

- **ibid-website:** fix e2e journeys and listen on ipv4 in the e2e server (2898507)
- **ibid-website:** fix contact form width and webkit e2e navigation (31189cf)
- **ibid-website:** split book state, decouple browser ports and fix routing and hosting (4ba5a4f)
- **ibid-website:** fix safari webkit page-turn, margins, full-bleed cover, privacy link and e2e (ee52a91)
- **ibid-website:** fix safari webkit page-turn, margins, header layers and privacy link (aefa565)
- **workspace:** move test output, override css-what and bump setup-node (2f2def9)
- **workspace:** add fr contact redirect, fix csr critical css and bump submodules (0754781)

## 0.1.1 (2026-12-11)

### 🐛 Bug Fixes

- **ibid-website:** enforce readonly signals, injectable page counts and explicit desktop effects (542503a)
- **ibid-website:** stack mobile footer legal links, raise cookie banner z-index and fix specs (f818fa9)
- **ibid-website:** guard gtag init, exclude robots and sitemap from noindex, and fix specs (e51d251)

### 🚀 Features

- **ibid-website:** add ga4 consent, cookie notice, privacy policy and gsc setup (4f74292)

## 0.0.15 (2026-12-10)

### 🚀 Features

- **ibid-website:** add automatic checks for layer boundaries, book state writes, and accessibility (dea9626)

## 0.0.14 (2026-12-09)

### 🚀 Features

- **ibid-website:** add safe html pipe and sanitizer for public sections (29f45ba)
- **ibid-website:** update angular style and i18n service for consistent ui and state management (64f191b)

## 0.0.13 (2026-12-03)

### 🐛 Bug Fixes

- **ibid-website:** export images per device and density up to 3x with picture galleries (05da5af)

## 0.0.12 (2026-12-03)

### 🐛 Bug Fixes

- **ibid-website:** derive chapter roman numerals sequentially and drop unpublished chapter routes (0ba8269)

## 0.0.11 (2026-12-03)

### 🐛 Bug Fixes

- **ibid-website:** fix about link hover underline and index page styling (efbe302)

### 🚀 Features

- **ibid-website:** add draft and publish status for pages (847c70c)

## 0.0.10 (2026-12-02)

### 🐛 Bug Fixes

- **ibid-website:** add dev-prod parity checks and refine exit and contact layout (cd2d513)

### 🚀 Features

- **ibid-website:** add book pagination window, prefetching, and cover motion (6adc8cc)

## 0.0.9 (2026-12-02)

### 🐛 Bug Fixes

- **ibid-website:** refine crawler alternates metadata and hosting tests (e0d3098)

## 0.0.8 (2026-12-01)

### 🐛 Bug Fixes

- **ibid-website:** add picture previews, share tags and seo checks to the built pages (908c5b5)
- **workspace:** add seo check to ci, noindex headers and static css picture handling (0a548c2)

## 0.0.7 (2026-11-30)

### 🐛 Bug Fixes

- **ibid-website:** choose the language from the settings menu in the public journey (2524462)
- **ibid-website:** use native sans fonts and drop the blank phone page before the index (00972e4)
- **ibid-website:** measure chapter pages after rendering and add the localized home step (70ecb8c)
- **workspace:** add ibid-website build steps, update xlsx and bump ibid-website (54a253c)

## 0.0.6 (2026-11-30)

### 🚀 Features

- **ibid-website:** adapt the book to phones with swipe, text size menu and chapter title (3c16972)

### 🐛 Bug Fixes

- **ibid-website:** serve exact webp feature images that count as largest contentful paint (18270d9)
- **ibid-website:** inline lcp previews, cap the fold at 14 kb and drop admin from the public build (2679a66)

## 0.0.5 (2026-11-29)

### 🐛 Bug Fixes

- **ibid-website:** self-host fonts and paginate chapters without downloading their pictures (ccb484f)

## 0.0.4 (2026-11-28)

### 🐛 Bug Fixes

- **ibid-website:** build ci from mock content, tighten mobile contact spacing and add seo files (5044330)
- **ibid-website:** check the recaptcha notice in the contact strings test (68ac39d)
- **ibid-website:** isolate admin and book css and refine project links (4d52c0d)
- **ibid-website:** move media to public/images, drop seed json and rework book and admin (fd83daa)
- **ibid-website:** merge feat/ux cover motion into feat/contents (a4eb223)
- **ibid-website:** add node types to functions tsconfig (737312c)
- **ibid-website:** add api controllers and configure secretlint ignores (f5574b8)
- **ibid-website:** add api controllers and configure secretlint ignores (1a951f6)
- **ibid-website:** add api specifications and update documentation (b204593)
- **ibid-website:** block real network calls in unit tests (105f22c)
- **ibid-website:** fix lint and typecheck, run tests once and move pocketbase data out of repo (813dc20)
- update images (4b2fad6)
- drop cap (67140be)
- clean data from git (ab60138)
- admin interface (793b36e)
- composition over inheritance problema (ac8ac72)
- problems (717c4a4)
- back cover (cd4987d)
- alterações aos h1 (3e23bc8)
- setup guard admin (a86889b)
- mobile fix (512ca5c)
- desktop styling (2b0a172)
- transtation pipe (0ec62f0)
- canonical pages (d7ce17a)
- routing working (0485cba)

### 🚀 Features

- **ibid-website:** add bookmark nav, seo metadata, app icons, service worker and faster css (ea2adb9)
- **ibid-website:** implement contact form, anti-spam protection and mail function (3c02ab8)
- **ibid-website:** serve static html in production, remove admin area and refresh edits instantly (722820e)
- **ibid-website:** add cover motion layout and repair content encoding (a940083)
- **ibid-website:** migrate to ddd architecture and remove pocketbase (d47e4b8)
- **ibid-website:** complete site migration with e2e journeys and architecture section (b065c20)

## 0.0.3 (2026-11-18)

### 🚀 Features

- **ibid-website:** migrate to ddd architecture and remove pocketbase (42335ca)

## 0.0.2 (2026-11-18)

### 🐛 Bug Fixes

- **ibid-website:** add node types to functions tsconfig (fe975d7)
- **ibid-website:** add api controllers and configure secretlint ignores (92b6f14)
- **ibid-website:** add api controllers and configure secretlint ignores (d535383)
- **ibid-website:** add api specifications and update documentation (2191332)

### 🚀 Features

- **ibid-website:** complete site migration with e2e journeys and architecture section (d314bb3)

## 0.0.1 (2026-11-18)

### 🐛 Bug Fixes

- **ibid-website:** block real network calls in unit tests (ca484a1)
- **ibid-website:** fix lint and typecheck, run tests once and move pocketbase data out of repo (1e6db2a)
- update images (c102e2d)
- drop cap (67140be)
- clean data from git (ab60138)
- admin interface (793b36e)
- composition over inheritance problema (ac8ac72)
- problems (717c4a4)
- back cover (cd4987d)
- alterações aos h1 (3e23bc8)
- setup guard admin (a86889b)
- mobile fix (512ca5c)
- desktop styling (2b0a172)
- transtation pipe (0ec62f0)
- canonical pages (d7ce17a)
- routing working (0485cba)

