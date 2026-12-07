# Anshuman Merits

GitHub Pages: https://anshumantheone.github.io/merits/

Hosted editor service: https://anshuman-personal-archive.stripedpark4.chatgpt.site/
Owner editor: https://anshuman-personal-archive.stripedpark4.chatgpt.site/admin

A public personal portfolio featuring published work, student ambassador UGC, clubs, projects and a searchable recognition archive. The owner editor manages text, images, links, achievements, clubs, videos and new sections.

## Project structure

- `site/`: HTML, CSS, JavaScript, fonts and original media assets.
- `worker/index.mjs`: server routes, owner authorization, persistent content and image uploads.
- `editable.json`: stable page field identifiers and their original values.
- `db/schema.ts` and `drizzle/`: D1 schema and immutable migration history.
- `scripts/build.mjs`: dependency-free build that bundles the existing design and assets into a Worker.
- `dist/server/index.js`: generated deployment output; edit source files instead.
- `asset-manifest.json`: original media provenance and recognition records.

## Build

Requires Node 24 or newer. Run `npm run build`. Normal builds have no third-party runtime dependencies.

To change the database schema, install the development dependencies, edit `db/schema.ts`, and run `npm run db:generate`. Review the generated migration before publishing. Do not modify applied migrations.

## Hosting and administration

Sites hosts the public portfolio. Its gateway handles ChatGPT sign-in. The Worker checks the authenticated identity against the owner email configured in the `PORTFOLIO_OWNER_EMAIL` runtime secret; it does not accept a password from browser code. Every editor API operation is authorized on the server, and writes also require same-origin requests. The editor does not grant access to other visitors.

The manifest declares `DB` for D1 and `BUCKET` for R2. Sites provisions the resources and applies the packaged Drizzle migrations. Content is stored in D1 and uploaded JPEG, PNG, WebP and GIF images are stored in R2. Existing files and records remain available after redeployment. Updates include revision checks to prevent stale editor tabs overwriting newer changes.

Visit `/admin`, sign in with the site's owner account, choose an editor section and make changes. Click **Publish changes** to save them online. Use **Export backup** to download the content as JSON. Videos can use direct HTTPS video or YouTube URLs. New videos appear in the On tape section; new custom sections appear near the end of the selected page.

The GitHub repository is the source-code copy, not the database or upload bucket. Publishing in the editor updates content immediately and does not make a Git commit. No GitHub collaborator or deployment key is needed for the site.

The original recognition catalogue consolidates 141 image URLs into 73 records across 22 categories. Original long-form media remains on its source host. Font licenses are preserved in `site/fonts/`.

## GitHub Pages

Run `npm run build:pages` to regenerate `docs/`. GitHub Pages publishes the `docs` folder from `main`, with `.nojekyll` for static hosting. Public pages load the latest published certificates, clubs, videos and page edits from the Sites service. Local seed data remains available as a fallback. Open `admin.html` on GitHub Pages to reach the owner-only editor on Sites. The protected API and uploaded media remain on Sites; GitHub Pages itself runs no server or password handler.
