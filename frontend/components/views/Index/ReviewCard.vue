<template>
    <!-- One review: its mark and where it comes from, its words (a long one is cut, « Read more » opens it), then who wrote it.
         Its own animation: the card is laid down, its stars light up one after the other, then the words and the name come -->
    <figure v-reveal="'stars'" class="review-card">
        <div class="review-card__head">
            <span v-if="review.rating" class="review-card__stars" role="img" :aria-label="t('reviewStars', { count: review.rating })">
                <i v-for="n in 5" :key="n" class="fas fa-star" :class="{ 'is-off': n > review.rating }" :style="{ '--star': n - 1 }" aria-hidden="true" />
            </span>
            <span class="review-card__source text-label"><i :class="review.source === 'google' ? 'fab fa-google' : 'fas fa-comment'" aria-hidden="true" />
                {{ t(review.source === 'google' ? 'reviewFromGoogle' : 'reviewFromClient') }}</span>
        </div>
        <blockquote class="review-card__text text-body">
            <p ref="words" :class="{ 'is-cut': !open }">{{ text }}</p>
            <button v-if="long" type="button" class="review-card__more text-label" :aria-expanded="open" @click="open = !open">
                {{ t(open ? 'reviewReadLess' : 'reviewReadMore') }}</button>
        </blockquote>
        <figcaption class="review-card__author">
            <span class="review-card__initials text-display-xs" aria-hidden="true">{{ initials }}</span>
            <a v-if="review.url" :href="review.url" target="_blank" rel="noopener" class="text-display-xs"
                :title="t('reviewAuthorOnGoogle', { name: review.author })">{{ review.author }}</a>
            <span v-else class="text-display-xs">{{ review.author }}</span>
            <span class="review-card__role text-body-s">{{ [review.role, month].filter(Boolean).join(' · ') }}</span>
        </figcaption>
    </figure>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useLang } from '@/composables/useLang'
import type { SiteReview } from '@/composables/useReviews'

// Letters after which a review probably does not fit in its 3 lines: before the browser measures it
const LONG = 130

const props = defineProps({ review: { type: Object as PropType<SiteReview>, required: true } })
const lang = useLang()
const t = lang.getTranslation

const text = computed(() => lang.current.value === 'en' ? props.review.text_en : props.review.text_fr)
const open = ref(false)
// « Read more » only when words are really hidden: measured, and again when the width changes
const words = ref<HTMLElement | null>(null)
const long = ref(text.value.length > LONG)
let observer: ResizeObserver | null = null
onMounted(() => {
    observer = new ResizeObserver(() => {
        if (words.value && !open.value) long.value = words.value.scrollHeight > words.value.clientHeight + 1
    })
    observer.observe(words.value!)
})
onBeforeUnmount(() => observer?.disconnect())

// « Zakariyah Ben Seddik » > ZS: the first letters of the first and of the last word
const initials = computed(() => {
    const names = props.review.author.trim().split(/\s+/).map(word => [...word][0] ?? '')
    return [names[0], names.length > 1 ? names.at(-1) : ''].join('').toUpperCase()
})

// « Décembre 2026 »
const month = computed(() => {
    if (!props.review.date) return ''
    const words = new Intl.DateTimeFormat(lang.current.value, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${props.review.date}T00:00:00Z`))
    return props.review.role ? words : words.charAt(0).toUpperCase() + words.slice(1)
})
</script>
