<template>
  <AppHeader title="單字小考" :back="back" />
  <main data-test="vocab-quiz-page" :data-ready="ready" :class="['container', $style['vocab-quiz-page']]">
    <section :class="$style['vocab-quiz-page__card']">
      <p :class="$style['vocab-quiz-page__exam']">
        <strong :class="$style['vocab-quiz-page__exam-name']">{{ examKind.name }}</strong>必背單字
      </p>
      <VocabTodayQuiz v-if="todayDone" :words="plan.words" :pool="exam.words" />
      <p v-else data-test="vocab-quiz-not-ready" :class="$style['vocab-quiz-page__empty']">
        今天的字還沒背完，背完再來考吧。
        <NuxtLink :to="back.to" :class="$style['vocab-quiz-page__link']">回背單字</NuxtLink>
      </p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { findExam } from '~/data/catalog'
import { vocabExams } from '~/data/vocab'

const { exam, examId, plan, todayDone } = useVocabPlan(vocabExams)

// 網址帶 ?exam=gsat|cap，考的是那個考試今天的字
const route = useRoute()
const queryExam = vocabExams.find(item => item.id === route.query.exam)
if (queryExam) examId.value = queryExam.id

/** 選到的考試在考試選單裡的資料（名稱、全名） */
const examKind = computed(() => findExam(examId.value)!)
/** header 的返回鍵回到同一個考試的背單字頁 */
const back = computed(() => ({ to: `/vocab?exam=${examKind.value.id}`, label: '背單字' }))

// 每個人今天的字不同，不讓搜尋引擎收錄
usePageSeo({
  title: () => `${examKind.value.fullName} 單字小考`,
  description: () => `${examKind.value.fullName}必背單字小考：背完今天的字，用選擇題或填充題考考自己。`,
  path: '/vocab/quiz',
  examId: () => examKind.value.id,
  noindex: true,
})

/** 畫面可以操作了（E2E 等這個再點選） */
const ready = ref(false)
onMounted(() => {
  ready.value = true
})
</script>

<style module lang="scss">
@use '@/assets/css/mixins' as *;

.vocab-quiz-page {
  max-width: 51rem;
  margin: 0 auto;
  padding: 1.5rem 3.5rem 3rem;

  // 白色卡片蓋住 body 的筆記本橫線
  &__card {
    padding: 1.25rem 1.5rem 1.5rem;

    @include sketch-border(2px);

    background: var(--color-card);
    box-shadow: var(--shadow-sketch);
  }

  &__exam {
    margin: 0 0 1rem;
    font-size: 1.1rem;
  }

  &__exam-name {
    margin-right: 0.25em;
    padding: 0 0.2em;
    background: linear-gradient(transparent 55%, var(--color-marker) 55%, var(--color-marker) 90%, transparent 90%);
  }

  &__empty {
    margin: 0;
    line-height: 1.8;
  }

  &__link {
    margin-left: 0.5em;
    font-weight: 700;
    color: var(--color-ink);
  }

  @include respond-to('xs') {
    width: 100%;
    padding: 1rem 0.75rem 2rem;

    &__card {
      padding: 1rem 0.9rem 1.25rem;
    }
  }
}
</style>
