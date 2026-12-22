<template>
    <!-- Variables of the .env file: the changes wait (marked in the table), then "Apply" tries their services and applies them at once -->
    <TableModal :show="show" :title="t('adminEnvironment')" max-width="1200px" v-model:search="search" :search-placeholder="t('envSearch')"
        @close="close">
        <EditableTable :items="items" :columns="columns" :item-key="'key'" :actions-label="t('actions')" :empty-message="t('noEnvVars')"
            @update="handleUpdate">
            <template #actions="{ item }">
                <!-- Always an element: an empty slot would show the default button of the table -->
                <span>
                    <IconButton v-if="item.key in draft" icon="refresh" :label="t('envKeep')" @click="keep(item.key)" />
                    <IconButton v-else-if="canEmpty(item)" icon="trash" variant="danger" :label="t('envEmpty')" @click="change(item.key, '')" />
                </span>
            </template>
        </EditableTable>
        <template #actions>
            <HeroButton v-if="pending" type="button" iconClass="fas fa-check" :label="t('envApply', { count: pending })" :disabled="busy" @click="save()" />
            <HeroButton type="button" iconClass="fas fa-rotate" :label="t('envTest')" :disabled="busy" @click="tryAll" />
            <HeroButton v-if="previous && !pending" type="button" iconClass="fas fa-rotate-left" :label="t('envUndo')" :disabled="busy" @click="undoLast" />
        </template>
    </TableModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import IconButton from '@/components/ui/Button/IconButton.vue'
import TableModal from '@/components/ui/Modal/TableModal.vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { type EnvTest, useEnv } from '@/composables/useEnv'
import { useLang } from '@/composables/useLang'
import type { ApiResult } from '@/utils/api'
import { showAlert, showConfirm, showFailure, showSuccess } from '@/utils/dialog'
import { ENV_GROUPS, envError, envRule, isKnownEnv } from '@/utils/envKeys'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close'])
const { getTranslation: t } = useLang()
const { envVars, masked, previous, draft, tests, pending, open, change, keep, apply, undo, test } = useEnv()
const busy = ref(false)
const search = ref('')

type Row = Record<string, any>
const nameOf = (key: string) => isKnownEnv(key) ? t(`env_${key}`) : key
const testText = ({ state, code, reason = '' }: EnvTest) =>
    code ? t(code, { reason }) : `${t({ ok: 'envTestOk', failed: 'envTestFailed', off: 'envTestOff' }[state])}${reason ? ` (${reason})` : ''}`

// A title row per part with the result of its try, then its variables (a missing one shows empty: filling it adds it to the file);
// the variables of the file the site does not know come last, in alphabetical order
const items = computed<Row[]>(() => {
    const vars = envVars.value
    if (!vars) return []
    const others = Object.keys(vars).filter(key => !isKnownEnv(key)).sort()
    const groups = [...Object.entries(ENV_GROUPS).map(([group, rules]) => [group, Object.keys(rules)] as const), ['others', others] as const]
    const words = search.value.trim().toLowerCase()
    return groups.flatMap(([group, keys]) => {
        const title = t(`envGroup_${group}`)
        const found = keys.filter(key => `${key} ${nameOf(key)} ${title}`.toLowerCase().includes(words))
        const result = tests.value[group]
        return found.length ? [
            { key: `section_${group}`, _section: title, _note: result && testText(result), _tone: result?.state },
            ...found.map(key => ({ key, value: vars[key] ?? '', sensitive: masked.value.has(key) })),
        ] : []
    })
})

// A secret is never emptied by its field (left empty, it is kept): its own button
const canEmpty = (item: Row) => item.sensitive && item.value && !envRule(item.key).required

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c] ?? c)
const hint = (text: string, kind = '') => `<small class="cell-hint text-body-s ${kind}">${escapeHtml(text)}</small>`

// The value waiting (a secret stays hidden), else the one of the file
const shown = (item: Row) => {
    const value = draft.value[item.key]
    return value === undefined ? item.value || '-' : !value ? t('envEmptied') : item.sensitive ? '••••' : value
}

