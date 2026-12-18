# Helareo: Healthcare Clinic Astro Theme

A calm, modern theme for clinics, medical practices and healthcare providers, built with Astro 7.
Services, doctors and blog posts come from a Strapi CMS (see [`../Strapi`](../Strapi/README.md)), or
from the bundled content snapshot when no CMS is connected.

## Pages

| Route | Page |
| --- | --- |
| `/`, `/home-v2`, `/home-v3` | Three homepage layouts |
| `/about`, `/about-v2`, `/about-v3` | Three About layouts |
| `/contact`, `/contact-v2`, `/contact-v3` | Three Contact layouts |
| `/services`, `/service/[slug]` | Services and service detail |
| `/doctors`, `/doctor/[slug]` | Doctors and doctor profile |
| `/blog`, `/blog/[slug]` | Blog and blog post |
| `/appointment` | Appointment booking form |
| `/style-guide` | Colors, type and core components |
| `/licenses`, `/instructions`, `/changelog` | Utility pages |
| `/404`, `/401` | Not found, password page |

## Getting started

Requires Node.js 22 or newer.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview
```

## Content (Strapi)

| Variable | Purpose |
| --- | --- |
| `STRAPI_URL` | Strapi server to read content from at build time. Empty: use the snapshot in `src/data/cms/`. |
| `STRAPI_API_TOKEN` | Read-only API token, only if the Strapi Public role cannot read the collections. |
| `SITE_URL` | Public URL for canonical links, social images and the sitemap (automatic on Vercel). |

Copy `.env.example` to `.env` and fill in what you need.

- **Live CMS:** set `STRAPI_URL`; every build fetches the published services, doctors and blog posts.
- **Snapshot:** `npm run sync` (with `STRAPI_URL` set) saves the current Strapi content to
  `src/data/cms/*.json` and its images to `public/cms/`. Commit them and the site builds anywhere
  without a CMS.

To rebuild the site whenever content changes, add your host's deploy hook as a Strapi webhook
(Settings → Webhooks, events *entry.publish* / *entry.unpublish*).

## Project structure

```text
src/
  config/site.ts           Site name, SEO defaults, contact details
  layouts/BaseLayout.astro  <head>, navbar, footer, scripts
  components/
    Navbar.astro, Footer.astro
    shared/                 CTA, FAQ, Testimonials, utility page hero
    sections/<page>/        Page sections; CMS lists and detail sections read from lib/strapi.ts
  lib/strapi.ts             Strapi client + snapshot fallback, URLs, date format
  lib/blocks.ts             Strapi rich text (Blocks) to HTML
  pages/                    Routes, dynamic service/doctor/blog routes, sitemap.xml, robots.txt
  scripts/forms.ts          Newsletter, contact and appointment form handling
  styles/                   Theme CSS (imported in the layout, built to /_astro/*.css)
public/
  images/, cms/             Static assets; cms/ holds the snapshot's images
  js/site.js                Interaction runtime (navigation, slider, tabs, FAQ, scroll animations)
  js/counters.js            Count-up stat numbers (GSAP)
  js/vendor/                jQuery and GSAP (local copies)
scripts/
  sync-strapi.mjs           `npm run sync`
  check-fingerprints.mjs    `npm run check:fingerprints` (after a build)
```

## Customising

- **Site name, SEO, contact details:** `src/config/site.ts`.
- **Navigation and footer:** `src/components/Navbar.astro`, `src/components/Footer.astro`.
- **Page text and images:** the section components in `src/components/sections/`.
- **Colours, fonts, spacing:** CSS variables at the top of `src/styles/helareo.css`.
- **Forms:** forms without an `action` show the success message (demo mode). Add an `action`
  URL (Formspree, Basin, your own endpoint…) to a `<form>` to post the fields there.

The `/instructions` page explains each of these in more detail.

## Deploy

Vercel, Netlify, Cloudflare Pages or any static host: build command `npm run build`, output `dist/`.
On Vercel, set the project's **Root Directory** to `Astro` and add `STRAPI_URL` (and the token if
needed) as environment variables to build from the live CMS.
