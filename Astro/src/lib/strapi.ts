/**
 * Strapi data layer for the Service, Doctor and Blog Post collections.
 *
 * - With `STRAPI_URL` set, every build reads the published entries from the Strapi REST API.
 * - Without it, the build uses the snapshot in `src/data/cms/` (written by `npm run sync`), so the
 *   theme builds and deploys anywhere, even when no Strapi server is reachable.
 *
 * Services and doctors are listed by their `order` field, blog posts newest first (`publishDate`).
 */
import servicesSnapshot from '../data/cms/services.json';
import doctorsSnapshot from '../data/cms/doctors.json';
import postsSnapshot from '../data/cms/blog-posts.json';
import type { BlockNode } from './blocks';

export interface StrapiImage {
  url: string;
  alternativeText?: string | null;
  width?: number | null;
  height?: number | null;
}

interface Entry {
  documentId: string;
  slug: string;
}

export interface Service extends Entry {
  name: string;
  number?: string | null;
  excerpt?: string | null;
  image?: StrapiImage | null;
  icon?: StrapiImage | null;
  overview?: BlockNode[] | null;
  whatWeTreat?: BlockNode[] | null;
  order?: number | null;
  featured?: boolean | null;
  metaDescription?: string | null;
}

/** Department link of a doctor (only the fields the pages need). */
export type ServiceRef = Pick<Service, 'documentId' | 'slug' | 'name'>;

export interface Doctor extends Entry {
  name: string;
  role?: string | null;
  department?: ServiceRef | null;
  photo?: StrapiImage | null;
  shortBio?: string | null;
  biography?: BlockNode[] | null;
  education?: BlockNode[] | null;
  experience?: string | null;
  languages?: string | null;
  location?: string | null;
  availability?: string | null;
  order?: number | null;
  featured?: boolean | null;
  metaDescription?: string | null;
}

/** Author of a post (only the fields the pages need). */
export type DoctorRef = Pick<Doctor, 'documentId' | 'slug' | 'name' | 'role' | 'photo'>;

export interface BlogPost extends Entry {
  title: string;
  excerpt?: string | null;
  mainImage?: StrapiImage | null;
  publishDate: string;
  category?: string | null;
  readTime?: string | null;
  author?: DoctorRef | null;
  body?: BlockNode[] | null;
  featured?: boolean | null;
  metaDescription?: string | null;
}

const STRAPI_URL = (import.meta.env.STRAPI_URL ?? '').replace(/\/+$/, '');
const STRAPI_API_TOKEN = import.meta.env.STRAPI_API_TOKEN ?? '';
const PAGE_SIZE = 100;

/**
 * Per collection: what to populate (Strapi 5 populates nothing by default), the media fields to
 * make absolute, and the sort order. Kept in sync with scripts/sync-strapi.mjs.
 */
export const COLLECTIONS = {
  services: {
    populate: { image: true, icon: true },
    media: ['image', 'icon'],
    sort: ['order:asc', 'name:asc'],
  },
  doctors: {
    populate: { photo: true, department: { fields: ['slug', 'name'] } },
    media: ['photo'],
    sort: ['order:asc', 'name:asc'],
  },
  'blog-posts': {
    populate: { mainImage: true, author: { fields: ['slug', 'name', 'role'], populate: { photo: true } } },
    media: ['mainImage'],
    sort: ['publishDate:desc', 'title:asc'],
  },
} as const;
type Collection = keyof typeof COLLECTIONS;

/** { author: { fields: [...], populate: { photo: true } } } -> populate[author][fields][0]=… */
function populateParams(url: URL, spec: Record<string, unknown>, prefix = 'populate') {
  for (const [key, value] of Object.entries(spec)) {
    const base = `${prefix}[${key}]`;
    if (value === true) {
      url.searchParams.set(base, 'true');
      continue;
    }
    const { fields, populate } = value as { fields?: string[]; populate?: Record<string, unknown> };
    fields?.forEach((f, i) => url.searchParams.set(`${base}[fields][${i}]`, f));
    if (populate) populateParams(url, populate, `${base}[populate]`);
  }
}

/** Strapi's local upload provider returns site-relative URLs; make them absolute. */
function absoluteMedia(image: StrapiImage | null | undefined): StrapiImage | null {
  if (!image?.url) return null;
  const url = image.url.startsWith('/') ? `${STRAPI_URL}${image.url}` : image.url;
  return { url, alternativeText: image.alternativeText ?? null, width: image.width ?? null, height: image.height ?? null };
}

function normalise(entry: Record<string, any>, collection: Collection) {
  const copy: Record<string, any> = { ...entry };
  for (const field of COLLECTIONS[collection].media) copy[field] = absoluteMedia(copy[field]);
  if (copy.author) copy.author = { ...copy.author, photo: absoluteMedia(copy.author.photo) };
  return copy;
}

async function fetchCollection<T extends Entry>(collection: Collection): Promise<T[]> {
  const { populate, sort } = COLLECTIONS[collection];
  const entries: Record<string, any>[] = [];
  let page = 1;
  let pageCount = 1;
  do {
    const url = new URL(`/api/${collection}`, STRAPI_URL);
    populateParams(url, populate);
    sort.forEach((s, i) => url.searchParams.set(`sort[${i}]`, s));
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', String(PAGE_SIZE));
    const response = await fetch(url, {
      headers: STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {},
    });
    if (!response.ok) {
      throw new Error(
        `Strapi request failed (${response.status} ${response.statusText}) for ${url.pathname}. Check STRAPI_URL and STRAPI_API_TOKEN.`,
      );
    }
    const body = (await response.json()) as { data: Record<string, any>[]; meta: { pagination: { pageCount: number } } };
    entries.push(...body.data);
    pageCount = body.meta.pagination.pageCount;
    page += 1;
  } while (page <= pageCount);

  return entries.map((entry) => normalise(entry, collection) as T);
}

const cache = new Map<string, Promise<unknown[]>>();

function load<T extends Entry>(collection: Collection, snapshot: unknown): Promise<T[]> {
  if (!cache.has(collection)) {
    cache.set(collection, STRAPI_URL ? fetchCollection<T>(collection) : Promise.resolve(snapshot as T[]));
  }
  return cache.get(collection) as Promise<T[]>;
}

/** All published services, by `order`. */
export const getServices = () => load<Service>('services', servicesSnapshot);
/** All published doctors, by `order`. */
export const getDoctors = () => load<Doctor>('doctors', doctorsSnapshot);
/** All published blog posts, newest first. */
export const getBlogPosts = () => load<BlogPost>('blog-posts', postsSnapshot);

export const serviceUrl = (s: Pick<Service, 'slug'>) => `/service/${s.slug}`;
export const doctorUrl = (d: Pick<Doctor, 'slug'>) => `/doctor/${d.slug}`;
export const blogUrl = (p: Pick<BlogPost, 'slug'>) => `/blog/${p.slug}`;

/** Entries flagged "Featured" first (in list order), then the rest; the home sections show the first few. */
export function featuredFirst<T extends { featured?: boolean | null }>(entries: T[]): T[] {
  return [...entries.filter((e) => e.featured), ...entries.filter((e) => !e.featured)];
}

/** Up to `limit` entries other than `current`, for "other services / more doctors / related posts". */
export function others<T extends Entry>(entries: T[], current: Pick<Entry, 'documentId'>, limit = 3): T[] {
  return entries.filter((e) => e.documentId !== current.documentId).slice(0, limit);
}

/** "Dec 8, 2026", the date format of the original blog cards and posts. */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '';
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
