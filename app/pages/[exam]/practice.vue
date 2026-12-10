<template>
  <HomeShell
    :source="exam.source"
    title="作試題"
    subtitle="選好作答方式和科目，像真的考試一樣一頁一題作答。交卷馬上批改：整份考卷看級分和全國名次（會考看標示），隨機抽題看答對率。"
    :back="{ to: `/${exam.id}`, label: exam.name }"
  >
    <HomeQuizSetup :exam="exam.id" @start="onStart" />
  </HomeShell>
</template>

<script setup lang="ts">
import { findExam } from '~/data/catalog'
import type { QuizConfig } from '~/types/quiz'

// 還沒有試卷的考試沒有作試題頁
definePageMeta({ validate: route => !!findExam(String(route.params.exam))?.papers.length })

const route = useRoute()
const exam = findExam(String(route.params.exam))!

usePageSeo({
  title: `${exam.fullName} 作試題`,
  description: `${exam.fullName}考古題線上作答：選科目，整份考卷或從幾個年度隨機抽題，可以計時。交卷馬上批改，看${exam.id === 'cap' ? '等級標示' : '級分、名次'}和每題答對率。`,
  path: `/${exam.id}/practice`,
  examId: exam.id,
  breadcrumbs: [{ name: exam.name, path: `/${exam.id}` }, { name: '作試題', path: `/${exam.id}/practice` }],
})

function onStart(config: QuizConfig) {
  navigateTo({ path: '/quiz', query: toQuizQuery(config) })
}
</script>
