import type { VocabWord } from '~/types/vocab'

/** 填充題：顯示首尾字母，中間每個字母一格；空白、連字號、撇號照樣顯示 */
export interface BlankPattern {
  first: string
  last: string
  /** 要填的字母（不含空白、連字號） */
  hidden: string
  /** 中間每一格：'_' 是要填的字母，其他是照樣顯示的符號 */
  slots: string[]
}

const isLetter = (char: string) => /[a-z]/i.test(char)
const lettersOf = (text: string) => [...text].filter(isLetter).join('').toLowerCase()

/**
 * 「abandon」→ a _ _ _ _ _ n。只有兩個字母時留第一個字母，一個字母時整個要填。
 * 字表寫法「accomplish(ment)」「a/an」用主要的字（括號、斜線前）。
 */
export function blankPattern(word: string): BlankPattern {
  const head = lookupWord(word)
  const letters = [...head].flatMap((char, i) => (isLetter(char) ? [i] : []))
  // 首字母（含前面的符號）和尾字母（含後面的符號，例如 Mrs. 的句點）照樣顯示
  const firstEnd = letters.length >= 2 ? letters[0]! + 1 : 0
  const lastStart = letters.length >= 3 ? letters.at(-1)! : head.length
  const middle = head.slice(firstEnd, lastStart)
  return {
    first: head.slice(0, firstEnd),
    last: head.slice(lastStart),
    hidden: lettersOf(middle),
    slots: [...middle].map(char => (isLetter(char) ? '_' : char)),
  }
}

/** 填的字母對不對：不分大小寫、空白與連字號不算；打了整個字也算對 */
export function checkBlank(word: string, typed: string) {
  const answer = lettersOf(typed)
  if (!answer) return false
  return answer === blankPattern(word).hidden || answer === lettersOf(lookupWord(word))
}

/** 洗牌（不改原陣列）；random 可換成固定的，測試才會一樣 */
export function shuffle<T>(list: readonly T[], random: () => number = Math.random) {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/** 選擇題：看英文選中文 */
export interface ChoiceQuestion {
  word: VocabWord
  /** 中文意思選項 */
  options: string[]
  /** 正確選項的位置 */
  answer: number
}

const OPTION_COUNT = 4

/** 字表詞性欄的第一個詞性，例如 "v./(n.)" → "v" */
const mainPos = (item: VocabWord) => (item.pos ?? item.zh?.match(/^([a-z]+)\./)?.[1] ?? '').split('/')[0]!.replace(/[().\s]/g, '')

/**
 * 每個字出一題，題目順序打亂。錯的選項從整份字表挑，先挑同詞性的，
 * 中文意思不能跟答案一樣；沒有中文意思的字不出題。
 */
export function buildChoiceQuestions(words: VocabWord[], pool: VocabWord[], random: () => number = Math.random): ChoiceQuestion[] {
  return shuffle(words.filter(item => item.zh), random).map((word) => {
    const others = pool.filter(item => item.zh && item.word !== word.word && item.zh !== word.zh)
    const pos = mainPos(word)
    const samePos = shuffle(others.filter(item => mainPos(item) === pos), random)
    const rest = shuffle(others.filter(item => mainPos(item) !== pos), random)
    const wrong: string[] = []
    for (const item of [...samePos, ...rest]) {
      if (wrong.length === OPTION_COUNT - 1) break
      if (!wrong.includes(item.zh!)) wrong.push(item.zh!)
    }
    const options = shuffle([word.zh!, ...wrong], random)
    return { word, options, answer: options.indexOf(word.zh!) }
  })
}
