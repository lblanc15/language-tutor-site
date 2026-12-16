import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/api', '/enrollment/pay', '/sign-in'],
    },
    sitemap: 'https://ricospanishacademy.com/sitemap.xml',
  };
}