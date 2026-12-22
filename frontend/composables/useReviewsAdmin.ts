import { api, type ApiResult } from '@/utils/api'
import { useReviews } from './useReviews'

/*
 * Reviews tool of the admin (components/views/Admin/Reviews): the settings of the section, the Google listing and the reviews added.
 *   const { state, loaded, load, saveSettings, addReview, updateReview, removeReview } = useReviewsAdmin()
 * The home page follows each change (useReviews).
 */
export type ReviewsState = {
    settings: { shown: boolean, placeId: string, placeName: string, minRating: number }
    google: { key: boolean, found: number, rating: number | null, total: number, error: string }
    reviews: Record<string, any>[]
}

export const useReviewsAdmin = () => {
    const state = useState<ReviewsState>('reviewsAdmin', () => ({
        settings: { shown: true, placeId: '', placeName: '', minRating: 1 },
        google: { key: false, found: 0, rating: null, total: 0, error: '' }, reviews: [],
    }))
    const loaded = useState('reviewsAdminLoaded', () => false)
    const { fetchReviews } = useReviews()

    const read = (res: ApiResult) => {
        if (!res.success) return res
        state.value = { settings: res.settings, google: res.google, reviews: res.reviews }
        loaded.value = true
        return res
    }
    const load = async () => read(await api.get('/reviews/admin'))
    const saveSettings = async (changes: Record<string, unknown>) => {
        const res = read(await api.put('/reviews/settings', changes))
        if (res.success) fetchReviews()
        return res
    }

    // A change of the list, then the list as the server keeps it
    const change = async (request: Promise<ApiResult>) => {
        const res = await request
        if (res.success) await Promise.all([load(), fetchReviews()])
        return res
    }
    const addReview = (review: Record<string, unknown>) => change(api.post('/reviews', review))
    const updateReview = (id: string, changes: Record<string, unknown>) => change(api.put(`/reviews/${id}`, changes))
    const removeReview = (id: string) => change(api.delete(`/reviews/${id}`))

    return { state, loaded, load, saveSettings, addReview, updateReview, removeReview }
}
