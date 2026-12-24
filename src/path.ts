// Astro handles bundled assets. Resolve storefront links and public files from the same base.
export const local = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
