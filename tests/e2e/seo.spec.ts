import { test, expect, type APIRequestContext } from '@playwright/test'

// 搜尋引擎和 LINE、Facebook 的分享預覽多半不跑 JavaScript：
// 直接抓靜態輸出的 HTML，確認標題、說明、分享卡片、正式網址、結構化資料都已經在裡面
const SITE = 'https://whshuniform.github.io/entrance-exams'

/** 靜態頁：路徑、網頁標題、分享圖、麵包屑 */
const PAGES = [
  { path: '/', title: '考古題｜學測、分科、會考歷屆試題線上練習', image: 'site', crumbs: [] },
  { path: '/gsat', title: '大學學科能力測驗｜考古題', image: 'gsat', crumbs: ['首頁', '大學學測'] },
  { path: '/gsat/practice', title: '大學學科能力測驗 作試題｜考古題', image: 'gsat', crumbs: ['首頁', '大學學測', '作試題'] },
  { path: '/ast', title: '大學分科測驗｜考古題', image: 'ast', crumbs: ['首頁', '分科測驗'] },
  { path: '/ast/practice', title: '大學分科測驗 作試題｜考古題', image: 'ast', crumbs: ['首頁', '分科測驗', '作試題'] },
  { path: '/cap', title: '國中教育會考｜考古題', image: 'cap', crumbs: ['首頁', '國中會考'] },
  { path: '/cap/practice', title: '國中教育會考 作試題｜考古題', image: 'cap', crumbs: ['首頁', '國中會考', '作試題'] },
]

/** 抓頁面原始 HTML（不跑 JavaScript），用瀏覽器解析 head 裡的標籤 */
async function rawHead(request: APIRequestContext, path: string) {
  const response = await request.get(path)
  expect(response.ok()).toBe(true)
  const html = await response.text()
  const meta = (attr: 'name' | 'property', key: string) =>
    html.match(new RegExp(`<meta[^>]*${attr}="${key}"[^>]*content="([^"]*)"`))?.[1]
  const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/)?.[1]
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1]
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([^<]*)<\/script>/g)].map(match => JSON.parse(match[1]!))
  return { html, meta, canonical, title, jsonLd }
}

/** PNG 檔頭第 16–24 位元組是寬、高 */
function pngSize(body: Buffer) {
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) }
}

test.describe('SEO 與社群分享', () => {
  // 只看靜態檔案，跟螢幕大小無關：桌機跑一次就好
  test.skip(({ isMobile }) => isMobile, '只看靜態檔案，桌機跑過就好')

  for (const page of PAGES) {
    test(`${page.path}_靜態HTML_有標題說明分享卡片和正式網址`, async ({ request }) => {
      const head = await rawHead(request, page.path)
      const url = `${SITE}${page.path === '/' ? '/' : `${page.path}/`}`

      expect(head.title).toBe(page.title)
      expect(head.meta('name', 'description')?.length).toBeGreaterThan(30)
      expect(head.canonical).toBe(url)
      expect(head.meta('property', 'og:title')).toBe(page.title)
      expect(head.meta('property', 'og:description')).toBe(head.meta('name', 'description'))
      expect(head.meta('property', 'og:url')).toBe(url)
      expect(head.meta('property', 'og:type')).toBe('website')
      expect(head.meta('property', 'og:site_name')).toBe('考古題')
      expect(head.meta('property', 'og:locale')).toBe('zh_TW')
      expect(head.meta('property', 'og:image')).toBe(`${SITE}/og/${page.image}.png`)
      expect(head.meta('property', 'og:image:width')).toBe('1200')
      expect(head.meta('property', 'og:image:height')).toBe('630')
      expect(head.meta('property', 'og:image:alt')?.length).toBeGreaterThan(0)
      expect(head.meta('name', 'twitter:card')).toBe('summary_large_image')
      // 頁面內容（h1）也在靜態 HTML 裡，爬蟲不用跑 JavaScript 就看得到
      expect(head.html).toMatch(/<h1[^>]*>[^<]+<\/h1>/)
    })

    if (page.crumbs.length) {
      test(`${page.path}_有麵包屑結構化資料`, async ({ request }) => {
        const { jsonLd } = await rawHead(request, page.path)

        const crumbs = jsonLd.find(item => item['@type'] === 'BreadcrumbList')
        expect(crumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(page.crumbs)
      })
    }
  }

  test('首頁_有Google_Search_Console驗證標記', async ({ request }) => {
    const { meta } = await rawHead(request, '/')

    expect(meta('name', 'google-site-verification')).toBe('4Nt-T6gkNu28DmYEj9vOQ0T7ARvBwlCl0F_jv472vTA')
  })

  test('首頁_有網站結構化資料', async ({ request }) => {
    const { jsonLd } = await rawHead(request, '/')

    expect(jsonLd).toContainEqual(expect.objectContaining({ '@type': 'WebSite', 'name': '考古題', 'url': `${SITE}/`, 'inLanguage': 'zh-TW' }))
  })

  test('背單字頁_只在瀏覽器畫_也有自己的標題和正式網址', async ({ page }) => {
    await page.goto('/vocab?exam=gsat')

    await expect(page).toHaveTitle('大學學科能力測驗 背單字｜考古題')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/vocab/`)
  })

  test('作答頁_網址參數千變萬化_不讓搜尋引擎收錄', async ({ page }) => {
    await page.goto('/quiz?exam=gsat&subject=chinese&mode=full&years=115')

    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow')
  })

  test('單字小考頁_每個人的字不同_不讓搜尋引擎收錄', async ({ page }) => {
    await page.goto('/vocab/quiz?exam=gsat')

    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow')
    await expect(page).toHaveTitle('大學學科能力測驗 單字小考｜考古題')
  })

  test('sitemap_列出所有靜態頁_不含作答頁', async ({ request }) => {
    const response = await request.get('/sitemap.xml')
    const xml = await response.text()

    expect(response.ok()).toBe(true)
    for (const page of [...PAGES.map(item => item.path), '/vocab']) {
      expect(xml).toContain(`<loc>${SITE}${page === '/' ? '/' : `${page}/`}</loc>`)
    }
    expect(xml).not.toContain('/quiz')
    expect(xml).not.toContain('/vocab/quiz')
  })

  test('robots_開放收錄並指向sitemap', async ({ request }) => {
    const text = await (await request.get('/robots.txt')).text()

    expect(text).toContain('Allow: /')
    expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`)
  })

  for (const name of ['site', 'gsat', 'ast', 'cap']) {
    test(`分享圖_${name}_是1200x630的PNG`, async ({ request }) => {
      const response = await request.get(`/og/${name}.png`)

      expect(response.ok()).toBe(true)
      expect(pngSize(await response.body())).toEqual({ width: 1200, height: 630 })
    })
  }

  test('網站圖示_有favicon和手機主畫面圖示', async ({ request }) => {
    const { html } = await rawHead(request, '/')
    const icon = html.match(/<link[^>]*rel="icon"[^>]*href="([^"]*)"/)?.[1]
    const touch = html.match(/<link[^>]*rel="apple-touch-icon"[^>]*href="([^"]*)"/)?.[1]

    expect((await request.get(icon!)).ok()).toBe(true)
    expect(pngSize(await (await request.get(touch!)).body())).toEqual({ width: 180, height: 180 })
  })
})
