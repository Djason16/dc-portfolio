import { onMounted, ref } from 'vue'
import { api } from '@/utils/api'

/*
 * Google listing seen from the dashboard of the admin (server/helpers/GoogleBusinessHelper.ts):
 *   problem   true while a copy of the hours fails (a red line on the dashboard); check() reads it again
 *   open      called on the way back from the page of Google (?google=linked or the code of an error), the address cleaned
 */
export const useGoogleListing = (open: (result: string) => void) => {
    const { ready } = useLang()
    const problem = ref(false)
    const check = async () => {
        const res = await api.get('/google-business')
        problem.value = Boolean(res.google?.on && res.google.error)
    }

    onMounted(async () => {
        check()
        const result = useRoute().query.google
        if (typeof result !== 'string' || !result) return
        window.history.replaceState(window.history.state, '', window.location.pathname)
        // The texts of the admin are not in the HTML of the page
        await ready()
        open(result)
    })
    return { problem, check }
}
