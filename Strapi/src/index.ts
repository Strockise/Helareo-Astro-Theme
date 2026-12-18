import fs from 'node:fs';
import path from 'node:path';
import type { Core } from '@strapi/strapi';

/** Content types the Astro site reads. Published entries are public (read-only). */
const PUBLIC_READ = ['api::service.service', 'api::doctor.doctor', 'api::blog-post.blog-post'] as const;

const MIME: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

/**
 * Grants the Public role `find` and `findOne` on the site's content types, so the Astro build can
 * read published content without a token. Runs on every start and only adds what is missing.
 */
async function grantPublicRead(strapi: Core.Strapi) {
  const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  if (!publicRole) return;
  for (const uid of PUBLIC_READ) {
    for (const action of ['find', 'findOne']) {
      const name = `${uid}.${action}`;
      const existing = await strapi.db
        .query('plugin::users-permissions.permission')
        .findOne({ where: { action: name, role: publicRole.id } });
      if (!existing) {
        await strapi.db.query('plugin::users-permissions.permission').create({ data: { action: name, role: publicRole.id } });
        strapi.log.info(`[bootstrap] Public role can now ${action} ${uid}`);
      }
    }
  }
}

/**
 * Loads the theme's demo content from seed/ the first time the app starts with an empty database:
 * images go to the Media Library, then services, doctors (linked to their department) and blog
 * posts (linked to their author) are created and published. It runs once: a flag in the core store
 * keeps it from coming back after you delete the demo entries. Set SEED_DEMO_CONTENT=false to start
 * with empty collections.
 */
async function seedDemoContent(strapi: Core.Strapi) {
  if (process.env.SEED_DEMO_CONTENT === 'false') return;
  const store = strapi.store({ type: 'core', name: 'helareo' });
  if (await store.get({ key: 'demoSeeded' })) return;

  for (const uid of PUBLIC_READ) {
    if ((await strapi.documents(uid).count({})) > 0) {
      await store.set({ key: 'demoSeeded', value: true });
      return;
    }
  }

  const seedDir = path.join(strapi.dirs.app.root, 'seed');
  const dataFile = path.join(seedDir, 'data.json');
  if (!fs.existsSync(dataFile)) return;
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const uploaded = new Map<string, number>();

  /** Uploads seed/images/<file> once and returns its Media Library id. */
  async function upload(file: string | null | undefined, alternativeText: string) {
    if (!file) return null;
    if (uploaded.has(file)) return uploaded.get(file)!;
    const filepath = path.join(seedDir, 'images', file);
    const [result] = await strapi
      .plugin('upload')
      .service('upload')
      .upload({
        data: { fileInfo: { name: file, alternativeText } },
        files: {
          filepath,
          originalFilename: file,
          mimetype: MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
          size: fs.statSync(filepath).size,
        },
      });
    uploaded.set(file, result.id);
    return result.id as number;
  }

  strapi.log.info('[seed] Loading Helareo demo content…');

  const services = new Map<string, string>();
  for (const s of data.services ?? []) {
    const doc = await strapi.documents('api::service.service').create({
      status: 'published',
      data: { ...s, image: await upload(s.image, s.name), icon: await upload(s.icon, '') },
    });
    services.set(s.slug, doc.documentId);
  }

  const doctors = new Map<string, string>();
  for (const d of data.doctors ?? []) {
    const doc = await strapi.documents('api::doctor.doctor').create({
      status: 'published',
      data: { ...d, department: services.get(d.department) ?? null, photo: await upload(d.photo, d.name) },
    });
    doctors.set(d.slug, doc.documentId);
  }

  for (const { mainImageAlt, ...p } of data['blog-posts'] ?? []) {
    await strapi.documents('api::blog-post.blog-post').create({
      status: 'published',
      data: { ...p, author: doctors.get(p.author) ?? null, mainImage: await upload(p.mainImage, mainImageAlt ?? p.title) },
    });
  }

  strapi.log.info(
    `[seed] ${services.size} services, ${doctors.size} doctors, ${(data['blog-posts'] ?? []).length} blog posts, ${uploaded.size} images`,
  );
  await store.set({ key: 'demoSeeded', value: true });
}

export default {
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicRead(strapi);
    try {
      await seedDemoContent(strapi);
    } catch (error) {
      strapi.log.error(`[seed] Demo content failed: ${(error as Error).message}`);
    }
  },
};
