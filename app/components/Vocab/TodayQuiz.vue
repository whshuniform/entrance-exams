<template>
  <div data-test="vocab-quiz" :class="$style['today-quiz']">
    <div v-if="!mode" :class="$style['today-quiz__picker']">
      <p :class="$style['today-quiz__intro']">今天的 {{ words.length }} 個字都背完了，考考自己吧！選一種題型：</p>
      <div :class="$style['today-quiz__types']">
        <button
          v-for="item in TYPES"
          :key="item.value"
          type="button"
          :data-test="`vocab-quiz-${item.value}`"
          :class="$style['today-quiz__type']"
          @click="start(item.value)"
        >
          <strong :class="$style['today-quiz__type-name']">{{ item.label }}</strong>
          <small :class="$style['today-quiz__type-hint']">{{ item.hint }}</small>
        </button>
      </div>
    </div>

    <template v-else>
      <div :class="$style['today-quiz__bar']">
        <span :class="$style['today-quiz__mode']">{{ currentType.label }}・{{ currentType.hint }}</span>
        <Button data-test="vocab-quiz-switch" size="small" text label="換題型" @click="mode = undefined" />
      </div>

      <p v-if="submitted" data-test="vocab-quiz-score" :class="$style['today-quiz__score']">
        答對 {{ score }} / {{ total }} 題<span v-if="score === total">，全對！</span>
      </p>

      <ol :class="$style['today-quiz__list']">
        <template v-if="mode === 'choice'">
          <li
            v-for="(question, i) in choiceQuestions"
            :key="question.word.word"
            data-test="vocab-quiz-question"
            :data-result="resultOf(i)"
            :class="questionClass(i)"
          >
            <p :class="$style['today-quiz__head']">
              <span :class="$style['today-quiz__no']">{{ i + 1 }}.</span>
              <span data-test="vocab-quiz-prompt" :class="$style['today-quiz__word']">{{ question.word.word }}</span>
              <span v-if="submitted" :class="$style['today-quiz__mark']" aria-hidden="true">{{ isCorrect(i) ? '✓' : '✗' }}</span>
            </p>
            <div :class="$style['today-quiz__options']">
              <div
                v-for="(option, j) in question.options"
                :key="option"
                :class="[$style['today-quiz__option'], submitted && j === question.answer && $style['today-quiz__option--answer']]"
              >
                <RadioButton
                  v-model="choices[i]"
                  :input-id="`${uid}-${i}-${j}`"
                  :name="`${uid}-${i}`"
                  :value="j"
                  :disabled="submitted"
                />
                <label :for="`${uid}-${i}-${j}`" :class="$style['today-quiz__option-text']">{{ option }}</label>
              </div>
            </div>
            <p v-if="submitted && !isCorrect(i)" data-test="vocab-quiz-answer" :class="$style['today-quiz__answer']">
              答案：{{ question.options[question.answer] }}
            </p>
          </li>
        </template>

        <template v-else>
          <li
            v-for="(question, i) in blankQuestions"
            :key="question.word.word"
            data-test="vocab-quiz-question"
            :data-result="resultOf(i)"
            :class="questionClass(i)"
          >
            <p :class="$style['today-quiz__head']">
              <span :class="$style['today-quiz__no']">{{ i + 1 }}.</span>
              <span data-test="vocab-quiz-prompt" :class="$style['today-quiz__meaning']">{{ question.word.zh }}</span>
              <span v-if="submitted" :class="$style['today-quiz__mark']" aria-hidden="true">{{ isCorrect(i) ? '✓' : '✗' }}</span>
            </p>
            <div :class="$style['today-quiz__blank']">
              <span data-test="vocab-quiz-first" :class="$style['today-quiz__letter']">{{ question.pattern.first }}</span>
              <InputText
                v-model="typed[i]"
                :maxlength="question.pattern.slots.length"
                :placeholder="question.pattern.slots.join('')"
                :disabled="submitted"
                :aria-label="`第 ${i + 1} 題，填中間 ${question.pattern.hidden.length} 個字母`"
                autocapitalize="off"
                autocomplete="off"
                autocorrect="off"
                spellcheck="false"
                :style="{ width: `calc(${question.pattern.slots.length}ch + 1.5em)` }"
                :class="$style['today-quiz__input']"
              />
              <span data-test="vocab-quiz-last" :class="$style['today-quiz__letter']">{{ question.pattern.last }}</span>
              <small data-test="vocab-quiz-hint" :class="$style['today-quiz__hint']">{{ blankHint(question.pattern) }}</small>
            </div>
            <p v-if="submitted && !isCorrect(i)" data-test="vocab-quiz-answer" :class="$style['today-quiz__answer']">
              答案：{{ lookupWord(question.word.word) }}
            </p>
          </li>
        </template>
      </ol>

      <div :class="$style['today-quiz__actions']">
        <Button v-if="!submitted" data-test="vocab-quiz-submit" label="交卷" @click="submitted = true" />
        <Button v-else data-test="vocab-quiz-retry" label="再考一次" @click="start(mode)" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { VocabWord } from '~/types/vocab'
import type { BlankPattern, ChoiceQuestion } from '~/utils/vocab-quiz'

type QuizType = 'choice' | 'blank'

const TYPES: { value: QuizType, label: string, hint: string }[] = [
  { value: 'choice', label: '選擇題', hint: '看英文，選中文意思' },
  { value: 'blank', label: '填充題', hint: '看中文，填中間的字母' },
]

