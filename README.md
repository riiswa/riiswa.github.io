# warisradji.com

Personal site and blog of Waris Radji, built with [Astro](https://astro.build) as a fully static site and deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `master`.

```bash
npm install
npm run dev           # local server at http://localhost:4321
npm run build         # static build in dist/, then checks every old URL and internal link
npm run publications  # refresh src/data/publications.json from Google Scholar
```

- **Posts** live in `src/content/posts/*.md`. The file name is the URL slug and the `date` gives `/YYYY/MM/DD/`, matching the old Hexo permalinks. Add `draft: true` to hide a post, `lang: fr` for French, `$…$` / `$$…$$` for KaTeX math.
- **Publications** come from Google Scholar via `scripts/update-publications.mjs` (run it locally; Scholar often blocks CI). Papers are sorted by year, then date. Manual fixes (venue, year, date, link, authors, `"hidden": true`) go in `src/data/publications.overrides.json`, keyed by Scholar id. The venue decides the research filter: workshop, preprint (arXiv), software, or published.
- **Legacy URLs** that must keep working are listed in `scripts/legacy-urls.txt`; `npm run build` fails if one disappears.
- Static leftovers served as-is: `public/projects/`, `public/scala-collection-flow-chart.html`. `/resume/` is served by the separate `riiswa/resume` repository.
