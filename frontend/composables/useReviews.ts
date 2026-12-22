import { api } from '@/utils/api'

/*
 * Client reviews of the home page (/api/reviews): the ones of Google and the ones added from the admin, the newest first.
 *   const { reviews, fetchReviews } = useReviews()   reviews.value: { shown, minRating, google, reviews }
 */
export type SiteReview = { id: string, source: 'google' | 'direct', author: string, role: string, url: string, rating: number, date: string, text_fr: string, text_en: string }
export type SiteReviews = { shown: boolean, minRating: number, google: { rating: number | null, total: number, url: string, writeUrl: string } | null, reviews: SiteReview[] }

export const useReviews = () => {
    const reviews = useState<SiteReviews>('siteReviews', () => ({ shown: false, minRating: 1, google: null, reviews: [] }))

    const fetchReviews = async () => {
        const res = await api.get('/reviews')
        if (res.success) reviews.value = { shown: res.shown, minRating: res.minRating, google: res.google, reviews: res.reviews }
        else console.warn('Reviews not loaded:', res.error)
    }

    return { reviews, fetchReviews }
}
