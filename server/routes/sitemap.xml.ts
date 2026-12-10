// 靜態輸出時預先產生 sitemap.xml（nuxt.config prerender）
export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  const lastmod = new Date().toISOString().slice(0, 10)
  return sitemapXml(useRuntimeConfig(event).public.siteUrl, SITE_PAGES, lastmod)
})
