import { defaultOptions } from '@primevue/core/config'
import HandDrawnPreset from './app/theme/hand-drawn-preset'
import { DEFAULT_SITE_URL, OG_IMAGE_SIZE, SITE_DESCRIPTION, SITE_NAME, SITE_PAGES, ogImageFor, pageTitle } from './shared/utils/seo'

const baseURL = process.env.NUXT_APP_BASE_URL || '/'
// 正式網址：canonical、分享卡片、sitemap 都要完整網址
const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL

export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  ssr: true,
  devtools: { enabled: false },
  modules: ['@primevue/nuxt-module'],
  css: ['katex/dist/katex.min.css', '~/assets/css/index.scss'],
  // 作答頁依網址參數出題、隨機抽題，只在瀏覽器畫；靜態輸出時仍產生 /quiz 頁
  // 單字頁、單字小考頁的進度存在瀏覽器，也只在瀏覽器畫
  routeRules: {
    '/quiz': { ssr: false },
    '/vocab': { ssr: false },
    '/vocab/quiz': { ssr: false },
  },
  nitro: {
    // sitemap 的頁面＋作答頁，再加上 sitemap.xml、robots.txt
    prerender: { routes: [...SITE_PAGES, '/quiz', '/vocab/quiz', '/sitemap.xml', '/robots.txt'] },
  },
  runtimeConfig: {
    public: { siteUrl },
  },
  app: {
    baseURL,
    head: {
      // 網站本來就是中文：用瀏覽器認得的 zh-TW，並關掉 Google 翻譯提示
      htmlAttrs: { lang: 'zh-TW', translate: 'no' },
      // 各頁用 usePageSeo 蓋過；只在瀏覽器畫的頁面（作答頁）分享時至少有網站的卡片
      title: pageTitle(),
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'google', content: 'notranslate' },
        { name: 'description', content: SITE_DESCRIPTION },
        { name: 'theme-color', content: '#fbf7ec' },
        { property: 'og:site_name', content: SITE_NAME },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'zh_TW' },
        { property: 'og:title', content: pageTitle() },
        { property: 'og:description', content: SITE_DESCRIPTION },
        { property: 'og:image', content: ogImageFor(siteUrl) },
        { property: 'og:image:width', content: String(OG_IMAGE_SIZE.width) },
        { property: 'og:image:height', content: String(OG_IMAGE_SIZE.height) },
        { property: 'og:image:alt', content: pageTitle() },
        { name: 'twitter:card', content: 'summary_large_image' },
        // Google Search Console 驗證網站擁有者（YZ 的帳號，2026-12-12）
        { name: 'google-site-verification', content: '4Nt-T6gkNu28DmYEj9vOQ0T7ARvBwlCl0F_jv472vTA' },
      ],
      link: [
        // app.head 的連結不會自動加 baseURL，要自己接
        { rel: 'icon', type: 'image/svg+xml', href: `${baseURL}favicon.svg` },
        { rel: 'apple-touch-icon', href: `${baseURL}apple-touch-icon.png` },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&display=swap',
        },
      ],
    },
  },
  primevue: {
    options: {
      // 日期選擇器用中文月份與星期
      locale: {
        ...defaultOptions.locale!,
        dayNames: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
        dayNamesShort: ['日', '一', '二', '三', '四', '五', '六'],
        dayNamesMin: ['日', '一', '二', '三', '四', '五', '六'],
        monthNames: ['1 月', '2 月', '3 月', '4 月', '5 月', '6 月', '7 月', '8 月', '9 月', '10 月', '11 月', '12 月'],
        monthNamesShort: ['1 月', '2 月', '3 月', '4 月', '5 月', '6 月', '7 月', '8 月', '9 月', '10 月', '11 月', '12 月'],
        today: '今天',
        clear: '清除',
        firstDayOfWeek: 0,
      },
      theme: {
        preset: HandDrawnPreset,
        options: { darkModeSelector: false, cssLayer: { name: 'primevue', order: 'primevue, app' } },
      },
    },
  },
})
