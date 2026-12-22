import { computed, ref } from 'vue'
import { api, type ApiResult } from '@/utils/api'

// Result of the try of a service (server/helpers/EnvTestHelper.ts)
export type EnvTest = { state: 'ok' | 'failed' | 'off', code?: string, reason?: string }

// Variables of the .env file in the admin (server/controllers/EnvController.ts): the changes wait in a draft, then are tried and
// applied together. Secret values come masked (•••• + last 4 characters, names in masked)
export const useEnv = () => {
    const envVars = ref<Record<string, string> | null>(null)
    const masked = ref(new Set<string>())
    const previous = ref<{ keys: string[], at: string } | null>(null)
    const draft = ref<Record<string, string>>({})
    const tests = ref<Record<string, EnvTest>>({})
    const pending = computed(() => Object.keys(draft.value).length)

    const load = async () => {
        const res = await api.get('/env')
        if (!res.success) return res
        envVars.value = res.env
        masked.value = new Set(res.masked ?? [])
        previous.value = res.previous ?? null
        return res
    }

    const open = () => {
        draft.value = {}
        tests.value = {}
        return load()
    }

    // The value waits, or no longer does when it is back to the one of the file; the results of the tries no longer hold
    const change = (key: string, value: string) => {
        const { [key]: _, ...others } = draft.value
        draft.value = value === (envVars.value?.[key] ?? '') ? others : { ...others, [key]: value }
        tests.value = {}
    }
    const keep = (key: string) => change(key, envVars.value?.[key] ?? '')

    // In development, Nuxt starts again when the file changes: the answer can be lost, the page is loaded again after it
    const settled = async (res: ApiResult) => {
        if (import.meta.dev && (res.success || !res.status)) {
            await new Promise(resolve => setTimeout(resolve, 4000))
            window.location.reload()
        } else if (res.success) {
            draft.value = {}
            await load()
        }
        if (res.tests) tests.value = res.tests
        return res
    }

    const apply = async (force = false) => settled(await api.put('/env', { values: draft.value, force }))
    const undo = async () => settled(await api.post('/env/undo'))
    const test = async () => {
        const res = await api.post('/env/test', { values: draft.value })
        if (res.success) tests.value = res.tests
        return res
    }

    return { envVars, masked, previous, draft, tests, pending, open, change, keep, apply, undo, test }
}
