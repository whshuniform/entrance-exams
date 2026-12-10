// 產生分享圖（public/og/*.png）與網站圖示（public/favicon.svg 的 PNG 版 apple-touch-icon.png）。
// 用法：node scripts/og-images/render.mjs
// 連不到 Google Fonts 的環境（例如沙箱）設 FONT_VIA_CURL=1，字型改用 curl 下載。
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'

const here = fileURLToPath(new URL('.', import.meta.url))
const publicDir = fileURLToPath(new URL('../../public/', import.meta.url))
const url = 'whshuniform.github.io/entrance-exams'

/** 每張分享圖的文字；考試頁用考試的，其他頁用 site */
const images = {
  site: { kicker: '學測・分科・會考', title: '考古題', sub: '歷屆試題免費線上練習', points: '整份考卷或隨機抽題・可計時・交卷馬上批改' },
  gsat: { kicker: '大學學科能力測驗', title: '大學學測', sub: '歷屆考古題線上作答', points: '看級分和全國名次・每題答對率・背單字' },
  ast: { kicker: '大學分科測驗', title: '分科測驗', sub: '歷屆考古題線上作答', points: '整份考卷或隨機抽題・交卷馬上批改' },
  cap: { kicker: '國中教育會考', title: '國中會考', sub: '歷屆考古題線上作答', points: '看等級標示・每題答對率・背單字' },
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
if (process.env.FONT_VIA_CURL) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, async (route) => {
    const body = execFileSync('curl', ['-s', '-A', 'Mozilla/5.0 Chrome/120', route.request().url()], { maxBuffer: 64 * 1024 * 1024 })
    const contentType = route.request().url().includes('googleapis') ? 'text/css' : 'font/woff2'
    await route.fulfill({ body, contentType, headers: { 'access-control-allow-origin': '*' } })
  })
}
await page.goto(`file://${here}template.html`)

for (const [name, text] of Object.entries(images)) {
  await page.evaluate(({ text, url }) => {
    for (const key of ['kicker', 'title', 'sub', 'points']) document.getElementById(key).textContent = text[key]
    document.getElementById('url').textContent = url
  }, { text, url })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `${publicDir}og/${name}.png` })
  console.log(`og/${name}.png`)
}

// 手機主畫面圖示：把 favicon.svg 畫成 180×180
const icon = await browser.newPage({ viewport: { width: 180, height: 180 } })
await icon.setContent(`<body style="margin:0">${readFileSync(`${publicDir}favicon.svg`, 'utf8').replace('<svg ', '<svg width="180" height="180" ')}</body>`)
await icon.screenshot({ path: `${publicDir}apple-touch-icon.png` })
console.log('apple-touch-icon.png')

await browser.close()
