/**
 * The address of a file in `public/`: under the site's base path, `/` locally and the repository's
 * name on GitHub Pages (`BASE_PATH` at build time, see vite.config.ts).
 */
export const asset = (path: string): string => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
