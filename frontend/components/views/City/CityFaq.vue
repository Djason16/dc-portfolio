<template>
    <!-- City page: the questions, in the wide column like the other parts of the sheet: thin lines, the icon of the topic in its mint square
         (reviews, FAQ of the home page), the mint line on the open one (day of the opening hours). One open at a time.
         Every answer stays in the HTML (hidden by CSS only): search engines and the FAQPage JSON-LD read them -->
    <div class="city-faq">
        <ul class="city-faq__list">
            <li v-for="(item, i) in items" :key="i" class="city-faq__item" :class="{ 'is-open': open === i }">
                <h3 class="city-faq__heading">
                    <button :id="`city-faq-q${i}`" type="button" class="city-faq__button" :aria-expanded="open === i" :aria-controls="`city-faq-a${i}`" @click="open = open === i ? -1 : i">
                        <span class="city-faq__icon" aria-hidden="true"><i :class="faqIcon(item.q)"></i></span>
                        <span class="city-faq__question text-display-xs">{{ keepTogether(item.q) }}</span>
                        <span class="city-faq__plus" aria-hidden="true"></span>
                    </button>
                </h3>
                <div :id="`city-faq-a${i}`" class="city-faq__panel" role="region" :aria-labelledby="`city-faq-q${i}`">
                    <p class="city-faq__answer text-body-l">{{ keepTogether(item.a) }}</p>
                </div>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import './city-faq.css'
import type { PropType } from 'vue'
import { ref } from 'vue'
import { faqIcon } from '@/utils/cities/cityFaqIcon'
import type { CityFaqEntry } from '@/utils/cities/cityTypes'
import { keepTogether } from '@/utils/display'

defineProps({
    items: { type: Array as PropType<CityFaqEntry[]>, required: true },
})

// The first answer is open; a click on the open one closes it (-1: none). The page never scrolls by itself
const open = ref(0)
</script>
