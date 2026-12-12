import { describe, it, expect } from 'vitest'
import type { ExamKind, QuizPaper } from '~/types/quiz'
import {
  SITE_NAME,
  SITE_PAGES,
  absoluteUrl,
  breadcrumbJsonLd,
  examDescription,
  ogImageFor,
  pageTitle,
  robotsTxt,
  sitemapXml,
  websiteJsonLd,
} from '#shared/utils/seo'

const SITE = 'https://whshuniform.github.io/entrance-exams'

/** 只帶 SEO 用得到的欄位，其他給空值 */
function paper(id: string, subject: string, year: number): QuizPaper {
  return { id, subject, year, exam: '學測', curriculum: '108課綱', minutes: 90, fullMarks: 100, stats: {} as QuizPaper['stats'], parts: [] }
}

const gsat: ExamKind = {
  id: 'gsat',
  name: '大學學測',
  fullName: '大學學科能力測驗',
  source: '大學入學考試中心',
  papers: [paper('chinese', '國語文綜合能力測驗', 111), paper('chinese', '國語文綜合能力測驗', 115), paper('english', '英文', 83), paper('math-a', '數學A', 112)],
}

describe('seo', () => {
  describe('absoluteUrl', () => {
    it('absoluteUrl_HomePath_ShouldEndWithSlash', () => {
      expect(absoluteUrl(SITE, '/')).toBe(`${SITE}/`)
    })

    it('absoluteUrl_PagePath_ShouldAddTrailingSlash', () => {
      // GitHub Pages 把 /gsat 轉址到 /gsat/，正式網址直接用有斜線的，避免爬蟲多跳一次
      expect(absoluteUrl(SITE, '/gsat/practice')).toBe(`${SITE}/gsat/practice/`)
    })

    it('absoluteUrl_FilePath_ShouldKeepAsIs', () => {
      expect(absoluteUrl(SITE, '/og/gsat.png')).toBe(`${SITE}/og/gsat.png`)
    })

    it('absoluteUrl_SiteWithTrailingSlash_ShouldNotDoubleSlash', () => {
      expect(absoluteUrl(`${SITE}/`, '/gsat')).toBe(`${SITE}/gsat/`)
    })
  })

  describe('pageTitle', () => {
    it('pageTitle_NoTitle_ShouldUseSiteNameWithTagline', () => {
      expect(pageTitle()).toBe(`${SITE_NAME}｜學測、分科、會考歷屆試題線上練習`)
    })

    it('pageTitle_PageTitle_ShouldKeepFullNameFirstThenSiteName', () => {
      expect(pageTitle('大學學科能力測驗 作試題')).toBe(`大學學科能力測驗 作試題｜${SITE_NAME}`)
    })
  })

  describe('examDescription', () => {
    it('examDescription_Gsat_ShouldListYearRangeAndSubjectsOnce', () => {
      expect(examDescription(gsat)).toBe(
        '大學學科能力測驗（大學學測）83–115 學年度歷屆考古題免費線上練習：國語文綜合能力測驗、英文、數學A。整份考卷或隨機抽題、可計時，交卷馬上批改。',
      )
    })

    it('examDescription_ManySubjects_ShouldListFirstSixThenCount', () => {
      const subjects = ['國文', '英文', '數學甲', '數學乙', '物理', '化學', '生物', '歷史']
      const exam = { ...gsat, papers: subjects.map(name => paper(name, name, 110)) }

      expect(examDescription(exam)).toContain('：國文、英文、數學甲、數學乙、物理、化學等 8 科。')
    })

    it('examDescription_NoPapers_ShouldNotMentionYears', () => {
      expect(examDescription({ ...gsat, papers: [] })).toBe('大學學科能力測驗（大學學測）歷屆考古題免費線上練習。')
    })
  })

  describe('ogImageFor', () => {
    it('ogImageFor_KnownExam_ShouldUseExamImage', () => {
      expect(ogImageFor(SITE, 'cap')).toBe(`${SITE}/og/cap.png`)
    })

    it('ogImageFor_NoExam_ShouldUseSiteImage', () => {
      expect(ogImageFor(SITE)).toBe(`${SITE}/og/site.png`)
    })
  })

  describe('sitemapXml', () => {
    it('sitemapXml_Pages_ShouldListAbsoluteUrlsWithLastmod', () => {
      const xml = sitemapXml(SITE, ['/', '/gsat'], '2026-12-10')

      expect(xml).toBe([
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        `  <url><loc>${SITE}/</loc><lastmod>2026-12-10</lastmod></url>`,
        `  <url><loc>${SITE}/gsat/</loc><lastmod>2026-12-10</lastmod></url>`,
        '</urlset>',
        '',
      ].join('\n'))
    })

    it('sitemapXml_UrlWithAmpersand_ShouldEscape', () => {
      expect(sitemapXml('https://a.example/x&y', ['/'], '2026-12-10')).toContain('<loc>https://a.example/x&amp;y/</loc>')
    })
  })

  describe('robotsTxt', () => {
    it('robotsTxt_Site_ShouldAllowAllAndPointToSitemap', () => {
      expect(robotsTxt(SITE)).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
    })
  })

  describe('SITE_PAGES', () => {
    it('SITE_PAGES_ShouldNotIncludeQuizPage', () => {
      // 作答頁內容看網址參數、只在瀏覽器畫，不放進 sitemap
      expect(SITE_PAGES).not.toContain('/quiz')
    })

    it('SITE_PAGES_ShouldIncludeHomeExamAndPracticePages', () => {
      expect(SITE_PAGES).toEqual(expect.arrayContaining(['/', '/gsat', '/gsat/practice', '/ast', '/ast/practice', '/cap', '/cap/practice', '/vocab']))
    })
  })

  describe('JSON-LD', () => {
    it('websiteJsonLd_Site_ShouldDescribeChineseWebsite', () => {
      expect(websiteJsonLd(SITE, '說明')).toEqual({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        'name': SITE_NAME,
        'url': `${SITE}/`,
        'description': '說明',
        'inLanguage': 'zh-TW',
      })
    })

    it('breadcrumbJsonLd_Trail_ShouldNumberItemsFromOne', () => {
      expect(breadcrumbJsonLd(SITE, [{ name: '首頁', path: '/' }, { name: '大學學測', path: '/gsat' }])).toEqual({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': '首頁', 'item': `${SITE}/` },
          { '@type': 'ListItem', 'position': 2, 'name': '大學學測', 'item': `${SITE}/gsat/` },
        ],
      })
    })
  })
})