const props = defineProps<{
  /** 今天背的字，每個字出一題 */
  words: VocabWord[]
  /** 整份字表，選擇題的錯誤選項從這裡挑 */
  pool: VocabWord[]
}>()

const uid = useId()
const mode = ref<QuizType>()
const submitted = ref(false)
const choiceQuestions = ref<ChoiceQuestion[]>([])
const blankQuestions = ref<{ word: VocabWord, pattern: BlankPattern }[]>([])
/** 選擇題每題選的選項位置 */
const choices = ref<(number | undefined)[]>([])
/** 填充題每題填的字母 */
const typed = ref<string[]>([])

const currentType = computed(() => TYPES.find(item => item.value === mode.value)!)
const total = computed(() => (mode.value === 'choice' ? choiceQuestions.value.length : blankQuestions.value.length))
const score = computed(() => Array.from({ length: total.value }, (_, i) => isCorrect(i)).filter(Boolean).length)

/** 開始考（或再考一次）：重新洗牌出題、清掉作答 */
function start(type: QuizType) {
  mode.value = type
  submitted.value = false
  choices.value = []
  typed.value = []
  if (type === 'choice') {
    choiceQuestions.value = buildChoiceQuestions(props.words, props.pool)
  } else {
    blankQuestions.value = shuffle(props.words).map(word => ({ word, pattern: blankPattern(word.word) }))
  }
}

/** 填充題要填幾個字母；片語提醒中間有空格 */
function blankHint(pattern: BlankPattern) {
  return `${pattern.hidden.length} 個字母${pattern.slots.includes(' ') ? '，含空格' : ''}`
}

function isCorrect(i: number) {
  if (mode.value === 'choice') return choices.value[i] === choiceQuestions.value[i]?.answer
  const question = blankQuestions.value[i]
  return Boolean(question) && checkBlank(question!.word.word, typed.value[i] ?? '')
}

function resultOf(i: number) {
  if (!submitted.value) return undefined
  return isCorrect(i) ? 'correct' : 'wrong'
}

const style = useCssModule()
function questionClass(i: number) {
  return [style['today-quiz__question'], submitted.value && !isCorrect(i) && style['today-quiz__question--wrong']]
}
</script>

<style module lang="scss">
@use '@/assets/css/mixins' as *;

.today-quiz {
  &__intro {
    margin: 0 0 0.75rem;
  }

  &__types {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.75rem;
  }

  // 兩種題型像兩張可以點的小卡
  &__type {
    padding: 0.9rem 1rem;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
    background: var(--color-card);
    border: 2px solid var(--color-ink);
    border-radius: var(--radius-sketch);
    box-shadow: 2px 3px 0 var(--color-ink);
    font-family: inherit;
    color: var(--color-ink);
    text-align: left;
    cursor: pointer;
    transition: transform 0.1s, box-shadow 0.1s;

    &:hover {
      background: color-mix(in srgb, var(--color-marker) 35%, var(--color-card));
    }

    &:active {
      box-shadow: 0 1px 0 var(--color-ink);
      transform: translate(2px, 2px);
    }
  }

  &__type-name {
    font-size: 1.2rem;
  }

  &__type-hint {
    font-size: 0.85rem;
    color: var(--color-pencil);
  }

  &__bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 1rem;
  }

  &__mode {
    font-weight: 700;
  }

  // 分數用紅筆寫在最上面，像老師改考卷
  &__score {
    margin: 0.5rem 0;
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--color-pen-red);
  }

  &__list {
    margin: 0.5rem 0 0;
    padding: 0;
    list-style: none;
  }

  &__question {
    padding: 0.75rem 0;
    border-bottom: 1px dashed var(--color-paper-line);
  }

  &__head {
    margin: 0 0 0.4rem;
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }

  &__no {
    font-weight: 700;
    color: var(--color-ink-soft);
  }

  &__word {
    font-size: 1.3rem;
    font-weight: 700;
  }

  &__meaning {
    color: var(--color-meaning);
  }

  &__mark {
    margin-left: auto;
    font-size: 1.4rem;
    font-weight: 700;
    line-height: 1;
    color: var(--color-pen-red);
  }

  &__options {
    padding-left: 1.5rem;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.4rem 1rem;
  }

  &__option {
    display: flex;
    align-items: center;
    gap: 0.5rem;

    // 批改後把正確答案用紅筆圈起來
    &--answer {
      border-radius: var(--radius-sketch-alt);
      box-shadow: 0 0 0 2px var(--color-pen-red);
    }
  }

  &__option-text {
    min-width: 0;
    font-size: 0.95rem;
    cursor: pointer;
  }

  &__blank {
    padding-left: 1.5rem;
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  &__letter {
    font-size: 1.4rem;
    font-weight: 700;
  }

  &__hint {
    margin-left: 0.25rem;
    font-size: 0.8rem;
    color: var(--color-pencil);
  }

  &__input {
    max-width: 100%;
    font-size: 1.2rem;
    letter-spacing: 0.1em;
  }

  &__answer {
    margin: 0.4rem 0 0;
    padding-left: 1.5rem;
    font-weight: 700;
    color: var(--color-pen-red);
  }

  &__actions {
    margin-top: 1rem;
    text-align: center;
  }

  @include respond-to('xs') {
    &__types,
    &__options {
      grid-template-columns: 1fr;
    }

    &__options,
    &__blank,
    &__answer {
      padding-left: 0;
    }
  }
}
</style>
