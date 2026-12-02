# ibid-website

ibid's public website. It reads like a book: a cover, chapters with numbered pages and an exit
page, with the content managed in PocketBase and edited from an admin area.

This app is a submodule of [ibid-workspace](https://github.com/alexibid/ibid-workspace), but it
does not use the workspace's shared build: it keeps its own `package.json`, `angular.json` and
dependencies.

## Stack

- Angular 21 with standalone components, signals, zoneless change detection and SSR (Express)
- PocketBase as the headless CMS, on its embedded SQLite
- Vitest through `@angular/build:unit-test`
- SCSS

Languages: Portuguese (default), English, Spanish and French.

## Structure

```
apps/ibid-website/
  src/app/
    core/        layouts (front office, admin), guards, interceptors, error handler and the
                 services: PocketBase, book, i18n, meta, navigation, routing, state, admin
    features/    cover, home, chapter, exit, not-found, and admin (login, list, create, read,
                 update, delete per language)
    shared/      components, constants, directives, pipes, types and utils
  src/environments/environment.template.ts   PocketBase URL and admin password placeholders
  pocketbase/    the PocketBase binary and its migrations (pb_migrations)
  public/        images, favicon and the fatal error page
```

`core` holds the singletons, `features` the pages, and `shared` the stateless pieces, so a page
can change or go without touching another.

## Content

PocketBase keeps its data outside the repository, in `~/.ibid-website/pb_data`. The schema lives
in `pocketbase/pb_migrations`.

Back up `pb_data` before changing the schema or the data — from the PocketBase admin
(Settings → Backups) or by copying the folder.

## Page addresses, loaded pages and early loading

### Page address

- A page of a chapter is addressed as `#page-<n>` on the chapter's own route, for example
  `/<chapter>#page-3`. The number counts from 1 inside that chapter, so it is chapter-relative.
- The address holds no language: the language lives in the route, and the fragment is the same in
  all four languages.
- Opening an address with `#page-<n>` lands directly on that page, with no animation and without
  passing through page 1.
- A number that is not valid is corrected: below 1, zero or too large to be a number becomes
  page 1, and a number above the chapter's last page becomes the last page. On screens with a
  spread, an even page lands on the spread that starts on the page before it.
- A fragment that is not `page-<digits>` is left alone.
- The address follows the book. When the page changes because of a turn by the reader, the address
  is added as a new history step; when it changes for any other reason (landing, resize, the
  corrected number), it replaces the current step, so the back button never walks through
  duplicate or corrected entries.

### Page window

- Below 768 px wide the book shows one page at a time; from 768 px it shows a two-page spread.
- At most four pages of a chapter are loaded at once. On one page: the current page, one before
  and two after it (or two before and one after while turning back). On a spread: the current
  spread, plus the page before it and the page after it.
- Content blocks that sit entirely outside the window are parked: their images and heavy content
  are taken out and replaced by a placeholder of the same height, so the layout does not move.
  Parked blocks come back as soon as the window reaches them. A block that spans more than one page
  is never parked.
- Nothing is parked while a page is turning; the pages that enter the window are restored first.
- On resize or text size change (after a short pause), everything is restored and measured again,
  the window is recomputed for the new width, and the book returns to the same content, or to the
  page asked by the address when one is waiting.
- A chapter of four pages or fewer loads everything and parks nothing.

### Early loading

- Early loading starts only after the page has fully loaded and the browser is idle.
- It requests the picture URLs of the ring just outside the window: one page on each side on a
  single page, two on each side on a spread. The side the reader is heading to comes first. Only
  pictures that are parked are requested, using the variant that fits the screen width and pixel
  ratio.
- A new request replaces the previous one. It is cancelled when a page is turning, when the screen
  is resized and when the chapter changes.
- The same URL is fetched once: a picture that finished loading is not requested again. At most
  two requests run at the same time, at low priority.
- Only URLs on the site's own origin are requested, so nothing outside the book is fetched.
- A failed or cancelled request is ignored, with no retry and no message. The picture then loads
  the normal way when its page enters the window.

## Commands

Run inside `apps/ibid-website`.

| For                 | Command                          |
| :------------------ | :------------------------------- |
| Install             | `npm install`                    |
| PocketBase          | `npm run bd`                     |
| Serve               | `npm start`                      |
| Unit tests          | `npm test`                       |
| Production build    | `npm run build`                  |
| Serve the SSR build | `npm run serve:ssr:ibid-website` |

From the workspace root, Nx runs the same scripts: `npx nx build ibid-website`,
`npx nx test ibid-website`.
