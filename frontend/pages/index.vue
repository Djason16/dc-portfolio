<!-- Home page: sections rendered in order by SectionLayout -->
<template>
    <SectionLayout :sections="sections" />
</template>

<script setup lang="ts">
import SectionLayout from '@/components/ui/SectionLayout/SectionLayout.vue'
import AboutMe from '@/components/views/Index/AboutMe.vue'
import Contact from '@/components/views/Index/Contact.vue'
import Faq from '@/components/views/Index/Faq.vue'
import Hero from '@/components/views/Index/Hero.vue'
import LastProject from '@/components/views/Index/LastProject.vue'
import Reviews from '@/components/views/Index/Reviews.vue'
import Services from '@/components/views/Index/Services.vue'
import Skills from '@/components/views/Index/Skills.vue'
import Tools from '@/components/views/Index/Tools.vue'
import { computed, onMounted } from 'vue'
import { useReviews } from '@/composables/useReviews'
import { useSeo } from '@/composables/useSeo'

// The reviews in the HTML for search engines, then again in the browser (the page is kept a few minutes by the caches)
const { reviews, fetchReviews } = useReviews()
await callOnce('reviews', fetchReviews)
onMounted(fetchReviews)

// Ordered list of the home page sections (components/views/Index), the same order as their links (composables/useHomeSections.ts):
// the work, what is sold, what the clients say, then who does it; the reviews only once there is one (admin > Reviews turns them off)
const sections = computed(() => [Hero, LastProject, Services, ...(reviews.value.reviews.length ? [Reviews] : []), AboutMe, Skills, Tools, Faq, Contact])

// Title, description, Open Graph... updated when the language changes (utils/seo.js)
useSeo('index')
</script>
