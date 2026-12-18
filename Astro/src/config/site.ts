/**
 * Site-wide settings: name, default SEO text and social image, contact details.
 * Page text lives in the section components under src/components/.
 */
export const site = {
  name: 'Helareo',
  /** Appended to page titles: "About V1 - Helareo". The home page uses `homeTitle`. */
  titleSuffix: 'Helareo',
  homeTitle: 'Helareo - Healthcare Clinic Astro Theme',
  description:
    'Helareo is a modern healthcare clinic template. Book appointments, meet trusted specialists and explore primary, family and specialist care in one calm place.',
  /** Default social share image (site path or absolute URL). */
  ogImage: '/images/helareo-og.jpg',
  lang: 'en',
  phone: '+1 (555) 018-2460',
  email: 'care@example.com',
  address: {
    street: '1240 Harbor Avenue',
    city: 'San Diego',
    region: 'CA',
    postalCode: '92101',
    country: 'US',
  },
};

/** Removes a trailing slash so "/about/" and "/about" compare equal ("/" stays "/"). */
export function cleanPath(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

/** True when `href` is the page being rendered: links to it get the current-page style. */
export function isCurrent(pathname: string, href: string): boolean {
  return cleanPath(pathname) === cleanPath(href);
}
