import { ref } from 'vue'
import { api } from '@/utils/api'

// Unavailability periods and manual availability status (/api/unavailability, /api/availability), used by the home page and the admin
export const useUnavailability = () => {
    const periods = ref<Record<string, any>[]>([])
    const override = ref<Record<string, any>>({ enabled: false, status: null, untilDate: null, id: null })

    // Unavailability periods, most recent first
    const fetchPeriods = async () => {
        const res = await api.get('/unavailability')
        if (res.success) periods.value = res.periods
        return res
    }

    // Adds a period, then loads the list again (id and order given by the server)
    const addPeriod = async (data: { startDate: string, endDate: string }) => {
        const res = await api.post('/unavailability', data)
        if (res.success) await fetchPeriods()
        return res
    }

    const removePeriod = async (id: string) => {
        const res = await api.delete(`/unavailability/${id}`)
        if (res.success) periods.value = periods.value.filter(p => p.id !== id)
        return res
    }

    // Saves a period, then puts the list back in order (no new request)
    const updatePeriod = async (id: string, data: Record<string, any>) => {
        const res = await api.put(`/unavailability/${id}`, data)
        if (!res.success) return res
        periods.value = periods.value
            .map(p => p.id === id ? { ...p, ...data } : p)
            .sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)))
        return res
    }

    // Manual status of the moment
    const fetchOverride = async () => {
        const res = await api.get('/availability')
        if (res.success) override.value = res.override
        return res
    }

    // Manual status: forces available / busy / unavailable until the end of a day, or goes back to the automatic one (schedule and periods)
    const toggleOverride = async (enabled: boolean, status = 'unavailable', untilDate: string | null = null) => {
        const res = await api.put('/availability/toggle', { enabled, status, untilDate })
        if (res.success) override.value = res.override
        return res
    }

    // Manual status and periods together (home page)
    const fetchAll = () => Promise.all([fetchOverride(), fetchPeriods()])

    return { periods, override, fetchPeriods, addPeriod, updatePeriod, removePeriod, fetchOverride, toggleOverride, fetchAll }
}
