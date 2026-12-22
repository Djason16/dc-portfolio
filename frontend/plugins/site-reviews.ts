import { useReviews } from '@/composables/useReviews'

// The reviews of the home page, read before the header is drawn (it has a link to them only when there are some).
// The other pages do not need them: pages/index.vue reads them when the visitor comes to the home page
export default defineNuxtPlugin(async () => {
    if (useRequestURL().pathname === '/') await callOnce('reviews', useReviews().fetchReviews)
})
