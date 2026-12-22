<template>
    <!-- Sending tab of the admin tool Availability: the clients who would get the agenda, the button, then the email as it would leave now -->
    <div class="availability-panel modal-scroll">
        <p v-if="!preview" class="availability-panel__hint text-body-s" role="status">{{ t(failed ? 'agendaPreviewFailed' : 'loading') }}</p>
        <template v-else>
            <dl class="agenda-facts">
                <dt class="text-label">{{ t('agendaSubject') }}</dt>
                <dd>{{ preview.subject }}</dd>
                <dt class="text-label">{{ t('agendaRecipients') }} · {{ preview.clients.length }}</dt>
                <dd>{{ preview.clients.join(', ') || t('noActiveClients') }}</dd>
            </dl>
            <div class="availability-form__end">
                <HeroButton primary iconClass="fas fa-paper-plane" :label="sending ? t('sending') : t('sendAgenda')"
                    :disabled="sending || !preview.clients.length" @click="send" />
                <p class="availability-panel__hint text-body-s">{{ t('agendaHint') }}</p>
            </div>
            <!-- No script and no form inside: the sandbox only lets its height be read -->
            <iframe ref="frame" class="agenda-preview" sandbox="allow-same-origin" :srcdoc="preview.html" :title="t('agendaPreviewTitle')" @load="fit" />
        </template>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import { useCalendar } from '@/composables/useCalendar'
import { useLang } from '@/composables/useLang'
import { onDataChange } from '@/composables/useLiveData'
import { showConfirm, showFailure, showSuccess } from '@/utils/dialog'

const lang = useLang()
const { getTranslation: t } = lang
const { fetchAgendaPreview, sendAgenda } = useCalendar()

const preview = ref<{ subject: string, html: string, clients: string[] } | null>(null)
const failed = ref(false)
const sending = ref(false)
const frame = ref<HTMLIFrameElement | null>(null)

const load = async () => {
    try {
        const { subject, html, clients } = await fetchAgendaPreview(lang.current.value)
        preview.value = { subject, html, clients }
    } catch {
        failed.value = true
    }
}

// The whole email without a second scroll
const fit = () => {
    const page = frame.value?.contentDocument?.querySelector<HTMLElement>('.email-outer')
    if (frame.value && page) frame.value.style.height = `${page.offsetHeight + 2}px`
}

const send = async () => {
    const count = preview.value?.clients.length ?? 0
    if (!(await showConfirm(t('agendaConfirm', { count }), { okLabel: t('agendaConfirmOk') }))) return
    sending.value = true
    try {
        const res = await sendAgenda(lang.current.value)
        if (res.sent < res.total) showFailure(t('agendaSentPartly', { count: res.sent, total: res.total, failed: res.failed.join(', ') }))
        else showSuccess(t('agendaSent', { count: res.sent }))
    } catch {
        showFailure(t('errorSendingAgenda'))
    } finally {
        sending.value = false
    }
}

onMounted(() => {
    load()
    window.addEventListener('resize', fit)
})
onBeforeUnmount(() => window.removeEventListener('resize', fit))
// Changed elsewhere (another tab): the preview follows
onDataChange(['dc_unavailability', 'dc_availability_override', 'dc_calendar_settings'], load)
</script>

<style scoped>
.agenda-facts {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    align-items: baseline;
    gap: 0.75rem 1.5rem;
    margin: 0;
}

.agenda-facts dt {
    color: var(--fg-muted);
}

.agenda-facts dd {
    margin: 0;
    overflow-wrap: anywhere;
}

.agenda-preview {
    display: block;
    flex-shrink: 0;
    box-sizing: border-box;
    width: 100%;
    height: 40rem;
    border: 1px solid var(--line);
}

@media (max-width: 600px) {
    .agenda-facts {
        grid-template-columns: minmax(0, 1fr);
        gap: 0.25rem;
    }

    .agenda-facts dd + dt {
        margin-top: 0.75rem;
    }
}
</style>
