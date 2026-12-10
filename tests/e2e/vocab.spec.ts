import { test, expect } from '@playwright/test'
import { MenuPage } from './pages/MenuPage'
import { VocabPage } from './pages/VocabPage'

test.describe('必背單字每日規劃', () => {
  test('學測頁_點背單字_打開單字規劃頁_header標題背單字_網頁標題是全名', async ({ page }) => {
    const menu = new MenuPage(page)
    await menu.goto('/gsat')

    await menu.item('vocab').click()

    await expect(page).toHaveURL(/\/vocab\?exam=gsat$/)
    await expect(menu.header.getByRole('heading', { level: 1 })).toHaveText('背單字')
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page).toHaveTitle('大學學科能力測驗 背單字｜考古題')
  })

  test('單字頁_按返回鍵_回到學測頁', async ({ page }) => {
    const vocab = new VocabPage(page)
    const menu = new MenuPage(page)
    await vocab.goto(undefined, '?exam=gsat')

    await expect(menu.backLink).toHaveAccessibleName('返回大學學測')
    await menu.backLink.click()

    await expect(page).toHaveURL(/\/gsat$/)
  })

  test('第一次打開_預設學測和考試日期_算出每天要背幾個字並列出今天的字', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto()

    await expect(vocab.examName).toContainText('大學學測')
    await expect(vocab.dateInput).toHaveValue('2027/01/22')
    await expect(vocab.summary).toContainText('還有 104 天')
    await expect(vocab.summary).toContainText('每天背 58 個字')
    await expect(vocab.words).toHaveCount(58)
    await expect(vocab.words.first()).toContainText('第 1 級')
    await expect(vocab.days).toHaveCount(7)
    await expect(page.getByTestId('vocab-source')).toContainText('大學入學考試中心')
  })

  test('打勾背好的字_重新整理後還記得_進度增加', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto()

    await vocab.words.first().locator('label').click()
    await expect(vocab.words.first().locator('input')).toBeChecked()
    await expect(vocab.summary).toContainText('已背 1 /')

    await page.reload()
    await expect(page.getByTestId('vocab-page')).toHaveAttribute('data-ready', 'true')
    await expect(vocab.words.first().locator('input')).toBeChecked()
    await expect(vocab.summary).toContainText('已背 1 /')
    await expect(vocab.words).toHaveCount(58)
  })

  test('在日曆改考試日期_天數和每天字數跟著變', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto()

    await vocab.dateInput.click()
    await page.locator('.p-datepicker-panel').getByText('15', { exact: true }).first().click()

    await expect(vocab.dateInput).toHaveValue('2027/01/15')
    await expect(vocab.summary).toContainText('還有 97 天')
    await expect(vocab.summary).toContainText('每天背 62 個字')
  })

  test('每個字有中文意思_打開遮住中文_點了才看得到', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto()
    const first = vocab.words.first()

    await expect(first.getByTestId('vocab-meaning')).not.toBeEmpty()
    await page.getByTestId('vocab-hide-meaning').click()

    await expect(first.getByTestId('vocab-meaning')).toHaveCount(0)
    await first.getByTestId('vocab-reveal').click()
    await expect(first.getByTestId('vocab-meaning')).toBeVisible()
    await expect(vocab.words.nth(1).getByTestId('vocab-reveal')).toBeVisible()
  })

  test('只背第1到4級_每天的字變少', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto()

    await vocab.level(5).click()
    await vocab.level(6).click()

    await expect(vocab.level(6).locator('input')).not.toBeChecked()
    await expect(vocab.summary).toContainText('每天背 39 個字')
  })

  test('會考_用會考日期和基本字表_不分級', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto(undefined, '?exam=cap')

    await expect(vocab.dateInput).toHaveValue('2027/05/15')
    await expect(vocab.summary).toContainText('還有 217 天')
    await expect(vocab.summary).toContainText('每天背 6 個字')
    await expect(page.locator('[data-test^="vocab-level-"]')).toHaveCount(0)
    await expect(page.getByTestId('vocab-source')).toContainText('附錄五')
  })

  test('從考試頁帶會考進來_直接用會考_不用再選考試', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto(undefined, '?exam=cap')

    await expect(vocab.examName).toContainText('國中會考')
    await expect(page.getByRole('radio')).toHaveCount(0)
    await expect(page.getByText('選考試')).toHaveCount(0)
    await expect(vocab.summary).toContainText('每天背 6 個字')
    await expect(page.getByTestId('app-back')).toHaveAccessibleName('返回國中會考')
    await expect(page).toHaveTitle('國中教育會考 背單字｜考古題')
  })

  test('今天的字和每天進度_放在白色卡片上_背景橫線不會穿過單字', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto()

    // 卡片底色 --color-card #fffdf7，蓋住 body 的筆記本橫線
    for (const id of ['vocab-today', 'vocab-plan']) {
      await expect(page.getByTestId(id)).toHaveCSS('background-color', 'rgb(255, 253, 247)')
    }
  })

  test('詞性是彩色標籤_同詞性同色不同詞性不同色_中文另一種顏色', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto()

    const tags = await page.getByTestId('vocab-pos').evaluateAll(nodes =>
      nodes.map(node => ({ pos: node.getAttribute('data-pos'), color: getComputedStyle(node).color })))
    const colorOf = new Map<string, Set<string>>()
    for (const tag of tags) colorOf.set(tag.pos!, (colorOf.get(tag.pos!) ?? new Set()).add(tag.color))

    expect(colorOf.size).toBeGreaterThan(2)
    for (const colors of colorOf.values()) expect(colors.size).toBe(1)
    expect(new Set([...colorOf.values()].map(colors => [...colors][0])).size).toBe(colorOf.size)

    const wordColor = await vocab.words.first().locator('label > span').first().evaluate(node => getComputedStyle(node).color)
    const zhColor = await page.getByTestId('vocab-zh').first().evaluate(node => getComputedStyle(node).color)
    expect(zhColor).not.toBe(wordColor)
  })

  test('考試日已過_提醒改日期且沒有今天的字', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto('2027-01-23T09:00:00')

    await expect(vocab.summary).toContainText('考試日已經到了')
    await expect(vocab.words).toHaveCount(0)
  })

  test('今天的字還沒背完_沒有小考', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto(undefined, '?exam=cap')

    await expect(vocab.words).toHaveCount(6)
    await expect(vocab.quiz).toHaveCount(0)
  })

  test('今天的字全打勾_跳到單字小考頁_header標題單字小考', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto(undefined, '?exam=cap')

    await vocab.learnAllToday()

    await expect(page).toHaveURL(/\/vocab\/quiz\?exam=cap$/)
    await expect(page.getByTestId('app-header').getByRole('heading', { level: 1 })).toHaveText('單字小考')
    await expect(page).toHaveTitle('國中教育會考 單字小考｜考古題')
    await expect(vocab.quiz).toBeVisible()
  })

  test('小考頁_按返回鍵_回到背單字頁', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto(undefined, '?exam=cap')
    await vocab.learnAllToday()
    await expect(page).toHaveURL(/\/vocab\/quiz\?exam=cap$/)

    await expect(page.getByTestId('app-back')).toHaveAccessibleName('返回背單字')
    await page.getByTestId('app-back').click()

    await expect(page).toHaveURL(/\/vocab\?exam=cap$/)
    await expect(page.getByTestId('vocab-done')).toBeVisible()
  })

  test('已經背完再回單字頁_不會自動跳走_按去小考才過去', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto(undefined, '?exam=cap')
    await vocab.learnAllToday()
    await expect(page).toHaveURL(/\/vocab\/quiz/)

    await vocab.goto(undefined, '?exam=cap')
    await expect(page.getByTestId('vocab-done')).toBeVisible()
    await expect(page).toHaveURL(/\/vocab\?exam=cap$/)
    await expect(vocab.quiz).toHaveCount(0)

    await page.getByTestId('vocab-go-quiz').click()
    await expect(page).toHaveURL(/\/vocab\/quiz\?exam=cap$/)
  })

  test('今天的字還沒背完就打開小考頁_提醒先背完_可回單字頁', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.gotoQuiz(undefined, '?exam=cap')

    await expect(vocab.quiz).toHaveCount(0)
    await expect(page.getByTestId('vocab-quiz-not-ready')).toContainText('還沒背完')
    await page.getByTestId('vocab-quiz-not-ready').getByRole('link').click()
    await expect(page).toHaveURL(/\/vocab\?exam=cap$/)
  })

  test('小考頁_選擇題每字一題_交卷顯示分數', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto(undefined, '?exam=cap')

    await vocab.learnAllToday()
    await vocab.quiz.getByTestId('vocab-quiz-choice').click()

    await expect(vocab.questions).toHaveCount(6)
    await expect(vocab.questions.first().getByRole('radio')).toHaveCount(4)
    await vocab.questions.first().locator('label').first().click()
    await vocab.quiz.getByTestId('vocab-quiz-submit').click()

    await expect(vocab.quiz.getByTestId('vocab-quiz-score')).toContainText('/ 6 題')
    await expect(vocab.questions.first()).toHaveAttribute('data-result', /correct|wrong/)
  })

  test('小考頁_填充題_顯示首尾字母_填對中間字母算對', async ({ page }) => {
    const vocab = new VocabPage(page)
    await vocab.goto(undefined, '?exam=cap')

    await vocab.learnAllToday()
    await vocab.quiz.getByTestId('vocab-quiz-blank').click()

    // 會考字表第 2 個字是 a few：首字 a、尾字 w，中間填 fe
    const question = vocab.questions.filter({ hasText: '一些' })
    await expect(question.getByTestId('vocab-quiz-first')).toHaveText('a')
    await expect(question.getByTestId('vocab-quiz-last')).toHaveText('w')
    await question.getByRole('textbox').fill('fe')
    await vocab.quiz.getByTestId('vocab-quiz-submit').click()

    await expect(question).toHaveAttribute('data-result', 'correct')
    await expect(vocab.quiz.getByTestId('vocab-quiz-score')).toContainText('答對 1 / 6 題')
  })
})
