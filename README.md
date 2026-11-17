# Anshuman — A Living Portfolio

A personal portfolio for Anshuman's projects, films, teams, and recognition. The site is buildless HTML, CSS, and JavaScript.

## Run locally

From the repository root, run:

    python -m http.server 8000 --directory dist

Open http://localhost:8000. No npm installation, environment variables, or build step is required. The original MP4s, full-size award images, and YouTube videos need internet access.

## Content map

| Page | Content |
| --- | --- |
| dist/index.html | Interactive opening collage, featured work, retro TV media browser, selected recognition, and approved contact address |
| dist/trilight.html | Project Trilight and its walkthrough |
| dist/nuros.html | Student ambassador work and three NUROS clips |
| dist/mediawaves.html | Young Talent Award feature and felicitation film |
| dist/about.html | Anshuman's introduction, clubs and volunteering, and the Pelagic Pioneers |
| dist/awards.html | Searchable recognition records, grouped filters, and full-size image viewer |
| dist/archive-data.js | Original films, team information, and recognition catalogue |
| asset-manifest.json | Original URLs, local assets, verified dates and dimensions where available, uses, and alternate source images |

The recognition catalogue consolidates 141 source image URLs into 73 records across 22 original categories. The landing page features a small selection. Original long-form media remains on its source host. The original SITE123 decorative background is recorded for provenance.

## Sites hosting

The tracked .openai/hosting.json identifies the existing Sites project and serves dist as static content. Sites access is owner-private. The GitHub repository is a source copy. This repository has no deployment workflow.

Site fonts are served locally. Their Open Font License notices are in dist/fonts.
