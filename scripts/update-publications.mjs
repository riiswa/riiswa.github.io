#!/usr/bin/env node
// Refresh src/data/publications.json from the Google Scholar profile.
//
//   npm run publications
//
// Scholar's list page gives titles, short author lists, venues and years.
// Scholar blocks detail pages for scripts, so each paper is enriched from
// OpenAlex (full author names, publication date, DOI, open-access link) and
// from the arXiv id when the venue string carries one.
//
// Papers are sorted by year, then by date (OpenAlex date, else the arXiv
// id's month, else the year), newest first. An override can set "date".
//
// Manual fixes live in src/data/publications.overrides.json, keyed by the
// Scholar id: they are merged over the fetched values on every run. Set
// "hidden": true to drop a duplicate.
//
// Run it locally: Scholar often answers CI runners with a captcha.

import { readFile, writeFile } from 'node:fs/promises';

const USER = 'cgHgd_gAAAAJ';
const OUT = new URL('../src/data/publications.json', import.meta.url);
const OVERRIDES = new URL('../src/data/publications.overrides.json', import.meta.url);
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&hellip;/g, '…')
    .trim();

const normalise = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

async function fetchScholar() {
  const url = `https://scholar.google.com/citations?hl=en&user=${USER}&cstart=0&pagesize=100&sortby=pubdate`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' } });
  const html = await res.text();
  if (!res.ok || !html.includes('gsc_a_tr')) {
    throw new Error(`Scholar did not return the profile (HTTP ${res.status}). Try again later.`);
  }

  const rows = [...html.matchAll(/<tr class="gsc_a_tr">([\s\S]*?)<\/tr>/g)].map((m) => m[1]);

  const papers = rows.map((row) => {
    const titleMatch = row.match(/citation_for_view=([^"&]+)"[^>]*class="gsc_a_at">([\s\S]*?)<\/a>/);
    const grays = [...row.matchAll(/<div class="gs_gray">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
    const year = row.match(/class="gsc_a_h[^"]*">(\d{4})</);

    let title = decode(titleMatch[2]);
    // Scholar keeps "[POSTER]" or "[Tiny Paper]" in titles: turn them into a label.
    let label;
    const prefix = title.match(/^\[([^\]]+)\]\s*/);
    if (prefix) {
      label = prefix[1].toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
      title = title.slice(prefix[0].length);
    }

    const venue = decode((grays[1] ?? '').replace(/<span class="gs_oph">[\s\S]*?<\/span>/, ''));
    const arxiv = venue.match(/arXiv:(\d{4}\.\d{4,5})/i)?.[1];

    return {
      id: titleMatch[1],
      title,
      label,
      authors: decode(grays[0] ?? '')
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      venue,
      year: year ? Number(year[1]) : undefined,
      arxiv,
      scholar: `https://scholar.google.com/citations?view_op=view_citation&hl=en&user=${USER}&citation_for_view=${titleMatch[1]}`,
    };
  });

  return papers;
}

async function enrich(paper) {
  const url = new URL('https://api.openalex.org/works');
  url.searchParams.set('search', paper.title);
  url.searchParams.set('per-page', '5');
  url.searchParams.set('select', 'title,doi,publication_date,authorships,primary_location,open_access,best_oa_location');
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'warisradji.com publication sync' } });
    if (!res.ok) return paper;
    const { results = [] } = await res.json();
    const hit = results.find((r) => r.title && normalise(r.title) === normalise(paper.title));
    if (!hit) return paper;

    // OpenAlex sometimes stores "Last, First": flip those to "First Last".
    const authors = hit.authorships
      .map((a) => a.author?.display_name)
      .filter(Boolean)
      .map((name) => name.replace(/^([^,]+),\s*(.+)$/, '$2 $1'));
    const landing = hit.primary_location?.landing_page_url;
    const pdf = hit.best_oa_location?.pdf_url ?? hit.open_access?.oa_url;
    const arxiv =
      paper.arxiv ??
      [landing, pdf, hit.doi].filter(Boolean).join(' ').match(/arxiv\.org\/(?:abs|pdf)\/(\d{4}\.\d{4,5})/)?.[1] ??
      hit.doi?.match(/10\.48550\/arxiv\.(\d{4}\.\d{4,5})/i)?.[1];

    return {
      ...paper,
      authors: authors.length >= paper.authors.length ? authors : paper.authors,
      date: hit.publication_date ?? undefined,
      doi: hit.doi ?? undefined,
      url: landing ?? undefined,
      pdf: pdf ?? undefined,
      arxiv,
    };
  } catch {
    return paper;
  }
}

// Best known publication date, as YYYY-MM-DD, for ordering within a year.
function dateOf(p) {
  if (p.date) return p.date;
  const m = p.arxiv?.match(/^(\d{2})(\d{2})\./);
  if (m) return `20${m[1]}-${m[2]}-01`;
  return `${p.year ?? 1970}-01-01`;
}

function link(p) {
  if (p.arxiv) return `https://arxiv.org/abs/${p.arxiv}`;
  if (p.url) return p.url;
  if (p.doi) return p.doi;
  return p.scholar;
}

const overrides = JSON.parse(await readFile(OVERRIDES, 'utf8').catch(() => '{}'));
const scraped = await fetchScholar();

const papers = [];
for (const paper of scraped) {
  const enriched = await enrich(paper);
  const merged = { ...enriched, ...(overrides[paper.id] ?? {}) };
  merged.link ??= link(merged);
  merged.date = dateOf(merged);
  papers.push(merged);
  await sleep(150);
}

papers.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || b.date.localeCompare(a.date));

const data = {
  updated: new Date().toISOString().slice(0, 10),
  profile: `https://scholar.google.com/citations?hl=en&user=${USER}`,
  papers,
};

await writeFile(OUT, JSON.stringify(data, null, 2) + '\n');
console.log(`Wrote ${papers.length} publications to src/data/publications.json`);
