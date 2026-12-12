import type { MaybeRefOrGetter } from 'vue'

interface PageSeoOptions {
  /** 頁面名稱（考試全名等）；不給就是首頁 */
  title?: MaybeRefOrGetter<string | undefined>
  description?: MaybeRefOrGetter<string>
  /** 正式網址的站內路徑，例如 /gsat/practice（不含網址參數） */
  path: string
  /** 分享圖用哪個考試的；不給用網站的 */
  examId?: MaybeRefOrGetter<string | undefined>
  /** 搜尋結果的麵包屑：首頁之後的每一層 */
  breadcrumbs?: { name: string, path: string }[]
  /** 不讓搜尋引擎收錄（作答頁） */
  noindex?: boolean
  /** 額外的結構化資料，例如首頁的 WebSite */
  jsonLd?: Record<string, unknown>[]
}

/** 每頁的網頁標題、說明、分享卡片（Open Graph、X）、正式網址、結構化資料 */
export function usePageSeo(options: PageSeoOptions) {
  const siteUrl = useRuntimeConfig().public.siteUrl
  const url = absoluteUrl(siteUrl, options.path)
  const title = () => pageTitle(toValue(options.title))
  const description = () => toValue(options.description) ?? SITE_DESCRIPTION
  const image = () => ogImageFor(siteUrl, toValue(options.examId))

  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogUrl: url,
    ogImage: image,
    ogImageAlt: title,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: image,
    robots: options.noindex ? 'noindex, follow' : undefined,
  })

  const jsonLd = [...(options.jsonLd ?? [])]
  if (options.breadcrumbs?.length) jsonLd.push(breadcrumbJsonLd(siteUrl, [{ name: '首頁', path: '/' }, ...options.breadcrumbs]))

  useHead({
    link: [{ rel: 'canonical', href: url }],
    script: jsonLd.map(data => ({ type: 'application/ld+json', innerHTML: JSON.stringify(data) })),
  })
}
