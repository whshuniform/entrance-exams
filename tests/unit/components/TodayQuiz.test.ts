import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import TodayQuiz from '~/components/Vocab/TodayQuiz.vue'
import type { VocabWord } from '~/types/vocab'

const pool: VocabWord[] = [
  { word: 'abandon', pos: 'v.', level: 4, zh: 'v. 放棄' },
  { word: 'accept', pos: 'v.', level: 2, zh: 'v. 接受' },
  { word: 'achieve', pos: 'v.', level: 3, zh: 'v. 達成' },
  { word: 'act', pos: 'v.', level: 1, zh: 'v. 行動' },
  { word: 'actor', pos: 'n.', level: 1, zh: 'n. 演員' },
]
const words = pool.slice(0, 2)

async function mountQuiz() {
  return mountSuspended(TodayQuiz, { props: { words, pool } })
}

describe('TodayQuiz', () => {
  it('TodayQuiz_Render_ShouldLetUserPickChoiceOrBlank', async () => {
    const wrapper = await mountQuiz()

    expect(wrapper.find('[data-test="vocab-quiz-choice"]').text()).toContain('選擇題')
    expect(wrapper.find('[data-test="vocab-quiz-blank"]').text()).toContain('填充題')
    expect(wrapper.findAll('[data-test="vocab-quiz-question"]')).toHaveLength(0)
  })

  it('TodayQuiz_PickChoice_ShouldAskEachWordWithFourMeanings', async () => {
    const wrapper = await mountQuiz()

    await wrapper.find('[data-test="vocab-quiz-choice"]').trigger('click')

    const questions = wrapper.findAll('[data-test="vocab-quiz-question"]')
    expect(questions).toHaveLength(2)
    expect(questions.map(item => item.find('[data-test="vocab-quiz-prompt"]').text()).sort()).toEqual(['abandon', 'accept'])
    expect(questions[0]!.findAll('input[type="radio"]')).toHaveLength(4)
  })

  it('TodayQuiz_ChoiceSubmit_ShouldGradeAndShowRightAnswer', async () => {
    const wrapper = await mountQuiz()
    await wrapper.find('[data-test="vocab-quiz-choice"]').trigger('click')
    const questions = wrapper.findAll('[data-test="vocab-quiz-question"]')
    // 第一題選對、第二題選錯
    for (const [i, question] of questions.entries()) {
      const prompt = question.find('[data-test="vocab-quiz-prompt"]').text()
      const answer = pool.find(item => item.word === prompt)!.zh!
      const labels = question.findAll('label')
      const pick = labels.findIndex(label => (label.text() === answer) === (i === 0))
      await question.findAll('input[type="radio"]')[pick]!.setValue(true)
    }

    await wrapper.find('[data-test="vocab-quiz-submit"]').trigger('click')

    expect(wrapper.find('[data-test="vocab-quiz-score"]').text()).toContain('答對 1 / 2 題')
    const marks = wrapper.findAll('[data-test="vocab-quiz-question"]').map(item => item.attributes('data-result'))
    expect(marks).toEqual(['correct', 'wrong'])
    expect(wrapper.findAll('[data-test="vocab-quiz-question"]')[1]!.find('[data-test="vocab-quiz-answer"]').exists()).toBe(true)
  })

  it('TodayQuiz_PickBlank_ShouldShowMeaningFirstAndLastLetter', async () => {
    const wrapper = await mountQuiz()

    await wrapper.find('[data-test="vocab-quiz-blank"]').trigger('click')

    const question = wrapper.findAll('[data-test="vocab-quiz-question"]').find(item => item.text().includes('放棄'))!
    expect(question.find('[data-test="vocab-quiz-first"]').text()).toBe('a')
    expect(question.find('[data-test="vocab-quiz-last"]').text()).toBe('n')
  })

  it('TodayQuiz_Blank_ShouldNotHintHowManyLetters', async () => {
    const wrapper = await mountSuspended(TodayQuiz, {
      props: { words: [{ word: 'abandon', zh: '放棄' }, { word: 'a little', zh: '一點' }], pool },
    })

    await wrapper.find('[data-test="vocab-quiz-blank"]').trigger('click')

    expect(wrapper.find('[data-test="vocab-quiz-hint"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('個字母')
    for (const input of wrapper.findAll('input')) {
      expect(input.attributes('maxlength')).toBeUndefined()
      expect(input.attributes('placeholder') ?? '').not.toContain('_')
      expect(input.attributes('aria-label')).not.toContain('個字母')
      expect(input.attributes('style') ?? '').not.toContain('ch')
    }
  })

  it('TodayQuiz_BlankSubmit_ShouldGradeTypedLetters', async () => {
    const wrapper = await mountQuiz()
    await wrapper.find('[data-test="vocab-quiz-blank"]').trigger('click')
    const questions = wrapper.findAll('[data-test="vocab-quiz-question"]')
    for (const question of questions) {
      await question.find('input').setValue(question.text().includes('放棄') ? 'bando' : 'xxxx')
    }

    await wrapper.find('[data-test="vocab-quiz-submit"]').trigger('click')

    expect(wrapper.find('[data-test="vocab-quiz-score"]').text()).toContain('答對 1 / 2 題')
    const wrong = wrapper.findAll('[data-test="vocab-quiz-question"]').find(item => item.attributes('data-result') === 'wrong')!
    expect(wrong.find('[data-test="vocab-quiz-answer"]').text()).toContain('accept')
  })

  it('TodayQuiz_SwitchType_ShouldGoBackToPicker', async () => {
    const wrapper = await mountQuiz()
    await wrapper.find('[data-test="vocab-quiz-choice"]').trigger('click')

    await wrapper.find('[data-test="vocab-quiz-switch"]').trigger('click')

    expect(wrapper.findAll('[data-test="vocab-quiz-question"]')).toHaveLength(0)
    expect(wrapper.find('[data-test="vocab-quiz-blank"]').exists()).toBe(true)
  })
})
