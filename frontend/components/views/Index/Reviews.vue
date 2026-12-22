<template>
    <!-- Home page: what the clients say, the reviews of Google and the ones added in admin > Reviews together (useReviews);
         left out of the page by pages/index.vue while there is none, or when the section is turned off -->
    <section id="reviews" class="reviews-section" aria-labelledby="reviews-title">
        <SectionHead id="reviews-title" reveal="settle" :label="t('reviewsLabel')" :title="t('reviewsTitle')" :text="mark" />

        <ul class="reviews-list" :class="[`reviews-list--${columns}`, { 'slide-line': list.length > 1 }]" @scroll.passive="follow">
            <li v-for="(review, i) in list" :key="review.id" class="reviews-list__item">
                <ReviewCard :review="review" :style="{ '--reveal-delay': `calc(var(--reveal-stagger) * ${i % columns})` }" />
            </li>
        </ul>
        <SlideMarks :count="list.length" :current="current" />

        <!-- Where the reviews come from and how they are chosen (French Consumer Code, art. L.111-7-2), then the listing -->
        <div v-reveal="'settle'" class="reviews-foot">
            <p class="reviews-foot__note text-body-s">{{ note }}</p>
            <div class="reviews-foot__actions">
                <HeroButton v-if="google?.url" :href="google.url" target="_blank" rel="noopener" iconClass="fab fa-google" :label="t('reviewsOnGoogle')" />
                <HeroButton v-if="google" :href="google.writeUrl" target="_blank" rel="noopener" iconClass="fas fa-pen" :label="t('reviewsWrite')" />
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import SlideMarks from '@/components/ui/Nav/SlideMarks.vue'
import SectionHead from '@/components/ui/SectionLayout/SectionHead.vue'
import ReviewCard from '@/components/views/Index/ReviewCard.vue'
import { useLang } from '@/composables/useLang'
import { useReviews } from '@/composables/useReviews'
import { useSlideLine } from '@/composables/useSlideLine'

const lang = useLang()
const t = lang.getTranslation
const { reviews } = useReviews()
const list = computed(() => reviews.value.reviews)
const google = computed(() => reviews.value.google)

// Cards per line on a computer: 4 make two lines of two, never three and one
const columns = computed(() => list.value.length === 4 ? 2 : Math.min(3, list.value.length))

// Phone: the cards slide under the finger
const { current, follow } = useSlideLine(() => list.value.length)

// The mark of the listing, beside the title
const mark = computed(() => {
    const { rating, total } = google.value ?? {}
    return rating && total ? t('reviewsGoogleMark', { rating: rating.toLocaleString(lang.current.value), count: total }) : ''
})

const note = computed(() => {
    const fromGoogle = list.value.some(review => review.source === 'google')
    const fromClients = list.value.some(review => review.source === 'direct')
    return [
        t(fromGoogle && fromClients ? 'reviewsNoteBoth' : fromGoogle ? 'reviewsNoteGoogle' : 'reviewsNoteDirect'),
        fromGoogle && reviews.value.minRating > 1 ? t('reviewsNoteMin', { count: reviews.value.minRating }) : '',
        list.value.length > 1 ? t('reviewsNoteOrder') : '',
    ].filter(Boolean).join(' ')
})
</script>
