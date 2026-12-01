import { describe, it, expect } from 'vitest'
import { blankPattern, buildChoiceQuestions, checkBlank, shuffle } from '~/utils/vocab-quiz'
import type { VocabWord } from '~/types/vocab'

/** 固定的「亂數」，測試結果才會一樣 */
function seeded(seed = 1) {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

const pool: VocabWord[] = [
  { word: 'able', pos: 'adj.', level: 1, zh: 'adj. 能夠的' },
  { word: 'abandon', pos: 'v.', level: 4, zh: 'v. 放棄；拋棄' },
  { word: 'ability', pos: 'n.', level: 1, zh: 'n. 能力' },
  { word: 'abroad', pos: 'adv.', level: 2, zh: 'adv. 在國外' },
  { word: 'accept', pos: 'v.', level: 2, zh: 'v. 接受' },
  { word: 'achieve', pos: 'v.', level: 3, zh: 'v. 達成' },
  { word: 'act', pos: 'v./n.', level: 1, zh: 'v. 行動；n. 行為' },
  { word: 'actor', pos: 'n.', level: 1, zh: 'n. 演員' },
]

describe('blankPattern', () => {
  it('blankPattern_NormalWord_ShouldKeepFirstAndLastLetter', () => {
    expect(blankPattern('abandon')).toEqual({ first: 'a', last: 'n', hidden: 'bando', slots: ['_', '_', '_', '_', '_'] })
  })

  it('blankPattern_WordWithDerivedForm_ShouldUseHeadword', () => {
    expect(blankPattern('accomplish(ment)')).toMatchObject({ first: 'a', last: 'h', hidden: 'ccomplis' })
  })

  it('blankPattern_PhraseWithSpaceOrHyphen_ShouldShowSpaceAndHyphen', () => {
    expect(blankPattern('a little').slots).toEqual([' ', '_', '_', '_', '_', '_'])
    expect(blankPattern('T-shirt')).toMatchObject({ first: 'T', last: 't', hidden: 'shir', slots: ['-', '_', '_', '_', '_'] })
  })

  it('blankPattern_TwoLetters_ShouldHideOnlyLastLetter', () => {
    expect(blankPattern('go')).toEqual({ first: 'g', last: '', hidden: 'o', slots: ['_'] })
    expect(blankPattern('a.m.')).toEqual({ first: 'a', last: '', hidden: 'm', slots: ['.', '_', '.'] })
  })

  it('blankPattern_EndsWithDot_ShouldKeepLastLetterAndDot', () => {
    expect(blankPattern('Mrs.')).toEqual({ first: 'M', last: 's.', hidden: 'r', slots: ['_'] })
  })

  it('blankPattern_OneLetter_ShouldHideWholeWord', () => {
    expect(blankPattern('a/an')).toEqual({ first: '', last: '', hidden: 'a', slots: ['_'] })
  })
})

describe('checkBlank', () => {
  it('checkBlank_RightLetters_ShouldBeCorrect', () => {
    expect(checkBlank('abandon', 'bando')).toBe(true)
  })

  it('checkBlank_CaseAndSpaces_ShouldBeIgnored', () => {
    expect(checkBlank('abandon', ' BanDo ')).toBe(true)
    expect(checkBlank('a little', 'littl')).toBe(true)
  })

  it('checkBlank_TypedWholeWord_ShouldAlsoBeCorrect', () => {
    expect(checkBlank('abandon', 'abandon')).toBe(true)
  })

  it('checkBlank_WrongOrEmpty_ShouldBeWrong', () => {
    expect(checkBlank('abandon', 'band')).toBe(false)
    expect(checkBlank('abandon', '')).toBe(false)
  })
})

describe('shuffle', () => {
  it('shuffle_AnyOrder_ShouldKeepSameItemsAndNotChangeInput', () => {
    const list = [1, 2, 3, 4, 5]

    const result = shuffle(list, seeded())

    expect([...result].sort()).toEqual(list)
    expect(list).toEqual([1, 2, 3, 4, 5])
  })
})

describe('buildChoiceQuestions', () => {
  it('buildChoiceQuestions_EachWord_ShouldHaveFourDifferentMeaningsIncludingAnswer', () => {
    const words = pool.slice(0, 3)

    const questions = buildChoiceQuestions(words, pool, seeded())

    expect(questions.map(item => item.word.word).sort()).toEqual(['abandon', 'ability', 'able'])
    for (const question of questions) {
      expect(question.options).toHaveLength(4)
      expect(new Set(question.options).size).toBe(4)
      expect(question.options[question.answer]).toBe(question.word.zh)
    }
  })

  it('buildChoiceQuestions_SamePosAvailable_ShouldPickSamePosDistractors', () => {
    const questions = buildChoiceQuestions([pool[1]!], pool, seeded())

    // abandon 是動詞，字庫裡剛好有 3 個別的動詞
    expect(questions[0]!.options.every(option => option.startsWith('v.'))).toBe(true)
  })

  it('buildChoiceQuestions_SmallPool_ShouldUseFewerOptions', () => {
    const questions = buildChoiceQuestions([pool[0]!], pool.slice(0, 2), seeded())

    expect(questions[0]!.options).toHaveLength(2)
  })

  it('buildChoiceQuestions_WordWithoutMeaning_ShouldBeSkipped', () => {
    const questions = buildChoiceQuestions([{ word: 'zzz' }, pool[0]!], pool, seeded())

    expect(questions.map(item => item.word.word)).toEqual(['able'])
  })
})
