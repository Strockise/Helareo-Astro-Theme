# Helareo: Healthcare Clinic Astro Theme

A healthcare and medical clinic theme built with Astro, with services, doctors and blog posts managed in Strapi.

- **Live demo:** https://helareo-astro-theme.vercel.app
- **Repository:** https://github.com/Strockise/Helareo-Astro-Theme

| Folder | What it is |
| --- | --- |
| [`Astro/`](Astro/README.md) | The website (Astro 7). Builds on its own from a content snapshot, or reads Strapi live. |
| [`Strapi/`](Strapi/README.md) | The CMS (Strapi 5): Service, Doctor and Blog Post content types, demo content seed, MCP server enabled. |

## Quick start

```sh
# Website only (uses the bundled content snapshot)
cd Astro && npm install && npm run dev

# With the CMS
cd Strapi && npm install && cp .env.example .env   # fill in the secrets
npm run develop          # loads the demo content on first start; create your admin at http://localhost:1337/admin
# then in Astro/.env: STRAPI_URL=http://localhost:1337
```

## Deploy

On Vercel, import this repository and set **Root Directory** to `Astro`. See each folder's README.