// Table: a clear name with the name of the variable (and what to know) under it, then its value (click to edit)
const columns = computed(() => [
    {
        key: 'field', label: t('field'), disabled: true, processHtml: true,
        formatter: (item: Row) => escapeHtml(nameOf(item.key)) + hint(item.key) + (envRule(item.key).note ? hint(t(envRule(item.key).note!)) : ''),
        tooltip: (item: Row) => item.key,
    },
    {
        key: 'value', label: t('value'), mobile: 'plain', processHtml: true,
        disabled: (item: Row) => Boolean(envRule(item.key).fixed),
        inputType: (item: Row) => envRule(item.key).options ? 'select' : item.sensitive ? 'password' : 'text',
        options: (item: Row) => (envRule(item.key).options ?? []).map(value => ({ value, label: value || '-' })),
        // A secret comes masked from the server: edited from an empty field, typed again in full
        editValue: (item: Row) => item.sensitive ? '' : draft.value[item.key] ?? item.value,
        formatter: (item: Row) => shown(item) === '-' ? '-' : escapeHtml(shown(item)) + (item.key in draft.value ? hint(t('envPending'), 'is-pending') : ''),
        tooltip: (item: Row) => item.sensitive ? t('envMaskedHint') : shown(item),
    },
])

// Checked at once (server/controllers/EnvController.ts checks it again), then waits for "Apply"
const handleUpdate = ({ item, value }: { item: Row, value: any }) => {
    const text = String(value ?? '').trim()
    if (item.sensitive && (!text || text === item.value)) return
    const error = text === item.value ? '' : envError(item.key, text)
    if (error) return showFailure(t(error))
    change(item.key, text)
}

const fail = (res: ApiResult) => showFailure(`${res.key ? `${nameOf(res.key)} : ` : ''}${res.error?.startsWith('env') ? t(res.error) : t('saveFailed')}`)
// One line per service tried
const lines = (results: [string, EnvTest][]) => results.map(([group, result]) => `${t(`envGroup_${group}`)} : ${testText(result)}`).join('\n')
const resultsOf = (res: ApiResult) => Object.entries(res.tests as Record<string, EnvTest>)
const failures = (res: ApiResult) => lines(resultsOf(res).filter(([, result]) => result.state === 'failed'))

// One request at a time, the buttons off meanwhile
const run = async (request: () => Promise<ApiResult>) => {
    busy.value = true
    try { return await request() } finally { busy.value = false }
}

// A service that does not answer: applied only after a second yes, never for the database
const save = async (force = false): Promise<unknown> => {
    const res = await run(() => apply(force))
    if (res.success) return showSuccess(t('envApplied'))
    if (res.error !== 'envTestFailed') return fail(res)
    if (res.blocking) return showFailure(t('envBlocked', { tests: failures(res) }))
    const warning = res.tests.emails?.state === 'failed' ? `\n${t('envForceEmails')}` : ''
    if (await showConfirm(t('envForce', { tests: failures(res) + warning }), { okLabel: t('envForceOk') })) return save(true)
}

// Every result in a dialog: the notes beside the titles of the table can be out of sight
const tryAll = async () => {
    const res = await run(test)
    if (!res.success) return fail(res)
    const count = resultsOf(res).filter(([, result]) => result.state === 'failed').length
    await showAlert(`${t(count ? 'envTestSomeFailed' : 'envTestAllOk', { count })}\n\n${lines(resultsOf(res))}`)
}

const undoLast = async () => {
    const { keys, at } = previous.value!
    const question = t('envUndoConfirm', { date: new Date(at).toLocaleString(), keys: keys.map(nameOf).join('\n') })
    if (!(await showConfirm(question, { okLabel: t('envUndoOk') }))) return
    const res = await run(undo)
    if (res.success) showSuccess(t('envUndone'))
    else if (res.blocking) showFailure(t('envBlocked', { tests: failures(res) }))
    else fail(res)
}

watch(() => props.show, async shown => {
    if (!shown) return
    search.value = ''
    const res = await open()
    if (!res.success) fail(res)
}, { immediate: true })

const close = async () => {
    if (pending.value && !(await showConfirm(t('envDiscard', { count: pending.value }), { okLabel: t('envDiscardOk') }))) return
    emit('close')
}
</script>
