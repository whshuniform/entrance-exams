// 靜態輸出時預先產生 robots.txt（nuxt.config prerender）
export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return robotsTxt(useRuntimeConfig(event).public.siteUrl)
})
