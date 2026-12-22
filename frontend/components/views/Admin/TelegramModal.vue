<template>
    <!-- Telegram, laid out like Environment: a table of fields and values by part (a click on a value changes it): the phones
         linked, then each e-mail of the site that can also come on Telegram (yes / no). The buttons link Telegram (a link that opens
         the bot, then Start), send a test and unlink. The e-mails always go (server/helpers/TelegramHelper.ts). -->
    <TableModal :show="show" :title="t('telegramTitle')" max-width="1200px" @close="close">
        <EditableTable :items="items" :columns="columns" :show-actions="false" :item-key="'key'" :empty-message="t('loading')"
            @update="update" />
        <p class="telegram-hint text-body-s">{{ waiting ? t('telegramWaiting') : t(state.on ? 'telegramEventsHint' : 'telegramOff') }}</p>
        <template #actions>
            <HeroButton v-if="state.chats" type="button" iconClass="fas fa-link-slash" :label="t('telegramUnlink')"
                :disabled="busy" @click="unlink" />
            <HeroButton v-if="state.on" type="button" iconClass="fab fa-telegram" :label="t(state.chats ? 'telegramLinkMore' : 'telegramLink')"
                :disabled="busy || waiting" @click="link" />
            <HeroButton v-if="state.on && state.chats" type="button" iconClass="fas fa-paper-plane" :label="t('telegramTest')"
                :disabled="busy" @click="test" />
        </template>
    </TableModal>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import TableModal from '@/components/ui/Modal/TableModal.vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { useLang } from '@/composables/useLang'
import { api } from '@/utils/api'
import { showFailure, showSuccess } from '@/utils/dialog'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close'])
const { getTranslation: t } = useLang()

// The events by part (the same names as TELEGRAM_EVENTS of server/helpers/TelegramHelper.ts)
const GROUPS = [
    { key: 'telegramGroupSecurity', events: ['loginCode'] },
    { key: 'telegramGroupBookings', events: ['booking', 'bookingCancel', 'lounge'] },
    { key: 'telegramGroupBilling', events: ['payment', 'autopayFailed', 'unsigned', 'withdrawal'] },
    { key: 'telegramGroupTools', events: ['license', 'support', 'toolsSync'] },
]
// The phone has 10 minutes to press Start; the server is asked every 3 s meanwhile
const CHECK_MS = 3000
const LINK_MS = 10 * 60 * 1000

const loaded = ref(false)
const busy = ref(false)
const waiting = ref(false)
const state = ref<{ on: boolean, chats: number, events: string[] }>({ on: false, chats: 0, events: [] })
let timer: ReturnType<typeof setTimeout> | null = null

// Stops asking the server whether the phone pressed Start
const stopWaiting = () => {
    if (timer) clearTimeout(timer)
    timer = null
    waiting.value = false
}
onBeforeUnmount(stopWaiting)

// Rows: the phones linked (read only), then a title row per part and its events
const items = computed(() => !loaded.value ? [] : [
    { key: 'section_setup', _section: t('telegramGroupSetup') },
    { key: 'chats', label: t('telegramChats'), hint: t('telegramChatsHint'), readonly: true,
        value: state.value.chats > 1 ? t('telegramChatsCount', { count: state.value.chats }) : t(state.value.chats ? 'yes' : 'telegramNoChat') },
    ...GROUPS.flatMap(group => [
        { key: `section_${group.key}`, _section: t(group.key) },
        ...group.events.map(event => ({ key: event, label: t(`telegramEvent_${event}`), event: true, value: state.value.events.includes(event) })),
    ]),
])

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c] ?? c)

// Table: the clear name (its explanation under it), then the value (click to change it, the events only)
const columns = computed(() => [
    {
        key: 'field', label: t('field'), disabled: true, processHtml: true,
        formatter: (item: Record<string, any>) => `${escapeHtml(item.label)}${item.hint ? `<small class="cell-hint text-body-s">${escapeHtml(item.hint)}</small>` : ''}`,
        tooltip: (item: Record<string, any>) => item.label,
    },
    {
        key: 'value', label: t('value'), mobile: 'plain',
        disabled: (item: Record<string, any>) => Boolean(item.readonly),
        inputType: () => 'select',
        options: [{ value: true, label: t('yes') }, { value: false, label: t('no') }],
        editValue: (item: Record<string, any>) => item.value,
        formatter: (item: Record<string, any>) => item.event ? t(item.value ? 'yes' : 'no') : item.value,
    },
])

const load = async () => {
    const res = await api.get('/notifications')
    if (res.telegram) state.value = res.telegram
    loaded.value = true
}
watch(() => props.show, open => open ? load() : stopWaiting(), { immediate: true })

// One event changed, saved at once (all the events are sent: the server checks them together)
const update = async ({ item, value }: { item: Record<string, any>, value: any }) => {
    if (!item.event) return
    const on = value === true || value === 'true'
    const events = state.value.events.filter(event => event !== item.key).concat(on ? [item.key] : [])
    const res = await api.put('/notifications', { events })
    if (!res.success) return showFailure(t(res.error ?? '') || t('saveFailed'))
    state.value = res.telegram
    showSuccess(t('saveSuccess'))
}


// The link opens Telegram (phone, computer or web): one Telegram account rings on every device where it is open
const link = async () => {
    busy.value = true
    const res = await api.post('/notifications/link')
    busy.value = false
    if (!res.success) return showFailure(t(res.error ?? '', { reason: res.reason ?? '' }) || t('saveFailed'))
    window.open(res.url, '_blank', 'noopener')
    waiting.value = true
    const until = Date.now() + LINK_MS
    const check = async () => {
        const answer = await api.post('/notifications/link/check', { code: res.code })
        if (!waiting.value) return
        if (answer.success && answer.linked) {
            state.value = answer.telegram
            stopWaiting()
            return showSuccess(t('telegramLinked'))
        }
        if (!answer.success || Date.now() > until) {
            stopWaiting()
            return showFailure(t(answer.error || 'telegramLinkExpired', { reason: answer.reason ?? '' }))
        }
        timer = setTimeout(check, CHECK_MS)
    }
    timer = setTimeout(check, CHECK_MS)
}

const unlink = async () => {
    busy.value = true
    const res = await api.delete('/notifications/link')
    busy.value = false
    if (!res.success) return showFailure(t('saveFailed'))
    state.value = res.telegram
    showSuccess(t('telegramUnlinked'))
}

const test = async () => {
    busy.value = true
    const res = await api.post('/notifications/test')
    busy.value = false
    if (!res.success) return showFailure(t(res.error ?? '') || t('saveFailed'))
    if (res.refused) return showFailure(t('telegramRefused', { reason: res.refused }))
    showSuccess(t('telegramSent'))
}

const close = () => emit('close')
</script>

<style scoped>
.telegram-hint {
    max-width: 70ch;
    margin: 1rem 0 0;
    color: var(--fg-muted);
}
</style>
