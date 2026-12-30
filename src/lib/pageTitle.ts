/** The browser and Google title of a page: the brand is added unless the title already names it (same rule in scripts/prerender-seo.mjs). */
export const withBrand = (title: string) => (title.includes('BOB Talkies') ? title : `${title} | BOB Talkies`)
