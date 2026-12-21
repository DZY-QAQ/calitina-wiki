import { loadCatalog, buildIndex, sitePath } from './catalog.ts';
const base = import.meta.env.BASE_URL;
export const link = (path: string) => sitePath(path, base);
export const icon = (id: string) => link(`/media/vanilla/${id}.png`);
// Include the Markdown tree in Vite's dependency graph for edits during development.
if (import.meta.env.DEV) import.meta.glob('../content/wiki/**/*.md', { query: '?raw', eager: true });
export const catalog = loadCatalog(process.cwd(), base);
export const { articles, categories, commands } = catalog;
export const cookingLibrary = catalog.cooking;
export const cooking = articles.filter((a) => a.topic === 'cooking');
export const index = () => buildIndex(catalog, base);
export const guide = 'https://docs.qq.com/aio/DWnB0dkF5SnJjRG1s';
export const destination = (id: string) => {
  const pages = articles.filter((a) => a.category === id);
  return link(pages.length === 1 ? `/wiki/${pages[0].slug}/` : `/category/${id}/`);
};
