// 搜尋引擎與社群分享（SEO / SMO）用的網址、標題、說明、sitemap、結構化資料。
// 放在 shared/：頁面、伺服器路由（sitemap.xml、robots.txt）、nuxt.config 都會用到。

/** 網站名稱：分享卡片的 og:site_name、網頁標題後綴 */
export const SITE_NAME = '考古題'
export const SITE_TAGLINE = '學測、分科、會考歷屆試題線上練習'
/** 首頁與沒有自己說明的頁面用的說明 */
export const SITE_DESCRIPTION
  = '免費線上練習大學學測、分科測驗、國中會考歷屆考古題：整份考卷或隨機抽題、可計時，交卷馬上批改，看級分、名次和每題答對率；還有必背單字每日進度。'
/** 正式網址（GitHub Pages）；部署到別的網址時用 NUXT_PUBLIC_SITE_URL 蓋過 */
export const DEFAULT_SITE_URL = 'https://whshuniform.github.io/entrance-exams'

/** 放進 sitemap 的頁面。作答頁 /quiz 內容看網址參數、只在瀏覽器畫，不放 */
export const SITE_PAGES = ['/', '/gsat', '/gsat/practice', '/ast', '/ast/practice', '/cap', '/cap/practice', '/vocab']

/** 有專屬分享圖的考試 */
const EXAM_OG_IMAGES = ['gsat', 'ast', 'cap']

/** 分享圖大小（Facebook、LINE、X 建議 1200×630） */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 }

/** SEO 只用得到考試的這些欄位 */
interface ExamLike {
  name: string
  fullName: string
  papers: { subject: string, year: number }[]
}

/**
 * 站內路徑轉成完整網址。頁面路徑補上結尾斜線：
 * GitHub Pages 會把 /gsat 轉址到 /gsat/，正式網址直接用有斜線的
 */
export function absoluteUrl(siteUrl: string, path: string): string {
  const base = siteUrl.replace(/\/+$/, '')
  const isFile = /\.[a-z0-9]+$/i.test(path)
  const normalized = isFile || path.endsWith('/') ? path : `${path}/`
  return `${base}${normalized.startsWith('/') ? '' : '/'}${normalized}`
}

/** 網頁標題：頁面名稱在前（YZ 要考試全名），網站名稱在後；首頁用網站名稱加一句說明 */
export function pageTitle(title?: string): string {
  return title ? `${title}｜${SITE_NAME}` : `${SITE_NAME}｜${SITE_TAGLINE}`
}

const MAX_SUBJECTS = 6

/** 考試頁的說明：全名、年度範圍、有哪些科目 */
export function examDescription(exam: ExamLike): string {
  const head = `${exam.fullName}（${exam.name}）`
  if (!exam.papers.length) return `${head}歷屆考古題免費線上練習。`

  const years = exam.papers.map(paper => paper.year)
  const range = `${Math.min(...years)}–${Math.max(...years)} 學年度`
  const subjects = [...new Set(exam.papers.map(paper => paper.subject))]
  const listed = subjects.length > MAX_SUBJECTS
    ? `${subjects.slice(0, MAX_SUBJECTS).join('、')}等 ${subjects.length} 科`
    : subjects.join('、')
  return `${head}${range}歷屆考古題免費線上練習：${listed}。整份考卷或隨機抽題、可計時，交卷馬上批改。`
}

/** 分享圖網址：考試頁用該考試的圖，其他頁用網站的圖 */
export function ogImageFor(siteUrl: string, examId?: string): string {
  const name = examId && EXAM_OG_IMAGES.includes(examId) ? examId : 'site'
  return absoluteUrl(siteUrl, `/og/${name}.png`)
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** sitemap.xml 內容；lastmod 用建置日期（YYYY-MM-DD） */
export function sitemapXml(siteUrl: string, paths: string[], lastmod: string): string {
  const urls = paths.map(path => `  <url><loc>${escapeXml(absoluteUrl(siteUrl, path))}</loc><lastmod>${lastmod}</lastmod></url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

/** robots.txt：全部開放，指向 sitemap */
export function robotsTxt(siteUrl: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(siteUrl, '/sitemap.xml')}\n`
}

/** 首頁的 WebSite 結構化資料 */
export function websiteJsonLd(siteUrl: string, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    'name': SITE_NAME,
    'url': absoluteUrl(siteUrl, '/'),
    description,
    'inLanguage': 'zh-TW',
  }
}

/** 麵包屑結構化資料：搜尋結果顯示「考古題 › 大學學測 › 作試題」 */
export function breadcrumbJsonLd(siteUrl: string, trail: { name: string, path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': trail.map((crumb, index) => ({
      '@type': 'ListItem',
      'position': index + 1,
      'name': crumb.name,
      'item': absoluteUrl(siteUrl, crumb.path),
    })),
  }
}
