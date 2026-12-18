# Helareo: Strapi CMS

The content backend for the Helareo Astro theme (Strapi 5, SQLite by default).

## Setup

Requires Node.js 22 or newer.

```sh
npm install
cp .env.example .env     # then replace every "tobemodified" value with a random secret
npm run develop          # admin panel: http://localhost:1337/admin
```

Generate secrets with `node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"`
(`APP_KEYS` takes two or more, comma separated).

On first start, create your administrator in the admin panel. On every start the project gives the
Public role read-only access (`find`, `findOne`) to the content types below, so the Astro site can
read published content without a token (see `src/index.ts`).

## Content types

| Type | Used for | Fields |
| --- | --- | --- |
| **Service** (`/api/services`) | Services page, home and about department lists, `/service/[slug]` | `name`, `slug`, `number` (e.g. "01"), `excerpt`, `image`, `icon` (SVG), `overview` and `whatWeTreat` (rich text), `order`, `featured`, `metaDescription`; one service has many doctors |
| **Doctor** (`/api/doctors`) | Doctors page, team sections, `/doctor/[slug]` | `name`, `slug`, `role`, `department` (→ Service), `photo`, `shortBio`, `biography` and `education` (rich text), `experience`, `languages`, `location`, `availability`, `order`, `featured`, `metaDescription`; one doctor writes many blog posts |
| **Blog Post** (`/api/blog-posts`) | Blog page, home "latest articles", `/blog/[slug]` | `title`, `slug`, `excerpt`, `mainImage`, `publishDate`, `category`, `readTime`, `author` (→ Doctor), `body` (rich text), `featured`, `metaDescription` |

All three use Draft & Publish: only published entries appear on the site. Services and doctors are
listed by `order`, then name; blog posts newest first. `featured` entries are shown first in the
homepage highlights, and the featured blog post leads the blog page. Service and doctor images use
the entry's name as their `alt`; a blog post's main image uses its Media Library alternative text
(falling back to the post title).

## Demo content

On the first start with an empty database, the demo content in `seed/` (7 services, 7 doctors,
7 blog posts and their images) is loaded: images go to the Media Library, then every entry is
created and published. It runs once. Set `SEED_DEMO_CONTENT=false` to start with an empty CMS.

## Strapi MCP server

The [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) is enabled
(`mcp.enabled` in `config/server.ts`; turn it off with `MCP_ENABLED=false`). AI clients can list,
create, update, publish and unpublish services, doctors and blog posts, and manage Media Library
metadata, at `POST /mcp`.

1. In the admin panel, create an **Admin token** (Settings → Admin tokens) with the permissions the
   AI client should have (for example read/create/update/publish on Service, Doctor and Blog Post).
2. Connect your client, e.g. Claude Code:

   ```sh
   claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer <ADMIN_TOKEN>"
   ```

The tools exposed follow the token's permissions: `list_service`, `get_service`, `create_service`,
`update_service`, `publish_service`, the same for `doctor` and `blog-post`, plus `media_*` tools.
Content types and file uploads are not available through MCP: change the schemas in
`src/api/*/content-types/` and upload images in the admin panel.

## Deploy

Any Node host works: Strapi Cloud, Railway, Render, a VPS. For production:

- set `NODE_ENV=production`, the secrets from `.env.example`, and `PUBLIC_URL` (the public URL of the server);
- use PostgreSQL or MySQL (`DATABASE_CLIENT` and the `DATABASE_*` variables) and a persistent upload
  provider (S3, Cloudinary…), since most hosts wipe the local disk on redeploy (Strapi Cloud
  provides both);
- `npm run build` then `npm run start`.

Then set `STRAPI_URL` in the Astro project, and add a webhook (Settings → Webhooks) to your site's
deploy hook so publishing an entry rebuilds the site.
