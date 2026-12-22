<template>
    <!-- Google listing, laid out like Telegram: a table of fields and values (a click on the listing chooses it), then the buttons.
         The hours and closings of Availability are copied to the chosen listing (server/helpers/GoogleBusinessHelper.ts). -->
    <TableModal :show="show" :title="t('googleTitle')" max-width="1200px" @close="emit('close')">
        <EditableTable :items="items" :columns="columns" :show-actions="false" :item-key="'key'" :empty-message="t('loading')"
            @update="choose" />
        <p class="google-hint text-body-s">{{ t(state.on ? 'googleHint' : 'googleOff') }}</p>
        <template #actions>
            <HeroButton v-if="state.linked" type="button" iconClass="fas fa-link-slash" :label="t('googleUnlink')" :disabled="busy" @click="unlink" />
            <HeroButton v-if="state.on" type="button" iconClass="fab fa-google" :label="t(state.linked ? 'googleRelink' : 'googleLink')"
                :disabled="busy" @click="link" />
            <HeroButton v-if="state.on && state.location" type="button" iconClass="fas fa-rotate" :label="t('googleSync')" :disabled="busy" @click="sync" />
        </template>
    </TableModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import TableModal from '@/components/ui/Modal/TableModal.vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { useLang } from '@/composables/useLang'
import { api, type ApiResult } from '@/utils/api'
import { showConfirm, showFailure, showSuccess } from '@/utils/dialog'

// result: what the page of Google answered ('linked' or the code of an error), given by Admin.vue on the way back
const props = defineProps({ show: Boolean, result: { type: String, default: '' } })
const emit = defineEmits(['close'])
const { getTranslation: t } = useLang()

const NOTHING = { on: false, linked: false, location: '', locationName: '', error: '', reason: '', syncedAt: '', redirectUri: '' }
const loaded = ref(false)
const busy = ref(false)
const state = ref({ ...NOTHING })
const locations = ref<{ id: string, name: string, address: string }[]>([])

const items = computed(() => !loaded.value ? [] : [
    { key: 'section_link', _section: t('googleGroupLink') },
    { key: 'account', label: t('googleAccount'), value: t(state.value.linked ? 'googleLinked' : 'googleNotLinkedYet') },
    ...(state.value.linked ? [
        { key: 'location', label: t('googleLocation'), hint: t('googleLocationHint'), editable: locations.value.length > 0,
            id: state.value.location, value: state.value.locationName || t('googleNoLocation') },
        { key: 'synced', label: t('googleLastSync'), value: state.value.syncedAt ? new Date(state.value.syncedAt).toLocaleString() : t('googleNever') },
        { key: 'state', label: t('googleState'), value: state.value.error ? t(state.value.error, { reason: state.value.reason }) : state.value.location ? t('googleStateOk') : '-' },
    ] : []),
    { key: 'section_setup', _section: t('googleGroupSetup') },
    { key: 'redirect', label: t('googleRedirect'), hint: t('googleRedirectHint'), value: state.value.redirectUri },
])

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c] ?? c)

// Table: the clear name (its explanation under it), then the value (click to change it, the listing only)
const columns = computed(() => [
    {
        key: 'field', label: t('field'), disabled: true, processHtml: true,
        formatter: (item: Record<string, any>) => `${escapeHtml(item.label)}${item.hint ? `<small class="cell-hint text-body-s">${escapeHtml(item.hint)}</small>` : ''}`,
        tooltip: (item: Record<string, any>) => item.label,
    },
    {
        key: 'value', label: t('value'), mobile: 'plain',
        disabled: (item: Record<string, any>) => !item.editable,
        inputType: () => 'select',
        options: [{ value: '', label: t('googleNoLocation') }, ...locations.value.map(({ id, name, address }) => ({ value: id, label: address ? `${name} (${address})` : name }))],
        editValue: (item: Record<string, any>) => item.id,
        formatter: (item: Record<string, any>) => item.value,
    },
])

const fail = (res: ApiResult) => showFailure(t(res.error ?? '', { reason: res.reason ?? '' }) || t('saveFailed'))

// One request at a time, the buttons off meanwhile
const run = async (request: () => Promise<ApiResult>) => {
    busy.value = true
    const res = await request()
    busy.value = false
    if (res.google) state.value = res.google
    if (!res.success) fail(res)
    return res
}

const load = async () => {
    const res = await api.get('/google-business')
    if (res.google) state.value = res.google
    loaded.value = true
    if (props.result === 'linked') showSuccess(t(state.value.location ? 'googleLinked' : 'googleLinkedNow'))
    else if (props.result) showFailure(t(props.result, { reason: '' }))
    if (!state.value.on || !state.value.linked) return
    const list = await run(() => api.get('/google-business/locations'))
    if (list.success) locations.value = list.locations
}
watch(() => props.show, open => open && load(), { immediate: true })

// Saved, or the reason why Google did not take the closings
const tellSync = (res: ApiResult) => {
    if (res.success && res.result === 'synced') showSuccess(t('googleSynced'))
    else if (res.success) showFailure(t(state.value.error || 'saveFailed', { reason: state.value.reason }))
}

const choose = async ({ item, value }: { item: Record<string, any>, value: any }) => {
    if (item.key !== 'location' || !value || value === item.id) return
    tellSync(await run(() => api.put('/google-business', { location: value })))
}

const sync = async () => tellSync(await run(() => api.post('/google-business/sync')))

// The page of Google takes the place of the admin, then comes back to it
const link = async () => {
    const res = await run(() => api.post('/google-business/link'))
    if (res.success) window.location.href = res.url
}

const unlink = async () => {
    if (!(await showConfirm(t('googleUnlinkConfirm'), { okLabel: t('googleUnlink') }))) return
    const res = await run(() => api.delete('/google-business/link'))
    if (!res.success) return
    locations.value = []
    showSuccess(t('googleUnlinked'))
}
</script>

<style scoped>
.google-hint {
    max-width: 70ch;
    margin: 1rem 0 0;
    color: var(--fg-muted);
}
</style>
