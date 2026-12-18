/**
 * Saves the published Strapi content as the theme's content snapshot, so the site builds on hosts
 * that cannot reach Strapi:
 *
 *   src/data/cms/<collection>.json   Entries, with image URLs rewritten to /cms/...
 *   public/cms/                      Image files
 *
 * Usage: npm run sync   (reads STRAPI_URL and, if set, STRAPI_API_TOKEN from .env)
 * The populate and sort options match src/lib/strapi.ts.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const STRAPI_URL = (process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/+$/, '');
const TOKEN = process.env.STRAPI_API_TOKEN;
const PAGE_SIZE = 100;

const COLLECTIONS = {
  services: {
    populate: { image: true, icon: true },
    sort: ['order:asc', 'name:asc'],
  },
  doctors: {
    populate: { photo: true, department: { fields: ['slug', 'name'] } },
    sort: ['order:asc', 'name:asc'],
  },
  'blog-posts': {
    populate: { mainImage: true, author: { fields: ['slug', 'name', 'role'], populate: { photo: true } } },
    sort: ['publishDate:desc', 'title:asc'],
  },
};

const dataDir = new URL('../src/data/cms/', import.meta.url);
const imageDir = new URL('../public/cms/', import.meta.url);
const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};

function populateParams(url, spec, prefix = 'populate') {
  for (const [key, value] of Object.entries(spec)) {
    const base = `${prefix}[${key}]`;
    if (value === true) {
      url.searchParams.set(base, 'true');
      continue;
    }
    value.fields?.forEach((f, i) => url.searchParams.set(`${base}[fields][${i}]`, f));
    if (value.populate) populateParams(url, value.populate, `${base}[populate]`);
  }
}

async function fetchEntries(collection) {
  const { populate, sort } = COLLECTIONS[collection];
  const entries = [];
  let page = 1;
  let pageCount = 1;
  do {
    const url = new URL(`/api/${collection}`, STRAPI_URL);
    populateParams(url, populate);
    sort.forEach((s, i) => url.searchParams.set(`sort[${i}]`, s));
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', String(PAGE_SIZE));
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`Strapi ${response.status} for ${url.pathname}: ${await response.text()}`);
    const body = await response.json();
    entries.push(...body.data);
    pageCount = body.meta.pagination.pageCount;
    page += 1;
  } while (page <= pageCount);
  return entries;
}

/** Media fields to download: every object with a `url` and `mime` (Strapi upload files). */
function isMedia(value) {
  return value && typeof value === 'object' && typeof value.url === 'string' && typeof value.mime === 'string';
}

const downloaded = new Map();
async function localImage(media) {
  if (!downloaded.has(media.url)) {
    const source = new URL(media.url, STRAPI_URL);
    const response = await fetch(source);
    if (!response.ok) throw new Error(`Image ${response.status}: ${media.url}`);
    const name = path.posix.basename(source.pathname);
    await writeFile(new URL(name, imageDir), Buffer.from(await response.arrayBuffer()));
    downloaded.set(media.url, `/cms/${name}`);
  }
  return {
    url: downloaded.get(media.url),
    alternativeText: media.alternativeText ?? null,
    width: media.width ?? null,
    height: media.height ?? null,
  };
}

/** Replaces every Strapi media object in an entry (including nested relations) with a local copy. */
async function localise(value) {
  if (Array.isArray(value)) return Promise.all(value.map(localise));
  if (isMedia(value)) return localImage(value);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, v] of Object.entries(value)) out[key] = await localise(v);
    return out;
  }
  return value;
}

// Fetch everything first, so a failed request leaves the current snapshot untouched.
const snapshot = await Promise.all(Object.keys(COLLECTIONS).map(async (c) => [c, await fetchEntries(c)]));

await rm(imageDir, { recursive: true, force: true });
await mkdir(imageDir, { recursive: true });
await mkdir(dataDir, { recursive: true });

for (const [collection, entries] of snapshot) {
  const local = await localise(entries);
  await writeFile(new URL(`${collection}.json`, dataDir), `${JSON.stringify(local, null, 2)}\n`);
  console.log(`${collection}: ${entries.length} entries`);
}
console.log(`${downloaded.size} images saved to public/cms/`);
