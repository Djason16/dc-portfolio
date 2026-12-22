<!-- Summary of a legal page: beside the document on a computer; on tablet and phone, a bar that stays under the header with the article
     being read, its list opens over the document. The line under it follows the reading -->
<template>
    <nav ref="root" class="legal-summary" :class="{ 'is-open': unfolded }" :aria-label="t('legalSummary')" @keydown.esc="unfolded = false">
        <button type="button" class="legal-summary__bar" :aria-expanded="unfolded" aria-controls="legal-summary" :title="t('legalSummary')" @click="unfolded = !unfolded">
            <span class="legal-summary__now text-body">{{ articles[rank]?.title ?? t('legalSummary') }}</span>
            <span v-if="rank >= 0" class="legal-summary__count text-body-s">{{ t('legalProgress', { n: rank + 1, total: articles.length }) }}</span>
            <span class="legal-summary__plus" aria-hidden="true"></span>
        </button>
        <p class="legal-summary__label">
            <span class="eyebrow">{{ t('legalSummary') }}</span>
            <span v-if="rank >= 0" class="legal-summary__count text-body-s">{{ t('legalProgress', { n: rank + 1, total: articles.length }) }}</span>
        </p>
        <span class="legal-summary__track" aria-hidden="true"><span :style="{ transform: `scaleX(${(rank + 1) / articles.length})` }"></span></span>
        <ol id="legal-summary" class="legal-summary__list">
            <li v-for="(article, i) in articles" :key="article.id">
                <a :href="`#${article.id}`" :title="article.title" class="legal-summary__link text-body" :class="{ 'is-read': i < rank }"
                    :aria-current="i === rank ? 'location' : undefined" @click.prevent="choose(article.id)">{{ article.title }}</a>
            </li>
        </ol>
    </nav>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useLang } from '@/composables/useLang'

const props = defineProps({
    articles: { type: Array as PropType<{ id: string, title: string }[]>, required: true },
    // Id of the article being read, empty before the first one
    reading: { type: String, default: '' },
})
const emit = defineEmits<{ choose: [id: string] }>()

const { getTranslation: t } = useLang()
const rank = computed(() => props.articles.findIndex(article => article.id === props.reading))

const root = ref<HTMLElement | null>(null)
const unfolded = ref(false)
const choose = (id: string) => {
    unfolded.value = false
    emit('choose', id)
}

// A touch or a click beside the open list closes it (pointerdown: a phone sends no click on a plain text)
const closeBeside = (e: Event) => { if (!root.value?.contains(e.target as Node)) unfolded.value = false }
onMounted(() => document.addEventListener('pointerdown', closeBeside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeBeside))
</script>
