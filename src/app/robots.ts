import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: 'https://s3bxs.com/sitemap.xml',
    host: 'https://s3bxs.com',
  };
}
