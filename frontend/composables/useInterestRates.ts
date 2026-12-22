import { computed, ref } from 'vue'
import { useLang } from '@/composables/useLang'
import { useAdminDataStore } from '@/stores/adminData'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { api } from '@/utils/api'
import { todayIso } from '@/utils/display'

// Late payment interest rates: list, search, create / update / delete (/api/interest-rates) and the rate printed on the documents
export const useInterestRates = () => {
    // The list is shared by every modal (stores/adminData.js)
    const adminData = useAdminDataStore()
    const search = ref('')
    const siteSettings = useSiteSettingsStore()
    const creditorType = computed(() => siteSettings.values.creditorType === 'individual' ? 'individual' : 'professional')

    // Rate as a percentage in the current language (6,84 % / 6.84%), date in French format
    const lang = useLang()
    const formatRate = (rate: number) => rate
        ? new Intl.NumberFormat(lang.current.value === 'fr' ? 'fr-FR' : 'en-GB', { style: 'percent', minimumFractionDigits: 2 }).format(rate) : '-'
    const formatDate = (date: string) => date ? new Date(date).toLocaleDateString('fr-FR') : '-'

    const fetchInterestRates = () => adminData.load('interestRates')

    // Adds a rate (rate: 0.0684 for 6.84 %)
    const createInterestRate = async (rate: Record<string, any>) => {
        const res = await api.post('/interest-rates', rate)
        if (res.success) adminData.invalidate('interestRates')
        return res
    }

    // Saves a rate row of the table
    const updateInterestRate = (item: Record<string, any>) => api.put(`/interest-rates/${item.id}`, {
        rate: item.rate, type: item.type, valid_from: item.valid_from, valid_until: item.valid_until
    })

    // Deletes a rate and removes it from the list
    const deleteInterestRate = async (id: string) => {
        const res = await api.delete(`/interest-rates/${id}`)
        if (res.success) adminData.remove('interestRates', id)
        return res
    }

    // Rates matching the search bar
    const filteredInterestRates = computed(() => {
        const q = search.value.toLowerCase()
        return adminData.interestRates.filter(r =>
            [formatRate(r.rate), r.valid_from, r.valid_until, r.type]
                .filter(Boolean)
                .some(v => v.toString().toLowerCase().includes(q))
        )
    })

    // Half-year (1 January - 30 June, 1 July - 31 December) after the last rate saved for a type of client, the one of today without any
    const nextHalfYear = (type: string) => {
        const last = adminData.interestRates.filter(r => r.type === type).map(r => String(r.valid_until).slice(0, 10)).sort().at(-1)
        const day = last ? new Date(Date.parse(last) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10) : todayIso()
        const year = day.slice(0, 4)
        return Number(day.slice(5, 7)) <= 6 ? { valid_from: `${year}-01-01`, valid_until: `${year}-06-30` } : { valid_from: `${year}-07-01`, valid_until: `${year}-12-31` }
    }

    // true when the rate is valid on a day (today by default, YYYY-MM-DD)
    const isActiveRate = (rate: Record<string, any>, day = todayIso()) => String(rate.valid_from).slice(0, 10) <= day && String(rate.valid_until).slice(0, 10) >= day

    // Rate valid on a day (today by default) for every client, null when there is none: the law looks at who is owed the money
    // (Code monétaire et financier, L313-2), so the status of the owner (admin > Rates), never the one of the client
    const getApplicableRate = (day = todayIso()) => {
        return adminData.interestRates.find(r => r.type === creditorType.value && isActiveRate(r, String(day).slice(0, 10)))?.rate ?? null
    }

    return { search, creditorType, fetchInterestRates, createInterestRate, updateInterestRate, deleteInterestRate, filteredInterestRates, formatRate, formatDate, isActiveRate, getApplicableRate, nextHalfYear }
}