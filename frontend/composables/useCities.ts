import { api } from '@/utils/api'
import type { City, CityFaqTemplate } from '@/utils/cities/cityTypes'
import type { CitySimilarity } from '@/utils/cities/citySimilarity'

/*
 * Cities of the pages /creation-site-internet/<slug>/ in the admin (admin > Villes), shared by its modals (useState):
 *   const { cities, faqs, fetchCities, addCity, updateCity, refreshCity, refreshAll, followRefresh, removeCity, reorder, saveFaq,
 *       removeFaq } = useCities()
 * Every call answers like api.ts ({ success, error? }); the list is loaded again after a change (similarity of every city).
 */
export type AdminCity = City & { similarity?: CitySimilarity }

export const useCities = () => {
    const cities = useState<AdminCity[]>('adminCities', () => [])
    const faqs = useState<CityFaqTemplate[]>('adminCityFaqs', () => [])
    const loaded = useState('adminCitiesLoaded', () => false)

    const fetchCities = async () => {
        const res = await api.get('/cities')
        if (res.success) cities.value = res.cities, faqs.value = res.faqs, loaded.value = true
        return res
    }
    // After a change: the list again (the similarity of the other cities changes too)
    const then = async (res: Awaited<ReturnType<typeof api.get>>) => (res.success && await fetchCities(), res)

    // Refresh of every city (Refresh all, or after a new billing address): followed until it ends, step(done, total) at each
    // look, then the list again; false when the server stopped answering
    const followRefresh = async (step: (done: number, total: number) => void) => {
        for (;;) {
            const res = await api.get('/cities/progress')
            if (!res.success) return false
            step(res.progress.done, res.progress.total)
            if (!res.progress.running) break
            await new Promise(resolve => setTimeout(resolve, 1500))
        }
        await fetchCities()
        return true
    }

    return {
        cities, faqs, loaded, fetchCities, followRefresh,
        // Every city fetched again in the background: { total }, then followRefresh
        refreshAll: async () => api.post('/cities/refresh-all', {}),
        // Adding fetches the data of the town (a few seconds)
        addCity: async (name: string, postalCode: string) => then(await api.post('/cities', { name, postal_code: postalCode })),
        updateCity: async (id: string, changes: Record<string, unknown>) => then(await api.put(`/cities/${id}`, changes)),
        refreshCity: async (id: string) => then(await api.post(`/cities/${id}/refresh`, {})),
        removeCity: async (id: string) => then(await api.delete(`/cities/${id}`)),
        reorder: async (ids: string[]) => then(await api.post('/cities/reorder', { ids })),
        saveFaq: async (id: string | null, changes: Record<string, unknown>) =>
            then(await (id ? api.put(`/cities/faqs/${id}`, changes) : api.post('/cities/faqs', changes))),
        removeFaq: async (id: string) => then(await api.delete(`/cities/faqs/${id}`)),
    }
}
