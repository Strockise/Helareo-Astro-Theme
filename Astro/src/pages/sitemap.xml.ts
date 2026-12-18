import type { APIRoute } from 'astro';
import { blogUrl, doctorUrl, getBlogPosts, getDoctors, getServices, serviceUrl } from '../lib/strapi';

const STATIC_PAGES = [
  '/', '/home-v2', '/home-v3', '/about', '/about-v2', '/about-v3', '/services', '/doctors', '/blog',
  '/appointment', '/contact', '/contact-v2', '/contact-v3', '/style-guide', '/licenses', '/instructions', '/changelog',
];

export const GET: APIRoute = async ({ site }) => {
  const [services, doctors, posts] = await Promise.all([getServices(), getDoctors(), getBlogPosts()]);
  const paths = [...STATIC_PAGES, ...services.map(serviceUrl), ...doctors.map(doctorUrl), ...posts.map(blogUrl)];
  const base = site ?? new URL('http://localhost:4321');
  const urls = paths.map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
